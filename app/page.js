import Link from 'next/link'
import Qr from '../components/Qr.js'

const marquee = ['Admit one', 'Send a link', 'Scan at the door', 'No app to install', 'Once per ticket', 'Live arrivals']

export default function Home() {
  return (
    <>
      <header className="bar">
        <span className="mark">Doorlist</span>
        <div className="bar-right"><Link href="/login" className="link">Sign in <span aria-hidden="true">↗</span></Link></div>
      </header>
      <main>
        <section className="wrap hero">
          <div>
            <p className="kicker"><span className="live" aria-hidden="true" />Tickets and check-in for small events</p>
            <h1 className="display">A good night starts at the <em>door.</em></h1>
            <p className="lede">
              Send a link, greet your guests, and let any phone keep the list. Every ticket gets in once, however many people scan it at the same moment.
            </p>
            <div className="actions">
              <Link href="/login" className="btn stamp">Organise an event <span aria-hidden="true">→</span></Link>
              <Link href="/scan" className="btn ghost">I’m working the door</Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="tilt">
              <div className="stub paper sample">
                <div className="sample-top"><span className="admit">ADMIT ONE</span><span className="sample-number mono">Nº 0248</span></div>
                <h2 className="display">Rooftop Sessions</h2>
                <p className="sample-meta mono small">SAT 14 MAR · 19:30 · LEKKI</p>
                <hr className="perf" />
                <div className="sample-foot">
                  <div>
                    <p className="eyebrow">At the door for</p>
                    <p className="sample-holder">Adaeze Okafor</p>
                  </div>
                  <Qr value="DOORLIST-SAMPLE-0248" label="Sample ticket QR code" />
                </div>
                <span className="stamped">ADMITTED</span>
              </div>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="track">
            {[...marquee, ...marquee].map((word, i) => <span key={i}>{word} <i>✳</i></span>)}
          </div>
        </div>

        <section className="wrap facts">
          <div>
            <span className="fact-no">01</span>
            <h3>Links, not apps</h3>
            <p>Guests get a link with their QR code. Nothing to install, nothing to sign up for.</p>
          </div>
          <div>
            <span className="fact-no">02</span>
            <h3>Any phone is a scanner</h3>
            <p>Share a staff code. Door staff open Doorlist, enter it, and start scanning.</p>
          </div>
          <div>
            <span className="fact-no">03</span>
            <h3>The count is true</h3>
            <p>Arrivals update every few seconds, and capacity is checked by the database, not by hope.</p>
          </div>
        </section>

        <footer className="wrap">
          <div className="foot">
            <span>Doorlist. Every ticket gets in exactly once.</span>
            <a href="https://useinterlude.com" target="_blank" rel="noreferrer">Built on Interlude ↗</a>
          </div>
        </footer>
      </main>
    </>
  )
}
