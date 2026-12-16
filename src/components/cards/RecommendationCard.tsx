import { ChevronDown, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { Recommendation } from '@/types'
import { Badge } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { fmtBRL } from '@/utils/currency'
import { cn } from '@/utils/cn'

const catLabel: Record<Recommendation['category'], string> = {
  transferencia: 'Transferência',
  aquisicao: 'Aquisição',
  cartao: 'Cartão',
  clube: 'Clube',
  emissao: 'Emissão',
  carteira: 'Carteira',
  meta: 'Meta',
}
const confTone = { alta: 'pos', media: 'warn', baixa: 'neutral' } as const

export function RecommendationCard({ r, rank, defaultOpen }: { r: Recommendation; rank?: number; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen)
  return (
    <div className="px-5 py-4">
      <div className="flex items-start gap-3">
        {rank != null && <span className="num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-semibold text-white">{rank}</span>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="info">{catLabel[r.category]}</Badge>
            <Badge tone={confTone[r.confidence]}>Confiança {r.confidence === 'media' ? 'média' : r.confidence}</Badge>
            <DataTag quality={r.quality} />
            <span className="num ml-auto text-[11px] text-muted">score {r.score}</span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-ink">{r.action}</p>
          <p className="mt-1 text-xs text-muted">{r.rationale}</p>
          <div className="num mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
            <div>
              <div className="text-muted">Benefício estimado</div>
              <div className="font-semibold text-pos">{fmtBRL(r.benefitBRL)}</div>
            </div>
            <div>
              <div className="text-muted">Custo envolvido</div>
              <div className="font-semibold">{fmtBRL(r.costBRL)}</div>
            </div>
            <div>
              <div className="text-muted">Prazo</div>
              <div className="font-medium">{r.deadline}</div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-muted">Alternativa</div>
              <div className="font-medium">{r.alternative}</div>
            </div>
          </div>
          <button type="button" onClick={() => setOpen((o) => !o)} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
            <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
            {open ? 'Ocultar explicação' : 'Ver cálculo, dados e premissas'}
          </button>
          {open && (
            <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-3 text-xs">
              <p className="num">
                <span className="font-semibold">Cálculo: </span>
                {r.calculation}
              </p>
              <p>
                <span className="font-semibold">Dados utilizados: </span>
                {r.dataUsed.join(' · ')}
              </p>
              {r.premises.length > 0 && (
                <p>
                  <span className="font-semibold">Premissas: </span>
                  {r.premises.join(' · ')}
                </p>
              )}
              {r.discarded.length > 0 && (
                <div>
                  <span className="font-semibold">Alternativas descartadas:</span>
                  <ul className="num mt-1 list-disc pl-4 text-muted">
                    {r.discarded.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="flex items-center gap-1 text-muted">
                <ShieldCheck size={12} /> Recomendação baseada apenas em dados identificados; nenhuma tarifa ou bônus foi inventado.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
