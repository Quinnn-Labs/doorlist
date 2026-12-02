import Link from 'next/link'

export default function Home() {
  return (
    <>
      <header className="bar">
        <span className="mark">Doorlist</span>
        <Link href="/login" className="link">Sign in</Link>
      </header>
      <main className="wrap">
        <section className="hero">
          <div>
            <h1 className="serif">Every ticket gets in <em>once.</em></h1>
            <p className="lede">
              Tickets and door check-in for small events. Hand out links, scan them on any phone at the door,
              and watch the room fill up. A ticket scanned twice, on two phones at the same moment, still gets in once.
            </p>
            <div className="actions">
              <Link href="/login" className="btn">Organise an event</Link>
              <Link href="/scan" className="btn ghost">I’m working the door</Link>
            </div>
          </div>
          <div className="stub sample" aria-hidden="true">
            <div className="admit">ADMIT ONE</div>
            <h2>Rooftop Sessions</h2>
            <p className="muted small mono">SAT 14 MAR · 19:30 · LEKKI</p>
            <hr className="perf" style={{ margin: '22px -24px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
              <div>
                <p className="eyebrow">Guest</p>
                <p style={{ fontSize: 20, fontWeight: 600, marginTop: 6 }}>Adaeze Okafor</p>
              </div>
              <div className="grid-qr" />
            </div>
            <span className="stamped">ADMITTED</span>
          </div>
        </section>
        <section className="facts">
          <div>
            <h3>Links, not apps</h3>
            <p className="muted">Guests get a link with their QR code. Nothing to install, nothing to sign up for.</p>
          </div>
          <div>
            <h3>Any phone is a scanner</h3>
            <p className="muted">Share a staff code. Door staff open Doorlist, enter it, and start scanning.</p>
          </div>
          <div>
            <h3>The count is true</h3>
            <p className="muted">Arrivals update every few seconds, and capacity is checked by the database, not by hope.</p>
          </div>
        </section>
      </main>
    </>
  )
}
