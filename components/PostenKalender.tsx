'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Post {
  id: string
  post_date: string
  title: string
  platform: string
  content_type: string
  status: string
  caption: string | null
  reject_reason: string | null
  pillars: { name: string } | null
}

interface Props {
  posts: Post[]
  organizationId: string
  isBeheerder: boolean
}

const TYPE_COLORS: Record<string, string> = {
  video: '#4C6FE0',
  story: '#D6488B',
  afbeelding: '#1F9E92',
}

const STATUS_LABELS: Record<string, string> = {
  concept: 'Concept',
  review: 'Ter goedkeuring',
  akkoord: 'Akkoord',
  rejected: 'Afgewezen',
}

const STATUS_ICONS: Record<string, string> = {
  concept: '📝',
  review: '⏳',
  akkoord: '✅',
  rejected: '✕',
}

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  concept: { bg: 'var(--gray-soft)', color: 'var(--ink-dim)' },
  review: { bg: 'var(--amber-soft)', color: 'var(--amber)' },
  akkoord: { bg: 'var(--green-soft)', color: 'var(--green)' },
  rejected: { bg: 'var(--rose-soft)', color: 'var(--rose)' },
}

const PLATFORM_LABELS: Record<string, string> = { igfb: 'IG/FB', tiktok: 'TikTok' }

export default function PostenKalender({ posts, organizationId, isBeheerder }: Props) {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startOffset = (firstDay + 6) % 7

  const postsByDate: Record<string, Post[]> = {}
  for (const post of posts) {
    const key = post.post_date.slice(0, 10)
    if (!postsByDate[key]) postsByDate[key] = []
    postsByDate[key].push(post)
  }

  const handleStatusChange = async (post: Post, newStatus: string) => {
    setLoading(true)
    const supabase = createClient()
    await supabase.from('posts').update({
      status: newStatus,
      reject_reason: newStatus === 'rejected' ? rejectReason : null,
    }).eq('id', post.id)
    setLoading(false)
    setSelectedPost(null)
    setRejectReason('')
    router.refresh()
  }

  const monthName = currentMonth.toLocaleString('nl-NL', { month: 'long', year: 'numeric' })
  const today = new Date().toISOString().slice(0, 10)

  const days: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div>
      {/* Month nav */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, background: 'var(--gray-soft)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        <button onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
          style={{ padding: '7px 12px', border: 'none', background: 'transparent', borderRadius: 7, fontSize: 13, fontWeight: 700, color: 'var(--ink-dim)', cursor: 'pointer' }}>
          ‹
        </button>
        <span style={{ padding: '7px 12px', borderRadius: 7, fontSize: 12.5, fontWeight: 700, background: 'var(--purple)', color: '#fff', textTransform: 'capitalize' }}>
          {monthName}
        </span>
        <button onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
          style={{ padding: '7px 12px', border: 'none', background: 'transparent', borderRadius: 7, fontSize: 13, fontWeight: 700, color: 'var(--ink-dim)', cursor: 'pointer' }}>
          ›
        </button>
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 7, marginBottom: 22 }}>
        {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--ink-dim)', paddingBottom: 6 }}>
            {d}
          </div>
        ))}
        {days.map((day, i) => {
          const dateKey = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null
          const dayPosts = dateKey ? (postsByDate[dateKey] ?? []) : []
          const isToday = dateKey === today
          const isEmpty = !day

          return (
            <div key={i} style={{
              background: isEmpty ? 'transparent' : 'var(--card)',
              border: isEmpty ? '1px dashed var(--hairline)' : '1px solid var(--hairline)',
              borderRadius: 11,
              minHeight: 126,
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}>
              {day && (
                <>
                  <span style={{ fontSize: 13, color: isToday ? 'var(--purple)' : 'var(--ink-dim)', fontWeight: isToday ? 800 : 700 }}>
                    {day}
                  </span>
                  {dayPosts.slice(0, 3).map(post => (
                    <button
                      key={post.id}
                      onClick={() => setSelectedPost(post)}
                      style={{
                        background: TYPE_COLORS[post.content_type] ?? 'var(--purple)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 7,
                        padding: '4px 7px',
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: 'left',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <span style={{ fontSize: 10, opacity: .9, flexShrink: 0 }}>{STATUS_ICONS[post.status]}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{post.title}</span>
                    </button>
                  ))}
                  {dayPosts.length > 3 && (
                    <span style={{ fontSize: 11, color: 'var(--ink-dim)', fontWeight: 700 }}>+{dayPosts.length - 3} meer</span>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* Modal */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(16,20,78,0.45)',
            zIndex: 100, display: 'flex',
            alignItems: 'center', justifyContent: 'center', padding: 20,
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{
            background: '#fff', borderRadius: 16, padding: 24,
            width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: 17, color: 'var(--ink)' }}>{selectedPost.title}</h3>
                <div style={{ fontSize: 13, color: 'var(--ink-dim)' }}>
                  {new Date(selectedPost.post_date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}
                  {' · '}{PLATFORM_LABELS[selectedPost.platform]}
                  {' · '}{selectedPost.content_type}
                </div>
              </div>
              <span style={{
                ...STATUS_STYLE[selectedPost.status],
                fontSize: 12, fontWeight: 800, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap',
              }}>
                {STATUS_LABELS[selectedPost.status]}
              </span>
            </div>

            {selectedPost.pillars && (
              <p style={{ fontSize: 13, color: 'var(--ink-dim)', margin: '0 0 12px' }}>
                Pilaar: <strong style={{ color: 'var(--ink)' }}>{selectedPost.pillars.name}</strong>
              </p>
            )}

            {selectedPost.caption && (
              <div style={{ background: 'var(--gray-soft)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: 'var(--ink)', marginBottom: 16, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                {selectedPost.caption}
              </div>
            )}

            {selectedPost.reject_reason && (
              <div style={{ background: 'var(--rose-soft)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: 'var(--rose)', marginBottom: 16 }}>
                <strong>Reden afwijzing:</strong> {selectedPost.reject_reason}
              </div>
            )}

            {/* Klant: akkoord / afwijzen */}
            {!isBeheerder && selectedPost.status === 'review' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Reden voor afwijzing (optioneel)"
                  rows={2}
                  style={{ width: '100%', border: '1px solid var(--hairline)', borderRadius: 9, padding: 9, fontSize: 12.5, resize: 'vertical', fontFamily: 'Inter, sans-serif' }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleStatusChange(selectedPost, 'akkoord')} disabled={loading}
                    style={{ flex: 1, background: 'var(--green)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                    ✓ Akkoord
                  </button>
                  <button onClick={() => handleStatusChange(selectedPost, 'rejected')} disabled={loading}
                    style={{ flex: 1, background: '#fff', border: '1px solid var(--rose)', color: 'var(--rose)', borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                    ✕ Afwijzen
                  </button>
                </div>
              </div>
            )}

            {/* Beheerder: status wissel */}
            {isBeheerder && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['concept', 'review', 'akkoord', 'rejected'] as const).map(s => (
                  <button key={s} onClick={() => handleStatusChange(selectedPost, s)}
                    disabled={loading || selectedPost.status === s}
                    style={{
                      ...STATUS_STYLE[s],
                      border: 'none', borderRadius: 8, padding: '7px 12px',
                      fontSize: 12, fontWeight: 800, cursor: 'pointer',
                      opacity: selectedPost.status === s ? .4 : 1,
                    }}>
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            )}

            <button onClick={() => setSelectedPost(null)}
              style={{ marginTop: 16, width: '100%', background: 'none', border: 'none', color: 'var(--ink-dim)', fontSize: 13, cursor: 'pointer' }}>
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
