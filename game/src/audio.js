// Synthesised sound effects with plain WebAudio: no audio files, no network.
// Everything is an oscillator burst, so the game stays a handful of files.
export function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone({ freq, endFreq, dur, type, gain, when = 0 }) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ dur, gain, low = 400 }) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }

  return {
    laser() {
      tone({ freq: 880, endFreq: 220, dur: 0.09, type: 'square', gain: 0.06 });
    },
    enemyLaser() {
      tone({ freq: 320, endFreq: 140, dur: 0.12, type: 'sawtooth', gain: 0.05 });
    },
    explosion(big = false) {
      noise({ dur: big ? 0.5 : 0.28, gain: big ? 0.22 : 0.14, low: big ? 900 : 1400 });
      tone({ freq: big ? 160 : 220, endFreq: 40, dur: big ? 0.45 : 0.25, type: 'sine', gain: 0.16 });
    },
    hit() {
      noise({ dur: 0.2, gain: 0.18, low: 700 });
      tone({ freq: 300, endFreq: 60, dur: 0.3, type: 'sawtooth', gain: 0.12 });
    },
    powerup() {
      tone({ freq: 520, dur: 0.09, type: 'sine', gain: 0.1 });
      tone({ freq: 780, dur: 0.09, type: 'sine', gain: 0.1, when: 0.08 });
      tone({ freq: 1040, dur: 0.14, type: 'sine', gain: 0.1, when: 0.16 });
    },
    waveClear() {
      [523, 659, 784, 1046].forEach((f, i) =>
        tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.1, when: i * 0.09 }));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) =>
        tone({ freq: f, dur: 0.28, type: 'triangle', gain: 0.11, when: i * 0.22 }));
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    unlock() {
      ensure();
    },
  };
}
