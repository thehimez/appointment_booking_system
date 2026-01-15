// src/TopBar.js
import React, { useState, useEffect } from 'react';
export default function TopBar({ onLogout }) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState('U');

  useEffect(() => {
    try {
      const userJson = localStorage.getItem('user');
      if (userJson) {
        const u = JSON.parse(userJson);
        const n = u?.name || u?.email || '';
        setInitial(n ? (n.trim()[0] || 'U').toUpperCase() : 'U');
      }
    } catch (e) {}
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
        gap: 8
      }}>
        <div onClick={() => setOpen(!open)} title="Account" style={{
          width: 40, height: 40, borderRadius: '50%',
          background: '#333', color: '#fff', display: 'flex',
          alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontWeight: 600
        }}>{initial}</div>

        {open && (
          <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.12)', padding: 8 }}>
            <div onClick={() => { setOpen(false); onLogout(); }} style={{ padding: '8px 10px', cursor: 'pointer', borderRadius: 6 }}>Logout</div>
          </div>
        )}
      </div>
      <div style={{ height: 64 }} />
    </>
  );
}
