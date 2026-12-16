import { describe, expect, it } from 'vitest'
import { compareScenarios, goalReachedAt, goalTimeline, monthlyAccrual, simulateGoal } from './scenarios'
import { buildPlan } from './plan'
import { useAppStore } from '@/store/useAppStore'

const state = () => useAppStore.getState()
const NOW = new Date(2026, 11, 16)

describe('Cenários "E se...?"', () => {
  it('acúmulo do cartão atual: R$ 5.000 ÷ 5,40 × 1 pt/USD ≈ 925 pts/mês na Esfera', () => {
    const a = monthlyAccrual(state(), state().profile)
    expect(a.cardProgram).toBe('esfera')
    expect(Math.round(a.total)).toBe(925)
  })
  it('hoje: 30.000 milhas possíveis sem bônus (Livelo fica abaixo do mínimo)', () => {
    const tl = goalTimeline(state(), { ...state().profile, transferBonusPct: 0 }, NOW)
    expect(tl[0].miles).toBe(30000)
    expect(tl[0].points).toBe(39000)
  })
  it('milhas crescem mês a mês e atingem 38.000 antes de set/2027 sem bônus', () => {
    const tl = goalTimeline(state(), { ...state().profile, transferBonusPct: 0 }, NOW)
    for (let i = 1; i < tl.length; i++) expect(tl[i].miles).toBeGreaterThanOrEqual(tl[i - 1].miles)
    const r = goalReachedAt(tl, 38000)
    expect(r).not.toBeNull()
    expect(r!.month).toBe(9)
  })
  it('bônus de 80% sobre 30.000 Esfera atinge a meta já no mês 0', () => {
    const r = goalReachedAt(goalTimeline(state(), { ...state().profile, transferBonusPct: 80 }, NOW), 38000)
    expect(r?.month).toBe(0)
  })
  it('cenário otimista nunca termina com menos milhas que o cauteloso', () => {
    const [c, , o] = compareScenarios(state(), NOW)
    expect(o.final.miles).toBeGreaterThanOrEqual(c.final.miles)
  })
  it('simulateGoal separa o ganho do bônus', () => {
    const r = simulateGoal({ ...state(), simulation: { ...state().simulation, transferBonusPct: 50 } }, NOW)
    expect(r.bonusGain).toBeGreaterThan(0)
  })
  it('plano tem marco da viagem e passo para a Livelo abaixo do mínimo', () => {
    const p = buildPlan(state(), NOW)
    expect(p.some((s) => s.id === 'trip' && s.month === '2027-09')).toBe(true)
    expect(p.some((s) => s.id === 'min-livelo')).toBe(true)
  })
})

import { bonusEffect, destinationValues } from './analytics'
describe('Análises', () => {
  it('efeito do bônus é crescente e começa em 30.000 sem bônus', () => {
    const b = bonusEffect(state())
    expect(b[0]).toEqual({ bonus: 0, miles: 30000 })
    for (let i = 1; i < b.length; i++) expect(b[i].miles).toBeGreaterThan(b[i - 1].miles)
  })
  it('valor por destino respeita mínimos (Livelo fora da LATAM)', () => {
    const latam = destinationValues(state()).find((d) => d.id === 'latampass')!
    expect(latam.miles).toBe(30000)
    expect(latam.blockedBy).toContain('Livelo')
  })
})
