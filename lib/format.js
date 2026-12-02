const zone = undefined

export const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: zone })
export const time = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone })
export const when = (iso) => `${day(iso)} · ${time(iso)}`
export const dateBlock = (iso) => {
  const d = new Date(iso)
  return { month: d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase(), date: d.getDate() }
}
export const isPast = (iso, graceHours = 0) => new Date(iso).getTime() < Date.now() - graceHours * 3600_000

export const toLocalInput = (iso) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
