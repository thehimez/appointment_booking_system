// frontend-dashboard/src/App.js
import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import Login from './Login';
import TopBar from './TopBar';

const API_BASE = 'http://localhost:4000';
const SOCKET_URL = API_BASE;

// API helpers attach Authorization header if token present
function authHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: 'Bearer ' + token } : {};
}
async function apiGet(path) {
  const res = await fetch(API_BASE + path, { headers: { ...authHeaders() } });
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body)
  });
  return res.json();
}
async function apiPut(path, body) {
  const res = await fetch(API_BASE + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body)
  });
  return res.json();
}
async function apiDelete(path) {
  const res = await fetch(API_BASE + path, { method: 'DELETE', headers: { ...authHeaders() } });
  return res.json();
}

export default function App() {
  const [tab, setTab] = useState('users');

  // Users state
  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState({ name: '', email: '', role: 'doctor' });
  const [userError, setUserError] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  // Doctor state
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState(() => (new Date()).toISOString().slice(0, 10));
  const [appointments, setAppointments] = useState([]);
  const [apptsLoading, setApptsLoading] = useState(false);
  const socketRef = useRef(null);

  // Load users on mount (unconditional hook)
  useEffect(() => {
    loadUsers();
    return () => {
      if (socketRef.current) {
        try {
          socketRef.current.emit('leaveDoctorRoom', socketRef.current.doctorId);
          socketRef.current.disconnect();
        } catch (e) {}
        socketRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When selectedDoctor or date changes fetch appts and setup socket (unconditional hook)
  useEffect(() => {
    if (!selectedDoctor) {
      setAppointments([]);
      if (socketRef.current) {
        try {
          socketRef.current.emit('leaveDoctorRoom', socketRef.current.doctorId);
          socketRef.current.disconnect();
        } catch (e) {}
        socketRef.current = null;
      }
      return;
    }
    fetchAppointments(selectedDoctor._id, date);
    setupSocket(selectedDoctor._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoctor, date]);

  // ----------------- functions -----------------
  async function loadUsers() {
    setUsersLoading(true);
    try {
      const data = await apiGet('/admin/users');
      if (Array.isArray(data)) {
        setUsers(data);
        setDoctors((data || []).filter(u => u.role === 'doctor'));
      } else {
        console.warn('/admin/users returned unexpected:', data);
        setUsers([]);
        setDoctors([]);
        if (data && data.error) alert('Failed to load users: ' + data.error);
      }
    } catch (err) {
      console.error('loadUsers error', err);
      setUsers([]);
      setDoctors([]);
      alert('Failed to load users. Check backend.');
    } finally {
      setUsersLoading(false);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setUserError('');
    try {
      const res = await apiPost('/admin/users', userForm);
      if (!res) throw new Error('No response from server');
      if (res.error) {
        setUserError(res.error);
        return;
      }
      await loadUsers();
      setUserForm({ name: '', email: '', role: 'doctor' });
      setTab('users');
    } catch (err) {
      console.error('create user failed', err);
      setUserError(err.message || 'Create failed');
    }
  }

  async function handleChangeRole(userId, newRole) {
    try {
      const res = await apiPut(`/admin/users/${userId}/role`, { role: newRole });
      if (!res) throw new Error('No response');
      if (res.error) throw new Error(res.error);
      setUsers(prev => prev.map(u => (u._id === res._id ? res : u)));
      setDoctors(prev => {
        let next = prev.filter(d => d._id !== res._id);
        if (res.role === 'doctor') next.push(res);
        return next.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      });
    } catch (err) {
      console.error('role change failed', err);
      alert('Failed to change role: ' + (err.message || 'error'));
    }
  }

  async function handleDeleteUser(userId) {
    if (!window.confirm('Delete this user?')) return;
    try {
      const res = await apiDelete(`/admin/users/${userId}`);
      if (res && res.error) throw new Error(res.error);
      setUsers(prev => prev.filter(x => x._id !== userId));
      setDoctors(d => d.filter(x => x._id !== userId));
    } catch (err) {
      console.error('delete failed', err);
      alert('Delete failed: ' + (err.message || 'error'));
    }
  }

  async function fetchAppointments(doctorId, forDate) {
    setApptsLoading(true);
    try {
      const appts = await apiGet(`/admin/doctors/${doctorId}/appointments?date=${forDate}`);
      if (Array.isArray(appts)) {
        setAppointments(appts);
      } else {
        console.warn('appointments endpoint returned:', appts);
        setAppointments([]);
        if (appts && appts.error) alert('Failed to load appointments: ' + appts.error);
      }
    } catch (err) {
      console.error('fetchAppointments error', err);
      setAppointments([]);
      alert('Failed to load appointments');
    } finally {
      setApptsLoading(false);
    }
  }

  async function handleCreateTestAppointment() {
    if (!selectedDoctor) return alert('Select doctor first');
    try {
      const patient = await apiPost('/auth/login-dev', {
        name: `Test P ${Date.now() % 1000}`,
        email: `test${Date.now()}@ex.com`,
        role: 'patient'
      });
      const patientId = patient?.user?._id || patient?._id;
      if (!patientId) {
        alert('Failed to create test patient');
        return;
      }
      const slotTime = new Date().toISOString();
      await apiPost('/appointments', { doctorId: selectedDoctor._id, patientId, slotTime });
    } catch (err) {
      console.error('create test appt error', err);
      alert('Failed to create test appointment.');
    }
  }

  async function changeApptStatus(apptId, status) {
    try {
      const res = await apiPut(`/appointments/${apptId}/status`, { status });
      if (res && res.error) throw new Error(res.error);
    } catch (err) {
      console.error('changeApptStatus error', err);
      alert('Failed to update appointment status: ' + (err.message || 'error'));
    }
  }

  function setupSocket(doctorId) {
    if (socketRef.current) {
      try {
        socketRef.current.emit('leaveDoctorRoom', socketRef.current.doctorId);
        socketRef.current.disconnect();
      } catch (e) {}
      socketRef.current = null;
    }
    if (!doctorId) return;
    const s = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = s;
    socketRef.current.doctorId = doctorId;
    s.on('connect', () => s.emit('joinDoctorRoom', doctorId));
    s.on('appointment:update', (queue) => {
      if (Array.isArray(queue)) setAppointments(queue);
      else console.warn('appointment:update payload not array', queue);
    });
  }

  // logout handler (clears token + disconnects)
  function handleLogout() {
    localStorage.removeItem('token');
    if (socketRef.current) {
      try {
        socketRef.current.emit('leaveDoctorRoom', socketRef.current.doctorId);
        socketRef.current.disconnect();
      } catch (e) {}
      socketRef.current = null;
    }
    window.location.reload();
  }

  // ----------------- LOGIN GUARD (placed AFTER hooks) -----------------
  const storedToken = localStorage.getItem('token');
  if (!storedToken) {
    return (
      <div style={{ padding: 20 }}>
        <Login onAuth={(token) => {
          localStorage.setItem('token', token);
          window.location.reload();
        }} />
      </div>
    );
  }

  // ----------------- RENDER UI -----------------
  return (
    <div>
      <TopBar onLogout={handleLogout} />

      <div style={{ padding: 20 }}>
        <h1>Admin Dashboard</h1>

        <div style={{ marginBottom: 18 }}>
          <button onClick={() => setTab('users')} style={{ marginRight: 8, fontWeight: tab === 'users' ? '700' : '400' }}>Users</button>
          <button onClick={() => setTab('doctor')} style={{ fontWeight: tab === 'doctor' ? '700' : '400' }}>Doctor View</button>
        </div>

        {tab === 'users' && (
          <section>
            <h2>Manage Users</h2>

            <form onSubmit={handleCreateUser} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
              <input placeholder="Name" value={userForm.name} onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))} />
              <input placeholder="Email" required value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} />
              <select value={userForm.role} onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))}>
                <option value="patient">patient</option>
                <option value="doctor">doctor</option>
                <option value="admin">admin</option>
              </select>
              <button type="submit">Create</button>
            </form>
            {userError && <div style={{ color: 'red' }}>{userError}</div>}

            <h3>Users</h3>
            {usersLoading ? <div>Loading users...</div> : (
              <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead>
                <tbody>
                  {Array.isArray(users) && users.length > 0 ? users.map(u => (
                    <tr key={u._id}>
                      <td>{u.name || '-'}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>
                        <select value={u.role} onChange={e => handleChangeRole(u._id, e.target.value)}>
                          <option value="patient">patient</option>
                          <option value="doctor">doctor</option>
                          <option value="admin">admin</option>
                        </select>
                        <button style={{ marginLeft: 8 }} onClick={() => handleDeleteUser(u._id)}>Delete</button>
                        <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>id: {u._id}</div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center' }}>{usersLoading ? 'Loading users...' : 'No users found.'}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </section>
        )}

        {tab === 'doctor' && (
          <section>
            <h2>Doctor View</h2>

            <div style={{ marginBottom: 12 }}>
              <label>Select doctor: </label>
              <select value={selectedDoctor?._id || ''} onChange={e => {
                const id = e.target.value;
                const d = doctors.find(x => x._id === id);
                setSelectedDoctor(d || null);
                setAppointments([]);
              }} style={{ marginRight: 12 }}>
                <option value="">-- choose doctor --</option>
                {doctors.map(d => <option key={d._1d} value={d._id}>{d.name || d.email}</option>)}
              </select>

              <label style={{ marginLeft: 12 }}>Date: </label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ marginLeft: 8 }} />

              <button style={{ marginLeft: 12 }} onClick={handleCreateTestAppointment}>Create test appointment</button>
            </div>

            {!selectedDoctor ? (
              <div>Please select a doctor to view today's appointments.</div>
            ) : (
              <div>
                <h3>Appointments for {selectedDoctor.name || selectedDoctor.email} ({date})</h3>
                {apptsLoading ? <div>Loading...</div> : (
                  <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr><th>#</th><th>Patient</th><th>SlotTime</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {appointments.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>No appointments</td></tr>
                      ) : appointments.map(a => (
                        <tr key={a._id}>
                          <td style={{ width: 50 }}>{a.number}</td>
                          <td>{a.patient?.name || a.patient?.email}</td>
                          <td>{new Date(a.slotTime).toLocaleString()}</td>
                          <td>{a.status}</td>
                          <td>
                            {a.status !== 'in_progress' && <button onClick={() => changeApptStatus(a._id, 'in_progress')}>Start</button>}
                            {a.status !== 'completed' && <button onClick={() => changeApptStatus(a._id, 'completed')} style={{ marginLeft: 8 }}>Complete</button>}
                            {a.status !== 'cancelled' && <button onClick={() => changeApptStatus(a._id, 'cancelled')} style={{ marginLeft: 8 }}>Cancel</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
