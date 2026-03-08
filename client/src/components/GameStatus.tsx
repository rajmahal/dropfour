import type { AppStatus } from '../hooks/useGameRoom';

type GameStatusProps = {
  appStatus: AppStatus;
  playerNumber: 1 | 2 | null;
  currentTurn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  opponentDisconnected: boolean;
};

const PLAYER_COLORS: Record<1 | 2, string> = {
  1: '#e63946',
  2: '#f4d03f',
};

export function GameStatus({
  appStatus,
  playerNumber,
  currentTurn,
  winner,
  opponentDisconnected,
}: GameStatusProps) {
  if (appStatus === 'waiting') {
    return (
      <div style={bannerStyle('#4a4e69')}>
        ⏳ Waiting for your opponent to join…
      </div>
    );
  }

  if (opponentDisconnected) {
    return <div style={bannerStyle('#6b2737')}>⚠️ Opponent disconnected.</div>;
  }

  if (appStatus === 'finished') {
    if (winner === 'draw') return <div style={bannerStyle('#4a4e69')}>🤝 It&apos;s a draw!</div>;
    if (winner === playerNumber) return <div style={bannerStyle('#1b5e20')}>🎉 You won!</div>;
    return <div style={bannerStyle('#6b2737')}>😔 You lost.</div>;
  }

  if (appStatus === 'playing') {
    const isMyTurn = currentTurn === playerNumber;
    const color = PLAYER_COLORS[currentTurn];
    return (
      <div style={bannerStyle(isMyTurn ? '#1a3a2a' : '#2a2a3e', color)}>
        {isMyTurn ? '👆 Your turn' : "⏳ Opponent's turn"}
      </div>
    );
  }

  return null;
}

function bannerStyle(bg: string, borderColor?: string): React.CSSProperties {
  return {
    padding: '12px 24px',
    borderRadius: 8,
    background: bg,
    border: `2px solid ${borderColor || 'transparent'}`,
    fontWeight: 600,
    fontSize: 16,
    textAlign: 'center',
    minWidth: 260,
  };
}
