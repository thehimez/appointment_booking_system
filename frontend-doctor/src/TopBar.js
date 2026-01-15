// frontend-doctor/src/TopBar.js
import React, { useState, useEffect } from 'react';

export default function TopBar({ onLogout }) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState('D');

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || localStorage.getItem('doctorUser') || 'null');
      const name = u?.name || u?.email || '';
      setInitial(name ? name.trim()[0].toUpperCase() : 'D');
    } catch (e) {
      setInitial('D');
    }
  }, []);

  return (
    <>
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

      {/* spacer so topbar doesn't overlap content */}
      <div style={{ height: 64 }} />
    </>
  );
}
