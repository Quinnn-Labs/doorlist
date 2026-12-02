'use client'

import { configure } from '../lib/client.js'

export default function Config({ value, children }) {
  configure(value)
  return children
}
