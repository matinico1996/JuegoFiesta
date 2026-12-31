export type GameId = 'cien-argentinos' | 'ahorcado' | 'pictionary' | 'mimica'

export type TournamentMode = 'teams' | 'individual'

export type ActiveScreen = 'setup' | 'hub' | 'game' | 'podium'

export interface Player {
  id: string
  name: string
  score: number
}

export interface Team {
  id: string
  name: string
  color: string
  playerIds: string[]
  score: number
  /** Index inside `playerIds` pointing to the player up next for fair rotation */
  currentPlayerIndex: number
}

export interface UsedContentIds {
  cienArgentinos: string[]
  ahorcado: string[]
  pictionary: string[]
  mimica: string[]
}

export interface RoundHistoryEntry {
  id: string
  gameId: GameId
  winnerName: string
  points: number
  timestamp: number
}

export interface TournamentState {
  screen: ActiveScreen
  activeGame: GameId | null
  mode: TournamentMode
  teamCount: 2 | 3
  players: Player[]
  teams: Team[]
  /** Index into `teams` (if mode==='teams') or `players` (if mode==='individual') */
  currentTurnIndex: number
  usedIds: UsedContentIds
  muted: boolean
  roundsPlayed: number
  history: RoundHistoryEntry[]
}

export interface GameMeta {
  id: GameId
  title: string
  shortTitle: string
  subtitle: string
  accent: string
  bgTint: string
  badgeBg: string
  rulesSummary: string
}

export const GAMES_META: Record<GameId, GameMeta> = {
  'cien-argentinos': {
    id: 'cien-argentinos',
    title: '100 Argentinos Dicen',
    shortTitle: '100 Argentinos',
    subtitle: 'Adiviná las respuestas más populares del país',
    accent: '#F5B82E',
    bgTint: 'rgba(245, 184, 46, 0.14)',
    badgeBg: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
    rulesSummary: 'Destapá las respuestas más votadas sin juntar 3 strikes. ¡Con 3 X, el rival puede robar el pozo!',
  },
  ahorcado: {
    id: 'ahorcado',
    title: 'Ahorcado',
    shortTitle: 'Ahorcado',
    subtitle: 'Descubrí la palabra antes del sexto error',
    accent: '#10E89A',
    bgTint: 'rgba(16, 232, 154, 0.14)',
    badgeBg: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/35',
    rulesSummary: 'Elegí letras de la A a la Ñ usando la pista. También podés desafiar con una palabra personalizada.',
  },
  pictionary: {
    id: 'pictionary',
    title: 'Pictionary',
    shortTitle: 'Pictionary',
    subtitle: 'Dibujá sin hablar ni escribir letras',
    accent: '#22D3EE',
    bgTint: 'rgba(34, 211, 238, 0.14)',
    badgeBg: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35',
    rulesSummary: 'Mantené presionado para ver la consigna en secreto y dibujá en la pizarra antes de que termine el tiempo.',
  },
  mimica: {
    id: 'mimica',
    title: 'Dígalo con Mímica',
    shortTitle: 'Mímica',
    subtitle: 'Puro cuerpo, cero palabras',
    accent: '#FF5C8A',
    bgTint: 'rgba(255, 92, 138, 0.14)',
    badgeBg: 'bg-rose-400/15 text-rose-300 border-rose-400/35',
    rulesSummary: 'Actuá películas, canciones, series o acciones. Jugá 1 tarjeta por turno o en Modo Ráfaga.',
  },
}

export const TEAM_COLOR_SWATCHES = [
  { name: 'Dorado', hex: '#F5B82E' },
  { name: 'Turquesa', hex: '#22D3EE' },
  { name: 'Coral', hex: '#FF5C8A' },
  { name: 'Esmeralda', hex: '#10E89A' },
  { name: 'Naranja', hex: '#FB923C' },
  { name: 'Celeste', hex: '#38BDF8' },
] as const
