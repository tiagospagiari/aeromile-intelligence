import { Coins, Gauge, Plane, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { useInsights } from '@/hooks/useInsights'
import { useAppStore } from '@/store/useAppStore'
import { Badge, Card, CardHeader } from '@/components/ui'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { DataTag } from '@/components/dashboard/DataTag'
import { fmtBRL, fmtBRL0, fmtCPM, fmtInt } from '@/utils/currency'
import { monthName } from '@/utils/dates'

/** Indicadores técnicos completos — aparecem só na visão detalhada. */
export function DetailedOverview() {
  const i = useInsights()
  const goal = useAppStore((s) => s.goal)
  const bonus = useAppStore((s) => s.simulation.transferBonusPct)
  const sim = i.isSimulated
  const targetName = useAppStore((s) => s.programs.find((p) => p.id === s.goal.targetProgram)?.name ?? s.goal.targetProgram)
  return (
    <>
      <div>
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Indicadores detalhados</h2>
        <KpiGrid>
          <Kpi icon={<Wallet size={13} />} label="Saldo consolidado" value={fmtInt(i.balance.available)} sub={`${fmtInt(i.balance.transferable)} transferíveis · ${fmtInt(i.balance.blocked)} bloqueados`} quality="REAL" />
          <Kpi icon={<Coins size={13} />} label="Valor estimado da carteira" value={fmtBRL0(i.valueBRL)} sub="Pelo melhor destino confirmado" quality="ESTIMADA" />
          <Kpi icon={<Gauge size={13} />} label="CPM médio ponderado" value={i.weightedCpm > 0 ? fmtCPM(i.weightedCpm) : 'R$ 0,00'} sub={i.totalCost > 0 ? `Custo total ${fmtBRL(i.totalCost)}` : 'Pontos orgânicos (custo não informado)'} quality="REAL" />
          <Kpi icon={<TrendingUp size={13} />} label="Pontos no mês" value={fmtInt(i.pointsThisMonth)} sub="Movimentações registradas" quality="REAL" />
          <Kpi icon={<TrendingUp size={13} />} label={`Projeção para ${monthName(goal.targetMonth)}`} value={fmtInt(i.projectedAtGoal)} sub={`+${fmtInt(i.organicMonthly + i.clubMonthly)}/mês · ${i.monthsToGoal} meses`} quality="PROJETADA" simulated={sim} />
          <Kpi icon={<Sparkles size={13} />} label="Potencial com bônus" value={fmtInt(i.milesWithBonus)} sub={`${targetName} · bônus ${bonus}%`} quality="ESTIMADA" simulated={sim} />
          <Kpi icon={<Plane size={13} />} label="Economia potencial na emissão" value={fmtBRL0(i.issuanceSaving)} sub={`${i.dest.city} vs dinheiro (ref.)`} quality="ESTIMADA" tone={i.issuanceSaving > 0 ? 'pos' : 'neg'} />
          <Kpi icon={<Plane size={13} />} label="Viagens possíveis" value={`${i.tripsPossible} destino(s)`} sub="1 pax ida e volta, econômica" quality="ESTIMADA" simulated={sim} />
        </KpiGrid>
      </div>
      <Card>
        <CardHeader title="Oportunidades disponíveis" subtitle="Somente o que é calculável com dados identificados" />
        <div className="divide-y divide-line">
          {i.opportunities.slice(0, 8).map((o) => (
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
    </>
  )
}
