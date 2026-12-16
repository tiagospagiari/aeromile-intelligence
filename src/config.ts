/**
 * Configuração pública do app. A chave "publishable" do Supabase é pública por design
 * (a segurança vem das políticas RLS); valores de .env têm prioridade.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://suodehpeoflbvgfenhjg.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_GvUFEKQZUdLmYu2j3b2F-Q_aacjJqf4'
/** Dentro de um iframe (ex.: visualizador de artefatos) o login por link mágico não funciona. */
export const CLOUD_ENABLED = typeof window !== 'undefined' && window.self === window.top && !!SUPABASE_URL && !!SUPABASE_PUBLISHABLE_KEY
