# MNKISWAN Racing

A romantic kart race for two in the browser: **Mnki ♥ Swan**. Race each other with love power-ups,
or go on a drive *together* through cherry blossoms, a sunset beach, a lantern festival and around Heart Lake.

## Modes

- **Love Race:** race each other. Love boxes 🎁 give power-ups: 💋 a homing kiss (spins your sweetheart),
  🌹 rose petals (they slide), 💘 cupid's arrow (boost), 🤗 hug magnet (pulls you to them).
- **Together:** a co-op date. Stay close to fill the shared love meter, drive side by side to "hold hands",
  draft behind each other for extra speed, and collect hearts.

Play **online** (one invites with a 5-letter code or link, the other joins and gets the other kart) or
**here with the CPU** (it races you, or drives beside you in Together mode).

Every race ends with a little scene of the two of you under a heart arbor with fireworks, and
**📸 Save memory** saves it as a polaroid with your names, the place and the date.

## Our story

Settings → *Our story*: set your special date (the title shows how many days you've been together, and
the game celebrates on your anniversary) and write a love note. Your note appears on the banners along the
road in your sweetheart's race.

## Tracks

| Track | Feel |
|---|---|
| Cherry Blossom Lane | Golden afternoon, falling petals, rose arches over the road. |
| Sunset Beach | Sunset over the sea, boats, swing benches by the shore. |
| Lantern Festival | Dusk, glowing arches, sky lanterns rising, fireworks. |
| Heart Lake | A heart-shaped lap around a lake with a gazebo on the island. |
| 🛣️ Coastal Love Highway | 3 km grand tour: hills, sunset sea cliffs, two river bridges, a tunnel of lights. |
| 🛣️ Starry Mountain Pass | 3.4 km grand tour at dusk: climbs and descents, a river gorge bridge, light tunnels, fireworks. |

The grand tours are long, flowing routes with real elevation: the road follows the land, bridges are built
automatically where it crosses a river gorge, and a lap takes about two minutes. Races are 1, 2, 3 or 5 laps.

Every map has its own look: its own road, kerb and barrier colours, ground colours, hills or mountains, and lighting.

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
| Use power-up | E / Shift | 🎁 button |
| Emotes ❤️ 😘 😉 🌹 | 1 2 3 4 | 💬 panel |
| Flirt lines & emotes panel | Q | 💬 |
| Beep-beep honk | H | 📯 |
| Heart trail (4 s) | T | 💖 |
| Shared radio: next station | M | 📻 |
| Back on the road | R | ↺ |
| Pause | Esc / P | ❚❚ |

**Flirting & teasing:** honk at each other, send a flirt line (it pops up as a speech bubble over your kart),
or leave a trail of hearts behind you. In a Love Race your kart teases automatically when you overtake (or get
overtaken). Against the computer, your sweetheart answers back.

**Shared radio:** 📻 switches the music station (Love FM, Sunset Radio, Lantern Lounge, Heartbeat 99,
Ice Cream Date, Slow Dance, or off). Online, changing the station changes it for both of you.

**Drifting:** hold the handbrake while steering through a corner. The meter under your speed fills
blue, then orange; let go for a mini-turbo (bigger when orange).

## On phones

Turn your phone sideways. The game goes full screen on the first tap (Android); on iPhone use
Share → **Add to Home Screen** to play full screen like an app. Gas is automatic (turn it off in Settings →
Phone controls), steer with the big ◀ ▶ pads or **tilt your phone** like a wheel, hold **Drift** through corners.

## Settings

Music and sound volume, graphics quality, chase or close camera, and an FPS & ping readout. Saved in your browser.

| Graphics | What you get |
|---|---|
| Low (phones) | Direct rendering, no shadows, fewer trees, no grass |
| Medium (default on computers) | Sky lighting & reflections, shadows, bloom, colour grading, SMAA, grass |
| High | Medium + ambient occlusion (N8AO) and sharper shadows |

During a race the game also adjusts its rendering resolution (60–100%) to hold a smooth frame rate.

## Graphics

- Physical sky (three.js `Sky`) baked into an environment map, so clear-coat paint, chrome and the sea reflect it.
- Post-processing with [`postprocessing`](https://github.com/pmndrs/postprocessing): bloom on lights, lanterns and
  boost flames, ACES tone mapping, colour grade, vignette, SMAA; [`n8ao`](https://github.com/N8python/n8ao) ambient occlusion on High.
- Terrain: rolling hills and a ring of mountains generated from noise, flattened along the road; wind-swept
  instanced grass and flowers.
- Procedural karts: rounded bodywork, rims and tyres, wings, exhausts with boost flames, head/brake lights,
  suspension lean, contact shadows; skid marks and dust/smoke particles.
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka) (SIL Open Font License), bundled via `@fontsource/fredoka`.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). Every push to `main` rebuilds and
redeploys GitHub Pages (`.github/workflows/deploy.yml`).

## Assets

- **Karts:** Mnki and Swan in their karts, generated with Tripo3D from the Canva card art, retopologised to
  ~20k triangles and compressed (`public/assets/cars/`, under 1 MB each). See [docs/car-models.md](docs/car-models.md).
  If the files are missing the game falls back to procedural karts.
- **Characters (finale):** `public/assets/cast/mnki.glb` and `swan.glb` from MNKISWAN Meadow.
- **Scenery:** trees, buildings and props from MNKISWAN Meadow (CC0 packs by Quaternius and Kenney,
  see `public/assets/models/CREDITS.md`).
- **Art:** title screen and character cards made with Canva (`public/assets/art/`).
- **Music:** CC0 tracks from OpenGameArt.org: Zane Little Music ("Apple Cider" course themes), Djaro
  ("Ice Cream Date"), Joth ("Next to You") (`public/assets/audio/music/CREDITS.md`). Sound effects are MNKISWAN Meadow's own; engine and tyre
  sounds are synthesised in the browser.

## Code map

| File | What it does |
|---|---|
| `src/main.js` | Menus, race flow, camera, HUD, minimap, remote-car interpolation, pause/settings |
| `src/render.js` | Renderer, post-processing chain, adaptive resolution |
| `src/environment.js` | Sky, sun, environment lighting, fog, stars |
| `src/terrain.js` | Hills, mountains, water, grass |
| `src/tracks.js` | The three track definitions: layout, lighting, scenery, music, boost pads |
| `src/track.js` | Builds a circuit: road, raised kerbs, corner barriers, boost pads, start grid, nearest-point lookup |
| `src/scenery.js` | Places Meadow models (instanced, chunked for culling); water, lanterns, colliders |
| `src/car.js` | Car config (`CARS`), GLB loading with placeholder fallback, drivers |
| `src/driving.js` | Arcade physics: grip and sliding, drift + mini-turbo, boosts, bumps, respawn |
| `src/ai.js` | CPU driver (racer or Together partner) |
| `src/romance.js` | Hearts, love boxes, power-up effects, emotes, petals, sky lanterns, fireworks |
| `src/finale.js` | End scene and the memory photo |
| `src/race.js` | Lap counting with checkpoints, time formatting |
| `src/audio.js` | Music, sound effects, synthesised engine and tyre sounds |
| `src/effects.js` | Dust, drift smoke, boost particles, skid marks |
| `src/settings.js` | Saved settings, quality levels, best laps |
| `src/net.js` | PeerJS host/join wrapper, TURN relay setup |
| `src/controls.js` | Keyboard and touch input |
