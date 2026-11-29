// The three circuits. Points are (x, z) control points of a closed spline, driven in order.
// Scenery models come from MNKISWAN Meadow (CC0 packs, see public/assets/models/CREDITS.md).

export const TRACKS = {
  meadow: {
    name: 'Meadow Loop',
    blurb: 'Sunny farmland, windmills and orchards. Fast and flowing.',
    points: [
      [0, 90], [70, 95], [125, 70], [140, 15], [115, -35], [135, -90], [95, -135],
      [30, -120], [-10, -75], [-60, -95], [-120, -80], [-140, -20], [-105, 30], [-120, 85], [-65, 110],
    ],
    env: {
      sky: 0x9ed8ed, fog: 0xb9d7e8, fogNear: 220, fogFar: 820, ground: 0x5f9a3c, dirt: 0xa07c4f,
      skyParams: { elevation: 38, azimuth: 150, turbidity: 3, rayleigh: 1.2, mie: 0.004 },
      hemi: [0xdfeaff, 0x4a5e34, 0.45], sun: [0xfff0d0, 3.6], exposure: 0.82, envIntensity: 0.45,
    },
    music: 'day-fishing',
    boosts: [0.12, 0.47, 0.79],
    trees: ['trees/pine', 'trees/apple_tree', 'trees/cherry_tree', 'trees/maple_tree', 'trees/orange_tree'],
    small: ['decor/hay_bales', 'decor/scarecrow', 'decor/sunflower_planter', 'decor/flower_bed'],
    density: 170,
    landmarks: [
      ['decor/grand_windmill', 0.08, -1, 30, 22], ['buildings/barn', 0.17, 1, 26, 16],
      ['town/watermill', 0.27, -1, 28, 16], ['town/lighthouse', 0.36, 1, 30, 24],
      ['town/cottages', 0.45, -1, 30, 22], ['town/chapel', 0.55, 1, 28, 16],
      ['buildings/mill', 0.63, -1, 28, 16], ['town/tea_room', 0.72, 1, 26, 14],
      ['town/village_bakery', 0.82, -1, 26, 14], ['buildings/farmhouse', 0.91, 1, 26, 14],
    ],
    balloons: 4,
  },

  seaside: {
    name: 'Seaside Sprint',
    blurb: 'Sunset along the harbour. Long coastal straight, tight hairpin.',
    points: [
      [-150, 40], [-95, -25], [0, -42], [90, -40], [150, -20], [165, 45], [115, 95],
      [55, 72], [5, 108], [-70, 125], [-140, 105],
    ],
    env: {
      sky: 0xf7c59a, fog: 0xf0b98f, fogNear: 160, fogFar: 680, ground: 0x8a9c4c, dirt: 0xa07a4a,
      skyParams: { elevation: 7, azimuth: 205, turbidity: 6, rayleigh: 2.6, mie: 0.006 },
      hemi: [0xffd2b0, 0x5e5040, 0.45], sun: [0xffa860, 3.6], exposure: 0.85, envIntensity: 0.5,
      water: { z: -72, color: 0x1f6fa8 }, sand: { z: -58, color: 0xead6a2 },
    },
    music: 'fair-minstrel',
    boosts: [0.2, 0.58, 0.86],
    trees: ['trees/olive_tree', 'trees/lemon_tree', 'trees/orange_tree', 'trees/pine'],
    small: ['decor/rope_coil', 'decor/hay_bales', 'decor/flower_bed', 'decor/sunflower_planter'],
    density: 120,
    landmarks: [
      ['town/lighthouse', 0.06, 1, 34, 28], ['town/harbour_inn', 0.16, 1, 26, 16],
      ['town/ferry_landing', 0.27, 1, 26, 16], ['town/boathouse', 0.37, 1, 24, 12],
      ['town/flower_market', 0.5, -1, 28, 16], ['town/observatory', 0.62, -1, 28, 14],
      ['town/cottages', 0.74, 1, 30, 22], ['buildings/farmhouse', 0.88, -1, 26, 14],
    ],
    boats: [[-60, -110], [40, -130], [120, -100]],
    balloons: 3,
  },

  twilight: {
    name: 'Village Twilight',
    blurb: 'Lantern-lit village at dusk. Technical, twisty, tricky.',
    points: [
      [-8, 2], [22, -16], [62, -12], [100, -60], [70, -112], [10, -100], [-20, -60], [-70, -82], [-112, -40],
      [-92, 20], [-122, 72], [-60, 104], [0, 74], [42, 104], [94, 82], [86, 34], [40, 42],
    ],
    env: {
      sky: 0x343a6e, fog: 0x3a3a6a, fogNear: 110, fogFar: 520, ground: 0x4f7044, dirt: 0x6e5a44,
      skyParams: { elevation: 0.6, azimuth: 300, turbidity: 10, rayleigh: 3.5, mie: 0.012 },
      lightDir: [0.35, 1, -0.3],
      hemi: [0x8f9bd6, 0x2d3a2a, 0.85], sun: [0xa9b8ff, 1.5], exposure: 1.45, envIntensity: 0.7,
      night: true,
    },
    music: 'day-river',
    boosts: [0.04, 0.42, 0.7],
    trees: ['trees/pine', 'trees/maple_tree', 'trees/cherry_tree'],
    small: ['decor/pumpkin_lanterns', 'decor/lantern', 'decor/hay_bales', 'decor/flower_bed'],
    density: 130,
    landmarks: [
      ['town/clock_square', 0.05, -1, 28, 20], ['town/library', 0.14, 1, 24, 14],
      ['town/chapel', 0.24, -1, 26, 16], ['town/post_office', 0.35, 1, 24, 12],
      ['town/schoolhouse', 0.46, -1, 26, 14], ['town/music_hall', 0.57, 1, 24, 14],
      ['town/tea_room', 0.67, -1, 24, 14], ['town/village_bakery', 0.77, 1, 24, 14],
      ['decor/fountain', 0.9, -1, 20, 8],
    ],
    lanterns: 26,
    balloons: 0,
  },
};

export const TRACK_IDS = Object.keys(TRACKS);
