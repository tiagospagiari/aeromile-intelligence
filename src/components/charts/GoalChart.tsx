import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TimelinePoint } from '@/engine/scenarios'
import { fmtInt } from '@/utils/currency'
import { fmtMonth } from '@/utils/dates'
import { AXIS, GRID, SERIES } from './theme'
import { ChartTooltip } from './ChartTooltip'

/**
 * Caminho até a meta: milhas possíveis mês a mês, com a linha da meta.
 * `compare` (opcional) é a mesma série sem bônus, para mostrar o efeito da simulação.
 */
export function GoalChart({ timeline, compare, target, height = 260, simulated }: { timeline: TimelinePoint[]; compare?: TimelinePoint[]; target: number; height?: number; simulated?: boolean }) {
  const data = timeline.map((t, i) => ({ m: i === 0 ? 'Hoje' : fmtMonth(t.date), milhas: t.miles, semBonus: compare?.[i]?.miles }))
  const max = Math.max(target, ...timeline.map((t) => t.miles), ...(compare ?? []).map((t) => t.miles))
  const color = simulated ? SERIES[1] : SERIES[0]
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
        <ComposedChart data={data} margin={{ left: 4, right: 12, top: 16, bottom: 0 }}>
          <defs>
            <linearGradient id="goal-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.22} />
              <stop offset="1" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="m" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)} mil`} width={52} domain={[0, Math.ceil((max * 1.1) / 5000) * 5000]} />
          <Tooltip cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3' }} content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} milhas`} />} />
          <ReferenceLine y={target} stroke="#059669" strokeDasharray="6 4" strokeWidth={2} label={{ value: `Meta ${fmtInt(target)}`, position: 'insideTopLeft', fill: '#047857', fontSize: 11, fontWeight: 600 }} />
          {compare && <Line type="monotone" dataKey="semBonus" name="Sem bônus" stroke="#94A3B8" strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={false} />}
          <Area type="monotone" dataKey="milhas" name={simulated ? 'Com a simulação' : 'Milhas possíveis'} stroke={color} strokeWidth={2.5} fill="url(#goal-fill)" isAnimationActive={false} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
