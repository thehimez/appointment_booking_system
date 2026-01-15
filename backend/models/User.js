const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true, required: true },
  role: { type: String, enum: ['patient','doctor','admin'], default: 'patient' },
  phone: String,
  otpHash: String,       // added for OTP flow
  otpExpires: Date
}, { timestamps: true });
module.exports = mongoose.model('User', UserSchema);
