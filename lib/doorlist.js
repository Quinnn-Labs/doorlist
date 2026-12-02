import { checkins, events, isCode, tickets } from './server.js'
import { hash, newStaffCode, newToken, normalizeCode } from './secrets.js'

const STAFF_CODE_HOURS = 24

export async function eventsFor(ownerId) {
  return events().list({ filters: [{ column: 'organizer_id', op: 'eq', value: ownerId }], orderBy: 'starts_at', order: 'ASC', limit: 200 })
}

export async function ownedEvent(id, ownerId) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  try {
    const event = await events().get(id)
    return event.organizer_id === ownerId ? event : null
  } catch (err) {
    if (isCode(err, 'row_not_found')) return null
    throw err
  }
}

export async function eventBySlug(slug) {
  const [event] = await events().list({ filters: [{ column: 'slug', op: 'eq', value: slug }], limit: 1 })
  return event || null
}

const slugify = (title) => title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'event'

export function validEvent(input, partial = false) {
  const out = {}
  const has = (k) => input[k] !== undefined
  if (!partial || has('title')) {
    const title = String(input.title || '').trim()
    if (!title || title.length > 120) return { error: 'Give the event a name (up to 120 characters).' }
    out.title = title
  }
  if (!partial || has('starts_at')) {
    const at = new Date(input.starts_at)
    if (Number.isNaN(at.getTime())) return { error: 'Choose when the event starts.' }
    out.starts_at = at.toISOString()
  }
  if (!partial || has('capacity')) {
    const capacity = Number(input.capacity)
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) return { error: 'Capacity must be a whole number from 1 to 100,000.' }
    out.capacity = capacity
  }
  if (!partial || has('venue')) out.venue = String(input.venue || '').trim().slice(0, 160)
  if (!partial || has('about')) out.about = String(input.about || '').trim().slice(0, 2000)
  if (has('rsvp_open')) out.rsvp_open = Boolean(input.rsvp_open)
  return { value: out }
}

export async function createEvent(ownerId, input) {
  const { value, error } = validEvent(input)
  if (error) return { error }
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = `${slugify(value.title)}-${newToken().slice(0, 6).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`
    try {
      return { event: await events().insert({ ...value, slug, organizer_id: ownerId, rsvp_open: true }) }
    } catch (err) {
      if (!isCode(err, 'row_unique_violation')) throw err
    }
  }
  throw new Error('could not find a free slug')
}

export async function updateEvent(event, input) {
  const { value, error } = validEvent(input, true)
  if (error) return { error }
  return { event: await events().update(event.id, value) }
}

async function count(table, filters) {
  const { groups } = await table.summarize({ measure: 'count', filters })
  return Number(groups[0]?.value || 0)
}

const forEvent = (id) => [{ column: 'event_id', op: 'eq', value: id }]

async function all(table, filters, orderBy = 'created_at') {
  const rows = []
  for (let offset = 0; ; offset += 1000) {
    const page = await table.page({ filters, orderBy, order: 'ASC', limit: 1000, offset })
    rows.push(...page.rows)
    if (!page.hasMore || rows.length >= 20000) return rows
  }
}

export async function issueTicket(event, { name, email, source }) {
  const holder = String(name || '').trim().slice(0, 120)
  if (!holder) return { error: 'A ticket needs a name.' }
  const mail = String(email || '').trim().toLowerCase().slice(0, 254)
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { error: 'That email address does not look right.' }
  const rsvpKey = mail ? `${event.id}:${mail}` : null

  if (rsvpKey) {
    const [existing] = await tickets().list({ filters: [{ column: 'rsvp_key', op: 'eq', value: rsvpKey }], limit: 1 })
    if (existing) return { error: 'That email already has a ticket for this event.', status: 409 }
  }

  let seat = (await count(tickets(), forEvent(event.id))) + 1
  for (let attempt = 0; attempt < 20; attempt++, seat++) {
    if (seat > event.capacity) return { error: 'This event is full.', status: 409 }
    const token = newToken()
    try {
      const ticket = await tickets().insert({
        event_id: event.id,
        holder_name: holder,
        holder_email: mail || null,
        token_hash: hash(token),
        seat_key: `${event.id}:${seat}`,
        rsvp_key: rsvpKey,
        source,
      })
      return { ticket, token }
    } catch (err) {
      if (!isCode(err, 'row_unique_violation')) throw err
      if (rsvpKey) {
        const [taken] = await tickets().list({ filters: [{ column: 'rsvp_key', op: 'eq', value: rsvpKey }], limit: 1 })
        if (taken) return { error: 'That email already has a ticket for this event.', status: 409 }
      }
    }
  }
  return { error: 'Tickets are being issued faster than we can number them. Try again.', status: 409 }
}

