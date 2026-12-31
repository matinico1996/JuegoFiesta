import {
  ArrowRight,
  Check,
  Dices,
  Pencil,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sparkles,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import {
  TEAM_COLOR_SWATCHES,
  type NetworkInfo,
  type Player,
  type Team,
  type TournamentState,
} from '../types/game'
import { resolveMandoUrl } from '../utils/storage'

interface SetupScreenProps {
  state: TournamentState
  networkInfo: NetworkInfo | null
  onUpdateSetup: (patch: Partial<TournamentState>) => void
  onShuffleTeams: () => void
  onRerollAllIcons: () => void
  onReleasePlayer: (playerId: string) => void
  onRenamePlayer: (playerId: string, name: string) => void
  onStartTournament: () => void
  onToggleMute: () => void
}

export function SetupScreen({
  state,
  networkInfo,
  onUpdateSetup,
  onShuffleTeams,
  onRerollAllIcons,
  onReleasePlayer,
  onRenamePlayer,
  onStartTournament,
  onToggleMute,
}: SetupScreenProps) {
  const [assignmentMode, setAssignmentMode] = useState<'auto' | 'manual'>('auto')
  const [editingIp, setEditingIp] = useState(false)
  const [ipDraft, setIpDraft] = useState(state.customIp || networkInfo?.ip || '')
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')

  useEffect(() => {
    setIpDraft(state.customIp || networkInfo?.ip || '')
  }, [state.customIp, networkInfo?.ip])

  const players = state.players
  const regularPlayers = players.filter((p) => !p.libreOnly)
  const teams = state.teams
  const { url: mandoUrl } = resolveMandoUrl(networkInfo, state.customIp)
  const isLibreTeams = state.mode === 'teams' && state.teamSetupMode === 'libre'
  const eligiblePlayers = isLibreTeams ? players : regularPlayers
  const connectedCount = eligiblePlayers.filter((p) => p.claimed).length

  const buildEmptyTwoTeams = (): Team[] => [
    {
      id: 'team-1',
      name: teams[0]?.name || 'Equipo Dorado',
      color: teams[0]?.color || '#F5B82E',
      playerIds: [],
      score: 0,
      currentPlayerIndex: 0,
    },
    {
      id: 'team-2',
      name: teams[1]?.name || 'Equipo Turquesa',
      color: teams[1]?.color || '#22D3EE',
      playerIds: [],
      score: 0,
      currentPlayerIndex: 0,
    },
  ]

  const handleSelectAutoTeams = () => {
    onUpdateSetup({
      mode: 'teams',
      teamSetupMode: 'auto',
      teamCount: state.teamCount,
    })
  }

  const handleSelectLibreTeams = () => {
    if (isLibreTeams) return
    onUpdateSetup({
      mode: 'teams',
      teamSetupMode: 'libre',
      teamCount: 2,
      teams: buildEmptyTwoTeams(),
    })
  }

  const handleSelectIndividual = () => {
    onUpdateSetup({ mode: 'individual' })
  }

  const handleTeamCountChange = (teamCount: 2 | 3) => {
    onUpdateSetup({ teamSetupMode: 'auto', teamCount })
  }

  const handleClearLibreTeams = () => {
    onUpdateSetup({
      mode: 'teams',
      teamSetupMode: 'libre',
      teamCount: 2,
      teams: buildEmptyTwoTeams(),
    })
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

  const handleRemovePlayerFromTeams = (playerId: string) => {
    const nextTeams: Team[] = teams.map((t) => ({
      ...t,
      playerIds: t.playerIds.filter((id) => id !== playerId),
    }))
    onUpdateSetup({ teams: nextTeams })
  }

  const handleUpdateTeam = (teamId: string, patch: Partial<Team>) => {
    const nextTeams = teams.map((t) => (t.id === teamId ? { ...t, ...patch } : t))
    onUpdateSetup({ teams: nextTeams })
  }

  const handleSaveIp = () => {
    onUpdateSetup({ customIp: ipDraft.trim() })
    setEditingIp(false)
  }

  const startEditingPlayer = (player: Player) => {
    setEditingPlayerId(player.id)
    setNameDraft(player.name)
  }

  const commitPlayerRename = (playerId: string) => {
    const cleaned = nameDraft.replace(/\s+/g, ' ').trim()
    if (cleaned) {
      onRenamePlayer(playerId, cleaned)
    }
    setEditingPlayerId(null)
  }

  const assignedIds = new Set(teams.flatMap((t) => t.playerIds))
  const unassignedPlayers = eligiblePlayers.filter((p) => !assignedIds.has(p.id))

  const canStart =
    state.mode === 'individual' ||
    (teams.length >= 2 && teams.every((t) => t.playerIds.length > 0))

  const distributionLabel =
    state.teamCount === 2 ? '6 vs 5' : '4 · 4 · 3'

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Multijugador Local Wi-Fi · Celulares + TV</span>
          </div>
          <h1 className="mt-2.5 font-display text-4xl font-black text-white sm:text-5xl">
            Ruleta de Año Nuevo
          </h1>
          <p className="mt-1.5 max-w-2xl text-base text-slate-300">
            Escaneá el QR con tu celular, elegí tu nombre y jugá en vivo a{' '}
            <span className="font-semibold text-amber-300">100 Argentinos</span>,{' '}
            <span className="font-semibold text-emerald-300">Ahorcado</span>,{' '}
            <span className="font-semibold text-cyan-300">Pictionary</span>,{' '}
            <span className="font-semibold text-pink-300">Mímica</span>,{' '}
            <span className="font-semibold text-red-400">El Impostor</span> y{' '}
            <span className="font-semibold text-blue-400">Preguntados</span>.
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

      {/* Main Grid: QR + Player Cards (left) & Mode/Teams Config (right) */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Giant QR Code + 11 + 1 Libre Player Cards */}
        <section className="party-card-gold flex flex-col gap-5 rounded-3xl p-5 sm:p-6 lg:col-span-6">
          {/* QR & URL Header */}
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="shrink-0 rounded-3xl bg-white p-3.5 shadow-2xl">
              <QRCodeSVG value={mandoUrl} size={172} level="M" includeMargin={false} />
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
                <Smartphone className="h-3.5 w-3.5" />
                <span>
                  {connectedCount} de {eligiblePlayers.length} celulares vinculados
                </span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-black text-white">
                Escaneá para entrar
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Conectados al mismo Wi-Fi, abran la cámara o entren directo a:
              </p>

              <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-[#070C1A] px-3.5 py-2 font-mono text-sm font-bold text-amber-200 sm:justify-start">
                <Wifi className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="truncate">{mandoUrl}</span>
              </div>

              {!editingIp ? (
                <button
                  type="button"
                  onClick={() => setEditingIp(true)}
                  className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-amber-300"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Editar IP manualmente</span>
                </button>
              ) : (
                <div className="mt-2.5 space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={ipDraft}
                      onChange={(e) => setIpDraft(e.target.value)}
                      placeholder="192.168.0.15"
                      className="min-w-0 flex-1 rounded-xl border border-amber-400/50 bg-[#070C1A] px-3 py-1.5 font-mono text-sm text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveIp}
                      className="flex cursor-pointer items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950"
                    >
                      <Check className="h-4 w-4" />
                      <span>Aplicar</span>
                    </button>
                  </div>
                  {networkInfo && networkInfo.candidates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {networkInfo.candidates.map((c) => (
                        <button
                          key={c.ip}
                          type="button"
                          onClick={() => {
                            setIpDraft(c.ip)
                            onUpdateSetup({ customIp: c.ip })
                            setEditingIp(false)
                          }}
                          className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2 py-1 font-mono text-[11px] text-slate-300 hover:bg-white/10"
                        >
                          {c.name}: {c.ip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 11 Regular + 1 Libre-Only Player Cards (editable names + release + reroll icons) */}
          <div className="border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold text-white">
                  Participantes (11 + 1 en modo libre)
                </h3>
                <p className="text-xs text-slate-400">
                  Tocá el lápiz para editar un nombre · el #12 solo juega en Equipo vs Equipo Libre
                </p>
              </div>
              <button
                type="button"
                onClick={onRerollAllIcons}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
              >
                <Dices className="h-4 w-4" />
                <span>Re-sortear todos los íconos</span>
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {players.map((player) => {
                const isClaimed = player.claimed
                const isEditing = editingPlayerId === player.id
                const isDisabledInAuto = Boolean(player.libreOnly) && !isLibreTeams

                if (isEditing) {
                  return (
                    <form
                      key={player.id}
                      onSubmit={(e) => {
                        e.preventDefault()
                        commitPlayerRename(player.id)
                      }}
                      className="flex items-center gap-1.5 rounded-2xl border border-amber-400/70 bg-[#0A1124] p-2 shadow-lg"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/8 text-xl">
                        {player.icon}
                      </span>
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingPlayerId(null)
                        }}
                        maxLength={20}
                        autoFocus
                        aria-label={`Nuevo nombre para ${player.name}`}
                        className="min-w-0 flex-1 rounded-lg border border-amber-400/40 bg-[#070C1A] px-2 py-1 text-sm font-bold text-white focus:border-amber-300 focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Guardar nombre"
                        title="Guardar"
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-emerald-400 text-slate-950"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlayerId(null)}
                        aria-label="Cancelar edición"
                        title="Cancelar"
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/15"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )
                }

                return (
                  <div
                    key={player.id}
                    className={`group flex items-center gap-2 rounded-2xl border p-2.5 transition ${
                      isDisabledInAuto
                        ? 'border-dashed border-emerald-400/30 bg-[#0A1124]/45 opacity-75'
                        : isClaimed
                          ? 'border-emerald-400/60 bg-emerald-500/15 shadow-md shadow-emerald-500/10'
                          : player.libreOnly
                            ? 'border-emerald-400/35 bg-emerald-500/5'
                            : 'border-white/10 bg-[#0A1124]/75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => isClaimed && onReleasePlayer(player.id)}
                      title={
                        isDisabledInAuto
                          ? 'Jugador #12: habilitado solo en modo Equipo vs Equipo Libre (podés editar su nombre con el lápiz)'
                          : isClaimed
                            ? `Conectado — clic para liberar el celular de ${player.name}`
                            : `Esperando a que ${player.name} escanee el QR`
                      }
                      className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                        isClaimed ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/8 text-2xl">
                        {player.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-display text-base font-extrabold text-white">
                          {player.name}
                        </div>
                        <div
                          className={`text-[11px] font-bold ${
                            isDisabledInAuto
                              ? 'text-emerald-300/80'
                              : isClaimed
                                ? 'text-emerald-300 group-hover:text-rose-200'
                                : player.libreOnly
                                  ? 'text-emerald-300'
                                  : 'text-slate-500'
                          }`}
                        >
                          {isDisabledInAuto ? (
                            'Solo modo libre'
                          ) : isClaimed ? (
                            <>
                              <span className="group-hover:hidden">
                                {player.online ? '● Conectado' : '● Vinculado'}
                              </span>
                              <span className="hidden group-hover:inline">Liberar celular</span>
                            </>
                          ) : player.libreOnly ? (
                            'Libre · Editable'
                          ) : (
                            'Esperando...'
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => startEditingPlayer(player)}
                      aria-label={`Editar nombre de ${player.name}`}
                      title={`Editar nombre de ${player.name}`}
                      className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition ${
                        player.libreOnly
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:border-amber-400/50 hover:bg-amber-400/15 hover:text-amber-200'
                      }`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Right: Mode & Team Configuration */}
        <section className="party-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Modalidad y Equipos
            </h2>
            <p className="text-sm text-slate-400">
              Los equipos y los turnos se sincronizan al instante en todos los celulares
            </p>

            {/* Mode Cards */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleSelectAutoTeams}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                  state.mode === 'teams' && !isLibreTeams
                    ? 'border-amber-400/70 bg-amber-400/15 shadow-lg shadow-amber-400/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Users className="h-5 w-5 text-amber-300" />
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    Auto
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-bold text-white">
                  Por equipos
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Reparte los 11 en 2 (6 vs 5) o 3 equipos.
                </p>
              </button>

              <button
                type="button"
                onClick={handleSelectLibreTeams}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                  isLibreTeams
                    ? 'border-emerald-400/75 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Swords className="h-5 w-5 text-emerald-300" />
                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                    Libre
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-bold text-white">
                  Equipo vs Equipo
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Elegí libremente qué jugadores van a cada equipo.
                </p>
              </button>

              <button
                type="button"
                onClick={handleSelectIndividual}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                  state.mode === 'individual'
                    ? 'border-cyan-400/70 bg-cyan-400/15 shadow-lg shadow-cyan-400/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <User className="h-5 w-5 text-cyan-300" />
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                    1 vs Todos
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-bold text-white">
                  Individual
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Marcador propio para cada jugador.
                </p>
              </button>
            </div>

            {/* Teams Builder */}
            {state.mode === 'teams' && isLibreTeams ? (
              <div className="mt-5 space-y-4">
                {/* Libre Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                  <div className="text-xs font-extrabold text-emerald-100 sm:text-sm">
                    <span>{teams[0]?.name || 'Equipo 1'}</span>{' '}
                    <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono">
                      {teams[0]?.playerIds.length ?? 0}
                    </span>{' '}
                    <span className="text-emerald-300">vs</span>{' '}
                    <span>{teams[1]?.name || 'Equipo 2'}</span>{' '}
                    <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono">
                      {teams[1]?.playerIds.length ?? 0}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onShuffleTeams}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Repartir todos</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearLibreTeams}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Vaciar</span>
                    </button>
                  </div>
                </div>

                {/* Unassigned Players Pool */}
                <div className="rounded-2xl border border-white/10 bg-[#0A1124]/75 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-300">
                    <span>
                      Jugadores disponibles ({unassignedPlayers.length}) — tocá el equipo para sumarlos
                    </span>
                  </div>

                  {unassignedPlayers.length > 0 ? (
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {unassignedPlayers.map((player) => (
                        <div
                          key={player.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="text-lg">{player.icon}</span>
                            <span className="truncate text-sm font-bold text-white">
                              {player.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {teams.slice(0, 2).map((t, idx) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => handleMovePlayerToTeam(player.id, t.id)}
                                className="cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-black transition hover:brightness-115 active:scale-95"
                                style={{
                                  borderColor: `${t.color}80`,
                                  backgroundColor: `${t.color}25`,
                                  color: '#ffffff',
                                }}
                                title={`Sumar a ${t.name}`}
                              >
                                + Eq.{idx + 1}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs font-semibold text-emerald-300">
                      ✓ Todos los jugadores ya tienen equipo. Podés cambiar (⇄) o sacar (✕) a cualquiera abajo.
                    </p>
                  )}
                </div>

                {/* 2 Custom Team Boxes */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {teams.slice(0, 2).map((team, teamIdx) => {
                    const members = team.playerIds
                      .map((id) => players.find((p) => p.id === id))
                      .filter((p): p is Player => Boolean(p))
                    const rivalTeam = teams[teamIdx === 0 ? 1 : 0]

                    return (
                      <div
                        key={team.id}
                        className="rounded-2xl border bg-[#0A1124]/85 p-3.5"
                        style={{ borderColor: `${team.color}55` }}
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
                            className="min-w-0 flex-1 bg-transparent font-display text-base font-bold text-white focus:outline-none"
                          />
                          <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-slate-300">
                            {members.length}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-1.5">
                          {TEAM_COLOR_SWATCHES.map((swatch) => (
                            <button
                              key={swatch.hex}
                              type="button"
                              onClick={() => handleUpdateTeam(team.id, { color: swatch.hex })}
                              title={`Color ${swatch.name}`}
                              aria-label={`Elegir color ${swatch.name} para ${team.name}`}
                              className={`h-4 w-4 cursor-pointer rounded-full transition ${
                                team.color === swatch.hex
                                  ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#0A1124]'
                                  : 'opacity-60 hover:opacity-100'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          ))}
                        </div>

                        <div className="mt-3 flex min-h-14 flex-wrap content-start gap-1.5">
                          {members.length === 0 ? (
                            <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-white/15 px-3 py-3 text-center text-xs text-slate-400">
                              Tocá + Eq.{teamIdx + 1} arriba para agregar jugadores
                            </div>
                          ) : (
                            members.map((member) => (
                              <div
                                key={member.id}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-semibold text-slate-100"
                              >
                                <span>{member.icon}</span>
                                <span>{member.name}</span>
                                {rivalTeam && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMovePlayerToTeam(member.id, rivalTeam.id)
                                    }
                                    title={`Pasar a ${rivalTeam.name}`}
                                    aria-label={`Pasar a ${member.name} a ${rivalTeam.name}`}
                                    className="ml-0.5 cursor-pointer rounded px-1 text-cyan-300 hover:bg-cyan-400/20"
                                  >
                                    ⇄
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemovePlayerFromTeams(member.id)}
                                  title="Quitar del equipo"
                                  aria-label={`Quitar a ${member.name} del equipo`}
                                  className="cursor-pointer rounded px-1 text-rose-300 hover:bg-rose-500/20"
                                >
                                  ✕
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : state.mode === 'teams' ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#0A1124]/70 p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTeamCountChange(2)}
                      className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                        state.teamCount === 2
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      2 Equipos (6 vs 5)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTeamCountChange(3)}
                      className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                        state.teamCount === 3
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      3 Equipos (4 · 4 · 3)
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onShuffleTeams}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Sortear</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAssignmentMode((m) => (m === 'auto' ? 'manual' : 'auto'))
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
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
                  Distribución: <span className="font-bold text-amber-300">{distributionLabel}</span>.{' '}
                  {assignmentMode === 'manual'
                    ? 'Tocá cualquier jugador para pasarlo al siguiente equipo.'
                    : 'Cada equipo rota automáticamente sus integrantes en cada turno.'}
                </div>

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

                        <div className="mt-2.5 flex items-center gap-1.5">
                          {TEAM_COLOR_SWATCHES.map((swatch) => (
                            <button
                              key={swatch.hex}
                              type="button"
                              onClick={() => handleUpdateTeam(team.id, { color: swatch.hex })}
                              title={`Color ${swatch.name}`}
                              aria-label={`Elegir color ${swatch.name} para ${team.name}`}
                              className={`h-4 w-4 cursor-pointer rounded-full transition ${
                                team.color === swatch.hex
                                  ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#0A1124]'
                                  : 'opacity-60 hover:opacity-100'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {members.map((member) => (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => {
                                if (assignmentMode === 'manual' && nextTeam) {
                                  handleMovePlayerToTeam(member.id, nextTeam.id)
                                }
                              }}
                              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                                assignmentMode === 'manual'
                                  ? 'cursor-pointer border-cyan-400/35 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/25'
                                  : 'cursor-default border-white/10 bg-white/5 text-slate-200'
                              }`}
                            >
                              <span>{member.icon}</span>
                              <span>{member.name}</span>
                              {assignmentMode === 'manual' && ' ⇄'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-cyan-400/25 bg-cyan-400/5 p-4">
                <div className="text-sm font-bold text-cyan-200">
                  Marcador individual listo para los 11 jugadores
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {regularPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0A1124]/80 px-3 py-1.5 text-sm font-semibold text-slate-100"
                    >
                      <span>{p.icon}</span>
                      <span>{p.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Start CTA (allowed even if some phones haven't connected yet) */}
          <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              {!canStart
                ? 'Agregá al menos 1 jugador en cada equipo para poder comenzar.'
                : 'Podés empezar aunque falte conectar algún celular (se suman después con “Mostrar QR”).'}
            </p>
            <button
              type="button"
              onClick={onStartTournament}
              disabled={!canStart}
              className="flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-8 py-4 font-display text-xl font-black text-slate-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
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
