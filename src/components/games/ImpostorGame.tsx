import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Crosshair,
  Eye,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Users,
  VenetianMask,
  Vote,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { IMPOSTOR_CATEGORIES, IMPOSTOR_WORDS } from '../../data/impostor'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'

interface ImpostorGameProps {
  state: TournamentState
}

export function ImpostorGame({ state }: ImpostorGameProps) {
  const socket = getSocket()
  const session = state.session?.impostor

  // Manage 1.5s drumroll tension state during reveal phase
  const [inDrumroll, setInDrumroll] = useState(false)

  useEffect(() => {
    if (session?.phase !== 'reveal' || !session.revealDramaticUntil) {
      setInDrumroll(false)
      return
    }
    const remaining = session.revealDramaticUntil - Date.now()
    if (remaining <= 0) {
      setInDrumroll(false)
      return
    }
    setInDrumroll(true)
    const timer = window.setTimeout(() => setInDrumroll(false), remaining)
    return () => window.clearTimeout(timer)
  }, [session?.phase, session?.revealDramaticUntil])

  if (!session) return null

  const getPlayer = (id: string) => state.players.find((p) => p.id === id)

  // =========================================================================
  // PHASE 1: CONFIGURACIÓN RÁPIDA (TV)
  // =========================================================================
  if (session.phase === 'config') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <div className="party-card rounded-3xl border-red-500/40 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-3xl shadow-lg shadow-red-600/35">
                🕵️
              </div>
              <div>
                <span className="text-xs font-extrabold tracking-widest text-red-400 uppercase">
                  Configuración Rápida · {state.usedIds.impostor.length}/{IMPOSTOR_WORDS.length} palabras usadas
                </span>
                <h1 className="font-display text-3xl font-black text-white sm:text-4xl">
                  El Impostor
                </h1>
              </div>
            </div>
          </div>

          <p className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            <strong>Palabras similares:</strong> los inocentes reciben una palabra (ej.{' '}
            <em>Computadora</em>) y los impostores reciben otra parecida (ej. <em>Teclado</em>).
            ¡Digan palabras sueltas asociadas para descubrir quién tiene la palabra distinta!
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {/* Impostor Count */}
            <div className="rounded-2xl border border-white/10 bg-[#0A1124]/80 p-5">
              <div className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                Cantidad de Impostores
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {([2, 1] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => socket.emit('impostor:config', { impostorCount: cnt })}
                    className={`cursor-pointer rounded-xl border py-3.5 font-display text-lg font-black transition ${
                      session.impostorCount === cnt
                        ? 'border-red-400 bg-red-600 text-white shadow-lg shadow-red-600/30'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {cnt === 2 ? '2 Impostores' : '1 Impostor'}
                    {cnt === 2 && (
                      <span className="block text-[10px] font-bold opacity-85">
                        Ideal para 11
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Blind Impostor Switch + Category Hint */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0A1124]/80 p-5">
              <div>
                <div className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                  Modo de los Impostores
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  En <strong>Modo Encubierto</strong>, nadie sabe si es impostor: todos solo ven su palabra.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={session.blindImpostorMode}
                onClick={() =>
                  socket.emit('impostor:config', {
                    blindImpostorMode: !session.blindImpostorMode,
                  })
                }
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 font-display text-sm font-extrabold transition ${
                  session.blindImpostorMode
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-red-400/45 bg-red-500/15 text-red-200'
                }`}
              >
                <span>
                  {session.blindImpostorMode
                    ? 'Encubierto: NO saben que son impostor'
                    : 'Avisado: ven "¡SOS IMPOSTOR!" + palabra'}
                </span>
                <span
                  className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                    session.blindImpostorMode
                      ? 'justify-end bg-emerald-400'
                      : 'justify-start bg-red-400'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full bg-slate-950 shadow" />
                </span>
              </button>
            </div>
          </div>

          {/* Category Picker */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#0A1124]/80 p-5">
            <div className="text-xs font-extrabold tracking-wider text-slate-400 uppercase">
              Categoría de la palabra secreta
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['Aleatoria', ...IMPOSTOR_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => socket.emit('impostor:config', { selectedCategory: cat })}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-sm font-bold transition ${
                    session.selectedCategory === cat
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {cat === 'Aleatoria' ? '🎲 Aleatoria (todas)' : cat}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => socket.emit('impostor:deal-roles')}
            className="mt-6 flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-red-500 via-red-600 to-rose-600 py-5 font-display text-2xl font-black text-white shadow-xl shadow-red-600/30 transition hover:scale-[1.01] hover:brightness-110 active:scale-[0.99]"
          >
            <VenetianMask className="h-7 w-7" />
            <span>Repartir Roles Secretos</span>
          </button>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 2: ROLES SECRETOS EN LOS CELULARES
  // =========================================================================
  if (session.phase === 'roles') {
    const confirmedCount = session.confirmedRolePlayerIds.length
    const linkedCount = state.players.filter((p) => p.claimed).length
    const allLinkedConfirmed =
      linkedCount > 0 &&
      state.players
        .filter((p) => p.claimed)
        .every((p) => session.confirmedRolePlayerIds.includes(p.id))

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="party-card rounded-3xl border-red-500/40 p-6 text-center sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/15 px-4 py-1 text-xs font-extrabold tracking-widest text-red-300 uppercase">
            <Smartphone className="h-4 w-4" />
            <span>Fase de Roles Secretos · {session.impostorCount} {session.impostorCount === 1 ? 'Impostor' : 'Impostores'}</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-black text-white sm:text-5xl">
            ¡Miren sus celulares en secreto!
          </h1>
          <p className="mt-2 text-base text-slate-300 sm:text-lg">
            Mantengan presionado el botón en su pantalla para ver su rol y toquen{' '}
            <strong className="text-emerald-300">“¡Listo, ya lo vi!”</strong>
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-1.5 font-display text-lg font-black text-amber-300">
            <CheckCircle2 className="h-5 w-5" />
            <span>
              {confirmedCount} / {state.players.length} confirmados
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {state.players.map((p) => {
              const confirmed = session.confirmedRolePlayerIds.includes(p.id)
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    confirmed
                      ? 'border-emerald-400/60 bg-emerald-500/15 shadow-md shadow-emerald-500/10'
                      : 'border-white/10 bg-[#0A1124]/80'
                  }`}
                >
                  <span className="text-3xl">{p.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base font-extrabold text-white">
                      {p.name}
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        confirmed ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {confirmed ? '✓ ¡Listo!' : 'Viendo rol...'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => socket.emit('impostor:start-clues')}
              className={`flex cursor-pointer items-center gap-2 rounded-2xl px-8 py-4 font-display text-xl font-black transition hover:brightness-110 ${
                allLinkedConfirmed
                  ? 'bg-emerald-400 text-slate-950 shadow-xl shadow-emerald-400/25'
                  : 'bg-amber-400 text-slate-950 shadow-lg'
              }`}
            >
              <span>Comenzar Ronda de Pistas</span>
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 3: RONDA DE PISTAS (ORDEN ALEATORIO EN TV)
  // =========================================================================
  if (session.phase === 'clues') {
    const loopComplete = session.clueIndex >= session.turnOrder.length
    const currentSpeakerId = !loopComplete ? session.turnOrder[session.clueIndex] : null
    const currentSpeaker = currentSpeakerId ? getPlayer(currentSpeakerId) : null

    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="party-card rounded-3xl border-red-500/35 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full border border-red-400/40 bg-red-500/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-red-300 uppercase">
              El Impostor · Vuelta de Pistas #{session.clueRoundNumber}
            </span>
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-200">
              Categoría: {session.secretWord?.category}
            </span>
          </div>

          {!loopComplete && currentSpeaker ? (
            <div className="my-6 flex flex-col items-center text-center">
              <div className="text-sm font-extrabold tracking-widest text-amber-300 uppercase">
                Turno {session.clueIndex + 1} de {session.turnOrder.length} · Decí UNA sola palabra
              </div>

              <div className="mt-4 flex flex-col items-center rounded-3xl border-2 border-amber-300/70 bg-gradient-to-b from-amber-400/15 to-[#0C152E] px-10 py-8 shadow-[0_0_50px_rgba(245,196,81,0.2)]">
                <span className="text-7xl">{currentSpeaker.icon}</span>
                <h1 className="mt-3 font-display text-5xl font-black text-white sm:text-6xl">
                  {currentSpeaker.name}
                </h1>
                <p className="mt-2 text-lg font-semibold text-amber-200">
                  Decí tu pista de 1 palabra en voz alta
                </p>
              </div>

              <button
                type="button"
                onClick={() => socket.emit('impostor:next-clue')}
                className="mt-6 flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-10 py-4 font-display text-2xl font-black text-slate-950 shadow-xl transition hover:scale-[1.02]"
              >
                <span>
                  {session.clueIndex + 1 < session.turnOrder.length
                    ? 'Siguiente jugador'
                    : 'Terminar vuelta'}
                </span>
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>
          ) : (
            <div className="my-8 text-center">
              <div className="text-6xl">🗣️</div>
              <h1 className="mt-3 font-display text-4xl font-black text-white">
                ¡Vuelta #{session.clueRoundNumber} completada!
              </h1>
              <p className="mt-2 text-lg text-slate-300">
                ¿Quieren dar otra vuelta de pistas o ya pasamos a debatir y votar?
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={() => socket.emit('impostor:another-clue-round')}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-400/45 bg-amber-400/15 px-7 py-4 font-display text-xl font-black text-amber-200 transition hover:bg-amber-400/25"
                >
                  <RefreshCw className="h-5 w-5" />
                  <span>Hacer otra vuelta de pistas</span>
                </button>
                <button
                  type="button"
                  onClick={() => socket.emit('impostor:start-debate')}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 px-8 py-4 font-display text-xl font-black text-white shadow-xl shadow-red-600/30 transition hover:brightness-110"
                >
                  <MessageSquare className="h-5 w-5" />
                  <span>Pasar a Debate y Votación</span>
                </button>
              </div>
            </div>
          )}

          {/* Randomized Turn Order Strip */}
          <div className="mt-4 border-t border-white/10 pt-5">
            <div className="mb-3 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Orden sorteado de pistas
            </div>
            <div className="flex flex-wrap gap-2">
              {session.turnOrder.map((pid, idx) => {
                const p = getPlayer(pid)
                if (!p) return null
                const isDone = idx < session.clueIndex
                const isCurrent = idx === session.clueIndex
                return (
                  <div
                    key={pid}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-bold transition ${
                      isCurrent
                        ? 'scale-105 border-amber-300 bg-amber-400/20 text-white shadow-md'
                        : isDone
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300 opacity-75'
                          : 'border-white/10 bg-white/[0.04] text-slate-300'
                    }`}
                  >
                    <span className="text-xs opacity-60">{idx + 1}.</span>
                    <span>{p.icon}</span>
                    <span>{p.name}</span>
                    {isDone && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 4A: DEBATE TIMER
  // =========================================================================
  if (session.phase === 'debate') {
    const isUrgent = session.debateSecondsLeft <= 10 && session.debateSecondsLeft > 0

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="party-card-gold rounded-3xl p-7 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-400/45 bg-red-500/15 px-4 py-1 text-xs font-extrabold tracking-widest text-red-200 uppercase">
            <MessageSquare className="h-4 w-4" />
            <span>Tiempo de Debate · ¿Quién está mintiendo?</span>
          </div>

          <div className="mt-4 flex justify-center gap-2">
            {([60, 90] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => socket.emit('impostor:debate-config', { duration: sec })}
                className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-extrabold transition ${
                  session.debateDuration === sec
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {sec} segundos
              </button>
            ))}
          </div>

          <div
            className={`my-6 font-display text-8xl font-black tabular-nums ${
              session.debateSecondsLeft === 0
                ? 'text-red-400'
                : isUrgent
                  ? 'text-amber-300'
                  : 'text-white'
            }`}
          >
            {String(Math.floor(session.debateSecondsLeft / 60)).padStart(2, '0')}:
            {String(session.debateSecondsLeft % 60).padStart(2, '0')}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => socket.emit('impostor:toggle-debate-timer')}
              className="flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-6 py-4 font-display text-lg font-bold text-white hover:bg-white/15"
            >
              {session.debateTimerRunning ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5" />
              )}
              <span>{session.debateTimerRunning ? 'Pausar' : 'Reanudar'}</span>
            </button>

            <button
              type="button"
              onClick={() => socket.emit('impostor:open-voting')}
              className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 px-9 py-4 font-display text-2xl font-black text-white shadow-xl shadow-red-600/30 transition hover:scale-[1.02]"
            >
              <Vote className="h-6 w-6" />
              <span>¡Abrir Votación Secreta!</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 4B: VOTACIÓN SECRETA EN CELULARES
  // =========================================================================
  if (session.phase === 'voting') {
    const alivePlayers = session.alivePlayerIds
      .map((id) => getPlayer(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
    const votesCastCount = Object.keys(session.votes).length

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="party-card rounded-3xl border-red-500/45 p-6 text-center sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-400/50 bg-red-500/20 px-4 py-1 text-xs font-extrabold tracking-widest text-red-200 uppercase">
            <Vote className="h-4 w-4" />
            <span>Votación Secreta Abierta</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-black text-white sm:text-5xl">
            ¡Voten al sospechoso en su celular!
          </h1>

          <div className="mt-4 inline-flex items-center gap-2.5 rounded-2xl border border-amber-400/40 bg-[#070C1A] px-6 py-2.5 font-display text-2xl font-black text-amber-300">
            <Users className="h-6 w-6" />
            <span>
              {votesCastCount} / {alivePlayers.length} votos recibidos
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {alivePlayers.map((p) => {
              const voted = Boolean(session.votes[p.id])
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    voted
                      ? 'border-emerald-400/60 bg-emerald-500/15 shadow-md shadow-emerald-500/10'
                      : 'border-white/10 bg-[#0A1124]/80'
                  }`}
                >
                  <span className="text-3xl">{p.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base font-extrabold text-white">
                      {p.name}
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        voted ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {voted ? '✓ Ya votó' : 'Votando...'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => socket.emit('impostor:close-voting')}
            className="mt-7 inline-flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-red-500 via-red-600 to-rose-600 px-10 py-4 font-display text-2xl font-black text-white shadow-xl shadow-red-600/30 transition hover:scale-[1.02]"
          >
            <Eye className="h-6 w-6" />
            <span>Cerrar votación y revelar</span>
          </button>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 5A: REVELACIÓN DRAMÁTICA + REGLA "ÚLTIMA BALA"
  // =========================================================================
  if (session.phase === 'reveal' && session.lastVoteOutcome) {
    const outcome = session.lastVoteOutcome
    const eliminated = outcome.eliminatedPlayerId ? getPlayer(outcome.eliminatedPlayerId) : null
    const allImpostorsCaught =
      !session.lastBulletWinnerId &&
      session.impostorIds.length > 0 &&
      session.impostorIds.every((id) => session.caughtImpostorIds.includes(id))

    if (inDrumroll) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <div className="party-card rounded-3xl border-red-500/50 p-12">
            <div className="animate-bounce text-7xl">🥁</div>
            <h1 className="mt-5 font-display text-4xl font-black text-white sm:text-5xl">
              Contando los votos...
            </h1>
            <p className="mt-2 text-lg text-red-300">¡Tensión máxima en la mesa!</p>
          </div>
        </div>
      )
    }

    const sortedTally = Object.entries(outcome.tally)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])

    const votePairs = Object.entries(outcome.votesByVoter)

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="space-y-5">
          {/* Main Elimination / Tie Card */}
          {outcome.isTie || !eliminated ? (
            <div className="party-card-gold rounded-3xl p-8 text-center">
              <div className="text-6xl">⚖️</div>
              <h1 className="mt-3 font-display text-4xl font-black text-white">
                ¡EMPATE EN LA VOTACIÓN!
              </h1>
              <p className="mt-2 text-lg text-slate-300">
                Nadie fue eliminado esta vez. ¿Hacemos desempate o cerramos la ronda?
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => socket.emit('impostor:continue-next-round', { mode: 'voting' })}
                  className="cursor-pointer rounded-2xl bg-red-600 px-6 py-3.5 font-display text-lg font-black text-white"
                >
                  Repetir votación (Desempate)
                </button>
                <button
                  type="button"
                  onClick={() => socket.emit('impostor:continue-next-round', { mode: 'clues' })}
                  className="cursor-pointer rounded-2xl border border-amber-400/40 bg-amber-400/15 px-6 py-3.5 font-display text-lg font-bold text-amber-200"
                >
                  Otra vuelta de pistas
                </button>
                <button
                  type="button"
                  onClick={() => socket.emit('impostor:finish-round')}
                  className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-slate-200"
                >
                  Revelar a todos y cerrar ronda
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-3xl border-2 p-7 text-center sm:p-9 ${
                outcome.eliminatedWasImpostor
                  ? 'border-red-400 bg-gradient-to-b from-red-600/25 to-[#0D152C] shadow-[0_0_60px_rgba(239,68,68,0.28)]'
                  : 'border-cyan-400/50 bg-gradient-to-b from-cyan-500/15 to-[#0D152C]'
              }`}
            >
              <div className="text-7xl">{eliminated.icon}</div>
              <div className="mt-3 text-sm font-extrabold tracking-widest text-slate-300 uppercase">
                El más votado fue {eliminated.name}
              </div>
              <h1
                className={`mt-2 font-display text-4xl font-black sm:text-6xl ${
                  outcome.eliminatedWasImpostor ? 'text-red-400' : 'text-cyan-300'
                }`}
              >
                {outcome.eliminatedWasImpostor
                  ? `🕵️ ¡${eliminated.name} ERA IMPOSTOR!`
                  : `😱 ¡${eliminated.name} ERA INOCENTE!`}
              </h1>

              {/* Regla "Última bala" when an Impostor is caught */}
              {outcome.eliminatedWasImpostor && outcome.lastBulletPending ? (
                <div className="mx-auto mt-6 max-w-2xl rounded-3xl border-2 border-amber-300/70 bg-[#080E1E]/90 p-6">
                  <div className="flex items-center justify-center gap-2 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                    <Crosshair className="h-4 w-4" />
                    <span>Regla Especial · Última Bala</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-black text-white">
                    ¿{eliminated.name} adivinó la palabra secreta en voz alta?
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Si dice la palabra exacta ahora mismo, ¡roba los 30 puntos de victoria!
                  </p>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        socket.emit('impostor:resolve-last-bullet', { guessed: true })
                      }
                      className="cursor-pointer rounded-2xl bg-red-600 px-5 py-4 font-display text-lg font-black text-white shadow-lg transition hover:bg-red-500"
                    >
                      Sí, la adivinó (+30 pts Impostor)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        socket.emit('impostor:resolve-last-bullet', { guessed: false })
                      }
                      className="cursor-pointer rounded-2xl bg-emerald-400 px-5 py-4 font-display text-lg font-black text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      No la adivinó (Atrapado)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {outcome.lastBulletGuessed === true && (
                    <div className="mx-auto max-w-xl rounded-2xl border border-red-400/50 bg-red-500/20 px-5 py-3 font-display text-xl font-black text-red-200">
                      🎯 ¡{eliminated.name} acertó la Última Bala y robó la victoria!
                    </div>
                  )}

                  <div className="flex flex-wrap justify-center gap-3">
                    {allImpostorsCaught || outcome.lastBulletGuessed === true ? (
                      <button
                        type="button"
                        onClick={() => socket.emit('impostor:finish-round')}
                        className="flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-9 py-4 font-display text-2xl font-black text-slate-950 shadow-xl"
                      >
                        <Award className="h-6 w-6" />
                        <span>Ver revelación final y puntajes</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            socket.emit('impostor:continue-next-round', { mode: 'clues' })
                          }
                          className="flex cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-7 py-4 font-display text-xl font-black text-slate-950 shadow-lg"
                        >
                          <RefreshCw className="h-5 w-5" />
                          <span>Seguir otra ronda</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => socket.emit('impostor:finish-round')}
                          className="flex cursor-pointer items-center gap-2 rounded-2xl border border-red-400/50 bg-red-500/15 px-7 py-4 font-display text-xl font-black text-red-200 hover:bg-red-500/25"
                        >
                          <Eye className="h-5 w-5" />
                          <span>Revelar a todos y cerrar ronda</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Vote Tally & Detail (Who Voted Whom) */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="party-card rounded-3xl p-5">
              <h3 className="font-display text-lg font-bold text-white">
                Recuento de votos
              </h3>
              {sortedTally.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">No se registraron votos.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {sortedTally.map(([pid, count]) => {
                    const p = getPlayer(pid)
                    if (!p) return null
                    return (
                      <div
                        key={pid}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0A1124] px-3.5 py-2"
                      >
                        <span className="flex items-center gap-2 font-bold text-white">
                          <span className="text-xl">{p.icon}</span>
                          <span>{p.name}</span>
                        </span>
                        <span className="rounded-lg bg-red-500/20 px-3 py-0.5 font-display text-lg font-black text-red-300">
                          {count} {count === 1 ? 'voto' : 'votos'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="party-card rounded-3xl p-5">
              <h3 className="font-display text-lg font-bold text-white">
                Quién votó a quién
              </h3>
              {votePairs.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">Sin votos en esta ronda.</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {votePairs.map(([voterId, targetId]) => {
                    const voter = getPlayer(voterId)
                    const target = getPlayer(targetId)
                    if (!voter || !target) return null
                    return (
                      <div
                        key={voterId}
                        className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200"
                      >
                        <span>
                          {voter.icon} {voter.name}
                        </span>
                        <span className="text-amber-400">→</span>
                        <span className="text-white">
                          {target.icon} {target.name}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // PHASE 5B: RESUMEN FINAL, REVELACIÓN TOTAL Y PUNTAJES INTEGRADOS
  // =========================================================================
  const impostors = session.impostorIds
    .map((id) => getPlayer(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  const scoreMap = new Map(session.scoreBreakdown.map((b) => [b.playerId, b]))

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Grand Secret Word + Impostors Reveal */}
      <div className="party-card-gold rounded-3xl p-6 text-center sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-1 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
          <Sparkles className="h-4 w-4" />
          <span>Fin de la Ronda · El Impostor</span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-400/45 bg-[#080E1E] p-5">
            <div className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
              Palabra de Inocentes ({session.secretWord?.category})
            </div>
            <div className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">
              {session.secretWord?.word}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-400/45 bg-[#080E1E] p-5">
            <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
              Palabra del Impostor
            </div>
            <div className="mt-2 font-display text-3xl font-black text-amber-200 sm:text-4xl">
              {session.secretWord?.impostorWord}
            </div>
          </div>

          <div className="rounded-2xl border border-red-400/45 bg-red-950/35 p-5">
            <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-widest text-red-300 uppercase">
              <ShieldAlert className="h-4 w-4" />
              <span>{impostors.length === 1 ? 'El Impostor era' : 'Los Impostores eran'}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {impostors.map((imp) => (
                <div
                  key={imp.id}
                  className="flex items-center gap-1.5 rounded-2xl border border-red-400/60 bg-red-600/25 px-3.5 py-1.5 font-display text-xl font-black text-white"
                >
                  <span>{imp.icon}</span>
                  <span>{imp.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Points Breakdown (Grouped by Team if Team Mode, or Individual) */}
      {state.mode === 'teams' ? (
        <div
          className={`mt-6 grid gap-4 ${
            state.teams.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {state.teams.map((team) => {
            const teamTotal = team.playerIds.reduce(
              (sum, pid) => sum + (scoreMap.get(pid)?.points ?? 0),
              0
            )
            return (
              <div key={team.id} className="party-card rounded-3xl p-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: team.color }}
                    />
                    <h2 className="font-display text-xl font-black text-white">
                      {team.name}
                    </h2>
                  </div>
                  <span className="font-display text-3xl font-black text-amber-300">
                    +{teamTotal} pts
                  </span>
                </div>

                <ul className="mt-3 space-y-2">
                  {team.playerIds.map((pid) => {
                    const p = getPlayer(pid)
                    const entry = scoreMap.get(pid)
                    if (!p || !entry) return null
                    return (
                      <li
                        key={pid}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#0A1124]/80 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                            <span>{p.icon}</span>
                            <span className="truncate">{p.name}</span>
                            {entry.role === 'impostor' && (
                              <span className="rounded bg-red-600/30 px-1.5 py-0.5 text-[10px] font-extrabold text-red-300 uppercase">
                                Impostor
                              </span>
                            )}
                          </div>
                          {entry.reasons.length > 0 && (
                            <div className="text-[11px] text-slate-400">
                              {entry.reasons.join(' · ')}
                            </div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 font-display text-lg font-black ${
                            entry.points > 0 ? 'text-emerald-300' : 'text-slate-500'
                          }`}
                        >
                          +{entry.points}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="party-card mt-6 rounded-3xl p-5">
          <h2 className="font-display text-xl font-bold text-white">
            Desglose de puntos de la ronda
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[...session.scoreBreakdown]
              .sort((a, b) => b.points - a.points)
              .map((entry) => {
                const p = getPlayer(entry.playerId)
                if (!p) return null
                return (
                  <div
                    key={entry.playerId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0A1124]/80 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        <span>{p.icon}</span>
                        <span className="truncate">{p.name}</span>
                        {entry.role === 'impostor' && (
                          <span className="rounded bg-red-600/30 px-1.5 py-0.5 text-[10px] font-extrabold text-red-300">
                            IMPOSTOR
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {entry.reasons.join(' · ') || 'Sin puntos'}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-display text-xl font-black ${
                        entry.points > 0 ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      +{entry.points}
                    </span>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* Apply Scores CTA */}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {!session.awarded ? (
          <>
            <button
              type="button"
              onClick={() => socket.emit('impostor:apply-scores', { returnToHub: true })}
              className="flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-8 py-4 font-display text-xl font-black text-slate-950 shadow-xl transition hover:brightness-110"
            >
              <Award className="h-6 w-6" />
              <span>Sumar puntos al marcador y volver a Ruleta</span>
            </button>
            <button
              type="button"
              onClick={() => socket.emit('impostor:apply-scores', { returnToHub: false })}
              className="cursor-pointer rounded-2xl border border-red-400/40 bg-red-500/15 px-6 py-4 font-display text-base font-bold text-red-200 hover:bg-red-500/25"
            >
              Sumar puntos y seguir jugando acá
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => socket.emit('impostor:new-round')}
            className="flex cursor-pointer items-center gap-2 rounded-2xl bg-red-600 px-8 py-4 font-display text-xl font-black text-white shadow-xl"
          >
            <RefreshCw className="h-5 w-5" />
            <span>¡Puntos sumados! Nueva ronda de El Impostor →</span>
          </button>
        )}
      </div>
    </div>
  )
}
