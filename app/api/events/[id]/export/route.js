import { overview } from '../../../../../lib/doorlist.js'
import { withOwnedEvent } from '../../../../../lib/http.js'
import { failure } from '../../../../../lib/server.js'

const cell = (v) => {
  const s = v == null ? '' : String(v)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function GET(request, { params }) {
  return withOwnedEvent(request, params, async (event) => {
    try {
      const { tickets } = await overview(event)
      const rows = [['name', 'email', 'source', 'status', 'arrived_at', 'door']]
      for (const t of tickets) rows.push([t.name, t.email, t.source, t.revoked ? 'revoked' : t.arrivedAt ? 'arrived' : 'expected', t.arrivedAt, t.door])
      return new Response(rows.map((r) => r.map(cell).join(',')).join('\n') + '\n', {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${event.slug}-guests.csv"`,
          'Cache-Control': 'no-store',
        },
      })
    } catch (err) {
      return failure(err)
    }
  })
}
