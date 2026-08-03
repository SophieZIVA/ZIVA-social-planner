import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import PilarenKanban from '@/components/PilarenKanban'

interface Props {
  params: Promise<{ id: string }>
}

export default async function PilarenPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  const { data: org } = await supabase.from('organizations').select('id, name').eq('id', id).single()
  if (!org) notFound()

  const { data: pillars } = await supabase
    .from('pillars').select('id, name, platform, position')
    .eq('organization_id', id).order('position')

  const pillarIds = pillars?.map(p => p.id) ?? []
  const { data: ideas } = pillarIds.length > 0
    ? await supabase.from('ideas').select('id, pillar_id, text, position').in('pillar_id', pillarIds).order('position')
    : { data: [] }

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref="/klanten" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <div style={{ fontSize: 12, color: 'var(--purple)', fontWeight: 700, marginBottom: 6 }}>
            <Link href={`/klanten/${id}/kalender`} style={{ color: 'var(--purple)', textDecoration: 'none' }}>← {org.name}</Link>
          </div>
          <h1 style={{ margin: 0, fontSize: 26, color: 'var(--ink)' }}>Contentpilaren</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>{org.name}</div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          <PilarenKanban organizationId={id} initialPillars={pillars ?? []} initialIdeas={ideas ?? []} />
        </div>
      </div>
    </div>
  )
}
