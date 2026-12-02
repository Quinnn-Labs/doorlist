import Link from 'next/link'
import { notFound } from 'next/navigation'
import Qr from '../../../components/Qr.js'
import { ticketByToken } from '../../../lib/doorlist.js'
import { when } from '../../../lib/format.js'
import { checkins, events } from '../../../lib/server.js'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Your ticket', robots: { index: false } }

export default async function Ticket({ params }) {
  const { token } = await params
  const ticket = await ticketByToken(token)
  if (!ticket) notFound()
  const [event, [entry]] = await Promise.all([
    events().get(ticket.event_id),
    checkins().list({ filters: [{ column: 'ticket_id', op: 'eq', value: ticket.id }], limit: 1 }),
  ])
  const state = ticket.revoked_at ? 'revoked' : entry ? 'used' : 'valid'

  return (
    <>
      <header className="bar"><Link href="/" className="mark">Doorlist</Link></header>
      <main className="narrow public">
        <article className={`stub ticket ${state !== 'valid' ? 'used' : ''}`}>
          <p className="eyebrow" style={{ color: state === 'valid' ? 'var(--stamp)' : 'var(--muted)' }}>
            {state === 'valid' ? 'Admit one' : state === 'used' ? `Used at ${when(entry.created_at)}` : 'Revoked'}
          </p>
          <h1 className="serif" style={{ fontSize: 34, lineHeight: 1.05, margin: '10px 0 4px' }}>{event.title}</h1>
          <p className="mono small muted">{when(event.starts_at)}</p>
          {event.venue && <p className="small muted">{event.venue}</p>}
          <Qr value={token} label="Ticket QR code" />
          <hr className="perf" style={{ margin: '18px -24px' }} />
          <p className="eyebrow">Guest</p>
          <p className="holder" style={{ marginTop: 6 }}>{ticket.holder_name}</p>
          <p className="note" style={{ marginTop: 16 }}>
            {state === 'valid' ? 'Show this at the door. Turn your screen brightness up.' : state === 'used' ? 'This ticket has already been scanned in.' : 'This ticket was cancelled by the organiser.'}
          </p>
        </article>
      </main>
    </>
  )
}
