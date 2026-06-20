'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import { NotificationCenter } from '@/components/NotificationCenter'

interface NavLink {
  path: string
  label: string
  // icon: string
  ownerOnly?: boolean
}

const NAV_LINKS: NavLink[] = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/pos', label: 'Kasir'},
  { path: '/inventory', label: 'Inventori'},
  { path: '/analytics', label: 'Analitik', ownerOnly: true },
]

export function Navbar() {
  const { user, logout } = useAuthStore()
  const pathname = usePathname()
  const router = useRouter()
  const isOwner = user?.role === 'owner'

  const visibleLinks = NAV_LINKS.filter((l) => !l.ownerOnly || isOwner)

  const handleLogout = async () => {
    await logout()
    router.push('/login')
  }

  return (
    <nav className="bg-gray-900 text-white px-72 py-6 flex items-center justify-between shadow-lg mb-16">
      {/* Brand + Nav Links */}
        <div className="text-2xl font-bold whitespace-nowrap">Ci Ali</div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1 flex-wrap">
          {visibleLinks.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-xl text-lg font-medium transition
                ${
                  pathname.startsWith(link.path)
                    ? 'bg-yellow-400 text-black'
                    : 'text-gray-200 hover:bg-gray-700'
                }
              `}
            >
              <span>{link.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* User Info + Notifications + Logout */}
      <div className="flex items-center gap-4 shrink-0">
        <NotificationCenter />
        {user && (
          <div className="text-right hidden sm:block">
            <p className="text-lg font-semibold leading-tight">{user.name}</p>
            <p className="text-sm text-gray-400 capitalize">
              {isOwner ? 'Owner' : 'Karyawan'}
            </p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 active:bg-red-700 px-4 py-2 rounded-xl text-lg font-semibold transition"
        >
          Keluar
        </button>
      </div>
    </nav>
  )
}
