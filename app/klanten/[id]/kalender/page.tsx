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

  const { data: posts } = await supabase
    .from('posts')
    .select('*, pillars(name)')
    .eq('organization_id', id)
    .order('post_date')

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref={`/klanten`} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <div style={{ fontSize: 12, color: 'var(--purple)', fontWeight: 700, marginBottom: 6, cursor: 'pointer' }}>
            <Link href="/klanten" style={{ color: 'var(--purple)', textDecoration: 'none' }}>← Klanten</Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, color: 'var(--ink)' }}>{org.name}</h1>
              <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>Kalender, contentpilaren en status</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link href={`/klanten/${id}/pilaren`} style={{
                background: '#fff', border: '1px solid var(--hairline)', color: 'var(--ink)',
                borderRadius: 9, padding: '10px 16px', fontSize: 13, fontWeight: 700,
                textDecoration: 'none',
              }}>
                Pilaren
              </Link>
              <Link href={`/klanten/${id}/kalender/nieuw`} style={{
                background: 'var(--purple)', color: '#fff', borderRadius: 9,
                padding: '10px 16px', fontSize: 13, fontWeight: 700,
                textDecoration: 'none',
              }}>
                + Post inplannen
              </Link>
            </div>
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          <PostenKalender posts={posts ?? []} organizationId={id} isBeheerder={true} />
        </div>
      </div>
    </div>
  )
}
