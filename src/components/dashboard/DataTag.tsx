import { Info } from 'lucide-react'
import { useState } from 'react'
import type { DataQuality, Provenance } from '@/types'
import { cn } from '@/utils/cn'
import { fmtDate } from '@/utils/dates'

const STYLE: Record<DataQuality, { cls: string; label: string; desc: string }> = {
  REAL: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', label: 'REAL', desc: 'Informado por você ou obtido de fonte externa identificada.' },
  HISTORICA: { cls: 'bg-slate-100 text-slate-700 ring-slate-200', label: 'HISTÓRICA', desc: 'Baseada em registros anteriores.' },
  SIMULADA: { cls: 'bg-amber-50 text-amber-700 ring-amber-200', label: 'SIMULADA', desc: 'Gerada para demonstração. Não é cotação real.' },
  ESTIMADA: { cls: 'bg-blue-50 text-blue-700 ring-blue-200', label: 'ESTIMADA', desc: 'Calculada a partir de premissas editáveis.' },
  PROJETADA: { cls: 'bg-violet-50 text-violet-700 ring-violet-200', label: 'PROJETADA', desc: 'Previsão baseada nos dados disponíveis.' },
}

export function DataTag({ quality, provenance, className }: { quality: DataQuality; provenance?: Provenance; className?: string }) {
  const [open, setOpen] = useState(false)
  const s = STYLE[quality]
  return (
    <span className={cn('relative inline-flex', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className={cn('inline-flex items-center gap-1 rounded px-1.5 py-px text-[10px] font-semibold tracking-wide ring-1 ring-inset', s.cls)}
        title={s.desc}
        aria-label={`Qualidade do dado: ${s.label}`}
      >
        {s.label}
        {provenance && <Info size={10} />}
      </button>
      {open && (
        <span className="absolute top-full left-0 z-40 mt-1 w-64 rounded-lg border border-line bg-white p-3 text-left text-xs font-normal text-ink shadow-lg">
          <span className="block font-semibold">{s.label}</span>
          <span className="mt-1 block text-muted">{s.desc}</span>
          {provenance && (
            <>
              <span className="mt-2 block">
                <span className="text-muted">Fonte: </span>
                {provenance.sourceUrl ? (
                  <a className="text-info underline" href={provenance.sourceUrl} target="_blank" rel="noreferrer" onMouseDown={(e) => e.preventDefault()}>
                    {provenance.source}
                  </a>
                ) : (
                  provenance.source
                )}
              </span>
              <span className="mt-1 block num">
                <span className="text-muted">Referência: </span>
                {fmtDate(provenance.referenceDate)} · confiança {provenance.confidence}
              </span>
            </>
          )}
        </span>
      )}
    </span>
  )
}
