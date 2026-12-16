import { ArrowRight, Check, Flag, Plus, RefreshCw, Trash2, User } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addMonths } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { useGoalSimulation, usePlan } from '@/hooks/useScenarios'
import { Button, Card, Input, PageHeader, Progress, Select } from '@/components/ui'
import { monthKey, monthLabel, type PlanStep } from '@/engine/plan'
import { fmtInt } from '@/utils/currency'
import { cn } from '@/utils/cn'

export function PlanPage() {
  const steps = usePlan()
  const g = useGoalSimulation()
  const done = useAppStore((s) => s.planDone)
  const toggle = useAppStore((s) => s.toggleStep)
  const custom = useAppStore((s) => s.customTasks)
  const addTask = useAppStore((s) => s.addTask)
  const removeTask = useAppStore((s) => s.removeTask)
  const [showRoutine, setShowRoutine] = useState(false)

  const all: PlanStep[] = useMemo(
    () => [...steps, ...custom.map((t) => ({ id: t.id, month: t.month, title: t.title, detail: '', kind: 'pessoal' as const }))].sort((a, b) => a.month.localeCompare(b.month)),
    [steps, custom],
  )
  const visible = all.filter((s) => showRoutine || s.kind !== 'rotina')
  const months = [...new Set(visible.map((s) => s.month))]
  const actionable = all.filter((s) => s.kind !== 'marco')
  const doneCount = actionable.filter((s) => done[s.id]).length
  const nowKey = monthKey(new Date())
  const milesAt = (key: string) => g.timeline.find((t) => monthKey(t.date) === key)?.miles

  return (
    <>
      <PageHeader eyebrow="Meu plano" title="O que fazer em cada mês" description="Um roteiro do mês de hoje até a viagem. Ele se ajusta sozinho quando seus saldos mudam. Marque o que já fez e inclua suas próprias tarefas." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink">Seu progresso</p>
                <p className="num text-xs text-muted">
                  {doneCount} de {actionable.length} tarefas feitas
                </p>
              </div>
              <button type="button" onClick={() => setShowRoutine((v) => !v)} className="inline-flex items-center gap-1.5 text-xs font-medium text-info hover:underline">
                <RefreshCw size={13} /> {showRoutine ? 'Esconder tarefas mensais repetidas' : 'Mostrar tarefas mensais'}
              </button>
            </div>
            <div className="mt-3">
              <Progress value={actionable.length ? (doneCount / actionable.length) * 100 : 0} tone="pos" />
            </div>
          </Card>

          <ol className="relative space-y-4 border-l-2 border-dashed border-slate-200 pl-6">
            {months.map((m) => {
              const items = visible.filter((s) => s.month === m)
              const miles = milesAt(m)
              const isNow = m === nowKey
              return (
                <li key={m} className="relative">
                  <span className={cn('absolute top-4 -left-[33px] h-4 w-4 rounded-full border-4 border-bg', isNow ? 'bg-info' : items.some((s) => s.kind === 'marco') ? 'bg-pos' : 'bg-slate-300')} />
                  <Card className={cn(isNow && 'ring-2 ring-info/20')}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
                      <h3 className="text-[15px] font-semibold text-ink">
                        {monthLabel(m)} {isNow && <span className="ml-1 rounded-full bg-info px-2 py-0.5 text-[10px] font-semibold text-white uppercase">agora</span>}
                      </h3>
                      {miles != null && <span className="num text-xs text-muted">previsão: {fmtInt(miles)} milhas possíveis</span>}
                    </div>
                    <ul className="divide-y divide-line">
                      {items.map((s) => (
                        <li key={s.id} className="flex items-start gap-3 px-5 py-3">
                          {s.kind === 'marco' ? (
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-pos">
                              <Flag size={13} />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggle(s.id)}
                              className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors', done[s.id] ? 'border-pos bg-pos text-white' : 'border-slate-300 hover:border-brand')}
                              aria-label={done[s.id] ? `Desmarcar "${s.title}"` : `Marcar "${s.title}" como feito`}
                              aria-pressed={!!done[s.id]}
                            >
                              {done[s.id] && <Check size={14} strokeWidth={3} />}
                            </button>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className={cn('text-sm font-medium', done[s.id] ? 'text-muted line-through' : 'text-ink', s.kind === 'marco' && 'font-semibold text-pos')}>
                              {s.kind === 'pessoal' && <User size={12} className="mr-1 inline text-info" />}
                              {s.title}
                            </p>
                            {s.detail && <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>}
                          </div>
                          {s.link && (
                            <Link to={s.link} className="mt-0.5 shrink-0 text-xs font-semibold text-brand hover:underline" aria-label={`Abrir: ${s.title}`}>
                              <ArrowRight size={15} />
                            </Link>
                          )}
                          {s.kind === 'pessoal' && (
                            <button type="button" onClick={() => removeTask(s.id)} className="mt-0.5 shrink-0 text-slate-400 hover:text-neg" aria-label="Excluir tarefa">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Card>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="space-y-6">
          <AddTask onAdd={addTask} />
          <Card className="p-5 text-sm leading-relaxed text-muted">
            <p className="font-semibold text-ink">Como o plano é montado</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
              <li>Usa seus saldos reais e quanto o cartão gera por mês.</li>
              <li>A data da meta vem da previsão sem bônus, para não contar com promoção que pode não acontecer.</li>
              <li>A transferência fica para perto da emissão, porque depois de feita não dá para desfazer.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}

function AddTask({ onAdd }: { onAdd: (t: { month: string; title: string }) => void }) {
  const opts = Array.from({ length: 13 }, (_, i) => monthKey(addMonths(new Date(), i)))
  const [month, setMonth] = useState(opts[0])
  const [title, setTitle] = useState('')
  const submit = () => {
    const t = title.trim()
    if (!t) return
    onAdd({ month, title: t.slice(0, 200) })
    setTitle('')
  }
  return (
    <Card className="p-5">
      <p className="text-sm font-semibold text-ink">Adicionar uma tarefa sua</p>
      <p className="mt-0.5 text-xs text-muted">Ex.: "Pedir isenção da anuidade", "Renovar passaporte".</p>
      <div className="mt-3 space-y-2">
        <Input placeholder="O que você quer lembrar?" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} aria-label="Tarefa" />
        <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mês">
          {opts.map((o) => (
            <option key={o} value={o}>
              {monthLabel(o)}
            </option>
          ))}
        </Select>
        <Button variant="primary" className="w-full" onClick={submit} disabled={!title.trim()}>
          <Plus size={15} /> Adicionar ao plano
        </Button>
      </div>
    </Card>
  )
}
