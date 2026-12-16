import { Download, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format, parseISO, subMonths } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { clubsCatalog, cardsCatalog } from '@/data/cardsStrategy'
import { Button, Card, CardHeader, Input, Label, PageHeader, Table } from '@/components/ui'
import { Kpi, KpiGrid } from '@/components/dashboard/Kpi'
import { AXIS, GRID, SERIES } from '@/components/charts/theme'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { cpm } from '@/utils/calculations'
import { fmtBRL, fmtBRL0, fmtCPM, fmtInt } from '@/utils/currency'
import { fmtMonth } from '@/utils/dates'
import { buildMonthlyReport, exportCSV, exportPDF } from './reportBuilder'
import { LEDGER_LABEL } from '@/modules/wallet/ledgerLabels'

export function ReportsPage() {
  const ledger = useAppStore((s) => s.ledger)
  const programs = useAppStore((s) => s.programs)
  const profile = useAppStore((s) => s.profile)
  const i = useInsights()
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))
  const report = useMemo(() => buildMonthlyReport(ledger, programs, month), [ledger, programs, month])

  const clubsAnnual = clubsCatalog.filter((c) => profile.activeClubIds.includes(c.id)).reduce((a, c) => a + c.monthlyFeeBRL * 12, 0)
  const card = cardsCatalog.find((c) => c.id === profile.currentCardId)
  const acquired = ledger.filter((l) => ['acumulo', 'compra', 'clube', 'bonus', 'saldo_inicial'].includes(l.type)).reduce((a, l) => a + Math.max(0, l.points), 0)
  const used = ledger.filter((l) => l.type === 'emissao').reduce((a, l) => a + Math.abs(l.points), 0)
  const expired = ledger.filter((l) => l.type === 'expiracao').reduce((a, l) => a + Math.abs(l.points), 0) + i.balance.expired
  const saved = ledger.filter((l) => l.type === 'emissao').reduce((a, l) => a + (l.savedBRL ?? 0), 0)
  const spent = ledger.reduce((a, l) => a + l.costBRL, 0) + clubsAnnual + (card?.annualFeeBRL ?? 0)
  const roi = spent > 0 ? ((saved - spent) / spent) * 100 : 0

  const series = useMemo(() => {
    const out = [] as { m: string; adquiridos: number; utilizados: number }[]
    for (let k = 5; k >= 0; k--) {
      const d = subMonths(new Date(), k)
      const key = format(d, 'yyyy-MM')
      const rows = ledger.filter((l) => l.date.startsWith(key))
      out.push({ m: fmtMonth(d), adquiridos: rows.filter((l) => l.points > 0).reduce((a, l) => a + l.points, 0), utilizados: rows.filter((l) => l.type === 'emissao').reduce((a, l) => a + Math.abs(l.points), 0) })
    }
    return out
  }, [ledger])

  return (
    <>
      <PageHeader
        title="Relatórios"
        eyebrow="Outros"
        description="Resumo para guardar ou compartilhar, em PDF ou planilha."
        actions={
          <>
            <Button onClick={() => exportCSV(report, i)}>
              <Download size={14} /> Exportar CSV
            </Button>
            <Button variant="primary" onClick={() => exportPDF(report, i, profile.name)}>
              <FileText size={14} /> Exportar PDF
            </Button>
          </>
        }
      />
      <KpiGrid>
        <Kpi label="CPM médio da carteira" value={i.weightedCpm > 0 ? fmtCPM(i.weightedCpm) : 'R$ 0,00'} quality="REAL" />
        <Kpi label="Valor econômico dos saldos" value={fmtBRL0(i.valueBRL)} quality="ESTIMADA" />
        <Kpi label="Adquiridos vs utilizados" value={`${fmtInt(acquired)} / ${fmtInt(used)}`} quality="HISTORICA" />
        <Kpi label="Pontos expirados" value={fmtInt(expired)} quality="HISTORICA" tone={expired ? 'neg' : undefined} />
        <Kpi label="Custo anual dos clubes" value={fmtBRL0(clubsAnnual)} quality="ESTIMADA" />
        <Kpi label="Custo anual do cartão" value={fmtBRL0(card?.annualFeeBRL ?? 0)} sub={card?.name} quality="ESTIMADA" />
        <Kpi label="Economia obtida em emissões" value={fmtBRL0(saved)} quality="HISTORICA" />
        <Kpi label="Retorno sobre o custo" value={spent > 0 ? `${Math.round(roi)}%` : '—'} sub={`Custos ${fmtBRL0(spent)}`} quality="ESTIMADA" tone={roi >= 0 ? 'pos' : 'neg'} />
      </KpiGrid>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Pontos adquiridos vs utilizados" subtitle="Últimos 6 meses, a partir do histórico" />
          <div className="h-64 px-2 py-4">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
              <BarChart data={series} margin={{ left: 8, right: 16 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="m" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip cursor={{ fill: '#F1F5F9' }} content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} pts`} />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="adquiridos" name="Adquiridos" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="utilizados" name="Utilizados" fill={SERIES[1]} radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="CPM por programa" />
          <Table head={['Programa', 'Saldo', 'CPM']}>
            {programs
              .filter((p) => p.balance > 0)
              .map((p) => (
                <tr key={p.id} className="num">
                  <td className="px-4 py-2.5">{p.name}</td>
                  <td className="px-4 py-2.5">{fmtInt(p.balance)}</td>
                  <td className="px-4 py-2.5">{p.acquisitionCostBRL ? fmtCPM(cpm(p.acquisitionCostBRL, p.balance)) : 'orgânico'}</td>
                </tr>
              ))}
          </Table>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Relatório mensal"
          subtitle={format(parseISO(month + '-01'), 'MMMM yyyy')}
          action={
            <div className="w-40">
              <Label htmlFor="rep-month">Mês</Label>
              <Input id="rep-month" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </div>
          }
        />
        <KpiGrid>
          <Kpi label="Evolução do saldo" value={`${report.netPoints >= 0 ? '+' : ''}${fmtInt(report.netPoints)}`} quality="HISTORICA" />
          <Kpi label="Gastos com clubes" value={fmtBRL(report.clubCost)} quality="HISTORICA" />
          <Kpi label="Pontos adquiridos" value={fmtInt(report.acquired)} quality="HISTORICA" />
          <Kpi label="Bônus recebidos" value={fmtInt(report.bonus)} quality="HISTORICA" />
          <Kpi label="Emissões realizadas" value={report.issuances} quality="HISTORICA" />
          <Kpi label="Economia estimada" value={fmtBRL(report.saved)} quality="HISTORICA" />
          <Kpi label="Custo total" value={fmtBRL(report.cost)} quality="HISTORICA" />
          <Kpi label="Próximas oportunidades" value={i.recommendations.length} sub={i.recommendations[0]?.action.slice(0, 40) + '…'} quality="ESTIMADA" />
        </KpiGrid>
        <Table head={['Data', 'Programa', 'Tipo', 'Pontos', 'Custo']}>
          {report.rows.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-xs text-muted">
                Nenhuma movimentação neste mês.
              </td>
            </tr>
          )}
          {report.rows.map((l) => (
            <tr key={l.id} className="num">
              <td className="px-4 py-2 text-xs">{l.date}</td>
              <td className="px-4 py-2">{programs.find((p) => p.id === l.programId)?.name ?? l.programId}</td>
              <td className="px-4 py-2 text-xs">{LEDGER_LABEL[l.type]}</td>
              <td className="px-4 py-2">{fmtInt(l.points)}</td>
              <td className="px-4 py-2">{l.costBRL ? fmtBRL(l.costBRL) : '—'}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  )
}
