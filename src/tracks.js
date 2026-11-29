// The four romantic circuits. Points are (x, z) control points of a closed spline, driven in order.
// Scenery models come from MNKISWAN Meadow (CC0 packs, see public/assets/models/CREDITS.md).
// arches: models spanning the road at those fractions of the lap. notes: love-note banners beside the road.

export const TRACKS = {
  blossom: {
    name: 'Cherry Blossom Lane',
    blurb: 'Golden afternoon under falling petals and rose arches.',
    points: [
      [0, 90], [70, 95], [125, 70], [140, 15], [115, -35], [135, -90], [95, -135],
      [30, -120], [-10, -75], [-60, -95], [-120, -80], [-140, -20], [-105, 30], [-120, 85], [-65, 110],
    ],
    env: {
      fog: 0xf2d9e2, fogNear: 200, fogFar: 760, ground: 0x6aa84a, dirt: 0xb08a5e,
      skyParams: { elevation: 14, azimuth: 235, turbidity: 4, rayleigh: 2.2, mie: 0.006 },
      hemi: [0xffe6ee, 0x5a6e3a, 0.45], sun: [0xffd6b0, 3.2], exposure: 0.78, envIntensity: 0.45,
      petals: 0xffb7cf,
    },
    music: 'love-race-1',
    boosts: [0.12, 0.47, 0.79],
    trees: ['decor/cherry_blossom', 'trees/cherry_tree', 'trees/peach_tree', 'trees/plum_tree', 'decor/cherry_blossom'],
    small: ['decor/flower_bed', 'decor/flower_cart', 'decor/bird_bath', 'decor/sunflower_planter'],
    density: 170,
    arches: [['decor/rose_arch', 0.18], ['decor/rose_arch', 0.36], ['decor/heart_arbor', 0.62], ['decor/rose_arch', 0.84]],
    notes: [0.08, 0.42, 0.7],
    landmarks: [
      ['decor/grand_windmill', 0.08, -1, 32, 22], ['decor/gazebo', 0.2, 1, 22, 10],
      ['decor/carousel', 0.3, -1, 26, 14], ['decor/bench_swing-3', 0.4, 1, 13, 4],
      ['town/cottages', 0.48, -1, 30, 22], ['decor/koi_pond', 0.56, 1, 22, 10],
      ['decor/sunset_bench-3', 0.66, -1, 13, 4], ['buildings/barn', 0.74, 1, 28, 16],
      ['decor/love_notes_display', 0.86, -1, 14, 4], ['town/chapel', 0.93, 1, 30, 16],
    ],
    balloons: 5,
  },

  beach: {
    name: 'Sunset Beach',
    blurb: 'A golden sunset over the sea, swing benches by the shore.',
    points: [
      [-150, 40], [-95, -25], [0, -42], [90, -40], [150, -20], [165, 45], [115, 95],
      [55, 72], [5, 108], [-70, 125], [-140, 105],
    ],
    env: {
      fog: 0xf3b48c, fogNear: 160, fogFar: 680, ground: 0x8a9c4c, dirt: 0xa07a4a,
      skyParams: { elevation: 5, azimuth: 205, turbidity: 6, rayleigh: 3, mie: 0.007 },
      hemi: [0xffcfb0, 0x5e5040, 0.5], sun: [0xff9c58, 3.6], exposure: 0.85, envIntensity: 0.55,
      water: { z: -72, color: 0x1f6fa8 }, sand: { z: -58, color: 0xead6a2 },
    },
    music: 'love-race-2',
    boosts: [0.2, 0.58, 0.86],
    trees: ['trees/olive_tree', 'trees/lemon_tree', 'trees/orange_tree', 'trees/peach_tree'],
    small: ['decor/rope_coil', 'decor/flower_bed', 'decor/flower_cart', 'decor/sunflower_planter'],
    density: 120,
    arches: [['decor/arbor_of_lights', 0.3], ['decor/heart_arbor', 0.7]],
    notes: [0.12, 0.45, 0.78],
    landmarks: [
      ['town/lighthouse', 0.06, 1, 34, 28], ['decor/sunset_bench-3', 0.14, 1, 12, 4],
      ['town/harbour_inn', 0.22, 1, 26, 16], ['decor/bench_swing-3', 0.33, 1, 12, 4],
      ['town/ferry_landing', 0.4, 1, 26, 16], ['decor/star_lanterns', 0.5, -1, 14, 6],
      ['town/flower_market', 0.58, -1, 28, 16], ['decor/gazebo', 0.68, -1, 22, 10],
      ['town/cottages', 0.76, 1, 30, 22], ['decor/carousel', 0.88, -1, 26, 14],
    ],
    boats: [[-60, -110], [40, -130], [120, -100]],
    balloons: 4,
  },

  lanterns: {
    name: 'Lantern Festival',
    blurb: 'A dusk festival: sky lanterns, glowing arches and fireworks.',
    points: [
      [-8, 2], [22, -16], [62, -12], [100, -60], [70, -112], [10, -100], [-20, -60], [-70, -82], [-112, -40],
      [-92, 20], [-122, 72], [-60, 104], [0, 74], [42, 104], [94, 82], [86, 34], [40, 42],
    ],
    env: {
      fog: 0x3a3a6a, fogNear: 110, fogFar: 520, ground: 0x4f7044, dirt: 0x6e5a44,
      skyParams: { elevation: 0.6, azimuth: 300, turbidity: 10, rayleigh: 3.5, mie: 0.012 },
      lightDir: [0.35, 1, -0.3],
      hemi: [0x8f9bd6, 0x2d3a2a, 0.85], sun: [0xa9b8ff, 1.5], exposure: 1.45, envIntensity: 0.7,
      night: true, skyLanterns: 70, fireworks: true,
    },
    music: 'love-race-3',
    boosts: [0.04, 0.42, 0.7],
    trees: ['trees/pine', 'decor/cherry_blossom', 'trees/cherry_tree'],
    small: ['decor/pumpkin_lanterns', 'decor/lantern', 'decor/flower_bed', 'decor/star_lanterns'],
    density: 130,
    arches: [['decor/arbor_of_lights', 0.13], ['decor/arbor_of_lights', 0.37], ['decor/arbor_of_lights', 0.63], ['decor/arbor_of_lights', 0.87]],
    notes: [0.08, 0.5, 0.76],
    landmarks: [
      ['town/festival_pavilion', 0.05, -1, 30, 22], ['town/village_carousel', 0.18, 1, 26, 16],
      ['town/clock_square', 0.28, -1, 28, 20], ['decor/star_lanterns', 0.35, 1, 14, 6],
      ['town/chapel', 0.45, -1, 26, 16], ['decor/bench_swing-3', 0.55, 1, 12, 4],
      ['town/music_hall', 0.6, -1, 24, 14], ['town/tea_room', 0.7, 1, 24, 14],
      ['decor/heart_arbor', 0.8, -1, 14, 6], ['decor/fountain', 0.92, 1, 20, 8],
    ],
    lanterns: 26,
    balloons: 0,
  },

  heart: {
    name: 'Heart Lake',
    blurb: 'A heart-shaped lap around a lake, with a gazebo on the island.',
    points: [
      [136, -14], [118, 36], [76, 80], [38, 116], [0, 146], [-38, 116], [-76, 80], [-118, 36], [-136, -14],
      [-118, -60], [-74, -82], [-32, -68], [0, -36], [32, -68], [74, -82], [118, -60],
    ],
    env: {
      fog: 0xf0d2df, fogNear: 220, fogFar: 800, ground: 0x64a64e, dirt: 0xb08a5e,
      skyParams: { elevation: 20, azimuth: 160, turbidity: 3.5, rayleigh: 2, mie: 0.005 },
      hemi: [0xffe8f2, 0x5a6e3a, 0.42], sun: [0xffe2c4, 3.1], exposure: 0.74, envIntensity: 0.42,
      lake: { center: [0, 34], scale: 0.62, island: 15, color: 0x3f8fc4 }, petals: 0xffc4d8,
    },
    music: 'love-race-4',
    boosts: [0.15, 0.5, 0.85],
    trees: ['decor/cherry_blossom', 'trees/peach_tree', 'trees/plum_tree', 'trees/cherry_tree'],
    small: ['decor/flower_bed', 'decor/flower_cart', 'decor/bird_bath', 'decor/sunflower_planter'],
    density: 150,
    arches: [['decor/rose_arch', 0.12], ['decor/heart_arbor', 0.37], ['decor/rose_arch', 0.62], ['decor/heart_arbor', 0.88]],
    notes: [0.05, 0.3, 0.55],
    landmarks: [
      ['decor/carousel', 0.1, 1, 28, 14], ['decor/bench_swing-3', 0.22, -1, 12, 4],
      ['decor/flower_cart', 0.3, 1, 14, 4], ['decor/sunset_bench-3', 0.45, -1, 12, 4],
      ['decor/love_notes_display', 0.68, 1, 14, 4], ['decor/koi_pond', 0.78, 1, 22, 10],
      ['decor/bench_swing-3', 0.92, -1, 12, 4],
    ],
    island: ['decor/gazebo', 12],
    balloons: 6,
  },
};

export const TRACK_IDS = Object.keys(TRACKS);
