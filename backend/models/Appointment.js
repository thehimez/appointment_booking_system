const mongoose = require('mongoose');
const AppointmentSchema = new mongoose.Schema({
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  slotTime: Date,
  number: Number, // queue number
  status: { type: String, enum: ['scheduled','checked_in','in_progress','completed','cancelled'], default: 'scheduled' },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Appointment', AppointmentSchema);
