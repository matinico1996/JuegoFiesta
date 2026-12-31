import { useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { PodiumScreen } from './components/PodiumScreen'
import { RouletteHub } from './components/RouletteHub'
import { SetupScreen } from './components/SetupScreen'
import { TopBar } from './components/TopBar'
import { AhorcadoGame } from './components/games/AhorcadoGame'
import { CienArgentinosGame } from './components/games/CienArgentinosGame'
import { MimicaGame } from './components/games/MimicaGame'
import { PictionaryGame } from './components/games/PictionaryGame'
import type { GameId, TournamentState, UsedContentIds } from './types/game'
import { soundEngine } from './utils/sound'
import {
  clearTournamentState,
  createInitialTournamentState,
  loadTournamentState,
  saveTournamentState,
} from './utils/storage'

export default function App() {
  const [state, setState] = useState<TournamentState>(() => loadTournamentState())
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [showFinishDialog, setShowFinishDialog] = useState(false)

  // Sync mute state with Web Audio engine
  useEffect(() => {
    soundEngine.setMuted(state.muted)
  }, [state.muted])

  // Persist tournament state to localStorage on every update
  useEffect(() => {
    saveTournamentState(state)
  }, [state])

  // Always start at top when navigating between screens or games
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [state.screen, state.activeGame])

  const handleUpdateSetup = useCallback((patch: Partial<TournamentState>) => {
    setState((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleToggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, muted: !prev.muted }))
  }, [])

  const handleStartTournament = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screen: 'hub',
      activeGame: null,
      players: prev.players.map((p) => ({ ...p, name: p.name.trim() || p.name })),
      teams: prev.teams.map((t) => ({ ...t, name: t.name.trim() || t.name })),
    }))
    soundEngine.playCorrect()
  }, [])

  const handleLaunchGame = useCallback((gameId: GameId) => {
    setState((prev) => ({
      ...prev,
      screen: 'game',
      activeGame: gameId,
    }))
  }, [])

  const handleGoToHub = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screen: 'hub',
      activeGame: null,
    }))
  }, [])

  const handleSelectTurnIndex = useCallback((index: number) => {
    setState((prev) => ({ ...prev, currentTurnIndex: index }))
  }, [])

  const handleCycleTurn = useCallback(() => {
    setState((prev) => {
      const count = prev.mode === 'teams' ? prev.teams.length : prev.players.length
      if (count === 0) return prev
      return {
        ...prev,
        currentTurnIndex: (prev.currentTurnIndex + 1) % count,
      }
    })
  }, [])

  const handleRotateTeamPlayer = useCallback((teamId: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId && t.playerIds.length > 0
          ? { ...t, currentPlayerIndex: (t.currentPlayerIndex + 1) % t.playerIds.length }
          : t
      ),
    }))
  }, [])

  const handleMarkUsed = useCallback((bank: keyof UsedContentIds, itemId: string) => {
    setState((prev) => {
      if (prev.usedIds[bank].includes(itemId)) return prev
      return {
        ...prev,
        usedIds: {
          ...prev.usedIds,
          [bank]: [...prev.usedIds[bank], itemId],
        },
      }
    })
  }, [])

  const handleResetDeck = useCallback((bank: keyof UsedContentIds) => {
    setState((prev) => ({
      ...prev,
      usedIds: {
        ...prev.usedIds,
        [bank]: [],
      },
    }))
  }, [])

  const handleAwardPoints = useCallback(
    (targetId: string, points: number, returnToHub: boolean) => {
      setState((prev) => {
        const gameId = prev.activeGame ?? 'cien-argentinos'
        let winnerName = 'Jugador'

        if (prev.mode === 'teams') {
          const activeTeamIdx = prev.currentTurnIndex % Math.max(1, prev.teams.length)
          const nextTeams = prev.teams.map((t, idx) => {
            const isTarget = t.id === targetId
            if (isTarget) winnerName = t.name
            // Advance fair player rotation for the team whose turn just occurred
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

          const nextHistory =
            points > 0
              ? [
                  {
                    id: `hist-${Date.now()}`,
                    gameId,
                    winnerName,
                    points,
                    timestamp: Date.now(),
                  },
                  ...prev.history.slice(0, 29),
                ]
              : prev.history

          return {
            ...prev,
            teams: nextTeams,
            currentTurnIndex: (prev.currentTurnIndex + 1) % Math.max(1, prev.teams.length),
            roundsPlayed: prev.roundsPlayed + 1,
            history: nextHistory,
            screen: returnToHub ? 'hub' : prev.screen,
            activeGame: returnToHub ? null : prev.activeGame,
          }
        }

        // Individual mode
        const nextPlayers = prev.players.map((p) => {
          if (p.id === targetId) {
            winnerName = p.name
            return { ...p, score: p.score + points }
          }
          return p
        })

        const nextHistory =
          points > 0
            ? [
                {
                  id: `hist-${Date.now()}`,
                  gameId,
                  winnerName,
                  points,
                  timestamp: Date.now(),
                },
                ...prev.history.slice(0, 29),
              ]
            : prev.history

        return {
          ...prev,
          players: nextPlayers,
          currentTurnIndex: (prev.currentTurnIndex + 1) % Math.max(1, prev.players.length),
          roundsPlayed: prev.roundsPlayed + 1,
          history: nextHistory,
          screen: returnToHub ? 'hub' : prev.screen,
          activeGame: returnToHub ? null : prev.activeGame,
        }
      })
    },
    []
  )

  const handleReplaySamePlayers = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screen: 'hub',
      activeGame: null,
      currentTurnIndex: 0,
      roundsPlayed: 0,
      history: [],
      players: prev.players.map((p) => ({ ...p, score: 0 })),
      teams: prev.teams.map((t) => ({ ...t, score: 0, currentPlayerIndex: 0 })),
      usedIds: {
        cienArgentinos: [],
        ahorcado: [],
        pictionary: [],
        mimica: [],
      },
    }))
  }, [])

  const handleConfirmFullReset = useCallback(() => {
    setShowResetDialog(false)
    clearTournamentState()
    setState((prev) => ({
      ...createInitialTournamentState(),
      muted: prev.muted,
    }))
  }, [])

  const handleConfirmFinish = useCallback(() => {
    setShowFinishDialog(false)
    setState((prev) => ({
      ...prev,
      screen: 'podium',
      activeGame: null,
    }))
  }, [])

  return (
    <div className="min-h-dvh pb-10">
      {state.screen !== 'setup' && (
        <TopBar
          state={state}
          onToggleMute={handleToggleMute}
          onGoToHub={handleGoToHub}
          onFinishTournament={() => setShowFinishDialog(true)}
          onRequestReset={() => setShowResetDialog(true)}
          onSelectTurnIndex={handleSelectTurnIndex}
        />
      )}

      <main>
        {state.screen === 'setup' && (
          <SetupScreen
            state={state}
            onUpdateSetup={handleUpdateSetup}
            onStartTournament={handleStartTournament}
            onToggleMute={handleToggleMute}
          />
        )}

        {state.screen === 'hub' && (
          <RouletteHub
            state={state}
            onLaunchGame={handleLaunchGame}
            onRotateTeamPlayer={handleRotateTeamPlayer}
            onCycleTurn={handleCycleTurn}
          />
        )}

        {state.screen === 'game' && state.activeGame === 'cien-argentinos' && (
          <CienArgentinosGame
            state={state}
            onMarkUsed={(id) => handleMarkUsed('cienArgentinos', id)}
            onResetDeck={() => handleResetDeck('cienArgentinos')}
            onAwardPoints={handleAwardPoints}
          />
        )}

        {state.screen === 'game' && state.activeGame === 'ahorcado' && (
          <AhorcadoGame
            state={state}
            onMarkUsed={(id) => handleMarkUsed('ahorcado', id)}
            onResetDeck={() => handleResetDeck('ahorcado')}
            onAwardPoints={handleAwardPoints}
          />
        )}

        {state.screen === 'game' && state.activeGame === 'pictionary' && (
          <PictionaryGame
            state={state}
            onMarkUsed={(id) => handleMarkUsed('pictionary', id)}
            onResetDeck={() => handleResetDeck('pictionary')}
            onAwardPoints={handleAwardPoints}
          />
        )}

        {state.screen === 'game' && state.activeGame === 'mimica' && (
          <MimicaGame
            state={state}
            onMarkUsed={(id) => handleMarkUsed('mimica', id)}
            onResetDeck={() => handleResetDeck('mimica')}
            onAwardPoints={handleAwardPoints}
          />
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

      <ConfirmDialog
        open={showResetDialog}
        title="¿Reiniciar torneo desde cero?"
        description="Se borrarán los puntajes, los equipos actuales y el historial de preguntas usadas para volver a la pantalla de configuración."
        confirmLabel="Sí, reiniciar todo"
        variant="danger"
        onConfirm={handleConfirmFullReset}
        onCancel={() => setShowResetDialog(false)}
      />

      <ConfirmDialog
        open={showFinishDialog}
        title="¿Finalizar el torneo y ver el Podio?"
        description="Pasaremos a la ceremonia de premiación de Año Nuevo con las medallas y el resumen final. Después vas a poder seguir jugando o empezar otra partida con los mismos jugadores."
        confirmLabel="Ir al Podio"
        variant="gold"
        onConfirm={handleConfirmFinish}
        onCancel={() => setShowFinishDialog(false)}
      />
    </div>
  )
}
