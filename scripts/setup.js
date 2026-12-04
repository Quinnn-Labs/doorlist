import { createClient } from 'interlude-sdk'
import { schema } from './schema.js'

const { INTERLUDE_PROJECT_ID: projectId, INTERLUDE_API_KEY: apiKey } = process.env
if (!projectId || !apiKey) {
  console.error('Set INTERLUDE_PROJECT_ID and INTERLUDE_API_KEY in .env.local first.')
  process.exit(1)
}

const interlude = createClient({ projectId, apiKey, baseUrl: process.env.NEXT_PUBLIC_INTERLUDE_API_URL || undefined })

for (const [table, columns] of Object.entries(schema)) {
  const { added } = await interlude.table(table).create(columns)
  console.log(`${table}: ${added.length ? `added ${added.join(', ')}` : 'up to date'}`)
}
console.log('Done. Every table stays private: only this server, with the API key, reads or writes it.')
