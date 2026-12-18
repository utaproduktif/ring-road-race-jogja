// Ring Road Race Yogyakarta — Procedural WebAudio Engine, Underpass Ceiling Reverb & 3D Doppler Siren
export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let engineFilter = null;
  let dryGain = null;
  let wetGain = null;
  let sirenOsc = null;
  let sirenGain = null;
  let muted = false;
  let started = false;

  function makeImpulse(audioCtx, dur = 0.85, decay = 2.8) {
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function unlock() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.38;
      master.connect(ctx.destination);

      // Dry + Underpass Ceiling Convolver Reverb Bus (GAME.md Audible Boundary!)
      dryGain = ctx.createGain();
      dryGain.gain.value = 1.0;
      dryGain.connect(master);

      const conv = ctx.createConvolver();
      conv.buffer = makeImpulse(ctx, 0.78, 2.6);
      wetGain = ctx.createGain();
      wetGain.gain.value = 0.0;
      conv.connect(wetGain);
      wetGain.connect(master);

      // Engine synth
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 380;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 65;

      engineSub = ctx.createOscillator();
      engineSub.type = 'triangle';
      engineSub.frequency.value = 32;

      engineOsc.connect(engineFilter);
      engineSub.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(dryGain);
      engineGain.connect(conv);

      engineOsc.start();
      engineSub.start();

      // 3D Doppler POLRI Patwal Siren ('tot-tot-wuk-wuk')
      sirenOsc = ctx.createOscillator();
      sirenOsc.type = 'triangle';
      sirenGain = ctx.createGain();
      sirenGain.gain.value = 0.0;
      sirenOsc.connect(sirenGain);
      sirenGain.connect(dryGain);
      sirenGain.connect(conv);
      sirenOsc.start();

      started = true;
    } catch (_) {}
  }

  function update(speedKmh, maxKmh, vehId, inUnderpass, sirenDist, timeSec, isPlaying) {
    if (!started || !ctx || muted) return;
    const now = ctx.currentTime;
    if (!isPlaying) {
      engineGain.gain.setTargetAtTime(0.0, now, 0.1);
      sirenGain.gain.setTargetAtTime(0.0, now, 0.1);
      return;
    }

    const ratio = Math.max(0, Math.min(1.25, speedKmh / Math.max(100, maxKmh)));
    const isBike = vehId === 'ninja';
    const isDiesel = vehId === 'fortuner';
    const baseHz = isBike ? 118 : (isDiesel ? 46 : 62);
    const spanHz = isBike ? 290 : (isDiesel ? 110 : 165);

    const freq = baseHz + ratio * spanHz;
    engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    engineSub.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
    engineFilter.frequency.setTargetAtTime(inUnderpass ? 920 : (300 + ratio * 750), now, 0.08);
    engineGain.gain.setTargetAtTime(0.06 + ratio * 0.14, now, 0.06);

    // Audible boundary: underpass concrete ceiling reverb!
    wetGain.gain.setTargetAtTime(inUnderpass ? 0.62 : 0.04, now, 0.12);

    // 3D Doppler POLRI Patwal siren proximity
    if (sirenDist < 95) {
      const prox = Math.max(0, 1 - sirenDist / 95);
      const wail = (Math.floor(timeSec * 4.5) % 2 === 0) ? 740 : 540;
      sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      sirenGain.gain.setTargetAtTime(prox * prox * 0.12, now, 0.08);
    } else {
      sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  function playTone(freq, dur, type = 'sine', vol = 0.18, freqEnd = null) {
    if (!started || !ctx || muted) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(dryGain);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function playNoise(dur = 0.25, vol = 0.24, cutoff = 600) {
    if (!started || !ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(dryGain);
    src.start();
  }

  return {
    unlock,
    update,
    playNearMiss(isMoto) {
      if (isMoto) {
        // Gojek 'tin-tin!' double horn
        playTone(620, 0.09, 'square', 0.09);
        setTimeout(() => playTone(620, 0.11, 'square', 0.09), 115);
      } else {
        playTone(420, 0.14, 'triangle', 0.14, 680);
      }
    },
    playScrape() { playNoise(0.22, 0.20, 1200); },
    playCrash()  { playNoise(0.65, 0.42, 420); playTone(120, 0.45, 'sawtooth', 0.22, 34); },
    playBonus()  { playTone(523, 0.12, 'triangle', 0.16); setTimeout(() => playTone(784, 0.18, 'triangle', 0.16), 95); },
    playLap()    { playTone(523, 0.12, 'triangle', 0.18); setTimeout(() => playTone(659, 0.12, 'triangle', 0.18), 100); setTimeout(() => playTone(1046, 0.25, 'triangle', 0.20), 200); },
    toggleMute() {
      muted = !muted;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.38, ctx.currentTime, 0.05);
      return muted;
    },
    isMuted: () => muted,
  };
}
