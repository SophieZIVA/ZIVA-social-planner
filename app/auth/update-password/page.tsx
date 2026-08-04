'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const inputStyle = {
  width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
  padding: '10px 12px', fontSize: 14, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' as const,
}

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== password2) { setError('Wachtwoorden komen niet overeen.'); return }
    if (password.length < 8) { setError('Wachtwoord moet minimaal 8 tekens zijn.'); return }

    setLoading(true); setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/portaal/kalender')
      router.refresh()
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy)', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 18, padding: 36, width: '100%', maxWidth: 400 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--purple)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 19, marginBottom: 14 }}>
          Z
        </div>
        <h1 style={{ fontSize: 20, margin: '0 0 4px', color: 'var(--ink)' }}>Wachtwoord instellen</h1>
        <p style={{ color: 'var(--ink-dim)', fontSize: 13, margin: '0 0 22px' }}>
          Kies een nieuw wachtwoord voor je account.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-dim)', marginBottom: 5 }}>
              Nieuw wachtwoord
            </label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Minimaal 8 tekens" style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-dim)', marginBottom: 5 }}>
              Wachtwoord herhalen
            </label>
            <input type="password" required value={password2} onChange={e => setPassword2(e.target.value)}
              placeholder="••••••••" style={inputStyle} />
          </div>
          {error && <p style={{ color: 'var(--rose)', fontSize: 13, margin: 0 }}>{error}</p>}
          <button type="submit" disabled={loading} style={{
            background: 'var(--purple)', color: '#fff', border: 'none',
            borderRadius: 9, padding: '11px 16px', fontSize: 14, fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1,
          }}>
            {loading ? 'Opslaan...' : 'Wachtwoord opslaan'}
          </button>
        </form>
      </div>
    </div>
  )
}
