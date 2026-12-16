import type { Destination } from '@/types'

/** Imagem representativa gerada em SVG (sem dependência de bancos de imagem externos). */
export function DestinationArt({ d, className }: { d: Destination; className?: string }) {
  const [a, b] = d.palette
  const id = `g-${d.id}`
  return (
    <svg viewBox="0 0 320 120" className={className} preserveAspectRatio="xMinYMin slice" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="320" height="120" fill={`url(#${id})`} />
      <circle cx="255" cy="34" r="16" fill="#fff" opacity="0.25" />
      {d.motif === 'mountain' && <path d="M0 120 L70 50 L110 85 L170 30 L240 95 L280 65 L320 100 L320 120Z" fill="#0F172A" opacity="0.35" />}
      {d.motif === 'mountain' && <path d="M150 48 L170 30 L188 46 L176 44 L168 50Z" fill="#fff" opacity="0.7" />}
      {d.motif === 'sea' && (
        <>
          <path d="M0 88 Q40 78 80 88 T160 88 T240 88 T320 88 V120 H0Z" fill="#fff" opacity="0.25" />
          <path d="M0 100 Q40 92 80 100 T160 100 T240 100 T320 100 V120 H0Z" fill="#fff" opacity="0.35" />
        </>
      )}
      {d.motif === 'city' && <path d="M20 120 V80 H40 V60 H58 V90 H80 V50 H96 V70 H120 V40 H140 V85 H165 V65 H190 V95 H210 V55 H232 V80 H260 V70 H280 V120Z" fill="#0F172A" opacity="0.3" />}
      {d.motif === 'desert' && <path d="M0 120 Q80 70 160 95 T320 85 V120Z" fill="#7C2D12" opacity="0.35" />}
      <text x="16" y="30" fill="#fff" fontSize="22" fontWeight="700" fontFamily="Inter, sans-serif" letterSpacing="1">
        {d.iata}
      </text>
    </svg>
  )
}
