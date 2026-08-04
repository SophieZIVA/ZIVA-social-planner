'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createClientWithUser(orgName: string, email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Niet ingelogd' }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') return { error: 'Geen toegang' }

  const admin = createAdminClient()

  // 1. Maak organisatie aan
  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .insert({ name: orgName.trim() })
    .select('id')
    .single()

  if (orgError || !org) return { error: orgError?.message ?? 'Organisatie aanmaken mislukt' }

  // 2. Zoek bestaande gebruiker of nodig nieuwe uit
  const { data: { users } } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const existing = users.find(u => u.email?.toLowerCase() === email.toLowerCase().trim())

  let userId: string
  let isNew: boolean

  if (existing) {
    userId = existing.id
    isNew = false
  } else {
    const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(
      email.toLowerCase().trim(),
      {
        redirectTo: 'https://ziva-social-planner.vercel.app/portaal/kalender',
        data: { role: 'klant' },
      }
    )
    if (inviteErr || !invited?.user) {
      await supabase.from('organizations').delete().eq('id', org.id)
      return { error: inviteErr?.message ?? 'Uitnodiging versturen mislukt' }
    }
    userId = invited.user.id
    isNew = true
  }

  // 3. Maak membership aan
  const { error: memberErr } = await supabase
    .from('memberships')
    .insert({ user_id: userId, organization_id: org.id })

  if (memberErr) {
    await supabase.from('organizations').delete().eq('id', org.id)
    return { error: memberErr.message }
  }

  revalidatePath('/klanten')
  return { success: true, orgId: org.id, isNew }
}
