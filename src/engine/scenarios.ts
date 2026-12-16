/**
 * Cenários "E se...?" — funções puras que alimentam o Simulador, o Início e o Plano.
 * Nenhuma tarifa ou bônus real é inventado: bônus aqui são sempre hipóteses do usuário.
 */
import { addMonths } from 'date-fns'
import type { LoyaltyProgram, SimulationParams } from '@/types'
import { cardsCatalog, clubsCatalog } from '@/data/cardsStrategy'
import { SIMULATION_PRESETS } from '@/data/simulatedCampaigns'
import { pointsPerMonth } from '@/utils/calculations'
import { monthsUntil } from '@/utils/dates'
import { planTransfers } from './intelligence'
import type { AppState } from '@/store/useAppStore'

export type ScenarioInput = Pick<
  AppState,
  'programs' | 'ledger' | 'profile' | 'simulation' | 'goal' | 'valuations' | 'marketPurchaseCPM' | 'activeCampaigns' | 'scoreWeights' | 'flightSearch'
>

export interface TimelinePoint {
  /** 0 = hoje */
  month: number
  date: Date
  /** Pontos transferíveis acumulados (todos os programas). */
  points: number
  /** Milhas no programa da meta se tudo o que for elegível for transferido nesse mês. */
  miles: number
}

/** Acúmulo mensal por programa (cartão + clubes ativos) para os parâmetros dados. */
export function monthlyAccrual(input: ScenarioInput, sim: Pick<SimulationParams, 'monthlySpendBRL' | 'usdRate'>) {
  const card = cardsCatalog.find((c) => c.id === input.profile.currentCardId) ?? cardsCatalog[0]
  const byProgram: Record<string, number> = {}
  const organic = pointsPerMonth(sim.monthlySpendBRL, sim.usdRate, card.pointsPerUSD)
  byProgram[card.program] = (byProgram[card.program] ?? 0) + organic
  for (const c of clubsCatalog.filter((c) => input.profile.activeClubIds.includes(c.id))) byProgram[c.program] = (byProgram[c.program] ?? 0) + c.pointsPerMonth
  const total = Object.values(byProgram).reduce((a, b) => a + b, 0)
  return { byProgram, total, cardProgram: card.program, cardName: card.name }
}

/** Saldos projetados após `m` meses de acúmulo. */
export function programsAfter(programs: LoyaltyProgram[], byProgram: Record<string, number>, m: number): LoyaltyProgram[] {
  return programs.map((p) => (byProgram[p.id] ? { ...p, balance: p.balance + Math.floor(byProgram[p.id] * m) } : p))
}

/** Milhas atingíveis no programa-meta a partir de um conjunto de saldos. */
export function achievableMiles(input: ScenarioInput, programs: LoyaltyProgram[], bonusPct: number) {
  const target = input.goal.targetProgram
  const plan = planTransfers({ ...input, programs }, target, bonusPct)
  const own = programs.find((p) => p.id === target)?.balance ?? 0
  return { miles: plan.reduce((a, l) => a + l.totalMiles, 0) + own, plan }
}

/** Linha do tempo mês a mês até o mês da meta (inclusive), para um bônus e parâmetros dados. */
export function goalTimeline(input: ScenarioInput, params: Pick<SimulationParams, 'monthlySpendBRL' | 'usdRate' | 'transferBonusPct'>, now = new Date()): TimelinePoint[] {
  const months = Math.max(1, monthsUntil(input.goal.targetMonth, input.goal.targetYear, now))
  const acc = monthlyAccrual(input, params)
  const out: TimelinePoint[] = []
  for (let m = 0; m <= months; m++) {
    const progs = programsAfter(input.programs, acc.byProgram, m)
    const points = progs.filter((p) => p.transferable).reduce((a, p) => a + Math.max(0, p.balance - p.blocked), 0)
    out.push({ month: m, date: addMonths(now, m), points, miles: achievableMiles(input, progs, params.transferBonusPct).miles })
  }
  return out
}

/** Primeiro mês em que a meta é atingida (ou null). */
export function goalReachedAt(timeline: TimelinePoint[], targetMiles: number): TimelinePoint | null {
  return timeline.find((t) => t.miles >= targetMiles) ?? null
}

export type ScenarioKey = 'conservador' | 'realista' | 'otimista'
export const SCENARIO_LABEL: Record<ScenarioKey, string> = { conservador: 'Cauteloso', realista: 'Provável', otimista: 'Otimista' }

/** Compara os três cenários pré-definidos a partir do perfil real. */
export function compareScenarios(input: ScenarioInput, now = new Date()) {
  return (Object.keys(SIMULATION_PRESETS) as ScenarioKey[]).map((key) => {
    const p = SIMULATION_PRESETS[key]
    const params = { transferBonusPct: p.transferBonusPct, usdRate: input.profile.usdRate * p.usdFactor, monthlySpendBRL: input.profile.monthlySpendBRL * p.spendFactor }
    const timeline = goalTimeline(input, params, now)
    const reached = goalReachedAt(timeline, input.goal.targetMiles)
    return { key, label: SCENARIO_LABEL[key], params, timeline, reached, final: timeline[timeline.length - 1] }
  })
}

/** Resultado do simulador para os parâmetros atuais, com e sem bônus. */
export function simulateGoal(input: ScenarioInput, now = new Date()) {
  const sim = input.simulation
  const timeline = goalTimeline(input, sim, now)
  const noBonus = goalTimeline(input, { ...sim, transferBonusPct: 0 }, now)
  const reached = goalReachedAt(timeline, input.goal.targetMiles)
  const final = timeline[timeline.length - 1]
  const finalNoBonus = noBonus[noBonus.length - 1]
  const acc = monthlyAccrual(input, sim)
  return {
    timeline,
    noBonus,
    reached,
    final,
    bonusGain: final.miles - finalNoBonus.miles,
    surplus: final.miles - input.goal.targetMiles,
    monthly: acc.total,
    cardProgram: acc.cardProgram,
    cardName: acc.cardName,
    status: reached ? (reached.month === 0 ? 'ja' : 'no_prazo') : 'fora',
  } as const
}
