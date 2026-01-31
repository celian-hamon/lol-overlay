process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

(async () => {
    console.log('--- Checking Endpoints ---');
    try {
        const endpoints = [
            'https://localhost:2999/liveclientdata/playerlist',
            'https://localhost:2999/liveclientdata/activeplayer',
            'https://localhost:2999/liveclientdata/eventdata'
        ];

        for (const url of endpoints) {
            console.log(`\nFetching ${url}...`);
            try {
                const res = await fetch(url);
                if (!res.ok) {
                    console.log(`Status ${res.status}`);
                    if (res.status === 404) continue;
                }
                const data = await res.json();
                console.log('Keys:', Object.keys(data));

                if (Array.isArray(data)) { // Playerlist
                    console.log('Is Array. Length:', data.length);
                    if (data.length > 0) {
                        const p = data[0];
                        console.log('Player 0 items:', p.items ? p.items.length : 'No Items');
                        console.log('Player 0 buffs:', p.buffs ? JSON.stringify(p.buffs) : 'No Buffs field');
                    }
                } else {
                    // ActivePlayer or EventData
                    console.log('Data sample:', JSON.stringify(data).slice(0, 150));
                }
            } catch (e) { console.log('Error:', e.message); }
        }

    } catch (err) {
        console.error('Meta Fail:', err.message);
    }
})();
