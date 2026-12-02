import { eventByStaffCode, publicEvent, staffEvent } from '../../../lib/doorlist.js'
import { clearStaffCookie, readJson, staffCookie, staffSession } from '../../../lib/http.js'
import { allow } from '../../../lib/limit.js'
import { failure, json, refuse } from '../../../lib/server.js'

export async function GET(request) {
  try {
    const session = staffSession(request)
    const event = await staffEvent(session)
    return event ? json({ event: publicEvent(event), door: session.n }) : refuse('Not joined.', 401)
  } catch (err) {
    return failure(err)
  }
}

export async function POST(request) {
  if (!allow(request, 'staff-join', 8, 10 * 60_000)) return refuse('Too many attempts. Try again in a few minutes.', 429)
  try {
    const body = await readJson(request)
    const door = String(body.door || '').trim().slice(0, 40) || 'Door'
    const event = await eventByStaffCode(body.code)
    if (!event) return refuse('That code is wrong or has expired. Ask the organiser for a new one.', 401)
    const until = new Date(event.staff_code_expires_at).getTime()
    const res = json({ event: publicEvent(event), door })
    res.headers.append('Set-Cookie', staffCookie({ e: event.id, v: event.staff_code_version, n: door, exp: until }, Math.floor((until - Date.now()) / 1000)))
    return res
  } catch (err) {
    return failure(err)
  }
}

export function DELETE() {
  const res = json({ left: true })
  res.headers.append('Set-Cookie', clearStaffCookie())
  return res
}
