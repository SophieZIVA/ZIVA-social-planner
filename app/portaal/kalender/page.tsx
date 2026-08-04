import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import PostenKalender from '@/components/PostenKalender'

export default async function PortaalKalenderPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'beheerder') redirect('/dashboard')

  const { data: membership } = await supabase
    .from('memberships')
    .select('organization_id, organizations(name)')
    .eq('user_id', user.id)
    .single()

  if (!membership) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--ink-dim)' }}>
          <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Nog geen organisatie gekoppeld</p>
          <p style={{ fontSize: 13 }}>Neem contact op met je beheerder.</p>
        </div>
      </div>
    )
  }

  const orgRaw = membership.organizations
  const org = (Array.isArray(orgRaw) ? orgRaw[0] : orgRaw) as { name: string } | null
  const orgId = membership.organization_id

  const { data: posts } = await supabase
    .from('posts')
    .select('id, post_date, title, platform, content_type, status, caption, reject_reason, image_url, pillar_id, pillars(name)')
    .eq('organization_id', orgId)
    .order('post_date')

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="klant" email={user.email ?? ''} orgName={org?.name} activeHref="/portaal/kalender" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <h1 style={{ margin: 0, fontSize: 26, color: 'var(--ink)' }}>Social kalender</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>
            Bekijk en keur de aangeleverde posts goed
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <PostenKalender posts={(posts ?? []) as any} organizationId={orgId} isBeheerder={false} pillars={[]} />
        </div>
      </div>
    </div>
  )
}
