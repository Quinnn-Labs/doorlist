const windows = new Map()

export function allow(request, bucket, max, windowMs) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  const key = `${bucket}:${ip}`
  const now = Date.now()
  const w = windows.get(key)
  if (!w || now - w.start > windowMs) {
    if (windows.size > 20000) windows.clear()
    windows.set(key, { start: now, count: 1 })
    return true
  }
  w.count += 1
  return w.count <= max
}
