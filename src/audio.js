import { assetUrl } from './assets.js';

// Music: CC0 tracks from MNKISWAN Meadow (public/assets/audio/music/CREDITS.md).
// SFX: MNKISWAN Meadow's own generated sounds. Engine and tyre sounds are synthesised here.
const SFX = ['duel_start', 'duel_win', 'fanfare', 'bonk', 'click', 'hover', 'coin', 'levelup', 'achievement', 'pop', 'poof'];
let musicIntroDone = null;

const probe = document.createElement('audio');
const ogg = probe.canPlayType('audio/ogg; codecs="vorbis"') !== '';
const sfxExt = ogg ? 'ogg' : 'wav'; // music is MP3 (plays everywhere)

let ctx = null, master, sfxGain, musicGain, noiseBuf = null;
const buffers = {};
let volumes = { music: 0.6, sfx: 0.8 };
const music = new Audio(); music.loop = true; music.preload = 'auto';
let menuPaused=false
export function pauseMusic(paused){
  menuPaused=paused
  syncAudio()
}
let musicName = null, musicFade = null;

/** Creates the audio graph on the first user gesture (browsers block sound before one). */
function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  syncAudio();
  sfxGain = ctx.createGain(); sfxGain.gain.value = volumes.sfx; sfxGain.connect(master);
  musicGain = ctx.createGain(); musicGain.gain.value = volumes.music; musicGain.connect(master);
  try { ctx.createMediaElementSource(music).connect(musicGain); } catch { /* fall back to element volume */ music.volume = volumes.music; }
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const name of SFX) {
    fetch(assetUrl(`audio/sfx/${name}.${sfxExt}`)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => { buffers[name] = buf; }).catch(() => {});
  }
  if (musicName&&!menuPaused&&!window.hostPaused) music.play().catch(() => {});
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, unlock, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { ctx.suspend(); music.pause(); } else { ctx.resume(); if (musicName&&!menuPaused&&!window.hostPaused) music.play().catch(() => {}); }
});

export function setVolumes(v) {
  volumes = { ...volumes, ...v };
  if (sfxGain) sfxGain.gain.value = volumes.sfx;
  if (musicGain) musicGain.gain.value = volumes.music; else music.volume = volumes.music;
}

/** Crossfades to a music track by name (null = silence). `intro` plays once first, then `name` loops. */
export function playMusic(name, intro = null) {
  const key = `${intro || ''}>${name}`;
  if (key === musicName) return;
  musicName = key;
  clearInterval(musicFade);
  music.onended = null;
  let v = 1;
  const target = () => (musicGain ? 1 : volumes.music);
  musicFade = setInterval(() => {
    v -= 0.08; music.volume = Math.max(0, v) * target();
    if (v > 0) return;
    clearInterval(musicFade);
    if (!name) { music.pause(); return; }
    const start = (file, loop) => { music.loop = loop; music.src = assetUrl(`audio/music/${file}.mp3`); music.volume = target(); if (ctx&&!menuPaused&&!window.hostPaused&&!document.hidden) music.play().catch(() => {}); };
    if (intro) { start(intro, false); music.onended = () => { if (musicName === key) start(name, true); }; } else start(name, true);
  }, 40);
}

export function sfx(name, { volume = 1, rate = 1 } = {}) {
  if (!ctx || !buffers[name]) return;
  const src = ctx.createBufferSource(); src.buffer = buffers[name]; src.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = volume; src.connect(g).connect(sfxGain); src.start();
}

/** A short synthesised beep (countdown). */
export function beep(freq = 660, dur = 0.18, volume = 0.25) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(volume, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(sfxGain); o.start(); o.stop(ctx.currentTime + dur);
}

/**
 * A synthesised engine + tyre-skid voice. update() each frame with speed (m/s), throttle (0/1),
 * slip (0..1) and loudness (0..1, used to make the rival's car quieter with distance).
 */
