import { createServer } from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { createAPI } from './api.js'

mkdirSync('data', { recursive: true, mode: 0o700 })
const api = await createAPI(process.env.DATABASE_URL || 'data/reminder.sqlite')
const development = process.argv.includes('--dev')
const sources = new Map([
  ['/', ['text/html', 'index.html']],
  ...['reading', 'collecting', 'practice'].map((id) => [
    '/assets/' + id + '.png',
    ['image/png', 'assets/' + id + '.png'],
  ]),
])
if (development) {
  sources.set('/__reload.js', ['text/javascript', 'dev/live-reload.js'])
} else {
  sources.set('/main.css', ['text/css', 'dist/main.css'])
  sources.set('/main.js', ['text/javascript', 'dist/main.js'])
}
const files = new Map()
for (const [url, [type, path]] of sources) files.set(url, [type, readFileSync(path)])
const live = development ? await (await import('./dev/watch.js')).watchClient(files, sources) : null
const attempts = new Map()
setInterval(() => attempts.clear(), 600000).unref()
createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'",
  )
  const url = req.url.split('?')[0]
  if (live) {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method === 'GET' && url === '/__changes') return live.connect(res)
  }
  const asset = url === '/how-to-use' ? '/' : url
  if (req.method === 'GET' && files.has(asset)) {
    const [type, content] = files.get(asset)
    res.setHeader('Content-Type', type === 'image/png' ? type : type + '; charset=utf-8')
    return res.end(live && asset === '/' ? live.html(content) : content)
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  const fail = (status, error) => {
    res.statusCode = status
    res.end(JSON.stringify({ error }))
  }
  if (!url.startsWith('/api/')) return fail(404, 'Page unavailable.')
  if (
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    req.headers['sec-fetch-site'] === 'cross-site'
  )
    return fail(403, 'Invalid request.')
  const action = url.slice(5)
  if (['register', 'login', 'delete'].includes(action)) {
    const ip = req.socket.remoteAddress
    attempts.set(ip, (attempts.get(ip) || 0) + 1)
    if (attempts.get(ip) > 40) return fail(429, 'Too many attempts. Try again in ten minutes.')
  }
  try {
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 530000) return fail(413, 'Request too large.')
    }
    let body
    try {
      body = JSON.parse(raw)
    } catch {}
    if (!body || typeof body !== 'object') return fail(400, 'Invalid input.')
    const sid = req.headers.cookie?.match(/(?:^|; *)reminder=([a-f0-9]{64})(?:;|$)/)?.[1]
    const { data, cookie } = await api.request(action, body, sid)
    if (cookie !== undefined)
      res.setHeader(
        'Set-Cookie',
        'reminder=' +
          cookie +
          '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
          (cookie ? 2592000 : 0) +
          (process.env.NODE_ENV === 'production' ? '; Secure' : ''),
      )
    res.end(JSON.stringify(data))
  } catch (e) {
    if (!e.status) console.error(e)
    fail(e.status || 500, e.status ? e.message : 'Could not complete the request.')
  }
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () =>
  console.log('Reminder running on port ' + (process.env.PORT || 3000)),
)
