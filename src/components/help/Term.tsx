import { HelpCircle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { GLOSSARY, type GlossaryKey } from '@/data/glossary'
import { cn } from '@/utils/cn'

/** Termo técnico com explicação em linguagem simples (toque ou passe o mouse). */
export function Term({ k, children, className }: { k: GlossaryKey; children?: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const g = GLOSSARY[k]
  return (
    <span className={cn('relative inline-flex items-center', className)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex items-center gap-0.5 underline decoration-slate-300 decoration-dotted underline-offset-4 hover:decoration-info"
        aria-label={`O que é ${g.term}?`}
      >
        {children ?? g.term}
        <HelpCircle size={12} className="text-slate-400" />
      </button>
      {open && (
        <span role="tooltip" className="absolute top-full left-1/2 z-50 mt-1.5 w-64 -translate-x-1/2 rounded-xl bg-navy p-3 text-left text-xs leading-relaxed font-normal text-white shadow-xl">
          <span className="mb-0.5 block font-semibold">{g.term}</span>
          {g.text}
        </span>
      )}
    </span>
  )
}
