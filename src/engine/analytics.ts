/** Análises simples para a tela "Análises". Funções puras. */
import { transferRoutes } from '@/data/loyaltyPrograms'
import { BONUS_SCENARIOS } from '@/data/simulatedCampaigns'
import { round2 } from '@/utils/currency'
import { achievableMiles, type ScenarioInput } from './scenarios'
import { isUsableRoute } from './valuation'

/** Para cada companhia aérea: quantas milhas e quanto valeriam se TODOS os pontos elegíveis fossem para ela (sem bônus). */
export function destinationValues(input: ScenarioInput) {
  const sources = input.programs.filter((p) => p.transferable && p.balance > 0)
  const targets = [...new Set(transferRoutes.filter((r) => isUsableRoute(r) && r.to !== 'emissao').map((r) => r.to))]
  return targets
    .map((to) => {
      let miles = 0
      const blockedBy: string[] = []
      for (const p of sources) {
        const r = transferRoutes.find((x) => x.from === p.id && x.to === to && isUsableRoute(x))
        if (!r) continue
        const pts = Math.max(0, p.balance - p.blocked)
        if (r.minPoints && pts < r.minPoints) {
          blockedBy.push(p.name)
          continue
        }
        miles += Math.floor(pts / r.ratio)
      }
      const per = input.valuations[to] ?? 0
      const name = input.programs.find((p) => p.id === to)?.name ?? to
      return { id: to, name, miles, valueBRL: round2((miles * per) / 1000), valuePerThousand: per, blockedBy }
    })
    .filter((x) => x.miles > 0)
    .sort((a, b) => b.valueBRL - a.valueBRL)
}

/** Milhas no programa da meta hoje, para cada bônus de referência. */
export function bonusEffect(input: ScenarioInput) {
  return BONUS_SCENARIOS.map((b) => ({ bonus: b, miles: achievableMiles(input, input.programs, b).miles }))
}
