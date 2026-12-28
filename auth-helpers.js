import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'

export const sessionSeconds = 48 * 60 * 60
export const derive = promisify(scrypt)
export const token = () => randomBytes(32).toString('hex')
export const digest = (value) => createHash('sha256').update(value).digest('hex')
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export function normalizeEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  check(email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')
  return email
}
export async function confirmPassword(user, password) {
  check(
    user.hash && user.salt && typeof password === 'string' && password.length <= 256 &&
      timingSafeEqual(user.hash, await derive(password, user.salt, 64)),
    'Incorrect password.',
  )
}
