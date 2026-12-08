import { io } from 'socket.io-client';
import { SERVER_URL } from './api/axios.js';

// One new connection per Room page visit. The JWT proves who we are.
export function createSocket() {
  return io(SERVER_URL, { auth: { token: localStorage.getItem('token') } });
}
