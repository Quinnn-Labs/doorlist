import { IBM_Plex_Mono, Instrument_Sans, Instrument_Serif } from 'next/font/google'
import './globals.css'

const sans = Instrument_Sans({ subsets: ['latin'], variable: '--sans' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--serif' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--mono' })

export const metadata = {
  title: { default: 'Doorlist', template: '%s · Doorlist' },
  description: 'Tickets for small events. Every ticket gets in exactly once.',
}

export const viewport = { themeColor: '#f2efe8', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
