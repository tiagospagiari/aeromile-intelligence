/**
 * Programas de fidelidade, rotas de transferência e premissas de valor.
 * Paridades Esfera/Livelo: fonte secundária pública (Cartões e Viagens), conferida em 2026-09/2026-11.
 * Rotas sem fonte confirmada ficam como 'nao_confirmada' e NÃO entram em cálculos automáticos.
 */
import type { LoyaltyProgram, Provenance, TransferRoute } from '@/types'

const ESFERA_SRC: Provenance = {
  quality: 'REAL',
  source: 'Cartões e Viagens — tabela de parceiros Esfera (fonte secundária; confirme na vitrine Esfera)',
  sourceUrl: 'https://cartoeseviagens.com.br/parceiros-esfera-transferencia',
  referenceDate: '2026-09-14',
  confidence: 'media',
}
const LIVELO_SRC: Provenance = {
  quality: 'REAL',
  source: 'Cartões e Viagens — tabela de parceiros Livelo (fonte secundária; confirme no site Livelo)',
  sourceUrl: 'https://cartoeseviagens.com.br/parceiros-livelo-transferencia',
  referenceDate: '2026-09-19',
  confidence: 'media',
}
const UNCONFIRMED: Provenance = {
  quality: 'ESTIMADA',
  source: 'Sem fonte confirmada nesta versão — verificar regulamento do programa',
  referenceDate: '2026-12-16',
  confidence: 'baixa',
}
const CARD_LINK: Provenance = {
  quality: 'ESTIMADA',
  source: 'Vínculo cartão → programa do próprio banco (regra geral, verificar produto)',
  referenceDate: '2026-12-16',
  confidence: 'media',
}

const NOW = '2026-12-16'

const p = (
  id: string,
  name: string,
  category: LoyaltyProgram['category'],
  balance: number,
  extra: Partial<LoyaltyProgram> = {},
): LoyaltyProgram => ({
  id,
  name,
  category,
  balance,
  blocked: 0,
  expired: 0,
  updatedAt: NOW,
  acquisitionCostBRL: 0,
  origin: balance > 0 ? 'Acúmulo no cartão (informado pelo usuário)' : '—',
  transferable: category !== 'aerea',
  rules: '',
  notes: '',
  quality: 'REAL',
  ...extra,
})

/** Saldos iniciais (seção 4.1). Saldos informados pelo usuário = REAL. */
export const initialPrograms: LoyaltyProgram[] = [
  p('esfera', 'Esfera', 'banco', 30000, {
    rules: 'Transfere 1:1 para LATAM Pass, Smiles e Azul; 2:1 Iberia; 2,7:1 TAP; 3:1 ConnectMiles (ref. set/2026).',
    notes: 'Validade e custo de aquisição não informados — edite para refinar o CPM.',
  }),
  p('livelo', 'Livelo', 'banco', 9000, {
    rules: 'Transfere 1:1 para LATAM Pass (mín. 12.000), Smiles (mín. 10.000) e Azul (mín. 1.000); 3,5:1 Iberia; 3:1 ConnectMiles (ref. set/2026).',
    notes: 'Saldo abaixo do mínimo de transferência para LATAM Pass e Smiles.',
  }),
  p('latampass', 'LATAM Pass', 'aerea', 0),
  p('azul', 'Azul Fidelidade', 'aerea', 0),
  p('smiles', 'Smiles', 'aerea', 0),
  p('c6atomos', 'C6 Átomos', 'banco', 0, { rules: 'Regras de transferência dependem do cartão/assinatura C6 — não confirmadas.' }),
  p('itau', 'Itaú / iupp', 'banco', 0, { rules: 'Programa de pontos Itaú — parceiros e paridades não confirmados nesta versão.' }),
  p('interloop', 'Inter Loop', 'banco', 0, { rules: 'Parceiros e paridades não confirmados nesta versão.' }),
  p('tap', 'TAP Miles&Go', 'aerea', 0),
  p('iberia', 'Iberia Plus', 'aerea', 0, { notes: 'Moeda Avios.' }),
  p('connectmiles', 'ConnectMiles', 'aerea', 0, { notes: 'Programa da Copa Airlines (Star Alliance).' }),
]

/** Nós do grafo de transferência, por coluna. */
export const graphNodes = {
  bancos: [
    { id: 'bk-santander', label: 'Santander' },
    { id: 'bk-bradesco', label: 'Bradesco' },
    { id: 'bk-bb', label: 'Banco do Brasil' },
    { id: 'bk-c6', label: 'C6 Bank' },
    { id: 'bk-itau', label: 'Itaú' },
    { id: 'bk-inter', label: 'Inter' },
  ],
  intermediarios: [
    { id: 'esfera', label: 'Esfera' },
    { id: 'livelo', label: 'Livelo' },
    { id: 'c6atomos', label: 'C6 Átomos' },
    { id: 'itau', label: 'Itaú / iupp' },
    { id: 'interloop', label: 'Inter Loop' },
  ],
  aereas: [
    { id: 'latampass', label: 'LATAM Pass' },
    { id: 'smiles', label: 'Smiles' },
    { id: 'azul', label: 'Azul Fidelidade' },
    { id: 'tap', label: 'TAP Miles&Go' },
    { id: 'iberia', label: 'Iberia Plus' },
    { id: 'connectmiles', label: 'ConnectMiles' },
  ],
  emissao: [{ id: 'emissao', label: 'Emissão América Latina' }],
}

