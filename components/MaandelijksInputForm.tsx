'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface InputRecord {
  month_key: string
  text: string | null
  submitted_at: string | null
}

interface Props {
  organizationId: string
  monthKey: string
  initialInput: InputRecord | null
  label: string
}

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
    setLoading(true)
    setError('')
    setSaved(false)

    const supabase = createClient()
    const { error } = await supabase
      .from('monthly_input')
      .upsert({
        organization_id: organizationId,
        month_key: monthKey,
        text: text || null,
        submitted_at: submit ? new Date().toISOString() : initialInput?.submitted_at ?? null,
      }, { onConflict: 'organization_id,month_key' })

    if (error) {
      setError(error.message)
    } else {
      setSaved(true)
    }
    setLoading(false)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-medium text-gray-900">{label}</h3>
        <span className="text-xs text-gray-400 capitalize">{formatMonthKey(monthKey)}</span>
      </div>

      {submitted && (
        <p className="text-xs text-green-600 mb-3">
          ✓ Ingediend op {new Date(initialInput!.submitted_at!).toLocaleDateString('nl-NL')}
        </p>
      )}

      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={6}
        placeholder={`Wat speelt er ${label.toLowerCase()} bij jullie? Acties, evenementen, thema's, nieuwe producten...`}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
      />

      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      {saved && <p className="text-green-600 text-sm mt-2">Opgeslagen.</p>}

      <div className="flex gap-2 mt-3">
        <button
          onClick={() => handleSave(false)}
          disabled={loading}
          className="text-sm text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          Opslaan als concept
        </button>
        <button
          onClick={() => handleSave(true)}
          disabled={loading}
          className="text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {submitted ? 'Opnieuw indienen' : 'Indienen'}
        </button>
      </div>
    </div>
  )
}
