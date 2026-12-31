import { Crown, Dices, Lock, Play, Sparkles, Trophy, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { GAMES_META, type TournamentState } from '../../types/game'
import { getSocket } from '../../utils/socket'
import {
  getActiveTurnPlayer,
  getPlayerTeam,
  loadSavedMandoPlayerId,
  saveMandoPlayerId,
} from '../../utils/storage'
import { MandoAhorcadoController } from './MandoAhorcadoController'
import { MandoCienController } from './MandoCienController'
import { MandoImpostorController } from './MandoImpostorController'
import { MandoMimicaController } from './MandoMimicaController'
import { MandoPictionaryController } from './MandoPictionaryController'
import { MandoPreguntadosController } from './MandoPreguntadosController'
import { MobileHeader } from './MobileHeader'

interface MandoAppProps {
  state: TournamentState
  connected: boolean
}

export function MandoApp({ state, connected }: MandoAppProps) {
  const socket = getSocket()
  const [myPlayerId, setMyPlayerId] = useState<string | null>(() => loadSavedMandoPlayerId())
  const [claimError, setClaimError] = useState<string | null>(null)

  // Automatic reconnection when socket connects or reconnects after phone screen lock
  useEffect(() => {
    if (!connected || !myPlayerId) return
    socket.emit(
      'player:claim',
      { playerId: myPlayerId, reconnect: true },
      (res?: { ok: boolean; error?: string }) => {
        if (res && !res.ok) {
          saveMandoPlayerId(null)
          setMyPlayerId(null)
          setClaimError(res.error || 'Volvé a elegir tu nombre.')
        }
      }
    )
  }, [connected, myPlayerId, socket])

  // Handle host releasing this player's name or resetting tournament from TV
  useEffect(() => {
    const onReleased = ({ playerId }: { playerId: string }) => {
      if (playerId === myPlayerId) {
        saveMandoPlayerId(null)
        setMyPlayerId(null)
      }
    }
    socket.on('player:released', onReleased)
    return () => {
      socket.off('player:released', onReleased)
    }
  }, [socket, myPlayerId])

  const handleSelectName = (playerId: string) => {
    setClaimError(null)
    socket.emit(
      'player:claim',
      { playerId, reconnect: false },
      (res?: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          saveMandoPlayerId(playerId)
          setMyPlayerId(playerId)
        } else {
          setClaimError(res?.error || 'Ese nombre ya está ocupado.')
        }
      }
    )
  }

  const handleReleaseSelf = () => {
    if (myPlayerId) {
      socket.emit('player:release', { playerId: myPlayerId })
    }
    saveMandoPlayerId(null)
    setMyPlayerId(null)
  }

  const handleRerollIcon = () => {
    if (!myPlayerId) return
    socket.emit('player:reroll-icon', { playerId: myPlayerId })
  }

  const handleRenameSelf = (name: string) => {
    if (!myPlayerId) return
    socket.emit('player:rename', { playerId: myPlayerId, name })
  }

  const myPlayer = myPlayerId
    ? state.players.find((p) => p.id === myPlayerId) ?? null
    : null

  // --- SCREEN 0: PLAYER NAME SELECTION GRID (11 FIXED NAMES + ICONS) ---
  if (!myPlayer) {
    return (
      <div className="mando-shell mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ruleta de Año Nuevo</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-black text-white">
            ¿Quién sos?
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Tocá tu nombre para conectar tu celular como mando
          </p>
        </div>

        {!connected && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-sm font-bold text-rose-200">
            <WifiOff className="h-4 w-4" />
            <span>Reconectando al Wi-Fi local...</span>
          </div>
        )}

        {claimError && (
          <div className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-center text-sm font-bold text-rose-200">
            {claimError}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          {state.players
            .filter(
              (p) =>
                !p.libreOnly ||
                (state.mode === 'teams' && state.teamSetupMode === 'libre') ||
                p.claimed
            )
            .map((p) => {
              const locked = p.claimed
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSelectName(p.id)}
                  className={`flex flex-col items-center justify-center rounded-2xl border p-4 text-center transition ${
                    locked
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.03] opacity-45'
                      : 'cursor-pointer border-amber-400/30 bg-[#0F1832] shadow-lg active:scale-95'
                  }`}
                >
                  <span className="text-4xl">{p.icon}</span>
                  <span className="mt-2 font-display text-xl font-black text-white">
                    {p.name}
                  </span>
                  {p.libreOnly && !locked && (
                    <span className="mt-0.5 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      Modo Libre · Editable
                    </span>
                  )}
                  {locked ? (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                      <Lock className="h-3 w-3" />
                      <span>Ya conectado</span>
                    </span>
                  ) : (
                    <span className="mt-1 text-[11px] font-bold text-emerald-300">
                      Disponible
                    </span>
                  )}
                </button>
              )
            })}
        </div>
      </div>
    )
  }

  // --- PLAYER IS LINKED: RENDER FIXED MOBILE HEADER + ACTIVE VIEW ---
  const myTeam = state.mode === 'teams' ? getPlayerTeam(myPlayer.id, state.teams) : undefined
  const activeTurnPlayer = getActiveTurnPlayer(
    state.mode,
    state.teams,
    state.players,
    state.currentTurnIndex
  )
  const isMyTurn = activeTurnPlayer?.id === myPlayer.id
  const selectedGameMeta = state.roulette.selectedGame
    ? GAMES_META[state.roulette.selectedGame]
    : null

  return (
    <div className="mando-shell min-h-dvh pb-8">
      <MobileHeader
        state={state}
        player={myPlayer}
        onRerollIcon={handleRerollIcon}
        onRenameSelf={handleRenameSelf}
        onReleaseSelf={handleReleaseSelf}
      />

      {!connected && (
        <div className="mx-auto mt-3 max-w-lg px-4">
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200">
            <WifiOff className="h-4 w-4" />
            <span>Reconectando con la TV...</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-lg px-4 pt-5">
        {/* VIEW 1: LOBBY WAITING ROOM */}
        {state.screen === 'setup' && (
          <div className="space-y-4">
            <div className="party-card-gold rounded-3xl p-6 text-center">
              <div className="text-7xl">{myPlayer.icon}</div>
              <h1 className="mt-3 font-display text-3xl font-black text-white">
                ¡Hola, {myPlayer.name}!
              </h1>
              <p className="mt-1 text-sm text-emerald-300 font-bold">
                ● Tu celular ya está conectado a la TV
              </p>

              <button
                type="button"
                onClick={handleRerollIcon}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2.5 text-sm font-extrabold text-amber-200 active:scale-95"
              >
                <Dices className="h-4 w-4" />
                <span>Cambiar mi ícono al azar</span>
              </button>
            </div>

            {myTeam ? (
              <div className="party-card rounded-3xl p-5">
                <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-slate-400 uppercase">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: myTeam.color }}
                  />
                  <span>Tu equipo: {myTeam.name}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {myTeam.playerIds.map((pid) => {
                    const mate = state.players.find((p) => p.id === pid)
                    if (!mate) return null
                    return (
                      <span
                        key={pid}
                        className={`rounded-xl border px-3 py-1.5 text-sm font-bold ${
                          pid === myPlayer.id
                            ? 'border-amber-300/60 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-white/5 text-slate-200'
                        }`}
                      >
                        {mate.icon} {mate.name}
                      </span>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="party-card rounded-3xl p-5 text-center text-sm text-cyan-200">
                Modalidad actual: <strong>Todos contra todos (Individual)</strong>
              </div>
            )}

            <p className="text-center text-xs text-slate-400">
              Esperando que inicien el torneo en la TV...
            </p>
          </div>
        )}

        {/* VIEW 2: ROULETTE HUB */}
        {state.screen === 'hub' && (
          <div className="space-y-5 text-center">
            {selectedGameMeta ? (
              <div
                className="party-card-gold rounded-3xl p-6"
                style={{ borderColor: `${selectedGameMeta.accent}80` }}
              >
                <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                  ¡La Ruleta eligió!
                </div>
                <h1 className="mt-2 font-display text-3xl font-black text-white">
                  {selectedGameMeta.title}
                </h1>
                <p className="mt-2 text-sm text-slate-200">
                  {selectedGameMeta.rulesSummary}
                </p>

                {isMyTurn && (
                  <button
                    type="button"
                    onClick={() =>
                      socket.emit('game:launch', { gameId: selectedGameMeta.id })
                    }
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-xl font-black text-slate-950 shadow-xl active:scale-95"
                    style={{ backgroundColor: selectedGameMeta.accent }}
                  >
                    <Play className="h-6 w-6 fill-current" />
                    <span>¡EMPEZAR JUEGO!</span>
                  </button>
                )}
              </div>
            ) : isMyTurn ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3">
                  <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                    ¡Es tu turno!
                  </div>
                  <div className="mt-0.5 font-display text-2xl font-black text-white">
                    {myPlayer.icon} {myPlayer.name}, girá la ruleta
                  </div>
                </div>

                <button
                  type="button"
                  disabled={state.roulette.spinning}
                  onClick={() => socket.emit('roulette:spin')}
                  className="mx-auto flex h-64 w-64 cursor-pointer flex-col items-center justify-center rounded-full border-8 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 p-4 font-display text-3xl font-black text-slate-950 shadow-[0_0_60px_rgba(245,196,81,0.55)] transition active:scale-92 disabled:opacity-60"
                >
                  <Sparkles className="mb-2 h-11 w-11" />
                  <span>{state.roulette.spinning ? '¡GIRANDO!' : '¡GIRAR LA RULETA!'}</span>
                </button>
              </div>
            ) : (
              <div className="party-card rounded-3xl p-7">
                <div className="text-6xl">{activeTurnPlayer?.icon ?? '🎡'}</div>
                <div className="mt-3 text-xs font-extrabold tracking-widest text-slate-400 uppercase">
                  Turno en la Ruleta
                </div>
                <h1 className="mt-1 font-display text-3xl font-black text-white">
                  {state.roulette.spinning
                    ? '¡La ruleta está girando!'
                    : `Le toca a ${activeTurnPlayer?.name ?? '...'}`}
                </h1>
                <p className="mt-2 text-sm text-slate-300">
                  Mirá la TV — tu mando se va a actualizar automáticamente cuando salga el juego.
                </p>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: ACTIVE GAME CONTROLLERS */}
        {state.screen === 'game' && state.activeGame === 'cien-argentinos' && (
          <MandoCienController state={state} player={myPlayer} />
        )}
        {state.screen === 'game' && state.activeGame === 'ahorcado' && (
          <MandoAhorcadoController state={state} player={myPlayer} />
        )}
        {state.screen === 'game' && state.activeGame === 'pictionary' && (
          <MandoPictionaryController state={state} player={myPlayer} />
        )}
        {state.screen === 'game' && state.activeGame === 'mimica' && (
          <MandoMimicaController state={state} player={myPlayer} />
        )}
        {state.screen === 'game' && state.activeGame === 'impostor' && (
          <MandoImpostorController state={state} player={myPlayer} />
        )}
        {state.screen === 'game' && state.activeGame === 'preguntados' && (
          <MandoPreguntadosController state={state} player={myPlayer} />
        )}

        {/* VIEW 4: PODIUM ON PHONE (STAYS LINKED FOR REMATCH!) */}
        {state.screen === 'podium' && (() => {
          const ranked =
            state.mode === 'teams'
              ? [...state.teams].sort((a, b) => b.score - a.score)
              : [...state.players].sort((a, b) => b.score - a.score)
          const myRank =
            ranked.findIndex((entry) =>
              state.mode === 'teams' ? entry.id === myTeam?.id : entry.id === myPlayer.id
            ) + 1
          const isChampion = myRank === 1

          return (
            <div className="party-card-gold space-y-4 rounded-3xl p-7 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-amber-300/60 bg-amber-400/20 text-amber-300">
                {isChampion ? <Crown className="h-11 w-11" /> : <Trophy className="h-10 w-10" />}
              </div>
              <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                Podio de Año Nuevo
              </div>
              <h1 className="font-display text-3xl font-black text-white">
                {isChampion ? '¡CAMPEÓN!' : `Puesto #${myRank}`}
              </h1>
              <div className="text-5xl">{myPlayer.icon}</div>
              <div className="font-display text-4xl font-black text-amber-300">
                {myTeam ? myTeam.score : myPlayer.score} pts
              </div>
              <p className="text-sm text-slate-300">
                ¡Feliz Año Nuevo! Quedate en esta pantalla: si arman revancha en la TV, seguís conectado sin volver a escanear el QR.
              </p>
            </div>
          )
        })()}
      </main>
    </div>
  )
}
