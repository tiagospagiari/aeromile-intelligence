import { ArrowRight, CheckCircle2, CircleAlert, FlaskConical, RotateCcw, Shuffle } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAppStore } from '@/store/useAppStore'
import { useGoalSimulation, useScenarioComparison } from '@/hooks/useScenarios'
import { useInsights } from '@/hooks/useInsights'
import { Button, Card, CardHeader, PageHeader } from '@/components/ui'
import { Slider } from '@/components/ui/Slider'
import { GoalChart } from '@/components/charts/GoalChart'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { AXIS, GRID, SERIES } from '@/components/charts/theme'
import { Term } from '@/components/help/Term'
import { SIMULATION_PRESETS } from '@/data/simulatedCampaigns'
import type { SimulationMode } from '@/types'
import { fmtBRL0, fmtDec, fmtInt } from '@/utils/currency'
import { fmtMonth, monthName } from '@/utils/dates'
import { cn } from '@/utils/cn'

const monthYear = (d: Date) => format(d, "MMMM 'de' yyyy", { locale: ptBR })

const PRESETS: { mode: SimulationMode; label: string; desc: string }[] = [
  { mode: 'conservador', label: 'Cauteloso', desc: `Bônus ${SIMULATION_PRESETS.conservador.transferBonusPct}%, gasta 10% menos, dólar 5% mais caro` },
  { mode: 'realista', label: 'Provável', desc: `Bônus ${SIMULATION_PRESETS.realista.transferBonusPct}%, gasto e dólar de hoje` },
  { mode: 'otimista', label: 'Otimista', desc: `Bônus ${SIMULATION_PRESETS.otimista.transferBonusPct}%, gasta 10% mais, dólar 3% mais barato` },
]

