import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { LoyaltyProgram } from '@/types'
import { Button, Input, Label, Select, Textarea } from '@/components/ui'
import { toISODate } from '@/utils/dates'

const formSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe o nome').max(60),
    category: z.enum(['banco', 'aerea', 'hibrido']),
    balance: z.number({ error: 'Informe um número' }).int('Use número inteiro').min(0, 'Não pode ser negativo'),
    blocked: z.number({ error: 'Informe um número' }).int().min(0),
    expired: z.number({ error: 'Informe um número' }).int().min(0),
    expiresAt: z.string().optional(),
    expiringAmount: z.number().int().min(0).optional().or(z.nan().transform(() => undefined)),
    acquisitionCostBRL: z.number({ error: 'Informe um número' }).min(0),
    origin: z.string().max(120),
    transferable: z.boolean(),
    rules: z.string().max(500),
    notes: z.string().max(500),
  })
  .refine((v) => v.blocked <= v.balance + v.blocked, { path: ['blocked'] })
type FormValues = z.input<typeof formSchema>

export function ProgramForm({ program, onSave, onCancel }: { program?: LoyaltyProgram; onSave: (p: LoyaltyProgram) => void; onCancel: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: program?.name ?? '',
      category: program?.category ?? 'aerea',
      balance: program?.balance ?? 0,
      blocked: program?.blocked ?? 0,
      expired: program?.expired ?? 0,
      expiresAt: program?.expiresAt ?? '',
      expiringAmount: program?.expiringAmount,
      acquisitionCostBRL: program?.acquisitionCostBRL ?? 0,
      origin: program?.origin ?? '',
      transferable: program?.transferable ?? false,
      rules: program?.rules ?? '',
      notes: program?.notes ?? '',
    },
  })

  const submit = handleSubmit((v) => {
    const parsed = formSchema.parse(v)
    onSave({
      id: program?.id ?? parsed.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') + '-' + Date.now().toString(36),
      ...parsed,
      expiresAt: parsed.expiresAt || undefined,
      updatedAt: toISODate(new Date()),
      quality: 'REAL',
    })
  })

  const err = (k: keyof FormValues) => errors[k]?.message && <p className="mt-1 text-[11px] text-neg">{String(errors[k]?.message)}</p>

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pf-name">Nome</Label>
          <Input id="pf-name" {...register('name')} />
          {err('name')}
        </div>
        <div>
          <Label htmlFor="pf-cat">Categoria</Label>
          <Select id="pf-cat" {...register('category')}>
            <option value="banco">Programa bancário / intermediário</option>
            <option value="aerea">Companhia aérea</option>
            <option value="hibrido">Híbrido</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="pf-bal">Saldo disponível</Label>
          <Input id="pf-bal" type="number" {...register('balance', { valueAsNumber: true })} />
          {err('balance')}
        </div>
        <div>
          <Label htmlFor="pf-blk">Pontos bloqueados</Label>
          <Input id="pf-blk" type="number" {...register('blocked', { valueAsNumber: true })} />
          {err('blocked')}
        </div>
        <div>
          <Label htmlFor="pf-exp">Data de validade (mais próxima)</Label>
          <Input id="pf-exp" type="date" {...register('expiresAt')} />
        </div>
        <div>
          <Label htmlFor="pf-expamt">Quantidade que vence</Label>
          <Input id="pf-expamt" type="number" placeholder="Opcional" {...register('expiringAmount', { valueAsNumber: true })} />
        </div>
        <div>
          <Label htmlFor="pf-cost" hint="0 = orgânico">Custo de aquisição total (R$)</Label>
          <Input id="pf-cost" type="number" step="0.01" {...register('acquisitionCostBRL', { valueAsNumber: true })} />
          {err('acquisitionCostBRL')}
        </div>
        <div>
          <Label htmlFor="pf-expired">Pontos já expirados</Label>
          <Input id="pf-expired" type="number" {...register('expired', { valueAsNumber: true })} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="pf-origin">Origem dos pontos</Label>
          <Input id="pf-origin" placeholder="Ex.: cartão Santander, compra bonificada, clube" {...register('origin')} />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-navy" {...register('transferable')} />
          Pontos podem ser transferidos para outros programas
        </label>
        <div className="sm:col-span-2">
          <Label htmlFor="pf-rules">Regras conhecidas</Label>
          <Textarea id="pf-rules" {...register('rules')} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="pf-notes">Observações</Label>
          <Textarea id="pf-notes" {...register('notes')} />
        </div>
      </div>
      <p className="text-[11px] text-muted">Nunca informe senhas ou credenciais de bancos e programas. O AeroMile só precisa dos saldos.</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary">
          Salvar
        </Button>
      </div>
    </form>
  )
}
