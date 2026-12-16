import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { Badge, Card, CardHeader, NumberField, Select } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { destinationsCatalog } from '@/data/destinations'
import { compareCart } from '@/utils/calculations'
import { fmtBRL, fmtCPM, fmtInt, fmtPct } from '@/utils/currency'
import { cn } from '@/utils/cn'

export function CartTab() {
  const i = useInsights()
  const search = useAppStore((s) => s.flightSearch)
  const market = useAppStore((s) => s.marketPurchaseCPM)
  const [destId, setDestId] = useState(i.dest.id)
  const dest = destinationsCatalog.find((d) => d.id === destId)!
  const [pax, setPax] = useState(search.passengers)
  const [milesReq, setMilesReq] = useState(dest.milesEconomyRT)
  const [milesAvail, setMilesAvail] = useState(i.milesWithBonus)
  const [value, setValue] = useState(i.targetValue)
  const [taxes, setTaxes] = useState(dest.taxesBRL)
  const [fees, setFees] = useState(0)
  const [topUp, setTopUp] = useState(market.livelo ?? 38)
  const [cash, setCash] = useState(Math.round(dest.cashReferenceBRL * dest.septemberSeasonality))
  const [cashTaxes, setCashTaxes] = useState(0)
  const [pmShare, setPmShare] = useState(50)
  const [pmCash, setPmCash] = useState(Math.round(dest.cashReferenceBRL * 0.45))

  const pickDest = (id: string) => {
    const d = destinationsCatalog.find((x) => x.id === id)!
    setDestId(id)
    setMilesReq(d.milesEconomyRT)
    setTaxes(d.taxesBRL)
    setCash(Math.round(d.cashReferenceBRL * d.septemberSeasonality))
    setPmCash(Math.round(d.cashReferenceBRL * 0.45))
  }

  const r = compareCart({
    passengers: pax,
    milesRequiredPerPax: milesReq,
    milesAvailable: milesAvail,
    milesValuePerThousand: value,
    boardingTaxesPerPaxBRL: taxes,
    serviceFeesBRL: fees,
    topUpPricePerThousand: topUp,
    cashFarePerPaxBRL: cash,
    cashTaxesPerPaxBRL: cashTaxes,
    pmMilesShare: pmShare / 100,
    pmCashPerPaxBRL: pmCash,
  })

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card>
        <CardHeader title="Viagem" subtitle="Valores de referência ESTIMADOS — substitua por cotações reais" action={<DataTag quality="ESTIMADA" provenance={dest.provenance} />} />
        <div className="grid grid-cols-2 gap-3 p-5">
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted" htmlFor="cart-dest">
              Destino
            </label>
            <Select id="cart-dest" value={destId} onChange={(e) => pickDest(e.target.value)}>
              {destinationsCatalog.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.city} ({d.iata})
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Passageiros" value={pax} min={1} max={9} onChange={setPax} />
          <NumberField label="Milhas por pax (ida e volta)" value={milesReq} step={500} onChange={setMilesReq} />
          <NumberField label="Milhas disponíveis" value={milesAvail} step={500} onChange={setMilesAvail} />
          <NumberField label="Valor econômico do milheiro" suffix="R$" value={value} step={0.5} onChange={setValue} hint="custo de oportunidade" />
          <NumberField label="Taxas de embarque / pax" suffix="R$" value={taxes} onChange={setTaxes} />
          <NumberField label="Taxas de serviço" suffix="R$" value={fees} onChange={setFees} />
          <NumberField label="Preço da compra complementar" suffix="R$/mil" value={topUp} step={0.5} onChange={setTopUp} />
          <NumberField label="Tarifa em dinheiro / pax" suffix="R$" value={cash} step={50} onChange={setCash} />
          <NumberField label="Taxas na tarifa em dinheiro / pax" suffix="R$" value={cashTaxes} onChange={setCashTaxes} hint="se não inclusas" />
          <NumberField label="Pontos + dinheiro: % em milhas" suffix="%" value={pmShare} max={100} onChange={setPmShare} />
          <NumberField label="Complemento em dinheiro / pax" suffix="R$" value={pmCash} step={50} onChange={setPmCash} />
        </div>
      </Card>

      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader title="Comparação" subtitle="Milhas são valoradas pelo custo de oportunidade — pontos 'gratuitos' não valem zero" />
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {r.options.map((o) => (
              <div key={o.id} className={cn('bg-white p-5', r.best.id === o.id && 'bg-emerald-50/50')}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">Opção {o.id}</span>
                  {r.best.id === o.id && (
                    <Badge tone="pos">
                      <CheckCircle2 size={11} /> Recomendada
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm font-medium">{o.label}</p>
                <p className="num mt-2 text-2xl font-semibold">{fmtBRL(o.costBRL)}</p>
                <p className="num text-xs text-muted">{fmtBRL(o.costBRL / pax)} por passageiro</p>
              </div>
            ))}
          </div>
          <div className="num grid grid-cols-2 gap-4 border-t border-line p-5 text-sm sm:grid-cols-4">
            <div>
              <div className="text-xs text-muted">Economia líquida vs dinheiro</div>
              <div className={cn('font-semibold', r.netSavingVsCash > 0 ? 'text-pos' : 'text-neg')}>{fmtBRL(r.netSavingVsCash)}</div>
            </div>
            <div>
              <div className="text-xs text-muted">Vantagem</div>
              <div className="font-semibold">{fmtPct(r.advantagePct, 1)}</div>
            </div>
            <div>
              <div className="text-xs text-muted">Valor obtido por milheiro</div>
              <div className="font-semibold">{fmtCPM(r.valuePerThousand)}</div>
            </div>
            <div>
              <div className="text-xs text-muted">Milhas faltantes</div>
              <div className="font-semibold">
                {fmtInt(r.milesMissing)} {r.milesMissing > 0 && <span className="text-xs font-normal text-muted">({fmtBRL(r.topUpCostBRL)})</span>}
              </div>
            </div>
          </div>
        </Card>
        <Card className="p-5 text-sm">
          <p className="font-semibold">Recomendação: {r.best.label}</p>
          <p className="num mt-1 text-muted">
            {r.best.id === 'B'
              ? `Pagar em dinheiro sai mais barato que usar milhas valoradas a ${fmtCPM(value)}. Guarde as milhas para uma emissão que renda mais de ${fmtCPM(r.valuePerThousand)} por milheiro.`
              : `Custa ${fmtBRL(r.best.costBRL)} contra ${fmtBRL(r.options[1].costBRL)} em dinheiro. Cada milheiro usado "rende" ${fmtCPM(r.valuePerThousand)}, acima do valor de uso de ${fmtCPM(value)}${r.valuePerThousand > value ? '' : ' — atenção: abaixo do valor de uso'}.`}
          </p>
        </Card>
      </div>
    </div>
  )
}
