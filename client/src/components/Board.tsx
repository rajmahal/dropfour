import { useState } from 'react';
import { Cell } from './Cell';
import type { Board as BoardType } from '@dropfour/shared';

type BoardProps = {
  board: BoardType;
  canDrop: boolean;
  onDrop: (col: number) => void;
};

const COLS = 7;

export function Board({ board, canDrop, onDrop }: BoardProps) {
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  function handleClick(col: number) {
    if (!canDrop) return;
    // Don't drop into a full column (top row cell is non-zero)
    if (board[0][col] !== 0) return;
    onDrop(col);
  }

  return (
    <div
      style={{
        display: 'inline-block',
        background: '#16213e',
        borderRadius: 12,
        padding: 10,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        cursor: canDrop ? 'pointer' : 'default',
      }}
      onMouseLeave={() => setHoveredCol(null)}
    >
      {/* Column hover zones — one per column, stacked in a flex row */}
      <div style={{ display: 'flex' }}>
        {Array.from({ length: COLS }, (_, col) => (
          <div
            key={col}
            style={{ display: 'flex', flexDirection: 'column' }}
            onMouseEnter={() => setHoveredCol(col)}
            onClick={() => handleClick(col)}
          >
            {board.map((row, rowIdx) => (
              <Cell
                key={rowIdx}
                value={row[col]}
                col={col}
                isHovered={canDrop && hoveredCol === col && row[col] === 0}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
