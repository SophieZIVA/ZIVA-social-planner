import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  const { data: organizations } = await supabase
    .from('organizations')
    .select('id, name, logo_url, created_at')
    .order('name')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">ZIVA Social Planning</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">{user.email}</span>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-gray-500 hover:text-gray-900">Uitloggen</button>
          </form>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Klanten</h2>
          <Link
            href="/klanten/nieuw"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            + Klant toevoegen
          </Link>
        </div>

        {!organizations || organizations.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-2">Nog geen klanten</p>
            <p className="text-sm">Voeg de eerste klant toe via de knop rechtsboven.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {organizations.map(org => (
              <div key={org.id} className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-sm transition-shadow">
                <div className="flex items-center gap-3 mb-4">
                  {org.logo_url ? (
                    <img src={org.logo_url} alt={org.name} className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
                      {org.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <h3 className="font-medium text-gray-900">{org.name}</h3>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/klanten/${org.id}/kalender`}
                    className="flex-1 text-center text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 py-1.5 rounded-md transition-colors"
                  >
                    Kalender
                  </Link>
                  <Link
                    href={`/klanten/${org.id}/pilaren`}
                    className="flex-1 text-center text-xs font-medium text-gray-600 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 py-1.5 rounded-md transition-colors"
                  >
                    Pilaren
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
