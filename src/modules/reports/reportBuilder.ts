import type { LedgerEntry, LoyaltyProgram } from '@/types'
import type { Insights } from '@/engine/intelligence'
import { fmtBRL, fmtInt } from '@/utils/currency'
import { saveFile } from '@/utils/download'

export function buildMonthlyReport(ledger: LedgerEntry[], programs: LoyaltyProgram[], month: string) {
  const rows = ledger.filter((l) => l.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date))
  const sum = (f: (l: LedgerEntry) => boolean, k: (l: LedgerEntry) => number) => rows.filter(f).reduce((a, l) => a + k(l), 0)
  return {
    month,
    rows,
    programs,
    netPoints: sum(() => true, (l) => l.points),
    acquired: sum((l) => l.points > 0 && l.type !== 'bonus', (l) => l.points),
    bonus: sum((l) => l.type === 'bonus', (l) => l.points),
    clubCost: sum((l) => l.type === 'clube', (l) => l.costBRL),
    issuances: rows.filter((l) => l.type === 'emissao').length,
    saved: sum((l) => l.type === 'emissao', (l) => l.savedBRL ?? 0),
    cost: sum(() => true, (l) => l.costBRL),
  }
}
export type MonthlyReport = ReturnType<typeof buildMonthlyReport>

const csvCell = (v: unknown) => {
  const s = String(v ?? '')
  // Neutraliza fórmulas (CSV injection) e escapa aspas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}


export function exportCSV(r: MonthlyReport, i: Insights) {
  const name = (id: string) => r.programs.find((p) => p.id === id)?.name ?? id
  const lines = [
    ['Relatório AeroMile Intelligence', r.month],
    [],
    ['Indicador', 'Valor', 'Classificação'],
    ['Saldo consolidado', i.balance.available, 'REAL'],
    ['Valor estimado da carteira (R$)', i.valueBRL, 'ESTIMADA'],
    ['CPM médio ponderado (R$)', i.weightedCpm, 'REAL'],
    ['Evolução do saldo no mês', r.netPoints, 'HISTORICA'],
    ['Pontos adquiridos', r.acquired, 'HISTORICA'],
    ['Bônus recebidos', r.bonus, 'HISTORICA'],
    ['Gastos com clubes (R$)', r.clubCost, 'HISTORICA'],
    ['Emissões', r.issuances, 'HISTORICA'],
    ['Economia estimada (R$)', r.saved, 'HISTORICA'],
    [],
    ['Data', 'Programa', 'Tipo', 'Pontos', 'Custo (R$)', 'Observação'],
    ...r.rows.map((l) => [l.date, name(l.programId), l.type, l.points, l.costBRL, l.note]),
    [],
    ['Próximas oportunidades', 'Benefício estimado (R$)', 'Confiança'],
    ...i.recommendations.map((x) => [x.action, x.benefitBRL, x.confidence]),
  ]
  const csv = '﻿' + lines.map((l) => l.map(csvCell).join(';')).join('\r\n')
  return saveFile(`aeromile-relatorio-${r.month}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }))
}

export async function exportPDF(r: MonthlyReport, i: Insights, user: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const name = (id: string) => r.programs.find((p) => p.id === id)?.name ?? id
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(15, 23, 42)
  doc.text('AeroMile Intelligence — Relatório mensal', 40, 50)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100, 116, 139)
  doc.text(`${user} · ${r.month} · gerado em ${new Date().toLocaleString('pt-BR')}`, 40, 68)
  autoTable(doc, {
    startY: 85,
    head: [['Indicador', 'Valor', 'Classificação']],
    body: [
      ['Saldo consolidado', fmtInt(i.balance.available), 'REAL'],
      ['Valor estimado da carteira', fmtBRL(i.valueBRL), 'ESTIMADA'],
      ['CPM médio ponderado', fmtBRL(i.weightedCpm), 'REAL'],
      ['Evolução do saldo no mês', fmtInt(r.netPoints), 'HISTÓRICA'],
      ['Pontos adquiridos', fmtInt(r.acquired), 'HISTÓRICA'],
      ['Bônus recebidos', fmtInt(r.bonus), 'HISTÓRICA'],
      ['Gastos com clubes', fmtBRL(r.clubCost), 'HISTÓRICA'],
      ['Emissões realizadas', String(r.issuances), 'HISTÓRICA'],
      ['Economia estimada', fmtBRL(r.saved), 'HISTÓRICA'],
    ],
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 9 },
  })
  autoTable(doc, {
    head: [['Data', 'Programa', 'Tipo', 'Pontos', 'Custo']],
    body: r.rows.length ? r.rows.map((l) => [l.date, name(l.programId), l.type, fmtInt(l.points), fmtBRL(l.costBRL)]) : [['—', 'Sem movimentações', '', '', '']],
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  })
  autoTable(doc, {
    head: [['Próximas oportunidades', 'Benefício', 'Confiança']],
    body: i.recommendations.map((x) => [x.action, fmtBRL(x.benefitBRL), x.confidence]),
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 9 },
    columnStyles: { 0: { cellWidth: 330 } },
  })
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text('Valores ESTIMADOS/SIMULADOS não são cotações reais. Confira regras nos sites oficiais.', 40, doc.internal.pageSize.getHeight() - 30)
  return saveFile(`aeromile-relatorio-${r.month}.pdf`, doc.output('blob'))
}
