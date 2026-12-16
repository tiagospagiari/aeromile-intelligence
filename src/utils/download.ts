/**
 * Salva um arquivo gerado. Quando o app roda dentro do visualizador de artefatos do Claude,
 * usa a capacidade `downloads` (que pede confirmação); fora dele, usa um link de download comum.
 */
type DownloadsNS = { save: (r: { filename: string; data: string | Blob | ArrayBuffer | ArrayBufferView }) => Promise<unknown> }
type ClaudeHost = { use?: (name: string) => Promise<DownloadsNS | null> }

export async function saveFile(filename: string, data: Blob | string): Promise<{ ok: boolean; error?: string }> {
  const host = (globalThis as { claude?: ClaudeHost }).claude
  if (host?.use) {
    try {
      const dl = await host.use('downloads')
      if (dl) {
        await dl.save({ filename, data })
        return { ok: true }
      }
    } catch (e) {
      const code = (e as { code?: string })?.code
      if (code === 'declined') return { ok: false, error: 'Download cancelado.' }
      return { ok: false, error: 'Download indisponível nesta visualização.' }
    }
  }
  const blob = typeof data === 'string' ? new Blob([data]) : data
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { ok: true }
}
