/** Valor econômico por programa: aéreas usam a premissa; bancos herdam o melhor destino confirmado. */
import type { TransferRoute } from '@/types'

export const isUsableRoute = (r: TransferRoute) => r.kind === 'direta' || r.kind === 'parceiro'

export function programValuePerThousand(programId: string, valuations: Record<string, number>, routes: TransferRoute[]): { value: number; via?: string } {
  if (valuations[programId] != null) return { value: valuations[programId] }
  let best = { value: 0, via: undefined as string | undefined }
  for (const r of routes) {
    if (r.from !== programId || !isUsableRoute(r) || valuations[r.to] == null) continue
    const v = valuations[r.to] / r.ratio
    if (v > best.value) best = { value: v, via: r.to }
  }
  return best
}
