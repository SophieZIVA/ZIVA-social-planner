import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import PostenKalender from '@/components/PostenKalender'

export default async function PortaalKalenderPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role === 'beheerder') redirect('/dashboard')

  // Zoek de organisatie van deze klant
  const { data: membership } = await supabase
    .from('memberships')
    .select('organization_id, organizations(name)')
    .eq('user_id', user.id)
    .single()

  if (!membership) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p className="text-lg font-medium mb-2">Nog geen organisatie gekoppeld</p>
          <p className="text-sm">Neem contact op met je beheerder.</p>
        </div>
      </div>
    )
  }

  const orgRaw = membership.organizations
  const org = (Array.isArray(orgRaw) ? orgRaw[0] : orgRaw) as { name: string } | null
  const orgId = membership.organization_id

  const { data: posts } = await supabase
    .from('posts')
    .select('*, pillars(name)')
    .eq('organization_id', orgId)
    .order('post_date')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-sm font-bold text-gray-900">ZIVA Social Planning</h1>
          {org && <p className="text-xs text-gray-500">{org.name}</p>}
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/portaal/kalender" className="text-sm font-medium text-blue-600">Kalender</Link>
          <Link href="/portaal/input" className="text-sm text-gray-500 hover:text-gray-900">Maandelijkse input</Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-gray-400 hover:text-gray-900">Uitloggen</button>
          </form>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Jouw contentkalender</h2>
        <PostenKalender posts={posts ?? []} organizationId={orgId} isBeheerder={false} />
      </main>
    </div>
  )
}
