// Chasing Utopia: every sound in the game.
// There aren't any sound files. Each one is built right here, out of simple waves and noise.
//
// SOUNDS says what each sound is made of. play("chop") plays one, and setPlace() changes what's in the background.

const KEY = "chasing-utopia-sound";
let on = true;
try {
  on = localStorage.getItem(KEY) !== "off";
} catch {
  // the browser won't remember it, and that's fine
}
let ctx = null,
  master = null,
  back = null; // what's always playing in the background

// One second of noise, used by everything that hisses, crunches or splashes
const hiss = new WeakMap();
function noiseOf(c) {
  if (hiss.has(c)) return hiss.get(c);
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  hiss.set(c, b);
  return b;
}
// How loud something is over time: up quickly, then fading out
function shape(c, t, dur, gain, attack) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}
// A note. f: how high, to: where it slides to, wob: [how fast, how much] it wobbles, low: cuts off the buzz above this
function tone(c, out, t, { f, to, dur = 0.12, type = "triangle", gain = 0.2, attack = 0.005, wob, low }) {
  const o = c.createOscillator(),
    g = shape(c, t, dur, gain, attack);
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.9);
  if (wob) {
    const l = c.createOscillator(),
      d = c.createGain();
    l.frequency.value = wob[0];
    d.gain.value = wob[1];
    l.connect(d).connect(o.frequency);
    l.start(t);
    l.stop(t + dur);
  }
  if (low) {
    const b = c.createBiquadFilter();
    b.type = "lowpass";
    b.frequency.value = low;
    o.connect(b).connect(g);
  } else o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
// A puff of noise. f: what it's centered on, q: how narrow it is
function puff(c, out, t, { f, to, dur = 0.08, gain = 0.2, q = 1, type = "bandpass", attack = 0.003 }) {
  const n = c.createBufferSource(),
    b = c.createBiquadFilter(),
    g = shape(c, t, dur, gain, attack);
  n.buffer = noiseOf(c);
  n.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  n.connect(b).connect(g).connect(out);
  n.start(t, Math.random() * 0.8);
  n.stop(t + dur + 0.02);
}
// One howl: up, hold it, and slowly down again
function howl(c, out, t, f, dur, gain) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + dur * 0.2);
  g.gain.setValueAtTime(gain, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  for (const [type, k, vol] of [
    ["sine", 1, 1],
    ["triangle", 2, 0.16],
    ["sine", 3, 0.06],
  ]) {
    const o = c.createOscillator(),
      v = c.createGain(),
      l = c.createOscillator(),
      d = c.createGain();
    o.type = type;
    v.gain.value = vol;
    o.frequency.setValueAtTime(f * 0.62 * k, t);
    o.frequency.exponentialRampToValueAtTime(f * k, t + dur * 0.25);
    o.frequency.setValueAtTime(f * k, t + dur * 0.6);
    o.frequency.exponentialRampToValueAtTime(f * 0.7 * k, t + dur);
    l.frequency.value = 5.2;
    d.gain.value = f * k * 0.012;
    l.connect(d).connect(o.frequency);
    o.connect(v).connect(g);
    for (const x of [o, l]) {
      x.start(t);
      x.stop(t + dur + 0.05);
    }
  }
}
// A growl: a low buzz that shakes
function growl(c, out, t, { f = 78, dur = 0.42, gain = 0.3 } = {}) {
  const o = c.createOscillator(),
    s = c.createOscillator(),
    d = c.createGain(),
    a = c.createGain(),
    b = c.createBiquadFilter(),
    g = shape(c, t, dur, gain, 0.05);
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  o.frequency.linearRampToValueAtTime(f * 0.82, t + dur);
  s.frequency.value = 27;
  d.gain.value = 0.45;
  a.gain.value = 0.55;
  b.type = "lowpass";
  b.frequency.value = 620;
  s.connect(d).connect(a.gain);
  o.connect(a).connect(b).connect(g).connect(out);
  for (const x of [o, s]) {
    x.start(t);
    x.stop(t + dur + 0.02);
  }
}
const bark = (c, out, t, f = 330, gain = 0.3) => {
  tone(c, out, t, { f, to: f * 0.5, dur: 0.13, type: "sawtooth", gain, low: 1300 });
  puff(c, out, t, { f: 900, dur: 0.07, gain: gain * 0.5 });
};
// Somebody mumbling: a few sounds that go up and down like words do
function mumble(c, out, t, f, n, gain = 0.45) {
  for (let i = 0; i < n; i++) {
    const at = t + i * 0.13,
      k = f * (1 + Math.sin(i * 2.3 + f) * 0.14),
      o = c.createOscillator(),
      g = shape(c, at, 0.13, gain, 0.02);
    o.type = "sawtooth";
    o.frequency.setValueAtTime(k, at);
    o.frequency.linearRampToValueAtTime(k * (i === n - 1 ? 0.86 : 1.06), at + 0.12);
    // Two bumps in the sound are what makes it a mouth
    for (const [m, vol] of [
      [[420, 640, 520, 700][i % 4], 1],
      [[1100, 1500, 900, 1250][i % 4], 0.5],
    ]) {
      const b = c.createBiquadFilter(),
        v = c.createGain();
      b.type = "bandpass";
      b.Q.value = 5;
      b.frequency.value = m;
      v.gain.value = vol;
      o.connect(b).connect(v).connect(g);
    }
    g.connect(out);
    o.start(at);
    o.stop(at + 0.15);
  }
}
const notes = (c, out, t, list, gap, more = {}) =>
  list.forEach((f, i) => tone(c, out, t + i * gap, { f, dur: 0.32, gain: 0.14, ...more }));

