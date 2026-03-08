# DropFour — Product Requirements Document

> Real-time 2-player Connect Four in the browser. No accounts. Just share a link and play.

---

## 1. Product Overview

**App name:** DropFour (alternatively: ConnectFour)

**Elevator pitch:** Open the app, enter a display name, create a game room, send the link to a friend, and play Connect Four in real time — no sign-up, no downloads, no configuration.

**Primary goal (v1):** Teach and demonstrate core real-time multiplayer game concepts:
- WebSocket-based state sync between two clients
- Room creation and shareable link joining
- Server-side turn enforcement
- Win/draw detection
- Disconnect handling and notification
- Public free-tier deployment

---

## 2. User Stories

| Story | Acceptance Criteria |
|---|---|
| As Player 1, I can create a game and get a shareable link | After entering a name and clicking "Create Game", I see a link I can copy |
| As Player 2, I can join via the link | Opening the link pre-fills the room code; entering a name and clicking "Join" puts me in the game |
| As both players, the game starts automatically when both are connected | No manual "start" button needed; game begins as soon as P2 joins |
| As the active player, I can drop a piece into any non-full column | Clicking a column drops my colored disc into the lowest empty row |
| As the inactive player, I cannot move during my opponent's turn | Clicking columns does nothing; server rejects any out-of-turn move |
| As a player, I see win/draw results | A banner announces the winner or "It's a draw!" when the game ends |
| As a player, I can request a rematch | Both players must click "Rematch" for the board to reset |
| As a player, I'm notified if my opponent disconnects | A message appears; I can start a new game from the same screen |

---

## 3. Non-Requirements (v1 Scope Exclusions)

- No user accounts or authentication
- No spectators (2 players only)
- No game history or replays
- No chat
- No AI opponent
- No mobile-specific optimizations (responsive is fine, touch not required)
- No room persistence across server restarts (ephemeral in-memory state is acceptable)

---

## 4. Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React 18 + Vite + TypeScript | Component model fits game UI; TSX for type-safe props; Vite for fast HMR |
| Real-time | Socket.io (client + server) | Explicit WebSocket event model; teaches room/event concepts directly; mature ecosystem |
| Backend | Node.js + Express | Minimal HTTP layer; Socket.io native integration |
| State | In-memory `Map<roomId, GameRoom>` | No database needed; rooms are ephemeral; simple to reason about |
| Hosting (backend) | Railway | Free tier; persistent WebSocket support; git-push deploy |
| Hosting (frontend) | Cloudflare Pages | Free; global CDN; native Vite support |

**Rejected alternatives:**
- **Vercel** for backend — serverless functions cannot maintain WebSocket connections
- **PartyKit** — abstracts away the WebSocket concepts this project aims to teach
- **Supabase Realtime** — database overhead unnecessary for ephemeral game rooms
- **Fly.io** — removed free tier in 2024

---

## 5. Architecture

### 5.1 Monorepo Structure

```
connect-four/
├── package.json                   # npm workspaces root
├── .gitignore
├── docs/
│   └── PRD.md                     # This file
├── shared/
│   ├── package.json
│   └── types.ts                   # All shared TypeScript types + socket payload types
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── Dockerfile                 # For Railway deployment
│   └── src/
│       ├── index.ts               # Express + Socket.io server entry point
│       ├── rooms.ts               # In-memory room Map + reverse socketId→roomId Map
│       ├── gameLogic.ts           # Pure functions: dropPiece, checkWin, checkDraw
│       ├── socketHandlers.ts      # All socket event handlers (registered per connection)
│       └── utils.ts               # generateRoomId()
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx                # Switches between Lobby and Game views
        ├── socket.ts              # Singleton socket.io-client (autoConnect: false)
        ├── hooks/
        │   └── useGameRoom.ts     # Central hook: socket events → React state + actions
        └── components/
            ├── Lobby.tsx          # Name input, Create/Join buttons, share link display
            ├── Board.tsx          # 7×6 grid, column click handler
            ├── Cell.tsx           # Single disc cell (empty/red/yellow)
            ├── GameStatus.tsx     # Turn indicator, win/draw/disconnect banners
            ├── PlayerBadge.tsx    # Player name + color + active indicator
            ├── ShareLink.tsx      # Displays + copies the room URL
            └── RematchButton.tsx  # Shown after game ends; tracks vote state
```

