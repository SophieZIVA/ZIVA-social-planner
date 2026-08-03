import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import NieuwePostForm from '@/components/NieuwePostForm'
import Link from 'next/link'

interface Props {
  params: Promise<{ id: string }>
}

export default async function NieuwePostPage({ params }: Props) {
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
    .select('id, name, platform')
    .eq('organization_id', id)
    .order('position')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link href={`/klanten/${id}/kalender`} className="text-sm text-gray-500 hover:text-gray-900">
          ← Kalender {org.name}
        </Link>
      </header>
      <main className="max-w-xl mx-auto px-6 py-8">
        <h1 className="text-xl font-semibold text-gray-900 mb-6">Post inplannen</h1>
        <NieuwePostForm organizationId={id} pillars={pillars ?? []} />
      </main>
    </div>
  )
}
