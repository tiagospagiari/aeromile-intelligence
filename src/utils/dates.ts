import { differenceInCalendarDays, differenceInCalendarMonths, format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/** Data "hoje" usada em todo o app. Centralizada para permitir testes determinísticos. */
export const today = () => new Date()

export const toISODate = (d: Date) => format(d, 'yyyy-MM-dd')
export const fmtDate = (iso?: string) => (iso ? format(parseISO(iso), 'dd/MM/yyyy') : '—')
export const fmtDateTime = (iso?: string) => (iso ? format(parseISO(iso), "dd/MM/yyyy 'às' HH:mm") : '—')
export const fmtMonth = (d: Date) => format(d, 'MMM/yy', { locale: ptBR })
export const monthName = (m: number) => format(new Date(2026, m - 1, 1), 'MMMM', { locale: ptBR })

export const daysUntil = (iso: string, from: Date = today()) => differenceInCalendarDays(parseISO(iso), from)

/** Meses completos entre hoje e o 1º dia do mês-alvo (mínimo 0). */
export function monthsUntil(targetMonth: number, targetYear: number, from: Date = today()): number {
  return Math.max(0, differenceInCalendarMonths(new Date(targetYear, targetMonth - 1, 1), from))
}
