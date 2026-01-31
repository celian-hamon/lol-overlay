import { useState, useEffect } from 'react';
import championsData from '../data/champions.json';

const championList = Object.values(championsData.data).sort((a, b) => a.name.localeCompare(b.name));

const ControlPanel = ({ config, update, setConfig, initialConfig }) => {
    const adjust = (path, delta) => {
        const keys = path.split('.');
        let val = config;
        for (const k of keys) val = val[k];
        update(path, Math.max(0, val + delta));
    };

    const Counter = ({ label, path }) => (
        <div className="counter-row">
            <span className="counter-label">{label}</span>
            <button className="btn btn-gray" onClick={() => adjust(path, -1)}>−</button>
            <span className="counter-val">{path.split('.').reduce((o, k) => o[k], config)}</span>
            <button className="btn btn-gray" onClick={() => adjust(path, 1)}>+</button>
        </div>
    );

    const ChampionSelect = ({ value, onChange }) => (
        <select className="control-input" value={value || ''} onChange={e => onChange(e.target.value)}>
            <option value="">Select...</option>
            {championList.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
            ))}
        </select>
    );

    const updateDraft = (team, type, index, value) => {
        // team: 'blue' or 'red'
        // type: 'Bans' or 'Picks'
        const key = `${team}${type}`; // e.g., blueBans
        const list = [...config.draft[key]];
        list[index] = value;
        update(`draft.${key}`, list);
    };

    return (
        <div className="control-panel" style={{ position: 'relative', top: 0, right: 0, width: '100%', maxHeight: 'none', border: 'none' }}>
            <div className="section-title">API Connection</div>
            <button
                className={`btn ${config.apiEnabled ? 'btn-blue' : 'btn-gray'}`}
                style={{ width: '100%', marginBottom: 8 }}
                onClick={() => update('apiEnabled', !config.apiEnabled)}
            >
                {config.isConnected ? '● Connected' : config.apiEnabled ? '○ Polling...' : 'Disabled'}
            </button>

            <div className="section-title">Display Mode</div>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>Use URL to switch views: <br /> / for Overlay, /draft for Draft</div>

            <div className="section-title">Draft</div>
            <div className="control-group">
                <div style={{ color: config.team1.color, marginBottom: 5 }}>Blue Team Picks</div>
                {config.draft.bluePicks.map((p, i) => (
                    <div key={`bp-${i}`} className="control-input" style={{ padding: 8, background: 'rgba(0,0,0,0.2)' }}>
                        {p || 'Wait...'}
                    </div>
                ))}
                <div style={{ color: config.team1.color, marginTop: 10, marginBottom: 5 }}>Blue Team Bans</div>
                {config.draft.blueBans.map((p, i) => (
                    <ChampionSelect key={`bb-${i}`} value={p} onChange={v => updateDraft('blue', 'Bans', i, v)} />
                ))}
            </div>

            <div className="control-group">
                <div style={{ color: config.team2.color, marginBottom: 5 }}>Red Team Picks</div>
                {config.draft.redPicks.map((p, i) => (
                    <div key={`rp-${i}`} className="control-input" style={{ padding: 8, background: 'rgba(0,0,0,0.2)' }}>
                        {p || 'Wait...'}
                    </div>
                ))}
                <div style={{ color: config.team2.color, marginTop: 10, marginBottom: 5 }}>Red Team Bans</div>
                {config.draft.redBans.map((p, i) => (
                    <ChampionSelect key={`rb-${i}`} value={p} onChange={v => updateDraft('red', 'Bans', i, v)} />
                ))}
            </div>

            <div className="section-title">Match</div>
            <div className="control-group">
                <input className="control-input" placeholder="Tournament" value={config.match.tournament} onChange={e => update('match.tournament', e.target.value)} />
            </div>
            <div className="control-group" style={{ display: 'flex', gap: 10 }}>
                <select className="control-input" value={config.match.type} onChange={e => update('match.type', e.target.value)}>
                    <option value="BO1">BO1</option>
                    <option value="BO3">BO3</option>
                    <option value="BO5">BO5</option>
                    <option value="BO7">BO7</option>
                </select>
                <input className="control-input" placeholder="Round" value={config.match.round} onChange={e => update('match.round', e.target.value)} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', fontSize: 13, color: 'var(--text-muted)' }}>
                    <span>Game</span>
                    <input className="control-input" type="number" min="1" max="5" style={{ width: 50, textAlign: 'center' }} value={config.match.game} onChange={e => update('match.game', parseInt(e.target.value) || 1)} />
                </div>

                <div className="control-group">
                    <label className="control-label">Series Wins (Blue - Red)</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <input className="control-input" type="number" value={config.team1.wins} onChange={e => update('team1.wins', parseInt(e.target.value) || 0)} placeholder="Blue Wins" />
                        <input className="control-input" type="number" value={config.team2.wins} onChange={e => update('team2.wins', parseInt(e.target.value) || 0)} placeholder="Red Wins" />
                    </div>
                </div>
            </div>

            <div className="section-title" style={{ color: config.team1.color }}>Blue Team</div>
            <div className="control-group" style={{ display: 'flex', gap: 8 }}>
                <input className="control-input" value={config.team1.name} onChange={e => update('team1.name', e.target.value)} />
                <input className="control-input" style={{ width: 50 }} maxLength={3} value={config.team1.tag} onChange={e => update('team1.tag', e.target.value.toUpperCase())} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <div className="stat-box">Score: {config.team1.score}</div>
                <div className="stat-box" style={{ gridColumn: 'span 2' }}>
                    <div style={{ marginBottom: 4 }}>Dragons: {config.team1.dragons.length}</div>
                    <div style={{ display: 'flex', gap: 5 }}>
                        <select className="control-input" id="t1-drake-sel" style={{ padding: '4px' }}>
                            <option value="Fire">Fire</option>
                            <option value="Water">Water</option>
                            <option value="Earth">Earth</option>
                            <option value="Air">Air</option>
                            <option value="Hextech">Hextech</option>
                            <option value="Chemtech">Chemtech</option>
                            <option value="Elder">Elder</option>
                        </select>
                        <button className="btn btn-blue" onClick={() => {
                            const val = document.getElementById('t1-drake-sel').value;
                            update('team1.dragons', [...config.team1.dragons, val]);
                        }}>+</button>
                        <button className="btn btn-red" onClick={() => update('team1.dragons', [])}>✕</button>
                    </div>
                </div>
                <div className="stat-box">Barons: {config.team1.barons}</div>
                <div className="stat-box">Towers: {config.team1.towers}</div>
                <div className="stat-box" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    Gold: <input className="control-input" type="number" style={{ width: 80, padding: '2px 5px' }} value={config.team1.gold} onChange={e => update('team1.gold', parseInt(e.target.value) || 0)} />
                </div>
            </div>

            <div className="section-title" style={{ color: config.team2.color }}>Red Team</div>
            <div className="control-group" style={{ display: 'flex', gap: 8 }}>
                <input className="control-input" value={config.team2.name} onChange={e => update('team2.name', e.target.value)} />
                <input className="control-input" style={{ width: 50 }} maxLength={3} value={config.team2.tag} onChange={e => update('team2.tag', e.target.value.toUpperCase())} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <div className="stat-box">Score: {config.team2.score}</div>
                <div className="stat-box" style={{ gridColumn: 'span 2' }}>
                    <div style={{ marginBottom: 4 }}>Dragons: {config.team2.dragons.length}</div>
                    <div style={{ display: 'flex', gap: 5 }}>
                        <select className="control-input" id="t2-drake-sel" style={{ padding: '4px' }}>
                            <option value="Fire">Fire</option>
                            <option value="Water">Water</option>
                            <option value="Earth">Earth</option>
                            <option value="Air">Air</option>
                            <option value="Hextech">Hextech</option>
                            <option value="Chemtech">Chemtech</option>
                            <option value="Elder">Elder</option>
                        </select>
                        <button className="btn btn-blue" onClick={() => {
                            const val = document.getElementById('t2-drake-sel').value;
                            update('team2.dragons', [...config.team2.dragons, val]);
                        }}>+</button>
                        <button className="btn btn-red" onClick={() => update('team2.dragons', [])}>✕</button>
                    </div>
                </div>
                <div className="stat-box">Barons: {config.team2.barons}</div>
                <div className="stat-box">Towers: {config.team2.towers}</div>
                <div className="stat-box" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    Gold: <input className="control-input" type="number" style={{ width: 80, padding: '2px 5px' }} value={config.team2.gold} onChange={e => update('team2.gold', parseInt(e.target.value) || 0)} />
                </div>
            </div>

            <button className="btn btn-gray" style={{ width: '100%', marginTop: 12 }} onClick={() => setConfig(initialConfig)}>Reset</button>

            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
                <p>💡 Open <a href="/" target="_blank" style={{ color: 'var(--blue)' }}>Overlay</a> in a new window.</p>
                <p>💡 Open <a href="/draft" target="_blank" style={{ color: 'var(--blue)' }}>Draft</a> in a new window.</p>
            </div>
        </div>
    );
};

export default ControlPanel;
