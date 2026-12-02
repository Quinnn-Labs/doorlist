'use client'

import { useState } from 'react'

export default function Rsvp({ slug }) {
  const [form, setForm] = useState({ name: '', email: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = await fetch(`/api/rsvp/${slug}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    if (res?.ok) return window.location.assign(data.link)
    setError(data?.error || 'Could not reach the server. Try again.')
    setBusy(false)
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">Your name
        <input className="input" required maxLength={120} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label className="field">Email
        <input className="input" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn stamp block" disabled={busy}>{busy ? 'Getting your ticket…' : 'Get my ticket'}</button>
      <p className="note">Your ticket opens next. Bookmark it or add it to your home screen; the link is the ticket.</p>
    </form>
  )
}
