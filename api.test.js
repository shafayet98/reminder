import test from 'node:test'
import assert from 'node:assert/strict'
import { createAPI } from './api.js'
import { expanded, library } from './library.js'
import { categories } from './src/categories.js'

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
  assert.equal(priv.transliteration, '')
  const pub = (await call('create', { ...dua, public: true, transliteration: 'Duʿāʾ' }, a)).data.duas[0]
  assert.deepEqual((await call('state')).data.duas, [])
  assert.equal((await call('state', {}, b)).data.duas.length, library.length + 1)
  await assert.rejects(call('remove', { id: pub.id }, b), { status: 404 })
  const saved = (await call('save', { id: pub.id, saved: true }, b)).data.duas
  assert.equal(saved.length, library.length + 1)
  assert.equal(saved[0].transliteration, 'Duʿāʾ')
  assert.ok(saved.every((d) => d.transliteration))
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
  assert.equal((await call('state', {}, b)).data.duas.length, library.length)
  await assert.rejects(call('login', credentials))
})

test('the whole stack earns one daily credit, resets at local midnight and lapses after a gap', async (t) => {
  const { call, advance } = await setup(t)
  let { cookie } = await call('register', credentials)
  const read = async (id) => (await call('read', { id }, cookie)).data.user.streak
  for (const id of [1, 2]) await call('save', { id, saved: true }, cookie)
  assert.equal(await read(1), 0)
  assert.equal(await read(2), 1)
  assert.equal(await read(2), 1)
  advance(2)
  assert.equal(await read(1), 1)
  assert.equal(await read(2), 2)
  advance(2880)
  cookie = (await call('login', credentials)).cookie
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
  time += 2 * 86400000
  assert.deepEqual((await api.request('state', {}, cookie)).data, { user: null, duas: [] })
  const login = await api.request('login', credentials)
  assert.equal(login.data.duas.filter((d) => d.saved).length, 1)
  assert.equal(login.data.user.streak, 0)
})

test('repeat setup preserves bookmarks with or without the local expansion', async (t) => {
  const { DatabaseSync } = await import('node:sqlite')
  const { initialize } = await import('./database.js')
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const query = (sql, ...args) => db.prepare(sql).all(...args)
  if (expanded.length) assert.equal(expanded.length, 70)
  assert.equal(new Set(expanded.map((d) => d.seedKey)).size, expanded.length)
  assert.equal(library.length, 17 + expanded.length)
  const normalize = (text) => text.normalize('NFD').replace(/[^\p{Letter}]/gu, '')
  assert.equal(new Set(library.map((d) => normalize(d[3]))).size, library.length)
  await initialize(query, false)
  db.exec(`DELETE FROM duas WHERE id > 17;
    INSERT INTO users(id, name) VALUES(1, 'Reader');
    INSERT INTO saved(uid,dua,read_day) VALUES(1, 17, 42);`)
  await initialize(query, false)
  const read = () => query('SELECT * FROM duas WHERE owner IS NULL AND public=1 ORDER BY id')
  const rows = read()
  assert.equal(rows.length, library.length)
  for (const [i, entry] of expanded.entries()) {
    const row = rows[17 + i]
    assert.ok(categories.includes(row.category))
    for (const key of ['title', 'category', 'arabic', 'transliteration', 'meaning', 'benefit'])
      assert.equal(row[key], entry[key])
    assert.equal(row.source.replace('–', '-'), entry.source)
  }
  const another = (rows[17] ?? rows[0]).id
  query('INSERT INTO saved(uid,dua,read_day) VALUES(1, ?, 43)', another)
  await initialize(query, false)
  assert.deepEqual(read(), rows)
  assert.deepEqual(query('SELECT dua,read_day FROM saved ORDER BY read_day').map(Object.values), [
    [17, 42],
    [another, 43],
  ])
})

test('replacing the starter collection preserves overlapping bookmarks and community content', async (t) => {
  const { DatabaseSync } = await import('node:sqlite')
  const { initialize } = await import('./database.js')
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const query = (sql, ...args) => db.prepare(sql).all(...args)
  await initialize(query, false)
  const [yunus] = query("SELECT id FROM duas WHERE title='Dua of Prophet Yunus'")
  db.exec(`PRAGMA foreign_keys=ON;
    ALTER TABLE duas DROP COLUMN transliteration;
    INSERT INTO users(id, name) VALUES(1, 'Sam');
    INSERT INTO duas(id, owner, title) VALUES(99, 1, 'My dua');
    INSERT INTO duas(id, title, category, source, public) VALUES
      (100, 'For knowledge', 'Guidance', '20:114', 1),
      (101, 'In times of distress', 'Ease', '21:87', 1);
    INSERT INTO saved(uid,dua,read_day) VALUES(1, 100, 34), (1, 101, 34), (1, ${yunus.id}, 35);`)
  await initialize(query, false)
  const original = query('SELECT * FROM duas WHERE id=99')[0]
  assert.equal(original.title, 'My dua')
  assert.equal(original.transliteration, '')
  const replacement = query('SELECT * FROM duas WHERE id=101')[0]
  assert.equal(replacement.title, 'Dua of Prophet Yunus')
  assert.equal(replacement.category, 'Forgiveness')
  assert.ok(replacement.transliteration)
  assert.deepEqual(
    query('SELECT dua, read_day FROM saved').map((row) => [row.dua, row.read_day]),
    [[101, 35]],
  )
  await initialize(query, false)
  const builtIns = query('SELECT * FROM duas WHERE owner IS NULL')
  assert.equal(builtIns.length, library.length)
  assert.ok(builtIns.every((d) => d.arabic && d.transliteration && d.meaning && d.benefit && d.source))
  assert.equal(builtIns.find((d) => d.title === 'Ayatul Kursi').category, 'Protection')
})

test('only the owner can edit a dua and making it private revokes shared saves', async (t) => {
  const { call } = await setup(t)
  const { cookie: owner } = await call('register', credentials)
  const { cookie: reader } = await call('register', { ...credentials, email: 'reader@example.org' })
  const { id } = (await call('create', { ...dua, public: true }, owner)).data.duas[0]
  await call('save', { id, saved: true }, reader)
  await call('read', { id }, owner)
  const update = {
    ...dua,
    id,
    title: 'Updated',
    category: 'Ease',
    public: true,
    transliteration: 'Duʿāʾ',
  }
  await assert.rejects(call('edit', update, reader), { status: 404 })
  await assert.rejects(call('edit', { ...update, id: 1 }, owner), { status: 404 })
  await assert.rejects(call('edit', { ...update, title: '' }, owner), { status: 400 })
  await call('edit', update, owner)
  const shared = (await call('state', {}, reader)).data.duas.find((d) => d.id === id)
  assert.equal(shared.title, update.title)
  assert.equal(shared.category, update.category)
  assert.equal(shared.saved, 1)
  const edited = (await call('edit', { ...update, public: false }, owner)).data.duas[0]
  assert.equal(edited.done, 1)
  assert.equal(edited.saved, 1)
  assert.equal(
    (await call('state', {}, reader)).data.duas.some((d) => d.id === id),
    false,
  )
  await assert.rejects(call('read', { id }, reader), { status: 404 })
})
