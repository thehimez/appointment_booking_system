// frontend-doctor/src/Login.js
import React, { useState } from "react";
import { postJSON, getJSON } from "./api";

export default function Login({ onAuth }) {
  const [mode, setMode] = useState("request"); // request | verify
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // STEP 1 — Request OTP
  async function requestOtp(e) {
    e.preventDefault();

    if (!email) return alert("Enter email");

    setLoading(true);
    setMessage("");

    const res = await postJSON("/auth/request-otp", { email });

    if (res?.ok) {
      setMode("verify");
      setMessage("OTP sent to email");

      if (res.previewUrl) {
        window.open(res.previewUrl, "_blank"); // ethereal dev preview
      }
    } else {
      setMessage(res?.error || "OTP request failed");
    }

    setLoading(false);
  }

  // STEP 2 — Verify OTP
  async function verifyOtp(e) {
    e.preventDefault();
    if (!otp) return alert("Enter OTP");

    setLoading(true);
    setMessage("");

    const res = await postJSON("/auth/verify-otp", { email, code: otp });

    console.log("verify-otp response:", res);

    const token = res?.token;
    const user = res?.user;

    if (!token) {
      setMessage("Invalid OTP or no token returned");
      setLoading(false);
      return;
    }

    // store token
    localStorage.setItem("token", token);

    // If server returned user, great — otherwise fetch /auth/me
    let finalUser = user;

    if (!finalUser) {
      const me = await getJSON("/auth/me");
      if (!me.error) finalUser = me;
    }

    if (!finalUser) {
      alert("Login failed — user missing");
      setLoading(false);
      return;
    }

    // store user
    localStorage.setItem("user", JSON.stringify(finalUser));

    // notify parent
    onAuth({ user: finalUser, token });

    setLoading(false);
  }

  return (
    <div
      style={{
        maxWidth: 420,
        margin: "60px auto",
        padding: 20,
        border: "1px solid #ddd",
        borderRadius: 8,
      }}
    >
      <h2>Doctor Login</h2>
      <p style={{ fontSize: 13, color: "#555" }}>
        Only registered doctor emails can sign in.
      </p>

      {mode === "request" && (
        <form
          onSubmit={requestOtp}
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <input
            type="email"
            placeholder="Enter your doctor email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: 10 }}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Request OTP"}
          </button>

          {message && <div style={{ color: "green" }}>{message}</div>}
        </form>
      )}

      {mode === "verify" && (
        <form
          onSubmit={verifyOtp}
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <div>OTP sent to <b>{email}</b></div>
          <input
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            style={{ padding: 10 }}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("request");
              setOtp("");
            }}
          >
            Back
          </button>

          {message && <div style={{ color: "red" }}>{message}</div>}
        </form>
      )}
    </div>
  );
}
