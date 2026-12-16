import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { cardsService } from '@/services/cardsService'
import { Badge, Card, CardHeader, Label, NumberField, PageHeader, Select, Table, Tabs } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { netAnnualFee, pointsPerMonth, upgradeAnalysis } from '@/utils/calculations'
import { fmtBRL, fmtBRL0, fmtDec, fmtInt } from '@/utils/currency'
import { ProfileForm } from './ProfileForm'

type Tab = 'comparador' | 'upgrade' | 'perfil'

export function CardsPage() {
  const [tab, setTab] = useState<Tab>('comparador')
  return (
    <>
      <PageHeader eyebrow="Ganhar mais pontos" title="Cartões" description="Compare quantos pontos cada cartão te daria com o seu gasto. Só vale pagar anuidade se os pontos extras cobrirem o custo." />
      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'comparador', label: 'Comparador' },
            { value: 'upgrade', label: 'Simulador de upgrade' },
            { value: 'perfil', label: 'Perfil financeiro' },
          ]}
        />
      </div>
      {tab === 'comparador' && <Comparator />}
      {tab === 'upgrade' && <UpgradeSimulator />}
      {tab === 'perfil' && <ProfileForm />}
    </>
  )
}

function Comparator() {
  const { data: cards = [], isLoading } = useQuery({ queryKey: ['cards'], queryFn: cardsService.getCards })
  const sim = useAppStore((s) => s.simulation)
  const profile = useAppStore((s) => s.profile)
  const programs = useAppStore((s) => s.programs)
  const i = useInsights()
  const [tier, setTier] = useState('todas')
  const tiers = [...new Set(cards.map((c) => c.tier))]
  const list = cards.filter((c) => tier === 'todas' || c.tier === tier)
  const pName = (id: string) => programs.find((p) => p.id === id)?.name ?? id
  if (isLoading) return <p className="text-sm text-muted">Carregando catálogo…</p>
  return (
    <Card>
      <CardHeader
        title="Base de cartões brasileiros"
        subtitle={`Pontos e valor calculados com gasto de ${fmtBRL0(sim.monthlySpendBRL)}/mês e dólar R$ ${fmtDec(sim.usdRate)}. Condições são ESTIMATIVAS com data e fonte — confirme no emissor.`}
        action={
          <Select value={tier} onChange={(e) => setTier(e.target.value)} className="w-40" aria-label="Filtrar categoria">
            <option value="todas">Todas as categorias</option>
            {tiers.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        }
      />
      <Table head={['Cartão', 'Categoria', 'Pts/US$', 'Pontos/ano', 'Valor pts/ano', 'Anuidade', 'Isenção', 'Salas VIP', 'Seguros', 'Transferível', 'Validade', 'Fonte']}>
        {list.map((c) => {
          const annual = pointsPerMonth(sim.monthlySpendBRL, sim.usdRate, c.pointsPerUSD) * 12
          const val = (annual * i.programValue(c.program)) / 1000
          return (
            <tr key={c.id} className="num">
              <td className="px-4 py-3">
                <div className="font-medium">
                  {c.name} {c.id === profile.currentCardId && <Badge tone="navy">atual</Badge>}
                </div>
                <div className="text-xs text-muted">
                  {c.issuer} · {pName(c.program)}
                </div>
              </td>
              <td className="px-4 py-3 text-xs">{c.tier}</td>
              <td className="px-4 py-3 font-semibold">{fmtDec(c.pointsPerUSD)}</td>
              <td className="px-4 py-3">{fmtInt(annual)}</td>
              <td className="px-4 py-3">{fmtBRL0(val)}</td>
              <td className="px-4 py-3">{fmtBRL0(c.annualFeeBRL)}</td>
              <td className="max-w-[160px] px-4 py-3 text-xs text-muted">{c.waiverPolicy}</td>
              <td className="max-w-[140px] px-4 py-3 text-xs">{c.vipLounges}</td>
              <td className="max-w-[140px] px-4 py-3 text-xs">{c.insurance}</td>
              <td className="px-4 py-3">{c.pointsTransferable ? <Badge tone="pos">sim</Badge> : <Badge>não</Badge>}</td>
              <td className="px-4 py-3 text-xs">{c.pointsValidity}</td>
              <td className="px-4 py-3">
                <DataTag quality={c.provenance.quality} provenance={c.provenance} />
              </td>
            </tr>
          )
        })}
      </Table>
    </Card>
  )
}

function UpgradeSimulator() {
  const { data: cards = [] } = useQuery({ queryKey: ['cards'], queryFn: cardsService.getCards })
  const sim = useAppStore((s) => s.simulation)
  const profile = useAppStore((s) => s.profile)
  const setProfile = useAppStore((s) => s.setProfile)
  const i = useInsights()
  const current = cards.find((c) => c.id === profile.currentCardId) ?? cards[0]
  const [targetId, setTargetId] = useState('santander-unique')
  const target = cards.find((c) => c.id === targetId) ?? cards[1]
  const [curWaiver, setCurWaiver] = useState(0)
  const [newWaiver, setNewWaiver] = useState(0)
  const [pointValue, setPointValue] = useState<number | null>(null)
  const pv = pointValue ?? (target ? Math.round(i.programValue(target.program) * 100) / 100 : 20)

  const used = useMemo(() => (target ? target.benefitValues.filter((b) => profile.usedBenefitIds.includes(b.id)) : []), [target, profile.usedBenefitIds])
  const usedTotal = used.reduce((a, b) => a + b.annualValueBRL, 0)
  if (!current || !target) return null
  const a = upgradeAnalysis({
    monthlySpendBRL: sim.monthlySpendBRL,
    usdRate: sim.usdRate,
    currentPointsPerUSD: current.pointsPerUSD,
    newPointsPerUSD: target.pointsPerUSD,
    currentNetFeeBRL: netAnnualFee(current.annualFeeBRL, curWaiver),
    newNetFeeBRL: netAnnualFee(target.annualFeeBRL, newWaiver),
    pointValueBRL: pv / 1000,
    usedBenefitsBRL: usedTotal,
  })
  const verdict = { recomendado: { label: 'Upgrade recomendado', tone: 'pos' as const }, condicional: { label: 'Upgrade condicional', tone: 'warn' as const }, permanecer: { label: 'Permanecer no cartão atual', tone: 'neg' as const } }[a.verdict]

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card>
        <CardHeader title="Parâmetros" subtitle="Gasto e dólar vêm do simulador global" />
        <div className="grid grid-cols-2 gap-3 p-5">
          <div className="col-span-2">
            <Label htmlFor="up-cur">Cartão atual</Label>
            <Select id="up-cur" value={profile.currentCardId} onChange={(e) => setProfile({ currentCardId: e.target.value })}>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({fmtDec(c.pointsPerUSD)} pts/US$)
                </option>
              ))}
            </Select>
          </div>
          <div className="col-span-2">
            <Label htmlFor="up-new">Cartão candidato</Label>
            <Select id="up-new" value={targetId} onChange={(e) => { setTargetId(e.target.value); setPointValue(null) }}>
              {cards.filter((c) => c.id !== current.id).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({fmtDec(c.pointsPerUSD)} pts/US$)
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Isenção no atual" suffix="R$/ano" value={curWaiver} onChange={setCurWaiver} />
          <NumberField label="Isenção no candidato" suffix="R$/ano" value={newWaiver} onChange={setNewWaiver} />
          <NumberField label="Valor do milheiro" suffix="R$" step={0.5} value={pv} onChange={setPointValue} hint="premissa" />
          <div className="col-span-2">
            <Label>Benefícios que você realmente usaria</Label>
            <div className="space-y-1.5">
              {target.benefitValues.length === 0 && <p className="text-xs text-muted">Este cartão não tem benefícios mapeados.</p>}
              {target.benefitValues.map((b) => (
                <label key={b.id} className="num flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-navy"
                      checked={profile.usedBenefitIds.includes(b.id)}
                      onChange={(e) => setProfile({ usedBenefitIds: e.target.checked ? [...profile.usedBenefitIds, b.id] : profile.usedBenefitIds.filter((x) => x !== b.id) })}
                    />
                    {b.label}
                  </span>
                  <span className="text-xs text-muted">{fmtBRL0(b.annualValueBRL)}/ano</span>
                </label>
              ))}
              <p className="text-[11px] text-muted">Benefícios não marcados valem R$ 0 no cálculo.</p>
            </div>
          </div>
        </div>
      </Card>
      <div className="space-y-6 xl:col-span-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={verdict.tone} className="text-sm">
              {verdict.label}
            </Badge>
            <DataTag quality={sim.monthlySpendBRL !== profile.monthlySpendBRL || sim.usdRate !== profile.usdRate ? 'SIMULADA' : 'ESTIMADA'} />
          </div>
          <p className="num mt-2 text-sm text-muted">
            {current.name} → {target.name}: benefício líquido de {fmtBRL(a.netBenefit)}/ano. Break-even em {Number.isFinite(a.breakEvenMonthlySpend) ? fmtBRL0(a.breakEvenMonthlySpend) : '—'}/mês de gasto; seu gasto: {fmtBRL0(sim.monthlySpendBRL)}.
          </p>
        </Card>
        <KpiGrid>
          <Kpi label="Pontos adicionais/mês" value={fmtInt(a.extraMonthly)} sub={`${fmtInt(a.curMonthly)} → ${fmtInt(a.newMonthly)}`} quality="ESTIMADA" />
          <Kpi label="Pontos adicionais/ano" value={fmtInt(a.extraAnnual)} sub={fmtBRL0(a.extraPointsValue)} quality="ESTIMADA" />
          <Kpi label="Custo anual adicional" value={fmtBRL0(a.extraFee)} sub="Anuidade líquida candidato − atual" quality="ESTIMADA" />
          <Kpi label="Anuidade líquida" value={fmtBRL0(netAnnualFee(target.annualFeeBRL, newWaiver))} sub={`Cheia ${fmtBRL0(target.annualFeeBRL)}`} quality="ESTIMADA" />
          <Kpi label="Benefícios utilizados" value={fmtBRL0(usedTotal)} sub={`${used.length} marcado(s)`} quality="REAL" />
          <Kpi label="Economia estimada" value={fmtBRL0(a.netBenefit)} tone={a.netBenefit >= 0 ? 'pos' : 'neg'} quality="ESTIMADA" />
          <Kpi label="Prazo de retorno" value={Number.isFinite(a.paybackMonths) ? `${fmtDec(a.paybackMonths)} meses` : 'não retorna'} quality="ESTIMADA" />
          <Kpi label="Break-even (gasto/mês)" value={Number.isFinite(a.breakEvenMonthlySpend) ? fmtBRL0(a.breakEvenMonthlySpend) : '—'} quality="ESTIMADA" />
        </KpiGrid>
        <Card>
          <CardHeader title="Fórmulas aplicadas" />
          <div className="num space-y-1 px-5 py-4 text-xs text-muted">
            <p>Pontos mensais = gasto ÷ dólar × pts/US$ = {fmtBRL0(sim.monthlySpendBRL)} ÷ {fmtDec(sim.usdRate)} × {fmtDec(target.pointsPerUSD)} = {fmtInt(a.newMonthly)}</p>
            <p>Benefício líquido = valor dos pontos adicionais ({fmtBRL(a.extraPointsValue)}) + benefícios usados ({fmtBRL(usedTotal)}) − anuidade adicional ({fmtBRL(a.extraFee)}) = {fmtBRL(a.netBenefit)}</p>
            <p>Break-even = (custo incremental − benefícios usados) ÷ (Δ pts por R$ × valor do ponto) ÷ 12</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
