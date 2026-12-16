import { ArrowRight, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Recommendation } from '@/types'
import { fmtBRL0 } from '@/utils/currency'
import { cn } from '@/utils/cn'
import { RecommendationCard } from './RecommendationCard'

const catLink: Record<Recommendation['category'], string> = {
  transferencia: '/transferencias',
  aquisicao: '/estrategias',
  cartao: '/cartoes',
  clube: '/estrategias',
  emissao: '/voos',
  carteira: '/carteira',
  meta: '/plano',
}

/** Recomendação em linguagem simples, com a explicação completa a um toque. */
export function ActionCard({ r, rank, detailed }: { r: Recommendation; rank: number; detailed?: boolean }) {
  const [open, setOpen] = useState(false)
  if (detailed) return <RecommendationCard r={r} rank={rank} />
  return (
    <div className="px-5 py-4">
      <div className="flex gap-3.5">
        <span className={cn('num flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold', rank === 1 ? 'bg-brand text-white' : 'bg-brand-soft text-brand')}>{rank}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-snug font-semibold text-ink">{r.action}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{r.rationale}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {r.benefitBRL > 0 && <span className="num rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Impacto estimado: {fmtBRL0(r.benefitBRL)}</span>}
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Prazo: {r.deadline}</span>
            <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
              <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
              {open ? 'Esconder a conta' : 'Como chegamos nisso?'}
            </button>
            <Link to={catLink[r.category]} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Abrir <ArrowRight size={13} />
            </Link>
          </div>
          {open && (
            <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <p className="num">
                <span className="font-semibold">Conta: </span>
                {r.calculation}
              </p>
              <p>
                <span className="font-semibold">Outra opção: </span>
                {r.alternative}
              </p>
              {r.premises.length > 0 && (
                <p>
                  <span className="font-semibold">Considerando que: </span>
                  {r.premises.join(' · ')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
