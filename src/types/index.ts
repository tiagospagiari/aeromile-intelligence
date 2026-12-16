/**
 * Tipos de domínio do AeroMile Intelligence.
 * Toda informação exibida carrega uma classificação de qualidade (DataQuality).
 */

/** Classificação obrigatória de qualidade dos dados (seção 11 da especificação). */
export type DataQuality = 'REAL' | 'HISTORICA' | 'SIMULADA' | 'ESTIMADA' | 'PROJETADA'

export type Confidence = 'alta' | 'media' | 'baixa'

/** Metadados de proveniência que acompanham qualquer dado de referência. */
export interface Provenance {
  quality: DataQuality
  source: string
  sourceUrl?: string
  /** Data ISO (yyyy-MM-dd) em que a informação foi conferida/atualizada. */
  referenceDate: string
  confidence: Confidence
}

export type ProgramCategory = 'banco' | 'aerea' | 'hibrido'

export interface LoyaltyProgram {
  id: string
  name: string
  category: ProgramCategory
  /** Pontos disponíveis para uso. */
  balance: number
  /** Pontos bloqueados (ex.: em processamento, carência). */
  blocked: number
  /** Pontos que já expiraram (histórico, não somam ao saldo). */
  expired: number
  /** Data ISO da última atualização do saldo pelo usuário. */
  updatedAt: string
  /** Data ISO do vencimento mais próximo, se conhecido. */
  expiresAt?: string
  /** Quantidade que vence em expiresAt (se conhecida). */
  expiringAmount?: number
  /** Custo total pago para adquirir o saldo atual, em R$. 0 = pontos orgânicos. */
  acquisitionCostBRL: number
  origin: string
  transferable: boolean
  rules: string
  notes: string
  quality: DataQuality
}

export type RouteKind = 'direta' | 'parceiro' | 'condicionada' | 'nao_confirmada'

/** Conexão do grafo de transferência entre programas. */
export interface TransferRoute {
  id: string
  from: string
  to: string
  kind: RouteKind
  /** Pontos de origem necessários para 1 unidade de destino (ex.: 1 = 1:1, 3.5 = 3,5:1). */
  ratio: number
  minPoints?: number
  creditDays?: string
  fees: string
  eligibility: string
  restrictions: string
  /** Bônus "padrão" observado historicamente em campanhas (não é campanha ativa). */
  typicalBonusPct?: number
  typicalBonusCapMiles?: number
  provenance: Provenance
}

export interface TransferInput {
  points: number
  ratio: number
  promoBonusPct: number
  clubBonusPct: number
  /** Teto de milhas bônus (undefined/0 = sem teto). */
  bonusCapMiles?: number
  feesBRL: number
}

export interface TransferResult {
  pointsDebited: number
  baseMiles: number
  uncappedBonus: number
  bonusMiles: number
  totalMiles: number
  capReached: boolean
  effectiveRatio: number
}

export interface AcquisitionLot {
  label: string
  costBRL: number
  miles: number
  date?: string
}

export interface Destination {
  id: string
  iata: string
  city: string
  country: string
  region: 'Cone Sul' | 'Andes' | 'América Central' | 'Caribe' | 'México'
  lat: number
  lon: number
  milesEconomyRT: number
  milesBusinessRT: number
  taxesBRL: number
  cashReferenceBRL: number
  /** Diária média de hospedagem de referência (R$), se disponível. */
  lodgingPerNightBRL?: number
  /** Multiplicador sazonal para setembro (1 = neutro, >1 = mais caro). */
  septemberSeasonality: number
  bestProgram: string
  palette: [string, string]
  motif: 'mountain' | 'sea' | 'city' | 'desert'
  provenance: Provenance
}

