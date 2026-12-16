/** Anel de progresso (0–100%) com o número no centro. */
export function ProgressRing({ value, size = 132, stroke = 12, label, sub, light }: { value: number; size?: number; stroke?: number; label: string; sub?: string; light?: boolean }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label} ${sub ?? ''}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={light ? 'rgb(255 255 255 / 0.15)' : '#E2E8F0'} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={v >= 100 ? '#10B981' : light ? '#60A5FA' : '#1E3A8A'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
          style={{ transition: 'stroke-dasharray .5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`num text-3xl font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>{label}</span>
        {sub && <span className={`text-[11px] font-medium ${light ? 'text-blue-100' : 'text-muted'}`}>{sub}</span>}
      </div>
    </div>
  )
}
