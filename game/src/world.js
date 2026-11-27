// The game's rules and state, with no drawing and no browser in it: the
// turkey, the farmer chasing it, the obstacles and pickups of three stages,
// the farmyard, the cornfield and the farmhouse kitchen. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns, and every spawn comes
// from the seeded generator, so one seed always plays the same run.

import {
  FARMER,
  FIELD,
  LIVES,
  METRE_PX,
  SCORE,
  SPEED,
  SPAWN,
  STAGES,
  TURKEY,
  TURKEY_X,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_JUMP = 1;
export const EVENT_LAND = 2;
export const EVENT_HIT = 4;
export const EVENT_CORN = 8;
export const EVENT_FEATHER = 16;
export const EVENT_HEART = 32;
export const EVENT_STAGE = 64;
export const EVENT_CAUGHT = 128;
export const EVENT_ESCAPED = 256;
export const EVENT_SPOTTED = 512;
export const EVENT_HIDE = 1024;
export const EVENT_MUD = 2048;

const GROUND_TOP = FIELD.groundY;
const TOTAL_LENGTH = STAGES.reduce((sum, stage) => sum + stage.length, 0);
const MAX_GAP = 60;
const POOL = 48;

/** Obstacle kinds per stage: what to jump, what to duck under, what slows. */
const STAGE_OBSTACLES = [
  ['fence', 'bale', 'branch', 'puddle'],
  ['fence', 'scarecrow', 'knife', 'branch', 'puddle'],
  ['oven', 'pot', 'knife', 'pin', 'puddle'],
];
const STAGE_HIDES = ['haystack', 'corn', 'crate'];

/** Width, height and behaviour of each obstacle kind, in pixels. */
const OBSTACLE_SHAPES = {
  fence: { width: 26, height: 74, jump: true },
  bale: { width: 84, height: 62, jump: true },
  branch: { width: 90, height: 26, duck: true, hang: 40 },
  scarecrow: { width: 46, height: 108, jump: true },
  knife: { width: 96, height: 22, duck: true, hang: 42, flies: true },
  oven: { width: 96, height: 118, jump: true },
  pot: { width: 70, height: 58, jump: true },
  pin: { width: 110, height: 26, jump: true, rolls: true },
  puddle: { width: 130, height: 14, slow: true },
};

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY_X,
    y: GROUND_TOP - TURKEY.height,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    onGround: true,
    ducking: false,
    hiding: false,
    invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  const pickups = [];
  const hides = [];
  const particles = [];
  for (let index = 0; index < POOL; index += 1) {
    obstacles.push({ active: false, kind: 'fence', x: 0, y: 0, width: 0, height: 0, passed: false });
    pickups.push({ active: false, kind: 'corn', x: 0, y: 0, width: 0, height: 0 });
    hides.push({ active: false, kind: 'haystack', x: 0, width: 0 });
  }
  for (let index = 0; index < 24; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, size: 0, color: '#fff' });
  }

  const state = {
    turkey,
    obstacles,
    pickups,
    hides,
    particles,
    distance: 0,
    stageIndex: 0,
    stageDistance: 0,
    score: 0,
    lives: LIVES,
    corn: 0,
    feathers: 0,
    farmerGap: FARMER.startGap,
    farmerX: -200,
    speed: SPEED.base,
    over: false,
    escaped: false,
    spotted: false,
    inMud: false,
    elapsed: 0,
  };

  let nextObstacleAt = 22;
  let nextCornAt = 12;
  let nextFeatherAt = 160;
  let nextHeartAt = 300;
  let nextHideAt = 90;
  let wasSpotted = false;
  let wasHiding = false;
  let dustTimer = 0;

  function freeSlot(list) {
    for (let index = 0; index < list.length; index += 1) {
      if (!list[index].active) return list[index];
    }
    return null;
  }

  function spawnParticle(x, y, color) {
    const particle = freeSlot(particles);
    if (particle === null) return;
    particle.active = true;
    particle.x = x;
    particle.y = y;
    particle.vx = range(random, -160, 160);
    particle.vy = range(random, -260, -40);
    particle.life = range(random, 0.4, 0.9);
    particle.size = range(random, 3, 7);
    particle.color = color;
  }

  function burst(x, y, color, count) {
    for (let index = 0; index < count; index += 1) spawnParticle(x, y, color);
  }

  function spawnObstacle() {
    const slot = freeSlot(obstacles);
    if (slot === null) return;
    const kind = pick(random, STAGE_OBSTACLES[state.stageIndex]);
    const shape = OBSTACLE_SHAPES[kind];
    slot.active = true;
    slot.kind = kind;
    slot.width = shape.width;
    slot.height = shape.height;
    slot.x = FIELD.width + 60 + random() * 120;
    slot.y = shape.duck ? GROUND_TOP - shape.hang - shape.height : GROUND_TOP - shape.height;
    slot.passed = false;
  }

  function spawnCornRow() {
    const count = 1 + Math.floor(random() * 3);
    const high = random() < 0.3;
    for (let index = 0; index < count; index += 1) {
      const slot = freeSlot(pickups);
      if (slot === null) return;
      slot.active = true;
      slot.kind = 'corn';
      slot.width = 26;
      slot.height = 34;
      slot.x = FIELD.width + 60 + index * 52;
      slot.y = high ? GROUND_TOP - 190 : GROUND_TOP - 40;
    }
  }

  function spawnPickup(kind) {
    const slot = freeSlot(pickups);
    if (slot === null) return;
    slot.active = true;
    slot.kind = kind;
    slot.width = kind === 'feather' ? 30 : 28;
    slot.height = kind === 'feather' ? 36 : 30;
    slot.x = FIELD.width + 60;
    slot.y = kind === 'feather' ? GROUND_TOP - 210 : GROUND_TOP - 40;
  }

  function spawnHide() {
    const slot = freeSlot(hides);
    if (slot === null) return;
    slot.active = true;
    slot.kind = STAGE_HIDES[state.stageIndex];
    slot.width = 230;
    slot.x = FIELD.width + 60;
  }

  function reset() {
    turkey.y = GROUND_TOP - TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.ducking = false;
    turkey.hiding = false;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    for (const item of hides) item.active = false;
    for (const item of particles) item.active = false;
    state.distance = 0;
    state.stageIndex = 0;
    state.stageDistance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.corn = 0;
    state.feathers = 0;
    state.farmerGap = FARMER.startGap;
    state.farmerX = -200;
    state.speed = SPEED.base;
    state.over = false;
    state.escaped = false;
    state.spotted = false;
    state.inMud = false;
    state.elapsed = 0;
    nextObstacleAt = 22;
    nextCornAt = 12;
    nextFeatherAt = 160;
    nextHeartAt = 300;
    nextHideAt = 90;
    wasSpotted = false;
    wasHiding = false;
    dustTimer = 0;
  }

  function turkeyBox() {
    // Ducking crouches the turkey low: the box sits on the ground, not at
    // the standing turkey's head height. Jumping lifts the whole box with
    // the turkey: a jump must clear what it jumps over.
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    return {
      x: turkey.x + 6,
      y: turkey.ducking ? GROUND_TOP - height : turkey.y,
      width: turkey.width - 12,
      height,
    };
  }

  /**
   * One fixed step. `controls` is { jumpPressed, duckHeld }. With `harmless`
   * set (the title screen's backdrop) the turkey runs and things scroll past,
   * but nothing can hurt it and nothing scores.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // The farmer's gap: he creeps closer while the turkey runs, and faster
    // through mud; corn and feathers push him back.
    if (!harmless && !state.over) {
      state.farmerGap -= FARMER.creep * dt;
      if (state.inMud) state.farmerGap -= FARMER.mudGain * dt;
    }

    // Hiding: inside a hide zone, holding duck, the turkey stops and the
    // farmer loses the trail — but the run does not advance.
    const inZone = hides.some(
      (zone) =>
        zone.active &&
        turkey.x + turkey.width > zone.x - state.speed * dt &&
        turkey.x < zone.x + zone.width,
    );
    turkey.hiding = !harmless && !state.over && inZone && controls.duckHeld && turkey.onGround;
    if (turkey.hiding) {
      if (!wasHiding) {
        events |= EVENT_HIDE;
        state.farmerGap = Math.min(MAX_GAP, state.farmerGap + FARMER.hideLoss);
      }
      state.farmerGap = Math.min(MAX_GAP, state.farmerGap + 2.2 * dt);
    } else if (wasHiding) {
      // Emerging from cover takes a moment: the turkey is briefly safe while
      // it shakes the hay off, so a knife that waited at its nose while it
      // hid does not catch it in the very step it stands up.
      turkey.invulnerable = Math.max(turkey.invulnerable, 0.6);
    }
    wasHiding = turkey.hiding;

    // Vertical motion: jump on a fresh press (standing up out of a duck to
    // do it), gravity, land on the ground.
    turkey.ducking = turkey.onGround && controls.duckHeld && !turkey.hiding;
    const wasAirborne = !turkey.onGround;
    if (!turkey.hiding) {
      if (controls.jumpPressed && turkey.onGround) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.onGround = false;
        turkey.ducking = false;
        events |= EVENT_JUMP;
      }
      if (!turkey.onGround) {
        turkey.vy += TURKEY.gravity * dt;
        turkey.y += turkey.vy * dt;
        if (turkey.y >= GROUND_TOP - TURKEY.height) {
          turkey.y = GROUND_TOP - TURKEY.height;
          turkey.vy = 0;
          turkey.onGround = true;
          if (wasAirborne) {
            events |= EVENT_LAND;
            burst(turkey.x + 30, GROUND_TOP, '#c9a06a', 4);
          }
        }
      }
    }

    // Forward motion, and the stage clock.
    const stage = STAGES[state.stageIndex];
    const targetSpeed = Math.min(
      SPEED.max,
      SPEED.base + SPEED.perStage * state.stageIndex + SPEED.rampPerMetre * state.stageDistance,
    );
    state.speed = turkey.hiding ? 0 : targetSpeed;
    const scroll = state.speed * dt;
    if (!state.over) {
      state.distance += scroll / METRE_PX;
      state.stageDistance += scroll / METRE_PX;
      state.score += (scroll / METRE_PX) * SCORE.perMetre;
    }
    turkey.runPhase += dt * (turkey.onGround ? state.speed / 28 : 0);
    if (turkey.onGround && !turkey.hiding && state.speed > 0) {
      dustTimer -= dt;
      if (dustTimer <= 0) {
        dustTimer = 0.28;
        spawnParticle(turkey.x + 8, GROUND_TOP - 2, '#c9a06a');
      }
    }

    // Spawn by distance: obstacles, corn rows, feathers, hearts, hide zones.
    if (!harmless && !state.over) {
      if (state.distance >= nextObstacleAt) {
        spawnObstacle();
        nextObstacleAt += SPAWN.obstacleEvery + random() * SPAWN.obstacleJitter;
      }
      if (state.distance >= nextCornAt) {
        spawnCornRow();
        nextCornAt += SPAWN.cornEvery + random() * SPAWN.cornJitter;
      }
      if (state.distance >= nextFeatherAt) {
        spawnPickup('feather');
        nextFeatherAt += SPAWN.featherEvery + random() * 80;
      }
      if (state.distance >= nextHeartAt) {
        spawnPickup('heart');
        nextHeartAt += SPAWN.heartEvery + random() * 120;
      }
      if (state.distance >= nextHideAt) {
        spawnHide();
        nextHideAt += SPAWN.hideEvery + random() * 60;
      }
    }

    // Move everything with the scroll, and cull what left the screen.
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= scroll;
      if (OBSTACLE_SHAPES[item.kind].rolls) item.x -= 60 * dt;
      if (item.x + item.width < -40) item.active = false;
    }
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= scroll;
      if (item.kind === 'feather') item.y += Math.sin(state.elapsed * 3 + item.x * 0.02) * 12 * dt;
      if (item.x + item.width < -40) item.active = false;
    }
    for (const zone of hides) {
      if (!zone.active) continue;
      zone.x -= scroll;
      if (zone.x + zone.width < -40) zone.active = false;
    }
    for (const particle of particles) {
      if (!particle.active) continue;
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      if (particle.life <= 0) particle.active = false;
    }

    // Pickups: run through corn and feathers, grab a heart when hurt.
    if (!harmless && !state.over) {
      const box = turkeyBox();
      for (const item of pickups) {
        if (!item.active) continue;
        const itemBox = { x: item.x, y: item.y, width: item.width, height: item.height };
        if (!overlaps(box, itemBox)) continue;
        item.active = false;
        if (item.kind === 'corn') {
          state.corn += 1;
          state.score += SCORE.corn;
          state.farmerGap = Math.min(MAX_GAP, state.farmerGap + FARMER.cornLoss);
          events |= EVENT_CORN;
        } else if (item.kind === 'feather') {
          state.feathers += 1;
          state.score += SCORE.feather;
          state.farmerGap = Math.min(MAX_GAP, state.farmerGap + FARMER.featherLoss);
          events |= EVENT_FEATHER;
        } else if (item.kind === 'heart' && state.lives < LIVES) {
          state.lives += 1;
          events |= EVENT_HEART;
        }
      }
    }

    // Obstacles: a stumble costs a life and lets the farmer gain; mud slows.
    // Hidden in a haystack, the corn or a crate, the turkey is concealed and
    // nothing can hit it.
    state.inMud = false;
    if (!harmless && !state.over && !turkey.hiding && turkey.invulnerable <= 0) {
      const box = turkeyBox();
      for (const item of obstacles) {
        if (!item.active) continue;
        const shape = OBSTACLE_SHAPES[item.kind];
        if (shape.slow) {
          if (overlaps(box, { x: item.x, y: GROUND_TOP - 14, width: item.width, height: 14 })) {
            state.inMud = true;
            if (!item.passed) {
              item.passed = true;
              events |= EVENT_MUD;
            }
          }
          continue;
        }
        const itemBox = { x: item.x, y: item.y, width: item.width, height: item.height };
        if (!overlaps(box, itemBox)) continue;
        item.active = false;
        state.lives -= 1;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.stumbleGain);
        turkey.invulnerable = TURKEY.invulnerable;
        burst(turkey.x + 30, turkey.y + 20, '#e8a33c', 10);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          state.escaped = false;
          events |= EVENT_CAUGHT;
        }
        break;
      }
    }

    // The farmer's screen position, and whether the turkey is spotted.
    state.farmerX = TURKEY_X - 90 - state.farmerGap * 18;
    state.spotted = !harmless && !state.over && state.farmerGap <= FARMER.spottedGap;
    if (state.spotted && !wasSpotted) events |= EVENT_SPOTTED;
    wasSpotted = state.spotted;

    // Caught by the farmer closing the gap entirely.
    if (!harmless && !state.over && state.farmerGap <= 0) {
      state.over = true;
      state.escaped = false;
      events |= EVENT_CAUGHT;
    }

    // Stage clear, and the escape at the end of the kitchen.
    if (!harmless && !state.over && state.stageDistance >= stage.length) {
      state.stageDistance -= stage.length;
      state.stageIndex += 1;
      state.score += SCORE.stageBonus;
      events |= EVENT_STAGE;
      if (state.stageIndex >= STAGES.length) {
        state.over = true;
        state.escaped = true;
        state.score += SCORE.escapeBonus;
        events |= EVENT_ESCAPED;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step };
}

export { TOTAL_LENGTH };
