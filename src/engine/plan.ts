/**
 * Plano mês a mês até a viagem. Função pura: gera passos a partir da carteira, da meta e da simulação.
 * Os passos são sugestões de organização, não promessas de bônus ou tarifas.
 */
import { addMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { destinationsCatalog } from '@/data/destinations'
import { fmtInt } from '@/utils/currency'
import { monthsUntil } from '@/utils/dates'
import { goalReachedAt, goalTimeline, monthlyAccrual, type ScenarioInput } from './scenarios'
import { planTransfers } from './intelligence'

export type PlanKind = 'acao' | 'marco' | 'rotina' | 'pessoal'

export interface PlanStep {
  id: string
  /** yyyy-MM */
  month: string
  title: string
  detail: string
  kind: PlanKind
  link?: string
}

export interface CustomTask {
  id: string
  month: string
  title: string
}

export const monthKey = (d: Date) => format(d, 'yyyy-MM')
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  const s = format(new Date(y, m - 1, 1), "MMMM 'de' yyyy", { locale: ptBR })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function buildPlan(input: ScenarioInput, now = new Date()): PlanStep[] {
  const { goal } = input
  const months = Math.max(1, monthsUntil(goal.targetMonth, goal.targetYear, now))
  const target = input.programs.find((p) => p.id === goal.targetProgram)?.name ?? goal.targetProgram
  const dest = destinationsCatalog.find((d) => d.id === goal.destinationId)
  const steps: PlanStep[] = []
  const at = (m: number) => monthKey(addMonths(now, m))

  steps.push({ id: 'start-balances', month: at(0), kind: 'acao', title: 'Conferir os saldos de pontos', detail: 'Abra os apps dos programas e confirme se os saldos no AeroMile estão iguais.', link: '/carteira' })
  steps.push({ id: 'start-alert', month: at(0), kind: 'acao', title: `Ligar alerta de bônus para ${target}`, detail: 'Assim você fica sabendo quando houver campanha de transferência com bônus.', link: '/alertas' })

  // Saldos abaixo do mínimo
  for (const l of planTransfers(input, goal.targetProgram, 0).filter((x) => !x.eligible && x.route?.minPoints)) {
    steps.push({
      id: `min-${l.from}`,
      month: at(0),
      kind: 'acao',
      title: `Decidir o que fazer com ${fmtInt(l.points)} pontos ${l.fromName}`,
      detail: `Para ir para ${target} é preciso ter pelo menos ${fmtInt(l.route!.minPoints!)}. Faltam ${fmtInt(l.route!.minPoints! - l.points)}.`,
      link: '/transferencias',
    })
  }

  // Rotina mensal
  const acc = monthlyAccrual(input, input.profile)
  for (let m = 1; m < months; m++) {
    steps.push({
      id: `routine-${at(m)}`,
      month: at(m),
      kind: 'rotina',
      title: 'Atualizar saldo do mês',
      detail: acc.total > 0 ? `Previsão de +${fmtInt(acc.total)} pontos com o seu cartão.` : 'Registre os pontos que entraram.',
      link: '/carteira',
    })
  }

  // Marco: meta atingida (sem bônus, com o perfil real)
  const tl = goalTimeline(input, { ...input.profile, transferBonusPct: 0 }, now)
  const reached = goalReachedAt(tl, goal.targetMiles)
  if (reached) {
    steps.push({
      id: 'goal-reached',
      month: at(reached.month),
      kind: 'marco',
      title: reached.month === 0 ? 'Você já tem pontos para a meta' : `Previsão: pontos suficientes para a meta`,
      detail: `${fmtInt(reached.miles)} milhas ${target} possíveis mesmo sem bônus.`,
    })
    steps.push({
      id: 'search-flight',
      month: at(Math.min(reached.month, months - 1)),
      kind: 'acao',
      title: dest ? `Começar a procurar passagem para ${dest.city}` : 'Começar a procurar passagem',
      detail: 'Compare datas e o custo em milhas e em dinheiro antes de transferir.',
      link: '/voos',
    })
  } else {
    steps.push({ id: 'goal-gap', month: at(0), kind: 'acao', title: 'Planejar como completar as milhas', detail: 'No ritmo atual a meta não é atingida a tempo. Use o Simulador para testar bônus e gasto.', link: '/simulador' })
  }

  steps.push({
    id: 'transfer',
    month: at(Math.max(0, months - 2)),
    kind: 'acao',
    title: `Transferir os pontos para ${target}`,
    detail: 'Faça a transferência só quando for emitir e, de preferência, com uma campanha de bônus ativa.',
    link: '/transferencias',
  })
  steps.push({ id: 'trip', month: at(months), kind: 'marco', title: dest ? `Viagem para ${dest.city}` : 'Viagem', detail: `Meta: ${fmtInt(goal.targetMiles)} milhas ${target}.` })

  return steps
}
