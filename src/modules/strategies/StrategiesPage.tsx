import { AlertTriangle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { addMonths } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { Badge, Card, CardHeader, Label, NumberField, PageHeader, Select, Switch, Table, Tabs } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { RecommendationCard } from '@/components/cards/RecommendationCard'
import { AXIS, GRID, SERIES } from '@/components/charts/theme'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { destinationsCatalog } from '@/data/destinations'
import { bonusPurchase, clubCpm, reversePlan } from '@/utils/calculations'
import { fmtBRL, fmtBRL0, fmtCPM, fmtInt } from '@/utils/currency'
import { fmtMonth, monthName } from '@/utils/dates'

type Tab = 'motor' | 'cronograma' | 'compras' | 'clubes'

export function StrategiesPage() {
  const [tab, setTab] = useState<Tab>('motor')
  return (
    <>
      <PageHeader eyebrow="Ganhar mais pontos" title="Estratégias" description="Todas as recomendações em ordem de importância, cada uma com a conta por trás. Também tem o cronograma até a viagem, compras bonificadas e clubes." />
      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'motor', label: 'Recomendações' },
            { value: 'cronograma', label: 'Cronograma até a meta' },
            { value: 'compras', label: 'Compras bonificadas' },
            { value: 'clubes', label: 'Clubes' },
          ]}
        />
      </div>
      {tab === 'motor' && <Engine />}
      {tab === 'cronograma' && <ReverseSchedule />}
      {tab === 'compras' && <BonusPurchases />}
      {tab === 'clubes' && <Clubs />}
    </>
  )
}

