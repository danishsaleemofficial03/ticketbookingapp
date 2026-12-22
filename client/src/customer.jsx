import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { api } from './firebase'
import { useData } from './main'

export function Home({ events }) {
  const [cat, setCat] = useState('All'), [q, setQ] = useState('')
  const list = events.filter(e => (cat === 'All' || e.category === cat) && e.name.toLowerCase().includes(q.toLowerCase()))
  return <main>
    <section className="hero"><h1>Find your next unforgettable experience.</h1>
      <input aria-label="Search events" placeholder="Search events, venues, or artists" value={q} onChange={e => setQ(e.target.value)} /></section>
    <div className="row category-bar">{['All', 'Concerts', 'Sports', 'Theater', 'Festivals', 'Comedy'].map(c =>
      <button key={c} className={c === cat ? '' : 'ghost'} onClick={() => setCat(c)}>{c}</button>)}</div>
    <div className="grid">{list.map(e => <Link key={e.id} to={'/event/' + e.id} className="card event-card">
      <div className="art"><span>{e.category}</span></div><div className="event-card-body"><h3>{e.name}</h3>
      <p>{e.date}<br />{e.venue}</p><div className="event-card-footer"><b>From ${Math.min(...e.tiers.map(t => t.price))}</b><span>View event ›</span></div></div></Link>)}</div>
    {!list.length && <div className="card"><h3>No events found</h3><p>Try a different search or category.</p></div>}
  </main>
}

export function SeatMap({ tiers, picked, onPick }) {
  return <svg viewBox="0 0 300 260" className="map">
    {tiers.map((t, i) => <ellipse key={t.name} cx="150" cy="130" rx={60 + (i + 1) * 80 / tiers.length} ry={45 + (i + 1) * 75 / tiers.length}
      fill="none" strokeWidth={65 / tiers.length} stroke={picked === i ? '#f59e0b' : `hsl(221 75% ${45 + i * 40 / tiers.length}%)`}
      onClick={() => onPick(i)}><title>{t.name}</title></ellipse>)}
    <rect x="115" y="107" width="70" height="46" rx="6" fill="#173a8f" /><text x="150" y="135" textAnchor="middle" fill="#fff">Stage</text>
  </svg>
}

export function Event({ events, user }) {
  const { id } = useParams(), go = useNavigate()
  const [i, setI] = useState(0), [qty, setQty] = useState(1), [checkout, setCheckout] = useState(false), [busy, setBusy] = useState(false)
  const e = events.find(x => x.id === id)
  if (!e) return <main>Loading event…</main>
  const t = e.tiers[i], left = t.capacity - t.sold
  async function book() {
    setBusy(true)
    try { await api('book', { eventId: id, tier: i, qty }); go('/tickets') }
    catch (err) { alert(err.message); setBusy(false) }
  }
  return <main><h2>{e.name}</h2><p>{e.date}, {e.venue}</p>
    <div className="split">
      <div className="card">{e.tiers.map((x, n) => <button key={x.name} className={'tier ' + (n === i ? '' : 'ghost')} onClick={() => { setI(n); setCheckout(false) }}>
        <span>{x.name} ({x.capacity - x.sold} left)</span><b>${x.price}</b></button>)}</div>
      <SeatMap tiers={e.tiers} picked={i} onPick={n => { setI(n); setCheckout(false) }} />
      <div className="card order-card"><h3>{checkout ? 'Order summary' : 'Your selection'}</h3><p>{t.name}</p>
        <label>Tickets <input type="number" min="1" max={Math.min(8, left)} value={qty} onChange={x => setQty(+x.target.value)} /></label>
        <h3>Total ${t.price * qty}</h3>
        {checkout && <p>Demo checkout: no money is charged.</p>}
        <button disabled={busy || left < qty || qty < 1} onClick={!user ? () => go('/login', { state: { from: `/event/${id}` } }) : checkout ? book : () => setCheckout(true)}>
          {left < 1 ? 'Sold out' : !user ? 'Sign in to book' : checkout ? 'Confirm booking' : 'Proceed to checkout'}</button></div>
    </div></main>
}

export function Tickets({ uid }) {
  const list = useData('bookings', 'uid', uid)
  return <main><h1>My tickets</h1><div className="grid">{list.map(b => <div key={b.id} className="card ticket-card">
    <h3>{b.eventName}</h3><p>{b.qty} × {b.tier} · ${b.total}</p>
    <div className="qr-wrap"><QRCodeSVG value={b.id} size={150} /></div>
    <p>{b.id}</p><span className="ticket-status">{b.checkedIn ? 'Used' : 'Valid entry'}</span></div>)}</div>
    {!list.length && <div className="card"><h3>No tickets yet</h3><p>Find an event and your tickets will appear here.</p><Link to="/"><button>Browse events</button></Link></div>}</main>
}
