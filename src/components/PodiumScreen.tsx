import {
  Crown,
  Disc3,
  Medal,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useEffect } from 'react'
import type { Player, TournamentState } from '../types/game'
import { launchConfetti } from '../utils/confetti'
import { soundEngine } from '../utils/sound'

interface PodiumScreenProps {
  state: TournamentState
  onReplaySamePlayers: () => void
  onContinueCurrent: () => void
  onRequestFullReset: () => void
}

interface RankedEntry {
  id: string
  name: string
  icon?: string
  score: number
  color: string
  members?: Player[]
}

export function PodiumScreen({
  state,
  onReplaySamePlayers,
  onContinueCurrent,
  onRequestFullReset,
}: PodiumScreenProps) {
  useEffect(() => {
    soundEngine.playVictory()
    launchConfetti('grand')
    const secondBurst = window.setTimeout(() => launchConfetti('grand'), 1200)
    return () => window.clearTimeout(secondBurst)
  }, [])

  const ranked: RankedEntry[] =
    state.mode === 'teams'
      ? [...state.teams]
          .sort((a, b) => b.score - a.score)
          .map((t) => ({
            id: t.id,
            name: t.name,
            score: t.score,
            color: t.color,
            members: t.playerIds
              .map((pid) => state.players.find((p) => p.id === pid))
              .filter((p): p is Player => Boolean(p)),
          }))
      : [...state.players.filter((p) => !p.libreOnly)]
          .sort((a, b) => b.score - a.score)
          .map((p, idx) => ({
            id: p.id,
            name: p.name,
            icon: p.icon,
            score: p.score,
            color: idx === 0 ? '#F5C451' : idx === 1 ? '#CBD5E1' : '#FB923C',
          }))

  const activeParticipantsCount =
    state.mode === 'teams'
      ? state.teams.reduce((sum, t) => sum + t.playerIds.length, 0)
      : state.players.filter((p) => !p.libreOnly).length

  const champion = ranked[0]
  const podiumVisualOrder: Array<{ entry: RankedEntry; place: 1 | 2 | 3 }> = []
  if (ranked[1]) podiumVisualOrder.push({ entry: ranked[1], place: 2 })
  if (ranked[0]) podiumVisualOrder.push({ entry: ranked[0], place: 1 })
  if (ranked[2]) podiumVisualOrder.push({ entry: ranked[2], place: 3 })

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Celebration Hero */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-1.5 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
          <Sparkles className="h-4 w-4" />
          <span>
            Podio de Año Nuevo · {state.roundsPlayed}{' '}
            {state.roundsPlayed === 1 ? 'ronda jugada' : 'rondas jugadas'}
          </span>
        </div>

        <h1 className="mt-4 font-display text-4xl font-black text-white sm:text-6xl">
          {champion
            ? `¡Campeón: ${champion.icon ? `${champion.icon} ` : ''}${champion.name}!`
            : '¡Fin del Torneo!'}
        </h1>
        <p className="mt-2 text-lg text-slate-300">
          ¡Feliz Año Nuevo para los {activeParticipantsCount} participantes!
        </p>

        <button
          type="button"
          onClick={() => {
            soundEngine.playVictory()
            launchConfetti('grand')
          }}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-sm font-bold text-amber-200 transition hover:bg-amber-400/20"
        >
          <PartyPopper className="h-4 w-4" />
          <span>¡Tirar más confeti!</span>
        </button>
      </div>

      {/* Visual Podium */}
      <div
        className={`mx-auto mt-10 grid items-end gap-4 ${
          podiumVisualOrder.length <= 2 ? 'max-w-3xl sm:grid-cols-2' : 'sm:grid-cols-3'
        }`}
      >
        {podiumVisualOrder.map(({ entry, place }) => {
          const isFirst = place === 1
          const isSecond = place === 2
          const heightClass = isFirst
            ? 'sm:min-h-[300px]'
            : isSecond
              ? 'sm:min-h-[245px]'
              : 'sm:min-h-[215px]'

          const medalColor = isFirst
            ? 'text-amber-300 bg-amber-400/20 border-amber-300/60'
            : isSecond
              ? 'text-slate-200 bg-slate-300/15 border-slate-300/50'
              : 'text-orange-300 bg-orange-400/15 border-orange-400/50'

          return (
            <div
              key={entry.id}
              className={`flex flex-col justify-between rounded-3xl p-6 text-center ${heightClass} ${
                isFirst ? 'party-card-gold order-first sm:order-none' : 'party-card'
              }`}
            >
              <div>
                <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 ${medalColor} ${
                    isFirst ? 'animate-gentle-float' : ''
                  }`}
                >
                  {isFirst ? <Crown className="h-9 w-9" /> : <Medal className="h-8 w-8" />}
                </div>

                <div className="mt-3 text-xs font-extrabold tracking-widest text-slate-400 uppercase">
                  {place}° Puesto
                </div>

                <div className="mt-1 flex items-center justify-center gap-2">
                  {entry.icon ? (
                    <span className="text-3xl">{entry.icon}</span>
                  ) : (
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                  )}
                  <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
                    {entry.name}
                  </h2>
                </div>

                {entry.members && entry.members.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {entry.members.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-xs font-semibold text-slate-200"
                      >
                        {m.icon} {m.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="font-display text-4xl font-black tabular-nums text-amber-300 sm:text-5xl">
                  {entry.score}
                </div>
                <div className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Puntos totales
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Complete Final Standings Table */}
      <div className="party-card mt-8 rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-300" />
          <h2 className="font-display text-xl font-bold text-white">
            Tabla de posiciones final
          </h2>
        </div>

        <div className="mt-4 divide-y divide-white/8">
          {ranked.map((entry, idx) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/8 font-display text-base font-black text-amber-300">
                  #{idx + 1}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    {entry.icon ? (
                      <span className="text-xl">{entry.icon}</span>
                    ) : (
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                    )}
                    <span className="font-display text-lg font-bold text-white">
                      {entry.name}
                    </span>
                  </div>
                  {entry.members && entry.members.length > 0 && (
                    <div className="mt-0.5 text-xs text-slate-400">
                      {entry.members.map((m) => `${m.icon} ${m.name}`).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
              <div className="font-display text-2xl font-black tabular-nums text-amber-300">
                {entry.score} <span className="text-sm font-semibold text-slate-400">pts</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Post-tournament Actions (Rematch preserves linked phones & icons) */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={onReplaySamePlayers}
          className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-7 py-4 font-display text-xl font-black text-slate-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105"
        >
          <RotateCcw className="h-6 w-6" />
          <span>Volver a jugar / Revancha (sin re-escanear QR)</span>
        </button>

        <button
          type="button"
          onClick={onContinueCurrent}
          className="flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 font-display text-base font-bold text-slate-100 transition hover:bg-white/10"
        >
          <Disc3 className="h-5 w-5 text-amber-300" />
          <span>Seguir este torneo</span>
        </button>

        <button
          type="button"
          onClick={onRequestFullReset}
          className="cursor-pointer rounded-2xl border border-rose-400/35 bg-rose-500/10 px-6 py-4 text-sm font-bold text-rose-200 transition hover:bg-rose-500/20"
        >
          Reiniciar todo desde cero
        </button>
      </div>
    </div>
  )
}
