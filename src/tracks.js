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
      sky: 0x9ed8ed, fogNear: 140, fogFar: 380, ground: 0x8ebd68,
      hemi: [0xfff4dc, 0x78965b, 1.9], sun: [0xffefd0, 2.6], sunDir: [30, 60, 20], exposure: 1.1,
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
      sky: 0xf7c59a, fogNear: 120, fogFar: 360, ground: 0xb9c27a,
      hemi: [0xffe0c0, 0x8a7a5a, 1.6], sun: [0xffb070, 2.8], sunDir: [-60, 28, -40], exposure: 1.05,
      water: { z: -72, color: 0x3d8fc6 }, sand: { z: -58, color: 0xe8d6a6 },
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
      sky: 0x343a6e, fogNear: 90, fogFar: 300, ground: 0x587a4d,
      hemi: [0x8f9bd6, 0x2d3a2a, 1.25], sun: [0xb4c3ff, 1.1], sunDir: [40, 70, -30], exposure: 1.2,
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
