'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Mode = 'login' | 'signup' | 'reset'

const inputStyle = {
  width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
  padding: '10px 12px', fontSize: 14, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' as const,
}
const labelStyle = { display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-dim)', marginBottom: 5 } as const
const btnPrimary = {
  width: '100%', background: 'var(--purple)', color: '#fff', border: 'none',
  borderRadius: 9, padding: '11px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
} as const
const linkBtn = { background: 'none', border: 'none', color: 'var(--purple)', fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0 } as const

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const reset = () => { setError(''); setSuccess(''); setPassword(''); setPassword2('') }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); reset()
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message === 'Invalid login credentials'
        ? 'E-mailadres of wachtwoord klopt niet.'
        : error.message)
    } else {
      router.push('/')
      router.refresh()
    }
    setLoading(false)
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== password2) { setError('Wachtwoorden komen niet overeen.'); return }
    if (password.length < 8) { setError('Wachtwoord moet minimaal 8 tekens zijn.'); return }
    setLoading(true); reset()
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) setError(error.message)
    else setSuccess('Account aangemaakt. Je kunt nu inloggen.')
    setLoading(false)
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); reset()
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    })
    if (error) setError(error.message)
    else setSuccess('Controleer je e-mail voor de resetlink.')
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy)', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 18, padding: 36, width: '100%', maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--purple)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 19, marginBottom: 14, fontFamily: 'Poppins, sans-serif' }}>
          Z
        </div>
        <h1 style={{ fontSize: 20, margin: '0 0 4px', color: 'var(--ink)' }}>ZIVA Social Planning</h1>
        <p style={{ color: 'var(--ink-dim)', fontSize: 13, margin: '0 0 22px' }}>
          {mode === 'login' && 'Log in met je e-mailadres en wachtwoord.'}
          {mode === 'signup' && 'Maak een nieuw account aan.'}
          {mode === 'reset' && 'Voer je e-mailadres in om je wachtwoord te resetten.'}
        </p>

        {success ? (
          <div style={{ background: 'var(--green-soft)', borderRadius: 10, padding: '12px 14px', fontSize: 13, color: 'var(--green)', marginBottom: 16 }}>
            {success}
          </div>
        ) : null}

        {/* LOGIN */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle}>E-mailadres</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="naam@bedrijf.nl" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Wachtwoord</label>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
            </div>
            {error && <p style={{ color: 'var(--rose)', fontSize: 13, margin: 0 }}>{error}</p>}
            <button type="submit" disabled={loading} style={{ ...btnPrimary, opacity: loading ? .6 : 1 }}>
              {loading ? 'Bezig...' : 'Inloggen'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <button type="button" style={linkBtn} onClick={() => { setMode('signup'); reset() }}>Account aanmaken</button>
              <button type="button" style={linkBtn} onClick={() => { setMode('reset'); reset() }}>Wachtwoord vergeten</button>
            </div>
          </form>
        )}

        {/* SIGNUP */}
        {mode === 'signup' && (
          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle}>E-mailadres</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="naam@bedrijf.nl" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Wachtwoord</label>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimaal 8 tekens" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Wachtwoord herhalen</label>
              <input type="password" required value={password2} onChange={e => setPassword2(e.target.value)} placeholder="••••••••" style={inputStyle} />
            </div>
            {error && <p style={{ color: 'var(--rose)', fontSize: 13, margin: 0 }}>{error}</p>}
            <button type="submit" disabled={loading} style={{ ...btnPrimary, opacity: loading ? .6 : 1 }}>
              {loading ? 'Bezig...' : 'Account aanmaken'}
            </button>
            <button type="button" style={{ ...linkBtn, textAlign: 'center' }} onClick={() => { setMode('login'); reset() }}>
              Al een account? Inloggen
            </button>
          </form>
        )}

        {/* RESET */}
        {mode === 'reset' && (
          <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle}>E-mailadres</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="naam@bedrijf.nl" style={inputStyle} />
            </div>
            {error && <p style={{ color: 'var(--rose)', fontSize: 13, margin: 0 }}>{error}</p>}
            <button type="submit" disabled={loading} style={{ ...btnPrimary, opacity: loading ? .6 : 1 }}>
              {loading ? 'Bezig...' : 'Resetlink sturen'}
            </button>
            <button type="button" style={{ ...linkBtn, textAlign: 'center' }} onClick={() => { setMode('login'); reset() }}>
              Terug naar inloggen
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
