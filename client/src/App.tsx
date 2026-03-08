import { useState, useEffect } from 'react';
import { useGameRoom } from './hooks/useGameRoom';
import { Lobby } from './components/Lobby';
import { Board } from './components/Board';
import { GameStatus } from './components/GameStatus';
import { PlayerBadge } from './components/PlayerBadge';
import { ShareLink } from './components/ShareLink';
import { RematchButton } from './components/RematchButton';

export default function App() {
  const { state, createRoom, joinRoom, dropPiece, requestRematch, reset, dismissError } =
    useGameRoom();

  // Track whether this player has voted for rematch
  const [rematchVoted, setRematchVoted] = useState(false);

  // Reset rematch vote when a new game starts (rematch_ready sets status back to 'playing')
  useEffect(() => {
    if (state.appStatus === 'playing') {
      setRematchVoted(false);
    }
  }, [state.appStatus]);

  function handleRematch() {
    setRematchVoted(true);
    requestRematch();
  }

  // Derived booleans
  const isConnecting = false; // appStatus transitions handle this
  const isMyTurn = state.playerNumber !== null && state.currentTurn === state.playerNumber;
  const canDrop =
    state.appStatus === 'playing' && isMyTurn && !state.movePending && !state.opponentDisconnected;

  // Show lobby until we're in a room
  if (state.appStatus === 'idle') {
    return (
      <Lobby
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        isConnecting={isConnecting}
        error={state.error}
        onDismissError={dismissError}
      />
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 20,
        padding: 24,
        minHeight: '100vh',
      }}
    >
      {/* Header */}
      <h2
        style={{
          margin: 0,
          fontSize: 24,
          fontWeight: 900,
          background: 'linear-gradient(135deg, #e63946, #f4d03f)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        DropFour
      </h2>

      {/* Status banner */}
      <GameStatus
        appStatus={state.appStatus}
        playerNumber={state.playerNumber}
        currentTurn={state.currentTurn}
        winner={state.winner}
        opponentDisconnected={state.opponentDisconnected}
      />

      {/* Player badges */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <PlayerBadge
          player={state.players[0]}
          isActive={state.appStatus === 'playing' && state.currentTurn === 1}
          isYou={state.playerNumber === 1}
        />
        <PlayerBadge
          player={state.players[1]}
          isActive={state.appStatus === 'playing' && state.currentTurn === 2}
          isYou={state.playerNumber === 2}
        />
      </div>

      {/* Game board */}
      <Board board={state.board} canDrop={canDrop} onDrop={dropPiece} />

      {/* Share link — shown while waiting for P2 */}
      {state.appStatus === 'waiting' && state.roomId && (
        <ShareLink roomId={state.roomId} />
      )}

      {/* Error banner */}
      {state.error && (
        <div
          style={{
            background: '#6b2737',
            border: '1px solid #c0392b',
            borderRadius: 8,
            padding: '10px 20px',
            display: 'flex',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <span>{state.error}</span>
          <button
            onClick={dismissError}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 18 }}
          >
            ×
          </button>
        </div>
      )}

      {/* Post-game actions */}
      {state.appStatus === 'finished' && !state.opponentDisconnected && (
        <RematchButton
          opponentWantsRematch={state.opponentWantsRematch}
          onRematch={handleRematch}
          voted={rematchVoted}
        />
      )}

      {/* New game after disconnect */}
      {state.opponentDisconnected && (
        <button
          onClick={reset}
          style={{
            background: '#0d47a1',
            border: 'none',
            borderRadius: 8,
            padding: '12px 32px',
            color: '#fff',
            fontWeight: 700,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          New Game
        </button>
      )}

      {/* Back to lobby */}
      {state.appStatus === 'finished' && (
        <button
          onClick={reset}
          style={{
            background: 'none',
            border: '1px solid #333',
            borderRadius: 8,
            padding: '8px 20px',
            color: '#888',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          ← Back to lobby
        </button>
      )}
    </div>
  );
}
