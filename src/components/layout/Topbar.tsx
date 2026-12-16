import { Bell, DollarSign, FlaskConical, Menu, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { Badge, Button, Dialog } from '@/components/ui'
import { fmtDateTime } from '@/utils/dates'
import { fmtDec } from '@/utils/currency'
import { dataSources, overallQuality } from '@/services/dataQualityService'
import { DataQualityPanel } from '@/modules/settings/DataQualityPanel'
import { cn } from '@/utils/cn'
import { useInsights } from '@/hooks/useInsights'

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const profile = useAppStore((s) => s.profile)
  const sim = useAppStore((s) => s.simulation)
  const simulatorOpen = useAppStore((s) => s.simulatorOpen)
  const toggleSimulator = useAppStore((s) => s.toggleSimulator)
  const lastDataUpdate = useAppStore((s) => s.lastDataUpdate)
  const notifications = useAppStore((s) => s.notifications)
  const markAllRead = useAppStore((s) => s.markAllRead)
  const programs = useAppStore((s) => s.programs)
  const activeCampaigns = useAppStore((s) => s.activeCampaigns)
  const { isSimulated } = useInsights()
  const [notifOpen, setNotifOpen] = useState(false)
  const [dqOpen, setDqOpen] = useState(false)

  const quality = useMemo(() => overallQuality(dataSources({ programs, profile, lastDataUpdate, activeCampaigns })), [programs, profile, lastDataUpdate, activeCampaigns])
  const unread = notifications.filter((n) => !n.read).length
  const usdSimulated = sim.usdRate !== profile.usdRate

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-white/90 px-4 backdrop-blur lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Abrir menu">
        <Menu size={18} />
      </Button>
      <div className="hidden min-w-0 items-center gap-4 text-xs text-muted md:flex">
        <span className="num truncate">Dados atualizados {fmtDateTime(lastDataUpdate)}</span>
        <span className={cn('num flex items-center gap-1 rounded-md px-1.5 py-0.5', usdSimulated ? 'sim-stripe font-semibold text-amber' : '')} title={usdSimulated ? 'Cotação simulada' : `Cotação informada em ${profile.usdRateDate}`}>
          <DollarSign size={12} />
          USD R$ {fmtDec(sim.usdRate)}
          {usdSimulated && ' (sim.)'}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        <Button size="sm" variant="ghost" onClick={() => setDqOpen(true)} title="Qualidade dos dados">
          <ShieldCheck size={15} className={quality.score >= 75 ? 'text-pos' : quality.score >= 50 ? 'text-amber' : 'text-neg'} />
          <span className="hidden sm:inline">Dados: {quality.label}</span>
        </Button>
        <Button size="sm" variant={simulatorOpen || isSimulated ? 'primary' : 'secondary'} onClick={toggleSimulator} aria-expanded={simulatorOpen}>
          <FlaskConical size={14} />
          <span className="hidden sm:inline">Simulador</span>
          {isSimulated && <Badge tone="warn" className="ml-0.5">ativo</Badge>}
        </Button>
        <div className="relative">
          <Button size="icon" variant="ghost" onClick={() => setNotifOpen((o) => !o)} aria-label="Notificações">
            <Bell size={17} />
            {unread > 0 && <span className="num absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neg px-1 text-[10px] font-semibold text-white">{unread}</span>}
          </Button>
          {notifOpen && (
            <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-line bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <span className="text-sm font-semibold">Notificações</span>
                <button className="text-xs text-info hover:underline" onClick={markAllRead}>
                  Marcar como lidas
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 && <p className="px-4 py-6 text-center text-xs text-muted">Nenhuma notificação. Alertas disparados aparecem aqui.</p>}
                {notifications.slice(0, 20).map((n) => (
                  <div key={n.id} className={cn('border-b border-line px-4 py-2.5 last:border-0', !n.read && 'bg-blue-50/40')}>
                    <p className="text-xs font-semibold">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{n.body}</p>
                    <p className="num mt-0.5 text-[10px] text-muted">{fmtDateTime(n.date)}</p>
                  </div>
                ))}
              </div>
              <Link to="/alertas" onClick={() => setNotifOpen(false)} className="block border-t border-line px-4 py-2 text-center text-xs font-medium text-info hover:bg-slate-50">
                Gerenciar alertas
              </Link>
            </div>
          )}
        </div>
        <Link to="/configuracoes" className="ml-1 flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-50">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy2 text-xs font-semibold text-white">{profile.name.slice(0, 1).toUpperCase()}</span>
          <span className="hidden text-sm font-medium lg:inline">{profile.name}</span>
        </Link>
      </div>
      <Dialog open={dqOpen} onClose={() => setDqOpen(false)} title="Qualidade dos dados" wide>
        <DataQualityPanel />
      </Dialog>
    </header>
  )
}
