import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { useInsights } from '@/hooks/useInsights'
import { evaluateAlerts, toNotifications } from '@/services/alertsService'
import { Sidebar } from './Sidebar'
import { SimulatorBar } from './SimulatorBar'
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
  const simulatorOpen = useAppStore((s) => s.simulatorOpen)
  const { pathname } = useLocation()
  useAlertEngine()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-white lg:block">
        <Sidebar />
      </aside>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-slate-900/40" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar onNavigate={() => setMenu(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        {simulatorOpen && <SimulatorBar />}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
