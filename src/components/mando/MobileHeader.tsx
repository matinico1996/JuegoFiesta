import { Dices, LogOut } from 'lucide-react'
import type { Player, Team, TournamentState } from '../../types/game'
import { getPlayerTeam } from '../../utils/storage'

interface MobileHeaderProps {
  state: TournamentState
  player: Player
  onRerollIcon: () => void
  onReleaseSelf: () => void
}

export function MobileHeader({
  state,
  player,
  onRerollIcon,
  onReleaseSelf,
}: MobileHeaderProps) {
  const team: Team | undefined =
    state.mode === 'teams' ? getPlayerTeam(player.id, state.teams) : undefined
  const displayedScore = team ? team.score : player.score

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/20 bg-[#070C1A]/95 px-3 py-2.5 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
        {/* Left: Avatar + Reroll Dice + Name + Team */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative flex shrink-0 items-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/35 bg-white/10 text-2xl">
              {player.icon}
            </span>
            <button
              type="button"
              onClick={onRerollIcon}
              aria-label="Cambiar mi ícono al azar"
              title="Re-sortear mi ícono"
              className="-ml-2 mt-5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-amber-300/60 bg-[#0D1630] text-amber-300 shadow-md active:scale-90"
            >
              <Dices className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="min-w-0">
            <div className="truncate font-display text-lg font-black leading-tight text-white">
              {player.name}
            </div>
            {team ? (
              <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: team.color }}
                />
                <span className="truncate">{team.name}</span>
              </div>
            ) : (
              <div className="text-[11px] font-semibold text-cyan-300">Individual</div>
            )}
          </div>
        </div>

        {/* Right: Score + Switch Player */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-right">
            <div className="text-[10px] font-bold tracking-wider text-amber-200/80 uppercase">
              Puntos
            </div>
            <div className="font-display text-xl font-black leading-none tabular-nums text-amber-300">
              {displayedScore}
            </div>
          </div>

          <button
            type="button"
            onClick={onReleaseSelf}
            aria-label="Cambiar de jugador"
            title="Salir / cambiar nombre"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 active:scale-95"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  )
}
