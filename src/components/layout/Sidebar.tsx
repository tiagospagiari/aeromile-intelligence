import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'
import { NAV } from './nav'

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#0F172A" />
        <path d="M7 20.5 25 12l-6.5 13-2.3-5.4z" fill="#3B82F6" />
        <path d="M16.2 19.6 25 12l-12 4.4z" fill="#93C5FD" />
      </svg>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-tight text-ink">AeroMile</div>
        <div className="text-[10px] font-medium tracking-[0.14em] text-muted uppercase">Intelligence</div>
      </div>
    </div>
  )
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex h-full flex-col gap-1 px-3 py-4" aria-label="Navegação principal">
      <div className="mb-5 px-2">
        <Logo />
      </div>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
              isActive ? 'bg-slate-100 text-ink' : 'text-muted hover:bg-slate-50 hover:text-ink',
            )
          }
        >
          <Icon size={16} strokeWidth={1.8} />
          {label}
        </NavLink>
      ))}
      <div className="mt-auto rounded-lg border border-line p-3 text-[11px] leading-relaxed text-muted">
        Dados marcados como <span className="font-semibold text-amber">SIMULADA</span> ou <span className="font-semibold text-info">ESTIMADA</span> não são cotações reais.
      </div>
    </nav>
  )
}
