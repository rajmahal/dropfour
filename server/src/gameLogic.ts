import type { Board } from '@dropfour/shared';

export const ROWS = 6;
export const COLS = 7;

export function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as (0 | 1 | 2)[]);
}

/**
 * Drops a piece for `player` into `col`.
 * Returns { board, row } on success, or null if the column is full or out of bounds.
 */
export function dropPiece(
  board: Board,
  col: number,
  player: 1 | 2,
): { board: Board; row: number } | null {
  if (col < 0 || col >= COLS) return null;

  // Scan from bottom upward to find the lowest empty row
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) {
      // Deep-clone the board so the original is unchanged
      const next = board.map((r) => [...r]) as Board;
      next[row][col] = player;
      return { board: next, row };
    }
  }

  return null; // column full
}

/**
 * Checks whether the player who just placed at (lastRow, lastCol) has won.
 * Uses the direction-pair algorithm: walk both ways in each of 4 axis pairs.
 */
export function checkWin(board: Board, lastRow: number, lastCol: number): boolean {
  const player = board[lastRow][lastCol];
  if (player === 0) return false;

  const directions: [number, number][] = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diagonal ↘
    [1, -1], // anti-diagonal ↙
  ];

  for (const [dr, dc] of directions) {
    let count = 1; // count the piece itself

    // Walk in positive direction
    for (let i = 1; i < 4; i++) {
      const r = lastRow + dr * i;
      const c = lastCol + dc * i;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== player) break;
      count++;
    }

    // Walk in negative direction
    for (let i = 1; i < 4; i++) {
      const r = lastRow - dr * i;
      const c = lastCol - dc * i;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || board[r][c] !== player) break;
      count++;
    }

    if (count >= 4) return true;
  }

  return false;
}

/**
 * Returns true if the board is completely full (draw).
 * Only checks the top row — if all top cells are filled, no more moves are possible.
 */
export function checkDraw(board: Board): boolean {
  return board[0].every((cell) => cell !== 0);
}
