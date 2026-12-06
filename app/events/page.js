'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Bar, useOrganizer } from '../../components/Organizer.js'
import { api, Unauthorized } from '../../lib/client.js'
import { dateBlock, isPast, when } from '../../lib/format.js'

const blank = { title: '', starts_at: '', venue: '', capacity: 100, about: '' }

export default function Events() {
  const user = useOrganizer()
  const router = useRouter()
  const [events, setEvents] = useState(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    api('/api/events').then((d) => setEvents(d.events)).catch((err) => (err instanceof Unauthorized ? router.replace('/login') : setError(err.message)))
  }, [user, router])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function create(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { event } = await api('/api/events', {
        method: 'POST',
        body: { ...form, capacity: Number(form.capacity), starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : '' },
      })
      router.push(`/events/${event.id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const upcoming = events?.filter((e) => !isPast(e.startsAt, 12)) ?? []
  const past = events?.filter((e) => !upcoming.includes(e)).reverse() ?? []

  return (
    <>
      <Bar user={user} />
      <main className="wrap">
        <div className="page-head">
          <h1>Your events</h1>
          {!creating && <button className="btn stamp" onClick={() => setCreating(true)}>New event <span aria-hidden="true">+</span></button>}
        </div>

        {creating && (
          <form className="panel form sheet" onSubmit={create}>
            <label className="field">Name
              <input className="input" required maxLength={120} value={form.title} onChange={set('title')} placeholder="Rooftop Sessions" autoFocus />
            </label>
            <div className="row">
              <label className="field">Starts
                <input className="input" type="datetime-local" required value={form.starts_at} onChange={set('starts_at')} />
              </label>
              <label className="field">Capacity
                <input className="input" type="number" min={1} max={100000} required value={form.capacity} onChange={set('capacity')} />
              </label>
            </div>
            <label className="field">Venue
              <input className="input" maxLength={160} value={form.venue} onChange={set('venue')} placeholder="12 Admiralty Way, Lekki" />
            </label>
            <label className="field">About <span className="muted small">shown on the public page</span>
              <textarea className="input" maxLength={2000} value={form.about} onChange={set('about')} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create event'}</button>
              <button type="button" className="btn ghost" onClick={() => { setCreating(false); setError('') }}>Cancel</button>
            </div>
          </form>
        )}

        {!creating && error && <p className="error">{error}</p>}
        {events === null && !error && <p className="muted">Loading…</p>}
        {events?.length === 0 && !creating && (
          <div className="empty">
            <h2>No events yet</h2>
            <p className="muted" style={{ marginBottom: 20 }}>Create one, share its link, and tickets start arriving.</p>
            <button className="btn stamp" onClick={() => setCreating(true)}>Create your first event</button>
          </div>
        )}
        {upcoming.length > 0 && <List events={upcoming} />}
        {past.length > 0 && (
          <>
            <p className="eyebrow" style={{ margin: '10px 0 14px' }}>Past</p>
            <List events={past} past />
          </>
        )}
      </main>
    </>
  )
}

function List({ events, past = false }) {
  return (
    <div className={past ? 'events past' : 'events'}>
      {events.map((e) => {
        const d = dateBlock(e.startsAt)
        return (
          <Link key={e.id} href={`/events/${e.id}`} className="stub event-card">
            <div className="date"><span className="eyebrow">{d.month}</span><b>{d.date}</b></div>
            <div className="body">
              <h3>{e.title}</h3>
              <p className="muted small">{when(e.startsAt)}{e.venue ? ` · ${e.venue}` : ''}</p>
              <p className="mono small muted">{e.capacity.toLocaleString()} capacity</p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
