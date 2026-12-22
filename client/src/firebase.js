import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
const app = initializeApp({
  apiKey: "AIzaSyAqwh4R0GDyMd6vl8mLg-vqd9IvaqSqgl4",
  authDomain: "booking-app-b888e.firebaseapp.com",
  projectId: "booking-app-b888e",
  storageBucket: "booking-app-b888e.firebasestorage.app",
  messagingSenderId: "604691547538",
  appId: "1:604691547538:web:f259363364063ff2766d4b",
  measurementId: "G-L44MM4GBRB"
})
export const auth = getAuth(app), db = getFirestore(app)
export async function api(path, body) {
  const r = await fetch('/api/' + path, { method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await auth.currentUser.getIdToken() } })
  const d = await r.json().catch(() => ({ error: 'Server is not reachable' }))
  if (!r.ok) throw new Error(d.error)
  return d
}
