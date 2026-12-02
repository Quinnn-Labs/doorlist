import { randomBytes } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { createClient, memoryStorage } from 'interlude-sdk'
import { checkIn, createEvent, issueTicket, rotateStaffCode } from '../lib/doorlist.js'

const email = process.env.DEMO_EMAIL || 'demo@doorlist.test'
let password = process.env.DEMO_PASSWORD
if (!password) {
  password = randomBytes(12).toString('base64url')
  appendFileSync('.env.local', `DEMO_EMAIL=${email}\nDEMO_PASSWORD=${password}\n`)
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_INTERLUDE_PROJECT_ID,
  publishableKey: process.env.NEXT_PUBLIC_INTERLUDE_PUBLISHABLE_KEY,
  baseUrl: process.env.NEXT_PUBLIC_INTERLUDE_API_URL,
  storage: memoryStorage(),
})
await client.auth.signIn({ email, password }).catch(() => client.auth.signUp({ email, password, displayName: 'Demo Organiser' }))
const owner = client.auth.user.id

const first = ['Adaeze', 'Tunde', 'Chiamaka', 'Kelechi', 'Funmi', 'Ibrahim', 'Zainab', 'Emeka', 'Ngozi', 'Seyi', 'Amara', 'Bolu', 'Halima', 'Dayo', 'Ifeoma', 'Musa', 'Temi', 'Obinna', 'Yetunde', 'Kunle']
const last = ['Okafor', 'Adeyemi', 'Bello', 'Eze', 'Balogun', 'Okonkwo', 'Abubakar', 'Nwosu', 'Ogunleye', 'Danjuma', 'Afolabi', 'Chukwu']
const person = (i) => `${first[i % first.length]} ${last[(i * 7) % last.length]}`

const days = (n) => new Date(Date.now() + n * 86400_000)
const at = (d, h, m = 0) => { d.setHours(h, m, 0, 0); return d.toISOString() }

const plans = [
  { title: 'Rooftop Sessions', venue: '12 Admiralty Way, Lekki', starts_at: at(days(0), 19, 30), capacity: 150, tickets: 118, arrived: 64,
    about: 'Live sets from three Lagos producers, as the sun goes down.\nDoors at 7:30. Last entry 10:00.' },
  { title: 'Product Night: Payments in Africa', venue: 'Workstation, Victoria Island', starts_at: at(days(9), 18), capacity: 80, tickets: 41, arrived: 0,
    about: 'Short talks from teams shipping payments across the continent, then drinks.' },
  { title: 'Book Club: Purple Hibiscus', venue: 'Rovingheights, Ikeja', starts_at: at(days(-12), 17), capacity: 30, tickets: 27, arrived: 22, about: '' },
]

for (const plan of plans) {
  const { event } = await createEvent(owner, plan)
  const tokens = []
  for (let i = 0; i < plan.tickets; i++) {
    const name = person(i + plan.capacity)
    const source = i % 3 ? 'rsvp' : 'issued'
    const mail = source === 'rsvp' ? `${name.toLowerCase().replace(' ', '.')}${i}@example.com` : undefined
    const { token } = await issueTicket(event, { name, email: mail, source })
    tokens.push(token)
  }
  for (let i = 0; i < plan.arrived; i++) await checkIn(event, tokens[i], i % 2 ? 'Main entrance' : 'Side gate')
  const { code } = await rotateStaffCode(event)
  console.log(`${plan.title}: ${plan.tickets} tickets, ${plan.arrived} in, staff code ${code}`)
}
console.log(`\nSign in as ${email}. The password is DEMO_PASSWORD in .env.local.`)
