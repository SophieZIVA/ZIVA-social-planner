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

const STATUS_LABELS: Record<string, string> = {
  concept: 'Concept',
  review: 'Review',
  akkoord: 'Akkoord',
  rejected: 'Afgewezen',
}

const STATUS_COLORS: Record<string, string> = {
  concept: 'bg-gray-100 text-gray-600',
  review: 'bg-yellow-100 text-yellow-700',
  akkoord: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

const PLATFORM_LABELS: Record<string, string> = {
  igfb: 'IG/FB',
  tiktok: 'TikTok',
}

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
  // Start week on Monday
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
    await supabase
      .from('posts')
      .update({ status: newStatus, reject_reason: newStatus === 'rejected' ? rejectReason : null })
      .eq('id', post.id)
    setLoading(false)
    setSelectedPost(null)
    setRejectReason('')
    router.refresh()
  }

  const monthName = currentMonth.toLocaleString('nl-NL', { month: 'long', year: 'numeric' })

  const days: (number | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
          className="p-1 hover:bg-gray-100 rounded"
        >
          ‹
        </button>
        <span className="font-medium text-gray-900 capitalize">{monthName}</span>
        <button
          onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
          className="p-1 hover:bg-gray-100 rounded"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-xl overflow-hidden border border-gray-200">
        {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(d => (
          <div key={d} className="bg-gray-50 text-center text-xs font-medium text-gray-500 py-2">
            {d}
          </div>
        ))}
        {days.map((day, i) => {
          const dateKey = day
            ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            : null
          const dayPosts = dateKey ? (postsByDate[dateKey] ?? []) : []

          return (
            <div
              key={i}
              className="bg-white min-h-[80px] p-1.5"
            >
              {day && (
                <>
                  <span className="text-xs text-gray-400">{day}</span>
                  <div className="mt-1 space-y-1">
                    {dayPosts.map(post => (
                      <button
                        key={post.id}
                        onClick={() => setSelectedPost(post)}
                        className={`w-full text-left text-xs px-1.5 py-1 rounded truncate ${STATUS_COLORS[post.status]}`}
                      >
                        {PLATFORM_LABELS[post.platform]} · {post.title}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* Post detail modal */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setSelectedPost(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedPost.title}</h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  {new Date(selectedPost.post_date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}
                  {' · '}{PLATFORM_LABELS[selectedPost.platform]}
                  {' · '}{selectedPost.content_type}
                </p>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[selectedPost.status]}`}>
                {STATUS_LABELS[selectedPost.status]}
              </span>
            </div>

            {selectedPost.pillars && (
              <p className="text-sm text-gray-600 mb-2">Pilaar: <span className="font-medium">{selectedPost.pillars.name}</span></p>
            )}

            {selectedPost.caption && (
              <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 mb-4 whitespace-pre-wrap">
                {selectedPost.caption}
              </div>
            )}

            {selectedPost.reject_reason && (
              <div className="bg-red-50 rounded-lg p-3 text-sm text-red-700 mb-4">
                <strong>Reden afwijzing:</strong> {selectedPost.reject_reason}
              </div>
            )}

            {/* Klant kan akkoord geven of afwijzen als status 'review' is */}
            {!isBeheerder && selectedPost.status === 'review' && (
              <div className="space-y-3">
                <textarea
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Reden voor afwijzing (optioneel)"
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleStatusChange(selectedPost, 'akkoord')}
                    disabled={loading}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2 rounded-lg transition-colors"
                  >
                    Akkoord
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedPost, 'rejected')}
                    disabled={loading}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium py-2 rounded-lg transition-colors"
                  >
                    Afwijzen
                  </button>
                </div>
              </div>
            )}

            {/* Beheerder kan status wijzigen */}
            {isBeheerder && (
              <div className="flex gap-2 flex-wrap">
                {['concept', 'review', 'akkoord', 'rejected'].map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(selectedPost, s)}
                    disabled={loading || selectedPost.status === s}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${STATUS_COLORS[s]}`}
                  >
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setSelectedPost(null)}
              className="mt-4 w-full text-sm text-gray-500 hover:text-gray-900"
            >
              Sluiten
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