### 5.2 Core Data Types

```typescript
// shared/types.ts

export type Board = (0 | 1 | 2)[][];  // 6 rows × 7 cols; 0=empty, 1=P1, 2=P2

export type Player = {
  id: string;          // socket.id
  name: string;
  playerNumber: 1 | 2;
};

// Server-internal room state (not fully serialized to clients)
export type GameRoom = {
  id: string;
  players: [Player | null, Player | null];
  board: Board;
  currentTurn: 1 | 2;
  status: 'waiting' | 'playing' | 'finished';
  winner: 1 | 2 | 'draw' | null;
  rematchVotes: Set<string>;   // socket ids — NOT serialized to clients
  startingPlayer: 1 | 2;      // alternates on rematch
};
```

### 5.3 Socket Event Protocol

All events are typed via `shared/types.ts`.

**Client → Server:**

| Event | Payload | Description |
|---|---|---|
| `create_room` | `{ playerName: string }` | P1 creates a new room |
| `join_room` | `{ roomId: string; playerName: string }` | P2 joins by room code |
| `drop_piece` | `{ roomId: string; col: number }` | Drop in column 0–6 |
| `rematch_request` | `{ roomId: string }` | Vote for rematch |

**Server → Client:**

| Event | Payload | Description |
|---|---|---|
| `room_joined` | `RoomJoinedPayload` | Confirms join with full room snapshot |
| `game_start` | `GameStartPayload` | Both players connected; game begins |
| `move_made` | `MoveMadePayload` | Valid move applied; updated board |
| `game_over` | `GameOverPayload` | Win or draw detected |
| `player_disconnected` | `{ playerName: string }` | Opponent left |
| `rematch_ready` | `RematchReadyPayload` | Both voted; fresh game state |
| `rematch_vote` | `{ voterName: string }` | One player voted (optional UX feedback) |
| `error` | `{ message: string }` | Server rejected an action |

### 5.4 Room Lifecycle

```
[Room Created]  status='waiting', players=[P1, null]
       │
       │  join_room (P2)
       ▼
[Both Connected]  status='playing', board=empty, currentTurn=1
       │
       │  drop_piece (alternating, server-enforced)
       ▼
[Game In Progress]  board evolves each move
       │
       │  checkWin or checkDraw = true
       ▼
[Game Finished]  status='finished', winner=1|2|'draw'
       │
       │  both rematch_request received
       ▼
[Rematch]  board=empty, currentTurn flipped, status='playing'
       │
       └──► (loop back to Game In Progress)

[Disconnect at any point]
       │  room deleted, remaining player notified
       ▼
[Room Gone]  remaining player sees "Opponent disconnected" + "New Game" button
```

### 5.5 Win Detection Algorithm

Check from the last-placed piece only (not a full board scan) using 4 direction-pairs:

```
[0, 1]  → horizontal
[1, 0]  → vertical
[1, 1]  → diagonal (↘)
[1,-1]  → anti-diagonal (↙)
```

For each direction pair `[dr, dc]`:
- Walk in direction `+[dr, dc]` counting consecutive matching cells
- Walk in direction `-[dr, dc]` counting consecutive matching cells
- If total count + 1 (the piece itself) ≥ 4 → win

Draw: check if every cell in row 0 is non-zero (board is full, no winner).

---

## 6. Key Implementation Notes

1. **`autoConnect: false` on socket client** — WebSocket opens only when user submits their name; prevents a dangling connection on page load.

2. **Reverse `socketId → roomId` Map is mandatory** — The `disconnect` event only provides socket ID. Without a reverse map you must scan all rooms. With it, cleanup is O(1). This is the most common Socket.io room bug.

