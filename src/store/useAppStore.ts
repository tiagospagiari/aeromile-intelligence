/**
 * Estado global persistido (MVP: localStorage, versionado e particionado por usuário).
 * A interface de persistência (StorageAdapter) permite trocar por Supabase/Postgres sem mudar a UI.
 */
import { create } from 'zustand'
import type { CustomTask } from '@/engine/plan'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  AlertRule,
  AppNotification,
  FlightSearch,
  Goal,
  LedgerEntry,
  LoyaltyProgram,
  ScoreWeights,
  SimulationMode,
  SimulationParams,
  UserProfile,
} from '@/types'
import { defaultMarketPurchaseCPM, defaultValuations, initialPrograms } from '@/data/loyaltyPrograms'
import { SIMULATION_PRESETS } from '@/data/simulatedCampaigns'
import { DEFAULT_FLIGHT_WEIGHTS, DEFAULT_SCORE_WEIGHTS } from '@/utils/scoring'
import { round2 } from '@/utils/currency'
import { exportFileSchema, type ExportFile } from './schema'

export const STORE_VERSION = 1
/** Identificador local do usuário: separa dados por usuário no mesmo navegador (será o auth.uid() no backend). */
export const LOCAL_USER_ID = 'local-user'
const uid = () => (typeof globalThis.crypto?.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).slice(2))
const nowISO = () => new Date().toISOString()

export interface ActiveCampaign {
  id: string
  from: string
  to: string
  bonusPct: number
  capMiles?: number
  validUntil: string
  sourceUrl?: string
  note: string
}

export interface AuditEntry {
  id: string
  at: string
  action: string
  detail: string
}

export interface AppState {
  userId: string
  programs: LoyaltyProgram[]
  ledger: LedgerEntry[]
  profile: UserProfile
  simulation: SimulationParams
  simulatorOpen: boolean
  goal: Goal
  flightSearch: FlightSearch
  alerts: AlertRule[]
  notifications: AppNotification[]
  activeCampaigns: ActiveCampaign[]
  valuations: Record<string, number>
  marketPurchaseCPM: Record<string, number>
  scoreWeights: ScoreWeights
  flightWeights: typeof DEFAULT_FLIGHT_WEIGHTS
  audit: AuditEntry[]
  lastDataUpdate: string
  uiMode: 'simples' | 'detalhado'
  planDone: Record<string, boolean>
  customTasks: CustomTask[]
  setUiMode: (m: 'simples' | 'detalhado') => void
  toggleStep: (id: string) => void
  addTask: (t: Omit<CustomTask, 'id'>) => void
  removeTask: (id: string) => void

  upsertProgram: (p: LoyaltyProgram) => void
  deleteProgram: (id: string) => void
  addLedger: (e: Omit<LedgerEntry, 'id'>) => void
  deleteLedger: (id: string) => void
  setProfile: (p: Partial<UserProfile>) => void
  setSimulation: (p: Partial<SimulationParams>) => void
  applyMode: (mode: SimulationMode) => void
  resetSimulation: () => void
  toggleSimulator: () => void
  setGoal: (g: Partial<Goal>) => void
  setFlightSearch: (f: Partial<FlightSearch>) => void
  upsertAlert: (a: AlertRule) => void
  deleteAlert: (id: string) => void
  pushNotifications: (n: AppNotification[]) => void
  markAllRead: () => void
  upsertCampaign: (c: ActiveCampaign) => void
  deleteCampaign: (id: string) => void
  setValuation: (programId: string, value: number) => void
  setMarketCPM: (programId: string, value: number) => void
  setScoreWeights: (w: Partial<ScoreWeights>) => void
  setFlightWeights: (w: Partial<typeof DEFAULT_FLIGHT_WEIGHTS>) => void
  exportData: () => ExportFile
  importData: (raw: unknown) => { ok: true } | { ok: false; error: string }
  resetAll: () => void
}

const initialProfile: UserProfile = {
  name: 'Isabela',
  monthlySpendBRL: 5000,
  usdRate: 5.4,
  usdRateDate: '2026-12-16',
  spendByCategory: [
    { category: 'Supermercado', pct: 30 },
    { category: 'Restaurantes', pct: 15 },
    { category: 'Combustível / transporte', pct: 15 },
    { category: 'Contas e assinaturas', pct: 20 },
    { category: 'Outros', pct: 20 },
  ],
  currentCardId: 'custom-current',
  relationshipBanks: ['Santander', 'Bradesco'],
  investmentsBRL: [],
  relationshipLevel: 'Não informado',
  activeClubIds: [],
  goal: 'latam',
  usedBenefitIds: [],
}

export const baselineSimulation = (profile: UserProfile): SimulationParams => ({
  mode: 'realista',
  transferBonusPct: 0,
  usdRate: profile.usdRate,
  monthlySpendBRL: profile.monthlySpendBRL,
  horizonMonths: 9,
})

