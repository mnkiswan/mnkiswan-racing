# MNKISWAN Racing

A kart racer in the browser: **Mnki vs Swan**, online with a friend or against the CPU, on three
tracks built from MNKISWAN Meadow scenery.

**Play:** https://mnkiswan.github.io/mnkiswan-racing/

## Modes

- **Host online race / Join with code:** two players, Mnki vs Swan, each on their own device.
  The host picks the track and lap count; the friend joins with the 5-letter code or invite link.
- **Race vs CPU:** you against the computer driving the other car.
- **Time trial:** lap the track alone and beat your best lap (saved in your browser).

## Tracks

| Track | Feel |
|---|---|
| Meadow Loop | Sunny farmland, windmills and orchards. Fast and flowing. |
| Seaside Sprint | Sunset along the harbour, boats on the water. Long straight, tight hairpin. |
| Village Twilight | Lantern-lit village at dusk. Technical and twisty. |

Each has boost pads (orange chevrons), 1/3/5 lap races and its own music.

## How online play works

Online play is peer-to-peer (WebRTC, via [PeerJS](https://peerjs.com/)). The free PeerJS server only
introduces the two browsers; after that the race data goes directly between them, so no game
server is needed and it runs on GitHub Pages. Each car sends its position 30 times a second, and the
other car is drawn about 0.1 s in the past, blended between updates, so it moves smoothly even when the
connection is jittery. Turn on **Settings → Show FPS & ping** to see the connection delay.

### Online play across networks (relay server)

Players on the same Wi-Fi connect directly. Players on different networks (another house, mobile
data) usually need a **TURN relay** to pass the race data between them. The game uses a free
[Metered.ca](https://www.metered.ca/stun-turn) TURN app for this:

1. Sign up at metered.ca, create a TURN app, and copy its **app name** (the `<name>` in
   `<name>.metered.live`) and an **API key** from the app's dashboard.
2. In this GitHub repo: **Settings → Secrets and variables → Actions → Variables**, add
   `METERED_APP` and `METERED_API_KEY`.
3. Re-run the "Deploy to GitHub Pages" workflow (or push any change).

The key ends up in the public game code (that's how Metered's browser credentials API works),
so in the Metered dashboard you can limit it to the `mnkiswan.github.io` domain.
Without these variables the game still works, but only for players whose networks can link directly.

## Controls

| | Keyboard | Phone / tablet |
|---|---|---|
| Accelerate | W / ↑ | ▲ |
| Brake / reverse | S / ↓ | ▼ |
| Steer | A D / ← → | ◀ ▶ |
| Drift (handbrake) | Space | Drift |
| Back on the road | R | ↺ |
| Pause | Esc / P | ❚❚ |

**Drifting:** hold the handbrake while steering through a corner. The meter under your speed fills
blue, then orange; let go for a mini-turbo (bigger when orange).

## Settings

Music and sound volume, graphics quality (Auto / Low / Medium / High: resolution, shadows and
scenery density), chase or close camera, and an FPS & ping readout. Saved in your browser.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). Every push to `main` rebuilds and
redeploys GitHub Pages (`.github/workflows/deploy.yml`).

## Assets

- **Cars:** placeholder Mnki and Swan karts built in code, until you add Tripo3D / Hyper3D models.
  See [docs/car-models.md](docs/car-models.md) for prompts, file names and export settings.
- **Drivers:** `public/assets/cast/mnki.glb` and `swan.glb` from MNKISWAN Meadow.
- **Scenery:** trees, buildings and props from MNKISWAN Meadow (CC0 packs by Quaternius and Kenney,
  see `public/assets/models/CREDITS.md`).
- **Art:** title screen and character cards made with Canva (`public/assets/art/`).
- **Music:** CC0 tracks by Memoraphile, Komiku and RandomMind from OpenGameArt.org, via MNKISWAN Meadow
  (`public/assets/audio/music/CREDITS.md`). Sound effects are MNKISWAN Meadow's own; engine and tyre
  sounds are synthesised in the browser.

## Code map

| File | What it does |
|---|---|
| `src/main.js` | Menus, race flow, camera, HUD, minimap, remote-car interpolation, pause/settings |
| `src/tracks.js` | The three track definitions: layout, lighting, scenery, music, boost pads |
| `src/track.js` | Builds a circuit: road and kerb meshes, boost pads, start grid, nearest-point lookup |
| `src/scenery.js` | Places Meadow models (instanced, chunked for culling); water, lanterns, colliders |
| `src/car.js` | Car config (`CARS`), GLB loading with placeholder fallback, drivers |
| `src/driving.js` | Arcade physics: grip and sliding, drift + mini-turbo, boosts, bumps, respawn |
| `src/ai.js` | CPU driver |
| `src/race.js` | Lap counting with checkpoints, time formatting |
| `src/audio.js` | Music, sound effects, synthesised engine and tyre sounds |
| `src/effects.js` | Dust, drift smoke and boost particles |
| `src/settings.js` | Saved settings, quality levels, best laps |
| `src/net.js` | PeerJS host/join wrapper, TURN relay setup |
| `src/controls.js` | Keyboard and touch input |
