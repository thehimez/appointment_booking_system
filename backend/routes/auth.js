// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const OTP_STORE = new Map(); // dev in-memory store. Replace with Redis for prod.
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret';
const OTP_TTL_MS = 1000 * 60 * 5; // 5 minutes

// Build transporter: if EMAIL_HOST present use that, else create Ethereal (dev)
async function createTransporter() {
  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    // Use explicit SMTP server (e.g. Gmail)
    const host = process.env.EMAIL_HOST;
    const port = Number(process.env.EMAIL_PORT || 587);
    const secure = `${process.env.EMAIL_SECURE}`.toLowerCase() === 'true';
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  // Fallback to Ethereal for dev if SMTP not configured
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: { user: testAccount.user, pass: testAccount.pass }
  });
}

// send OTP, return { previewUrl } only if Ethereal used
async function sendOtpEmail(email, code) {
  const transporter = await createTransporter();
  const fromName = process.env.FROM_NAME || 'Appointments App';
  const fromEmail = process.env.FROM_EMAIL || (process.env.EMAIL_USER || `no-reply@example.com`);
  const from = `"${fromName}" <${fromEmail}>`;

  const mailOptions = {
    from,
    to: email,
    subject: 'Your login OTP code',
    text: `Your OTP code is: ${code}`,
    html: `<p>Your OTP code is: <b>${code}</b></p><p>This code is valid for 5 minutes.</p>`
  };

  const info = await transporter.sendMail(mailOptions);

  // If Ethereal was used, nodemailer provides preview URL
  const previewUrl = nodemailer.getTestMessageUrl(info);
  return { previewUrl: previewUrl || null };
}

// POST /auth/request-otp
router.post('/request-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email required' });

    // Optionally require the user exists (for admin login you'd want this)
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'user not found' });

    // generate 6-digit OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + OTP_TTL_MS;
    OTP_STORE.set(email, { code, expiresAt });

    // send email via transporter (Gmail or Ethereal)
    const result = await sendOtpEmail(email, code);

    // If previewUrl exists, return it for dev convenience
    if (result.previewUrl) {
      return res.json({ ok: true, previewUrl: result.previewUrl });
    } else {
      // Real SMTP: just return ok (don't leak anything)
      return res.json({ ok: true });
    }
  } catch (err) {
    console.error('request-otp error', err);
    res.status(500).json({ error: 'internal error' });
  }
});

// POST /auth/verify-otp -> returns { user, token }
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ error: 'email and code required' });

    const entry = OTP_STORE.get(email);
    if (!entry) return res.status(400).json({ error: 'no otp requested' });
    if (Date.now() > entry.expiresAt) {
      OTP_STORE.delete(email);
      return res.status(400).json({ error: 'otp expired' });
    }
    if (entry.code !== String(code)) return res.status(400).json({ error: 'invalid code' });

    // OTP ok -> create JWT for user
    let user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'user not found' });

    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

    OTP_STORE.delete(email);
    res.json({ user: { _id: user._id, name: user.name, email: user.email, role: user.role }, token });
  } catch (err) {
    console.error('verify-otp error', err);
    res.status(500).json({ error: 'internal error' });
  }
});

module.exports = router;
