'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, useOrganizer } from '../../../components/Organizer.js'
import { api, download, Unauthorized } from '../../../lib/client.js'
import { isPast, time, toLocalInput, when } from '../../../lib/format.js'

export default function EventDashboard() {
  const user = useOrganizer()
  const router = useRouter()
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await api(`/api/events/${id}`))
      setError('')
    } catch (err) {
      if (err instanceof Unauthorized) router.replace('/login')
      else setError(err.message)
    }
  }, [id, router])

  useEffect(() => {
    if (!user) return
    Promise.resolve().then(load)
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), 3000)
    return () => clearInterval(timer)
  }, [user, load])

  if (!data) {
    return (
      <>
        <Bar user={user} />
        <main className="wrap"><p className={error ? 'error' : 'muted'} style={{ paddingTop: 40 }}>{error || 'Loading…'}</p></main>
      </>
    )
  }

  const { event } = data
  return (
    <>
      <Bar user={user} />
      <main className="wrap">
        <div className="page-head">
          <div>
            <Link href="/events" className="small muted back">← All events</Link>
            <h1 style={{ marginTop: 10 }}>{event.title}</h1>
            <p className="muted" style={{ marginTop: 8 }}>{when(event.startsAt)}{event.venue ? ` · ${event.venue}` : ''}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <a className="btn ghost sm" href={`/e/${event.slug}`} target="_blank" rel="noreferrer">Public page</a>
            <button className="btn ghost sm" onClick={() => download(`/api/events/${id}/export`).catch((e) => setError(e.message))}>Export CSV</button>
          </div>
        </div>
        {error && <p className="error" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="dash">
          <div className="stack">
            <Numbers data={data} />
            <Guests tickets={data.tickets} eventId={id} reload={load} />
          </div>
          <div className="stack">
            <Door event={event} eventId={id} reload={load} />
            <Issue eventId={id} reload={load} />
            <Settings event={event} eventId={id} reload={load} />
          </div>
        </div>
      </main>
    </>
  )
}

