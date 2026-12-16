/**
 * Campanhas: HISTÓRICAS (com fonte) e CENÁRIOS SIMULADOS.
 * Nenhum item aqui é uma campanha ativa. Bônus ativos não são inventados: o app só considera
 * "campanha ativa" o que o usuário cadastrar manualmente.
 */
import type { DataQuality } from '@/types'

export interface CampaignRecord {
  id: string
  from: string
  to: string
  bonusPct: number
  capMiles?: number
  period: string
  quality: DataQuality
  source: string
  sourceUrl?: string
  note: string
}

export const campaignHistory: CampaignRecord[] = [
  {
    id: 'h-livelo-smiles-80',
    from: 'livelo',
    to: 'smiles',
    bonusPct: 80,
    period: '2026 (data exata na fonte)',
    quality: 'HISTORICA',
    source: 'Passageiro de Primeira',
    sourceUrl: 'https://passageirodeprimeira.com/?p=557619',
    note: 'Bônus de até 80% (faixas dependem de clube/categoria). Encerrada.',
  },
  {
    id: 'h-esfera-tap',
    from: 'esfera',
    to: 'tap',
    bonusPct: 0,
    period: 'até 29/09/2026',
    quality: 'HISTORICA',
    source: 'Passageiro de Primeira',
    sourceUrl: 'https://passageirodeprimeira.com/?p=566521',
    note: 'Paridade reduzida para TAP Miles&Go. Encerrada.',
  },
]

/** Cenários de bônus usados nas simulações (seção 4.3). */
export const BONUS_SCENARIOS = [0, 30, 50, 80, 100]

/** Presets do simulador global — HIPÓTESES de simulação. */
export const SIMULATION_PRESETS = {
  conservador: { transferBonusPct: 30, usdFactor: 1.05, spendFactor: 0.9 },
  realista: { transferBonusPct: 60, usdFactor: 1, spendFactor: 1 },
  otimista: { transferBonusPct: 100, usdFactor: 0.97, spendFactor: 1.1 },
} as const
