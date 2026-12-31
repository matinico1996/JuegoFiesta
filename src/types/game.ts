import type { AhorcadoEntry } from '../data/ahorcado'
import type { CienRound } from '../data/cienArgentinos'
import type { ImpostorCategory, ImpostorWord } from '../data/impostor'
import type { MimicaCard } from '../data/mimica'
import type { PictionaryPrompt } from '../data/pictionary'
import type { PreguntadosCategory, PreguntadosQuestion } from '../data/preguntados'

export type GameId =
  | 'cien-argentinos'
  | 'ahorcado'
  | 'pictionary'
  | 'mimica'
  | 'impostor'
  | 'preguntados'

export type TournamentMode = 'teams' | 'individual'

export type ActiveScreen = 'setup' | 'hub' | 'game' | 'podium'

export interface Player {
  id: string
  name: string
  icon: string
  score: number
  /** Whether a phone currently has this player claimed */
  claimed: boolean
  /** Whether that phone's socket is currently online */
  online: boolean
  /** When true (12th guest slot), only eligible in Equipo vs Equipo Libre mode */
  libreOnly?: boolean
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
  impostor: string[]
  preguntados: string[]
}

export interface RoundHistoryEntry {
  id: string
  gameId: GameId
  winnerName: string
  points: number
  timestamp: number
}

export interface RouletteState {
  spinning: boolean
  spinId: number
  targetSegmentIndex: number | null
  selectedGame: GameId | null
  triggeredByPlayerId: string | null
}

// --- Per-game real-time multiplayer sessions ---

export interface CienSession {
  phase: 'select' | 'buzzer' | 'board' | 'awarded'
  conductorId: string
  challengerIds: [string, string]
  options: CienRound[]
  round: CienRound | null
  buzzerWinnerId: string | null
  buzzerLockedAt: number | null
  revealedIndices: number[]
  postRevealIndices: number[]
  strikes: number
  stealActive: boolean
  lastStrikeAt: number | null
  awardedToName: string | null
  awardedPoints: number
}

export interface AhorcadoSession {
  phase: 'select' | 'playing' | 'finished'
  proposerId: string
  options: AhorcadoEntry[]
  entry: AhorcadoEntry | null
  isCustom: boolean
  guessedLetters: string[]
  lastGuess: { letter: string; correct: boolean; byPlayerId: string | null; at: number } | null
  outcome: 'won' | 'lost' | null
  awarded: boolean
}

export interface StrokePoint {
  x: number
  y: number
}

export interface DrawStroke {
  id: string
  color: string
  size: number
  isEraser: boolean
  points: StrokePoint[]
}

export interface PictionaryGuessOption {
  id: string
  prompt: string
  category: string
}

export interface PictionarySession {
  phase: 'select' | 'drawing' | 'awarded'
  drawerId: string
  options: PictionaryPrompt[] // [facil, medio, dificil]
  prompt: PictionaryPrompt | null
  /** 6 shuffled multiple-choice options shown on non-drawers' phones */
  guessOptions: PictionaryGuessOption[]
  wrongGuessIdsByPlayer: Record<string, string[]>
  guessCooldownByPlayer: Record<string, number>
  guessedByPlayerId: string | null
  duration: number
  secondsLeft: number
  timerRunning: boolean
  strokes: DrawStroke[]
  awarded: boolean
}

export interface MimicaSession {
  phase: 'select' | 'acting' | 'summary'
  actorId: string
  playMode: 'single' | 'blitz'
  duration: 60 | 90
  secondsLeft: number
  timerRunning: boolean
  limitPasses: boolean
  passesUsed: number
  options: MimicaCard[]
  currentCard: MimicaCard | null
  guessedCards: MimicaCard[]
  awarded: boolean
}

export interface ImpostorPlayerScore {
  playerId: string
  role: 'impostor' | 'inocente'
  points: number
  reasons: string[]
}

export interface ImpostorVoteOutcome {
  votesByVoter: Record<string, string>
  tally: Record<string, number>
  isTie: boolean
  tiedPlayerIds: string[]
  eliminatedPlayerId: string | null
  eliminatedWasImpostor: boolean
  lastBulletPending: boolean
  lastBulletGuessed: boolean | null
}

export interface ImpostorSession {
  phase: 'config' | 'roles' | 'clues' | 'debate' | 'voting' | 'reveal' | 'summary'
  impostorCount: 1 | 2
  showCategoryHint: boolean
  /** When true, impostors only see their similar word (Undercover style) without being told they are the impostor */
  blindImpostorMode: boolean
  selectedCategory: 'Aleatoria' | ImpostorCategory
  secretWord: ImpostorWord | null
  impostorIds: string[]
  alivePlayerIds: string[]
  eliminatedPlayerIds: string[]
  caughtImpostorIds: string[]
  lastBulletWinnerId: string | null
  confirmedRolePlayerIds: string[]
  turnOrder: string[]
  clueIndex: number
  clueRoundNumber: number
  debateDuration: 60 | 90
  debateSecondsLeft: number
  debateTimerRunning: boolean
  votes: Record<string, string>
  /** Innocents who voted accurately for any impostor across voting rounds of this game */
  correctImpostorVoterIds: string[]
  revealDramaticUntil: number | null
  lastVoteOutcome: ImpostorVoteOutcome | null
  scoreBreakdown: ImpostorPlayerScore[]
  awarded: boolean
}

