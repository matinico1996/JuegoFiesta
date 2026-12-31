import express from 'express'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const STATE_FILE = path.join(ROOT_DIR, 'estado-partida.json')

const PORT = Number(process.env.PORT) || 3000

// Load shared JSON data banks (single source of truth with frontend)
function loadJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8'))
}

const AVATARS_DATA = loadJson('src/data/avatars.json')
const CIEN_ROUNDS = loadJson('src/data/cienArgentinos.json')
const AHORCADO_ENTRIES = loadJson('src/data/ahorcado.json')
const PICTIONARY_PROMPTS = loadJson('src/data/pictionary.json')
const MIMICA_CARDS = loadJson('src/data/mimica.json')

const FIXED_PLAYERS = AVATARS_DATA.fixedPlayers
const ICON_POOL = AVATARS_DATA.icons

const DEFAULT_TEAM_NAMES = ['Equipo Dorado', 'Equipo Turquesa', 'Equipo Coral']
const DEFAULT_TEAM_COLORS = ['#F5B82E', '#22D3EE', '#FF5C8A']

const ROULETTE_SEGMENTS = [
  'cien-argentinos',
  'ahorcado',
  'pictionary',
  'mimica',
  'cien-argentinos',
  'ahorcado',
  'pictionary',
  'mimica',
]

// --- Helper functions ---

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function normalizeSpanish(text) {
  return String(text || '')
    .toUpperCase()
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ')
    .trim()
}

function buildBalancedTeams(players, teamCount, existingTeams = [], doShuffle = false) {
  const ordered = doShuffle ? shuffle(players) : [...players]
  const teams = Array.from({ length: teamCount }, (_, i) => ({
    id: `team-${i + 1}`,
    name: existingTeams[i]?.name || DEFAULT_TEAM_NAMES[i] || `Equipo ${i + 1}`,
    color: existingTeams[i]?.color || DEFAULT_TEAM_COLORS[i % DEFAULT_TEAM_COLORS.length],
    playerIds: [],
    score: existingTeams[i]?.score ?? 0,
    currentPlayerIndex: 0,
  }))
  ordered.forEach((p, idx) => {
    teams[idx % teamCount].playerIds.push(p.id)
  })
  return teams
}

function createInitialState() {
  const icons = shuffle(ICON_POOL)
  const players = FIXED_PLAYERS.map((name, idx) => ({
    id: `p-${idx + 1}`,
    name,
    icon: icons[idx % icons.length],
    score: 0,
    claimed: false,
    online: false,
  }))

  return {
    screen: 'setup',
    activeGame: null,
    mode: 'teams',
    teamCount: 2,
    players,
    teams: buildBalancedTeams(players, 2),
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
    roulette: {
      spinning: false,
      spinId: 0,
      targetSegmentIndex: null,
      selectedGame: null,
      triggeredByPlayerId: null,
    },
    session: null,
    customIp: '',
  }
}

function loadPersistedState() {
  try {
    if (!fs.existsSync(STATE_FILE)) return createInitialState()
    const raw = fs.readFileSync(STATE_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed.players) || parsed.players.length !== FIXED_PLAYERS.length) {
      return createInitialState()
    }
    const base = createInitialState()
    // Preserve claimed status & icons, reset live socket online status on server boot
    const players = parsed.players.map((p, idx) => ({
      ...base.players[idx],
      ...p,
      online: false,
    }))
    return {
      ...base,
      ...parsed,
      players,
      usedIds: { ...base.usedIds, ...(parsed.usedIds || {}) },
      roulette: {
        ...base.roulette,
        ...(parsed.roulette || {}),
        spinning: false,
      },
      // Pause running timers cleanly after a server restart
      session: parsed.session
        ? {
            ...parsed.session,
            pictionary: parsed.session.pictionary
              ? { ...parsed.session.pictionary, timerRunning: false }
              : undefined,
            mimica: parsed.session.mimica
              ? { ...parsed.session.mimica, timerRunning: false }
              : undefined,
          }
        : null,
    }
  } catch (err) {
    console.warn('[Ruleta] No se pudo leer estado-partida.json, creando partida nueva:', err.message)
    return createInitialState()
  }
}

let state = loadPersistedState()
let saveTimer = null

