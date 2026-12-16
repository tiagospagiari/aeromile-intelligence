import type { ReactNode } from 'react'

/** Controle deslizante com valor grande e legível, para o simulador. */
export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
  help,
  marks,
  baseline,
}: {
  label: ReactNode
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  format: (v: number) => string
  help?: ReactNode
  marks?: number[]
  baseline?: { value: number; label: string }
}) {
  const fill = ((value - min) / (max - min)) * 100
  const changed = baseline && Math.abs(baseline.value - value) > step / 2
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className={`num text-lg font-semibold ${changed ? 'text-amber' : 'text-brand'}`}>{format(value)}</span>
      </div>
      {help && <p className="mt-0.5 text-xs text-muted">{help}</p>}
      <input
        type="range"
        className="slider mt-3 w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--fill' as string]: `${Math.max(0, Math.min(100, fill))}%` }}
        aria-label={typeof label === 'string' ? label : undefined}
      />
      <div className="num mt-1.5 flex justify-between text-[11px] text-muted">
        {marks ? (
          marks.map((m) => (
            <button key={m} type="button" className="rounded px-1 hover:bg-slate-100 hover:text-ink" onClick={() => onChange(m)}>
              {format(m)}
            </button>
          ))
        ) : (
          <>
            <span>{format(min)}</span>
            <span>{format(max)}</span>
          </>
        )}
      </div>
      {baseline && changed && (
        <button type="button" onClick={() => onChange(baseline.value)} className="mt-1 text-[11px] font-medium text-info hover:underline">
          Voltar para o real ({baseline.label})
        </button>
      )}
    </div>
  )
}
