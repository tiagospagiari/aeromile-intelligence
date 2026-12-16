import { Download, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Button, Card, CardHeader, Dialog, Input, Label, NumberField, PageHeader, Table } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { DataQualityPanel } from './DataQualityPanel'
import { fmtDateTime } from '@/utils/dates'
import { saveFile } from '@/utils/download'

export function SettingsPage() {
  const s = useAppStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const pName = (id: string) => s.programs.find((p) => p.id === id)?.name ?? id

  const doExport = async () => {
    const r = await saveFile(`aeromile-dados-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(s.exportData(), null, 2))
    if (!r.ok) setMsg({ ok: false, text: r.error ?? 'Falha no download.' })
  }
  const doImport = async (f: File) => {
    if (f.size > 2_000_000) return setMsg({ ok: false, text: 'Arquivo muito grande (máx. 2 MB).' })
    try {
      const res = s.importData(JSON.parse(await f.text()))
      setMsg(res.ok ? { ok: true, text: 'Dados importados.' } : { ok: false, text: `Arquivo inválido: ${res.error}` })
    } catch {
      setMsg({ ok: false, text: 'Não foi possível ler o arquivo JSON.' })
    }
  }

  return (
    <>
      <PageHeader eyebrow="Outros" title="Configurações" description="Premissas, pesos, dados e transparência. Tudo fica salvo neste navegador." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Perfil" />
          <div className="grid grid-cols-2 gap-3 p-5">
            <div className="col-span-2">
              <Label htmlFor="st-name">Nome exibido</Label>
              <Input id="st-name" value={s.profile.name} maxLength={40} onChange={(e) => s.setProfile({ name: e.target.value || 'Usuário' })} />
            </div>
            <NumberField label="Cotação do dólar (real)" suffix="R$" step={0.01} min={0.5} max={20} value={s.profile.usdRate} onChange={(v) => s.setProfile({ usdRate: v, usdRateDate: new Date().toISOString().slice(0, 10) })} hint={`informada em ${s.profile.usdRateDate}`} />
            <NumberField label="Gasto mensal (real)" suffix="R$" step={100} value={s.profile.monthlySpendBRL} onChange={(v) => s.setProfile({ monthlySpendBRL: v })} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Valor econômico do milheiro" subtitle="Premissas usadas para valorar saldos e emissões" action={<DataTag quality="ESTIMADA" />} />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
            {Object.entries(s.valuations).map(([id, v]) => (
              <NumberField key={id} label={pName(id)} suffix="R$" step={0.5} value={v} onChange={(x) => s.setValuation(id, x)} />
            ))}
            {Object.entries(s.marketPurchaseCPM).map(([id, v]) => (
              <NumberField key={`m-${id}`} label={`Compra ${pName(id)} (mercado)`} suffix="R$" step={0.5} value={v} onChange={(x) => s.setMarketCPM(id, x)} />
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Pesos do Flight Purchase Score" />
          <div className="grid grid-cols-2 gap-3 p-5">
            <NumberField label="Antecedência" suffix="%" value={Math.round(s.flightWeights.advance * 100)} max={100} onChange={(v) => s.setFlightWeights({ advance: v / 100 })} />
            <NumberField label="Sazonalidade" suffix="%" value={Math.round(s.flightWeights.seasonality * 100)} max={100} onChange={(v) => s.setFlightWeights({ seasonality: v / 100 })} />
            <NumberField label="Histórico" suffix="%" value={Math.round(s.flightWeights.history * 100)} max={100} onChange={(v) => s.setFlightWeights({ history: v / 100 })} />
            <NumberField label="Complexidade" suffix="%" value={Math.round(s.flightWeights.complexity * 100)} max={100} onChange={(v) => s.setFlightWeights({ complexity: v / 100 })} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Dados" subtitle="Exportar, importar (validado) e restaurar" />
          <div className="flex flex-wrap gap-2 p-5">
            <Button onClick={doExport}>
              <Download size={14} /> Exportar JSON
            </Button>
            <Button onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Importar JSON
            </Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
            <Button variant="danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} /> Restaurar dados iniciais
            </Button>
            {msg && <p className={`w-full text-xs ${msg.ok ? 'text-pos' : 'text-neg'}`}>{msg.text}</p>}
            <p className="w-full text-[11px] text-muted">Os dados ficam no armazenamento local deste navegador, separados por usuário. Nunca peça nem guarde senhas de bancos ou programas.</p>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Painel de qualidade dos dados" subtitle="Fonte, atualização, confiabilidade, cobertura, campos ausentes e status de integração" />
        <div className="p-5">
          <DataQualityPanel />
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Log de atualizações" subtitle={`${s.audit.length} eventos`} />
        <Table head={['Quando', 'Ação', 'Detalhe']}>
          {s.audit.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-center text-xs text-muted">
                Nenhuma alteração registrada ainda.
              </td>
            </tr>
          )}
          {s.audit.slice(0, 30).map((a) => (
            <tr key={a.id} className="num">
              <td className="px-4 py-2 text-xs">{fmtDateTime(a.at)}</td>
              <td className="px-4 py-2 text-sm">{a.action}</td>
              <td className="px-4 py-2 text-xs text-muted">{a.detail}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Restaurar dados iniciais">
        <p className="text-sm">Isso apaga saldos, alertas, histórico e premissas deste navegador e volta para 30.000 Esfera + 9.000 Livelo. Exporte antes se quiser guardar.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={() => setConfirmReset(false)}>Cancelar</Button>
          <Button
            variant="danger"
            onClick={() => {
              s.resetAll()
              setConfirmReset(false)
              setMsg({ ok: true, text: 'Dados restaurados.' })
            }}
          >
            Restaurar
          </Button>
        </div>
      </Dialog>
    </>
  )
}