export interface PreguntadosAnswerRecord {
  optionIndex: number
  answeredAt: number
}

export interface PreguntadosPlayerResult {
  playerId: string
  optionIndex: number | null
  correct: boolean
  isFastest: boolean
  points: number
}

export interface PreguntadosSession {
  phase: 'category' | 'question' | 'reveal'
  activePlayerId: string
  selectedCategory: PreguntadosCategory | null
  question: PreguntadosQuestion | null
  duration: number
  secondsLeft: number
  timerRunning: boolean
  questionStartedAt: number | null
  answersByPlayer: Record<string, PreguntadosAnswerRecord>
  results: PreguntadosPlayerResult[]
  fastestPlayerId: string | null
  chosenOptionIndex: number | null
  answeredByPlayerId: string | null
  wasCorrect: boolean | null
  pointsEarned: number
  awarded: boolean
  turnAdvanced?: boolean
  autoReturnSeconds?: number | null
}

export interface ActiveGameSession {
  gameId: GameId
  cien?: CienSession
  ahorcado?: AhorcadoSession
  pictionary?: PictionarySession
  mimica?: MimicaSession
  impostor?: ImpostorSession
  preguntados?: PreguntadosSession
}

export interface TournamentState {
  screen: ActiveScreen
  activeGame: GameId | null
  mode: TournamentMode
  teamSetupMode?: 'auto' | 'libre'
  teamCount: 2 | 3
  players: Player[]
  teams: Team[]
  currentTurnIndex: number
  usedIds: UsedContentIds
  usedPreguntadosCategories: PreguntadosCategory[]
  lastImpostorIds: string[]
  muted: boolean
  roundsPlayed: number
  history: RoundHistoryEntry[]
  roulette: RouletteState
  session: ActiveGameSession | null
  customIp: string
}

export interface NetworkInfo {
  ip: string
  port: number
  url: string
  candidates: Array<{ name: string; ip: string }>
}

export interface FloatingReaction {
  id: string
  emoji: string
  playerId: string
  playerName: string
  playerIcon: string
  x: number // 10..90%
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
    rulesSummary:
      'Cara a Cara con pulsador en el celu y tablero clásico en la TV. ¡Con 3 X se activa el Robo de Puntos!',
  },
  ahorcado: {
    id: 'ahorcado',
    title: 'Ahorcado',
    shortTitle: 'Ahorcado',
    subtitle: 'Descubrí la palabra antes del sexto error',
    accent: '#10E89A',
    bgTint: 'rgba(16, 232, 154, 0.14)',
    badgeBg: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/35',
    rulesSummary:
      'Elegí palabra secreta desde el celu (o escribí una personalizada) y adiviná tocando letras en tiempo real.',
  },
  pictionary: {
    id: 'pictionary',
    title: 'Pictionary',
    shortTitle: 'Pictionary',
    subtitle: 'Dibujá en tu celular y sale en vivo en la TV',
    accent: '#22D3EE',
    bgTint: 'rgba(34, 211, 238, 0.14)',
    badgeBg: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35',
    rulesSummary:
      'Elegí dificultad en secreto, dibujá con el dedo en la TV y el resto compite por acertar entre 6 opciones en su celu.',
  },
  mimica: {
    id: 'mimica',
    title: 'Dígalo con Mímica',
    shortTitle: 'Mímica',
    subtitle: 'Puro cuerpo, cero palabras',
    accent: '#F472B6',
    bgTint: 'rgba(244, 114, 182, 0.14)',
    badgeBg: 'bg-pink-400/15 text-pink-300 border-pink-400/35',
    rulesSummary:
      'Tu tarjeta secreta solo aparece en tu celular. Jugá 1 tarjeta por turno o Modo Ráfaga con reloj en vivo.',
  },
  impostor: {
    id: 'impostor',
    title: 'El Impostor',
    shortTitle: 'El Impostor',
    subtitle: 'Palabras similares, pistas sueltas y votación secreta',
    accent: '#EF4444',
    bgTint: 'rgba(239, 68, 68, 0.16)',
    badgeBg: 'bg-red-500/20 text-red-300 border-red-500/45',
    rulesSummary:
      'Inocentes reciben una palabra y el Impostor una diferente pero similar. Den pistas de 1 palabra y descubran quién miente.',
  },
  preguntados: {
    id: 'preguntados',
    title: 'Preguntados',
    shortTitle: 'Preguntados',
    subtitle: 'Trivia al azar: Deportes, Historia, Cine y Farándula',
    accent: '#3B82F6',
    bgTint: 'rgba(59, 130, 246, 0.16)',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-400/45',
    rulesSummary:
      'Sale una de las 4 categorías al azar (sin repetir). Respondé desde el celu o la TV y te dice al instante si fue correcta (+20 pts).',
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
