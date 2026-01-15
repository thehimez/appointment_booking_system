Project Description (Appointment Booking + Live Queue System)

This is a MERN-based appointment management system built for clinics/doctors to handle patient bookings and provide a real-time live queue update. The system has one backend server and three separate frontend web apps: Patient App, Doctor App, and Admin Dashboard.

Backend (Server)

The backend is a Node.js + Express server connected to MongoDB.
It handles:

OTP-based authentication (Email OTP via Nodemailer)

JWT token generation and verification

User roles management (patient / doctor / admin)

Appointment creation and status updates

Real-time queue updates using Socket.IO

Admin APIs to manage doctors and users

The server acts as the main controller for the whole system and sends live updates to all connected apps.

Patient Web App

The Patient app is used by patients to:

Login securely using Email OTP

Enter/select a doctorId

Book an appointment

View the live appointment queue in real-time

Get updated instantly when doctor starts/completes appointments

This helps patients know exactly when their turn is coming without waiting blindly.

Doctor Web App

The Doctor app is used by doctors to:

Login securely using Email OTP

View their live patient queue

Update appointment status with one click:

Start appointment

Complete appointment

Cancel appointment

Automatically broadcast changes to patients instantly

This allows doctors to manage appointments smoothly and keep patients updated live.

Admin Dashboard Web App

The Dashboard is used by the admin to:

Login securely using Email OTP

View and manage all users (patients/doctors/admins)

Create doctors/admins and change roles

View doctors and their appointments by date

Monitor the system and test appointments easily

This dashboard acts as the control panel for managing the platform.
