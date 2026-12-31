import { Check, Lock, RefreshCw } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import type { Player, TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import { normalizeSpanish } from '../../utils/storage'

interface MandoAhorcadoControllerProps {
  state: TournamentState
  player: Player
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

export function MandoAhorcadoController({ state, player }: MandoAhorcadoControllerProps) {
  const socket = getSocket()
  const session = state.session?.ahorcado

  const [tab, setTab] = useState<'bank' | 'custom'>('bank')
  const [customWord, setCustomWord] = useState('')
  const [customClue, setCustomClue] = useState('')

  const normalizedWord = useMemo(
    () => (session?.entry ? normalizeSpanish(session.entry.word) : ''),
    [session?.entry]
  )

  const targetLetters = useMemo(() => {
    const s = new Set<string>()
    for (const ch of normalizedWord) {
      if (/[A-ZÑ]/.test(ch)) s.add(ch)
    }
    return s
  }, [normalizedWord])

  if (!session) return null

  const isProposer = session.proposerId === player.id
  const proposer = state.players.find((p) => p.id === session.proposerId)

  const handleSubmitCustom = (e: FormEvent) => {
    e.preventDefault()
    if (normalizeSpanish(customWord).replace(/[^A-ZÑ]/g, '').length < 2) return
    socket.emit('ahorcado:custom-word', { word: customWord, category: customClue })
    setCustomWord('')
    setCustomClue('')
  }

  // --- PHASE 1: PROPOSER CHOOSES FROM 3 OPTIONS OR TYPES CUSTOM WORD ---
  if (session.phase === 'select') {
    if (isProposer) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-400/15 p-4">
            <div className="text-xs font-extrabold tracking-wider text-emerald-300 uppercase">
              Elegí la palabra secreta
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-white">
              Nadie la va a ver en la TV
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#0A1124] p-1.5">
            <button
              type="button"
              onClick={() => setTab('bank')}
              className={`cursor-pointer rounded-xl py-2.5 text-sm font-extrabold transition ${
                tab === 'bank' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300'
              }`}
            >
              3 Opciones
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold transition ${
                tab === 'custom' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Lock className="h-4 w-4" />
              <span>Personalizada</span>
            </button>
          </div>

          {tab === 'bank' ? (
            <div className="space-y-2.5">
              {session.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => socket.emit('ahorcado:select-entry', { entryId: opt.id })}
                  className="w-full cursor-pointer rounded-2xl border border-white/15 bg-[#0F1832] p-4 text-left active:scale-[0.98]"
                >
                  <div className="text-xs font-bold text-amber-300 uppercase">
                    Pista: {opt.category}
                  </div>
                  <div className="mt-1 font-display text-xl font-black text-white">
                    {opt.word}
                  </div>
                </button>
              ))}

              <button
                type="button"
                onClick={() => socket.emit('ahorcado:reroll-options')}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-400/10 py-3 font-display text-sm font-extrabold text-emerald-200"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Ver otras 3 palabras</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitCustom} className="party-card space-y-4 rounded-3xl p-5">
              <div>
                <label htmlFor="mando-custom-word" className="block text-xs font-bold text-slate-300 uppercase">
                  Palabra o frase secreta
                </label>
                <input
                  id="mando-custom-word"
                  type="text"
                  value={customWord}
                  onChange={(e) => setCustomWord(e.target.value)}
                  placeholder="Ej: VITEL TONE"
                  autoComplete="off"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#070C1A] px-4 py-3 font-display text-lg font-black uppercase text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="mando-custom-clue" className="block text-xs font-bold text-slate-300 uppercase">
                  Pista visible en la TV
                </label>
                <input
                  id="mando-custom-clue"
                  type="text"
                  value={customClue}
                  onChange={(e) => setCustomClue(e.target.value)}
                  placeholder="Ej: Comida de Año Nuevo"
                  maxLength={36}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#070C1A] px-4 py-3 text-base font-semibold text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={normalizeSpanish(customWord).replace(/[^A-ZÑ]/g, '').length < 2}
                className="w-full cursor-pointer rounded-2xl bg-emerald-400 py-4 font-display text-lg font-black text-slate-950 disabled:opacity-40"
              >
                Enviar palabra a la TV
              </button>
            </form>
          )}
        </div>
      )
    }

    return (
      <div className="party-card rounded-3xl p-6 text-center">
        <div className="text-5xl">{proposer?.icon ?? '🤫'}</div>
        <h2 className="mt-3 font-display text-2xl font-black text-white">Ahorcado</h2>
        <p className="mt-2 text-sm text-slate-300">
          Esperando que <strong>{proposer?.name ?? 'el proponente'}</strong> elija la palabra secreta...
        </p>
        <button
          type="button"
          onClick={() => socket.emit('ahorcado:set-proposer', { playerId: player.id })}
          className="mt-5 cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300"
        >
          Elegir yo la palabra
        </button>
      </div>
    )
  }

  // --- PHASE 2: PLAYING (FULL A-Z + Ñ KEYBOARD ON GUESSERS' PHONES) ---
  if (session.phase === 'playing') {
    const wrongCount = session.guessedLetters.filter((l) => !targetLetters.has(l)).length

    if (isProposer) {
      return (
        <div className="party-card space-y-4 rounded-3xl p-5 text-center">
          <div className="text-xs font-extrabold tracking-widest text-emerald-300 uppercase">
            Tu palabra secreta
          </div>
          <div className="font-display text-3xl font-black text-white">
            {session.entry?.word}
          </div>
          <div className="text-sm font-bold text-amber-300">
            Pista: {session.entry?.category}
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 py-3 text-sm font-bold text-slate-200">
            Errores cometidos: <span className="text-rose-300">{wrongCount} / 6</span>
          </div>
          <p className="text-xs text-slate-400">
            El resto está tocando letras desde sus celulares. ¡Mirá la TV!
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-emerald-400/35 bg-emerald-400/10 px-4 py-3">
          <div>
            <div className="text-[11px] font-bold text-amber-300 uppercase">Pista</div>
            <div className="font-display text-lg font-black text-white">
              {session.entry?.category}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-bold text-slate-400 uppercase">Errores</div>
            <div className="font-display text-xl font-black text-rose-300">{wrongCount}/6</div>
          </div>
        </div>

        {/* Tactile Spanish Keyboard A-Z + Ñ */}
        <div className="space-y-2">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="grid grid-cols-10 gap-1.5">
              {row.map((letter) => {
                const used = session.guessedLetters.includes(letter)
                const hit = used && targetLetters.has(letter)
                const miss = used && !targetLetters.has(letter)
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={used}
                    onClick={() => socket.emit('ahorcado:guess', { letter })}
                    className={`flex h-13 cursor-pointer items-center justify-center rounded-xl border font-display text-xl font-black transition active:scale-90 ${
                      hit
                        ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                        : miss
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-400/40'
                          : 'border-white/15 bg-[#121E3E] text-white'
                    }`}
                  >
                    {letter}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-slate-400">
          Cada letra que tocás aparece al instante en la TV y se bloquea en los demás celulares.
        </p>
      </div>
    )
  }

  // --- PHASE 3: FINISHED ---
  return (
    <div className="party-card-gold rounded-3xl p-6 text-center">
      <div className="text-5xl">{session.outcome === 'won' ? '🎉' : '💀'}</div>
      <h2 className="mt-3 font-display text-2xl font-black text-white">
        {session.outcome === 'won' ? '¡Adivinaron la palabra!' : '¡Ahorcado!'}
      </h2>
      <div className="mt-2 font-display text-xl font-extrabold text-amber-300">
        {session.entry?.word}
      </div>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-slate-300">
        <Check className="h-4 w-4 text-emerald-300" />
        <span>Asignen los puntos en la TV para continuar.</span>
      </p>
    </div>
  )
}
