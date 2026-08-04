import Link from 'next/link'
import Image from 'next/image'

interface SidebarProps {
  role: 'beheerder' | 'klant'
  email: string
  orgName?: string
  activeHref: string
}

const BEHEERDER_NAV = [
  { href: '/dashboard', icon: '⌂', label: 'Home' },
  { href: '/klanten', icon: '◈', label: 'Klanten' },
]

const KLANT_NAV = [
  { href: '/portaal/kalender', icon: '▤', label: 'Social kalender' },
  { href: '/portaal/input', icon: '✎', label: 'Input aanleveren' },
]

export default function Sidebar({ role, email, orgName, activeHref }: SidebarProps) {
  const nav = role === 'beheerder' ? BEHEERDER_NAV : KLANT_NAV
  const title = role === 'beheerder' ? 'ZIVA' : (orgName ?? 'ZIVA')
  const subtitle = role === 'beheerder' ? 'Social Planning' : 'Klantportaal'
  const avatarLetter = email ? email[0].toUpperCase() : 'U'
  const roleLabel = role === 'beheerder' ? 'Admin' : 'Klant'

  return (
    <aside style={{
      width: 246,
      background: 'var(--navy)',
      color: '#fff',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      height: '100vh',
    }}>
      {/* Brand */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '22px 20px 18px',
        borderBottom: '1px solid rgba(255,255,255,.08)',
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 11,
          background: 'var(--purple)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 17, flexShrink: 0, overflow: 'hidden',
          fontFamily: 'Poppins, sans-serif',
        }}>
          Z
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.15, fontFamily: 'Poppins, sans-serif' }}>{title}</div>
          <div style={{ fontSize: 11, color: '#9EA1C4', marginTop: 1 }}>{subtitle}</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        {nav.map(item => {
          const isActive = activeHref === item.href || activeHref.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '11px 13px',
                borderRadius: 10,
                color: isActive ? '#fff' : '#B9BBDA',
                fontSize: 13.5,
                fontWeight: 600,
                background: isActive ? 'var(--purple)' : 'transparent',
                textDecoration: 'none',
                transition: 'background .15s, color .15s',
              }}
            >
              <span style={{ width: 16, textAlign: 'center', fontSize: 14 }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '16px 18px',
        borderTop: '1px solid rgba(255,255,255,.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 30, height: 30, borderRadius: '50%',
            background: 'var(--purple-dark)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 12,
          }}>
            {avatarLetter}
          </div>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{email}</div>
            <div style={{ fontSize: 10.5, color: '#9EA1C4' }}>{roleLabel}</div>
          </div>
        </div>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            style={{ background: 'none', border: 'none', color: '#9EA1C4', fontSize: 15, cursor: 'pointer' }}
            title="Uitloggen"
          >
            ⏻
          </button>
        </form>
      </div>
    </aside>
  )
}
