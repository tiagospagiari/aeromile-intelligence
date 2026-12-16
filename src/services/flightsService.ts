import type { Destination, FlightSearch, Itinerary, PricePoint } from '@/types'
import { shortTermProjection, simulatedItineraries, syntheticPriceHistory } from '@/data/flightsAndLatam'

/** Provedor de tarifas. Hoje: série sintética. Futuro: API autorizada (ex.: GDS/NDC, agregador licenciado). */
export interface FlightsProvider {
  id: string
  history(dest: Destination, search: FlightSearch): Promise<PricePoint[]>
  itineraries(dest: Destination, search: FlightSearch): Promise<Itinerary[]>
}

const synthetic: FlightsProvider = {
  id: 'synthetic',
  async history(dest, search) {
    return syntheticPriceHistory(dest, search, new Date())
  },
  async itineraries(dest, search) {
    return simulatedItineraries(dest, search)
  },
}

let provider: FlightsProvider = synthetic
export const setFlightsProvider = (p: FlightsProvider) => (provider = p)
export const flightsProviderId = () => provider.id

export const flightsService = {
  getHistory: (dest: Destination, search: FlightSearch) => provider.history(dest, search),
  getItineraries: (dest: Destination, search: FlightSearch) => provider.itineraries(dest, search),
  project: shortTermProjection,
}
