import {
  Award,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { MIMICA_CARDS, type MimicaCard } from '../../data/mimica'
import type { TournamentState } from '../../types/game'
import { launchConfetti } from '../../utils/confetti'
import { soundEngine } from '../../utils/sound'
import { pickUnusedItem } from '../../utils/storage'

interface MimicaGameProps {
  state: TournamentState
  onMarkUsed: (id: string) => void
  onResetDeck: () => void
  onAwardPoints: (targetId: string, points: number, returnToHub: boolean) => void
}

type MimicaPlayMode = 'single' | 'blitz'

const POINTS_PER_CARD = 10

export function MimicaGame({
  state,
  onMarkUsed,
  onResetDeck,
  onAwardPoints,
}: MimicaGameProps) {
  const [playMode, setPlayMode] = useState<MimicaPlayMode>('blitz')
  const [limitPasses, setLimitPasses] = useState<boolean>(true)
  const [duration, setDuration] = useState<60 | 90>(60)
  const [secondsLeft, setSecondsLeft] = useState<number>(60)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)

  const [card, setCard] = useState<MimicaCard | null>(() =>
    pickUnusedItem(MIMICA_CARDS, state.usedIds.mimica)
  )
  const [isPeeking, setIsPeeking] = useState(false)
  const [passesUsed, setPassesUsed] = useState(0)
  const [guessedCards, setGuessedCards] = useState<MimicaCard[]>([])
  const [turnEnded, setTurnEnded] = useState(false)
  const [awarded, setAwarded] = useState(false)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  useEffect(() => {
    if (card && !state.usedIds.mimica.includes(card.id)) {
      onMarkUsed(card.id)
    }
  }, [card, state.usedIds.mimica, onMarkUsed])

  useEffect(() => {
    if (!timerRunning) return
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          setTurnEnded(true)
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

  const drawNextCard = useCallback(
    (excludeId?: string) => {
      const exclude = excludeId ? [...state.usedIds.mimica, excludeId] : state.usedIds.mimica
      const next = pickUnusedItem(MIMICA_CARDS, exclude)
      setCard(next)
      setIsPeeking(false)
    },
    [state.usedIds.mimica]
  )

  const handleGuessedCard = () => {
    if (!card || turnEnded) return
    const nextGuessed = [...guessedCards, card]
    setGuessedCards(nextGuessed)
    soundEngine.playCorrect()

    if (playMode === 'single') {
      setTimerRunning(false)
      setTurnEnded(true)
      launchConfetti('normal')
    } else {
      drawNextCard(card.id)
    }
  }

  const handlePass = () => {
    if (!card || turnEnded) return
    if (limitPasses && passesUsed >= 2) return
    setPassesUsed((p) => p + 1)
    soundEngine.playKeyPress()
    drawNextCard(card.id)
  }

  const handleResetTurn = () => {
    setTimerRunning(false)
    setSecondsLeft(duration)
    setPassesUsed(0)
    setGuessedCards([])
    setTurnEnded(false)
    setAwarded(false)
    drawNextCard(card?.id)
  }

  const handleChangeDuration = (sec: 60 | 90) => {
    setDuration(sec)
    setSecondsLeft(sec)
    setTimerRunning(false)
  }

  const earnedPoints = guessedCards.length * POINTS_PER_CARD

  const handleConfirmAward = (returnToHub: boolean) => {
    if (!selectedWinnerId) return
    setAwarded(true)
    if (earnedPoints > 0) {
      soundEngine.playVictory()
      launchConfetti('normal')
      onAwardPoints(selectedWinnerId, earnedPoints, returnToHub)
    } else if (returnToHub) {
      onAwardPoints(selectedWinnerId, 0, true)
    }
  }

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({ id: p.id, name: p.name, color: '#FF5C8A' }))

  const canPass = !limitPasses || passesUsed < 2
  const isTimeUrgent = secondsLeft <= 10 && secondsLeft > 0

  if (!card && !turnEnded) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="party-card rounded-3xl p-8">
          <Sparkles className="mx-auto h-12 w-12 text-rose-300" />
          <h2 className="mt-4 font-display text-3xl font-black text-white">
            ¡Actuaron todas las {MIMICA_CARDS.length} tarjetas de Mímica!
          </h2>
          <button
            type="button"
            onClick={() => {
              onResetDeck()
              setCard(MIMICA_CARDS[Math.floor(Math.random() * MIMICA_CARDS.length)])
              setGuessedCards([])
              setPassesUsed(0)
              setTurnEnded(false)
              setAwarded(false)
            }}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-rose-400 px-6 py-3.5 font-display text-lg font-black text-slate-950"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Mezclar tarjetas de nuevo</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
      {/* Mode & Settings Header */}
      <div className="party-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-rose-400/40 bg-rose-400/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-rose-300 uppercase">
            Dígalo con Mímica
          </span>
          <span className="text-xs font-medium text-slate-400">
            ({state.usedIds.mimica.length}/{MIMICA_CARDS.length} tarjetas)
          </span>
        </div>

        {/* Mode Toggle: 1 tarjeta vs Modo ráfaga */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-[#080E1E] p-1">
            <button
              type="button"
              onClick={() => setPlayMode('single')}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                playMode === 'single'
                  ? 'bg-rose-400 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              1 tarjeta por turno
            </button>
            <button
              type="button"
              onClick={() => setPlayMode('blitz')}
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                playMode === 'blitz'
                  ? 'bg-rose-400 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Modo ráfaga</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLimitPasses((v) => !v)}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              limitPasses
                ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            {limitPasses ? 'Límite: 2 pases' : 'Pases libres'}
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Left: Timer + Score of current turn */}
        <div className="party-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
                <Timer className="h-4 w-4 text-rose-300" />
                <span>Tiempo de actuación</span>
              </div>
              <div className="flex gap-1.5">
                {([60, 90] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleChangeDuration(sec)}
                    className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                      duration === sec
                        ? 'bg-rose-400 text-slate-950'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {sec} seg
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`my-5 text-center font-display text-7xl font-black tabular-nums ${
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

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0 || turnEnded) {
                    handleResetTurn()
                    setTimerRunning(true)
                  } else {
                    setTimerRunning((r) => !r)
                  }
                }}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 font-display text-lg font-black transition ${
                  timerRunning
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-rose-400 text-slate-950 hover:brightness-110'
                }`}
              >
                {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                <span>{timerRunning ? 'Pausar' : 'Iniciar reloj'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetTurn}
                title="Reiniciar turno"
                aria-label="Reiniciar turno"
                className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 px-4 text-slate-200 transition hover:bg-white/10"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Live Turn Counter */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-3 text-center">
              <div className="text-xs font-bold text-emerald-200/80 uppercase">
                Acumulado
              </div>
              <div className="mt-0.5 font-display text-3xl font-black text-emerald-300">
                +{earnedPoints}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
              <div className="text-xs font-bold text-slate-400 uppercase">Pases</div>
              <div className="mt-0.5 font-display text-3xl font-black text-white">
                {passesUsed}
                {limitPasses ? <span className="text-lg text-slate-400"> / 2</span> : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Secret Hold-to-Reveal Card & Action Buttons */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {!turnEnded && card ? (
            <div className="party-card flex flex-1 flex-col justify-between rounded-3xl p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-1 text-sm font-bold text-rose-200">
                  Categoría: {card.category}
                </span>
                <span className="text-xs font-bold text-slate-400 uppercase">
                  {playMode === 'blitz' ? 'Modo ráfaga' : '1 tarjeta'}
                </span>
              </div>

              {/* Hold-to-Reveal Secret Card */}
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
                className={`my-5 flex min-h-[190px] w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 px-6 py-6 text-center transition select-none ${
                  isPeeking
                    ? 'border-rose-300 bg-rose-500/20 shadow-xl shadow-rose-500/20'
                    : 'border-dashed border-rose-400/45 bg-[#080E1E] hover:bg-rose-500/10'
                }`}
              >
                {isPeeking ? (
                  <>
                    <span className="text-xs font-extrabold tracking-widest text-rose-300 uppercase">
                      {card.category}
                    </span>
                    <span className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">
                      {card.prompt}
                    </span>
                  </>
                ) : (
                  <>
                    <Eye className="h-10 w-10 text-rose-300" />
                    <span className="mt-3 font-display text-xl font-black text-white sm:text-2xl">
                      Mantener presionado para ver la tarjeta
                    </span>
                    <span className="mt-1 text-sm text-slate-400">
                      Solo para quien actúa · Soltá para ocultar antes de empezar
                    </span>
                  </>
                )}
              </button>

              {/* Big Action Buttons: ¡Adivinado! (+10 pts) & Pasar */}
              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={handleGuessedCard}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-4 font-display text-xl font-black text-slate-950 shadow-lg shadow-emerald-400/25 transition hover:brightness-110 active:scale-[0.98] sm:col-span-2"
                >
                  <CheckCircle2 className="h-6 w-6" />
                  <span>¡Adivinado! (+{POINTS_PER_CARD} pts)</span>
                </button>

                <button
                  type="button"
                  onClick={handlePass}
                  disabled={!canPass}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-4 font-display text-lg font-bold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <SkipForward className="h-5 w-5" />
                  <span>{canPass ? 'Pasar' : 'Sin pases'}</span>
                </button>
              </div>

              {playMode === 'blitz' && guessedCards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false)
                    setTurnEnded(true)
                  }}
                  className="mt-3 w-full cursor-pointer rounded-xl border border-amber-400/30 bg-amber-400/10 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-400/20"
                >
                  Terminar turno y sumar +{earnedPoints} pts ahora
                </button>
              )}
            </div>
          ) : (
            /* Turn Summary & Award Panel */
            <div className="party-card-gold flex flex-1 flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <Award className="h-6 w-6 text-amber-300" />
                  <h2 className="font-display text-2xl font-black text-white">
                    Resumen del turno: +{earnedPoints} pts
                  </h2>
                </div>

                {guessedCards.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {guessedCards.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/15 px-3 py-1.5 text-sm font-bold text-emerald-100"
                      >
                        <Check className="h-4 w-4 text-emerald-300" />
                        <span>{c.prompt}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-base text-slate-300">
                    ¡Se terminó el tiempo sin adivinar esta vez!
                    {card && (
                      <span className="mt-1 block font-bold text-rose-200">
                        La tarjeta era: {card.prompt}
                      </span>
                    )}
                  </p>
                )}

                <div className="mt-5">
                  <div className="text-xs font-bold tracking-wider text-amber-300 uppercase">
                    Asignar puntos a:
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recipients.map((rec) => {
                      const selected = rec.id === selectedWinnerId
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => setSelectedWinnerId(rec.id)}
                          className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                            selected
                              ? 'border-amber-300 bg-amber-400/20 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: rec.color }}
                          />
                          <span>{rec.name}</span>
                          {selected && <Check className="h-4 w-4 text-amber-300" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {!awarded ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleConfirmAward(true)}
                      className="flex-1 cursor-pointer rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 px-5 py-3.5 font-display text-lg font-black text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      {earnedPoints > 0
                        ? `Sumar +${earnedPoints} pts y volver a Ruleta`
                        : 'Pasar turno y volver a Ruleta'}
                    </button>
                    {earnedPoints > 0 && (
                      <button
                        type="button"
                        onClick={() => handleConfirmAward(false)}
                        className="cursor-pointer rounded-2xl border border-rose-400/40 bg-rose-400/15 px-5 py-3.5 text-sm font-bold text-rose-200 transition hover:bg-rose-400/25"
                      >
                        Sumar y seguir acá
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetTurn}
                    className="w-full cursor-pointer rounded-2xl bg-rose-400 px-5 py-3.5 font-display text-lg font-black text-slate-950"
                  >
                    ¡Listo! Jugar otro turno de Mímica →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
