import { FlaskConical, RotateCcw } from 'lucide-react'
import type { SimulationMode } from '@/types'
import { useAppStore } from '@/store/useAppStore'
import { Button, NumberField, Tabs } from '@/components/ui'
import { fmtBRL, fmtDec } from '@/utils/currency'

const MODES: { value: SimulationMode; label: string }[] = [
  { value: 'conservador', label: 'Conservador' },
  { value: 'realista', label: 'Realista' },
  { value: 'otimista', label: 'Otimista' },
  { value: 'personalizado', label: 'Personalizado' },
]

export function SimulatorBar() {
  const sim = useAppStore((s) => s.simulation)
  const profile = useAppStore((s) => s.profile)
  const setSimulation = useAppStore((s) => s.setSimulation)
  const applyMode = useAppStore((s) => s.applyMode)
  const reset = useAppStore((s) => s.resetSimulation)

  return (
    <div className="sim-stripe border-b border-amber-200 bg-amber-50/40 px-4 py-3 lg:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-amber">
          <FlaskConical size={14} /> SIMULADOR GLOBAL — valores hipotéticos
        </span>
        <Tabs value={sim.mode} onChange={applyMode} items={MODES} />
        <Button size="sm" variant="ghost" onClick={reset} className="ml-auto">
          <RotateCcw size={13} /> Restaurar parâmetros originais
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <NumberField label="Bônus de transferência" suffix="%" value={sim.transferBonusPct} max={200} onChange={(v) => setSimulation({ transferBonusPct: v })} hint="real: 0% (sem campanha)" />
        <NumberField label="Cotação do dólar" suffix="R$" step={0.01} value={sim.usdRate} min={0.5} max={20} onChange={(v) => setSimulation({ usdRate: v })} hint={`real: ${fmtDec(profile.usdRate)}`} />
        <NumberField label="Gasto mensal no cartão" suffix="R$" step={100} value={sim.monthlySpendBRL} max={1_000_000} onChange={(v) => setSimulation({ monthlySpendBRL: v })} hint={`real: ${fmtBRL(profile.monthlySpendBRL)}`} />
        <NumberField label="Horizonte" suffix="meses" value={sim.horizonMonths} min={1} max={36} onChange={(v) => setSimulation({ horizonMonths: Math.round(v) })} hint="padrão: 9" />
      </div>
    </div>
  )
}
