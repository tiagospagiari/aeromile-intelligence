import { MapPin, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Destination } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { destinationsCatalog, ORIGIN, REGIONS } from '@/data/destinations'
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Label, NumberField, PageHeader, Progress, Select, Switch, Table } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { LatamMap } from '@/components/maps/LatamMap'
import { DestinationArt } from './DestinationArt'
import { travelValueScore } from '@/utils/scoring'
import { issuanceGap } from '@/utils/calculations'
import { fmtBRL0, fmtCPM, fmtInt } from '@/utils/currency'

export function DestinationsPage() {
  const i = useInsights()
  const programs = useAppStore((s) => s.programs)
  const valuations = useAppStore((s) => s.valuations)
  const setGoal = useAppStore((s) => s.setGoal)
  const setSearch = useAppStore((s) => s.setFlightSearch)
  const market = useAppStore((s) => s.marketPurchaseCPM)
  const [region, setRegion] = useState('todas')
  const [program, setProgram] = useState('todos')
  const [maxMiles, setMaxMiles] = useState(0)
  const [cabin, setCabin] = useState<'economica' | 'executiva'>('economica')
  const [budget, setBudget] = useState(0)
  const [nights, setNights] = useState(7)
  const [onlyReachable, setOnlyReachable] = useState(false)
  const [onlyBest, setOnlyBest] = useState(false)
  const [open, setOpen] = useState<Destination | null>(null)
  const navigate = useNavigate()

  // Custo de aquisição: CPM real da carteira; se orgânico (0), usa preço de mercado como custo de reposição.
  const acqCpm = i.weightedCpm > 0 ? i.weightedCpm : (market.livelo ?? 38)
  const available = i.milesWithBonus

  const rows = useMemo(
    () =>
      destinationsCatalog.map((d) => {
        const miles = cabin === 'executiva' ? d.milesBusinessRT : d.milesEconomyRT
        const tvs = travelValueScore(d, acqCpm, cabin)
        const gap = issuanceGap(miles, available)
        const lodging = (d.lodgingPerNightBRL ?? 0) * nights
        const budgetTrip = tvs.economicCost + lodging
        return { d, miles, tvs, gap, lodging, budgetTrip }
      }),
    [cabin, acqCpm, available, nights],
  )
  const medianScore = [...rows].sort((a, b) => a.tvs.score - b.tvs.score)[Math.floor(rows.length / 2)]?.tvs.score ?? 0
  const filtered = rows.filter(
    (r) =>
      (region === 'todas' || r.d.region === region) &&
      (program === 'todos' || r.d.bestProgram === program) &&
      (!maxMiles || r.miles <= maxMiles) &&
      (!budget || r.budgetTrip <= budget) &&
      (!onlyReachable || r.gap.reachable) &&
      (!onlyBest || r.tvs.score >= medianScore),
  )
  const reachable = new Set(rows.filter((r) => r.gap.reachable).map((r) => r.d.id))
  const pName = (id: string) => programs.find((p) => p.id === id)?.name ?? id
  const sel = open ? rows.find((r) => r.d.id === open.id) : null

  return (
    <>
      <PageHeader title="Destinos LATAM" description="Catálogo com milhas, taxas e preço de referência ESTIMADOS (não são cotações). Travel Value Score compara a eficiência financeira da passagem; hospedagem aparece separada." />

      <Card className="mb-6">
        <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4 xl:grid-cols-7">
          <div>
            <Label htmlFor="d-reg">Região</Label>
            <Select id="d-reg" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="todas">Todas</option>
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="d-prog">Programa</Label>
            <Select id="d-prog" value={program} onChange={(e) => setProgram(e.target.value)}>
              <option value="todos">Todos</option>
              {Object.keys(valuations).map((p) => (
                <option key={p} value={p}>
                  {pName(p)}
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Milhas até" value={maxMiles} step={5000} onChange={setMaxMiles} hint="0 = todas" />
          <div>
            <Label htmlFor="d-cab">Classe</Label>
            <Select id="d-cab" value={cabin} onChange={(e) => setCabin(e.target.value as 'economica' | 'executiva')}>
              <option value="economica">Econômica</option>
              <option value="executiva">Executiva</option>
            </Select>
          </div>
          <NumberField label="Orçamento até" suffix="R$" value={budget} step={500} onChange={setBudget} hint="0 = sem limite" />
          <NumberField label="Noites (hospedagem)" value={nights} min={0} max={30} onChange={setNights} />
          <div className="flex flex-col justify-end gap-2 pb-1">
            <Switch checked={onlyReachable} onChange={setOnlyReachable} label="Só alcançáveis" />
            <Switch checked={onlyBest} onChange={setOnlyBest} label="Melhor custo-benefício" />
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title="Mapa" subtitle={`Origem ${ORIGIN.city} · ${reachable.size} destinos alcançáveis com ${fmtInt(available)} milhas`} />
          <div className="aspect-square p-2">
            <LatamMap origin={ORIGIN} destinations={filtered.map((r) => r.d)} reachable={reachable} selected={open?.id} onSelect={setOpen} />
          </div>
          <div className="flex gap-4 border-t border-line px-5 py-2.5 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-pos" /> Alcançável com o saldo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-amber bg-white" /> Exige acúmulo
            </span>
          </div>
        </Card>
        <Card className="xl:col-span-3">
          <CardHeader title="Ranking Travel Value Score" subtitle={`Valor em dinheiro ÷ custo econômico (milhas a ${fmtCPM(acqCpm)} + taxas) · ${cabin}`} action={<DataTag quality="ESTIMADA" provenance={destinationsCatalog[0].provenance} />} />
          {filtered.length === 0 ? (
            <EmptyState icon={<SearchX size={18} />} title="Nenhum destino com esses filtros" body="Afrouxe o orçamento, a faixa de milhas ou desative 'Só alcançáveis'." />
          ) : (
            <Table head={['#', 'Destino', 'Score', 'Milhas', 'Custo passagem', 'Preço ref.', 'CPM implícito', 'Cobertura']}>
              {[...filtered]
                .sort((a, b) => b.tvs.score - a.tvs.score)
                .map((r, idx) => (
                  <tr key={r.d.id} className="num cursor-pointer hover:bg-slate-50" onClick={() => setOpen(r.d)}>
                    <td className="px-4 py-2.5 text-muted">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-medium">
                      {r.d.city} <span className="text-xs text-muted">{r.d.iata}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={r.tvs.score >= 70 ? 'pos' : r.tvs.score >= 45 ? 'warn' : 'neg'}>{r.tvs.score}</Badge>
                    </td>
                    <td className="px-4 py-2.5">{fmtInt(r.miles)}</td>
                    <td className="px-4 py-2.5">{fmtBRL0(r.tvs.economicCost)}</td>
                    <td className="px-4 py-2.5">{fmtBRL0(r.tvs.cash)}</td>
                    <td className="px-4 py-2.5">{fmtCPM(r.tvs.implicitCpm)}</td>
                    <td className="w-28 px-4 py-2.5">
                      <Progress value={r.gap.coveragePct} tone={r.gap.reachable ? 'pos' : 'info'} />
                    </td>
                  </tr>
                ))}
            </Table>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {filtered.map((r) => (
          <button key={r.d.id} type="button" onClick={() => setOpen(r.d)} className="overflow-hidden rounded-xl border border-line bg-white text-left transition-shadow hover:shadow-md">
            <DestinationArt d={r.d} className="h-24 w-full" />
            <div className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{r.d.city}</p>
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <MapPin size={11} /> {r.d.country} · {r.d.region}
                  </p>
                </div>
                {r.gap.reachable ? <Badge tone="pos">alcançável</Badge> : <Badge tone="warn">faltam {fmtInt(r.gap.deficit)}</Badge>}
              </div>
              <div className="num mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-muted">Milhas i/v</div>
                  <div className="font-medium">{fmtInt(r.miles)}</div>
                </div>
                <div>
                  <div className="text-muted">Taxas</div>
                  <div className="font-medium">{fmtBRL0(r.d.taxesBRL)}</div>
                </div>
                <div>
                  <div className="text-muted">Passagem (econ.)</div>
                  <div className="font-medium">{fmtBRL0(r.tvs.economicCost)}</div>
                </div>
                <div>
                  <div className="text-muted">Hospedagem {nights}n</div>
                  <div className="font-medium">{fmtBRL0(r.lodging)}</div>
                </div>
              </div>
              <Progress value={r.gap.coveragePct} tone={r.gap.reachable ? 'pos' : 'info'} />
            </div>
          </button>
        ))}
      </div>

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open ? `${open.city} (${open.iata})` : ''} wide>
        {open && sel && (
          <div className="space-y-4 text-sm">
            <DestinationArt d={open} className="h-28 w-full rounded-lg" />
            <div className="flex flex-wrap gap-2">
              <Badge>{open.region}</Badge>
              <Badge tone="info">Programa sugerido: {pName(open.bestProgram)}</Badge>
              <DataTag quality="ESTIMADA" provenance={open.provenance} />
            </div>
            <dl className="num grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Aeroporto', open.iata],
                ['Milhas i/v', fmtInt(sel.miles)],
                ['Taxas estimadas', fmtBRL0(open.taxesBRL)],
                ['Preço médio ref.', fmtBRL0(sel.tvs.cash)],
                ['CPM implícito', fmtCPM(sel.tvs.implicitCpm)],
                ['Saldo disponível', fmtInt(available)],
                ['Milhas faltantes', fmtInt(sel.gap.deficit)],
                ['Percentual coberto', `${Math.round(sel.gap.coveragePct)}%`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-lg border border-line">
              <Table head={['Componente do orçamento', 'Valor', 'Tipo']}>
                <tr className="num">
                  <td className="px-4 py-2">Passagem: milhas valoradas a {fmtCPM(acqCpm)}</td>
                  <td className="px-4 py-2">{fmtBRL0(sel.tvs.economicCost - open.taxesBRL)}</td>
                  <td className="px-4 py-2"><DataTag quality="ESTIMADA" /></td>
                </tr>
                <tr className="num">
                  <td className="px-4 py-2">Passagem: taxas</td>
                  <td className="px-4 py-2">{fmtBRL0(open.taxesBRL)}</td>
                  <td className="px-4 py-2"><DataTag quality="ESTIMADA" /></td>
                </tr>
                <tr className="num">
                  <td className="px-4 py-2">Hospedagem ({nights} noites)</td>
                  <td className="px-4 py-2">{fmtBRL0(sel.lodging)}</td>
                  <td className="px-4 py-2"><DataTag quality="ESTIMADA" /></td>
                </tr>
                <tr className="num font-semibold">
                  <td className="px-4 py-2">Orçamento estimado (1 pax)</td>
                  <td className="px-4 py-2">{fmtBRL0(sel.budgetTrip)}</td>
                  <td />
                </tr>
              </Table>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                onClick={() => {
                  setSearch({ destination: open.id })
                  setOpen(null)
                  navigate('/voos')
                }}
              >
                Ver inteligência de voos
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setGoal({ destinationId: open.id, targetMiles: sel.miles, targetProgram: open.bestProgram })
                  setOpen(null)
                }}
              >
                Definir como meta
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
