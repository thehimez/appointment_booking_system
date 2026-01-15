// frontend-doctor/src/App.js
import React, { useEffect, useState } from "react";
import { getJSON, putJSON } from "./api";
import useSocket from "./useSocket";
import TopBar from "./TopBar";
import Login from "./Login";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  const [doctorId, setDoctorId] = useState(user?._id || "");
  const [queue, setQueue] = useState([]);

  // persist user
  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");
  }, [user]);

  // recover profile if token exists but user = null
  useEffect(() => {
    async function recover() {
      const token = localStorage.getItem("token");
      if (token && !user) {
        const me = await getJSON("/auth/me");
        if (me && !me.error) {
          setUser(me);
          setDoctorId(me._id || "");
        }
      }
    }
    recover();
  }, []); // run once

  // auto-run socket
  useSocket(doctorId, setQueue);

  // auto-fill doctorId from user
  useEffect(() => {
    if (user && !doctorId) setDoctorId(user._id);
  }, [user]);

  // update appointment status
  async function updateStatus(apptId, status) {
    const res = await putJSON(`/appointments/${apptId}/status`, { status });

    if (res?.error) {
      alert(res.error);
      return;
    }

    setQueue((q) =>
      q.map((a) => (a._id === apptId ? { ...a, status } : a))
    );
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    window.location.reload();
  }

  // LOGIN GUARD
  if (!user) {
    return (
      <Login
        onAuth={({ user, token }) => {
          localStorage.setItem("token", token);
          localStorage.setItem("user", JSON.stringify(user));
          setUser(user);
          setDoctorId(user._id);
        }}
      />
    );
  }

  // MAIN UI
  return (
    <div>
      <TopBar onLogout={logout} />

      <div style={{ padding: 20 }}>
        <h2>Doctor App</h2>
        <div>
          Logged in as: <b>{user.name}</b>
        </div>

        <div style={{ marginTop: 25 }}>
          <h4>Your doctorId</h4>
          <input
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            style={{ width: 400, padding: 8 }}
          />
        </div>

        <h3 style={{ marginTop: 30 }}>Live Queue</h3>

        {queue.length === 0 ? (
          <div>No patients yet.</div>
        ) : (
          <ol>
            {queue.map((a) => (
              <li key={a._id} style={{ marginBottom: 15 }}>
                #{a.number} — {a.patient?.name || a.patient?.email} —{" "}
                <b>{a.status}</b>

                <div style={{ marginTop: 8 }}>
                  {a.status !== "in_progress" && (
                    <button onClick={() => updateStatus(a._id, "in_progress")}>
                      Start
                    </button>
                  )}
                  {a.status !== "completed" && (
                    <button
                      style={{ marginLeft: 8 }}
                      onClick={() => updateStatus(a._id, "completed")}
                    >
                      Complete
                    </button>
                  )}
                  {a.status !== "cancelled" && (
                    <button
                      style={{ marginLeft: 8 }}
                      onClick={() => updateStatus(a._id, "cancelled")}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
