// src/Pages/Arcade/games/creature-farm/yard/yard.js
//
// The Sparring Yard: a ring above the hatcheries. Rival trainers drop by every
// 15–25 minutes to fight your Yard team (4 creatures), right there on the farm,
// in real time. A minute before, the rival walks in and your team heads over.
// You can just watch (it plays on auto), or step up and fight it yourself
// (the Skirmish screen, where you pick the moves). Beat a rival and the next,
// tougher one starts visiting; beat all ten and they come back as Champions.
// Lose twice in a row to the same rival and they start to go easy on you; lose 3
// in a row and an easier rival (one at your team's Fight level) comes for a rematch
// instead, until you win one. So you can't get stuck losing forever.
//
// Everything here is pure and seeded: a fight is decided when it starts (from a
// snapshot of your team), and every device replays the same moves from the seed.
// The farm's tick starts and finishes fights (farmWorld.js); drawing is in drawYard.js.
import { newDuel, duelRound, MAX_ROUNDS } from "../story/storySim";
import { addSkillXp } from "../ranch";
import { townBonus } from "../shop";
import { SPECIES } from "../species";
import { hasPerk } from "../farmer";

export const YARD_TEAM = 4;
export const VISIT_GAP_MIN = 15, VISIT_GAP_MAX = 25;   // minutes between visits
export const WARN_SECS = 60;                           // the rival shows up this long before the fight
export const CALL_SECS = 12;                           // ring the bell: the rival comes this soon
export const ENERGY_COST = 10;                         // per creature, per fight (they keep their jobs, so it stays small)
export const READY_ENERGY = 35;
export const SESSION_SECS = 15 * 60;                   // Fight practice: a win (half for a loss)
export const MANUAL_MAX_MS = 30 * 60 * 1000;           // a fight-it-yourself that never finished (closed tab)
export const RESULT_SECS = 14;                         // how long the result shows at the ring
// how a fight plays out on the farm (ms)
export const INTRO_MS = 2500, ACT_MS = 850, COMBO_MS = 450, BURN_MS = 500, ROUND_GAP_MS = 700, OUTRO_MS = 1500;

// The ladder: beat one and the next starts visiting. pow: extra (or less) health and
// attack, tuned so a random team at the rival's Fight level wins about 75% against
// Pip, down to about 45% against Juniper (balance sim in the tests).
export const RIVALS = [
  { key: "pip",     name: "Pip",        title: "the Pebble Kid",   color: "#c9a26b", pow: 0.9, lvl: 1,  team: ["pebblet", "pebblet", "mossling", "puddlet"],     hues: [0, 20, 0, 0],      hi: "Let's go, rock squad!", lose: "Aw, rocks." },
  { key: "maeve",   name: "Mossy Maeve", title: "the Gardener",    color: "#6fbf5a", pow: 1.15, lvl: 2,  team: ["mossling", "mossling", "puddlet", "fluffwing"],  hues: [0, 30, 0, 0],      hi: "My garden grows teeth!", lose: "Back to weeding." },
  { key: "cinders", name: "Captain Cinders", title: "",            color: "#e0683a", pow: 0.75, lvl: 3,  team: ["emberpup", "emberpup", "pebblet", "glowmoth"],   hues: [0, 15, 0, 0],      hi: "Things are heating up!", lose: "Fizzled out..." },
  { key: "splash",  name: "The Splash Twins", title: "",           color: "#4ab0e6", pow: 1.0, lvl: 4,  team: ["puddlet", "puddlet", "zapling", "snowpuff"],     hues: [0, 200, 0, 0],     hi: "Double trouble, double bubble!", lose: "We're soaked." },
  { key: "gale",    name: "Gale",       title: "the Kite Flyer",   color: "#a8d8f0", pow: 1.2, lvl: 5,  team: ["fluffwing", "fluffwing", "glowmoth", "mossling"], hues: [0, 40, 0, 0],      hi: "Hold onto your hats!", lose: "Blown away." },
  { key: "volt",    name: "Professor Volt", title: "",             color: "#f2d640", pow: 1.0, lvl: 6,  team: ["zapling", "zapling", "puddlet", "pebblet"],      hues: [0, 25, 0, 0],      hi: "A shocking experiment!", lose: "Back to the lab." },
  { key: "frost",   name: "Frostbeard", title: "",                 color: "#bfe6ff", pow: 0.8, lvl: 7,  team: ["snowpuff", "snowpuff", "pebblet", "glowmoth"],   hues: [0, 180, 0, 0],     hi: "Brrr-ing it on!", lose: "I'm frozen stiff." },
  { key: "ruby",    name: "Ruby",       title: "the Night Owl",    color: "#c36ad6", pow: 1.25, lvl: 8,  team: ["glowmoth", "glowmoth", "emberpup", "fluffwing"], hues: [0, 290, 0, 0],     hi: "Lights out!", lose: "The sun's up. You win." },
  { key: "brick",   name: "Big Brick",  title: "",                 color: "#9c6b52", pow: 0.8, lvl: 9,  team: ["pebblet", "emberpup", "zapling", "snowpuff"],    hues: [10, 0, 0, 0],      hi: "Nobody gets past my team.", lose: "...somebody got past my team." },
  { key: "juniper", name: "Champion Juniper", title: "",           color: "#ffd65a", pow: 1.1, lvl: 10, team: ["mossling", "emberpup", "puddlet", "zapling"],    hues: [0, 0, 0, 0],       hi: "Show me everything you've got!", lose: "You're the champion now." },
];

