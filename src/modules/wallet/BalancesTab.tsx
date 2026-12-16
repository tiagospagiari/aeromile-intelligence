import { Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import type { LoyaltyProgram } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Table } from '@/components/ui'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { DataTag } from '@/components/dashboard/DataTag'
import { ProgramForm } from '@/components/forms/ProgramForm'
import { fmtBRL, fmtCPM, fmtInt } from '@/utils/currency'
import { daysUntil, fmtDate } from '@/utils/dates'
import { cpm, portfolioValue } from '@/utils/calculations'

const catLabel = { banco: 'Bancário', aerea: 'Aérea', hibrido: 'Híbrido' }

export function BalancesTab() {
  const programs = useAppStore((s) => s.programs)
  const upsert = useAppStore((s) => s.upsertProgram)
  const remove = useAppStore((s) => s.deleteProgram)
  const i = useInsights()
  const [editing, setEditing] = useState<LoyaltyProgram | 'new' | null>(null)
  const [confirmDel, setConfirmDel] = useState<LoyaltyProgram | null>(null)
  const [showZero, setShowZero] = useState(true)
  const list = showZero ? programs : programs.filter((p) => p.balance > 0)

  return (
    <div className="space-y-6">
      <KpiGrid>
        <Kpi label="Disponível" value={fmtInt(i.balance.available)} quality="REAL" />
        <Kpi label="Transferível" value={fmtInt(i.balance.transferable)} quality="REAL" />
        <Kpi label="Bloqueado" value={fmtInt(i.balance.blocked)} quality="REAL" />
        <Kpi label="Expirado (histórico)" value={fmtInt(i.balance.expired)} quality="REAL" />
      </KpiGrid>

      <Card>
        <CardHeader
          title="Programas"
          subtitle="Saldos informados por você (REAL). Valor estimado usa as premissas de Configurações."
          action={
            <>
              <Button size="sm" variant="ghost" onClick={() => setShowZero((s) => !s)}>
                {showZero ? 'Ocultar saldos zerados' : 'Mostrar todos'}
              </Button>
              <Button size="sm" variant="primary" onClick={() => setEditing('new')}>
                <Plus size={14} /> Adicionar programa
              </Button>
            </>
          }
        />
        {list.length === 0 ? (
          <EmptyState icon={<Wallet size={18} />} title="Nenhum programa com saldo" body="Adicione um programa ou mostre os programas zerados." />
        ) : (
          <Table head={['Programa', 'Categoria', 'Saldo', 'Bloqueado', 'Valor est.', 'CPM', 'Validade', 'Atualizado', '']}>
            {list.map((p) => {
              const v = portfolioValue(p.balance, i.programValue(p.id))
              const days = p.expiresAt ? daysUntil(p.expiresAt) : null
              return (
                <tr key={p.id} className="num hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="font-medium">{p.name}</div>
                    <div className="max-w-[260px] truncate text-xs text-muted" title={p.rules || p.origin}>
                      {p.origin}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{catLabel[p.category]}</Badge> {p.transferable && <Badge tone="info">transferível</Badge>}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {fmtInt(p.balance)} <DataTag quality={p.quality} />
                  </td>
                  <td className="px-4 py-3 text-muted">{fmtInt(p.blocked)}</td>
                  <td className="px-4 py-3">{v > 0 ? fmtBRL(v) : '—'}</td>
                  <td className="px-4 py-3">{p.acquisitionCostBRL > 0 ? fmtCPM(cpm(p.acquisitionCostBRL, p.balance)) : <span className="text-muted">orgânico</span>}</td>
                  <td className="px-4 py-3">{days != null ? <Badge tone={days <= 90 ? 'neg' : days <= 180 ? 'warn' : 'neutral'}>{fmtDate(p.expiresAt)}</Badge> : <span className="text-xs text-muted">não informada</span>}</td>
                  <td className="px-4 py-3 text-xs text-muted">{fmtDate(p.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setConfirmDel(p)} aria-label={`Excluir ${p.name}`}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Adicionar programa' : `Editar ${editing?.name ?? ''}`} wide>
        {editing && (
          <ProgramForm
            program={editing === 'new' ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSave={(p) => {
              upsert(p)
              setEditing(null)
            }}
          />
        )}
      </Dialog>
      <Dialog open={!!confirmDel} onClose={() => setConfirmDel(null)} title="Excluir programa">
        <p className="text-sm">
          Excluir <strong>{confirmDel?.name}</strong> da carteira? O histórico de movimentações é mantido.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={() => setConfirmDel(null)}>Cancelar</Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirmDel) remove(confirmDel.id)
              setConfirmDel(null)
            }}
          >
            Excluir
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
