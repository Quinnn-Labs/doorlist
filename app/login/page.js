'use client'

import { InterludeError } from 'interlude-sdk'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Providers from '../../components/Providers.js'
import { interlude } from '../../lib/client.js'

const messages = {
  invalid_credentials: 'That email and password do not match.',
  email_already_exists: 'An account already uses that email. Sign in instead.',
  user_disabled: 'This account has been disabled.',
  rate_limited: 'Too many attempts. Wait a few minutes and try again.',
  network_error: 'Could not reach the server. Check your connection.',
}

export default function Login() {
  const router = useRouter()
  const [mode, setMode] = useState('in')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const client = interlude()
    client.auth.ready.then(() => client.auth.user && router.replace('/events'))
  }, [router])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (mode === 'up' && form.password.length < 8) return setError('Use at least 8 characters for the password.')
    setBusy(true)
    try {
      const auth = interlude().auth
      if (mode === 'up') await auth.signUp({ email: form.email, password: form.password, displayName: form.name || undefined })
      else await auth.signIn({ email: form.email, password: form.password })
      router.push('/events')
    } catch (err) {
      setError((err instanceof InterludeError && messages[err.code]) || err.message || 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <>
      <header className="bar"><Link href="/" className="mark">Doorlist</Link></header>
      <main className="narrow auth">
        <h1 className="serif" style={{ fontSize: 46, lineHeight: 1 }}>{mode === 'in' ? 'Welcome back.' : 'Run the door.'}</h1>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'in'} onClick={() => setMode('in')}>Sign in</button>
          <button role="tab" aria-selected={mode === 'up'} onClick={() => setMode('up')}>Create account</button>
        </div>
        <Providers />
        <form className="form" onSubmit={submit}>
          {mode === 'up' && (
            <label className="field">Your name
              <input className="input" value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} />
            </label>
          )}
          <label className="field">Email
            <input className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
          </label>
          <label className="field">Password
            <input className="input" type="password" required value={form.password} onChange={set('password')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn block" disabled={busy} aria-live="polite">
            {busy && <span className="loading-spinner" aria-hidden="true" />}
            {busy ? mode === 'in' ? 'Signing in…' : 'Creating account…' : mode === 'in' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </main>
    </>
  )
}
