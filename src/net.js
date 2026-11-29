import { Peer } from 'peerjs';

// Online play is peer-to-peer (WebRTC). PeerJS's free public server only introduces the two
// browsers to each other; race data then flows directly between them.
const PREFIX = 'mnkiswan-racing-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const makeCode = () => Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

/**
 * host(code) or join(code). Calls onMessage(msg) for each message from the other player,
 * onOpen() once connected and onClose(reason) when the link drops.
 */
export function createNet({ onOpen, onMessage, onClose }) {
  let peer = null, conn = null, closed = false;

  const wire = (c) => {
    conn = c;
    c.on('open', () => onOpen());
    c.on('data', (d) => onMessage(d));
    c.on('close', () => { if (!closed) onClose('Your friend left the race.'); });
    c.on('error', () => { if (!closed) onClose('Connection lost.'); });
  };
  const peerError = (err) => {
    if (closed) return;
    const msg = {
      'unavailable-id': 'That room code is already in use. Try hosting again.',
      'peer-unavailable': 'No race found with that code. Check it and try again.',
      'network': 'Could not reach the matchmaking server. Check your internet connection.',
      'browser-incompatible': 'This browser does not support online play.',
    }[err.type] || `Connection error (${err.type}).`;
    onClose(msg);
  };

  return {
    host(code) {
      peer = new Peer(PREFIX + code);
      peer.on('error', peerError);
      peer.on('connection', (c) => {
        if (conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 200); }); return; }
        wire(c);
      });
      return new Promise((res) => peer.on('open', res));
    },
    join(code) {
      peer = new Peer();
      peer.on('error', peerError);
      peer.on('open', () => wire(peer.connect(PREFIX + code, { reliable: true })));
    },
    send(msg) { if (conn && conn.open) conn.send(msg); },
    close() { closed = true; try { conn?.close(); peer?.destroy(); } catch { /* already closed */ } conn = null; peer = null; },
    get connected() { return !!(conn && conn.open); },
  };
}
