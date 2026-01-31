
import React from 'react';
import { getItemUrl, getSummonerSpellUrl, getChampionIconUrl } from '../constants';

const MatchupRow = ({ bluePlayer, redPlayer }) => {
    // If no player for a role (e.g. invalid position), we render placeholders
    const renderPlayerInfo = (player, side) => {
        if (!player) return <div className={`matchup-side ${side} empty`}></div>;

        const formatGold = (g) => g ? (g / 1000).toFixed(1) + 'k' : '0.0k';

        const standardItems = player.items.filter(i => i.slot !== 6);
        const trinket = player.items.find(i => i.slot === 6);

        return (
            <div className={`matchup-side ${side}`}>
                {/* Summoner Spells (Outer Edge) */}
                <div className="matchup-summoners">
                    {player.summonerSpells?.spell1 && (
                        <img
                            src={getSummonerSpellUrl(player.summonerSpells.spell1)}
                            className="matchup-spell-icon"
                            alt=""
                        />
                    )}
                    {player.summonerSpells?.spell2 && (
                        <img
                            src={getSummonerSpellUrl(player.summonerSpells.spell2)}
                            className="matchup-spell-icon"
                            alt=""
                        />
                    )}
                </div>

                {/* Champion Icon Square (Above Row) */}
                <div className="matchup-champ-icon-square">
                    <img src={getChampionIconUrl(player.championName)} alt="" />
                </div>

                {/* Identity */}
                <div className="matchup-identity">
                    <div className="matchup-champ">{player.championName}</div>
                    <div className="matchup-name">{player.summonerName}</div>
                </div>

                {/* Items & Gold */}
                <div className="matchup-economy">
                    <div className="matchup-items">
                        {/* Render 6 Item Slots */}
                        {Array.from({ length: 6 }).map((_, i) => {
                            const item = standardItems[i];
                            if (item) {
                                return <img key={i} src={getItemUrl(item.itemID)} className="matchup-item-icon" alt="" />;
                            } else {
                                return <div key={i} className="matchup-item-icon empty"></div>;
                            }
                        })}

                        {/* Trinket Separator */}
                        <div className="matchup-trinket">
                            {trinket ? (
                                <div className="trinket-wrapper">
                                    <img src={getItemUrl(trinket.itemID)} className="matchup-item-icon trinket" alt="Trinket" />
                                    <div className="trinket-vs">{Math.ceil(player.visionScore || 0)}</div>
                                </div>
                            ) : (
                                <div className="trinket-wrapper">
                                    <div className="matchup-item-icon trinket empty"></div>
                                    <div className="trinket-vs">{Math.ceil(player.visionScore || 0)}</div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="matchup-gold">
                        <img src="/gold.png" alt="G" className="icon-tiny" />
                        {formatGold(player.gold)}
                    </div>
                </div>

                {/* Ult Indicator */}
                <div className={`matchup-ult ${player.level >= 6 ? 'ready' : ''} ${side}`}></div>
            </div>
        );
    };

    const renderCenterStats = () => {
        // Fallback if one player missing
        const blueKDA = bluePlayer ? `${bluePlayer.kda.kills}/${bluePlayer.kda.deaths}/${bluePlayer.kda.assists}` : '-/-/-';
        const redKDA = redPlayer ? `${redPlayer.kda.kills}/${redPlayer.kda.deaths}/${redPlayer.kda.assists}` : '-/-/-';
        const blueCS = bluePlayer ? bluePlayer.cs : 0;
        const redCS = redPlayer ? redPlayer.cs : 0;

        const bGold = bluePlayer?.gold || 0;
        const rGold = redPlayer?.gold || 0;
        const gDiff = bGold - rGold;
        const absDiff = Math.abs(gDiff);
        const diffText = absDiff >= 100 ? (absDiff / 1000).toFixed(1) + 'k' : '0';

        return (
            <div className="matchup-center">
                <div className="center-stats-grid">
                    {/* KDA ROW */}
                    <div className="side-stat blue">{blueKDA}</div>
                    <div className="mid-stat gold-indicator">
                        {gDiff !== 0 && (
                            <span className={gDiff > 0 ? 'blue-lead' : 'red-lead'}>
                                {gDiff > 0 ? '◀' : '▶'}
                            </span>
                        )}
                    </div>
                    <div className="side-stat red">{redKDA}</div>

                    {/* GOLD DIFF VALUE ROW */}
                    <div className="center-mid-row" style={{ gridColumn: 'span 3' }}>
                        <div className="gold-diff-val">{diffText !== '0' ? diffText : ''}</div>
                    </div>

                    {/* CS ROW */}
                    <div className="side-stat blue">{blueCS}</div>
                    <div className="mid-stat">
                        <img src="/gold.png" alt="" className="icon-tiny-center" />
                    </div>
                    <div className="side-stat red">{redCS}</div>
                </div>
            </div>
        );
    };

    return (
        <div className="matchup-row">
            {renderPlayerInfo(bluePlayer, 'blue')}
            {renderCenterStats()}
            {renderPlayerInfo(redPlayer, 'red')}
        </div>
    );
};

export default MatchupRow;
