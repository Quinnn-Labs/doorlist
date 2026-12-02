import { eventBySlug, issueTicket } from '../../../../lib/doorlist.js'
import { appUrl, readJson } from '../../../../lib/http.js'
import { allow } from '../../../../lib/limit.js'
import { failure, json, refuse } from '../../../../lib/server.js'

export async function POST(request, { params }) {
  if (!allow(request, 'rsvp', 10, 10 * 60_000)) return refuse('Too many attempts. Try again in a few minutes.', 429)
  try {
    const { slug } = await params
    const event = await eventBySlug(slug)
    if (!event) return refuse('Event not found.', 404)
    if (!event.rsvp_open) return refuse('RSVPs are closed for this event.', 409)
    if (new Date(event.starts_at) < new Date(Date.now() - 6 * 3600_000)) return refuse('This event has already happened.', 409)
    const body = await readJson(request)
    if (!String(body.email || '').trim()) return refuse('Add your email so your ticket can find you again.')
    const { token, error, status } = await issueTicket(event, { name: body.name, email: body.email, source: 'rsvp' })
    if (error) return refuse(error, status)
    return json({ link: `${appUrl(request)}/t/${token}` }, 201)
  } catch (err) {
    return failure(err)
  }
}
