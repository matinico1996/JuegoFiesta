import {
  Award,
  Check,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { AHORCADO_ENTRIES, type AhorcadoEntry } from '../../data/ahorcado'
import type { TournamentState } from '../../types/game'
import { launchConfetti } from '../../utils/confetti'
import { soundEngine } from '../../utils/sound'
import { normalizeSpanish, pickUnusedItem } from '../../utils/storage'

interface AhorcadoGameProps {
  state: TournamentState
  onMarkUsed: (id: string) => void
  onResetDeck: () => void
  onAwardPoints: (targetId: string, points: number, returnToHub: boolean) => void
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

const MAX_ERRORS = 6

export function AhorcadoGame({
  state,
  onMarkUsed,
  onResetDeck,
  onAwardPoints,
}: AhorcadoGameProps) {
  const [entry, setEntry] = useState<AhorcadoEntry | null>(() =>
    pickUnusedItem(AHORCADO_ENTRIES, state.usedIds.ahorcado)
  )
  const [isCustomWord, setIsCustomWord] = useState(false)
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customSecret, setCustomSecret] = useState('')
  const [customClue, setCustomClue] = useState('')
  const [revealSecretInput, setRevealSecretInput] = useState(false)

  const [guessedLetters, setGuessedLetters] = useState<string[]>([])
  const [awardPointsValue, setAwardPointsValue] = useState(30)
  const [awarded, setAwarded] = useState(false)
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>(() => {
    if (state.mode === 'teams') {
      return state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]?.id ?? ''
    }
    return state.players[state.currentTurnIndex % Math.max(1, state.players.length)]?.id ?? ''
  })

  useEffect(() => {
    if (entry && !isCustomWord && !state.usedIds.ahorcado.includes(entry.id)) {
      onMarkUsed(entry.id)
    }
  }, [entry, isCustomWord, state.usedIds.ahorcado, onMarkUsed])

  const normalizedWord = useMemo(() => {
    return entry ? normalizeSpanish(entry.word) : ''
  }, [entry])

  const uniqueTargetLetters = useMemo(() => {
    const letters = new Set<string>()
    for (const ch of normalizedWord) {
      if (/[A-ZÑ]/.test(ch)) letters.add(ch)
    }
    return letters
  }, [normalizedWord])

  const wrongLetters = useMemo(
    () => guessedLetters.filter((l) => !uniqueTargetLetters.has(l)),
    [guessedLetters, uniqueTargetLetters]
  )

  const errors = wrongLetters.length
  const isWon =
    uniqueTargetLetters.size > 0 &&
    Array.from(uniqueTargetLetters).every((l) => guessedLetters.includes(l))
  const isLost = errors >= MAX_ERRORS && !isWon
  const isFinished = isWon || isLost

  // Auto-suggest rival team if lost
  useEffect(() => {
    if (isLost && state.mode === 'teams' && state.teams.length > 1) {
      const rivalIdx = (state.currentTurnIndex + 1) % state.teams.length
      setSelectedWinnerId(state.teams[rivalIdx].id)
    }
  }, [isLost, state.mode, state.teams, state.currentTurnIndex])

  const handleGuess = useCallback(
    (rawLetter: string) => {
      if (!entry || isFinished || showCustomForm) return
      const letter = normalizeSpanish(rawLetter)
      if (!/^[A-ZÑ]$/.test(letter)) return
      if (guessedLetters.includes(letter)) return

      const nextGuessed = [...guessedLetters, letter]
      setGuessedLetters(nextGuessed)

      if (uniqueTargetLetters.has(letter)) {
        const solvedNow = Array.from(uniqueTargetLetters).every((l) =>
          nextGuessed.includes(l)
        )
        if (solvedNow) {
          soundEngine.playVictory()
          launchConfetti('normal')
        } else {
          soundEngine.playCorrect()
        }
      } else {
        const nextErrs = wrongLetters.length + 1
        if (nextErrs >= MAX_ERRORS) {
          soundEngine.playTimeUp()
        } else {
          soundEngine.playWrong()
        }
      }
    },
    [entry, isFinished, showCustomForm, guessedLetters, uniqueTargetLetters, wrongLetters.length]
  )

  // Physical keyboard support (A-Z + Ñ)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showCustomForm || isFinished) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key.length === 1) {
        const norm = normalizeSpanish(e.key)
        if (/^[A-ZÑ]$/.test(norm)) {
          e.preventDefault()
          handleGuess(norm)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleGuess, showCustomForm, isFinished])

  const startRandomRound = () => {
    const next = pickUnusedItem(AHORCADO_ENTRIES, state.usedIds.ahorcado)
    setEntry(next)
    setIsCustomWord(false)
    setShowCustomForm(false)
    setGuessedLetters([])
    setAwarded(false)
    if (state.mode === 'teams') {
      const active = state.teams[state.currentTurnIndex % Math.max(1, state.teams.length)]
      if (active) setSelectedWinnerId(active.id)
    } else {
      const active = state.players[state.currentTurnIndex % Math.max(1, state.players.length)]
      if (active) setSelectedWinnerId(active.id)
    }
  }

  const handleStartCustomWord = (e: FormEvent) => {
    e.preventDefault()
    const cleaned = normalizeSpanish(customSecret).replace(/[^A-ZÑ ]/g, '').replace(/\s+/g, ' ').trim()
    if (cleaned.length < 2) return
    setEntry({
      id: `custom-${Date.now()}`,
      word: cleaned,
      category: customClue.trim() || 'Palabra personalizada',
    })
    setIsCustomWord(true)
    setShowCustomForm(false)
    setCustomSecret('')
    setCustomClue('')
    setRevealSecretInput(false)
    setGuessedLetters([])
    setAwarded(false)
    soundEngine.playCardFlip()
  }

  const handleAward = (returnToHub: boolean) => {
    if (!selectedWinnerId) return
    setAwarded(true)
    soundEngine.playVictory()
    launchConfetti('normal')
    onAwardPoints(selectedWinnerId, awardPointsValue, returnToHub)
  }

  const recipients =
    state.mode === 'teams'
      ? state.teams.map((t) => ({ id: t.id, name: t.name, color: t.color }))
      : state.players.map((p) => ({ id: p.id, name: p.name, color: '#10E89A' }))

  if (!entry && !showCustomForm) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="party-card rounded-3xl p-8">
          <Sparkles className="mx-auto h-12 w-12 text-emerald-300" />
          <h2 className="mt-4 font-display text-3xl font-black text-white">
            ¡Completaron las {AHORCADO_ENTRIES.length} palabras del Ahorcado!
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                onResetDeck()
                const fresh = AHORCADO_ENTRIES[Math.floor(Math.random() * AHORCADO_ENTRIES.length)]
                setEntry(fresh)
                setGuessedLetters([])
                setAwarded(false)
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-400 px-6 py-3.5 font-display text-lg font-black text-slate-950"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Mezclar palabras de nuevo</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCustomForm(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-400/15 px-6 py-3.5 font-display text-lg font-bold text-emerald-200"
            >
              <Lock className="h-5 w-5" />
              <span>Palabra personalizada</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-emerald-300 uppercase">
            Ahorcado
          </span>
          {entry && !showCustomForm && (
            <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-3.5 py-1 text-sm font-bold text-amber-200">
              Pista: {entry.category}
            </span>
          )}
          {!isCustomWord && (
            <span className="text-xs font-medium text-slate-400">
              ({state.usedIds.ahorcado.length}/{AHORCADO_ENTRIES.length})
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${
              showCustomForm
                ? 'border-emerald-300 bg-emerald-400/20 text-emerald-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Lock className="h-4 w-4 text-emerald-300" />
            <span>{showCustomForm ? 'Cancelar personalizada' : 'Modo palabra personalizada'}</span>
          </button>

          <button
            type="button"
            onClick={startRandomRound}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Otra palabra</span>
          </button>
        </div>
      </div>

      {/* Custom Secret Word Form */}
      {showCustomForm ? (
        <form
          onSubmit={handleStartCustomWord}
          className="party-card mx-auto mt-6 max-w-xl rounded-3xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-black text-white">
                Palabra secreta personalizada
              </h2>
              <p className="text-sm text-slate-400">
                Escribí la palabra sin que mire el otro equipo
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ahorcado-secret"
                className="block text-sm font-bold text-slate-200"
              >
                Palabra o frase secreta (letras y espacios)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="ahorcado-secret"
                  type={revealSecretInput ? 'text' : 'password'}
                  value={customSecret}
                  onChange={(e) => setCustomSecret(e.target.value)}
                  placeholder="Ej: VITEL TONE"
                  autoComplete="off"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[#080E1E] py-3 pr-12 pl-4 text-lg font-bold tracking-wider text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRevealSecretInput((v) => !v)}
                  aria-label={revealSecretInput ? 'Ocultar palabra' : 'Ver palabra'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  {revealSecretInput ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="ahorcado-clue"
                className="block text-sm font-bold text-slate-200"
              >
                Categoría o pista visible
              </label>
              <input
                id="ahorcado-clue"
                type="text"
                value={customClue}
                onChange={(e) => setCustomClue(e.target.value)}
                placeholder="Ej: Anécdota familiar / Película / Comida"
                maxLength={40}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080E1E] px-4 py-3 text-base font-semibold text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={normalizeSpanish(customSecret).replace(/[^A-ZÑ]/g, '').length < 2}
              className="w-full cursor-pointer rounded-2xl bg-emerald-400 py-3.5 font-display text-lg font-black text-slate-950 shadow-lg shadow-emerald-400/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ¡Lanzar desafío al otro equipo!
            </button>
          </div>
        </form>
      ) : (
        entry && (
          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            {/* Left: Crisp Progressive SVG Hangman */}
            <div className="party-card flex flex-col items-center justify-between rounded-3xl p-6 lg:col-span-4">
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Intentos fallidos
                </span>
                <span
                  className={`font-display text-xl font-black tabular-nums ${
                    errors >= 4 ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {errors} / {MAX_ERRORS}
                </span>
              </div>

              <svg
                viewBox="0 0 240 260"
                className="my-2 h-60 w-56 sm:h-64 sm:w-60"
                role="img"
                aria-label={`Dibujo del ahorcado con ${errors} de ${MAX_ERRORS} errores`}
              >
                {/* Gallows */}
                <line x1="25" y1="242" x2="155" y2="242" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
                <line x1="65" y1="242" x2="65" y2="22" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
                <line x1="65" y1="22" x2="165" y2="22" stroke="#F5C451" strokeWidth="7" strokeLinecap="round" />
                <line x1="65" y1="58" x2="102" y2="22" stroke="#B77E0E" strokeWidth="5" strokeLinecap="round" />
                <line x1="165" y1="22" x2="165" y2="52" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />

                {/* 1: Head */}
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
                {/* Dramatic X eyes on loss */}
                {isLost && (
                  <g stroke="#FF5C8A" strokeWidth="3" strokeLinecap="round">
                    <line x1="154" y1="70" x2="160" y2="76" />
                    <line x1="160" y1="70" x2="154" y2="76" />
                    <line x1="170" y1="70" x2="176" y2="76" />
                    <line x1="176" y1="70" x2="170" y2="76" />
                    <path d="M 157 88 Q 165 82 173 88" fill="none" />
                  </g>
                )}
                {/* 2: Torso */}
                {errors >= 2 && (
                  <line
                    x1="165"
                    y1="99"
                    x2="165"
                    y2="162"
                    stroke={isLost ? '#FF5C8A' : '#10E89A'}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                )}
                {/* 3: Left Arm */}
                {errors >= 3 && (
                  <line
                    x1="165"
                    y1="115"
                    x2="132"
                    y2="145"
                    stroke={isLost ? '#FF5C8A' : '#10E89A'}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                )}
                {/* 4: Right Arm */}
                {errors >= 4 && (
                  <line
                    x1="165"
                    y1="115"
                    x2="198"
                    y2="145"
                    stroke={isLost ? '#FF5C8A' : '#10E89A'}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                )}
                {/* 5: Left Leg */}
                {errors >= 5 && (
                  <line
                    x1="165"
                    y1="162"
                    x2="138"
                    y2="205"
                    stroke={isLost ? '#FF5C8A' : '#10E89A'}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                )}
                {/* 6: Right Leg */}
                {errors >= 6 && (
                  <line
                    x1="165"
                    y1="162"
                    x2="192"
                    y2="205"
                    stroke={isLost ? '#FF5C8A' : '#10E89A'}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                )}
              </svg>

              {/* Wrong letters pills */}
              <div className="min-h-[2rem] w-full text-center">
                {wrongLetters.length > 0 ? (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {wrongLetters.map((l) => (
                      <span
                        key={l}
                        className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-0.5 font-display text-sm font-black text-rose-200 line-through"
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

            {/* Right: Word Tiles + On-screen Keyboard + Award Panel */}
            <div className="flex flex-col gap-5 lg:col-span-8">
              {/* Word Display */}
              <div className="party-card flex min-h-[160px] flex-col items-center justify-center rounded-3xl p-6">
                <div className="flex flex-wrap justify-center gap-x-6 gap-y-4">
                  {normalizedWord.split(' ').map((wordChunk, wIdx) => (
                    <div key={wIdx} className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                      {wordChunk.split('').map((ch, cIdx) => {
                        const isLetter = /[A-ZÑ]/.test(ch)
                        const isRevealed = !isLetter || guessedLetters.includes(ch) || isFinished
                        const missedOnLoss = isLost && isLetter && !guessedLetters.includes(ch)

                        return (
                          <span
                            key={cIdx}
                            className={`flex h-12 w-10 items-center justify-center rounded-xl border-b-4 font-display text-2xl font-black transition sm:h-16 sm:w-12 sm:text-4xl ${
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

                {isFinished && (
                  <div
                    className={`mt-5 rounded-2xl border px-5 py-2.5 text-center font-display text-xl font-black ${
                      isWon
                        ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                        : 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {isWon
                      ? '¡PALABRA ADIVINADA! Excelente jugada.'
                      : `¡Se acabaron los intentos! La palabra era: ${entry.word}`}
                  </div>
                )}
              </div>

              {/* On-screen Keyboard (A-Z + Ñ) OR Award Panel */}
              {!isFinished ? (
                <div className="party-card rounded-3xl p-4 sm:p-5">
                  <div className="space-y-2">
                    {KEYBOARD_ROWS.map((row, rIdx) => (
                      <div key={rIdx} className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                        {row.map((letter) => {
                          const used = guessedLetters.includes(letter)
                          const isHit = used && uniqueTargetLetters.has(letter)
                          const isMiss = used && !uniqueTargetLetters.has(letter)

                          return (
                            <button
                              key={letter}
                              type="button"
                              disabled={used}
                              onClick={() => handleGuess(letter)}
                              className={`flex h-12 min-w-[2.4rem] flex-1 cursor-pointer items-center justify-center rounded-xl border font-display text-lg font-black transition sm:h-14 sm:max-w-[3.4rem] sm:text-xl ${
                                isHit
                                  ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                                  : isMiss
                                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-400/50'
                                    : 'border-white/15 bg-[#121D3A] text-white hover:border-emerald-300/60 hover:bg-emerald-400/15 active:scale-95'
                              } disabled:cursor-default`}
                            >
                              {letter}
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-xs text-slate-400">
                    Podés tocar las letras en pantalla o escribir directamente con el teclado físico.
                  </p>
                </div>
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
                    {!awarded ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAward(true)}
                          className="flex-1 cursor-pointer rounded-xl bg-emerald-400 px-5 py-3.5 font-display text-lg font-black text-slate-950 shadow-lg shadow-emerald-400/20 transition hover:brightness-110"
                        >
                          Sumar +{awardPointsValue} y volver a Ruleta
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAward(false)}
                          className="cursor-pointer rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-5 py-3.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/25"
                        >
                          Sumar y jugar otra
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={startRandomRound}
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
        )
      )}
    </div>
  )
}
