// The four romantic circuits. Points are (x, z) control points of a closed spline, driven in order.
// Scenery models come from MNKISWAN Meadow (CC0 packs, see public/assets/models/CREDITS.md).
// arches: models spanning the road at those fractions of the lap. notes: love-note banners beside the road.

export const TRACKS = {
  blossom: {
    name: 'Cherry Blossom Lane · Japan',
    blurb: 'Golden afternoon under falling petals and rose arches.',
    points: [
      [0, 90], [70, 95], [125, 70], [140, 15], [115, -35], [135, -90], [95, -135],
      [30, -120], [-10, -75], [-60, -95], [-120, -80], [-140, -20], [-105, 30], [-120, 85], [-65, 110],
    ],
    env: {
      fog: 0xf2d9e2, fogNear: 200, fogFar: 760, ground: 0x6aa84a, dirt: 0xb08a5e,
      skyParams: { elevation: 14, azimuth: 235, turbidity: 4, rayleigh: 2.2, mie: 0.006 },
      hemi: [0xffe6ee, 0x7a8a5a, 1.0], sun: [0xffd6b0, 3.0], exposure: 0.72, envIntensity: 0.8,
      road: '#55505a', kerb: ['#ff7aa8', '#fff6fa'], barrier: ['#ff7aa8', '#ffffff'], patch: [0xf2b6cc, 0.35], hillAmp: 18, mountainAmp: 90,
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
      ['decor/bench_swing-3', 0.4, 1, 13, 4],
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
      hemi: [0xffd8bc, 0x8a7a5a, 1.05], sun: [0xff9c58, 3.3], exposure: 0.8, envIntensity: 0.8,
      road: '#5b5550', kerb: ['#2aa6c9', '#fff6e8'], barrier: ['#2aa6c9', '#ffffff'], patch: [0xe8d39c, 0.45], hillAmp: 4, mountainAmp: 40,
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
      ['town/cottages', 0.76, 1, 30, 22],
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
      hemi: [0xa9b4ee, 0x3c4a6a, 1.3], sun: [0xa9b8ff, 1.5], exposure: 1.35, envIntensity: 0.95,
      road: '#3a3d52', kerb: ['#ffb030', '#b3133b'], barrier: ['#ffcf5c', '#b3133b'], patch: [0x2f5a3a, 0.4], hillAmp: 9, mountainAmp: 150,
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
      ['town/festival_pavilion', 0.05, -1, 30, 22], ['town/clock_square', 0.28, -1, 28, 20], ['decor/star_lanterns', 0.35, 1, 14, 6],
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
      hemi: [0xffe8f2, 0x7a8a5a, 0.95], sun: [0xffe2c4, 3.0], exposure: 0.7, envIntensity: 0.8,
      road: '#6a5d66', kerb: ['#ff4f8b', '#ffffff'], barrier: ['#ff4f8b', '#ffffff'], patch: [0xfff1a8, 0.25], hillAmp: 7, mountainAmp: 55,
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
      ['decor/bench_swing-3', 0.22, -1, 12, 4],
      ['decor/flower_cart', 0.3, 1, 14, 4], ['decor/sunset_bench-3', 0.45, -1, 12, 4],
      ['decor/love_notes_display', 0.68, 1, 14, 4], ['decor/koi_pond', 0.78, 1, 22, 10],
      ['decor/bench_swing-3', 0.92, -1, 12, 4],
    ],
    island: ['decor/gazebo', 12],
    balloons: 6,
  },

  // ---------- Grand Tours: long scenic routes with hills, bridges and tunnels of lights ----------
  coast: {
    name: 'Coastal Love Highway',
    blurb: '3 km grand tour: sunset sea cliffs, river bridges, a tunnel of lights.',
    long: true,
    points: [[-500, -180], [-250, -215], [0, -230], [250, -210], [480, -170], [600, -60], [620, 80], [540, 200], [420, 250], [300, 200], [180, 260], [60, 330], [-80, 300], [-200, 350], [-340, 320], [-470, 240], [-560, 110], [-580, -40]],
    env: {
      fog: 0xf3b48c, fogNear: 260, fogFar: 1300, ground: 0x7e9a4a, dirt: 0xa07a4a,
      skyParams: { elevation: 6, azimuth: 195, turbidity: 6, rayleigh: 3, mie: 0.007 },
      hemi: [0xffd8bc, 0x8a7a5a, 1.0], sun: [0xff9c58, 3.2], exposure: 0.78, envIntensity: 0.8,
      road: '#4a4b52', kerb: ['#e23b3b', '#f7f3ea'], barrier: ['#d8262a', '#f4f1ea'], patch: [0xc9a55a, 0.5], hillAmp: 12, mountainAmp: 120,
      water: { z: -330, color: 0x1f6fa8 }, sand: { z: -300, color: 0xead6a2 },
      elev: { amp: 55, scale: 0.003, base: 2 },
      river: { points: [[120, 700], [150, 320], [90, 100], [130, -120], [100, -420]], width: 20, level: 1, color: 0x2f86b8 },
      petals: 0xffc4d8,
    },
    music: 'love-race-2',
    boosts: [0.06, 0.2, 0.34, 0.5, 0.66, 0.82],
    tunnels: [[0.56, 0.6]],
    trees: ['decor/cherry_blossom', 'trees/olive_tree', 'trees/lemon_tree', 'trees/pine', 'trees/peach_tree'],
    small: ['decor/flower_bed', 'decor/flower_cart', 'decor/rope_coil', 'decor/sunflower_planter'],
    density: 520,
    arches: [['decor/rose_arch', 0.1], ['decor/heart_arbor', 0.28], ['decor/rose_arch', 0.44], ['decor/heart_arbor', 0.72], ['decor/rose_arch', 0.9]],
    notes: [0.05, 0.25, 0.45, 0.65, 0.85],
    landmarks: [
      ['town/lighthouse', 0.04, 1, 34, 28], ['decor/sunset_bench-3', 0.09, 1, 13, 4], ['town/harbour_inn', 0.15, -1, 28, 16],
      ['decor/bench_swing-3', 0.21, 1, 13, 4], ['town/ferry_landing', 0.27, -1, 28, 16], ['decor/gazebo', 0.33, -1, 24, 10],
      ['decor/grand_windmill', 0.4, 1, 36, 22], ['town/cottages', 0.47, -1, 32, 22], ['town/chapel', 0.62, -1, 30, 16], ['decor/koi_pond', 0.68, 1, 24, 10], ['town/flower_market', 0.75, -1, 30, 16],
      ['decor/love_notes_display', 0.81, 1, 14, 4], ['town/observatory', 0.88, -1, 30, 14], ['decor/star_lanterns', 0.95, 1, 14, 6],
    ],
    boats: [[-300, -420], [60, -460], [380, -400]],
    balloons: 8,
  },

  pass: {
    name: 'Starry Mountain Pass',
    blurb: '3.4 km grand tour at dusk: mountain curves, a river gorge, lanterns and fireworks.',
    long: true,
    points: [[0, -420], [260, -380], [450, -260], [520, -60], [420, 90], [520, 250], [430, 420], [220, 470], [60, 380], [-90, 460], [-280, 430], [-430, 300], [-380, 120], [-500, -40], [-460, -240], [-260, -360]],
    env: {
      fog: 0x3f3d70, fogNear: 180, fogFar: 1000, ground: 0x4f7044, dirt: 0x6e5a44,
      skyParams: { elevation: 1.2, azimuth: 290, turbidity: 9, rayleigh: 3.4, mie: 0.011 },
      lightDir: [0.35, 1, -0.3],
      hemi: [0xa9b4ee, 0x3c4a6a, 1.3], sun: [0xb4c0ff, 1.6], exposure: 1.3, envIntensity: 0.95,
      road: '#3b3f4f', kerb: ['#4f7cff', '#f3f6ff'], barrier: ['#4f7cff', '#ffffff'], patch: [0x7f9a86, 0.35], hillAmp: 14, mountainAmp: 190,
      night: true, skyLanterns: 120, fireworks: true,
      elev: { amp: 62, scale: 0.0024, base: 2 },
      river: { points: [[-900, 170], [-300, 40], [0, 120], [250, 30], [900, 120]], width: 22, level: 1, color: 0x3a5f9a },
    },
    music: 'love-race-3',
    boosts: [0.08, 0.24, 0.4, 0.56, 0.72, 0.88],
    tunnels: [[0.14, 0.19], [0.63, 0.68]],
    trees: ['trees/pine', 'trees/pine', 'decor/cherry_blossom', 'trees/maple_tree'],
    small: ['decor/lantern', 'decor/pumpkin_lanterns', 'decor/star_lanterns', 'decor/flower_bed'],
    density: 560,
    arches: [['decor/arbor_of_lights', 0.04], ['decor/arbor_of_lights', 0.3], ['decor/heart_arbor', 0.48], ['decor/arbor_of_lights', 0.78], ['decor/heart_arbor', 0.94]],
    notes: [0.06, 0.26, 0.46, 0.66, 0.86],
    landmarks: [
      ['town/festival_pavilion', 0.03, -1, 32, 22], ['decor/bench_swing-3', 0.1, 1, 13, 4], ['decor/star_lanterns', 0.27, 1, 14, 6], ['town/chapel', 0.34, -1, 30, 16], ['decor/sunset_bench-3', 0.42, 1, 13, 4],
      ['town/clock_square', 0.5, -1, 30, 20], ['decor/gazebo', 0.57, 1, 24, 10], ['town/music_hall', 0.7, -1, 28, 14],
      ['decor/heart_arbor', 0.76, 1, 16, 6], ['town/tea_room', 0.83, -1, 28, 14], ['decor/fountain', 0.9, 1, 22, 8],
      ['town/library', 0.96, -1, 28, 14],
    ],
    lanterns: 90,
    balloons: 0,
  },
};

