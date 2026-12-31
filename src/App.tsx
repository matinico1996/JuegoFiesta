import { Sparkles, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { PodiumScreen } from './components/PodiumScreen'
import { QrModal } from './components/QrModal'
import { RouletteHub } from './components/RouletteHub'
import { SetupScreen } from './components/SetupScreen'
import { TopBar } from './components/TopBar'
import { AhorcadoGame } from './components/games/AhorcadoGame'
import { CienArgentinosGame } from './components/games/CienArgentinosGame'
import { ImpostorGame } from './components/games/ImpostorGame'
import { MimicaGame } from './components/games/MimicaGame'
import { PictionaryGame } from './components/games/PictionaryGame'
import { PreguntadosGame } from './components/games/PreguntadosGame'
import { MandoApp } from './components/mando/MandoApp'
import type { GameId, NetworkInfo, TournamentState } from './types/game'
import { launchConfetti } from './utils/confetti'
import { getSocket } from './utils/socket'
import { soundEngine } from './utils/sound'

function isMandoRoute(): boolean {
  if (typeof window === 'undefined') return false
  return window.location.pathname.toLowerCase().startsWith('/mando')
}

export default function App() {
  const isMando = isMandoRoute()
  const socket = getSocket()

  const [state, setState] = useState<TournamentState | null>(null)
  const [connected, setConnected] = useState<boolean>(socket.connected)
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null)
  const [showQrModal, setShowQrModal] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [showFinishDialog, setShowFinishDialog] = useState(false)

  // Subscribe to authoritative server state + timer ticks + Web Audio SFX events
  useEffect(() => {
    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    const onStateSync = (nextState: TournamentState) => {
      setState(nextState)
    }

    const onTimerTick = (payload: {
      gameId: 'pictionary' | 'mimica' | 'impostor' | 'preguntados'
      secondsLeft: number
      timerRunning: boolean
      autoReturnSeconds?: number | null
    }) => {
      setState((prev) => {
        if (!prev?.session) return prev
        if (payload.gameId === 'pictionary' && prev.session.pictionary) {
          return {
            ...prev,
            session: {
              ...prev.session,
              pictionary: {
                ...prev.session.pictionary,
                secondsLeft: payload.secondsLeft,
                timerRunning: payload.timerRunning,
              },
            },
          }
        }
        if (payload.gameId === 'mimica' && prev.session.mimica) {
          return {
            ...prev,
            session: {
              ...prev.session,
              mimica: {
                ...prev.session.mimica,
                secondsLeft: payload.secondsLeft,
                timerRunning: payload.timerRunning,
              },
            },
          }
        }
        if (payload.gameId === 'impostor' && prev.session.impostor) {
          return {
            ...prev,
            session: {
              ...prev.session,
              impostor: {
                ...prev.session.impostor,
                debateSecondsLeft: payload.secondsLeft,
                debateTimerRunning: payload.timerRunning,
              },
            },
          }
        }
        if (payload.gameId === 'preguntados' && prev.session.preguntados) {
          return {
            ...prev,
            session: {
              ...prev.session,
              preguntados: {
                ...prev.session.preguntados,
                secondsLeft: payload.secondsLeft,
                timerRunning: payload.timerRunning,
                autoReturnSeconds:
                  payload.autoReturnSeconds !== undefined
                    ? payload.autoReturnSeconds
                    : prev.session.preguntados.autoReturnSeconds,
              },
            },
          }
        }
        return prev
      })
    }

    const onSfx = (evt: {
      type: string
      secondsLeft?: number
      wasImpostor?: boolean
      confetti?: 'normal' | 'grand' | null
    }) => {
      // Play audio & confetti on the TV view only
      if (isMando) return
      switch (evt.type) {
        case 'correct':
          soundEngine.playCorrect()
          break
        case 'wrong':
          soundEngine.playWrong()
          break
        case 'card-flip':
          soundEngine.playCardFlip()
          break
        case 'key':
          soundEngine.playKeyPress()
          break
        case 'tick':
          soundEngine.playTickTock(evt.secondsLeft ?? 5)
          break
        case 'time-up':
          soundEngine.playTimeUp()
          break
        case 'victory':
          soundEngine.playVictory()
          break
        case 'buzzer-win':
          soundEngine.playBuzzerWin()
          break
        case 'drumroll':
          soundEngine.playDrumroll()
          break
        case 'impostor-reveal':
          soundEngine.playImpostorReveal(Boolean(evt.wasImpostor))
          break
      }
      if (evt.confetti === 'grand') launchConfetti('grand')
      else if (evt.confetti === 'normal') launchConfetti('normal')
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('state:sync', onStateSync)
    socket.on('timer:tick', onTimerTick)
    socket.on('sfx:event', onSfx)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('state:sync', onStateSync)
      socket.off('timer:tick', onTimerTick)
      socket.off('sfx:event', onSfx)
    }
  }, [socket, isMando])

  // Fetch local LAN IP for QR code on the TV view
  useEffect(() => {
    if (isMando) return
    fetch('/api/network-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: NetworkInfo | null) => {
        if (data) setNetworkInfo(data)
      })
      .catch(() => {
        // Fallback silently if offline/dev
      })
  }, [isMando])

  // Keep Web Audio engine mute synced
  useEffect(() => {
    if (state) {
      soundEngine.setMuted(state.muted)
    }
  }, [state?.muted])

  // Reset scroll to top on screen/game transitions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [state?.screen, state?.activeGame])

  // TV action emitters
  const handleUpdateSetup = useCallback(
    (patch: Partial<TournamentState>) => {
      socket.emit('host:update-setup', patch)
    },
    [socket]
  )

  const handleToggleMute = useCallback(() => {
    if (!state) return
    socket.emit('host:update-setup', { muted: !state.muted })
  }, [socket, state])

  const handleShuffleTeams = useCallback(() => socket.emit('host:shuffle-teams'), [socket])
  const handleRerollAllIcons = useCallback(() => socket.emit('host:reroll-all-icons'), [socket])
  const handleReleasePlayer = useCallback(
    (playerId: string) => socket.emit('player:release', { playerId }),
    [socket]
  )
  const handleRenamePlayer = useCallback(
    (playerId: string, name: string) => socket.emit('player:rename', { playerId, name }),
    [socket]
  )
  const handleStartTournament = useCallback(() => socket.emit('host:start-tournament'), [socket])
  const handleGoToHub = useCallback(() => socket.emit('host:go-to-hub'), [socket])
  const handleSelectTurn = useCallback(
    (index: number) => socket.emit('host:select-turn', { index }),
    [socket]
  )
  const handleCycleTurn = useCallback(() => socket.emit('host:cycle-turn'), [socket])
  const handleRotateTeamPlayer = useCallback(
    (teamId: string) => socket.emit('host:rotate-team-player', { teamId }),
    [socket]
  )
  const handleSpinRequest = useCallback(() => socket.emit('roulette:spin'), [socket])
  const handleSpinComplete = useCallback(
    (spinId: number) => socket.emit('roulette:spin-complete', { spinId }),
    [socket]
  )
  const handleLaunchGame = useCallback(
    (gameId: GameId) => socket.emit('game:launch', { gameId }),
    [socket]
  )
  const handleReplaySamePlayers = useCallback(
    () => socket.emit('host:replay-same-players'),
    [socket]
  )

  const handleConfirmFinish = useCallback(() => {
    setShowFinishDialog(false)
    socket.emit('host:finish-tournament')
  }, [socket])

  const handleConfirmFullReset = useCallback(() => {
    setShowResetDialog(false)
    socket.emit('host:reset-tournament')
  }, [socket])

  // Initial connecting splash
  if (!state) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
          {connected ? <Sparkles className="h-8 w-8" /> : <WifiOff className="h-8 w-8" />}
        </div>
        <h1 className="mt-4 font-display text-2xl font-black text-white">
          Ruleta de Año Nuevo
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {connected
            ? 'Sincronizando partida en tiempo real...'
            : 'Conectando al servidor local en el puerto 3000...'}
        </p>
      </div>
    )
  }

  // ROUTE 1: /mando -> Mobile Phone Controller
  if (isMando) {
    return <MandoApp state={state} connected={connected} />
  }

  // ROUTE 2: / -> TV / Host View
  return (
    <div className="min-h-dvh pb-10">
      {state.screen !== 'setup' && (
        <TopBar
          state={state}
          onToggleMute={handleToggleMute}
          onGoToHub={handleGoToHub}
          onShowQr={() => setShowQrModal(true)}
          onFinishTournament={() => setShowFinishDialog(true)}
          onRequestReset={() => setShowResetDialog(true)}
          onSelectTurnIndex={handleSelectTurn}
        />
      )}

      {!connected && (
        <div className="bg-rose-600/90 px-4 py-2 text-center text-sm font-bold text-white">
          Conexión perdida con el servidor local. Reconectando automáticamente...
        </div>
      )}

      <main>
        {state.screen === 'setup' && (
          <SetupScreen
            state={state}
            networkInfo={networkInfo}
            onUpdateSetup={handleUpdateSetup}
            onShuffleTeams={handleShuffleTeams}
            onRerollAllIcons={handleRerollAllIcons}
            onReleasePlayer={handleReleasePlayer}
            onRenamePlayer={handleRenamePlayer}
            onStartTournament={handleStartTournament}
            onToggleMute={handleToggleMute}
          />
        )}

        {state.screen === 'hub' && (
          <RouletteHub
            state={state}
            onSpinRequest={handleSpinRequest}
            onSpinComplete={handleSpinComplete}
            onLaunchGame={handleLaunchGame}
            onRotateTeamPlayer={handleRotateTeamPlayer}
            onCycleTurn={handleCycleTurn}
          />
        )}

        {state.screen === 'game' && state.activeGame === 'cien-argentinos' && (
          <CienArgentinosGame state={state} />
        )}

        {state.screen === 'game' && state.activeGame === 'ahorcado' && (
          <AhorcadoGame state={state} />
        )}

        {state.screen === 'game' && state.activeGame === 'pictionary' && (
          <PictionaryGame state={state} />
        )}

        {state.screen === 'game' && state.activeGame === 'mimica' && (
          <MimicaGame state={state} />
        )}

        {state.screen === 'game' && state.activeGame === 'impostor' && (
          <ImpostorGame state={state} />
        )}

        {state.screen === 'game' && state.activeGame === 'preguntados' && (
          <PreguntadosGame state={state} />
        )}

        {state.screen === 'podium' && (
          <PodiumScreen
            state={state}
            onReplaySamePlayers={handleReplaySamePlayers}
            onContinueCurrent={handleGoToHub}
            onRequestFullReset={() => setShowResetDialog(true)}
          />
        )}
      </main>

      <QrModal
        open={showQrModal}
        networkInfo={networkInfo}
        customIp={state.customIp}
        players={state.players}
        onSaveCustomIp={(ip) => handleUpdateSetup({ customIp: ip })}
        onReleasePlayer={handleReleasePlayer}
        onRenamePlayer={handleRenamePlayer}
        onClose={() => setShowQrModal(false)}
      />

      <ConfirmDialog
        open={showResetDialog}
        title="¿Reiniciar torneo desde cero?"
        description="Se borrarán los puntajes, el historial de preguntas usadas y se desvincularán los celulares para volver al Lobby."
        confirmLabel="Sí, reiniciar todo"
        variant="danger"
        onConfirm={handleConfirmFullReset}
        onCancel={() => setShowResetDialog(false)}
      />

      <ConfirmDialog
        open={showFinishDialog}
        title="¿Finalizar el torneo y ver el Podio?"
        description="Pasaremos a la premiación de Año Nuevo en la TV y los celulares. Después pueden jugar la revancha sin volver a escanear el QR."
        confirmLabel="Ir al Podio"
        variant="gold"
        onConfirm={handleConfirmFinish}
        onCancel={() => setShowFinishDialog(false)}
      />
    </div>
  )
}
