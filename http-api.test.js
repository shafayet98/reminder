import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createAPI } from './api.js'
import { library } from './library.js'
import { handleAPI } from './http-api.js'
import { database, postgresDatabase } from './database.js'

async function post(api, url, body, headers = {}) {
  const parsed = typeof body === 'object'
  const req = Readable.from(parsed ? [] : [body])
  if (parsed) req.body = body
  req.url = url
  req.method = 'POST'
  req.headers = { 'content-type': 'application/json', 'x-vercel-forwarded-for': '192.0.2.1', ...headers }
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value
    },
    end(raw) {
      this.body = JSON.parse(raw)
    },
  }
  await handleAPI(req, res, () => api, { vercel: true })
  return res
}

test('hosted API requires PostgreSQL and rejects invalid requests before opening a connection', async () => {
  assert.throws(() => postgresDatabase('data/reminder.sqlite'), /PostgreSQL/)
  assert.equal((await post(null, '/api/state', '{}')).statusCode, 503)
  assert.equal((await post(null, '/api/state', '{')).statusCode, 400)
  assert.equal((await post(null, '/api/state', 'x'.repeat(530001))).statusCode, 413)
  assert.equal((await post(null, '/api/state', { text: 'x'.repeat(530001) })).statusCode, 413)
  const crossSite = await post(null, '/api/state', '{}', { 'sec-fetch-site': 'cross-site' })
  assert.equal(crossSite.statusCode, 403)
})

test('hosted sessions use secure cookies and private responses', async (t) => {
  const api = await createAPI(':memory:')
  t.after(api.close)
  const body = {
    name: 'Reader',
    email: 'reader@example.org',
    password: 'test-password',
    zone: 'UTC',
  }
  const result = await post(api, '/api/register', body)
  assert.equal(result.statusCode, 200)
  assert.match(result.headers['Cache-Control'], /no-store/)
  const cookie = result.headers['Set-Cookie']
  assert.match(cookie, /HttpOnly; SameSite=Lax; Path=\/; Max-Age=172800; Secure/)
  const headers = { cookie: cookie.split(';')[0] }
  const state = await post(api, '/api/state', '{}', headers)
  assert.equal(state.body.user.name, 'Reader')
  assert.equal(state.body.duas.length, library.length)
  const logout = await post(api, '/api/logout', '{}', headers)
  assert.match(logout.headers['Set-Cookie'], /Max-Age=0; Secure/)
  assert.equal((await post(api, '/api/state', '{}', headers)).body.user, null)
})

test('failed attempts persist across instances, expire, and are isolated by Vercel client IP', async (t) => {
  const db = await database(':memory:')
  t.after(db.close)
  let now = 0
  const first = await createAPI(db, () => now)
  const second = await createAPI(db, () => now)
  for (let i = 0; i < 40; i++) {
    assert.equal((await post(first, '/api/login', '{}')).statusCode, 400)
  }
  assert.equal((await post(second, '/api/login', '{}')).statusCode, 429)
  const other = await post(second, '/api/login', '{}', { 'x-vercel-forwarded-for': '192.0.2.2' })
  assert.equal(other.statusCode, 400)
  now += 600000
  assert.equal((await post(second, '/api/login', '{}')).statusCode, 400)
})
