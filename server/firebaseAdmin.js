import { readFileSync } from 'node:fs'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

export class FirebaseConfigurationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'FirebaseConfigurationError'
  }
}

let services

export function getFirebaseAdmin() {
  if (services) return services

  const credential = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!credential && (process.env.NETLIFY || process.env.VERCEL)) {
    throw new FirebaseConfigurationError('Set FIREBASE_SERVICE_ACCOUNT in the hosting environment variables.')
  }

  const serviceAccount = JSON.parse(credential || readFileSync(new URL('./serviceAccountKey.json', import.meta.url), 'utf8'))
  const app = getApps()[0] || initializeApp({ credential: cert(serviceAccount) })
  services = { auth: getAuth(app), db: getFirestore(app) }
  return services
}
