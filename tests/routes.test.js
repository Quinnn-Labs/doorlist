import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { createClient, memoryStorage } from 'interlude-sdk'
import { GET as listEvents, POST as createEvent } from '../app/api/events/route.js'
import { GET as getEvent, PATCH as patchEvent } from '../app/api/events/[id]/route.js'
import { GET as exportCsv } from '../app/api/events/[id]/export/route.js'
import { POST as rotateCode } from '../app/api/events/[id]/staff-code/route.js'
import { POST as issue } from '../app/api/events/[id]/tickets/route.js'
import { POST as rsvp } from '../app/api/rsvp/[slug]/route.js'
import { POST as scan } from '../app/api/scan/route.js'
import { POST as join } from '../app/api/staff/route.js'

const base = 'http://doorlist.test'
const users = {}

async function signIn(name) {
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_INTERLUDE_PROJECT_ID,
    publishableKey: process.env.NEXT_PUBLIC_INTERLUDE_PUBLISHABLE_KEY,
    baseUrl: process.env.NEXT_PUBLIC_INTERLUDE_API_URL,
    storage: memoryStorage(),
  })
  const email = `${name}@doorlist.test`
  const password = `${process.env.DOORLIST_SECRET.slice(0, 20)}-${name}`
  await client.auth.signIn({ email, password }).catch(() => client.auth.signUp({ email, password, displayName: name }))
  return client.auth.getAccessToken()
}

const req = (path, { token, method = 'GET', body, cookie } = {}) =>
  new Request(base + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
const ctx = (params) => ({ params: Promise.resolve(params) })

let event
before(async () => {
  users.a = await signIn('organiser-a')
  users.b = await signIn('organiser-b')
  const res = await createEvent(req('/api/events', { token: users.a, method: 'POST', body: { title: '=HYPERLINK("x")', starts_at: new Date(Date.now() + 86400_000).toISOString(), capacity: 50 } }))
  assert.equal(res.status, 201)
  event = (await res.json()).event
})

test('every organiser route needs a signed-in organiser', async () => {
  assert.equal((await listEvents(req('/api/events'))).status, 401)
  assert.equal((await listEvents(req('/api/events', { token: 'not-a-token' }))).status, 401)
  assert.equal((await getEvent(req(`/api/events/${event.id}`), ctx({ id: event.id }))).status, 401)
})

test("one organiser cannot see or change another's event", async () => {
  const id = event.id
  const as = (path, extra) => req(path, { token: users.b, ...extra })
  assert.equal((await getEvent(as(`/api/events/${id}`), ctx({ id }))).status, 404)
  assert.equal((await patchEvent(as(`/api/events/${id}`, { method: 'PATCH', body: { capacity: 1 } }), ctx({ id }))).status, 404)
  assert.equal((await issue(as(`/api/events/${id}/tickets`, { method: 'POST', body: { name: 'Mallory' } }), ctx({ id }))).status, 404)
  assert.equal((await rotateCode(as(`/api/events/${id}/staff-code`, { method: 'POST' }), ctx({ id }))).status, 404)
  assert.equal((await exportCsv(as(`/api/events/${id}/export`), ctx({ id }))).status, 404)
  const { events } = await (await listEvents(as('/api/events'))).json()
  assert.ok(!events.some((e) => e.id === id))
})

test('the door: join with a code, scan once, refuse the second scan and a forged session', async () => {
  const id = event.id
  const { link } = await (await issue(req(`/api/events/${id}/tickets`, { token: users.a, method: 'POST', body: { name: 'Ada' } }), ctx({ id }))).json()
  const { code } = await (await rotateCode(req(`/api/events/${id}/staff-code`, { token: users.a, method: 'POST' }), ctx({ id }))).json()

  assert.equal((await scan(req('/api/scan', { method: 'POST', body: { token: link } }))).status, 401)
  assert.equal((await join(req('/api/staff', { method: 'POST', body: { code: 'AAAA-AAAA' } }))).status, 401)
  const joined = await join(req('/api/staff', { method: 'POST', body: { code, door: 'North' } }))
  assert.equal(joined.status, 200)
  const cookie = joined.headers.get('set-cookie').split(';')[0]
  assert.match(joined.headers.get('set-cookie'), /HttpOnly/)

  const first = await (await scan(req('/api/scan', { method: 'POST', body: { token: link }, cookie }))).json()
  assert.deepEqual([first.ok, first.name], [true, 'Ada'])
  const second = await (await scan(req('/api/scan', { method: 'POST', body: { token: link }, cookie }))).json()
  assert.deepEqual([second.ok, second.reason, second.door], [false, 'used', 'North'])

  const forged = cookie.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A'))
  assert.equal((await scan(req('/api/scan', { method: 'POST', body: { token: link }, cookie: forged }))).status, 401)
})

test('RSVPs respect the switch and never return the private event', async () => {
  const id = event.id
  const ok = await rsvp(req(`/api/rsvp/${event.slug}`, { method: 'POST', body: { name: 'Bo', email: 'bo@example.com' } }), ctx({ slug: event.slug }))
  assert.equal(ok.status, 201)
  assert.match((await ok.json()).link, /\/t\/[A-Za-z0-9_-]{20,}$/)
  await patchEvent(req(`/api/events/${id}`, { token: users.a, method: 'PATCH', body: { rsvp_open: false } }), ctx({ id }))
  const closed = await rsvp(req(`/api/rsvp/${event.slug}`, { method: 'POST', body: { name: 'Cy', email: 'cy@example.com' } }), ctx({ slug: event.slug }))
  assert.equal(closed.status, 409)
})

test('the guest export cannot smuggle spreadsheet formulas', async () => {
  const id = event.id
  await issue(req(`/api/events/${id}/tickets`, { token: users.a, method: 'POST', body: { name: '=cmd|"/c calc"!A1' } }), ctx({ id }))
  const csv = await (await exportCsv(req(`/api/events/${id}/export`, { token: users.a }), ctx({ id }))).text()
  assert.match(csv, /^name,email,source,status,arrived_at,door\n/)
  assert.ok(csv.includes(`"'=cmd|""/c calc""!A1"`))
  assert.ok(!/\n=/.test(csv))
})
