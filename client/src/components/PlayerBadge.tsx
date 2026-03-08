import type { Player } from '@dropfour/shared';

type PlayerBadgeProps = {
  player: Player | null;
  isActive: boolean;
  isYou: boolean;
};

const PLAYER_COLORS: Record<1 | 2, string> = {
  1: '#e63946',
  2: '#f4d03f',
};

export function PlayerBadge({ player, isActive, isYou }: PlayerBadgeProps) {
  const color = player ? PLAYER_COLORS[player.playerNumber] : '#666';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 18px',
        borderRadius: 8,
        background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
        border: `2px solid ${isActive ? color : 'transparent'}`,
        transition: 'all 0.2s',
        minWidth: 160,
      }}
    >
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: color,
          flexShrink: 0,
          boxShadow: isActive ? `0 0 8px ${color}` : 'none',
        }}
      />
      <div>
        <div style={{ fontWeight: 600, fontSize: 15 }}>
          {player ? player.name : '…'}
          {isYou && <span style={{ color: '#888', marginLeft: 6, fontSize: 12 }}>(you)</span>}
        </div>
        {isActive && (
          <div style={{ fontSize: 11, color, marginTop: 1 }}>thinking…</div>
        )}
      </div>
    </div>
  );
}
