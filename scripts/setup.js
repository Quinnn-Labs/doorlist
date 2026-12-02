import { schema } from './schema.js'

const base = process.env.INTERLUDE_API_URL || 'https://api.useinterlude.com'
const project = process.env.INTERLUDE_PROJECT_ID
const key = process.env.INTERLUDE_API_KEY
if (!project || !key) {
  console.error('Set INTERLUDE_PROJECT_ID and INTERLUDE_API_KEY in .env.local first.')
  process.exit(1)
}

async function post(path, body, exists) {
  const res = await fetch(`${base}/projects/${project}${path}`, {
    method: 'POST',
    headers: { 'X-API-Key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.ok) return 'created'
  const { error } = await res.json().catch(() => ({}))
  if (error?.code === exists) return 'exists'
  throw new Error(`${path}: ${res.status} ${error?.code} ${error?.message}`)
}

for (const [table, columns] of Object.entries(schema)) {
  console.log(`${table}: ${await post('/tables', { name: table }, 'table_already_exists')}`)
  for (const [name, type, options = {}] of columns) {
    const state = await post(`/tables/${table}/columns`, { name, type, nullable: true, ...options }, 'column_already_exists')
    if (state === 'created') console.log(`  + ${name} ${type}`)
  }
}
console.log('Done. Every table stays private: only this server, with the API key, reads or writes it.')