// ── state ──
export const yardOf = (w) => w.yard || { team: [], rank: 0, champ: 0, streak: 0, fights: 0, wins: 0, losses: 0, nextAt: 0, pvp: {} };
export const yardBuilt = (w) => !!w.buildings?.yard;

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0 || 1; };
const gapMs = (n) => (VISIT_GAP_MIN + (hash(`yardgap${n}`) % 1000) / 1000 * (VISIT_GAP_MAX - VISIT_GAP_MIN)) * 60000;

// Who comes next. After the ladder: Champion rematches, round and round, a bit tougher each time.
export const REMATCH_AFTER = 3;
export function rivalFor(w) {
  const Y = yardOf(w);
  const target = Math.min(Y.rank || 0, RIVALS.length);           // the rival you're trying to beat (RIVALS.length: the Champions)
  if ((Y.streak || 0) >= REMATCH_AFTER && target > 0) {           // lost 3 in a row: a rematch with someone at your team's level
    const team = teamOf(w), avg = team.length ? team.reduce((n, c) => n + (c.skills?.fight || 1), 0) / team.length : 1;
    let i = 0;
    for (let k = 0; k < target; k++) if (RIVALS[k].lvl <= Math.floor(avg)) i = k;
    const R = RIVALS[i];
    return { ...R, idx: i, champ: false, rematch: true, power: R.pow || 1 };
  }
  if ((Y.rank || 0) < RIVALS.length) { const R = RIVALS[Y.rank || 0]; return { ...R, idx: Y.rank || 0, champ: false, power: R.pow || 1 }; }
  const n = Y.champ || 0, R = RIVALS[n % RIVALS.length];
  return { ...R, idx: n % RIVALS.length, champ: true, lvl: 10, power: Math.round((R.pow || 1) * (1.1 + 0.05 * n) * 100) / 100, round: n + 1 };
}
export const rivalName = (rv) => `${rv.champ && !rv.name.startsWith("Champion") ? "Champion " : ""}${rv.name}${rv.title ? ` ${rv.title}` : ""}${rv.rematch ? " (rematch)" : ""}`;
export const shortName = (rv) => rv.name;
// the rival's creatures (not on your farm: made up from the ladder, the same every time)
export function rivalTeam(rv) {
  return rv.team.map((sp, i) => ({
    id: `rv-${rv.key}-${i}`, name: SPECIES[sp]?.name || sp, species: sp,
    skills: { fight: rv.lvl }, traits: { hue: rv.hues?.[i] || 0 },
  }));
}
// what it pays (on a win)
export const purseOf = (rv) => Math.round((rv.champ ? 800 + 100 * ((rv.round || 1) - 1) : [40, 60, 90, 130, 180, 240, 320, 420, 560, 750][rv.idx] || 100) * (rv.rematch ? 0.5 : 1));   // a rematch pays half
export const medalsOf = (rv) => (rv.rematch ? 0 : rv.champ ? 1 : 2 + Math.floor(rv.idx / 2));     // first win over each rival (Champions: every win)
// lost twice in a row: the rival goes easy (your team gets extra health and attack)
export const goEasyOf = (w) => { const s = yardOf(w).streak || 0; return s >= 2 ? Math.min(1.6, Math.round((1 + 0.15 * (s - 1)) * 100) / 100) : 1; };
export function boostFor(w, rv) {
  const easy = goEasyOf(w), p = rv.power || 1;
  const k = Math.round((easy / p) * 100) / 100;
  if (Math.abs(k - 1) < 0.02) return null;
  return k > 1 ? { A: k } : { B: Math.round((p / easy) * 100) / 100 };
}

