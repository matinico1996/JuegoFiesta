import { Check, Pencil, QrCode, Smartphone, Wifi, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useId, useRef, useState } from 'react'
import type { NetworkInfo, Player } from '../types/game'
import { resolveMandoUrl } from '../utils/storage'

interface QrModalProps {
  open: boolean
  networkInfo: NetworkInfo | null
  customIp: string
  players: Player[]
  onSaveCustomIp: (ip: string) => void
  onReleasePlayer: (playerId: string) => void
  onRenamePlayer: (playerId: string, name: string) => void
  onClose: () => void
}

export function QrModal({
  open,
  networkInfo,
  customIp,
  players,
  onSaveCustomIp,
  onReleasePlayer,
  onRenamePlayer,
  onClose,
}: QrModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const titleId = useId()
  const [editingIp, setEditingIp] = useState(false)
  const [ipDraft, setIpDraft] = useState(customIp || networkInfo?.ip || '')
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')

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
      setEditingPlayerId(null)
      onClose()
    }
    dialog.addEventListener('close', handleClose)
    return () => dialog.removeEventListener('close', handleClose)
  }, [onClose])

  const { url: mandoUrl } = resolveMandoUrl(networkInfo, customIp)
  const connectedCount = players.filter((p) => p.claimed).length

  const handleApplyIp = () => {
    onSaveCustomIp(ipDraft.trim())
    setEditingIp(false)
  }

  const commitRename = (playerId: string) => {
    const cleaned = nameDraft.replace(/\s+/g, ' ').trim()
    if (cleaned) {
      onRenamePlayer(playerId, cleaned)
    }
    setEditingPlayerId(null)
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
                Escaneá el QR con la cámara · {connectedCount}/{players.length} vinculados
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

          {/* Connected Players Status + Inline Rename */}
          <div className="sm:col-span-6">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              <Smartphone className="h-4 w-4 text-emerald-300" />
              <span>Jugadores (lápiz para renombrar · clic para liberar)</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {players.map((p) => {
                if (editingPlayerId === p.id) {
                  return (
                    <form
                      key={p.id}
                      onSubmit={(e) => {
                        e.preventDefault()
                        commitRename(p.id)
                      }}
                      className="col-span-2 flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-[#0A1124] px-2.5 py-1.5"
                    >
                      <span className="text-base">{p.icon}</span>
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingPlayerId(null)
                        }}
                        maxLength={20}
                        autoFocus
                        className="min-w-0 flex-1 rounded-lg border border-amber-400/40 bg-[#070C1A] px-2 py-1 text-xs font-bold text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Guardar nombre"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-emerald-400 text-slate-950"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlayerId(null)}
                        aria-label="Cancelar"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white/10 text-slate-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )
                }

                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-1 rounded-xl border px-2.5 py-2 text-left text-sm transition ${
                      p.claimed
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-white'
                        : 'border-white/8 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!p.claimed}
                      onClick={() => p.claimed && onReleasePlayer(p.id)}
                      title={p.claimed ? `Clic para liberar a ${p.name}` : 'Esperando conexión'}
                      className={`flex min-w-0 flex-1 items-center gap-1.5 text-left font-bold ${
                        p.claimed ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span className="text-base">{p.icon}</span>
                      <span className="truncate">{p.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayerId(p.id)
                        setNameDraft(p.name)
                      }}
                      aria-label={`Cambiar nombre de ${p.name}`}
                      title={`Cambiar nombre de ${p.name}`}
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        p.online
                          ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                          : p.claimed
                            ? 'bg-amber-300'
                            : 'bg-slate-600'
                      }`}
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