// ---------- The sounds ----------
export const SOUNDS = {
  // Moving around
  step: (c, o, t) => puff(c, o, t, { f: 1900 + Math.random() * 900, dur: 0.05, gain: 0.08, q: 0.7 }),
  plank: (c, o, t) => tone(c, o, t, { f: 150 + Math.random() * 30, to: 95, dur: 0.07, gain: 0.12 }),
  // Picking things up and putting them down
  rustle: (c, o, t) => puff(c, o, t, { f: 2600, to: 3600, dur: 0.11, gain: 0.14, q: 0.8 }),
  pick: (c, o, t) => {
    tone(c, o, t, { f: 520, dur: 0.07, gain: 0.13 });
    tone(c, o, t + 0.055, { f: 780, dur: 0.1, gain: 0.13 });
  },
  drop: (c, o, t) => tone(c, o, t, { f: 300, to: 150, dur: 0.12, gain: 0.18 }),
  coin: (c, o, t) => {
    tone(c, o, t, { f: 1320, dur: 0.08, gain: 0.09 });
    tone(c, o, t + 0.07, { f: 1760, dur: 0.3, gain: 0.09 });
  },
  // Working
  chop: (c, o, t) => {
    puff(c, o, t, { f: 1100, dur: 0.06, gain: 0.5 });
    tone(c, o, t, { f: 170, to: 80, dur: 0.13, gain: 0.4 });
  },
  timber: (c, o, t) => {
    puff(c, o, t, { f: 700, to: 2400, dur: 0.6, gain: 0.16, attack: 0.3 });
    tone(c, o, t + 0.6, { f: 90, to: 40, dur: 0.35, gain: 0.5 });
    puff(c, o, t + 0.6, { f: 400, dur: 0.3, gain: 0.35, q: 0.6 });
  },
  saw: (c, o, t) => {
    puff(c, o, t, { f: 1700, to: 2500, dur: 0.2, gain: 0.34, q: 2, attack: 0.06 });
    puff(c, o, t + 0.24, { f: 2500, to: 1600, dur: 0.2, gain: 0.26, q: 2, attack: 0.06 });
  },
  knock: (c, o, t) => {
    tone(c, o, t, { f: 260, to: 170, dur: 0.07, gain: 0.26 });
    puff(c, o, t, { f: 1700, dur: 0.03, gain: 0.2 });
  },
  sew: (c, o, t) => puff(c, o, t, { f: 3400, to: 4600, dur: 0.14, gain: 0.12, q: 2, attack: 0.05 }),
  sizzle: (c, o, t) => puff(c, o, t, { f: 5200, dur: 0.6, gain: 0.08, q: 0.6, attack: 0.1 }),
  cut: (c, o, t) => puff(c, o, t, { f: 900, to: 1700, dur: 0.12, gain: 0.34, q: 1.5, attack: 0.03 }),
  eat: (c, o, t) => {
    for (const i of [0, 1, 2]) puff(c, o, t + i * 0.13, { f: 1300 - i * 150, dur: 0.06, gain: 0.6 });
  },
  done: (c, o, t) => notes(c, o, t, [392, 494, 587, 784], 0.08),
  // Getting better
  up: (c, o, t) => notes(c, o, t, [587, 880], 0.09, { gain: 0.12 }),
  learn: (c, o, t) => {
    notes(c, o, t, [392, 440, 587, 659, 880], 0.12, { dur: 0.7, gain: 0.12 });
    notes(c, o, t, [784, 880, 1174, 1318, 1760], 0.12, { dur: 0.5, gain: 0.03, type: "sine" });
  },
  // Menus
  open: (c, o, t) => tone(c, o, t, { f: 420, to: 560, dur: 0.06, gain: 0.08 }),
  close: (c, o, t) => tone(c, o, t, { f: 520, to: 380, dur: 0.06, gain: 0.07 }),
  click: (c, o, t) => tone(c, o, t, { f: 640, dur: 0.035, gain: 0.07 }),
  // Hunting
  pounce: (c, o, t) => puff(c, o, t, { f: 400, to: 1900, dur: 0.16, gain: 0.45, attack: 0.05 }),
  caught: (c, o, t) => {
    tone(c, o, t, { f: 130, to: 60, dur: 0.18, gain: 0.45 });
    puff(c, o, t, { f: 800, dur: 0.12, gain: 0.25 });
  },
  // Fishing
  cast: (c, o, t) => puff(c, o, t, { f: 900, to: 3200, dur: 0.32, gain: 0.16, attack: 0.12 }),
  plop: (c, o, t) => tone(c, o, t, { f: 260, to: 620, dur: 0.11, gain: 0.2, type: "sine" }),
  bite: (c, o, t) => {
    tone(c, o, t, { f: 200, to: 700, dur: 0.14, gain: 0.35, type: "sine" });
    puff(c, o, t, { f: 1400, to: 600, dur: 0.45, gain: 0.5, q: 0.6 });
    notes(c, o, t + 0.03, [988, 1319], 0.08, { dur: 0.2, gain: 0.12 });
  },
  hook: (c, o, t) => tone(c, o, t, { f: 330, to: 495, dur: 0.12, gain: 0.18 }),
  // It ticks higher as the line gets redder
  reel: (c, o, t, { red = 0 }) => tone(c, o, t, { f: 420 + red * 620, dur: 0.03, gain: 0.09 + red * 0.05 }),
  snap: (c, o, t) => {
    puff(c, o, t, { f: 2600, dur: 0.05, gain: 0.7 });
    tone(c, o, t, { f: 900, to: 120, dur: 0.22, gain: 0.2 });
  },
  // Calling
  howl: (c, o, t) => {
    howl(c, o, t, 520, 2.3, 0.2);
    howl(c, o, t + 0.7, 350, 2.6, 0.09);
    howl(c, o, t + 1.1, 430, 2.4, 0.07);
    howl(c, o, t + 1.6, 610, 1.9, 0.045);
  },
  // Two people trying it
  people: (c, o, t) => {
    howl(c, o, t, 235, 1.7, 0.05);
    howl(c, o, t + 0.5, 300, 1.4, 0.035);
  },
  // A hollow log and a stick
  bell: (c, o, t) => {
    for (const i of [0, 1, 2]) {
      tone(c, o, t + i * 0.34, { f: 236, to: 205, dur: 0.34, gain: 0.34, type: "sine" });
      tone(c, o, t + i * 0.34, { f: 590, dur: 0.1, gain: 0.1 });
      puff(c, o, t + i * 0.34, { f: 1500, dur: 0.03, gain: 0.25 });
    }
  },
  whistle: (c, o, t) => {
    for (const [at, dur] of [
      [0, 0.18],
      [0.24, 0.6],
    ]) {
      tone(c, o, t + at, { f: 1080, to: 1210, dur, gain: 0.13, type: "sine", attack: 0.04, wob: [7, 9] });
      puff(c, o, t + at, { f: 1200, dur, gain: 0.2, q: 7, attack: 0.04 });
    }
  },
  // The day
  morning: (c, o, t) => {
    for (const [at, f] of [
      [0, 2300],
      [0.16, 2700],
      [0.3, 2500],
      [0.8, 2900],
      [0.94, 2600],
    ])
      tone(c, o, t + at, { f, to: f * 1.18, dur: 0.1, gain: 0.07, type: "sine" });
  },
  bird: (c, o, t) => {
    const f = 2100 + Math.random() * 1300,
      n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++)
      tone(c, o, t + i * 0.12, { f: f * (i % 2 ? 1.12 : 1), to: f, dur: 0.09, gain: 0.032, type: "sine" });
  },
  cricket: (c, o, t) => {
    for (let i = 0; i < 4; i++) tone(c, o, t + i * 0.055, { f: 4300, dur: 0.035, gain: 0.022, type: "sine" });
  },
  // A soft pop, low enough that it isn't a click
  crackle: (c, o, t) =>
    puff(c, o, t, { f: 500 + Math.random() * 700, dur: 0.06, gain: 0.16, q: 1.2, attack: 0.008 }),
  // The river comes over the bridge
  flood: (c, o, t) => {
    puff(c, o, t, { f: 160, to: 420, dur: 3.2, gain: 0.7, q: 0.5, attack: 1.4 });
    tone(c, o, t + 1.3, { f: 70, to: 38, dur: 1.4, gain: 0.4, type: "sine", attack: 0.3 });
  },
  sad: (c, o, t) => notes(c, o, t, [440, 392, 294], 0.3, { dur: 0.8, gain: 0.12, type: "sine" }),
  // How somebody sounds goes with how wild they are. high: a pup, or a higher voice
  wolfwild: (c, o, t, { high }) => growl(c, o, t, { f: high ? 125 : 76 }),
  wolfmiddle: (c, o, t, { high }) => {
    growl(c, o, t, { f: high ? 125 : 76, dur: 0.28, gain: 0.24 });
    mumble(c, o, t + 0.3, high ? 215 : 105, 2);
  },
  wolftame: (c, o, t, { high }) => mumble(c, o, t, high ? 225 : 112, 4),
  dog: (c, o, t) => {
    bark(c, o, t);
    bark(c, o, t + 0.2, 360);
  },
  yip: (c, o, t) => {
    bark(c, o, t, 620, 0.2);
    bark(c, o, t + 0.16, 700, 0.2);
  },
  persontame: (c, o, t, { high }) => mumble(c, o, t, high ? 205 : 125, 5),
  personmiddle: (c, o, t, { high }) => {
    mumble(c, o, t, high ? 205 : 125, 3);
    growl(c, o, t + 0.44, { f: high ? 120 : 88, dur: 0.3, gain: 0.16 });
  },
  personwild: (c, o, t, { high }) => {
    growl(c, o, t, { f: high ? 118 : 86, dur: 0.36, gain: 0.24 });
    howl(c, o, t + 0.34, high ? 420 : 300, 0.8, 0.07);
  },
};

