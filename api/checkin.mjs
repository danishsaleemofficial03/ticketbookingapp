import { FirebaseConfigurationError, handleApi } from '../server/apiHandlers.js'

export default {
  async fetch(request) {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'POST' } })
    }
    try {
      const result = await handleApi('/api/checkin', await request.json(), request.headers.get('authorization') || '')
      return Response.json(result)
    } catch (error) {
      if (!(error instanceof Error)) throw error
      return Response.json({ error: error.message }, { status: error instanceof FirebaseConfigurationError ? 500 : 400 })
    }
  }
}
