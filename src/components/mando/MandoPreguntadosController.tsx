import {
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { PREGUNTADOS_CATEGORIES, type PreguntadosCategory } from '../../data/preguntados'
import type { Player, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { getActiveTurnPlayer } from '../../utils/storage'

interface MandoPreguntadosControllerProps {
  state: TournamentState
  player: Player
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

const BUTTON_STYLES = [
  {
    bg: 'border-amber-400/50 bg-amber-500/15 active:bg-amber-400/30',
    badge: 'bg-amber-400 text-slate-950',
  },
  {
    bg: 'border-emerald-400/50 bg-emerald-500/15 active:bg-emerald-400/30',
    badge: 'bg-emerald-400 text-slate-950',
  },
  {
    bg: 'border-cyan-400/50 bg-cyan-500/15 active:bg-cyan-400/30',
    badge: 'bg-cyan-400 text-slate-950',
  },
  {
    bg: 'border-pink-400/50 bg-pink-500/15 active:bg-pink-400/30',
    badge: 'bg-pink-400 text-slate-950',
  },
] as const

export function MandoPreguntadosController({ state, player }: MandoPreguntadosControllerProps) {
  const socket = getSocket()
  const session = state.session?.preguntados

  if (!session || !session.question) return null

  const question = session.question
  const activePlayer =
    state.players.find((p) => p.id === session.activePlayerId) ??
    getActiveTurnPlayer(state.mode, state.teams, state.players, state.currentTurnIndex)

  const isMyTurn = activePlayer?.id === player.id
  const activePlayerOnline = Boolean(activePlayer?.online)
  const canAnswer = isMyTurn || !activePlayerOnline

  const getCategoryMeta = (cat: PreguntadosCategory | null) =>
    PREGUNTADOS_CATEGORIES.find((c) => c.id === cat) ?? PREGUNTADOS_CATEGORIES[0]

  const catMeta = getCategoryMeta(session.selectedCategory)
  const isReveal = session.phase === 'reveal'
  const isUrgent = !isReveal && session.secondsLeft <= 5
  const timedOut = isReveal && session.chosenOptionIndex === null

  // =========================================================================
  // PHASE 1: ACTIVE QUESTION (RANDOM CATEGORY ALREADY DRAWN)
  // =========================================================================
  if (!isReveal) {
    return (
      <div className="space-y-4">
        {/* Category & Countdown */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black ${catMeta.badge}`}
          >
            <span>{catMeta.emoji}</span>
            <span>{catMeta.shortName}</span>
          </span>

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1 font-display text-xl font-black tabular-nums ${
              isUrgent
                ? 'animate-pulse border-rose-400 bg-rose-500/25 text-rose-200'
                : 'border-amber-400/40 bg-amber-400/15 text-amber-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{session.secondsLeft}s</span>
          </div>
        </div>

        {/* Turn banner */}
        <div
          className={`rounded-2xl border px-4 py-2.5 text-center text-xs font-extrabold ${
            isMyTurn
              ? 'border-blue-400/50 bg-blue-500/20 text-blue-100'
              : 'border-white/10 bg-white/5 text-slate-300'
          }`}
        >
          {isMyTurn
            ? '¡ES TU TURNO! Tocá tu respuesta para saber si acertaste (+20 pts)'
            : `Turno de ${activePlayer?.icon ?? ''} ${activePlayer?.name ?? '...'}`}
        </div>

        {/* Question box */}
        <div className="rounded-2xl border border-white/15 bg-[#0F1832] p-4">
          <p className="font-display text-lg leading-snug font-black text-white">
            {question.question}
          </p>
        </div>

        {/* 4 Options: Interactive for active player (or fallback if offline), read-only preview for others */}
        <div className="grid grid-cols-1 gap-2.5">
          {question.options.map((opt, idx) => {
            const style = BUTTON_STYLES[idx]
            if (canAnswer) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    socket.emit('preguntados:answer', {
                      optionIndex: idx,
                      playerId: player.id,
                    })
                  }
                  className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left shadow-lg transition active:scale-95 ${style.bg}`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-xl font-black ${style.badge}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="font-display text-base leading-snug font-black text-white">
                    {opt}
                  </span>
                </button>
              )
            }

            return (
              <div
                key={idx}
                className="flex w-full items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 opacity-80"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 font-display text-lg font-black text-slate-200">
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="font-display text-sm leading-snug font-bold text-slate-200">
                  {opt}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 2: INSTANT REVEAL VERDICT (CORRECT OR INCORRECT)
  // =========================================================================
  const correctText = `${OPTION_LETTERS[question.correctIndex]}. ${question.options[question.correctIndex]}`

  return (
    <div className="space-y-4">
      <div
        className={`rounded-3xl border-2 p-6 text-center ${
          session.wasCorrect
            ? 'border-emerald-400 bg-emerald-500/20'
            : 'border-rose-400 bg-rose-500/20'
        }`}
      >
        {session.wasCorrect ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-300" />
            <h2 className="mt-2 font-display text-3xl font-black text-white">
              ¡CORRECTA!
            </h2>
            <div className="mt-1 font-display text-3xl font-black text-amber-300">
              +{session.pointsEarned} pts
            </div>
            <p className="mt-1 text-xs font-bold text-emerald-100">
              {activePlayer?.icon} {activePlayer?.name} acertó {catMeta.emoji} {catMeta.shortName}
            </p>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-300" />
            <h2 className="mt-2 font-display text-3xl font-black text-white">
              {timedOut ? '¡SIN TIEMPO!' : '¡INCORRECTA!'}
            </h2>
            {session.chosenOptionIndex !== null && (
              <p className="mt-1 text-xs font-bold text-rose-200">
                Elegida: {OPTION_LETTERS[session.chosenOptionIndex]}.{' '}
                {question.options[session.chosenOptionIndex]}
              </p>
            )}
            <div className="mt-3 rounded-2xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2.5">
              <div className="text-[11px] font-extrabold tracking-wider text-emerald-300 uppercase">
                Respuesta correcta
              </div>
              <div className="mt-0.5 font-display text-base font-black text-white">
                {correctText}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p className="text-xs leading-relaxed text-amber-100">{question.fact}</p>
      </div>

      {canAnswer ? (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'next' })}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 py-4 font-display text-lg font-black text-slate-950 shadow-xl active:scale-95"
          >
            <ArrowRight className="h-5 w-5" />
            <span>Otra pregunta (al azar)</span>
          </button>

          <button
            type="button"
            onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'hub' })}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-400/45 bg-amber-400/15 py-3.5 font-display text-base font-black text-amber-200 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Volver a la Ruleta</span>
          </button>
        </div>
      ) : (
        <p className="text-center text-xs text-slate-400">
          Esperando la siguiente jugada en la TV...
        </p>
      )}
    </div>
  )
}
