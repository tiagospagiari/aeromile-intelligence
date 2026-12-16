import { Bell, CreditCard, FileBarChart, LayoutDashboard, Map, Plane, Settings, Shuffle, Target, Wallet } from 'lucide-react'

export const NAV = [
  { to: '/', label: 'Visão Geral', icon: LayoutDashboard },
  { to: '/carteira', label: 'Minha Carteira', icon: Wallet },
  { to: '/transferencias', label: 'Transferências', icon: Shuffle },
  { to: '/voos', label: 'Inteligência de Voos', icon: Plane },
  { to: '/destinos', label: 'Destinos LATAM', icon: Map },
  { to: '/cartoes', label: 'Cartões e Acúmulo', icon: CreditCard },
  { to: '/estrategias', label: 'Estratégias', icon: Target },
  { to: '/alertas', label: 'Alertas', icon: Bell },
  { to: '/relatorios', label: 'Relatórios', icon: FileBarChart },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
] as const
