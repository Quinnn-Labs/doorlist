import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { checkIn, createEvent, eventByStaffCode, issueTicket, ownedEvent, overview, revokeStaffCode, revokeTicket, rotateStaffCode, staffEvent } from '../lib/doorlist.js'

const owner = randomUUID()
const stranger = randomUUID()
const at = new Date(Date.now() + 86400_000).toISOString()

async function freshEvent(capacity = 100) {
  const { event, error } = await createEvent(owner, { title: 'Test Night', starts_at: at, capacity, venue: 'Hall A' })
  assert.equal(error, undefined)
  return event
}

test('fifty simultaneous scans of one ticket admit exactly one person', async () => {
  const event = await freshEvent()
  const { token } = await issueTicket(event, { name: 'Ada', source: 'issued' })
  const results = await Promise.all(Array.from({ length: 50 }, (_, i) => checkIn(event, token, `Door ${i % 3}`)))
  assert.equal(results.filter((r) => r.ok).length, 1)
  const refused = results.filter((r) => !r.ok)
  assert.equal(refused.length, 49)
  assert.ok(refused.every((r) => r.reason === 'used' && r.at && r.name === 'Ada'))
  assert.equal((await overview(event)).arrived, 1)
})

test('a scanned link works as well as a bare token', async () => {
  const event = await freshEvent()
  const { token } = await issueTicket(event, { name: 'Bo', source: 'issued' })
  assert.equal((await checkIn(event, `https://doorlist.example/t/${token}`, 'Door')).ok, true)
})

test('a ticket for another event, a forged token and a revoked ticket are refused', async () => {
  const a = await freshEvent()
  const b = await freshEvent()
  const { token } = await issueTicket(a, { name: 'Cy', source: 'issued' })
  assert.deepEqual(await checkIn(b, token, 'Door'), { ok: false, reason: 'unknown' })
  assert.deepEqual(await checkIn(a, 'not-a-real-token-at-all-000000', 'Door'), { ok: false, reason: 'unknown' })
  const { ticket, token: second } = await issueTicket(a, { name: 'Di', source: 'issued' })
  await revokeTicket(a, ticket.id)
  assert.equal((await checkIn(a, second, 'Door')).reason, 'revoked')
})

test('capacity is enforced, even with many requests at once', async () => {
  const event = await freshEvent(5)
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => issueTicket(event, { name: `Guest ${i}`, source: 'rsvp' })))
  assert.equal(results.filter((r) => r.ticket).length, 5)
  assert.ok(results.filter((r) => !r.ticket).every((r) => r.status === 409))
})

test('one email gets one RSVP per event', async () => {
  const event = await freshEvent()
  const first = await issueTicket(event, { name: 'Eve', email: 'Eve@Example.com', source: 'rsvp' })
  const again = await issueTicket(event, { name: 'Eve', email: 'eve@example.com ', source: 'rsvp' })
  assert.ok(first.ticket)
  assert.equal(again.status, 409)
})

test('organisers only ever see their own events', async () => {
  const event = await freshEvent()
  assert.equal((await ownedEvent(event.id, owner)).id, event.id)
  assert.equal(await ownedEvent(event.id, stranger), null)
  assert.equal(await ownedEvent('not-a-uuid', owner), null)
})

test('staff codes join one event, expire with rotation and stop working when revoked', async () => {
  const event = await freshEvent()
  const { code, event: withCode } = await rotateStaffCode(event)
  assert.equal((await eventByStaffCode(code.toLowerCase().replace('-', ' '))).id, event.id)
  const session = { e: event.id, v: withCode.staff_code_version }
  assert.ok(await staffEvent(session))
  const { code: next } = await rotateStaffCode(withCode)
  assert.equal(await eventByStaffCode(code), null)
  assert.equal(await staffEvent(session), null)
  await revokeStaffCode(await ownedEvent(event.id, owner))
  assert.equal(await eventByStaffCode(next), null)
})
