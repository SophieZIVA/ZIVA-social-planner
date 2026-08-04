'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function sendPostForReview(
  postId: string,
  organizationId: string
): Promise<{ error: string } | { emails: string[] }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Niet ingelogd' }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') return { error: 'Geen toegang' }

  const { error: updateError } = await supabase.from('posts')
    .update({ status: 'review' })
    .eq('id', postId)
  if (updateError) return { error: updateError.message }

  const admin = createAdminClient()
  const { data: memberships } = await supabase
    .from('memberships')
    .select('user_id')
    .eq('organization_id', organizationId)

  const emails: string[] = []
  if (memberships) {
    for (const m of memberships) {
      const { data: { user: u } } = await admin.auth.admin.getUserById(m.user_id)
      if (u?.email) emails.push(u.email)
    }
  }

  return { emails }
}
