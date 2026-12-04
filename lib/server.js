import { createClient, InterludeError } from 'interlude-sdk'
import { publicConfig } from './env.js'

let client

function interlude() {
  const { publishableKey, baseUrl } = publicConfig()
  client ??= createClient({ projectId: process.env.INTERLUDE_PROJECT_ID, apiKey: process.env.INTERLUDE_API_KEY, publishableKey, baseUrl })
  return client
}

export const events = () => interlude().table('events')
export const tickets = () => interlude().table('tickets')
export const checkins = () => interlude().table('checkins')

const sessions = new Map()

export async function organizer(request) {
  const header = request.headers.get('authorization')
  if (!header) return null
  const hit = sessions.get(header)
  if (hit && hit.until > Date.now()) return hit.user
  const user = await interlude().auth.getUser(header)
  if (!user) return null
  if (sessions.size > 5000) sessions.clear()
  sessions.set(header, { user, until: Date.now() + 60_000 })
  return user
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
