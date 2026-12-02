// src/Pages/Arcade/games/creature-farm/squads/battleSim.js
//
// Squad Battle (prototype): your Barn on the left, a Goop Nest on the right, goop
// coming in waves. Your squads are cards: you hold 4, energy fills up over time, and you
// drag a card onto your half of the field to drop that whole squad in. They fight on their
// own with the Wilds fight engine (their picked moves, friends, hats, golden, all of it).
// A squad's card comes back into your deck once that whole squad has been knocked out,
// so you can never have the same squad out twice. Wreck the Nest to win; lose the Barn and
// it's over.
//
// The goop scale to your squads' Fight levels (like Story replays): your farm size
// decides how many squads you have to play, not how hard each fight is.
import { newTrip, makeUnit, stepTrip, spawnFoe, rand, TIERS, ARENA } from "../wilds/wildsSim";
import { friendBonus } from "../friends";
import { hasPerk } from "../farmer";
import { squadsOf } from "./squads";

export const HAND = 4;
export const ENERGY_MAX = 10, ENERGY_START = 6, ENERGY_PER_SEC = 1 / 3;
export const DROP_X = 420;                   // you can drop squads left of this line
export const BASE = { x: 70, y: 280, hp: 1600 };
export const NEST = { x: 880, y: 280, dmg: 26, range: 230, cd: 1.5 };   // the Nest spits at anything that gets close
// Wave tuning (balanced with autoPlay in the tests): goop per wave = base + grow × waves
// + perUnit × your creatures on the field (the more of you, the more goop pour out).
export const TUNE = { base: 3, grow: 0.6, perUnit: 0.8, gap: 11, gapMin: 7, nestHp: 11000, xmul: 1.05 };
export const LEVELS = {
  easy:   { name: "Easy",   mul: 0.85, coins: 70 },
  normal: { name: "Normal", mul: 1,    coins: 120 },
  hard:   { name: "Hard",   mul: 1.2,  coins: 200 },
};
export const squadCost = (sq) => Math.max(2, sq.cids.length);

// what the goop are scaled to: the average Fight of everyone in your squads
export function teamFight(world, squads) {
  const cs = squads.flatMap(s => s.cids).map(id => world.creatures?.[id]).filter(Boolean);
  return cs.length ? cs.reduce((n, c) => n + (c.skills?.fight || 1), 0) / cs.length : 1;
}
export function goopScale(f) {
  const pts = TIERS.map(T => [T.fight, T.hp, T.dmg]);
  if (f >= pts[pts.length - 1][0]) { const [x, h, d] = pts[pts.length - 1]; return { hp: h * (1 + 0.15 * (f - x)), dmg: d * (1 + 0.1 * (f - x)) }; }
  for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) {
    const [x0, h0, d0] = pts[i - 1], [x1, h1, d1] = pts[i], k = Math.max(0, (f - x0) / (x1 - x0));
    return { hp: h0 + (h1 - h0) * k, dmg: d0 + (d1 - d0) * k };
  }
  return { hp: 1, dmg: 1 };
}

