import { checkIn, staffEvent } from '../../../lib/doorlist.js'
import { readJson, staffSession } from '../../../lib/http.js'
import { allow } from '../../../lib/limit.js'
import { failure, json, refuse } from '../../../lib/server.js'

export async function POST(request) {
  if (!allow(request, 'scan', 240, 60_000)) return refuse('Scanning too fast. Wait a moment.', 429)
  try {
    const session = staffSession(request)
    const event = await staffEvent(session)
    if (!event) return refuse('This scanner was signed out. Enter the staff code again.', 401)
    const { token } = await readJson(request)
    return json(await checkIn(event, token, session.n))
  } catch (err) {
    return failure(err)
  }
}
