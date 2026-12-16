/** Formatação e aritmética monetária com arredondamento seguro (centavos). */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brl0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const dec2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Arredonda para 2 casas evitando erros binários (ex.: 1.005 → 1.01). */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/** Soma valores monetários em centavos inteiros para evitar acúmulo de erro. */
export function sumMoney(values: number[]): number {
  const cents = values.reduce((acc, v) => acc + Math.round((Number.isFinite(v) ? v : 0) * 100), 0)
  return cents / 100
}

export const fmtBRL = (v: number) => brl.format(round2(v))
export const fmtBRL0 = (v: number) => brl0.format(Math.round(v))
export const fmtInt = (v: number) => int.format(Math.round(v))
export const fmtDec = (v: number) => dec2.format(round2(v))
export const fmtPct = (v: number, digits = 0) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`
export const fmtMiles = (v: number) => `${int.format(Math.round(v))}`
/** CPM em R$ por milheiro. */
export const fmtCPM = (v: number) => (Number.isFinite(v) && v > 0 ? `R$ ${dec2.format(v)}` : '—')
