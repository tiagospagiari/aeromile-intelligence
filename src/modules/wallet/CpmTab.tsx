import { useMemo, useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { Badge, Card, CardHeader, NumberField, Select, Table } from '@/components/ui'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { DataTag } from '@/components/dashboard/DataTag'
import { clubsCatalog } from '@/data/cardsStrategy'
import { clubCpm, cpm, cpmAfter, marginalCpm, purchaseCost } from '@/utils/calculations'
import { fmtBRL, fmtCPM, fmtInt } from '@/utils/currency'

export function CpmTab() {
  const programs = useAppStore((s) => s.programs)
  const ledger = useAppStore((s) => s.ledger)
  const market = useAppStore((s) => s.marketPurchaseCPM)
  const sim = useAppStore((s) => s.simulation)
  const goal = useAppStore((s) => s.goal)
  const i = useInsights()

  const [points, setPoints] = useState(10000)
  const [price, setPrice] = useState(market.livelo ?? 38)
  const [discount, setDiscount] = useState(0)
  const [bonus, setBonus] = useState(0)
  const [fees, setFees] = useState(0)
  const [clubId, setClubId] = useState(clubsCatalog[0].id)
  const [clubMonths, setClubMonths] = useState(12)
  const [opportunityPct, setOpportunityPct] = useState(1)

  const club = clubsCatalog.find((c) => c.id === clubId)!
  const lots = programs.filter((p) => p.balance > 0).map((p) => ({ label: p.name, costBRL: p.acquisitionCostBRL, miles: p.balance }))
  const historical = useMemo(() => {
    const paid = ledger.filter((l) => ['compra', 'clube'].includes(l.type))
    const c = paid.reduce((a, l) => a + l.costBRL, 0)
    const m = paid.reduce((a, l) => a + Math.max(0, l.points), 0)
    return { cost: c, miles: m, cpm: cpm(c, m) }
  }, [ledger])

  const buy = purchaseCost({ points, pricePerThousand: price, discountPct: discount, bonusPct: bonus, feesBRL: fees })
  // Custo de oportunidade: rendimento mensal do dinheiro antecipado até a emissão.
  const oppCost = Math.round(buy.costBRL * (opportunityPct / 100) * i.monthsToGoal * 100) / 100
  const buyWithOpp = cpm(buy.costBRL + oppCost, buy.miles)
  const marginal = marginalCpm(buy.costBRL + oppCost, buy.miles)
  const after = cpmAfter(lots, { label: 'nova compra', costBRL: buy.costBRL + oppCost, miles: buy.miles })
  const clubR = clubCpm(club.monthlyFeeBRL, club.pointsPerMonth, clubMonths)
  const bonusT = sim.transferBonusPct
  const transferCpm = cpm(buy.costBRL + oppCost, Math.floor(buy.miles * (1 + bonusT / 100)))
  const projectedCampaign = cpm(buy.costBRL, Math.floor(buy.miles * 1.8))
  const value = i.targetValue

  const rows = [
    { alt: 'Comprar pontos', cost: buy.costBRL + oppCost, miles: buy.miles, cpm: buyWithOpp, q: 'SIMULADA' as const },
    { alt: `Clube (${club.name}, ${clubMonths} meses)`, cost: clubR.costBRL, miles: clubR.miles, cpm: clubR.cpm, q: 'SIMULADA' as const },
    { alt: `Comprar e transferir com bônus de ${bonusT}%`, cost: buy.costBRL + oppCost, miles: Math.floor(buy.miles * (1 + bonusT / 100)), cpm: transferCpm, q: 'SIMULADA' as const },
    { alt: 'Aguardar campanha (hipótese 80%)', cost: buy.costBRL, miles: Math.floor(buy.miles * 1.8), cpm: projectedCampaign, q: 'PROJETADA' as const },
  ]
  const best = rows.reduce((a, b) => (b.cpm > 0 && b.cpm < a.cpm ? b : a))

  return (
    <div className="space-y-6">
      <KpiGrid>
        <Kpi label="CPM histórico" value={historical.miles > 0 ? fmtCPM(historical.cpm) : '—'} sub={historical.miles > 0 ? `${fmtInt(historical.miles)} pts comprados` : 'Sem compras registradas'} quality="HISTORICA" />
        <Kpi label="CPM médio ponderado da carteira" value={fmtCPM(i.weightedCpm) === '—' ? 'R$ 0,00' : fmtCPM(i.weightedCpm)} sub="Custo total ÷ saldo × 1.000" quality="REAL" />
        <Kpi label="CPM marginal da simulação" value={fmtCPM(marginal)} sub="Inclui custo de oportunidade" quality="SIMULADA" />
        <Kpi label="CPM projetado após compra" value={fmtCPM(after)} sub={`Valor de uso ${fmtCPM(value)}`} quality="PROJETADA" tone={after < value ? 'pos' : 'neg'} />
      </KpiGrid>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Simular aquisição complementar" subtitle="CPM = custo total ÷ milhas × 1.000" action={<DataTag quality="SIMULADA" />} />
          <div className="grid grid-cols-2 gap-3 p-5">
            <NumberField label="Pontos" value={points} step={1000} onChange={setPoints} />
            <NumberField label="Preço por milheiro" suffix="R$" value={price} step={0.5} onChange={setPrice} />
            <NumberField label="Desconto" suffix="%" value={discount} max={90} onChange={setDiscount} />
            <NumberField label="Bônus na compra" suffix="%" value={bonus} max={300} onChange={setBonus} />
            <NumberField label="Taxas" suffix="R$" value={fees} onChange={setFees} />
            <NumberField label="Custo de oportunidade" suffix="%/mês" step={0.1} value={opportunityPct} max={5} onChange={setOpportunityPct} />
            <div>
              <label className="mb-1 block text-xs font-medium text-muted" htmlFor="club-sel">
                Clube
              </label>
              <Select id="club-sel" value={clubId} onChange={(e) => setClubId(e.target.value)}>
                {clubsCatalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <NumberField label="Meses de clube" value={clubMonths} min={1} max={36} onChange={setClubMonths} />
            <p className="num col-span-2 text-xs text-muted">
              Custo de oportunidade: {fmtBRL(oppCost)} ({opportunityPct}%/mês × {i.monthsToGoal} meses até {goal.targetMonth}/{goal.targetYear}). Evita tratar dinheiro antecipado como gratuito.
            </p>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Comparativo de alternativas" subtitle={`Valor de uso de referência: ${fmtCPM(value)} por milheiro (premissa ESTIMADA)`} />
          <Table head={['Alternativa', 'Custo', 'Milhas geradas', 'CPM', 'Leitura', '']}>
            {rows.map((r) => (
              <tr key={r.alt} className="num">
                <td className="px-4 py-3 font-medium">
                  {r.alt} {r === best && <Badge tone="pos">menor CPM</Badge>}
                </td>
                <td className="px-4 py-3">{fmtBRL(r.cost)}</td>
                <td className="px-4 py-3">{fmtInt(r.miles)}</td>
                <td className="px-4 py-3 font-semibold">{fmtCPM(r.cpm)}</td>
                <td className="px-4 py-3 text-xs">{r.cpm < value ? <span className="text-pos">abaixo do valor de uso</span> : <span className="text-neg">acima do valor de uso — evitar</span>}</td>
                <td className="px-4 py-3">
                  <DataTag quality={r.q} />
                </td>
              </tr>
            ))}
          </Table>
          <p className="border-t border-line px-5 py-3 text-xs text-muted">
            "Aguardar campanha" usa a hipótese de 80% de bônus, inspirada em campanhas históricas (ex.: Livelo → Smiles até 80% em 2026). Não é uma campanha ativa.
          </p>
        </Card>
      </div>
    </div>
  )
}
