import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

interface SubPageHeaderProps {
  title: string
  eyebrow?: string
  subtitle?: string
  onBack: () => void
  right?: ReactNode
}

export function SubPageHeader({ title, eyebrow, subtitle, onBack, right }: SubPageHeaderProps) {
  return (
    <header className="subpage-header">
      <button type="button" className="icon-button" aria-label="返回" onClick={onBack}>
        <ArrowLeft size={20} strokeWidth={2} />
      </button>
      <div className="subpage-heading">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {right ? <div className="subpage-right">{right}</div> : null}
    </header>
  )
}
