import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { lockBodyScroll, trapTabKey, unlockBodyScroll } from '../lib/scrollLock'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

export function BottomSheet({ open, onClose, title, description, children, footer, className = '' }: BottomSheetProps) {
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement as HTMLElement | null
    lockBodyScroll()
    const panel = panelRef.current
    const focusTimer = window.setTimeout(() => panel?.focus(), 30)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (panel) {
        trapTabKey(event, panel)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
      unlockBodyScroll()
      previousFocus?.focus?.()
    }
  }, [onClose, open])

  if (!open) return null

  return createPortal(
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="关闭弹窗" onClick={onClose} />
      <section
        ref={panelRef}
        className={`bottom-sheet ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="sheet-grabber" aria-hidden="true" />
        {title ? (
          <header className="sheet-header">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description ? (
                <p id={descriptionId} className="sheet-description">
                  {description}
                </p>
              ) : null}
            </div>
            <button type="button" className="icon-button sheet-close" aria-label="关闭" onClick={onClose}>
              <X size={18} strokeWidth={2.2} />
            </button>
          </header>
        ) : null}
        <div className="sheet-content">{children}</div>
        {footer ? <footer className="sheet-footer">{footer}</footer> : null}
      </section>
    </div>,
    document.body,
  )
}
