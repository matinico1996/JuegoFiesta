import {
  Award,
  Check,
  CheckCircle2,
  Drama,
  Flame,
  Pause,
  Play,
  SkipForward,
  Smartphone,
  Timer,
} from 'lucide-react'
import { useState } from 'react'
import { MIMICA_CARDS } from '../../data/mimica'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'

interface MimicaGameProps {
  state: TournamentState
}

export function MimicaGame({ state }: MimicaGameProps) {
  const socket = getSocket()
  const session = state.session?.mimica

  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  if (!session) return null

  const actor = state.players.find((p) => p.id === session.actorId)
  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({
          id: p.id,
          name: `${p.icon} ${p.name}`,
          color: '#FF5C8A',
        }))

  const earnedPoints = session.guessedCards.length * 10
  const canPass = !session.limitPasses || session.passesUsed < 2
  const isTimeUrgent = session.secondsLeft <= 10 && session.secondsLeft > 0

  // --- PHASE 1: ACTOR CHOOSES CARD ON PHONE ---
  if (session.phase === 'select') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="party-card rounded-3xl border-rose-400/35 p-7 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-400/15 px-4 py-1 text-xs font-extrabold tracking-widest text-rose-300 uppercase">
            Dígalo con Mímica · Tarjeta Secreta
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-rose-300/60 bg-rose-400/15 text-6xl shadow-xl">
              {actor?.icon ?? '🎭'}
            </div>
            <h1 className="mt-4 font-display text-3xl font-black text-white sm:text-5xl">
              {actor?.name ?? 'El actor'} está eligiendo su tarjeta
            </h1>
            <p className="mt-2 flex items-center gap-2 text-base text-rose-200 sm:text-lg">
              <Smartphone className="h-5 w-5" />
              <span>La consigna solo aparecerá en su celular — en la TV se verá la categoría y el reloj</span>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase">¿Quién actúa?</span>
            {state.players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => socket.emit('mimica:set-actor', { playerId: p.id })}
                className={`cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  p.id === session.actorId
                    ? 'border-rose-300 bg-rose-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.icon} {p.name}
              </button>
            ))}
          </div>

          <div className="mt-7 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => socket.emit('mimica:select-card', { random: true })}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-400/10 px-5 py-2.5 text-sm font-bold text-rose-200 hover:bg-rose-400/20"
            >
              <Drama className="h-4 w-4" />
              <span>Respaldo TV: sortear tarjeta aleatoria y empezar</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // --- PHASE 2 & 3: ACTING (TV ONLY SHOWS CATEGORY + CLOCK) & SUMMARY ---
  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
      {/* Mode & Settings Header */}
      <div className="party-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-rose-400/40 bg-rose-400/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-rose-300 uppercase">
            Dígalo con Mímica
          </span>
          {actor && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-bold text-white">
              Actúa: {actor.icon} {actor.name}
            </span>
          )}
          <span className="text-xs text-slate-400">
            ({state.usedIds.mimica.length}/{MIMICA_CARDS.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-[#080E1E] p-1">
            <button
              type="button"
              onClick={() => socket.emit('mimica:config', { playMode: 'single' })}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                session.playMode === 'single'
                  ? 'bg-rose-400 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              1 tarjeta
            </button>
            <button
              type="button"
              onClick={() => socket.emit('mimica:config', { playMode: 'blitz' })}
              className={`flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                session.playMode === 'blitz'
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
            onClick={() =>
              socket.emit('mimica:config', { limitPasses: !session.limitPasses })
            }
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              session.limitPasses
                ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            {session.limitPasses ? 'Límite: 2 pases' : 'Pases libres'}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Left: Giant Clock & Points */}
        <div className="party-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
                <Timer className="h-4 w-4 text-rose-300" />
                <span>Tiempo</span>
              </div>
              <div className="flex gap-1.5">
                {([60, 90] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => socket.emit('mimica:config', { duration: sec })}
                    className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                      session.duration === sec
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
                session.secondsLeft === 0
                  ? 'text-rose-400'
                  : isTimeUrgent
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {String(Math.floor(session.secondsLeft / 60)).padStart(2, '0')}:
              {String(session.secondsLeft % 60).padStart(2, '0')}
            </div>

            {session.phase === 'acting' && (
              <button
                type="button"
                onClick={() => socket.emit('mimica:toggle-timer')}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 font-display text-lg font-black transition ${
                  session.timerRunning
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-rose-400 text-slate-950 hover:brightness-110'
                }`}
              >
                {session.timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                <span>{session.timerRunning ? 'Pausar reloj' : 'Reanudar reloj'}</span>
              </button>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-3 text-center">
              <div className="text-xs font-bold text-emerald-200/80 uppercase">Acumulado</div>
              <div className="mt-0.5 font-display text-3xl font-black text-emerald-300">
                +{earnedPoints}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
              <div className="text-xs font-bold text-slate-400 uppercase">Pases</div>
              <div className="mt-0.5 font-display text-3xl font-black text-white">
                {session.passesUsed}
                {session.limitPasses ? <span className="text-lg text-slate-400"> / 2</span> : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Category Display (NO secret leak!) OR Round Summary */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {session.phase === 'acting' ? (
            <div className="party-card flex flex-1 flex-col justify-between rounded-3xl p-6 text-center">
              <div className="my-auto py-6">
                <div className="text-sm font-extrabold tracking-widest text-rose-300 uppercase">
                  Categoría en juego
                </div>
                <div className="mt-3 font-display text-4xl font-black text-white sm:text-5xl">
                  {session.currentCard?.category ?? 'Mímica'}
                </div>
                <div className="mt-5 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-300">
                  <Smartphone className="h-4 w-4 text-rose-300" />
                  <span>
                    La tarjeta secreta solo está visible en el celular de {actor?.icon}{' '}
                    {actor?.name}
                  </span>
                </div>
              </div>

              {/* TV Backup Controls */}
              <div className="border-t border-white/10 pt-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => socket.emit('mimica:guessed')}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-4 font-display text-lg font-black text-slate-950 transition hover:brightness-110 sm:col-span-2"
                  >
                    <CheckCircle2 className="h-6 w-6" />
                    <span>¡Adivinado! (+10 pts)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => socket.emit('mimica:pass')}
                    disabled={!canPass}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-4 font-display text-base font-bold text-slate-200 hover:bg-white/10 disabled:opacity-35"
                  >
                    <SkipForward className="h-5 w-5" />
                    <span>{canPass ? 'Pasar' : 'Sin pases'}</span>
                  </button>
                </div>

                {session.playMode === 'blitz' && session.guessedCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => socket.emit('mimica:end-turn')}
                    className="mt-3 w-full cursor-pointer rounded-xl border border-amber-400/30 bg-amber-400/10 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-400/20"
                  >
                    Terminar turno y sumar +{earnedPoints} pts
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="party-card-gold flex flex-1 flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <Award className="h-6 w-6 text-amber-300" />
                  <h2 className="font-display text-2xl font-black text-white">
                    Resumen del turno: +{earnedPoints} pts
                  </h2>
                </div>

                {session.guessedCards.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {session.guessedCards.map((c) => (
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
                    ¡Se terminó el tiempo sin adivinar!
                    {session.currentCard && (
                      <span className="mt-1 block font-bold text-rose-200">
                        La tarjeta era: {session.currentCard.prompt}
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
                {!session.awarded ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        socket.emit('mimica:award', {
                          targetId: selectedWinnerId,
                          returnToHub: true,
                        })
                      }
                      className="flex-1 cursor-pointer rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 px-5 py-3.5 font-display text-lg font-black text-slate-950"
                    >
                      {earnedPoints > 0
                        ? `Sumar +${earnedPoints} pts y volver a Ruleta`
                        : 'Pasar turno y volver a Ruleta'}
                    </button>
                    {earnedPoints > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          socket.emit('mimica:award', {
                            targetId: selectedWinnerId,
                            returnToHub: false,
                          })
                        }
                        className="cursor-pointer rounded-2xl border border-rose-400/40 bg-rose-400/15 px-5 py-3.5 text-sm font-bold text-rose-200"
                      >
                        Sumar y seguir acá
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => socket.emit('mimica:next-round')}
                    className="w-full cursor-pointer rounded-2xl bg-rose-400 px-5 py-3.5 font-display text-lg font-black text-slate-950"
                  >
                    ¡Listo! Otro turno de Mímica →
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
