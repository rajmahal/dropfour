import { useState, useEffect } from 'react';

type LobbyProps = {
  onCreateRoom: (name: string) => void;
  onJoinRoom: (roomId: string, name: string) => void;
  isConnecting: boolean;
  error: string | null;
  onDismissError: () => void;
};

export function Lobby({ onCreateRoom, onJoinRoom, isConnecting, error, onDismissError }: LobbyProps) {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  // Pre-fill room code from ?room= query param (shareable link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) setRoomCode(room.toUpperCase());
  }, []);

  function handleCreate() {
    if (!name.trim()) return;
    onCreateRoom(name.trim());
  }

  function handleJoin() {
    if (!name.trim() || !roomCode.trim()) return;
    onJoinRoom(roomCode.trim(), name.trim());
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        gap: 32,
        padding: 24,
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <h1
          style={{
            fontSize: 48,
            fontWeight: 900,
            margin: 0,
            background: 'linear-gradient(135deg, #e63946, #f4d03f)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          DropFour
        </h1>
        <p style={{ color: '#888', margin: '8px 0 0', fontSize: 15 }}>
          Real-time 2-player Connect Four
        </p>
      </div>

      {error && (
        <div
          style={{
            background: '#6b2737',
            border: '1px solid #c0392b',
            borderRadius: 8,
            padding: '12px 20px',
            maxWidth: 400,
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{error}</span>
          <button
            onClick={onDismissError}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 18 }}
          >
            ×
          </button>
        </div>
      )}

      <div
        style={{
          background: '#16213e',
          borderRadius: 16,
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div>
          <label style={{ fontSize: 13, color: '#aaa', display: 'block', marginBottom: 6 }}>
            Your display name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            maxLength={20}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                roomCode ? handleJoin() : handleCreate();
              }
            }}
            style={inputStyle}
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={!name.trim() || isConnecting}
          style={primaryBtn(!name.trim() || isConnecting)}
        >
          {isConnecting ? 'Creating…' : '+ Create Game'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, height: 1, background: '#333' }} />
          <span style={{ color: '#555', fontSize: 13 }}>or join</span>
          <div style={{ flex: 1, height: 1, background: '#333' }} />
        </div>

        <div>
          <label style={{ fontSize: 13, color: '#aaa', display: 'block', marginBottom: 6 }}>
            Room code
          </label>
          <input
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="XXXXXX"
            maxLength={6}
            style={{ ...inputStyle, fontFamily: 'monospace', letterSpacing: 3, textTransform: 'uppercase' }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleJoin(); }}
          />
        </div>

        <button
          onClick={handleJoin}
          disabled={!name.trim() || !roomCode.trim() || isConnecting}
          style={secondaryBtn(!name.trim() || !roomCode.trim() || isConnecting)}
        >
          {isConnecting ? 'Joining…' : 'Join Game →'}
        </button>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0f3460',
  border: '1px solid #1a4a7a',
  borderRadius: 8,
  padding: '12px 14px',
  color: '#eee',
  fontSize: 15,
  boxSizing: 'border-box',
  outline: 'none',
};

function primaryBtn(disabled: boolean): React.CSSProperties {
  return {
    background: disabled ? '#333' : 'linear-gradient(135deg, #e63946, #c1121f)',
    border: 'none',
    borderRadius: 8,
    padding: '14px',
    color: disabled ? '#666' : '#fff',
    fontWeight: 700,
    fontSize: 15,
    cursor: disabled ? 'default' : 'pointer',
    transition: 'opacity 0.2s',
  };
}

function secondaryBtn(disabled: boolean): React.CSSProperties {
  return {
    background: disabled ? '#333' : '#0d47a1',
    border: 'none',
    borderRadius: 8,
    padding: '14px',
    color: disabled ? '#666' : '#fff',
    fontWeight: 700,
    fontSize: 15,
    cursor: disabled ? 'default' : 'pointer',
    transition: 'background 0.2s',
  };
}
