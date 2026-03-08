import { useEffect, useReducer, useCallback } from 'react';
import { socket } from '../socket';
import type {
  Board,
  Player,
  GameStatus,
  RoomJoinedPayload,
  GameStartPayload,
  MoveMadePayload,
  GameOverPayload,
  PlayerDisconnectedPayload,
  RematchReadyPayload,
  RematchVotePayload,
  ErrorPayload,
} from '@dropfour/shared';

// ── State ────────────────────────────────────────────────────────────────────

export type AppStatus = 'idle' | GameStatus;

export type GameState = {
  appStatus: AppStatus;
  roomId: string | null;
  playerNumber: 1 | 2 | null;
  board: Board;
  players: [Player | null, Player | null];
  currentTurn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  opponentDisconnected: boolean;
  opponentWantsRematch: boolean; // one player voted, waiting for other
  movePending: boolean;          // between emit and move_made receipt
  error: string | null;
};

const EMPTY_BOARD: Board = Array.from({ length: 6 }, () => Array(7).fill(0) as (0 | 1 | 2)[]);

const INITIAL_STATE: GameState = {
  appStatus: 'idle',
  roomId: null,
  playerNumber: null,
  board: EMPTY_BOARD,
  players: [null, null],
  currentTurn: 1,
  winner: null,
  opponentDisconnected: false,
  opponentWantsRematch: false,
  movePending: false,
  error: null,
};

// ── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'ROOM_JOINED'; payload: RoomJoinedPayload }
  | { type: 'GAME_START'; payload: GameStartPayload }
  | { type: 'MOVE_MADE'; payload: MoveMadePayload }
  | { type: 'GAME_OVER'; payload: GameOverPayload }
  | { type: 'PLAYER_DISCONNECTED'; payload: PlayerDisconnectedPayload }
  | { type: 'REMATCH_READY'; payload: RematchReadyPayload }
  | { type: 'REMATCH_VOTE'; payload: RematchVotePayload }
  | { type: 'SERVER_ERROR'; payload: ErrorPayload }
  | { type: 'MOVE_PENDING' }
  | { type: 'RESET' };

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'ROOM_JOINED':
      return {
        ...state,
        appStatus: action.payload.status,
        roomId: action.payload.roomId,
        playerNumber: action.payload.playerNumber,
        board: action.payload.board,
        players: action.payload.players,
        currentTurn: action.payload.currentTurn,
        error: null,
      };

    case 'GAME_START':
      return {
        ...state,
        appStatus: 'playing',
        players: action.payload.players,
        currentTurn: action.payload.currentTurn,
      };

    case 'MOVE_PENDING':
      return { ...state, movePending: true };

    case 'MOVE_MADE':
      return {
        ...state,
        board: action.payload.board,
        currentTurn: action.payload.currentTurn,
        movePending: false,
      };

    case 'GAME_OVER':
      return {
        ...state,
        appStatus: 'finished',
        board: action.payload.board,
        winner: action.payload.winner,
        movePending: false,
      };

    case 'PLAYER_DISCONNECTED':
      return {
        ...state,
        opponentDisconnected: true,
        appStatus: 'finished',
      };

    case 'REMATCH_VOTE':
      return { ...state, opponentWantsRematch: true };

    case 'REMATCH_READY':
      return {
        ...state,
        appStatus: 'playing',
        board: action.payload.board,
        currentTurn: action.payload.currentTurn,
        players: action.payload.players,
        winner: null,
        opponentDisconnected: false,
        opponentWantsRematch: false,
        movePending: false,
      };

    case 'SERVER_ERROR':
      return { ...state, error: action.payload.message, movePending: false };

    case 'RESET':
      socket.disconnect();
      return INITIAL_STATE;

    default:
      return state;
  }
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useGameRoom() {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  // Subscribe to server→client events
  useEffect(() => {
    const onRoomJoined = (payload: RoomJoinedPayload) =>
      dispatch({ type: 'ROOM_JOINED', payload });
    const onGameStart = (payload: GameStartPayload) =>
      dispatch({ type: 'GAME_START', payload });
    const onMoveMade = (payload: MoveMadePayload) =>
      dispatch({ type: 'MOVE_MADE', payload });
    const onGameOver = (payload: GameOverPayload) =>
      dispatch({ type: 'GAME_OVER', payload });
    const onPlayerDisconnected = (payload: PlayerDisconnectedPayload) =>
      dispatch({ type: 'PLAYER_DISCONNECTED', payload });
    const onRematchReady = (payload: RematchReadyPayload) =>
      dispatch({ type: 'REMATCH_READY', payload });
    const onRematchVote = (payload: RematchVotePayload) =>
      dispatch({ type: 'REMATCH_VOTE', payload });
    const onError = (payload: ErrorPayload) =>
      dispatch({ type: 'SERVER_ERROR', payload });

    socket.on('room_joined', onRoomJoined);
    socket.on('game_start', onGameStart);
    socket.on('move_made', onMoveMade);
    socket.on('game_over', onGameOver);
    socket.on('player_disconnected', onPlayerDisconnected);
    socket.on('rematch_ready', onRematchReady);
    socket.on('rematch_vote', onRematchVote);
    socket.on('error', onError);

    return () => {
      socket.off('room_joined', onRoomJoined);
      socket.off('game_start', onGameStart);
      socket.off('move_made', onMoveMade);
      socket.off('game_over', onGameOver);
      socket.off('player_disconnected', onPlayerDisconnected);
      socket.off('rematch_ready', onRematchReady);
      socket.off('rematch_vote', onRematchVote);
      socket.off('error', onError);
    };
  }, []);

  // ── Actions ────────────────────────────────────────────────────────────────

  const createRoom = useCallback((playerName: string) => {
    socket.connect();
    socket.emit('create_room', { playerName });
  }, []);

  const joinRoom = useCallback((roomId: string, playerName: string) => {
    socket.connect();
    socket.emit('join_room', { roomId: roomId.toUpperCase(), playerName });
  }, []);

  const dropPiece = useCallback(
    (col: number) => {
      if (!state.roomId) return;
      dispatch({ type: 'MOVE_PENDING' });
      socket.emit('drop_piece', { roomId: state.roomId, col });
    },
    [state.roomId],
  );

  const requestRematch = useCallback(() => {
    if (!state.roomId) return;
    socket.emit('rematch_request', { roomId: state.roomId });
  }, [state.roomId]);

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const dismissError = useCallback(() => {
    dispatch({ type: 'SERVER_ERROR', payload: { message: '' } });
  }, []);

  return { state, createRoom, joinRoom, dropPiece, requestRematch, reset, dismissError };
}