// Your Yard team, as creatures (missing ones dropped)
export const teamOf = (w) => (yardOf(w).team || []).map(id => w.creatures?.[id]).filter(Boolean);
// Why the Yard team can't fight right now ("" = ready)
export function whyNot(w) {
  if (!yardBuilt(w)) return "build the Sparring Yard first";
  const ids = yardOf(w).team || [];
  if (ids.length < YARD_TEAM) return `pick ${YARD_TEAM} creatures for the Yard team`;
  for (const id of ids) {
    const c = w.creatures?.[id];
    if (!c) return w.sanctuary?.[id] ? "someone on the team is at the Sanctuary" : "someone on the team is gone";
    if (c.away) return `${c.name} is away`;
    if (c.grow != null) return `${c.name} is still a baby`;
    if (c.hurt > 0) return `${c.name} is hurt`;
  }
  for (const id of ids) { const c = w.creatures[id]; if ((c.energy ?? 100) < READY_ENERGY) return `${c.name} is too tired (resting)`; }
  return "";
}
export const okForTeam = (c) => c && !c.away && c.grow == null;

// ── fights ──
// snapshot of a creature (so the replay never changes, even if it levels up mid-fight)
// (with its friends and the owner's Battle Cry perk, so the bonuses replay the same)
const snap = (c, w) => ({ id: c.id, name: c.name, species: c.species, genes: c.genes, skills: { fight: c.skills?.fight || 1 }, traits: c.traits || {}, loadout: c.loadout,
  friends: c.friends || {}, bc: hasPerk(w, c.owner, "battlecry") });

// Play a whole fight from its seed and cut it into steps for the farm to show.
// Returns { units, steps, dur, aWins, rounds }. Cached (every frame asks).
const TL = new Map();
export function timeline(f) {
  const key = `${f.seed}|${f.at}`;
  const hit = TL.get(key);
  if (hit) return hit;
  const rv = { ...RIVALS[f.rival], lvl: f.lvl };
  const d = newDuel(f.team, rivalTeam(rv), f.seed, { boost: f.boost || null });
  const units = [...d.A, ...d.B].map(u => ({ id: u.id, cid: u.cid, side: d.A.includes(u) ? "A" : "B", i: (d.A.includes(u) ? d.A : d.B).indexOf(u), name: u.name, species: u.species, traits: u.traits, maxHp: u.maxHp }));
  const hp = Object.fromEntries([...d.A, ...d.B].map(u => [u.id, u.maxHp])), down = {};
  const steps = [];
  let t = INTRO_MS, n = 0;
  const push = (ev, ms, round) => {
    for (const e of ev) {
      if (e.hp != null) hp[e.id] = e.hp;
      if (e.k === "down") { down[e.id] = true; hp[e.id] = 0; }
      if (e.k === "revive") down[e.id] = false;
    }
    const act = ev.find(e => e.k === "act");
    steps.push({ t0: t, t1: t + ms, round, act: act || null, ev, hp: { ...hp }, down: { ...down } });
    t += ms;
  };
  while (d.phase === "plan" && n++ < MAX_ROUNDS + 2) {
    const round = d.round;
    duelRound(d);
    let cur = [];
    const flush = () => {
      if (!cur.length) return;
      const act = cur.find(e => e.k === "act");
      const ms = act ? ACT_MS + cur.filter(e => e.k === "combo").length * COMBO_MS : BURN_MS;
      push(cur, ms, round); cur = [];
    };
    for (const e of d.events) { if (e.k === "act") flush(); cur.push(e); }
    flush();
    t += ROUND_GAP_MS;
  }
  const out = { units, steps, dur: t + OUTRO_MS, aWins: !!d.result?.aWins, rounds: d.result?.rounds || d.round };
  if (TL.size > 40) TL.delete(TL.keys().next().value);
  TL.set(key, out);
  return out;
}

