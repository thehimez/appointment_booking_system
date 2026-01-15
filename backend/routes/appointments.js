const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const User = require('../models/User');

// create appointment (patient books)
router.post('/', async (req, res) => {
  try {
    const { doctorId, patientId, slotTime } = req.body;
    if (!doctorId || !patientId) return res.status(400).json({ error: 'doctorId & patientId required' });

    // compute queue number for the doctor on that day (simple)
    const start = new Date(slotTime);
    const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate()+1);

    const count = await Appointment.countDocuments({ doctor: doctorId, slotTime: { $gte: dayStart, $lt: dayEnd } });
    const number = count + 1;

    const appt = await Appointment.create({ doctor: doctorId, patient: patientId, slotTime, number });
    // emit update (we'll attach emit function in server)
    req.emitQueue && req.emitQueue(doctorId);
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get doctor's appointments for a date
router.get('/doctor/:doctorId', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query; // YYYY-MM-DD or omitted -> today
    const d = date ? new Date(date) : new Date();
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate()+1);

    const appts = await Appointment.find({ doctor: doctorId, slotTime: { $gte: dayStart, $lt: dayEnd } })
      .sort({ number: 1 })
      .populate('patient', 'name email');

    res.json(appts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// update appointment status (doctor uses)
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const appt = await Appointment.findByIdAndUpdate(id, { status }, { new: true }).populate('patient', 'name email');
    if (!appt) return res.status(404).json({ error: 'not found' });
    req.emitQueue && req.emitQueue(appt.doctor.toString());
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
