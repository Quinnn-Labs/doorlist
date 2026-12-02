'use client'

import { interlude } from '../lib/client.js'

const enabled = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS || '').split(',').map((p) => p.trim().toLowerCase())

const google = (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
    <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33Z" />
    <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
  </svg>
)

const apple = (
  <svg width="16" height="18" viewBox="0 0 814 1000" aria-hidden="true">
    <path fill="currentColor" d="M788 341c-6 4-108 62-108 190 0 149 131 201 135 203-1 3-21 72-69 142-43 62-88 123-156 123s-86-40-164-40c-77 0-104 41-166 41s-106-57-156-127C46 790 0 663 0 543c0-194 126-297 250-297 66 0 121 43 162 43 40 0 102-46 177-46 29 0 131 3 199 98ZM554 159c31-37 53-88 53-139 0-7-1-14-2-20-50 2-110 34-146 76-28 32-55 83-55 135 0 8 1 16 2 18 3 1 9 1 14 1 45 0 102-30 134-71Z" />
  </svg>
)

const all = [
  { id: 'google', label: 'Continue with Google', icon: google, go: (auth, opts) => auth.signInWithGoogle(opts) },
  { id: 'apple', label: 'Continue with Apple', icon: apple, go: (auth, opts) => auth.signInWithApple(opts) },
]

export default function Providers() {
  const shown = all.filter((p) => enabled.includes(p.id))
  if (!shown.length) return null
  const start = (p) => p.go(interlude().auth, { redirectTo: `${location.origin}/auth/callback` })
  return (
    <>
      <div className="providers">
        {shown.map((p) => (
          <button key={p.id} type="button" className={`btn block provider ${p.id}`} onClick={() => start(p)}>
            {p.icon}{p.label}
          </button>
        ))}
      </div>
      <div className="or"><span>or with email</span></div>
    </>
  )
}
