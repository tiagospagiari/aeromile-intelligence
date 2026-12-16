/**
 * Modelos de pontuação explicáveis: cada score devolve os fatores, seus pesos e a justificativa.
 */
import type { Confidence, Destination, Itinerary, PricePoint, ScoreWeights } from '@/types'
import { round2 } from './currency'

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v))

export interface Factor {
  id: string
  label: string
  score: number
  weight: number
  explanation: string
}

// ---------------------------------------------------------------- Flight Purchase Intelligence Score

export type FlightVerdict = 'COMPRAR AGORA' | 'AGUARDAR / MONITORAR' | 'EVITAR / PREÇO ELEVADO'

export const DEFAULT_FLIGHT_WEIGHTS = { advance: 0.3, seasonality: 0.2, history: 0.35, complexity: 0.15 }

export function advanceScore(daysToDeparture: number): { score: number; text: string } {
  const d = daysToDeparture
  if (d < 0) return { score: 0, text: 'Data já passou.' }
  if (d < 14) return { score: 15, text: `${d} dias: compra de última hora costuma ter menos inventário barato.` }
  if (d < 30) return { score: 35, text: `${d} dias: janela curta; tarifas promocionais tendem a já ter sido consumidas.` }
  if (d < 45) return { score: 60, text: `${d} dias: ainda há opções, mas a janela ideal está fechando.` }
  if (d <= 150) return { score: 90, text: `${d} dias: dentro da janela de 45–150 dias, usual para rotas regionais internacionais.` }
  if (d <= 240) return { score: 65, text: `${d} dias: antecedência boa; promoções pontuais ainda podem surgir.` }
  return { score: 45, text: `${d} dias: muito cedo; vale monitorar e reservar quando surgir promoção.` }
}

export function seasonalityScore(multiplier: number): { score: number; text: string } {
  const score = clamp(Math.round(100 - (multiplier - 0.8) * 200))
  const label = multiplier <= 0.92 ? 'baixa' : multiplier <= 1.02 ? 'média' : 'alta'
  return { score, text: `Fator sazonal estimado ${multiplier.toFixed(2)} (temporada ${label}) para o mês escolhido.` }
}

/** Percentil do preço atual na série e volatilidade (coeficiente de variação). */
export function historyStats(history: PricePoint[]) {
  const mins = history.map((p) => p.min)
  const current = mins[mins.length - 1]
  const below = mins.filter((m) => m < current).length
  const percentile = mins.length > 1 ? Math.round((below / (mins.length - 1)) * 100) : 50
  const mean = mins.reduce((a, b) => a + b, 0) / mins.length
  const sd = Math.sqrt(mins.reduce((a, m) => a + (m - mean) ** 2, 0) / mins.length)
  return {
    current,
    lowest: Math.min(...mins),
    highest: Math.max(...mins),
    mean: Math.round(mean),
    percentile,
    volatilityPct: round2((sd / mean) * 100),
    probLowerLater: round2(percentile / 100),
    changePct: mins.length > 7 ? round2(((current - mins[mins.length - 8]) / mins[mins.length - 8]) * 100) : 0,
  }
}

export function historyScore(history: PricePoint[]) {
  const s = historyStats(history)
  return {
    score: clamp(100 - s.percentile),
    text: `Preço atual no percentil ${s.percentile} da série (0 = mais barato observado). ${s.percentile}% das observações foram menores; volatilidade ${s.volatilityPct}%.`,
    stats: s,
  }
}

export function complexityScore(stops: number, separateTickets: boolean): { score: number; text: string } {
  const score = clamp(50 + stops * 15 + (separateTickets ? 10 : 0))
  return {
    score,
    text: `${stops} conexão(ões)${separateTickets ? ' e bilhetes separados' : ''}: rotas com menos opções tendem a esgotar o inventário barato antes, favorecendo compra antecipada.`,
  }
}

export function flightPurchaseScore(input: {
  daysToDeparture: number
  seasonality: number
  history: PricePoint[]
  minStops: number
  separateTickets: boolean
  weights?: typeof DEFAULT_FLIGHT_WEIGHTS
}) {
  const w = input.weights ?? DEFAULT_FLIGHT_WEIGHTS
  const a = advanceScore(input.daysToDeparture)
  const s = seasonalityScore(input.seasonality)
  const h = historyScore(input.history)
  const c = complexityScore(input.minStops, input.separateTickets)
  const factors: Factor[] = [
    { id: 'advance', label: 'Antecedência', score: a.score, weight: w.advance, explanation: a.text },
    { id: 'seasonality', label: 'Sazonalidade', score: s.score, weight: w.seasonality, explanation: s.text },
    { id: 'history', label: 'Histórico e volatilidade', score: h.score, weight: w.history, explanation: h.text },
    { id: 'complexity', label: 'Complexidade da rota', score: c.score, weight: w.complexity, explanation: c.text },
  ]
  const totalW = factors.reduce((acc, f) => acc + f.weight, 0) || 1
  const score = Math.round(factors.reduce((acc, f) => acc + f.score * f.weight, 0) / totalW)
  const verdict: FlightVerdict = score >= 70 ? 'COMPRAR AGORA' : score >= 45 ? 'AGUARDAR / MONITORAR' : 'EVITAR / PREÇO ELEVADO'
  return { score, verdict, factors, stats: h.stats }
}

