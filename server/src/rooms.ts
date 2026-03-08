import type { Player } from '@dropfour/shared';
import { createEmptyBoard } from './gameLogic';

export type GameRoom = {
  id: string;
  players: [Player | null, Player | null];
  board: ReturnType<typeof createEmptyBoard>;
  currentTurn: 1 | 2;
  status: 'waiting' | 'playing' | 'finished';
  winner: 1 | 2 | 'draw' | null;
  rematchVotes: Set<string>; // socket ids — NOT sent to clients
  startingPlayer: 1 | 2;    // alternates on rematch for fairness
};

// Primary store: roomId → room
export const rooms = new Map<string, GameRoom>();

// Reverse lookup: socketId → roomId (O(1) disconnect cleanup)
export const socketToRoom = new Map<string, string>();

export function createRoom(roomId: string): GameRoom {
  const room: GameRoom = {
    id: roomId,
    players: [null, null],
    board: createEmptyBoard(),
    currentTurn: 1,
    status: 'waiting',
    winner: null,
    rematchVotes: new Set(),
    startingPlayer: 1,
  };
  rooms.set(roomId, room);
  return room;
}

/**
 * Adds a player to the next available slot (1 then 2).
 * Returns the Player if successful, null if room is full.
 */
export function addPlayer(room: GameRoom, socketId: string, name: string): Player | null {
  const slot = room.players[0] === null ? 0 : room.players[1] === null ? 1 : -1;
  if (slot === -1) return null;

  const playerNumber = (slot + 1) as 1 | 2;
  const player: Player = { id: socketId, name, playerNumber };
  room.players[slot] = player;
  socketToRoom.set(socketId, room.id);
  return player;
}

/**
 * Resets the room for a rematch.
 * Flips which player goes first; preserves player info.
 */
export function resetRoom(room: GameRoom): void {
  room.board = createEmptyBoard();
  room.status = 'playing';
  room.winner = null;
  room.rematchVotes = new Set();
  room.startingPlayer = room.startingPlayer === 1 ? 2 : 1;
  room.currentTurn = room.startingPlayer;
}

/**
 * Removes a player from the room by socket id.
 * Also removes the reverse map entry.
 */
export function removePlayer(room: GameRoom, socketId: string): Player | null {
  socketToRoom.delete(socketId);
  for (let i = 0; i < 2; i++) {
    if (room.players[i]?.id === socketId) {
      const player = room.players[i];
      room.players[i] = null;
      return player;
    }
  }
  return null;
}

export function deleteRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (room) {
    // Clean up reverse map for any remaining players
    room.players.forEach((p) => { if (p) socketToRoom.delete(p.id); });
    rooms.delete(roomId);
  }
}

export function getRoomIdForSocket(socketId: string): string | undefined {
  return socketToRoom.get(socketId);
}
