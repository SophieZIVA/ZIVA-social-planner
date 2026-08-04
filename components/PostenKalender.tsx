'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { sendPostForReview } from '@/app/actions/posts'

interface Post {
  id: string
  post_date: string
  title: string
  platform: string
  content_type: string
  status: string
  caption: string | null
  reject_reason: string | null
  image_url?: string | null
  pillar_id: string | null
  pillars: { name: string } | null
}

interface Pillar {
  id: string
  name: string
  platform: string
}

interface Props {
  posts: Post[]
  organizationId: string
  isBeheerder: boolean
  pillars: Pillar[]
  orgName?: string
}

const TYPE_CONFIG: Record<string, { color: string; emoji: string; label: string }> = {
  video:      { color: '#4C6FE0', emoji: '🎥', label: 'Video' },
  story:      { color: '#D6488B', emoji: '⚡', label: 'Story' },
  afbeelding: { color: '#1F9E92', emoji: '🖼️', label: 'Afbeelding' },
}

const STATUS_LABELS: Record<string, string> = {
  concept: 'Concept', review: 'Ter goedkeuring', akkoord: 'Akkoord', rejected: 'Afgewezen',
}
const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  concept:  { bg: 'var(--gray-soft)', color: 'var(--ink-dim)' },
  review:   { bg: 'var(--amber-soft)', color: 'var(--amber)' },
  akkoord:  { bg: 'var(--green-soft)', color: 'var(--green)' },
  rejected: { bg: 'var(--rose-soft)', color: 'var(--rose)' },
}
const STATUS_ICONS: Record<string, string> = {
  concept: '📝', review: '⏳', akkoord: '✅', rejected: '✕',
}

// Nederlandse feestdagen & seizoenen 2025–2027
const HOLIDAYS: Record<string, string> = {
  // 2025
  '2025-01-01': 'Nieuwjaar 🎆',
  '2025-02-14': 'Valentijnsdag 💝',
  '2025-03-02': 'Carnaval 🎭',
  '2025-03-20': 'Start lente 🌸',
  '2025-04-18': 'Goede Vrijdag',
  '2025-04-20': 'Pasen 🐣',
  '2025-04-26': 'Koningsdag 🧡',
  '2025-05-04': 'Dodenherdenking',
  '2025-05-05': 'Bevrijdingsdag 🇳🇱',
  '2025-05-11': 'Moederdag 💐',
  '2025-05-29': 'Hemelvaartsdag',
  '2025-06-08': 'Pinksteren',
  '2025-06-15': 'Vaderdag ☀️',
  '2025-06-21': 'Start zomer ☀️',
  '2025-09-23': 'Start herfst 🍂',
  '2025-10-31': 'Halloween 🎃',
  '2025-11-11': 'Sint Maarten 🏮',
  '2025-12-05': 'Sinterklaas 🎅',
  '2025-12-21': 'Start winter ❄️',
  '2025-12-25': 'Kerst 🎄',
  '2025-12-26': 'Tweede Kerst 🎄',
  '2025-12-31': 'Oud & Nieuw 🎆',
  // 2026
  '2026-01-01': 'Nieuwjaar 🎆',
  '2026-02-14': 'Valentijnsdag 💝',
  '2026-02-15': 'Carnaval 🎭',
  '2026-03-20': 'Start lente 🌸',
  '2026-04-03': 'Goede Vrijdag',
  '2026-04-05': 'Pasen 🐣',
  '2026-04-27': 'Koningsdag 🧡',
  '2026-05-04': 'Dodenherdenking',
  '2026-05-05': 'Bevrijdingsdag 🇳🇱',
  '2026-05-10': 'Moederdag 💐',
  '2026-05-14': 'Hemelvaartsdag',
  '2026-05-24': 'Pinksteren',
  '2026-06-21': 'Vaderdag & Start zomer ☀️',
  '2026-09-23': 'Start herfst 🍂',
  '2026-10-31': 'Halloween 🎃',
  '2026-11-11': 'Sint Maarten 🏮',
  '2026-12-05': 'Sinterklaas 🎅',
  '2026-12-21': 'Start winter ❄️',
  '2026-12-25': 'Kerst 🎄',
  '2026-12-26': 'Tweede Kerst 🎄',
  '2026-12-31': 'Oud & Nieuw 🎆',
  // 2027
  '2027-01-01': 'Nieuwjaar 🎆',
  '2027-02-07': 'Carnaval 🎭',
  '2027-02-14': 'Valentijnsdag 💝',
  '2027-03-20': 'Start lente 🌸',
  '2027-03-26': 'Goede Vrijdag',
  '2027-03-28': 'Pasen 🐣',
  '2027-04-27': 'Koningsdag 🧡',
  '2027-05-04': 'Dodenherdenking',
  '2027-05-05': 'Bevrijdingsdag 🇳🇱',
  '2027-05-09': 'Moederdag 💐',
  '2027-05-06': 'Hemelvaartsdag',
  '2027-05-16': 'Pinksteren',
  '2027-06-20': 'Vaderdag ☀️',
  '2027-06-21': 'Start zomer ☀️',
  '2027-09-23': 'Start herfst 🍂',
  '2027-10-31': 'Halloween 🎃',
  '2027-11-11': 'Sint Maarten 🏮',
  '2027-12-05': 'Sinterklaas 🎅',
  '2027-12-21': 'Start winter ❄️',
  '2027-12-25': 'Kerst 🎄',
  '2027-12-26': 'Tweede Kerst 🎄',
  '2027-12-31': 'Oud & Nieuw 🎆',
}

