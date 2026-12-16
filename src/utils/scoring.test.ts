import { describe, expect, it } from 'vitest'
import type { Itinerary, PricePoint } from '@/types'
import { advanceScore, bestItinerary, flightPurchaseScore, historyStats, itineraryQuality, recommendationScore, travelValueScore } from './scoring'
import { destinationsCatalog } from '@/data/destinations'

const series = (vals: number[]): PricePoint[] => vals.map((v, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, min: v, avg: v, max: v, milesMin: 30000, quality: 'SIMULADA' }))
const itin = (x: Partial<Itinerary>): Itinerary => ({ id: 'x', airline: 'A', connections: ['GRU'], totalMinutes: 480, connectionMinutes: [120], stops: 1, separateTickets: false, airportChange: false, bagRecheck: false, baggage: '', priceBRL: 3000, miles: 35000, program: 'latampass', quality: 'SIMULADA', ...x })

describe('flight score', () => {
  it('janela ideal pontua alto', () => expect(advanceScore(90).score).toBe(90))
  it('percentil do preço atual', () => {
    expect(historyStats(series([100, 200, 300, 150])).percentile).toBe(33)
  })
  it('preço no fundo da série + boa antecedência = comprar', () => {
    const r = flightPurchaseScore({ daysToDeparture: 90, seasonality: 0.9, history: series([500, 480, 450, 400, 300]), minStops: 1, separateTickets: false })
    expect(r.verdict).toBe('COMPRAR AGORA')
  })
  it('preço no topo pontua baixo', () => {
    const r = flightPurchaseScore({ daysToDeparture: 300, seasonality: 1.2, history: series([300, 320, 350, 400, 500]), minStops: 0, separateTickets: false })
    expect(r.verdict).toBe('EVITAR / PREÇO ELEVADO')
  })
})

describe('itinerário', () => {
  it('bilhetes separados com troca de aeroporto têm risco alto', () => {
    expect(itineraryQuality(itin({ separateTickets: true, airportChange: true, bagRecheck: true, connectionMinutes: [120], totalMinutes: 780 })).risk).toBe('alto')
  })
  it('não recomenda o mais barato quando o risco é desproporcional', () => {
    const r = bestItinerary([itin({ id: 'safe', priceBRL: 3000 }), itin({ id: 'cheap', priceBRL: 2300, separateTickets: true, airportChange: true, bagRecheck: true, connectionMinutes: [100] })])
    expect(r.best.it.id).toBe('safe')
    expect(r.cheapestRejected).toBe(true)
  })
})

describe('travel value score', () => {
  it('relação dinheiro / custo econômico', () => {
    const scl = destinationsCatalog.find((d) => d.id === 'scl')!
    const r = travelValueScore(scl, 20)
    expect(r.economicCost).toBe(38 * 20 + 450)
    expect(r.score).toBeGreaterThan(0)
  })
})

describe('recommendation score', () => {
  it('maior confiança aumenta o score', () => {
    const base = { netBRL: 500, daysToDeadline: 30, effort: 'baixo' as const }
    expect(recommendationScore({ ...base, confidence: 'alta' })).toBeGreaterThan(recommendationScore({ ...base, confidence: 'baixa' }))
  })
})
