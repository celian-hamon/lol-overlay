
import { mapLcuDataToState } from './server/polling.js';

console.log("Running server logic verification...");

const mockData = {
    gameData: { gameTime: 1200 },
    allPlayers: [
        { summonerName: "  BluePlayer1 ", team: "ORDER", scores: { kills: 0 }, items: [] },
        { summonerName: "RedPlayer1", team: "CHAOS", scores: { kills: 0 }, items: [] }
    ],
    events: {
        Events: [
            // Case mismatch + trim check
            { EventName: "DragonKill", KillerName: "blueplayer1", DragonType: "Fire" },
            // Correct case
            { EventName: "DragonKill", KillerName: "RedPlayer1", DragonType: "Water" },
            // Tower kill with different case
            { EventName: "TurretKilled", KillerName: "REDPLAYER1" },
            // Baron kill
            { EventName: "BaronKill", KillerName: "bluePlayer1" }
        ]
    }
};

try {
    const result = mapLcuDataToState(mockData);

    // Check Team 1 (Blue)
    const t1Dragons = result.team1.dragons;
    const t1Barons = result.team1.barons;
    // Blue killed 1 Dragon (Fire), 1 Baron.

    // Check Team 2 (Red)
    const t2Dragons = result.team2.dragons;
    const t2Towers = result.team2.towers;
    // Red killed 1 Dragon (Water), 1 Tower.

    console.log("Team 1 Dragons (Expect 'Fire'):", t1Dragons);
    console.log("Team 1 Barons (Expect 1):", t1Barons);
    console.log("Team 2 Dragons (Expect 'Water'):", t2Dragons);
    console.log("Team 2 Towers (Expect 1):", t2Towers);

    if (t1Dragons.includes("Fire") && t1Barons === 1 && t2Dragons.includes("Water") && t2Towers === 1) {
        console.log("SUCCESS: Logic handles case/whitespace correctly.");
    } else {
        console.error("FAILURE: Logic failed to match events.");
        console.log("Result:", JSON.stringify(result, null, 2));
        process.exit(1);
    }

} catch (e) {
    console.error("Error running test:", e);
    process.exit(1);
}
