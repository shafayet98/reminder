import test from 'node:test'
import assert from 'node:assert/strict'
import { database } from './database.js'
import { createAPI } from './api.js'
import { emailAuth } from './email-auth.js'

const email = 'reader@example.org'
const code = '012345'
const profile = { email, name: 'Reader', zone: 'Australia/Adelaide' }
const env = {
  AUTH_MODE: 'email',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
}

async function setup(t) {
  const db = await database(':memory:')
  t.after(db.close)
  let now = Date.now()
  const clock = () => now
  const requests = []
  const identity = { id: 'test-user', email, email_confirmed_at: '2026-01-01T00:00:00Z' }
  const provider = emailAuth(env, async (url, options) => {
    const body = JSON.parse(options.body)
    requests.push({ url, body, key: options.headers.apikey })
    if (url.endsWith('/otp')) return Response.json({})
    if (body.token !== code) return Response.json({}, { status: 403 })
    return Response.json({ access_token: 'private-token', user: identity })
  })
  const { request } = await createAPI(db, clock, provider)
  const legacy = await createAPI(db, clock)
  return { request, legacy, identity, requests, advance: ms => now += ms }
}

test('email sign-in verifies before registration and issues a single Reminder session', async t => {
  const { request, requests, advance } = await setup(t)
  assert.equal((await request('state')).data.emailAuth, true)
  for (const path of ['register', 'login']) await assert.rejects(request(path, profile), { status: 403 })
  await assert.rejects(request('verify', { email, code }))
  await request('sendcode', { email: ' Reader@EXAMPLE.org ' })
  const verified = await request('verify', { email, code })
  assert.deepEqual(requests, [
    { url: env.SUPABASE_URL + '/auth/v1/otp', body: { email, create_user: true }, key: env.SUPABASE_PUBLISHABLE_KEY },
    { url: env.SUPABASE_URL + '/auth/v1/verify', body: { email, token: code, type: 'email' }, key: env.SUPABASE_PUBLISHABLE_KEY },
  ])
  assert.equal(verified.data.step, 'name')
  assert.equal(verified.cookie, undefined)
  await assert.rejects(request('verify', { email, code }))
  const fields = { ...profile, ticket: verified.data.ticket }
  await assert.rejects(request('complete', { ...fields, email: 'other@example.org' }))
  const user = await request('complete', fields)
  assert.equal(user.data.user.name, profile.name)
  assert.doesNotMatch(JSON.stringify(user), /private-token|test-user/)
  await assert.rejects(request('complete', fields))
  await request('logout', {}, user.cookie)
  advance(60000)
  await request('sendcode', { email })
  const returning = await request('verify', { email, code })
  assert.equal(returning.data.user.email, email)
  assert.notEqual(returning.cookie, user.cookie)
  await assert.rejects(request('delete', { code }, returning.cookie))
  advance(60000)
  await assert.rejects(request('senddelete', {}), { status: 401 })
  await request('senddelete', { email: 'other@example.org' }, returning.cookie)
  assert.equal(requests.at(-1).body.email, email)
  await assert.rejects(request('verify', { email, code }))
  assert.equal((await request('delete', { code }, returning.cookie)).data.user, null)
  assert.equal((await request('state', {}, returning.cookie)).data.user, null)
})

test('email sessions last exactly 48 hours from sign-in even with intervening visits', async t => {
  const { request, advance, requests } = await setup(t)
  await request('sendcode', { email })
  const { data } = await request('verify', { email, code })
  const { cookie } = await request('complete', { ...profile, ticket: data.ticket })
  const state = async () => (await request('state', {}, cookie)).data.user
  advance(48 * 3600000 - 1)
  assert.equal((await state()).email, email)
  advance(1)
  assert.equal(await state(), null)
  assert.equal(requests.length, 2)
  await request('sendcode', { email })
  const returning = await request('verify', { email, code })
  assert.equal(returning.data.user.name, profile.name)
  assert.notEqual(returning.cookie, cookie)
})

test('unverified legacy accounts require both proofs, retain saved duas and revoke old sessions', async t => {
  const { legacy, request, advance, identity } = await setup(t)
  const credentials = { ...profile, password: 'original-password' }
  const old = await legacy.request('register', credentials)
  await legacy.request('save', { id: 1, saved: true }, old.cookie)
  await legacy.request('read', { id: 1 }, old.cookie)
  assert.equal((await request('state', {}, old.cookie)).data.user, null)
  await request('sendcode', { email })
  const { data } = await request('verify', { email, code })
  assert.equal(data.step, 'link')
  assert.equal(data.user, undefined)
  await assert.rejects(request('complete', { ...profile, ticket: data.ticket, password: 'incorrect' }))
  const linked = await request('complete', { ...credentials, ticket: data.ticket })
  assert.equal(linked.data.user.streak, 1)
  assert.ok(linked.data.duas.some(d => d.saved && d.done))
  assert.equal((await request('state', {}, old.cookie)).data.user, null)
  await assert.rejects(legacy.request('login', credentials), { status: 401 })
  advance(60000)
  await request('sendcode', { email })
  identity.id = 'different-user'
  await assert.rejects(request('verify', { email, code }), { status: 403 })
})

test('resends, expiry, five guesses and mismatched identities are enforced server-side', async t => {
  const { request, advance, requests, identity } = await setup(t)
  await request('sendcode', { email })
  await assert.rejects(request('sendcode', { email }), { status: 429 })
  for (let i = 0; i < 5; i++) await assert.rejects(request('verify', { email, code: '000000' }))
  await assert.rejects(request('verify', { email, code }))
  assert.equal(requests.length, 6)
  advance(60000)
  await request('sendcode', { email })
  identity.email = 'other@example.org'
  await assert.rejects(request('verify', { email, code }), { status: 403 })
  identity.email = email
  advance(600000)
  await assert.rejects(request('verify', { email, code }))
  await request('sendcode', { email })
  const { data } = await request('verify', { email, code })
  advance(600000)
  await assert.rejects(request('complete', { ...profile, ticket: data.ticket }))
})

test('email mode fails closed on missing configuration or provider outages', async () => {
  assert.equal(emailAuth({}), null)
  assert.throws(() => emailAuth({ AUTH_MODE: 'email' }))
  const offline = emailAuth(env, async () => { throw Error('sensitive details') })
  await assert.rejects(offline.send(email), { status: 503, message: /^Email verification is unavailable/ })
})
