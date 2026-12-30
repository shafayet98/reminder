import { emailAuth } from './email-auth.js'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync } from 'node:fs'
import { createAPI } from './api.js'
import { handleAPI } from './http-api.js'

if (!process.env.DATABASE_URL) mkdirSync('data', { recursive: true, mode: 0o700 })
const api = await createAPI(process.env.DATABASE_URL || 'data/reminder.sqlite', Date.now, emailAuth())
const development = process.argv.includes('--dev')
const sources = new Map([
  ['/', ['text/html', 'index.html']],
  ['/assets/reminder-header.svg', ['image/svg+xml', 'assets/reminder-header.svg']],
  ...['reading', 'collecting', 'practice', 'stack-frame'].map((id) => [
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
  const asset = url === '/how-to-use' || url === '/index.html' ? '/' : url
  if (req.method === 'GET' && files.has(asset)) {
    const [type, content] = files.get(asset)
    res.setHeader('Content-Type', type === 'image/png' ? type : type + '; charset=utf-8')
    return res.end(live && asset === '/' ? live.html(content) : content)
  }
  return handleAPI(req, res, () => api)
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () =>
  console.log('Reminder running on port ' + (process.env.PORT || 3000)),
)
