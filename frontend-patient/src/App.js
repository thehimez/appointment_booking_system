// src/App.js
import React, { useEffect, useState } from 'react';
import { apiPost } from './api'; // keep your api helper
import useSocket from './useSocket';
import TopBar from './TopBar';

//
// Patient App with OTP login + logout
//

function Login({ onLogin }) {
  // OTP-style login: request OTP, then verify code
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('request'); // 'request' | 'verify'
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function requestOtp(e) {
    e && e.preventDefault();
    if (!email) return alert('Enter email');
    setLoading(true);
    setMessage('');
    try {
      const data = await apiPost('/auth/request-otp', { email });
      if (data && data.ok) {
        setStep('verify');
        setMessage('OTP sent — check your email (or Ethereal preview when in dev).');
        // for dev, server might return previewUrl; open it for convenience
        if (data.previewUrl) window.open(data.previewUrl, '_blank');
      } else {
        alert(data?.error || 'Failed to request OTP');
      }
    } catch (err) {
      alert('Request failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e && e.preventDefault();
    if (!email || !code) return alert('Enter code');
    setLoading(true);
    setMessage('');
    try {
      const data = await apiPost('/auth/verify-otp', { email, code });
      if (data?.token) {
        // persist token + user for api helpers and TopBar
        localStorage.setItem('token', data.token);
        try { localStorage.setItem('user', JSON.stringify(data.user)); } catch (e) {}
        onLogin(data.user);
      } else {
        alert(data?.error || 'Invalid code');
      }
    } catch (err) {
      alert('Verify failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: '40px auto', padding: 18, border: '1px solid #eee', borderRadius: 8 }}>
      <h3>Patient Login</h3>

      {step === 'request' && (
        <form onSubmit={requestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            type="email"
            style={{ padding: 8 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={loading}>Request OTP</button>
          </div>
          {message && <div style={{ fontSize: 13, color: '#666' }}>{message}</div>}
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={verifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>OTP sent to <b>{email}</b></div>
          <input
            placeholder="6-digit code"
            value={code}
            onChange={e => setCode(e.target.value)}
            style={{ padding: 8, width: 180 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={loading}>Verify & Login</button>
            <button type="button" onClick={() => { setStep('request'); setCode(''); }}>Back</button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function App(){
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });
  const [doctorId, setDoctorId] = useState('');
  const [queue, setQueue] = useState([]);

  // persist user to localStorage when it changes
  useEffect(()=> {
    try {
      if (user) localStorage.setItem('user', JSON.stringify(user));
      else localStorage.removeItem('user');
    } catch (e) {}
  }, [user]);

  // Auto-join when doctorId is set (useSocket should read token from localStorage if needed)
  useSocket(doctorId, setQueue);

  async function bookNow() {
    if (!user || !doctorId) return alert('Please login and provide doctorId');
    const slotTime = new Date().toISOString();
    const res = await apiPost('/appointments', { doctorId, patientId: user._id, slotTime });
    if (res?.error) return alert('Booking failed: ' + res.error);
    alert('Booked! queue number: ' + res.number);
    // booking triggers server emit -> queue will update through socket
  }

  function handleLogout() {
    // clear token & user
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // if your useSocket stores socket globally, ensure it disconnects on logout (your hook might handle this)
    setUser(null);
    // reload to reset app state and show Login
    window.location.reload();
  }

  // login guard: show Login if not logged in
  if (!user) {
    return (
      <div>
        <Login onLogin={(u) => { setUser(u); }} />
      </div>
    );
  }

  return (
    <div>
      {/* TopBar fixed to top-right; clicking Logout clears token+user */}
      <TopBar onLogout={handleLogout} />

      <div style={{ padding:20 }}>
        <h2>Patient App</h2>
        <div>Logged in as: {user.name} ({user.email})</div>

        <div style={{ marginTop:20 }}>
          <h4>Join a doctor (paste doctorId below)</h4>
          <input
            value={doctorId}
            onChange={e => setDoctorId(e.target.value)}
            placeholder="doctorId (paste here)"
            style={{ width: 400 }}
          />
          <div style={{ marginTop:8, fontSize:13, color:'#555' }}>
            The app automatically subscribes to this doctor's live queue when you paste the id.
          </div>
        </div>

        <div style={{ marginTop:20 }}>
          <button onClick={bookNow}>Book Now (creates appointment for now)</button>
        </div>

        <div style={{ marginTop:30 }}>
          <h3>Live Queue</h3>
          {queue.length===0 ? <div>No appointments yet</div> : (
            <ol>
              {queue.map(a => (
                <li key={a._id}>
                  #{a.number} {a.patient?.name} — <b>{a.status}</b>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
