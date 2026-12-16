import { describe, expect, it } from 'vitest'
import { computeInsights, planTransfers } from './intelligence'
import { useAppStore } from '@/store/useAppStore'

const state = () => useAppStore.getState()

describe('AeroMile Intelligence Engine', () => {
  it('Livelo (9.000) fica fora da transferência para LATAM Pass (mínimo 12.000)', () => {
    const plan = planTransfers(state(), 'latampass', 0)
    const livelo = plan.find((l) => l.from === 'livelo')!
    expect(livelo.eligible).toBe(false)
    expect(plan.find((l) => l.from === 'esfera')!.totalMiles).toBe(30000)
  })
  it('bônus simulado aumenta as milhas elegíveis', () => {
    const plan = planTransfers(state(), 'latampass', 80)
    expect(plan.find((l) => l.from === 'esfera')!.totalMiles).toBe(54000)
  })
  it('saldo consolidado inicial = 39.000', () => {
    expect(computeInsights(state()).balance.available).toBe(39000)
  })
  it('sem campanha cadastrada, recomenda aguardar (não inventa bônus ativo)', () => {
    const r = computeInsights(state()).recommendations.find((x) => x.id === 'transfer-timing')!
    expect(r.action).toMatch(/Aguardar/)
    expect(r.quality).toBe('ESTIMADA')
  })
  it('toda recomendação tem ação, cálculo, premissas e alternativas', () => {
    for (const r of computeInsights(state()).recommendations) {
      expect(r.action.length).toBeGreaterThan(5)
      expect(r.calculation.length).toBeGreaterThan(5)
      expect(r.alternative.length).toBeGreaterThan(2)
      expect(Array.isArray(r.premises)).toBe(true)
    }
  })
})
