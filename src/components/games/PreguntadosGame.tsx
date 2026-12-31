import {
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import {
  PREGUNTADOS_CATEGORIES,
  PREGUNTADOS_QUESTIONS,
  type PreguntadosCategory,
} from '../../data/preguntados'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { getActiveTurnPlayer, getPlayerTeam } from '../../utils/storage'

interface PreguntadosGameProps {
  state: TournamentState
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

const OPTION_STYLES = [
  {
    badge: 'bg-amber-400 text-slate-950',
    border: 'border-amber-400/45 bg-amber-500/10 hover:border-amber-300 hover:bg-amber-500/20',
  },
  {
    badge: 'bg-emerald-400 text-slate-950',
    border: 'border-emerald-400/45 bg-emerald-500/10 hover:border-emerald-300 hover:bg-emerald-500/20',
  },
  {
    badge: 'bg-cyan-400 text-slate-950',
    border: 'border-cyan-400/45 bg-cyan-500/10 hover:border-cyan-300 hover:bg-cyan-500/20',
  },
  {
    badge: 'bg-pink-400 text-slate-950',
    border: 'border-pink-400/45 bg-pink-500/10 hover:border-pink-300 hover:bg-pink-500/20',
  },
] as const

export function PreguntadosGame({ state }: PreguntadosGameProps) {
  const socket = getSocket()
  const session = state.session?.preguntados

  if (!session || !session.question) return null

  const question = session.question
  const activePlayer =
    state.players.find((p) => p.id === session.activePlayerId) ??
    getActiveTurnPlayer(state.mode, state.teams, state.players, state.currentTurnIndex)
  const activeTeam =
    state.mode === 'teams' && activePlayer
      ? getPlayerTeam(activePlayer.id, state.teams)
      : undefined

  const usedIds = state.usedIds.preguntados || []
  const usedCategories = state.usedPreguntadosCategories || []
  const usedCatSet = new Set(usedCategories)

  const getCategoryMeta = (cat: PreguntadosCategory | null) =>
    PREGUNTADOS_CATEGORIES.find((c) => c.id === cat) ?? PREGUNTADOS_CATEGORIES[0]

  const catMeta = getCategoryMeta(session.selectedCategory)
  const isReveal = session.phase === 'reveal'
  const isUrgent = !isReveal && session.secondsLeft <= 5
  const timedOut = isReveal && session.chosenOptionIndex === null

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-10">
      <div className="party-card-gold rounded-3xl p-5 sm:p-7">
        {/* Top bar: Drawn Category + Active Player + Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/40 bg-blue-500/20 text-blue-300">
              <Brain className="h-7 w-7" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold tracking-widest text-blue-300 uppercase">
                Preguntados · Categoría sorteada al azar ({usedIds.length}/
                {PREGUNTADOS_QUESTIONS.length})
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-black ${catMeta.badge}`}
                >
                  <span className="text-lg">{catMeta.emoji}</span>
                  <span>{catMeta.id}</span>
                </span>
                {activePlayer && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm font-extrabold text-white">
                    <span>{activePlayer.icon}</span>
                    <span>Turno de {activePlayer.name}</span>
                    {activeTeam && (
                      <span
                        className="ml-1 inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: activeTeam.color }}
                      />
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!isReveal && (
              <>
                <div className="hidden items-center gap-1 sm:flex">
                  {([15, 20, 30] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => socket.emit('preguntados:set-duration', { duration: sec })}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                        session.duration === sec
                          ? 'border-blue-400 bg-blue-500/25 text-white'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
                <div
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-2 font-display text-2xl font-black tabular-nums transition ${
                    isUrgent
                      ? 'animate-pulse border-rose-400 bg-rose-500/25 text-rose-200'
                      : 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                  }`}
                >
                  <Clock className="h-5 w-5" />
                  <span>{session.secondsLeft}s</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 4-category non-repeating cycle strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold tracking-wider text-slate-400 uppercase">
            Vuelta sin repetir:
          </span>
          {PREGUNTADOS_CATEGORIES.map((cat) => {
            const isCurrent = cat.id === session.selectedCategory
            const alreadyUsed = usedCatSet.has(cat.id)
            return (
              <span
                key={cat.id}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold transition ${
                  isCurrent
                    ? `${cat.badge} ring-2 ring-white/40`
                    : alreadyUsed
                      ? 'border-white/10 bg-white/[0.03] text-slate-500 line-through'
                      : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.shortName}</span>
                {isCurrent ? (
                  <span className="ml-0.5 text-[10px] uppercase">· Actual</span>
                ) : alreadyUsed ? (
                  <Check className="h-3 w-3" />
                ) : null}
              </span>
            )
          })}
        </div>

        {/* INSTANT VERDICT BANNER ON REVEAL */}
        {isReveal && (
          <div
            className={`mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 px-6 py-4 ${
              session.wasCorrect
                ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_35px_rgba(16,232,154,0.25)]'
                : 'border-rose-400 bg-rose-500/20 shadow-[0_0_35px_rgba(244,63,94,0.25)]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              {session.wasCorrect ? (
                <CheckCircle2 className="h-11 w-11 shrink-0 text-emerald-300" />
              ) : (
                <XCircle className="h-11 w-11 shrink-0 text-rose-300" />
              )}
              <div>
                <div className="font-display text-2xl font-black text-white sm:text-3xl">
                  {session.wasCorrect
                    ? '¡RESPUESTA CORRECTA!'
                    : timedOut
                      ? '¡SE TERMINÓ EL TIEMPO!'
                      : '¡RESPUESTA INCORRECTA!'}
                </div>
                <div className="text-sm font-bold text-slate-200">
                  {session.wasCorrect
                    ? activeTeam
                      ? `Sumó +${session.pointsEarned} pts para ${activeTeam.name} (${activePlayer?.icon} ${activePlayer?.name})`
                      : `Sumó +${session.pointsEarned} pts para ${activePlayer?.icon} ${activePlayer?.name}`
                    : `La respuesta correcta era ${OPTION_LETTERS[question.correctIndex]}: ${question.options[question.correctIndex]}`}
                </div>
              </div>
            </div>

            {session.wasCorrect && (
              <div className="rounded-2xl bg-emerald-400 px-4 py-2 font-display text-2xl font-black text-slate-950">
                +{session.pointsEarned} pts
              </div>
            )}
          </div>
        )}

        {/* Question text */}
        <div className="mt-5 rounded-3xl border border-white/15 bg-[#0A1128]/90 px-6 py-7 text-center shadow-inner sm:px-10">
          <h2 className="font-display text-2xl leading-tight font-black text-white sm:text-4xl">
            {question.question}
          </h2>
        </div>

        {/* 4 Clickable Options (Instant feedback when clicked on TV or Phone!) */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {question.options.map((opt, idx) => {
            const style = OPTION_STYLES[idx]
            const isCorrectOpt = idx === question.correctIndex
            const isChosenOpt = idx === session.chosenOptionIndex

            let cardClass: string = style.border
            let badgeClass: string = style.badge

            if (isReveal) {
              if (isCorrectOpt) {
                cardClass =
                  'border-emerald-400 bg-emerald-500/25 shadow-[0_0_30px_rgba(16,232,154,0.25)]'
                badgeClass = 'bg-emerald-400 text-slate-950'
              } else if (isChosenOpt) {
                cardClass =
                  'border-rose-400 bg-rose-500/25 shadow-[0_0_25px_rgba(244,63,94,0.25)]'
                badgeClass = 'bg-rose-500 text-white'
              } else {
                cardClass = 'border-white/10 bg-white/[0.03] opacity-45'
                badgeClass = 'bg-white/10 text-slate-300'
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isReveal}
                onClick={() =>
                  socket.emit('preguntados:answer', {
                    optionIndex: idx,
                    fromTv: true,
                  })
                }
                className={`flex items-center gap-4 rounded-2xl border-2 p-5 text-left transition ${
                  isReveal ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                } ${cardClass}`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-2xl font-black ${badgeClass}`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="min-w-0 flex-1 font-display text-xl font-black text-white sm:text-2xl">
                  {opt}
                </span>
                {isReveal && isCorrectOpt && (
                  <span className="shrink-0 rounded-full bg-emerald-400 px-3 py-1 text-xs font-black text-slate-950 uppercase">
                    ✓ Correcta
                  </span>
                )}
                {isReveal && isChosenOpt && !isCorrectOpt && (
                  <span className="shrink-0 rounded-full bg-rose-500 px-3 py-1 text-xs font-black text-white uppercase">
                    ✗ Elegida
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Footer: Waiting hint during question OR Fun Fact + Next Buttons on reveal */}
        {!isReveal ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm text-slate-300">
            <span>
              Tocá una respuesta acá en la TV o desde el celular de{' '}
              <strong className="text-white">
                {activePlayer?.icon} {activePlayer?.name}
              </strong>{' '}
              para saber al instante si es correcta.
            </span>
            <button
              type="button"
              onClick={() => socket.emit('preguntados:reveal')}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-extrabold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              Ver respuesta
            </button>
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <p className="text-sm leading-relaxed text-amber-100 sm:text-base">
                {question.fact}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'next' })}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 px-7 py-4 font-display text-xl font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-95"
              >
                <ArrowRight className="h-6 w-6" />
                <span>Otra pregunta (categoría al azar)</span>
              </button>

              <button
                type="button"
                onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'hub' })}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-400/45 bg-amber-400/15 px-6 py-4 font-display text-lg font-black text-amber-200 transition hover:bg-amber-400/25 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Volver a la Ruleta</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
