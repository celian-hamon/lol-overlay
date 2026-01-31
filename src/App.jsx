import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ControlPanel from './components/ControlPanel';
import Overlay from './components/Overlay';
import Draft from './components/Draft';
import socket from './socket'; // Import socket
import './index.css';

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
  }
};

function AppContent() {
  const [config, setConfig] = useState(initialConfig);

  // Socket.io sync
  useEffect(() => {
    socket.on('connect', () => {
      console.log('Connected to server via socket', socket.id);
    });

    // Listen for state updates from server
    socket.on('stateUpdate', (newState) => {
      console.log('Received stateUpdate from server', newState);
      // We can directly set the config.
      setConfig(newState);
    });

    return () => {
      socket.off('connect');
      socket.off('stateUpdate');
    };
  }, []);

  const update = (path, value) => {
    // Generate new state based on current config (we need ref or functional update if relying on closed-over scope)
    // However, since 'update' is called in render scope, 'config' is available but stale in closures if we use it directly inside async calls?
    // Actually, 'update' is passed to ControlPanel. If ControlPanel is memoized, 'update' might stay stale?
    // But ControlPanel is not memoized.

    // Safer approach: Calculate based on previous state but DO NOT set it locally yet.
    // Wait, we need the `prev` value to calculate next value safely.
    // If we want to move to "emit only", we should compute the new object.

    // Let's use the functional updater pattern but ONLY to compute the newState for emission.
    // Wait, `setConfig` functional updater doesn't return the new state to the outside scope.

    // Alternative: We construct the new state using the `config` in scope.
    // Since AppContent re-renders on every config change, `config` variable is fresh.

    const keys = path.split('.');
    const copy = JSON.parse(JSON.stringify(config));
    let obj = copy;
    for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
    obj[keys[keys.length - 1]] = value;

    console.log('Emitting updateState', copy);
    socket.emit('updateState', copy);

    // Optimistic update is disabled to ensure server source of truth, 
    // BUT this might feel laggy if network is slow. Localhost is fast.
    // If we want optimistic, we can setConfig(copy) here too. 
    // Let's try optimistic + server correction.
    setConfig(copy);
  };

  const setFullConfig = (newConfig) => {
    console.log('Emitting full updateState', newConfig);
    socket.emit('updateState', newConfig);
    setConfig(newConfig); // Optimistic
  };

  return (
    <Routes>
      <Route path="/" element={<Overlay config={config} update={update} />} />
      <Route path="/draft" element={<Draft config={config} />} />
      <Route path="/admin" element={
        <div style={{ padding: 20, height: '100vh', background: 'var(--bg)', overflowY: 'auto' }}>
          <ControlPanel
            config={config}
            update={update}
            setConfig={setFullConfig}
            initialConfig={initialConfig}
          />
        </div>
      } />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
