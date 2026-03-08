import { Server, Socket } from 'socket.io';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  CreateRoomPayload,
  JoinRoomPayload,
  DropPiecePayload,
  RematchRequestPayload,
} from '@dropfour/shared';
import {
  rooms,
  createRoom,
  addPlayer,
  resetRoom,
  deleteRoom,
  getRoomIdForSocket,
} from './rooms';
import { dropPiece, checkWin, checkDraw } from './gameLogic';
import { generateRoomId } from './utils';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function registerSocketHandlers(io: TypedServer, socket: TypedSocket): void {
  // ── create_room ────────────────────────────────────────────────────────────
  socket.on('create_room', ({ playerName }: CreateRoomPayload) => {
    const roomId = generateRoomId(new Set(rooms.keys()));
    const room = createRoom(roomId);
    const player = addPlayer(room, socket.id, playerName.trim() || 'Player 1');

    if (!player) {
      socket.emit('error', { message: 'Failed to create room.' });
      return;
    }

    socket.join(roomId);

    socket.emit('room_joined', {
      roomId,
      playerNumber: player.playerNumber,
      board: room.board,
      players: room.players,
      status: room.status,
      currentTurn: room.currentTurn,
    });
  });

  // ── join_room ──────────────────────────────────────────────────────────────
  socket.on('join_room', ({ roomId, playerName }: JoinRoomPayload) => {
    const room = rooms.get(roomId.toUpperCase());

    if (!room) {
      socket.emit('error', { message: `Room "${roomId}" not found.` });
      return;
    }

    if (room.status !== 'waiting') {
      socket.emit('error', { message: 'This room is already full or the game has started.' });
      return;
    }

    const player = addPlayer(room, socket.id, playerName.trim() || 'Player 2');
    if (!player) {
      socket.emit('error', { message: 'Room is full.' });
      return;
    }

    socket.join(roomId);
    room.status = 'playing';

    // Confirm join to the joining player
    socket.emit('room_joined', {
      roomId,
      playerNumber: player.playerNumber,
      board: room.board,
      players: room.players,
      status: room.status,
      currentTurn: room.currentTurn,
    });

    // Notify both players the game is starting
    const [p1, p2] = room.players;
    if (p1 && p2) {
      io.to(roomId).emit('game_start', {
        players: [p1, p2],
        currentTurn: room.currentTurn,
      });
    }
  });

  // ── drop_piece ─────────────────────────────────────────────────────────────
  socket.on('drop_piece', ({ roomId, col }: DropPiecePayload) => {
    const room = rooms.get(roomId);

    if (!room || room.status !== 'playing') {
      socket.emit('error', { message: 'No active game in this room.' });
      return;
    }

    // Find the player by socket id
    const player = room.players.find((p) => p?.id === socket.id);
    if (!player) {
      socket.emit('error', { message: 'You are not a player in this room.' });
      return;
    }

    // Enforce turn
    if (player.playerNumber !== room.currentTurn) {
      socket.emit('error', { message: "It's not your turn." });
      return;
    }

    const result = dropPiece(room.board, col, player.playerNumber);
    if (!result) {
      socket.emit('error', { message: 'Invalid move.' });
      return;
    }

    room.board = result.board;
    const { row } = result;

    // Check win
    if (checkWin(room.board, row, col)) {
      room.status = 'finished';
      room.winner = player.playerNumber;

      io.to(roomId).emit('move_made', {
        board: room.board,
        lastMove: { row, col, player: player.playerNumber },
        currentTurn: room.currentTurn,
      });

      io.to(roomId).emit('game_over', {
        board: room.board,
        winner: player.playerNumber,
      });
      return;
    }

    // Check draw
    if (checkDraw(room.board)) {
      room.status = 'finished';
      room.winner = 'draw';

      io.to(roomId).emit('move_made', {
        board: room.board,
        lastMove: { row, col, player: player.playerNumber },
        currentTurn: room.currentTurn,
      });

      io.to(roomId).emit('game_over', {
        board: room.board,
        winner: 'draw',
      });
      return;
    }

    // Flip turn
    room.currentTurn = room.currentTurn === 1 ? 2 : 1;

    io.to(roomId).emit('move_made', {
      board: room.board,
      lastMove: { row, col, player: player.playerNumber },
      currentTurn: room.currentTurn,
    });
  });

  // ── rematch_request ────────────────────────────────────────────────────────
  socket.on('rematch_request', ({ roomId }: RematchRequestPayload) => {
    const room = rooms.get(roomId);

    if (!room || room.status !== 'finished') {
      socket.emit('error', { message: 'No finished game to rematch.' });
      return;
    }

    const player = room.players.find((p) => p?.id === socket.id);
    if (!player) {
      socket.emit('error', { message: 'You are not a player in this room.' });
      return;
    }

    room.rematchVotes.add(socket.id);

    // Tell the other player someone wants a rematch (optional UX)
    socket.to(roomId).emit('rematch_vote', { voterName: player.name });

    // Both players voted
    const activePlayers = room.players.filter(Boolean);
    if (room.rematchVotes.size >= activePlayers.length && activePlayers.length === 2) {
      resetRoom(room);

      const [p1, p2] = room.players;
      if (p1 && p2) {
        io.to(roomId).emit('rematch_ready', {
          board: room.board,
          currentTurn: room.currentTurn,
          players: [p1, p2],
        });
      }
    }
  });

  // ── disconnect ─────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    const roomId = getRoomIdForSocket(socket.id);
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room) return;

    // Find the departing player before removing
    const departingPlayer = room.players.find((p) => p?.id === socket.id);

    // Notify the other player
    if (departingPlayer) {
      socket.to(roomId).emit('player_disconnected', { playerName: departingPlayer.name });
    }

    // Delete the room — the remaining player must create a new game
    deleteRoom(roomId);
  });
}
