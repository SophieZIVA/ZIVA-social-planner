'use client'

import { useState } from 'react'
import { addUserToOrganization, removeUserFromOrganization } from '@/app/actions/users'

interface Member {
  id: string
  email: string
}

interface Props {
  organizationId: string
  initialMembers: Member[]
}

const inputStyle = {
  flex: 1, border: '1px solid var(--hairline)', borderRadius: 9,
  padding: '9px 11px', fontSize: 13, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none',
} as const

export default function GebruikersManager({ organizationId, initialMembers }: Props) {
  const [members, setMembers] = useState(initialMembers)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true); setError(''); setSuccess('')

    const result = await addUserToOrganization(email.trim(), organizationId)
    if (result.error) {
      setError(result.error)
    } else {
      const label = result.isNew ? 'Uitnodiging verstuurd naar' : 'Toegevoegd:'
      setSuccess(`${label} ${email.trim()}`)
      setMembers(m => {
        if (m.some(x => x.email === email.trim())) return m
        return [...m, { id: email.trim(), email: email.trim() }]
      })
      setEmail('')
    }
    setLoading(false)
  }

  const handleRemove = async (userId: string, userEmail: string) => {
    if (!confirm(`${userEmail} verwijderen van deze organisatie?`)) return
    const result = await removeUserFromOrganization(userId, organizationId)
    if (result.error) setError(result.error)
    else setMembers(m => m.filter(x => x.id !== userId))
  }

  return (
    <div>
      {/* Toevoegen */}
      <form onSubmit={handleAdd} style={{
        background: 'var(--card)', border: '1px solid var(--hairline)',
        borderRadius: 13, padding: 18, marginBottom: 22, maxWidth: 460,
      }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
          Gebruiker toevoegen
        </h3>
        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--ink-dim)' }}>
          Bestaande gebruikers worden direct gekoppeld. Nieuwe e-mailadressen ontvangen een uitnodiging.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="email" required value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="naam@bedrijf.nl"
            style={inputStyle}
          />
          <button type="submit" disabled={loading} style={{
            background: 'var(--purple)', color: '#fff', border: 'none',
            borderRadius: 9, padding: '9px 18px', fontSize: 13, fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1,
            fontFamily: 'Poppins, sans-serif', whiteSpace: 'nowrap',
          }}>
            {loading ? '...' : '+ Toevoegen'}
          </button>
        </div>
        {error && <p style={{ color: 'var(--rose)', fontSize: 12, margin: '8px 0 0' }}>{error}</p>}
        {success && <p style={{ color: 'var(--green)', fontSize: 12, margin: '8px 0 0' }}>{success}</p>}
      </form>

      {/* Ledenlijst */}
      <h3 style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)', margin: '0 0 10px', fontFamily: 'Poppins, sans-serif', textTransform: 'uppercase', letterSpacing: '.04em' }}>
        Gekoppelde gebruikers ({members.length})
      </h3>
      {members.length === 0 ? (
        <p style={{ color: 'var(--ink-dim)', fontSize: 13 }}>Nog geen gebruikers gekoppeld aan deze organisatie.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 460 }}>
          {members.map(member => (
            <div key={member.id} style={{
              background: 'var(--card)', border: '1px solid var(--hairline)',
              borderRadius: 11, padding: '12px 16px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'var(--purple-soft)', color: 'var(--purple-dark)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, fontSize: 13, fontFamily: 'Poppins, sans-serif',
                }}>
                  {member.email[0].toUpperCase()}
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
                  {member.email}
                </span>
              </div>
              <button
                onClick={() => handleRemove(member.id, member.email)}
                style={{
                  background: 'none', border: 'none', color: 'var(--rose)',
                  fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  padding: '4px 8px', fontFamily: 'Poppins, sans-serif',
                }}
              >
                Verwijderen
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
