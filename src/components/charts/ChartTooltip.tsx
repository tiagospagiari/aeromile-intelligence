import type { ReactNode } from 'react'

interface Item {
  name?: ReactNode
  value?: unknown
  color?: string
  dataKey?: unknown
}
export function ChartTooltip({ active, payload, label, format, labelFormat }: { active?: boolean; payload?: readonly Item[]; label?: ReactNode; format: (v: number, key: string) => string; labelFormat?: (l: string) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="num rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md">
      {label != null && <div className="mb-1 font-semibold text-ink">{labelFormat ? labelFormat(String(label)) : label}</div>}
      {payload
        .filter((p) => p.value != null)
        .map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted">{p.name}</span>
            <span className="ml-auto pl-3 font-medium text-ink">{Array.isArray(p.value) ? p.value.map((v) => format(Number(v), String(p.dataKey))).join(' – ') : format(Number(p.value), String(p.dataKey))}</span>
          </div>
        ))}
    </div>
  )
}