function Numbers({ data }) {
  const { arrived, issued, event, entries } = data
  const buckets = useMemo(() => {
    if (!entries.length) return []
    const step = 15 * 60_000
    const times = entries.map((e) => new Date(e).getTime())
    const start = Math.floor(Math.min(...times) / step) * step
    const count = Math.min(48, Math.floor((Math.max(...times) - start) / step) + 1)
    const out = Array(count).fill(0)
    for (const t of times) out[Math.min(count - 1, Math.floor((t - start) / step))]++
    return out.map((n, i) => ({ n, at: new Date(start + i * step).toISOString() }))
  }, [entries])
  const peak = Math.max(1, ...buckets.map((b) => b.n))
  const pct = issued ? Math.round((arrived / issued) * 100) : 0

  return (
    <section className="panel" style={{ padding: 0 }}>
      <div className="stats">
        <div><span className="eyebrow">Arrived</span><b>{arrived}</b></div>
        <div><span className="eyebrow">Tickets</span><b>{issued}</b></div>
        <div><span className="eyebrow">Capacity</span><b>{event.capacity}</b></div>
      </div>
      <div style={{ padding: '0 20px 20px' }}>
        <div className="meter" title={`${pct}% of ticket holders have arrived`}><span style={{ width: `${pct}%` }} /></div>
        <p className="small muted" style={{ marginTop: 8 }}>{pct}% of ticket holders are in. {Math.max(0, event.capacity - issued)} tickets left.</p>
        {buckets.length > 0 && (
          <>
            <div className="chart" aria-label="Arrivals every 15 minutes">
              {buckets.map((b) => (
                <span key={b.at} className={b.n ? '' : 'zero'} style={{ height: `${(b.n / peak) * 100}%` }} title={`${time(b.at)}: ${b.n}`} />
              ))}
            </div>
            <div className="small muted mono" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
              <span>{time(buckets[0].at)}</span><span>arrivals per 15 min</span><span>{time(buckets.at(-1).at)}</span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function Guests({ tickets, eventId, reload }) {
  const [query, setQuery] = useState('')
  const [show, setShow] = useState('all')
  const [busy, setBusy] = useState(null)
  const rows = tickets
    .filter((t) => show === 'all' || (show === 'in' ? t.arrivedAt : !t.arrivedAt && !t.revoked))
    .filter((t) => !query || `${t.name} ${t.email || ''}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (b.arrivedAt || '').localeCompare(a.arrivedAt || '') || a.name.localeCompare(b.name))

  async function revoke(t) {
    if (!window.confirm(`Revoke ${t.name}'s ticket? It will be refused at the door.`)) return
    setBusy(t.id)
    await api(`/api/events/${eventId}/tickets/${t.id}`, { method: 'DELETE' }).catch((e) => alert(e.message))
    setBusy(null)
    reload()
  }

  return (
    <section className="panel">
      <div className="toolbar">
        <input className="input" placeholder="Search guests" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="seg">
          {[['all', 'All'], ['in', 'Arrived'], ['out', 'Expected']].map(([k, label]) => (
            <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{label}</button>
          ))}
        </div>
      </div>
      {tickets.length === 0 ? (
        <p className="muted" style={{ padding: '24px 0' }}>No tickets yet. Share the public page or issue one on the right.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="guests">
            <thead><tr><th>Guest</th><th className="hide-sm">Source</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className={t.revoked ? 'out' : ''}>
                  <td><div style={{ fontWeight: 600 }}>{t.name}</div>{t.email && <div className="muted small">{t.email}</div>}</td>
                  <td className="hide-sm muted">{t.source === 'rsvp' ? 'RSVP' : 'Issued'}</td>
                  <td>
                    {t.revoked ? <span className="pill off">REVOKED</span>
                      : t.arrivedAt ? <span className="pill in">IN {time(t.arrivedAt)}{t.door ? ` · ${t.door}` : ''}</span>
                        : <span className="pill">EXPECTED</span>}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {!t.revoked && !t.arrivedAt && <button className="link danger small" disabled={busy === t.id} onClick={() => revoke(t)}>Revoke</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="muted small" style={{ padding: '16px 8px' }}>Nobody matches.</p>}
        </div>
      )}
    </section>
  )
}

function Door({ event, eventId, reload }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const active = event.staffCodeExpiresAt && !isPast(event.staffCodeExpiresAt)

  async function rotate() {
    setBusy(true)
    try {
      setCode((await api(`/api/events/${eventId}/staff-code`, { method: 'POST' })).code)
      reload()
    } finally {
      setBusy(false)
    }
  }
  async function revoke() {
    if (!window.confirm('Sign every scanner out of this event?')) return
    setBusy(true)
    await api(`/api/events/${eventId}/staff-code`, { method: 'DELETE' })
    setCode('')
    setBusy(false)
    reload()
  }

  return (
    <section className="panel">
      <p className="eyebrow">Door staff</p>
      {code ? (
        <>
          <div className="code">{code}</div>
          <p className="note">Staff open <b>{typeof window !== 'undefined' ? window.location.host : ''}/scan</b> and enter this code. It works until {when(event.staffCodeExpiresAt)} and is shown only once.</p>
        </>
      ) : (
        <p className="note" style={{ margin: '10px 0 14px' }}>
          {active ? `A staff code is active until ${when(event.staffCodeExpiresAt)}. Make a new one to see it again; the old one stops working.` : 'Make a code for the people scanning tickets. Each code lasts 24 hours.'}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        <button className="btn sm" disabled={busy} onClick={rotate}>{active ? 'New code' : 'Make a staff code'}</button>
        {active && <button className="btn ghost sm" disabled={busy} onClick={revoke}>Sign scanners out</button>}
      </div>
    </section>
  )
}

function Issue({ eventId, reload }) {
  const [form, setForm] = useState({ name: '', email: '' })
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function issue(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setLink((await api(`/api/events/${eventId}/tickets`, { method: 'POST', body: form })).link)
      setForm({ name: '', email: '' })
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <p className="eyebrow" style={{ marginBottom: 12 }}>Issue a ticket</p>
      <form className="form" onSubmit={issue}>
        <input className="input" required placeholder="Guest name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        {error && <p className="error">{error}</p>}
        <button className="btn sm" disabled={busy}>{busy ? 'Issuing…' : 'Issue ticket'}</button>
      </form>
      {link && (
        <div style={{ marginTop: 14 }}>
          <p className="note" style={{ marginBottom: 6 }}>Send this link to the guest. It is their ticket and is shown only now.</p>
          <div className="copy">
            <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} />
            <button className="btn ghost sm" onClick={() => navigator.clipboard.writeText(link)}>Copy</button>
          </div>
        </div>
      )}
    </section>
  )
}

function Settings({ event, eventId, reload }) {
  const [form, setForm] = useState({ title: event.title, starts_at: toLocalInput(event.startsAt), venue: event.venue || '', capacity: event.capacity, about: event.about || '' })
  const [state, setState] = useState('')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function toggleRsvp() {
    await api(`/api/events/${eventId}`, { method: 'PATCH', body: { rsvp_open: !event.rsvpOpen } }).catch((e) => setState(e.message))
    reload()
  }
  async function save(e) {
    e.preventDefault()
    setState('Saving…')
    try {
      await api(`/api/events/${eventId}`, { method: 'PATCH', body: { ...form, capacity: Number(form.capacity), starts_at: new Date(form.starts_at).toISOString() } })
      setState('Saved.')
      reload()
    } catch (err) {
      setState(err.message)
    }
  }

  return (
    <section className="panel">
      <div className="toggle">
        <div>
          <p style={{ fontWeight: 600 }}>Public RSVPs</p>
          <p className="note">{event.rsvpOpen ? 'Anyone with the link can claim a ticket.' : 'The public page shows the event but takes no RSVPs.'}</p>
        </div>
        <button className="switch" role="switch" aria-checked={event.rsvpOpen} aria-label="Public RSVPs" onClick={toggleRsvp} />
      </div>
      <details style={{ marginTop: 16 }}>
        <summary className="small" style={{ cursor: 'pointer' }}>Edit event details</summary>
        <form className="form" style={{ marginTop: 12 }} onSubmit={save}>
          <input className="input" required maxLength={120} value={form.title} onChange={set('title')} />
          <input className="input" type="datetime-local" required value={form.starts_at} onChange={set('starts_at')} />
          <input className="input" maxLength={160} placeholder="Venue" value={form.venue} onChange={set('venue')} />
          <input className="input" type="number" min={1} max={100000} required value={form.capacity} onChange={set('capacity')} />
          <textarea className="input" maxLength={2000} placeholder="About" value={form.about} onChange={set('about')} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="btn sm">Save</button>
            <span className="small muted">{state}</span>
          </div>
        </form>
      </details>
    </section>
  )
}
