// src/Pages/Arcade/games/creature-farm/expeditions/expeditionSim.js
//
// Expeditions: send a team of up to 3 creatures to a zone for real time
// (20 minutes, an hour, or overnight). What they bring back is decided the
// moment they leave (like eggs), so it's fair and works with the farm closed.
//
//   Team makeup matters: each zone wants two skills and likes two types,
//   buddies on the same team do better, golden creatures help.
//   Risk: Safe / Normal / Deep. Deeper = more loot and better eggs, but they
//   come back tired, and some come back hurt (rest in the pen; Groomers help).
//   Rewards: skill practice, goods, coins (Old Ruins), rare eggs, and a
//   material per zone that teaches Gauntlet moves (materials can't be sold).
//
// Pure functions, no React. The reducer (farmWorld.js) calls planExpedition on
// "exp_go" and applies the plan when the time is up (tick).

import { typeCounts } from "../eggs";

export const EXP_MAX = 3;                 // teams out at once (whole farm)
export const TEAM_MAX = 3;

export const MATS = {
  leaf:  { name: "Sweetleaf",   color: "#7fdc5a", zone: "woods" },
  shard: { name: "Glow shards", color: "#7ff0e0", zone: "caves" },
  gel:   { name: "Goop gel",    color: "#b88aff", zone: "marsh" },
  cog:   { name: "Old cogs",    color: "#d9a35a", zone: "ruins" },
};
export const MAT_KEYS = Object.keys(MATS);

export const ZONES = {
  woods: {
    name: "Berry Woods", color: "#5fb85a", skills: ["forage", "farm"], types: ["mossling", "fluffwing"], mat: "leaf",
    loot: { berry: 5, carrot: 3, moss: 2, fluff: 2 },
    desc: "Bushes, burrows and berries. The easy one.",
    lines: [
      "{a} found a berry bush taller than the barn.", "{a} got lost for an hour and came back with more carrots than it left with.",
      "{a} and {b} raced a rabbit. The rabbit won.", "{a} took a nap in a pile of leaves. Nobody could find it.",
      "{a} made friends with an owl. The owl was not impressed.",
    ],
  },
  caves: {
    name: "Crystal Caves", color: "#5fb7d8", skills: ["haul", "fight"], types: ["pebblet", "zapling"], mat: "shard",
    loot: { pebble: 4, spark: 2, glow: 1, crystal: 0.5 },
    desc: "Dark, echoey and full of shiny things. Strong carriers bring more back.",
    lines: [
      "{a} yelled \"hello\" and the cave yelled it back. {a} yelled for an hour.", "{a} found a crystal that hums when you hold it.",
      "{a} and {b} got stuck in a narrow tunnel and had to wiggle out.", "{a} lit the way with sparks. Very proud of itself.",
      "{a} carried a rock home. It's a very good rock.",
    ],
  },
  marsh: {
    name: "Goop Marsh", color: "#8a7fd0", skills: ["care", "fight"], types: ["puddlet", "mossling"], mat: "gel",
    loot: { bubble: 4, moss: 2, berry: 2 },
    desc: "Squelchy, smelly, goopy. Good carers keep the team going.",
    lines: [
      "{a} fell in the mud. Twice.", "{a} chased off a little goop and kept a bit of its gel.",
      "{a} and {b} found a frog choir and stayed for the whole show.", "{a} blew the biggest bubble anyone has ever seen.",
      "{a} came back smelling terrible and very happy.",
    ],
  },
  ruins: {
    name: "Old Ruins", color: "#c9934a", skills: ["craft", "haul"], types: ["emberpup", "glowmoth"], mat: "cog",
    loot: { ember: 2, glow: 2, pebble: 2 }, coins: 2,
    desc: "Crumbly old walls with old coins between the stones. Clever hands find more.",
    lines: [
      "{a} found an old coin with a creature on it that nobody's ever seen.", "{a} fixed a rusty gate. Then broke it again.",
      "{a} and {b} found a room full of old cogs and played with them all afternoon.", "{a} read the old writing on the wall. (It can't read.)",
      "{a} lit up a dark tunnel and found a secret stash.",
    ],
  },
};
export const ZONE_KEYS = Object.keys(ZONES);

export const DURATIONS = {
  short: { name: "20 minutes", short: "20 min", secs: 20 * 60, egg: 0.05 },
  hour:  { name: "1 hour",     short: "1 hour", secs: 60 * 60, egg: 0.14 },
  night: { name: "Overnight",  short: "8 hours", secs: 8 * 60 * 60, egg: 0.28 },
};
export const DUR_KEYS = Object.keys(DURATIONS);

export const RISKS = {
  safe:   { name: "Safe",   loot: 1,   hurt: 0,    hurtSecs: 0,       energy: 20, egg: 1,   eggs: [["uncommon", 0.7], ["rare", 0.3]],
            desc: "Stay on the path. Nobody gets hurt." },
  normal: { name: "Normal", loot: 1.6, hurt: 0.2,  hurtSecs: 30 * 60, energy: 45, egg: 1.6, eggs: [["uncommon", 0.3], ["rare", 0.6], ["epic", 0.1]],
            desc: "More loot. Someone might come back with a scrape." },
  deep:   { name: "Deep",   loot: 2.5, hurt: 0.5,  hurtSecs: 75 * 60, energy: 90, egg: 2.5, eggs: [["rare", 0.55], ["epic", 0.37], ["legendary", 0.08]],
            desc: "Way more loot and the best eggs. They'll come back worn out, and some hurt." },
};
export const RISK_KEYS = Object.keys(RISKS);

