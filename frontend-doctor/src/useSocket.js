import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
const SOCKET_URL = 'http://localhost:4000';

export default function useSocket(doctorId, onUpdate) {
  const socketRef = useRef();
  useEffect(() => {
    if (!doctorId) return;
    const s = io(SOCKET_URL);
    socketRef.current = s;
    s.emit('joinDoctorRoom', doctorId);
    s.on('appointment:update', (queue) => {
      onUpdate && onUpdate(queue);
    });
    return () => {
      s.emit('leaveDoctorRoom', doctorId);
      s.disconnect();
    };
  }, [doctorId]);
}
