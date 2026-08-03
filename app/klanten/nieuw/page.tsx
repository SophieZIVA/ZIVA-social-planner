'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function NieuweKlantPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [emails, setEmails] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()

    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .insert({ name })
      .select()
      .single()

    if (orgError || !org) {
      setError(orgError?.message || 'Organisatie aanmaken mislukt')
      setLoading(false)
      return
    }

    // Stuur magic link uitnodigingen voor alle e-mailadressen
    const emailList = emails.split('\n').map(e => e.trim()).filter(Boolean)
    for (const email of emailList) {
      const { error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
        data: { role: 'klant' },
      })
      if (inviteError) {
        setError(`Fout bij uitnodigen ${email}: ${inviteError.message}`)
        setLoading(false)
        return
      }
    }

    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4">
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-900">
          ← Terug naar dashboard
        </Link>
      </header>

      <main className="max-w-xl mx-auto px-6 py-8">
        <h1 className="text-xl font-semibold text-gray-900 mb-6">Nieuwe klant toevoegen</h1>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bedrijfsnaam</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Rembrandt BV"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              E-mailadressen klant (één per regel)
            </label>
            <textarea
              value={emails}
              onChange={e => setEmails(e.target.value)}
              placeholder="contact@rembrandt.nl&#10;marketing@rembrandt.nl"
              rows={4}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">Deze gebruikers ontvangen een uitnodigingsmail.</p>
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors"
          >
            {loading ? 'Aanmaken...' : 'Klant aanmaken'}
          </button>
        </form>
      </main>
    </div>
  )
}
