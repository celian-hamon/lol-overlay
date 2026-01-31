import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import MatchupRow from './MatchupRow';

const Overlay = ({ config, update }) => {
    // Polling logic is now handled by the server (server/index.js)
    // Overlay only receives state updates via props (from App.jsx -> Socket)

    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const handleResize = () => {
            const width = window.innerWidth;
            const height = window.innerHeight;

            // Calculate scale to fit 1920x1080 into current window
            // maintain aspect ratio
            const scalex = width / 1920;
            const scaley = height / 1080;
            const scale = Math.min(scalex, scaley);

            setScale(scale);
        };

        handleResize(); // Initial call
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const formatGold = (g = 0) => (Math.max(0, g) / 1000).toFixed(1) + 'k';
    const goldDiff = (config.team1.gold || 0) - (config.team2.gold || 0);

    const getDragonIcon = (type) => {
        if (!type) return '/drake/wind.svg';

        const lower = type.toLowerCase();

        // Map common API names/aliases to our SVG filenames
        if (lower.includes('air') || lower.includes('cloud')) return '/drake/wind.svg';
        if (lower.includes('earth') || lower.includes('mountain')) return '/drake/earth.svg';
        if (lower.includes('fire') || lower.includes('infernal')) return '/drake/inferno.svg';
        if (lower.includes('water') || lower.includes('ocean')) return '/drake/ocean.svg';
        if (lower.includes('hextech')) return '/drake/hextech.svg';
        if (lower.includes('chemtech')) return '/drake/chemtech.svg';
        if (lower.includes('elder')) return '/drake/elder.svg';

        return '/drake/wind.svg';
    };

    const getBoMax = (type) => {
        if (!type) return 3;
        return Math.ceil(parseInt(type.replace('BO', '')) / 2);
    };

    const renderWinPills = (wins, max, color) => {
        return (
            <div className="win-pills">
                {Array.from({ length: max }).map((_, i) => (
                    <div key={i} className={`win-pill ${i < wins ? 'active' : ''}`} style={{ backgroundColor: i < wins ? color : 'rgba(255,255,255,0.1)', borderColor: color }}></div>
                ))}
            </div>
        );
    };

    return (
        <div className="overlay-container" style={{ transform: `scale(${scale})` }}>
            <div className="hud">
                <div className="hud-team blue">
                    <div className="team-stats">
                        <div className="team-logo">{config.team1.score}</div>
                        <div className="gold-stat">
                            <span><img src="/gold.png" className="stat-icon-gold" alt="gold" /> {formatGold(config.team1.gold)}</span>
                            {goldDiff > 1000 && <div className="gold-diff">+{formatGold(goldDiff)}</div>}
                        </div>
                        <div className="tower-stat">
                            <img src="/tower.png" className="stat-icon-tower" alt="tower" />{config.team1.towers}
                        </div>
                    </div>
                    <div className="team-info">
                        <div className="team-name">{config.team1.name}</div>
                        {renderWinPills(config.team1.wins, getBoMax(config.match.type), config.team1.color)}
                    </div>
                </div>

                <div className="hud-center">
                    <div className="match-timer">{config.timer}</div>
                    <div className="match-info">{config.match.round}</div>
                </div>

                <div className="hud-team red">
                    <div className="team-stats">
                        <div className="team-logo">{config.team2.score}</div>
                        <div className="gold-stat">
                            <span>{formatGold(config.team2.gold)} <img src="/gold.png" className="stat-icon-gold" alt="gold" /></span>
                            {goldDiff < -1000 && <div className="gold-diff">+{formatGold(Math.abs(goldDiff))}</div>}
                        </div>
                        <div className="tower-stat">
                            {config.team2.towers}<img src="/tower.png" className="stat-icon-tower" alt="tower" />
                        </div>
                    </div>
                    <div className="team-info">
                        <div className="team-name">{config.team2.name}</div>
                        {renderWinPills(config.team2.wins, getBoMax(config.match.type), config.team2.color)}
                    </div>
                </div>
            </div>




            <div className="objectives-row">
                <div className="team-objectives">
                    {config.team1.dragons.map((type, i) => (
                        <div key={i} className="obj-item">
                            <img src={getDragonIcon(type)} className="obj-icon-img" alt={type} />
                        </div>
                    ))}
                </div>
                <div className="team-objectives">
                    {config.team2.dragons.map((type, i) => (
                        <div key={i} className="obj-item">
                            <img src={getDragonIcon(type)} className="obj-icon-img" alt={type} />
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Matchup Board */}
            <div className="matchup-board">
                {['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'].map((role) => {
                    const bluePlayer = config.players?.find(p => p.team === 'ORDER' && p.position === role);
                    const redPlayer = config.players?.find(p => p.team === 'CHAOS' && p.position === role);

                    return (
                        <MatchupRow
                            key={role}
                            bluePlayer={bluePlayer}
                            redPlayer={redPlayer}
                        />
                    );
                })}
            </div>
        </div >
    );
};

export default Overlay;
