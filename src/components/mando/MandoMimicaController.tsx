import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  SkipForward,
} from 'lucide-react'
import type { Player, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'

interface MandoMimicaControllerProps {
  state: TournamentState
  player: Player
}

export function MandoMimicaController({ state, player }: MandoMimicaControllerProps) {
  const socket = getSocket()
  const session = state.session?.mimica

  if (!session) return null

  const isActor = session.actorId === player.id
  const actor = state.players.find((p) => p.id === session.actorId)
  const earnedPoints = session.guessedCards.length * 10
  const canPass = !session.limitPasses || session.passesUsed < 2

  // --- PHASE 1: ACTOR SELECTS MODE, TIMER & 1 OF 3 CARDS (OR RANDOM) ---
  if (session.phase === 'select') {
    if (isActor) {
      return (
        <div className="space-y-4 pb-6">
          <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 p-4">
            <div className="text-xs font-extrabold tracking-wider text-rose-300 uppercase">
              ¡Te toca actuar! (Secreto)
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-white">
              Elegí tu tarjeta de Mímica
            </h2>
          </div>

          {/* Mode & Duration Quick Toggles */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => socket.emit('mimica:config', { playMode: 'single' })}
              className={`cursor-pointer rounded-xl border py-2.5 text-xs font-extrabold ${
                session.playMode === 'single'
                  ? 'border-rose-300 bg-rose-400 text-slate-950'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              1 tarjeta por turno
            </button>
            <button
              type="button"
              onClick={() => socket.emit('mimica:config', { playMode: 'blitz' })}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-extrabold ${
                session.playMode === 'blitz'
                  ? 'border-rose-300 bg-rose-400 text-slate-950'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Modo ráfaga</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {([60, 90] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => socket.emit('mimica:config', { duration: sec })}
                className={`cursor-pointer rounded-xl border py-2 text-xs font-extrabold ${
                  session.duration === sec
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
              >
                Reloj: {sec} segundos
              </button>
            ))}
          </div>

          {/* 3 Card Options */}
          <div className="space-y-2.5">
            {session.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => socket.emit('mimica:select-card', { cardId: opt.id })}
                className="w-full cursor-pointer rounded-2xl border border-white/15 bg-[#0F1832] p-4 text-left active:scale-[0.98]"
              >
                <div className="text-[11px] font-bold text-rose-300 uppercase">
                  {opt.category}
                </div>
                <div className="mt-1 font-display text-xl font-black text-white">
                  {opt.prompt}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => socket.emit('mimica:select-card', { random: true })}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-rose-400 py-3.5 font-display text-base font-black text-slate-950"
            >
              <Shuffle className="h-4 w-4" />
              <span>¡Aleatorio!</span>
            </button>
            <button
              type="button"
              onClick={() => socket.emit('mimica:reroll-options')}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-3.5 text-sm font-bold text-slate-200"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Otras 3</span>
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-5xl">{actor?.icon ?? '🎭'}</div>
        <h2 className="mt-3 font-display text-2xl font-black text-white">Dígalo con Mímica</h2>
        <p className="mt-2 text-sm text-slate-300">
          <strong>{actor?.name ?? 'El actor'}</strong> está eligiendo su tarjeta secreta...
        </p>
      </div>
    )
  }

  // --- PHASE 2: ACTING (SECRET PROMPT ONLY ON ACTOR PHONE) ---
  if (session.phase === 'acting') {
    if (isActor) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0D152C] px-4 py-3">
            <div>
              <div className="text-[11px] font-bold text-emerald-300 uppercase">Puntos</div>
              <div className="font-display text-2xl font-black text-emerald-300">
                +{earnedPoints}
              </div>
            </div>

            <div
              className={`font-display text-4xl font-black tabular-nums ${
                session.secondsLeft <= 10 ? 'text-amber-300' : 'text-white'
              }`}
            >
              {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
              {String(session.secondsLeft % 60).padStart(2, '0')}
            </div>

            <button
              type="button"
              onClick={() => socket.emit('mimica:toggle-timer')}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white"
              aria-label={session.timerRunning ? 'Pausar' : 'Reanudar'}
            >
              {session.timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
          </div>

          {/* SECRET PROMPT — ONLY VISIBLE HERE */}
          <div className="rounded-3xl border-2 border-rose-400/70 bg-gradient-to-b from-rose-500/20 to-[#111A36] p-7 text-center shadow-2xl">
            <div className="text-xs font-extrabold tracking-widest text-rose-300 uppercase">
              {session.currentCard?.category}
            </div>
            <div className="mt-3 font-display text-3xl font-black leading-tight text-white">
              {session.currentCard?.prompt}
            </div>
          </div>

          {/* Giant ¡ADIVINADO! & PASAR Buttons */}
          <button
            type="button"
            onClick={() => socket.emit('mimica:guessed')}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 py-5 font-display text-2xl font-black text-slate-950 shadow-xl active:scale-95"
          >
            <CheckCircle2 className="h-7 w-7" />
            <span>¡ADIVINADO! (+10 pts)</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!canPass}
              onClick={() => socket.emit('mimica:pass')}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-4 font-display text-base font-extrabold text-slate-200 active:scale-95 disabled:opacity-35"
            >
              <SkipForward className="h-5 w-5" />
              <span>
                PASAR{session.limitPasses ? ` (${session.passesUsed}/2)` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => socket.emit('mimica:end-turn')}
              className="cursor-pointer rounded-2xl border border-amber-400/35 bg-amber-400/10 py-4 font-display text-sm font-extrabold text-amber-200"
            >
              Terminar turno
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-xs font-extrabold tracking-widest text-rose-300 uppercase">
          ¡Adiviná la Mímica!
        </div>
        <div className="mt-2 flex items-center justify-center gap-2 text-lg font-bold text-white">
          <span className="text-2xl">{actor?.icon}</span>
          <span>Actúa {actor?.name}</span>
        </div>

        <div className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3">
          <div className="text-[11px] font-bold text-rose-200 uppercase">Categoría</div>
          <div className="font-display text-2xl font-black text-white">
            {session.currentCard?.category}
          </div>
        </div>

        <div
          className={`my-4 font-display text-6xl font-black tabular-nums ${
            session.secondsLeft <= 10 ? 'text-amber-300' : 'text-white'
          }`}
        >
          {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
          {String(session.secondsLeft % 60).padStart(2, '0')}
        </div>

        <div className="text-sm font-bold text-emerald-300">
          Acumulado en este turno: +{earnedPoints} pts
        </div>
      </div>
    )
  }

  // --- PHASE 3: SUMMARY ---
  return (
    <div className="party-card-gold space-y-4 rounded-3xl p-6 text-center">
      <div className="text-5xl">🎭</div>
      <h2 className="font-display text-2xl font-black text-white">
        Turno terminado: +{earnedPoints} pts
      </h2>
      {session.guessedCards.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {session.guessedCards.map((c) => (
            <span
              key={c.id}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-200"
            >
              ✓ {c.prompt}
            </span>
          ))}
        </div>
      )}
      {isActor && !session.awarded ? (
        <button
          type="button"
          onClick={() => socket.emit('mimica:award', { returnToHub: true })}
          className="w-full cursor-pointer rounded-2xl bg-amber-400 py-4 font-display text-lg font-black text-slate-950"
        >
          Confirmar +{earnedPoints} pts y volver a Ruleta
        </button>
      ) : (
        <p className="text-sm text-slate-300">Mirá la TV para la siguiente ronda.</p>
      )}
    </div>
  )
}
