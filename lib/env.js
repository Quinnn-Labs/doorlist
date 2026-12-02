const read = (name) => process.env[name] || ''

export function publicConfig() {
  return {
    projectId: read('INTERLUDE_PROJECT_ID'),
    publishableKey: read('NEXT_PUBLIC_INTERLUDE_PUBLISHABLE_KEY'),
    baseUrl: read('NEXT_PUBLIC_INTERLUDE_API_URL') || undefined,
    providers: read('NEXT_PUBLIC_AUTH_PROVIDERS').split(',').map((p) => p.trim().toLowerCase()).filter(Boolean),
  }
}
