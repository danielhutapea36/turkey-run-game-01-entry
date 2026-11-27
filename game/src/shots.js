// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (jump what must be jumped, duck under what
// flies at head height, hide when the farmer closes in), so the frame is what
// a real run looks like and the same seed always gives the same frame.

import { FIELD, STEP, TURKEY, TURKEY_X } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const KITCHEN_SECONDS = 200;
const END_LIMIT_SECONDS = 420;

/** Jump when a jumpable obstacle is this close, in pixels. */
const JUMP_AT = 100;
/** Duck while a low obstacle is within this range, in pixels. */
const DUCK_RANGE = 190;
/** Hide when the farmer is closer than this, in metres. */
const HIDE_GAP = 12;

function obstaclesAhead(state, range) {
  const found = [];
  for (const item of state.obstacles) {
    if (!item.active) continue;
    // Still a threat while any part of it is ahead of the turkey's front,
    // even when its left edge has already passed the turkey's nose.
    if (item.x + item.width < TURKEY_X - 10) continue;
    if (item.x - TURKEY_X > range) continue;
    found.push(item);
  }
  found.sort((a, b) => a.x - b.x);
  return found;
}

function nextHideZone(state) {
  for (const zone of state.hides) {
    if (!zone.active) continue;
    const ahead = zone.x - TURKEY_X;
    if (ahead > -40 && ahead < 320) return zone;
  }
  return null;
}

/** What the autopilot would press this step: jump, duck, or run on. */
function autopilot(state) {
  const turkey = state.turkey;
  // Hidden already: stay down only while the farmer is still close; an
  // obstacle frozen in front of a hidden turkey is no reason to stay down,
  // since nothing can hit a hidden turkey.
  if (turkey.hiding) {
    return { jumpPressed: false, duckHeld: state.farmerGap < 20 };
  }
  let jumpPressed = false;
  let duckHeld = false;

  if (state.farmerGap < HIDE_GAP) {
    const zone = nextHideZone(state);
    if (zone !== null) duckHeld = true;
  }
  // Look at every obstacle ahead, not just the nearest: a jump clears a
  // fence and sails over a head-height knife alike, so jumping wins over
  // ducking whenever a jumpable obstacle is in jump range.
  const ahead = obstaclesAhead(state, 340);
  for (const obstacle of ahead) {
    const gap = obstacle.x - (TURKEY_X + TURKEY.width);
    if (obstacle.kind === 'branch' || obstacle.kind === 'knife') {
      // Duck under what flies at head height, and stay down until it has
      // fully passed the turkey.
      if (obstacle.x - TURKEY_X < DUCK_RANGE) duckHeld = true;
    } else if (gap < JUMP_AT && gap > -10 && turkey.onGround) {
      jumpPressed = true;
      duckHeld = false;
      break;
    }
  }
  return { jumpPressed, duckHeld };
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jumpPressed: false, duckHeld: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'kitchen' ? KITCHEN_SECONDS : PLAY_SECONDS;
  let finished = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) {
      finished = events;
      break;
    }
    if (name === 'kitchen' && world.state.stageIndex >= 2 && world.state.stageDistance > 60) {
      break;
    }
  }
  const over = world.state.over;
  const screen = over ? SCREEN_OVER : SCREEN_PLAY;
  const best = Math.floor(world.state.score);
  return { screen, best, finished };
}

export { FIELD };
