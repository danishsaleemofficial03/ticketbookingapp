import express from 'express'
import { readFileSync } from 'fs'
import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

initializeApp({ credential: cert(JSON.parse(readFileSync('./serviceAccountKey.json'))) })
const db = getFirestore(), app = express()
app.use(express.json())

const route = (path, fn) => app.post(path, async (req, res) => {
  try {
    const user = await getAuth().verifyIdToken((req.headers.authorization || '').slice(7))
    res.json(await fn(req.body, user))
  } catch (e) { res.status(400).json({ error: e.message }) }
})

// Price and stock are checked here, inside a transaction, so seats can't be oversold
route('/api/book', ({ eventId, tier, qty }, user) => db.runTransaction(async tx => {
  const ref = db.doc('events/' + eventId), e = (await tx.get(ref)).data()
  const t = e?.tiers[tier]
  if (!t || !Number.isInteger(qty) || qty < 1 || qty > 8) throw new Error('Invalid booking')
  if (t.capacity - t.sold < qty) throw new Error('Not enough seats left')
  t.sold += qty
  const booking = db.collection('bookings').doc()
  tx.update(ref, { tiers: e.tiers })
  tx.set(booking, { uid: user.uid, email: user.email, eventId, eventName: e.name, tier: t.name, qty, total: t.price * qty, checkedIn: false, createdAt: Date.now() })
  return { id: booking.id }
}))

route('/api/checkin', async ({ code }, user) => {
  if ((await db.doc('users/' + user.uid).get()).data()?.role !== 'admin') throw new Error('Admins only')
  if (!/^[A-Za-z0-9]+$/.test(code)) throw new Error('Invalid code')
  return db.runTransaction(async tx => {
    const ref = db.doc('bookings/' + code), b = (await tx.get(ref)).data()
    if (!b) throw new Error('Ticket not found')
    if (b.checkedIn) throw new Error('Ticket already used')
    tx.update(ref, { checkedIn: true })
    return { message: `Admit ${b.qty}: ${b.eventName}, ${b.tier}` }
  })
})
app.listen(4000, () => console.log('API on http://localhost:4000'))
