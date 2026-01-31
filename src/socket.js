import { io } from 'socket.io-client';

// Connect to the backend server
// Assuming server runs on port 3000
const socket = io('http://localhost:3000');

export default socket;
