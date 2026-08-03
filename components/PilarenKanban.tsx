'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Pillar {
  id: string
  name: string
  platform: string
  position: number
}

interface Idea {
  id: string
  pillar_id: string
  text: string
  position: number
}

interface Props {
  organizationId: string
  initialPillars: Pillar[]
  initialIdeas: Idea[]
}

const PLATFORM_LABELS: Record<string, string> = {
  igfb: 'Instagram / Facebook',
  tiktok: 'TikTok',
}

const PLATFORM_COLORS: Record<string, string> = {
  igfb: 'bg-pink-50 border-pink-200',
  tiktok: 'bg-slate-50 border-slate-200',
}

export default function PilarenKanban({ organizationId, initialPillars, initialIdeas }: Props) {
  const [pillars, setPillars] = useState<Pillar[]>(initialPillars)
  const [ideas, setIdeas] = useState<Idea[]>(initialIdeas)
  const [newPillarName, setNewPillarName] = useState('')
  const [newPillarPlatform, setNewPillarPlatform] = useState<'igfb' | 'tiktok'>('igfb')
  const [newIdeaText, setNewIdeaText] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const supabase = createClient()

  const addPillar = async () => {
    if (!newPillarName.trim()) return
    setLoading(true)
    const { data } = await supabase
      .from('pillars')
      .insert({
        organization_id: organizationId,
        name: newPillarName.trim(),
        platform: newPillarPlatform,
        position: pillars.length,
      })
      .select()
      .single()
    if (data) {
      setPillars(prev => [...prev, data])
      setNewPillarName('')
    }
    setLoading(false)
  }

  const deletePillar = async (pillarId: string) => {
    await supabase.from('pillars').delete().eq('id', pillarId)
    setPillars(prev => prev.filter(p => p.id !== pillarId))
    setIdeas(prev => prev.filter(i => i.pillar_id !== pillarId))
  }

  const addIdea = async (pillarId: string) => {
    const text = newIdeaText[pillarId]?.trim()
    if (!text) return
    const pillarIdeas = ideas.filter(i => i.pillar_id === pillarId)
    const { data } = await supabase
      .from('ideas')
      .insert({ pillar_id: pillarId, text, position: pillarIdeas.length })
      .select()
      .single()
    if (data) {
      setIdeas(prev => [...prev, data])
      setNewIdeaText(prev => ({ ...prev, [pillarId]: '' }))
    }
  }

  const deleteIdea = async (ideaId: string) => {
    await supabase.from('ideas').delete().eq('id', ideaId)
    setIdeas(prev => prev.filter(i => i.id !== ideaId))
  }

  const platforms = ['igfb', 'tiktok'] as const

  return (
    <div className="space-y-8">
      {/* Nieuwe pilaar toevoegen */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 max-w-md flex gap-2 items-end">
        <div className="flex-1 space-y-2">
          <input
            value={newPillarName}
            onChange={e => setNewPillarName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addPillar()}
            placeholder="Naam nieuwe pilaar..."
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={newPillarPlatform}
            onChange={e => setNewPillarPlatform(e.target.value as 'igfb' | 'tiktok')}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="igfb">Instagram / Facebook</option>
            <option value="tiktok">TikTok</option>
          </select>
        </div>
        <button
          onClick={addPillar}
          disabled={loading || !newPillarName.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors h-9"
        >
          + Pilaar
        </button>
      </div>

      {/* Kanban per platform */}
      {platforms.map(platform => {
        const platformPillars = pillars.filter(p => p.platform === platform)
        if (platformPillars.length === 0) return null

        return (
          <div key={platform}>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              {PLATFORM_LABELS[platform]}
            </h3>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {platformPillars.map(pillar => {
                const pillarIdeas = ideas.filter(i => i.pillar_id === pillar.id)
                return (
                  <div
                    key={pillar.id}
                    className={`flex-shrink-0 w-64 rounded-xl border p-4 ${PLATFORM_COLORS[platform]}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900 text-sm">{pillar.name}</h4>
                      <button
                        onClick={() => deletePillar(pillar.id)}
                        className="text-gray-300 hover:text-red-500 text-xs"
                        title="Pilaar verwijderen"
                      >
                        ×
                      </button>
                    </div>

                    <div className="space-y-1.5 mb-3">
                      {pillarIdeas.map(idea => (
                        <div
                          key={idea.id}
                          className="flex items-start gap-1.5 bg-white rounded-lg px-2.5 py-2 text-xs text-gray-700 shadow-sm"
                        >
                          <span className="flex-1">{idea.text}</span>
                          <button
                            onClick={() => deleteIdea(idea.id)}
                            className="text-gray-300 hover:text-red-500 flex-shrink-0"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        value={newIdeaText[pillar.id] ?? ''}
                        onChange={e => setNewIdeaText(prev => ({ ...prev, [pillar.id]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && addIdea(pillar.id)}
                        placeholder="Idee toevoegen..."
                        className="flex-1 px-2 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                      />
                      <button
                        onClick={() => addIdea(pillar.id)}
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium px-1.5"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {pillars.length === 0 && (
        <p className="text-gray-400 text-sm">Nog geen pilaren. Voeg hierboven de eerste toe.</p>
      )}
    </div>
  )
}
