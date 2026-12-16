import { useMemo } from 'react'
import type { TransferRoute } from '@/types'
import { graphNodes } from '@/data/loyaltyPrograms'
import { cn } from '@/utils/cn'

const KIND_STYLE: Record<TransferRoute['kind'], { stroke: string; dash?: string; label: string }> = {
  direta: { stroke: '#1E3A8A', label: 'Transferência direta' },
  parceiro: { stroke: '#3B82F6', dash: '6 3', label: 'Indireta / parceiro' },
  condicionada: { stroke: '#D97706', dash: '2 3', label: 'Conversão condicionada' },
  nao_confirmada: { stroke: '#CBD5E1', dash: '1 4', label: 'Não confirmada' },
}

export function GraphLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-muted">
      {Object.entries(KIND_STYLE).map(([k, s]) => (
        <span key={k} className="flex items-center gap-1.5">
          <svg width="26" height="6">
            <line x1="0" y1="3" x2="26" y2="3" stroke={s.stroke} strokeWidth="2" strokeDasharray={s.dash} />
          </svg>
          {s.label}
        </span>
      ))}
    </div>
  )
}

const W = 900
const COLS = ['bancos', 'intermediarios', 'aereas', 'emissao'] as const
const COL_TITLES = ['Bancos', 'Programas intermediários', 'Companhias aéreas', 'Emissão']
const NODE_W = 150
const NODE_H = 30
/** Ponto de uma Bézier cúbica em t (para posicionar rótulos perto do destino, evitando sobreposição). */
const bez = (t: number, a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d

export function TransferGraph({ routes, selected, onSelect, balances }: { routes: TransferRoute[]; selected?: string; onSelect: (r: TransferRoute) => void; balances: Record<string, number> }) {
  const H = 330
  const pos = useMemo(() => {
    const m: Record<string, { x: number; y: number }> = {}
    COLS.forEach((c, ci) => {
      const nodes = graphNodes[c]
      const x = 10 + ci * ((W - NODE_W - 20) / 3)
      const gap = (H - 40) / Math.max(nodes.length, 1)
      nodes.forEach((n, ni) => {
        m[n.id] = { x, y: 40 + gap * ni + gap / 2 - NODE_H / 2 }
      })
    })
    return m
  }, [])

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[760px]" role="img" aria-label="Grafo de transferência de pontos">
        {COL_TITLES.map((t, ci) => (
          <text key={t} x={10 + ci * ((W - NODE_W - 20) / 3) + NODE_W / 2} y={16} textAnchor="middle" className="fill-slate-500 text-[11px] font-medium">
            {t}
          </text>
        ))}
        {routes.map((r) => {
          const a = pos[r.from]
          const b = pos[r.to]
          if (!a || !b) return null
          const s = KIND_STYLE[r.kind]
          const x1 = a.x + NODE_W
          const y1 = a.y + NODE_H / 2
          const x2 = b.x
          const y2 = b.y + NODE_H / 2
          const mx = (x1 + x2) / 2
          const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
          const isSel = selected === r.id
          return (
            <g key={r.id} className="cursor-pointer" onClick={() => onSelect(r)} role="button" aria-label={`${r.from} para ${r.to}`}>
              <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
              <path d={d} fill="none" stroke={isSel ? '#0F172A' : s.stroke} strokeWidth={isSel ? 3 : 1.6} strokeDasharray={s.dash} opacity={selected && !isSel ? 0.35 : 1} />
              {r.ratio !== 1 && r.to !== 'emissao' && (
                <text x={bez(0.82, x1, mx, mx, x2)} y={bez(0.82, y1, y1, y2, y2) - 4} textAnchor="middle" className="fill-slate-600 text-[10px]" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {String(r.ratio).replace('.', ',')}:1
                </text>
              )}
            </g>
          )
        })}
        {COLS.flatMap((c) =>
          graphNodes[c].map((n) => {
            const p = pos[n.id]
            const bal = balances[n.id]
            return (
              <g key={n.id}>
                <rect x={p.x} y={p.y} width={NODE_W} height={NODE_H} rx={8} className={cn(bal ? 'fill-blue-50 stroke-blue-300' : 'fill-white stroke-slate-200')} strokeWidth={1} />
                <text x={p.x + 10} y={p.y + 19} className="fill-slate-900 text-[11px] font-medium">
                  {n.label}
                </text>
                {bal ? (
                  <text x={p.x + NODE_W - 8} y={p.y + 19} textAnchor="end" className="fill-blue-700 text-[10px] font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {bal.toLocaleString('pt-BR')}
                  </text>
                ) : null}
              </g>
            )
          }),
        )}
      </svg>
    </div>
  )
}
