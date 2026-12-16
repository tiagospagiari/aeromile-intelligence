import type { DataSourceInfo } from './types'
import type { AppState } from '@/store/useAppStore'
import { flightsProviderId } from './flightsService'

export function dataSources(s: Pick<AppState, 'programs' | 'profile' | 'lastDataUpdate' | 'activeCampaigns'>): DataSourceInfo[] {
  const missingWallet = s.programs.filter((p) => p.balance > 0 && !p.expiresAt).map((p) => `Validade ${p.name}`)
  return [
    { id: 'wallet', name: 'Saldos da carteira', module: 'Carteira', status: 'local', quality: 'REAL', reliability: 95, coverage: 100, lastUpdate: s.lastDataUpdate, missingFields: missingWallet, note: 'Informados por você; persistidos localmente.' },
    { id: 'routes', name: 'Paridades Esfera e Livelo', module: 'Transferências', status: 'local', quality: 'REAL', reliability: 70, coverage: 70, lastUpdate: '2026-09-19', missingFields: ['Prazo de crédito', 'C6/Itaú/Inter não confirmados'], note: 'Fonte secundária pública. Confirme no site do programa.' },
    { id: 'campaigns', name: 'Campanhas ativas', module: 'Transferências', status: s.activeCampaigns.length ? 'local' : 'nao_configurado', quality: 'REAL', reliability: s.activeCampaigns.length ? 80 : 0, coverage: s.activeCampaigns.length ? 50 : 0, lastUpdate: s.lastDataUpdate, missingFields: s.activeCampaigns.length ? [] : ['Nenhuma campanha cadastrada'], note: 'Sem feed automático: o app não inventa bônus ativos.' },
    { id: 'flights', name: 'Tarifas e histórico de preços', module: 'Voos', status: flightsProviderId() === 'synthetic' ? 'sintetico' : 'conectado', quality: 'SIMULADA', reliability: 10, coverage: 0, lastUpdate: new Date().toISOString(), missingFields: ['Cotação real', 'Disponibilidade de assentos'], note: 'Série sintética determinística para demonstração.' },
    { id: 'destinations', name: 'Milhas e preços de referência por destino', module: 'Destinos', status: 'local', quality: 'ESTIMADA', reliability: 35, coverage: 80, lastUpdate: '2026-12-16', missingFields: ['Preço observado', 'Hospedagem real'], note: 'Faixas típicas publicadas; não são cotações.' },
    { id: 'cards', name: 'Catálogo de cartões e clubes', module: 'Cartões', status: 'local', quality: 'ESTIMADA', reliability: 35, coverage: 60, lastUpdate: '2026-12-16', missingFields: ['Regras de isenção atualizadas', 'Pontuação oficial por cartão'], note: 'Valores de referência; confira no emissor.' },
    { id: 'fx', name: 'Cotação do dólar', module: 'Global', status: 'local', quality: 'REAL', reliability: 60, coverage: 100, lastUpdate: s.profile.usdRateDate, missingFields: ['Atualização automática'], note: 'Informada manualmente no perfil.' },
  ]
}

export function overallQuality(sources: DataSourceInfo[]) {
  const score = Math.round(sources.reduce((a, s) => a + s.reliability, 0) / sources.length)
  return { score, label: score >= 75 ? 'Alta' : score >= 50 ? 'Média' : 'Baixa' }
}