export function SimulatorPage() {
  const sim = useAppStore((s) => s.simulation)
  const profile = useAppStore((s) => s.profile)
  const goal = useAppStore((s) => s.goal)
  const programs = useAppStore((s) => s.programs)
  const setSimulation = useAppStore((s) => s.setSimulation)
  const applyMode = useAppStore((s) => s.applyMode)
  const reset = useAppStore((s) => s.resetSimulation)
  const g = useGoalSimulation()
  const scenarios = useScenarioComparison()
  const { isSimulated, plan, targetValue } = useInsights()
  const targetName = programs.find((p) => p.id === goal.targetProgram)?.name ?? goal.targetProgram

  const chartData = scenarios[0].timeline.map((t, idx) => ({
    m: idx === 0 ? 'Hoje' : fmtMonth(t.date),
    ...Object.fromEntries(scenarios.map((s) => [s.key, s.timeline[idx]?.miles])),
  }))

  return (
    <>
      <PageHeader
        eyebrow="Simulador"
        title="E se eu...?"
        description="Mexa nos controles e veja na hora o que muda na sua viagem. Nada aqui altera seus dados reais, e você pode voltar quando quiser."
        actions={
          isSimulated && (
            <Button onClick={reset}>
              <RotateCcw size={15} /> Voltar aos meus números reais
            </Button>
          )
        }
      />

      {/* Atalhos de cenário */}
      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
        {PRESETS.map((p) => (
          <button
            key={p.mode}
            type="button"
            onClick={() => applyMode(p.mode)}
            className={cn(
              'rounded-2xl border bg-white p-3 text-left sm:p-4 shadow-[var(--shadow-card)] transition-all hover:border-info',
              sim.mode === p.mode && isSimulated ? 'border-brand ring-2 ring-brand/15' : 'border-line',
            )}
          >
            <span className="text-sm font-semibold text-ink">{p.label}</span>
            <span className="mt-0.5 hidden text-xs leading-relaxed text-muted sm:block">{p.desc}</span>
            <span className="num mt-0.5 block text-[11px] text-muted sm:hidden">bônus {SIMULATION_PRESETS[p.mode as keyof typeof SIMULATION_PRESETS].transferBonusPct}%</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Controles */}
        <Card className="space-y-7 p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FlaskConical size={16} className="text-amber" /> Seus controles
          </div>
          <Slider
            label={<Term k="bonus">Bônus de transferência</Term>}
            help="Promoção hipotética na hora de passar os pontos para a companhia aérea."
            value={sim.transferBonusPct}
            min={0}
            max={120}
            step={5}
            marks={[0, 30, 50, 80, 100]}
            format={(v) => `${v}%`}
            onChange={(v) => setSimulation({ transferBonusPct: v })}
            baseline={{ value: 0, label: 'sem bônus' }}
          />
          <Slider
            label="Gasto por mês no cartão"
            help="Quanto mais você gasta no cartão, mais pontos ganha."
            value={sim.monthlySpendBRL}
            min={0}
            max={30000}
            step={250}
            format={fmtBRL0}
            onChange={(v) => setSimulation({ monthlySpendBRL: v })}
            baseline={{ value: profile.monthlySpendBRL, label: fmtBRL0(profile.monthlySpendBRL) }}
          />
          <Slider
            label="Cotação do dólar"
            help="Muitos cartões dão pontos por dólar gasto: dólar mais caro = menos pontos."
            value={sim.usdRate}
            min={4}
            max={7.5}
            step={0.05}
            format={(v) => `R$ ${fmtDec(v)}`}
            onChange={(v) => setSimulation({ usdRate: v })}
            baseline={{ value: profile.usdRate, label: `R$ ${fmtDec(profile.usdRate)}` }}
          />
          <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            Os bônus aqui são <strong>hipóteses</strong>. O AeroMile não sabe de promoções futuras e nunca mostra uma simulação como se fosse real.
          </p>
        </Card>

        {/* Resposta */}
        <div className="space-y-6 xl:col-span-3">
          <Card className={cn('overflow-hidden', isSimulated && 'ring-2 ring-amber-200')}>
            <div className={cn('p-5 sm:p-6', isSimulated ? 'sim-stripe bg-amber-50/40' : 'bg-brand-soft/60')}>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">Resposta</p>
              <div className="mt-2 flex items-start gap-3">
                {g.status === 'fora' ? <CircleAlert className="mt-1 shrink-0 text-amber" size={26} /> : <CheckCircle2 className="mt-1 shrink-0 text-pos" size={26} />}
                <p className="text-xl leading-snug font-semibold text-ink sm:text-2xl">
                  {g.status === 'ja' && <>Com esses números, você já tem milhas para a viagem hoje.</>}
                  {g.status === 'no_prazo' && g.reached && (
                    <>
                      Você junta as {fmtInt(goal.targetMiles)} milhas em <span className="text-brand">{monthYear(g.reached.date)}</span>.
                    </>
                  )}
                  {g.status === 'fora' && (
                    <>
                      Faltariam <span className="text-amber">{fmtInt(-g.surplus)} milhas</span> em {monthName(goal.targetMonth)} de {goal.targetYear}.
                    </>
                  )}
                </p>
              </div>
              <div className="num mt-5 grid grid-cols-3 gap-3">
                <MiniStat label={`Em ${monthName(goal.targetMonth).slice(0, 3)}/${String(goal.targetYear).slice(2)}`} value={fmtInt(g.final.miles)} sub="milhas possíveis" />
                <MiniStat label="Bônus rende" value={`+${fmtInt(g.bonusGain)}`} sub="milhas a mais" tone={g.bonusGain > 0 ? 'pos' : undefined} />
                <MiniStat label={g.surplus >= 0 ? 'Sobra' : 'Falta'} value={fmtInt(Math.abs(g.surplus))} sub="milhas na data" tone={g.surplus >= 0 ? 'pos' : 'warn'} />
              </div>
            </div>
            <div className="border-t border-line px-2 pt-4 pb-2 sm:px-4">
              <GoalChart timeline={g.timeline} compare={g.bonusGain > 0 ? g.noBonus : undefined} target={goal.targetMiles} simulated={isSimulated} height={240} />
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Shuffle size={16} />} title="Se você transferisse hoje" subtitle={`Como seus pontos virariam milhas ${targetName}, com o bônus que você escolheu`} />
            <div className="divide-y divide-line">
              {plan.map((l) => (
                <div key={l.from} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
                  <span className="w-28 font-medium text-ink">{l.fromName}</span>
                  {l.eligible ? (
                    <>
                      <span className="num text-muted">{fmtInt(l.points)} pontos</span>
                      <ArrowRight size={14} className="text-slate-400" />
                      <span className="num font-semibold text-ink">{fmtInt(l.totalMiles)} milhas</span>
                      {l.bonusMiles > 0 && <span className="num rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">+{fmtInt(l.bonusMiles)} de bônus</span>}
                      <span className="num ml-auto text-xs text-muted">≈ {fmtBRL0((l.totalMiles * targetValue) / 1000)}</span>
                    </>
                  ) : (
                    <span className="text-xs text-amber-800">
                      {l.reason}. <Term k="minimo">Por quê?</Term>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Comparação de cenários */}
      <Card className="mt-6">
        <CardHeader title="Comparando os três cenários" subtitle="Partindo dos seus números reais. Ajuda a ver o melhor e o pior caso de uma vez." />
        <div className="grid gap-px bg-line sm:grid-cols-3">
          {scenarios.map((s, idx) => (
            <div key={s.key} className="bg-white px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[idx] }} />
                {s.label}
              </div>
              <p className="num mt-2 text-2xl font-semibold text-ink">{fmtInt(s.final.miles)}</p>
              <p className="text-xs text-muted">milhas em {monthName(goal.targetMonth)}/{goal.targetYear}</p>
              <p className={cn('mt-2 text-xs font-medium', s.reached ? 'text-pos' : 'text-amber')}>{s.reached ? (s.reached.month === 0 ? 'Meta já coberta hoje' : `Meta em ${monthYear(s.reached.date)}`) : 'Meta não fecha a tempo'}</p>
            </div>
          ))}
        </div>
        <div className="h-64 border-t border-line px-2 pt-4 pb-2 sm:px-4">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
            <LineChart data={chartData} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="m" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)} mil`} width={52} />
              <Tooltip content={(p) => <ChartTooltip {...p} format={(v) => `${fmtInt(v)} milhas`} />} />
              <ReferenceLine y={goal.targetMiles} stroke="#059669" strokeDasharray="6 4" strokeWidth={2} />
              {scenarios.map((s, idx) => (
                <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={SERIES[idx]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">Linha verde tracejada = meta de {fmtInt(goal.targetMiles)} milhas. Todos os cenários são simulações.</p>
      </Card>
    </>
  )
}

function MiniStat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: 'pos' | 'warn' }) {
  return (
    <div className="rounded-xl bg-white/80 p-3 ring-1 ring-line">
      <p className="truncate text-[11px] font-medium text-muted">{label}</p>
      <p className={cn('mt-0.5 text-lg font-semibold sm:text-xl', tone === 'pos' ? 'text-pos' : tone === 'warn' ? 'text-amber' : 'text-ink')}>{value}</p>
      <p className="truncate text-[11px] text-muted">{sub}</p>
    </div>
  )
}
