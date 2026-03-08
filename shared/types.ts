// Shared types used by both server and client.
// Imported via path alias @dropfour/shared — no build step needed.

export type Board = (0 | 1 | 2)[][]; // 6 rows × 7 cols; 0=empty, 1=P1, 2=P2

export type Player = {
  id: string; // socket.id
  name: string;
  playerNumber: 1 | 2;
};

export type GameStatus = 'waiting' | 'playing' | 'finished';

// ── Client→Server payloads ──────────────────────────────────────────────────

export type CreateRoomPayload = {
  playerName: string;
};

export type JoinRoomPayload = {
  roomId: string;
  playerName: string;
};

export type DropPiecePayload = {
  roomId: string;
  col: number;
};

export type RematchRequestPayload = {
  roomId: string;
};

// ── Server→Client payloads ──────────────────────────────────────────────────

export type RoomJoinedPayload = {
  roomId: string;
  playerNumber: 1 | 2;
  board: Board;
  players: [Player | null, Player | null];
  status: GameStatus;
  currentTurn: 1 | 2;
};

export type GameStartPayload = {
  players: [Player, Player];
  currentTurn: 1 | 2;
};

export type MoveMadePayload = {
  board: Board;
  lastMove: { row: number; col: number; player: 1 | 2 };
  currentTurn: 1 | 2;
};

export type GameOverPayload = {
  board: Board;
  winner: 1 | 2 | 'draw';
};

export type PlayerDisconnectedPayload = {
  playerName: string;
};

export type RematchReadyPayload = {
  board: Board;
  currentTurn: 1 | 2;
  players: [Player, Player];
};

export type RematchVotePayload = {
  voterName: string;
};

export type ErrorPayload = {
  message: string;
};

// ── Socket event maps (for typed socket.io usage) ───────────────────────────

export interface ServerToClientEvents {
  room_joined: (payload: RoomJoinedPayload) => void;
  game_start: (payload: GameStartPayload) => void;
  move_made: (payload: MoveMadePayload) => void;
  game_over: (payload: GameOverPayload) => void;
  player_disconnected: (payload: PlayerDisconnectedPayload) => void;
  rematch_ready: (payload: RematchReadyPayload) => void;
  rematch_vote: (payload: RematchVotePayload) => void;
  error: (payload: ErrorPayload) => void;
}

export interface ClientToServerEvents {
  create_room: (payload: CreateRoomPayload) => void;
  join_room: (payload: JoinRoomPayload) => void;
  drop_piece: (payload: DropPiecePayload) => void;
  rematch_request: (payload: RematchRequestPayload) => void;
}
