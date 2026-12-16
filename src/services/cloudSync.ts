/**
 * Sincronização da carteira com o Supabase (tabela user_state, protegida por RLS).
 * Estratégia do MVP: snapshot validado (mesmo formato do export JSON), último a gravar vence.
 */
import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from './supabase'
import { useAppStore } from '@/store/useAppStore'

export type SyncStatus = 'desativado' | 'desconectado' | 'carregando' | 'sincronizado' | 'salvando' | 'erro'

interface CloudState {
  session: Session | null
  status: SyncStatus
  lastSyncAt?: string
  error?: string
}
export const useCloud = create<CloudState>(() => ({ session: null, status: supabase ? 'desconectado' : 'desativado' }))

let unsubscribeStore: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let applyingRemote = false

async function pushState(userId: string) {
  if (!supabase) return
  useCloud.setState({ status: 'salvando' })
  const { error } = await supabase.from('user_state').upsert({ user_id: userId, state: useAppStore.getState().exportData(), version: 1 })
  useCloud.setState(error ? { status: 'erro', error: error.message } : { status: 'sincronizado', lastSyncAt: new Date().toISOString(), error: undefined })
}

async function startSync(session: Session) {
  if (!supabase) return
  const userId = session.user.id
  useCloud.setState({ status: 'carregando' })
  const { data, error } = await supabase.from('user_state').select('state').eq('user_id', userId).maybeSingle()
  if (error) return useCloud.setState({ status: 'erro', error: error.message })
  if (data?.state) {
    applyingRemote = true
    const res = useAppStore.getState().importData(data.state)
    applyingRemote = false
    if (!res.ok) return useCloud.setState({ status: 'erro', error: `Dados na nuvem inválidos: ${res.error}` })
    useCloud.setState({ status: 'sincronizado', lastSyncAt: new Date().toISOString() })
  } else {
    await pushState(userId) // primeiro login: envia a carteira local
  }
  unsubscribeStore?.()
  unsubscribeStore = useAppStore.subscribe((s, prev) => {
    if (applyingRemote) return
    if (s.programs === prev.programs && s.ledger === prev.ledger && s.alerts === prev.alerts && s.activeCampaigns === prev.activeCampaigns && s.profile === prev.profile && s.goal === prev.goal && s.valuations === prev.valuations) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void pushState(userId), 1500)
  })
}

function stopSync() {
  unsubscribeStore?.()
  unsubscribeStore = null
  if (timer) clearTimeout(timer)
}

export function initCloud() {
  if (!supabase) return
  supabase.auth.getSession().then(({ data }) => {
    useCloud.setState({ session: data.session })
    if (data.session) void startSync(data.session)
  })
  supabase.auth.onAuthStateChange((event, session) => {
    useCloud.setState({ session, status: session ? useCloud.getState().status : 'desconectado' })
    if (event === 'SIGNED_IN' && session) void startSync(session)
    if (event === 'SIGNED_OUT') stopSync()
  })
}

export async function sendMagicLink(email: string) {
  if (!supabase) return { error: 'Sincronização indisponível neste ambiente.' }
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + window.location.pathname } })
  if (!error) return { error: undefined }
  if (/saving new user|not allowed|signups/i.test(error.message)) return { error: 'Este e-mail não tem acesso ao AeroMile. Peça para liberarem o seu e-mail.' }
  if (/rate limit|security purposes/i.test(error.message)) return { error: 'Muitos pedidos seguidos. Aguarde um minuto e tente de novo.' }
  return { error: 'Não foi possível enviar o link agora. Tente novamente.' }
}

export async function signOut() {
  await supabase?.auth.signOut()
}
