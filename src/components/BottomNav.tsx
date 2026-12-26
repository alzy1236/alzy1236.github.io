import { CircleCheckBig, House, LibraryBig, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: '首页', icon: House, end: true },
  { to: '/checkin', label: '打卡', icon: CircleCheckBig, end: false },
  { to: '/papers', label: '历年真题', icon: LibraryBig, end: false },
  { to: '/mine', label: '我的', icon: UserRound, end: false },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`.trim()}
        >
          <span className="nav-icon-wrap">
            <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
            <span className="nav-dot" aria-hidden="true" />
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
