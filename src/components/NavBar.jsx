import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { LayoutDashboard, FileText, CalendarDays, MessageSquare, Target, Tent, Users, ClipboardList, ScrollText, LogOut } from 'lucide-react'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/reflections', label: '5% Reflections', icon: FileText },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/attendance', label: 'Attendance', icon: ClipboardList },
  { to: '/parking-lot', label: 'Parking Lot', icon: MessageSquare },
  { to: '/accountability', label: 'Accountability', icon: Target },
  { to: '/retreat', label: 'Retreat', icon: Tent },
  { to: '/constitution', label: 'Constitution', icon: ScrollText },
]

export default function NavBar() {
  const { pathname } = useLocation()
  const { profile, signOut } = useAuth()
  const adminItems = profile?.is_admin ? [{ to: '/members', label: 'Members', icon: Users }] : []

  return (
    <aside className="w-56 shrink-0 flex flex-col bg-white border-r border-gray-200 min-h-screen">
      <div className="px-5 py-6 border-b border-gray-200">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">EO Forum</div>
        <div className="text-lg font-bold text-gray-900 leading-tight">Member Portal</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {[...navItems, ...adminItems].map(({ to, label, icon: Icon }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 py-4 border-t border-gray-200">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-semibold text-indigo-700">
            {profile?.full_name?.[0] ?? '?'}
          </div>
          <div className="text-sm font-medium text-gray-800 truncate">{profile?.full_name ?? 'Member'}</div>
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
