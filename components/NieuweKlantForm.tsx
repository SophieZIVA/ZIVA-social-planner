'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClientWithUsers } from '@/app/actions/clients'

interface UserEntry { name: string; email: string }

const inputStyle = {
  width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
  padding: '11px 13px', fontSize: 13, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' as const,
  background: '#fff',
}
const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--ink-dim)',
  marginBottom: 5, textTransform: 'uppercase' as const, letterSpacing: '.04em',
  fontFamily: 'Poppins, sans-serif',
}

export default function NieuweKlantForm() {
  const router = useRouter()
  const [orgName, setOrgName] = useState('')
  const [users, setUsers] = useState<UserEntry[]>([{ name: '', email: '' }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ orgId: string; results: { email: string; isNew: boolean }[] } | null>(null)

  const updateUser = (i: number, field: keyof UserEntry, val: string) =>
    setUsers(prev => prev.map((u, idx) => idx === i ? { ...u, [field]: val } : u))

  const addUser = () => setUsers(prev => [...prev, { name: '', email: '' }])

  const removeUser = (i: number) => setUsers(prev => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const result = await createClientWithUsers(orgName, users)
    setLoading(false)
    if ('error' in result && result.error) {
      setError(typeof result.error === 'string' ? result.error : 'Er is een onverwachte fout opgetreden')
      return
    }
    if (result.success) setSuccess({ orgId: result.orgId!, results: result.results! })
  }

  if (success) {
    return (
      <div style={{ maxWidth: 540, margin: '0 auto' }}>
        <div style={{
          background: 'var(--green-soft)', border: '1px solid var(--green)',
          borderRadius: 16, padding: '32px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
          <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
            Klant aangemaakt!
          </h2>
          <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
            <strong style={{ color: 'var(--ink)' }}>{orgName}</strong> is aangemaakt. De volgende gebruikers zijn uitgenodigd:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
            {success.results.map(r => (
              <div key={r.email} style={{
                background: '#fff', borderRadius: 9, padding: '9px 14px',
                display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left',
              }}>
                <span style={{ fontSize: 16 }}>{r.isNew ? '✉️' : '🔗'}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{r.email}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
                    {r.isNew ? 'Uitnodigingsmail verstuurd' : 'Bestaand account gekoppeld'}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' as const }}>
            <button onClick={() => router.push(`/klanten/${success.orgId}/kalender`)}
              style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '11px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
              Naar kalender
            </button>
            <button onClick={() => router.push('/klanten')}
              style={{ background: '#fff', color: 'var(--ink)', border: '1px solid var(--hairline)', borderRadius: 9, padding: '11px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
              Terug naar klanten
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>
      <div style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 16, padding: '32px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
          Nieuwe klant aanmaken
        </h2>
        <p style={{ margin: '0 0 28px', fontSize: 13, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
          Vul de bedrijfsnaam in en voeg de gebruikers toe die toegang krijgen. Zij ontvangen een uitnodigingsmail.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

          {/* Bedrijfsnaam */}
          <div>
            <label style={labelStyle}>Bedrijfsnaam</label>
            <input required type="text" value={orgName}
              onChange={e => setOrgName(e.target.value)}
              placeholder="Bijv. Dagwacht BV"
              style={inputStyle} />
          </div>

          {/* Gebruikers */}
          <div>
            <label style={labelStyle}>Gebruikers</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {users.map((u, i) => (
                <div key={i} style={{
                  border: '1px solid var(--hairline)', borderRadius: 12,
                  padding: '14px 14px 14px',
                  background: i === 0 ? 'var(--purple-soft, #f3f1ff)' : '#fafafa',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: i === 0 ? 'var(--purple)' : 'var(--ink-dim)', textTransform: 'uppercase' as const, letterSpacing: '.04em', fontFamily: 'Poppins, sans-serif' }}>
                      {i === 0 ? 'Contactpersoon' : `Gebruiker ${i + 1}`}
                    </span>
                    {i > 0 && (
                      <button type="button" onClick={() => removeUser(i)}
                        style={{ background: 'none', border: 'none', color: 'var(--rose)', fontSize: 12, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700 }}>
                        Verwijderen
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <input
                      type="text"
                      value={u.name}
                      onChange={e => updateUser(i, 'name', e.target.value)}
                      placeholder={i === 0 ? 'Naam contactpersoon' : 'Naam (optioneel)'}
                      required={i === 0}
                      style={inputStyle}
                    />
                    <input
                      type="email"
                      value={u.email}
                      onChange={e => updateUser(i, 'email', e.target.value)}
                      placeholder="E-mailadres"
                      required
                      style={inputStyle}
                    />
                  </div>
                </div>
              ))}

              <button type="button" onClick={addUser}
                style={{
                  background: 'none', border: '1.5px dashed var(--hairline)',
                  borderRadius: 10, padding: '11px', fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif',
                  width: '100%',
                }}>
                + Nog een gebruiker toevoegen
              </button>
            </div>
          </div>

          {error && (
            <div style={{ background: 'var(--rose-soft)', border: '1px solid var(--rose)', borderRadius: 9, padding: '10px 13px', fontSize: 13, color: 'var(--rose)', fontFamily: 'Poppins, sans-serif' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => router.push('/klanten')}
              style={{ flex: 1, background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink-dim)', borderRadius: 9, padding: '12px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
              Annuleren
            </button>
            <button type="submit" disabled={loading}
              style={{ flex: 2, background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '12px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>
              {loading ? 'Aanmaken…' : '✉️ Klant aanmaken & uitnodigen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
