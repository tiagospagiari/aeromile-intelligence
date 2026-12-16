import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { TransferRoute } from '@/types'
import { useAppStore, newId } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { loyaltyService } from '@/services/loyaltyService'
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Input, Label, NumberField, PageHeader, Select, Table } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { GraphLegend, TransferGraph } from './TransferGraph'
import { BONUS_SCENARIOS } from '@/data/simulatedCampaigns'
import { transferWithBonus } from '@/utils/calculations'
import { cpm } from '@/utils/calculations'
import { fmtBRL, fmtCPM, fmtInt } from '@/utils/currency'
import { daysUntil, fmtDate, toISODate } from '@/utils/dates'
import { isUsableRoute } from '@/engine/valuation'

export function TransfersPage() {
  const { data: routes = [], isLoading } = useQuery({ queryKey: ['routes'], queryFn: loyaltyService.getRoutes })
  const { data: history = [] } = useQuery({ queryKey: ['campaign-history'], queryFn: loyaltyService.getCampaignHistory })
  const programs = useAppStore((s) => s.programs)
  const valuations = useAppStore((s) => s.valuations)
  const campaigns = useAppStore((s) => s.activeCampaigns)
  const upsertCampaign = useAppStore((s) => s.upsertCampaign)
  const deleteCampaign = useAppStore((s) => s.deleteCampaign)
  const sim = useAppStore((s) => s.simulation)
  const i = useInsights()

  const transferRoutes = routes.filter((r) => r.to !== 'emissao' && !r.from.startsWith('bk-'))
  const [selected, setSelected] = useState<TransferRoute | null>(null)
  const [routeId, setRouteId] = useState('esfera->latampass')
  const route = routes.find((r) => r.id === routeId) ?? transferRoutes[0]
  const fromBal = programs.find((p) => p.id === route?.from)?.balance ?? 0
  const [points, setPoints] = useState(30000)
  const [promo, setPromo] = useState(sim.transferBonusPct)
  const [club, setClub] = useState(0)
  const [cap, setCap] = useState(0)
  const [fees, setFees] = useState(0)
  const [costPerThousand, setCostPerThousand] = useState(0)
  const [campOpen, setCampOpen] = useState(false)
  const [camp, setCamp] = useState({ from: 'esfera', to: 'latampass', bonusPct: 80, capMiles: 0, validUntil: toISODate(new Date(Date.now() + 7 * 864e5)), sourceUrl: '', note: '' })

  const balances = useMemo(() => Object.fromEntries(programs.map((p) => [p.id, p.balance])), [programs])
  const name = (id: string) => programs.find((p) => p.id === id)?.name ?? id
  const value = valuations[route?.to ?? ''] ?? 0

  const calc = (pct: number) => {
    const t = transferWithBonus({ points, ratio: route?.ratio ?? 1, promoBonusPct: pct, clubBonusPct: club, bonusCapMiles: cap || undefined, feesBRL: fees })
    const cost = (t.pointsDebited / 1000) * costPerThousand + fees
    return { ...t, cost, cpm: cpm(cost, t.totalMiles), economy: (t.bonusMiles / 1000) * value }
  }
  const main = calc(promo)

  if (isLoading) return <p className="text-sm text-muted">Carregando regras de transferência…</p>

  return (
    <>
      <PageHeader eyebrow="Meus pontos" title="Transferências" description="Veja para quais companhias aéreas cada banco transfere, quantas milhas você recebe e calcule o efeito de um bônus. Rotas não confirmadas ficam fora das contas." actions={<Button variant="primary" onClick={() => setCampOpen(true)}><Plus size={14} /> Cadastrar campanha ativa</Button>} />

      <Card>
        <CardHeader title="Grafo de transferência" subtitle="Clique em uma conexão para ver regras e simular" action={<GraphLegend />} />
        <div className="p-4">
          <TransferGraph routes={routes} selected={selected?.id} balances={balances} onSelect={(r) => setSelected(r)} />
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Calculadora de transferência bonificada" subtitle="Bônus = % sobre a base, limitado ao teto; clube soma sem compor" />
          <div className="grid grid-cols-2 gap-3 p-5">
            <div className="col-span-2">
              <Label htmlFor="tr-route">Origem → destino</Label>
              <Select
                id="tr-route"
                value={routeId}
                onChange={(e) => {
                  setRouteId(e.target.value)
                  const r = routes.find((x) => x.id === e.target.value)
                  setPoints(programs.find((p) => p.id === r?.from)?.balance || 10000)
                }}
              >
                {transferRoutes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {name(r.from)} → {name(r.to)} ({String(r.ratio).replace('.', ',')}:1){!isUsableRoute(r) ? ' — não confirmada' : ''}
                  </option>
                ))}
              </Select>
            </div>
            <NumberField label="Pontos transferidos" value={points} step={1000} onChange={setPoints} hint={`saldo ${fmtInt(fromBal)}`} />
            <NumberField label="Bônus promocional" suffix="%" value={promo} max={300} onChange={setPromo} />
            <NumberField label="Bônus adicional de clube" suffix="%" value={club} max={100} onChange={setClub} />
            <NumberField label="Teto de bônus (milhas)" value={cap} step={1000} onChange={setCap} hint="0 = sem teto" />
            <NumberField label="Taxas" suffix="R$" value={fees} onChange={setFees} />
            <NumberField label="Custo dos pontos de origem" suffix="R$/mil" value={costPerThousand} step={0.5} onChange={setCostPerThousand} hint="0 = orgânicos" />
            <div className="col-span-2 rounded-lg bg-slate-50 p-3 text-xs">
              <div className="flex items-center gap-1.5">
                <DataTag quality={route?.provenance.quality ?? 'ESTIMADA'} provenance={route?.provenance} />
                <span className="text-muted">Prazo: {route?.creditDays}</span>
              </div>
              {route?.minPoints && points < route.minPoints && <p className="mt-1.5 font-medium text-neg">Abaixo do mínimo de {fmtInt(route.minPoints)} pontos para esta rota.</p>}
              {fromBal < points && <p className="mt-1.5 font-medium text-amber">Quantidade maior que o saldo atual ({fmtInt(fromBal)}).</p>}
              {route && !isUsableRoute(route) && <p className="mt-1.5 font-medium text-amber">Rota não confirmada — resultado apenas ilustrativo.</p>}
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title={`Resultado: ${name(route?.from ?? '')} → ${name(route?.to ?? '')}`} subtitle={`Valor de uso de ${name(route?.to ?? '')}: ${fmtCPM(value)} (premissa)`} action={<DataTag quality={promo > 0 ? 'SIMULADA' : 'ESTIMADA'} />} />
          <div className="num grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            {[
              ['Pontos debitados', fmtInt(main.pointsDebited)],
              ['Milhas base', fmtInt(main.baseMiles)],
              ['Milhas bônus', `${fmtInt(main.bonusMiles)}${main.capReached ? ' (teto)' : ''}`],
              ['Total recebido', fmtInt(main.totalMiles)],
              ['CPM resultante', main.cpm > 0 ? fmtCPM(main.cpm) : 'R$ 0,00 (orgânico)'],
              ['Economia estimada', fmtBRL(main.economy)],
              ['Paridade efetiva', `${main.effectiveRatio.toFixed(2).replace('.', ',')}:1`],
              ['Prazo estimado', route?.creditDays?.startsWith('Não') ? 'Não informado' : route?.creditDays ?? '—'],
            ].map(([k, v]) => (
              <div key={k} className="bg-white px-4 py-3">
                <div className="text-xs text-muted">{k}</div>
                <div className="mt-0.5 font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <div className="border-t border-line">
            <Table head={['Cenário de bônus', 'Milhas bônus', 'Total recebido', 'CPM', 'Ganho vs 0%']}>
              {BONUS_SCENARIOS.map((b) => {
                const r = calc(b)
                return (
                  <tr key={b} className={`num ${b === promo ? 'bg-blue-50/50' : ''}`}>
                    <td className="px-4 py-2.5 font-medium">{b}%</td>
                    <td className="px-4 py-2.5">{fmtInt(r.bonusMiles)}</td>
                    <td className="px-4 py-2.5 font-semibold">{fmtInt(r.totalMiles)}</td>
                    <td className="px-4 py-2.5">{r.cpm > 0 ? fmtCPM(r.cpm) : '—'}</td>
                    <td className="px-4 py-2.5 text-pos">{fmtBRL(r.economy)}</td>
                  </tr>
                )
              })}
            </Table>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Campanhas ativas cadastradas" subtitle="O app não busca nem inventa bônus. Cadastre campanhas reais que você encontrar." />
          {campaigns.length === 0 ? (
            <EmptyState icon={<Plus size={18} />} title="Nenhuma campanha ativa" body="Enquanto nada for cadastrado, as recomendações tratam bônus como hipótese." action={<Button size="sm" onClick={() => setCampOpen(true)}>Cadastrar</Button>} />
          ) : (
            <Table head={['Rota', 'Bônus', 'Teto', 'Validade', '']}>
              {campaigns.map((c) => (
                <tr key={c.id} className="num">
                  <td className="px-4 py-2.5">
                    {name(c.from)} → {name(c.to)} <DataTag quality="REAL" />
                  </td>
                  <td className="px-4 py-2.5 font-semibold">{c.bonusPct}%</td>
                  <td className="px-4 py-2.5">{c.capMiles ? fmtInt(c.capMiles) : '—'}</td>
                  <td className="px-4 py-2.5">{daysUntil(c.validUntil) >= 0 ? fmtDate(c.validUntil) : <Badge tone="neg">encerrada</Badge>}</td>
                  <td className="px-4 py-2.5">
                    <Button size="icon" variant="ghost" onClick={() => deleteCampaign(c.id)} aria-label="Remover campanha">
                      <Trash2 size={13} />
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="Histórico de campanhas (referência)" subtitle="Campanhas encerradas com fonte — usadas só como contexto para hipóteses" />
          <div className="divide-y divide-line">
            {history.map((h) => (
              <div key={h.id} className="px-5 py-3 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium">
                    {name(h.from)} → {name(h.to)}
                  </span>
                  <DataTag quality={h.quality} provenance={{ quality: h.quality, source: h.source, sourceUrl: h.sourceUrl, referenceDate: '2026-12-16', confidence: 'media' }} />
                </div>
                <p className="text-xs text-muted">
                  {h.note} Período: {h.period}.
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Dialog open={!!selected} onClose={() => setSelected(null)} title={selected ? `${name(selected.from)} → ${selected.to === 'emissao' ? 'Emissão' : name(selected.to)}` : ''} wide>
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={selected.kind === 'direta' ? 'navy' : selected.kind === 'parceiro' ? 'info' : selected.kind === 'condicionada' ? 'warn' : 'neutral'}>{selected.kind.replace('_', ' ')}</Badge>
              <DataTag quality={selected.provenance.quality} provenance={selected.provenance} />
            </div>
            <dl className="num grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['Paridade', `${String(selected.ratio).replace('.', ',')}:1`],
                ['Bônus atual', campaigns.find((c) => c.from === selected.from && c.to === selected.to && daysUntil(c.validUntil) >= 0)?.bonusPct.toString().concat('% (cadastrada)') ?? 'Nenhuma campanha cadastrada'],
                ['Limite de bônus', selected.typicalBonusCapMiles ? fmtInt(selected.typicalBonusCapMiles) : 'Definido por campanha'],
                ['Mínimo', selected.minPoints ? fmtInt(selected.minPoints) : 'Não informado'],
                ['Elegibilidade', selected.eligibility],
                ['Prazo de crédito', selected.creditDays ?? '—'],
                ['Validade dos pontos', programs.find((p) => p.id === selected.to)?.expiresAt ?? 'Ver regulamento do programa de destino'],
                ['Taxas', selected.fees],
                ['Restrições', selected.restrictions],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {selected.to !== 'emissao' && !selected.from.startsWith('bk-') && (
              <div className="rounded-lg border border-line">
                <Table head={['Bônus', 'Com seu saldo', 'Milhas recebidas', 'Valor est.']}>
                  {BONUS_SCENARIOS.map((b) => {
                    const bal = programs.find((p) => p.id === selected.from)?.balance ?? 0
                    const t = transferWithBonus({ points: bal, ratio: selected.ratio, promoBonusPct: b, clubBonusPct: 0, feesBRL: 0 })
                    return (
                      <tr key={b} className="num">
                        <td className="px-4 py-2">{b}%</td>
                        <td className="px-4 py-2">{fmtInt(bal)}</td>
                        <td className="px-4 py-2 font-semibold">{isUsableRoute(selected) ? fmtInt(t.totalMiles) : '—'}</td>
                        <td className="px-4 py-2">{isUsableRoute(selected) ? fmtBRL((t.totalMiles / 1000) * (valuations[selected.to] ?? 0)) : 'rota não confirmada'}</td>
                      </tr>
                    )
                  })}
                </Table>
              </div>
            )}
            <div className="flex justify-end gap-2">
              {selected.to !== 'emissao' && !selected.from.startsWith('bk-') && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setRouteId(selected.id)
                    setPoints(programs.find((p) => p.id === selected.from)?.balance || 10000)
                    setSelected(null)
                  }}
                >
                  Usar na calculadora
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={campOpen} onClose={() => setCampOpen(false)} title="Cadastrar campanha ativa">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="cp-from">Origem</Label>
            <Select id="cp-from" value={camp.from} onChange={(e) => setCamp({ ...camp, from: e.target.value })}>
              {programs.filter((p) => p.category !== 'aerea').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="compra">Compra de pontos (campanha de venda)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="cp-to">Destino</Label>
            <Select id="cp-to" value={camp.to} onChange={(e) => setCamp({ ...camp, to: e.target.value })}>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Bônus" suffix="%" value={camp.bonusPct} max={300} onChange={(v) => setCamp({ ...camp, bonusPct: v })} />
          <NumberField label="Teto de bônus (milhas)" value={camp.capMiles} step={1000} onChange={(v) => setCamp({ ...camp, capMiles: v })} hint="0 = sem teto" />
          <div>
            <Label htmlFor="cp-until">Válida até</Label>
            <Input id="cp-until" type="date" value={camp.validUntil} onChange={(e) => setCamp({ ...camp, validUntil: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="cp-src">Link da fonte</Label>
            <Input id="cp-src" placeholder="https://" value={camp.sourceUrl} onChange={(e) => setCamp({ ...camp, sourceUrl: e.target.value })} />
          </div>
          <p className="col-span-2 text-xs text-muted">Cadastre somente campanhas que você confirmou no site oficial. Elas passam a valer como dado REAL nas recomendações.</p>
          <div className="col-span-2 flex justify-end gap-2">
            <Button onClick={() => setCampOpen(false)}>Cancelar</Button>
            <Button
              variant="primary"
              disabled={camp.from === camp.to || daysUntil(camp.validUntil) < 0}
              onClick={() => {
                upsertCampaign({ id: newId(), ...camp, capMiles: camp.capMiles || undefined, sourceUrl: camp.sourceUrl || undefined })
                setCampOpen(false)
              }}
            >
              Salvar campanha
            </Button>
          </div>
        </div>
      </Dialog>
      <p className="mt-4 text-xs text-muted">
        Potencial atual da carteira para a meta: {fmtInt(i.milesWithBonus)} milhas com bônus de {sim.transferBonusPct}% (simulador).
      </p>
    </>
  )
}
