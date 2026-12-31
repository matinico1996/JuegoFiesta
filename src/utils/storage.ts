import type { Player, Team } from '../types/game'

export const MANDO_PLAYER_STORAGE_KEY = 'ruleta_mando_player_id_v1'

export function loadSavedMandoPlayerId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(MANDO_PLAYER_STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveMandoPlayerId(playerId: string | null) {
  if (typeof window === 'undefined') return
  try {
    if (!playerId) {
      window.localStorage.removeItem(MANDO_PLAYER_STORAGE_KEY)
    } else {
      window.localStorage.setItem(MANDO_PLAYER_STORAGE_KEY, playerId)
    }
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

export function getPlayerTeam(playerId: string, teams: Team[]): Team | undefined {
  return teams.find((t) => t.playerIds.includes(playerId))
}

export function getActiveTurnPlayer(
  mode: 'teams' | 'individual',
  teams: Team[],
  players: Player[],
  currentTurnIndex: number
): Player | undefined {
  if (mode === 'teams' && teams.length > 0) {
    const team = teams[currentTurnIndex % teams.length]
    return getActiveTeamPlayer(team, players).player
  }
  return players[currentTurnIndex % Math.max(1, players.length)]
}
