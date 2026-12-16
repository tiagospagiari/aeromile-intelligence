import { Plus, Trash2 } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cardsCatalog, clubsCatalog } from '@/data/cardsStrategy'
import { Button, Card, CardHeader, Input, Label, NumberField, Select } from '@/components/ui'
import { fmtBRL } from '@/utils/currency'

export function ProfileForm() {
  const profile = useAppStore((s) => s.profile)
  const set = useAppStore((s) => s.setProfile)
  const totalPct = profile.spendByCategory.reduce((a, c) => a + c.pct, 0)
  const clubsCost = clubsCatalog.filter((c) => profile.activeClubIds.includes(c.id)).reduce((a, c) => a + c.monthlyFeeBRL, 0)

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader title="Perfil financeiro" subtitle="Dados REAIS informados por você. Alterações recalculam todo o app." />
        <div className="grid grid-cols-2 gap-3 p-5">
          <NumberField label="Gasto mensal médio" suffix="R$" step={100} value={profile.monthlySpendBRL} max={1_000_000} onChange={(v) => set({ monthlySpendBRL: v })} />
          <NumberField label="Cotação do dólar" suffix="R$" step={0.01} min={0.5} max={20} value={profile.usdRate} onChange={(v) => set({ usdRate: v, usdRateDate: new Date().toISOString().slice(0, 10) })} />
          <div className="col-span-2">
            <Label htmlFor="pf-card">Cartão principal</Label>
            <Select id="pf-card" value={profile.currentCardId} onChange={(e) => set({ currentCardId: e.target.value })}>
              {cardsCatalog.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="pf-goal">Objetivo principal</Label>
            <Select id="pf-goal" value={profile.goal} onChange={(e) => set({ goal: e.target.value as typeof profile.goal })}>
              <option value="latam">Maximizar acúmulo para viagens LATAM</option>
              <option value="cpm">Reduzir CPM</option>
              <option value="beneficios">Maximizar benefícios de viagem</option>
              <option value="cashback">Equilibrar pontos e cashback</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="pf-level">Nível de relacionamento</Label>
            <Input id="pf-level" value={profile.relationshipLevel} onChange={(e) => set({ relationshipLevel: e.target.value })} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="pf-banks">Bancos de relacionamento (separados por vírgula)</Label>
            <Input id="pf-banks" value={profile.relationshipBanks.join(', ')} onChange={(e) => set({ relationshipBanks: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Distribuição de gastos" subtitle={totalPct === 100 ? 'Soma 100%' : `Soma ${totalPct}% — ajuste para 100%`} />
        <div className="space-y-2 p-5">
          {profile.spendByCategory.map((c, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_110px_90px_32px] items-end gap-2">
              <Input aria-label="Categoria" value={c.category} onChange={(e) => set({ spendByCategory: profile.spendByCategory.map((x, j) => (j === idx ? { ...x, category: e.target.value } : x)) })} />
              <NumberField label="" suffix="%" value={c.pct} max={100} onChange={(v) => set({ spendByCategory: profile.spendByCategory.map((x, j) => (j === idx ? { ...x, pct: v } : x)) })} id={`pct-${idx}`} />
              <span className="num pb-2 text-xs text-muted">{fmtBRL((profile.monthlySpendBRL * c.pct) / 100)}</span>
              <Button size="icon" variant="ghost" aria-label="Remover categoria" onClick={() => set({ spendByCategory: profile.spendByCategory.filter((_, j) => j !== idx) })}>
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
          <Button size="sm" onClick={() => set({ spendByCategory: [...profile.spendByCategory, { category: 'Nova categoria', pct: 0 }] })}>
            <Plus size={13} /> Categoria
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Investimentos por instituição" subtitle="Usado para avaliar isenção por relacionamento" />
        <div className="space-y-2 p-5">
          {profile.investmentsBRL.map((inv, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_160px_32px] items-end gap-2">
              <Input aria-label="Instituição" value={inv.bank} onChange={(e) => set({ investmentsBRL: profile.investmentsBRL.map((x, j) => (j === idx ? { ...x, bank: e.target.value } : x)) })} />
              <NumberField label="" suffix="R$" value={inv.amount} step={1000} id={`inv-${idx}`} onChange={(v) => set({ investmentsBRL: profile.investmentsBRL.map((x, j) => (j === idx ? { ...x, amount: v } : x)) })} />
              <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => set({ investmentsBRL: profile.investmentsBRL.filter((_, j) => j !== idx) })}>
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
          {profile.investmentsBRL.length === 0 && <p className="text-xs text-muted">Nenhum investimento informado.</p>}
          <Button size="sm" onClick={() => set({ investmentsBRL: [...profile.investmentsBRL, { bank: 'Banco', amount: 0 }] })}>
            <Plus size={13} /> Instituição
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Clubes de pontos ativos" subtitle={`Mensalidades: ${fmtBRL(clubsCost)}/mês · ${fmtBRL(clubsCost * 12)}/ano`} />
        <div className="space-y-2 p-5">
          {clubsCatalog.map((c) => (
            <label key={c.id} className="num flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-navy"
                  checked={profile.activeClubIds.includes(c.id)}
                  onChange={(e) => set({ activeClubIds: e.target.checked ? [...profile.activeClubIds, c.id] : profile.activeClubIds.filter((x) => x !== c.id) })}
                />
                {c.name}
              </span>
              <span className="text-xs text-muted">{fmtBRL(c.monthlyFeeBRL)}/mês</span>
            </label>
          ))}
        </div>
      </Card>
    </div>
  )
}
