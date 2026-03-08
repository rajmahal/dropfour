type RematchButtonProps = {
  opponentWantsRematch: boolean;
  onRematch: () => void;
  voted: boolean; // this player already voted
};

export function RematchButton({ opponentWantsRematch, onRematch, voted }: RematchButtonProps) {
  return (
    <div style={{ textAlign: 'center' }}>
      {opponentWantsRematch && !voted && (
        <div style={{ fontSize: 13, color: '#aaa', marginBottom: 8 }}>
          Opponent wants a rematch!
        </div>
      )}
      <button
        onClick={onRematch}
        disabled={voted}
        style={{
          background: voted ? '#333' : '#0d47a1',
          border: 'none',
          borderRadius: 8,
          padding: '12px 32px',
          color: voted ? '#666' : '#fff',
          fontWeight: 700,
          fontSize: 15,
          cursor: voted ? 'default' : 'pointer',
          transition: 'background 0.2s',
        }}
      >
        {voted ? 'Waiting for opponent…' : 'Rematch'}
      </button>
    </div>
  );
}
