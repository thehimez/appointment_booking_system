// frontend-dashboard/src/TopBar.js
import React, { useState, useEffect } from 'react';

export default function TopBar({ onLogout }) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState('A');

  // try to read user name from token (optional) to show initial
  useEffect(() => {
    try {
      const t = localStorage.getItem('token');
      if (!t) return;
      const payload = JSON.parse(atob(t.split('.')[1]));
      // If you stored name in token later, use payload.name; else use email sub as fallback
      const name = payload?.name || payload?.email || '';
      setInitial(name ? (name.trim()[0] || 'A').toUpperCase() : 'A');
    } catch (e) {
      setInitial('A');
    }
  }, []);

  return (
    <>
      {/* fixed positioned small top-right bar so it's always visible */}
      <div style={{
        position: 'fixed',
        top: 12,
        right: 12,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'auto'
      }}>
        <div
          onClick={() => setOpen(!open)}
          title="Account"
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: '#333',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            userSelect: 'none',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            fontWeight: 600,
            fontSize: 16
          }}
        >
          {initial}
        </div>

        {open && (
          <div
            style={{
              background: '#fff',
              borderRadius: 8,
              boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
              padding: 8,
              minWidth: 120
            }}
          >
            <div
              onClick={() => { setOpen(false); onLogout(); }}
              style={{
                padding: '8px 10px',
                cursor: 'pointer',
                borderRadius: 6
              }}
            >
              Logout
            </div>
          </div>
        )}
      </div>

      {/* an invisible spacer so fixed TopBar doesn't overlap content (optional) */}
      <div style={{ height: 64 }} />
    </>
  );
}