// ---------- Playing them ----------
// Browsers only allow sound after somebody clicks or presses a key, so the game calls this when that happens
export function wakeSound() {
  if (!on) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Keeps a lot of sounds at once from getting too loud
      const soft = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(soft).connect(ctx.destination);
      background();
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null; // no sound in this browser, and the game still works
  }
}
const last = {};
// wait: don't play the same one again for this many seconds
export function play(name, { gain = 1, wait = 0.05, ...more } = {}) {
  if (!on || !ctx || ctx.state !== "running" || gain <= 0.01) return;
  const t = ctx.currentTime;
  if (t - (last[name] ?? -9) < wait) return;
  last[name] = t;
  const g = ctx.createGain();
  g.gain.value = gain;
  g.connect(master);
  SOUNDS[name](ctx, g, t + 0.005, more);
  setTimeout(() => g.disconnect(), 5000);
}
// Noise that never stops, until it's turned all the way down
function endless(f, type, q = 0.7) {
  const n = ctx.createBufferSource(),
    b = ctx.createBiquadFilter(),
    g = ctx.createGain();
  // Longer than a second, so nobody hears it repeat
  const buf = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate),
    d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = buf;
  n.loop = true;
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.value = 0;
  n.connect(b).connect(g).connect(master);
  n.start();
  return g;
}
function background() {
  back = {
    river: endless(620, "bandpass", 0.5),
    deep: endless(150, "lowpass"),
    fire: endless(280, "lowpass"),
    rain: endless(2600, "highpass", 0.3),
    wind: endless(330, "lowpass"),
  };
}
// How loud each one is right now. They change slowly, so walking away from the river sounds like walking away.
export function setPlace(levels) {
  if (!back || !ctx) return;
  for (const [k, g] of Object.entries(back))
    g.gain.setTargetAtTime(on ? levels[k] || 0 : 0, ctx.currentTime, 0.35);
}
export const soundOn = () => on;
export function toggleSound() {
  on = !on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // it'll be back on next time
  }
  if (on) {
    wakeSound();
    setTimeout(() => play("click"), 60);
  } else if (ctx) {
    setPlace({});
    ctx.suspend();
  }
}
// Nobody wants to hear the river from another tab
export function hushSound(quiet) {
  if (!ctx || !on) return;
  if (quiet) ctx.suspend();
  else ctx.resume();
}