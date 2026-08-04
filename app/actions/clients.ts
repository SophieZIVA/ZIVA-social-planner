'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

interface UserEntry {
  name: string
  email: string
}

export async function createClientWithUsers(orgName: string, users: UserEntry[]) {
  try {
    console.log('[createClientWithUsers] start', { orgName, userCount: users.length })

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Niet ingelogd' }

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'beheerder') return { error: 'Geen toegang' }

    const validUsers = users.filter(u => u.email.trim())
    if (!validUsers.length) return { error: 'Voer minimaal één e-mailadres in' }

    const admin = createAdminClient()

    // 1. Alle bestaande gebruikers ophalen (één keer, niet per loop)
    console.log('[createClientWithUsers] listUsers...')
    const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
    if (listErr) {
      console.error('[createClientWithUsers] listUsers fout:', listErr)
      return { error: 'Kon gebruikerslijst niet ophalen: ' + listErr.message }
    }
    const allUsers = listData.users
    console.log('[createClientWithUsers] listUsers ok, count:', allUsers.length)

    // 2. Organisatie aanmaken
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .insert({ name: orgName.trim() })
      .select('id')
      .single()

    if (orgError || !org) return { error: orgError?.message ?? 'Organisatie aanmaken mislukt' }
    console.log('[createClientWithUsers] org aangemaakt:', org.id)

    // 3. Elke gebruiker uitnodigen en koppelen
    const results: { email: string; isNew: boolean }[] = []

    for (const entry of validUsers) {
      const email = entry.email.toLowerCase().trim()
      const existing = allUsers.find(u => u.email?.toLowerCase() === email)

      let userId: string
      let isNew: boolean

      if (existing) {
        console.log('[createClientWithUsers] bestaande gebruiker gevonden:', email)
        userId = existing.id
        isNew = false
      } else {
        console.log('[createClientWithUsers] uitnodiging versturen naar:', email)
        const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(email, {
          redirectTo: 'https://ziva-social-planner.vercel.app/auth/callback?for=invite',
          data: { role: 'klant', name: entry.name.trim() || undefined },
        })
        console.log('[createClientWithUsers] uitnodiging resultaat:', { ok: !!invited?.user, err: inviteErr?.message })
        if (inviteErr || !invited?.user) {
          await supabase.from('organizations').delete().eq('id', org.id)
          const errMsg = inviteErr?.message === '{}' || !inviteErr?.message
            ? 'E-mail kon niet verstuurd worden. Controleer de SMTP-instellingen in Supabase (Authentication → Settings → SMTP) of wacht een uur (Supabase-limiet: 2 mails/uur).'
            : inviteErr.message
          return { error: `Uitnodiging voor ${email} mislukt: ${errMsg}` }
        }
        userId = invited.user.id
        isNew = true
      }

      // Membership aanmaken (sla over als al bestaat)
      const { data: existing_m } = await supabase
        .from('memberships')
        .select('id')
        .eq('user_id', userId)
        .eq('organization_id', org.id)
        .maybeSingle()

      if (!existing_m) {
        const { error: memberErr } = await supabase
          .from('memberships')
          .insert({ user_id: userId, organization_id: org.id })
        if (memberErr) {
          await supabase.from('organizations').delete().eq('id', org.id)
          return { error: memberErr.message }
        }
      }

      results.push({ email, isNew })
    }

    revalidatePath('/klanten')
    console.log('[createClientWithUsers] klaar', results)
    return { success: true, orgId: org.id, results }
  } catch (e) {
    console.error('[createClientWithUsers] onverwachte fout:', e)
    return { error: e instanceof Error ? e.message : 'Er is een onverwachte fout opgetreden' }
  }
}