function newFight(w, at) {
  const Y = yardOf(w), rv = rivalFor(w);
  const f = { at, seed: hash(`yard:${at}:${Y.fights || 0}`), rival: rv.idx, champ: rv.champ, rematch: !!rv.rematch, lvl: rv.lvl, team: teamOf(w).map(c => snap(c, w)), boost: boostFor(w, rv) };
  const tl = timeline(f);
  return { ...f, dur: tl.dur, aWins: tl.aWins, rounds: tl.rounds };
}

// Pay out a fight (auto or fought yourself). cids: your creatures that fought.
// Returns { w, lines } — lines go to the farm log.
export function settle(w, { won, cids, rv, tMs, manual = false }) {
  const Y = yardOf(w);
  const creatures = { ...w.creatures }, lines = [];
  const arena = 1 + townBonus(w, "arena");
  for (const id of cids) {
    if (!creatures[id]) continue;
    const c = { ...creatures[id] };
    lines.push(...addSkillXp(c, "fight", Math.round(SESSION_SECS * (won ? 1 : 0.5) * arena)));
    c.energy = Math.max(0, (c.energy ?? 100) - ENERGY_COST);
    creatures[id] = c;
  }
  const firstWin = won && !rv.champ && !rv.rematch && (Y.rank || 0) === rv.idx;
  const coins = won ? purseOf(rv) : 0, medals = won && (firstWin || rv.champ) ? medalsOf(rv) : 0;
  const nY = {
    ...Y, fight: null, manual: null, fights: (Y.fights || 0) + 1, wins: (Y.wins || 0) + (won ? 1 : 0), losses: (Y.losses || 0) + (won ? 0 : 1),
    streak: won ? 0 : (Y.streak || 0) + 1,
    rank: firstWin ? (Y.rank || 0) + 1 : (Y.rank || 0),
    champ: won && rv.champ && !rv.rematch ? (Y.champ || 0) + 1 : (Y.champ || 0),
    nextAt: tMs + gapMs((Y.fights || 0) + 1),
    last: { t: tMs, won, rival: rv.idx, champ: !!rv.champ, rematch: !!rv.rematch, coins, medals, rankUp: firstWin, manual },
  };
  if (firstWin && nY.rank >= RIVALS.length) nY.champ = 0;
  const name = rivalName(rv);
  lines.unshift(won ? `Sparring Yard: beat ${name}! +${coins} coins${medals ? `, +${medals} Medals` : ""}${firstWin && nY.rank < RIVALS.length ? `. Next up: ${rivalName(RIVALS[nY.rank])}` : firstWin ? ". That was the last one: you're the Champion! The rivals will be back, tougher" : ""}`
    : `Sparring Yard: ${name} won this time${(nY.streak || 0) >= REMATCH_AFTER && !rv.rematch ? ". Next time an easier rival comes for a rematch" : (nY.streak || 0) >= 2 ? " (they'll go easy on you next time)" : ""}`);
  const out = { ...w, creatures, coins: Math.round(((w.coins || 0) + coins) * 100) / 100, yard: nY };
  if (medals) out.medals = (w.medals || 0) + medals;
  return { w: out, lines };
}

