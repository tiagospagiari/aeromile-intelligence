import { createHashRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { OverviewPage } from '@/modules/overview/OverviewPage'
import { WalletPage } from '@/modules/wallet/WalletPage'
import { TransfersPage } from '@/modules/transfers/TransfersPage'
import { FlightsPage } from '@/modules/flights/FlightsPage'
import { DestinationsPage } from '@/modules/destinations/DestinationsPage'
import { CardsPage } from '@/modules/credit-cards/CardsPage'
import { StrategiesPage } from '@/modules/strategies/StrategiesPage'
import { AlertsPage } from '@/modules/alerts/AlertsPage'
import { ReportsPage } from '@/modules/reports/ReportsPage'
import { SettingsPage } from '@/modules/settings/SettingsPage'
import { ErrorPage } from './ErrorPage'
import { SimulatorPage } from '@/modules/simulator/SimulatorPage'
import { PlanPage } from '@/modules/plan/PlanPage'
import { AnalysesPage } from '@/modules/analyses/AnalysesPage'

// HashRouter: funciona em hospedagem estática sem configuração de rewrite.
export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'simulador', element: <SimulatorPage /> },
      { path: 'plano', element: <PlanPage /> },
      { path: 'analises', element: <AnalysesPage /> },
      { path: 'carteira', element: <WalletPage /> },
      { path: 'transferencias', element: <TransfersPage /> },
      { path: 'voos', element: <FlightsPage /> },
      { path: 'destinos', element: <DestinationsPage /> },
      { path: 'cartoes', element: <CardsPage /> },
      { path: 'estrategias', element: <StrategiesPage /> },
      { path: 'alertas', element: <AlertsPage /> },
      { path: 'relatorios', element: <ReportsPage /> },
      { path: 'configuracoes', element: <SettingsPage /> },
      { path: '*', element: <ErrorPage notFound /> },
    ],
  },
])
