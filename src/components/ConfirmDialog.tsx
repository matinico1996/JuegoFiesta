import { useEffect, useId, useRef } from 'react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  variant?: 'gold' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Accessible confirmation modal built on native <dialog> + showModal(),
 * following Modern Web Guidance (no role="dialog"/aria-modal, safe-action autofocus, returnValue reset).
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  variant = 'gold',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      const choice = dialog.returnValue
      dialog.returnValue = ''
      if (choice === 'confirm') {
        onConfirm()
      } else {
        onCancel()
      }
    }

    dialog.addEventListener('close', handleClose)
    return () => dialog.removeEventListener('close', handleClose)
  }, [onConfirm, onCancel])

  const confirmClasses =
    variant === 'danger'
      ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/25'
      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-400/25'

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}>
      <div className="p-6 sm:p-7">
        <h1 id={titleId} className="font-display text-2xl font-bold text-white">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-300">{description}</p>
        <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-base font-semibold text-slate-200 transition hover:bg-white/10"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={`cursor-pointer rounded-xl px-5 py-2.5 text-base font-bold transition ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  )
}
