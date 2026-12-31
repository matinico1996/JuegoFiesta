import {
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Dices,
  Eye,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import {
  PREGUNTADOS_CATEGORIES,
  PREGUNTADOS_QUESTIONS,
  type PreguntadosCategory,
} from '../../data/preguntados'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { getActiveTurnPlayer } from '../../utils/storage'

interface PreguntadosGameProps {
  state: TournamentState
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

const OPTION_STYLES = [
  {
    badge: 'bg-amber-400 text-slate-950',
    border: 'border-amber-400/40 bg-amber-500/10',
  },
  {
    badge: 'bg-emerald-400 text-slate-950',
    border: 'border-emerald-400/40 bg-emerald-500/10',
  },
  {
    badge: 'bg-cyan-400 text-slate-950',
    border: 'border-cyan-400/40 bg-cyan-500/10',
  },
  {
    badge: 'bg-pink-400 text-slate-950',
    border: 'border-pink-400/40 bg-pink-500/10',
  },
] as const

export function PreguntadosGame({ state }: PreguntadosGameProps) {
  const socket = getSocket()
  const session = state.session?.preguntados

  if (!session) return null

  const activeTurnPlayer = getActiveTurnPlayer(
    state.mode,
    state.teams,
    state.players,
    state.currentTurnIndex
  )
  const usedIds = state.usedIds.preguntados || []
  const usedSet = new Set(usedIds)
  const usedCategories = state.usedPreguntadosCategories || []
  const usedCatSet = new Set(usedCategories)
  const remainingCategoriesCount = PREGUNTADOS_CATEGORIES.filter(
    (c) => !usedCatSet.has(c.id)
  ).length

  const getPlayer = (id: string) => state.players.find((p) => p.id === id)
  const getCategoryMeta = (cat: PreguntadosCategory | null) =>
    PREGUNTADOS_CATEGORIES.find((c) => c.id === cat) ?? PREGUNTADOS_CATEGORIES[0]

  // =========================================================================
  // PHASE 1: RANDOM NON-REPEATING CATEGORY DRAW
  // =========================================================================
  if (session.phase === 'category') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-10">
        <div className="party-card-gold rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/40 bg-blue-500/20 text-blue-300">
                <Brain className="h-8 w-8" />
              </div>
              <div>
                <div className="text-xs font-extrabold tracking-widest text-blue-300 uppercase">
                  Trivia en vivo · {usedIds.length}/{PREGUNTADOS_QUESTIONS.length} preguntas usadas
                </div>
                <h1 className="font-display text-3xl font-black text-white sm:text-4xl">
                  Preguntados
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                Tiempo:
              </span>
              {([15, 20, 30] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => socket.emit('preguntados:set-duration', { duration: sec })}
                  className={`cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-black transition ${
                    session.duration === sec
                      ? 'border-blue-400 bg-blue-500/25 text-white shadow-lg shadow-blue-500/15'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-base text-slate-300">
            La categoría sale <strong className="text-white">al azar y sin repetirse</strong> hasta
            que salgan las 4. Todos responden a la vez desde el celu:{' '}
            <strong className="text-emerald-300">+15 pts</strong> por acierto y{' '}
            <strong className="text-amber-300">⚡ +20 pts</strong> al más rápido.
            {activeTurnPlayer && (
              <>
                {' '}
                Turno de sortear:{' '}
                <strong className="text-white">
                  {activeTurnPlayer.icon} {activeTurnPlayer.name}
                </strong>{' '}
                (o desde la TV).
              </>
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-400/30 bg-blue-500/10 px-4 py-2.5 text-sm font-bold text-blue-100">
            <span>
              {remainingCategoriesCount > 0
                ? `Categorías pendientes en esta vuelta: ${remainingCategoriesCount} de 4 (sin repetir)`
                : '¡Ya salieron las 4 categorías! Al sortear arranca una vuelta nueva sin repetir la última.'}
            </span>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => socket.emit('preguntados:pick-category')}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-400 px-6 py-5 font-display text-2xl font-black text-slate-950 shadow-xl shadow-blue-500/25 transition hover:brightness-110 active:scale-[0.99]"
            >
              <Dices className="h-7 w-7" />
              <span>¡SORTEAR CATEGORÍA AL AZAR!</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PREGUNTADOS_CATEGORIES.map((cat) => {
              const totalInCat = PREGUNTADOS_QUESTIONS.filter((q) => q.category === cat.id).length
              const remaining = PREGUNTADOS_QUESTIONS.filter(
                (q) => q.category === cat.id && !usedSet.has(q.id)
              ).length
              const alreadyPlayed = usedCatSet.has(cat.id)

              return (
                <div
                  key={cat.id}
                  className={`flex items-center gap-4 rounded-3xl border p-5 transition ${
                    alreadyPlayed
                      ? 'border-white/5 bg-white/[0.02] opacity-45'
                      : 'border-white/20 bg-white/[0.05]'
                  }`}
                  style={
                    alreadyPlayed
                      ? undefined
                      : {
                          boxShadow: `inset 0 0 0 1px ${cat.color}30`,
                        }
                  }
                >
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl shadow-inner"
                    style={{
                      backgroundColor: `${cat.color}22`,
                      border: `1px solid ${cat.color}55`,
                    }}
                  >
                    {cat.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-2xl font-black text-white">{cat.id}</div>
                    <div className="mt-1 text-xs font-bold text-slate-400">
                      {remaining} de {totalInCat} preguntas disponibles
                    </div>
                  </div>
                  {alreadyPlayed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-extrabold text-slate-300">
                      <Check className="h-3.5 w-3.5" />
                      <span>Ya salió</span>
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-300">
                      <span>En sorteo</span>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 2: QUESTION ACTIVE (COUNTDOWN + LIVE ANSWERS FROM PHONES)
  // =========================================================================
  const question = session.question
  if (!question) return null
  const catMeta = getCategoryMeta(session.selectedCategory)
  const answeredIds = Object.keys(session.answersByPlayer)
  const onlineCount = state.players.filter((p) => p.online).length

  if (session.phase === 'question') {
    const isUrgent = session.secondsLeft <= 5

    return (
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-10">
        <div className="party-card rounded-3xl p-6 sm:p-8">
          {/* Header: Category + Timer + Progress */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-black ${catMeta.badge}`}
            >
              <span className="text-xl">{catMeta.emoji}</span>
              <span>{catMeta.id}</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-extrabold text-slate-200">
                Respuestas:{' '}
                <span className="text-emerald-300">
                  {answeredIds.length} / {Math.max(onlineCount, answeredIds.length, 1)}
                </span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-2xl border px-5 py-2 font-display text-3xl font-black tabular-nums transition ${
                  isUrgent
                    ? 'animate-pulse border-rose-400 bg-rose-500/25 text-rose-200'
                    : 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                }`}
              >
                <Clock className="h-6 w-6" />
                <span>{session.secondsLeft}s</span>
              </div>
            </div>
          </div>

          {/* Question text */}
          <div className="mt-6 rounded-3xl border border-white/15 bg-[#0A1128]/90 px-6 py-8 text-center shadow-inner sm:px-10">
            <h2 className="font-display text-2xl leading-tight font-black text-white sm:text-4xl">
              {question.question}
            </h2>
          </div>

          {/* 4 Options (Spoiler-free on TV while playing) */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              const style = OPTION_STYLES[idx]
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-4 rounded-2xl border p-5 ${style.border}`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-2xl font-black ${style.badge}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="font-display text-xl font-bold text-white sm:text-2xl">
                    {opt}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Live strip of the 11 players */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                Respondan desde el celular · Estado en vivo
              </span>
              <span className="text-xs font-bold text-amber-300">
                ⚡ +20 pts al más rápido · +15 pts por acertar
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {state.players.map((p) => {
                const answered = Boolean(session.answersByPlayer[p.id])
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
                      answered
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                        : 'border-white/10 bg-white/[0.02] text-slate-400'
                    }`}
                  >
                    <span className="text-xl">{p.icon}</span>
                    <span className="truncate">{p.name}</span>
                    {answered && <Check className="ml-auto h-4 w-4 shrink-0 text-emerald-300" />}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Host early reveal button */}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => socket.emit('preguntados:reveal')}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-400/20 px-6 py-3.5 font-display text-lg font-black text-amber-200 transition hover:bg-amber-400/30 active:scale-95"
            >
              <Eye className="h-5 w-5" />
              <span>Cerrar tiempo y revelar respuesta</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 3: REVEAL + FUN FACT + TEAM / INDIVIDUAL SCORE BREAKDOWN
  // =========================================================================
  const correctResults = session.results
    .filter((r) => r.correct)
    .sort((a, b) => b.points - a.points)

  const teamBreakdown =
    state.mode === 'teams'
      ? state.teams.map((team) => {
          const members = team.playerIds
            .map((pid) => {
              const res = session.results.find((r) => r.playerId === pid)
              const player = getPlayer(pid)
              if (!player || !res || res.points <= 0) return null
              return { player, res }
            })
            .filter(Boolean) as Array<{
            player: NonNullable<ReturnType<typeof getPlayer>>
            res: (typeof session.results)[number]
          }>
          const total = members.reduce((sum, m) => sum + m.res.points, 0)
          return { team, members, total }
        })
      : []

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-10">
      <div className="party-card-gold rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-black ${catMeta.badge}`}
          >
            <span className="text-xl">{catMeta.emoji}</span>
            <span>{catMeta.id}</span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 text-sm font-black text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {correctResults.length === 0
                ? 'Nadie acertó esta vez'
                : correctResults.length === 1
                  ? '1 jugador acertó'
                  : `${correctResults.length} jugadores acertaron`}
            </span>
          </div>
        </div>

        <h2 className="mt-4 font-display text-2xl font-black text-white sm:text-3xl">
          {question.question}
        </h2>

        {/* Options with correct highlighted & player picks */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {question.options.map((opt, idx) => {
            const isCorrect = idx === question.correctIndex
            const pickers = session.results
              .filter((r) => r.optionIndex === idx)
              .map((r) => ({ res: r, player: getPlayer(r.playerId) }))
              .filter((x) => Boolean(x.player))

            return (
              <div
                key={idx}
                className={`rounded-2xl border p-4 transition ${
                  isCorrect
                    ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_30px_rgba(16,232,154,0.2)]'
                    : 'border-white/10 bg-white/[0.03] opacity-65'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xl font-black ${
                      isCorrect ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="font-display text-lg font-black text-white sm:text-xl">
                    {opt}
                  </span>
                  {isCorrect && (
                    <span className="ml-auto rounded-full bg-emerald-400 px-3 py-0.5 text-xs font-black text-slate-950 uppercase">
                      Correcta
                    </span>
                  )}
                </div>

                {pickers.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {pickers.map(({ res, player }) => (
                      <span
                        key={res.playerId}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                          res.isFastest
                            ? 'bg-amber-400 text-slate-950'
                            : isCorrect
                              ? 'bg-emerald-400/25 text-emerald-100'
                              : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        <span>{player!.icon}</span>
                        <span>{player!.name}</span>
                        {res.isFastest && <Zap className="h-3.5 w-3.5 fill-current" />}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Fun fact */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <p className="text-sm leading-relaxed text-amber-100 sm:text-base">{question.fact}</p>
        </div>

        {/* Score breakdown */}
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold tracking-widest text-slate-400 uppercase">
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>Puntos ganados en esta pregunta</span>
          </div>

          {state.mode === 'teams' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {teamBreakdown.map(({ team, members, total }) => (
                <div
                  key={team.id}
                  className="rounded-2xl border border-white/15 bg-white/[0.04] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="font-display text-lg font-black text-white">
                        {team.name}
                      </span>
                    </div>
                    <span className="font-display text-2xl font-black text-emerald-300">
                      +{total} pts
                    </span>
                  </div>
                  {members.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {members.map(({ player, res }) => (
                        <span
                          key={player.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-100"
                        >
                          <span>{player.icon}</span>
                          <span>{player.name}</span>
                          <span className={res.isFastest ? 'text-amber-300' : 'text-emerald-300'}>
                            {res.isFastest ? '⚡+20' : '+15'}
                          </span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-500">Sin aciertos en esta ronda</div>
                  )}
                </div>
              ))}
            </div>
          ) : correctResults.length > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {correctResults.map((res) => {
                const player = getPlayer(res.playerId)
                if (!player) return null
                return (
                  <div
                    key={res.playerId}
                    className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 font-bold ${
                      res.isFastest
                        ? 'border-amber-400 bg-amber-400/20 text-amber-100'
                        : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                    }`}
                  >
                    <span className="text-2xl">{player.icon}</span>
                    <span className="font-display text-lg font-black text-white">
                      {player.name}
                    </span>
                    <span className="font-display text-lg font-black text-emerald-300">
                      {res.isFastest ? '⚡ +20 pts' : '+15 pts'}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-400">
              Nadie sumó puntos en esta pregunta. ¡A revancha en la siguiente!
            </div>
          )}
        </div>

        {/* Next actions */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'next' })}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 px-7 py-4 font-display text-xl font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-95"
          >
            <ArrowRight className="h-6 w-6" />
            <span>Sumar puntos y otra pregunta</span>
          </button>

          <button
            type="button"
            onClick={() => socket.emit('preguntados:apply-scores', { nextAction: 'hub' })}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-400/45 bg-amber-400/15 px-6 py-4 font-display text-lg font-black text-amber-200 transition hover:bg-amber-400/25 active:scale-95"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Sumar puntos y volver a Ruleta</span>
          </button>
        </div>
      </div>
    </div>
  )
}
