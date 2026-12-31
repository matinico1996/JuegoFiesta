import { Check, Pencil, QrCode, Smartphone, Wifi, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useId, useRef, useState } from 'react'
import type { NetworkInfo, Player } from '../types/game'

interface QrModalProps {
  open: boolean
  networkInfo: NetworkInfo | null
  customIp: string
  players: Player[]
  onSaveCustomIp: (ip: string) => void
  onReleasePlayer: (playerId: string) => void
  onClose: () => void
}

export function QrModal({
  open,
  networkInfo,
  customIp,
  players,
  onSaveCustomIp,
  onReleasePlayer,
  onClose,
}: QrModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const titleId = useId()
  const [editingIp, setEditingIp] = useState(false)
  const [ipDraft, setIpDraft] = useState(customIp || networkInfo?.ip || '')

  useEffect(() => {
    setIpDraft(customIp || networkInfo?.ip || '')
  }, [customIp, networkInfo?.ip])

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
      dialog.returnValue = ''
      setEditingIp(false)
      onClose()
    }
    dialog.addEventListener('close', handleClose)
    return () => dialog.removeEventListener('close', handleClose)
  }, [onClose])

  const port = networkInfo?.port || 3000
  const activeIp = (customIp || networkInfo?.ip || '127.0.0.1').trim()
  const mandoUrl = `http://${activeIp}:${port}/mando`
  const connectedCount = players.filter((p) => p.claimed).length

  const handleApplyIp = () => {
    onSaveCustomIp(ipDraft.trim())
    setEditingIp(false)
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} className="max-w-2xl">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <h1 id={titleId} className="font-display text-2xl font-black text-white">
                Sumarse con el celular
              </h1>
              <p className="text-sm text-slate-400">
                Escaneá el QR con la cámara conectados al mismo Wi-Fi · {connectedCount}/{players.length} vinculados
              </p>
            </div>
          </div>

          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label="Cerrar modal QR"
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </form>
        </div>

        <div className="mt-6 grid items-center gap-6 sm:grid-cols-12">
          {/* QR Box */}
          <div className="flex flex-col items-center sm:col-span-6">
            <div className="rounded-3xl bg-white p-4 shadow-2xl">
              <QRCodeSVG value={mandoUrl} size={220} level="M" includeMargin={false} />
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#070C1A] px-3.5 py-2 text-sm font-mono font-bold text-amber-200">
              <Wifi className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="break-all">{mandoUrl}</span>
            </div>

            {!editingIp ? (
              <button
                type="button"
                onClick={() => setEditingIp(true)}
                className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-amber-300"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Editar IP manualmente</span>
              </button>
            ) : (
              <div className="mt-3 flex w-full flex-col gap-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={ipDraft}
                    onChange={(e) => setIpDraft(e.target.value)}
                    placeholder="Ej: 192.168.1.42"
                    className="min-w-0 flex-1 rounded-xl border border-amber-400/40 bg-[#070C1A] px-3 py-1.5 font-mono text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyIp}
                    className="cursor-pointer rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
                {networkInfo && networkInfo.candidates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {networkInfo.candidates.map((c) => (
                      <button
                        key={c.ip}
                        type="button"
                        onClick={() => {
                          setIpDraft(c.ip)
                          onSaveCustomIp(c.ip)
                          setEditingIp(false)
                        }}
                        className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-mono text-slate-300 hover:bg-white/10"
                      >
                        {c.name}: {c.ip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Connected Players Status */}
          <div className="sm:col-span-6">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              <Smartphone className="h-4 w-4 text-emerald-300" />
              <span>Estado de los 11 celulares (clic para liberar)</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!p.claimed}
                  onClick={() => p.claimed && onReleasePlayer(p.id)}
                  title={p.claimed ? `Clic para liberar a ${p.name}` : 'Esperando conexión'}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                    p.claimed
                      ? 'cursor-pointer border-emerald-400/45 bg-emerald-500/15 text-white hover:border-rose-400/50 hover:bg-rose-500/15'
                      : 'cursor-default border-white/8 bg-white/[0.03] text-slate-400'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-bold">
                    <span className="text-base">{p.icon}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      p.online
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                        : p.claimed
                          ? 'bg-amber-300'
                          : 'bg-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
