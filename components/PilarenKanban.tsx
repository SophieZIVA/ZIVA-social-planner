'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Pillar { id: string; name: string; platform: string; position: number }
interface Idea { id: string; pillar_id: string; text: string; position: number }
interface Props { organizationId: string; initialPillars: Pillar[]; initialIdeas: Idea[] }

const PLATFORM_LABELS: Record<string, string> = { igfb: 'Instagram / Facebook', tiktok: 'TikTok' }

export default function PilarenKanban({ organizationId, initialPillars, initialIdeas }: Props) {
  const [pillars, setPillars] = useState(initialPillars)
  const [ideas, setIdeas] = useState(initialIdeas)
  const [newPillarName, setNewPillarName] = useState('')
  const [newPillarPlatform, setNewPillarPlatform] = useState<'igfb' | 'tiktok'>('igfb')
  const [newIdeaText, setNewIdeaText] = useState<Record<string, string>>({})

  const supabase = createClient()

  const addPillar = async () => {
    if (!newPillarName.trim()) return
    const { data } = await supabase.from('pillars').insert({
      organization_id: organizationId,
      name: newPillarName.trim(),
      platform: newPillarPlatform,
      position: pillars.length,
    }).select().single()
    if (data) { setPillars(p => [...p, data]); setNewPillarName('') }
  }

  const deletePillar = async (id: string) => {
    await supabase.from('pillars').delete().eq('id', id)
    setPillars(p => p.filter(x => x.id !== id))
    setIdeas(i => i.filter(x => x.pillar_id !== id))
  }

  const addIdea = async (pillarId: string) => {
    const text = newIdeaText[pillarId]?.trim()
    if (!text) return
    const { data } = await supabase.from('ideas').insert({
      pillar_id: pillarId, text, position: ideas.filter(i => i.pillar_id === pillarId).length,
    }).select().single()
    if (data) { setIdeas(i => [...i, data]); setNewIdeaText(p => ({ ...p, [pillarId]: '' })) }
  }

  const deleteIdea = async (id: string) => {
    await supabase.from('ideas').delete().eq('id', id)
    setIdeas(i => i.filter(x => x.id !== id))
  }

  return (
    <div>
      {/* Nieuwe pilaar */}
      <div style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 13, padding: 16, marginBottom: 24, display: 'flex', gap: 8, alignItems: 'flex-end', maxWidth: 480 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            value={newPillarName}
            onChange={e => setNewPillarName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addPillar()}
            placeholder="Naam nieuwe pilaar..."
            style={{ border: '1px solid var(--hairline)', borderRadius: 9, padding: '8px 10px', fontSize: 13, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}
          />
          <select
            value={newPillarPlatform}
            onChange={e => setNewPillarPlatform(e.target.value as 'igfb' | 'tiktok')}
            style={{ border: '1px solid var(--hairline)', borderRadius: 9, padding: '8px 10px', fontSize: 13, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}
          >
            <option value="igfb">Instagram / Facebook</option>
            <option value="tiktok">TikTok</option>
          </select>
        </div>
        <button onClick={addPillar} disabled={!newPillarName.trim()}
          style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', opacity: newPillarName.trim() ? 1 : .4 }}>
          + Pilaar
        </button>
      </div>

      {/* Kanban per platform */}
      {(['igfb', 'tiktok'] as const).map(platform => {
        const platformPillars = pillars.filter(p => p.platform === platform)
        if (!platformPillars.length) return null
        return (
          <div key={platform} style={{ marginBottom: 32 }}>
            <h3 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--ink-dim)', marginBottom: 12, fontFamily: 'Poppins, sans-serif' }}>
              {PLATFORM_LABELS[platform]}
            </h3>
            <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
              {platformPillars.map(pillar => {
                const pillarIdeas = ideas.filter(i => i.pillar_id === pillar.id)
                return (
                  <div key={pillar.id} style={{ minWidth: 250, maxWidth: 250, background: 'var(--gray-soft)', borderRadius: 14, padding: 12, flexShrink: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{pillar.name}</h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 10.5, color: 'var(--ink-dim)', background: '#fff', padding: '2px 7px', borderRadius: 20 }}>{pillarIdeas.length}</span>
                        <button onClick={() => deletePillar(pillar.id)}
                          style={{ background: 'none', border: 'none', color: 'var(--ink-dim)', fontSize: 12, cursor: 'pointer', padding: 2 }}>
                          ✕
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
                      {pillarIdeas.map(idea => (
                        <div key={idea.id} style={{
                          background: '#fff', borderRadius: 10, padding: '10px 11px',
                          fontSize: 13.5, display: 'flex', justifyContent: 'space-between',
                          alignItems: 'flex-start', gap: 6, boxShadow: '0 1px 2px rgba(0,0,0,.04)',
                        }}>
                          <span style={{ flex: 1, color: 'var(--ink)' }}>{idea.text}</span>
                          <button onClick={() => deleteIdea(idea.id)}
                            style={{ background: 'none', border: 'none', color: 'var(--ink-dim)', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <input
                        value={newIdeaText[pillar.id] ?? ''}
                        onChange={e => setNewIdeaText(p => ({ ...p, [pillar.id]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && addIdea(pillar.id)}
                        placeholder="Idee toevoegen..."
                        style={{ flex: 1, border: '1px dashed #CFCFDA', borderRadius: 9, padding: '7px 9px', fontSize: 12, background: 'transparent', color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}
                      />
                      <button onClick={() => addIdea(pillar.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--purple)', fontSize: 16, fontWeight: 700, cursor: 'pointer', padding: '0 4px' }}>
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
        <p style={{ color: 'var(--ink-dim)', fontSize: 13 }}>Nog geen pilaren. Voeg hierboven de eerste toe.</p>
      )}
    </div>
  )
}
