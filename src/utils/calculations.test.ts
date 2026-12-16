import { describe, expect, it } from 'vitest'
import {
  bonusPurchase,
  clubCpm,
  compareCart,
  consolidatedBalance,
  convertPoints,
  cpm,
  cpmAfter,
  issuanceGap,
  marginalCpm,
  monthlyProjection,
  netAnnualFee,
  netSavings,
  pointsPerMonth,
  portfolioValue,
  purchaseCost,
  reversePlan,
  ticketEconomicCost,
  transferWithBonus,
  upgradeAnalysis,
  weightedCpm,
} from './calculations'
import { round2, sumMoney } from './currency'

describe('conversão de pontos', () => {
  it('1:1 converte integralmente', () => expect(convertPoints(30000, 1)).toBe(30000))
  it('3,5:1 arredonda para baixo', () => expect(convertPoints(10000, 3.5)).toBe(2857))
  it('paridade inválida retorna 0', () => expect(convertPoints(1000, 0)).toBe(0))
  it('pontos negativos não geram milhas', () => expect(convertPoints(-5, 1)).toBe(0))
})

describe('transferência bonificada', () => {
  it('aplica bônus percentual sobre a base', () => {
    const r = transferWithBonus({ points: 30000, ratio: 1, promoBonusPct: 80, clubBonusPct: 0, feesBRL: 0 })
    expect(r.baseMiles).toBe(30000)
    expect(r.bonusMiles).toBe(24000)
    expect(r.totalMiles).toBe(54000)
  })
  it('limita o bônus pelo teto da campanha', () => {
    const r = transferWithBonus({ points: 100000, ratio: 1, promoBonusPct: 100, clubBonusPct: 0, bonusCapMiles: 60000, feesBRL: 0 })
    expect(r.bonusMiles).toBe(60000)
    expect(r.capReached).toBe(true)
    expect(r.totalMiles).toBe(160000)
  })
  it('bônus de clube é somado à base, sem composição (sem dupla contagem)', () => {
    const r = transferWithBonus({ points: 10000, ratio: 1, promoBonusPct: 80, clubBonusPct: 20, feesBRL: 0 })
    expect(r.bonusMiles).toBe(10000) // 100% da base, não 1.8 × 1.2
  })
  it('debita apenas pontos múltiplos da paridade', () => {
    const r = transferWithBonus({ points: 10000, ratio: 3.5, promoBonusPct: 0, clubBonusPct: 0, feesBRL: 0 })
    expect(r.baseMiles).toBe(2857)
    expect(r.pointsDebited).toBe(10000) // 2857 × 3,5 = 9.999,5 → débito inteiro de 10.000
  })
})

describe('CPM', () => {
  it('custo ÷ milhas × 1000', () => expect(cpm(350, 10000)).toBe(35))
  it('sem milhas = 0', () => expect(cpm(100, 0)).toBe(0))
  it('médio ponderado usa somas, não média de CPMs', () => {
    expect(weightedCpm([{ label: 'a', costBRL: 0, miles: 30000 }, { label: 'b', costBRL: 400, miles: 10000 }])).toBe(10)
  })
  it('CPM marginal isola o novo lote', () => expect(marginalCpm(420, 12000)).toBe(35))
  it('CPM após novo lote', () => expect(cpmAfter([{ label: 'a', costBRL: 0, miles: 39000 }], { label: 'b', costBRL: 350, miles: 10000 })).toBe(7.14))
  it('compra de pontos com desconto e bônus', () => {
    const r = purchaseCost({ points: 10000, pricePerThousand: 70, discountPct: 50, bonusPct: 0, feesBRL: 0 })
    expect(r.costBRL).toBe(350)
    expect(r.cpm).toBe(35)
  })
  it('clube rateia mensalidade', () => {
    const r = clubCpm(44.9, 1000, 12)
    expect(r.costBRL).toBe(538.8)
    expect(r.cpm).toBe(44.9)
  })
  it('compra bonificada desnecessária: valor todo vira custo', () => {
    const r = bonusPurchase({ amountBRL: 1000, pointsPerBRL: 10, extraBonusPct: 0, discountPct: 0, feesBRL: 0, necessary: false })
    expect(r.cpm).toBe(100)
    expect(r.unnecessary).toBe(true)
  })
  it('compra bonificada necessária: só conta o sobrepreço', () => {
    const r = bonusPurchase({ amountBRL: 1000, pointsPerBRL: 10, extraBonusPct: 0, discountPct: 0, feesBRL: 0, necessary: true, referencePriceBRL: 950 })
    expect(r.effectiveCostBRL).toBe(50)
    expect(r.cpm).toBe(5)
  })
})

