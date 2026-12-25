import test from 'node:test'
import assert from 'node:assert/strict'
import { createAPI } from './api.js'

const credentials = {
  name: 'Sam',
  email: 'sam@example.org',
  password: 'test-phrase',
  zone: 'Australia/Adelaide',
}
const dua = {
  title: 'Example',
  category: 'Other',
  arabic: 'دعاء',
  meaning: 'Meaning',
  benefit: 'Reflection',
}
async function setup(t) {
  let time = Date.parse('2026-10-05T13:29:00Z')
  const api = await createAPI(':memory:', () => time)
  t.after(api.close)
  return { call: api.request, advance: (minutes) => (time += minutes * 60000) }
}

test('accounts, visibility, profile, session revocation and cascades', async (t) => {
  const { call } = await setup(t)
  await assert.rejects(call('save', { id: 1, saved: true }), { status: 401 })
  const { cookie: a } = await call('register', credentials)
  await assert.rejects(call('register', credentials), { status: 409 })
  const { cookie: b } = await call('register', { ...credentials, email: 'b@example.org' })
  const priv = (await call('create', dua, a)).data.duas[0]
  assert.equal(priv.saved, 1)
  assert.equal(priv.public, 0)
  await assert.rejects(call('save', { id: priv.id, saved: true }, b), { status: 404 })
  const pub = (await call('create', { ...dua, public: true }, a)).data.duas[0]
  assert.deepEqual((await call('state')).data.duas, [])
  assert.equal((await call('state', {}, b)).data.duas.length, 10)
  await assert.rejects(call('remove', { id: pub.id }, b), { status: 404 })
  const saved = (await call('save', { id: pub.id, saved: true }, b)).data.duas
  assert.equal(saved.length, 10)
  assert.equal(saved[0].saved, 1)
  await call('profile', { name: 'Updated', bio: 'About' }, a)
  assert.deepEqual((await call('logout', {}, a)).data.duas, [])
  assert.deepEqual((await call('state', {}, a)).data.duas, [])
  assert.equal((await call('state', {}, a)).data.user, null)
  await assert.rejects(call('login', { ...credentials, password: 'incorrect' }), { status: 401 })
  const login = await call('login', credentials)
  assert.equal(login.data.user.bio, 'About')
  await assert.rejects(call('delete', { password: 'wrong' }, login.cookie))
  assert.deepEqual((await call('delete', credentials, login.cookie)).data.duas, [])
  assert.equal((await call('state', {}, b)).data.duas.length, 9)
  await assert.rejects(call('login', credentials))
})

test('the whole stack earns one daily credit, resets at local midnight and lapses after a gap', async (t) => {
  const { call, advance } = await setup(t)
  const { cookie } = await call('register', credentials)
  const read = async (id) => (await call('read', { id }, cookie)).data.user.streak
  for (const id of [1, 2]) await call('save', { id, saved: true }, cookie)
  assert.equal(await read(1), 0)
  assert.equal(await read(2), 1)
  assert.equal(await read(2), 1)
  advance(2)
  assert.equal(await read(1), 1)
  assert.equal(await read(2), 2)
  advance(2880)
  assert.equal(await read(2), 0)
  assert.equal(await read(1), 1)
})

test('saved cards and sessions survive restarts and expire independently', async (t) => {
  const { mkdtempSync, rmSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const dir = mkdtempSync(tmpdir() + '/reminder-')
  const file = dir + '/test.sqlite'
  t.after(() => rmSync(dir, { recursive: true }))
  let time = Date.now()
  let api = await createAPI(file, () => time)
  const { cookie } = await api.request('register', credentials)
  await api.request('save', { id: 2, saved: true }, cookie)
  await api.request('read', { id: 2 }, cookie)
  api.close()
  api = await createAPI(file, () => time)
  t.after(api.close)
  const { data } = await api.request('state', {}, cookie)
  assert.equal(data.user.streak, 1)
  assert.equal(data.duas.filter((d) => d.saved && d.done).length, 1)
  time += 31 * 86400000
  assert.deepEqual((await api.request('state', {}, cookie)).data, { user: null, duas: [] })
  const login = await api.request('login', credentials)
  assert.equal(login.data.duas.filter((d) => d.saved).length, 1)
  assert.equal(login.data.user.streak, 0)
})
