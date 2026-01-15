// frontend-dashboard/src/Login.js
import React, { useState } from 'react';

export default function Login({ onAuth }) {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('request'); // request or verify
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const API_BASE = 'http://localhost:4000';

  async function requestOtp(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(API_BASE + '/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (data.ok) {
        setStep('verify');
        if (data.previewUrl) {
          setPreviewUrl(data.previewUrl);
        }
      } else {
        alert(data.error || 'Error requesting OTP');
      }
    } catch (err) {
      alert('Request failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(API_BASE + '/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      const data = await res.json();

      if (data.token) {
        onAuth(data.token);
      } else {
        alert(data.error || 'Invalid OTP');
      }
    } catch (err) {
      alert('Verify failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 450, margin: '50px auto', border: '1px solid #ddd', padding: 20, borderRadius: 8 }}>
      <h2>Admin Login</h2>

      {step === 'request' && (
        <form onSubmit={requestOtp}>
          <label>Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ width: '100%', padding: 8, marginTop: 5 }}
          />
          <button type="submit" disabled={loading} style={{ marginTop: 15 }}>
            Request OTP
          </button>
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={verifyOtp}>
          <p>OTP sent to: <b>{email}</b></p>

          {previewUrl && (
            <p>
              Dev preview: <a href={previewUrl} target="_blank" rel="noreferrer">Open email</a>
            </p>
          )}

          <label>6-digit Code</label>
          <input
            required
            value={code}
            onChange={e => setCode(e.target.value)}
            style={{ width: 200, padding: 8, marginTop: 5 }}
          />

          <button type="submit" disabled={loading} style={{ marginTop: 15 }}>
            Verify & Login
          </button>
        </form>
      )}
    </div>
  );
}
