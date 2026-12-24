import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { library } from './library.js'
import { categories } from './src/categories.js'

const derive = promisify(scrypt)
const token = () => randomBytes(32).toString('hex')
const digest = value => createHash('sha256').update(value).digest('hex')
const check = (ok, message, status = 400) => {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function day(zone, now) {
  try {
    const date = new Intl.DateTimeFormat('en-CA', {timeZone:zone, dateStyle:'short'}).format(now)
    return Date.parse(date + 'T00:00:00Z') / 86400000
  } catch { check(false, 'Invalid time zone.') }
}

export function createAPI(file, clock = Date.now) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, name TEXT, salt TEXT, hash BLOB,
      zone TEXT, bio TEXT DEFAULT '', photo TEXT DEFAULT '', streak INTEGER DEFAULT 0, lastDay INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, uid INTEGER REFERENCES users ON DELETE CASCADE, expires INTEGER
    );
    CREATE TABLE IF NOT EXISTS duas (
      id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER REFERENCES users ON DELETE CASCADE,
      title TEXT, category TEXT, source TEXT, arabic TEXT, meaning TEXT, benefit TEXT, public INTEGER
    );
    CREATE TABLE IF NOT EXISTS saved (
      uid INTEGER REFERENCES users ON DELETE CASCADE, dua INTEGER REFERENCES duas ON DELETE CASCADE,
      readDay INTEGER, PRIMARY KEY(uid,dua)
    );
  `)
  const run = (sql,...args) => db.prepare(sql).run(...args)
  const get = (sql,...args) => db.prepare(sql).get(...args)
  library.forEach((row,i)=>run('INSERT OR IGNORE INTO duas VALUES (?,NULL,?,?,?,?,?,?,1)',i+1,...row))

  async function request(path, body = {}, sid = '') {
    const now = clock()
    let user = get('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.hash=? AND expires>?',digest(sid),now)
    let cookie
    function field(key, limit, optional = false) {
      const value = typeof body[key] === 'string' ? body[key].trim() : ''
      check((optional || value) && value.length <= limit, 'Please check the ' + key + ' field.')
      return value
    }
    if (path === 'register' || path === 'login') {
      const email = field('email',254).toLowerCase()
      check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email address.')
      check(typeof body.password==='string' && body.password.length >= 8 && body.password.length <= 256,'Use 8 to 256 characters for your password.')
      const existing = get('SELECT * FROM users WHERE email=?',email)
      const salt = existing?.salt || token()
      const hash = await derive(body.password,salt,64)
      if(path==='register') {
        const zone = field('zone',80)
        check(Number.isFinite(day(zone,now)),'Invalid time zone.')
        const result = run('INSERT OR IGNORE INTO users(email,name,salt,hash,zone) VALUES (?,?,?,?,?)',email,field('name',50),salt,hash,zone)
        check(result.changes,'That email is already registered. Try logging in.',409)
        user = get('SELECT * FROM users WHERE id=?', result.lastInsertRowid)
      } else {
        check(existing && timingSafeEqual(existing.hash,hash),'Incorrect email or password.',401)
        user = get('SELECT * FROM users WHERE id=?',existing.id)
        check(user,'Account no longer available.',401)
      }
      cookie = token()
      run('DELETE FROM sessions WHERE expires<=? OR hash=?',now,digest(sid))
      run('INSERT INTO sessions VALUES (?,?,?)',digest(cookie),user.id,now+2592000000)
    } else if(path==='logout') {
      run('DELETE FROM sessions WHERE hash=?',digest(sid))
      user = null
      cookie = ''
    } else if(path!=='state') {
      check(user,'Please log in again.',401)
      const uid = user.id
      const today = day(user.zone,now)
      const id = Number.isSafeInteger(body.id) ? body.id : -1
      switch(path) {
        case 'profile': {
          const photo = field('photo',500000,true)
          check(!photo || /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(photo),'Choose a smaller photo.')
          run('UPDATE users SET name=?,bio=?,photo=? WHERE id=?',field('name',50),field('bio',300,true),photo,uid)
          break
        }
        case 'delete': {
          check(typeof body.password==='string' && body.password.length<=256 && timingSafeEqual(user.hash,await derive(body.password,user.salt,64)), 'Incorrect password.')
          run('DELETE FROM users WHERE id=?',uid)
          user = null
          cookie = ''
          break
        }
        case 'create': {
          check(categories.includes(body.category),'Select a category.')
          const dua = run('INSERT INTO duas(owner,title,category,source,arabic,meaning,benefit,public) VALUES(?,?,?,?,?,?,?,?)',
            uid,field('title',70),body.category,field('source',100,true),field('arabic',2500),field('meaning',2500),field('benefit',800),Number(body.public===true))
          run('INSERT INTO saved(uid,dua) VALUES (?,?)',uid,dua.lastInsertRowid)
          break
        }
        case 'remove':
          check(run('DELETE FROM duas WHERE owner=? AND id=?',uid,id).changes,'Dua unavailable.',404)
          break
        case 'save':
          check(get('SELECT id FROM duas WHERE id=? AND (public=1 OR owner=?)',id,uid),'Dua unavailable.',404)
          if(body.saved===true) run('INSERT OR IGNORE INTO saved(uid,dua) VALUES (?,?)',uid,id)
          else run('DELETE FROM saved WHERE uid=? AND dua=?',uid,id)
          break
        case 'read':
          check(run('UPDATE saved SET readDay=? WHERE uid=? AND dua=?',today,uid,id).changes,'Card unavailable.',404)
          if(!get('SELECT 1 FROM saved WHERE uid=? AND readDay IS NOT ?',uid,today)){
            run('UPDATE users SET streak=CASE WHEN lastDay=? THEN streak+1 ELSE 1 END,lastDay=? WHERE id=? AND lastDay IS NOT ?',today-1,today,uid,today)
          }
          break
        default: check(false,'Unknown action.',404)
      }
    }
    let profile = null
    const today = user ? day(user.zone,now) : -1
    if(user) {
      profile = get('SELECT name,email,bio,photo,streak,lastDay,zone FROM users WHERE id=?',user.id)
      if(profile.lastDay < today-1) profile.streak = 0
      profile.completed = profile.lastDay === today
    }
    const uid = user?.id ?? -1
    const duas = db.prepare(`SELECT d.id,title,category,source,arabic,meaning,benefit,public,
        u.name AS author, owner IS ? AS mine, s.dua IS NOT NULL AS saved, s.readDay IS ? AS done
      FROM duas d LEFT JOIN users u ON d.owner=u.id
      LEFT JOIN saved s ON s.dua=d.id AND s.uid=?
      WHERE public=1 OR owner=? ORDER BY (owner IS NULL), CASE WHEN owner IS NULL THEN d.id ELSE -d.id END`).all(uid,today,uid,uid)
    return {cookie, data:{user:profile,duas,today}}
  }
  return {request,close:()=>db.close()}
}