function Engine() {
  const i = useInsights()
  const w = useAppStore((s) => s.scoreWeights)
  const setW = useAppStore((s) => s.setScoreWeights)
  const opps = useMemo(() => {
    // Oportunidades combinadas com custo, pontos, CPM, prazo, risco e condições.
    const goalValue = i.targetValue
    const club = i.clubAnalysis.map((c) => ({ name: c.club.name, cost: c.costBRL, points: c.miles, cpm: c.cpm, term: `${c.club.minMonths} meses`, risk: 'Médio', cond: c.club.extraBenefits, saving: (c.miles * goalValue) / 1000 - c.costBRL, q: 'ESTIMADA' as const }))
    const organic = { name: `Gasto orgânico (${i.card.name})`, cost: 0, points: i.organicMonthly * 12, cpm: 0, term: '12 meses', risk: 'Baixo', cond: 'Sem gasto extra', saving: (i.organicMonthly * 12 * goalValue) / 1000, q: 'ESTIMADA' as const }
    return [organic, ...club].sort((a, b) => b.saving - a.saving)
  }, [i])
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader title={`${i.recommendations.length} recomendações`} subtitle="Cada uma responde: qual decisão, quanto economiza/custa e por que supera as alternativas" />
        <div className="divide-y divide-line">
          {i.recommendations.map((r, idx) => (
            <RecommendationCard key={r.id} r={r} rank={idx + 1} />
          ))}
        </div>
      </Card>
      <div className="space-y-6">
        <Card>
          <CardHeader title="Pesos do modelo" subtitle="Ajuste e veja o ranking mudar" />
          <div className="grid grid-cols-2 gap-3 p-5">
            <NumberField label="Impacto financeiro" suffix="%" value={Math.round(w.financial * 100)} max={100} onChange={(v) => setW({ financial: v / 100 })} />
            <NumberField label="Confiança" suffix="%" value={Math.round(w.confidence * 100)} max={100} onChange={(v) => setW({ confidence: v / 100 })} />
            <NumberField label="Urgência" suffix="%" value={Math.round(w.urgency * 100)} max={100} onChange={(v) => setW({ urgency: v / 100 })} />
            <NumberField label="Facilidade" suffix="%" value={Math.round(w.effort * 100)} max={100} onChange={(v) => setW({ effort: v / 100 })} />
            <p className="col-span-2 text-[11px] text-muted">Pesos são normalizados. Score = Σ(fator × peso) ÷ Σ pesos.</p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Oportunidades de acúmulo" subtitle={`Economia valorada a ${fmtCPM(i.targetValue)}/milheiro`} />
          <Table head={['Fonte', 'Custo/ano', 'Pontos', 'CPM', 'Economia']}>
            {opps.map((o) => (
              <tr key={o.name} className="num" title={`Prazo: ${o.term} · Risco: ${o.risk} · ${o.cond}`}>
                <td className="px-4 py-2 text-xs font-medium">{o.name}</td>
                <td className="px-4 py-2 text-xs">{fmtBRL0(o.cost)}</td>
                <td className="px-4 py-2 text-xs">{fmtInt(o.points)}</td>
                <td className="px-4 py-2 text-xs">{o.cpm ? fmtCPM(o.cpm) : '—'}</td>
                <td className={`px-4 py-2 text-xs font-semibold ${o.saving >= 0 ? 'text-pos' : 'text-neg'}`}>{fmtBRL0(o.saving)}</td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </div>
  )
}

function ReverseSchedule() {
  const goal = useAppStore((s) => s.goal)
  const setGoal = useAppStore((s) => s.setGoal)
  const programs = useAppStore((s) => s.programs)
  const sim = useAppStore((s) => s.simulation)
  const i = useInsights()
  const [bonusBuyMonthly, setBonusBuyMonthly] = useState(0)
  const [promoTransfer, setPromoTransfer] = useState(true)

  const current = i.milesNoBonus
  const promoExtra = promoTransfer ? i.milesWithBonus - i.milesNoBonus : 0
  const plan = reversePlan({ currentMiles: current + promoExtra, targetMiles: goal.targetMiles, months: i.monthsToGoal, organicPerMonth: i.organicMonthly + i.clubMonthly + bonusBuyMonthly })
  const data = Array.from({ length: plan.months }, (_, k) => {
    const m = k + 1
    const organic = (i.organicMonthly + i.clubMonthly) * m
    const bought = bonusBuyMonthly * m
    return { m: fmtMonth(addMonths(new Date(), m)), organico: organic, compras: bought, saldo: current + promoExtra + organic + bought, meta: goal.targetMiles, necessario: Math.min(goal.targetMiles, current + promoExtra + plan.requiredPerMonth * m) }
  })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Meta" subtitle="Alterar a meta recalcula todo o planejamento" />
        <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-6">
          <NumberField label="Milhas necessárias" value={goal.targetMiles} step={1000} onChange={(v) => setGoal({ targetMiles: v })} />
          <div>
            <Label htmlFor="g-prog">Programa</Label>
            <Select id="g-prog" value={goal.targetProgram} onChange={(e) => setGoal({ targetProgram: e.target.value })}>
              {programs.filter((p) => p.category === 'aerea').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="g-dest">Destino</Label>
            <Select id="g-dest" value={goal.destinationId} onChange={(e) => setGoal({ destinationId: e.target.value })}>
              {destinationsCatalog.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.city}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="g-month">Mês</Label>
            <Select id="g-month" value={goal.targetMonth} onChange={(e) => setGoal({ targetMonth: Number(e.target.value) })}>
              {Array.from({ length: 12 }, (_, k) => (
                <option key={k} value={k + 1}>
                  {monthName(k + 1)}
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Ano" value={goal.targetYear} min={2026} max={2030} onChange={(v) => setGoal({ targetYear: v })} />
          <NumberField label="Compras bonificadas/mês" suffix="pts" step={500} value={bonusBuyMonthly} onChange={setBonusBuyMonthly} />
          <div className="col-span-2 md:col-span-6">
            <Switch checked={promoTransfer} onChange={setPromoTransfer} label={`Considerar transferência promocional (bônus ${sim.transferBonusPct}% do simulador)`} />
          </div>
        </div>
      </Card>
      <KpiGrid>
        <Kpi label="Saldo atual elegível" value={fmtInt(current)} sub={promoTransfer ? `+${fmtInt(promoExtra)} com bônus` : 'sem bônus'} quality="REAL" />
        <Kpi label="Déficit" value={fmtInt(plan.deficit)} quality="ESTIMADA" tone={plan.deficit ? 'neg' : 'pos'} />
        <Kpi label="Meses disponíveis" value={plan.months} quality="REAL" />
        <Kpi label="Acúmulo mensal necessário" value={fmtInt(plan.requiredPerMonth)} quality="PROJETADA" simulated={i.isSimulated} />
        <Kpi label="Acúmulo orgânico estimado" value={fmtInt(i.organicMonthly + i.clubMonthly)} sub="por mês" quality="ESTIMADA" simulated={i.isSimulated} />
        <Kpi label="Complemento por compras" value={fmtInt(bonusBuyMonthly * plan.months)} quality="SIMULADA" />
        <Kpi label="Transferência promocional" value={fmtInt(promoExtra)} quality={promoExtra ? 'SIMULADA' : 'REAL'} />
        <Kpi label="Falta após orgânico" value={fmtInt(plan.remainingAfterOrganic)} quality="PROJETADA" tone={plan.onTrack ? 'pos' : 'warn'} />
      </KpiGrid>
      <Card>
        <CardHeader title="Cronograma mês a mês" subtitle={plan.onTrack ? 'No ritmo atual a meta é atingida' : `Faltam ${fmtInt(plan.remainingAfterOrganic)} milhas: ajuste compras bonificadas, campanha ou meta`} action={<DataTag quality="PROJETADA" />} />
        {plan.months === 0 ? (
          <p className="flex items-center gap-2 px-5 py-6 text-sm text-amber-800">
            <AlertTriangle size={16} /> A data da meta já chegou ou passou. Ajuste o mês/ano.
          </p>
        ) : (
          <div className="h-72 px-2 py-4">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
              <ComposedChart data={data} margin={{ left: 8, right: 16 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="m" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip content={(p) => <ChartTooltip {...p} format={(v) => fmtInt(v)} />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="saldo" name="Saldo projetado" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Line dataKey="necessario" name="Trajetória necessária" stroke={SERIES[1]} strokeWidth={2} dot={false} />
                <Line dataKey="meta" name="Meta" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth={1.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  )
}

function BonusPurchases() {
  const i = useInsights()
  const [amount, setAmount] = useState(1000)
  const [ptsPerBRL, setPtsPerBRL] = useState(5)
  const [extra, setExtra] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [fees, setFees] = useState(0)
  const [necessary, setNecessary] = useState(true)
  const [ref, setRef] = useState(1000)
  const r = bonusPurchase({ amountBRL: amount, pointsPerBRL: ptsPerBRL, extraBonusPct: extra, discountPct: discount, feesBRL: fees, necessary, referencePriceBRL: ref })
  const value = i.targetValue
  const worth = r.cpm > 0 ? r.cpm < value : true
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card>
        <CardHeader title="Compra bonificada" subtitle="Custo efetivo dos pontos" action={<DataTag quality="SIMULADA" />} />
        <div className="grid grid-cols-2 gap-3 p-5">
          <NumberField label="Valor da compra" suffix="R$" value={amount} step={50} onChange={setAmount} />
          <NumberField label="Pontos por real" value={ptsPerBRL} step={0.5} onChange={setPtsPerBRL} />
          <NumberField label="Bônus adicional" suffix="%" value={extra} max={300} onChange={setExtra} />
          <NumberField label="Desconto" suffix="%" value={discount} max={90} onChange={setDiscount} />
          <NumberField label="Taxas / frete" suffix="R$" value={fees} onChange={setFees} />
          <NumberField label="Preço fora da loja bonificada" suffix="R$" value={ref} onChange={setRef} />
          <div className="col-span-2">
            <Switch checked={necessary} onChange={setNecessary} label="Eu compraria isso de qualquer forma" />
          </div>
        </div>
      </Card>
      <div className="space-y-6 xl:col-span-2">
        <KpiGrid>
          <Kpi label="Valor pago" value={fmtBRL(r.paidBRL)} quality="SIMULADA" />
          <Kpi label="Pontos obtidos" value={fmtInt(r.points)} quality="SIMULADA" />
          <Kpi label="Custo efetivo dos pontos" value={fmtBRL(r.effectiveCostBRL)} sub={necessary ? 'Só o sobrepreço conta' : 'Valor integral conta'} quality="SIMULADA" />
          <Kpi label="CPM efetivo" value={r.cpm > 0 ? fmtCPM(r.cpm) : 'R$ 0,00'} sub={`Valor de uso ${fmtCPM(value)}`} quality="SIMULADA" tone={worth ? 'pos' : 'neg'} />
        </KpiGrid>
        {r.unnecessary && (
          <Card className="flex gap-3 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle size={18} className="shrink-0" />
            <p>
              Compra desnecessária: você gastaria {fmtBRL(r.paidBRL)} só para acumular {fmtInt(r.points)} pontos, um CPM de {fmtCPM(r.cpm)}. {r.cpm > value ? `Isso é mais caro que o valor de uso (${fmtCPM(value)}). Evite.` : 'Mesmo abaixo do valor de uso, só faz sentido se o item tiver utilidade real.'}
            </p>
          </Card>
        )}
        <Card className="p-5 text-sm">
          <p className="font-semibold">{worth ? 'Compra eficiente para acumular' : 'Compra ineficiente para acumular'}</p>
          <p className="num mt-1 text-muted">
            CPM efetivo = custo efetivo ÷ pontos × 1.000 = {fmtBRL(r.effectiveCostBRL)} ÷ {fmtInt(r.points)} × 1.000 = {r.cpm > 0 ? fmtCPM(r.cpm) : 'R$ 0,00'}.
          </p>
        </Card>
      </div>
    </div>
  )
}

function Clubs() {
  const i = useInsights()
  const [months, setMonths] = useState(12)
  return (
    <Card>
      <CardHeader title="Inteligência de clubes" subtitle="Assinar só quando o CPM efetivo ficar claramente abaixo do valor de uso (margem de 10%)" action={<NumberField label="" suffix="meses" value={months} min={1} max={36} onChange={setMonths} id="club-months" />} />
      <Table head={['Clube', 'Mensalidade', 'Pontos entregues', 'Bônus em transferências', 'Benefícios', 'Prazo mín.', 'Cancelamento', 'CPM efetivo', 'Valor de uso', 'Decisão', '']}>
        {i.clubAnalysis.map((c) => {
          const r = clubCpm(c.club.monthlyFeeBRL, c.club.pointsPerMonth, months)
          const worth = r.cpm < c.value * 0.9
          return (
            <tr key={c.club.id} className="num">
              <td className="px-4 py-3 font-medium">{c.club.name}</td>
              <td className="px-4 py-3">{fmtBRL(c.club.monthlyFeeBRL)}</td>
              <td className="px-4 py-3">{fmtInt(r.miles)}</td>
              <td className="px-4 py-3">{c.club.transferBonusPct ? `+${c.club.transferBonusPct}%` : '—'}</td>
              <td className="max-w-[200px] px-4 py-3 text-xs text-muted">{c.club.extraBenefits}</td>
              <td className="px-4 py-3">{c.club.minMonths} meses</td>
              <td className="px-4 py-3 text-xs text-muted">{c.club.cancellationCost}</td>
              <td className="px-4 py-3 font-semibold">{fmtCPM(r.cpm)}</td>
              <td className="px-4 py-3">{fmtCPM(c.value)}</td>
              <td className="px-4 py-3">{worth ? <Badge tone="pos">assinar</Badge> : <Badge tone="neg">não compensa</Badge>}</td>
              <td className="px-4 py-3">
                <DataTag quality="ESTIMADA" provenance={c.club.provenance} />
              </td>
            </tr>
          )
        })}
      </Table>
    </Card>
  )
}
