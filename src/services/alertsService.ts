/**
 * Avaliação de alertas e despacho de notificações.
 * MVP: canal 'interno'. Os canais email/whatsapp/push têm a interface pronta, mas não estão configurados.
 */
import type { AlertRule, AppNotification, Destination, FlightSearch } from '@/types'
import type { ActiveCampaign } from '@/store/useAppStore'
import type { Insights } from '@/engine/intelligence'
import { syntheticPriceHistory } from '@/data/flightsAndLatam'
import { destinationsCatalog } from '@/data/destinations'
import { fmtBRL, fmtInt } from '@/utils/currency'
import { daysUntil } from '@/utils/dates'

export interface NotificationChannel {
  id: AlertRule['channel']
  configured: boolean
  send(n: AppNotification): Promise<void>
}

export const channels: Record<AlertRule['channel'], NotificationChannel> = {
  interno: { id: 'interno', configured: true, send: async () => {} },
  email: { id: 'email', configured: false, send: async () => Promise.reject(new Error('Canal de e-mail não configurado')) },
  whatsapp: { id: 'whatsapp', configured: false, send: async () => Promise.reject(new Error('Canal WhatsApp não configurado')) },
  push: { id: 'push', configured: false, send: async () => Promise.reject(new Error('Push não configurado')) },
}

export interface AlertEvaluation {
  alert: AlertRule
  triggered: boolean
  current: string
  simulated: boolean
}

export function evaluateAlerts(alerts: AlertRule[], ctx: { insights: Insights; campaigns: ActiveCampaign[]; search: FlightSearch }): AlertEvaluation[] {
  const destOf = (id?: string): Destination => destinationsCatalog.find((d) => d.id === id) ?? destinationsCatalog[0]
  return alerts.map((a) => {
    if (!a.active) return { alert: a, triggered: false, current: 'Pausado', simulated: false }
    switch (a.type) {
      case 'preco_abaixo': {
        const h = syntheticPriceHistory(destOf(a.target), { ...ctx.search, destination: a.target ?? ctx.search.destination }, new Date())
        const cur = h[h.length - 1].min
        return { alert: a, triggered: cur <= a.threshold, current: `${fmtBRL(cur)} (série sintética)`, simulated: true }
      }
      case 'milhas_abaixo': {
        const h = syntheticPriceHistory(destOf(a.target), ctx.search, new Date())
        const cur = h[h.length - 1].milesMin
        return { alert: a, triggered: cur <= a.threshold, current: `${fmtInt(cur)} milhas (série sintética)`, simulated: true }
      }
      case 'bonus_acima': {
        const c = ctx.campaigns.filter((x) => (!a.target || x.to === a.target) && daysUntil(x.validUntil) >= 0)
        const best = Math.max(0, ...c.map((x) => x.bonusPct))
        return { alert: a, triggered: best >= a.threshold, current: c.length ? `${best}% (campanha cadastrada)` : 'Nenhuma campanha cadastrada', simulated: false }
      }
      case 'campanha_compra': {
        const c = ctx.campaigns.filter((x) => x.from === 'compra' && daysUntil(x.validUntil) >= 0)
        const best = Math.max(0, ...c.map((x) => x.bonusPct))
        return { alert: a, triggered: c.length > 0 && best >= a.threshold, current: c.length ? `${best}% de desconto/bônus` : 'Nenhuma campanha de compra cadastrada', simulated: false }
      }
      case 'upgrade': {
        const best = ctx.insights.upgrades[0]
        const v = best?.analysis.netBenefit ?? 0
        return { alert: a, triggered: v >= a.threshold, current: best ? `${best.card.name}: ${fmtBRL(v)}/ano (estimado)` : '—', simulated: false }
      }
      case 'vencimento': {
        const e = ctx.insights.expiring.find((x) => x.days <= a.threshold)
        return { alert: a, triggered: !!e, current: e ? `${e.name}: ${e.days} dias` : ctx.insights.missingExpiry.length ? 'Validade não informada em alguns programas' : 'Sem vencimentos próximos', simulated: false }
      }
    }
  })
}

export function toNotifications(evals: AlertEvaluation[]): AppNotification[] {
  const day = new Date().toISOString().slice(0, 10)
  return evals
    .filter((e) => e.triggered)
    .map((e) => ({
      id: `${e.alert.id}:${day}`,
      date: new Date().toISOString(),
      title: e.alert.label,
      body: `${e.current}${e.simulated ? ' — dado SIMULADO, não é oportunidade real' : ''}`,
      read: false,
      alertId: e.alert.id,
    }))
}
