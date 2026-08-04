import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'beheerder') redirect('/portaal/kalender')

  const { data: organizations } = await supabase
    .from('organizations')
    .select('id, name, logo_url')
    .order('name')

  const { data: allPosts } = await supabase
    .from('posts')
    .select('organization_id, status')

  const postsByOrg: Record<string, { total: number; review: number }> = {}
  for (const post of allPosts ?? []) {
    if (!postsByOrg[post.organization_id]) postsByOrg[post.organization_id] = { total: 0, review: 0 }
    postsByOrg[post.organization_id].total++
    if (post.status === 'review') postsByOrg[post.organization_id].review++
  }

  const totalPosts = Object.values(postsByOrg).reduce((s, o) => s + o.total, 0)
  const totalReview = Object.values(postsByOrg).reduce((s, o) => s + o.review, 0)

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar role="beheerder" email={user.email ?? ''} activeHref="/dashboard" />

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Topbar */}
        <div style={{
          background: 'var(--card)', borderBottom: '1px solid var(--hairline)',
          padding: '20px 32px',
        }}>
          <h1 style={{ margin: 0, fontSize: 26, color: 'var(--ink)' }}>Home</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-dim)', marginTop: 4 }}>
            Overzicht van alle klanten in ZIVA Social Planning
          </div>
        </div>

        <div style={{ padding: '26px 32px 80px' }}>
          {/* KPI row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 26 }}>
            {[
              { num: organizations?.length ?? 0, lbl: 'Actieve klanten' },
              { num: totalPosts, lbl: 'Geplande posts' },
              { num: totalReview, lbl: 'Wachten op goedkeuring' },
            ].map(k => (
              <div key={k.lbl} style={{ background: 'var(--card)', border: '1px solid var(--hairline)', borderRadius: 14, padding: 18 }}>
                <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{k.num}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-dim)', marginTop: 2 }}>{k.lbl}</div>
              </div>
            ))}
          </div>

          {/* Klanten */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 15.5, color: 'var(--ink)' }}>Klanten</h2>
            <Link href="/klanten/nieuw" style={{
              background: 'var(--purple)', color: '#fff', borderRadius: 9,
              padding: '10px 16px', fontSize: 13, fontWeight: 700,
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              + Klant toevoegen
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!organizations?.length ? (
              <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--ink-dim)', fontSize: 13, border: '1.5px dashed var(--hairline)', borderRadius: 13 }}>
                Nog geen klanten. Voeg de eerste toe via de knop hierboven.
              </div>
            ) : organizations.map(org => {
              const stats = postsByOrg[org.id] ?? { total: 0, review: 0 }
              return (
                <div key={org.id} style={{
                  background: 'var(--card)', border: '1px solid var(--hairline)',
                  borderRadius: 14, padding: '18px 22px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  flexWrap: 'wrap', gap: 16,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 11,
                      background: 'var(--purple-soft)', color: 'var(--purple-dark)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 18, flexShrink: 0, overflow: 'hidden',
                    }}>
                      {org.logo_url ? <img src={org.logo_url} alt={org.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : org.name[0]}
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', fontFamily: 'Poppins, sans-serif' }}>{org.name}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink)' }}>{stats.total}</div>
                      <div style={{ fontSize: 10, color: 'var(--ink-dim)', textTransform: 'uppercase', letterSpacing: '.04em' }}>Posts</div>
                    </div>
                    {stats.review > 0
                      ? <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: 'var(--amber-soft)', color: 'var(--amber)' }}>{stats.review} ter goedkeuring</span>
                      : <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: 'var(--green-soft)', color: 'var(--green)' }}>Alles verwerkt</span>
                    }
                    <Link href={`/klanten/${org.id}/kalender`} style={{
                      background: 'var(--purple)', color: '#fff', borderRadius: 8,
                      padding: '7px 12px', fontSize: 12, fontWeight: 700,
                      textDecoration: 'none',
                    }}>
                      Kalender openen →
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
