import { AlertTriangle, ArrowRight, Coins, Gauge, Plane, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { addMonths } from 'date-fns'
import { useInsights } from '@/hooks/useInsights'
import { useAppStore } from '@/store/useAppStore'
import { Badge, Card, CardHeader, PageHeader, Progress } from '@/components/ui'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { DataTag } from '@/components/dashboard/DataTag'
import { RecommendationCard } from '@/components/cards/RecommendationCard'
import { AXIS, GRID, SERIES } from '@/components/charts/theme'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { fmtBRL, fmtBRL0, fmtCPM, fmtInt, fmtPct } from '@/utils/currency'
import { fmtMonth, monthName } from '@/utils/dates'

export function OverviewPage() {
  const i = useInsights()
  const goal = useAppStore((s) => s.goal)
  const profile = useAppStore((s) => s.profile)
  const sim = i.isSimulated
  const top = i.recommendations[0]
  const targetName = useAppStore((s) => s.programs.find((p) => p.id === s.goal.targetProgram)?.name ?? s.goal.targetProgram)
  const projData = i.projectionSeries.slice(0, Math.max(i.monthsToGoal, 1)).map((v, idx) => ({ m: fmtMonth(addMonths(new Date(), idx + 1)), pontos: v }))

  return (
    <>
      <PageHeader
        title={`Olá, ${profile.name}`}
        description={`Centro de decisões para a meta ${fmtInt(goal.targetMiles)} milhas ${targetName} até ${monthName(goal.targetMonth)}/${goal.targetYear}. Toda recomendação mostra decisão, impacto em R$ e por que supera as alternativas.`}
      />

      <KpiGrid>
        <Kpi icon={<Wallet size={13} />} label="Saldo consolidado" value={fmtInt(i.balance.available)} sub={`${fmtInt(i.balance.transferable)} transferíveis · ${fmtInt(i.balance.blocked)} bloqueados`} quality="REAL" />
        <Kpi icon={<Coins size={13} />} label="Valor estimado da carteira" value={fmtBRL0(i.valueBRL)} sub="Pelo melhor destino confirmado" quality="ESTIMADA" />
        <Kpi icon={<Gauge size={13} />} label="CPM médio ponderado" value={i.weightedCpm > 0 ? fmtCPM(i.weightedCpm) : 'R$ 0,00'} sub={i.totalCost > 0 ? `Custo total ${fmtBRL(i.totalCost)}` : 'Pontos orgânicos (custo não informado)'} quality="REAL" />
        <Kpi icon={<TrendingUp size={13} />} label="Pontos no mês" value={fmtInt(i.pointsThisMonth)} sub="Movimentações registradas" quality="REAL" />
        <Kpi icon={<TrendingUp size={13} />} label={`Projeção para ${monthName(goal.targetMonth)}`} value={fmtInt(i.projectedAtGoal)} sub={`+${fmtInt(i.organicMonthly + i.clubMonthly)}/mês · ${i.monthsToGoal} meses`} quality="PROJETADA" simulated={sim} />
        <Kpi icon={<Sparkles size={13} />} label="Potencial com bônus" value={fmtInt(i.milesWithBonus)} sub={`${targetName} · bônus ${useAppStore.getState().simulation.transferBonusPct}%`} quality="ESTIMADA" simulated={sim} />
        <Kpi icon={<Plane size={13} />} label="Economia potencial na emissão" value={fmtBRL0(i.issuanceSaving)} sub={`${i.dest.city} vs dinheiro (ref.)`} quality="ESTIMADA" tone={i.issuanceSaving > 0 ? 'pos' : 'neg'} />
        <Kpi icon={<Plane size={13} />} label="Viagens possíveis" value={`${i.tripsPossible} destino(s)`} sub="1 pax ida e volta, econômica" quality="ESTIMADA" simulated={sim} />
      </KpiGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            icon={<Sparkles size={16} />}
            title="Próxima melhor decisão"
            subtitle="Next Best Action — ranqueada por um modelo explicável com pesos configuráveis"
            action={
              <Link to="/estrategias" className="inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">
                Todas <ArrowRight size={12} />
              </Link>
            }
          />
          {top && <RecommendationCard r={top} rank={1} defaultOpen />}
          <div className="divide-y divide-line border-t border-line">
            {i.recommendations.slice(1, 3).map((r, idx) => (
              <RecommendationCard key={r.id} r={r} rank={idx + 2} />
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Progresso até a emissão" subtitle={`${i.dest.city} · ${fmtInt(goal.targetMiles)} milhas ${targetName}`} action={<DataTag quality="ESTIMADA" />} />
            <div className="space-y-3 px-5 py-4">
              <div className="num flex items-end justify-between">
                <span className="text-2xl font-semibold">{Math.round(i.goalGap.coveragePct)}%</span>
                <span className="text-xs text-muted">
                  {fmtInt(i.milesWithBonus)} / {fmtInt(goal.targetMiles)}
                </span>
              </div>
              <Progress value={i.goalGap.coveragePct} tone={i.goalGap.reachable ? 'pos' : 'info'} />
              <p className="num text-xs text-muted">
                {i.goalGap.reachable ? `Meta coberta, sobram ${fmtInt(i.goalGap.surplus)} milhas.` : `Déficit de ${fmtInt(i.goalGap.deficit)} milhas.`} Sem bônus: {fmtInt(i.milesNoBonus)} milhas.
              </p>
              <div className="space-y-1.5 border-t border-line pt-3 text-xs">
                {i.plan.map((l) => (
                  <div key={l.from} className="num flex items-center justify-between gap-2">
                    <span className="text-muted">{l.fromName}</span>
                    {l.eligible ? <span className="font-medium">{fmtInt(l.totalMiles)} milhas</span> : <Badge tone="warn">{l.reason}</Badge>}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Saúde da carteira" subtitle="Distribuição, concentração e validade" />
            <div className="space-y-3 px-5 py-4">
              {i.distribution.map((d, idx) => (
                <div key={d.id}>
                  <div className="num mb-1 flex justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium">
                      <span className="h-2 w-2 rounded-full" style={{ background: SERIES[idx % SERIES.length] }} />
                      {d.name}
                    </span>
                    <span className="text-muted">
                      {fmtInt(d.balance)} · {fmtPct(d.pct, 1)} · {fmtBRL0(d.value)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${d.pct}%`, background: SERIES[idx % SERIES.length] }} />
                  </div>
                </div>
              ))}
              {i.distribution.length === 0 && <p className="text-xs text-muted">Nenhum saldo cadastrado.</p>}
              {i.concentration > 70 && (
                <p className="flex gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                  <AlertTriangle size={14} className="mt-px shrink-0" />
                  {fmtPct(i.concentration, 1)} do saldo está em um único programa. Isso é normal para pontos bancários, mas aumenta a exposição a mudanças de regra.
                </p>
              )}
              {i.missingExpiry.length > 0 && (
                <p className="flex gap-1.5 rounded-lg bg-slate-50 p-2 text-xs text-muted">
                  <AlertTriangle size={14} className="mt-px shrink-0" />
                  Validade não informada: {i.missingExpiry.join(', ')}.{' '}
                  <Link to="/carteira" className="text-info underline">
                    Informar
                  </Link>
                </p>
              )}
              {i.expiring.slice(0, 3).map((e) => (
                <p key={e.id} className="num text-xs">
                  <Badge tone={e.days <= 90 ? 'neg' : 'neutral'}>{e.days} dias</Badge> {e.name}: {fmtInt(e.amount)} pts
                </p>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Projeção de pontos transferíveis" subtitle="Saldo transferível + acúmulo orgânico do cartão + clubes ativos" action={<DataTag quality={sim ? 'SIMULADA' : 'PROJETADA'} />} />
          <div className="h-64 px-2 py-4">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
              <BarChart data={projData} margin={{ left: 8, right: 16 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="m" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={40} />
                <Tooltip cursor={{ fill: '#F1F5F9' }} content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} pts`} />} />
                <Bar dataKey="pontos" name="Pontos projetados" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Oportunidades disponíveis" subtitle="Somente o que é calculável com dados identificados" />
          <div className="divide-y divide-line">
            {i.opportunities.slice(0, 7).map((o) => (
              <div key={o.id} className="flex items-start justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Badge>{o.kind}</Badge>
                    <DataTag quality={o.quality} />
                  </div>
                  <p className="mt-1 text-sm font-medium">{o.title}</p>
                  <p className="num text-xs text-muted">{o.detail}</p>
                </div>
                {o.valueBRL !== 0 && <span className={`num shrink-0 text-sm font-semibold ${o.valueBRL > 0 ? 'text-pos' : 'text-neg'}`}>{fmtBRL0(o.valueBRL)}</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
