import { Award, Check, Keyboard, Lock, RotateCcw, Smartphone } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AHORCADO_ENTRIES } from '../../data/ahorcado'
import type { TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { normalizeSpanish } from '../../utils/storage'

interface AhorcadoGameProps {
  state: TournamentState
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

const MAX_ERRORS = 6

export function AhorcadoGame({ state }: AhorcadoGameProps) {
  const socket = getSocket()
  const session = state.session?.ahorcado

  const [showTvKeyboard, setShowTvKeyboard] = useState(false)
  const [awardPointsValue, setAwardPointsValue] = useState(30)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  const normalizedWord = useMemo(
    () => (session?.entry ? normalizeSpanish(session.entry.word) : ''),
    [session?.entry]
  )

  const uniqueTargetLetters = useMemo(() => {
    const letters = new Set<string>()
    for (const ch of normalizedWord) {
      if (/[A-ZÑ]/.test(ch)) letters.add(ch)
    }
    return letters
  }, [normalizedWord])

  const wrongLetters = useMemo(
    () => (session?.guessedLetters ?? []).filter((l) => !uniqueTargetLetters.has(l)),
    [session?.guessedLetters, uniqueTargetLetters]
  )

  // Suggest rival team if lost
  useEffect(() => {
    if (session?.outcome === 'lost' && state.mode === 'teams' && state.teams.length > 1) {
      const rivalIdx = (state.currentTurnIndex + 1) % state.teams.length
      setSelectedWinnerId(state.teams[rivalIdx].id)
    } else if (session?.outcome === 'won' && state.mode === 'teams') {
      const activeIdx = state.currentTurnIndex % Math.max(1, state.teams.length)
      if (state.teams[activeIdx]) setSelectedWinnerId(state.teams[activeIdx].id)
    }
  }, [session?.outcome, state.mode, state.teams, state.currentTurnIndex])

  // Physical keyboard support on the TV Mac as backup
  useEffect(() => {
    if (!session || session.phase !== 'playing') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key.length === 1) {
        const norm = normalizeSpanish(e.key)
        if (/^[A-ZÑ]$/.test(norm)) {
          e.preventDefault()
          socket.emit('ahorcado:guess', { letter: norm })
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [session, socket])

  if (!session) return null

  const proposer = state.players.find((p) => p.id === session.proposerId)
  const lastGuesser = session.lastGuess?.byPlayerId
    ? state.players.find((p) => p.id === session.lastGuess?.byPlayerId)
    : null

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({
          id: p.id,
          name: `${p.icon} ${p.name}`,
          color: '#10E89A',
        }))

  // --- PHASE 1: SELECT WORD ON PROPOSER PHONE ---
  if (session.phase === 'select') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="party-card rounded-3xl border-emerald-400/35 p-7 text-center sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-4 py-1 text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
            Ahorcado · Palabra Secreta
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-emerald-300/60 bg-emerald-400/15 text-6xl shadow-xl">
              {proposer?.icon ?? '🤫'}
            </div>
            <h1 className="mt-4 font-display text-3xl font-black text-white sm:text-5xl">
              {proposer?.name ?? 'El proponente'} está eligiendo la palabra
            </h1>
            <p className="mt-2 flex items-center gap-2 text-base text-emerald-200 sm:text-lg">
              <Smartphone className="h-5 w-5" />
              <span>Puede elegir entre 3 opciones o escribir una palabra personalizada en su celular</span>
            </p>
          </div>

          {/* Change proposer quickly */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase">¿Quién propone?</span>
            {state.players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => socket.emit('ahorcado:set-proposer', { playerId: p.id })}
                className={`cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  p.id === session.proposerId
                    ? 'border-emerald-300 bg-emerald-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.icon} {p.name}
              </button>
            ))}
          </div>

          {/* TV Backup random start */}
          <div className="mt-7 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => {
                const pick = session.options[0]
                if (pick) socket.emit('ahorcado:select-entry', { entryId: pick.id })
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-5 py-2.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20"
            >
              <Lock className="h-4 w-4" />
              <span>Respaldo TV: lanzar palabra aleatoria sin mirar</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // --- PHASE 2 & 3: PLAYING & FINISHED ---
  const errors = wrongLetters.length
  const isWon = session.outcome === 'won'
  const isLost = session.outcome === 'lost'
  const isFinished = session.phase === 'finished'

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-emerald-300 uppercase">
            Ahorcado
          </span>
          {session.entry && (
            <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-4 py-1 text-sm font-extrabold text-amber-200">
              Pista: {session.entry.category}
            </span>
          )}
          {proposer && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
              Propone: {proposer.icon} {proposer.name}
            </span>
          )}
          {!session.isCustom && (
            <span className="text-xs text-slate-400">
              ({state.usedIds.ahorcado.length}/{AHORCADO_ENTRIES.length})
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowTvKeyboard((v) => !v)}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <Keyboard className="h-4 w-4 text-emerald-300" />
            <span>{showTvKeyboard ? 'Ocultar teclado TV' : 'Teclado respaldo TV'}</span>
          </button>
          <button
            type="button"
            onClick={() => socket.emit('ahorcado:next-round')}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Nueva palabra</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Left: Progressive SVG Hangman */}
        <div className="party-card flex flex-col items-center justify-between rounded-3xl p-6 lg:col-span-4">
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
              Intentos fallidos
            </span>
            <span
              className={`font-display text-2xl font-black tabular-nums ${
                errors >= 4 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {errors} / {MAX_ERRORS}
            </span>
          </div>

          <svg
            viewBox="0 0 240 260"
            className="my-2 h-64 w-60"
            role="img"
            aria-label={`Dibujo del ahorcado con ${errors} de ${MAX_ERRORS} errores`}
          >
            <line x1="25" y1="242" x2="155" y2="242" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
            <line x1="65" y1="242" x2="65" y2="22" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
            <line x1="65" y1="22" x2="165" y2="22" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
            <line x1="65" y1="58" x2="102" y2="22" stroke="#B77E0E" strokeWidth="5" strokeLinecap="round" />
            <line x1="165" y1="22" x2="165" y2="52" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />

            {errors >= 1 && (
              <circle
                cx="165"
                cy="76"
                r="23"
                fill="#0D1630"
                stroke={isLost ? '#FF5C8A' : '#10E89A'}
                strokeWidth="5"
              />
            )}
            {isLost && (
              <g stroke="#FF5C8A" strokeWidth="3" strokeLinecap="round">
                <line x1="154" y1="70" x2="160" y2="76" />
                <line x1="160" y1="70" x2="154" y2="76" />
                <line x1="170" y1="70" x2="176" y2="76" />
                <line x1="176" y1="70" x2="170" y2="76" />
                <path d="M 157 88 Q 165 82 173 88" fill="none" />
              </g>
            )}
            {errors >= 2 && (
              <line x1="165" y1="99" x2="165" y2="162" stroke={isLost ? '#FF5C8A' : '#10E89A'} strokeWidth="5" strokeLinecap="round" />
            )}
            {errors >= 3 && (
              <line x1="165" y1="115" x2="132" y2="145" stroke={isLost ? '#FF5C8A' : '#10E89A'} strokeWidth="5" strokeLinecap="round" />
            )}
            {errors >= 4 && (
              <line x1="165" y1="115" x2="198" y2="145" stroke={isLost ? '#FF5C8A' : '#10E89A'} strokeWidth="5" strokeLinecap="round" />
            )}
            {errors >= 5 && (
              <line x1="165" y1="162" x2="138" y2="205" stroke={isLost ? '#FF5C8A' : '#10E89A'} strokeWidth="5" strokeLinecap="round" />
            )}
            {errors >= 6 && (
              <line x1="165" y1="162" x2="192" y2="205" stroke={isLost ? '#FF5C8A' : '#10E89A'} strokeWidth="5" strokeLinecap="round" />
            )}
          </svg>

          <div className="min-h-[2rem] w-full text-center">
            {wrongLetters.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-1.5">
                {wrongLetters.map((l) => (
                  <span
                    key={l}
                    className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-0.5 font-display text-base font-black text-rose-200 line-through"
                  >
                    {l}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-400">Sin errores todavía</span>
            )}
          </div>
        </div>

        {/* Right: Word Tiles + Live Phone Status / Backup Keyboard / Award */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          <div className="party-card flex min-h-[220px] flex-col items-center justify-center rounded-3xl p-6">
            <div className="flex flex-wrap justify-center gap-x-7 gap-y-4">
              {normalizedWord.split(' ').map((wordChunk, wIdx) => (
                <div key={wIdx} className="flex flex-wrap justify-center gap-1.5 sm:gap-2.5">
                  {wordChunk.split('').map((ch, cIdx) => {
                    const isLetter = /[A-ZÑ]/.test(ch)
                    const isRevealed =
                      !isLetter || session.guessedLetters.includes(ch) || isFinished
                    const missedOnLoss =
                      isLost && isLetter && !session.guessedLetters.includes(ch)

                    return (
                      <span
                        key={cIdx}
                        className={`flex h-14 w-11 items-center justify-center rounded-xl border-b-4 font-display text-3xl font-black transition sm:h-18 sm:w-14 sm:text-4xl ${
                          missedOnLoss
                            ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                            : isRevealed
                              ? 'border-emerald-400 bg-emerald-400/15 text-white'
                              : 'border-slate-500 bg-[#0A1124] text-transparent'
                        }`}
                      >
                        {isRevealed ? ch : '_'}
                      </span>
                    )
                  })}
                </div>
              ))}
            </div>

            {session.lastGuess && !isFinished && (
              <div
                className={`mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-bold ${
                  session.lastGuess.correct
                    ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                <span>
                  {lastGuesser ? `${lastGuesser.icon} ${lastGuesser.name}` : 'TV'} tocó la{' '}
                  <strong className="font-display text-base">{session.lastGuess.letter}</strong> —{' '}
                  {session.lastGuess.correct ? '¡Acierto!' : 'No está'}
                </span>
              </div>
            )}

            {isFinished && session.entry && (
              <div
                className={`mt-6 rounded-2xl border px-6 py-3 text-center font-display text-2xl font-black ${
                  isWon
                    ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                    : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                }`}
              >
                {isWon
                  ? '¡PALABRA ADIVINADA! Excelente jugada.'
                  : `¡Sin intentos! La palabra era: ${session.entry.word}`}
              </div>
            )}
          </div>

          {!isFinished ? (
            showTvKeyboard ? (
              <div className="party-card rounded-3xl p-4 sm:p-5">
                <div className="space-y-2">
                  {KEYBOARD_ROWS.map((row, rIdx) => (
                    <div key={rIdx} className="flex flex-wrap justify-center gap-1.5">
                      {row.map((letter) => {
                        const used = session.guessedLetters.includes(letter)
                        const isHit = used && uniqueTargetLetters.has(letter)
                        const isMiss = used && !uniqueTargetLetters.has(letter)
                        return (
                          <button
                            key={letter}
                            type="button"
                            disabled={used}
                            onClick={() => socket.emit('ahorcado:guess', { letter })}
                            className={`flex h-12 min-w-[2.4rem] flex-1 cursor-pointer items-center justify-center rounded-xl border font-display text-lg font-black transition sm:max-w-[3.3rem] ${
                              isHit
                                ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                                : isMiss
                                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-400/50'
                                  : 'border-white/15 bg-[#121D3A] text-white hover:bg-emerald-400/15'
                            } disabled:cursor-default`}
                          >
                            {letter}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="party-card flex items-center justify-between gap-4 rounded-3xl p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                    <Smartphone className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold text-white">
                      ¡Toquen letras desde los celulares!
                    </div>
                    <p className="text-sm text-slate-400">
                      El teclado A–Z con Ñ ya está activo en todos los mandos (o escribí con el teclado de la Mac).
                    </p>
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="party-card-gold rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-amber-300" />
                  <h3 className="font-display text-xl font-bold text-white">
                    Asignar puntos de la ronda
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {[20, 30, 50].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setAwardPointsValue(pts)}
                      className={`cursor-pointer rounded-lg px-3 py-1 text-sm font-extrabold transition ${
                        awardPointsValue === pts
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/10 text-slate-200 hover:bg-white/15'
                      }`}
                    >
                      +{pts} pts
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {recipients.map((rec) => {
                  const selected = rec.id === selectedWinnerId
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedWinnerId(rec.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                        selected
                          ? 'border-emerald-300 bg-emerald-400/20 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: rec.color }}
                      />
                      <span>{rec.name}</span>
                      {selected && <Check className="h-4 w-4 text-emerald-300" />}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {!session.awarded ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        socket.emit('ahorcado:award', {
                          targetId: selectedWinnerId,
                          points: awardPointsValue,
                          returnToHub: true,
                        })
                      }
                      className="flex-1 cursor-pointer rounded-xl bg-emerald-400 px-5 py-3.5 font-display text-lg font-black text-slate-950 transition hover:brightness-110"
                    >
                      Sumar +{awardPointsValue} y volver a Ruleta
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        socket.emit('ahorcado:award', {
                          targetId: selectedWinnerId,
                          points: awardPointsValue,
                          returnToHub: false,
                        })
                      }
                      className="cursor-pointer rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-5 py-3.5 text-sm font-bold text-emerald-200 hover:bg-emerald-400/25"
                    >
                      Sumar y jugar otra
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => socket.emit('ahorcado:next-round')}
                    className="w-full cursor-pointer rounded-xl bg-amber-400 px-5 py-3.5 font-display text-lg font-black text-slate-950"
                  >
                    ¡Puntos sumados! Siguiente palabra →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
