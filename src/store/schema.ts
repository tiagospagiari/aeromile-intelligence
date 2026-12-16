/** Esquemas Zod: validam entradas de formulário e arquivos importados antes de chegarem ao estado. */
import { z } from 'zod'

const quality = z.enum(['REAL', 'HISTORICA', 'SIMULADA', 'ESTIMADA', 'PROJETADA'])
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Data inválida')

export const programSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, 'Informe o nome').max(60),
  category: z.enum(['banco', 'aerea', 'hibrido']),
  balance: z.number().int('Use números inteiros').min(0, 'Saldo não pode ser negativo').max(50_000_000),
  blocked: z.number().int().min(0).max(50_000_000),
  expired: z.number().int().min(0).max(50_000_000),
  updatedAt: isoDate,
  expiresAt: isoDate.optional().or(z.literal('').transform(() => undefined)),
  expiringAmount: z.number().int().min(0).optional(),
  acquisitionCostBRL: z.number().min(0).max(10_000_000),
  origin: z.string().max(120),
  transferable: z.boolean(),
  rules: z.string().max(500),
  notes: z.string().max(500),
  quality,
})

export const alertSchema = z.object({
  id: z.string(),
  type: z.enum(['preco_abaixo', 'milhas_abaixo', 'bonus_acima', 'campanha_compra', 'upgrade', 'vencimento']),
  label: z.string().trim().min(3, 'Descreva o alerta').max(80),
  target: z.string().optional(),
  threshold: z.number().min(0, 'Valor deve ser positivo'),
  channel: z.enum(['interno', 'email', 'whatsapp', 'push']),
  active: z.boolean(),
  createdAt: z.string(),
  lastTriggeredAt: z.string().optional(),
})

export const ledgerSchema = z.object({
  id: z.string(),
  date: isoDate,
  programId: z.string(),
  type: z.enum(['saldo_inicial', 'acumulo', 'compra', 'clube', 'bonus', 'transferencia', 'emissao', 'expiracao', 'ajuste']),
  points: z.number(),
  costBRL: z.number().min(0),
  savedBRL: z.number().optional(),
  note: z.string().max(200),
})

export const campaignSchema = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  bonusPct: z.number().min(0).max(300),
  capMiles: z.number().min(0).optional(),
  validUntil: isoDate,
  sourceUrl: z.string().max(300).optional(),
  note: z.string().max(200),
})

/** Arquivo de exportação/importação. Campos desconhecidos são descartados. */
export const exportFileSchema = z.object({
  app: z.literal('aeromile-intelligence'),
  version: z.number(),
  exportedAt: z.string(),
  state: z.object({
    programs: z.array(programSchema),
    ledger: z.array(ledgerSchema),
    alerts: z.array(alertSchema),
    activeCampaigns: z.array(campaignSchema).default([]),
    profile: z.record(z.string(), z.unknown()),
    goal: z.record(z.string(), z.unknown()),
    valuations: z.record(z.string(), z.number().min(0)),
    planDone: z.record(z.string(), z.boolean()).optional(),
    customTasks: z.array(z.object({ id: z.string(), month: z.string().regex(/^\d{4}-\d{2}$/), title: z.string().min(1).max(200) })).optional(),
  }),
})
export type ExportFile = z.infer<typeof exportFileSchema>
