
import { io } from 'socket.io-client';

console.log("Connecting to http://localhost:3000...");
const socket = io('http://localhost:3000');

socket.on('connect', () => {
    console.log('Connected! Socket ID:', socket.id);
});

socket.on('stateUpdate', (state) => {
    console.log('--- State Update Received ---');
    console.log('Team 1 Dragons:', state.team1.dragons);
    console.log('Team 2 Dragons:', state.team2.dragons);

    // Check if simple string match works
    const t1Dragons = state.team1.dragons || [];
    const t2Dragons = state.team2.dragons || [];

    if (t1Dragons.length > 0 || t2Dragons.length > 0) {
        console.log("SUCCESS: Dragons are present in the state.");
    } else {
        console.log("INFO: No dragons in state yet.");
    }
});

socket.on('disconnect', () => {
    console.log('Disconnected.');
});

// Keep alive for a bit
setTimeout(() => {
    console.log("Closing connection...");
    socket.close();
}, 30000);
