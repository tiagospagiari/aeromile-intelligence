/**
 * Motor de cálculos compartilhado (seção 13 da especificação).
 * Funções puras, sem dependência de UI. Todas cobertas por testes em calculations.test.ts.
 */
import type { AcquisitionLot, LoyaltyProgram, TransferInput, TransferResult } from '@/types'
import { round2, sumMoney } from './currency'

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

// ---------------------------------------------------------------- Conversão

/** Converte pontos de origem em unidades de destino. ratio = pontos por 1 milha (1 = 1:1, 3.5 = 3,5:1). */
export function convertPoints(points: number, ratio: number): number {
  if (ratio <= 0) return 0
  return Math.floor(safe(points) / ratio)
}

/**
 * Transferência bonificada.
 * Milhas base = pontos × paridade. Bônus = (promo + clube)% sobre a BASE (nunca composto, evita dupla contagem),
 * limitado ao teto. Milhas finais = base + bônus elegível.
 */
export function transferWithBonus(input: TransferInput): TransferResult {
  const baseMiles = convertPoints(input.points, input.ratio)
  const pointsDebited = Math.min(Math.ceil(baseMiles * input.ratio), Math.floor(safe(input.points)))
  const pct = safe(input.promoBonusPct) + safe(input.clubBonusPct)
  const uncappedBonus = Math.floor((baseMiles * pct) / 100)
  const cap = input.bonusCapMiles && input.bonusCapMiles > 0 ? input.bonusCapMiles : Infinity
  const bonusMiles = Math.min(uncappedBonus, cap)
  const totalMiles = baseMiles + bonusMiles
  return {
    pointsDebited,
    baseMiles,
    uncappedBonus,
    bonusMiles,
    totalMiles,
    capReached: uncappedBonus > cap,
    effectiveRatio: totalMiles > 0 ? pointsDebited / totalMiles : 0,
  }
}

// ---------------------------------------------------------------- CPM

/** CPM = custo total ÷ milhas × 1.000. Retorna 0 quando não há milhas. */
export function cpm(totalCostBRL: number, miles: number): number {
  if (miles <= 0) return 0
  return round2((safe(totalCostBRL) / miles) * 1000)
}

/** CPM médio ponderado de vários lotes (soma de custos ÷ soma de milhas). */
export function weightedCpm(lots: AcquisitionLot[]): number {
  const cost = sumMoney(lots.map((l) => l.costBRL))
  const miles = lots.reduce((a, l) => a + safe(l.miles), 0)
  return cpm(cost, miles)
}

/** CPM marginal: custo do próximo lote, isolado. */
export function marginalCpm(addCostBRL: number, addMiles: number): number {
  return cpm(addCostBRL, addMiles)
}

/** CPM da carteira após adicionar um lote: quanto o lote move a média. */
export function cpmAfter(lots: AcquisitionLot[], next: AcquisitionLot): number {
  return weightedCpm([...lots, next])
}

/**
 * Custo de aquisição de pontos comprados.
 * Custo = preço por milheiro × (pontos / 1000) × (1 − desconto) + taxas. Pontos recebidos = pontos × (1 + bônus).
 */
export function purchaseCost(p: { points: number; pricePerThousand: number; discountPct: number; bonusPct: number; feesBRL: number }) {
  const cost = round2((safe(p.points) / 1000) * safe(p.pricePerThousand) * (1 - safe(p.discountPct) / 100) + safe(p.feesBRL))
  const miles = Math.floor(safe(p.points) * (1 + safe(p.bonusPct) / 100))
  return { costBRL: cost, miles, cpm: cpm(cost, miles) }
}

/** Clube de pontos: custo total pelo prazo e CPM efetivo (mensalidade rateada). */
export function clubCpm(monthlyFeeBRL: number, pointsPerMonth: number, months: number, extraBonusPct = 0) {
  const cost = round2(safe(monthlyFeeBRL) * safe(months))
  const miles = Math.floor(safe(pointsPerMonth) * safe(months) * (1 + safe(extraBonusPct) / 100))
  return { costBRL: cost, miles, cpm: cpm(cost, miles) }
}

/**
 * Compra bonificada (ex.: shopping de pontos).
 * Custo efetivo dos pontos = (valor pago − valor que você pagaria de qualquer forma) + taxas.
 * Se a compra é necessária (já ia comprar), só conta o sobrepreço; se é desnecessária, o valor todo é custo.
 */
export function bonusPurchase(p: {
  amountBRL: number
  pointsPerBRL: number
  extraBonusPct: number
  discountPct: number
  feesBRL: number
  necessary: boolean
  /** Preço do mesmo item fora da loja bonificada, quando a compra é necessária. */
  referencePriceBRL?: number
}) {
  const paid = round2(safe(p.amountBRL) * (1 - safe(p.discountPct) / 100) + safe(p.feesBRL))
  const points = Math.floor(safe(p.amountBRL) * safe(p.pointsPerBRL) * (1 + safe(p.extraBonusPct) / 100))
  const reference = p.necessary ? safe(p.referencePriceBRL ?? p.amountBRL) : 0
  const effectiveCost = round2(Math.max(0, paid - reference))
  return { paidBRL: paid, points, effectiveCostBRL: effectiveCost, cpm: cpm(effectiveCost, points), unnecessary: !p.necessary }
}

