'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function requireBeheerder() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Niet ingelogd', supabase: null, user: null }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') return { error: 'Geen toegang', supabase: null, user: null }
  return { error: null, supabase, user }
}

export async function addUserToOrganization(email: string, organizationId: string) {
  const { error: authError, supabase } = await requireBeheerder()
  if (authError || !supabase) return { error: authError }

  const admin = createAdminClient()

  // Check if user already exists
  const { data: { users } } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const existingUser = users.find(u => u.email === email)

  let userId: string

  if (existingUser) {
    userId = existingUser.id
  } else {
    const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { role: 'klant' },
    })
    if (inviteError || !inviteData.user) return { error: inviteError?.message ?? 'Uitnodiging mislukt' }
    userId = inviteData.user.id
  }

  // Check for existing membership
  const { data: existing } = await supabase
    .from('memberships')
    .select('id')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .maybeSingle()

  if (!existing) {
    const { error: memberError } = await supabase
      .from('memberships')
      .insert({ user_id: userId, organization_id: organizationId })
    if (memberError) return { error: memberError.message }
  }

  revalidatePath(`/klanten/${organizationId}/gebruikers`)
  return { success: true, isNew: !existingUser }
}

export async function removeUserFromOrganization(userId: string, organizationId: string) {
  const { error: authError, supabase } = await requireBeheerder()
  if (authError || !supabase) return { error: authError }

  const { error } = await supabase
    .from('memberships')
    .delete()
    .eq('user_id', userId)
    .eq('organization_id', organizationId)

  if (error) return { error: error.message }

  revalidatePath(`/klanten/${organizationId}/gebruikers`)
  return { success: true }
}
