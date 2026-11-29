# MNKISWAN Racing

A two-player online kart race in the browser: **Mnki vs Swan**, 3 laps around a countryside
circuit built from MNKISWAN Meadow scenery.

**Play:** https://mnkiswan.github.io/mnkiswan-racing/

## How to play online

1. One player clicks **Host online race**, picks Mnki or Swan, and gets a 5-letter room code.
2. They send the code (or the **Copy invite link** link) to a friend.
3. The friend clicks **Join with code** (or opens the link) and gets the other car.
4. The race starts with a 3-2-1 countdown. First across the line after 3 laps wins. **Race again** for a rematch.

**Practice solo** lets one player drive the track alone.

Online play is peer-to-peer (WebRTC, via [PeerJS](https://peerjs.com/)). The free PeerJS server only
introduces the two browsers; after that the race data goes directly between them, so no game
server is needed and it runs on GitHub Pages.

## Controls

| | Keyboard | Phone / tablet |
|---|---|---|
| Accelerate | W / ↑ | ▲ |
| Brake / reverse | S / ↓ | ▼ |
| Steer | A D / ← → | ◀ ▶ |
| Handbrake | Space | Brake |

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

## Code map

| File | What it does |
|---|---|
| `src/main.js` | Menus, race flow, camera, HUD, minimap, networking glue |
| `src/track.js` | The circuit: spline, road and kerb meshes, start grid, nearest-point lookup |
| `src/scenery.js` | Places Meadow models around the track; tree/building colliders |
| `src/car.js` | Car config (`CARS`), GLB loading with placeholder fallback, drivers |
| `src/driving.js` | Arcade car physics (grass slows you, bumping off scenery) |
| `src/race.js` | Lap counting with checkpoints, time formatting |
| `src/net.js` | PeerJS host/join wrapper |
| `src/controls.js` | Keyboard and touch input |
