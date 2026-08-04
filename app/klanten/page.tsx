import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'

export default async function KlantenPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  const { data: organizations } = await supabase
    .from('organizations')
    .select('id, name')
    .order('name')

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref="/klanten" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--hairline)', padding: '20px 32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>Klanten</h1>
              <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>Beheer klantorganisaties, kalenders en gebruikers</div>
            </div>
            <Link href="/klanten/nieuw" style={{
              background: 'var(--purple)', color: '#fff', borderRadius: 9,
              padding: '10px 16px', fontSize: 13, fontWeight: 700,
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              + Klant toevoegen
            </Link>
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          {!organizations?.length ? (
            <div style={{
              textAlign: 'center', padding: '44px 20px', color: 'var(--ink-dim)', fontSize: 13,
              border: '1.5px dashed var(--hairline)', borderRadius: 13,
            }}>
              Nog geen klanten. Voeg de eerste toe via de knop hierboven.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {organizations.map(org => (
                <div key={org.id} style={{
                  background: 'var(--card)', border: '1px solid var(--hairline)',
                  borderRadius: 14, padding: '18px 22px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  flexWrap: 'wrap', gap: 16,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <div style={{
                      width: 42, height: 42, borderRadius: 11,
                      background: 'var(--purple-soft)', color: 'var(--purple-dark)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 17, flexShrink: 0, fontFamily: 'Poppins, sans-serif',
                    }}>
                      {org.name[0].toUpperCase()}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>
                      {org.name}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link href={`/klanten/${org.id}/kalender`} style={{
                      background: 'var(--gray-soft)', border: '1px solid var(--hairline)',
                      color: 'var(--ink)', borderRadius: 8, padding: '7px 13px',
                      fontSize: 12.5, fontWeight: 700, textDecoration: 'none', fontFamily: 'Poppins, sans-serif',
                    }}>
                      Kalender
                    </Link>
                    <Link href={`/klanten/${org.id}/pilaren`} style={{
                      background: 'var(--gray-soft)', border: '1px solid var(--hairline)',
                      color: 'var(--ink)', borderRadius: 8, padding: '7px 13px',
                      fontSize: 12.5, fontWeight: 700, textDecoration: 'none', fontFamily: 'Poppins, sans-serif',
                    }}>
                      Pilaren
                    </Link>
                    <Link href={`/klanten/${org.id}/gebruikers`} style={{
                      background: 'var(--purple)', color: '#fff',
                      borderRadius: 8, padding: '7px 13px',
                      fontSize: 12.5, fontWeight: 700, textDecoration: 'none', fontFamily: 'Poppins, sans-serif',
                    }}>
                      Gebruikers
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
