import { useId } from 'react'
import { NavLink } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/utils/cn'
import { NAV_GROUPS } from './nav'

export function Logo({ light }: { light?: boolean }) {
  const gid = useId().replace(/:/g, '')
  return (
    <div className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3B82F6" />
            <stop offset="1" stopColor="#1E3A8A" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill={`url(#${gid})`} />
        <path d="M7 20.5 25 12l-6.5 13-2.3-5.4z" fill="#fff" />
        <path d="M16.2 19.6 25 12l-12 4.4z" fill="#BFDBFE" />
      </svg>
      <div className="leading-tight">
        <div className={cn('text-[15px] font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>AeroMile</div>
        <div className={cn('text-[10px] font-medium tracking-[0.16em] uppercase', light ? 'text-blue-200/80' : 'text-muted')}>Intelligence</div>
      </div>
    </div>
  )
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const uiMode = useAppStore((s) => s.uiMode)
  const setUiMode = useAppStore((s) => s.setUiMode)
  return (
    <nav className="flex h-full flex-col overflow-y-auto bg-navy px-3 py-5 text-white" aria-label="Navegação principal">
      <div className="mb-6 px-2">
        <Logo light />
      </div>
      <div className="space-y-5">
        {NAV_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">{g.title}</p>
            <div className="space-y-0.5">
              {g.items.map(({ to, label, hint, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors',
                      isActive ? 'bg-white/10 text-white ring-1 ring-white/10' : 'text-slate-300 hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', isActive ? 'bg-info text-white' : 'bg-white/5 text-slate-300 group-hover:text-white')}>
                        <Icon size={16} strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block text-sm font-medium">{label}</span>
                        <span className={cn('block truncate text-[11px]', isActive ? 'text-blue-200' : 'text-slate-400')}>{hint}</span>
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 text-xs font-medium lg:hidden" role="radiogroup" aria-label="Nível de detalhe">
        {(['simples', 'detalhado'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={uiMode === m} onClick={() => setUiMode(m)} className={cn('rounded-lg py-2', uiMode === m ? 'bg-white text-navy' : 'text-slate-300')}>
            {m === 'simples' ? 'Visão simples' : 'Visão detalhada'}
          </button>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-white/5 p-3 lg:mt-6 text-[11px] leading-relaxed text-slate-300">
        Números marcados como <span className="font-semibold text-yellow">simulação</span> ou <span className="font-semibold text-blue-300">estimativa</span> não são preços nem promoções reais.
      </div>
    </nav>
  )
}