// ---------------------------------------------------------------- Saldos

export interface BalanceBreakdown {
  available: number
  blocked: number
  transferable: number
  expired: number
  total: number
}

/** Saldo consolidado: separa disponível, bloqueado, transferível e expirado (expirado nunca soma). */
export function consolidatedBalance(programs: Pick<LoyaltyProgram, 'balance' | 'blocked' | 'expired' | 'transferable'>[]): BalanceBreakdown {
  return programs.reduce<BalanceBreakdown>(
    (acc, p) => {
      const available = safe(p.balance)
      acc.available += available
      acc.blocked += safe(p.blocked)
      acc.expired += safe(p.expired)
      if (p.transferable) acc.transferable += available
      acc.total += available + safe(p.blocked)
      return acc
    },
    { available: 0, blocked: 0, transferable: 0, expired: 0, total: 0 },
  )
}

/** Déficit/excedente para uma emissão. */
export function issuanceGap(requiredMiles: number, availableMiles: number) {
  const req = safe(requiredMiles)
  const avail = safe(availableMiles)
  return {
    deficit: Math.max(0, req - avail),
    surplus: Math.max(0, avail - req),
    coveragePct: req > 0 ? Math.min(100, round2((avail / req) * 100)) : 100,
    reachable: avail >= req,
  }
}

// ---------------------------------------------------------------- Emissão vs dinheiro

/** Custo econômico de uma passagem em milhas = milhas × valor do milheiro + taxas + complementos. */
export function ticketEconomicCost(miles: number, valuePerThousandBRL: number, taxesBRL: number, extraBRL = 0): number {
  return round2((safe(miles) / 1000) * safe(valuePerThousandBRL) + safe(taxesBRL) + safe(extraBRL))
}

/** Valor obtido por milheiro numa emissão: (tarifa em dinheiro − taxas pagas na emissão) ÷ milhas × 1000. */
export function redemptionValuePerThousand(cashFareBRL: number, taxesOnAwardBRL: number, miles: number): number {
  if (miles <= 0) return 0
  return round2(((safe(cashFareBRL) - safe(taxesOnAwardBRL)) / miles) * 1000)
}

/** Economia líquida de uma opção frente à referência em dinheiro. */
export function netSavings(cashOptionBRL: number, alternativeBRL: number) {
  const saving = round2(safe(cashOptionBRL) - safe(alternativeBRL))
  return { savingBRL: saving, advantagePct: cashOptionBRL > 0 ? round2((saving / cashOptionBRL) * 100) : 0 }
}

export interface CartInput {
  passengers: number
  milesRequiredPerPax: number
  milesAvailable: number
  milesValuePerThousand: number
  boardingTaxesPerPaxBRL: number
  serviceFeesBRL: number
  topUpPricePerThousand: number
  cashFarePerPaxBRL: number
  cashTaxesPerPaxBRL: number
  /** Pontos + dinheiro: fração de milhas usada (0–1) e preço do complemento em dinheiro. */
  pmMilesShare: number
  pmCashPerPaxBRL: number
}

/** Carrinho de emissão: compara milhas, dinheiro e pontos+dinheiro considerando custo de oportunidade. */
export function compareCart(c: CartInput) {
  const pax = Math.max(1, Math.floor(c.passengers))
  const milesNeeded = safe(c.milesRequiredPerPax) * pax
  const used = Math.min(milesNeeded, safe(c.milesAvailable))
  const missing = Math.max(0, milesNeeded - used)
  const topUpCost = round2((missing / 1000) * safe(c.topUpPricePerThousand))
  const taxes = round2(safe(c.boardingTaxesPerPaxBRL) * pax)

  const optionA = round2((used / 1000) * safe(c.milesValuePerThousand) + topUpCost + taxes + safe(c.serviceFeesBRL))
  const optionB = round2((safe(c.cashFarePerPaxBRL) + safe(c.cashTaxesPerPaxBRL)) * pax)
  const pmMiles = Math.round(milesNeeded * Math.min(1, Math.max(0, c.pmMilesShare)))
  const pmUsed = Math.min(pmMiles, safe(c.milesAvailable))
  const pmMissing = pmMiles - pmUsed
  const optionC = round2(
    (pmUsed / 1000) * safe(c.milesValuePerThousand) +
      (pmMissing / 1000) * safe(c.topUpPricePerThousand) +
      safe(c.pmCashPerPaxBRL) * pax +
      taxes,
  )
  const options = [
    { id: 'A', label: 'Emissão com milhas', costBRL: optionA },
    { id: 'B', label: 'Compra em dinheiro', costBRL: optionB },
    { id: 'C', label: 'Pontos + dinheiro', costBRL: optionC },
  ]
  const best = options.reduce((a, b) => (b.costBRL < a.costBRL ? b : a))
  return {
    milesNeeded,
    milesUsed: used,
    milesMissing: missing,
    topUpCostBRL: topUpCost,
    options,
    best,
    netSavingVsCash: round2(optionB - best.costBRL),
    advantagePct: optionB > 0 ? round2(((optionB - best.costBRL) / optionB) * 100) : 0,
    perPaxBRL: round2(best.costBRL / pax),
    valuePerThousand: redemptionValuePerThousand(optionB, taxes + safe(c.serviceFeesBRL), milesNeeded),
  }
}

