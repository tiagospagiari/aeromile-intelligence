import { BellOff, BellRing, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { AlertRule, AlertType } from '@/types'
import { alertSchema } from '@/store/schema'
import { newId, useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { channels, evaluateAlerts } from '@/services/alertsService'
import { destinationsCatalog } from '@/data/destinations'
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Input, Label, NumberField, PageHeader, Select, Switch, Table } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { fmtDateTime } from '@/utils/dates'

const TYPES: Record<AlertType, { label: string; unit: string; targetKind?: 'dest' | 'program' }> = {
  preco_abaixo: { label: 'Preço abaixo de', unit: 'R$', targetKind: 'dest' },
  milhas_abaixo: { label: 'Resgate abaixo de', unit: 'milhas', targetKind: 'dest' },
  bonus_acima: { label: 'Bônus de transferência acima de', unit: '%', targetKind: 'program' },
  campanha_compra: { label: 'Campanha de compra de pontos acima de', unit: '%' },
  upgrade: { label: 'Upgrade de cartão com ganho acima de', unit: 'R$/ano' },
  vencimento: { label: 'Milhas vencendo em até', unit: 'dias' },
}

const blank = (): AlertRule => ({ id: newId(), type: 'preco_abaixo', label: '', target: 'scl', threshold: 2500, channel: 'interno', active: true, createdAt: new Date().toISOString() })

export function AlertsPage() {
  const alerts = useAppStore((s) => s.alerts)
  const upsert = useAppStore((s) => s.upsertAlert)
  const del = useAppStore((s) => s.deleteAlert)
  const campaigns = useAppStore((s) => s.activeCampaigns)
  const search = useAppStore((s) => s.flightSearch)
  const programs = useAppStore((s) => s.programs)
  const notifications = useAppStore((s) => s.notifications)
  const insights = useInsights()
  const [form, setForm] = useState<AlertRule | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const evals = useMemo(() => evaluateAlerts(alerts, { insights, campaigns, search }), [alerts, insights, campaigns, search])

  const save = () => {
    if (!form) return
    const label = form.label.trim() || `${TYPES[form.type].label} ${form.threshold} ${TYPES[form.type].unit}`
    const parsed = alertSchema.safeParse({ ...form, label })
    if (!parsed.success) return setErrors(parsed.error.issues.map((i) => i.message))
    upsert(parsed.data as AlertRule)
    setForm(null)
    setErrors([])
  }

  return (
    <>
      <PageHeader
        eyebrow="Outros"
        title="Alertas"
        description="Avisos automáticos quando algo importante acontece, como um preço baixo ou um bônus alto. Por enquanto eles aparecem no sininho aqui do app."
        actions={
          <Button variant="primary" onClick={() => setForm(blank())}>
            <Plus size={14} /> Novo alerta
          </Button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={`${alerts.length} alertas`} subtitle="Alertas de preço e milhas usam a série sintética e não indicam oportunidade real" />
          {alerts.length === 0 ? (
            <EmptyState icon={<BellOff size={18} />} title="Nenhum alerta" body="Crie alertas de preço, bônus, vencimento ou upgrade." action={<Button size="sm" onClick={() => setForm(blank())}>Criar alerta</Button>} />
          ) : (
            <Table head={['Alerta', 'Condição', 'Estado atual', 'Status', 'Canal', '']}>
              {evals.map((e) => (
                <tr key={e.alert.id} className="num">
                  <td className="px-4 py-3 font-medium">{e.alert.label}</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {TYPES[e.alert.type].label} {e.alert.threshold.toLocaleString('pt-BR')} {TYPES[e.alert.type].unit}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {e.current} {e.simulated && <DataTag quality="SIMULADA" />}
                  </td>
                  <td className="px-4 py-3">
                    {!e.alert.active ? (
                      <Badge>pausado</Badge>
                    ) : e.triggered ? (
                      <Badge tone="pos">
                        <BellRing size={11} /> disparado
                      </Badge>
                    ) : (
                      <Badge tone="info">monitorando</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">{e.alert.channel}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Switch checked={e.alert.active} onChange={(v) => upsert({ ...e.alert, active: v })} />
                      <Button size="icon" variant="ghost" onClick={() => setForm(e.alert)} aria-label="Editar alerta">
                        <Pencil size={13} />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => del(e.alert.id)} aria-label="Excluir alerta">
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="Notificações internas" subtitle={`${notifications.length} registradas`} />
          <div className="max-h-[420px] divide-y divide-line overflow-y-auto">
            {notifications.length === 0 && <p className="px-5 py-6 text-center text-xs text-muted">Nenhum alerta disparou ainda.</p>}
            {notifications.map((n) => (
              <div key={n.id} className="px-5 py-3">
                <p className="text-sm font-medium">{n.title}</p>
                <p className="text-xs text-muted">{n.body}</p>
                <p className="num mt-0.5 text-[10px] text-muted">{fmtDateTime(n.date)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Dialog open={!!form} onClose={() => setForm(null)} title={form && alerts.some((a) => a.id === form.id) ? 'Editar alerta' : 'Novo alerta'}>
        {form && (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label htmlFor="al-type">Tipo</Label>
              <Select id="al-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as AlertType, target: TYPES[e.target.value as AlertType].targetKind === 'program' ? 'latampass' : TYPES[e.target.value as AlertType].targetKind === 'dest' ? 'scl' : undefined })}>
                {Object.entries(TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}…
                  </option>
                ))}
              </Select>
            </div>
            {TYPES[form.type].targetKind && (
              <div>
                <Label htmlFor="al-target">{TYPES[form.type].targetKind === 'dest' ? 'Destino' : 'Programa de destino'}</Label>
                <Select id="al-target" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}>
                  {TYPES[form.type].targetKind === 'dest'
                    ? destinationsCatalog.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.city}
                        </option>
                      ))
                    : programs.filter((p) => p.category === 'aerea').map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                </Select>
              </div>
            )}
            <NumberField label="Valor" suffix={TYPES[form.type].unit} value={form.threshold} step={form.type === 'preco_abaixo' ? 100 : 1} onChange={(v) => setForm({ ...form, threshold: v })} />
            <div className="col-span-2">
              <Label htmlFor="al-label" hint="opcional">Nome</Label>
              <Input id="al-label" value={form.label} maxLength={80} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={`${TYPES[form.type].label} ${form.threshold} ${TYPES[form.type].unit}`} />
            </div>
            <div className="col-span-2">
              <Label htmlFor="al-ch">Canal</Label>
              <Select id="al-ch" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as AlertRule['channel'] })}>
                {Object.values(channels).map((c) => (
                  <option key={c.id} value={c.id} disabled={!c.configured}>
                    {c.id === 'interno' ? 'Notificação interna' : c.id}
                    {!c.configured ? ' — integração futura' : ''}
                  </option>
                ))}
              </Select>
            </div>
            {errors.length > 0 && <p className="col-span-2 text-xs text-neg">{errors.join(' · ')}</p>}
            <div className="col-span-2 flex justify-end gap-2">
              <Button onClick={() => setForm(null)}>Cancelar</Button>
              <Button variant="primary" onClick={save}>
                Salvar alerta
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