const initialLedger: LedgerEntry[] = [
  { id: 'l-esfera-ini', date: '2026-12-16', programId: 'esfera', type: 'saldo_inicial', points: 30000, costBRL: 0, note: 'Saldo informado pelo usuário' },
  { id: 'l-livelo-ini', date: '2026-12-16', programId: 'livelo', type: 'saldo_inicial', points: 9000, costBRL: 0, note: 'Saldo informado pelo usuário' },
]

const initialAlerts: AlertRule[] = [
  { id: 'a-scl-preco', type: 'preco_abaixo', label: 'UDI → SCL abaixo de R$ 2.500', target: 'scl', threshold: 2500, channel: 'interno', active: true, createdAt: '2026-12-16T12:00:00.000Z' },
  { id: 'a-bonus-latam', type: 'bonus_acima', label: 'Bônus Esfera/Livelo → LATAM Pass ≥ 80%', target: 'latampass', threshold: 80, channel: 'interno', active: true, createdAt: '2026-12-16T12:00:00.000Z' },
]

function initialData() {
  return {
    userId: LOCAL_USER_ID,
    programs: initialPrograms,
    ledger: initialLedger,
    profile: initialProfile,
    simulation: baselineSimulation(initialProfile),
    simulatorOpen: false,
    goal: { targetMiles: 38000, targetProgram: 'latampass', targetMonth: 9, targetYear: 2027, destinationId: 'scl' } as Goal,
    flightSearch: {
      origin: 'UDI',
      destination: 'scl',
      month: 9,
      year: 2027,
      departDate: '2027-09-10',
      returnDate: '2027-09-17',
      passengers: 1,
      cabin: 'economica',
      baggage: true,
      flexDays: 3,
    } as FlightSearch,
    alerts: initialAlerts,
    notifications: [] as AppNotification[],
    activeCampaigns: [] as ActiveCampaign[],
    valuations: { ...defaultValuations },
    marketPurchaseCPM: { ...defaultMarketPurchaseCPM },
    scoreWeights: { ...DEFAULT_SCORE_WEIGHTS },
    flightWeights: { ...DEFAULT_FLIGHT_WEIGHTS },
    audit: [] as AuditEntry[],
    lastDataUpdate: nowISO(),
    uiMode: 'simples' as 'simples' | 'detalhado',
    planDone: {} as Record<string, boolean>,
    customTasks: [] as CustomTask[],
  }
}

