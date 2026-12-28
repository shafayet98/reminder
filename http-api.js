import { sessionSeconds } from './auth-helpers.js'

export async function handleAPI(req, res, getAPI, { vercel = false } = {}) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  const fail = (status, error) => {
    res.statusCode = status
    res.end(JSON.stringify({ error }))
  }
  const path = req.url.split('?')[0]
  const action =
    vercel && path === '/api/[action]' ? req.query?.action : path.match(/^\/api\/([^/]+)$/)?.[1]
  if (typeof action !== 'string' || !/^[a-z]+$/.test(action)) return fail(404, 'Page unavailable.')
  if (
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    req.headers['sec-fetch-site'] === 'cross-site'
  )
    return fail(403, 'Invalid request.')

  try {
    const limit = 530000
    if (Number(req.headers['content-length']) > limit) return fail(413, 'Request too large.')
    let body
    try {
      if (vercel && 'body' in req) {
        // Vercel's JSON helper may already have consumed the request stream.
        body = req.body
        if (body && Buffer.byteLength(JSON.stringify(body)) > limit) return fail(413, 'Request too large.')
      } else {
        let raw = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > limit) return fail(413, 'Request too large.')
        }
        if (Buffer.byteLength(raw) > limit) return fail(413, 'Request too large.')
        body = JSON.parse(raw)
      }
    } catch {
      return fail(400, 'Invalid input.')
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'Invalid input.')

    const api = await getAPI()
    if (!api) return fail(503, 'The database is not configured.')
    if (['register', 'login', 'delete', 'sendcode', 'senddelete', 'verify', 'complete'].includes(action)) {
      const ip = (vercel && req.headers['x-vercel-forwarded-for']) || req.socket.remoteAddress
      if (!(await api.allowAttempt(ip))) return fail(429, 'Too many attempts. Try again in ten minutes.')
    }
    const sid = req.headers.cookie?.match(/(?:^|; *)reminder=([a-f0-9]{64})(?:;|$)/)?.[1]
    const { data, cookie } = await api.request(action, body, sid)
    if (cookie !== undefined)
      res.setHeader(
        'Set-Cookie',
        'reminder=' +
          cookie +
          '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
          (cookie ? sessionSeconds : 0) +
          (vercel || process.env.NODE_ENV === 'production' ? '; Secure' : ''),
      )
    res.end(JSON.stringify(data))
  } catch (e) {
    if (!e.status) console.error('Reminder API request failed', action, e.code || e.name)
    fail(e.status || 500, e.status ? e.message : 'Could not complete the request.')
  }
}
