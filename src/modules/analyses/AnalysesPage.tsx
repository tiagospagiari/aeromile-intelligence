import { ArrowRight, Gauge, PieChart as PieIcon, Plane, Sparkles, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { useScenarioComparison } from '@/hooks/useScenarios'
import { bonusEffect, destinationValues } from '@/engine/analytics'
import { flightsService } from '@/services/flightsService'
import { destinationsCatalog } from '@/data/destinations'
import { flightPurchaseScore } from '@/utils/scoring'
import { Card, CardHeader, PageHeader } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { AXIS, GRID, SERIES } from '@/components/charts/theme'
import { Term } from '@/components/help/Term'
import { fmtBRL0, fmtInt, fmtPct } from '@/utils/currency'
import { monthName } from '@/utils/dates'
import { cn } from '@/utils/cn'

export function AnalysesPage() {
  const input = useAppStore(
    useShallow((s) => ({
      programs: s.programs,
      ledger: s.ledger,
      profile: s.profile,
      simulation: s.simulation,
      goal: s.goal,
      valuations: s.valuations,
      marketPurchaseCPM: s.marketPurchaseCPM,
      activeCampaigns: s.activeCampaigns,
      scoreWeights: s.scoreWeights,
      flightSearch: s.flightSearch,
    })),
  )
  const i = useInsights()
  const scenarios = useScenarioComparison()
  const dv = useMemo(() => destinationValues(input), [input])
  const be = useMemo(() => bonusEffect(input), [input])
  const targetName = input.programs.find((p) => p.id === input.goal.targetProgram)?.name ?? input.goal.targetProgram

  // Momento de compra (histórico SIMULADO, rotulado)
  const search = input.flightSearch
  const dest = destinationsCatalog.find((d) => d.id === search.destination) ?? destinationsCatalog[0]
  const hist = useQuery({ queryKey: ['history', dest.id, search], queryFn: () => flightsService.getHistory(dest, search) })
  const its = useQuery({ queryKey: ['itins', dest.id, search], queryFn: () => flightsService.getItineraries(dest, search) })
  const score = useMemo(() => {
    if (!hist.data || !its.data?.length) return null
    const days = differenceInCalendarDays(parseISO(search.departDate), new Date())
    return flightPurchaseScore({ daysToDeparture: days, seasonality: dest.septemberSeasonality, history: hist.data, minStops: Math.min(...its.data.map((x) => x.stops)), separateTickets: false })
  }, [hist.data, its.data, search.departDate, dest])

  const pie = i.distribution.map((d, idx) => ({ ...d, fill: SERIES[idx % SERIES.length] }))
  const verdict = score?.verdict
  const verdictCls = verdict === 'COMPRAR AGORA' ? 'bg-emerald-50 text-emerald-700' : verdict?.startsWith('AGUARDAR') ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700'
  const verdictText = verdict === 'COMPRAR AGORA' ? 'Bom momento para comprar' : verdict?.startsWith('AGUARDAR') ? 'Melhor esperar e acompanhar' : 'Evite comprar agora'

  return (
    <>
      <PageHeader eyebrow="Análises" title="Entenda seus pontos e milhas" description="Gráficos simples para responder as perguntas que importam: onde estão seus pontos, para onde eles rendem mais e qual é o momento certo." />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Onde estão */}
        <Card>
          <CardHeader icon={<PieIcon size={16} />} title="Onde estão seus pontos" subtitle={`${fmtInt(i.balance.available)} pontos no total`} action={<DataTag quality="REAL" />} />
          <div className="flex flex-col items-center gap-4 p-5 sm:flex-row">
            <div className="h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 176, height: 176 }}>
                <PieChart>
                  <Pie isAnimationActive={false} data={pie} dataKey="balance" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="#fff" strokeWidth={2}>
                    {pie.map((p) => (
                      <Cell key={p.id} fill={p.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} pts`} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-3">
              {pie.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.fill }} />
                  <span className="font-medium text-ink">{p.name}</span>
                  <span className="num ml-auto text-right">
                    <span className="block font-semibold text-ink">{fmtInt(p.balance)}</span>
                    <span className="block text-xs text-muted">{fmtPct(p.pct)} · ≈ {fmtBRL0(p.value)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted">
            {i.concentration > 70 ? `A maior parte (${fmtPct(i.concentration)}) está em um só programa. É comum com pontos de banco, mas fique de olho em mudanças de regra.` : 'Seus pontos estão bem distribuídos.'}
          </p>
        </Card>

        {/* 2. Para onde rendem mais */}
        <Card>
          <CardHeader icon={<TrendingUp size={16} />} title="Para onde seus pontos rendem mais" subtitle="Valor estimado se você transferisse tudo que é possível para cada companhia (sem bônus)" action={<DataTag quality="ESTIMADA" />} />
          <div className="h-64 px-2 pt-4 sm:px-4">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 240 }}>
              <BarChart data={dv} layout="vertical" margin={{ left: 8, right: 56 }}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => fmtBRL0(v)} />
                <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: '#0F172A' }} tickLine={false} axisLine={false} width={96} />
                <Tooltip cursor={{ fill: '#F1F5F9' }} content={(p) => <ChartTooltip {...p} format={(v) => fmtBRL0(v)} />} />
                <Bar isAnimationActive={false} dataKey="valueBRL" name="Valor estimado" radius={[0, 6, 6, 0]} maxBarSize={26}>
                  {dv.map((d) => (
                    <Cell key={d.id} fill={d.id === input.goal.targetProgram ? SERIES[0] : '#93C5FD'} />
                  ))}
                  <LabelList dataKey="valueBRL" position="right" formatter={(v: unknown) => fmtBRL0(Number(v))} style={{ fontSize: 11, fill: '#0F172A', fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted">
            Em azul escuro, a sua meta ({targetName}). O valor depende do <Term k="valorMilheiro">valor do milheiro</Term> de cada programa, que você ajusta em Configurações.
          </p>
        </Card>

        {/* 3. Efeito do bônus */}
        <Card>
          <CardHeader icon={<Sparkles size={16} />} title="Quanto um bônus faz diferença" subtitle={`Milhas ${targetName} que você teria transferindo hoje`} action={<DataTag quality="SIMULADA" />} />
          <div className="h-60 px-2 pt-4 sm:px-4">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 220 }}>
              <BarChart data={be.map((b) => ({ ...b, label: b.bonus === 0 ? 'Sem bônus' : `${b.bonus}%` }))} margin={{ left: 4, right: 12, top: 20 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)} mil`} width={48} />
                <Tooltip cursor={{ fill: '#F1F5F9' }} content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} milhas`} />} />
                <Bar isAnimationActive={false} dataKey="miles" name="Milhas" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {be.map((b) => (
                    <Cell key={b.bonus} fill={b.miles >= input.goal.targetMiles ? '#059669' : SERIES[0]} />
                  ))}
                  <LabelList dataKey="miles" position="top" formatter={(v: unknown) => `${Math.round(Number(v) / 1000)} mil`} style={{ fontSize: 11, fill: '#0F172A', fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted">Barras verdes já batem a meta de {fmtInt(input.goal.targetMiles)} milhas. Por isso vale esperar uma campanha antes de transferir.</p>
        </Card>

        {/* 4. Momento da passagem */}
        <Card>
          <CardHeader icon={<Plane size={16} />} title="Momento de comprar a passagem" subtitle={`${dest.city} · ${monthName(search.month)}/${search.year}`} action={<DataTag quality="SIMULADA" />} />
          <div className="p-5">
            {score ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-slate-50 ring-8 ring-slate-100">
                    <Gauge size={18} className="absolute top-3 text-slate-400" />
                    <span className="num mt-3 text-2xl font-semibold text-ink">{score.score}</span>
                  </div>
                  <div>
                    <span className={cn('inline-block rounded-full px-3 py-1 text-sm font-semibold', verdictCls)}>{verdictText}</span>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">Nota de 0 a 100 que considera antecedência, época do ano, histórico de preços e conexões.</p>
                  </div>
                </div>
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">O histórico de preços aqui é uma série de demonstração (simulada), não são preços reais. Use como exemplo de leitura até conectar uma fonte de preços.</p>
              </>
            ) : (
              <p className="text-sm text-muted">Calculando…</p>
            )}
            <Link to="/voos" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              Ver detalhes da passagem <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      </div>

      {/* 5. Cenários */}
      <Card className="mt-6">
        <CardHeader title="Resumo dos cenários" subtitle="Onde você chega em cada hipótese, partindo dos seus números reais" action={<DataTag quality="SIMULADA" />} />
        <div className="grid gap-px bg-line sm:grid-cols-3">
          {scenarios.map((s, idx) => (
            <div key={s.key} className="bg-white px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[idx] }} />
                {s.label}
              </div>
              <p className="num mt-1 text-xs text-muted">
                Bônus {s.params.transferBonusPct}% · {fmtBRL0(s.params.monthlySpendBRL)}/mês
              </p>
              <p className="num mt-2 text-2xl font-semibold">{fmtInt(s.final.miles)}</p>
              <p className="text-xs text-muted">milhas na data da viagem</p>
            </div>
          ))}
        </div>
        <div className="border-t border-line px-5 py-3">
          <Link to="/simulador" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Testar os seus próprios números <ArrowRight size={14} />
          </Link>
        </div>
      </Card>
    </>
  )
}
