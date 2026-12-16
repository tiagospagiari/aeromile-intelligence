/**
 * Contratos de integração. Cada serviço tem um provedor atual (local/sintético) e pode receber
 * um provedor externo autorizado no futuro (API de tarifas, planilha, Supabase), sem mudar a UI.
 */
export type IntegrationStatus = 'conectado' | 'local' | 'sintetico' | 'nao_configurado'

export interface DataSourceInfo {
  id: string
  name: string
  module: string
  status: IntegrationStatus
  quality: 'REAL' | 'HISTORICA' | 'SIMULADA' | 'ESTIMADA' | 'PROJETADA'
  reliability: number
  coverage: number
  lastUpdate: string
  missingFields: string[]
  note: string
}
