import { ArrowRight, Brain, CheckCircle2, Clock, Dices, Sparkles, XCircle, Zap } from 'lucide-react'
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

  if (!session) return null

  const activeTurnPlayer = getActiveTurnPlayer(
    state.mode,
    state.teams,
    state.players,
    state.currentTurnIndex
  )
  const isMyTurn = activeTurnPlayer?.id === player.id

  const getCategoryMeta = (cat: PreguntadosCategory | null) =>
    PREGUNTADOS_CATEGORIES.find((c) => c.id === cat) ?? PREGUNTADOS_CATEGORIES[0]

  const usedCategories = state.usedPreguntadosCategories || []
  const usedCatSet = new Set(usedCategories)
  const remainingCount = PREGUNTADOS_CATEGORIES.filter((c) => !usedCatSet.has(c.id)).length

  // =========================================================================
  // PHASE 1: RANDOM NON-REPEATING CATEGORY DRAW
  // =========================================================================
  if (session.phase === 'category') {
    if (isMyTurn) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-400/45 bg-blue-500/15 px-4 py-3 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest text-blue-300 uppercase">
              <Brain className="h-4 w-4" />
              <span>Preguntados · ¡Te toca sortear!</span>
            </div>
            <p className="mt-1 text-xs text-slate-200">
              {remainingCount > 0
                ? `Quedan ${remainingCount} de 4 categorías sin repetir en esta vuelta.`
                : '¡Salieron las 4! Al sortear arranca una vuelta nueva.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => socket.emit('preguntados:pick-category')}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-400 via-indigo-400 to-amber-300 py-5 font-display text-xl font-black text-slate-950 shadow-xl active:scale-95"
          >
            <Dices className="h-6 w-6" />
            <span>¡SORTEAR CATEGORÍA AL AZAR!</span>
          </button>

          <div className="grid grid-cols-1 gap-2">
            {PREGUNTADOS_CATEGORIES.map((cat) => {
              const alreadyPlayed = usedCatSet.has(cat.id)
              return (
                <div
                  key={cat.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                    alreadyPlayed
                      ? 'border-white/5 bg-white/[0.02] opacity-45'
                      : 'border-white/15 bg-[#0F1832]'
                  }`}
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
                    style={{
                      backgroundColor: `${cat.color}25`,
                      border: `1px solid ${cat.color}55`,
                    }}
                  >
                    {cat.emoji}
                  </span>
                  <span className="min-w-0 flex-1 font-display text-base font-black text-white">
                    {cat.id}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      alreadyPlayed
                        ? 'bg-white/10 text-slate-400'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {alreadyPlayed ? 'Ya salió ✓' : 'En sorteo'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    return (
      <div className="party-card space-y-4 rounded-3xl p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/40 bg-blue-500/20 text-blue-300">
          <Brain className="h-9 w-9" />
        </div>
        <div className="text-xs font-extrabold tracking-widest text-blue-300 uppercase">
          Preguntados
        </div>
        <h2 className="font-display text-2xl font-black text-white">
          ¡Preparate para responder!
        </h2>
        <p className="text-sm text-slate-300">
          {activeTurnPlayer ? (
            <>
              <strong>
                {activeTurnPlayer.icon} {activeTurnPlayer.name}
              </strong>{' '}
              (o la TV) está sorteando la categoría al azar sin repetir.
            </>
          ) : (
            'Sorteando categoría al azar en la TV...'
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5 pt-1">
          {PREGUNTADOS_CATEGORIES.map((cat) => {
            const alreadyPlayed = usedCatSet.has(cat.id)
            return (
              <span
                key={cat.id}
                className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                  alreadyPlayed
                    ? 'border-white/10 bg-white/5 text-slate-500 line-through'
                    : cat.badge
                }`}
              >
                {cat.emoji} {cat.shortName}
              </span>
            )
          })}
        </div>
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-200">
          ⚡ +20 pts al más rápido en acertar · +15 pts por respuesta correcta
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 2: QUESTION ACTIVE — ALL 11 PHONES ANSWER A / B / C / D
  // =========================================================================
  const question = session.question
  if (!question) return null
  const catMeta = getCategoryMeta(session.selectedCategory)
  const myAnswer = session.answersByPlayer[player.id]

  if (session.phase === 'question') {
    const isUrgent = session.secondsLeft <= 5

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

        {/* Question box */}
        <div className="rounded-2xl border border-white/15 bg-[#0F1832] p-4">
          <p className="font-display text-lg leading-snug font-black text-white">
            {question.question}
          </p>
        </div>

        {myAnswer ? (
          <div className="party-card-gold space-y-3 rounded-3xl p-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-300" />
            <div className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
              ¡Respuesta enviada!
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 font-display text-lg font-black text-white">
              {OPTION_LETTERS[myAnswer.optionIndex]}. {question.options[myAnswer.optionIndex]}
            </div>
            <p className="text-xs text-slate-300">
              Esperando que terminen los demás y se revele en la TV...
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {question.options.map((opt, idx) => {
              const style = BUTTON_STYLES[idx]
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
            })}
          </div>
        )}
      </div>
    )
  }

  // =========================================================================
  // PHASE 3: PERSONAL REVEAL FEEDBACK
  // =========================================================================
  const myResult = session.results.find((r) => r.playerId === player.id)
  const correctText = `${OPTION_LETTERS[question.correctIndex]}. ${question.options[question.correctIndex]}`

  return (
    <div className="space-y-4">
      <div
        className={`rounded-3xl border p-6 text-center ${
          myResult?.correct
            ? 'border-emerald-400/60 bg-emerald-500/15'
            : 'border-rose-400/45 bg-rose-500/15'
        }`}
      >
        {myResult?.correct ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300">
              {myResult.isFastest ? (
                <Zap className="h-10 w-10 fill-amber-300 text-amber-300" />
              ) : (
                <CheckCircle2 className="h-10 w-10" />
              )}
            </div>
            <h2 className="mt-3 font-display text-2xl font-black text-white">
              {myResult.isFastest ? '¡CORRECTO Y MÁS RÁPIDO!' : '¡RESPUESTA CORRECTA!'}
            </h2>
            <div className="mt-1 font-display text-4xl font-black text-amber-300">
              +{myResult.points} pts
            </div>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-300" />
            <h2 className="mt-3 font-display text-2xl font-black text-white">
              {myResult?.optionIndex === null ? '¡Se terminó el tiempo!' : '¡Casi! No era esa'}
            </h2>
            <div className="mt-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-100">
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

      {isMyTurn ? (
        <button
          type="button"
          onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'next' })}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 py-4 font-display text-lg font-black text-slate-950 shadow-xl active:scale-95"
        >
          <ArrowRight className="h-5 w-5" />
          <span>Sumar puntos y otra pregunta</span>
        </button>
      ) : (
        <p className="text-center text-xs text-slate-400">
          Mirá el resumen en la TV — enseguida seguimos.
        </p>
      )}
    </div>
  )
}
