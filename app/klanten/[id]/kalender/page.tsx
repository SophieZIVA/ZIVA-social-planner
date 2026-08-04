import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import PostenKalender from '@/components/PostenKalender'

interface Props {
  params: Promise<{ id: string }>
}

export default async function KlantKalenderPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  const { data: org } = await supabase.from('organizations').select('id, name').eq('id', id).single()
  if (!org) notFound()

  const [{ data: posts }, { data: pillars }] = await Promise.all([
    supabase.from('posts')
      .select('id, post_date, title, platform, content_type, status, caption, reject_reason, image_url, pillar_id, pillars(name)')
      .eq('organization_id', id)
      .order('post_date'),
    supabase.from('pillars')
      .select('id, name, platform')
      .eq('organization_id', id)
      .order('position'),
  ])

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref={`/klanten`} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
            <Link href="/klanten" style={{ color: 'var(--purple)', textDecoration: 'none' }}>← Klanten</Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{org.name}</h1>
              <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>Social kalender</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link href={`/klanten/${id}/pilaren`} style={{
                background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)',
                borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700,
                textDecoration: 'none', fontFamily: 'Poppins, sans-serif',
              }}>
                Pilaren
              </Link>
              <Link href={`/klanten/${id}/gebruikers`} style={{
                background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)',
                borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700,
                textDecoration: 'none', fontFamily: 'Poppins, sans-serif',
              }}>
                Gebruikers
              </Link>
            </div>
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          <PostenKalender
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            posts={(posts ?? []) as any}
            organizationId={id}
            isBeheerder={true}
            pillars={pillars ?? []}
          />
        </div>
      </div>
    </div>
  )
}
