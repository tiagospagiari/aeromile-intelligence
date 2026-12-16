import { ArrowRight, CalendarCheck, Check, Coins, PiggyBank, Plane, SlidersHorizontal, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useInsights } from '@/hooks/useInsights'
import { useGoalSimulation, usePlan } from '@/hooks/useScenarios'
import { useAppStore } from '@/store/useAppStore'
import { Card, CardHeader } from '@/components/ui'
import { ActionCard } from '@/components/cards/ActionCard'
import { ProgressRing } from '@/components/dashboard/ProgressRing'
import { GoalChart } from '@/components/charts/GoalChart'
import { Term } from '@/components/help/Term'
import { DestinationArt } from '@/modules/destinations/DestinationArt'
import { DetailedOverview } from './DetailedOverview'
import { ORIGIN } from '@/data/destinations'
import { monthLabel } from '@/engine/plan'
import { fmtBRL0, fmtInt } from '@/utils/currency'
import { monthName } from '@/utils/dates'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/utils/cn'

const monthYear = (d: Date) => format(d, "MMMM 'de' yyyy", { locale: ptBR })

export function OverviewPage() {
  const i = useInsights()
  const g = useGoalSimulation()
  const plan = usePlan()
  const goal = useAppStore((s) => s.goal)
  const profile = useAppStore((s) => s.profile)
  const programs = useAppStore((s) => s.programs)
  const uiMode = useAppStore((s) => s.uiMode)
  const done = useAppStore((s) => s.planDone)
  const toggleStep = useAppStore((s) => s.toggleStep)
  const targetName = programs.find((p) => p.id === goal.targetProgram)?.name ?? goal.targetProgram
  const detailed = uiMode === 'detalhado'

  const todayMiles = g.timeline[0].miles
  const pct = Math.min(100, (todayMiles / goal.targetMiles) * 100)
  const missing = Math.max(0, goal.targetMiles - todayMiles)
  const nextSteps = plan.filter((s) => !done[s.id] && s.kind !== 'marco').slice(0, 3)
  const withBalance = programs.filter((p) => p.balance > 0)

  return (
    <div className="space-y-6">
      {/* HERO: meta e progresso */}
      <section className="hero-grad overflow-hidden rounded-3xl text-white shadow-lg">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ProgressRing value={pct} label={`${Math.round(pct)}%`} sub="da meta hoje" light />
            <div className="min-w-0">
              <p className="text-sm font-medium text-blue-200">Olá, {profile.name}</p>
              <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                Sua viagem para {i.dest.city} em {monthName(goal.targetMonth)} de {goal.targetYear}
              </h1>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-blue-100">
                Hoje seus pontos já viram <strong className="num text-white">{fmtInt(todayMiles)}</strong> das <strong className="num text-white">{fmtInt(goal.targetMiles)}</strong> milhas {targetName} da meta.{' '}
                {missing > 0 ? <>Faltam <strong className="num text-white">{fmtInt(missing)}</strong>.</> : 'Meta já coberta!'}
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium ring-1 ring-white/15">
                <span className={cn('h-2 w-2 rounded-full', g.status === 'fora' ? 'bg-yellow' : 'bg-pos2')} />
                {g.status === 'ja' && 'Você já tem o suficiente para a meta'}
                {g.status === 'no_prazo' && g.reached && `No ritmo atual, você chega lá em ${monthYear(g.reached.date)}`}
                {g.status === 'fora' && 'No ritmo atual, a meta não fecha a tempo'}
                {i.isSimulated && <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] text-amber-200">simulação</span>}
              </div>
            </div>
          </div>
          <div className="hidden w-64 overflow-hidden rounded-2xl ring-1 ring-white/15 lg:block">
            <DestinationArt d={i.dest} className="h-28 w-full" />
            <div className="bg-white/5 px-4 py-3 text-sm">
              <div className="font-semibold">
                {ORIGIN.city} → {i.dest.city}
              </div>
              <div className="text-xs text-blue-200">
                Ida e volta · econômica · {i.monthsToGoal} meses até a viagem
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-white/10 bg-black/10 px-6 py-3 sm:px-8">
          <Link to="/simulador" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-blue-50">
            <SlidersHorizontal size={15} /> Simular cenários
          </Link>
          <Link to="/plano" className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/10">
            <CalendarCheck size={15} /> Ver meu plano
          </Link>
        </div>
      </section>

      {/* NÚMEROS ESSENCIAIS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Wallet size={18} />} title="Seus pontos hoje" value={fmtInt(i.balance.available)} sub={withBalance.map((p) => `${p.name} ${fmtInt(p.balance)}`).join(' · ') || 'Nenhum saldo cadastrado'} />
        <StatCard
          icon={<Coins size={18} />}
          title={
            <>
              Quanto valem <span className="text-xs font-normal">(estimativa)</span>
            </>
          }
          value={fmtBRL0(i.valueBRL)}
          sub={
            <>
              Pelo <Term k="valorMilheiro">valor do milheiro</Term> que você definiu
            </>
          }
        />
        <StatCard icon={<TrendingUp size={18} />} title="Você ganha por mês" value={`+${fmtInt(g.monthly)}`} sub={i.card.id === 'custom-current' ? 'pontos com o seu cartão atual (1 ponto por dólar)' : `pontos com o ${i.card.name}`} simulated={i.isSimulated} />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* O QUE FAZER AGORA */}
        <Card className="xl:col-span-3">
          <CardHeader
            icon={<Sparkles size={16} />}
            title="O que fazer agora"
            subtitle="As decisões que mais pesam no seu bolso, em ordem"
            action={
              <Link to="/estrategias" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Ver todas <ArrowRight size={13} />
              </Link>
            }
          />
          <div className="divide-y divide-line">
            {i.recommendations.slice(0, 3).map((r, idx) => (
              <ActionCard key={r.id} r={r} rank={idx + 1} detailed={detailed} />
            ))}
          </div>
        </Card>

        {/* PRÓXIMOS PASSOS */}
        <Card className="xl:col-span-2">
          <CardHeader
            icon={<CalendarCheck size={16} />}
            title="Próximos passos"
            subtitle="Marque conforme for fazendo"
            action={
              <Link to="/plano" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Plano completo <ArrowRight size={13} />
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {nextSteps.map((s) => (
              <li key={s.id} className="flex gap-3 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleStep(s.id)}
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-slate-300 hover:border-brand"
                  aria-label={`Marcar "${s.title}" como feito`}
                >
                  {done[s.id] && <Check size={13} />}
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{s.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>
                  <p className="mt-1 text-[11px] font-medium text-info">{monthLabel(s.month)}</p>
                </div>
              </li>
            ))}
            {nextSteps.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted">Tudo em dia por aqui!</li>}
          </ul>
        </Card>
      </div>

      {/* CAMINHO ATÉ A META */}
      <Card>
        <CardHeader
          icon={<Plane size={16} />}
          title="Caminho até a meta"
          subtitle={`Quantas milhas ${targetName} você conseguiria em cada mês, juntando o que já tem com o que o cartão vai gerar`}
          action={
            <Link to="/analises" className="hidden items-center gap-1 text-xs font-semibold text-brand hover:underline sm:inline-flex">
              Mais análises <ArrowRight size={13} />
            </Link>
          }
        />
        <div className="px-2 pt-4 pb-2 sm:px-4">
          <GoalChart timeline={g.timeline} compare={g.bonusGain > 0 ? g.noBonus : undefined} target={goal.targetMiles} simulated={i.isSimulated} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-5 py-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <PiggyBank size={14} /> Previsão para {monthName(goal.targetMonth)}/{goal.targetYear}: <strong className="num text-ink">{fmtInt(g.final.miles)} milhas</strong>
          </span>
          {g.bonusGain > 0 && <span className="num">O bônus simulado soma {fmtInt(g.bonusGain)} milhas</span>}
          <span>
            Projeção <Term k="estimada">estimada</Term>, não é garantia.
          </span>
        </div>
      </Card>

      {detailed && <DetailedOverview />}
    </div>
  )
}

function StatCard({ icon, title, value, sub, simulated }: { icon: React.ReactNode; title: React.ReactNode; value: string; sub: React.ReactNode; simulated?: boolean }) {
  return (
    <Card className={cn('p-5', simulated && 'sim-stripe')}>
      <div className="flex items-center gap-2.5 text-sm font-medium text-muted">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">{icon}</span>
        {title}
      </div>
      <p className="num mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{sub}</p>
    </Card>
  )
}
