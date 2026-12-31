import {
  Disc3,
  QrCode,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useState } from 'react'
import { GAMES_META, type TournamentState } from '../types/game'
import { getActiveTeamPlayer } from '../utils/storage'

interface TopBarProps {
  state: TournamentState
  onToggleMute: () => void
  onGoToHub: () => void
  onShowQr: () => void
  onFinishTournament: () => void
  onRequestReset: () => void
  onSelectTurnIndex: (index: number) => void
}

export function TopBar({
  state,
  onToggleMute,
  onGoToHub,
  onShowQr,
  onFinishTournament,
  onRequestReset,
  onSelectTurnIndex,
}: TopBarProps) {
  const [showAllIndividual, setShowAllIndividual] = useState(false)

  const individualPlayers = state.players.filter((p) => !p.libreOnly)

  const activeTeam =
    state.mode === 'teams'
      ? state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]
      : null

  const activeIndividual =
    state.mode === 'individual'
      ? individualPlayers[state.currentTurnIndex % Math.max(1, individualPlayers.length)]
      : null

  const activeTeamMember = activeTeam
    ? getActiveTeamPlayer(activeTeam, state.players)
    : null

  const sortedPlayers = [...individualPlayers].sort((a, b) => b.score - a.score)

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/20 bg-[#070C1A]/92 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5 lg:flex-nowrap">
        {/* Left: Brand & Active Turn */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToHub}
            className="group flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-1.5 py-1 text-left transition hover:bg-white/5"
            title="Volver a la Ruleta"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-md shadow-amber-400/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="hidden xl:block">
              <div className="font-display text-sm font-extrabold leading-tight text-white">
                Ruleta de Año Nuevo
              </div>
              <div className="text-[11px] font-medium text-amber-300/90">
                {state.activeGame
                  ? GAMES_META[state.activeGame].shortTitle
                  : `Ronda ${state.roundsPlayed + 1}`}
              </div>
            </div>
          </button>

          {/* Current Turn Indicator with Player Icon */}
          {state.screen !== 'podium' && (
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: activeTeam ? activeTeam.color : '#F5C451',
                  boxShadow: `0 0 10px ${activeTeam ? activeTeam.color : '#F5C451'}`,
                }}
              />
              <div className="truncate text-xs sm:text-sm">
                <span className="text-slate-400">Turno: </span>
                <span className="font-bold text-white">
                  {activeTeam
                    ? activeTeam.name
                    : `${activeIndividual?.icon ?? ''} ${activeIndividual?.name ?? ''}`}
                </span>
                {activeTeam && activeTeamMember?.player && (
                  <span className="ml-1.5 hidden text-amber-300 md:inline">
                    · {activeTeamMember.player.icon} {activeTeamMember.player.name} (
                    {activeTeamMember.slotNumber}/{activeTeamMember.totalInTeam})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Center: Live Scoreboard */}
        {state.mode === 'teams' ? (
          <div
            className="order-3 flex w-full items-center justify-center gap-2 overflow-x-auto pb-0.5 lg:order-2 lg:w-auto lg:shrink-0 lg:pb-0"
            aria-label="Marcador de equipos"
          >
            {state.teams.map((team, idx) => {
              const isCurrent = idx === state.currentTurnIndex % state.teams.length
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => onSelectTurnIndex(idx)}
                  title={`Hacer activo el turno de ${team.name}`}
                  className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 transition ${
                    isCurrent
                      ? 'border-amber-300/60 bg-white/10 shadow-md shadow-amber-400/10'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: team.color }}
                  />
                  <span className="max-w-[155px] truncate text-sm font-bold text-slate-100">
                    {team.name}
                  </span>
                  <span className="font-display text-lg font-black tabular-nums text-amber-300">
                    {team.score}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="order-3 flex w-full items-center justify-center gap-2 lg:order-2 lg:w-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {sortedPlayers.slice(0, 3).map((p, rank) => (
                <div
                  key={p.id}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs sm:text-sm"
                >
                  <span className="font-bold text-amber-300">#{rank + 1}</span>
                  <span>{p.icon}</span>
                  <span className="max-w-[72px] truncate font-semibold text-white">
                    {p.name}
                  </span>
                  <span className="font-display font-extrabold tabular-nums text-amber-200">
                    {p.score}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAllIndividual((v) => !v)}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Ver {individualPlayers.length}</span>
            </button>
          </div>
        )}

        {/* Right: Global Controls including Mostrar QR */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3">
          <button
            type="button"
            onClick={onShowQr}
            title="Mostrar código QR para conectar celulares"
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/20 sm:text-sm"
          >
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">Mostrar QR</span>
          </button>

          {state.screen !== 'hub' && (
            <button
              type="button"
              onClick={onGoToHub}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25 sm:text-sm"
            >
              <Disc3 className="h-4 w-4" />
              <span>Ruleta</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={state.muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={state.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className={`flex cursor-pointer items-center justify-center rounded-xl border p-2 text-sm font-semibold transition ${
              state.muted
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            {state.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {state.screen !== 'podium' && (
            <button
              type="button"
              onClick={onFinishTournament}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 shadow-md shadow-amber-500/20 transition hover:brightness-110 sm:text-sm"
            >
              <Trophy className="h-4 w-4" />
              <span className="hidden md:inline">Finalizar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRequestReset}
            aria-label="Reiniciar torneo desde cero"
            title="Reiniciar torneo desde cero"
            className="flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Expandable 11-player full scoreboard drawer in Individual mode */}
      {state.mode === 'individual' && showAllIndividual && (
        <div className="border-t border-white/10 bg-[#0A1124]/95 px-4 py-3 sm:px-6">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {individualPlayers.map((p, idx) => {
              const isTurn = idx === state.currentTurnIndex % individualPlayers.length
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectTurnIndex(idx)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    isTurn
                      ? 'border-amber-400/60 bg-amber-400/15'
                      : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-white">
                    <span>{p.icon}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="ml-2 font-display text-base font-black tabular-nums text-amber-300">
                    {p.score}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </header>
  )
}
