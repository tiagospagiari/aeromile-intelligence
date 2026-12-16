/**
 * Catálogo de destinos LATAM.
 * Milhas, taxas e preços são ESTIMATIVAS de referência (faixas típicas de emissões saindo do Brasil,
 * baixa/média temporada) e NÃO são cotações em tempo real. Ajuste conforme suas pesquisas.
 */
import type { Destination, Provenance } from '@/types'

const est: Provenance = {
  quality: 'ESTIMADA',
  source: 'Faixas de referência baseadas em promoções publicadas (ex.: Passageiro de Primeira, Melhores Destinos) — não são cotações',
  sourceUrl: 'https://passageirodeprimeira.com/chile-milhas-pontos/',
  referenceDate: '2026-12-16',
  confidence: 'baixa',
}

type D = Omit<Destination, 'provenance'>
const d = (x: D): Destination => ({ ...x, provenance: est })

export const ORIGIN = { iata: 'UDI', city: 'Uberlândia', lat: -18.88, lon: -48.23 }

export const destinationsCatalog: Destination[] = [
  d({ id: 'scl', iata: 'SCL', city: 'Santiago', country: 'Chile', region: 'Cone Sul', lat: -33.39, lon: -70.79, milesEconomyRT: 38000, milesBusinessRT: 110000, taxesBRL: 450, cashReferenceBRL: 2900, lodgingPerNightBRL: 420, septemberSeasonality: 0.95, bestProgram: 'latampass', palette: ['#1E3A8A', '#64748B'], motif: 'mountain' }),
  d({ id: 'eze', iata: 'EZE', city: 'Buenos Aires', country: 'Argentina', region: 'Cone Sul', lat: -34.82, lon: -58.54, milesEconomyRT: 32000, milesBusinessRT: 90000, taxesBRL: 420, cashReferenceBRL: 2400, lodgingPerNightBRL: 350, septemberSeasonality: 0.95, bestProgram: 'smiles', palette: ['#3B82F6', '#1E3A8A'], motif: 'city' }),
  d({ id: 'brc', iata: 'BRC', city: 'Bariloche', country: 'Argentina', region: 'Cone Sul', lat: -41.15, lon: -71.16, milesEconomyRT: 48000, milesBusinessRT: 130000, taxesBRL: 520, cashReferenceBRL: 3800, lodgingPerNightBRL: 480, septemberSeasonality: 1.05, bestProgram: 'smiles', palette: ['#0F172A', '#3B82F6'], motif: 'mountain' }),
  d({ id: 'mdz', iata: 'MDZ', city: 'Mendoza', country: 'Argentina', region: 'Cone Sul', lat: -32.83, lon: -68.79, milesEconomyRT: 45000, milesBusinessRT: 120000, taxesBRL: 500, cashReferenceBRL: 3400, lodgingPerNightBRL: 380, septemberSeasonality: 0.9, bestProgram: 'smiles', palette: ['#7C2D12', '#D97706'], motif: 'desert' }),
  d({ id: 'mvd', iata: 'MVD', city: 'Montevidéu', country: 'Uruguai', region: 'Cone Sul', lat: -34.84, lon: -56.03, milesEconomyRT: 32000, milesBusinessRT: 90000, taxesBRL: 430, cashReferenceBRL: 2500, lodgingPerNightBRL: 400, septemberSeasonality: 0.9, bestProgram: 'smiles', palette: ['#0369A1', '#38BDF8'], motif: 'sea' }),
  d({ id: 'lim', iata: 'LIM', city: 'Lima', country: 'Peru', region: 'Andes', lat: -12.02, lon: -77.11, milesEconomyRT: 45000, milesBusinessRT: 120000, taxesBRL: 550, cashReferenceBRL: 3300, lodgingPerNightBRL: 380, septemberSeasonality: 1, bestProgram: 'latampass', palette: ['#B45309', '#F59E0B'], motif: 'city' }),
  d({ id: 'cuz', iata: 'CUZ', city: 'Cusco', country: 'Peru', region: 'Andes', lat: -13.54, lon: -71.94, milesEconomyRT: 58000, milesBusinessRT: 150000, taxesBRL: 650, cashReferenceBRL: 4300, lodgingPerNightBRL: 320, septemberSeasonality: 1.1, bestProgram: 'latampass', palette: ['#065F46', '#10B981'], motif: 'mountain' }),
  d({ id: 'bog', iata: 'BOG', city: 'Bogotá', country: 'Colômbia', region: 'Andes', lat: 4.7, lon: -74.15, milesEconomyRT: 55000, milesBusinessRT: 140000, taxesBRL: 600, cashReferenceBRL: 3600, lodgingPerNightBRL: 330, septemberSeasonality: 0.95, bestProgram: 'latampass', palette: ['#166534', '#4ADE80'], motif: 'mountain' }),
  d({ id: 'pty', iata: 'PTY', city: 'Cidade do Panamá', country: 'Panamá', region: 'América Central', lat: 9.07, lon: -79.38, milesEconomyRT: 55000, milesBusinessRT: 140000, taxesBRL: 650, cashReferenceBRL: 3700, lodgingPerNightBRL: 450, septemberSeasonality: 0.95, bestProgram: 'connectmiles', palette: ['#0E7490', '#22D3EE'], motif: 'city' }),
  d({ id: 'ctg', iata: 'CTG', city: 'Cartagena', country: 'Colômbia', region: 'Caribe', lat: 10.44, lon: -75.51, milesEconomyRT: 65000, milesBusinessRT: 160000, taxesBRL: 700, cashReferenceBRL: 4200, lodgingPerNightBRL: 520, septemberSeasonality: 0.9, bestProgram: 'latampass', palette: ['#BE185D', '#F59E0B'], motif: 'sea' }),
  d({ id: 'adz', iata: 'ADZ', city: 'San Andrés', country: 'Colômbia', region: 'Caribe', lat: 12.58, lon: -81.71, milesEconomyRT: 72000, milesBusinessRT: 170000, taxesBRL: 750, cashReferenceBRL: 4800, lodgingPerNightBRL: 480, septemberSeasonality: 0.9, bestProgram: 'latampass', palette: ['#0891B2', '#67E8F9'], motif: 'sea' }),
  d({ id: 'mex', iata: 'MEX', city: 'Cidade do México', country: 'México', region: 'México', lat: 19.44, lon: -99.07, milesEconomyRT: 80000, milesBusinessRT: 200000, taxesBRL: 800, cashReferenceBRL: 4600, lodgingPerNightBRL: 400, septemberSeasonality: 0.95, bestProgram: 'connectmiles', palette: ['#9F1239', '#FB7185'], motif: 'city' }),
  d({ id: 'cun', iata: 'CUN', city: 'Cancún', country: 'México', region: 'México', lat: 21.04, lon: -86.87, milesEconomyRT: 85000, milesBusinessRT: 210000, taxesBRL: 850, cashReferenceBRL: 5000, lodgingPerNightBRL: 650, septemberSeasonality: 0.85, bestProgram: 'connectmiles', palette: ['#0284C7', '#5EEAD4'], motif: 'sea' }),
  d({ id: 'puj', iata: 'PUJ', city: 'Punta Cana', country: 'República Dominicana', region: 'Caribe', lat: 18.57, lon: -68.36, milesEconomyRT: 80000, milesBusinessRT: 200000, taxesBRL: 850, cashReferenceBRL: 5200, lodgingPerNightBRL: 700, septemberSeasonality: 0.85, bestProgram: 'connectmiles', palette: ['#0F766E', '#5EEAD4'], motif: 'sea' }),
]

export const REGIONS = ['Cone Sul', 'Andes', 'América Central', 'Caribe', 'México'] as const
