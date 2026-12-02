import { createEvent, eventsFor, publicEvent } from '../../../lib/doorlist.js'
import { readJson } from '../../../lib/http.js'
import { failure, json, organizer, refuse } from '../../../lib/server.js'

export async function GET(request) {
  const user = await organizer(request)
  if (!user) return refuse('Sign in again.', 401)
  try {
    return json({ events: (await eventsFor(user.id)).map((e) => publicEvent(e, true)) })
  } catch (err) {
    return failure(err)
  }
}

export async function POST(request) {
  const user = await organizer(request)
  if (!user) return refuse('Sign in again.', 401)
  try {
    const { event, error } = await createEvent(user.id, await readJson(request))
    return error ? refuse(error) : json({ event: publicEvent(event, true) }, 201)
  } catch (err) {
    return failure(err)
  }
}
