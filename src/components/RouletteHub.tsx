import {
  Brain,
  ChevronRight,
  Drama,
  HelpCircle,
  Palette,
  Play,
  RefreshCw,
  Skull,
  Smartphone,
  Sparkles,
  UserCheck,
  VenetianMask,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { GAMES_META, type GameId, type TournamentState } from '../types/game'
import { soundEngine } from '../utils/sound'
import { getActiveTeamPlayer } from '../utils/storage'

interface RouletteHubProps {
  state: TournamentState
  onSpinRequest: () => void
  onSpinComplete: (spinId: number) => void
  onLaunchGame: (gameId: GameId) => void
  onRotateTeamPlayer: (teamId: string) => void
  onCycleTurn: () => void
}

interface WheelSegment {
  gameId: GameId
  label: string
  emoji: string
  color: string
  darkText?: boolean
}

// 6 equal 60° slices matching server/index.js ROULETTE_SEGMENTS
const SEGMENTS: WheelSegment[] = [
  { gameId: 'cien-argentinos', label: '100 Arg.', emoji: '📋', color: '#F5B82E', darkText: true },
  { gameId: 'ahorcado', label: 'Ahorcado', emoji: '🪢', color: '#10E89A', darkText: true },
  { gameId: 'impostor', label: 'El Impostor', emoji: '🕵️', color: '#DC2626', darkText: false },
  { gameId: 'pictionary', label: 'Pictionary', emoji: '🎨', color: '#22D3EE', darkText: true },
  { gameId: 'mimica', label: 'Mímica', emoji: '🎭', color: '#F472B6', darkText: true },
  { gameId: 'preguntados', label: 'Preguntados', emoji: '🧠', color: '#2563EB', darkText: false },
]

const SLICE_DEG = 360 / SEGMENTS.length // 60 deg
const BULB_COUNT = 24

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`
}

function GameIcon({ gameId, className }: { gameId: GameId; className?: string }) {
  switch (gameId) {
    case 'cien-argentinos':
      return <HelpCircle className={className} />
    case 'ahorcado':
      return <Skull className={className} />
    case 'pictionary':
      return <Palette className={className} />
    case 'mimica':
      return <Drama className={className} />
    case 'impostor':
      return <VenetianMask className={className} />
    case 'preguntados':
      return <Brain className={className} />
  }
}

function getSegmentAtAngle(deg: number): number {
  const normalized = ((360 - (deg % 360)) + 360) % 360
  return Math.floor(normalized / SLICE_DEG) % SEGMENTS.length
}

export function RouletteHub({
  state,
  onSpinRequest,
  onSpinComplete,
  onLaunchGame,
  onRotateTeamPlayer,
  onCycleTurn,
}: RouletteHubProps) {
  const [rotation, setRotation] = useState(0)
  const [localSpinning, setLocalSpinning] = useState(false)
  const [showManualPicker, setShowManualPicker] = useState(false)
  const [pointerKick, setPointerKick] = useState(false)

  const rotationRef = useRef(0)
  const lastHandledSpinIdRef = useRef<number>(state.roulette.spinId)
  const rafRef = useRef<number | null>(null)

  const activeTeam =
    state.mode === 'teams'
      ? state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]
      : null
  const activeTeamMember = activeTeam
    ? getActiveTeamPlayer(activeTeam, state.players)
    : null
  const activePlayer =
    state.mode === 'individual'
      ? state.players[state.currentTurnIndex % Math.max(1, state.players.length)]
      : activeTeamMember?.player

  // Animate deterministically to server's chosen targetSegmentIndex whenever a new spin starts
  useEffect(() => {
    const { spinning, spinId, targetSegmentIndex } = state.roulette
    if (!spinning || targetSegmentIndex === null) return
    if (spinId === lastHandledSpinIdRef.current) return
    lastHandledSpinIdRef.current = spinId

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    setLocalSpinning(true)

    const startRot = rotationRef.current
    // Compute final angle that lands cleanly inside the 60° wedge
    const offsetInsideSlice = 12 + Math.random() * 36
    const desiredNormalized = (360 - (targetSegmentIndex * SLICE_DEG + offsetInsideSlice) + 360) % 360
    const currentMod = ((startRot % 360) + 360) % 360
    const deltaToTarget = (desiredNormalized - currentMod + 360) % 360
    const extraFullSpins = (5 + Math.floor(Math.random() * 3)) * 360
    const totalDelta = extraFullSpins + deltaToTarget

    const durationMs = 4600
    const startTime = performance.now()
    let lastSlice = getSegmentAtAngle(startRot)

    const animate = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / durationMs)
      // Realistic easeOutQuart deceleration curve
      const eased = 1 - Math.pow(1 - t, 4)
      const currentAngle = startRot + totalDelta * eased

      rotationRef.current = currentAngle
      setRotation(currentAngle)

      const slice = getSegmentAtAngle(currentAngle)
      if (slice !== lastSlice) {
        lastSlice = slice
        const speedFactor = Math.max(0.75, 1.3 - t * 0.5)
        soundEngine.playWheelTick(speedFactor)
        setPointerKick(true)
        window.setTimeout(() => setPointerKick(false), 70)
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate)
      } else {
        rafRef.current = null
        setLocalSpinning(false)
        onSpinComplete(spinId)
      }
    }

    rafRef.current = requestAnimationFrame(animate)
  }, [state.roulette, onSpinComplete])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  // Keyboard shortcut: Spacebar to spin from TV
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !localSpinning &&
        !state.roulette.spinning &&
        !state.roulette.selectedGame &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLButtonElement
        )
      ) {
        e.preventDefault()
        onSpinRequest()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [localSpinning, state.roulette.spinning, state.roulette.selectedGame, onSpinRequest])

  const isSpinning = localSpinning || state.roulette.spinning
  const selectedMeta = state.roulette.selectedGame
    ? GAMES_META[state.roulette.selectedGame]
    : null
  const triggeredByPlayer = state.roulette.triggeredByPlayerId
    ? state.players.find((p) => p.id === state.roulette.triggeredByPlayerId)
    : null

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Left/Center: Interactive Roulette Wheel */}
        <div className="flex flex-col items-center lg:col-span-7">
          <div className="relative flex items-center justify-center">
            {/* Pointer Flapper at Top */}
            <div
              className="pointer-events-none absolute -top-4 left-1/2 z-20 -translate-x-1/2 transition-transform duration-75"
              style={{
                transformOrigin: '50% 18%',
                transform: `translateX(-50%) rotate(${pointerKick ? '-18deg' : '0deg'})`,
              }}
            >
              <svg
                width="46"
                height="54"
                viewBox="0 0 46 54"
                className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
              >
                <polygon
                  points="23,52 4,10 23,18 42,10"
                  fill="#F5C451"
                  stroke="#0A1022"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle cx="23" cy="14" r="6" fill="#FFFBEB" stroke="#0A1022" strokeWidth="2.5" />
              </svg>
            </div>

            <div className="relative h-[340px] w-[340px] sm:h-[440px] sm:w-[440px] lg:h-[480px] lg:w-[480px]">
              {/* Static outer gold bezel */}
              <svg
                viewBox="0 0 500 500"
                className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_24px_55px_rgba(0,0,0,0.65)]"
              >
                <defs>
                  <linearGradient id="goldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="45%" stopColor="#F5B82E" />
                    <stop offset="100%" stopColor="#B47B0E" />
                  </linearGradient>
                </defs>
                <circle
                  cx="250"
                  cy="250"
                  r="245"
                  fill="#0B1328"
                  stroke="url(#goldRim)"
                  strokeWidth="10"
                />
                {Array.from({ length: BULB_COUNT }).map((_, i) => {
                  const pos = polarToCartesian(250, 250, 232, (i * 360) / BULB_COUNT)
                  const lit = isSpinning
                    ? i % 2 === Math.floor(rotation / 22) % 2
                    : i % 2 === 0
                  return (
                    <circle
                      key={i}
                      cx={pos.x}
                      cy={pos.y}
                      r={lit ? 4.4 : 3.2}
                      fill={lit ? '#FEF08A' : '#785715'}
                    />
                  )
                })}
              </svg>

              {/* Rotating Wheel Disc */}
              <svg
                viewBox="0 0 500 500"
                className="pointer-events-none h-full w-full"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  willChange: isSpinning ? 'transform' : 'auto',
                }}
              >
                {SEGMENTS.map((seg, idx) => {
                  const startAngle = idx * SLICE_DEG
                  const endAngle = startAngle + SLICE_DEG
                  const midAngle = startAngle + SLICE_DEG / 2
                  const emojiPos = polarToCartesian(250, 250, 174, midAngle)
                  const textPos = polarToCartesian(250, 250, 128, midAngle)

                  return (
                    <g key={idx}>
                      <path
                        d={describeSlice(250, 250, 218, startAngle, endAngle)}
                        fill={seg.color}
                        stroke="#090F20"
                        strokeWidth="4"
                      />
                      {(() => {
                        const peg = polarToCartesian(250, 250, 212, startAngle)
                        return (
                          <circle
                            cx={peg.x}
                            cy={peg.y}
                            r="5"
                            fill="#FFFBEB"
                            stroke="#090F20"
                            strokeWidth="2"
                          />
                        )
                      })()}
                      <text
                        x={emojiPos.x}
                        y={emojiPos.y}
                        fontSize="28"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle}, ${emojiPos.x}, ${emojiPos.y})`}
                      >
                        {seg.emoji}
                      </text>
                      <text
                        x={textPos.x}
                        y={textPos.y}
                        fill={seg.darkText ? '#070B16' : '#FFFFFF'}
                        fontSize="16"
                        fontWeight="900"
                        fontFamily="Outfit, system-ui, sans-serif"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                      >
                        {seg.label}
                      </text>
                    </g>
                  )
                })}
              </svg>

              {/* Center Interactive Spin Hub (TV Backup) */}
              <button
                type="button"
                onClick={onSpinRequest}
                disabled={isSpinning}
                aria-label="Girar la ruleta"
                className="group absolute top-1/2 left-1/2 z-10 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-full border-4 border-amber-300 bg-[#0A1022] text-amber-300 shadow-[0_0_30px_rgba(245,196,81,0.45)] transition hover:scale-105 hover:bg-amber-400 hover:text-slate-950 active:scale-95 disabled:cursor-wait disabled:hover:scale-100 sm:h-28 sm:w-28"
              >
                <Sparkles className="h-6 w-6 transition group-hover:rotate-12" />
                <span className="mt-0.5 font-display text-sm font-black tracking-wider uppercase sm:text-base">
                  {isSpinning ? '...' : 'GIRAR'}
                </span>
              </button>
            </div>
          </div>

          {/* Discreet Manual Game Selector below wheel */}
          <div className="relative z-20 mt-6 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setShowManualPicker((v) => !v)}
              className="cursor-pointer text-sm font-semibold text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-amber-300"
            >
              {showManualPicker ? 'Ocultar selector manual' : 'Elegir juego manualmente'}
            </button>

            {showManualPicker && (
              <div className="mt-3 flex flex-wrap justify-center gap-2.5">
                {(Object.keys(GAMES_META) as GameId[]).map((gid) => {
                  const meta = GAMES_META[gid]
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => onLaunchGame(gid)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-bold text-slate-100 transition hover:bg-white/10"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.accent }}
                      />
                      <span>{meta.title}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Turn Info with Player Icon + Spin CTA / Announcement */}
        <div className="space-y-5 lg:col-span-5">
          <div className="party-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Turno Actual · Ronda {state.roundsPlayed + 1}
              </span>
              <button
                type="button"
                onClick={onCycleTurn}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Cambiar turno</span>
              </button>
            </div>

            {activeTeam ? (
              <div className="mt-3">
                <div className="flex items-center gap-3">
                  <span
                    className="h-5 w-5 rounded-full shadow-lg"
                    style={{
                      backgroundColor: activeTeam.color,
                      boxShadow: `0 0 18px ${activeTeam.color}`,
                    }}
                  />
                  <h2 className="font-display text-3xl font-black text-white">
                    {activeTeam.name}
                  </h2>
                </div>

                {activeTeamMember?.player && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-black/30 text-3xl">
                        {activeTeamMember.player.icon}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/80">
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>
                            Pasa ahora ({activeTeamMember.slotNumber}/
                            {activeTeamMember.totalInTeam})
                          </span>
                        </div>
                        <div className="font-display text-2xl font-black text-white">
                          {activeTeamMember.player.name}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRotateTeamPlayer(activeTeam.id)}
                      className="cursor-pointer rounded-xl border border-amber-300/30 bg-black/25 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-black/40"
                    >
                      Siguiente
                    </button>
                  </div>
                )}
              </div>
            ) : (
              activePlayer && (
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-4xl">
                    {activePlayer.icon}
                  </span>
                  <div>
                    <h2 className="font-display text-3xl font-black text-white">
                      {activePlayer.name}
                    </h2>
                    <p className="text-sm text-amber-300">
                      Puntaje actual: <span className="font-bold">{activePlayer.score} pts</span>
                    </p>
                  </div>
                </div>
              )
            )}
          </div>

          {selectedMeta ? (
            <div
              className="party-card-gold rounded-3xl p-6"
              style={{ borderColor: `${selectedMeta.accent}80` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl text-slate-950 shadow-lg"
                  style={{ backgroundColor: selectedMeta.accent }}
                >
                  <GameIcon gameId={selectedMeta.id} className="h-8 w-8" />
                </div>
                <div>
                  <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                    ¡La ruleta eligió!
                  </div>
                  <h3 className="font-display text-3xl font-black text-white">
                    {selectedMeta.title}
                  </h3>
                </div>
              </div>

              <p className="mt-4 text-base leading-relaxed text-slate-200">
                {selectedMeta.rulesSummary}
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onLaunchGame(selectedMeta.id)}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-4 font-display text-xl font-black text-slate-950 shadow-xl transition hover:scale-[1.02] active:scale-[0.99]"
                  style={{ backgroundColor: selectedMeta.accent }}
                >
                  <Play className="h-6 w-6 fill-current" />
                  <span>¡EMPEZAR!</span>
                </button>
                <button
                  type="button"
                  onClick={onSpinRequest}
                  className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 transition hover:bg-white/10"
                >
                  Girar otra vez
                </button>
              </div>
            </div>
          ) : (
            <div className="party-card rounded-3xl p-6">
              {activePlayer && (
                <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2.5 text-sm text-cyan-100">
                  <Smartphone className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    {isSpinning && triggeredByPlayer
                      ? `${triggeredByPlayer.icon} ${triggeredByPlayer.name} disparó la ruleta desde su celular!`
                      : `${activePlayer.icon} ${activePlayer.name} tiene el botón “¡GIRAR LA RULETA!” en su celular`}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onSpinRequest}
                disabled={isSpinning}
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-8 py-5 font-display text-2xl font-black text-slate-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
              >
                <Sparkles className="h-7 w-7" />
                <span>{isSpinning ? '¡Girando...!' : '¡GIRAR RULETA! (TV)'}</span>
              </button>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {(Object.keys(GAMES_META) as GameId[]).map((gid) => {
                  const meta = GAMES_META[gid]
                  return (
                    <div
                      key={gid}
                      className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-950"
                        style={{ backgroundColor: meta.accent }}
                      >
                        <GameIcon gameId={gid} className="h-4 w-4" />
                      </span>
                      <span className="truncate text-sm font-bold text-slate-100">
                        {meta.shortTitle}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {state.history.length > 0 && (
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3">
              <div className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Últimas rondas
              </div>
              <ul className="mt-2 space-y-1.5">
                {state.history.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between text-sm text-slate-300"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <ChevronRight className="h-3.5 w-3.5 text-amber-400" />
                      <span className="font-semibold text-white">{item.winnerName}</span>
                      <span className="text-slate-400">
                        en {GAMES_META[item.gameId].shortTitle}
                      </span>
                    </span>
                    <span className="ml-2 shrink-0 font-display font-bold text-amber-300">
                      +{item.points}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
