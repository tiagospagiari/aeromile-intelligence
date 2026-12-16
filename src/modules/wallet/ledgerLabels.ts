import type { LedgerType } from '@/types'

export const LEDGER_LABEL: Record<LedgerType, string> = {
  saldo_inicial: 'Saldo inicial',
  acumulo: 'Acúmulo',
  compra: 'Compra de pontos',
  clube: 'Clube',
  bonus: 'Bônus recebido',
  transferencia: 'Transferência',
  emissao: 'Emissão',
  expiracao: 'Expiração',
  ajuste: 'Ajuste manual',
}
