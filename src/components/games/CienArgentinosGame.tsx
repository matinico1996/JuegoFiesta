import {
  AlertTriangle,
  Award,
  Check,
  Eye,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  X,
  Zap,
} from 'lucide-react'
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { CIEN_ARGENTINOS_ROUNDS } from '../../data/cienArgentinos'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { getPlayerTeam } from '../../utils/storage'

interface CienArgentinosGameProps {
  state: TournamentState
}

export function CienArgentinosGame({ state }: CienArgentinosGameProps) {
  const socket = getSocket()
  const session = state.session?.cien

  const [strikeOverlayCount, setStrikeOverlayCount] = useState<number | null>(null)
  const lastStrikeAtRef = useRef<number | null>(session?.lastStrikeAt ?? null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null)
  const [showTvBackup, setShowTvBackup] = useState(false)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  // Trigger dramatic giant red X overlay when a strike arrives from server/phone
  useEffect(() => {
    if (!session?.lastStrikeAt) return
    if (session.lastStrikeAt !== lastStrikeAtRef.current) {
      lastStrikeAtRef.current = session.lastStrikeAt
      setStrikeOverlayCount(Math.max(1, session.strikes))
      const t = window.setTimeout(() => setStrikeOverlayCount(null), 1150)
      return () => window.clearTimeout(t)
    }
  }, [session?.lastStrikeAt, session?.strikes])

  // Auto-suggest rival team when Steal phase activates
  useEffect(() => {
    if (session?.stealActive && state.mode === 'teams' && state.teams.length > 1) {
      const rivalIdx = (state.currentTurnIndex + 1) % state.teams.length
      setSelectedWinnerId(state.teams[rivalIdx].id)
    }
  }, [session?.stealActive, state.mode, state.teams, state.currentTurnIndex])

  const pot = useMemo(() => {
    if (!session?.round) return 0
    return session.revealedIndices.reduce(
      (sum, idx) => sum + (session.round?.answers[idx]?.points ?? 0),
      0
    )
  }, [session])

  if (!session) return null

  const conductor = state.players.find((p) => p.id === session.conductorId)
  const challengerA = state.players.find((p) => p.id === session.challengerIds[0])
  const challengerB = state.players.find((p) => p.id === session.challengerIds[1])
  const buzzerWinner = session.buzzerWinnerId
    ? state.players.find((p) => p.id === session.buzzerWinnerId)
    : null

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({
          id: p.id,
          name: `${p.icon} ${p.name}`,
          color: '#F5C451',
        }))

  const handleHostSearch = (e: FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    socket.emit(
      'cien:search-reveal',
      { query: searchQuery },
      (res?: { ok: boolean; index?: number; answer?: { text: string; points: number } }) => {
        if (res?.ok && res.answer) {
          setSearchFeedback(`¡Destapada #${(res.index ?? 0) + 1}: ${res.answer.text} (+${res.answer.points})!`)
          setSearchQuery('')
        } else {
          setSearchFeedback(`"${searchQuery.trim()}" no coincide. ¿Sumamos un strike?`)
        }
      }
    )
  }

  // --- PHASE 1: SELECT QUESTION FROM CONDUCTOR PHONE ---
  if (session.phase === 'select') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="party-card-gold rounded-3xl p-7 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-1 text-xs font-extrabold tracking-widest text-amber-300 uppercase">
            100 Argentinos Dicen · Fase de Selección
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-amber-300/60 bg-amber-400/15 text-6xl shadow-xl">
              {conductor?.icon ?? '🎤'}
            </div>
            <h1 className="mt-4 font-display text-3xl font-black text-white sm:text-5xl">
              {conductor?.name ?? 'El conductor'} está eligiendo la pregunta
            </h1>
            <p className="mt-2 flex items-center gap-2 text-base text-amber-200 sm:text-lg">
              <Smartphone className="h-5 w-5" />
              <span>Tiene 4 opciones secretas en su celular</span>
            </p>
          </div>

          {/* Change conductor quickly */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase">Cambiar conductor:</span>
            {state.players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => socket.emit('cien:set-conductor', { playerId: p.id })}
                className={`cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  p.id === session.conductorId
                    ? 'border-amber-300 bg-amber-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.icon} {p.name}
              </button>
            ))}
          </div>

          {/* TV Backup: Choose directly on TV */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={() => setShowTvBackup((v) => !v)}
              className="cursor-pointer text-xs font-bold text-slate-400 underline underline-offset-4 hover:text-amber-300"
            >
              {showTvBackup
                ? 'Ocultar respaldo de TV'
                : 'Respaldo TV: elegir pregunta desde la pantalla'}
            </button>

            {showTvBackup && (
              <div className="mt-4 space-y-3 text-left">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {session.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => socket.emit('cien:select-round', { roundId: opt.id })}
                      className="cursor-pointer rounded-2xl border border-amber-400/30 bg-[#0A1124] p-4 text-left transition hover:border-amber-300 hover:bg-amber-400/10"
                    >
                      <div className="text-[11px] font-bold text-amber-300 uppercase">
                        {opt.category}
                      </div>
                      <div className="mt-1 font-display text-base font-bold text-white">
                        {opt.question}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => socket.emit('cien:reroll-options')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Ver otras 4 preguntas</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // --- PHASE 2: CARA A CARA (PULSADOR EN CELULARES) ---
  if (session.phase === 'buzzer' && session.round) {
    const teamA = challengerA ? getPlayerTeam(challengerA.id, state.teams) : undefined
    const teamB = challengerB ? getPlayerTeam(challengerB.id, state.teams) : undefined

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="party-card-gold rounded-3xl p-6 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/50 bg-rose-500/20 px-4 py-1 text-xs font-extrabold tracking-widest text-rose-200 uppercase">
            <Zap className="h-4 w-4" />
            <span>Cara a Cara · Pulsador en vivo</span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-black text-white sm:text-4xl">
            “{session.round.question}”
          </h1>

          {/* Two Challengers Face-Off */}
          <div className="mt-8 grid items-center gap-4 sm:grid-cols-3">
            {[
              { p: challengerA, team: teamA },
              { p: null, team: null },
              { p: challengerB, team: teamB },
            ].map((slot, idx) => {
              if (idx === 1) {
                return (
                  <div key="vs" className="font-display text-4xl font-black text-amber-300">
                    VS
                  </div>
                )
              }
              if (!slot.p) return <div key={idx} />
              const isWinner = buzzerWinner?.id === slot.p.id
              const isLoser = Boolean(buzzerWinner) && !isWinner
              return (
                <div
                  key={slot.p.id}
                  className={`rounded-3xl border-2 p-6 transition ${
                    isWinner
                      ? 'scale-105 border-amber-300 bg-amber-400/20 shadow-[0_0_40px_rgba(245,196,81,0.35)]'
                      : isLoser
                        ? 'border-white/5 bg-white/[0.02] opacity-40'
                        : 'border-white/15 bg-[#0A1124]/85'
                  }`}
                >
                  <div className="text-6xl">{slot.p.icon}</div>
                  <div className="mt-2 font-display text-3xl font-black text-white">
                    {slot.p.name}
                  </div>
                  {slot.team && state.mode === 'teams' && (
                    <div
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold text-slate-950"
                      style={{ backgroundColor: slot.team.color }}
                    >
                      {slot.team.name}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {buzzerWinner ? (
            <div className="mt-8 rounded-3xl border-2 border-emerald-400/60 bg-emerald-500/15 p-6">
              <div className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
                ¡Pulsador más rápido!
              </div>
              <div className="mt-2 font-display text-4xl font-black text-white">
                {buzzerWinner.icon} ¡{buzzerWinner.name} tocó primero!
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => socket.emit('cien:go-to-board')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-8 py-4 font-display text-xl font-black text-slate-950 shadow-xl transition hover:brightness-110"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Ir al Tablero</span>
                </button>
                <button
                  type="button"
                  onClick={() => socket.emit('cien:reset-buzzer')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Repetir pulsador</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-col items-center gap-3">
              <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 px-6 py-3 font-display text-xl font-black text-rose-200">
                ¡Toquen el botón rojo “¡YO SÉ!” en sus celulares!
              </div>
              <button
                type="button"
                onClick={() => socket.emit('cien:go-to-board')}
                className="cursor-pointer text-xs font-semibold text-slate-400 underline underline-offset-4 hover:text-amber-300"
              >
                Saltar Cara a Cara e ir directo al tablero
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // --- PHASE 3: MAIN BOARD ---
  const round = session.round
  if (!round) return null

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6">
      {/* Giant Red X Strike Overlay */}
      {strikeOverlayCount !== null && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-rose-950/35 backdrop-blur-[2px]"
          aria-live="assertive"
        >
          <div className="animate-strike-slam flex items-center gap-4 sm:gap-7">
            {Array.from({ length: strikeOverlayCount }).map((_, idx) => (
              <div
                key={idx}
                className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-rose-300 bg-rose-600 shadow-[0_0_55px_rgba(244,63,94,0.85)] sm:h-40 sm:w-40"
              >
                <X className="h-20 w-20 stroke-[3.5] text-white sm:h-28 sm:w-28" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Banner */}
      <div className="party-card-gold rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
              100 Argentinos Dicen
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
              {round.category}
            </span>
            {conductor && (
              <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-200">
                Conductor: {conductor.icon} {conductor.name}
              </span>
            )}
            <span className="text-xs text-slate-400">
              ({state.usedIds.cienArgentinos.length}/{CIEN_ARGENTINOS_ROUNDS.length})
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-amber-300/45 bg-[#080E1E] px-5 py-2 shadow-inner">
            <span className="text-xs font-bold tracking-wider text-amber-200/80 uppercase">
              Pozo de la ronda
            </span>
            <span className="font-display text-4xl font-black tabular-nums text-amber-300">
              {pot}
            </span>
          </div>
        </div>

        <h1 className="mt-4 text-center font-display text-2xl font-black leading-tight text-white sm:text-4xl">
          “{round.question}”
        </h1>

        {/* Strikes & Steal Banner */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Strikes:
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((slot) => {
                const active = session.strikes >= slot
                return (
                  <div
                    key={slot}
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 transition ${
                      active
                        ? 'border-rose-400 bg-rose-600 text-white shadow-lg shadow-rose-600/35'
                        : 'border-white/15 bg-white/5 text-slate-600'
                    }`}
                  >
                    <X className="h-7 w-7 stroke-[3]" />
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => socket.emit('cien:strike')}
              disabled={session.strikes >= 3}
              className="ml-1 cursor-pointer rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-rose-500 disabled:opacity-40"
            >
              + Error (X)
            </button>
            {session.strikes > 0 && (
              <button
                type="button"
                onClick={() => socket.emit('cien:clear-strikes')}
                className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Limpiar X
              </button>
            )}
          </div>

          {session.stealActive && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-400/50 bg-rose-500/20 px-4 py-2 text-rose-100">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
              <div className="text-sm font-extrabold">
                ¡3 STRIKES! FASE DE ROBO DE PUNTOS
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Flip Cards Board */}
      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        {round.answers.map((answer, idx) => {
          const isGuessed = session.revealedIndices.includes(idx)
          const isPostRevealed = session.postRevealIndices.includes(idx)
          const isFlipped = isGuessed || isPostRevealed

          return (
            <button
              key={idx}
              type="button"
              onClick={() => socket.emit('cien:reveal', { index: idx })}
              className="flip-perspective h-20 w-full cursor-pointer text-left focus:outline-none sm:h-24"
            >
              <div className={`flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                <div className="flip-face flex items-center justify-between rounded-2xl border-2 border-amber-400/35 bg-gradient-to-b from-[#162447] to-[#0D1630] px-5 shadow-lg transition hover:border-amber-300/75">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/15 font-display text-2xl font-black text-amber-300">
                    {idx + 1}
                  </span>
                  <span className="font-display text-sm font-bold tracking-widest text-slate-400 uppercase">
                    Oculta
                  </span>
                  <span className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/10 bg-black/30 font-display text-lg font-bold text-slate-500">
                    ??
                  </span>
                </div>

                <div
                  className={`flip-face flip-face-back flex items-center justify-between rounded-2xl border-2 px-5 shadow-xl ${
                    isPostRevealed
                      ? 'border-slate-500/50 bg-slate-800/90'
                      : 'border-amber-300 bg-gradient-to-r from-[#1D2D59] to-[#132042]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3 pr-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-lg font-black ${
                        isPostRevealed
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="line-clamp-2 font-display text-base font-extrabold leading-tight text-white sm:text-lg">
                        {answer.text}
                      </div>
                      {isPostRevealed && (
                        <div className="text-[11px] font-semibold text-slate-400">
                          Revelada al finalizar (no suma al pozo)
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className={`flex h-12 min-w-[3.5rem] shrink-0 items-center justify-center rounded-xl px-3 font-display text-2xl font-black tabular-nums ${
                      isPostRevealed
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {answer.points}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* TV Backup Host Panel */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="party-card rounded-3xl p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-white">
              Controles de respaldo en TV (sin spoilers)
            </h2>
            <button
              type="button"
              onClick={() => socket.emit('cien:reveal-all')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Mostrar todas al finalizar</span>
            </button>
          </div>

          <form onSubmit={handleHostSearch} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar palabra clave para destapar en el tablero..."
                className="w-full rounded-xl border border-white/15 bg-[#080E1E] py-2.5 pr-3 pl-10 text-sm font-medium text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              Buscar
            </button>
          </form>
          {searchFeedback && (
            <div className="mt-2 text-xs font-semibold text-amber-200">{searchFeedback}</div>
          )}
        </div>

        <div className="party-card rounded-3xl p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-base font-bold text-white">
              Asignar pozo ({pot} pts)
            </h2>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {recipients.map((rec) => {
              const selected = rec.id === selectedWinnerId
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedWinnerId(rec.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                    selected
                      ? 'border-amber-300 bg-amber-400/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: rec.color }}
                  />
                  <span>{rec.name}</span>
                  {selected && <Check className="h-4 w-4 text-amber-300" />}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {session.phase !== 'awarded' ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    socket.emit('cien:award', { targetId: selectedWinnerId, returnToHub: true })
                  }
                  disabled={pot <= 0 || !selectedWinnerId}
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-3 font-display text-sm font-black text-slate-950 disabled:opacity-40"
                >
                  Asignar y volver a Ruleta
                </button>
                <button
                  type="button"
                  onClick={() =>
                    socket.emit('cien:award', { targetId: selectedWinnerId, returnToHub: false })
                  }
                  disabled={pot <= 0 || !selectedWinnerId}
                  className="cursor-pointer rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-3 text-xs font-bold text-amber-200 disabled:opacity-40"
                >
                  Asignar y seguir
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => socket.emit('cien:next-round')}
                className="w-full cursor-pointer rounded-xl bg-emerald-400 px-4 py-3 font-display text-base font-black text-slate-950"
              >
                ¡Pozo asignado! Nueva pregunta →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