export interface CreditCard {
  id: string
  issuer: string
  name: string
  tier: 'Gold' | 'Platinum' | 'Black' | 'Infinite' | 'Elo Nanquim' | 'Elo Diners Club' | 'Co-branded' | 'Personalizado'
  program: string
  pointsPerUSD: number
  conversionNote: string
  annualFeeBRL: number
  waiverPolicy: string
  requirements: string
  vipLounges: string
  insurance: string
  travelBenefits: string[]
  /** Valor anual estimado de cada benefício, para o usuário marcar os que usa. */
  benefitValues: { id: string; label: string; annualValueBRL: number }[]
  pointsTransferable: boolean
  pointsValidity: string
  provenance: Provenance
}

export interface LoyaltyClub {
  id: string
  program: string
  name: string
  monthlyFeeBRL: number
  pointsPerMonth: number
  /** Bônus extra em transferências para assinantes (pontos percentuais). */
  transferBonusPct: number
  extraBenefits: string
  minMonths: number
  cancellationCost: string
  provenance: Provenance
}

export interface PricePoint {
  date: string
  min: number
  avg: number
  max: number
  milesMin: number
  quality: DataQuality
}

export interface Itinerary {
  id: string
  airline: string
  connections: string[]
  totalMinutes: number
  connectionMinutes: number[]
  stops: number
  separateTickets: boolean
  airportChange: boolean
  bagRecheck: boolean
  baggage: string
  priceBRL: number
  miles: number
  program: string
  quality: DataQuality
}

export type SimulationMode = 'conservador' | 'realista' | 'otimista' | 'personalizado'

export interface SimulationParams {
  mode: SimulationMode
  transferBonusPct: number
  usdRate: number
  monthlySpendBRL: number
  horizonMonths: number
}

export interface FlightSearch {
  origin: string
  destination: string
  month: number
  year: number
  departDate: string
  returnDate: string
  passengers: number
  cabin: 'economica' | 'executiva'
  baggage: boolean
  flexDays: number
}

export type AlertType =
  | 'preco_abaixo'
  | 'milhas_abaixo'
  | 'bonus_acima'
  | 'campanha_compra'
  | 'upgrade'
  | 'vencimento'

export interface AlertRule {
  id: string
  type: AlertType
  label: string
  target?: string
  threshold: number
  channel: 'interno' | 'email' | 'whatsapp' | 'push'
  active: boolean
  createdAt: string
  lastTriggeredAt?: string
}

export interface AppNotification {
  id: string
  date: string
  title: string
  body: string
  read: boolean
  alertId?: string
}

export type LedgerType =
  | 'saldo_inicial'
  | 'acumulo'
  | 'compra'
  | 'clube'
  | 'bonus'
  | 'transferencia'
  | 'emissao'
  | 'expiracao'
  | 'ajuste'

/** Registro do histórico de movimentações (base para relatórios e CPM histórico). */
export interface LedgerEntry {
  id: string
  date: string
  programId: string
  type: LedgerType
  points: number
  costBRL: number
  /** Para emissões: valor em dinheiro que a emissão evitou. */
  savedBRL?: number
  note: string
}

export interface UserProfile {
  name: string
  monthlySpendBRL: number
  usdRate: number
  usdRateDate: string
  spendByCategory: { category: string; pct: number }[]
  currentCardId: string
  relationshipBanks: string[]
  investmentsBRL: { bank: string; amount: number }[]
  relationshipLevel: string
  activeClubIds: string[]
  goal: 'latam' | 'cpm' | 'beneficios' | 'cashback'
  usedBenefitIds: string[]
}

export interface ScoreWeights {
  financial: number
  confidence: number
  urgency: number
  effort: number
}

export interface Goal {
  targetMiles: number
  targetProgram: string
  targetMonth: number
  targetYear: number
  destinationId: string
}

export interface Recommendation {
  id: string
  category: 'transferencia' | 'aquisicao' | 'cartao' | 'clube' | 'emissao' | 'carteira' | 'meta'
  action: string
  rationale: string
  benefitBRL: number
  costBRL: number
  confidence: Confidence
  deadline: string
  alternative: string
  calculation: string
  dataUsed: string[]
  premises: string[]
  discarded: string[]
  score: number
  quality: DataQuality
}
