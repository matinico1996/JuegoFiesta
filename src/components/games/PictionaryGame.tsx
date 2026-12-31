import {
  Check,
  Eraser,
  Eye,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  PICTIONARY_PROMPTS,
  type PictionaryDifficulty,
  type PictionaryPrompt,
} from '../../data/pictionary'
import type { TournamentState } from '../../types/game'
import { launchConfetti } from '../../utils/confetti'
import { soundEngine } from '../../utils/sound'
import { pickUnusedItem } from '../../utils/storage'

interface PictionaryGameProps {
  state: TournamentState
  onMarkUsed: (id: string) => void
  onResetDeck: () => void
  onAwardPoints: (targetId: string, points: number, returnToHub: boolean) => void
}

interface StrokePoint {
  x: number
  y: number
}

interface Stroke {
  color: string
  size: number
  isEraser: boolean
  points: StrokePoint[]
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
  { label: 'Fino', size: 4 },
  { label: 'Medio', size: 9 },
  { label: 'Grueso', size: 18 },
]

const DIFFICULTY_META: Record<
  PictionaryDifficulty,
  { label: string; badge: string }
> = {
  facil: { label: 'Fácil · 10 pts', badge: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300' },
  medio: { label: 'Medio · 20 pts', badge: 'border-amber-400/40 bg-amber-400/15 text-amber-300' },
  dificil: { label: 'Difícil · 30 pts', badge: 'border-rose-400/40 bg-rose-400/15 text-rose-300' },
}

export function PictionaryGame({
  state,
  onMarkUsed,
  onResetDeck,
  onAwardPoints,
}: PictionaryGameProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | PictionaryDifficulty>('all')

  const pickPrompt = useCallback(
    (diff: 'all' | PictionaryDifficulty, extraExclude?: string) => {
      const pool =
        diff === 'all'
          ? PICTIONARY_PROMPTS
          : PICTIONARY_PROMPTS.filter((p) => p.difficulty === diff)
      const exclude = extraExclude
        ? [...state.usedIds.pictionary, extraExclude]
        : state.usedIds.pictionary
      return pickUnusedItem(pool, exclude)
    },
    [state.usedIds.pictionary]
  )

  const [prompt, setPrompt] = useState<PictionaryPrompt | null>(() => pickPrompt('all'))
  const [isPeeking, setIsPeeking] = useState(false)

  // Timer state
  const [duration, setDuration] = useState<number>(60)
  const [secondsLeft, setSecondsLeft] = useState<number>(60)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [roundWon, setRoundWon] = useState<boolean>(false)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  // Drawing canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const strokesRef = useRef<Stroke[]>([])
  const activeStrokeRef = useRef<Stroke | null>(null)
  const [strokeCount, setStrokeCount] = useState(0)
  const [brushColor, setBrushColor] = useState<string>(PALETTE[0].hex)
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1].size)
  const [isEraser, setIsEraser] = useState<boolean>(false)

  // Mark prompt used once chosen
  useEffect(() => {
    if (prompt && !state.usedIds.pictionary.includes(prompt.id)) {
      onMarkUsed(prompt.id)
    }
  }, [prompt, state.usedIds.pictionary, onMarkUsed])

  // Countdown Timer with last-10-seconds sound
  useEffect(() => {
    if (!timerRunning) return
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          soundEngine.playTimeUp()
          return 0
        }
        const next = prev - 1
        if (next <= 10 && next > 0) {
          soundEngine.playTickTock(next)
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [timerRunning])

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.width / dpr
    const height = canvas.height / dpr

    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current

    for (const stroke of allStrokes) {
      if (stroke.points.length === 0) continue
      ctx.beginPath()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = stroke.isEraser ? '#FFFFFF' : stroke.color
      ctx.lineWidth = stroke.isEraser ? stroke.size * 2.1 : stroke.size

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

  // Keep canvas crisp on resize without losing drawing (strokes stored normalized 0..1)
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
  }, [redrawCanvas])

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getNormalizedPoint(e)
    activeStrokeRef.current = {
      color: brushColor,
      size: brushSize,
      isEraser,
      points: [pt],
    }
    redrawCanvas()
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return
    activeStrokeRef.current.points.push(getNormalizedPoint(e))
    redrawCanvas()
  }

  const finishStroke = () => {
    if (!activeStrokeRef.current) return
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current]
    activeStrokeRef.current = null
    setStrokeCount(strokesRef.current.length)
    redrawCanvas()
  }

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return
    strokesRef.current = strokesRef.current.slice(0, -1)
    setStrokeCount(strokesRef.current.length)
    redrawCanvas()
  }

  const handleClearCanvas = () => {
    strokesRef.current = []
    activeStrokeRef.current = null
    setStrokeCount(0)
    redrawCanvas()
  }

  const handleNewPrompt = (nextDiff: 'all' | PictionaryDifficulty = difficultyFilter) => {
    setDifficultyFilter(nextDiff)
    const next = pickPrompt(nextDiff, prompt?.id)
    setPrompt(next)
    setIsPeeking(false)
    setTimerRunning(false)
    setSecondsLeft(duration)
    setRoundWon(false)
    handleClearCanvas()
  }

  const handleChangeDuration = (sec: number) => {
    setDuration(sec)
    setSecondsLeft(sec)
    setTimerRunning(false)
  }

  const handleGuessed = (returnToHub: boolean) => {
    if (!prompt || !selectedWinnerId) return
    setTimerRunning(false)
    setRoundWon(true)
    soundEngine.playVictory()
    launchConfetti('normal')
    onAwardPoints(selectedWinnerId, prompt.points, returnToHub)
  }

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({ id: p.id, name: p.name, color: '#22D3EE' }))

  if (!prompt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="party-card rounded-3xl p-8">
          <Sparkles className="mx-auto h-12 w-12 text-cyan-300" />
          <h2 className="mt-4 font-display text-3xl font-black text-white">
            ¡Se agotaron las consignas de esta categoría!
          </h2>
          <p className="mt-2 text-slate-300">
            Podés cambiar el filtro de dificultad o mezclar todas las {PICTIONARY_PROMPTS.length} consignas de Pictionary.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {difficultyFilter !== 'all' && (
              <button
                type="button"
                onClick={() => handleNewPrompt('all')}
                className="cursor-pointer rounded-2xl border border-cyan-400/40 bg-cyan-400/15 px-6 py-3 font-display text-base font-bold text-cyan-200"
              >
                Ver todas las dificultades
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onResetDeck()
                setDifficultyFilter('all')
                setPrompt(PICTIONARY_PROMPTS[Math.floor(Math.random() * PICTIONARY_PROMPTS.length)])
                setRoundWon(false)
                handleClearCanvas()
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-cyan-400 px-6 py-3 font-display text-base font-black text-slate-950"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Mezclar mazo de Pictionary</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  const diffInfo = DIFFICULTY_META[prompt.difficulty]
  const isTimeUrgent = secondsLeft <= 10 && secondsLeft > 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Main: Digital Whiteboard Canvas */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          {/* Toolbar */}
          <div className="party-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            {/* 8 Color Palette */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colores de pincel">
              {PALETTE.map((c) => {
                const selected = !isEraser && brushColor === c.hex
                return (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      setIsEraser(false)
                      setBrushColor(c.hex)
                    }}
                    title={c.name}
                    aria-label={`Color ${c.name}`}
                    className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
                      selected
                        ? 'scale-115 border-white ring-2 ring-cyan-400'
                        : 'border-white/25 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                )
              })}
            </div>

            {/* 3 Brush sizes + Eraser + Undo + Clear */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#080E1E] p-1">
                {BRUSH_SIZES.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setBrushSize(b.size)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      brushSize === b.size
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsEraser((v) => !v)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isEraser
                    ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Eraser className="h-4 w-4" />
                <span>Goma</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                className="flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" />
                <span>Deshacer</span>
              </button>

              <button
                type="button"
                onClick={handleClearCanvas}
                disabled={strokeCount === 0}
                className="flex cursor-pointer items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>Limpiar todo</span>
              </button>
            </div>
          </div>

          {/* Canvas Container */}
          <div
            ref={containerRef}
            className="relative h-[400px] w-full overflow-hidden rounded-3xl border-2 border-cyan-400/35 bg-white shadow-2xl sm:h-[500px] lg:h-[540px]"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className="h-full w-full cursor-crosshair touch-none select-none"
            />
            {strokeCount === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-2xl bg-slate-900/10 px-5 py-2.5 font-display text-lg font-bold text-slate-500">
                  Dibujá acá con el mouse o con el dedo
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Secret Prompt Hold-to-Reveal + Timer + Award */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Prompt Card */}
          <div className="party-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-1 text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
                Pictionary
              </span>
              <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${diffInfo.badge}`}>
                {diffInfo.label}
              </span>
            </div>

            {/* Difficulty selector */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'facil', label: 'Fácil (10)' },
                  { id: 'medio', label: 'Medio (20)' },
                  { id: 'dificil', label: 'Difícil (30)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNewPrompt(item.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    difficultyFilter === item.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Hold-to-reveal Secret Word Button */}
            <div className="mt-4">
              <button
                type="button"
                onPointerDown={() => setIsPeeking(true)}
                onPointerUp={() => setIsPeeking(false)}
                onPointerLeave={() => setIsPeeking(false)}
                onPointerCancel={() => setIsPeeking(false)}
                onBlur={() => setIsPeeking(false)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') setIsPeeking(true)
                }}
                onKeyUp={() => setIsPeeking(false)}
                className={`flex min-h-[120px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-4 py-4 text-center transition select-none ${
                  isPeeking || roundWon || secondsLeft === 0
                    ? 'border-cyan-300 bg-cyan-400/20 text-white'
                    : 'border-dashed border-cyan-400/45 bg-[#080E1E] text-cyan-200 hover:bg-cyan-400/10'
                }`}
              >
                {isPeeking || roundWon || secondsLeft === 0 ? (
                  <>
                    <span className="text-xs font-bold tracking-wider text-cyan-300 uppercase">
                      {prompt.category} · {prompt.points} pts
                    </span>
                    <span className="mt-1.5 font-display text-2xl font-black text-white">
                      {prompt.prompt}
                    </span>
                  </>
                ) : (
                  <>
                    <Eye className="h-7 w-7 text-cyan-300" />
                    <span className="mt-2 font-display text-base font-extrabold text-white">
                      Mantener presionado para ver la palabra secreta
                    </span>
                    <span className="mt-0.5 text-xs text-slate-400">
                      Solo para quien dibuja · Se oculta al soltar
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNewPrompt(difficultyFilter)}
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Cambiar consigna ({state.usedIds.pictionary.length}/{PICTIONARY_PROMPTS.length})</span>
              </button>
            </div>
          </div>

          {/* Timer Card */}
          <div className="party-card rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
                <Timer className="h-4 w-4 text-cyan-300" />
                <span>Temporizador</span>
              </div>
              <div className="flex gap-1">
                {[45, 60, 90].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleChangeDuration(sec)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      duration === sec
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
                secondsLeft === 0
                  ? 'text-rose-400'
                  : isTimeUrgent
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
              {String(secondsLeft % 60).padStart(2, '0')}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) setSecondsLeft(duration)
                  setTimerRunning((r) => !r)
                }}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-3 font-display text-base font-black transition ${
                  timerRunning
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-cyan-400 text-slate-950 hover:brightness-110'
                }`}
              >
                {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                <span>{timerRunning ? 'Pausar' : secondsLeft === 0 ? 'Reiniciar' : 'Iniciar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false)
                  setSecondsLeft(duration)
                }}
                aria-label="Reiniciar reloj"
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 text-slate-200 transition hover:bg-white/10"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Award Points Panel */}
          <div className="party-card-gold rounded-3xl p-5">
            <div className="text-xs font-bold tracking-wider text-amber-300 uppercase">
              ¿Quién adivinó?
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

            {!roundWon ? (
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleGuessed(true)}
                  className="w-full cursor-pointer rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-4 font-display text-xl font-black text-slate-950 shadow-lg shadow-cyan-400/20 transition hover:brightness-110"
                >
                  ¡Adivinaron! (+{prompt.points} pts)
                </button>
                <button
                  type="button"
                  onClick={() => handleGuessed(false)}
                  className="w-full cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                >
                  Sumar +{prompt.points} pts y seguir dibujando acá
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNewPrompt(difficultyFilter)}
                className="mt-4 w-full cursor-pointer rounded-2xl bg-amber-400 py-3.5 font-display text-lg font-black text-slate-950"
              >
                ¡Puntos sumados! Siguiente consigna →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
