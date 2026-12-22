import { FirebaseConfigurationError, handleApi } from '../apiHandlers.js'

export default async request => {
  try {
    const result = await handleApi('/api/book', await request.json(), request.headers.get('authorization') || '')
    return Response.json(result)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    return Response.json({ error: error.message }, { status: error instanceof FirebaseConfigurationError ? 500 : 400 })
  }
}

export const config = { path: '/api/book', method: ['POST'] }
