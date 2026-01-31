
import fs from 'fs';
import path from 'path';

// Ignore self-signed certificates for local game client API
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const LOG_FILE = path.join(process.cwd(), 'server_debug.log');

function log(msg) {
    const time = new Date().toISOString();
    fs.appendFileSync(LOG_FILE, `[${time}] ${msg}\n`);
}

let itemPrices = {};

// Fetch item data once on startup
async function fetchItemData() {
    try {
        const res = await fetch('https://ddragon.leagueoflegends.com/cdn/16.2.1/data/en_US/item.json');
        if (res.ok) {
            const data = await res.json();
            for (const [id, item] of Object.entries(data.data)) {
                itemPrices[parseInt(id)] = item.gold.total;
            }
            console.log(`Loaded prices for ${Object.keys(itemPrices).length} items.`);
        }
    } catch (e) {
        console.error('Failed to fetch item data:', e.message);
    }
}

fetchItemData();

export function startPolling(onUpdate) {
    console.log('Starting polling service for localhost:2999...');

    const POLL_INTERVAL = 1000;
    const LIVE_CLIENT_API = 'https://localhost:2999/liveclientdata/allgamedata';

    const poll = async () => {
        try {
            // console.log(`Fetching ${LIVE_CLIENT_API}...`);
            const response = await fetch(LIVE_CLIENT_API);
            if (!response.ok) {
                // console.error(`HTTP error! status: ${response.status}`);
                return;
            }

            const data = await response.json();
            // console.log('Data received from API:', Object.keys(data)); 
            log(`Data received. Events count: ${data?.events?.Events?.length || 0}`);

            const changes = mapLcuDataToState(data);

            if (changes) {
                // console.log('Mapped changes:', changes);
                onUpdate(changes);
            } else {
                // console.log('No relevant changes mapped.');
            }

        } catch (error) {
            // console.error('Polling error:', error.message);
            if (error.cause) console.error('Cause:', error.cause);
        }
    };

    setInterval(poll, POLL_INTERVAL);
}