describe('saldo consolidado', () => {
  const programs = [
    { balance: 30000, blocked: 0, expired: 0, transferable: true },
    { balance: 9000, blocked: 1000, expired: 500, transferable: true },
    { balance: 2000, blocked: 0, expired: 0, transferable: false },
  ]
  it('separa disponível, bloqueado, transferível e expirado', () => {
    expect(consolidatedBalance(programs)).toEqual({ available: 41000, blocked: 1000, transferable: 39000, expired: 500, total: 42000 })
  })
})

describe('déficit de emissão', () => {
  it('calcula déficit e cobertura', () => {
    expect(issuanceGap(50000, 39000)).toEqual({ deficit: 11000, surplus: 0, coveragePct: 78, reachable: false })
  })
  it('calcula excedente', () => expect(issuanceGap(30000, 39000).surplus).toBe(9000))
})

describe('custo econômico e economia', () => {
  it('custo econômico da passagem', () => expect(ticketEconomicCost(35000, 25, 400)).toBe(1275))
  it('economia líquida', () => expect(netSavings(3000, 1275)).toEqual({ savingBRL: 1725, advantagePct: 57.5 }))
  it('carrinho escolhe a opção mais barata e calcula complemento', () => {
    const r = compareCart({
      passengers: 2,
      milesRequiredPerPax: 35000,
      milesAvailable: 60000,
      milesValuePerThousand: 25,
      boardingTaxesPerPaxBRL: 300,
      serviceFeesBRL: 0,
      topUpPricePerThousand: 40,
      cashFarePerPaxBRL: 2500,
      cashTaxesPerPaxBRL: 300,
      pmMilesShare: 0.5,
      pmCashPerPaxBRL: 1200,
    })
    expect(r.milesMissing).toBe(10000)
    expect(r.topUpCostBRL).toBe(400)
    expect(r.options[0].costBRL).toBe(1500 + 400 + 600) // 2500
    expect(r.options[1].costBRL).toBe(5600)
    expect(r.best.id).toBe('A') // C = 875 + 2.400 + 600 = 3.875
    expect(r.options[2].costBRL).toBe(3875)
    expect(r.netSavingVsCash).toBe(3100)
  })
})

describe('cartões', () => {
  it('pontos por dólar', () => expect(pointsPerMonth(5000, 5, 2)).toBe(2000))
  it('anuidade líquida não fica negativa', () => {
    expect(netAnnualFee(1200, 400)).toBe(800)
    expect(netAnnualFee(1200, 2000)).toBe(0)
  })
  it('break-even do upgrade', () => {
    const r = upgradeAnalysis({
      monthlySpendBRL: 5000,
      usdRate: 5,
      currentPointsPerUSD: 1,
      newPointsPerUSD: 2,
      currentNetFeeBRL: 0,
      newNetFeeBRL: 600,
      pointValueBRL: 0.025,
      usedBenefitsBRL: 0,
    })
    expect(r.extraMonthly).toBe(1000)
    expect(r.extraPointsValue).toBe(300)
    expect(r.netBenefit).toBe(-300)
    // Δ pts por R$ = 0.2; valor por R$ = 0.005; 600 / 0.005 / 12 = 10.000
    expect(r.breakEvenMonthlySpend).toBe(10000)
    expect(r.verdict).toBe('permanecer')
  })
  it('não atribui valor a benefícios não usados (usedBenefitsBRL = 0)', () => {
    const base = { monthlySpendBRL: 20000, usdRate: 5, currentPointsPerUSD: 1, newPointsPerUSD: 2, currentNetFeeBRL: 0, newNetFeeBRL: 600, pointValueBRL: 0.025 }
    expect(upgradeAnalysis({ ...base, usedBenefitsBRL: 0 }).netBenefit).toBe(600)
    expect(upgradeAnalysis({ ...base, usedBenefitsBRL: 0 }).verdict).toBe('recomendado')
  })
})

describe('projeções', () => {
  it('projeção mensal cumulativa', () => expect(monthlyProjection(39000, 1000, 3)).toEqual([40000, 41000, 42000]))
  it('cronograma reverso', () => {
    expect(reversePlan({ currentMiles: 39000, targetMiles: 50000, months: 9, organicPerMonth: 1000 })).toEqual({
      deficit: 11000,
      months: 9,
      requiredPerMonth: 1223,
      organicTotal: 9000,
      remainingAfterOrganic: 2000,
      onTrack: false,
    })
  })
  it('valor da carteira', () => expect(portfolioValue(39000, 25)).toBe(975))
})

describe('precisão monetária', () => {
  it('round2 corrige 1.005', () => expect(round2(1.005)).toBe(1.01))
  it('soma em centavos', () => expect(sumMoney([0.1, 0.2])).toBe(0.3))
})
