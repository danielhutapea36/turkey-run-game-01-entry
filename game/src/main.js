// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the run's random pattern. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  EVENT_CAUGHT,
  EVENT_CORN,
  EVENT_ESCAPED,
  EVENT_FEATHER,
  EVENT_HEART,
  EVENT_HIDE,
  EVENT_HIT,
  EVENT_JUMP,
  EVENT_LAND,
  EVENT_MUD,
  EVENT_SPOTTED,
  EVENT_STAGE,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** How long a stage banner stays on screen, in seconds. */
const BANNER_SECONDS = 2.4;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    const banner =
      scene.screen === SCREEN_PLAY && world.state.stageIndex > 0
        ? `${['The Farmyard', 'The Cornfield', 'The Farmhouse Kitchen'][world.state.stageIndex]} — keep running!`
        : null;
    renderer.draw(world.state, scene.screen, scene.best, { banner });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let banner = null;
  let bannerUntil = 0;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each stumble.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    banner = null;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.click();
    announce('Playing. Three lives. Outrun the farmer!');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (world.state.escaped) {
      audio.escape();
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_JUMP) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    // A jump press counts as a jump only while playing; on a menu it starts.
    return (actions & ACTION_JUMP) !== 0 && screen === SCREEN_PLAY;
  }

  function react(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_LAND) audio.land();
    if (events & EVENT_CORN) audio.gobble();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_HEART) audio.pickup();
    if (events & EVENT_HIDE) {
      audio.hide();
      announce('Hidden! The farmer lost your trail.');
    }
    if (events & EVENT_MUD) announce('Mud! The farmer is gaining.');
    if (events & EVENT_SPOTTED) {
      audio.spotted();
      announce('Spotted! The farmer is right behind you!');
    }
    if (events & EVENT_HIT) {
      audio.stumble();
      announce(`Ouch! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_STAGE) {
      audio.stageClear();
      const names = ['The Farmyard', 'The Cornfield', 'The Farmhouse Kitchen'];
      banner = world.state.stageIndex < names.length ? `${names[world.state.stageIndex]} — keep running!` : null;
      bannerUntil = world.state.elapsed + BANNER_SECONDS;
      announce(banner ?? 'Escaped!');
    }
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const jumpPressed = handleActions(input.takeActions());
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jumpPressed: false, duckHeld: false }, true);
    } else if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      // The jump press is consumed once per frame, then held for the steps.
      let first = true;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const controls = {
          jumpPressed: first && jumpPressed,
          duckHeld: input.duckHeld,
        };
        first = false;
        const events = world.step(STEP, controls, false);
        react(events);
        if (screen !== SCREEN_PLAY) break;
      }
    }
    const extras = {
      muted: audio.muted,
      banner: banner !== null && world.state.elapsed < bannerUntil ? banner : null,
    };
    renderer.draw(world.state, screen, best, extras);
  }

  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
