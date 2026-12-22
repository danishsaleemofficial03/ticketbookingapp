import { FirebaseConfigurationError, getFirebaseAdmin } from './firebaseAdmin.js'

async function book(db, { eventId, tier, qty }, user) {
  return db.runTransaction(async tx => {
    const ref = db.doc('events/' + eventId), event = (await tx.get(ref)).data()
    const selectedTier = event?.tiers[tier]
    if (!selectedTier || !Number.isInteger(qty) || qty < 1 || qty > 8) throw new Error('Invalid booking')
    if (selectedTier.capacity - selectedTier.sold < qty) throw new Error('Not enough seats left')
    selectedTier.sold += qty
    const booking = db.collection('bookings').doc()
    tx.update(ref, { tiers: event.tiers })
    tx.set(booking, {
      uid: user.uid,
      email: user.email,
      eventId,
      eventName: event.name,
      tier: selectedTier.name,
      qty,
      total: selectedTier.price * qty,
      checkedIn: false,
      createdAt: Date.now()
    })
    return { id: booking.id }
  })
}

async function checkin(db, { code }, user) {
  if ((await db.doc('users/' + user.uid).get()).data()?.role !== 'admin') throw new Error('Admins only')
  if (!/^[A-Za-z0-9]+$/.test(code)) throw new Error('Invalid code')
  return db.runTransaction(async tx => {
    const ref = db.doc('bookings/' + code), booking = (await tx.get(ref)).data()
    if (!booking) throw new Error('Ticket not found')
    if (booking.checkedIn) throw new Error('Ticket already used')
    tx.update(ref, { checkedIn: true })
    return { message: `Admit ${booking.qty}: ${booking.eventName}, ${booking.tier}` }
  })
}

export async function handleApi(path, body, authorization = '') {
  const { auth, db } = getFirebaseAdmin()
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  const user = await auth.verifyIdToken(token)
  if (path === '/api/book') return book(db, body, user)
  if (path === '/api/checkin') return checkin(db, body, user)
  throw new Error('Not found')
}

export { FirebaseConfigurationError }
