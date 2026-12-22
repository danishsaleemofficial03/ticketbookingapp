import { useState } from 'react'
import { addDoc, updateDoc, deleteDoc, doc, collection } from 'firebase/firestore'
import { db, api } from './firebase'
import { useData } from './main'
import { SeatMap } from './customer'

const blank = { name: '', category: 'Concerts', venue: '', date: '', tiers: ['VIP', 'Premium', 'General'].map((name, i) => ({ name, price: [190, 100, 35][i], capacity: [100, 500, 2000][i], sold: 0 })) }
const save = p => p.catch(e => alert(e.message))

export default function Admin({ events }) {
  const [tab, setTab] = useState('Dashboard'), [form, setForm] = useState(null), [code, setCode] = useState(''), [msg, setMsg] = useState(''), [vid, setVid] = useState(''), [pick, setPick] = useState(0)
  const bookings = useData('bookings')
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0)
  const sold = sum(bookings, b => b.qty), venue = events.find(e => e.id === vid) || events[0]
  const tier = (i, k, v) => setForm({ ...form, tiers: form.tiers.map((t, n) => n === i ? { ...t, [k]: v } : t) })
  async function submit(ev) {
    ev.preventDefault()
    const { id, ...data } = form
    await save(id ? updateDoc(doc(db, 'events', id), data) : addDoc(collection(db, 'events'), data))
    setForm(null)
  }
  async function scan(ev) {
    ev.preventDefault()
    try { setMsg((await api('checkin', { code: code.trim() })).message); setCode('') } catch (e) { setMsg(e.message) }
  }
  return <div className="admin"><aside>{['Dashboard', 'Events', 'Venue', 'Scanner'].map(x =>
    <button key={x} className={x === tab ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</aside>
    <main><h2>{tab}</h2>
      {tab === 'Dashboard' && <><div className="grid">{[['Revenue', '$' + sum(bookings, b => b.total)], ['Tickets sold', sold], ['Events', events.length], ['Attendance', (sold ? Math.round(100 * sum(bookings.filter(b => b.checkedIn), b => b.qty) / sold) : 0) + '%']].map(([k, v]) =>
        <div key={k} className="stat">{k}<h2>{v}</h2></div>)}</div>
        <div className="card"><h3>Occupancy</h3>{events.map(e => <label key={e.id}>{e.name}<progress value={sum(e.tiers, t => t.sold)} max={sum(e.tiers, t => t.capacity)} /></label>)}</div>
        <div className="card"><h3>Recent bookings</h3><table><tbody>{[...bookings].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8).map(b =>
          <tr key={b.id}><td>{b.eventName}</td><td>{b.email}</td><td>{b.qty}</td><td>${b.total}</td></tr>)}</tbody></table></div></>}
      {tab === 'Events' && <><button onClick={() => setForm(blank)}>Create event</button>
        {form && <form className="card" onSubmit={submit}>
          {['name', 'venue', 'date'].map(k => <input key={k} required type={k === 'date' ? 'date' : 'text'} placeholder={k} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{['Concerts', 'Sports', 'Theater', 'Festivals', 'Comedy'].map(c => <option key={c}>{c}</option>)}</select>
          {form.tiers.map((t, i) => <div className="row" key={i}>{t.name}{['price', 'capacity'].map(k => <label key={k}>{k}<input type="number" min={k === 'capacity' ? t.sold : 0} value={t[k]} onChange={e => tier(i, k, +e.target.value)} /></label>)}</div>)}
          <div className="row"><button>Save event</button><button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button></div></form>}
        <div className="card"><table><tbody>{events.map(e => <tr key={e.id}><td>{e.name}</td><td>{e.venue}</td><td>{e.date}</td><td>{sum(e.tiers, t => t.sold)} sold</td>
          <td><button className="ghost" onClick={() => setForm(e)}>Edit</button> <button className="ghost" onClick={() => confirm('Delete ' + e.name + '?') && save(deleteDoc(doc(db, 'events', e.id)))}>Delete</button></td></tr>)}</tbody></table></div></>}
      {tab === 'Venue' && (venue ? <><select value={venue.id} onChange={e => { setVid(e.target.value); setPick(0) }}>{events.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <div className="card"><SeatMap tiers={venue.tiers} picked={pick} onPick={setPick} />{venue.tiers[pick] && <p>{venue.tiers[pick].name}: {venue.tiers[pick].sold} of {venue.tiers[pick].capacity} sold at ${venue.tiers[pick].price}</p>}</div></> : <p>Create an event first.</p>)}
      {tab === 'Scanner' && <form className="card" onSubmit={scan}><input required placeholder="Booking code" value={code} onChange={e => setCode(e.target.value)} /><button>Check in</button><p>{msg}</p></form>}
    </main></div>
}