// ---------------------------------------------------------------- Qualidade do itinerário

export function itineraryQuality(it: Itinerary) {
  const penalties: { label: string; points: number }[] = []
  const hours = it.totalMinutes / 60
  if (hours > 6) penalties.push({ label: `Tempo total ${hours.toFixed(1)} h`, points: Math.round((hours - 6) * 3) })
  it.connectionMinutes.forEach((m, i) => {
    const minimum = it.separateTickets || it.airportChange ? 180 : 60
    if (m < minimum) penalties.push({ label: `Conexão ${i + 1} apertada (${m} min, mínimo prudente ${minimum})`, points: 20 })
    else if (m < minimum * 1.5) penalties.push({ label: `Conexão ${i + 1} justa (${m} min)`, points: 8 })
  })
  if (it.airportChange) penalties.push({ label: 'Troca de aeroporto', points: 20 })
  if (it.separateTickets) penalties.push({ label: 'Bilhetes separados (sem proteção de conexão)', points: 25 })
  if (it.bagRecheck) penalties.push({ label: 'Retirada e novo despacho de bagagem', points: 10 })
  penalties.push({ label: `${it.stops} escala(s)`, points: it.stops * 5 })
  const score = clamp(100 - penalties.reduce((a, p) => a + p.points, 0))
  const risk: 'baixo' | 'moderado' | 'alto' = score >= 70 ? 'baixo' : score >= 50 ? 'moderado' : 'alto'
  return { score, risk, penalties }
}

/** Escolhe o itinerário com melhor custo ajustado por risco; não recomenda o mais barato se o risco for desproporcional. */
export function bestItinerary(items: Itinerary[]) {
  const scored = items.map((it) => {
    const q = itineraryQuality(it)
    const riskAdjusted = Math.round(it.priceBRL * (1 + (100 - q.score) / 200))
    return { it, q, riskAdjusted }
  })
  const eligible = scored.filter((s) => s.q.risk !== 'alto')
  const pool = eligible.length ? eligible : scored
  const best = pool.reduce((a, b) => (b.riskAdjusted < a.riskAdjusted ? b : a))
  const cheapest = scored.reduce((a, b) => (b.it.priceBRL < a.it.priceBRL ? b : a))
  return { scored, best, cheapest, cheapestRejected: cheapest.it.id !== best.it.id && cheapest.q.risk === 'alto' }
}

// ---------------------------------------------------------------- Travel Value Score

export function travelValueScore(d: Destination, acquisitionCpm: number, cabin: 'economica' | 'executiva' = 'economica') {
  const miles = cabin === 'executiva' ? d.milesBusinessRT : d.milesEconomyRT
  const cash = (cabin === 'executiva' ? d.cashReferenceBRL * 3 : d.cashReferenceBRL) * d.septemberSeasonality
  const economicCost = (miles / 1000) * acquisitionCpm + d.taxesBRL
  const ratio = economicCost > 0 ? cash / economicCost : 0
  const implicitCpm = miles > 0 ? round2(((cash - d.taxesBRL) / miles) * 1000) : 0
  return { score: clamp(Math.round((ratio / 3) * 100)), ratio: round2(ratio), economicCost: round2(economicCost), cash: round2(cash), implicitCpm }
}

// ---------------------------------------------------------------- Score de recomendações

export const DEFAULT_SCORE_WEIGHTS: ScoreWeights = { financial: 0.45, confidence: 0.25, urgency: 0.2, effort: 0.1 }

const confidenceValue: Record<Confidence, number> = { alta: 100, media: 60, baixa: 30 }

export function recommendationScore(
  r: { netBRL: number; confidence: Confidence; daysToDeadline: number; effort: 'baixo' | 'medio' | 'alto' },
  w: ScoreWeights = DEFAULT_SCORE_WEIGHTS,
) {
  const financial = clamp((Math.abs(r.netBRL) / 1500) * 100)
  const confidence = confidenceValue[r.confidence]
  const urgency = clamp(100 - Math.max(0, r.daysToDeadline) / 3)
  const effort = r.effort === 'baixo' ? 100 : r.effort === 'medio' ? 60 : 25
  const total = w.financial + w.confidence + w.urgency + w.effort || 1
  return Math.round((financial * w.financial + confidence * w.confidence + urgency * w.urgency + effort * w.effort) / total)
}
