import { Bricolage_Grotesque, IBM_Plex_Mono, Instrument_Sans, Instrument_Serif } from 'next/font/google'
import { connection } from 'next/server'
import Config from '../components/Config.js'
import { publicConfig } from '../lib/env.js'
import './globals.css'

const sans = Instrument_Sans({ subsets: ['latin'], variable: '--sans' })
const display = Bricolage_Grotesque({ subsets: ['latin'], axes: ['wdth', 'opsz'], variable: '--display' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--serif' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--mono' })

export const metadata = {
  title: { default: 'Doorlist', template: '%s · Doorlist' },
  description: 'Tickets for small events. Every ticket gets in exactly once.',
}

export const viewport = { themeColor: '#0b0a0f', colorScheme: 'dark', width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }) {
  await connection()
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${serif.variable} ${mono.variable}`}>
      <body><Config value={publicConfig()}>{children}</Config></body>
    </html>
  )
}
