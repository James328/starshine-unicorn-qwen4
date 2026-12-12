// sound.js — gentle chiptune sound effects, all generated with the Web Audio API.
// No audio files needed: every sound is synthesized on the fly.

const Sound = (() => {
  let ctx = null;          // AudioContext (created on first user gesture)
  let master = null;       // master gain node
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.5;
  }

  function isMuted() {
    return muted;
  }

  // Basic building block: one oscillator note with an envelope.
  function note(opts) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + (opts.delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.freqEnd), t0 + opts.dur);
    }
    const vol = opts.vol != null ? opts.vol : 0.25;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + (opts.attack || 0.01));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    osc.connect(gain);
    gain.connect(opts.bus || master);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.05);
  }

  // Short filtered noise burst (for soft pops).
  function noiseBurst(opts) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.12;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || 'lowpass';
    filter.frequency.value = opts.filterFreq || 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.vol != null ? opts.vol : 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  // ------------------------------------------------------------ music loop
  // A slow pentatonic lullaby with a soft pad underneath, scheduled a phrase
  // ahead at a time. Muting silences it via the master gain; it only plays
  // while a level is being played.
  let musicOn = false;
  let musicTimer = null;
  let musicBus = null;   // dedicated gain so stopping can fade what's scheduled
  let barIndex = 0;

  // Music runs through its own gain node (into master) so stopMusic can fade
  // out notes already scheduled in the audio graph.
  function ensureBus() {
    const c = ensure();
    if (!c || !master) return null;
    if (!musicBus) {
      musicBus = c.createGain();
      musicBus.gain.value = 1;
      musicBus.connect(master);
    }
    return musicBus;
  }

  const MELODY = [329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66];
  const PAD = [130.81, 110.0, 174.61, 196.0];
  const STEP = 0.9;       // seconds between melody notes
  const BAR = STEP * 4;   // one pad chord

  function musicPhrase() {
    if (!musicOn) return;
    const c = ensure();
    const bus = ensureBus();
    if (c && bus && !muted) {
      for (let i = 0; i < MELODY.length; i++) {
        note({ type: 'triangle', freq: MELODY[i], dur: 0.7, vol: 0.045, attack: 0.08, delay: i * STEP, bus });
      }
      for (let b = 0; b < 2; b++) {
        note({
          type: 'sine', freq: PAD[(barIndex + b) % PAD.length],
          dur: BAR * 0.95, vol: 0.035, attack: 0.6, delay: b * BAR, bus,
        });
      }
      barIndex += 2;
    }
    musicTimer = setTimeout(musicPhrase, BAR * 2 * 1000);
  }

  function startMusic() {
    if (musicOn) return;
    musicOn = true;
    barIndex = 0;
    ensure();
    musicPhrase();
  }

  function stopMusic() {
    musicOn = false;
    if (musicTimer != null) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
    // Fade out whatever the last phrase already scheduled, then let go of it.
    if (musicBus) {
      const bus = musicBus;
      musicBus = null;
      if (ctx) {
        const t = ctx.currentTime;
        bus.gain.cancelScheduledValues(t);
        bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), t);
        bus.gain.linearRampToValueAtTime(0.0001, t + 0.5);
        setTimeout(() => { try { bus.disconnect(); } catch (e) { /* already gone */ } }, 700);
      }
    }
  }

  return {
    startMusic,
    stopMusic,

    // Gentle "boing" when a star is shot from the horn.
    shoot() {
      note({ type: 'sine', freq: 320, freqEnd: 720, dur: 0.16, vol: 0.22, attack: 0.005 });
      note({ type: 'triangle', freq: 640, freqEnd: 1440, dur: 0.12, vol: 0.08 });
    },

    // Soft happy "pop!" when a rainbow is popped.
    pop() {
      noiseBurst({ dur: 0.09, filterFreq: 1200, vol: 0.25 });
      note({ type: 'sine', freq: 880, freqEnd: 1320, dur: 0.1, vol: 0.2 });
      note({ type: 'sine', freq: 1320, freqEnd: 1760, dur: 0.14, vol: 0.16, delay: 0.06 });
    },

    // Sparkly chime when a rainbow gives the player a hug.
    hug() {
      note({ type: 'triangle', freq: 1046, dur: 0.25, vol: 0.14 });
      note({ type: 'triangle', freq: 1318, dur: 0.3, vol: 0.12, delay: 0.09 });
      note({ type: 'triangle', freq: 1568, dur: 0.35, vol: 0.1, delay: 0.18 });
    },

    // Gentle tink when a star hits a wall.
    tink() {
      note({ type: 'triangle', freq: 1800, freqEnd: 1200, dur: 0.08, vol: 0.06 });
    },

    // Happy jingle when all rainbows are popped.
    win() {
      const melody = [523, 659, 784, 1046, 784, 1046, 1318];
      melody.forEach((f, i) => {
        note({ type: 'triangle', freq: f, dur: 0.22, vol: 0.2, delay: i * 0.16 });
        note({ type: 'sine', freq: f / 2, dur: 0.24, vol: 0.1, delay: i * 0.16 });
      });
      note({ type: 'triangle', freq: 1568, dur: 0.7, vol: 0.18, delay: melody.length * 0.16 });
      note({ type: 'sine', freq: 2093, dur: 0.8, vol: 0.1, delay: melody.length * 0.16 + 0.05 });
    },

    // Little "click" for UI (start / restart).
    uiClick() {
      note({ type: 'square', freq: 660, freqEnd: 880, dur: 0.07, vol: 0.06 });
    },

    ensure,
    setMuted,
    isMuted,
  };
})();