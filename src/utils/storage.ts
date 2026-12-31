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
  const eligible = players.filter((p) => !p.libreOnly)
  return eligible[currentTurnIndex % Math.max(1, eligible.length)]
}

function isLocalHostname(hostname: string): boolean {
  if (!hostname) return true
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') return true
  if (hostname.endsWith('.local')) return true
  if (hostname.startsWith('192.168.') || hostname.startsWith('10.')) return true
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)) return true
  return false
}

/**
 * Resolves the QR URL for phones:
 * - On cloud hosts (Render, Railway, Cloud Run, etc.), uses https://<domain>/mando automatically (no :3000 needed).
 * - On local Mac / LAN Wi-Fi, uses http://<LAN-IP>:3000/mando (or manual IP override).
 */
export function resolveMandoUrl(
  networkInfo: { ip: string; port: number } | null,
  customIp: string
): { url: string; isCloud: boolean } {
  const trimmedCustom = customIp.trim()
  const port = networkInfo?.port || 3000

  if (trimmedCustom) {
    if (/^https?:\/\//i.test(trimmedCustom)) {
      const clean = trimmedCustom.replace(/\/+$/, '')
      return {
        url: clean.endsWith('/mando') ? clean : `${clean}/mando`,
        isCloud: true,
      }
    }
    return { url: `http://${trimmedCustom}:${port}/mando`, isCloud: false }
  }

  if (typeof window !== 'undefined' && !isLocalHostname(window.location.hostname)) {
    return {
      url: `${window.location.origin}/mando`,
      isCloud: true,
    }
  }

  const activeIp = (networkInfo?.ip || (typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1')).trim()
  return {
    url: `http://${activeIp}:${port}/mando`,
    isCloud: false,
  }
}