export function newBattle(world, uid, level = "normal", seed = Math.floor(Math.random() * 1e9)) {
  const squads = squadsOf(world, uid).filter(s => s.cids.length);
  const st = newTrip(seed, "battle");
  const f = teamFight(world, squads);
  st.phase = "fight"; st.wait = 1.5; st.t = 0;
  st.tier = 0; st.depth = 0; st.level = LEVELS[level] ? level : "normal";
  // goop grow with your team along the same curve as the Wilds routes (Meadow Trail at
  // Fight 1 … The Wild Heart at Fight 8), so every farm gets a fair fight
  // (strong farms have supers, hats and Pure Power the Wilds curve doesn't count: +10% a level past 3)
  const g = goopScale(f), extra = Math.max(1, 1 + 0.1 * (f - 3));
  st.hpMul = g.hp * extra * LEVELS[st.level].mul * TUNE.xmul; st.dmgMul = g.dmg * extra * LEVELS[st.level].mul * TUNE.xmul;
  st.base = { id: "barn", isBase: true, side: 0, x: BASE.x, y: BASE.y, hp: BASE.hp, maxHp: BASE.hp, armor: 3, st: {} };
  const nestHp = Math.round(TUNE.nestHp * st.hpMul);
  st.enemies = [{ id: "nest", side: 1, kind: "nest", look: "nest", name: "Goop Nest", maxHp: nestHp, hp: nestHp, dmg: NEST.dmg * st.dmgMul, range: NEST.range, spd: 0, cd: NEST.cd, armor: 4, heals: 0, x: NEST.x, y: NEST.y, face: -1, atkT: 2, st: {}, flash: 0 }];
  // the creatures, frozen as they were when the battle started
  const cr = {};
  for (const s of squads) for (const id of s.cids) cr[id] = world.creatures[id];
  const order = squads.map(s => s.id);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand(st) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  st.b = {
    uid: String(uid), squads: Object.fromEntries(squads.map(s => [s.id, { id: s.id, name: s.name, cids: s.cids }])), cr,
    battlecry: hasPerk(world, uid, "battlecry"),
    hand: order.slice(0, HAND), queue: order.slice(HAND), out: {},          // out: squad id → true while it's on the field
    energy: ENERGY_START, waveT: 6, waves: 0, enraged: false, deployed: [], drops: 0, result: null,
  };
  return st;
}

// Drop a squad from your hand at (x, y). Returns true if it happened.
export function deploy(st, sqId, x, y) {
  const b = st.b;
  if (b.result || !b.hand.includes(sqId)) return false;
  const sq = b.squads[sqId], cost = squadCost(sq);
  if (b.energy < cost - 1e-9) return false;
  x = Math.max(110, Math.min(DROP_X, x)); y = Math.max(80, Math.min(ARENA.H - 40, y));
  b.energy -= cost;
  const n = sq.cids.length;
  const units = sq.cids.map((id, i) => {
    const u = makeUnit(st, b.cr[id], 0);
    // tanks up front, ranged at the back, spread up and down
    u.x = x + (u.role === "Tank" || u.role === "Guardian" ? 26 : u.range > 100 ? -26 : 0);
    u.y = y + (n > 1 ? (i - (n - 1) / 2) * 34 : 0);
    u.sq = sqId;
    return u;
  });
  // friends in the same squad fight harder (same rule as everywhere), and the Battle Cry perk
  for (const u of units) {
    const f = friendBonus(b.cr[u.cid], sq.cids.filter(id => id !== u.cid));
    if (f) { u.dmg *= 1 + f; u.friendB = f; }
    if (b.battlecry) u.dmg *= 1.1;
  }
  st.squad.push(...units);
  b.out[sqId] = true;
  b.hand = b.hand.filter(id => id !== sqId);
  if (b.queue.length) b.hand.push(b.queue.shift());
  for (const id of sq.cids) if (!b.deployed.includes(id)) b.deployed.push(id);
  b.drops++;
  st.log = [`${sq.name} joins the fight!`, ...st.log].slice(0, 6);
  return true;
}

