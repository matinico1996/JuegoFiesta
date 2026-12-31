import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  ShieldAlert,
  VenetianMask,
  Vote,
} from 'lucide-react'
import { useState } from 'react'
import type { Player, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { getActiveTurnPlayer } from '../../utils/storage'

interface MandoImpostorControllerProps {
  state: TournamentState
  player: Player
}

export function MandoImpostorController({ state, player }: MandoImpostorControllerProps) {
  const socket = getSocket()
  const session = state.session?.impostor
  const [peeking, setPeeking] = useState(false)

  if (!session) return null

  const isImpostor = session.impostorIds.includes(player.id)
  const isAlive = session.alivePlayerIds.includes(player.id)
  const hasConfirmedRole = session.confirmedRolePlayerIds.includes(player.id)
  const activeTurnPlayer = getActiveTurnPlayer(
    state.mode,
    state.teams,
    state.players,
    state.currentTurnIndex
  )
  const isTurnOwner = activeTurnPlayer?.id === player.id

  const getPlayer = (id: string) => state.players.find((p) => p.id === id)

  const mySecretWord = isImpostor
    ? session.secretWord?.impostorWord
    : session.secretWord?.word
  const showImpostorAlert = isImpostor && !session.blindImpostorMode

  // Reusable anti-spy hold-to-reveal role card
  const renderSecretRoleCard = (compact = false) => (
    <button
      type="button"
      onPointerDown={() => setPeeking(true)}
      onPointerUp={() => setPeeking(false)}
      onPointerLeave={() => setPeeking(false)}
      onPointerCancel={() => setPeeking(false)}
      onBlur={() => setPeeking(false)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') setPeeking(true)
      }}
      onKeyUp={() => setPeeking(false)}
      className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 px-5 text-center transition select-none ${
        compact ? 'min-h-[115px] py-4' : 'min-h-[235px] py-7'
      } ${
        peeking
          ? showImpostorAlert
            ? 'border-red-400 bg-gradient-to-b from-red-600/35 to-[#160912] shadow-[0_0_45px_rgba(239,68,68,0.45)]'
            : 'border-emerald-400 bg-gradient-to-b from-emerald-500/20 to-[#0B162C] shadow-[0_0_40px_rgba(16,232,154,0.25)]'
          : 'border-dashed border-amber-400/50 bg-[#080E1E]'
      }`}
    >
      {peeking ? (
        showImpostorAlert ? (
          <>
            <span className={compact ? 'text-2xl' : 'text-4xl'}>🕵️</span>
            <span
              className={`mt-1.5 font-display font-black tracking-wide text-red-400 ${
                compact ? 'text-xl' : 'text-3xl'
              }`}
            >
              ¡SOS EL IMPOSTOR!
            </span>
            <span className="mt-2 text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
              Tu palabra parecida:
            </span>
            <span
              className={`mt-0.5 font-display font-black text-white ${
                compact ? 'text-2xl' : 'text-4xl'
              }`}
            >
              {mySecretWord}
            </span>
            {session.showCategoryHint && session.secretWord && (
              <span className="mt-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-xs font-extrabold text-amber-200">
                Categoría: {session.secretWord.category}
              </span>
            )}
            {!compact && (
              <span className="mt-2 text-xs font-semibold text-red-200">
                Los inocentes tienen una palabra similar. ¡Escuchá sus pistas y disimulá!
              </span>
            )}
          </>
        ) : (
          <>
            <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-0.5 text-xs font-extrabold text-emerald-300 uppercase">
              {session.blindImpostorMode ? 'Tu palabra secreta' : 'Inocente'}
              {session.showCategoryHint && session.secretWord
                ? ` · ${session.secretWord.category}`
                : ''}
            </span>
            <span
              className={`mt-3 font-display font-black text-white ${
                compact ? 'text-3xl' : 'text-5xl'
              }`}
            >
              {mySecretWord}
            </span>
            {!compact && (
              <span className="mt-2.5 text-xs font-semibold text-slate-300">
                Decí palabras sueltas asociadas sin regalarla, y prestá atención a quién suena distinto.
              </span>
            )}
          </>
        )
      ) : (
        <>
          <Eye className={`${compact ? 'h-6 w-6' : 'h-11 w-11'} text-amber-300`} />
          <span
            className={`mt-2.5 font-display font-black text-white ${
              compact ? 'text-base' : 'text-2xl'
            }`}
          >
            {compact
              ? 'Mantener presionado para recordar tu palabra'
              : 'Mantener presionado para ver tu palabra'}
          </span>
          <span className="mt-1 text-xs text-slate-400">
            Se oculta automáticamente al soltar para evitar espías
          </span>
        </>
      )}
    </button>
  )

  // --- PHASE 1: CONFIG ---
  if (session.phase === 'config') {
    return (
      <div className="space-y-4 text-center">
        <div className="party-card rounded-3xl border-red-500/40 p-6">
          <div className="text-6xl">🕵️</div>
          <h1 className="mt-3 font-display text-3xl font-black text-white">El Impostor</h1>
          <p className="mt-2 text-sm text-slate-300">
            Configuración actual: <strong>{session.impostorCount} {session.impostorCount === 1 ? 'Impostor' : 'Impostores'}</strong> · Categoría:{' '}
            <strong>{session.selectedCategory}</strong>
          </p>

          {isTurnOwner ? (
            <button
              type="button"
              onClick={() => socket.emit('impostor:deal-roles')}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 py-4 font-display text-xl font-black text-white shadow-xl active:scale-95"
            >
              <VenetianMask className="h-6 w-6" />
              <span>Repartir Roles Secretos</span>
            </button>
          ) : (
            <p className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold text-slate-300">
              Esperando que repartan los roles en la TV...
            </p>
          )}
        </div>
      </div>
    )
  }

  // --- PHASE 2: SECRET ROLES ---
  if (session.phase === 'roles') {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <span className="rounded-full border border-red-400/40 bg-red-500/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-red-300 uppercase">
            Tu tarjeta secreta
          </span>
        </div>

        {renderSecretRoleCard(false)}

        {!hasConfirmedRole ? (
          <button
            type="button"
            onClick={() => socket.emit('impostor:confirm-role', { playerId: player.id })}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-4 font-display text-xl font-black text-slate-950 shadow-xl active:scale-95"
          >
            <CheckCircle2 className="h-6 w-6" />
            <span>¡Listo, ya lo vi!</span>
          </button>
        ) : (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/15 py-4 font-display text-lg font-extrabold text-emerald-200">
            <Check className="h-5 w-5" />
            <span>Confirmado · Esperando al resto...</span>
          </div>
        )}
      </div>
    )
  }

  // --- PHASE 3: CLUES ---
  if (session.phase === 'clues') {
    const loopComplete = session.clueIndex >= session.turnOrder.length
    const currentSpeakerId = !loopComplete ? session.turnOrder[session.clueIndex] : null
    const currentSpeaker = currentSpeakerId ? getPlayer(currentSpeakerId) : null
    const isMyClueTurn = currentSpeakerId === player.id

    return (
      <div className="space-y-4">
        {isMyClueTurn ? (
          <div className="party-card-gold space-y-4 rounded-3xl p-6 text-center">
            <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
              ¡ES TU TURNO! · Vuelta #{session.clueRoundNumber}
            </div>
            <div className="text-5xl">{player.icon}</div>
            <h2 className="font-display text-3xl font-black text-white">
              Decí UNA sola palabra de pista
            </h2>
            <button
              type="button"
              onClick={() => socket.emit('impostor:next-clue')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-amber-400 py-4 font-display text-xl font-black text-slate-950 shadow-xl active:scale-95"
            >
              <span>Siguiente jugador</span>
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        ) : (
          <div className="party-card rounded-3xl p-6 text-center">
            <div className="text-xs font-extrabold tracking-widest text-red-300 uppercase">
              Ronda de Pistas #{session.clueRoundNumber}
            </div>
            {loopComplete ? (
              <h2 className="mt-3 font-display text-2xl font-black text-white">
                ¡Vuelta terminada! Mirá la TV para elegir si siguen o votan.
              </h2>
            ) : (
              <>
                <div className="mt-3 text-5xl">{currentSpeaker?.icon ?? '🗣️'}</div>
                <h2 className="mt-2 font-display text-2xl font-black text-white">
                  Habla {currentSpeaker?.name ?? '...'}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Escuchá bien su pista para detectar al impostor.
                </p>
              </>
            )}
          </div>
        )}

        {renderSecretRoleCard(true)}
      </div>
    )
  }

  // --- PHASE 4A: DEBATE ---
  if (session.phase === 'debate') {
    return (
      <div className="space-y-4">
        <div className="party-card-gold rounded-3xl p-6 text-center">
          <div className="text-xs font-extrabold tracking-widest text-red-300 uppercase">
            Debate Abierto
          </div>
          <div
            className={`my-3 font-display text-6xl font-black tabular-nums ${
              session.debateSecondsLeft <= 10 ? 'text-amber-300' : 'text-white'
            }`}
          >
            {String(Math.floor(session.debateSecondsLeft / 60)).padStart(2, '0')}:
            {String(session.debateSecondsLeft % 60).padStart(2, '0')}
          </div>
          <p className="text-sm text-slate-300">
            ¿Quién tiró la pista más sospechosa? Ya casi se abre la votación secreta.
          </p>
        </div>

        {renderSecretRoleCard(true)}
      </div>
    )
  }

  // --- PHASE 4B: SECRET VOTING ---
  if (session.phase === 'voting') {
    if (!isAlive) {
      return (
        <div className="party-card rounded-3xl p-6 text-center">
          <div className="text-5xl">👻</div>
          <h2 className="mt-3 font-display text-2xl font-black text-white">
            Fuiste eliminado
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Mirá la votación en vivo en la TV (no podés votar ni dar pistas).
          </p>
        </div>
      )
    }

    const myVote = session.votes[player.id]
    const candidates = session.alivePlayerIds
      .filter((id) => id !== player.id)
      .map((id) => getPlayer(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))

    return (
      <div className="space-y-4 pb-6">
        <div className="rounded-2xl border border-red-400/45 bg-red-500/15 p-4 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-widest text-red-200 uppercase">
            <Vote className="h-4 w-4" />
            <span>Votación Secreta</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-black text-white">
            {myVote ? '¡Voto secreto enviado!' : '¿Quién es el Impostor?'}
          </h2>
          {myVote && (
            <p className="mt-1 text-xs font-semibold text-emerald-300">
              Votaste a {getPlayer(myVote)?.icon} {getPlayer(myVote)?.name} (podés cambiarlo antes de cerrar)
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {candidates.map((cand) => {
            const selected = myVote === cand.id
            return (
              <button
                key={cand.id}
                type="button"
                onClick={() =>
                  socket.emit('impostor:cast-vote', {
                    voterId: player.id,
                    targetPlayerId: cand.id,
                  })
                }
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border p-4 text-center transition active:scale-95 ${
                  selected
                    ? 'border-red-400 bg-red-600/30 shadow-lg shadow-red-600/25'
                    : 'border-white/15 bg-[#0F1832]'
                }`}
              >
                <span className="text-4xl">{cand.icon}</span>
                <span className="mt-1.5 font-display text-lg font-black text-white">
                  {cand.name}
                </span>
                {selected && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-red-500 px-2.5 py-0.5 text-[10px] font-black text-white uppercase">
                    <Check className="h-3 w-3" />
                    <span>Votado</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // --- PHASE 5A: REVEAL ---
  if (session.phase === 'reveal') {
    const outcome = session.lastVoteOutcome
    const eliminated = outcome?.eliminatedPlayerId ? getPlayer(outcome.eliminatedPlayerId) : null
    return (
      <div className="party-card rounded-3xl border-red-500/40 p-7 text-center">
        <div className="text-6xl">
          {outcome?.isTie ? '⚖️' : outcome?.eliminatedWasImpostor ? '🕵️' : '😱'}
        </div>
        <h2 className="mt-3 font-display text-3xl font-black text-white">
          ¡Mirá la TV!
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {outcome?.isTie
            ? 'Hubo empate en la votación.'
            : eliminated
              ? `Se reveló la identidad de ${eliminated.icon} ${eliminated.name}.`
              : 'Recuento de votos en curso...'}
        </p>
      </div>
    )
  }

  // --- PHASE 5B: SUMMARY ---
  const myScore = session.scoreBreakdown.find((b) => b.playerId === player.id)

  return (
    <div className="party-card-gold space-y-4 rounded-3xl p-6 text-center">
      <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
        <ShieldAlert className="h-4 w-4" />
        <span>Fin de la ronda · El Impostor</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-emerald-400/35 bg-[#080E1E] p-3.5">
          <div className="text-[10px] font-bold text-emerald-300 uppercase">Inocentes</div>
          <div className="mt-1 font-display text-xl font-black text-white">
            {session.secretWord?.word}
          </div>
        </div>
        <div className="rounded-2xl border border-red-400/40 bg-red-950/35 p-3.5">
          <div className="text-[10px] font-bold text-red-300 uppercase">Impostor</div>
          <div className="mt-1 font-display text-xl font-black text-red-200">
            {session.secretWord?.impostorWord}
          </div>
        </div>
      </div>

      {myScore && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-xs font-bold text-slate-300 uppercase">
            Tu puntaje en esta ronda ({myScore.role === 'impostor' ? 'Impostor' : 'Inocente'})
          </div>
          <div className="mt-1 font-display text-4xl font-black text-emerald-300">
            +{myScore.points} pts
          </div>
          {myScore.reasons.length > 0 && (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {myScore.reasons.map((r, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-xs font-semibold text-slate-200"
                >
                  {r}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-slate-400">
        Sumando los puntos al marcador general en la TV...
      </p>
    </div>
  )
}
