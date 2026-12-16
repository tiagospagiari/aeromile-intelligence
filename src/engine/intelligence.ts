/**
 * AeroMile Intelligence Engine — consolida carteira, simulação, cartões, clubes, destinos e voos
 * e produz métricas e recomendações explicáveis. Função pura: mesma entrada → mesma saída.
 */
import type { CreditCard, DataQuality, Destination, LoyaltyClub, Recommendation, TransferRoute } from '@/types'
import type { AppState } from '@/store/useAppStore'
import { transferRoutes } from '@/data/loyaltyPrograms'
import { cardsCatalog, clubsCatalog } from '@/data/cardsStrategy'
import { destinationsCatalog } from '@/data/destinations'
import { SIMULATION_PRESETS } from '@/data/simulatedCampaigns'
import {
  clubCpm,
  consolidatedBalance,
  cpm,
  issuanceGap,
  monthlyProjection,
  netAnnualFee,
  pointsPerMonth,
  portfolioValue,
  purchaseCost,
  transferWithBonus,
  upgradeAnalysis,
} from '@/utils/calculations'
import { fmtBRL, fmtCPM, fmtInt, round2 } from '@/utils/currency'
import { daysUntil, monthsUntil, toISODate } from '@/utils/dates'
import { recommendationScore } from '@/utils/scoring'
import { isUsableRoute, programValuePerThousand } from './valuation'

type EngineInput = Pick<
  AppState,
  'programs' | 'ledger' | 'profile' | 'simulation' | 'goal' | 'valuations' | 'marketPurchaseCPM' | 'activeCampaigns' | 'scoreWeights' | 'flightSearch'
>

export interface TransferPlanLine {
  from: string
  fromName: string
  points: number
  route?: TransferRoute
  eligible: boolean
  reason: string
  baseMiles: number
  bonusMiles: number
  totalMiles: number
}

export function planTransfers(input: EngineInput, targetProgram: string, bonusPct: number, routes = transferRoutes): TransferPlanLine[] {
  return input.programs
    .filter((p) => p.transferable && p.balance > 0)
    .map((p) => {
      const route = routes.find((r) => r.from === p.id && r.to === targetProgram)
      if (!route) return { from: p.id, fromName: p.name, points: p.balance, eligible: false, reason: 'Sem rota de transferência conhecida', baseMiles: 0, bonusMiles: 0, totalMiles: 0 }
      if (!isUsableRoute(route)) return { from: p.id, fromName: p.name, points: p.balance, route, eligible: false, reason: 'Rota não confirmada — fora do cálculo', baseMiles: 0, bonusMiles: 0, totalMiles: 0 }
      if (route.minPoints && p.balance < route.minPoints)
        return { from: p.id, fromName: p.name, points: p.balance, route, eligible: false, reason: `Saldo abaixo do mínimo (${fmtInt(route.minPoints)})`, baseMiles: 0, bonusMiles: 0, totalMiles: 0 }
      const campaign = input.activeCampaigns.find((c) => c.from === p.id && c.to === targetProgram && daysUntil(c.validUntil) >= 0)
      const pct = campaign ? campaign.bonusPct : bonusPct
      const t = transferWithBonus({ points: p.balance - p.blocked, ratio: route.ratio, promoBonusPct: pct, clubBonusPct: 0, bonusCapMiles: campaign?.capMiles, feesBRL: 0 })
      return { from: p.id, fromName: p.name, points: t.pointsDebited, route, eligible: true, reason: campaign ? `Campanha cadastrada: ${campaign.bonusPct}%` : `Bônus simulado: ${pct}%`, baseMiles: t.baseMiles, bonusMiles: t.bonusMiles, totalMiles: t.totalMiles }
    })
}

