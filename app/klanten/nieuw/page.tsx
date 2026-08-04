import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import NieuweKlantForm from '@/components/NieuweKlantForm'

export default async function NieuweKlantPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref="/klanten" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
            <Link href="/klanten" style={{ color: 'var(--purple)', textDecoration: 'none', fontFamily: 'Poppins, sans-serif' }}>
              ← Klanten
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
            Nieuwe klant
          </h1>
          <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4, fontFamily: 'Poppins, sans-serif' }}>
            Maak een klantorganisatie aan en stuur een uitnodiging
          </div>
        </div>

        <div style={{ padding: '40px 32px 80px' }}>
          <NieuweKlantForm />
        </div>
      </div>
    </div>
  )
}
