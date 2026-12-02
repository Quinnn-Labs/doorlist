import { ownedEvent } from './doorlist.js'
import { organizer, refuse } from './server.js'
import { seal, unseal } from './secrets.js'

export async function readJson(request) {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

export function appUrl(request) {
  return process.env.APP_URL || new URL(request.url).origin
}

export async function withOwnedEvent(request, params, fn) {
  const user = await organizer(request)
  if (!user) return refuse('Sign in again.', 401)
  const { id } = await params
  const event = await ownedEvent(id, user.id)
  if (!event) return refuse('Event not found.', 404)
  return fn(event, user)
}

const STAFF_COOKIE = 'dl_staff'
const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''

export function staffCookie(payload, maxAgeSeconds) {
  return `${STAFF_COOKIE}=${seal(payload)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
}

export const clearStaffCookie = () => `${STAFF_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`

export function staffSession(request) {
  const raw = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${STAFF_COOKIE}=`))
  return raw ? unseal(raw.slice(STAFF_COOKIE.length + 1)) : null
}
