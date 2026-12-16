import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { compareScenarios, simulateGoal } from '@/engine/scenarios'
import { buildPlan } from '@/engine/plan'
import { useAppStore } from '@/store/useAppStore'

function useScenarioInput() {
  return useAppStore(
    useShallow((s) => ({
      programs: s.programs,
      ledger: s.ledger,
      profile: s.profile,
      simulation: s.simulation,
      goal: s.goal,
      valuations: s.valuations,
      marketPurchaseCPM: s.marketPurchaseCPM,
      activeCampaigns: s.activeCampaigns,
      scoreWeights: s.scoreWeights,
      flightSearch: s.flightSearch,
    })),
  )
}

/** Resultado do simulador para os parâmetros atuais. */
export function useGoalSimulation() {
  const input = useScenarioInput()
  return useMemo(() => simulateGoal(input), [input])
}

/** Os três cenários (cauteloso, provável, otimista) a partir do perfil real. */
export function useScenarioComparison() {
  const input = useScenarioInput()
  return useMemo(() => compareScenarios(input), [input])
}

export function usePlan() {
  const input = useScenarioInput()
  return useMemo(() => buildPlan(input), [input])
}
