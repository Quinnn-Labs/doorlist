import Link from 'next/link'
import { notFound } from 'next/navigation'
import Rsvp from '../../../components/Rsvp.js'
import { eventBySlug, publicEvent } from '../../../lib/doorlist.js'
import { isPast, when } from '../../../lib/format.js'

export const dynamic = 'force-dynamic'

async function load(params) {
  const { slug } = await params
  const event = await eventBySlug(slug)
  return event ? publicEvent(event) : null
}

export async function generateMetadata({ params }) {
  const event = await load(params)
  return event ? { title: event.title, description: `${when(event.startsAt)}${event.venue ? ` at ${event.venue}` : ''}` } : {}
}

export default async function PublicEvent({ params }) {
  const event = await load(params)
  if (!event) notFound()
  const past = isPast(event.startsAt, 6)
  return (
    <>
      <header className="bar"><Link href="/" className="mark">Doorlist</Link></header>
      <main className="narrow public">
        <article className="stub poster">
          <p className="eyebrow" style={{ color: 'var(--stamp)' }}>You’re invited</p>
          <h1>{event.title}</h1>
          <div className="meta">
            <span className="mono">{when(event.startsAt)}</span>
            {event.venue && <span className="muted">{event.venue}</span>}
          </div>
          {event.about && <p className="about">{event.about}</p>}
          <hr className="perf" style={{ margin: '26px -26px' }} />
          {past ? <p className="muted">This event has already happened.</p>
            : event.rsvpOpen ? <Rsvp slug={event.slug} />
              : <p className="muted">RSVPs are closed. If you have a ticket, open the link you were sent.</p>}
        </article>
      </main>
    </>
  )
}
