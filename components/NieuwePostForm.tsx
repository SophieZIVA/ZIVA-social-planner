'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Pillar {
  id: string
  name: string
  platform: string
}

interface Props {
  organizationId: string
  pillars: Pillar[]
}

export default function NieuwePostForm({ organizationId, pillars }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    title: '',
    caption: '',
    platform: 'igfb',
    content_type: 'afbeelding',
    post_date: '',
    pillar_id: '',
    status: 'concept',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (field: string, value: string) => setForm(f => ({ ...f, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.from('posts').insert({
      organization_id: organizationId,
      title: form.title,
      caption: form.caption || null,
      platform: form.platform,
      content_type: form.content_type,
      post_date: form.post_date,
      pillar_id: form.pillar_id || null,
      status: form.status,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    router.back()
    router.refresh()
  }

  const filteredPillars = pillars.filter(p => p.platform === form.platform)

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Titel</label>
        <input
          required
          value={form.title}
          onChange={e => set('title', e.target.value)}
          placeholder="Productlancering video"
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
          <select
            value={form.platform}
            onChange={e => { set('platform', e.target.value); set('pillar_id', '') }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="igfb">Instagram/Facebook</option>
            <option value="tiktok">TikTok</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select
            value={form.content_type}
            onChange={e => set('content_type', e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="afbeelding">Afbeelding</option>
            <option value="video">Video</option>
            <option value="story">Story</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Datum</label>
        <input
          required
          type="date"
          value={form.post_date}
          onChange={e => set('post_date', e.target.value)}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {filteredPillars.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pilaar (optioneel)</label>
          <select
            value={form.pillar_id}
            onChange={e => set('pillar_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Geen pilaar</option>
            {filteredPillars.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <select
          value={form.status}
          onChange={e => set('status', e.target.value)}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="concept">Concept</option>
          <option value="review">Ter review</option>
          <option value="akkoord">Akkoord</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Caption (optioneel)</label>
        <textarea
          value={form.caption}
          onChange={e => set('caption', e.target.value)}
          rows={4}
          placeholder="Tekst die bij de post hoort..."
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors"
      >
        {loading ? 'Opslaan...' : 'Post inplannen'}
      </button>
    </form>
  )
}
