import Link from 'next/link'

export default function Home() {
  return (
    <>
      <header className="bar">
        <span className="mark">Doorlist</span>
        <div className="bar-right"><span className="eyebrow hide-sm">A better kind of guest list</span><Link href="/login" className="link">Sign in <span aria-hidden="true">↗</span></Link></div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div>
            <p className="hero-kicker"><span className="hero-star">✳</span> The door, taken care of <span className="mono">01—03</span></p>
            <h1 className="serif">A good night<br />starts at the <em>door.</em></h1>
            <p className="lede">
              Thoughtful ticketing for the nights you put your name on. Send a link, greet your guests, and let any phone keep the list.
            </p>
            <div className="actions">
              <Link href="/login" className="btn">Organise an event</Link>
              <Link href="/scan" className="btn ghost">I’m working the door</Link>
            </div>
          </div>
          <div className="stub sample" aria-hidden="true">
            <div className="sample-top"><div className="admit">ADMIT ONE</div><span className="sample-number mono">DL—0248</span></div>
            <h2>Rooftop<br />Sessions</h2>
            <p className="muted small mono">SAT 14 MAR&nbsp; / &nbsp;19:30&nbsp; / &nbsp;LEKKI</p>
            <hr className="perf" style={{ margin: '22px -24px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
              <div>
                <p className="eyebrow">At the door for</p>
                <p style={{ fontSize: 20, fontWeight: 600, marginTop: 6 }}>Adaeze Okafor</p>
              </div>
              <div className="grid-qr" />
            </div>
            <span className="stamped">ADMITTED</span>
          </div>
        </section>
        <section className="facts">
          <div>
            <span className="fact-no mono">01</span>
            <h3>Links, not apps</h3>
            <p className="muted">Guests get a link with their QR code. Nothing to install, nothing to sign up for.</p>
          </div>
          <div>
            <span className="fact-no mono">02</span>
            <h3>Any phone is a scanner</h3>
            <p className="muted">Share a staff code. Door staff open Doorlist, enter it, and start scanning.</p>
          </div>
          <div>
            <span className="fact-no mono">03</span>
            <h3>The count is true</h3>
            <p className="muted">Arrivals update every few seconds, and capacity is checked by the database, not by hope.</p>
          </div>
        </section>
      </main>
    </>
  )
}
