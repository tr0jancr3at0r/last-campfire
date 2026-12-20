const Sound = (() => {
  let ac = null, master, musicBus, sfxBus, ambBus, reverb, noiseBuf, comp;
  let vol = { master: 0.8, music: 0.55, sfx: 0.8 };
  const lastPlay = {};

  function ensure() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.connect(master);
      sfxBus = ac.createGain(); sfxBus.connect(master);
      ambBus = ac.createGain(); ambBus.connect(sfxBus);
      reverb = ac.createConvolver();
      const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      reverb.buffer = ir;
      const rvGain = ac.createGain(); rvGain.gain.value = 0.35; reverb.connect(rvGain); rvGain.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      applyVolume();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function applyVolume() {
    if (!ac) return;
    const t = ac.currentTime;
    master.gain.setTargetAtTime(vol.master, t, 0.05);
    musicBus.gain.setTargetAtTime(vol.music * 0.9, t, 0.05);
    sfxBus.gain.setTargetAtTime(vol.sfx, t, 0.05);
  }
  function setVolume(v) { Object.assign(vol, v); applyVolume(); }

  function tone({ type = 'sine', f = 440, f2, dur = 0.2, v = 0.3, a = 0.005, out, at = 0, rv = 0, detune = 0, lp }) {
    if (!ensure()) return;
    const t = ac.currentTime + at;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); node = fl; }
    node.connect(g); g.connect(out || sfxBus);
    if (rv) { const s = ac.createGain(); s.gain.value = rv; g.connect(s); s.connect(reverb); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise({ dur = 0.2, v = 0.3, type = 'bandpass', f = 1000, f2, q = 1, a = 0.003, out, at = 0, rv = 0 }) {
    if (!ensure()) return;
    const t = ac.currentTime + at;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out || sfxBus);
    if (rv) { const r = ac.createGain(); r.gain.value = rv; g.connect(r); r.connect(reverb); }
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const R = (a, b) => a + Math.random() * (b - a);

  const FX = {
    click:   () => { tone({ type: 'triangle', f: 900, f2: 600, dur: 0.06, v: 0.12 }); },
    hover:   () => { tone({ type: 'sine', f: 1300, dur: 0.03, v: 0.04 }); },
    bolt:    () => { tone({ type: 'square', f: R(1100, 1300), f2: 380, dur: 0.09, v: 0.05, lp: 3000 }); noise({ f: 4000, dur: 0.05, v: 0.03, type: 'highpass' }); },
    fireCast:() => { noise({ type: 'bandpass', f: 400, f2: 2200, q: 1.2, dur: 0.35, v: 0.22, a: 0.04 }); tone({ type: 'sawtooth', f: 160, f2: 320, dur: 0.3, v: 0.06, lp: 900 }); },
    explode: () => { noise({ type: 'lowpass', f: 1800, f2: 120, dur: 0.9, v: 0.55, rv: 0.4 }); tone({ type: 'sine', f: 110, f2: 32, dur: 0.6, v: 0.6 }); noise({ type: 'highpass', f: 3000, dur: 0.15, v: 0.12 }); },
    frost:   () => { for (let i = 0; i < 6; i++) tone({ type: 'sine', f: 1500 + i * 260, dur: 0.6, v: 0.05, at: i * 0.03, rv: 0.6 }); noise({ type: 'highpass', f: 5000, f2: 9000, dur: 0.6, v: 0.12, a: 0.05 }); },
    chain:   () => { for (let i = 0; i < 5; i++) noise({ type: 'bandpass', f: R(2000, 5000), q: 4, dur: 0.07, v: 0.22, at: i * 0.045 }); tone({ type: 'sawtooth', f: 90, dur: 0.3, v: 0.08, lp: 600 }); },
    heal:    () => { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'sine', f, dur: 0.7, v: 0.09, at: i * 0.07, rv: 0.7 })); },
    thunder: () => { noise({ type: 'lowpass', f: 700, f2: 80, dur: 2.6, v: 0.5, a: 0.05, rv: 0.8 }); tone({ type: 'sine', f: 55, f2: 30, dur: 2, v: 0.35, a: 0.1 }); noise({ type: 'highpass', f: 3000, dur: 0.15, v: 0.18 }); },
    healTick:() => { tone({ type: 'sine', f: 880, f2: 1320, dur: 0.25, v: 0.04, rv: 0.5 }); },
    noMana:  () => { tone({ type: 'square', f: 200, f2: 140, dur: 0.15, v: 0.06, lp: 900 }); },
    arrow:   () => { noise({ type: 'bandpass', f: 2500, f2: 900, q: 2, dur: 0.12, v: 0.06 }); tone({ type: 'triangle', f: 220, f2: 160, dur: 0.06, v: 0.04 }); },
    gun:     () => { noise({ type: 'lowpass', f: 3000, f2: 300, dur: 0.12, v: 0.18 }); tone({ type: 'square', f: 140, f2: 60, dur: 0.06, v: 0.08 }); },
    pan:     () => { [820, 1240, 1780].forEach(f => tone({ type: 'sine', f, dur: 0.35, v: 0.05, rv: 0.3 })); },
    hit:     () => { noise({ type: 'lowpass', f: 900, dur: 0.08, v: 0.13 }); tone({ type: 'sine', f: R(130, 170), f2: 70, dur: 0.08, v: 0.12 }); },
    crit:    () => { noise({ type: 'lowpass', f: 1500, dur: 0.12, v: 0.2 }); tone({ type: 'square', f: 300, f2: 90, dur: 0.12, v: 0.08 }); },
    death:   () => { noise({ type: 'bandpass', f: 500, f2: 150, q: 2, dur: 0.3, v: 0.15 }); tone({ type: 'sawtooth', f: R(180, 230), f2: 60, dur: 0.35, v: 0.05, lp: 700 }); },
    coin:    () => { const b = R(1500, 1700); tone({ type: 'square', f: b, dur: 0.05, v: 0.04, lp: 5000 }); tone({ type: 'square', f: b * 1.5, dur: 0.12, v: 0.04, at: 0.05, lp: 5000 }); },
    baseHit: () => { noise({ type: 'lowpass', f: 600, dur: 0.15, v: 0.2 }); tone({ type: 'triangle', f: 95, f2: 60, dur: 0.15, v: 0.15 }); },
    hurt:    () => { tone({ type: 'sawtooth', f: 260, f2: 150, dur: 0.18, v: 0.1, lp: 1200 }); noise({ type: 'lowpass', f: 700, dur: 0.1, v: 0.1 }); },
    heroDown:() => { [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.4, v: 0.1, at: i * 0.14, rv: 0.4 })); },
    acid:    () => { noise({ type: 'bandpass', f: 900, f2: 400, q: 6, dur: 0.18, v: 0.1 }); },
    spit:    () => { noise({ type: 'bandpass', f: 600, f2: 1600, q: 3, dur: 0.15, v: 0.08 }); },
    growl:   () => { tone({ type: 'sawtooth', f: R(70, 95), f2: 55, dur: 0.5, v: 0.06, lp: 500 }); noise({ type: 'lowpass', f: 400, dur: 0.4, v: 0.06 }); },
    bark:    () => { [0, 0.16].forEach(at => { noise({ type: 'bandpass', f: 700, f2: 450, q: 3, dur: 0.09, v: 0.25, at }); tone({ type: 'sawtooth', f: 420, f2: 300, dur: 0.08, v: 0.06, at, lp: 1500 }); }); },
    smoke:   () => { noise({ type: 'lowpass', f: 1200, f2: 300, dur: 0.8, v: 0.18, a: 0.1 }); },
    whistle: () => { tone({ type: 'sine', f: 1800, f2: 500, dur: 0.9, v: 0.07, a: 0.1 }); },
    turret:  () => { [600, 900, 1200].forEach((f, i) => tone({ type: 'square', f, dur: 0.07, v: 0.04, at: i * 0.07, lp: 3000 })); },
    feast:   () => { [659, 784, 988, 1175, 1319].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.35, v: 0.07, at: i * 0.08, rv: 0.5 })); },
    slamWarn:() => { tone({ type: 'sawtooth', f: 60, f2: 90, dur: 0.8, v: 0.1, lp: 300, a: 0.3 }); },
    slam:    () => { noise({ type: 'lowpass', f: 900, f2: 60, dur: 1.1, v: 0.6, rv: 0.5 }); tone({ type: 'sine', f: 70, f2: 25, dur: 0.9, v: 0.7 }); },
    roar:    () => { [0, 0.05].forEach(at => tone({ type: 'sawtooth', f: 110, f2: 45, dur: 1.6, v: 0.18, at, lp: 700, detune: at ? 25 : -25, rv: 0.6 })); noise({ type: 'bandpass', f: 300, f2: 120, q: 1, dur: 1.5, v: 0.3, a: 0.1 }); },
    bossDie: () => { FX.roar(); setTimeout(FX.explode, 300); [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.8, v: 0.09, at: 0.8 + i * 0.1, rv: 0.6 })); },
    waveStart:() => { tone({ type: 'sawtooth', f: 147, dur: 1.4, v: 0.12, a: 0.15, lp: 900, rv: 0.6 }); tone({ type: 'sawtooth', f: 220, dur: 1.2, v: 0.08, a: 0.2, at: 0.25, lp: 1100, rv: 0.6 }); },
    waveClear:() => { [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.6, v: 0.09, at: i * 0.1, rv: 0.5 })); },
    hire:    () => { [523, 659, 784].forEach((f, i) => tone({ type: 'square', f, dur: 0.18, v: 0.05, at: i * 0.07, lp: 2500 })); tone({ type: 'triangle', f: 1047, dur: 0.5, v: 0.08, at: 0.21, rv: 0.4 }); },
    upgrade: () => { [659, 880, 1175].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.3, v: 0.08, at: i * 0.06, rv: 0.4 })); },
    build:   () => { [0, 0.12, 0.24].forEach(at => { noise({ type: 'lowpass', f: 800, dur: 0.08, v: 0.25, at }); tone({ type: 'triangle', f: 180, dur: 0.08, v: 0.1, at }); }); },
    buyFail: () => { tone({ type: 'square', f: 180, dur: 0.1, v: 0.06, lp: 800 }); tone({ type: 'square', f: 140, dur: 0.15, v: 0.06, at: 0.1, lp: 800 }); },
    gameOver:() => { [440, 415, 392, 349, 330, 262].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.8, v: 0.1, at: i * 0.22, rv: 0.7 })); tone({ type: 'sine', f: 65, dur: 2.5, v: 0.15, a: 0.3 }); },
    chop:    () => { noise({ type: 'bandpass', f: R(900, 1200), q: 3, dur: 0.07, v: 0.28 }); tone({ type: 'triangle', f: R(180, 220), f2: 120, dur: 0.09, v: 0.12 }); },
    mine:    () => { tone({ type: 'square', f: R(1500, 1900), f2: 1200, dur: 0.05, v: 0.06, lp: 6000 }); noise({ type: 'highpass', f: 2500, dur: 0.08, v: 0.16 }); tone({ type: 'sine', f: 2600, dur: 0.25, v: 0.025, at: 0.02, rv: 0.4 }); },
    treeFall:() => { noise({ type: 'lowpass', f: 1400, f2: 200, dur: 0.7, v: 0.3, a: 0.05 }); tone({ type: 'sine', f: 90, f2: 40, dur: 0.4, v: 0.3, at: 0.35 }); noise({ type: 'lowpass', f: 600, dur: 0.25, v: 0.3, at: 0.38 }); },
    chest:   () => { [523, 784, 1047, 1568].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.4, v: 0.08, at: i * 0.07, rv: 0.5 })); noise({ type: 'highpass', f: 7000, dur: 0.5, v: 0.05, at: 0.1 }); },
    place:   () => { noise({ type: 'lowpass', f: 700, dur: 0.07, v: 0.22 }); tone({ type: 'triangle', f: 200, f2: 140, dur: 0.08, v: 0.1 }); },
    crack:   () => { noise({ type: 'lowpass', f: 2200, f2: 300, dur: 0.45, v: 0.32 }); tone({ type: 'sawtooth', f: 120, f2: 50, dur: 0.3, v: 0.08, lp: 800 }); },
    dusk:    () => { [294, 277, 247].forEach((f, i) => tone({ type: 'sine', f, dur: 1.4, v: 0.07, at: i * 0.35, a: 0.2, rv: 0.8 })); },
    dawn:    () => { [392, 494, 587, 740, 784].forEach((f, i) => tone({ type: 'triangle', f, dur: 1.1, v: 0.07, at: i * 0.12, a: 0.05, rv: 0.8 })); },
    boulder: () => { noise({ type: 'lowpass', f: 500, f2: 150, dur: 0.5, v: 0.18, a: 0.2 }); },
    success: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.9, v: 0.09, at: i * 0.09, rv: 0.7 })); noise({ type: 'highpass', f: 6000, dur: 1.2, v: 0.04, a: 0.4, at: 0.4 }); },
  };
  const LIMIT = { chop: 120, mine: 120, place: 60, crack: 120, healTick: 400, hit: 45, bolt: 60, arrow: 70, gun: 60, coin: 40, death: 60, baseHit: 120, acid: 80, crit: 60, hurt: 150, spit: 120, growl: 900 };
  function play(name) {
    if (!FX[name] || vol.sfx <= 0 || vol.master <= 0) return;
    if (!ensure()) return;
    const now = performance.now(), lim = LIMIT[name] || 30;
    if (lastPlay[name] && now - lastPlay[name] < lim) return;
    lastPlay[name] = now;
    try { FX[name](); } catch (e) { }
  }

  let ambTimer = null;
  function startAmbience() {
    if (!ensure() || ambTimer) return;
    const bed = ac.createBufferSource(); bed.buffer = noiseBuf; bed.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const g = ac.createGain(); g.gain.value = 0.03; bed.connect(lp); lp.connect(g); g.connect(ambBus); bed.start();
    ambTimer = setInterval(() => {
      if (document.hidden) return;
      for (let i = 0; i < 3; i++) if (Math.random() < 0.55) noise({ type: 'highpass', f: R(1500, 4000), dur: R(0.01, 0.04), v: R(0.02, 0.07), at: Math.random() * 0.2, out: ambBus });
      if (Math.random() < 0.02) tone({ type: 'sine', f: R(2400, 3200), f2: R(2000, 2600), dur: 0.15, v: 0.01, out: ambBus, rv: 0.8 });
    }, 220);
  }

  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 53, 57], [52, 55, 59], [57, 60, 64]];
  const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76];
  const MODES = {
    menu:   { bpm: 72,  pad: 1, bass: 0.6, arp: 0.5, drums: 0,   perc: 0 },
    calm:   { bpm: 84,  pad: 1, bass: 0.8, arp: 0.7, drums: 0.3, perc: 0.2 },
    battle: { bpm: 112, pad: 0.7, bass: 1, arp: 0.9, drums: 1, perc: 0.8 },
    boss:   { bpm: 132, pad: 0.6, bass: 1.2, arp: 1, drums: 1.2, perc: 1, dark: true },
  };
  let mode = null, step = 0, nextT = 0, timer = null, layers = {};
  function music(m) {
    if (!ensure()) return;
    if (m === mode) return;
    mode = m;
    if (!m) { if (timer) { clearInterval(timer); timer = null; } return; }
    if (!timer) {
      ['pad', 'bass', 'arp', 'drums', 'perc'].forEach(k => { if (!layers[k]) { layers[k] = ac.createGain(); layers[k].connect(musicBus); } });
      nextT = ac.currentTime + 0.1; step = 0;
      timer = setInterval(schedule, 50);
    }
    const M = MODES[m], t = ac.currentTime;
    for (const k of ['pad', 'bass', 'arp', 'drums', 'perc']) layers[k].gain.setTargetAtTime(M[k], t, 1.2);
  }
  function schedule() {
    if (!mode || !ac) return;
    const M = MODES[mode], s16 = 60 / M.bpm / 4;
    while (nextT < ac.currentTime + 0.25) {
      playStep(step, nextT, s16, M);
      nextT += s16; step++;
    }
  }
  function playStep(i, t, s16, M) {
    const bar = Math.floor(i / 16) % PROG.length, chord = PROG[bar], pos = i % 16, at = t - ac.currentTime;
    const darkShift = M.dark ? -12 : 0;
    if (pos === 0) chord.forEach((n, k) => {
      tone({ type: 'sawtooth', f: NOTE(n + darkShift), dur: s16 * 16 * 1.05, v: 0.022, a: 0.6, at, lp: M.dark ? 700 : 1100, detune: k * 7 - 7, out: layers.pad, rv: 0.5 });
      tone({ type: 'sawtooth', f: NOTE(n + darkShift), dur: s16 * 16 * 1.05, v: 0.018, a: 0.6, at, lp: 900, detune: 12, out: layers.pad });
    });
    if (pos % 4 === 0 && (M.bass > 0.7 || pos % 8 === 0)) tone({ type: 'triangle', f: NOTE(chord[0] - 24), dur: s16 * (M.bpm > 100 ? 3.5 : 7), v: 0.16, a: 0.01, at, out: layers.bass });
    if (M.dark && pos % 2 === 1 && Math.random() < 0.5) tone({ type: 'sawtooth', f: NOTE(chord[0] - 24), dur: s16 * 0.9, v: 0.05, at, lp: 400, out: layers.bass });
    if (pos % 2 === 0 && Math.random() < (M.bpm > 100 ? 0.8 : 0.45)) {
      const n = Math.random() < 0.6 ? chord[(pos / 2) % 3] + 12 : SCALE[Math.floor(Math.random() * SCALE.length)];
      tone({ type: 'triangle', f: NOTE(n + (M.dark ? 0 : 0)), dur: s16 * 2.5, v: 0.045, at, out: layers.arp, rv: 0.4 });
    }
    if (M.drums > 0) {
      if (pos === 0 || pos === 8 || (M.bpm > 120 && (pos === 6 || pos === 14))) { tone({ type: 'sine', f: 120, f2: 40, dur: 0.25, v: 0.35, at, out: layers.drums }); }
      if (pos === 4 || pos === 12) noise({ type: 'bandpass', f: 1800, q: 0.8, dur: 0.16, v: 0.12, at, out: layers.drums, rv: 0.2 });
    }
    if (M.perc > 0 && pos % 2 === 0) noise({ type: 'highpass', f: 7000, dur: pos % 4 === 2 ? 0.06 : 0.03, v: pos % 4 === 2 ? 0.035 : 0.02, at, out: layers.perc });
    if (M.dark && pos === 15 && bar % 2 === 1) [0, 1, 2].forEach(k => tone({ type: 'sine', f: 180 - k * 30, f2: 60, dur: 0.15, v: 0.2, at: at + k * s16 / 3, out: layers.drums }));
  }

  let rainGain = null;
  function weather(type) {
    if (!ensure()) return;
    if (!rainGain) {
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
      rainGain = ac.createGain(); rainGain.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(ambBus); src.start();
    }
    const v = type === 'storm' ? 0.16 : type === 'rain' ? 0.1 : 0;
    rainGain.gain.setTargetAtTime(v, ac.currentTime, 1.5);
  }

  function unlockOnGesture(cb) {
    const go = () => { ensure(); cb && cb(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
    addEventListener('pointerdown', go); addEventListener('keydown', go);
  }
  return { play, music, weather, setVolume, startAmbience, unlockOnGesture, ensure, get ready() { return !!ac && ac.state === 'running'; } };
})();
