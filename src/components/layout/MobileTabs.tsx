import { MoreHorizontal } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'
import { MOBILE_TABS, NAV } from './nav'

/** Barra de navegação inferior no celular: os 4 atalhos mais usados + "Mais". */
export function MobileTabs({ onMore }: { onMore: () => void }) {
  const items = MOBILE_TABS.map((to) => NAV.find((n) => n.to === to)!)
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur lg:hidden" aria-label="Atalhos">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-brand' : 'text-muted')}>
            {({ isActive }) => (
              <>
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-brand-soft')}>
                  <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
        <button type="button" onClick={onMore} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted">
          <span className="flex h-7 w-12 items-center justify-center">
            <MoreHorizontal size={19} />
          </span>
          Mais
        </button>
      </div>
    </nav>
  )
}