const r = (
  from: string,
  to: string,
  ratio: number,
  kind: TransferRoute['kind'],
  provenance: Provenance,
  extra: Partial<TransferRoute> = {},
): TransferRoute => ({
  id: `${from}->${to}`,
  from,
  to,
  kind,
  ratio,
  fees: 'Sem taxa informada',
  eligibility: 'Titular com saldo disponível',
  restrictions: '—',
  creditDays: 'Não informado pela fonte — confira na tela da operação',
  provenance,
  ...extra,
})

export const transferRoutes: TransferRoute[] = [
  // Banco → programa (acúmulo no cartão)
  r('bk-santander', 'esfera', 1, 'direta', CARD_LINK, { eligibility: 'Cartões Santander elegíveis ao Esfera' }),
  r('bk-bradesco', 'livelo', 1, 'direta', CARD_LINK, { eligibility: 'Cartões Bradesco elegíveis à Livelo' }),
  r('bk-bb', 'livelo', 1, 'direta', CARD_LINK, { eligibility: 'Cartões Ourocard elegíveis à Livelo' }),
  r('bk-c6', 'c6atomos', 1, 'condicionada', UNCONFIRMED, { eligibility: 'Depende do cartão C6 e de tag/assinatura' }),
  r('bk-itau', 'itau', 1, 'direta', CARD_LINK, { eligibility: 'Cartões Itaú com programa de pontos' }),
  r('bk-inter', 'interloop', 1, 'direta', CARD_LINK, { eligibility: 'Cartões Inter com Loop' }),

  // Esfera → aéreas
  r('esfera', 'latampass', 1, 'direta', ESFERA_SRC, { typicalBonusPct: 0, restrictions: 'Mínimo exibido na vitrine: 30.000 pontos (ou 300 + dinheiro)' }),
  r('esfera', 'smiles', 1, 'direta', ESFERA_SRC, { restrictions: 'Mínimo exibido na vitrine: 30.000 pontos (ou 300 + dinheiro)' }),
  r('esfera', 'azul', 1, 'direta', ESFERA_SRC, { restrictions: 'Mínimo exibido na vitrine: 30.000 pontos (ou 300 + dinheiro)' }),
  r('esfera', 'iberia', 2, 'parceiro', ESFERA_SRC, { restrictions: 'Moeda Avios. Mínimo exibido: 15.000 pontos' }),
  r('esfera', 'tap', 2.7, 'parceiro', ESFERA_SRC, { restrictions: 'Houve campanha de paridade reduzida até 29/09/2026 (encerrada)' }),
  r('esfera', 'connectmiles', 3, 'parceiro', ESFERA_SRC),

  // Livelo → aéreas
  r('livelo', 'latampass', 1, 'direta', LIVELO_SRC, { minPoints: 12000 }),
  r('livelo', 'smiles', 1, 'direta', LIVELO_SRC, { minPoints: 10000 }),
  r('livelo', 'azul', 1, 'direta', LIVELO_SRC, { minPoints: 1000 }),
  r('livelo', 'iberia', 3.5, 'parceiro', LIVELO_SRC, { minPoints: 3500, restrictions: 'Moeda Avios' }),
  r('livelo', 'connectmiles', 3, 'parceiro', LIVELO_SRC, { minPoints: 3000 }),
  r('livelo', 'tap', 1, 'nao_confirmada', UNCONFIRMED, { restrictions: 'TAP não aparece na tabela de parceiros consultada' }),

  // Outros programas bancários (não confirmados)
  r('c6atomos', 'latampass', 1, 'nao_confirmada', UNCONFIRMED),
  r('c6atomos', 'smiles', 1, 'nao_confirmada', UNCONFIRMED),
  r('itau', 'latampass', 1, 'nao_confirmada', UNCONFIRMED),
  r('itau', 'azul', 1, 'nao_confirmada', UNCONFIRMED),
  r('interloop', 'livelo', 1, 'nao_confirmada', UNCONFIRMED, { restrictions: 'Conversão entre programas bancários a confirmar' }),

  // Aéreas → emissão
  r('latampass', 'emissao', 1, 'direta', CARD_LINK, { eligibility: 'Voos LATAM e parceiros', fees: 'Taxas de embarque cobradas em dinheiro' }),
  r('smiles', 'emissao', 1, 'direta', CARD_LINK, { eligibility: 'Voos GOL e parceiras', fees: 'Taxas de embarque + possível taxa de serviço' }),
  r('azul', 'emissao', 1, 'direta', CARD_LINK, { eligibility: 'Voos Azul e parceiras', fees: 'Taxas de embarque' }),
  r('connectmiles', 'emissao', 1, 'parceiro', CARD_LINK, { eligibility: 'Voos Copa (via PTY) e Star Alliance' }),
  r('tap', 'emissao', 1, 'condicionada', UNCONFIRMED, { eligibility: 'Somente em parceiras Star Alliance com disponibilidade' }),
  r('iberia', 'emissao', 1, 'condicionada', UNCONFIRMED, { eligibility: 'Uso de Avios na América Latina depende de parceira com disponibilidade' }),
]

/**
 * Valor econômico de referência do milheiro (R$) por programa aéreo — PREMISSA ESTIMADA, editável em Configurações.
 * Representa quanto 1.000 milhas costumam "economizar" em emissões típicas da região.
 */
export const defaultValuations: Record<string, number> = {
  latampass: 25,
  smiles: 18,
  azul: 17,
  tap: 30,
  iberia: 40,
  connectmiles: 35,
}

/** Custo de mercado de referência para comprar 1.000 pontos bancários em promoção (premissa ESTIMADA, editável). */
export const defaultMarketPurchaseCPM = { livelo: 38, esfera: 38 }

export const qualityByRoute = (route: TransferRoute) => route.provenance
