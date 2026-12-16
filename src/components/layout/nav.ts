import { BarChart3, Bell, CalendarCheck, CreditCard, FileBarChart, Home, Map, Plane, Settings, Shuffle, SlidersHorizontal, Target, Wallet } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  hint: string
  icon: typeof Home
}

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Começo',
    items: [
      { to: '/', label: 'Início', hint: 'Resumo e próximo passo', icon: Home },
      { to: '/simulador', label: 'Simulador', hint: 'E se eu...?', icon: SlidersHorizontal },
      { to: '/plano', label: 'Meu plano', hint: 'O que fazer em cada mês', icon: CalendarCheck },
      { to: '/analises', label: 'Análises', hint: 'Gráficos fáceis de ler', icon: BarChart3 },
    ],
  },
  {
    title: 'Meus pontos',
    items: [
      { to: '/carteira', label: 'Carteira', hint: 'Saldos e movimentações', icon: Wallet },
      { to: '/transferencias', label: 'Transferências', hint: 'Banco → companhia aérea', icon: Shuffle },
    ],
  },
  {
    title: 'Viagem',
    items: [
      { to: '/voos', label: 'Passagens', hint: 'Quando comprar', icon: Plane },
      { to: '/destinos', label: 'Destinos', hint: 'Para onde dá para ir', icon: Map },
    ],
  },
  {
    title: 'Ganhar mais pontos',
    items: [
      { to: '/cartoes', label: 'Cartões', hint: 'Qual cartão compensa', icon: CreditCard },
      { to: '/estrategias', label: 'Estratégias', hint: 'Clubes e compras', icon: Target },
    ],
  },
  {
    title: 'Outros',
    items: [
      { to: '/alertas', label: 'Alertas', hint: 'Avisos automáticos', icon: Bell },
      { to: '/relatorios', label: 'Relatórios', hint: 'Exportar PDF e planilha', icon: FileBarChart },
      { to: '/configuracoes', label: 'Configurações', hint: 'Premissas e dados', icon: Settings },
    ],
  },
]

export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items)

/** Atalhos da barra inferior no celular. */
export const MOBILE_TABS = ['/', '/simulador', '/plano', '/carteira'] as const
