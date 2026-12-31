import {
  ArrowRight,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useState } from 'react'
import {
  TEAM_COLOR_SWATCHES,
  type Player,
  type Team,
  type TournamentMode,
  type TournamentState,
} from '../types/game'
import { buildBalancedTeams } from '../utils/storage'

interface SetupScreenProps {
  state: TournamentState
  onUpdateSetup: (patch: Partial<TournamentState>) => void
  onStartTournament: () => void
  onToggleMute: () => void
}

const SAMPLE_ARGENTINE_NAMES = [
  'Mati',
  'Sofi',
  'Lucas',
  'Cami',
  'Nico',
  'Valen',
  'Fran',
  'Juli',
  'Tomi',
  'Mica',
  'Santi',
  'Flor',
  'Agus',
  'Lucho',
]

export function SetupScreen({
  state,
  onUpdateSetup,
  onStartTournament,
  onToggleMute,
}: SetupScreenProps) {
  const [assignmentMode, setAssignmentMode] = useState<'auto' | 'manual'>('auto')

  const players = state.players
  const teams = state.teams

  const handlePlayerNameChange = (id: string, name: string) => {
    const nextPlayers = players.map((p) => (p.id === id ? { ...p, name } : p))
    onUpdateSetup({ players: nextPlayers })
  }

  const handleAddPlayer = () => {
    if (players.length >= 20) return
    const nextNum = players.length + 1
    const newPlayer: Player = {
      id: `p-${Date.now()}-${nextNum}`,
      name: `Jugador ${nextNum}`,
      score: 0,
    }
    const nextPlayers = [...players, newPlayer]
    // Assign to the smallest team
    const nextTeams = teams.map((t) => ({ ...t, playerIds: [...t.playerIds] }))
    if (nextTeams.length > 0) {
      let smallestIdx = 0
      for (let i = 1; i < nextTeams.length; i++) {
        if (nextTeams[i].playerIds.length < nextTeams[smallestIdx].playerIds.length) {
          smallestIdx = i
        }
      }
      nextTeams[smallestIdx].playerIds.push(newPlayer.id)
    }
    onUpdateSetup({ players: nextPlayers, teams: nextTeams })
  }

  const handleRemovePlayer = (id: string) => {
    if (players.length <= 2) return
    const nextPlayers = players.filter((p) => p.id !== id)
    const nextTeams = teams.map((t) => ({
      ...t,
      playerIds: t.playerIds.filter((pid) => pid !== id),
    }))
    onUpdateSetup({ players: nextPlayers, teams: nextTeams })
  }

  const handleFillSampleNames = () => {
    const nextPlayers = players.map((p, idx) => ({
      ...p,
      name: SAMPLE_ARGENTINE_NAMES[idx] ?? `Jugador ${idx + 1}`,
    }))
    onUpdateSetup({ players: nextPlayers })
  }

  const handleModeChange = (mode: TournamentMode) => {
    if (mode === 'teams') {
      const hasAllAssigned =
        teams.length === state.teamCount &&
        teams.reduce((acc, t) => acc + t.playerIds.length, 0) === players.length
      onUpdateSetup({
        mode,
        teams: hasAllAssigned ? teams : buildBalancedTeams(players, state.teamCount, teams, false),
      })
    } else {
      onUpdateSetup({ mode })
    }
  }

  const handleTeamCountChange = (teamCount: 2 | 3) => {
    const nextTeams = buildBalancedTeams(players, teamCount, teams, false)
    onUpdateSetup({ teamCount, teams: nextTeams })
  }

  const handleShuffleTeams = () => {
    const nextTeams = buildBalancedTeams(players, state.teamCount, teams, true)
    onUpdateSetup({ teams: nextTeams })
  }

  const handleMovePlayerToTeam = (playerId: string, targetTeamId: string) => {
    const nextTeams: Team[] = teams.map((t) => {
      const filtered = t.playerIds.filter((id) => id !== playerId)
      if (t.id === targetTeamId) {
        return { ...t, playerIds: [...filtered, playerId] }
      }
      return { ...t, playerIds: filtered }
    })
    onUpdateSetup({ teams: nextTeams })
  }

  const handleUpdateTeam = (teamId: string, patch: Partial<Team>) => {
    const nextTeams = teams.map((t) => (t.id === teamId ? { ...t, ...patch } : t))
    onUpdateSetup({ teams: nextTeams })
  }

  const canStart =
    players.length >= 2 &&
    players.every((p) => p.name.trim().length > 0) &&
    (state.mode === 'individual' || teams.every((t) => t.playerIds.length > 0))

  const distributionLabel =
    state.teamCount === 2
      ? `${Math.ceil(players.length / 2)} vs ${Math.floor(players.length / 2)}`
      : (() => {
          const base = Math.floor(players.length / 3)
          const rem = players.length % 3
          return [0, 1, 2].map((i) => base + (i < rem ? 1 : 0)).join(' · ')
        })()

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Edición Especial · Modo Fiesta</span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-black text-white sm:text-5xl">
            Ruleta de Año Nuevo
          </h1>
          <p className="mt-2 max-w-2xl text-base text-slate-300 sm:text-lg">
            Cargá los nombres del grupo, elegí la modalidad y girá la ruleta para jugar a{' '}
            <span className="font-semibold text-amber-300">100 Argentinos Dicen</span>,{' '}
            <span className="font-semibold text-emerald-300">Ahorcado</span>,{' '}
            <span className="font-semibold text-cyan-300">Pictionary</span> y{' '}
            <span className="font-semibold text-rose-300">Dígalo con Mímica</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
            state.muted
              ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          {state.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span>{state.muted ? 'Sonido silenciado' : 'Sonido activado'}</span>
        </button>
      </div>

      {/* Main 2-column layout */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Column 1: Players list (default 11) */}
        <section className="party-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Jugadores ({players.length})
              </h2>
              <p className="text-sm text-slate-400">
                Preparado para 11 personas (podés sumar o quitar)
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillSampleNames}
              className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-white/10"
            >
              Nombres de ejemplo
            </button>
          </div>

          <div className="mt-4 grid max-h-[430px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
            {players.map((player, index) => (
              <div
                key={player.id}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0A1124]/80 px-3 py-2 focus-within:border-amber-400/60"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 font-display text-sm font-bold text-amber-300">
                  {index + 1}
                </span>
                <input
                  type="text"
                  value={player.name}
                  onChange={(e) => handlePlayerNameChange(player.id, e.target.value)}
                  placeholder={`Jugador ${index + 1}`}
                  aria-label={`Nombre del jugador ${index + 1}`}
                  maxLength={24}
                  className="w-full bg-transparent text-base font-semibold text-white placeholder:text-slate-500 focus:outline-none"
                />
                {players.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(player.id)}
                    aria-label={`Quitar a ${player.name}`}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddPlayer}
            disabled={players.length >= 20}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/40 bg-amber-400/5 py-3 text-sm font-bold text-amber-300 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar jugador</span>
          </button>
        </section>

        {/* Column 2: Game Mode & Team Configuration */}
        <section className="party-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-white">Modalidad del Torneo</h2>
          <p className="text-sm text-slate-400">
            Elegí cómo quieren competir esta noche
          </p>

          {/* Mode Cards */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleModeChange('teams')}
              className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                state.mode === 'teams'
                  ? 'border-amber-400/70 bg-amber-400/15 shadow-lg shadow-amber-400/10'
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Users className="h-6 w-6 text-amber-300" />
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  Recomendado para 11
                </span>
              </div>
              <div className="mt-2.5 font-display text-xl font-bold text-white">
                Por equipos
              </div>
              <p className="mt-1 text-sm text-slate-300">
                2 equipos (6 vs 5) o 3 equipos (4, 4 y 3), con rotación pareja para que pasen todos.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('individual')}
              className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                state.mode === 'individual'
                  ? 'border-cyan-400/70 bg-cyan-400/15 shadow-lg shadow-cyan-400/10'
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between">
                <User className="h-6 w-6 text-cyan-300" />
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                  Individual
                </span>
              </div>
              <div className="mt-2.5 font-display text-xl font-bold text-white">
                Todos contra todos
              </div>
              <p className="mt-1 text-sm text-slate-300">
                Marcador individual para los {players.length} jugadores. Cada uno suma sus propios puntos.
              </p>
            </button>
          </div>

          {/* Teams Configuration Panel */}
          {state.mode === 'teams' ? (
            <div className="mt-5 space-y-4">
              {/* Team count & Auto/Manual toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0A1124]/70 p-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTeamCountChange(2)}
                    className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                      state.teamCount === 2
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    2 Equipos ({players.length === 11 ? '6 vs 5' : 'Parejos'})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTeamCountChange(3)}
                    disabled={players.length < 3}
                    className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition disabled:opacity-40 ${
                      state.teamCount === 3
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    3 Equipos ({players.length === 11 ? '4 · 4 · 3' : 'Parejos'})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShuffleTeams}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3.5 py-2 text-sm font-bold text-amber-200 transition hover:bg-amber-400/25"
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>Sortear equipos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAssignmentMode((m) => (m === 'auto' ? 'manual' : 'auto'))
                    }
                    className={`cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                      assignmentMode === 'manual'
                        ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {assignmentMode === 'manual' ? 'Editando manual' : 'Mover manual'}
                  </button>
                </div>
              </div>

              <div className="text-xs font-medium text-slate-400">
                Distribución actual: <span className="font-bold text-amber-300">{distributionLabel}</span>.{' '}
                {assignmentMode === 'manual'
                  ? 'Tocá cualquier jugador para moverlo al siguiente equipo.'
                  : 'En cada turno te indicamos qué integrante pasa para que todos participen por igual.'}
              </div>

              {/* Team Cards */}
              <div
                className={`grid gap-3 ${
                  state.teamCount === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
                {teams.map((team, teamIdx) => {
                  const members = team.playerIds
                    .map((id) => players.find((p) => p.id === id))
                    .filter((p): p is Player => Boolean(p))
                  const nextTeam = teams[(teamIdx + 1) % teams.length]

                  return (
                    <div
                      key={team.id}
                      className="rounded-2xl border border-white/10 bg-[#0A1124]/85 p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: team.color }}
                        />
                        <input
                          type="text"
                          value={team.name}
                          onChange={(e) =>
                            handleUpdateTeam(team.id, { name: e.target.value })
                          }
                          aria-label={`Nombre del ${team.name}`}
                          maxLength={22}
                          className={`min-w-0 flex-1 bg-transparent font-display font-bold text-white focus:outline-none ${
                            state.teamCount === 3 ? 'text-sm' : 'text-base'
                          }`}
                        />
                        <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-slate-300">
                          {members.length}
                        </span>
                      </div>

                      {/* Color swatches */}
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {TEAM_COLOR_SWATCHES.map((swatch) => (
                          <button
                            key={swatch.hex}
                            type="button"
                            onClick={() => handleUpdateTeam(team.id, { color: swatch.hex })}
                            title={`Color ${swatch.name}`}
                            aria-label={`Elegir color ${swatch.name} para ${team.name}`}
                            className={`h-5 w-5 cursor-pointer rounded-full transition ${
                              team.color === swatch.hex
                                ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0A1124]'
                                : 'opacity-65 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        ))}
                      </div>

                      {/* Members list */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {members.length === 0 ? (
                          <span className="text-xs italic text-rose-300">
                            Agregá al menos 1 jugador
                          </span>
                        ) : (
                          members.map((member) => (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => {
                                if (assignmentMode === 'manual' && nextTeam) {
                                  handleMovePlayerToTeam(member.id, nextTeam.id)
                                }
                              }}
                              title={
                                assignmentMode === 'manual'
                                  ? `Mover a ${nextTeam?.name}`
                                  : member.name
                              }
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                                assignmentMode === 'manual'
                                  ? 'cursor-pointer border-cyan-400/35 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/25'
                                  : 'cursor-default border-white/10 bg-white/5 text-slate-200'
                              }`}
                            >
                              {member.name}
                              {assignmentMode === 'manual' && ' ⇄'}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-cyan-400/25 bg-cyan-400/5 p-4">
              <div className="text-sm font-bold text-cyan-200">
                Marcador individual listo para {players.length} participantes
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {players.map((p, i) => (
                  <span
                    key={p.id}
                    className="rounded-xl border border-white/10 bg-[#0A1124]/80 px-3 py-1.5 text-sm font-semibold text-slate-100"
                  >
                    <span className="mr-1.5 text-amber-300">{i + 1}.</span>
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Start CTA */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              Todo se guarda automáticamente en este dispositivo.
            </p>
            <button
              type="button"
              onClick={onStartTournament}
              disabled={!canStart}
              className="flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-8 py-4 font-display text-xl font-black text-slate-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>¡A la Ruleta!</span>
              <ArrowRight className="h-6 w-6" />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
