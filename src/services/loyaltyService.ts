import { transferRoutes } from '@/data/loyaltyPrograms'
import { campaignHistory } from '@/data/simulatedCampaigns'

/** Regras de transferência e histórico de campanhas. Futuro: feed autorizado/planilha mantida pelo usuário. */
export const loyaltyService = {
  getRoutes: async () => transferRoutes,
  getCampaignHistory: async () => campaignHistory,
}
