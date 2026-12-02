'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { interlude } from '../../../lib/client.js'

let pending

export default function Callback() {
  const router = useRouter()
  const [error, setError] = useState('')

  useEffect(() => {
    pending ??= interlude().auth.completeSignIn()
    pending
      .then((user) => (user ? router.replace('/events') : setError('This sign-in link has no code. Start again.')))
      .catch(() => setError('That sign-in expired or was already used. Start again.'))
  }, [router])

  return (
    <>
      <header className="bar"><Link href="/" className="mark">Doorlist</Link></header>
      <main className="narrow auth">
        {error ? (
          <>
            <h1 className="serif" style={{ fontSize: 40, lineHeight: 1.05 }}>Not signed in.</h1>
            <p className="muted" style={{ margin: '12px 0 24px' }}>{error}</p>
            <Link href="/login" className="btn block">Back to sign in</Link>
          </>
        ) : (
          <p className="muted" role="status">Signing you in…</p>
        )}
      </main>
    </>
  )
}