function persistState(immediate = false) {
  const write = () => {
    try {
      const tmp = `${STATE_FILE}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8')
      fs.renameSync(tmp, STATE_FILE)
    } catch (err) {
      console.error('[Ruleta] Error guardando estado-partida.json:', err.message)
    }
  }

  if (immediate) {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    write()
    return
  }

  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    write()
  }, 150)
}

function getActiveTurnPlayerId() {
  if (state.mode === 'teams' && state.teams.length > 0) {
    const team = state.teams[state.currentTurnIndex % state.teams.length]
    if (team && team.playerIds.length > 0) {
      return team.playerIds[team.currentPlayerIndex % team.playerIds.length]
    }
  }
  const player = state.players[state.currentTurnIndex % Math.max(1, state.players.length)]
  return player ? player.id : state.players[0].id
}

function getRivalTurnPlayerId() {
  if (state.mode === 'teams' && state.teams.length > 1) {
    const rivalTeam = state.teams[(state.currentTurnIndex + 1) % state.teams.length]
    if (rivalTeam && rivalTeam.playerIds.length > 0) {
      return rivalTeam.playerIds[rivalTeam.currentPlayerIndex % rivalTeam.playerIds.length]
    }
  }
  const nextIdx = (state.currentTurnIndex + 1) % Math.max(1, state.players.length)
  return state.players[nextIdx]?.id || state.players[0].id
}

function pickConductorId(excludeIds) {
  const excluded = new Set(excludeIds)
  // Prefer an online claimed player who isn't one of the two Face-off challengers
  const onlineCandidate = state.players.find((p) => !excluded.has(p.id) && p.online)
  if (onlineCandidate) return onlineCandidate.id
  const claimedCandidate = state.players.find((p) => !excluded.has(p.id) && p.claimed)
  if (claimedCandidate) return claimedCandidate.id
  const anyOther = state.players.find((p) => !excluded.has(p.id))
  return anyOther ? anyOther.id : state.players[0].id
}

function pickUnusedList(bank, usedIds, count, extraExclude = []) {
  const used = new Set([...usedIds, ...extraExclude])
  const available = bank.filter((item) => !used.has(item.id))
  if (available.length >= count) {
    return shuffle(available).slice(0, count)
  }
  // If fewer than count remain, return remaining unused first
  if (available.length > 0) {
    return shuffle(available)
  }
  // If bank completely exhausted, allow reshuffling bank
  return shuffle(bank).slice(0, count)
}

function pickPictionaryOptions(excludeIds = []) {
  const used = new Set([...state.usedIds.pictionary, ...excludeIds])
  const pickByDiff = (diff) => {
    const pool = PICTIONARY_PROMPTS.filter((p) => p.difficulty === diff && !used.has(p.id))
    const fallback = PICTIONARY_PROMPTS.filter((p) => p.difficulty === diff)
    const source = pool.length > 0 ? pool : fallback
    return source[Math.floor(Math.random() * source.length)]
  }
  return [pickByDiff('facil'), pickByDiff('medio'), pickByDiff('dificil')].filter(Boolean)
}

function createGameSession(gameId) {
  const activePlayerId = getActiveTurnPlayerId()
  const rivalPlayerId = getRivalTurnPlayerId()

  if (gameId === 'cien-argentinos') {
    const challengers = [activePlayerId, rivalPlayerId]
    const conductorId = pickConductorId(challengers)
    return {
      gameId,
      cien: {
        phase: 'select',
        conductorId,
        challengerIds: challengers,
        options: pickUnusedList(CIEN_ROUNDS, state.usedIds.cienArgentinos, 4),
        round: null,
        buzzerWinnerId: null,
        buzzerLockedAt: null,
        revealedIndices: [],
        postRevealIndices: [],
        strikes: 0,
        stealActive: false,
        lastStrikeAt: null,
        awardedToName: null,
        awardedPoints: 0,
      },
    }
  }

  if (gameId === 'ahorcado') {
    // Rival player proposes the word for the active team/player to guess
    const proposerId = rivalPlayerId
    return {
      gameId,
      ahorcado: {
        phase: 'select',
        proposerId,
        options: pickUnusedList(AHORCADO_ENTRIES, state.usedIds.ahorcado, 3),
        entry: null,
        isCustom: false,
        guessedLetters: [],
        lastGuess: null,
        outcome: null,
        awarded: false,
      },
    }
  }

  if (gameId === 'pictionary') {
    return {
      gameId,
      pictionary: {
        phase: 'select',
        drawerId: activePlayerId,
        options: pickPictionaryOptions(),
        prompt: null,
        duration: 60,
        secondsLeft: 60,
        timerRunning: false,
        strokes: [],
        awarded: false,
      },
    }
  }

  // mimica
  return {
    gameId: 'mimica',
    mimica: {
      phase: 'select',
      actorId: activePlayerId,
      playMode: 'blitz',
      duration: 60,
      secondsLeft: 60,
      timerRunning: false,
      limitPasses: true,
      passesUsed: 0,
      options: pickUnusedList(MIMICA_CARDS, state.usedIds.mimica, 3),
      currentCard: null,
      guessedCards: [],
      awarded: false,
    },
  }
}

// --- Network IP detection (macOS-first: en0 prioritized, virtuals filtered) ---

const VIRTUAL_PREFIXES = [
  'utun',
  'awdl',
  'llw',
  'bridge',
  'lo',
  'docker',
  'br-',
  'veth',
  'vmnet',
  'tailscale',
  'wg',
  'tun',
  'anpi',
]

function detectLocalNetworkInfo() {
  const nets = os.networkInterfaces()
  const candidates = []

  for (const [ifaceName, addrs] of Object.entries(nets)) {
    if (!addrs) continue
    const lowerName = ifaceName.toLowerCase()
    const isVirtual = VIRTUAL_PREFIXES.some((prefix) => lowerName.startsWith(prefix))
    if (isVirtual) continue

    for (const addr of addrs) {
      const isIPv4 = addr.family === 'IPv4' || addr.family === 4
      if (!isIPv4 || addr.internal) continue
      if (addr.address === '127.0.0.1' || addr.address.startsWith('169.254.')) continue
      candidates.push({ name: ifaceName, ip: addr.address })
    }
  }

  // Score interfaces: en0 (macOS Wi-Fi) highest, then en1, wlan0, then RFC1918 private ranges
  const scoreInterface = ({ name, ip }) => {
    let score = 0
    const lower = name.toLowerCase()
    if (lower === 'en0') score += 100
    else if (lower === 'en1') score += 80
    else if (lower.startsWith('wlan') || lower.startsWith('wi-fi')) score += 75
    else if (lower.startsWith('eth')) score += 50
    if (ip.startsWith('192.168.')) score += 30
    else if (ip.startsWith('10.')) score += 20
    else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) score += 15
    return score
  }

  candidates.sort((a, b) => scoreInterface(b) - scoreInterface(a))

  const detectedIp = candidates[0]?.ip || '127.0.0.1'
  const ip = state.customIp && state.customIp.trim() ? state.customIp.trim() : detectedIp
  return {
    ip,
    detectedIp,
    port: PORT,
    url: `http://${ip}:${PORT}/mando`,
    candidates,
  }
}

// --- Express + Socket.io Server Setup ---

const app = express()
app.use(express.json())

app.get('/api/network-info', (_req, res) => {
  res.json(detectLocalNetworkInfo())
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, playersConnected: state.players.filter((p) => p.online).length })
})

