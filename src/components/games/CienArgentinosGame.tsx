import {
  AlertTriangle,
  Award,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { CIEN_ARGENTINOS_ROUNDS, type CienRound } from '../../data/cienArgentinos'
import type { TournamentState } from '../../types/game'
import { launchConfetti } from '../../utils/confetti'
import { soundEngine } from '../../utils/sound'
import { normalizeSpanish, pickUnusedItem } from '../../utils/storage'

interface CienArgentinosGameProps {
  state: TournamentState
  onMarkUsed: (id: string) => void
  onResetDeck: () => void
  onAwardPoints: (targetId: string, points: number, returnToHub: boolean) => void
}

export function CienArgentinosGame({
  state,
  onMarkUsed,
  onResetDeck,
  onAwardPoints,
}: CienArgentinosGameProps) {
  const [round, setRound] = useState<CienRound | null>(() =>
    pickUnusedItem(CIEN_ARGENTINOS_ROUNDS, state.usedIds.cienArgentinos)
  )
  const [revealedIndices, setRevealedIndices] = useState<number[]>([])
  const [postRevealIndices, setPostRevealIndices] = useState<number[]>([])
  const [strikes, setStrikes] = useState(0)
  const [strikeOverlayCount, setStrikeOverlayCount] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null)
  const [showHostCheatsheet, setShowHostCheatsheet] = useState(false)
  const [awarded, setAwarded] = useState(false)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  // Mark initial round as used once loaded
  useEffect(() => {
    if (round && !state.usedIds.cienArgentinos.includes(round.id)) {
      onMarkUsed(round.id)
    }
  }, [round, state.usedIds.cienArgentinos, onMarkUsed])

  const isStealPhase = strikes >= 3

  // Round pot only sums answers revealed during play (not "Mostrar todas al finalizar")
  const pot = useMemo(() => {
    if (!round) return 0
    return revealedIndices.reduce((sum, idx) => sum + (round.answers[idx]?.points ?? 0), 0)
  }, [round, revealedIndices])

  // Switch default suggested winner to rival team automatically when Steal phase activates
  useEffect(() => {
    if (isStealPhase && state.mode === 'teams' && state.teams.length > 1) {
      const rivalIdx = (state.currentTurnIndex + 1) % state.teams.length
      setSelectedWinnerId(state.teams[rivalIdx].id)
    }
  }, [isStealPhase, state.mode, state.teams, state.currentTurnIndex])

  const revealAnswer = useCallback(
    (index: number) => {
      if (!round) return
      if (revealedIndices.includes(index) || postRevealIndices.includes(index)) return
      setRevealedIndices((prev) => [...prev, index])
      soundEngine.playCardFlip()
      window.setTimeout(() => soundEngine.playCorrect(), 90)
      setSearchFeedback(`¡Destapada #${index + 1}: ${round.answers[index].text} (+${round.answers[index].points})!`)
    },
    [round, revealedIndices, postRevealIndices]
  )

  const triggerStrike = useCallback(() => {
    const nextStrikes = Math.min(3, strikes + 1)
    setStrikes(nextStrikes)
    setStrikeOverlayCount(nextStrikes)
    soundEngine.playWrong()
    window.setTimeout(() => {
      setStrikeOverlayCount(null)
    }, 1150)
  }, [strikes])

  const handleHostSearch = (e: FormEvent) => {
    e.preventDefault()
    if (!round) return
    const query = normalizeSpanish(searchQuery)
    if (!query || query.length < 2) return

    const matchIndex = round.answers.findIndex((ans, idx) => {
      if (revealedIndices.includes(idx) || postRevealIndices.includes(idx)) return false
      const normText = normalizeSpanish(ans.text)
      if (normText.includes(query) || query.includes(normText)) return true
      return ans.keywords.some((kw) => {
        const normKw = normalizeSpanish(kw)
        return normKw.includes(query) || query.includes(normKw)
      })
    })

    if (matchIndex >= 0) {
      revealAnswer(matchIndex)
      setSearchQuery('')
    } else {
      setSearchFeedback(`"${searchQuery.trim()}" no está en el tablero. ¿Sumamos un strike?`)
    }
  }

  const handleRevealAllRemaining = () => {
    if (!round) return
    const remaining = round.answers
      .map((_, i) => i)
      .filter((i) => !revealedIndices.includes(i) && !postRevealIndices.includes(i))
    if (remaining.length === 0) return
    setPostRevealIndices((prev) => [...prev, ...remaining])
    soundEngine.playCardFlip()
  }

  const handleNextRound = () => {
    const next = pickUnusedItem(CIEN_ARGENTINOS_ROUNDS, state.usedIds.cienArgentinos)
    setRound(next)
    setRevealedIndices([])
    setPostRevealIndices([])
    setStrikes(0)
    setSearchQuery('')
    setSearchFeedback(null)
    setAwarded(false)
    if (state.mode === 'teams') {
      const active = state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]
      if (active) setSelectedWinnerId(active.id)
    } else {
      const active = state.players[state.currentTurnIndex % Math.max(1, state.players.length)]
      if (active) setSelectedWinnerId(active.id)
    }
  }

  const handleAssignPot = (returnToHub: boolean) => {
    if (!selectedWinnerId || pot <= 0) return
    setAwarded(true)
    soundEngine.playVictory()
    launchConfetti('normal')
    onAwardPoints(selectedWinnerId, pot, returnToHub)
  }

  if (!round) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="party-card-gold rounded-3xl p-8">
          <Sparkles className="mx-auto h-12 w-12 text-amber-300" />
          <h2 className="mt-4 font-display text-3xl font-black text-white">
            ¡Jugaron todas las rondas de 100 Argentinos Dicen!
          </h2>
          <p className="mt-2 text-slate-300">
            Completaron las {CIEN_ARGENTINOS_ROUNDS.length} preguntas disponibles sin repetir.
          </p>
          <button
            type="button"
            onClick={() => {
              onResetDeck()
              const fresh = CIEN_ARGENTINOS_ROUNDS[Math.floor(Math.random() * CIEN_ARGENTINOS_ROUNDS.length)]
              setRound(fresh)
              setRevealedIndices([])
              setPostRevealIndices([])
              setStrikes(0)
              setAwarded(false)
            }}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 font-display text-lg font-black text-slate-950 transition hover:brightness-110"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Mezclar mazo y seguir jugando</span>
          </button>
        </div>
      </div>
    )
  }

  const activeTeam =
    state.mode === 'teams'
      ? state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]
      : null

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({ id: p.id, name: p.name, color: '#F5C451' }))

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6">
      {/* Giant Red X Strike Overlay */}
      {strikeOverlayCount !== null && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-rose-950/35 backdrop-blur-[2px]"
          aria-live="assertive"
        >
          <div className="animate-strike-slam flex items-center gap-4 sm:gap-7">
            {Array.from({ length: strikeOverlayCount }).map((_, idx) => (
              <div
                key={idx}
                className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-rose-300 bg-rose-600 shadow-[0_0_55px_rgba(244,63,94,0.85)] sm:h-40 sm:w-40"
              >
                <X className="h-20 w-20 stroke-[3.5] text-white sm:h-28 sm:w-28" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Banner: Pot + Question + Strikes */}
      <div className="party-card-gold rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              100 Argentinos Dicen
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
              {round.category}
            </span>
            <span className="text-xs font-medium text-slate-400">
              ({state.usedIds.cienArgentinos.length}/{CIEN_ARGENTINOS_ROUNDS.length})
            </span>
          </div>

          {/* Pot Counter */}
          <div className="flex items-center gap-3 rounded-2xl border border-amber-300/45 bg-[#080E1E] px-5 py-2 shadow-inner">
            <span className="text-xs font-bold tracking-wider text-amber-200/80 uppercase">
              Pozo de la ronda
            </span>
            <span className="font-display text-4xl font-black tabular-nums text-amber-300">
              {pot}
            </span>
          </div>
        </div>

        <h1 className="mt-4 text-center font-display text-2xl font-black leading-tight text-white sm:text-4xl">
          “{round.question}”
        </h1>

        {/* Strikes Row & Steal Phase Banner */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Strikes:
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((slot) => {
                const active = strikes >= slot
                return (
                  <div
                    key={slot}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition ${
                      active
                        ? 'border-rose-400 bg-rose-600 text-white shadow-lg shadow-rose-600/35'
                        : 'border-white/15 bg-white/5 text-slate-600'
                    }`}
                  >
                    <X className="h-7 w-7 stroke-[3]" />
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              onClick={triggerStrike}
              disabled={strikes >= 3}
              className="ml-2 cursor-pointer rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-md shadow-rose-600/30 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              + Strike (X)
            </button>
            {strikes > 0 && (
              <button
                type="button"
                onClick={() => setStrikes(0)}
                className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Limpiar X
              </button>
            )}
          </div>

          {isStealPhase && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-400/50 bg-rose-500/20 px-4 py-2 text-rose-100">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
              <div className="text-sm font-extrabold">
                ¡3 STRIKES! FASE DE ROBO DE PUNTOS{' '}
                {activeTeam ? `para el equipo rival de ${activeTeam.name}` : 'para el resto'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Classic Flip Cards Board */}
      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        {round.answers.map((answer, idx) => {
          const isGuessed = revealedIndices.includes(idx)
          const isPostRevealed = postRevealIndices.includes(idx)
          const isFlipped = isGuessed || isPostRevealed

          return (
            <button
              key={idx}
              type="button"
              onClick={() => revealAnswer(idx)}
              className="flip-perspective h-20 w-full cursor-pointer text-left focus:outline-none sm:h-24"
              aria-label={
                isFlipped
                  ? `Respuesta ${idx + 1}: ${answer.text}, ${answer.points} puntos`
                  : `Destapar respuesta número ${idx + 1}`
              }
            >
              <div className={`flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* Front: Hidden numbered tile */}
                <div className="flip-face flex items-center justify-between rounded-2xl border-2 border-amber-400/35 bg-gradient-to-b from-[#162447] to-[#0D1630] px-5 shadow-lg transition hover:border-amber-300/75 hover:brightness-110">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 font-display text-2xl font-black text-amber-300">
                    {idx + 1}
                  </span>
                  <span className="font-display text-sm font-bold tracking-widest text-slate-400 uppercase">
                    Tocar para destapar
                  </span>
                  <span className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/10 bg-black/30 font-display text-lg font-bold text-slate-500">
                    ??
                  </span>
                </div>

                {/* Back: Revealed answer + points */}
                <div
                  className={`flip-face flip-face-back flex items-center justify-between rounded-2xl border-2 px-5 shadow-xl ${
                    isPostRevealed
                      ? 'border-slate-500/50 bg-slate-800/90'
                      : 'border-amber-300 bg-gradient-to-r from-[#1D2D59] to-[#132042]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3 pr-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-lg font-black ${
                        isPostRevealed
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="line-clamp-2 font-display text-base font-extrabold leading-tight text-white sm:text-lg">
                        {answer.text}
                      </div>
                      {isPostRevealed && (
                        <div className="text-[11px] font-semibold text-slate-400">
                          Revelada al finalizar (no suma al pozo)
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className={`flex h-12 min-w-[3.5rem] shrink-0 items-center justify-center rounded-xl px-3 font-display text-2xl font-black tabular-nums ${
                      isPostRevealed
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {answer.points}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Host / Conductor Control Panel */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        {/* Quick Search & Manual Panel Controls */}
        <div className="party-card rounded-3xl p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-white">
              Modo Conductor
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRevealAllRemaining}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Mostrar todas al finalizar</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHostCheatsheet((v) => !v)}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
              >
                {showHostCheatsheet ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>{showHostCheatsheet ? 'Ocultar guía' : 'Guía del conductor'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleHostSearch} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Escribí una respuesta o palabra clave (ej: vitel, sidra, mate)..."
                className="w-full rounded-xl border border-white/15 bg-[#080E1E] py-2.5 pr-3 pl-10 text-sm font-medium text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
            >
              Buscar
            </button>
          </form>

          {searchFeedback && (
            <div className="mt-2.5 text-xs font-semibold text-amber-200">{searchFeedback}</div>
          )}

          {/* Manual slot buttons */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Destapar manual:</span>
            {round.answers.map((ans, i) => {
              const opened = revealedIndices.includes(i) || postRevealIndices.includes(i)
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => revealAnswer(i)}
                  disabled={opened}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    opened
                      ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-white hover:border-amber-400/50 hover:bg-amber-400/15'
                  }`}
                >
                  #{i + 1}
                  {showHostCheatsheet ? ` · ${ans.text}` : ''}
                </button>
              )
            })}
          </div>
        </div>

        {/* Assign Pot to Winning Team / Player */}
        <div className="party-card rounded-3xl p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-lg font-bold text-white">
              Asignar pozo ({pot} pts)
            </h2>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {recipients.map((rec) => {
              const selected = rec.id === selectedWinnerId
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedWinnerId(rec.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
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

          <div className="mt-4 flex flex-wrap gap-2.5">
            {!awarded ? (
              <>
                <button
                  type="button"
                  onClick={() => handleAssignPot(true)}
                  disabled={pot <= 0 || !selectedWinnerId}
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-3 font-display text-base font-black text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Asignar y volver a Ruleta
                </button>
                <button
                  type="button"
                  onClick={() => handleAssignPot(false)}
                  disabled={pot <= 0 || !selectedWinnerId}
                  className="cursor-pointer rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-bold text-amber-200 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Asignar y seguir acá
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className="w-full cursor-pointer rounded-xl bg-emerald-400 px-4 py-3 font-display text-base font-black text-slate-950 transition hover:brightness-110"
              >
                ¡Puntos asignados! Siguiente pregunta →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
