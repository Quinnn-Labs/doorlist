'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { interlude } from '../lib/client.js'

export function useOrganizer() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  useEffect(() => {
    const client = interlude()
    let live = true
    client.auth.ready.then(() => {
      if (!live) return
      if (!client.auth.user) router.replace('/login')
      else setUser(client.auth.user)
    })
    const stop = client.auth.onChange((u) => {
      if (!u) router.replace('/login')
      setUser(u)
    })
    return () => {
      live = false
      stop()
    }
  }, [router])
  return user
}

export function Bar({ user }) {
  const router = useRouter()
  async function signOut() {
    await interlude().auth.signOut()
    router.replace('/')
  }
  return (
    <header className="bar">
      <Link href="/events" className="mark">Doorlist</Link>
      {user && (
        <div className="bar-right">
          <span className="muted small">{user.email}</span>
          <button className="btn ghost sm" onClick={signOut}>Sign out</button>
        </div>
      )}
    </header>
  )
}