// Serve Vite production build when present
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get(/^\/(?!api|socket\.io).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

const httpServer = http.createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: true,
    methods: ['GET', 'POST'],
  },
})

// Track active phone sockets per player
const socketToPlayerId = new Map()
const playerIdToSocketId = new Map()

function broadcastState(immediatePersist = false) {
  persistState(immediatePersist)
  io.emit('state:sync', state)
}

function emitSfx(payload) {
  io.emit('sfx:event', payload)
}

function awardPointsAndAdvance(targetId, points, returnToHub) {
  const gameId = state.activeGame || 'cien-argentinos'
  let winnerName = 'Jugador'

  if (state.mode === 'teams' && state.teams.length > 0) {
    const activeTeamIdx = state.currentTurnIndex % state.teams.length
    state.teams = state.teams.map((t, idx) => {
      const isTarget = t.id === targetId
      if (isTarget) winnerName = t.name
      const nextPlayerIndex =
        idx === activeTeamIdx && t.playerIds.length > 0
          ? (t.currentPlayerIndex + 1) % t.playerIds.length
          : t.currentPlayerIndex
      return {
        ...t,
        score: isTarget ? t.score + points : t.score,
        currentPlayerIndex: nextPlayerIndex,
      }
    })
    state.currentTurnIndex = (state.currentTurnIndex + 1) % state.teams.length
  } else {
    state.players = state.players.map((p) => {
      if (p.id === targetId) {
        winnerName = `${p.icon} ${p.name}`
        return { ...p, score: p.score + points }
      }
      return p
    })
    state.currentTurnIndex = (state.currentTurnIndex + 1) % Math.max(1, state.players.length)
  }

  state.roundsPlayed += 1
  if (points > 0) {
    state.history = [
      {
        id: `hist-${Date.now()}`,
        gameId,
        winnerName,
        points,
        timestamp: Date.now(),
      },
      ...state.history.slice(0, 29),
    ]
  }

  if (returnToHub) {
    state.screen = 'hub'
    state.activeGame = null
    state.session = null
    state.roulette.selectedGame = null
    state.roulette.spinning = false
  }

  emitSfx({ type: points > 0 ? 'victory' : 'card-flip', confetti: points > 0 ? 'normal' : null })
  broadcastState(true)
}

// --- Authoritative 1-second server clock for Pictionary & Mímica ---

setInterval(() => {
  if (state.screen !== 'game' || !state.session) return

  if (state.session.pictionary && state.session.pictionary.timerRunning) {
    const pic = state.session.pictionary
    if (pic.secondsLeft <= 1) {
      pic.secondsLeft = 0
      pic.timerRunning = false
      emitSfx({ type: 'time-up' })
      broadcastState()
    } else {
      pic.secondsLeft -= 1
      if (pic.secondsLeft <= 10 && pic.secondsLeft > 0) {
        emitSfx({ type: 'tick', secondsLeft: pic.secondsLeft })
      }
      io.emit('timer:tick', {
        gameId: 'pictionary',
        secondsLeft: pic.secondsLeft,
        timerRunning: pic.timerRunning,
      })
    }
  }

  if (state.session.mimica && state.session.mimica.timerRunning) {
    const mim = state.session.mimica
    if (mim.secondsLeft <= 1) {
      mim.secondsLeft = 0
      mim.timerRunning = false
      mim.phase = 'summary'
      emitSfx({ type: 'time-up' })
      broadcastState()
    } else {
      mim.secondsLeft -= 1
      if (mim.secondsLeft <= 10 && mim.secondsLeft > 0) {
        emitSfx({ type: 'tick', secondsLeft: mim.secondsLeft })
      }
      io.emit('timer:tick', {
        gameId: 'mimica',
        secondsLeft: mim.secondsLeft,
        timerRunning: mim.timerRunning,
      })
    }
  }
}, 1000)

// --- Socket.io Connection & Event Handlers ---

