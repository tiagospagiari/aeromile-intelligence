import type { Destination } from '@/types'

/** Contornos simplificados (lon, lat) — apenas referência visual, não cartografia precisa. */
const SOUTH_AMERICA: [number, number][] = [
  [-77.3, 8.6], [-75.5, 10.8], [-72, 12], [-71.3, 11.8], [-68, 10.6], [-64, 10.6], [-61, 10.5], [-59.5, 8], [-57, 6], [-54, 5.8], [-51.5, 4.4], [-50, 1.8], [-48.5, -1], [-44, -2.5], [-40, -2.8], [-37, -4.8], [-35, -7], [-35, -9], [-37.5, -12.5], [-39, -15], [-39.5, -19], [-41, -22], [-43.5, -23], [-46.5, -24], [-48.5, -26.5], [-48.8, -28.5], [-51, -31], [-53, -33.7], [-55, -35], [-57, -35.5], [-57.5, -38], [-62, -39], [-62.5, -40.8], [-65, -42], [-63.8, -42.8], [-65.5, -45], [-67.5, -46.5], [-65.8, -47.8], [-68.5, -50.5], [-68.4, -52.3], [-70, -53], [-72, -54], [-74.5, -52.5], [-75.5, -48], [-74, -44], [-73.5, -40], [-73.5, -37], [-71.5, -32], [-71.5, -28], [-70.5, -23], [-70.3, -18.5], [-75, -15.5], [-76.5, -13.5], [-79.5, -8], [-81.2, -5.5], [-80.5, -2], [-80, 1], [-78.8, 1.5], [-77.5, 4],
]
const CENTRAL_MEXICO: [number, number][] = [
  [-77.3, 8.6], [-79.5, 9.5], [-81.5, 8.8], [-83.5, 10.5], [-83.5, 15], [-86, 15.9], [-88.5, 15.8], [-88.2, 18.5], [-87, 21.5], [-90.4, 21], [-91, 19], [-94.5, 18.2], [-96.5, 20], [-97.5, 22], [-97.2, 25.5], [-97.5, 27.5], [-99.5, 27.5], [-101, 29.8], [-104.5, 29.5], [-106.5, 31.8], [-111, 31.3], [-114.8, 32.5], [-112.5, 29.5], [-110.5, 27], [-108.5, 25], [-106, 23], [-105.3, 20], [-104, 19], [-101, 17.8], [-98, 16.2], [-95, 16], [-92.2, 14.5], [-91, 13.9], [-88, 13.2], [-87.5, 13], [-86, 11.8], [-85.7, 11], [-85.6, 9.8], [-84, 9], [-82.5, 8], [-80, 7.3], [-80, 8.3], [-78, 8.3],
]
const CUBA: [number, number][] = [[-85, 21.8], [-82, 23.1], [-77, 22.2], [-74.2, 20.2], [-77.7, 19.9], [-80, 21.7]]
const HISPANIOLA: [number, number][] = [[-74.4, 19.8], [-72.8, 19.9], [-69.9, 19.6], [-68.3, 18.6], [-71, 17.8], [-74.4, 18.4]]

const K = 6
const proj = (lon: number, lat: number) => [(lon + 118) * K, (33 - lat) * K] as const
const path = (pts: [number, number][]) => 'M' + pts.map(([lo, la]) => proj(lo, la).join(',')).join('L') + 'Z'

export function LatamMap({
  origin,
  destinations,
  reachable,
  selected,
  onSelect,
}: {
  origin: { iata: string; lat: number; lon: number }
  destinations: Destination[]
  reachable: Set<string>
  selected?: string
  onSelect: (d: Destination) => void
}) {
  const [ox, oy] = proj(origin.lon, origin.lat)
  return (
    <svg viewBox="0 0 528 534" className="h-full w-full" role="img" aria-label="Mapa da América Latina com destinos">
      <rect width="528" height="534" fill="#F8FAFC" />
      {[SOUTH_AMERICA, CENTRAL_MEXICO, CUBA, HISPANIOLA].map((p, i) => (
        <path key={i} d={path(p)} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth={1} />
      ))}
      {destinations.map((d) => {
        const [x, y] = proj(d.lon, d.lat)
        const ok = reachable.has(d.id)
        return <path key={`l-${d.id}`} d={`M${ox},${oy} Q${(ox + x) / 2},${Math.min(oy, y) - 40} ${x},${y}`} fill="none" stroke={ok ? '#059669' : '#94A3B8'} strokeWidth={selected === d.id ? 2 : 1} strokeDasharray={ok ? undefined : '3 3'} opacity={selected && selected !== d.id ? 0.25 : 0.7} />
      })}
      <circle cx={ox} cy={oy} r={7} fill="#0F172A" />
      <text x={ox + 10} y={oy + 4} className="fill-slate-900 text-[11px] font-semibold">
        {origin.iata}
      </text>
      {destinations.map((d) => {
        const [x, y] = proj(d.lon, d.lat)
        const ok = reachable.has(d.id)
        return (
          <g key={d.id} className="cursor-pointer" onClick={() => onSelect(d)} role="button" aria-label={`${d.city}: ${ok ? 'alcançável' : 'exige acúmulo'}`}>
            <circle cx={x} cy={y} r={14} fill="transparent" />
            <circle cx={x} cy={y} r={selected === d.id ? 7 : 5.5} fill={ok ? '#059669' : '#fff'} stroke={ok ? '#fff' : '#D97706'} strokeWidth={2} />
            <text x={x + 9} y={y + 3.5} className="fill-slate-700 text-[10px] font-medium">
              {d.iata}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
