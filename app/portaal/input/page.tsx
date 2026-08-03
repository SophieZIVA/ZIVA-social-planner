import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import MaandelijksInputForm from '@/components/MaandelijksInputForm'

export default async function PortaalInputPage() {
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

  if (!membership) redirect('/portaal/kalender')

  const orgRaw = membership.organizations
  const org = (Array.isArray(orgRaw) ? orgRaw[0] : orgRaw) as { name: string } | null
  const orgId = membership.organization_id

  // Huidige en komende maand ophalen
  const now = new Date()
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const nextDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const nextMonth = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`

  const { data: inputs } = await supabase
    .from('monthly_input')
    .select('month_key, text, submitted_at')
    .eq('organization_id', orgId)
    .in('month_key', [thisMonth, nextMonth])

  const inputMap = Object.fromEntries((inputs ?? []).map(i => [i.month_key, i]))

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-sm font-bold text-gray-900">ZIVA Social Planning</h1>
          {org && <p className="text-xs text-gray-500">{org.name}</p>}
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/portaal/kalender" className="text-sm text-gray-500 hover:text-gray-900">Kalender</Link>
          <Link href="/portaal/input" className="text-sm font-medium text-blue-600">Maandelijkse input</Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-gray-400 hover:text-gray-900">Uitloggen</button>
          </form>
        </nav>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Maandelijkse input</h2>
        <p className="text-sm text-gray-500 mb-8">
          Vertel ons wat er deze maand speelt bij jullie, zodat we de content daarop kunnen afstemmen.
        </p>

        <div className="space-y-6">
          <MaandelijksInputForm
            organizationId={orgId}
            monthKey={thisMonth}
            initialInput={inputMap[thisMonth] ?? null}
            label="Deze maand"
          />
          <MaandelijksInputForm
            organizationId={orgId}
            monthKey={nextMonth}
            initialInput={inputMap[nextMonth] ?? null}
            label="Volgende maand"
          />
        </div>
      </main>
    </div>
  )
}
