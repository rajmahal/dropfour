import { useState } from 'react';

type ShareLinkProps = {
  roomId: string;
};

export function ShareLink({ roomId }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}?room=${roomId}`;

  function copy() {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div
      style={{
        background: '#0f3460',
        border: '1px solid #1a4a7a',
        borderRadius: 8,
        padding: '14px 18px',
        maxWidth: 460,
        width: '100%',
      }}
    >
      <div style={{ fontSize: 12, color: '#88aacc', marginBottom: 8 }}>
        Share this link with your opponent:
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          readOnly
          value={url}
          style={{
            flex: 1,
            background: '#1a1a2e',
            border: '1px solid #333',
            borderRadius: 6,
            padding: '8px 12px',
            color: '#eee',
            fontSize: 13,
            fontFamily: 'monospace',
          }}
          onClick={(e) => (e.target as HTMLInputElement).select()}
        />
        <button
          onClick={copy}
          style={{
            background: copied ? '#2e7d32' : '#0d47a1',
            border: 'none',
            borderRadius: 6,
            padding: '8px 16px',
            color: '#fff',
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'background 0.2s',
          }}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <div style={{ fontSize: 11, color: '#666', marginTop: 8 }}>
        Room code: <strong style={{ color: '#aaa', letterSpacing: 2 }}>{roomId}</strong>
      </div>
    </div>
  );
}
