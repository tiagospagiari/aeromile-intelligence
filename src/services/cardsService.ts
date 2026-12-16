import { cardsCatalog, clubsCatalog } from '@/data/cardsStrategy'

export const cardsService = {
  getCards: async () => cardsCatalog,
  getClubs: async () => clubsCatalog,
}
