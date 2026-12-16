import { Cloud, CloudOff, LogOut } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { useAppStore } from '@/store/useAppStore'
import { sendMagicLink, signOut, useCloud } from '@/services/cloudSync'
import { Badge, Button, Dialog, Input, Label } from '@/components/ui'
import { fmtDateTime } from '@/utils/dates'

const emailSchema = z.email('E-mail inválido')

const statusLabel = { desativado: 'Somente local', desconectado: 'Somente local', carregando: 'Carregando…', sincronizado: 'Sincronizado', salvando: 'Salvando…', erro: 'Erro' } as const

export function AccountMenu() {
  const name = useAppStore((s) => s.profile.name)
  const { session, status, lastSyncAt, error } = useCloud()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const parsed = emailSchema.safeParse(email.trim())
    if (!parsed.success) return setMsg({ ok: false, text: 'Informe um e-mail válido.' })
    setBusy(true)
    const r = await sendMagicLink(parsed.data)
    setBusy(false)
    setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: 'Enviamos um link de acesso para o seu e-mail. Abra-o neste navegador.' })
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="ml-1 flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-50" aria-label="Conta e sincronização">
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-navy2 text-xs font-semibold text-white">
          {name.slice(0, 1).toUpperCase()}
          <span className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${session ? (status === 'erro' ? 'bg-neg' : 'bg-pos') : 'bg-slate-300'}`} />
        </span>
        <span className="hidden text-sm font-medium lg:inline">{name}</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Conta e sincronização">
        {status === 'desativado' ? (
          <p className="flex gap-2 text-sm text-muted">
            <CloudOff size={16} className="shrink-0" /> Nesta visualização os dados ficam só neste navegador. Abra o app pelo endereço publicado para entrar e sincronizar.
          </p>
        ) : session ? (
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2">
              <Cloud size={16} className="text-pos" /> Conectada como <strong>{session.user.email}</strong>
            </p>
            <p className="flex items-center gap-2 text-muted">
              Status: <Badge tone={status === 'erro' ? 'neg' : 'pos'}>{statusLabel[status]}</Badge>
              {lastSyncAt && <span className="num text-xs">última sincronização {fmtDateTime(lastSyncAt)}</span>}
            </p>
            {error && <p className="text-xs text-neg">{error}</p>}
            <p className="text-xs text-muted">Seus dados ficam protegidos por usuário (RLS). Nenhuma senha de banco ou programa é solicitada.</p>
            <Button variant="danger" onClick={() => signOut()}>
              <LogOut size={14} /> Sair
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">Entre com seu e-mail para salvar a carteira na nuvem e acessar de qualquer dispositivo. Sem senha: você recebe um link.</p>
            <div>
              <Label htmlFor="acc-email">E-mail</Label>
              <Input id="acc-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
            </div>
            {msg && <p className={`text-xs ${msg.ok ? 'text-pos' : 'text-neg'}`}>{msg.text}</p>}
            <Button variant="primary" onClick={submit} disabled={busy}>
              {busy ? 'Enviando…' : 'Enviar link de acesso'}
            </Button>
          </div>
        )}
      </Dialog>
    </>
  )
}
