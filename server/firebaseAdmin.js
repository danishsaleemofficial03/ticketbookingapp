import { readFileSync } from 'node:fs'
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : JSON.parse(readFileSync(new URL('./serviceAccountKey.json', import.meta.url), 'utf8'))

const app = getApps()[0] || initializeApp({ credential: cert(serviceAccount) })

export const auth = getAuth(app)
export const db = getFirestore(app)
