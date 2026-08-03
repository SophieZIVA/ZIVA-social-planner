import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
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
    .from('pillars')
    .select('id, name, platform, position')
    .eq('organization_id', id)
    .order('position')

  const pillarIds = pillars?.map(p => p.id) ?? []
  const { data: ideas } = pillarIds.length > 0
    ? await supabase.from('ideas').select('id, pillar_id, text, position').in('pillar_id', pillarIds).order('position')
    : { data: [] }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-900">← Dashboard</Link>
        <span className="text-gray-300">/</span>
        <Link href={`/klanten/${id}/kalender`} className="text-sm text-gray-500 hover:text-gray-900">{org.name}</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-semibold text-gray-900">Contentpilaren</span>
      </header>

      <main className="px-6 py-8">
        <div className="flex items-center justify-between mb-6 max-w-6xl mx-auto">
          <h2 className="text-xl font-semibold text-gray-900">Contentpilaren — {org.name}</h2>
        </div>
        <PilarenKanban
          organizationId={id}
          initialPillars={pillars ?? []}
          initialIdeas={ideas ?? []}
        />
      </main>
    </div>
  )
}
