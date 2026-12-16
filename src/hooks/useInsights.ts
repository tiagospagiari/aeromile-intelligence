import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { computeInsights } from '@/engine/intelligence'
import { useAppStore } from '@/store/useAppStore'

/** Insights derivados (recalculados imediatamente quando a carteira ou o simulador mudam). */
export function useInsights() {
  const input = useAppStore(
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
  return useMemo(() => computeInsights(input), [input])
}
