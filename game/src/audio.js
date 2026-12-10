// Synthesised sound only: short WebAudio blips, no audio files. The context is created on
// the first user gesture, so browsers that block autoplay stay quiet until the player acts.
// Mute is a toggle the game keeps in the world state.

const SOUNDS = {
  till: { freq: 140, dur: 0.09, type: 'triangle', slide: -40 },
  plant: { freq: 520, dur: 0.12, type: 'sine', slide: 120 },
  water: { freq: 880, dur: 0.16, type: 'sine', slide: -320 },
  harvest: { freq: 660, dur: 0.14, type: 'square', slide: 220 },
  buy: { freq: 980, dur: 0.1, type: 'sine', slide: 160 },
  weed: { freq: 220, dur: 0.1, type: 'sawtooth', slide: -80 },
  sleep: { freq: 392, dur: 0.3, type: 'sine', slide: -120 },
  error: { freq: 110, dur: 0.15, type: 'sawtooth', slide: -30 },
  win: { freq: 523, dur: 0.5, type: 'triangle', slide: 260 },
};

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function play(name) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const spec = SOUNDS[name];
    if (!spec) return;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = spec.type;
    oscillator.frequency.setValueAtTime(spec.freq, now);
    oscillator.frequency.linearRampToValueAtTime(Math.max(40, spec.freq + spec.slide), now + spec.dur);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + spec.dur);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + spec.dur + 0.02);
    if (name === 'win') {
      // A little arpeggio on top of the win note.
      for (let step = 1; step <= 3; step += 1) {
        const extra = ctx.createOscillator();
        const extraGain = ctx.createGain();
        extra.type = 'triangle';
        extra.frequency.setValueAtTime(spec.freq * (1 + step * 0.25), now + step * 0.12);
        extraGain.gain.setValueAtTime(0.1, now + step * 0.12);
        extraGain.gain.exponentialRampToValueAtTime(0.001, now + step * 0.12 + 0.25);
        extra.connect(extraGain);
        extraGain.connect(ctx.destination);
        extra.start(now + step * 0.12);
        extra.stop(now + step * 0.12 + 0.3);
      }
    }
  }

  return {
    play,
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