// ---------------------------------------------------------------- Cartões

/** Pontos mensais = gasto mensal (R$) ÷ cotação do dólar × pontos por dólar. */
export function pointsPerMonth(monthlySpendBRL: number, usdRate: number, pointsPerUSD: number): number {
  if (usdRate <= 0) return 0
  return Math.floor((safe(monthlySpendBRL) / usdRate) * safe(pointsPerUSD))
}

/** Anuidade líquida = anuidade − isenção/descontos (nunca negativa). */
export function netAnnualFee(annualFeeBRL: number, waiverBRL: number): number {
  return round2(Math.max(0, safe(annualFeeBRL) - safe(waiverBRL)))
}

export interface UpgradeInput {
  monthlySpendBRL: number
  usdRate: number
  currentPointsPerUSD: number
  newPointsPerUSD: number
  currentNetFeeBRL: number
  newNetFeeBRL: number
  pointValueBRL: number
  /** Soma do valor anual somente dos benefícios que o usuário marcou como utilizados. */
  usedBenefitsBRL: number
}

/**
 * Simulador de upgrade.
 * Benefício líquido = valor dos pontos adicionais + benefícios usados − anuidade adicional.
 * Break-even (gasto mensal) = custo incremental ÷ (valor econômico dos pontos adicionais por real gasto) ÷ 12.
 */
export function upgradeAnalysis(u: UpgradeInput) {
  const curMonthly = pointsPerMonth(u.monthlySpendBRL, u.usdRate, u.currentPointsPerUSD)
  const newMonthly = pointsPerMonth(u.monthlySpendBRL, u.usdRate, u.newPointsPerUSD)
  const extraMonthly = Math.max(0, newMonthly - curMonthly)
  const extraAnnual = extraMonthly * 12
  const extraPointsValue = round2(extraAnnual * safe(u.pointValueBRL))
  const extraFee = round2(safe(u.newNetFeeBRL) - safe(u.currentNetFeeBRL))
  const netBenefit = round2(extraPointsValue + safe(u.usedBenefitsBRL) - extraFee)
  const deltaPtsPerBRL = u.usdRate > 0 ? (u.newPointsPerUSD - u.currentPointsPerUSD) / u.usdRate : 0
  const valuePerBRL = deltaPtsPerBRL * safe(u.pointValueBRL)
  const costToCover = Math.max(0, extraFee - safe(u.usedBenefitsBRL))
  const breakEvenMonthlySpend = valuePerBRL > 0 ? round2(costToCover / valuePerBRL / 12) : Infinity
  const monthlyGain = (extraPointsValue + safe(u.usedBenefitsBRL)) / 12
  const paybackMonths = extraFee <= 0 ? 0 : monthlyGain > 0 ? round2(extraFee / monthlyGain) : Infinity
  let verdict: 'recomendado' | 'condicional' | 'permanecer'
  if (netBenefit > 0 && u.monthlySpendBRL >= breakEvenMonthlySpend * 1.2) verdict = 'recomendado'
  else if (netBenefit > 0 || u.monthlySpendBRL >= breakEvenMonthlySpend * 0.8) verdict = 'condicional'
  else verdict = 'permanecer'
  return { curMonthly, newMonthly, extraMonthly, extraAnnual, extraPointsValue, extraFee, netBenefit, breakEvenMonthlySpend, paybackMonths, verdict }
}

// ---------------------------------------------------------------- Projeções

/** Projeção mensal cumulativa: saldo inicial + acúmulo fixo por mês. */
export function monthlyProjection(start: number, perMonth: number, months: number): number[] {
  const out: number[] = []
  let acc = safe(start)
  for (let i = 1; i <= Math.max(0, Math.floor(months)); i++) {
    acc += safe(perMonth)
    out.push(acc)
  }
  return out
}

/** Cronograma reverso: quanto acumular por mês para fechar o déficit no prazo. */
export function reversePlan(p: { currentMiles: number; targetMiles: number; months: number; organicPerMonth: number }) {
  const deficit = Math.max(0, safe(p.targetMiles) - safe(p.currentMiles))
  const months = Math.max(0, Math.floor(p.months))
  const requiredPerMonth = months > 0 ? Math.ceil(deficit / months) : deficit
  const organicTotal = Math.floor(safe(p.organicPerMonth) * months)
  const remainingAfterOrganic = Math.max(0, deficit - organicTotal)
  return { deficit, months, requiredPerMonth, organicTotal, remainingAfterOrganic, onTrack: remainingAfterOrganic === 0 }
}

/** Valor econômico de um saldo em R$ (pontos × valor do milheiro ÷ 1000). */
export function portfolioValue(points: number, valuePerThousandBRL: number): number {
  return round2((safe(points) / 1000) * safe(valuePerThousandBRL))
}
