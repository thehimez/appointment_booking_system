// src/useSocket.js
import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
const SOCKET_URL = 'http://localhost:4000';

export default function useSocket(doctorId, onUpdate) {
  const socketRef = useRef(null);

  // wrap onUpdate so hook deps can include it safely
  const stableOnUpdate = useCallback((data) => {
    if (typeof onUpdate === 'function') onUpdate(data);
  }, [onUpdate]);

  useEffect(() => {
    if (!doctorId) return;

    const s = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = s;

    // auto-join when doctorId is set
    s.emit('joinDoctorRoom', doctorId);

    s.on('appointment:update', (queue) => {
      stableOnUpdate(queue);
    });

    // cleanup on unmount or doctorId change
    return () => {
      try {
        s.emit('leaveDoctorRoom', doctorId);
      } catch (e) {}
      s.disconnect();
      socketRef.current = null;
    };
  }, [doctorId, stableOnUpdate]);
}
