// Gobble Run — every tuning number and colour in one place.
//
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size. Distances are in
// metres (1 metre = 40 scrolled pixels); speeds in pixels per second.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** Metres of ground scrolled per pixel of world travel. */
export const METRE_PX = 40;

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The turkey runs at a fixed screen x; the world scrolls past it. */
export const TURKEY_X = 300;

export const TURKEY = {
  width: 64,
  height: 58,
  duckHeight: 30,
  jumpVelocity: -1150,
  gravity: 2600,
  /** Seconds of mercy after a stumble, while the turkey flashes. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far ahead the farmer starts, in metres, and how the gap moves. */
export const FARMER = {
  startGap: 42,
  /** Metres per second the farmer gains while the turkey runs clean. */
  creep: 0.22,
  /** Metres the farmer gains when the turkey stumbles. */
  stumbleGain: 12,
  /** Metres the farmer gains per second the turkey wades through mud. */
  mudGain: 3.5,
  /** Metres the farmer loses per corn cob eaten. */
  cornLoss: 1.6,
  /** Metres the farmer loses per golden feather. */
  featherLoss: 4,
  /** Metres the farmer loses when the turkey hides and he loses the trail. */
  hideLoss: 7,
  /** Below this gap the farmer is on screen and the turkey is SPOTTED. */
  spottedGap: 14,
};

/** Run speed per stage, pixels per second, and how it grows within a stage. */
export const SPEED = { base: 330, perStage: 26, rampPerMetre: 0.12, max: 560 };

/** Three stages of the escape: farmyard, cornfield, farmhouse kitchen. */
export const STAGES = [
  {
    name: 'The Farmyard',
    short: 'FARMYARD',
    length: 520,
    sky: ['#ffd98a', '#f7a65c'],
    ground: '#b5773a',
    grass: '#7fae4e',
    hint: 'Jump the fences — mind the mud!',
  },
  {
    name: 'The Cornfield',
    short: 'CORNFIELD',
    length: 560,
    sky: ['#ffe3a1', '#f2b25c'],
    ground: '#a8763e',
    grass: '#c9a227',
    hint: 'Hide in the tall corn when the farmer closes in!',
  },
  {
    name: 'The Farmhouse Kitchen',
    short: 'KITCHEN',
    length: 600,
    sky: ['#f6c177', '#e07856'],
    ground: '#8a5a3b',
    grass: '#6b4a35',
    hint: 'Dodge the knives — the back door is freedom!',
  },
];

export const SCORE = {
  perMetre: 1,
  corn: 10,
  feather: 50,
  stageBonus: 250,
  escapeBonus: 500,
};

/** How often things appear, in metres of travel between spawns. */
export const SPAWN = {
  obstacleEvery: 26,
  obstacleJitter: 14,
  cornEvery: 18,
  cornJitter: 10,
  featherEvery: 240,
  heartEvery: 420,
  hideEvery: 150,
};

/** Longest a run may be simulated for a screenshot, in seconds. */
export const SHOT_TIME_LIMIT = 420;

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyLight: '#a96b3f',
  tail: ['#c96f2e', '#e8a33c', '#d94f30', '#f2c94c', '#a0522d'],
  head: '#e8e0d0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerHat: '#5b4636',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3d5a80',
  farmerSkin: '#e8b98a',
  knifeBlade: '#d7dce4',
  knifeHandle: '#5b4636',
  corn: '#f2c94c',
  cornHusk: '#7fae4e',
  feather: '#ffd94d',
  heart: '#e5534b',
  hudPanel: 'rgba(43, 26, 12, 0.72)',
  hudText: '#fff3d6',
  hudAccent: '#ffd94d',
  danger: '#e5484d',
  panel: '#fff3d6',
  panelEdge: '#8a5230',
  text: '#2b1a0c',
  muted: '#7a5a3a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best escape is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
