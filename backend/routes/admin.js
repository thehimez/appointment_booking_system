// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');

// GET /admin/users  -> list all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().sort({ role: -1, name: 1 }); // doctors/admins first
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/users -> create a user (name, email, role)
router.post('/users', async (req, res) => {
  try {
    const { name, email, role = 'patient' } = req.body;
    if (!email) return res.status(400).json({ error: 'email required' });
    // upsert: don't create duplicate email
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: 'user with this email already exists' });
    user = await User.create({ name, email, role });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /admin/users/:id/role -> change role
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['patient', 'doctor', 'admin'].includes(role)) return res.status(400).json({ error: 'invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ error: 'not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/users/:id -> delete user (dev convenience)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

// backend/routes/admin.js  (append below existing routes)
const Appointment = require('../models/Appointment');

// GET /admin/doctors -> list users with role 'doctor' (alias for /admin/users filtered)
router.get('/doctors', async (req, res) => {
  try {
    const docs = await User.find({ role: 'doctor' }).sort({ name: 1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/doctors/:doctorId/appointments?date=YYYY-MM-DD
router.get('/doctors/:doctorId/appointments', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);

    const appts = await Appointment.find({
      doctor: doctorId,
      slotTime: { $gte: dayStart, $lt: dayEnd }
    })
      .sort({ number: 1 })
      .populate('patient', 'name email');

    res.json(appts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