export async function ticketByToken(token) {
  if (!token || token.length < 20) return null
  const [ticket] = await tickets().list({ filters: [{ column: 'token_hash', op: 'eq', value: hash(token) }], limit: 1 })
  return ticket || null
}

export async function revokeTicket(event, ticketId) {
  const ticket = await tickets().get(ticketId).catch((err) => (isCode(err, 'row_not_found') ? null : Promise.reject(err)))
  if (!ticket || ticket.event_id !== event.id) return null
  return tickets().update(ticket.id, { revoked_at: new Date().toISOString() })
}

export async function overview(event) {
  const [list, entries] = await Promise.all([all(tickets(), forEvent(event.id)), all(checkins(), forEvent(event.id))])
  const entered = new Map(entries.map((c) => [c.ticket_id, c]))
  return {
    event: publicEvent(event, true),
    issued: list.filter((t) => !t.revoked_at).length,
    arrived: entries.length,
    tickets: list.map((t) => ({
      id: t.id,
      name: t.holder_name,
      email: t.holder_email,
      source: t.source,
      revoked: Boolean(t.revoked_at),
      arrivedAt: entered.get(t.id)?.created_at || null,
      door: entered.get(t.id)?.staff_name || null,
    })),
    entries: entries.map((c) => c.created_at),
  }
}

export function publicEvent(event, owner = false) {
  const base = {
    id: event.id,
    slug: event.slug,
    title: event.title,
    venue: event.venue,
    about: event.about,
    startsAt: event.starts_at,
    capacity: event.capacity,
    rsvpOpen: event.rsvp_open,
  }
  if (!owner) return base
  return { ...base, staffCodeExpiresAt: event.staff_code_hash ? event.staff_code_expires_at : null }
}

export async function rotateStaffCode(event) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newStaffCode()
    try {
      const updated = await events().update(event.id, {
        staff_code_hash: hash(code),
        staff_code_expires_at: new Date(Date.now() + STAFF_CODE_HOURS * 3600_000).toISOString(),
        staff_code_version: (event.staff_code_version || 0) + 1,
      })
      return { code, event: updated }
    } catch (err) {
      if (!isCode(err, 'row_unique_violation')) throw err
    }
  }
  throw new Error('could not find a free staff code')
}

export async function revokeStaffCode(event) {
  return events().update(event.id, { staff_code_hash: null, staff_code_expires_at: null, staff_code_version: (event.staff_code_version || 0) + 1 })
}

export async function eventByStaffCode(code) {
  const normal = normalizeCode(code)
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normal)) return null
  const [event] = await events().list({ filters: [{ column: 'staff_code_hash', op: 'eq', value: hash(normal) }], limit: 1 })
  if (!event || new Date(event.staff_code_expires_at) < new Date()) return null
  return event
}

export async function staffEvent(session) {
  if (!session) return null
  const event = await events().get(session.e).catch((err) => (isCode(err, 'row_not_found') ? null : Promise.reject(err)))
  if (!event || event.staff_code_version !== session.v || !event.staff_code_hash) return null
  if (new Date(event.staff_code_expires_at) < new Date()) return null
  return event
}

export function tokenFrom(scanned) {
  const text = String(scanned || '').trim()
  const match = text.match(/\/t\/([A-Za-z0-9_-]+)/)
  return match ? match[1] : text
}

export async function checkIn(event, scanned, door) {
  const ticket = await ticketByToken(tokenFrom(scanned))
  if (!ticket || ticket.event_id !== event.id) return { ok: false, reason: 'unknown' }
  if (ticket.revoked_at) return { ok: false, reason: 'revoked', name: ticket.holder_name }
  try {
    const entry = await checkins().insert({ ticket_id: ticket.id, event_id: event.id, staff_name: door })
    return { ok: true, name: ticket.holder_name, at: entry.created_at }
  } catch (err) {
    if (!isCode(err, 'row_unique_violation')) throw err
    const [first] = await checkins().list({ filters: [{ column: 'ticket_id', op: 'eq', value: ticket.id }], limit: 1 })
    return { ok: false, reason: 'used', name: ticket.holder_name, at: first?.created_at, door: first?.staff_name }
  }
}
