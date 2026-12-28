import { database } from './database.js'
import { timingSafeEqual } from 'node:crypto'
import { check, confirmPassword, derive, digest, normalizeEmail, sessionSeconds, token } from './auth-helpers.js'
import { consumeCode, completeAccount, prepareCode } from './email-auth.js'
import { categories } from './src/categories.js'

function day(zone, now) {
  try {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' }).format(now)
    return Date.parse(date + 'T00:00:00Z') / 86400000
  } catch {
    check(false, 'Invalid time zone.')
  }
}

export async function createAPI(file, clock = Date.now, provider = null) {
  const db = typeof file === 'string' ? await database(file) : file
  // Commit attempts separately so failed logins count across all function instances.
  async function allowAttempt(address) {
    const now = clock()
    const window = 10 * 60 * 1000
    const expires = now - (now % window) + window
    const bucket = digest(expires + ':' + address)
    return db.transaction(async (query) => {
      await query('DELETE FROM auth_attempts WHERE expires<=?', now)
      const [row] = await query(
        `INSERT INTO auth_attempts(bucket,attempts,expires) VALUES (?,1,?)
         ON CONFLICT(bucket) DO UPDATE SET attempts=auth_attempts.attempts+1 RETURNING attempts`,
        bucket,
        expires,
      )
      return row.attempts <= 40
    })
  }
  async function request(path, body = {}, sid = '') {
    let verified
    if (provider && ['sendcode', 'senddelete', 'verify', 'delete'].includes(path)) {
      verified = await prepareCode(db, clock, provider, path, body, sid)
      if (!verified) return { data: { step: 'code' } }
    }
    const result = await db.transaction((query) => handle(query, path, body, sid, verified))
    if (provider) result.data.emailAuth = true
    return result
  }
  async function handle(run, path, body, sid, verified) {
    const get = async (...args) => (await run(...args))[0]
    const now = clock()
    let user = await get(
      'SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.hash=? AND expires>?',
      digest(sid),
      now,
    )
    if (provider && !user?.auth_id) user = null
    let cookie
    function field(key, limit, optional = false) {
      const value = typeof body[key] === 'string' ? body[key].trim() : ''
      check((optional || value) && value.length <= limit, 'Please check the ' + key + ' field.')
      return value
    }
    async function startSession(account) {
      cookie = token()
      await run('DELETE FROM sessions WHERE expires<=? OR hash=?', now, digest(sid))
      await run('INSERT INTO sessions VALUES (?,?,?)', digest(cookie), account.id, now + sessionSeconds * 1000)
      user = account
    }
    function registrationZone() {
      const zone = field('zone', 80)
      check(Number.isFinite(day(zone, now)), 'Invalid time zone.')
      return zone
    }
    if (provider && path === 'verify') {
      const ticket = await consumeCode(run, verified, now)
      const account = await get('SELECT id,auth_id FROM users WHERE email=?', verified.email)
      if (!account?.auth_id) return { data: { step: account ? 'link' : 'name', ticket } }
      check(account.auth_id === verified.id, 'Could not verify this account.', 403)
      await startSession(account)
    } else if (provider && path === 'complete') {
      const account = await completeAccount(run, body, now, (email, id) => get(
        'INSERT INTO users(email,name,zone,auth_id) VALUES (?,?,?,?) RETURNING id',
        email, field('name', 50), registrationZone(), id,
      ))
      await startSession(account)
    } else if (path === 'register' || path === 'login') {
      check(!provider, 'Please sign in with an email code.', 403)
      const email = normalizeEmail(body.email)
      check(
        typeof body.password === 'string' && body.password.length >= 8 && body.password.length <= 256,
        'Use 8 to 256 characters for your password.',
      )
      const existing = await get('SELECT * FROM users WHERE email=?', email)
      const salt = existing?.salt || token()
      const hash = await derive(body.password, salt, 64)
      if (path === 'register') {
        const zone = registrationZone()
        const result = await get(
          'INSERT INTO users(email,name,salt,hash,zone) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id',
          email,
          field('name', 50),
          salt,
          hash,
          zone,
        )
        check(result, 'That email is already registered. Try logging in.', 409)
        user = await get('SELECT * FROM users WHERE id=?', result.id)
      } else {
        check(existing?.hash && timingSafeEqual(existing.hash, hash), 'Incorrect email or password.', 401)
        user = await get('SELECT * FROM users WHERE id=?', existing.id)
        check(user, 'Account no longer available.', 401)
      }
      await startSession(user)
    } else if (path === 'logout') {
      await run('DELETE FROM sessions WHERE hash=?', digest(sid))
      user = null
      cookie = ''
    } else if (path !== 'state') {
      check(user, 'Please log in again.', 401)
      const uid = user.id
      const today = day(user.zone, now)
      const id = Number.isSafeInteger(body.id) ? body.id : -1
      switch (path) {
        case 'profile': {
          const photo = field('photo', 500000, true)
          check(
            !photo || /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(photo),
            'Choose a smaller photo.',
          )
          await run(
            'UPDATE users SET name=?,bio=?,photo=? WHERE id=?',
            field('name', 50),
            field('bio', 300, true),
            photo,
            uid,
          )
          break
        }
        case 'delete': {
          if (provider) {
            check(verified.id === user.auth_id && verified.email === user.email, 'Could not verify this account.', 403)
            await consumeCode(run, verified, now)
          } else {
            await confirmPassword(user, body.password)
          }
          await run('DELETE FROM users WHERE id=?', uid)
          user = null
          cookie = ''
          break
        }
        case 'edit':
        case 'create': {
          check(categories.includes(body.category), 'Select a category.')
          const values = [
            field('title', 70),
            body.category,
            field('source', 100, true),
            field('arabic', 2500),
            field('transliteration', 5000, true),
            field('meaning', 2500),
            field('benefit', 800),
            Number(body.public === true),
          ]
          if (path === 'edit') {
            check(typeof body.public === 'boolean', 'Select a visibility.')
            check(
              await get(
                `UPDATE duas SET title=?,category=?,source=?,arabic=?,transliteration=?,meaning=?,benefit=?,public=?
                 WHERE owner=? AND id=? RETURNING id`,
                ...values,
                uid,
                id,
              ),
              'Dua unavailable.',
              404,
            )
            if (!body.public) await run('DELETE FROM saved WHERE dua=? AND uid<>?', id, uid)
            break
          }
          const dua = await get(
            'INSERT INTO duas(owner,title,category,source,arabic,transliteration,meaning,benefit,public) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id',
            uid,
            ...values,
          )
          await run('INSERT INTO saved(uid,dua) VALUES (?,?)', uid, dua.id)
          break
        }
        case 'remove':
          check(
            await get('DELETE FROM duas WHERE owner=? AND id=? RETURNING id', uid, id),
            'Dua unavailable.',
            404,
          )
          break
        case 'save':
          check(
            await get('SELECT id FROM duas WHERE id=? AND (public=1 OR owner=?)', id, uid),
            'Dua unavailable.',
            404,
          )
          if (body.saved === true)
            await run('INSERT INTO saved(uid,dua) VALUES (?,?) ON CONFLICT DO NOTHING', uid, id)
          else await run('DELETE FROM saved WHERE uid=? AND dua=?', uid, id)
          break
        case 'read':
          check(
            await get('UPDATE saved SET read_day=? WHERE uid=? AND dua=? RETURNING dua', today, uid, id),
            'Card unavailable.',
            404,
          )
          if (
            !(await get('SELECT 1 FROM saved WHERE uid=? AND read_day IS DISTINCT FROM ?', uid, today))
          ) {
            await run(
              'UPDATE users SET streak=CASE WHEN last_day=? THEN streak+1 ELSE 1 END,last_day=? WHERE id=? AND last_day IS DISTINCT FROM ?',
              today - 1,
              today,
              uid,
              today,
            )
          }
          break
        default:
          check(false, 'Unknown action.', 404)
      }
    }
    // Guests only need the session state. Never fetch cards without a valid session.
    if (!user) return { cookie, data: { user: null, duas: [] } }

    const uid = user.id
    const today = day(user.zone, now)
    const profile = await get(
      'SELECT name,email,bio,photo,streak,last_day,zone FROM users WHERE id=?',
      uid,
    )
    if (profile.last_day < today - 1) profile.streak = 0
    profile.completed = profile.last_day === today
    const duas = await run(
      `SELECT d.id,title,category,source,arabic,transliteration,meaning,benefit,public,
        u.name AS author, owner = ? AS mine, s.dua IS NOT NULL AS saved, s.read_day = ? AS done
      FROM duas d LEFT JOIN users u ON d.owner=u.id
      LEFT JOIN saved s ON s.dua=d.id AND s.uid=?
      WHERE public=1 OR owner=? ORDER BY (owner IS NULL), CASE WHEN owner IS NULL THEN d.id ELSE -d.id END`,
      uid,
      today,
      uid,
      uid,
    )
    for (const d of duas) {
      d.mine = Number(!!d.mine)
      d.saved = Number(!!d.saved)
      d.done = Number(!!d.done)
    }
    return { cookie, data: { user: profile, duas, today } }
  }
  return { request, allowAttempt, close: () => db.close() }
}
