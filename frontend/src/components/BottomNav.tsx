import { Heart, Plus, Shirt, Sparkles, User } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

/** Bottom Navigation (Figma) — 358 × 64 · radio 24 · blur · FAB central */
const ITEMS = [
  { to: '/', label: 'Armario', icon: Shirt, end: true },
  { to: '/generador', label: 'Generador', icon: Sparkles },
  null, // hueco del FAB
  { to: '/favoritos', label: 'Favoritos', icon: Heart },
  { to: '/ajustes', label: 'Ajustes', icon: User },
] as const

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {ITEMS.map((item, i) =>
        item ? (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item}
            className={({ isActive }) => `bottom-nav__item${isActive ? ' is-active' : ''}`}
          >
            <item.icon size={24} strokeWidth={1.75} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ) : (
          <span key={i} className="bottom-nav__gap" />
        ),
      )}
      <Link to="/prendas/nueva" className="bottom-nav__fab" aria-label="Añadir prenda">
        <Plus size={26} strokeWidth={2.25} />
      </Link>
    </nav>
  )
}