// Gauntlet moves you can teach a creature with materials (one extra move each; teaching again replaces it).
export const TEACH = {
  snare:  { mat: "leaf",  n: 15 },
  gust:   { mat: "leaf",  n: 15 },
  bash:   { mat: "shard", n: 15 },
  zap:    { mat: "shard", n: 15 },
  splash: { mat: "gel",   n: 15 },
  dazzle: { mat: "cog",   n: 15 },
  dash:   { mat: "cog",   n: 15 },
};
export const BALM = { mat: "gel", n: 5 };   // Goop balm: heals a hurt creature right away

// ── How good is this team for this zone? ──────────────────────────────────────
// One creature: main skill + half the second skill, +2 if its type is one the
// zone likes (+1 if it only carries some of those genes), +1 if golden.
export function memberScore(zone, c) {
  const Z = ZONES[zone];
  const sk = c.skills || {};
  let s = (sk[Z.skills[0]] || 1) + 0.5 * (sk[Z.skills[1]] || 1);
  if (Z.types.includes(c.species)) s += 2;
  else if (typeCounts(c).some(t => Z.types.includes(t.type))) s += 1;
  if (c.traits?.rare) s += 1;
  return s;
}
export const buddiesOn = (cs) => cs.filter(c => c.buddy && cs.some(o => o.id === c.buddy));
// Team power: 1.0 = three plain creatures with skill 3. Buddy pairs +15%. A short team is weaker.
export function teamPower(zone, cs) {
  if (!cs.length) return 0;
  const sum = cs.reduce((n, c) => n + memberScore(zone, c), 0);
  const bud = buddiesOn(cs).length >= 2 ? 1.15 : 1;
  return Math.round((sum / (TEAM_MAX * 4.5)) * bud * 100) / 100;
}
export const powerStars = (p) => (p < 0.75 ? 1 : p < 1.05 ? 2 : p < 1.4 ? 3 : p < 1.85 ? 4 : 5);

const baseFinds = (secs) => 8 * Math.pow(secs / 3600, 0.8);   // 20 min ≈ 3, 1 h = 8, 8 h ≈ 42
const hurtChance = (risk, c, power) => {
  const R = RISKS[risk];
  if (!R.hurt) return 0;
  const k = 1.25 - 0.08 * (c.skills?.fight || 1) - 0.15 * (power - 1);
  return R.hurt * Math.max(0.25, Math.min(1, k));
};

// What the player sees before sending: roughly what to expect.
export function preview(zone, dur, risk, cs) {
  const p = teamPower(zone, cs), R = RISKS[risk], D = DURATIONS[dur];
  const finds = baseFinds(D.secs) * R.loot * p;
  return {
    power: p, stars: powerStars(p),
    finds: [Math.max(1, Math.round(finds * 0.85)), Math.max(1, Math.round(finds * 1.15))],
    mats: [Math.max(1, Math.round(finds * 0.4)), Math.max(1, Math.round(finds * 0.6))],
    egg: Math.min(1, D.egg * R.egg * Math.min(1.5, p)),
    hurt: cs.map(c => ({ id: c.id, chance: hurtChance(risk, c, p) })),
    secs: D.secs,
  };
}

function weighted(rng, table) {
  const total = Object.values(table).reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (const [k, n] of Object.entries(table)) { r -= n; if (r <= 0) return k; }
  return Object.keys(table)[0];
}

// Decide everything now. cs: the team (creature objects). rng: seeded.
export function planExpedition(zone, dur, risk, cs, rng) {
  const Z = ZONES[zone], D = DURATIONS[dur], R = RISKS[risk];
  const p = teamPower(zone, cs);
  const finds = Math.max(1, Math.round(baseFinds(D.secs) * R.loot * p * (0.85 + rng() * 0.3)));
  const loot = {};
  for (let i = 0; i < finds; i++) { const k = weighted(rng, Z.loot); loot[k] = (loot[k] || 0) + 1; }
  const mats = Math.max(1, Math.round(finds * (0.4 + rng() * 0.2)));
  const coins = Z.coins ? Math.round(finds * Z.coins * (0.8 + rng() * 0.4)) : 0;
  let egg = null;
  if (rng() < Math.min(1, D.egg * R.egg * Math.min(1.5, p))) {
    let r = rng();
    egg = R.eggs[R.eggs.length - 1][0];
    for (const [k, n] of R.eggs) { r -= n; if (r <= 0) { egg = k; break; } }
  }
  const hurt = {};
  for (const c of cs) if (rng() < hurtChance(risk, c, p)) hurt[c.id] = Math.round(R.hurtSecs * (0.7 + rng() * 0.6));
  // the postcard line
  const names = cs.map(c => c.name);
  const bud = buddiesOn(cs);
  let line = Z.lines[Math.floor(rng() * Z.lines.length) % Z.lines.length];
  const a = names[Math.floor(rng() * names.length) % names.length] || "Someone";
  const b = names.find(n => n !== a) || "a new friend";
  line = line.replaceAll("{a}", a).replaceAll("{b}", b);
  if (bud.length >= 2 && rng() < 0.6) line += ` ${bud[0].name} and ${bud[1].name} stuck together the whole way.`;
  return { loot, mats, coins, egg, hurt, line, power: p, seed: Math.floor(rng() * 1e9) };
}

// Skill practice each creature gets (seconds of "work").
export function xpFor(dur, risk) {
  const s = DURATIONS[dur].secs * (risk === "deep" ? 1.3 : risk === "normal" ? 1.1 : 1);
  return { main: Math.round(s * 0.5), second: Math.round(s * 0.25) };
}