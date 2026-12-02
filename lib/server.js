import { createClient, InterludeError } from 'interlude-sdk'
import { publicConfig } from './env.js'

export const apiUrl = process.env.INTERLUDE_API_URL || 'https://api.useinterlude.com'
let client

function interlude() {
  client ??= createClient({ projectId: process.env.INTERLUDE_PROJECT_ID, apiKey: process.env.INTERLUDE_API_KEY, baseUrl: apiUrl })
  return client
}

export const events = () => interlude().table('events')
export const tickets = () => interlude().table('tickets')
export const checkins = () => interlude().table('checkins')

const sessions = new Map()

export async function organizer(request) {
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return null
  const hit = sessions.get(token)
  if (hit && hit.until > Date.now()) return hit.user
  const res = await fetch(`${apiUrl}/projects/${process.env.INTERLUDE_PROJECT_ID}/auth/me`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Publishable-Key': publicConfig().publishableKey },
    cache: 'no-store',
  })
  if (!res.ok) return null
  const { data } = await res.json()
  if (sessions.size > 5000) sessions.clear()
  sessions.set(token, { user: data, until: Date.now() + 60_000 })
  return data
}

export function isCode(err, code) {
  return err instanceof InterludeError && err.code === code
}

const unavailable = {
  writes_paused: [503, 'Changes are paused for a moment. Try again shortly.'],
  database_size_limit_reached: [507, 'This workspace is out of database space.'],
  rate_limited: [429, 'Too many requests. Wait a moment and try again.'],
}

export function failure(err) {
  const known = err instanceof InterludeError && unavailable[err.code]
  if (known) return Response.json({ error: known[1] }, { status: known[0] })
  console.error(err)
  return Response.json({ error: 'Something went wrong.' }, { status: 500 })
}

export const json = (data, status = 200) => Response.json(data, { status })
export const refuse = (error, status = 400) => Response.json({ error }, { status })