const log = (state: AppState, action: string, detail: string): Pick<AppState, 'audit' | 'lastDataUpdate'> => ({
  audit: [{ id: uid(), at: nowISO(), action, detail }, ...state.audit].slice(0, 200),
  lastDataUpdate: nowISO(),
})

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      upsertProgram: (p) =>
        set((s) => {
          const exists = s.programs.some((x) => x.id === p.id)
          const prev = s.programs.find((x) => x.id === p.id)
          const programs = exists ? s.programs.map((x) => (x.id === p.id ? p : x)) : [...s.programs, p]
          const delta = p.balance - (prev?.balance ?? 0)
          const ledger =
            delta !== 0
              ? [{ id: uid(), date: p.updatedAt, programId: p.id, type: 'ajuste' as const, points: delta, costBRL: 0, note: exists ? 'Atualização manual de saldo' : 'Programa adicionado' }, ...s.ledger]
              : s.ledger
          return { programs, ledger, ...log(s, exists ? 'Saldo atualizado' : 'Programa adicionado', `${p.name}: ${p.balance.toLocaleString('pt-BR')} pts`) }
        }),
      deleteProgram: (id) =>
        set((s) => ({ programs: s.programs.filter((p) => p.id !== id), ...log(s, 'Programa excluído', id) })),
      addLedger: (e) => set((s) => ({ ledger: [{ ...e, id: uid() }, ...s.ledger], ...log(s, 'Movimentação registrada', `${e.type} ${e.points} pts`) })),
      deleteLedger: (id) => set((s) => ({ ledger: s.ledger.filter((l) => l.id !== id), ...log(s, 'Movimentação removida', id) })),
      setProfile: (p) =>
        set((s) => {
          const profile = { ...s.profile, ...p }
          // Se o simulador está nos valores-base, acompanha o novo perfil real.
          const sim = s.simulation
          const followsBase = sim.usdRate === s.profile.usdRate && sim.monthlySpendBRL === s.profile.monthlySpendBRL
          return {
            profile,
            simulation: followsBase ? { ...sim, usdRate: profile.usdRate, monthlySpendBRL: profile.monthlySpendBRL } : sim,
            ...log(s, 'Perfil atualizado', Object.keys(p).join(', ')),
          }
        }),
      setSimulation: (p) => set((s) => ({ simulation: { ...s.simulation, ...p, mode: p.mode ?? 'personalizado' } })),
      applyMode: (mode) =>
        set((s) => {
          if (mode === 'personalizado') return { simulation: { ...s.simulation, mode } }
          const preset = SIMULATION_PRESETS[mode]
          return {
            simulation: {
              ...s.simulation,
              mode,
              transferBonusPct: preset.transferBonusPct,
              usdRate: round2(s.profile.usdRate * preset.usdFactor),
              monthlySpendBRL: Math.round(s.profile.monthlySpendBRL * preset.spendFactor),
            },
          }
        }),
      resetSimulation: () => set((s) => ({ simulation: baselineSimulation(s.profile) })),
      toggleSimulator: () => set((s) => ({ simulatorOpen: !s.simulatorOpen })),
      setGoal: (g) => set((s) => ({ goal: { ...s.goal, ...g }, ...log(s, 'Meta atualizada', JSON.stringify(g)) })),
      setFlightSearch: (f) => set((s) => ({ flightSearch: { ...s.flightSearch, ...f } })),
      upsertAlert: (a) =>
        set((s) => {
          const exists = s.alerts.some((x) => x.id === a.id)
          return { alerts: exists ? s.alerts.map((x) => (x.id === a.id ? a : x)) : [a, ...s.alerts], ...log(s, exists ? 'Alerta editado' : 'Alerta criado', a.label) }
        }),
      deleteAlert: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id), ...log(s, 'Alerta excluído', id) })),
      pushNotifications: (n) =>
        set((s) => {
          const known = new Set(s.notifications.map((x) => x.id))
          const fresh = n.filter((x) => !known.has(x.id))
          if (!fresh.length) return {}
          return { notifications: [...fresh, ...s.notifications].slice(0, 100) }
        }),
      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      upsertCampaign: (c) =>
        set((s) => {
          const exists = s.activeCampaigns.some((x) => x.id === c.id)
          return {
            activeCampaigns: exists ? s.activeCampaigns.map((x) => (x.id === c.id ? c : x)) : [c, ...s.activeCampaigns],
            ...log(s, 'Campanha cadastrada', `${c.from} → ${c.to} ${c.bonusPct}%`),
          }
        }),
      deleteCampaign: (id) => set((s) => ({ activeCampaigns: s.activeCampaigns.filter((c) => c.id !== id), ...log(s, 'Campanha removida', id) })),
      setValuation: (programId, value) => set((s) => ({ valuations: { ...s.valuations, [programId]: Math.max(0, value) }, ...log(s, 'Premissa de valor', `${programId} = R$ ${value}`) })),
      setMarketCPM: (programId, value) => set((s) => ({ marketPurchaseCPM: { ...s.marketPurchaseCPM, [programId]: Math.max(0, value) } })),
      setScoreWeights: (w) => set((s) => ({ scoreWeights: { ...s.scoreWeights, ...w } })),
      setUiMode: (uiMode) => set({ uiMode }),
      toggleStep: (id) => set((s) => ({ planDone: { ...s.planDone, [id]: !s.planDone[id] } })),
      addTask: (t) => set((s) => ({ customTasks: [...s.customTasks, { ...t, id: uid() }], ...log(s, 'Tarefa criada', t.title) })),
      removeTask: (id) => set((s) => ({ customTasks: s.customTasks.filter((t) => t.id !== id) })),
      setFlightWeights: (w) => set((s) => ({ flightWeights: { ...s.flightWeights, ...w } })),
      exportData: () => {
        const s = get()
        return {
          app: 'aeromile-intelligence',
          version: STORE_VERSION,
          exportedAt: nowISO(),
          state: {
            programs: s.programs,
            ledger: s.ledger,
            alerts: s.alerts,
            activeCampaigns: s.activeCampaigns,
            profile: s.profile as unknown as Record<string, unknown>,
            goal: s.goal as unknown as Record<string, unknown>,
            valuations: s.valuations,
            planDone: s.planDone,
            customTasks: s.customTasks,
          },
        }
      },
      importData: (raw) => {
        const parsed = exportFileSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') }
        const st = parsed.data.state
        set((s) => ({
          programs: st.programs as LoyaltyProgram[],
          ledger: st.ledger as LedgerEntry[],
          alerts: st.alerts as AlertRule[],
          activeCampaigns: st.activeCampaigns as ActiveCampaign[],
          profile: { ...s.profile, ...(st.profile as Partial<UserProfile>) },
          goal: { ...s.goal, ...(st.goal as Partial<Goal>) },
          valuations: { ...s.valuations, ...st.valuations },
          planDone: st.planDone ?? s.planDone,
          customTasks: st.customTasks ?? s.customTasks,
          ...log(s, 'Dados importados', `${st.programs.length} programas`),
        }))
        return { ok: true }
      },
      resetAll: () => set(() => ({ ...initialData() })),
    }),
    {
      name: `aeromile:v${STORE_VERSION}:${LOCAL_USER_ID}`,
      version: STORE_VERSION,
      storage: createJSONStorage(() => safeStorage()),
      partialize: (s) => {
        const { simulatorOpen: _o, ...rest } = s
        return rest
      },
    },
  ),
)

/** localStorage com fallback em memória (navegação privada / iframes sem storage). */
function safeStorage(): Storage {
  try {
    const k = '__aeromile_probe__'
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return window.localStorage
  } catch {
    const mem = new Map<string, string>()
    return {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => void mem.set(k, v),
      removeItem: (k) => void mem.delete(k),
      clear: () => mem.clear(),
      key: (i) => [...mem.keys()][i] ?? null,
      get length() {
        return mem.size
      },
    }
  }
}

export const newId = uid
