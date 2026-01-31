
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 5000);

(async () => {
    console.log('Testing fetch (HTTPS) with 5s timeout...');
    try {
        const res = await fetch('https://localhost:2999/liveclientdata/allgamedata', { signal: controller.signal });
        console.log('HTTPS Status:', res.status);
        const data = await res.json();
        console.log('HTTPS Data keys:', Object.keys(data));
    } catch (e) {
        console.error('HTTPS failed:', e.message);
        if (e.cause) console.error('Cause:', e.cause);
    } finally {
        clearTimeout(timeoutId);
    }
})();