export function computeInsights(input: EngineInput) {
  const { programs, profile, simulation: sim, goal, valuations } = input
  const now = new Date()
  const programValue = (id: string) => programValuePerThousand(id, valuations, transferRoutes).value

  // ------------------------------------------------ Carteira
  const balance = consolidatedBalance(programs)
  const valueBRL = programs.reduce((a, p) => a + portfolioValue(p.balance, programValue(p.id)), 0)
  const totalCost = programs.reduce((a, p) => a + p.acquisitionCostBRL, 0)
  const weightedCpm = cpm(totalCost, balance.available)
  const distribution = programs
    .filter((p) => p.balance > 0)
    .map((p) => ({ id: p.id, name: p.name, balance: p.balance, pct: balance.available ? round2((p.balance / balance.available) * 100) : 0, value: portfolioValue(p.balance, programValue(p.id)) }))
    .sort((a, b) => b.balance - a.balance)
  const concentration = distribution[0]?.pct ?? 0
  const expiring = programs
    .filter((p) => p.expiresAt && p.balance > 0)
    .map((p) => ({ id: p.id, name: p.name, days: daysUntil(p.expiresAt!), amount: p.expiringAmount ?? p.balance }))
    .sort((a, b) => a.days - b.days)
  const missingExpiry = programs.filter((p) => p.balance > 0 && !p.expiresAt).map((p) => p.name)

  const monthKey = toISODate(now).slice(0, 7)
  const pointsThisMonth = input.ledger
    .filter((l) => l.date.startsWith(monthKey) && ['acumulo', 'compra', 'clube', 'bonus'].includes(l.type) && l.points > 0)
    .reduce((a, l) => a + l.points, 0)

  // ------------------------------------------------ Acúmulo
  const card: CreditCard = cardsCatalog.find((c) => c.id === profile.currentCardId) ?? cardsCatalog[0]
  const organicMonthly = pointsPerMonth(sim.monthlySpendBRL, sim.usdRate, card.pointsPerUSD)
  const activeClubs = clubsCatalog.filter((c) => profile.activeClubIds.includes(c.id))
  const clubMonthly = activeClubs.reduce((a, c) => a + c.pointsPerMonth, 0)
  const monthsToGoal = monthsUntil(goal.targetMonth, goal.targetYear, now)
  const horizon = sim.horizonMonths
  const projectionSeries = monthlyProjection(balance.transferable, organicMonthly + clubMonthly, Math.max(horizon, monthsToGoal))
  const projectedAtGoal = monthsToGoal > 0 ? projectionSeries[monthsToGoal - 1] : balance.transferable

  // ------------------------------------------------ Transferências
  const hypBonus = sim.transferBonusPct
  const plan = planTransfers(input, goal.targetProgram, hypBonus)
  const planNoBonus = planTransfers(input, goal.targetProgram, 0)
  const milesWithBonus = plan.reduce((a, l) => a + l.totalMiles, 0) + (programs.find((p) => p.id === goal.targetProgram)?.balance ?? 0)
  const milesNoBonus = planNoBonus.reduce((a, l) => a + l.totalMiles, 0) + (programs.find((p) => p.id === goal.targetProgram)?.balance ?? 0)
  const goalGap = issuanceGap(goal.targetMiles, milesWithBonus)

  // ------------------------------------------------ Destinos e emissão
  const dest: Destination = destinationsCatalog.find((d) => d.id === goal.destinationId) ?? destinationsCatalog[0]
  const pax = Math.max(1, input.flightSearch.passengers)
  const targetValue = programValue(goal.targetProgram)
  const cashTrip = dest.cashReferenceBRL * dest.septemberSeasonality * pax
  const milesTripCost = (dest.milesEconomyRT * pax * targetValue) / 1000 + dest.taxesBRL * pax
  const issuanceSaving = round2(cashTrip - milesTripCost)
  const tripsPossible = destinationsCatalog.filter((d) => d.milesEconomyRT <= milesWithBonus).length

  // ------------------------------------------------ Recomendações
  const recs: Recommendation[] = []
  const w = input.scoreWeights
  const goalDeadline = `${goal.targetYear}-${String(goal.targetMonth).padStart(2, '0')}-01`
  const daysToGoal = daysUntil(goalDeadline, now)
  const targetName = programs.find((p) => p.id === goal.targetProgram)?.name ?? goal.targetProgram
  const activeCampaign = input.activeCampaigns.find((c) => c.to === goal.targetProgram && daysUntil(c.validUntil) >= 0)

  // 1) Transferir agora vs aguardar campanha
  const eligibleNow = plan.filter((l) => l.eligible)
  if (eligibleNow.length) {
    const realistic = SIMULATION_PRESETS.realista.transferBonusPct
    const assumed = activeCampaign ? activeCampaign.bonusPct : hypBonus > 0 ? hypBonus : realistic
    const planAssumed = planTransfers(input, goal.targetProgram, assumed)
    const bonusMiles = planAssumed.reduce((a, l) => a + l.bonusMiles, 0)
    const benefit = round2((bonusMiles / 1000) * targetValue)
    const transferNow = !!activeCampaign
    recs.push({
      id: 'transfer-timing',
      category: 'transferencia',
      action: transferNow
        ? `Transferir ${eligibleNow.map((l) => l.fromName).join(' + ')} para ${targetName} na campanha cadastrada de ${activeCampaign!.bonusPct}%`
        : `Aguardar campanha de transferência bonificada para ${targetName} antes de transferir`,
      rationale: transferNow
        ? `A campanha cadastrada gera ${fmtInt(bonusMiles)} milhas bônus. Transferir sem bônus abriria mão desse ganho.`
        : `Transferir hoje (sem campanha cadastrada) gera ${fmtInt(milesNoBonus)} milhas. Com um bônus de ${assumed}% (hipótese), seriam ${fmtInt(milesNoBonus + bonusMiles)}. A viagem é só em ${goal.targetMonth}/${goal.targetYear}, então não há pressa em converter.`,
      benefitBRL: benefit,
      costBRL: 0,
      confidence: transferNow ? 'alta' : 'media',
      deadline: transferNow ? activeCampaign!.validUntil : `Antes de emitir (${goal.targetMonth}/${goal.targetYear})`,
      alternative: transferNow ? 'Aguardar outra campanha (risco de não ocorrer a tempo)' : 'Transferir agora sem bônus somente se surgir uma emissão excelente que não pode esperar',
      calculation: `Bônus = milhas base × ${assumed}% = ${fmtInt(bonusMiles)} milhas × ${fmtCPM(targetValue)}/milheiro = ${fmtBRL(benefit)}`,
      dataUsed: ['Saldos da carteira (REAL)', 'Paridades Esfera/Livelo (fonte secundária, set/2026)', `Valor do milheiro ${targetName} (premissa ESTIMADA)`],
      premises: transferNow ? ['Campanha cadastrada por você — confira o regulamento'] : [`Bônus de ${assumed}% é hipótese de simulação, não campanha ativa`, 'Campanhas bonificadas para aéreas são recorrentes, mas não garantidas'],
      discarded: ['Transferir sem bônus agora: mesmas milhas base, nenhum ganho adicional, e perde a flexibilidade de escolher o programa'],
      score: 0,
      quality: transferNow ? 'REAL' : 'ESTIMADA',
    })
    recs[recs.length - 1].score = recommendationScore({ netBRL: benefit, confidence: transferNow ? 'alta' : 'media', daysToDeadline: transferNow ? daysUntil(activeCampaign!.validUntil) : daysToGoal, effort: 'baixo' }, w)
  }

  // 2) Saldos abaixo do mínimo de transferência
  for (const l of plan.filter((x) => !x.eligible && x.route?.minPoints)) {
    const need = (l.route!.minPoints ?? 0) - l.points
    const monthsToMin = organicMonthly > 0 && card.program === l.from ? Math.ceil(need / organicMonthly) : undefined
    const alt = transferRoutes.find((r) => r.from === l.from && isUsableRoute(r) && r.to !== 'emissao' && (r.minPoints ?? 0) <= l.points && valuations[r.to] != null)
    const altValue = alt ? round2(((l.points / alt.ratio) * (valuations[alt.to] ?? 0)) / 1000) : 0
    const targetValueBRL = round2((l.points * targetValue) / 1000)
    recs.push({
      id: `min-${l.from}`,
      category: 'carteira',
      action: `Concentrar acúmulo na ${l.fromName} até atingir o mínimo de ${fmtInt(l.route!.minPoints!)} para ${targetName}`,
      rationale: `Faltam ${fmtInt(need)} pontos. ${monthsToMin ? `No ritmo atual do seu cartão, leva cerca de ${monthsToMin} mês(es).` : 'Seu cartão atual não acumula neste programa; considere compras bonificadas pontuais.'}`,
      benefitBRL: round2(targetValueBRL - altValue),
      costBRL: 0,
      confidence: 'media',
      deadline: `Antes da emissão (${goal.targetMonth}/${goal.targetYear})`,
      alternative: alt ? `Transferir agora para ${programs.find((p) => p.id === alt.to)?.name ?? alt.to} (mín. ${fmtInt(alt.minPoints ?? 0)}), valendo ~${fmtBRL(altValue)}` : 'Manter o saldo até a regra permitir',
      calculation: `${fmtInt(l.points)} pts × ${fmtCPM(targetValue)} (${targetName}) = ${fmtBRL(targetValueBRL)} vs ${fmtBRL(altValue)} na alternativa`,
      dataUsed: ['Mínimo de transferência (fonte secundária)', 'Saldo REAL'],
      premises: ['Mínimos podem mudar — confira na tela de transferência'],
      discarded: ['Transferir parcialmente: impossível abaixo do mínimo'],
      score: recommendationScore({ netBRL: targetValueBRL - altValue, confidence: 'media', daysToDeadline: daysToGoal, effort: 'medio' }, w),
      quality: 'ESTIMADA',
    })
  }

  // 3) Aquisição complementar (só quando há déficit)
  if (goalGap.deficit > 0) {
    const market = input.marketPurchaseCPM.livelo ?? 38
    const bonusForBuy = activeCampaign?.bonusPct ?? (hypBonus || SIMULATION_PRESETS.realista.transferBonusPct)
    const buy = purchaseCost({ points: Math.ceil(goalGap.deficit / (1 + bonusForBuy / 100) / 1000) * 1000, pricePerThousand: market, discountPct: 0, bonusPct: 0, feesBRL: 0 })
    const effectiveCpm = round2(market / (1 + bonusForBuy / 100))
    const worth = effectiveCpm < targetValue
    const extraOrganic = organicMonthly * monthsToGoal
    const coveredOrganically = extraOrganic >= goalGap.deficit / (1 + bonusForBuy / 100)
    recs.push({
      id: 'buy-gap',
      category: 'aquisicao',
      action: coveredOrganically
        ? `Não comprar pontos: o acúmulo orgânico até ${goal.targetMonth}/${goal.targetYear} cobre o déficit de ${fmtInt(goalGap.deficit)} milhas`
        : worth
          ? `Comprar ~${fmtInt(buy.miles)} pontos apenas em promoção com CPM ≤ ${fmtCPM(market)} e transferir com bônus`
          : `Evitar comprar pontos: o CPM efetivo (${fmtCPM(effectiveCpm)}) supera o valor do milheiro ${targetName} (${fmtCPM(targetValue)})`,
      rationale: coveredOrganically
        ? `Acúmulo orgânico estimado: ${fmtInt(extraOrganic)} pts em ${monthsToGoal} meses.`
        : `CPM efetivo = ${fmtCPM(market)} ÷ (1 + ${bonusForBuy}%) = ${fmtCPM(effectiveCpm)} vs valor de uso ${fmtCPM(targetValue)}.`,
      benefitBRL: coveredOrganically ? round2(buy.costBRL) : worth ? round2((buy.miles * (1 + bonusForBuy / 100) * targetValue) / 1000 - buy.costBRL) : round2(buy.costBRL - (buy.miles * (1 + bonusForBuy / 100) * targetValue) / 1000),
      costBRL: coveredOrganically || !worth ? 0 : buy.costBRL,
      confidence: 'media',
      deadline: `Até ${goal.targetMonth}/${goal.targetYear}`,
      alternative: worth ? 'Assinar clube só se o CPM do clube for menor' : 'Pagar a diferença em dinheiro (pontos + dinheiro) na emissão',
      calculation: `Déficit ${fmtInt(goalGap.deficit)} milhas; compra de ${fmtInt(buy.miles)} pts a ${fmtCPM(market)} = ${fmtBRL(buy.costBRL)}`,
      dataUsed: ['Meta de milhas', 'Saldos REAL', `Gasto mensal ${sim.monthlySpendBRL !== profile.monthlySpendBRL ? '(SIMULADO)' : '(perfil)'}`],
      premises: [`Preço de compra ${fmtCPM(market)} é premissa ESTIMADA`, `Bônus ${bonusForBuy}% é hipótese`],
      discarded: ['Comprar milhas direto na aérea: costuma ter CPM maior que pontos bancários em promoção'],
      score: recommendationScore({ netBRL: buy.costBRL, confidence: 'media', daysToDeadline: daysToGoal, effort: 'medio' }, w),
      quality: 'ESTIMADA',
    })
  }

  // 4) Clubes
  const clubAnalysis = clubsCatalog.map((c: LoyaltyClub) => {
    const r = clubCpm(c.monthlyFeeBRL, c.pointsPerMonth, 12)
    const value = programValue(c.program)
    return { club: c, ...r, value, worth: r.cpm > 0 && r.cpm < value * 0.9 }
  })
  const bestClub = [...clubAnalysis].sort((a, b) => a.cpm / (a.value || 1) - b.cpm / (b.value || 1))[0]
  if (bestClub) {
    const annualGain = round2((bestClub.miles * bestClub.value) / 1000 - bestClub.costBRL)
    recs.push({
      id: 'club',
      category: 'clube',
      action: bestClub.worth ? `Considerar ${bestClub.club.name}: CPM ${fmtCPM(bestClub.cpm)} abaixo do valor de uso` : 'Não assinar clubes agora: nenhum entrega CPM abaixo do valor de uso dos pontos',
      rationale: `Melhor relação: ${bestClub.club.name} com CPM ${fmtCPM(bestClub.cpm)} vs valor ${fmtCPM(bestClub.value)}. Clubes só compensam quando o CPM fica claramente abaixo do valor de uso.`,
      benefitBRL: Math.abs(annualGain),
      costBRL: bestClub.worth ? bestClub.costBRL : 0,
      confidence: 'baixa',
      deadline: 'Revisar a cada campanha',
      alternative: 'Comprar pontos pontualmente em promoções com CPM menor',
      calculation: `${fmtBRL(bestClub.club.monthlyFeeBRL)} × 12 ÷ ${fmtInt(bestClub.miles)} × 1000 = ${fmtCPM(bestClub.cpm)}`,
      dataUsed: ['Catálogo de clubes (ESTIMADA)'],
      premises: ['Mensalidades de referência — confira no programa'],
      discarded: clubAnalysis.filter((c) => c !== bestClub).map((c) => `${c.club.name}: CPM ${fmtCPM(c.cpm)}`),
      score: recommendationScore({ netBRL: annualGain, confidence: 'baixa', daysToDeadline: 120, effort: 'baixo' }, w),
      quality: 'ESTIMADA',
    })
  }

  // 5) Upgrade de cartão
  const usedBenefits = (c: CreditCard) => c.benefitValues.filter((b) => profile.usedBenefitIds.includes(b.id)).reduce((a, b) => a + b.annualValueBRL, 0)
  const upgrades = cardsCatalog
    .filter((c) => c.id !== card.id)
    .map((c) => ({
      card: c,
      analysis: upgradeAnalysis({
        monthlySpendBRL: sim.monthlySpendBRL,
        usdRate: sim.usdRate,
        currentPointsPerUSD: card.pointsPerUSD,
        newPointsPerUSD: c.pointsPerUSD,
        currentNetFeeBRL: netAnnualFee(card.annualFeeBRL, 0),
        newNetFeeBRL: netAnnualFee(c.annualFeeBRL, 0),
        pointValueBRL: programValue(c.program) / 1000,
        usedBenefitsBRL: usedBenefits(c),
      }),
    }))
    .sort((a, b) => b.analysis.netBenefit - a.analysis.netBenefit)
  const bestUp = upgrades[0]
  if (bestUp) {
    const a = bestUp.analysis
    const recommended = a.verdict === 'recomendado'
    recs.push({
      id: 'card-upgrade',
      category: 'cartao',
      action: recommended ? `Avaliar upgrade para ${bestUp.card.name}` : `Permanecer no cartão atual — nenhum upgrade atinge o ponto de equilíbrio com gasto de ${fmtBRL(sim.monthlySpendBRL)}/mês`,
      rationale: `Melhor candidato: ${bestUp.card.name}. Pontos extras/ano: ${fmtInt(a.extraAnnual)} (${fmtBRL(a.extraPointsValue)}); anuidade adicional ${fmtBRL(a.extraFee)}. Break-even em ${Number.isFinite(a.breakEvenMonthlySpend) ? fmtBRL(a.breakEvenMonthlySpend) : '—'}/mês.`,
      benefitBRL: Math.abs(a.netBenefit),
      costBRL: recommended ? a.extraFee : 0,
      confidence: 'baixa',
      deadline: 'Sem prazo',
      alternative: recommended ? 'Negociar isenção de anuidade no cartão atual' : 'Reavaliar se o gasto mensal subir ou se você passar a usar salas VIP/seguros',
      calculation: `Benefício líquido = ${fmtBRL(a.extraPointsValue)} + benefícios usados ${fmtBRL(usedBenefits(bestUp.card))} − ${fmtBRL(a.extraFee)} = ${fmtBRL(a.netBenefit)}`,
      dataUsed: ['Cartão atual (perfil)', 'Catálogo de cartões (ESTIMADA)', sim.usdRate !== profile.usdRate ? 'Cotação SIMULADA' : 'Cotação do perfil'],
      premises: ['Benefícios só contam se marcados como usados', 'Anuidade cheia (sem isenção) por prudência'],
      discarded: upgrades.slice(1, 4).map((u) => `${u.card.name}: ${fmtBRL(u.analysis.netBenefit)}/ano`),
      score: recommendationScore({ netBRL: a.netBenefit, confidence: 'baixa', daysToDeadline: 180, effort: 'alto' }, w),
      quality: 'ESTIMADA',
    })
  }

  // 6) Emissão com milhas vs dinheiro para a meta
  recs.push({
    id: 'issue-goal',
    category: 'emissao',
    action: issuanceSaving > 0 ? `Emitir ${dest.city} com milhas ${targetName} quando atingir a meta` : `Comprar ${dest.city} em dinheiro: milhas não geram economia nesta referência`,
    rationale: `Custo econômico com milhas: ${fmtBRL(milesTripCost)} (milhas valoradas a ${fmtCPM(targetValue)} + taxas) vs ${fmtBRL(cashTrip)} em dinheiro para ${pax} passageiro(s).`,
    benefitBRL: Math.abs(issuanceSaving),
    costBRL: round2(dest.taxesBRL * pax),
    confidence: 'baixa',
    deadline: `${goal.targetMonth}/${goal.targetYear}`,
    alternative: 'Pontos + dinheiro se faltar saldo',
    calculation: `${fmtBRL(cashTrip)} − ${fmtBRL(milesTripCost)} = ${fmtBRL(issuanceSaving)}`,
    dataUsed: ['Milhas e preço de referência do destino (ESTIMADA)'],
    premises: ['Preço em dinheiro e milhas são referências, não cotação em tempo real'],
    discarded: ['Comprar já em dinheiro: sem histórico real que indique alta iminente'],
    score: recommendationScore({ netBRL: issuanceSaving, confidence: 'baixa', daysToDeadline: daysToGoal, effort: 'baixo' }, w),
    quality: 'ESTIMADA',
  })

  // 7) Vencimentos
  for (const e of expiring.filter((x) => x.days <= 120)) {
    const v = portfolioValue(e.amount, programValue(e.id))
    recs.push({
      id: `exp-${e.id}`,
      category: 'carteira',
      action: `Usar ou transferir ${fmtInt(e.amount)} pontos ${e.name} antes do vencimento`,
      rationale: `Vencem em ${e.days} dias. Pontos expirados têm valor zero.`,
      benefitBRL: v,
      costBRL: 0,
      confidence: 'alta',
      deadline: `${e.days} dias`,
      alternative: 'Transferir para uma aérea (renova a validade conforme regras do destino)',
      calculation: `${fmtInt(e.amount)} × ${fmtCPM(programValue(e.id))} = ${fmtBRL(v)}`,
      dataUsed: ['Data de validade informada (REAL)'],
      premises: [],
      discarded: ['Deixar vencer'],
      score: recommendationScore({ netBRL: v, confidence: 'alta', daysToDeadline: e.days, effort: 'baixo' }, w),
      quality: 'REAL',
    })
  }

  recs.sort((a, b) => b.score - a.score)

  // ------------------------------------------------ Oportunidades
  const opportunities: { id: string; kind: string; title: string; detail: string; valueBRL: number; quality: DataQuality }[] = [
    ...input.activeCampaigns
      .filter((c) => daysUntil(c.validUntil) >= 0)
      .map((c) => ({ id: c.id, kind: 'Transferência', title: `${c.from} → ${c.to} com ${c.bonusPct}%`, detail: `Válida até ${c.validUntil}`, valueBRL: 0, quality: 'REAL' as DataQuality })),
    ...clubAnalysis.filter((c) => c.worth).map((c) => ({ id: c.club.id, kind: 'Clube', title: c.club.name, detail: `CPM ${fmtCPM(c.cpm)} vs valor ${fmtCPM(c.value)}`, valueBRL: round2((c.miles * c.value) / 1000 - c.costBRL), quality: 'ESTIMADA' as DataQuality })),
    ...destinationsCatalog
      .filter((d) => d.milesEconomyRT <= milesWithBonus)
      .map((d) => ({ id: d.id, kind: 'Emissão', title: `${d.city} alcançável`, detail: `${fmtInt(d.milesEconomyRT)} milhas ida e volta (ref.)`, valueBRL: round2(d.cashReferenceBRL - (d.milesEconomyRT * programValue(d.bestProgram)) / 1000 - d.taxesBRL), quality: 'ESTIMADA' as DataQuality })),
    ...upgrades.filter((u) => u.analysis.verdict !== 'permanecer').slice(0, 2).map((u) => ({ id: u.card.id, kind: 'Cartão', title: `Upgrade ${u.card.name}`, detail: `${u.analysis.verdict === 'recomendado' ? 'Recomendado' : 'Condicional'} · líquido ${fmtBRL(u.analysis.netBenefit)}/ano`, valueBRL: u.analysis.netBenefit, quality: 'ESTIMADA' as DataQuality })),
  ]
  if (!input.activeCampaigns.length)
    opportunities.unshift({ id: 'no-campaign', kind: 'Transferência', title: 'Nenhuma campanha ativa cadastrada', detail: 'O app não inventa bônus. Cadastre uma campanha real em Transferências para avaliá-la.', valueBRL: 0, quality: 'REAL' })

  return {
    balance,
    valueBRL: round2(valueBRL),
    weightedCpm,
    totalCost,
    distribution,
    concentration,
    expiring,
    missingExpiry,
    pointsThisMonth,
    card,
    organicMonthly,
    clubMonthly,
    monthsToGoal,
    projectionSeries,
    projectedAtGoal,
    plan,
    milesWithBonus,
    milesNoBonus,
    goalGap,
    dest,
    targetValue,
    cashTrip: round2(cashTrip),
    milesTripCost: round2(milesTripCost),
    issuanceSaving,
    tripsPossible,
    recommendations: recs,
    opportunities,
    clubAnalysis,
    upgrades,
    programValue,
    isSimulated: sim.usdRate !== profile.usdRate || sim.monthlySpendBRL !== profile.monthlySpendBRL || sim.transferBonusPct !== 0 || sim.horizonMonths !== 9,
  }
}

export type Insights = ReturnType<typeof computeInsights>