export function mapLcuDataToState(data) {
    if (!data || !data.gameData) {
        log("Invalid data or missing gameData");
        return null;
    }

    const gameTimeSeconds = data.gameData.gameTime;
    const minutes = Math.floor(gameTimeSeconds / 60);
    const seconds = Math.floor(gameTimeSeconds % 60);
    const timer = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    // Helper to normalize names (remove tag, lowercase, trim)
    const normalizeName = (name) => {
        if (!name) return "";
        return name.split('#')[0].trim().toLowerCase();
    };

    // Event parsing
    const events = data.events.Events;
    const countEvents = (eventName, teamName) => {
        // Create normalized list of team players
        const teamPlayers = data.allPlayers
            .filter(p => p.team === teamName)
            .map(p => normalizeName(p.summonerName));

        // DEBUG: Log all event names to see what we have
        const uniqueEvents = [...new Set(events.map(e => e.EventName))];

        try {
            const debugMsg = `[Events List]: ${uniqueEvents.join(', ')}\n` +
                `[DEBUG] First Event: ${JSON.stringify(events[0])}\n`;
            fs.appendFileSync('debug_events.txt', debugMsg);
        } catch (err) {
            console.error("Write failed", err);
        }

        return events.filter(e => {
            if (e.EventName !== eventName) return false;
            const killer = normalizeName(e.KillerName);
            return teamPlayers.includes(killer);
        }).length;
    };

    const getDragons = (teamName) => {
        // Create normalized list of team players
        const teamPlayers = data.allPlayers
            .filter(p => p.team === teamName)
            .map(p => normalizeName(p.summonerName));

        // Get DragonKill events
        const dragonEvents = events.filter(e => e.EventName === 'DragonKill');

        // Log if we have dragon events but no matches yet to help debug
        if (dragonEvents.length > 0 && Math.random() < 0.05) { // Throttle logs slightly but ensures we see them
            log(`[DEBUG] Found ${dragonEvents.length} DragonKill events. Checking against team ${teamName} (${teamPlayers.join(', ')})`);
        }

        return dragonEvents
            .filter(e => {
                const killer = normalizeName(e.KillerName);
                const isMatch = teamPlayers.includes(killer);

                // Debug matching specifically
                log(`[DEBUG] Match Attempt: EventKiller='${e.KillerName}' -> Norm='${killer}' | TeamHas=[${teamPlayers.join(',')}] | Match=${isMatch}`);

                return isMatch;
            })
            .map(e => e.DragonType);
    };

    // Calculate Gold
    // We need to look at allPlayers.
    // Each player has "items" array (obj with "itemID") and potentially "currentGold" (if activePlayer matches or spectator)
    // Actually "allPlayers" usually doesn't have "currentGold" for enemies in normal Live Client API unless in Spectator?
    // The "activePlayer" has "currentGold".
    // But "allPlayers" items are always visible.
    // We will just do Best Effort: Inventory Value + (activePlayer.currentGold if match).
    // Wait, the prompt implies this is for an overlay, often used in Spectator/Tournament where we have all info?
    // If local game, we only know our gold accurately.
    // We'll calculate Inventory Value for everyone.

    // NOTE: In LCU API "allPlayers" entry:
    // "items": [ { "itemID": 1055, "count": 1, ... } ]

    const calculatePlayerGold = (player) => {
        let gold = 0;

        // Inventory
        if (player.items) {
            for (const item of player.items) {
                const price = itemPrices[item.itemID] || 0;
                gold += price * (item.count || 1);
            }
        }

        // Current Gold? 
        // In basic LCU API, only activePlayer has currentGold.
        // If this is spectator mode, maybe allPlayers have it? 
        // The sample JSON showed "currentGold" only in "activePlayer". 
        // So for now, we might rely purely on Item Value for a rough estimate, or if the user is the spectator.
        // If we strictly follow the requested feature "total gold", usually implies Item Value + Current Gold.
        // Let's check if the player object has currentGold directly (some versions of API/tools expose it).
        // If not, we just use items.
        // However, checking the sample again, "allPlayers" elements do NOT have currentGold in the sample.
        // We will stick to Inventory Value as it is the only reliable metric for all players in standard LCU API.

        return gold;
    };

    const getTeamStats = (teamName) => {
        const teamPlayers = data.allPlayers.filter(p => p.team === teamName);
        const score = teamPlayers.reduce((acc, p) => acc + p.scores.kills, 0);
        const dragons = getDragons(teamName);
        const barons = countEvents('BaronKill', teamName);
        const towers = countEvents('TurretKilled', teamName);

        const gold = teamPlayers.reduce((acc, p) => acc + calculatePlayerGold(p), 0);

        return { score, dragons, barons, towers, gold };
    };

    const team1Stats = getTeamStats('ORDER');
    const team2Stats = getTeamStats('CHAOS');

    // Map Picks
    const getPicks = (teamName) => {
        return data.allPlayers.filter(p => p.team === teamName).map(p => p.championName);
    };

    // Enhanced Player Data for Bottom Panel
    const getAllPlayers = () => {
        return data.allPlayers.map((p, index) => {
            const rawName = p.summonerName; // Keep raw for matching
            const name = normalizeName(rawName);

            // Calculate Item Gold (Inventory Value)
            let inventoryGold = 0;
            const items = p.items || [];
            items.forEach(item => {
                inventoryGold += (itemPrices[item.itemID] || 0) * (item.count || 1);
            });

            // "Total Gold" estimation
            // Ideally: p.scores.creepScore * ~20 + kills * 300 + assists * 150 ... very rough.
            // Best we have is Inventory Value because 'currentGold' is missing for enemies.
            // We will just expose 'inventoryGold' as 'gold'.

            // Vision
            const visionScore = p.scores.wardScore; // LCU API uses wardScore

            // Wards (Trinket is usually slot 6, or checking itemID ranges)
            // LCU items don't explicitly say "isTrinket". We just pass the items list.

            // Ultimate
            // "level" is in `p.level`
            // LCU doesn't give cooldowns for enemies easily in basic endpoint.
            // data.allPlayers doesn't contain abilities.
            // We only have `activePlayer` abilities.
            // For spectator, we might need `https://127.0.0.1:2999/liveclientdata/playerlist` which gives more info?
            // `allgamedata` includes `allPlayers` which has items/scores/level/summonerName.
            // It does NOT have abilities/cooldowns for everyone usually.
            // We will use Level as a proxy for Ult availability (Level 6/11/16).

            return {
                summonerName: p.summonerName, // Display Name
                championName: p.championName,
                team: p.team, // ORDER or CHAOS
                position: p.position, // TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
                level: p.level,
                kda: {
                    kills: p.scores.kills,
                    deaths: p.scores.deaths,
                    assists: p.scores.assists
                },
                cs: p.scores.creepScore,
                visionScore: parseFloat(visionScore.toFixed(1)),
                gold: inventoryGold, // Best effort
                items: items, // [{itemID, count, slot}]
                runes: p.runes, // {keystone: {...}, primaryRuneTree: {...}, secondaryRuneTree: {...}}
                summonerSpells: {
                    spell1: (() => {
                        const s = p.summonerSpells?.summonerSpellOne;
                        if (!s) return null;
                        const match = s.rawDescription?.match(/Summoner(?!Spell)[a-zA-Z0-9]+/);
                        let result = s.displayName;
                        if (match) {
                            let id = match[0];
                            if (id === "SummonerTeleportUpgrade") id = "SummonerTeleport";
                            if (id.includes("Smite")) id = "SummonerSmite";
                            result = id;
                        }
                        log(`[DEBUG] Spell 1 Extraction: RawDesc=${s.rawDescription} -> Result=${result}`);
                        return result;
                    })(),
                    spell2: (() => {
                        const s = p.summonerSpells?.summonerSpellTwo;
                        if (!s) return null;
                        const match = s.rawDescription?.match(/Summoner(?!Spell)[a-zA-Z0-9]+/);
                        let result = s.displayName;
                        if (match) {
                            let id = match[0];
                            if (id === "SummonerTeleportUpgrade") id = "SummonerTeleport";
                            if (id.includes("Smite")) id = "SummonerSmite";
                            result = id;
                        }
                        log(`[DEBUG] Spell 2 Extraction: RawDesc=${s.rawDescription} -> Result=${result}`);
                        return result;
                    })()
                }
            };
        });
    };

    const finalData = {
        timer,
        team1: team1Stats,
        team2: team2Stats,
        draft: {
            bluePicks: getPicks('ORDER'),
            redPicks: getPicks('CHAOS')
        },
        players: getAllPlayers()
    };

    // Log the first player's spells as a sample
    if (finalData.players.length > 0) {
        log(`[DEBUG] Sample Player Spells: ${JSON.stringify(finalData.players[0].summonerSpells)}`);
    }

    return finalData;
}
