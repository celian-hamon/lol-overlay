import React, { useMemo } from 'react';
import { getChampionIconUrl, getChampionLoadingUrl } from '../constants';

const Draft = ({ config }) => {
    const { blueBans, redBans, bluePicks, redPicks } = config.draft;

    const ChampionImage = ({ id, type = 'splash' }) => {
        if (!id) return <div className={`empty-champ ${type}`} />;

        const url = type === 'icon'
            ? getChampionIconUrl(id)
            : getChampionLoadingUrl(id);

        return <img src={url} alt={id} className={`champ-img ${type}`} />;
    };

    return (
        <div className="draft-container">
            {/* Blue Team */}
            <div className="draft-team blue-team">
                <div className="bans-row">
                    {blueBans.map((b, i) => (
                        <div key={`bb-${i}`} className="ban-slot">
                            <ChampionImage id={b} type="icon" />
                        </div>
                    ))}
                </div>
                <div className="picks-row">
                    {bluePicks.map((p, i) => (
                        <div key={`bp-${i}`} className="pick-slot">
                            <ChampionImage id={p} type="loading" />
                            <div className="pick-name">{p || 'Picking...'}</div>
                        </div>
                    ))}
                </div>
                <div className="team-name">{config.team1.name}</div>
            </div>

            {/* VS / Timer */}
            <div className="draft-center">
                <div className="draft-timer">VS</div>
            </div>

            {/* Red Team */}
            <div className="draft-team red-team">
                <div className="bans-row">
                    {redBans.map((b, i) => (
                        <div key={`rb-${i}`} className="ban-slot">
                            <ChampionImage id={b} type="icon" />
                        </div>
                    ))}
                </div>
                <div className="picks-row">
                    {redPicks.map((p, i) => (
                        <div key={`rp-${i}`} className="pick-slot">
                            <ChampionImage id={p} type="loading" />
                            <div className="pick-name">{p || 'Picking...'}</div>
                        </div>
                    ))}
                </div>
                <div className="team-name">{config.team2.name}</div>
            </div>
        </div>
    );
};

export default Draft;