function isVideo(src: string, file?: File | null): boolean {
  if (file) return file.type.startsWith('video/')
  return /\.(mp4|mov|avi|webm|mkv|m4v)$/i.test(src)
}

const inputStyle = {
  width: '100%', border: '1px solid var(--hairline)', borderRadius: 9,
  padding: '9px 11px', fontSize: 13, color: 'var(--ink)',
  fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' as const,
}
const labelStyle = {
  display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--ink-dim)',
  marginBottom: 5, textTransform: 'uppercase' as const, letterSpacing: '.04em',
  fontFamily: 'Poppins, sans-serif',
}

export default function PostenKalender({ posts, organizationId, isBeheerder, pillars, orgName }: Props) {
  const [platform, setPlatform] = useState<'igfb' | 'tiktok'>('igfb')
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)
  const [addDate, setAddDate] = useState<string | null>(null)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [editingPost, setEditingPost] = useState<{
    title: string; content_type: string; pillar_id: string
    caption: string; post_date: string; status: string
  } | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rejectReason, setRejectReason] = useState('')

  // Caption inline editing in view modal
  const [captionEdit, setCaptionEdit] = useState('')

  // Image upload — add modal
  const [addImageFile, setAddImageFile] = useState<File | null>(null)
  const fileRefAdd = useRef<HTMLInputElement>(null)

  // Image upload — view/edit modal
  const [viewImageFile, setViewImageFile] = useState<File | null>(null)
  const [viewImagePreview, setViewImagePreview] = useState<string | null>(null)
  const fileRefView = useRef<HTMLInputElement>(null)

  const setViewFile = (file: File | null) => {
    if (viewImagePreview) URL.revokeObjectURL(viewImagePreview)
    setViewImageFile(file)
    setViewImagePreview(file ? URL.createObjectURL(file) : null)
  }

  const router = useRouter()

  const [newPost, setNewPost] = useState({
    title: '', content_type: 'afbeelding', pillar_id: '', caption: '',
  })

  const supabase = createClient()

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startOffset = (firstDay + 6) % 7
  const today = new Date().toISOString().slice(0, 10)
  const monthName = currentMonth.toLocaleString('nl-NL', { month: 'long', year: 'numeric' })

  const filteredPosts = posts.filter(p => p.platform === platform)
  const postsByDate: Record<string, Post[]> = {}
  for (const post of filteredPosts) {
    const key = post.post_date.slice(0, 10)
    if (!postsByDate[key]) postsByDate[key] = []
    postsByDate[key].push(post)
  }

  const platformPillars = pillars.filter(p => p.platform === platform)
  const days = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  // Statistics
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`
  const monthPosts = filteredPosts.filter(p => p.post_date.startsWith(monthKey))
  const typeStats = Object.keys(TYPE_CONFIG).map(t => ({
    type: t, count: monthPosts.filter(p => p.content_type === t).length,
  }))
  const pillarStats = platformPillars.map(pillar => ({
    ...pillar,
    total: filteredPosts.filter(p => p.pillar_id === pillar.id).length,
    thisMonth: monthPosts.filter(p => p.pillar_id === pillar.id).length,
  })).sort((a, b) => b.total - a.total)
  const noPillarCount = monthPosts.filter(p => !p.pillar_id).length

  const closeModal = () => {
    setAddDate(null); setSelectedPost(null); setEditingPost(null)
    setDeleteConfirm(false); setError(''); setRejectReason('')
    setAddImageFile(null); setViewFile(null); setCaptionEdit('')
    setNewPost({ title: '', content_type: 'afbeelding', pillar_id: '', caption: '' })
  }

  const handleSaveCaption = async () => {
    if (!selectedPost) return
    setLoading(true)
    await supabase.from('posts').update({ caption: captionEdit || null }).eq('id', selectedPost.id)
    setLoading(false)
    router.refresh()
  }

  const uploadFile = async (file: File, postId: string): Promise<string | null> => {
    const ext = file.name.split('.').pop()
    const path = `${organizationId}/${postId}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('media').upload(path, file, { upsert: true })
    if (uploadError) { setError('Upload mislukt: ' + uploadError.message); return null }
    const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(path)
    return publicUrl
  }

  const handleAddPost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addDate || !newPost.title.trim()) return
    setLoading(true); setError('')

    const { data: inserted, error: insertError } = await supabase.from('posts').insert({
      organization_id: organizationId,
      title: newPost.title.trim(),
      caption: newPost.caption.trim() || null,
      platform, content_type: newPost.content_type,
      post_date: addDate,
      pillar_id: newPost.pillar_id || null,
      status: 'concept',
    }).select('id').single()

    if (insertError || !inserted) { setError(insertError?.message ?? 'Opslaan mislukt'); setLoading(false); return }

    if (addImageFile) {
      const url = await uploadFile(addImageFile, inserted.id)
      if (url) await supabase.from('posts').update({ image_url: url }).eq('id', inserted.id)
    }

    setLoading(false)
    if (!error) { closeModal(); router.refresh() }
  }

  const handleStatusChange = async (post: Post, newStatus: string) => {
    setLoading(true)
    await supabase.from('posts').update({
      status: newStatus,
      reject_reason: newStatus === 'rejected' ? rejectReason : null,
    }).eq('id', post.id)
    setLoading(false); closeModal(); router.refresh()
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPost || !editingPost) return
    setLoading(true); setError('')
    const { error: saveErr } = await supabase.from('posts').update({
      title: editingPost.title,
      content_type: editingPost.content_type,
      pillar_id: editingPost.pillar_id || null,
      caption: editingPost.caption || null,
      post_date: editingPost.post_date,
      status: editingPost.status,
    }).eq('id', selectedPost.id)
    if (saveErr) { setError(saveErr.message); setLoading(false); return }

    let newImageUrl = selectedPost.image_url
    if (viewImageFile) {
      const url = await uploadFile(viewImageFile, selectedPost.id)
      if (url) {
        await supabase.from('posts').update({ image_url: url }).eq('id', selectedPost.id)
        newImageUrl = url
      }
    }

    // Go back to view modal with updated data — don't close
    setSelectedPost(prev => prev ? {
      ...prev,
      title: editingPost.title,
      content_type: editingPost.content_type,
      pillar_id: editingPost.pillar_id || null,
      caption: editingPost.caption || null,
      post_date: editingPost.post_date,
      status: editingPost.status,
      image_url: newImageUrl,
    } : prev)
    setCaptionEdit(editingPost.caption || '')
    setEditingPost(null)
    setViewFile(null)
    setLoading(false)
    router.refresh()
  }

  const handleDelete = async () => {
    if (!selectedPost) return
    setLoading(true)
    await supabase.from('posts').delete().eq('id', selectedPost.id)
    setLoading(false); closeModal(); router.refresh()
  }

  const handleViewImageUpload = async (sendToReview: boolean) => {
    if (!viewImageFile || !selectedPost) return
    setLoading(true); setError('')
    const url = await uploadFile(viewImageFile, selectedPost.id)
    if (!url) { setLoading(false); return }
    await supabase.from('posts').update({
      image_url: url,
      ...(sendToReview ? { status: 'review' } : {}),
    }).eq('id', selectedPost.id)
    setLoading(false)
    if (sendToReview) {
      closeModal(); router.refresh()
    } else {
      // Stay in modal — update local post so preview keeps showing the uploaded media
      setSelectedPost(prev => prev ? { ...prev, image_url: url } : prev)
      setViewFile(null)
      router.refresh()
    }
  }

  const handleSendForReview = async () => {
    if (!selectedPost) return
    setLoading(true); setError('')

    // Upload image if a new file was selected
    if (viewImageFile) {
      const url = await uploadFile(viewImageFile, selectedPost.id)
      if (!url) { setLoading(false); return }
      await supabase.from('posts').update({ image_url: url }).eq('id', selectedPost.id)
    }

    // Save caption if changed
    if (captionEdit !== (selectedPost.caption ?? '')) {
      await supabase.from('posts').update({ caption: captionEdit || null }).eq('id', selectedPost.id)
    }

    // Change status and get member emails
    const result = await sendPostForReview(selectedPost.id, organizationId)
    setLoading(false)

    if ('error' in result) { setError(result.error); return }

    // Open default mail client with pre-filled email
    if (result.emails.length > 0) {
      const postDate = new Date(selectedPost.post_date + 'T12:00:00')
        .toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
      const platformLabel = selectedPost.platform === 'igfb' ? 'Instagram / Facebook' : 'TikTok'
      const subject = encodeURIComponent(`Post ter goedkeuring: ${selectedPost.title}`)
      const body = encodeURIComponent(
        `Hoi,\n\nEr staat een nieuwe post klaar ter goedkeuring in ZIVA Social Planner.\n\nPost: ${selectedPost.title}\nPlatform: ${platformLabel}\nDatum: ${postDate}\n\nBekijk en keur de post goed via je portaal:\nhttps://ziva-social-planner.vercel.app/portaal/kalender\n\nMet vriendelijke groet,\nZIVA Social Planning`
      )
      const a = document.createElement('a')
      a.href = `mailto:${result.emails.join(',')}?subject=${subject}&body=${body}`
      a.click()
    }

    closeModal(); router.refresh()
  }

  const openEdit = (post: Post) => {
    setEditingPost({
      title: post.title, content_type: post.content_type,
      pillar_id: post.pillar_id ?? '', caption: post.caption ?? '',
      post_date: post.post_date.slice(0, 10), status: post.status,
    })
    setViewFile(null)
  }

  const formatDate = (iso: string) =>
    new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })

  // ─── RENDER ────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Platform tabs */}
      <div style={{ display: 'flex', gap: 3, background: 'var(--gray-soft)', padding: 4, borderRadius: 12, width: 'fit-content', marginBottom: 18 }}>
        {(['igfb', 'tiktok'] as const).map(p => (
          <button key={p} onClick={() => setPlatform(p)} style={{
            padding: '8px 20px', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 700,
            cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
            background: platform === p ? '#fff' : 'transparent',
            color: platform === p ? 'var(--ink)' : 'var(--ink-dim)',
            boxShadow: platform === p ? '0 1px 4px rgba(0,0,0,.09)' : 'none',
          }}>
            {p === 'igfb' ? '📸 Instagram / Facebook' : '🎵 TikTok'}
          </button>
        ))}
      </div>

      {/* Legenda */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: cfg.color }} />
            <span>{cfg.emoji} {cfg.label}</span>
          </div>
        ))}
        <div style={{ width: 1, height: 12, background: 'var(--hairline)' }} />
        {Object.entries(STATUS_ICONS).map(([s, icon]) => (
          <span key={s} style={{ fontSize: 12, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>{icon} {STATUS_LABELS[s]}</span>
        ))}
        <div style={{ width: 1, height: 12, background: 'var(--hairline)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--amber)', fontFamily: 'Poppins, sans-serif' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--amber)' }} />
          <span>Feestdag / seizoen</span>
        </div>
      </div>

      {/* Navigatie: « ‹ maand › » */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 16 }}>
        {[
          { label: '«', months: -3, title: '3 maanden terug' },
          { label: '‹', months: -1, title: 'Vorige maand' },
        ].map(b => (
          <button key={b.label} onClick={() => setCurrentMonth(new Date(year, month + b.months, 1))} title={b.title}
            style={{ padding: '8px 12px', border: '1px solid var(--hairline)', background: 'var(--card)', borderRadius: 8, fontSize: 14, fontWeight: 800, color: 'var(--ink-dim)', cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
            {b.label}
          </button>
        ))}
        <span style={{ padding: '8px 22px', borderRadius: 8, fontSize: 13, fontWeight: 700, background: 'var(--purple)', color: '#fff', textTransform: 'capitalize', fontFamily: 'Poppins, sans-serif', minWidth: 170, textAlign: 'center' }}>
          {monthName}
        </span>
        {[
          { label: '›', months: 1, title: 'Volgende maand' },
          { label: '»', months: 3, title: '3 maanden vooruit' },
        ].map(b => (
          <button key={b.label} onClick={() => setCurrentMonth(new Date(year, month + b.months, 1))} title={b.title}
            style={{ padding: '8px 12px', border: '1px solid var(--hairline)', background: 'var(--card)', borderRadius: 8, fontSize: 14, fontWeight: 800, color: 'var(--ink-dim)', cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
            {b.label}
          </button>
        ))}
      </div>

      {/* Kalendergrid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 32 }}>
        {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--ink-dim)', paddingBottom: 6, fontFamily: 'Poppins, sans-serif' }}>
            {d}
          </div>
        ))}
        {days.map((day, i) => {
          const dateKey = day
            ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            : null
          const dayPosts = dateKey ? (postsByDate[dateKey] ?? []) : []
          const isToday = dateKey === today
          const holiday = dateKey ? HOLIDAYS[dateKey] : null
          const isHovered = hoveredDay === dateKey

          return (
            <div
              key={i}
              onMouseEnter={() => dateKey && setHoveredDay(dateKey)}
              onMouseLeave={() => setHoveredDay(null)}
              style={{
                background: !day ? 'transparent' : 'var(--card)',
                border: !day ? '1px dashed var(--hairline)' : `1px solid ${isToday ? 'var(--purple)' : 'var(--hairline)'}`,
                borderRadius: 11, minHeight: 118, padding: 7,
                display: 'flex', flexDirection: 'column', gap: 4,
                position: 'relative',
              }}
            >
              {day && (
                <>
                  <span style={{ fontSize: 12, color: isToday ? 'var(--purple)' : 'var(--ink-dim)', fontWeight: isToday ? 800 : 600, fontFamily: 'Poppins, sans-serif' }}>
                    {day}
                  </span>
                  {holiday && (
                    <div style={{
                      fontSize: 9, background: 'var(--amber-soft)', color: 'var(--amber)',
                      fontWeight: 800, lineHeight: 1.3, borderRadius: 4,
                      padding: '2px 5px', fontFamily: 'Poppins, sans-serif',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {holiday}
                    </div>
                  )}
                  {dayPosts.slice(0, 3).map(post => {
                    const cfg = TYPE_CONFIG[post.content_type] ?? TYPE_CONFIG.afbeelding
                    return (
                      <button key={post.id}
                        onClick={() => { setSelectedPost(post); setEditingPost(null); setCaptionEdit(post.caption ?? '') }}
                        style={{
                          background: cfg.color, color: '#fff', border: 'none',
                          borderRadius: 6, padding: '3px 6px', fontSize: 10.5, fontWeight: 700,
                          textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center',
                          gap: 3, overflow: 'hidden', fontFamily: 'Poppins, sans-serif',
                        }}>
                        <span style={{ flexShrink: 0 }}>{cfg.emoji}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                          {STATUS_ICONS[post.status]} {post.title}
                        </span>
                      </button>
                    )
                  })}
                  {dayPosts.length > 3 && (
                    <span style={{ fontSize: 10, color: 'var(--ink-dim)', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>+{dayPosts.length - 3} meer</span>
                  )}
                  {isBeheerder && isHovered && (
                    <button
                      onClick={() => { setAddDate(dateKey!); setNewPost({ title: '', content_type: 'afbeelding', pillar_id: '', caption: '' }); setAddImageFile(null) }}
                      style={{
                        position: 'absolute', bottom: 6, right: 6, width: 22, height: 22,
                        borderRadius: '50%', background: 'var(--purple)', color: '#fff',
                        border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 800, fontSize: 15, boxShadow: '0 2px 8px rgba(121,109,227,.45)',
                      }}
                      title="Post toevoegen">+</button>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* ─── STATISTIEKEN ─────────────────────────────────────────────────── */}
      <div style={{ borderTop: '2px solid var(--hairline)', paddingTop: 24, marginBottom: 8 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 13, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif', textTransform: 'uppercase', letterSpacing: '.05em' }}>
          Overzicht — {monthName}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>

          {/* Type-verdeling */}
          <div style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 13, padding: 18 }}>
            <h4 style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              Type content
            </h4>
            {monthPosts.length === 0 ? (
              <p style={{ color: 'var(--ink-dim)', fontSize: 13, margin: 0, fontFamily: 'Poppins, sans-serif' }}>Geen posts gepland deze maand.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {typeStats.map(({ type, count }) => {
                  const cfg = TYPE_CONFIG[type]
                  const pct = monthPosts.length > 0 ? Math.round((count / monthPosts.length) * 100) : 0
                  return (
                    <div key={type}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{cfg.emoji} {cfg.label}</span>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: cfg.color, fontFamily: 'Poppins, sans-serif' }}>{count}</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--gray-soft)', borderRadius: 3 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: cfg.color, borderRadius: 3 }} />
                      </div>
                    </div>
                  )
                })}
                <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
                  Totaal: <strong style={{ color: 'var(--ink)' }}>{monthPosts.length}</strong> posts
                </p>
              </div>
            )}
          </div>

          {/* Pilaar-verdeling */}
          <div style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 13, padding: 18 }}>
            <h4 style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              Per pilaar
            </h4>
            {platformPillars.length === 0 ? (
              <p style={{ color: 'var(--ink-dim)', fontSize: 13, margin: 0, fontFamily: 'Poppins, sans-serif' }}>Nog geen pilaren aangemaakt.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pillarStats.map(pillar => (
                  <div key={pillar.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: pillar.total === 0 ? 'var(--ink-dim)' : 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
                      {pillar.total === 0 && '⚠️ '}{pillar.name}
                    </span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, fontFamily: 'Poppins, sans-serif',
                        background: pillar.thisMonth > 0 ? 'var(--purple-soft)' : 'var(--gray-soft)',
                        color: pillar.thisMonth > 0 ? 'var(--purple-dark)' : 'var(--ink-dim)',
                      }}>{pillar.thisMonth} mnd</span>
                      <span style={{ fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>{pillar.total} tot.</span>
                    </div>
                  </div>
                ))}
                {noPillarCount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--hairline)', marginTop: 2 }}>
                    <span style={{ fontSize: 12, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>Zonder pilaar</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>{noPillarCount}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── ADD MODAL ──────────────────────────────────────────────────────── */}
      {addDate && (
        <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(16,20,78,.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 26, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>Post inplannen</h3>
            <p style={{ margin: '0 0 20px', fontSize: 12.5, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
              {formatDate(addDate)} · {platform === 'igfb' ? 'Instagram / Facebook' : 'TikTok'}
            </p>

            <form onSubmit={handleAddPost} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Titel</label>
                <input required value={newPost.title}
                  onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))}
                  placeholder="Bijv. Productlancering video" style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>Type</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
                    <button key={type} type="button"
                      onClick={() => setNewPost(p => ({ ...p, content_type: type }))}
                      style={{
                        flex: 1, padding: '10px 6px',
                        border: `2px solid ${newPost.content_type === type ? cfg.color : 'var(--hairline)'}`,
                        borderRadius: 10,
                        background: newPost.content_type === type ? cfg.color + '18' : '#fff',
                        cursor: 'pointer', fontSize: 12.5, fontWeight: 700,
                        color: newPost.content_type === type ? cfg.color : 'var(--ink-dim)',
                        fontFamily: 'Poppins, sans-serif', textAlign: 'center' as const,
                      }}>
                      <div style={{ fontSize: 20, marginBottom: 3 }}>{cfg.emoji}</div>
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {platformPillars.length > 0 && (
                <div>
                  <label style={labelStyle}>Pilaar (optioneel)</label>
                  <select value={newPost.pillar_id}
                    onChange={e => setNewPost(p => ({ ...p, pillar_id: e.target.value }))}
                    style={inputStyle}>
                    <option value="">Geen pilaar</option>
                    {platformPillars.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label style={labelStyle}>Beschrijving / idee (optioneel)</label>
                <textarea value={newPost.caption}
                  onChange={e => setNewPost(p => ({ ...p, caption: e.target.value }))}
                  placeholder="Beschrijf het idee of schrijf direct de caption voor deze post…" rows={3}
                  style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              {/* Afbeelding / video uploaden */}
              <div>
                <label style={labelStyle}>Afbeelding of video (optioneel)</label>
                <div style={{ border: '2px dashed var(--hairline)', borderRadius: 12, padding: '18px 12px', textAlign: 'center' as const }}>
                  <input type="file" ref={fileRefAdd} accept="image/*,video/*"
                    onChange={e => setAddImageFile(e.target.files?.[0] ?? null)}
                    style={{ display: 'none' }} />
                  {addImageFile ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 700, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Poppins, sans-serif' }}>
                        ✓ {addImageFile.name}
                      </span>
                      <button type="button" onClick={() => setAddImageFile(null)}
                        style={{ background: 'none', border: 'none', color: 'var(--rose)', fontSize: 12, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                        Verwijderen
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 30, marginBottom: 8 }}>📎</div>
                      <button type="button" onClick={() => fileRefAdd.current?.click()}
                        style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '9px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                        Bestand kiezen
                      </button>
                      <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>Afbeelding of video uploaden</p>
                    </div>
                  )}
                </div>
              </div>

              {error && <p style={{ color: 'var(--rose)', fontSize: 12, margin: 0, fontFamily: 'Poppins, sans-serif' }}>{error}</p>}

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={closeModal} style={{ flex: 1, background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink-dim)', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                  Annuleren
                </button>
                <button type="submit" disabled={loading} style={{ flex: 2, background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>
                  {loading ? 'Opslaan…' : 'Inplannen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── VIEW MODAL (split-pane) ─────────────────────────────────────────── */}
      {selectedPost && !editingPost && (
        <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(16,20,78,.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#fff', borderRadius: 16,
            width: '100%', maxWidth: 900,
            maxHeight: '92vh',
            display: 'flex', overflow: 'hidden',
            boxShadow: '0 20px 60px rgba(0,0,0,.25)',
          }}>

            {/* ── LEFT: details & actions ── */}
            <div style={{ flex: '0 0 420px', padding: 26, overflowY: 'auto', maxHeight: '92vh', borderRight: '1px solid var(--hairline)' }}>
              {deleteConfirm ? (
                <>
                  <h3 style={{ margin: '0 0 10px', color: 'var(--rose)', fontFamily: 'Poppins, sans-serif', fontWeight: 800 }}>Post verwijderen?</h3>
                  <p style={{ color: 'var(--ink-dim)', fontSize: 13, marginBottom: 20, fontFamily: 'Poppins, sans-serif' }}>Deze actie kan niet ongedaan worden gemaakt.</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setDeleteConfirm(false)} style={{ flex: 1, background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>Annuleren</button>
                    <button onClick={handleDelete} disabled={loading} style={{ flex: 1, background: 'var(--rose)', color: '#fff', border: 'none', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>{loading ? '…' : 'Ja, verwijderen'}</button>
                  </div>
                </>
              ) : (
                <>
                  {/* Post header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 20 }}>{TYPE_CONFIG[selectedPost.content_type]?.emoji ?? '📄'}</span>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{selectedPost.title}</h3>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>
                        {formatDate(selectedPost.post_date)} · {selectedPost.platform === 'igfb' ? 'Instagram/Facebook' : 'TikTok'}
                      </div>
                    </div>
                    <span style={{ ...STATUS_STYLE[selectedPost.status], fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0, fontFamily: 'Poppins, sans-serif' }}>
                      {STATUS_LABELS[selectedPost.status]}
                    </span>
                  </div>

                  {selectedPost.pillars && (
                    <p style={{ fontSize: 12.5, color: 'var(--ink-dim)', margin: '0 0 12px', fontFamily: 'Poppins, sans-serif' }}>
                      Pilaar: <strong style={{ color: 'var(--ink)' }}>{selectedPost.pillars.name}</strong>
                    </p>
                  )}

                  {/* Caption — editable for beheerder, static for klant */}
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ ...labelStyle, marginBottom: 6 }}>Caption</label>
                    {isBeheerder ? (
                      <>
                        <textarea
                          value={captionEdit}
                          onChange={e => setCaptionEdit(e.target.value)}
                          placeholder="Schrijf hier de caption voor deze post…"
                          rows={4}
                          style={{ ...inputStyle, resize: 'vertical' }}
                        />
                        {captionEdit !== (selectedPost.caption ?? '') && (
                          <button onClick={handleSaveCaption} disabled={loading}
                            style={{ marginTop: 6, background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>
                            {loading ? '…' : '💾 Caption opslaan'}
                          </button>
                        )}
                      </>
                    ) : selectedPost.caption ? (
                      <div style={{ background: 'var(--gray-soft)', borderRadius: 10, padding: '11px 13px', fontSize: 13, color: 'var(--ink)', whiteSpace: 'pre-wrap', lineHeight: 1.6, fontFamily: 'Poppins, sans-serif' }}>
                        {selectedPost.caption}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--ink-dim)', fontSize: 13, fontStyle: 'italic', margin: 0, fontFamily: 'Poppins, sans-serif' }}>Nog geen caption.</p>
                    )}
                  </div>

                  {/* Image upload — beheerder only */}
                  {isBeheerder && (
                    <div style={{ border: '1px solid var(--hairline)', borderRadius: 12, padding: 14, marginBottom: 14, background: 'var(--gray-soft)' }}>
                      <p style={{ margin: '0 0 10px', fontSize: 12.5, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
                        📎 {selectedPost.image_url ? 'Afbeelding / video vervangen' : 'Afbeelding of video toevoegen'}
                      </p>
                      <input type="file" ref={fileRefView} accept="image/*,video/*"
                        onChange={e => setViewFile(e.target.files?.[0] ?? null)}
                        style={{ display: 'none' }} />
                      {viewImageFile ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' as const }}>
                          <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 700, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Poppins, sans-serif' }}>✓ {viewImageFile.name}</span>
                          <button onClick={() => handleViewImageUpload(false)} disabled={loading}
                            style={{ background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)', borderRadius: 8, padding: '7px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', whiteSpace: 'nowrap' as const }}>
                            {loading ? '…' : 'Alleen opslaan'}
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button onClick={() => fileRefView.current?.click()}
                            style={{ background: '#fff', border: '1px solid var(--hairline)', borderRadius: 8, padding: '8px 14px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
                            Bestand kiezen
                          </button>
                          {selectedPost.image_url && (
                            <span style={{ fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>✓ Afbeelding aanwezig</span>
                          )}
                        </div>
                      )}
                      {error && <p style={{ color: 'var(--rose)', fontSize: 12, marginTop: 8, marginBottom: 0, fontFamily: 'Poppins, sans-serif' }}>{error}</p>}
                    </div>
                  )}

                  {/* Reject reason */}
                  {selectedPost.reject_reason && (
                    <div style={{ background: 'var(--rose-soft)', borderRadius: 10, padding: '10px 13px', fontSize: 13, color: 'var(--rose)', marginBottom: 14, fontFamily: 'Poppins, sans-serif' }}>
                      <strong>Reden afwijzing:</strong> {selectedPost.reject_reason}
                    </div>
                  )}

                  {/* Klant: goedkeuren / afwijzen */}
                  {!isBeheerder && selectedPost.status === 'review' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                      <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                        placeholder="Reden voor afwijzing (optioneel)" rows={2}
                        style={{ width: '100%', border: '1px solid var(--hairline)', borderRadius: 9, padding: 9, fontSize: 13, resize: 'vertical', fontFamily: 'Poppins, sans-serif', boxSizing: 'border-box' as const }} />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => handleStatusChange(selectedPost, 'akkoord')} disabled={loading}
                          style={{ flex: 1, background: 'var(--green)', color: '#fff', border: 'none', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>✓ Akkoord</button>
                        <button onClick={() => handleStatusChange(selectedPost, 'rejected')} disabled={loading}
                          style={{ flex: 1, background: '#fff', border: '1px solid var(--rose)', color: 'var(--rose)', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>✕ Afwijzen</button>
                      </div>
                    </div>
                  )}

                  {/* Beheerder status + actions */}
                  {isBeheerder && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(selectedPost.status === 'concept' || selectedPost.status === 'rejected') && (
                        <button onClick={handleSendForReview} disabled={loading}
                          style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '12px 16px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>
                          {loading ? '…' : '📧 Stuur ter goedkeuring per mail'}
                        </button>
                      )}
                      {selectedPost.status === 'review' && (
                        <button onClick={() => handleStatusChange(selectedPost, 'concept')} disabled={loading}
                          style={{ background: 'var(--amber-soft)', color: 'var(--amber)', border: '1px solid var(--amber)', borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                          ↩ Terugzetten naar concept
                        </button>
                      )}
                      {selectedPost.status === 'akkoord' && (
                        <button onClick={() => handleStatusChange(selectedPost, 'concept')} disabled={loading}
                          style={{ background: 'var(--gray-soft)', color: 'var(--ink-dim)', border: 'none', borderRadius: 9, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                          ↩ Terugzetten naar concept
                        </button>
                      )}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => openEdit(selectedPost)}
                          style={{ flex: 1, background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)', borderRadius: 9, padding: '9px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                          ✏️ Bewerken
                        </button>
                        <button onClick={() => setDeleteConfirm(true)}
                          style={{ background: '#fff', border: '1px solid var(--rose)', color: 'var(--rose)', borderRadius: 9, padding: '9px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                          🗑️
                        </button>
                      </div>
                    </div>
                  )}

                  <button onClick={closeModal} style={{ marginTop: 16, width: '100%', background: 'none', border: 'none', color: 'var(--ink-dim)', fontSize: 13, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', padding: '6px 0' }}>
                    Sluiten
                  </button>
                </>
              )}
            </div>

            {/* ── RIGHT: platform preview ── */}
            <div style={{
              flex: 1,
              minWidth: 300,
              background: selectedPost.platform === 'igfb' ? '#f0f2f5' : '#0a0a0a',
              borderRadius: '0 16px 16px 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '28px 20px',
              gap: 12,
              overflowY: 'auto',
            }}>
              <p style={{
                fontSize: 10, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '.08em',
                color: selectedPost.platform === 'igfb' ? '#65676b' : 'rgba(255,255,255,.4)',
                margin: 0, fontFamily: 'Poppins, sans-serif',
              }}>
                {selectedPost.platform === 'igfb' ? '📸 Instagram preview' : '🎵 TikTok preview'}
              </p>

              {selectedPost.platform === 'igfb' ? (
                /* ── Instagram card ── */
                <div style={{ background: '#fff', borderRadius: 4, width: 300, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,.18)' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderBottom: '1px solid #efefef' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#f9a825,#e91e63,#9c27b0)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                      {(orgName ?? 'Z').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#000', fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>{orgName ?? 'organisatie'}</div>
                      <div style={{ fontSize: 10, color: '#8e8e8e', fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>Gesponsord</div>
                    </div>
                    <div style={{ marginLeft: 'auto', fontSize: 16, color: '#262626', letterSpacing: 2 }}>···</div>
                  </div>
                  {/* Image area */}
                  <div style={{ width: '100%', aspectRatio: '1 / 1', background: '#efefef', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {(viewImagePreview || selectedPost.image_url) ? (
                      (() => { const src = viewImagePreview ?? selectedPost.image_url!; return isVideo(src, viewImageFile) ? <video key={src} src={src} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> })()
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: '#8e8e8e' }}>
                        <span style={{ fontSize: 32 }}>{TYPE_CONFIG[selectedPost.content_type]?.emoji ?? '🖼️'}</span>
                        <span style={{ fontSize: 10, fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>Nog geen afbeelding</span>
                      </div>
                    )}
                  </div>
                  {/* Actions + caption */}
                  <div style={{ padding: '10px 12px 14px' }}>
                    <div style={{ display: 'flex', gap: 12, marginBottom: 8, fontSize: 20 }}>
                      <span>♡</span><span>💬</span><span>↗</span>
                      <span style={{ marginLeft: 'auto' }}>🔖</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#262626', lineHeight: 1.5, fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>
                      <strong>{orgName ?? 'organisatie'} </strong>
                      {(captionEdit.trim() || selectedPost.caption)
                        ? <span style={{ whiteSpace: 'pre-wrap' }}>{captionEdit || selectedPost.caption}</span>
                        : <span style={{ color: '#8e8e8e', fontStyle: 'italic' }}>Caption verschijnt hier…</span>
                      }
                    </div>
                  </div>
                </div>
              ) : (
                /* ── TikTok card ── */
                <div style={{ width: 220, height: 390, borderRadius: 14, overflow: 'hidden', position: 'relative', background: '#111', boxShadow: '0 4px 24px rgba(0,0,0,.5)' }}>
                  {(viewImagePreview || selectedPost.image_url) ? (
                    (() => { const src = viewImagePreview ?? selectedPost.image_url!; return isVideo(src, viewImageFile) ? <video key={src} src={src} autoPlay muted loop playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .8 }} /> : <img src={src} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .8 }} /> })()
                  ) : (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111' }}>
                      <span style={{ fontSize: 40 }}>{TYPE_CONFIG[selectedPost.content_type]?.emoji ?? '🎥'}</span>
                    </div>
                  )}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 30%, rgba(0,0,0,.82) 100%)' }} />
                  {/* Right icons */}
                  <div style={{ position: 'absolute', right: 8, bottom: 90, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
                    {[{ icon: '❤️', n: '847' }, { icon: '💬', n: '234' }, { icon: '↗', n: '93' }].map(({ icon, n }) => (
                      <div key={icon} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                        <span style={{ fontSize: 20 }}>{icon}</span>
                        <span style={{ fontSize: 9, color: '#fff', fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>{n}</span>
                      </div>
                    ))}
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#69c9d0,#ee1d52)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: '#fff', border: '2px solid #fff' }}>
                      {(orgName ?? 'Z').charAt(0).toUpperCase()}
                    </div>
                  </div>
                  {/* Bottom info */}
                  <div style={{ position: 'absolute', bottom: 14, left: 10, right: 50 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#fff', marginBottom: 3, fontFamily: 'Poppins, sans-serif' }}>
                      @{(orgName ?? 'organisatie').toLowerCase().replace(/\s+/g, '_')}
                    </div>
                    <div style={{ fontSize: 10, color: '#fff', lineHeight: 1.4, fontFamily: 'Poppins, sans-serif', maxHeight: 44, overflow: 'hidden' }}>
                      {(captionEdit.trim() || selectedPost.caption)
                        ? (captionEdit || selectedPost.caption)
                        : <span style={{ fontStyle: 'italic', opacity: .6 }}>Caption verschijnt hier…</span>
                      }
                    </div>
                    <div style={{ fontSize: 9, color: 'rgba(255,255,255,.65)', marginTop: 5, fontFamily: 'Poppins, sans-serif' }}>
                      ♪ Origineel geluid · {orgName ?? 'organisatie'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── EDIT MODAL ─────────────────────────────────────────────────────── */}
      {selectedPost && editingPost && (
        <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(16,20,78,.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 26, width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: 17, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>Post bewerken</h3>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Titel</label>
                <input required value={editingPost.title}
                  onChange={e => setEditingPost(p => p ? { ...p, title: e.target.value } : p)}
                  style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Datum</label>
                <input type="date" value={editingPost.post_date}
                  onChange={e => setEditingPost(p => p ? { ...p, post_date: e.target.value } : p)}
                  style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Type</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
                    <button key={type} type="button"
                      onClick={() => setEditingPost(p => p ? { ...p, content_type: type } : p)}
                      style={{
                        flex: 1, padding: '9px 6px',
                        border: `2px solid ${editingPost.content_type === type ? cfg.color : 'var(--hairline)'}`,
                        borderRadius: 10,
                        background: editingPost.content_type === type ? cfg.color + '18' : '#fff',
                        cursor: 'pointer', fontSize: 12.5, fontWeight: 700,
                        color: editingPost.content_type === type ? cfg.color : 'var(--ink-dim)',
                        fontFamily: 'Poppins, sans-serif', textAlign: 'center' as const,
                      }}>
                      <div style={{ fontSize: 18, marginBottom: 2 }}>{cfg.emoji}</div>
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>
              {pillars.filter(p => p.platform === selectedPost.platform).length > 0 && (
                <div>
                  <label style={labelStyle}>Pilaar</label>
                  <select value={editingPost.pillar_id}
                    onChange={e => setEditingPost(p => p ? { ...p, pillar_id: e.target.value } : p)}
                    style={inputStyle}>
                    <option value="">Geen pilaar</option>
                    {pillars.filter(p => p.platform === selectedPost.platform).map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label style={labelStyle}>Beschrijving / idee (caption)</label>
                <textarea value={editingPost.caption}
                  onChange={e => setEditingPost(p => p ? { ...p, caption: e.target.value } : p)}
                  placeholder="Beschrijf het idee of schrijf de caption…"
                  rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              {/* Image upload */}
              <div>
                <label style={labelStyle}>Afbeelding of video (optioneel)</label>
                <div style={{ border: '2px dashed var(--hairline)', borderRadius: 12, padding: '14px 12px', textAlign: 'center' as const }}>
                  <input type="file" ref={fileRefView} accept="image/*,video/*"
                    onChange={e => setViewFile(e.target.files?.[0] ?? null)}
                    style={{ display: 'none' }} />
                  {viewImageFile ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 700, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'Poppins, sans-serif' }}>
                        ✓ {viewImageFile.name}
                      </span>
                      <button type="button" onClick={() => setViewFile(null)}
                        style={{ background: 'none', border: 'none', color: 'var(--rose)', fontSize: 12, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                        Verwijderen
                      </button>
                    </div>
                  ) : selectedPost.image_url ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>✓ Afbeelding aanwezig</span>
                      <button type="button" onClick={() => fileRefView.current?.click()}
                        style={{ background: 'none', border: 'none', color: 'var(--purple)', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', padding: 0 }}>
                        Vervangen
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 26, marginBottom: 6 }}>📎</div>
                      <button type="button" onClick={() => fileRefView.current?.click()}
                        style={{ background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                        Bestand kiezen
                      </button>
                      <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--ink-dim)', fontFamily: 'Poppins, sans-serif' }}>Afbeelding of video uploaden</p>
                    </div>
                  )}
                </div>
              </div>

              {error && <p style={{ color: 'var(--rose)', fontSize: 12, margin: 0, fontFamily: 'Poppins, sans-serif' }}>{error}</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setEditingPost(null)}
                  style={{ flex: 1, background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                  Annuleren
                </button>
                <button type="submit" disabled={loading}
                  style={{ flex: 2, background: 'var(--purple)', color: '#fff', border: 'none', borderRadius: 9, padding: '11px', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .6 : 1, fontFamily: 'Poppins, sans-serif' }}>
                  {loading ? 'Opslaan…' : 'Wijzigingen opslaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