TRACKS.moon = {
  ...TRACKS.heart, name:'Moonlight Lagoon',
  blurb:'Drift through a lantern garden under violet skies.',
  points:[[0,108],[76,101],[133,55],[108,0],[151,-66],[86,-125],[0,-97],[-77,-137],[-142,-74],[-108,0],[-137,65],[-65,96]],
  env:{...TRACKS.lanterns.env, fog:0x826eb0,ground:0x285364,road:'#413766',
    lake:{center:[0,0],scale:.65,island:16,color:0x5361de},petals:0x82ecff,fireworks:true,skyLanterns:95},
  music:'love-race-2',boosts:[.08,.29,.54,.78],density:115,balloons:0
}
TRACKS.aurora = {
  ...TRACKS.lanterns, name:'Aurora Waltz', blurb:'Chase jade lanterns around a double hairpin.',
  points:[[0,125],[102,114],[155,55],[91,4],[152,-80],[58,-143],[-5,-80],[-95,-139],[-162,-48],[-90,23],[-145,98],[-70,136]],
  env:{...TRACKS.lanterns.env, fog:0x255975, ground:0x144052, road:'#293354',kerb:['#81fadd','#ecd6ff'],petals:0x78ffea,fireworks:true},
  boosts:[.09,.31,.52,.75,.93]
}
TRACKS.peach = {
  ...TRACKS.blossom, name:'Peach Promise', blurb:'A seaside sunset with a long home straight.',
  points:[[-152,76],[-117,-19],[-22,-38],[66,-20],[168,-31],[195,58],[121,132],[38,83],[-31,141],[-131,142]],
  env:{...TRACKS.beach.env,petals:0xffa78b,kerb:['#f27889','#ffefdc'],balloons:4},
  boosts:[.15,.32,.53,.77]
}
// Passport tour. Each new loop uses a different spline, lighting and driving rules.
for(const [id,base,name,blurb,env,points] of [
  ['paris','blossom','Paris at Sunset','Collect three roses for a kiss of speed.',{...TRACKS.blossom.env,skyParams:TRACKS.beach.env.skyParams,fog:0xffbcaa,ground:0x8c9667,road:'#714756'},[[0,90],[120,95],[170,30],[94,-5],[125,-91],[50,-142],[-10,-60],[-134,-98],[-165,5],[-85,25],[-106,89]]],
  ['venice','heart','Venice by Moonlight','Ride the rising bridges beside the lagoon.',{...TRACKS.moon.env,road:'#885f59',fog:0x594479},[[0,139],[85,123],[160,60],[126,0],[155,-80],[50,-138],[-47,-130],[-150,-93],[-112,-15],[-164,90],[-99,122]]],
  ['alps','blossom','Swiss Snowfall','Feather the steering through snowy turns.',{...TRACKS.blossom.env,ground:0xe2f4ff,patch:[0xcceaff,.4],mountainAmp:210,petals:0xffffff,road:'#8897ad',fog:0xdbecff},[[0,111],[92,125],[158,27],[22,-35],[107,-93],[39,-153],[-117,-91],[-48,12],[-163,49],[-117,132]]],
  ['india','lanterns','India · Festival of Lights','Drive close in co-op to light up the night.',{...TRACKS.lanterns.env,skyLanterns:130,fireworks:true,kerb:['#ffab21','#ffee78'],road:'#672758'},[[0,121],[140,108],[91,21],[166,-66],[82,-157],[0,-103],[-82,-157],[-166,-66],[-91,21],[-140,108]]],
  ['poland','lanterns','Poland · Winter Romance','Watch for ice on the long bends.',{...TRACKS.lanterns.env,ground:0xbbe8fa,petals:0xffffff,road:'#97bcdf',patch:[0xeefaff,.5],kerb:['#fe3256','#ffffff']},[[0,98],[166,105],[114,39],[165,-83],[42,-155],[18,-43],[-63,-85],[-155,-64],[-76,24],[-148,115]]],
  ['dream','aurora','Dreamland','Catch a boost to fly above the rainbow.',{...TRACKS.aurora.env,road:'rainbow',petals:0xff91dc,fog:0x8248bd},[[0,110],[140,117],[174,15],[62,-40],[96,-140],[0,-90],[-96,-140],[-62,-40],[-174,15],[-140,117]]]
])TRACKS[id]={...TRACKS[base],id,name,blurb,env,points,boosts:[.1,.37,.6,.86]}
// Scale the whole landscape with the road so water and bridges stay aligned.
for(const [route,def] of Object.entries(TRACKS)){
  const factor=['pass','coast'].includes(route)?1.24:1.65
  const scale=([x,z])=>[x*factor,z*factor]
  def.points=def.points.map(scale)
  if(def.boats)def.boats=def.boats.map(scale)
  const env=def.env={...def.env}
  for(const k of ['water','sand'])if(env[k])env[k]={...env[k],z:env[k].z*factor}
  if(env.river)env.river={...env.river,points:env.river.points.map(scale)}
  if(env.lake)env.lake={...env.lake,center:scale(env.lake.center)}
}
export const TRACK_IDS = Object.keys(TRACKS);
