require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');

// import middleware & routes (safe to require before app creation)
const { auth, requireRole } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const appointmentRoutes = require('./routes/appointments');
const adminRoutes = require('./routes/admin');

const Appointment = require('./models/Appointment');

const app = express();
app.use(cors());
app.use(express.json());

// create HTTP server + socket.io
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// helper: emit queue update
async function emitQueueUpdate(doctorId) {
  const queue = await Appointment.find({ doctor: doctorId }).sort({ number: 1 }).populate('patient', 'name email');
  io.to(`doctor_${doctorId}`).emit('appointment:update', queue);
}

// Socket events
io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  socket.on('joinDoctorRoom', (doctorId) => {
    socket.join(`doctor_${doctorId}`);
    console.log('joined room', `doctor_${doctorId}`);
  });

  socket.on('leaveDoctorRoom', (doctorId) => {
    socket.leave(`doctor_${doctorId}`);
  });

  socket.on('disconnect', () => {
    console.log('socket disconnected', socket.id);
  });
});

// expose emitQueue helper to request handlers
app.use((req, res, next) => {
  req.emitQueue = emitQueueUpdate;
  next();
});

// mount public /auth routes (request-otp, verify-otp, login-dev)
app.use('/auth', authRoutes);

// protect admin routes: only accessible to authenticated admin users
// during development, if you want /admin open, comment out the "auth, requireRole('admin')" middleware.
// app.use('/admin', adminRoutes); // <-- unprotected (dev only)
app.use('/admin', auth, requireRole('admin'), adminRoutes);

// appointments routes – protect as needed inside the routes file (or globally)
// If you want to require auth for some appointment actions (recommended), add auth middleware in routes/appointments.js
app.use('/appointments', appointmentRoutes);

// connect to mongo + start server
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/appointments_dev';
mongoose.connect(MONGO_URI)
  .then(() => {
    const PORT = process.env.PORT || 4000;
    server.listen(PORT, () => console.log('Server running on', PORT));
  })
  .catch(err => console.error('mongo err', err));
