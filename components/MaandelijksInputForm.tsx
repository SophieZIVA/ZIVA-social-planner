'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface InputRecord { month_key: string; text: string | null; submitted_at: string | null }
interface Props { organizationId: string; monthKey: string; initialInput: InputRecord | null; label: string }

function formatMonthKey(key: string) {
  const [year, month] = key.split('-')
  return new Date(Number(year), Number(month) - 1).toLocaleString('nl-NL', { month: 'long', year: 'numeric' })
}

export default function MaandelijksInputForm({ organizationId, monthKey, initialInput, label }: Props) {
  const [text, setText] = useState(initialInput?.text ?? '')
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const submitted = !!initialInput?.submitted_at

  const handleSave = async (submit: boolean) => {
    setLoading(true); setError(''); setSaved(false)
    const supabase = createClient()
    const { error } = await supabase.from('monthly_input').upsert({
      organization_id: organizationId,
      month_key: monthKey,
      text: text || null,
      submitted_at: submit ? new Date().toISOString() : (initialInput?.submitted_at ?? null),
    }, { onConflict: 'organization_id,month_key' })
    if (error) setError(error.message)
    else setSaved(true)
    setLoading(false)
  }

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <h3 style={{ margin: 0, fontSize: 15, color: 'var(--ink)' }}>{label}</h3>
        <span style={{ fontSize: 12, color: 'var(--ink-dim)', textTransform: 'capitalize' }}>{formatMonthKey(monthKey)}</span>
      </div>

      {submitted && (
        <p style={{ fontSize: 12, color: 'var(--green)', margin: '0 0 12px' }}>
          ✓ Ingediend op {new Date(initialInput!.submitted_at!).toLocaleDateString('nl-NL')}
        </p>
      )}

      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={6}
        placeholder={`Wat speelt er ${label.toLowerCase()} bij jullie? Acties, evenementen, thema's, nieuwe producten...`}
        style={{
          width: '100%', border: '1px solid var(--hairline)', borderRadius: 10,
          padding: 10, fontSize: 13.5, resize: 'vertical', fontFamily: 'Inter, sans-serif',
          color: 'var(--ink)', lineHeight: 1.6,
        }}
      />

      {error && <p style={{ color: 'var(--rose)', fontSize: 12, margin: '8px 0 0' }}>{error}</p>}
      {saved && <p style={{ color: 'var(--green)', fontSize: 12, margin: '8px 0 0' }}>Opgeslagen.</p>}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button onClick={() => handleSave(false)} disabled={loading}
          style={{ background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)', borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: loading ? .5 : 1 }}>
          Opslaan als concept
        </button>
        <button onClick={() => handleSave(true)} disabled={loading}
          style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: loading ? .5 : 1 }}>
          {submitted ? 'Opnieuw indienen' : 'Indienen'}
        </button>
      </div>
    </div>
  )
}
