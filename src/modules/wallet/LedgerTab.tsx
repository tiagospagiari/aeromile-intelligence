import { History, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { LedgerType } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { Button, Card, CardHeader, EmptyState, Input, Label, NumberField, Select, Table } from '@/components/ui'
import { fmtBRL, fmtInt } from '@/utils/currency'
import { fmtDate, toISODate } from '@/utils/dates'
import { LEDGER_LABEL } from './ledgerLabels'


export function LedgerTab() {
  const ledger = useAppStore((s) => s.ledger)
  const programs = useAppStore((s) => s.programs)
  const add = useAppStore((s) => s.addLedger)
  const del = useAppStore((s) => s.deleteLedger)
  const [form, setForm] = useState({ date: toISODate(new Date()), programId: programs[0]?.id ?? '', type: 'acumulo' as LedgerType, points: 0, costBRL: 0, savedBRL: 0, note: '' })
  const [error, setError] = useState('')
  const name = (id: string) => programs.find((p) => p.id === id)?.name ?? id

  const submit = () => {
    if (!form.programId) return setError('Escolha um programa')
    if (form.points === 0 && form.costBRL === 0) return setError('Informe pontos ou custo')
    setError('')
    add({ ...form, points: ['emissao', 'expiracao'].includes(form.type) ? -Math.abs(form.points) : form.points, savedBRL: form.type === 'emissao' ? form.savedBRL : undefined })
    setForm((f) => ({ ...f, points: 0, costBRL: 0, savedBRL: 0, note: '' }))
  }

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card>
        <CardHeader title="Registrar movimentação" subtitle="Base do CPM histórico e dos relatórios. Não altera o saldo automaticamente." />
        <div className="grid grid-cols-2 gap-3 p-5">
          <div>
            <Label htmlFor="lg-date">Data</Label>
            <Input id="lg-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="lg-type">Tipo</Label>
            <Select id="lg-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as LedgerType })}>
              {Object.entries(LEDGER_LABEL)
                .filter(([k]) => k !== 'saldo_inicial' && k !== 'ajuste')
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </Select>
          </div>
          <div className="col-span-2">
            <Label htmlFor="lg-prog">Programa</Label>
            <Select id="lg-prog" value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })}>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <NumberField label="Pontos" value={form.points} step={100} onChange={(v) => setForm({ ...form, points: v })} />
          <NumberField label="Custo (R$)" value={form.costBRL} step={0.01} onChange={(v) => setForm({ ...form, costBRL: v })} />
          {form.type === 'emissao' && <NumberField label="Valor em dinheiro evitado (R$)" value={form.savedBRL} onChange={(v) => setForm({ ...form, savedBRL: v })} />}
          <div className="col-span-2">
            <Label htmlFor="lg-note">Observação</Label>
            <Input id="lg-note" value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
          {error && <p className="col-span-2 text-xs text-neg">{error}</p>}
          <Button variant="primary" className="col-span-2" onClick={submit}>
            <Plus size={14} /> Registrar
          </Button>
        </div>
      </Card>
      <Card className="xl:col-span-2">
        <CardHeader title="Histórico" subtitle={`${ledger.length} movimentações`} />
        {ledger.length === 0 ? (
          <EmptyState icon={<History size={18} />} title="Sem movimentações" body="Registre acúmulos, compras e emissões para ter CPM histórico e relatórios." />
        ) : (
          <Table head={['Data', 'Programa', 'Tipo', 'Pontos', 'Custo', 'Obs.', '']}>
            {ledger.slice(0, 100).map((l) => (
              <tr key={l.id} className="num">
                <td className="px-4 py-2.5 text-xs">{fmtDate(l.date)}</td>
                <td className="px-4 py-2.5">{name(l.programId)}</td>
                <td className="px-4 py-2.5 text-xs">{LEDGER_LABEL[l.type]}</td>
                <td className={`px-4 py-2.5 font-medium ${l.points < 0 ? 'text-neg' : ''}`}>{fmtInt(l.points)}</td>
                <td className="px-4 py-2.5">{l.costBRL ? fmtBRL(l.costBRL) : '—'}</td>
                <td className="max-w-[200px] truncate px-4 py-2.5 text-xs text-muted">{l.note}</td>
                <td className="px-4 py-2.5">
                  <Button size="icon" variant="ghost" onClick={() => del(l.id)} aria-label="Remover movimentação">
                    <Trash2 size={13} />
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
