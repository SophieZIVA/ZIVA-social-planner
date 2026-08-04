'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClientWithUser } from '@/app/actions/clients'

const inputStyle = {
  width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
  padding: '11px 13px', fontSize: 14, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' as const,
  background: '#fff',
}
const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--ink-dim)',
  marginBottom: 6, textTransform: 'uppercase' as const, letterSpacing: '.04em',
  fontFamily: 'Poppins, sans-serif',
}

export default function NieuweKlantForm() {
  const router = useRouter()
  const [orgName, setOrgName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ orgId: string; isNew: boolean } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')

    const result = await createClientWithUser(orgName, email)
    setLoading(false)

    if ('error' in result && result.error) {
      setError(result.error)
      return
    }

    if (result.success) {
      setSuccess({ orgId: result.orgId!, isNew: result.isNew! })
    }
  }

  if (success) {
    return (
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div style={{
          background: 'var(--green-soft)', border: '1px solid var(--green)',
          borderRadius: 14, padding: '28px 28px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
          <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
            Klant aangemaakt!
          </h2>
          <p style={{ margin: '0 0 6px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
            <strong style={{ color: 'var(--ink)' }}>{orgName}</strong> is aangemaakt.
          </p>
          {success.isNew ? (
            <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              Een uitnodigingsmail is verstuurd naar <strong style={{ color: 'var(--ink)' }}>{email}</strong>.
              De klant kan via de link in de mail een wachtwoord instellen en inloggen.
            </p>
          ) : (
            <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              <strong style={{ color: 'var(--ink)' }}>{email}</strong> had al een account en is gekoppeld aan deze organisatie.
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => router.push(`/klanten/${success.orgId}/kalender`)}
              style={{
                background: 'var(--purple)', color: '#fff', border: 'none',
                borderRadius: 9, padding: '11px 20px', fontSize: 13, fontWeight: 700,
                cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
              }}>
              Naar kalender
            </button>
            <button
              onClick={() => router.push('/klanten')}
              style={{
                background: '#fff', color: 'var(--ink)', border: '1px solid var(--hairline)',
                borderRadius: 9, padding: '11px 20px', fontSize: 13, fontWeight: 700,
                cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
              }}>
              Terug naar klanten
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <div style={{
        background: 'var(--card)', border: '1px solid var(--hairline)',
        borderRadius: 16, padding: '32px 32px',
      }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
          Nieuwe klant aanmaken
        </h2>
        <p style={{ margin: '0 0 28px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
          Vul de bedrijfsnaam en het e-mailadres van de klant in. Ze ontvangen automatisch een uitnodigingsmail om een account aan te maken.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label style={labelStyle}>Bedrijfsnaam</label>
            <input
              required
              type="text"
              value={orgName}
              onChange={e => setOrgName(e.target.value)}
              placeholder="Bijv. Dagwacht BV"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>E-mailadres klant</label>
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="contact@dagwacht.nl"
              style={inputStyle}
            />
            <p style={{ margin: '6px 0 0', fontSize: 11.5, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              De klant ontvangt hier een uitnodigingsmail en krijgt alleen toegang tot hun eigen omgeving.
            </p>
          </div>

          {error && (
            <div style={{
              background: 'var(--rose-soft)', border: '1px solid var(--rose)',
              borderRadius: 9, padding: '10px 13px', fontSize: 13,
              color: 'var(--rose)', fontFamily: 'Poppins, sans-serif',
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
            <button
              type="button"
              onClick={() => router.push('/klanten')}
              style={{
                flex: 1, background: '#fff', border: '1px solid var(--hairline)',
                color: 'var(--ink-dim)', borderRadius: 9, padding: '12px',
                fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
              }}>
              Annuleren
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 2, background: 'var(--purple)', color: '#fff', border: 'none',
                borderRadius: 9, padding: '12px', fontSize: 13, fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif',
              }}>
              {loading ? 'Aanmaken…' : '✉️ Klant aanmaken & uitnodigen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
