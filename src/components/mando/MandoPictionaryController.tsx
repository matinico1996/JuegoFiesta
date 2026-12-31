import {
  CheckCircle2,
  Eraser,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PictionaryDifficulty } from '../../data/pictionary'
import type { DrawStroke, Player, StrokePoint, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'

interface MandoPictionaryControllerProps {
  state: TournamentState
  player: Player
}

const PALETTE = [
  { name: 'Negro', hex: '#0F172A' },
  { name: 'Rojo', hex: '#EF4444' },
  { name: 'Azul', hex: '#2563EB' },
  { name: 'Verde', hex: '#16A34A' },
  { name: 'Amarillo', hex: '#EAB308' },
  { name: 'Naranja', hex: '#F97316' },
  { name: 'Rosa', hex: '#EC4899' },
  { name: 'Marrón', hex: '#92400E' },
]

const BRUSH_SIZES = [
  { label: 'S', size: 4 },
  { label: 'M', size: 9 },
  { label: 'L', size: 18 },
]

const REACTIONS = ['👏', '😂', '🔥', '🤯', '🤔', '🎨']

const DIFF_LABELS: Record<PictionaryDifficulty, { label: string; style: string }> = {
  facil: { label: 'Fácil · 10 pts', style: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' },
  medio: { label: 'Medio · 20 pts', style: 'border-amber-400/50 bg-amber-500/15 text-amber-200' },
  dificil: { label: 'Difícil · 30 pts', style: 'border-rose-400/50 bg-rose-500/15 text-rose-200' },
}

export function MandoPictionaryController({ state, player }: MandoPictionaryControllerProps) {
  const socket = getSocket()
  const session = state.session?.pictionary

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const strokesRef = useRef<DrawStroke[]>(session?.strokes ?? [])
  const activeStrokeRef = useRef<DrawStroke | null>(null)
  const pendingPointsRef = useRef<StrokePoint[]>([])
  const flushTimerRef = useRef<number | null>(null)

  const [brushColor, setBrushColor] = useState(PALETTE[0].hex)
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].size)
  const [isEraser, setIsEraser] = useState(false)
  const [reactionPulse, setReactionPulse] = useState<string | null>(null)

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.width / dpr
    const height = canvas.height / dpr
    const scaleFactor = Math.max(0.65, width / 500)

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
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

  // Keep drawer canvas synced with undo/clear from server
  useEffect(() => {
    if (!session) return
    strokesRef.current = session.strokes.map((s) => ({ ...s, points: [...s.points] }))
    redrawCanvas()
  }, [session?.prompt?.id, session?.phase, redrawCanvas])

  useEffect(() => {
    const onStrokesSync = ({ strokes }: { strokes: DrawStroke[] }) => {
      strokesRef.current = strokes.map((s) => ({ ...s, points: [...s.points] }))
      redrawCanvas()
    }
    socket.on('pictionary:strokes-sync', onStrokesSync)
    return () => {
      socket.off('pictionary:strokes-sync', onStrokesSync)
    }
  }, [socket, redrawCanvas])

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
  }, [session?.phase, session?.drawerId, player.id, redrawCanvas])

  const flushPendingPoints = useCallback(() => {
    if (!activeStrokeRef.current || pendingPointsRef.current.length === 0) return
    const batch = pendingPointsRef.current
    pendingPointsRef.current = []
    socket.emit('pictionary:stroke-points', {
      strokeId: activeStrokeRef.current.id,
      points: batch,
    })
  }, [socket])

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getNormPoint(e)
    const stroke: DrawStroke = {
      id: `${player.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: brushColor,
      size: brushSize,
      isEraser,
      points: [pt],
    }
    activeStrokeRef.current = stroke
    pendingPointsRef.current = []
    socket.emit('pictionary:stroke-start', { stroke })
    redrawCanvas()
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return
    const pt = getNormPoint(e)
    activeStrokeRef.current.points.push(pt)
    pendingPointsRef.current.push(pt)
    redrawCanvas()

    if (flushTimerRef.current === null) {
      flushTimerRef.current = window.setTimeout(() => {
        flushTimerRef.current = null
        flushPendingPoints()
      }, 24)
    }
  }

  const handlePointerUp = () => {
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current)
      flushTimerRef.current = null
    }
    flushPendingPoints()
    if (!activeStrokeRef.current) return
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current]
    activeStrokeRef.current = null
    redrawCanvas()
  }

  if (!session) return null

  const isDrawer = session.drawerId === player.id
  const drawer = state.players.find((p) => p.id === session.drawerId)

  // --- PHASE 1: SELECT FROM 3 SECRET PROMPTS (10 / 20 / 30 PTS) ---
  if (session.phase === 'select') {
    if (isDrawer) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-cyan-400/40 bg-cyan-400/15 p-4">
            <div className="text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
              ¡Te toca dibujar! (Secreto)
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-white">
              Elegí dificultad y consigna
            </h2>
          </div>

          <div className="space-y-2.5">
            {session.options.map((opt) => {
              const info = DIFF_LABELS[opt.difficulty]
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => socket.emit('pictionary:select-prompt', { promptId: opt.id })}
                  className="w-full cursor-pointer rounded-2xl border border-white/15 bg-[#0F1832] p-4 text-left active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${info.style}`}>
                      {info.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">{opt.category}</span>
                  </div>
                  <div className="mt-2 font-display text-xl font-black text-white">
                    {opt.prompt}
                  </div>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => socket.emit('pictionary:reroll-options')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-400/10 py-3 font-display text-sm font-extrabold text-cyan-200"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Cambiar las 3 consignas</span>
          </button>
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-5xl">{drawer?.icon ?? '🎨'}</div>
        <h2 className="mt-3 font-display text-2xl font-black text-white">Pictionary</h2>
        <p className="mt-2 text-sm text-slate-300">
          <strong>{drawer?.name ?? 'El dibujante'}</strong> está eligiendo qué dibujar en su celular...
        </p>
      </div>
    )
  }

  // --- PHASE 2: DRAWING (TOUCH WHITEBOARD ON DRAWER PHONE vs REACTIONS ON OTHERS) ---
  if (isDrawer && session.phase === 'drawing') {
    return (
      <div className="space-y-3 pb-4">
        {/* Private Secret Prompt + Live Clock */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold text-cyan-300 uppercase">
              Dibujá ({session.prompt?.points} pts)
            </div>
            <div className="truncate font-display text-lg font-black text-white">
              {session.prompt?.prompt}
            </div>
          </div>
          <div
            className={`shrink-0 font-display text-2xl font-black tabular-nums ${
              session.secondsLeft <= 10 ? 'text-amber-300' : 'text-white'
            }`}
          >
            {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
            {String(session.secondsLeft % 60).padStart(2, '0')}
          </div>
        </div>

        {/* 8 Colors + Brush Tools */}
        <div className="rounded-2xl border border-white/10 bg-[#0D152C] p-2.5">
          <div className="flex items-center justify-between gap-1">
            {PALETTE.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  setIsEraser(false)
                  setBrushColor(c.hex)
                }}
                aria-label={c.name}
                className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
                  !isEraser && brushColor === c.hex
                    ? 'scale-115 border-white ring-2 ring-cyan-400'
                    : 'border-white/25'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <div className="flex gap-1">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setBrushSize(b.size)}
                  className={`h-9 w-9 cursor-pointer rounded-xl text-xs font-black ${
                    brushSize === b.size
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setIsEraser((v) => !v)}
                className={`flex h-9 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-bold ${
                  isEraser ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-200'
                }`}
              >
                <Eraser className="h-4 w-4" />
                <span>Goma</span>
              </button>
              <button
                type="button"
                onClick={() => socket.emit('pictionary:undo')}
                aria-label="Deshacer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => socket.emit('pictionary:clear')}
                aria-label="Limpiar todo"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-rose-500/20 text-rose-200"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Touch Whiteboard (touch-action: none, exact 4:3 matching TV) */}
        <div
          ref={containerRef}
          className="aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-cyan-400/50 bg-white shadow-xl"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="h-full w-full touch-none select-none"
          />
        </div>

        {/* Drawer Controls: ¡ADIVINARON! + Pausar */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => socket.emit('pictionary:award', { returnToHub: true })}
            className="col-span-2 flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-4 font-display text-lg font-black text-slate-950 active:scale-95"
          >
            <CheckCircle2 className="h-6 w-6" />
            <span>¡ADIVINARON!</span>
          </button>

          <button
            type="button"
            onClick={() => socket.emit('pictionary:toggle-timer')}
            className="flex cursor-pointer items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 py-4 font-display text-sm font-black text-white active:scale-95"
          >
            {session.timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            <span>{session.timerRunning ? 'Pausar' : 'Seguir'}</span>
          </button>
        </div>
      </div>
    )
  }

  // --- SPECTATORS / GUESSERS PHONE: MULTIPLE-CHOICE OPTIONS + REACTIONS ---
  const sendReaction = (emoji: string) => {
    socket.emit('pictionary:reaction', { emoji })
    setReactionPulse(emoji)
    window.setTimeout(() => setReactionPulse(null), 260)
  }

  const guesser = session.guessedByPlayerId
    ? state.players.find((p) => p.id === session.guessedByPlayerId)
    : null
  const myWrongIds = session.wrongGuessIdsByPlayer?.[player.id] ?? []
  const myCooldownUntil = session.guessCooldownByPlayer?.[player.id] ?? 0

  return (
    <SpectatorPictionaryPanel
      state={state}
      player={player}
      drawer={drawer}
      guesser={guesser}
      myWrongIds={myWrongIds}
      myCooldownUntil={myCooldownUntil}
      reactionPulse={reactionPulse}
      onSendReaction={sendReaction}
    />
  )
}

interface SpectatorPictionaryPanelProps {
  state: TournamentState
  player: Player
  drawer: Player | undefined
  guesser: Player | null | undefined
  myWrongIds: string[]
  myCooldownUntil: number
  reactionPulse: string | null
  onSendReaction: (emoji: string) => void
}

function SpectatorPictionaryPanel({
  state,
  player,
  drawer,
  guesser,
  myWrongIds,
  myCooldownUntil,
  reactionPulse,
  onSendReaction,
}: SpectatorPictionaryPanelProps) {
  const socket = getSocket()
  const session = state.session?.pictionary
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (myCooldownUntil <= Date.now()) return
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= myCooldownUntil) window.clearInterval(id)
    }, 200)
    return () => window.clearInterval(id)
  }, [myCooldownUntil])

  if (!session) return null

  const cooldownLeft = Math.max(0, Math.ceil((myCooldownUntil - now) / 1000))
  const isCoolingDown = cooldownLeft > 0

  if (session.phase === 'awarded') {
    const iGuessedIt = session.guessedByPlayerId === player.id
    return (
      <div className="party-card-gold space-y-4 rounded-3xl p-6 text-center">
        <div className="text-6xl">{iGuessedIt ? '🏆' : '🎉'}</div>
        <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
          {iGuessedIt ? '¡ADIVINASTE!' : '¡Ronda adivinada!'}
        </div>
        <h2 className="font-display text-3xl font-black text-white">
          {session.prompt?.prompt}
        </h2>
        {guesser && (
          <p className="text-base font-bold text-emerald-300">
            {guesser.icon} {guesser.name} acertó (+{session.prompt?.points ?? 0} pts)
          </p>
        )}
        <p className="text-xs text-slate-400">
          Mirá la TV para el siguiente dibujo o volver a la Ruleta.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Compact Header: Drawer + Synced Clock */}
      <div className="party-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-bold text-white">
            <span className="text-xl">{drawer?.icon}</span>
            <span className="truncate">Dibuja {drawer?.name}</span>
          </div>
          {session.prompt && (
            <span
              className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                DIFF_LABELS[session.prompt.difficulty].style
              }`}
            >
              {DIFF_LABELS[session.prompt.difficulty].label}
            </span>
          )}
        </div>

        <div
          className={`shrink-0 font-display text-4xl font-black tabular-nums ${
            session.secondsLeft <= 10 ? 'text-amber-300' : 'text-white'
          }`}
        >
          {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
          {String(session.secondsLeft % 60).padStart(2, '0')}
        </div>
      </div>

      {/* Multiple-Choice Guessing Options */}
      <div className="party-card rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
            ¿Qué está dibujando? Tocá tu respuesta
          </span>
          {isCoolingDown && (
            <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-extrabold text-rose-300">
              Esperá {cooldownLeft}s...
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2">
          {(session.guessOptions ?? []).map((opt) => {
            const alreadyWrong = myWrongIds.includes(opt.id)
            return (
              <button
                key={opt.id}
                type="button"
                disabled={alreadyWrong || isCoolingDown || session.secondsLeft === 0}
                onClick={() =>
                  socket.emit('pictionary:guess-option', {
                    optionId: opt.id,
                    playerId: player.id,
                  })
                }
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.98] ${
                  alreadyWrong
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300/55 line-through'
                    : isCoolingDown
                      ? 'border-white/10 bg-[#0F1832]/60 text-slate-400 opacity-60'
                      : 'border-cyan-400/30 bg-[#0F1832] text-white shadow-md hover:border-cyan-300'
                }`}
              >
                <span className="font-display text-base font-extrabold leading-snug">
                  {opt.prompt}
                </span>
                {alreadyWrong && <span className="text-sm font-black text-rose-400">✕</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick Reactions to TV */}
      <div className="party-card rounded-2xl p-3.5">
        <div className="text-center text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
          Reacciones en vivo en la TV ({player.icon})
        </div>
        <div className="mt-2 grid grid-cols-6 gap-1.5">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSendReaction(emoji)}
              className={`flex h-12 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#0F1832] text-2xl transition active:scale-90 ${
                reactionPulse === emoji ? 'border-cyan-300 bg-cyan-400/20' : ''
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