3. **Server-side turn enforcement** — `drop_piece` handler checks `player.playerNumber === room.currentTurn`; rejects with `error` event if wrong. Client-side guard is UX only.

4. **Shared types via path alias, no build step** — Both `server/tsconfig.json` and `client/vite.config.ts` alias `@connect-four/shared` to `../shared/types.ts`. Edit once, both sides see it immediately.

5. **CORS exact origin** — `CLIENT_URL` in server config must match exactly what the browser sends (no trailing slash). Socket.io is strict about this.

6. **`?room=XXXX` shareable links** — `App.tsx` reads `URLSearchParams` on mount and pre-fills the join field. No routing library needed.

7. **Rematch turn alternation** — `startingPlayer` field on the room flips (1→2→1) on each reset, giving fair first-move distribution.

---

## 7. Phased Implementation Plan

### Phase 0: Project Setup
- Root `package.json` with npm workspaces (`shared`, `server`, `client`)
- TypeScript configured for server (CommonJS) and client (ESNext)
- Path alias `@connect-four/shared` in both `tsconfig.json` and `vite.config.ts`
- `concurrently` dev script to run both servers
- `.gitignore`

**Gate:** `npx tsc --noEmit` passes in both `server/` and `client/`

### Phase 1: Core Game Logic
- `createEmptyBoard()` — 6×7 zero array
- `dropPiece(board, col, player)` — bottom-up column scan, return new board or null
- `checkWin(board, lastRow, lastCol)` — direction-pair algorithm
- `checkDraw(board)` — top row full check
- Test script covering all cases

**Gate:** Test script runs with zero assertion failures

### Phase 2: Server + Socket.io
- Express server + Socket.io setup, CORS, health endpoint
- Room Map + `socketToRoom` reverse Map
- All 5 socket event handlers with full validation
- Disconnect cleanup

**Gate:** Manual two-client test via `wscat` or Node integration script

### Phase 3: React Frontend
- Socket singleton with `autoConnect: false`
- `useGameRoom` hook — all S→C events → state; all actions → emit
- All components: Lobby, Board, Cell, GameStatus, PlayerBadge, ShareLink, RematchButton
- URL param parsing for shareable links

**Gate:** Two browser tabs, full game including share-link join

### Phase 4: Polish + Edge Cases
- Disconnect mid-game UX
- Rematch vote state ("Waiting for opponent...")
- Full-column cursor and click guard
- Error banner
- In-flight move guard (disable board between emit and `move_made`)

**Gate:** Disconnect test, rematch test, rapid-click test

### Phase 5: Deployment
- Railway: push to GitHub → new project → set `CLIENT_URL` env var
- Cloudflare Pages: build `cd client && npm run build`, output `client/dist`, set `VITE_SERVER_URL`

**Gate:** Two real devices, production URLs, `wss://` in Network tab

---

## 8. Deployment Configuration

### Backend (Railway)

Environment variables:
- `PORT` — set automatically by Railway
- `CLIENT_URL` — your Cloudflare Pages URL (e.g. `https://dropfour.pages.dev`)

`server/package.json` scripts:
```json
{
  "build": "tsc",
  "start": "node dist/index.js"
}
```

Railway detects `start` script automatically via nixpacks — no Dockerfile required for basic deployment.

### Frontend (Cloudflare Pages)

Build settings:
- Build command: `cd client && npm run build`
- Build output directory: `client/dist`
- Root directory: `/` (full monorepo)

Environment variable:
- `VITE_SERVER_URL` — your Railway backend URL (e.g. `https://dropfour-production.up.railway.app`)

---

## 9. Future Considerations (Post-v1)

- Persistent room state (Redis) so server restarts don't kill live games
- Spectator mode
- Mobile touch support
- Room expiry (auto-delete idle rooms after N minutes)
- Custom room codes (vanity URLs)
- Sound effects
