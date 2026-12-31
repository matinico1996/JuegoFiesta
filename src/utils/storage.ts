import { TEAM_COLOR_SWATCHES, type Player, type Team, type TournamentState } from '../types/game'

export const STORAGE_KEY = 'ruleta_anio_nuevo_state_v1'

const DEFAULT_TEAM_NAMES = ['Equipo Dorado', 'Equipo Turquesa', 'Equipo Coral']

export function createDefaultPlayers(count = 11): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p-${i + 1}`,
    name: `Jugador ${i + 1}`,
    score: 0,
  }))
}

export function buildBalancedTeams(
  players: Player[],
  teamCount: 2 | 3,
  existingTeams?: Team[],
  shuffle = false
): Team[] {
  const ordered = [...players]
  if (shuffle) {
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
    }
  }

  const teams: Team[] = Array.from({ length: teamCount }, (_, i) => ({
    id: `team-${i + 1}`,
    name: existingTeams?.[i]?.name || DEFAULT_TEAM_NAMES[i] || `Equipo ${i + 1}`,
    color: existingTeams?.[i]?.color || TEAM_COLOR_SWATCHES[i % TEAM_COLOR_SWATCHES.length].hex,
    playerIds: [],
    score: existingTeams?.[i]?.score ?? 0,
    currentPlayerIndex: 0,
  }))

  // Round-robin distribution guarantees 6 vs 5 for 11 players (2 teams) and 4, 4, 3 for 11 players (3 teams)
  ordered.forEach((player, idx) => {
    teams[idx % teamCount].playerIds.push(player.id)
  })

  return teams
}

export function createInitialTournamentState(): TournamentState {
  const players = createDefaultPlayers(11)
  const teams = buildBalancedTeams(players, 2, undefined, false)

  return {
    screen: 'setup',
    activeGame: null,
    mode: 'teams',
    teamCount: 2,
    players,
    teams,
    currentTurnIndex: 0,
    usedIds: {
      cienArgentinos: [],
      ahorcado: [],
      pictionary: [],
      mimica: [],
    },
    muted: false,
    roundsPlayed: 0,
    history: [],
  }
}

export function loadTournamentState(): TournamentState {
  if (typeof window === 'undefined') return createInitialTournamentState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialTournamentState()
    const parsed = JSON.parse(raw) as Partial<TournamentState>
    if (!Array.isArray(parsed.players) || parsed.players.length < 2) {
      return createInitialTournamentState()
    }
    const base = createInitialTournamentState()
    return {
      ...base,
      ...parsed,
      usedIds: {
        ...base.usedIds,
        ...(parsed.usedIds ?? {}),
      },
      history: Array.isArray(parsed.history) ? parsed.history : [],
    }
  } catch {
    return createInitialTournamentState()
  }
}

export function saveTournamentState(state: TournamentState) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export function clearTournamentState() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

/**
 * Normalizes Spanish text for comparisons while preserving Ñ vs N distinction.
 */
export function normalizeSpanish(text: string): string {
  return text
    .toUpperCase()
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ')
    .trim()
}

/** Helper to get the active player for a team (fair rotation across all members) */
export function getActiveTeamPlayer(team: Team, players: Player[]): {
  player: Player | undefined
  slotNumber: number
  totalInTeam: number
} {
  const members = team.playerIds
    .map((id) => players.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p))
  if (members.length === 0) {
    return { player: undefined, slotNumber: 0, totalInTeam: 0 }
  }
  const idx = team.currentPlayerIndex % members.length
  return {
    player: members[idx],
    slotNumber: idx + 1,
    totalInTeam: members.length,
  }
}

/** Pick a random unused item from a database bank without repeating */
export function pickUnusedItem<T extends { id: string }>(
  items: T[],
  usedIds: string[]
): T | null {
  const usedSet = new Set(usedIds)
  const available = items.filter((item) => !usedSet.has(item.id))
  if (available.length === 0) return null
  return available[Math.floor(Math.random() * available.length)]
}
