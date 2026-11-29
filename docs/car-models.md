# Making the Mnki and Swan cars (Tripo3D / Hyper3D)

The game looks for two files. When a file is there, it replaces the built-in placeholder car.
If it's missing, the game keeps the placeholder, so nothing breaks.

| Car  | Save as                                | Reference art (to upload as the image input) |
|------|----------------------------------------|----------------------------------------------|
| Mnki | `public/assets/cars/mnki-car.glb`      | `public/assets/art/mnki-card.jpg`           |
| Swan | `public/assets/cars/swan-car.glb`      | `public/assets/art/swan-card.jpg`           |

## Prompts

Use **image-to-3D** with the card art when you can (it keeps the look closest to the menus).
Text-to-3D prompts if you'd rather type:

**Mnki car**
> Cute chibi toy-style open-top racing kart, glossy red body with a wide gold racing stripe down the middle,
> gold wheel hubs, black chunky tyres, small rear spoiler, a curly brown monkey-tail antenna at the back,
> rounded friendly shapes, stylised low-poly game asset, empty driver seat, no character, no text.

**Swan car**
> Cute chibi toy-style open-top racing kart, glossy pearl-white body with two pink racing stripes,
> a small gold crown ornament on the bonnet, gold wheel hubs, black chunky tyres, small rear spoiler,
> rounded friendly shapes, stylised low-poly game asset, empty driver seat, no character, no text.

Leave the driver out ("empty driver seat"): the game sits the Mnki and Swan characters from
MNKISWAN Meadow in the seat. If your model already has the character in it, set
`glbHasDriver: true` for that car in `src/car.js`.

## Export settings

- **Format:** GLB (binary glTF), with textures embedded.
- **Size:** keep it under ~5 MB per car (Tripo's "low poly" / "smart low poly", or Hyper3D's
  quad mesh with ~10–20k faces, is plenty). Larger files make the game slower to load.
- **Orientation:** any. The game scales the car to 4.2 m long, puts it on the ground and centres it.
  If it drives sideways or backwards, change `glbRotationY` in `src/car.js`:
  `Math.PI / 2`, `Math.PI` or `-Math.PI / 2`.
- **Driver seat:** if the character sits too high or too low, tweak the driver's `position.set(...)`
  in `createCar()` in `src/car.js`.

## Environment models (Meshify / Tripo / Hyper3D)

Scenery GLBs live in `public/assets/models/` and are placed by `src/scenery.js`
(see the `LANDMARKS`, `TREES` and `SMALL` lists). To add one, drop the GLB in a folder there
and add a line to the matching list, e.g.
`['custom/my_castle', 0.5, 1, 30, 20]` = model path, position around the lap (0–1),
side of the road (1 right / -1 left), distance from the centre line in metres, size in metres.
