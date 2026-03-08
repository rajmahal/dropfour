type CellProps = {
  value: 0 | 1 | 2;
  col: number;
  isHovered: boolean;
};

const COLORS: Record<0 | 1 | 2, string> = {
  0: '#2a2a3e',
  1: '#e63946', // red — Player 1
  2: '#f4d03f', // yellow — Player 2
};

export function Cell({ value, col, isHovered }: CellProps) {
  const bg = value === 0 && isHovered ? '#3a3a5e' : COLORS[value];
  return (
    <div
      data-col={col}
      style={{
        width: 60,
        height: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 4,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          background: bg,
          transition: 'background 0.15s',
          boxShadow: value !== 0 ? 'inset 0 -3px 6px rgba(0,0,0,0.3)' : 'none',
        }}
      />
    </div>
  );
}
