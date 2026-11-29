import { Peer } from 'peerjs';

// Online play is peer-to-peer (WebRTC). PeerJS's free public server only introduces the two
// browsers to each other; race data then flows directly between them.
//
// Players on different networks (mobile data, different houses) usually can't reach each other
// directly, so the data has to go through a TURN relay. PeerJS's free relays no longer answer,
// so the game uses a Metered.ca TURN app when VITE_METERED_APP and VITE_METERED_KEY are set at
// build time (GitHub repo variables METERED_APP / METERED_API_KEY, see README).
const PREFIX = 'mnkiswan-racing-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONNECT_TIMEOUT_MS = 20000;
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

export const makeCode = () => Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

let iceServersPromise = null;
/** STUN plus TURN relay credentials (fetched once per page load). */
function getIceServers() {
  if (!iceServersPromise) {
    const app = import.meta.env.VITE_METERED_APP, key = import.meta.env.VITE_METERED_KEY;
    iceServersPromise = !app || !key
      ? Promise.resolve(STUN)
      : fetch(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`TURN ${r.status}`))))
        .then((turn) => [...STUN, ...turn])
        .catch((e) => { console.warn('TURN relay unavailable, direct connections only:', e); return STUN; });
  }
  return iceServersPromise;
}
export const hasRelay = () => !!(import.meta.env.VITE_METERED_APP && import.meta.env.VITE_METERED_KEY);

/**
 * host(code) or join(code). Calls onMessage(msg) for each message from the other player,
 * onOpen() once connected and onClose(reason) when the link fails or drops.
 */
export function createNet({ onOpen, onMessage, onClose }) {
  let peer = null, conn = null, closed = false;

  const fail = (msg) => { if (!closed) onClose(msg); };
  const peerError = (err) => fail({
    'unavailable-id': 'That room code is already in use. Try hosting again.',
    'peer-unavailable': 'No race found with that code. Check it, and make sure your friend is still on the room code screen.',
    'network': 'Could not reach the matchmaking server. Check your internet connection.',
    'server-error': 'The matchmaking server had a problem. Try again in a moment.',
    'browser-incompatible': 'This browser does not support online play.',
  }[err.type] || `Connection error (${err.type}).`);

  /** Wires up a data connection. Resolves true once open, false if it never opens. */
  const wire = (c) => new Promise((resolve) => {
    let opened = false;
    const timer = setTimeout(() => { if (!opened) { try { c.close(); } catch { /* ignore */ } resolve(false); } }, CONNECT_TIMEOUT_MS);
    c.on('open', () => { opened = true; clearTimeout(timer); conn = c; resolve(true); onOpen(); });
    c.on('data', (d) => onMessage(d));
    c.on('iceStateChanged', (s) => { if (!opened && s === 'failed') { clearTimeout(timer); resolve(false); } });
    c.on('close', () => { if (opened && conn === c) fail('Your friend left the race.'); });
    c.on('error', () => { if (opened && conn === c) fail('Connection lost.'); });
  });

  return {
    async host(code) {
      const iceServers = await getIceServers();
      peer = new Peer(PREFIX + code, { config: { iceServers } });
      peer.on('error', peerError);
      peer.on('disconnected', () => { if (!closed && !conn) peer.reconnect(); }); // keep the room code alive
      peer.on('connection', (c) => {
        if (conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 200); }); return; }
        // A join attempt that never opens (blocked network) must not lock the room.
        wire(c);
      });
      return new Promise((res) => peer.on('open', res));
    },
    async join(code) {
      const iceServers = await getIceServers();
      peer = new Peer({ config: { iceServers } });
      peer.on('error', peerError);
      peer.on('open', async () => {
        // Unordered channel: a late packet doesn't hold up newer positions (messages still all arrive).
        const ok = await wire(peer.connect(PREFIX + code, { reliable: false }));
        if (!ok) {
          fail(hasRelay()
            ? 'Could not connect to your friend. One of your networks is blocking the game; try another Wi-Fi or mobile data.'
            : 'Could not connect to your friend. Your networks can\'t link directly and no relay server is set up yet.');
        }
      });
    },
    send(msg) { if (conn && conn.open) conn.send(msg); },
    close() { closed = true; try { conn?.close(); peer?.destroy(); } catch { /* already closed */ } conn = null; peer = null; },
    get connected() { return !!(conn && conn.open); },
  };
}
