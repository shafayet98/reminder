import { check, confirmPassword, token, digest, normalizeEmail } from './auth-helpers.js'

export function emailAuth(env = process.env, send = fetch) {
  if (!env.AUTH_MODE || env.AUTH_MODE === 'password') return null
  const url = env.SUPABASE_URL?.replace(/\/$/, '')
  const key = env.SUPABASE_PUBLISHABLE_KEY
  if (env.AUTH_MODE !== 'email' || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
      !key?.startsWith('sb_publishable_')) {
    throw new Error('Check AUTH_MODE, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.')
  }

  async function post(path, body) {
    const unavailable = 'Email verification is unavailable. Please try again later.'
    let response, result
    try {
      response = await send(url + '/auth/v1/' + path, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      })
      if (response.ok) result = await response.json()
    } catch {
      check(false, unavailable, 503)
    }
    check(response.status !== 429, 'Too many requests. Please wait before trying again.', 429)
    if (path === 'verify' && [400, 403, 422].includes(response.status))
      check(false, 'That code is incorrect or expired. Check your latest email.')
    check(response.ok, unavailable, 503)
    return result
  }
  return {
    async send(email) {
      await post('otp', { email, create_user: true })
    },
    async verify(email, token) {
      const result = await post('verify', { email, token, type: 'email' })
      const user = result?.user
      check(result?.access_token && user?.id && user.email_confirmed_at &&
        user.email?.toLowerCase() === email, 'Could not verify this email.', 403)
      // Only Reminder's own HttpOnly session reaches the browser.
      return user.id
    },
  }
}

const lifetime = 600000
const expired = 'Request a new code to continue.'

// Reserve each attempt in a short transaction. Never hold a database connection
// while waiting for Supabase, and never roll back an incorrect guess.
export async function prepareCode(db, clock, provider, path, body, sid) {
  const deleting = path === 'senddelete' || path === 'delete'
  const purpose = deleting ? digest(sid) : 'signin'
  const now = clock()
  let email
  if (deleting) {
    const [user] = await db.transaction(run => run(
      `SELECT u.email FROM users u JOIN sessions s ON u.id=s.uid
       WHERE s.hash=? AND s.expires>? AND u.auth_id IS NOT NULL`, purpose, now,
    ))
    check(user, 'Please log in again.', 401)
    email = user.email
  } else {
    email = normalizeEmail(body.email)
  }

  const address = digest(email)
  if (path === 'sendcode' || path === 'senddelete') {
    await db.transaction(async run => {
      await run('DELETE FROM email_challenges WHERE sent<=?', now - lifetime)
      const [row] = await run(
        `INSERT INTO email_challenges(address,purpose,nonce,sent,attempts) VALUES (?,?,?,?,0)
         ON CONFLICT(address) DO UPDATE SET purpose=excluded.purpose, nonce=excluded.nonce,
           sent=excluded.sent, attempts=0, proof=NULL, auth_id=NULL
         WHERE email_challenges.sent<=? RETURNING address`,
        address, purpose, token(), now, now - 60000,
      )
      check(row, 'Wait one minute between emails. You can still use your latest code.', 429)
    })
    await provider.send(email)
    return
  }
  check(typeof body.code === 'string' && /^\d{6}$/.test(body.code), 'Enter the six-digit code.')
  const [row] = await db.transaction(run => run(
    `UPDATE email_challenges SET attempts=attempts+1
     WHERE address=? AND purpose=? AND sent>? AND attempts<5 AND auth_id IS NULL RETURNING nonce`,
    address, purpose, now - lifetime,
  ))
  check(row, expired)
  const id = await provider.verify(email, body.code)
  return { id, email, nonce: row.nonce }
}

export async function consumeCode(run, verified, now) {
  const { email, id, nonce } = verified
  const ticket = token()
  const [row] = await run(
    `UPDATE email_challenges SET auth_id=?, proof=?
     WHERE address=? AND nonce=? AND sent>? AND auth_id IS NULL RETURNING purpose`,
    id, digest(ticket), digest(email), nonce, now - lifetime,
  )
  check(row, expired)
  return ticket
}

export async function completeAccount(run, body, now, register) {
  const email = normalizeEmail(body.email)
  check(typeof body.ticket === 'string' && body.ticket.length === 64, expired)
  const [verified] = await run(
    `UPDATE email_challenges SET proof=NULL
     WHERE address=? AND purpose='signin' AND proof=? AND sent>? RETURNING auth_id`,
    digest(email), digest(body.ticket), now - lifetime,
  )
  check(verified?.auth_id, expired)
  const [existing] = await run('SELECT * FROM users WHERE email=?', email)
  if (!existing) return register(email, verified.auth_id)

  // A password-era email was never confirmed. Prove ownership of both the
  // original account and the inbox before granting access to private duas.
  check(!existing.auth_id, expired)
  await confirmPassword(existing, body.password)
  const [linked] = await run(
    'UPDATE users SET auth_id=?,hash=NULL,salt=NULL WHERE id=? AND auth_id IS NULL RETURNING id',
    verified.auth_id, existing.id,
  )
  check(linked, expired)
  await run('DELETE FROM sessions WHERE uid=?', linked.id)
  return linked
}
