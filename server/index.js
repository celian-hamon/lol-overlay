import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { startPolling } from './polling.js';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Initial state matching App.jsx
const initialConfig = {
    team1: { name: 'Karmine Corp', tag: 'KC', score: 0, dragons: [], barons: 0, towers: 0, gold: 0, wins: 0, color: '#3b82f6' },
    team2: { name: 'G2 Esports', tag: 'G2', score: 0, dragons: [], barons: 0, towers: 0, gold: 0, wins: 0, color: '#ef4444' },
    match: { tournament: 'LEC Winter 2024', round: 'Grand Final', type: 'BO5', game: 1 },
    timer: '00:00',
    apiEnabled: true,
    isConnected: false,
    draft: {
        blueBans: Array(5).fill(null),
        redBans: Array(5).fill(null),
        bluePicks: Array(5).fill(null),
        redPicks: Array(5).fill(null)
    },
    players: [], // New: Detailed player list
    focusedPlayerIndex: 0 // New: Index of player to show in spotlight (0-9)
};

let currentState = { ...initialConfig };

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Send current state to newly connected client
    socket.emit('stateUpdate', currentState);

    // Handle state updates from Control Panel
    socket.on('updateState', (newState) => {
        console.log('State updated manually');
        currentState = newState;
        io.emit('stateUpdate', currentState);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    // Start Polling Service
    startPolling((changes) => {
        // Merge changes into currentState
        // changes: { timer, team1, team2, draft }

        let updated = false;

        // Timer
        if (changes.timer && currentState.timer !== changes.timer) {
            currentState.timer = changes.timer;
            updated = true;
        }

        // Teams Helper
        const updateTeam = (teamKey, stats) => {
            const team = currentState[teamKey]; // team1 or team2
            let teamUpdated = false;

            if (stats.score !== undefined && team.score !== stats.score) { team.score = stats.score; teamUpdated = true; }
            if (stats.dragons !== undefined && JSON.stringify(team.dragons) !== JSON.stringify(stats.dragons)) { team.dragons = stats.dragons; teamUpdated = true; }
            if (stats.barons !== undefined && team.barons !== stats.barons) { team.barons = stats.barons; teamUpdated = true; }
            if (stats.towers !== undefined && team.towers !== stats.towers) { team.towers = stats.towers; teamUpdated = true; }
            if (stats.gold !== undefined && team.gold !== stats.gold) { team.gold = stats.gold; teamUpdated = true; }
            if (stats.wins !== undefined && team.wins !== stats.wins) { team.wins = stats.wins; teamUpdated = true; }

            return teamUpdated;
        };

        if (changes.team1 && updateTeam('team1', changes.team1)) updated = true;
        if (changes.team2 && updateTeam('team2', changes.team2)) updated = true;

        // Draft Picks (Replace arrays if lengths differ or content differs)
        // Note: LiveClientData is cumulative.
        if (changes.draft) {
            const updatePicks = (key, newPicks) => {
                // only update if different to avoid spam
                // newPicks is array of strings
                // currentState is array of null | string. size 5.

                let picksUpdated = false;
                // We map newPicks (which might have variable length) to the fixed size array?
                // Or we just fill from left to right.
                // "newPicks" from API: ["Aatrox", "Ahri"]
                // "currentState": [null, null, null, null, null] -> ["Aatrox", "Ahri", null, null, null]

                for (let i = 0; i < 5; i++) {
                    const newVal = newPicks[i] || null;
                    if (currentState.draft[key][i] !== newVal) {
                        currentState.draft[key][i] = newVal;
                        picksUpdated = true;
                    }
                }
                return picksUpdated;
            };

            if (updatePicks('bluePicks', changes.draft.bluePicks)) updated = true;
            if (updatePicks('redPicks', changes.draft.redPicks)) updated = true;
        }

        // Players Update
        // We just replace the whole array if it exists, it's simpler than deep diffing 10 objects every second for now.
        // OR deep check to reduce traffic.
        if (changes.players) {
            if (JSON.stringify(currentState.players) !== JSON.stringify(changes.players)) {
                currentState.players = changes.players;
                updated = true;
            }
        }

        if (updated) {
            io.emit('stateUpdate', currentState);
        }
    });
});
