import { createClient } from 'interlude-sdk'

let settings = { providers: [] }
let client

export function configure(value) {
  settings = value
}

export const providers = () => settings.providers

export function interlude() {
  client ??= createClient({ projectId: settings.projectId, publishableKey: settings.publishableKey, baseUrl: settings.baseUrl })
  return client
}

export class Unauthorized extends Error {}

export async function api(path, { method = 'GET', body } = {}) {
  const token = await interlude().auth.getAccessToken()
  if (!token) throw new Unauthorized('Sign in again.')
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401) throw new Unauthorized('Sign in again.')
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong.')
  return data
}

export async function download(path) {
  const token = await interlude().auth.getAccessToken()
  const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Export failed.')
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || 'guests.csv'
  const url = URL.createObjectURL(await res.blob())
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  URL.revokeObjectURL(url)
}