export function createEngine(pitch = 1) {
  let nodes = null;
  function build() {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), filt = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; filt.type = 'lowpass'; filt.Q.value = 2; g.gain.value = 0;
    o1.connect(filt); o2.connect(filt); filt.connect(g).connect(sfxGain); o1.start(); o2.start();
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
    const sg = ctx.createGain(); sg.gain.value = 0; n.connect(bp).connect(sg).connect(sfxGain); n.start();
    nodes = { o1, o2, filt, g, n, sg };
  }
  return {
    update(speed, throttle, slip, loud = 1) {
      if (!ctx || ctx.state !== 'running') return;
      if (!nodes) build();
      const t = ctx.currentTime, s = Math.min(Math.abs(speed) / 45, 1);
      const gear = (s * 4) % 1;                      // fake gear changes
      const f = (48 + s * 120 + gear * 40) * pitch;
      nodes.o1.frequency.setTargetAtTime(f, t, 0.05);
      nodes.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      nodes.filt.frequency.setTargetAtTime(500 + s * 1600 + throttle * 500, t, 0.08);
      nodes.g.gain.setTargetAtTime((0.024 + 0.035 * throttle + 0.021 * s) * loud, t, 0.08);
      nodes.sg.gain.setTargetAtTime(Math.min(slip, 1) * 0.12 * loud, t, 0.05);
    },
    stop() {
      if (!nodes) return;
      const t = ctx.currentTime;
      nodes.g.gain.setTargetAtTime(0, t, 0.05); nodes.sg.gain.setTargetAtTime(0, t, 0.05);
      const n = nodes; nodes = null;
      setTimeout(() => { try { n.o1.stop(); n.o2.stop(); n.n.stop(); } catch { /* stopped */ } }, 300);
    },
  };
}

/** A cute two-tone "beep beep" horn. */
export function honk(volume = 0.35) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  for (const [start, f] of [[0, 520], [0.16, 520]]) {
    for (const mul of [1, 1.26]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = f * mul;
      g.gain.setValueAtTime(0, t0 + start); g.gain.linearRampToValueAtTime(volume * 0.5, t0 + start + 0.01);
      g.gain.setValueAtTime(volume * 0.5, t0 + start + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t0 + start + 0.14);
      o.connect(g).connect(sfxGain); o.start(t0 + start); o.stop(t0 + start + 0.15);
    }
  }
}
function syncAudio(){
 const paused=window.raceAd||menuPaused||window.hostPaused||document.hidden
 music.muted=!window.hostAudio||paused
 if(paused)music.pause()
 else if(ctx&&musicName&&music.src&&music.paused)music.play().catch(()=>{})
 if(master) master.gain.value=music.muted?0:1
}
window.addEventListener('hostchange',syncAudio)
window.addEventListener('racead',syncAudio)

// A plucked question and answer. Both voices come together at the finish.
const melodies={
  mnki:[[0,67],[.12,71],[.29,74]],
  swan:[[0,76],[.14,74],[.29,72]],
  heart:[[0,84],[.085,88]],
  kiss:[[0,79],[.09,83],[.19,86],[.32,88]],
  hands:[[0,60],[.06,67],[.14,72],[.22,76],[.34,79]],
  finish:[[0,60],[.12,64],[.24,67],[.36,71],[.54,69],[.72,65],[.84,69],[.96,72],[1.2,60],[1.2,67],[1.2,76],[1.2,84]]
}
const nextCue={}
export function duet(key){
  if(!ctx || music.muted || !melodies[key] || ctx.currentTime<nextCue[key])return
  nextCue[key]=ctx.currentTime+(key==='hands'?6:key==='heart'?.16:.45)
  for(const [delay,midi] of melodies[key]){
    const t=ctx.currentTime+.015+delay
    const tail=key==='finish'||key==='hands'?.86:.36
    const osc=ctx.createOscillator(), gain=ctx.createGain()
    osc.type=key==='mnki'?'triangle':'sine'
    osc.frequency.value=440*2**((midi-69)/12)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(midi>80?.065:.115,t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+tail)
    osc.connect(gain).connect(sfxGain)
    osc.start(t); osc.stop(t+tail+.02)
  }
}