io.on('connection', (socket) => {
  // Send immediate full state snapshot on connect
  socket.emit('state:sync', state)

  // --- Player Identity & Avatar Events ---

  socket.on('player:claim', ({ playerId, reconnect } = {}, ack) => {
    const player = state.players.find((p) => p.id === playerId)
    if (!player) {
      ack?.({ ok: false, error: 'Jugador no encontrado.' })
      return
    }

    const existingSocketId = playerIdToSocketId.get(playerId)
    const existingSocketAlive = existingSocketId && io.sockets.sockets.has(existingSocketId)

    // Block claiming if another live phone owns this name (unless explicit reconnect of same player)
    if (player.claimed && existingSocketAlive && existingSocketId !== socket.id && !reconnect) {
      ack?.({ ok: false, error: 'Ese nombre ya fue elegido por otro celular.' })
      return
    }

    // Release any previous player held by this same socket
    const prevPlayerId = socketToPlayerId.get(socket.id)
    if (prevPlayerId && prevPlayerId !== playerId) {
      const prevPlayer = state.players.find((p) => p.id === prevPlayerId)
      if (prevPlayer) {
        prevPlayer.claimed = false
        prevPlayer.online = false
      }
      playerIdToSocketId.delete(prevPlayerId)
    }

    player.claimed = true
    player.online = true
    socketToPlayerId.set(socket.id, playerId)
    playerIdToSocketId.set(playerId, socket.id)

    ack?.({ ok: true, playerId })
    if (!reconnect) {
      emitSfx({ type: 'card-flip' })
    }
    broadcastState(true)
  })

  socket.on('player:release', ({ playerId } = {}) => {
    const targetId = playerId || socketToPlayerId.get(socket.id)
    if (!targetId) return
    const player = state.players.find((p) => p.id === targetId)
    if (!player) return

    player.claimed = false
    player.online = false

    const boundSocketId = playerIdToSocketId.get(targetId)
    if (boundSocketId) {
      socketToPlayerId.delete(boundSocketId)
      playerIdToSocketId.delete(targetId)
      io.to(boundSocketId).emit('player:released', { playerId: targetId })
    }
    broadcastState(true)
  })

  socket.on('player:reroll-icon', ({ playerId } = {}) => {
    const targetId = playerId || socketToPlayerId.get(socket.id)
    const player = state.players.find((p) => p.id === targetId)
    if (!player) return

    const usedIcons = new Set(state.players.map((p) => p.icon))
    const available = ICON_POOL.filter((ic) => !usedIcons.has(ic))
    if (available.length === 0) return

    player.icon = available[Math.floor(Math.random() * available.length)]
    emitSfx({ type: 'key' })
    broadcastState(true)
  })

  socket.on('host:reroll-all-icons', () => {
    const icons = shuffle(ICON_POOL)
    state.players = state.players.map((p, idx) => ({
      ...p,
      icon: icons[idx % icons.length],
    }))
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  // --- Setup & Navigation Events ---

  socket.on('host:update-setup', (patch = {}) => {
    if (patch.mode === 'teams' || patch.mode === 'individual') {
      state.mode = patch.mode
    }
    if (patch.teamCount === 2 || patch.teamCount === 3) {
      state.teamCount = patch.teamCount
      state.teams = buildBalancedTeams(state.players, state.teamCount, state.teams, false)
    }
    if (Array.isArray(patch.teams)) {
      state.teams = patch.teams
    }
    if (typeof patch.muted === 'boolean') {
      state.muted = patch.muted
    }
    if (typeof patch.customIp === 'string') {
      state.customIp = patch.customIp.trim()
    }
    broadcastState(true)
  })

  socket.on('host:shuffle-teams', () => {
    state.teams = buildBalancedTeams(state.players, state.teamCount, state.teams, true)
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('host:start-tournament', () => {
    state.screen = 'hub'
    state.activeGame = null
    state.session = null
    state.roulette.selectedGame = null
    state.roulette.spinning = false
    emitSfx({ type: 'correct' })
    broadcastState(true)
  })

  socket.on('host:go-to-hub', () => {
    state.screen = 'hub'
    state.activeGame = null
    state.session = null
    state.roulette.selectedGame = null
    state.roulette.spinning = false
    broadcastState(true)
  })

  socket.on('host:go-to-setup', () => {
    state.screen = 'setup'
    state.activeGame = null
    state.session = null
    broadcastState(true)
  })

  socket.on('host:select-turn', ({ index } = {}) => {
    const count = state.mode === 'teams' ? state.teams.length : state.players.length
    if (typeof index === 'number' && count > 0) {
      state.currentTurnIndex = ((index % count) + count) % count
      broadcastState(true)
    }
  })

  socket.on('host:cycle-turn', () => {
    const count = state.mode === 'teams' ? state.teams.length : state.players.length
    if (count > 0) {
      state.currentTurnIndex = (state.currentTurnIndex + 1) % count
      broadcastState(true)
    }
  })

  socket.on('host:rotate-team-player', ({ teamId } = {}) => {
    state.teams = state.teams.map((t) =>
      t.id === teamId && t.playerIds.length > 0
        ? { ...t, currentPlayerIndex: (t.currentPlayerIndex + 1) % t.playerIds.length }
        : t
    )
    broadcastState(true)
  })

  socket.on('host:finish-tournament', () => {
    state.screen = 'podium'
    state.activeGame = null
    state.session = null
    emitSfx({ type: 'victory', confetti: 'grand' })
    broadcastState(true)
  })

  // Rematch: reset scores & decks while keeping all 11 linked phones & icons intact!
  socket.on('host:replay-same-players', () => {
    state.screen = 'hub'
    state.activeGame = null
    state.session = null
    state.currentTurnIndex = 0
    state.roundsPlayed = 0
    state.history = []
    state.players = state.players.map((p) => ({ ...p, score: 0 }))
    state.teams = state.teams.map((t) => ({ ...t, score: 0, currentPlayerIndex: 0 }))
    state.usedIds = {
      cienArgentinos: [],
      ahorcado: [],
      pictionary: [],
      mimica: [],
    }
    state.roulette = {
      spinning: false,
      spinId: state.roulette.spinId + 1,
      targetSegmentIndex: null,
      selectedGame: null,
      triggeredByPlayerId: null,
    }
    emitSfx({ type: 'correct' })
    broadcastState(true)
  })

  socket.on('host:reset-tournament', () => {
    const muted = state.muted
    const customIp = state.customIp
    state = createInitialState()
    state.muted = muted
    state.customIp = customIp

    // Notify all phones to return to name selection cleanly
    for (const [sockId, pid] of socketToPlayerId.entries()) {
      io.to(sockId).emit('player:released', { playerId: pid })
    }
    socketToPlayerId.clear()
    playerIdToSocketId.clear()

    broadcastState(true)
  })

  // --- Roulette Hub Events ---

  socket.on('roulette:spin', () => {
    if (state.screen !== 'hub' || state.roulette.spinning) return
    const targetSegmentIndex = Math.floor(Math.random() * ROULETTE_SEGMENTS.length)
    const callerPlayerId = socketToPlayerId.get(socket.id) || null
    state.roulette = {
      spinning: true,
      spinId: state.roulette.spinId + 1,
      targetSegmentIndex,
      selectedGame: null,
      triggeredByPlayerId: callerPlayerId,
    }
    broadcastState()
  })

  socket.on('roulette:spin-complete', ({ spinId } = {}) => {
    if (!state.roulette.spinning) return
    if (spinId && spinId !== state.roulette.spinId) return
    const idx = state.roulette.targetSegmentIndex ?? 0
    state.roulette.spinning = false
    state.roulette.selectedGame = ROULETTE_SEGMENTS[idx % ROULETTE_SEGMENTS.length]
    emitSfx({ type: 'correct' })
    broadcastState()
  })

  socket.on('game:launch', ({ gameId } = {}) => {
    if (!['cien-argentinos', 'ahorcado', 'pictionary', 'mimica'].includes(gameId)) return
    state.screen = 'game'
    state.activeGame = gameId
    state.roulette.spinning = false
    state.roulette.selectedGame = null
    state.session = createGameSession(gameId)
    broadcastState(true)
  })

  // =========================================================================
  // GAME A: 100 ARGENTINOS DICEN
  // =========================================================================

  socket.on('cien:set-conductor', ({ playerId } = {}) => {
    if (!state.session?.cien || !playerId) return
    state.session.cien.conductorId = playerId
    broadcastState()
  })

  socket.on('cien:reroll-options', () => {
    const cien = state.session?.cien
    if (!cien || cien.phase !== 'select') return
    const currentIds = cien.options.map((o) => o.id)
    cien.options = pickUnusedList(CIEN_ROUNDS, state.usedIds.cienArgentinos, 4, currentIds)
    broadcastState()
  })

  socket.on('cien:select-round', ({ roundId } = {}) => {
    const cien = state.session?.cien
    if (!cien) return
    const round =
      cien.options.find((r) => r.id === roundId) || CIEN_ROUNDS.find((r) => r.id === roundId)
    if (!round) return
    if (!state.usedIds.cienArgentinos.includes(round.id)) {
      state.usedIds.cienArgentinos.push(round.id)
    }
    cien.round = round
    cien.phase = 'buzzer'
    cien.buzzerWinnerId = null
    cien.buzzerLockedAt = null
    cien.revealedIndices = []
    cien.postRevealIndices = []
    cien.strikes = 0
    cien.stealActive = false
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('cien:buzz', ({ playerId } = {}) => {
    const cien = state.session?.cien
    if (!cien || cien.phase !== 'buzzer' || cien.buzzerWinnerId) return
    const senderId = playerId || socketToPlayerId.get(socket.id)
    if (!senderId) return
    // Validate millisecond-first buzz
    cien.buzzerWinnerId = senderId
    cien.buzzerLockedAt = Date.now()
    emitSfx({ type: 'buzzer-win' })
    broadcastState()
  })

  socket.on('cien:reset-buzzer', () => {
    const cien = state.session?.cien
    if (!cien) return
    cien.phase = 'buzzer'
    cien.buzzerWinnerId = null
    cien.buzzerLockedAt = null
    broadcastState()
  })

  socket.on('cien:go-to-board', () => {
    const cien = state.session?.cien
    if (!cien || !cien.round) return
    cien.phase = 'board'
    broadcastState()
  })

  socket.on('cien:reveal', ({ index } = {}) => {
    const cien = state.session?.cien
    if (!cien || !cien.round) return
    if (index < 0 || index >= cien.round.answers.length) return
    if (cien.revealedIndices.includes(index) || cien.postRevealIndices.includes(index)) return
    cien.revealedIndices.push(index)
    emitSfx({ type: 'card-flip' })
    setTimeout(() => emitSfx({ type: 'correct' }), 90)
    broadcastState()
  })

  socket.on('cien:search-reveal', ({ query } = {}, ack) => {
    const cien = state.session?.cien
    if (!cien || !cien.round) return
    const q = normalizeSpanish(query)
    if (q.length < 2) {
      ack?.({ ok: false })
      return
    }
    const idx = cien.round.answers.findIndex((ans, i) => {
      if (cien.revealedIndices.includes(i) || cien.postRevealIndices.includes(i)) return false
      const normText = normalizeSpanish(ans.text)
      if (normText.includes(q) || q.includes(normText)) return true
      return ans.keywords.some((kw) => {
        const nkw = normalizeSpanish(kw)
        return nkw.includes(q) || q.includes(nkw)
      })
    })
    if (idx >= 0) {
      cien.revealedIndices.push(idx)
      emitSfx({ type: 'card-flip' })
      setTimeout(() => emitSfx({ type: 'correct' }), 90)
      broadcastState()
      ack?.({ ok: true, index: idx, answer: cien.round.answers[idx] })
    } else {
      ack?.({ ok: false })
    }
  })

  socket.on('cien:strike', () => {
    const cien = state.session?.cien
    if (!cien) return
    cien.strikes = Math.min(3, cien.strikes + 1)
    cien.lastStrikeAt = Date.now()
    if (cien.strikes >= 3) {
      cien.stealActive = true
    }
    emitSfx({ type: 'wrong' })
    broadcastState()
  })

  socket.on('cien:clear-strikes', () => {
    const cien = state.session?.cien
    if (!cien) return
    cien.strikes = 0
    cien.stealActive = false
    broadcastState()
  })

  socket.on('cien:activate-steal', () => {
    const cien = state.session?.cien
    if (!cien) return
    cien.strikes = 3
    cien.stealActive = true
    cien.lastStrikeAt = Date.now()
    emitSfx({ type: 'wrong' })
    broadcastState()
  })

  socket.on('cien:reveal-all', () => {
    const cien = state.session?.cien
    if (!cien || !cien.round) return
    const remaining = cien.round.answers
      .map((_, i) => i)
      .filter((i) => !cien.revealedIndices.includes(i) && !cien.postRevealIndices.includes(i))
    cien.postRevealIndices.push(...remaining)
    emitSfx({ type: 'card-flip' })
    broadcastState()
  })

  socket.on('cien:award', ({ targetId, returnToHub } = {}) => {
    const cien = state.session?.cien
    if (!cien || !cien.round || !targetId) return
    const pot = cien.revealedIndices.reduce(
      (sum, idx) => sum + (cien.round.answers[idx]?.points || 0),
      0
    )
    if (pot <= 0) return
    cien.phase = 'awarded'
    cien.awardedPoints = pot
    const rec =
      state.mode === 'teams'
        ? state.teams.find((t) => t.id === targetId)?.name
        : state.players.find((p) => p.id === targetId)?.name
    cien.awardedToName = rec || 'Ganador'
    awardPointsAndAdvance(targetId, pot, Boolean(returnToHub))
  })

  socket.on('cien:next-round', () => {
    state.session = createGameSession('cien-argentinos')
    broadcastState()
  })

  // =========================================================================
  // GAME B: AHORCADO
  // =========================================================================

  socket.on('ahorcado:set-proposer', ({ playerId } = {}) => {
    if (!state.session?.ahorcado || !playerId) return
    state.session.ahorcado.proposerId = playerId
    broadcastState()
  })

  socket.on('ahorcado:reroll-options', () => {
    const ah = state.session?.ahorcado
    if (!ah || ah.phase !== 'select') return
    const currentIds = ah.options.map((o) => o.id)
    ah.options = pickUnusedList(AHORCADO_ENTRIES, state.usedIds.ahorcado, 3, currentIds)
    broadcastState()
  })

  socket.on('ahorcado:select-entry', ({ entryId } = {}) => {
    const ah = state.session?.ahorcado
    if (!ah) return
    const entry =
      ah.options.find((e) => e.id === entryId) || AHORCADO_ENTRIES.find((e) => e.id === entryId)
    if (!entry) return
    if (!state.usedIds.ahorcado.includes(entry.id)) {
      state.usedIds.ahorcado.push(entry.id)
    }
    ah.entry = entry
    ah.isCustom = false
    ah.phase = 'playing'
    ah.guessedLetters = []
    ah.lastGuess = null
    ah.outcome = null
    ah.awarded = false
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('ahorcado:custom-word', ({ word, category } = {}) => {
    const ah = state.session?.ahorcado
    if (!ah) return
    const cleaned = normalizeSpanish(word).replace(/[^A-ZÑ ]/g, '').replace(/\s+/g, ' ').trim()
    if (cleaned.replace(/ /g, '').length < 2) return
    ah.entry = {
      id: `custom-${Date.now()}`,
      word: cleaned,
      category: String(category || '').trim() || 'Palabra personalizada',
    }
    ah.isCustom = true
    ah.phase = 'playing'
    ah.guessedLetters = []
    ah.lastGuess = null
    ah.outcome = null
    ah.awarded = false
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('ahorcado:guess', ({ letter } = {}) => {
    const ah = state.session?.ahorcado
    if (!ah || ah.phase !== 'playing' || !ah.entry) return
    const norm = normalizeSpanish(letter)
    if (!/^[A-ZÑ]$/.test(norm)) return
    if (ah.guessedLetters.includes(norm)) return

    ah.guessedLetters.push(norm)
    const targetWord = normalizeSpanish(ah.entry.word)
    const targetLetters = new Set([...targetWord].filter((ch) => /[A-ZÑ]/.test(ch)))
    const correct = targetLetters.has(norm)
    const byPlayerId = socketToPlayerId.get(socket.id) || null

    ah.lastGuess = { letter: norm, correct, byPlayerId, at: Date.now() }

    const wrongCount = ah.guessedLetters.filter((l) => !targetLetters.has(l)).length
    const solved = [...targetLetters].every((l) => ah.guessedLetters.includes(l))

    if (solved) {
      ah.phase = 'finished'
      ah.outcome = 'won'
      emitSfx({ type: 'victory', confetti: 'normal' })
    } else if (wrongCount >= 6) {
      ah.phase = 'finished'
      ah.outcome = 'lost'
      emitSfx({ type: 'time-up' })
    } else {
      emitSfx({ type: correct ? 'correct' : 'wrong' })
    }
    broadcastState()
  })

  socket.on('ahorcado:award', ({ targetId, points, returnToHub } = {}) => {
    const ah = state.session?.ahorcado
    if (!ah || !targetId) return
    ah.awarded = true
    awardPointsAndAdvance(targetId, Number(points) || 30, Boolean(returnToHub))
  })

  socket.on('ahorcado:next-round', () => {
    state.session = createGameSession('ahorcado')
    broadcastState()
  })

  // =========================================================================
  // GAME C: PICTIONARY (LIVE NORMALIZED CANVAS + FLOATING REACTIONS)
  // =========================================================================

  socket.on('pictionary:set-drawer', ({ playerId } = {}) => {
    if (!state.session?.pictionary || !playerId) return
    state.session.pictionary.drawerId = playerId
    broadcastState()
  })

  socket.on('pictionary:reroll-options', () => {
    const pic = state.session?.pictionary
    if (!pic || pic.phase !== 'select') return
    const currentIds = pic.options.map((o) => o.id)
    pic.options = pickPictionaryOptions(currentIds)
    broadcastState()
  })

  socket.on('pictionary:select-prompt', ({ promptId } = {}) => {
    const pic = state.session?.pictionary
    if (!pic) return
    const prompt =
      pic.options.find((p) => p.id === promptId) ||
      PICTIONARY_PROMPTS.find((p) => p.id === promptId)
    if (!prompt) return
    if (!state.usedIds.pictionary.includes(prompt.id)) {
      state.usedIds.pictionary.push(prompt.id)
    }
    pic.prompt = prompt
    pic.phase = 'drawing'
    pic.strokes = []
    pic.secondsLeft = pic.duration
    pic.timerRunning = true
    pic.awarded = false
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('pictionary:set-duration', ({ duration } = {}) => {
    const pic = state.session?.pictionary
    if (!pic || ![45, 60, 90].includes(Number(duration))) return
    pic.duration = Number(duration)
    pic.secondsLeft = pic.duration
    pic.timerRunning = false
    broadcastState()
  })

  socket.on('pictionary:toggle-timer', () => {
    const pic = state.session?.pictionary
    if (!pic || pic.phase !== 'drawing') return
    if (pic.secondsLeft <= 0) pic.secondsLeft = pic.duration
    pic.timerRunning = !pic.timerRunning
    broadcastState()
  })

  socket.on('pictionary:reset-timer', () => {
    const pic = state.session?.pictionary
    if (!pic) return
    pic.timerRunning = false
    pic.secondsLeft = pic.duration
    broadcastState()
  })

  socket.on('pictionary:stroke-start', ({ stroke } = {}) => {
    const pic = state.session?.pictionary
    if (!pic || !stroke || !stroke.id) return
    pic.strokes.push(stroke)
    socket.broadcast.emit('pictionary:stroke-start', { stroke })
  })

  socket.on('pictionary:stroke-points', ({ strokeId, points } = {}) => {
    const pic = state.session?.pictionary
    if (!pic || !strokeId || !Array.isArray(points) || points.length === 0) return
    const target = pic.strokes.find((s) => s.id === strokeId)
    if (target) {
      target.points.push(...points)
    }
    socket.broadcast.emit('pictionary:stroke-points', { strokeId, points })
  })

  socket.on('pictionary:undo', () => {
    const pic = state.session?.pictionary
    if (!pic || pic.strokes.length === 0) return
    pic.strokes.pop()
    io.emit('pictionary:strokes-sync', { strokes: pic.strokes })
    persistState()
  })

  socket.on('pictionary:clear', () => {
    const pic = state.session?.pictionary
    if (!pic) return
    pic.strokes = []
    io.emit('pictionary:strokes-sync', { strokes: [] })
    persistState()
  })

  socket.on('pictionary:reaction', ({ emoji } = {}) => {
    const allowed = ['👏', '😂', '🔥', '🤯', '🤔', '🎨']
    if (!allowed.includes(emoji)) return
    const senderId = socketToPlayerId.get(socket.id)
    const player = state.players.find((p) => p.id === senderId)
    io.emit('pictionary:reaction', {
      id: `react-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      playerId: player?.id || 'tv',
      playerName: player?.name || 'Fiesta',
      playerIcon: player?.icon || '🎉',
      x: 12 + Math.floor(Math.random() * 76),
    })
  })

  socket.on('pictionary:award', ({ targetId, returnToHub } = {}) => {
    const pic = state.session?.pictionary
    if (!pic || !pic.prompt) return
    const winnerId =
      targetId ||
      (state.mode === 'teams'
        ? state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id
        : state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id)
    if (!winnerId) return
    pic.timerRunning = false
    pic.phase = 'awarded'
    pic.awarded = true
    awardPointsAndAdvance(winnerId, pic.prompt.points, Boolean(returnToHub))
  })

  socket.on('pictionary:next-round', () => {
    state.session = createGameSession('pictionary')
    broadcastState()
  })

  // =========================================================================
  // GAME D: DÍGALO CON MÍMICA
  // =========================================================================

  socket.on('mimica:set-actor', ({ playerId } = {}) => {
    if (!state.session?.mimica || !playerId) return
    state.session.mimica.actorId = playerId
    broadcastState()
  })

  socket.on('mimica:config', ({ playMode, duration, limitPasses } = {}) => {
    const mim = state.session?.mimica
    if (!mim) return
    if (playMode === 'single' || playMode === 'blitz') mim.playMode = playMode
    if (duration === 60 || duration === 90) {
      mim.duration = duration
      if (!mim.timerRunning) mim.secondsLeft = duration
    }
    if (typeof limitPasses === 'boolean') mim.limitPasses = limitPasses
    broadcastState()
  })

  socket.on('mimica:reroll-options', () => {
    const mim = state.session?.mimica
    if (!mim || mim.phase !== 'select') return
    const currentIds = mim.options.map((o) => o.id)
    mim.options = pickUnusedList(MIMICA_CARDS, state.usedIds.mimica, 3, currentIds)
    broadcastState()
  })

  socket.on('mimica:select-card', ({ cardId, random } = {}) => {
    const mim = state.session?.mimica
    if (!mim) return
    let card = null
    if (random) {
      card = pickUnusedList(MIMICA_CARDS, state.usedIds.mimica, 1)[0]
    } else {
      card = mim.options.find((c) => c.id === cardId) || MIMICA_CARDS.find((c) => c.id === cardId)
    }
    if (!card) return
    if (!state.usedIds.mimica.includes(card.id)) {
      state.usedIds.mimica.push(card.id)
    }
    mim.currentCard = card
    mim.phase = 'acting'
    mim.secondsLeft = mim.duration
    mim.timerRunning = true
    mim.passesUsed = 0
    mim.guessedCards = []
    mim.awarded = false
    emitSfx({ type: 'card-flip' })
    broadcastState(true)
  })

  socket.on('mimica:toggle-timer', () => {
    const mim = state.session?.mimica
    if (!mim || mim.phase !== 'acting') return
    if (mim.secondsLeft <= 0) mim.secondsLeft = mim.duration
    mim.timerRunning = !mim.timerRunning
    broadcastState()
  })

  socket.on('mimica:guessed', () => {
    const mim = state.session?.mimica
    if (!mim || mim.phase !== 'acting' || !mim.currentCard) return
    mim.guessedCards.push(mim.currentCard)
    emitSfx({ type: 'correct', confetti: mim.playMode === 'single' ? 'normal' : null })

    if (mim.playMode === 'single') {
      mim.timerRunning = false
      mim.phase = 'summary'
    } else {
      const next = pickUnusedList(MIMICA_CARDS, state.usedIds.mimica, 1, [mim.currentCard.id])[0]
      if (next && !state.usedIds.mimica.includes(next.id)) {
        state.usedIds.mimica.push(next.id)
      }
      mim.currentCard = next || null
      if (!mim.currentCard) {
        mim.timerRunning = false
        mim.phase = 'summary'
      }
    }
    broadcastState(true)
  })

  socket.on('mimica:pass', () => {
    const mim = state.session?.mimica
    if (!mim || mim.phase !== 'acting' || !mim.currentCard) return
    if (mim.limitPasses && mim.passesUsed >= 2) return
    mim.passesUsed += 1
    const next = pickUnusedList(MIMICA_CARDS, state.usedIds.mimica, 1, [mim.currentCard.id])[0]
    if (next && !state.usedIds.mimica.includes(next.id)) {
      state.usedIds.mimica.push(next.id)
    }
    mim.currentCard = next || null
    emitSfx({ type: 'key' })
    broadcastState(true)
  })

  socket.on('mimica:end-turn', () => {
    const mim = state.session?.mimica
    if (!mim) return
    mim.timerRunning = false
    mim.phase = 'summary'
    broadcastState()
  })

  socket.on('mimica:award', ({ targetId, returnToHub } = {}) => {
    const mim = state.session?.mimica
    if (!mim) return
    const winnerId =
      targetId ||
      (state.mode === 'teams'
        ? state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id
        : state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id)
    if (!winnerId) return
    const points = mim.guessedCards.length * 10
    mim.awarded = true
    awardPointsAndAdvance(winnerId, points, Boolean(returnToHub))
  })

  socket.on('mimica:next-round', () => {
    state.session = createGameSession('mimica')
    broadcastState()
  })

  // --- Disconnect Cleanup (keep claimed=true for instant auto-reconnect on phone wake) ---

  socket.on('disconnect', () => {
    const pid = socketToPlayerId.get(socket.id)
    if (!pid) return
    socketToPlayerId.delete(socket.id)
    if (playerIdToSocketId.get(pid) === socket.id) {
      playerIdToSocketId.delete(pid)
      const player = state.players.find((p) => p.id === pid)
      if (player) {
        player.online = false
        broadcastState()
      }
    }
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  const net = detectLocalNetworkInfo()
  console.log('\n🎆  RULETA DE AÑO NUEVO — SERVIDOR MULTIJUGADOR LOCAL')
  console.log(`📺  Vista TV (en esta Mac):  http://localhost:${PORT}`)
  console.log(`📱  Mando Celulares (Wi-Fi): ${net.url}`)
  if (net.candidates.length > 1) {
    console.log(
      `🌐  Interfaces detectadas:   ${net.candidates.map((c) => `${c.name}=${c.ip}`).join(', ')}`
    )
  }
  console.log(`💾  Respaldo automático:     ${STATE_FILE}\n`)
})
