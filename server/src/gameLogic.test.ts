/**
 * Inline test script for pure game logic functions.
 * Run: npx ts-node -r tsconfig-paths/register src/gameLogic.test.ts
 */
import { createEmptyBoard, dropPiece, checkWin, checkDraw, ROWS, COLS } from './gameLogic';
import type { Board } from '@dropfour/shared';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${label}`);
    failed++;
  }
}

// ── createEmptyBoard ────────────────────────────────────────────────────────
console.log('\ncreateEmptyBoard');
{
  const b = createEmptyBoard();
  assert(b.length === ROWS, `has ${ROWS} rows`);
  assert(b[0].length === COLS, `has ${COLS} cols`);
  assert(b.every((row) => row.every((c) => c === 0)), 'all cells are 0');
}

// ── dropPiece ───────────────────────────────────────────────────────────────
console.log('\ndropPiece');
{
  const b = createEmptyBoard();

  const r1 = dropPiece(b, 3, 1);
  assert(r1 !== null, 'returns non-null for valid drop');
  assert(r1!.row === ROWS - 1, 'piece lands on bottom row');
  assert(r1!.board[ROWS - 1][3] === 1, 'cell is set to player 1');
  assert(b[ROWS - 1][3] === 0, 'original board is unchanged (immutable)');

  const r2 = dropPiece(r1!.board, 3, 2);
  assert(r2 !== null, 'second drop in same column');
  assert(r2!.row === ROWS - 2, 'second piece is one row above the first');

  assert(dropPiece(b, -1, 1) === null, 'rejects col < 0');
  assert(dropPiece(b, COLS, 1) === null, 'rejects col >= COLS');

  // Fill a column completely then verify rejection
  let filled: Board = createEmptyBoard();
  for (let i = 0; i < ROWS; i++) {
    const res = dropPiece(filled, 0, 1);
    assert(res !== null, `drop ${i + 1} into column 0 succeeds`);
    filled = res!.board;
  }
  assert(dropPiece(filled, 0, 1) === null, 'rejects drop into full column');
}

// ── checkWin ────────────────────────────────────────────────────────────────
console.log('\ncheckWin — horizontal');
{
  let b = createEmptyBoard();
  for (let c = 0; c < 4; c++) {
    b = dropPiece(b, c, 1)!.board;
  }
  // All pieces landed in bottom row
  assert(checkWin(b, ROWS - 1, 3), 'horizontal win detected');
  assert(!checkWin(b, ROWS - 1, 3) === false, 'same check is stable');
}

console.log('\ncheckWin — vertical');
{
  let b = createEmptyBoard();
  for (let i = 0; i < 4; i++) {
    b = dropPiece(b, 0, 1)!.board;
  }
  assert(checkWin(b, ROWS - 4, 0), 'vertical win detected');
}

console.log('\ncheckWin — diagonal ↘');
{
  // Build staircase: col 0 needs 3 padding pieces for P2, col 1 needs 2, col 2 needs 1
  let b = createEmptyBoard();
  // col 0: 3×P2 then 1×P1
  for (let i = 0; i < 3; i++) b = dropPiece(b, 0, 2)!.board;
  b = dropPiece(b, 0, 1)!.board; // P1 at row ROWS-4, col 0
  // col 1: 2×P2 then 1×P1
  for (let i = 0; i < 2; i++) b = dropPiece(b, 1, 2)!.board;
  b = dropPiece(b, 1, 1)!.board; // P1 at row ROWS-3, col 1
  // col 2: 1×P2 then 1×P1
  b = dropPiece(b, 2, 2)!.board;
  b = dropPiece(b, 2, 1)!.board; // P1 at row ROWS-2, col 2
  // col 3: P1 on bottom
  b = dropPiece(b, 3, 1)!.board; // P1 at row ROWS-1, col 3

  assert(checkWin(b, ROWS - 1, 3), 'diagonal ↘ win detected (from bottom-right piece)');
}

console.log('\ncheckWin — anti-diagonal ↙');
{
  let b = createEmptyBoard();
  // P1 at: (ROWS-4, 3), (ROWS-3, 2), (ROWS-2, 1), (ROWS-1, 0)
  for (let i = 0; i < 3; i++) b = dropPiece(b, 3, 2)!.board;
  b = dropPiece(b, 3, 1)!.board;
  for (let i = 0; i < 2; i++) b = dropPiece(b, 2, 2)!.board;
  b = dropPiece(b, 2, 1)!.board;
  b = dropPiece(b, 1, 2)!.board;
  b = dropPiece(b, 1, 1)!.board;
  b = dropPiece(b, 0, 1)!.board;

  assert(checkWin(b, ROWS - 1, 0), 'anti-diagonal ↙ win detected (from bottom-left piece)');
}

console.log('\ncheckWin — no win (3 in a row)');
{
  let b = createEmptyBoard();
  for (let c = 0; c < 3; c++) b = dropPiece(b, c, 1)!.board;
  assert(!checkWin(b, ROWS - 1, 2), '3-in-a-row is not a win');
}

// ── checkDraw ───────────────────────────────────────────────────────────────
console.log('\ncheckDraw');
{
  assert(!checkDraw(createEmptyBoard()), 'empty board is not a draw');

  // Partially fill top row
  let b = createEmptyBoard();
  for (let c = 0; c < COLS - 1; c++) {
    let cur: Board = b;
    for (let r = 0; r < ROWS; r++) cur = dropPiece(cur, c, 1)!.board;
    b = cur;
  }
  assert(!checkDraw(b), 'one column still open is not a draw');

  // Fill last column
  let full: Board = b;
  for (let r = 0; r < ROWS; r++) full = dropPiece(full, COLS - 1, 2)!.board;
  assert(checkDraw(full), 'completely full board is a draw');
}

// ── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
