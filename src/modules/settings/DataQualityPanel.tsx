import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { dataSources, overallQuality } from '@/services/dataQualityService'
import { Badge, Progress, Table } from '@/components/ui'
import { DataTag } from '@/components/dashboard/DataTag'
import { fmtDate } from '@/utils/dates'

const statusTone = { conectado: 'pos', local: 'info', sintetico: 'warn', nao_configurado: 'neutral' } as const
const statusLabel = { conectado: 'Conectado', local: 'Local / manual', sintetico: 'Sintético', nao_configurado: 'Não configurado' }

export function DataQualityPanel() {
  const programs = useAppStore((s) => s.programs)
  const profile = useAppStore((s) => s.profile)
  const lastDataUpdate = useAppStore((s) => s.lastDataUpdate)
  const activeCampaigns = useAppStore((s) => s.activeCampaigns)
  const sources = useMemo(() => dataSources({ programs, profile, lastDataUpdate, activeCampaigns }), [programs, profile, lastDataUpdate, activeCampaigns])
  const q = overallQuality(sources)
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="num text-2xl font-semibold">{q.score}</span>
        <div className="flex-1">
          <p className="text-sm font-medium">Confiabilidade geral: {q.label}</p>
          <Progress value={q.score} tone={q.score >= 75 ? 'pos' : q.score >= 50 ? 'warn' : 'neg'} />
        </div>
      </div>
      <div className="-mx-5">
        <Table head={['Fonte', 'Classificação', 'Status', 'Última atualização', 'Confiabilidade', 'Cobertura', 'Campos ausentes']}>
          {sources.map((s) => (
            <tr key={s.id} className="num align-top">
              <td className="px-4 py-2.5">
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-muted">{s.note}</div>
              </td>
              <td className="px-4 py-2.5">
                <DataTag quality={s.quality} />
              </td>
              <td className="px-4 py-2.5">
                <Badge tone={statusTone[s.status]}>{statusLabel[s.status]}</Badge>
              </td>
              <td className="px-4 py-2.5 text-xs">{fmtDate(s.lastUpdate.slice(0, 10))}</td>
              <td className="px-4 py-2.5 text-xs">{s.reliability}%</td>
              <td className="px-4 py-2.5 text-xs">{s.coverage}%</td>
              <td className="px-4 py-2.5 text-xs text-muted">{s.missingFields.join(', ') || '—'}</td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  )
}
