// Synthesised sound, no audio files: every effect is a few oscillators and a
// noise burst through the Web Audio API, so the game ships no sound assets
// and plays offline. The context is created on the first player gesture
// (browsers block sound before one), and every call before that is a no-op.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** Unlock sound from a player gesture (key press, click, tap). */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, duration, type, slideTo, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.9, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(duration, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.7, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** Two quick descending gobbles: the turkey's happy sound on a pickup. */
    gobble() {
      tone(520, 0.09, 'square', 340);
      tone(460, 0.11, 'square', 300, 0.1);
    },
    jump() {
      tone(280, 0.14, 'sine', 620);
    },
    land() {
      noise(0.06);
    },
    /** A dull thud and a squawk when the turkey stumbles. */
    stumble() {
      noise(0.16);
      tone(220, 0.22, 'sawtooth', 90);
    },
    pickup() {
      tone(880, 0.09, 'sine');
      tone(1318, 0.12, 'sine', undefined, 0.08);
    },
    feather() {
      tone(660, 0.1, 'triangle');
      tone(990, 0.1, 'triangle', undefined, 0.09);
      tone(1320, 0.16, 'triangle', undefined, 0.18);
    },
    hide() {
      tone(392, 0.12, 'sine', 330);
    },
    /** A rising alarm while the farmer is close enough to be spotted. */
    spotted() {
      tone(196, 0.16, 'square', 147);
    },
    stageClear() {
      [523, 659, 784].forEach((frequency, index) => tone(frequency, 0.14, 'triangle', undefined, index * 0.11));
    },
    escape() {
      [523, 659, 784, 1047, 1319].forEach((frequency, index) =>
        tone(frequency, 0.2, 'triangle', undefined, index * 0.12),
      );
    },
    caught() {
      [392, 330, 262, 196].forEach((frequency, index) => tone(frequency, 0.22, 'sawtooth', undefined, index * 0.16));
    },
    click() {
      tone(700, 0.05, 'sine');
    },
  };
}
