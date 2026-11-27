// Keyboard and pointer input. Held keys give ducking; one-shot presses
// (jump, start, restart, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// A click or tap jumps too, so the game plays with mouse alone.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_JUMP = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(target) {
  let duckHeld = false;
  let actions = 0;
  let pointerDownAt = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (DOWN.has(event.code)) {
      duckHeld = true;
    } else if (CONFIRM.has(event.code) || RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (LEFT.has(event.code) || RIGHT.has(event.code)) {
      // Held for nothing in an auto-runner, but swallow them so the page
      // does not scroll while the player steers by habit.
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (DOWN.has(event.code)) duckHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    duckHeld = false;
  });

  // Pointer: a quick tap jumps; holding the pointer down ducks (and hides).
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pointerDownAt = performance.now();
    actions |= ACTION_JUMP;
    duckHeld = true;
  });
  target.addEventListener('pointerup', () => {
    duckHeld = false;
  });
  target.addEventListener('pointercancel', () => {
    duckHeld = false;
  });
  target.addEventListener('pointerleave', () => {
    duckHeld = false;
  });

  return {
    /** Whether duck (and hide) is held right now. */
    get duckHeld() {
      return duckHeld;
    },
    /** How long the pointer has been held, in milliseconds. */
    get pointerHoldMs() {
      return duckHeld ? performance.now() - pointerDownAt : 0;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
