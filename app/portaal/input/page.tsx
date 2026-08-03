import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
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
    <div style={{ display: 'flex' }}>
      <Sidebar role="klant" email={user.email ?? ''} orgName={org?.name} activeHref="/portaal/input" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <h1 style={{ margin: 0, fontSize: 26, color: 'var(--ink)' }}>Input aanleveren</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>
            Vertel ons wat er speelt zodat we de content daarop kunnen afstemmen
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px', maxWidth: 680 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
        </div>
      </div>
    </div>
  )
}
