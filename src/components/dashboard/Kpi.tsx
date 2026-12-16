import type { ReactNode } from 'react'
import type { DataQuality } from '@/types'
import { cn } from '@/utils/cn'
import { DataTag } from './DataTag'

export function Kpi({
  label,
  value,
  sub,
  quality,
  simulated,
  icon,
  tone,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  quality: DataQuality
  simulated?: boolean
  icon?: ReactNode
  tone?: 'pos' | 'neg' | 'warn'
}) {
  return (
    <div className={cn('relative min-w-0 bg-white px-4 py-4', simulated && 'sim-stripe')}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-muted">
          {icon}
          {label}
        </span>
        <DataTag quality={simulated ? 'SIMULADA' : quality} />
      </div>
      <div className={cn('num mt-2 truncate text-xl font-semibold tracking-tight', tone === 'pos' && 'text-pos', tone === 'neg' && 'text-neg', tone === 'warn' && 'text-amber')}>{value}</div>
      {sub && <div className="num mt-0.5 truncate text-xs text-muted">{sub}</div>}
    </div>
  )
}

/** Grade de KPIs com divisórias finas (evita excesso de cards). */
export function KpiGrid({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const c = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 xl:grid-cols-4' }[cols]
  return <div className={cn('grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line', c)}>{children}</div>
}
