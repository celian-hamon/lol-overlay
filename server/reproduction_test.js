
// Mock data mimicking LCU API response
const mockData = {
    gameData: {
        gameTime: 1000
    },
    allPlayers: [
        { summonerName: "Faker", team: "ORDER" },
        { summonerName: "Zeus", team: "ORDER" },
        { summonerName: "Chovy", team: "CHAOS" }
    ],
    events: {
        Events: [
            // Case 1: Exact match (Should work)
            { EventName: "DragonKill", DragonType: "Infernal", KillerName: "Faker" },
            // Case 2: Tag mismatch (Should NOW work)
            { EventName: "DragonKill", DragonType: "Ocean", KillerName: "Zeus#KR1" },
            // Case 3: Enemy kill (Should be ignored for ORDER)
            { EventName: "DragonKill", DragonType: "Mountain", KillerName: "Chovy" },
            // Case 4: Minion/Other kill (Should be ignored if strict name check)
            { EventName: "DragonKill", DragonType: "Hextech", KillerName: "Minion_100" }
        ]
    }
};

// Start logic copied from server/polling.js fix
const normalizeName = (name) => {
    if (!name) return "";
    return name.split('#')[0].trim().toLowerCase();
};

function testGetDragons(teamName) {
    console.log(`Testing getDragons for ${teamName}...`);
    // Create normalized list of team players
    const teamPlayers = mockData.allPlayers
        .filter(p => p.team === teamName)
        .map(p => normalizeName(p.summonerName));

    console.log(`Team Players (Normalized):`, teamPlayers);

    const dragons = mockData.events.Events
        .filter(e => {
            if (e.EventName !== 'DragonKill') return false;

            const killer = normalizeName(e.KillerName);
            const isMatch = teamPlayers.includes(killer);

            console.log(`Checking Event: Killer="${e.KillerName}" (Norm: "${killer}") vs Team match? ${isMatch}`);
            return isMatch;
        })
        .map(e => e.DragonType);

    return dragons;
}
// End logic copy

const orderDragons = testGetDragons("ORDER");
console.log("ORDER Dragons Found:", orderDragons);

const chaosDragons = testGetDragons("CHAOS");
console.log("CHAOS Dragons Found:", chaosDragons);

// Verification
function assert(condition, message) {
    if (!condition) {
        console.error(`FAIL: ${message}`);
    } else {
        console.log(`PASS: ${message}`);
    }
}

assert(orderDragons.includes("Infernal"), "Should capture exact match (Faker)");
assert(orderDragons.includes("Ocean"), "Should capture tag mismatch (Zeus#KR1) - FIX VERIFICATION");
assert(!orderDragons.includes("Mountain"), "Should NOT capture enemy kill (Chovy)");