// A wave of goop out of the Nest. They get bigger as the battle goes on, and the Nest
// panics at half health (a big wave with a Brute).
function wave(st, big) {
  const b = st.b;
  st.depth = Math.min(4, b.waves * 0.35);
  const out = st.squad.filter(u => !u.ko).length;
  let budget = (big ? 9 : TUNE.base + b.waves * TUNE.grow) + TUNE.perUnit * out;
  const table = b.waves < 3 ? { goop: 6, swarm: 3 } : b.waves < 7 ? { goop: 5, swarm: 3, spitter: 2, bulb: 0.6 } : { goop: 4, swarm: 3, spitter: 3, bulb: 1, brute: 1.2 };
  const pick = () => { let r = rand(st) * Object.values(table).reduce((a, x) => a + x, 0); for (const [k, w] of Object.entries(table)) { r -= w; if (r <= 0) return k; } return "goop"; };
  const spawned = [];
  if (big) { spawned.push(spawnFoe(st, "brute", NEST.x - 50, NEST.y)); budget -= 3; }
  let guard = 0, bulbs = 0;
  const cost = { goop: 1, swarm: 0.5, spitter: 1.5, bulb: 2, brute: 3 };
  while (budget > 0.4 && guard++ < 30) {
    let k = pick();
    if (k === "bulb" && bulbs++ >= 1) k = "goop";
    const m = k === "swarm" ? 3 : 1;
    for (let i = 0; i < m; i++) spawned.push(spawnFoe(st, k, NEST.x - 40 - rand(st) * 70, NEST.y - 150 + rand(st) * 300));
    budget -= cost[k] * m;
  }
  for (const e of spawned) { e.maxHp = Math.round(e.maxHp * st.hpMul); e.hp = e.maxHp; e.dmg *= st.dmgMul; e.heals *= st.dmgMul; }
  b.waves++;
  st.log = [big ? "The Nest is angry: a big wave!" : `Wave ${b.waves}!`, ...st.log].slice(0, 6);
}

export function tickBattle(st, dt) {
  const b = st.b;
  if (b.result || st.paused) { stepTrip(st, dt); return; }      // (paused: effects finish, nothing else moves)
  if (st.wait <= 0) b.energy = Math.min(ENERGY_MAX, b.energy + ENERGY_PER_SEC * dt);
  stepTrip(st, dt);
  const nest = st.enemies.find(e => e.kind === "nest");
  if (nest) { nest.x = NEST.x; nest.y = NEST.y; }                    // nobody shoves the Nest around
  if (st.wait > 0) return;
  // waves
  b.waveT -= dt;
  if (b.waveT <= 0) { wave(st, false); b.waveT = Math.max(TUNE.gapMin, TUNE.gap - b.waves * 0.4); }
  if (nest && !b.enraged && nest.hp < nest.maxHp * 0.5) { b.enraged = true; wave(st, true); }
  // knocked-out creatures leave the field after a moment; a squad with nobody left goes back in the deck
  for (const u of st.squad) if (u.ko) u.koT = (u.koT || 0) + dt;
  st.squad = st.squad.filter(u => !(u.ko && u.koT > 1.2));
  for (const id of Object.keys(b.out)) if (!st.squad.some(u => u.sq === id)) {
    delete b.out[id];
    if (b.hand.length < HAND) b.hand.push(id); else b.queue.push(id);
    st.log = [`${b.squads[id].name} is out. Back in your deck.`, ...st.log].slice(0, 6);
  }
  if (!nest) end(st, true);
  else if (st.base.hp <= 0) end(st, false);
}

function end(st, won) {
  st.b.result = { won, secs: Math.round(st.t), drops: st.b.drops, waves: st.b.waves, cids: st.b.deployed.slice(0, 40), level: st.level };
  st.log = [won ? "The Nest is wrecked!" : "The goop got the Barn…", ...st.log].slice(0, 6);
}

// For tests and balancing: plays itself. Drops the cheapest card it can afford, just
// behind the front line. A real player should beat this comfortably.
export function autoPlay(st, maxSecs = 600, dt = 0.1) {
  for (let t = 0; t < maxSecs && !st.b.result; t += dt) {
    const b = st.b;
    if (b.energy >= ENERGY_MAX - 0.5 && b.hand.length) {
      const front = st.enemies.filter(e => e.kind !== "nest" && e.hp > 0).sort((a, z) => a.x - z.x)[0];
      deploy(st, b.hand[0], front ? Math.min(DROP_X, front.x - 80) : DROP_X, front ? front.y : 280);
    }
    tickBattle(st, dt);
  }
  return st.b.result;
}