import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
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
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-900">← Dashboard</Link>
        <span className="text-gray-300">/</span>
        <h1 className="text-sm font-semibold text-gray-900">{org.name}</h1>
        <nav className="ml-auto flex gap-2">
          <Link
            href={`/klanten/${id}/pilaren`}
            className="text-xs font-medium text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 px-3 py-1.5 rounded-md transition-colors"
          >
            Pilaren
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Kalender — {org.name}</h2>
          <Link
            href={`/klanten/${id}/kalender/nieuw`}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            + Post inplannen
          </Link>
        </div>

        <PostenKalender posts={posts ?? []} organizationId={id} isBeheerder={true} />
      </main>
    </div>
  )
}
