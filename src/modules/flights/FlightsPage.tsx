import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Clock, Luggage, PlaneTakeoff } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { flightsService } from '@/services/flightsService'
import { destinationsCatalog } from '@/data/destinations'
import { AIRPORTS } from '@/data/flightsAndLatam'
import { Badge, Card, CardHeader, Input, Label, NumberField, PageHeader, Progress, Select, Switch, Table, Tabs } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { AXIS, GRID, PROJ, SERIES } from '@/components/charts/theme'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { bestItinerary, flightPurchaseScore } from '@/utils/scoring'
import { ticketEconomicCost } from '@/utils/calculations'
import { fmtBRL, fmtBRL0, fmtCPM, fmtInt, fmtPct } from '@/utils/currency'
import { fmtDate, monthName } from '@/utils/dates'
import { cn } from '@/utils/cn'

type View = 'dinheiro' | 'milhas' | 'combinada'

export function FlightsPage() {
  const search = useAppStore((s) => s.flightSearch)
  const setSearch = useAppStore((s) => s.setFlightSearch)
  const weights = useAppStore((s) => s.flightWeights)
  const valuations = useAppStore((s) => s.valuations)
  const i = useInsights()
  const dest = destinationsCatalog.find((d) => d.id === search.destination) ?? destinationsCatalog[0]
  const [view, setView] = useState<View>('combinada')

  const hist = useQuery({ queryKey: ['history', dest.id, search], queryFn: () => flightsService.getHistory(dest, search) })
  const its = useQuery({ queryKey: ['itins', dest.id, search], queryFn: () => flightsService.getItineraries(dest, search) })

  const days = differenceInCalendarDays(parseISO(search.departDate), new Date())
  const score = useMemo(() => {
    if (!hist.data || !its.data) return null
    const minStops = Math.min(...its.data.map((x) => x.stops))
    return flightPurchaseScore({ daysToDeparture: days, seasonality: dest.septemberSeasonality, history: hist.data, minStops, separateTickets: false, weights })
  }, [hist.data, its.data, days, dest, weights])
  const projection = useMemo(() => (hist.data ? flightsService.project(hist.data) : []), [hist.data])
  const itin = useMemo(() => (its.data ? bestItinerary(its.data) : null), [its.data])

  const chartData = useMemo(() => {
    if (!hist.data) return []
    const h = hist.data.map((p) => ({ date: p.date, min: p.min, avg: p.avg, max: p.max, band: [p.min, p.max] as [number, number], miles: p.milesMin }))
    const pj = projection.map((p) => ({ date: p.date, proj: p.expected, projBand: [p.low, p.high] as [number, number] }))
    return [...h, ...pj]
  }, [hist.data, projection])

  const cabinMiles = search.cabin === 'executiva' ? dest.milesBusinessRT : dest.milesEconomyRT
  const value = valuations[dest.bestProgram] ?? 20
  const s = score?.stats
  const verdictTone = score?.verdict === 'COMPRAR AGORA' ? 'pos' : score?.verdict === 'AGUARDAR / MONITORAR' ? 'warn' : 'neg'
  const pax = search.passengers
  const econ = ticketEconomicCost(cabinMiles * pax, value, dest.taxesBRL * pax)
  const needed = cabinMiles * pax

  return (
    <>
      <PageHeader eyebrow="Viagem" title="Passagens" description="Descubra se é hora de comprar, quanto custa em milhas e em dinheiro e qual voo faz mais sentido. Os preços desta tela são de demonstração até conectarmos uma fonte real." />

      <Card className="mb-6">
        <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4 xl:grid-cols-8">
          <div>
            <Label htmlFor="f-orig">Origem</Label>
            <Select id="f-orig" value={search.origin} onChange={(e) => setSearch({ origin: e.target.value })}>
              {AIRPORTS.map((a) => (
                <option key={a.iata} value={a.iata}>
                  {a.iata} — {a.city}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="f-dest">Destino</Label>
            <Select id="f-dest" value={search.destination} onChange={(e) => setSearch({ destination: e.target.value })}>
              {destinationsCatalog.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.iata} — {d.city}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="f-month">Mês</Label>
            <Select
              id="f-month"
              value={search.month}
              onChange={(e) => {
                const m = Number(e.target.value)
                const mm = String(m).padStart(2, '0')
                setSearch({ month: m, departDate: `${search.year}-${mm}-10`, returnDate: `${search.year}-${mm}-17` })
              }}
            >
              {Array.from({ length: 12 }, (_, k) => (
                <option key={k + 1} value={k + 1}>
                  {monthName(k + 1)}
                </option>
              ))}
            </Select>
          </div>
          <NumberField
            label="Ano"
            value={search.year}
            min={2026}
            max={2030}
            onChange={(y) => {
              const mm = String(search.month).padStart(2, '0')
              setSearch({ year: y, departDate: `${y}-${mm}-10`, returnDate: `${y}-${mm}-17` })
            }}
          />
          <div>
            <Label htmlFor="f-dep">Ida</Label>
            <Input id="f-dep" type="date" value={search.departDate} onChange={(e) => e.target.value && setSearch({ departDate: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="f-ret">Volta</Label>
            <Input id="f-ret" type="date" value={search.returnDate} min={search.departDate} onChange={(e) => e.target.value && setSearch({ returnDate: e.target.value })} />
          </div>
          <NumberField label="Passageiros" value={search.passengers} min={1} max={9} onChange={(v) => setSearch({ passengers: v })} />
          <div>
            <Label htmlFor="f-cab">Classe</Label>
            <Select id="f-cab" value={search.cabin} onChange={(e) => setSearch({ cabin: e.target.value as 'economica' | 'executiva' })}>
              <option value="economica">Econômica</option>
              <option value="executiva">Executiva</option>
            </Select>
          </div>
          <NumberField label="Flexibilidade" suffix="± dias" value={search.flexDays} max={14} onChange={(v) => setSearch({ flexDays: v })} />
          <div className="flex items-end pb-1.5">
            <Switch checked={search.baggage} onChange={(v) => setSearch({ baggage: v })} label="Bagagem despachada" />
          </div>
        </div>
        {search.returnDate < search.departDate && <p className="px-5 pb-3 text-xs text-neg">A volta precisa ser depois da ida.</p>}
      </Card>

      {hist.isLoading || !score || !s ? (
        <p className="text-sm text-muted">Calculando…</p>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-3">
            <Card>
              <CardHeader title="Flight Purchase Intelligence Score" subtitle={`${search.origin} → ${dest.iata} · ${fmtDate(search.departDate)} a ${fmtDate(search.returnDate)}`} action={<DataTag quality="SIMULADA" />} />
              <div className="px-5 py-4">
                <div className="flex items-end gap-3">
                  <span className="num text-4xl font-semibold tracking-tight">{score.score}</span>
                  <span className="pb-1 text-xs text-muted">/ 100</span>
                  <Badge tone={verdictTone} className="mb-1 ml-auto text-xs">
                    {score.verdict}
                  </Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {score.factors.map((f) => (
                    <div key={f.id}>
                      <div className="num mb-1 flex justify-between text-xs">
                        <span className="font-medium">
                          {f.label} <span className="text-muted">(peso {Math.round(f.weight * 100)}%)</span>
                        </span>
                        <span>{f.score}</span>
                      </div>
                      <Progress value={f.score} tone={f.score >= 70 ? 'pos' : f.score >= 45 ? 'warn' : 'neg'} />
                      <p className="mt-1 text-[11px] text-muted">{f.explanation}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800">
                  Probabilidade (na série sintética) de encontrar preço menor depois: ~{fmtPct(s.probLowerLater * 100)}. Não é previsão de que a tarifa vai cair ou subir; conecte uma fonte real para histórico observado.
                </p>
              </div>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader
                title="Painel de preços"
                subtitle="120 dias de série SINTÉTICA + projeção de 14 dias (faixa de 80%)"
                action={
                  <Tabs
                    value={view}
                    onChange={setView}
                    items={[
                      { value: 'dinheiro', label: 'Dinheiro' },
                      { value: 'milhas', label: 'Milhas' },
                      { value: 'combinada', label: 'Combinada' },
                    ]}
                  />
                }
              />
              <KpiGrid>
                <Kpi label="Menor preço (série)" value={fmtBRL0(s.lowest)} quality="SIMULADA" />
                <Kpi label="Média" value={fmtBRL0(s.mean)} quality="SIMULADA" />
                <Kpi label="Última tarifa" value={fmtBRL0(s.current)} sub={`${s.changePct > 0 ? '+' : ''}${fmtPct(s.changePct, 1)} em 7 dias`} quality="SIMULADA" tone={s.changePct > 0 ? 'neg' : 'pos'} />
                <Kpi label="Maior preço" value={fmtBRL0(s.highest)} quality="SIMULADA" />
              </KpiGrid>
              <div className="space-y-2 px-2 py-4">
                {(view === 'dinheiro' || view === 'combinada') && (
                  <div className={view === 'combinada' ? 'h-48' : 'h-72'}>
                    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
                      <ComposedChart data={chartData} margin={{ left: 8, right: 16 }} syncId="prices">
                        <CartesianGrid vertical={false} stroke={GRID} />
                        <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(d) => fmtDate(d).slice(0, 5)} minTickGap={40} />
                        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => `${Math.round(v / 100) / 10}k`} />
                        <Tooltip content={(p) => <ChartTooltip {...p} labelFormat={fmtDate} format={(v) => fmtBRL0(v)} />} />
                        <Area dataKey="band" name="Faixa mín–máx" stroke="none" fill={SERIES[0]} fillOpacity={0.1} isAnimationActive={false} />
                        <Line dataKey="avg" name="Médio" stroke={SERIES[0]} strokeWidth={1.5} dot={false} strokeOpacity={0.5} isAnimationActive={false} />
                        <Line dataKey="min" name="Mínimo" stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
                        <Area dataKey="projBand" name="Projeção (faixa)" stroke="none" fill={PROJ} fillOpacity={0.25} isAnimationActive={false} />
                        <Line dataKey="proj" name="Projeção" stroke={PROJ} strokeDasharray="4 3" strokeWidth={2} dot={false} isAnimationActive={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {(view === 'milhas' || view === 'combinada') && (
                  <div className={view === 'combinada' ? 'h-40' : 'h-72'}>
                    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
                      <ComposedChart data={chartData.filter((d) => 'miles' in d)} margin={{ left: 8, right: 16 }} syncId="prices">
                        <CartesianGrid vertical={false} stroke={GRID} />
                        <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(d) => fmtDate(d).slice(0, 5)} minTickGap={40} />
                        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                        <Tooltip content={(p) => <ChartTooltip {...p} labelFormat={fmtDate} format={(v) => `${fmtInt(v)} milhas`} />} />
                        <Line type="stepAfter" dataKey="miles" name="Milhas ida e volta" stroke={SERIES[1]} strokeWidth={2} dot={false} isAnimationActive={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
              <div className="num grid grid-cols-2 gap-4 border-t border-line px-5 py-3 text-xs sm:grid-cols-5">
                <div>
                  <div className="text-muted">Dinheiro (pax)</div>
                  <div className="font-semibold">{fmtBRL0(s.current)}</div>
                </div>
                <div>
                  <div className="text-muted">Milhas por trecho</div>
                  <div className="font-semibold">{fmtInt(cabinMiles / 2)}</div>
                </div>
                <div>
                  <div className="text-muted">Milhas ida e volta</div>
                  <div className="font-semibold">{fmtInt(cabinMiles)}</div>
                </div>
                <div>
                  <div className="text-muted">Taxas (pax)</div>
                  <div className="font-semibold">{fmtBRL0(dest.taxesBRL)}</div>
                </div>
                <div>
                  <div className="text-muted">Custo econômico total ({pax} pax)</div>
                  <div className="font-semibold">{fmtBRL0(econ)}</div>
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Inteligência de conexões" subtitle="Índice de qualidade considera tempo total, conexões, troca de aeroporto, bilhetes separados e bagagem" action={<DataTag quality="SIMULADA" />} />
              {itin && (
                <>
                  <Table head={['Itinerário', 'Conexões', 'Tempo', 'Risco', 'Qualidade', 'Bagagem', 'Preço', 'Milhas']}>
                    {itin.scored.map(({ it, q }) => (
                      <tr key={it.id} className={cn('num', itin.best.it.id === it.id && 'bg-emerald-50/50')}>
                        <td className="px-4 py-3">
                          <div className="font-medium">
                            {it.airline} {itin.best.it.id === it.id && <Badge tone="pos">recomendado</Badge>}
                          </div>
                          <div className="text-xs text-muted">
                            {search.origin} → {it.connections.join(' → ')} → {dest.iata}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {it.stops} · {it.connectionMinutes.map((m) => `${m}min`).join(', ')}
                          {it.separateTickets && <div className="text-neg">bilhetes separados</div>}
                          {it.airportChange && <div className="text-neg">troca de aeroporto</div>}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <Clock size={11} className="mr-1 inline" />
                          {Math.floor(it.totalMinutes / 60)}h{String(it.totalMinutes % 60).padStart(2, '0')}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={q.risk === 'baixo' ? 'pos' : q.risk === 'moderado' ? 'warn' : 'neg'}>{q.risk}</Badge>
                        </td>
                        <td className="px-4 py-3 font-semibold">{q.score}</td>
                        <td className="px-4 py-3 text-xs">
                          <Luggage size={11} className="mr-1 inline" />
                          {it.baggage}
                        </td>
                        <td className="px-4 py-3">{fmtBRL0(it.priceBRL)}</td>
                        <td className="px-4 py-3">{fmtInt(it.miles)}</td>
                      </tr>
                    ))}
                  </Table>
                  {itin.cheapestRejected && (
                    <p className="flex gap-1.5 border-t border-line px-5 py-3 text-xs text-amber-800">
                      <AlertTriangle size={14} className="shrink-0" />O mais barato ({itin.cheapest.it.airline}, {fmtBRL0(itin.cheapest.it.priceBRL)}) não foi recomendado: risco operacional alto ({itin.cheapest.q.penalties.slice(0, 3).map((p) => p.label.toLowerCase()).join('; ')}). Economia de {fmtBRL0(itin.best.it.priceBRL - itin.cheapest.it.priceBRL)} não compensa a chance de perder a conexão sem proteção.
                    </p>
                  )}
                </>
              )}
            </Card>

            <Card>
              <CardHeader title="Aderência ao saldo" subtitle={`${fmtInt(needed)} milhas para ${pax} pax (${dest.bestProgram})`} action={<DataTag quality="ESTIMADA" />} />
              <div className="num space-y-2 px-5 py-4 text-sm">
                {[
                  ['Saldo consolidado', fmtInt(i.balance.available)],
                  ['Saldo elegível p/ transferência', fmtInt(i.balance.transferable)],
                  ['Milhas geradas (bônus simulado)', fmtInt(i.milesWithBonus)],
                  ['Milhas necessárias', fmtInt(needed)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-muted">{k}</span>
                    <span className="font-medium">{v}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-line pt-2">
                  <span className="text-muted">{i.milesWithBonus >= needed ? 'Excedente' : 'Déficit'}</span>
                  <span className={cn('font-semibold', i.milesWithBonus >= needed ? 'text-pos' : 'text-neg')}>{fmtInt(Math.abs(i.milesWithBonus - needed))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">CPM da operação</span>
                  <span className="font-medium">{i.weightedCpm > 0 ? fmtCPM(i.weightedCpm) : 'R$ 0,00 (orgânico)'}</span>
                </div>
                <div className="pt-2">
                  <Progress value={Math.min(100, (i.milesWithBonus / needed) * 100)} tone={i.milesWithBonus >= needed ? 'pos' : 'info'} />
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
                    {i.milesWithBonus >= needed ? <CheckCircle2 size={12} className="text-pos" /> : <PlaneTakeoff size={12} />}
                    {Math.round(Math.min(100, (i.milesWithBonus / needed) * 100))}% da emissão coberta
                  </p>
                </div>
                <p className="text-[11px] text-muted">Milhas convertidas para o programa da meta ({i.plan.filter((l) => l.eligible).map((l) => l.fromName).join(', ') || 'nenhum saldo elegível'}). Bônus vem do simulador global.</p>
                <p className="text-[11px] text-muted">Custo econômico em milhas: {fmtBRL(econ)} vs {fmtBRL(s.current * pax)} em dinheiro (série sintética).</p>
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  )
}
