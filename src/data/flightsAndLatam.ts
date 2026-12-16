/**
 * Inteligência de voos — dados de DEMONSTRAÇÃO.
 * Não há fonte de tarifas conectada nesta versão. Toda série histórica e todo itinerário abaixo
 * são gerados de forma SINTÉTICA e determinística (mesma entrada → mesma saída) e rotulados como SIMULADA.
 */
import type { Destination, FlightSearch, Itinerary, PricePoint } from '@/types'
import { addDays, format, subDays } from 'date-fns'

export const AIRPORTS = [
  { iata: 'UDI', city: 'Uberlândia' },
  { iata: 'GRU', city: 'São Paulo (Guarulhos)' },
  { iata: 'VCP', city: 'Campinas' },
  { iata: 'CNF', city: 'Belo Horizonte' },
  { iata: 'BSB', city: 'Brasília' },
  { iata: 'UBA', city: 'Uberaba' },
]

/** Gerador pseudoaleatório determinístico (mulberry32). */
export function seeded(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7)

/** Série SINTÉTICA de 120 dias de observações para a rota, ancorada no preço de referência estimado. */
export function syntheticPriceHistory(dest: Destination, search: FlightSearch, endDate: Date): PricePoint[] {
  const rnd = seeded(hash(`${search.origin}-${dest.iata}-${search.month}-${search.year}`))
  const base = dest.cashReferenceBRL * dest.septemberSeasonality * (search.cabin === 'executiva' ? 3 : 1)
  const milesBase = search.cabin === 'executiva' ? dest.milesBusinessRT : dest.milesEconomyRT
  const out: PricePoint[] = []
  let level = 1
  for (let i = 119; i >= 0; i--) {
    level = Math.min(1.35, Math.max(0.75, level + (rnd() - 0.5) * 0.06))
    const avg = Math.round(base * level)
    const min = Math.round(avg * (0.78 + rnd() * 0.08))
    const max = Math.round(avg * (1.18 + rnd() * 0.15))
    const milesMin = Math.round((milesBase * (0.85 + level * 0.2)) / 500) * 500
    out.push({ date: format(subDays(endDate, i), 'yyyy-MM-dd'), min, avg, max, milesMin, quality: 'SIMULADA' })
  }
  return out
}

/** Projeção de curto prazo (14 dias) com banda — PROJETADA a partir da série sintética (média móvel + desvio). */
export function shortTermProjection(history: PricePoint[], days = 14) {
  const last = history.slice(-30)
  const mean = last.reduce((a, p) => a + p.min, 0) / last.length
  const sd = Math.sqrt(last.reduce((a, p) => a + (p.min - mean) ** 2, 0) / last.length)
  const lastDate = new Date(history[history.length - 1].date + 'T12:00:00')
  return Array.from({ length: days }, (_, i) => ({
    date: format(addDays(lastDate, i + 1), 'yyyy-MM-dd'),
    expected: Math.round(mean),
    low: Math.round(mean - 1.28 * sd),
    high: Math.round(mean + 1.28 * sd),
  }))
}

/** Itinerários SIMULADOS para a rota (estrutura realista para UDI, que exige conexão). */
export function simulatedItineraries(dest: Destination, search: FlightSearch): Itinerary[] {
  const rnd = seeded(hash(`it-${search.origin}-${dest.iata}`))
  const cabinMult = search.cabin === 'executiva' ? 3 : 1
  const base = dest.cashReferenceBRL * cabinMult
  const miles = search.cabin === 'executiva' ? dest.milesBusinessRT : dest.milesEconomyRT
  const hub = dest.region === 'América Central' || dest.region === 'México' || dest.region === 'Caribe' ? 'PTY' : 'GRU'
  const mk = (i: Partial<Itinerary> & Pick<Itinerary, 'id' | 'airline' | 'connections'>): Itinerary => ({
    totalMinutes: 480,
    connectionMinutes: [],
    stops: i.connections.length,
    separateTickets: false,
    airportChange: false,
    bagRecheck: false,
    baggage: search.baggage ? '1 × 23 kg incluída' : 'Somente bagagem de mão',
    priceBRL: base,
    miles,
    program: 'latampass',
    quality: 'SIMULADA',
    ...i,
  })
  return [
    mk({ id: 'it1', airline: 'LATAM', connections: ['GRU'], totalMinutes: 560 + Math.round(rnd() * 60), connectionMinutes: [130], priceBRL: Math.round(base * 1.02), miles, program: 'latampass' }),
    mk({ id: 'it2', airline: 'GOL + parceira', connections: ['GRU'], totalMinutes: 600 + Math.round(rnd() * 90), connectionMinutes: [75], priceBRL: Math.round(base * 0.95), miles: Math.round(miles * 0.9), program: 'smiles' }),
    mk({ id: 'it3', airline: 'Azul + LATAM (bilhetes separados)', connections: ['VCP', 'GRU'], totalMinutes: 780, connectionMinutes: [200, 150], separateTickets: true, airportChange: true, bagRecheck: true, priceBRL: Math.round(base * 0.78), miles: Math.round(miles * 0.85), program: 'azul' }),
    mk({ id: 'it4', airline: hub === 'PTY' ? 'Copa' : 'LATAM', connections: hub === 'PTY' ? ['GRU', 'PTY'] : ['CNF', 'GRU'], totalMinutes: 900, connectionMinutes: [55, 95], priceBRL: Math.round(base * 0.88), miles: Math.round(miles * 1.05), program: hub === 'PTY' ? 'connectmiles' : 'latampass' }),
  ]
}
