'use client'

import jsQR from 'jsqr'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { time } from '../../lib/format.js'

export default function Scan() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    fetch('/api/staff').then(async (r) => setSession(r.ok ? await r.json() : null)).catch(() => setSession(null))
  }, [])

  if (session === undefined) return <main className="scan" />
  return session ? <Scanner session={session} onLeave={() => setSession(null)} /> : <Join onJoin={setSession} />
}

function Join({ onJoin }) {
  const [code, setCode] = useState('')
  const [door, setDoor] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function join(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = await fetch('/api/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, door }) }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    if (res?.ok) return onJoin(data)
    setError(data?.error || 'Could not reach the server.')
    setBusy(false)
  }

  return (
    <>
      <header className="bar"><Link href="/" className="mark">Doorlist</Link></header>
      <main className="narrow auth">
        <h1 className="serif" style={{ fontSize: 46, lineHeight: 1 }}>Working the door.</h1>
        <p className="muted" style={{ margin: '12px 0 26px' }}>Enter the staff code from the organiser. This phone becomes a scanner for their event.</p>
        <form className="form" onSubmit={join}>
          <label className="field">Staff code
            <input className="input mono" required autoCapitalize="characters" autoComplete="off" placeholder="XXXX-XXXX" maxLength={12}
              style={{ fontSize: 22, letterSpacing: '0.12em', height: 56 }} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <label className="field">Which door? <span className="muted small">shown next to each entry</span>
            <input className="input" maxLength={40} placeholder="Main entrance" value={door} onChange={(e) => setDoor(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn block" disabled={busy}>{busy ? 'Joining…' : 'Start scanning'}</button>
        </form>
      </main>
    </>
  )
}

const verdicts = {
  ok: (r) => ({ tone: 'go', big: 'Welcome', who: r.name, why: 'Admitted' }),
  used: (r) => ({ tone: 'stop', big: 'Already used', who: r.name, why: `In at ${time(r.at)}${r.door ? ` · ${r.door}` : ''}` }),
  revoked: (r) => ({ tone: 'stop', big: 'Revoked', who: r.name, why: 'Cancelled by the organiser' }),
  unknown: () => ({ tone: 'stop', big: 'Not valid', who: '', why: 'Not a ticket for this event' }),
}

function Scanner({ session, onLeave }) {
  const video = useRef(null)
  const canvas = useRef(null)
  const recent = useRef(new Map())
  const busy = useRef(false)
  const [verdict, setVerdict] = useState(null)
  const [camera, setCamera] = useState('starting')
  const [manual, setManual] = useState('')
  const [count, setCount] = useState(0)

  const submit = useCallback(async (raw) => {
    const token = String(raw || '').trim()
    if (!token || busy.current) return
    const last = recent.current.get(token)
    if (last && Date.now() - last < 4000) return
    recent.current.set(token, Date.now())
    busy.current = true
    setVerdict({ tone: 'wait', big: 'Checking…', who: '', why: '' })
    try {
      const res = await fetch('/api/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) return onLeave()
      if (!res.ok) setVerdict({ tone: 'stop', big: 'Try again', who: '', why: data.error || 'The server did not answer.' })
      else {
        setVerdict((data.ok ? verdicts.ok : verdicts[data.reason] || verdicts.unknown)(data))
        if (data.ok) setCount((n) => n + 1)
        navigator.vibrate?.(data.ok ? 60 : [120, 60, 120])
      }
    } catch {
      setVerdict({ tone: 'stop', big: 'No connection', who: '', why: 'Check the network and scan again.' })
    } finally {
      busy.current = false
      setTimeout(() => setVerdict(null), 1800)
    }
  }, [onLeave])

  useEffect(() => {
    let stream
    let frame
    let stopped = false
    const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null

    async function tick() {
      if (stopped) return
      const v = video.current
      if (v && v.readyState >= 2 && !busy.current) {
        try {
          let value = null
          if (detector) value = (await detector.detect(v))[0]?.rawValue
          else {
            const c = canvas.current
            const w = 480
            const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360
            c.width = w
            c.height = h
            const ctx = c.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(v, 0, 0, w, h)
            value = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })?.data
          }
          if (value) submit(value)
        } catch {}
      }
      frame = setTimeout(tick, 180)
    }

    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        stream = s
        if (stopped) return s.getTracks().forEach((t) => t.stop())
        video.current.srcObject = s
        return video.current.play().then(() => { setCamera('on'); tick() })
      })
      .catch(() => setCamera('off'))

    return () => {
      stopped = true
      clearTimeout(frame)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [submit])

  async function leave() {
    await fetch('/api/staff', { method: 'DELETE' })
    onLeave()
  }

  return (
    <main className="scan">
      <div className="scan-top">
        <div><b>{session.event.title}</b><div style={{ opacity: 0.6 }}>{session.door} · {count} admitted here</div></div>
        <button className="link" style={{ color: 'inherit' }} onClick={leave}>Leave</button>
      </div>
      <div className="viewport">
        <video ref={video} playsInline muted />
        <canvas ref={canvas} hidden />
        {camera === 'on' && <div className="reticle" />}
        {camera === 'off' && (
          <div className="verdict wait" style={{ animation: 'none' }}>
            <div className="big" style={{ fontSize: 40 }}>No camera</div>
            <div className="why">Allow camera access, or type the ticket code below.</div>
          </div>
        )}
        {verdict && (
          <div className={`verdict ${verdict.tone}`} role="status">
            <div className="big">{verdict.big}</div>
            {verdict.who && <div className="who">{verdict.who}</div>}
            {verdict.why && <div className="why">{verdict.why}</div>}
          </div>
        )}
      </div>
      <form className="scan-foot" onSubmit={(e) => { e.preventDefault(); recent.current.delete(manual.trim()); submit(manual); setManual('') }}>
        <input className="input mono" placeholder="Or paste a ticket link" value={manual} onChange={(e) => setManual(e.target.value)} />
        <button className="btn">Check</button>
      </form>
    </main>
  )
}
