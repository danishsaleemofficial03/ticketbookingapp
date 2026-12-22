import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { auth, db } from './firebase'
import { Home, Event, Tickets } from './customer'
import Admin from './admin'
import './style.css'

export function useData(name, field, value) {
  const [rows, set] = useState([])
  useEffect(() => {
    const ref = collection(db, name)
    return onSnapshot(field ? query(ref, where(field, '==', value)) : ref,
      s => set(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => console.error(e))
  }, [name, field, value])
  return rows
}

function Login() {
  const [mode, setMode] = useState('signin'), [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false)
  const navigate = useNavigate(), location = useLocation()
  const destination = location.state?.from || '/tickets'

  function readableError(code) {
    const messages = {
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/user-not-found': 'No account exists for this email. Create an account to continue.',
      'auth/wrong-password': 'Email or password is incorrect.',
      'auth/email-already-in-use': 'An account already exists for this email. Sign in instead.',
      'auth/weak-password': 'Choose a password with at least 6 characters.',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.'
    }
    return messages[code] || 'Unable to authenticate. Please try again.'
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'signup') await createUserWithEmailAndPassword(auth, email.trim(), password)
      else await signInWithEmailAndPassword(auth, email.trim(), password)
      navigate(destination, { replace: true })
    } catch (err) {
      setError(readableError(err.code))
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword() {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Enter your email address first, then choose “Forgot password?”.')
      return
    }
    setBusy(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setNotice('Password reset email sent. Check your inbox.')
    } catch (err) {
      setError(readableError(err.code))
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  return <main className="auth-main">
    <section className="auth-panel">
      <div className="auth-mark">P</div>
      <p className="auth-eyebrow">WELCOME TO PASSGATE</p>
      <h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
      <p className="auth-subtitle">{mode === 'signup' ? 'Create an account to book events and keep your tickets close.' : 'Sign in to book events and access your tickets.'}</p>
      <form onSubmit={submit} className="auth-form">
        <label htmlFor="auth-email">Email address</label>
        <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        <label htmlFor="auth-password">Password</label>
        <input id="auth-password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength="6" required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" />
        {mode === 'signin' && <button type="button" className="text-button forgot-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
        {error && <p className="auth-message auth-error" role="alert">{error}</p>}
        {notice && <p className="auth-message auth-success" role="status">{notice}</p>}
        <button className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to PassGate?'}
        <button className="text-button" onClick={() => changeMode(mode === 'signup' ? 'signin' : 'signup')}>
          {mode === 'signup' ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </section>
  </main>
}

function App() {
  const [user, setUser] = useState(null), [admin, setAdmin] = useState(false)
  const events = useData('events')
  useEffect(() => {
    let profileUnsubscribe
    let currentUid
    const authUnsubscribe = onAuthStateChanged(auth, async u => {
      currentUid = u?.uid
      setUser(u)
      setAdmin(false)
      profileUnsubscribe?.()
      profileUnsubscribe = undefined
      if (!u) return

      const profileRef = doc(db, 'users', u.uid)
      try {
        const profile = await getDoc(profileRef)
        if (!profile.exists()) {
          await setDoc(profileRef, { email: u.email, role: 'customer', createdAt: serverTimestamp() })
        }
        if (currentUid !== u.uid) return
        profileUnsubscribe = onSnapshot(profileRef, snapshot => {
          setAdmin(snapshot.data()?.role === 'admin')
        }, error => {
          console.error('Unable to watch user role:', error)
          setAdmin(false)
        })
      } catch (error) {
        console.error('Unable to load user profile:', error)
      }
    })
    return () => {
      authUnsubscribe()
      profileUnsubscribe?.()
    }
  }, [])
  return <BrowserRouter>
    <header><Link to="/" className="logo"><span className="logo-mark">P</span>PassGate</Link>
      <nav>{user && <Link to="/tickets">My tickets</Link>}{admin && <Link to="/admin">Admin</Link>}
        {user ? <button onClick={() => signOut(auth)}>Sign out</button> : <Link to="/login" className="nav-button">Sign in</Link>}</nav></header>
    <Routes>
      <Route path="/" element={<Home events={events} />} />
      <Route path="/event/:id" element={<Event events={events} user={user} />} />
      <Route path="/login" element={<Login />} />
      <Route path="/tickets" element={user ? <Tickets uid={user.uid} /> : <main>Sign in to see your tickets.</main>} />
      <Route path="/admin" element={admin ? <Admin events={events} /> : <main>Admin access only.</main>} />
    </Routes>
  </BrowserRouter>
}
createRoot(document.getElementById('root')).render(<App />)
