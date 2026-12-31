import {
  AlertTriangle,
  Award,
  Check,
  Eye,
  Play,
  RefreshCw,
  RotateCcw,
  X,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import type { Player, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'

interface MandoCienControllerProps {
  state: TournamentState
  player: Player
}

export function MandoCienController({ state, player }: MandoCienControllerProps) {
  const socket = getSocket()
  const session = state.session?.cien
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  if (!session) return null

  const isConductor = session.conductorId === player.id
  const isChallenger = session.challengerIds.includes(player.id)
  const conductor = state.players.find((p) => p.id === session.conductorId)
  const buzzerWinner = session.buzzerWinnerId
    ? state.players.find((p) => p.id === session.buzzerWinnerId)
    : null

  const pot = session.round
    ? session.revealedIndices.reduce(
        (sum, idx) => sum + (session.round?.answers[idx]?.points ?? 0),
        0
      )
    : 0

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({
          id: p.id,
          name: `${p.icon} ${p.name}`,
          color: '#F5C451',
        }))

  // --- PHASE 1: SELECT QUESTION (4 OPTIONS + VER OTRAS 4) ---
  if (session.phase === 'select') {
    if (isConductor) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-400/40 bg-amber-400/15 p-4">
            <div className="text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              Sos el Conductor de esta ronda
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-white">
              Elegí una pregunta para jugar
            </h2>
          </div>

          <div className="space-y-2.5">
            {session.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => socket.emit('cien:select-round', { roundId: opt.id })}
                className="w-full cursor-pointer rounded-2xl border border-white/15 bg-[#0F1832] p-4 text-left transition active:scale-[0.98]"
              >
                <div className="text-[11px] font-bold text-amber-300 uppercase">
                  {opt.category}
                </div>
                <div className="mt-1 font-display text-lg font-extrabold leading-snug text-white">
                  {opt.question}
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => socket.emit('cien:reroll-options')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-400/10 py-3.5 font-display text-base font-extrabold text-amber-200 active:scale-[0.98]"
          >
            <RefreshCw className="h-5 w-5" />
            <span>Ver otras 4 preguntas</span>
          </button>
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-5xl">{conductor?.icon ?? '🎤'}</div>
        <h2 className="mt-3 font-display text-2xl font-black text-white">
          100 Argentinos Dicen
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Esperando que <strong>{conductor?.name ?? 'el conductor'}</strong> elija la pregunta de esta ronda...
        </p>
        <button
          type="button"
          onClick={() => socket.emit('cien:set-conductor', { playerId: player.id })}
          className="mt-5 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300"
        >
          Tomar rol de Conductor
        </button>
      </div>
    )
  }

  // --- PHASE 2: CARA A CARA PULSADOR ---
  if (session.phase === 'buzzer') {
    if (isChallenger) {
      const iWon = session.buzzerWinnerId === player.id
      const someoneWon = Boolean(session.buzzerWinnerId)

      return (
        <div className="flex flex-col items-center space-y-5 text-center">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
            ¡Cara a Cara!
          </div>

          <h2 className="font-display text-xl font-black leading-snug text-white">
            “{session.round?.question}”
          </h2>

          {!someoneWon ? (
            <button
              type="button"
              onPointerDown={() => socket.emit('cien:buzz', { playerId: player.id })}
              className="flex h-60 w-60 cursor-pointer flex-col items-center justify-center rounded-full border-8 border-rose-300 bg-gradient-to-b from-rose-500 to-rose-700 font-display text-4xl font-black text-white shadow-[0_0_55px_rgba(244,63,94,0.65)] transition active:scale-92"
            >
              <Zap className="mb-1 h-12 w-12 fill-current" />
              <span>¡YO SÉ!</span>
            </button>
          ) : iWon ? (
            <div className="w-full rounded-3xl border-2 border-emerald-400 bg-emerald-500/20 p-6">
              <div className="text-5xl">⚡</div>
              <div className="mt-2 font-display text-3xl font-black text-emerald-200">
                ¡TOCASTE PRIMERO!
              </div>
              <p className="mt-1 text-sm text-white">¡Decí tu respuesta en voz alta!</p>
            </div>
          ) : (
            <div className="w-full rounded-3xl border border-white/15 bg-white/5 p-6">
              <div className="text-4xl">{buzzerWinner?.icon}</div>
              <div className="mt-2 font-display text-2xl font-black text-slate-200">
                {buzzerWinner?.name} fue más rápido
              </div>
            </div>
          )}
        </div>
      )
    }

    if (isConductor) {
      return (
        <div className="space-y-4">
          <div className="party-card-gold rounded-3xl p-5 text-center">
            <div className="text-xs font-extrabold text-amber-300 uppercase">
              Cara a Cara en curso
            </div>
            <h2 className="mt-1 font-display text-xl font-black text-white">
              “{session.round?.question}”
            </h2>
            {buzzerWinner ? (
              <div className="mt-4 rounded-2xl bg-emerald-500/20 p-4 font-display text-2xl font-black text-emerald-200">
                {buzzerWinner.icon} ¡{buzzerWinner.name} tocó primero!
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-300">
                Esperando que toquen el pulsador rojo...
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => socket.emit('cien:go-to-board')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-amber-400 py-4 font-display text-xl font-black text-slate-950 active:scale-[0.98]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Ir al Tablero de Respuestas</span>
          </button>

          {buzzerWinner && (
            <button
              type="button"
              onClick={() => socket.emit('cien:reset-buzzer')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Repetir pulsador</span>
            </button>
          )}
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-4xl">⚡</div>
        <h2 className="mt-2 font-display text-2xl font-black text-white">Cara a Cara en la TV</h2>
        <p className="mt-2 text-sm text-slate-300">
          {buzzerWinner
            ? `${buzzerWinner.icon} ${buzzerWinner.name} tocó primero el pulsador.`
            : 'Los dos participantes están listos en el pulsador.'}
        </p>
      </div>
    )
  }

  // --- PHASE 3: BOARD (SECRET CONDUCTOR CONTROLS vs VIEWER) ---
  if (isConductor && session.round) {
    return (
      <div className="space-y-4 pb-6">
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3.5">
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-300 uppercase">
            <span>Mando del Conductor (Secreto)</span>
            <span>Pozo: {pot} pts</span>
          </div>
          <div className="mt-1 font-display text-base font-bold text-white">
            {session.round.question}
          </div>
        </div>

        {/* Secret Answers List — Tap to Reveal on TV */}
        <div className="space-y-2">
          {session.round.answers.map((ans, idx) => {
            const opened =
              session.revealedIndices.includes(idx) || session.postRevealIndices.includes(idx)
            return (
              <button
                key={idx}
                type="button"
                disabled={opened}
                onClick={() => socket.emit('cien:reveal', { index: idx })}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.98] ${
                  opened
                    ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-[#0F1832] text-white'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400 font-display text-base font-black text-slate-950">
                    {idx + 1}
                  </span>
                  <span className="font-display text-base font-bold leading-tight">
                    {ans.text}
                  </span>
                </div>
                <span className="shrink-0 font-display text-xl font-black text-amber-300">
                  {opened ? '✓' : ans.points}
                </span>
              </button>
            )
          })}
        </div>

        {/* Big Strike & Steal Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => socket.emit('cien:strike')}
            disabled={session.strikes >= 3}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-rose-600 py-4 font-display text-lg font-black text-white shadow-lg active:scale-95 disabled:opacity-40"
          >
            <X className="h-6 w-6 stroke-[3]" />
            <span>ERROR ({session.strikes}/3)</span>
          </button>

          <button
            type="button"
            onClick={() => socket.emit('cien:activate-steal')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border py-4 font-display text-sm font-black active:scale-95 ${
              session.stealActive
                ? 'border-rose-300 bg-rose-500/30 text-rose-100'
                : 'border-amber-400/40 bg-amber-400/15 text-amber-200'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
            <span>Robo de Puntos</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => socket.emit('cien:reveal-all')}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-slate-200"
        >
          <Eye className="h-4 w-4" />
          <span>Mostrar todas en la TV</span>
        </button>

        {/* Assign Pot */}
        <div className="party-card-gold rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300 uppercase">
            <Award className="h-4 w-4" />
            <span>Asignar pozo ({pot} pts) al ganador</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {recipients.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => setSelectedWinnerId(rec.id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                  selectedWinnerId === rec.id
                    ? 'border-amber-300 bg-amber-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: rec.color }} />
                <span>{rec.name}</span>
                {selectedWinnerId === rec.id && <Check className="h-3.5 w-3.5 text-amber-300" />}
              </button>
            ))}
          </div>

          {session.phase !== 'awarded' ? (
            <button
              type="button"
              disabled={pot <= 0 || !selectedWinnerId}
              onClick={() =>
                socket.emit('cien:award', { targetId: selectedWinnerId, returnToHub: true })
              }
              className="mt-3 w-full cursor-pointer rounded-xl bg-amber-400 py-3.5 font-display text-base font-black text-slate-950 disabled:opacity-40"
            >
              Asignar {pot} pts y volver a Ruleta
            </button>
          ) : (
            <button
              type="button"
              onClick={() => socket.emit('cien:next-round')}
              className="mt-3 w-full cursor-pointer rounded-xl bg-emerald-400 py-3.5 font-display text-base font-black text-slate-950"
            >
              Nueva pregunta →
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="party-card rounded-3xl p-6 text-center">
      <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
        100 Argentinos Dicen
      </div>
      <h2 className="mt-2 font-display text-xl font-black text-white">
        “{session.round?.question}”
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3">
          <div className="text-[11px] font-bold text-amber-200 uppercase">Pozo</div>
          <div className="font-display text-3xl font-black text-amber-300">{pot}</div>
        </div>
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3">
          <div className="text-[11px] font-bold text-rose-200 uppercase">Strikes</div>
          <div className="font-display text-3xl font-black text-rose-300">
            {session.strikes} / 3
          </div>
        </div>
      </div>
      {session.stealActive && (
        <div className="mt-4 rounded-xl bg-rose-500/20 px-3 py-2 text-sm font-extrabold text-rose-200">
          ¡FASE DE ROBO DE PUNTOS!
        </div>
      )}
      <p className="mt-4 text-sm text-slate-400">
        Mirá el tablero en la TV y gritá tu respuesta.
      </p>
    </div>
  )
}
