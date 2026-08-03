'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) setError(error.message)
    else setSent(true)
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy)', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 18, padding: 36, width: '100%', maxWidth: 420 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'var(--purple)', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 19, marginBottom: 14,
          fontFamily: 'Fraunces, serif',
        }}>
          Z
        </div>
        <h1 style={{ fontSize: 20, margin: '0 0 4px', color: 'var(--ink)', fontFamily: 'Fraunces, serif' }}>ZIVA Social Planning</h1>
        <p style={{ color: 'var(--ink-dim)', fontSize: 13, margin: '0 0 22px' }}>
          {sent ? '' : 'Vul je e-mailadres in om een inloglink te ontvangen.'}
        </p>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, background: 'var(--green-soft)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 22 }}>
              ✓
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', margin: '0 0 8px' }}>Check je e-mail</h2>
            <p style={{ color: 'var(--ink-dim)', fontSize: 13, lineHeight: 1.5 }}>
              We hebben een inloglink gestuurd naar <strong>{email}</strong>.
              Klik op de link in de mail om in te loggen.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--ink-dim)', marginBottom: 5 }}>
                E-mailadres
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="naam@bedrijf.nl"
                style={{
                  width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
                  padding: '10px 12px', fontSize: 14, color: 'var(--ink)',
                  fontFamily: 'Inter, sans-serif', outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            {error && <p style={{ color: 'var(--rose)', fontSize: 13, margin: 0 }}>{error}</p>}
            <button type="submit" disabled={loading}
              style={{
                background: 'var(--purple)', color: '#fff', border: 'none',
                borderRadius: 9, padding: '11px 16px', fontSize: 14, fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1,
              }}>
              {loading ? 'Versturen...' : 'Stuur inloglink'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
