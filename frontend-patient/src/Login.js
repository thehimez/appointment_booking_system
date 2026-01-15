function Login({ onAuth }) {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [mode, setMode] = useState('request'); // request | verify
  const [message, setMessage] = useState('');

  async function requestOtp() {
    setMessage('');
    const res = await apiPost('/auth/request-otp', { email });
    if (res.error) return alert(res.error);
    setMode('verify');
    setMessage('An OTP has been sent to your email.');
  }

  async function verifyOtp() {
    setMessage('');
    const res = await apiPost('/auth/verify-otp', { email, otp });
    if (res.error) return alert(res.error);
    onAuth(res.token);
  }

  return (
    <div style={{
      width: 420,
      margin: '70px auto',
      padding: 25,
      border: '1px solid #ddd',
      borderRadius: 8
    }}>
      <h2>Patient Login</h2>

      {/* Email */}
      <input
        type="email"
        placeholder="Email"
        value={email}
        style={{ width: '100%', marginBottom: 12 }}
        onChange={e => setEmail(e.target.value)}
      />

      {/* Request OTP */}
      {mode === 'request' && (
        <button onClick={requestOtp}>Request OTP</button>
      )}

      {/* OTP Verification */}
      {mode === 'verify' && (
        <>
          <input
            placeholder="Enter OTP"
            value={otp}
            onChange={e => setOtp(e.target.value)}
            style={{ width: '100%', marginTop: 10, marginBottom: 10 }}
          />
          <button onClick={verifyOtp}>Verify OTP</button>
        </>
      )}

      {message && (
        <div style={{ marginTop: 12, color: 'green' }}>{message}</div>
      )}
    </div>
  );
}
