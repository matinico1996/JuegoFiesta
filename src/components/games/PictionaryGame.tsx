import {
  Check,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Timer,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PictionaryDifficulty } from '../../data/pictionary'
import type {
  DrawStroke,
  FloatingReaction,
  StrokePoint,
  TournamentState,
} from '../../types/game'
import { getSocket } from '../../utils/socket'

interface PictionaryGameProps {
  state: TournamentState
}

const DIFFICULTY_META: Record<PictionaryDifficulty, { label: string; badge: string }> = {
  facil: {
    label: 'Fácil · 10 pts',
    badge: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300',
  },
  medio: {
    label: 'Medio · 20 pts',
    badge: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
  },
  dificil: {
    label: 'Difícil · 30 pts',
    badge: 'border-rose-400/40 bg-rose-400/15 text-rose-300',
  },
}

export function PictionaryGame({ state }: PictionaryGameProps) {
  const socket = getSocket()
  const session = state.session?.pictionary

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const strokesRef = useRef<DrawStroke[]>(session?.strokes ?? [])
  const backupStrokeRef = useRef<DrawStroke | null>(null)

  const [reactions, setReactions] = useState<FloatingReaction[]>([])
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.width / dpr
    const height = canvas.height / dpr
    const scaleFactor = Math.max(0.75, width / 500)

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)

    const allStrokes = backupStrokeRef.current
      ? [...strokesRef.current, backupStrokeRef.current]
      : strokesRef.current

    for (const stroke of allStrokes) {
      if (!stroke.points || stroke.points.length === 0) continue
      ctx.beginPath()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = stroke.isEraser ? '#FFFFFF' : stroke.color
      ctx.lineWidth = (stroke.isEraser ? stroke.size * 2.1 : stroke.size) * scaleFactor

      if (stroke.points.length === 1) {
        const pt = stroke.points[0]
        ctx.fillStyle = stroke.isEraser ? '#FFFFFF' : stroke.color
        ctx.arc(pt.x * width, pt.y * height, ctx.lineWidth / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        const p0 = stroke.points[0]
        ctx.moveTo(p0.x * width, p0.y * height)
        for (let i = 1; i < stroke.points.length - 1; i++) {
          const midX = ((stroke.points[i].x + stroke.points[i + 1].x) / 2) * width
          const midY = ((stroke.points[i].y + stroke.points[i + 1].y) / 2) * height
          ctx.quadraticCurveTo(
            stroke.points[i].x * width,
            stroke.points[i].y * height,
            midX,
            midY
          )
        }
        const last = stroke.points[stroke.points.length - 1]
        ctx.lineTo(last.x * width, last.y * height)
        ctx.stroke()
      }
    }
    ctx.restore()
  }, [])

  // Sync strokes when full state updates (e.g. page reload or round change)
  useEffect(() => {
    if (!session) return
    strokesRef.current = session.strokes.map((s) => ({ ...s, points: [...s.points] }))
    redrawCanvas()
  }, [session?.prompt?.id, session?.phase, redrawCanvas])

  // High-FPS live stroke listeners + floating reactions from phones
  useEffect(() => {
    const onStrokeStart = ({ stroke }: { stroke: DrawStroke }) => {
      strokesRef.current = [...strokesRef.current, { ...stroke, points: [...stroke.points] }]
      redrawCanvas()
    }
    const onStrokePoints = ({ strokeId, points }: { strokeId: string; points: StrokePoint[] }) => {
      const target = strokesRef.current.find((s) => s.id === strokeId)
      if (target) {
        target.points.push(...points)
        redrawCanvas()
      }
    }
    const onStrokesSync = ({ strokes }: { strokes: DrawStroke[] }) => {
      strokesRef.current = strokes.map((s) => ({ ...s, points: [...s.points] }))
      redrawCanvas()
    }
    const onReaction = (reaction: FloatingReaction) => {
      setReactions((prev) => [...prev.slice(-18), reaction])
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reaction.id))
      }, 2500)
    }

    socket.on('pictionary:stroke-start', onStrokeStart)
    socket.on('pictionary:stroke-points', onStrokePoints)
    socket.on('pictionary:strokes-sync', onStrokesSync)
    socket.on('pictionary:reaction', onReaction)
    return () => {
      socket.off('pictionary:stroke-start', onStrokeStart)
      socket.off('pictionary:stroke-points', onStrokePoints)
      socket.off('pictionary:strokes-sync', onStrokesSync)
      socket.off('pictionary:reaction', onReaction)
    }
  }, [socket, redrawCanvas])

  // Responsive canvas sizing
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const syncSize = () => {
      const rect = container.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(rect.width * dpr)
      canvas.height = Math.floor(rect.height * dpr)
      redrawCanvas()
    }

    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [session?.phase, redrawCanvas])

  // Optional TV backup drawing directly with mouse if drawer's phone runs out of battery
  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    }
  }

  const handleTvPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const stroke: DrawStroke = {
      id: `tv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: '#0F172A',
      size: 8,
      isEraser: false,
      points: [getNormalizedPoint(e)],
    }
    backupStrokeRef.current = stroke
    socket.emit('pictionary:stroke-start', { stroke })
    redrawCanvas()
  }

  const handleTvPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!backupStrokeRef.current) return
    const pt = getNormalizedPoint(e)
    backupStrokeRef.current.points.push(pt)
    socket.emit('pictionary:stroke-points', {
      strokeId: backupStrokeRef.current.id,
      points: [pt],
    })
    redrawCanvas()
  }

  const handleTvPointerUp = () => {
    if (!backupStrokeRef.current) return
    strokesRef.current = [...strokesRef.current, backupStrokeRef.current]
    backupStrokeRef.current = null
    redrawCanvas()
  }

  if (!session) return null

  const drawer = state.players.find((p) => p.id === session.drawerId)
  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({
          id: p.id,
          name: `${p.icon} ${p.name}`,
          color: '#22D3EE',
        }))

  // --- PHASE 1: DRAWER SELECTS DIFFICULTY & PROMPT ON PHONE ---
  if (session.phase === 'select') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="party-card rounded-3xl border-cyan-400/35 p-7 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-4 py-1 text-xs font-extrabold tracking-widest text-cyan-300 uppercase">
            Pictionary en Vivo · Selección Secreta
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-cyan-300/60 bg-cyan-400/15 text-6xl shadow-xl">
              {drawer?.icon ?? '🎨'}
            </div>
            <h1 className="mt-4 font-display text-3xl font-black text-white sm:text-5xl">
              {drawer?.name ?? 'El dibujante'} está eligiendo qué dibujar
            </h1>
            <p className="mt-2 flex items-center gap-2 text-base text-cyan-200 sm:text-lg">
              <Smartphone className="h-5 w-5" />
              <span>Tiene 3 opciones en su celu: Fácil (10 pts), Medio (20 pts) y Difícil (30 pts)</span>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Cambiar dibujante:</span>
            {state.players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => socket.emit('pictionary:set-drawer', { playerId: p.id })}
                className={`cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  p.id === session.drawerId
                    ? 'border-cyan-300 bg-cyan-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.icon} {p.name}
              </button>
            ))}
          </div>

          <div className="mt-7 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => {
                const randomOpt =
                  session.options[Math.floor(Math.random() * session.options.length)]
                if (randomOpt) socket.emit('pictionary:select-prompt', { promptId: randomOpt.id })
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-5 py-2.5 text-sm font-bold text-cyan-200 hover:bg-cyan-400/20"
            >
              <Palette className="h-4 w-4" />
              <span>Respaldo TV: sortear consigna y empezar</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // --- PHASE 2 & 3: LIVE CANVAS ON TV ---
  const prompt = session.prompt
  const diffInfo = prompt ? DIFFICULTY_META[prompt.difficulty] : null
  const isTimeUrgent = session.secondsLeft <= 10 && session.secondsLeft > 0
  const showSecretOnTv = session.phase === 'awarded' || session.secondsLeft === 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Main: Live Synced Canvas + Floating Reactions */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          <div className="party-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{drawer?.icon ?? '🎨'}</span>
              <div>
                <div className="text-xs font-bold text-cyan-300 uppercase">Dibujando en vivo</div>
                <div className="font-display text-lg font-black text-white">
                  {drawer?.name ?? 'Dibujante'}
                </div>
              </div>
              {diffInfo && (
                <span className={`ml-2 rounded-full border px-3 py-1 text-xs font-extrabold ${diffInfo.badge}`}>
                  {diffInfo.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => socket.emit('pictionary:undo')}
                className="flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                <Undo2 className="h-4 w-4" />
                <span>Deshacer</span>
              </button>
              <button
                type="button"
                onClick={() => socket.emit('pictionary:clear')}
                className="flex cursor-pointer items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                <span>Limpiar</span>
              </button>
            </div>
          </div>

          {/* 4:3 Responsive Canvas Container matching mobile aspect ratio */}
          <div
            ref={containerRef}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-2 border-cyan-400/40 bg-white shadow-2xl"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handleTvPointerDown}
              onPointerMove={handleTvPointerMove}
              onPointerUp={handleTvPointerUp}
              onPointerCancel={handleTvPointerUp}
              className="h-full w-full cursor-crosshair touch-none select-none"
            />

            {/* Floating Reactions Overlay from other phones */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {reactions.map((r) => (
                <div
                  key={r.id}
                  style={{ left: `${r.x}%` }}
                  className="animate-reaction-rise absolute bottom-4 flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/85 px-3.5 py-1.5 shadow-xl backdrop-blur"
                >
                  <span className="text-2xl">{r.emoji}</span>
                  <span className="text-lg">{r.playerIcon}</span>
                  <span className="font-display text-xs font-extrabold text-white">
                    {r.playerName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Timer, Revealed Prompt (only when done), & Award */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="party-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
                <Timer className="h-4 w-4 text-cyan-300" />
                <span>Cronómetro</span>
              </div>
              <div className="flex gap-1">
                {[45, 60, 90].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => socket.emit('pictionary:set-duration', { duration: sec })}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      session.duration === sec
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`mt-3 text-center font-display text-6xl font-black tabular-nums ${
                session.secondsLeft === 0
                  ? 'text-rose-400'
                  : isTimeUrgent
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
              {String(session.secondsLeft % 60).padStart(2, '0')}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => socket.emit('pictionary:toggle-timer')}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-3 font-display text-base font-black transition ${
                  session.timerRunning
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-cyan-400 text-slate-950 hover:brightness-110'
                }`}
              >
                {session.timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                <span>{session.timerRunning ? 'Pausar' : 'Reanudar'}</span>
              </button>
              <button
                type="button"
                onClick={() => socket.emit('pictionary:reset-timer')}
                aria-label="Reiniciar reloj"
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 text-slate-200 hover:bg-white/10"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>

          {showSecretOnTv && prompt && (
            <div className="rounded-3xl border-2 border-cyan-300/60 bg-cyan-500/15 p-5 text-center">
              {session.guessedByPlayerId ? (() => {
                const guesser = state.players.find((p) => p.id === session.guessedByPlayerId)
                return (
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200">
                    <span>
                      🎉 {guesser?.icon} {guesser?.name} adivinó desde su celular (+{prompt.points} pts)
                    </span>
                  </div>
                )
              })() : null}
              <div className="text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
                La consigna era ({prompt.category})
              </div>
              <div className="mt-1 font-display text-2xl font-black text-white">
                {prompt.prompt}
              </div>
            </div>
          )}

          {/* Award Points Panel */}
          <div className="party-card-gold rounded-3xl p-5">
            {session.phase !== 'awarded' && prompt ? (
              <>
                <div className="text-xs font-bold tracking-wider text-amber-300 uppercase">
                  ¿Quién adivinó? (o tocan la opción en su celu)
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {recipients.map((rec) => {
                    const selected = rec.id === selectedWinnerId
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => setSelectedWinnerId(rec.id)}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                          selected
                            ? 'border-amber-300 bg-amber-400/20 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: rec.color }}
                        />
                        <span>{rec.name}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-amber-300" />}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      socket.emit('pictionary:award', {
                        targetId: selectedWinnerId,
                        returnToHub: true,
                      })
                    }
                    className="w-full cursor-pointer rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-4 font-display text-xl font-black text-slate-950 shadow-lg transition hover:brightness-110"
                  >
                    ¡Adivinaron! (+{prompt.points} pts)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      socket.emit('pictionary:award', {
                        targetId: selectedWinnerId,
                        returnToHub: false,
                      })
                    }
                    className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10"
                  >
                    Sumar +{prompt.points} pts y seguir dibujando acá
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => socket.emit('pictionary:next-round')}
                  className="w-full cursor-pointer rounded-2xl bg-amber-400 py-3.5 font-display text-lg font-black text-slate-950"
                >
                  ¡Puntos sumados! Siguiente dibujo →
                </button>
                <button
                  type="button"
                  onClick={() => socket.emit('host:go-to-hub')}
                  className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-bold text-slate-200 hover:bg-white/10"
                >
                  Volver a la Ruleta
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
