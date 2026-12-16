import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { FlaskConical, RotateCcw } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { evaluateAlerts, toNotifications } from '@/services/alertsService'
import { Sidebar } from './Sidebar'
import { MobileTabs } from './MobileTabs'
import { Topbar } from './Topbar'

/** Avalia alertas sempre que os dados mudam e gera notificações internas (uma por alerta/dia). */
function useAlertEngine() {
  const insights = useInsights()
  const alerts = useAppStore((s) => s.alerts)
  const campaigns = useAppStore((s) => s.activeCampaigns)
  const search = useAppStore((s) => s.flightSearch)
  const push = useAppStore((s) => s.pushNotifications)
  useEffect(() => {
    push(toNotifications(evaluateAlerts(alerts, { insights, campaigns, search })))
  }, [alerts, campaigns, search, insights, push])
}

export function AppShell() {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const { isSimulated } = useInsights()
  const resetSimulation = useAppStore((s) => s.resetSimulation)
  useAlertEngine()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-slate-900/40" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar onNavigate={() => setMenu(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        {isSimulated && pathname !== '/simulador' && (
          <div className="sim-stripe flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 lg:px-8">
            <FlaskConical size={14} className="shrink-0" />
            <span className="font-medium">Você está vendo uma simulação.</span>
            <span className="text-amber-800">Alguns números usam valores hipotéticos.</span>
            <span className="ml-auto flex gap-3">
              <Link to="/simulador" className="font-semibold underline">
                Ajustar
              </Link>
              <button type="button" onClick={resetSimulation} className="inline-flex items-center gap-1 font-semibold underline">
                <RotateCcw size={12} /> Voltar aos dados reais
              </button>
            </span>
          </div>
        )}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
          <Outlet />
        </main>
      </div>
      <MobileTabs onMore={() => setMenu(true)} />
    </div>
  )
}
