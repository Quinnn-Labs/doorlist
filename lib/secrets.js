import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const newToken = () => randomBytes(24).toString('base64url')
export const hash = (value) => createHash('sha256').update(value).digest('hex')

const alphabet = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
export function newStaffCode() {
  const bytes = randomBytes(8)
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]).join('')
  return `${chars.slice(0, 4)}-${chars.slice(4)}`
}
export const normalizeCode = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(.{4})(.{4})$/, '$1-$2')

const key = () => {
  const secret = process.env.DOORLIST_SECRET
  if (!secret || secret.length < 32) throw new Error('DOORLIST_SECRET must be at least 32 characters')
  return secret
}

export function seal(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${createHmac('sha256', key()).update(body).digest('base64url')}`
}

export function unseal(value) {
  const [body, sig] = String(value || '').split('.')
  if (!body || !sig) return null
  const want = createHmac('sha256', key()).update(body).digest()
  const got = Buffer.from(sig, 'base64url')
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    return payload.exp > Date.now() ? payload : null
  } catch {
    return null
  }
}