// Called from the farm's tick. Starts a visit when it's due, finishes one that's over.
// Returns { w, lines }.
export function tickYard(w, tMs) {
  if (!yardBuilt(w)) return { w, lines: [] };
  let Y = yardOf(w);
  if (Y.manual) {                                                       // someone's fighting it themselves
    if (tMs - Y.manual.at > MANUAL_MAX_MS) return { w: { ...w, yard: { ...Y, manual: null, nextAt: tMs + 2 * 60000 } }, lines: [] };
    return { w, lines: [] };
  }
  if (Y.fight) {
    if (tMs < Y.fight.at + Y.fight.dur) return { w, lines: [] };
    const f = Y.fight, rv = { ...RIVALS[f.rival], idx: f.rival, champ: f.champ, rematch: !!f.rematch, lvl: f.lvl, power: 1, round: (Y.champ || 0) + 1 };
    return settle(w, { won: f.aWins, cids: f.team.map(c => c.id), rv, tMs });
  }
  if (Y.paused) return { w, lines: [] };
  // not scheduled, scheduled impossibly far ahead (a clock jump), or missed while nobody was here: schedule it
  if (!Y.nextAt || Y.nextAt - tMs > 2 * VISIT_GAP_MAX * 60000 || tMs - Y.nextAt > 5 * 60000) {
    return { w: { ...w, yard: { ...Y, nextAt: tMs + (Y.nextAt ? gapMs(Y.fights || 0) : 3 * 60000) } }, lines: [] };
  }
  if (tMs < Y.nextAt) return { w, lines: [] };
  if (whyNot(w)) { Y = { ...Y, nextAt: tMs + 3 * 60000 }; return { w: { ...w, yard: Y }, lines: [] }; }   // team not ready: they'll try again soon
  return { w: { ...w, yard: { ...Y, fight: newFight(w, Y.nextAt) } }, lines: [] };
}

// What's happening at the Yard right now (for the farm, the menus and the Overview).
//   idle      nothing soon (in: ms until the next visit, or null if paused / not ready)
//   coming    the rival is here, the fight starts in `in` ms
//   fight     a fight is on (since: ms into it)
//   manual    someone is fighting it themselves (by)
//   result    just finished (last)
export function yardNow(w, tMs) {
  if (!yardBuilt(w)) return { phase: "none" };
  const Y = yardOf(w), rv = rivalFor(w);
  if (Y.manual) return { phase: "manual", by: Y.manual.by, rv: { ...RIVALS[Y.manual.rival], idx: Y.manual.rival, rematch: !!Y.manual.rematch } };
  if (Y.fight) {
    const f = Y.fight;
    return { phase: "fight", fight: f, since: tMs - f.at, rv: { ...RIVALS[f.rival], idx: f.rival, champ: f.champ, rematch: !!f.rematch, lvl: f.lvl } };
  }
  if (Y.last && tMs - Y.last.t < RESULT_SECS * 1000) return { phase: "result", last: Y.last, rv: { ...RIVALS[Y.last.rival], idx: Y.last.rival, champ: Y.last.champ, rematch: !!Y.last.rematch } };
  const why = whyNot(w);
  if (Y.paused) return { phase: "idle", in: null, why: "visits are paused", rv };
  if (why) return { phase: "idle", in: null, why, rv };
  const left = (Y.nextAt || 0) - tMs;
  if (Y.nextAt && left <= WARN_SECS * 1000) return { phase: "coming", in: Math.max(0, left), rv };
  return { phase: "idle", in: Y.nextAt ? Math.max(0, left) : null, why: "", rv };
}
export const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `0:${String(s).padStart(2, "0")}`; };
export const minsText = (ms) => { const m = Math.ceil(ms / 60000); return m <= 1 ? "a minute" : `${m} min`; };

// The best 4 for the Yard team (highest Fight first; ties: most energy)
export function bestTeam(w, ids = null) {
  return Object.values(w.creatures || {}).filter(c => okForTeam(c) && (!ids || ids.includes(c.id)))
    .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1) || (b.energy ?? 100) - (a.energy ?? 100) || (a.id < b.id ? -1 : 1))
    .slice(0, YARD_TEAM).map(c => c.id);
}