import { useState } from 'react'
import { PageHeader, Tabs } from '@/components/ui'
import { BalancesTab } from './BalancesTab'
import { CpmTab } from './CpmTab'
import { CartTab } from './CartTab'
import { LedgerTab } from './LedgerTab'

type Tab = 'saldos' | 'cpm' | 'carrinho' | 'historico'

export function WalletPage() {
  const [tab, setTab] = useState<Tab>('saldos')
  return (
    <>
      <PageHeader title="Minha Carteira" description="Saldos consolidados, custo real por milheiro e simulação de emissões." />
      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'saldos', label: 'Saldos' },
            { value: 'cpm', label: 'Motor de CPM' },
            { value: 'carrinho', label: 'Carrinho de emissão' },
            { value: 'historico', label: 'Histórico' },
          ]}
        />
      </div>
      {tab === 'saldos' && <BalancesTab />}
      {tab === 'cpm' && <CpmTab />}
      {tab === 'carrinho' && <CartTab />}
      {tab === 'historico' && <LedgerTab />}
    </>
  )
}
