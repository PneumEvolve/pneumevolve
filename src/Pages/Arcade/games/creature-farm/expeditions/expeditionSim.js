// src/Pages/Arcade/games/creature-farm/expeditions/expeditionSim.js
//
// Expeditions: a team of up to 4 fighters (plus a hauler) heads into a zone and
// fights goop on its own, one fight after another, for as long as the food lasts.
//
//   Fights      the real Wilds auto-battle (wildsSim). Nobody watching: it's
//               worked out in the background, abilities firing by themselves.
//               Watching (ExpeditionWatch.jsx): it plays live and you can fire
//               abilities yourself. The watcher's result counts.
//   Food        you pack supplies of one food. Each fighter eats 1 every 3 fights,
//               and hurt ones eat a little more to heal. Out of food → home.
//   Hauler      walks back and forth: takes loot home (safe in storage), brings
//               more of your food back from the farm. Trips get longer the deeper
//               the team is; better Haul = faster trips, bigger loads.
//   Depth       Push: one level deeper every 3 wins (tougher goop, better loot).
//               Hold: stay where you are. A well-fed team on Hold can go forever;
//               Pushing eventually outruns the hauler or the team.
//   Ends        the team is beaten (unhauled loot: half lost; the knocked-out come
//               home hurt), the food runs out, or you call them home.
//
// Pure rules. The reducer (farmWorld.js) calls advanceExpedition on every tick
// with a fixed fight budget, so both players' copies stay identical.

import { newTrip, makeUnit, startFight, stepTrip, friendUp, ROLES, RATIONS, TIERS, movesFor } from "../wilds/wildsSim";
import { skillFactor } from "../ranch";
import { EXP_FIGHTS_PER_MEDAL } from "../runLoot";

export const FIGHTERS = 4;
export const FIGHT_GAP = 150;              // seconds of walking between fights
export const DT = 0.1;                     // background fight step (seconds)
export const FIGHTS_PER_TICK = 15;         // background fights worked out per farm tick (catching up after a night)
export const DEPTH_EVERY = 3;              // Push: one level deeper every this many wins
export const ELITE_EVERY = 5;              // every 5th fight is a big one (better loot, egg chance)
export const HEAL_TO = 0.7;                // after a fight, hurt fighters eat until about here
export const HEAL_MEALS = 2;               // ...but at most this many extra
export const MEAL_EVERY = 3;               // each fighter eats once every this many fights
export const PACK_MAX = 200;
export const FOODS = ["berry", "carrot", "jam", "juice", "cake"];   // what a team can live on (better food heals more)
export const haulTrip = (depth, haul) => ((45 + 15 * depth) / skillFactor(haul || 1));   // seconds, one way
export const haulCap = (haul) => 6 + 3 * (haul || 1);
export const FIGHT_XP = 180, LOSS_XP = 90;   // seconds of Fight practice per fight

// Zones use the Wilds tiers: Berry Woods is for new teams, Crystal Caves for the toughest.
export const ZONES = {
  woods: { name: "Berry Woods",   tier: 0, color: "#5fb85a", goods: { berry: 3, carrot: 2, moss: 2, fluff: 2 }, crystal: 0.02, desc: "Gentle goop and berry bushes. For new teams." },
  ruins: { name: "Old Ruins",     tier: 1, color: "#c9934a", goods: { ember: 2, glow: 2, pebble: 2, carrot: 1 }, crystal: 0.05, desc: "Tougher goop between the old stones. Old coins too." },
  marsh: { name: "Goop Marsh",    tier: 2, color: "#8a7fd0", goods: { bubble: 3, spark: 2, glow: 2, moss: 1 }, crystal: 0.08, desc: "Where the goop comes from. Hard fights, good finds." },
  caves: { name: "Crystal Caves", tier: 3, color: "#5fb7d8", goods: { spark: 2, glow: 2, pebble: 2, ember: 1 }, crystal: 0.16, desc: "The toughest goop guards the shiniest things. Bring your best." },
};
export const ZONE_KEYS = Object.keys(ZONES);
export const zoneFight = (zone) => TIERS[ZONES[zone].tier].fight;   // the Fight level it's meant for

// ── rng (kept as a number in the expedition so it's saved and the same for everyone) ──
function rnd(exp) {
  exp.rng = (exp.rng + 0x6D2B79F5) >>> 0;
  let t = exp.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function weighted(exp, table) {
  const total = Object.values(table).reduce((a, b) => a + b, 0);
  let r = rnd(exp) * total;
  for (const [k, w] of Object.entries(table)) { r -= w; if (r <= 0) return k; }
  return Object.keys(table)[0];
}

// ── Picking a team ────────────────────────────────────────────────────────────
// How strong a creature is in a fight (health × damage, by role and Fight level).
export function fightPower(c) {
  const R = ROLES[c.species] || ROLES.mossling, l = c.skills?.fight || 1, g = c.traits?.rare ? 1.2 : 1;
  const hp = R.hp * (1 + 0.12 * (l - 1)) * g, dps = (R.dmg * (1 + 0.1 * (l - 1)) * g) / R.cd;
  return Math.round(Math.sqrt(hp * dps) + movesFor(c).filter(m => m.open).length * 4);
}
export const roleOf = (c) => (ROLES[c.species] || ROLES.mossling).role;
// Tank / healer go by the moves a creature actually has unlocked, not just its species:
// a Puddlet-mix with Splash Heal is a healer, a Snowpuff with Ice Shell is a tank.
const TANK_MOVES = new Set(["shell", "iceshell"]);
const HEAL_MOVES = new Set(["splash", "rain", "tide", "moon", "snowmelt"]);
const openMoves = (c) => movesFor(c).filter(m => m.open).map(m => m.k);
export const isTank = (c) => roleOf(c) === "Tank" || openMoves(c).some(k => TANK_MOVES.has(k));
export const isHealer = (c) => openMoves(c).some(k => HEAL_MOVES.has(k));
const healScore = (c) => fightPower(c) + 25 * openMoves(c).filter(k => HEAL_MOVES.has(k)).length;
// "Pick best team": the strongest tank, the best healer (anyone with a healing move), then the strongest of the
// rest; the hauler is whoever's left with the best Haul. free: creatures you can send.
export function bestFighters(free, n = FIGHTERS) {
  const by = [...free].sort((a, b) => fightPower(b) - fightPower(a));
  const fighters = [];
  const tank = by.find(isTank); if (tank && n >= 3) fighters.push(tank);
  const healer = by.filter(c => isHealer(c) && !fighters.includes(c)).sort((a, b) => healScore(b) - healScore(a))[0];
  if (healer && n >= 2) fighters.push(healer);                    // always bring a healer if you have one
  for (const c of by) if (fighters.length < n && !fighters.includes(c)) fighters.push(c);
  return fighters;
}
export function bestTeam(free) {
  const fighters = bestFighters(free, FIGHTERS);
  const rest = free.filter(c => !fighters.includes(c)).sort((a, b) => (b.skills?.haul || 1) - (a.skills?.haul || 1) || fightPower(a) - fightPower(b));
  return { fighters: fighters.map(c => c.id), hauler: rest[0]?.id || null };
}
// Slot suggestions when swapping: fighters by power (tanks first for the tank slot…), haulers by Haul.
export function rankFor(slot, free) {
  if (slot === "hauler") return [...free].sort((a, b) => (b.skills?.haul || 1) - (a.skills?.haul || 1));
  return [...free].sort((a, b) => fightPower(b) - fightPower(a));
}

// What the planner shows: how long the food lasts, how fast the hauler is.
export function plan(fighters, hauler, food, packed) {
  const n = Math.max(1, fighters.length);
  const perFight = n * (1 / MEAL_EVERY + (food === "cake" ? 0.05 : food === "jam" || food === "juice" ? 0.12 : 0.25));   // meals + a bit of healing
  const haul = hauler?.skills?.haul || 1;
  return {
    fights: Math.floor(packed / perFight), perFight: Math.round(perFight * 10) / 10,
    trip: hauler ? Math.round(haulTrip(0, haul)) : null, cap: hauler ? haulCap(haul) : 0,
    cycle: Math.round(FIGHT_GAP + 20),
    power: fighters.reduce((s, c) => s + fightPower(c), 0),
  };
}

// ── A new expedition ──────────────────────────────────────────────────────────
export function newExpedition({ id, by, zone, fighters, hauler, food, packed, mode, t, seed, creatures }) {
  return {
    id, by, zone, fighters, hauler: hauler || null, food, supplies: packed, packed, mode: mode === "hold" ? "hold" : "push",
    depth: 0, maxDepth: 0, at: t, nextAt: t + 20 * 1000, fights: 0, wins: 0,
    hp: Object.fromEntries(fighters.map(cid => [cid, 1])),          // everyone sets out at full health (how tired they are from jobs doesn't matter)
    rng: (seed >>> 0) || 1, seed: (seed >>> 0) || 1,
    carried: { coins: 0, goods: {}, eggs: [] },
    home: { coins: 0, goods: {}, eggs: [] },            // what's made it back to the farm so far
    haul: hauler ? { where: "team", at: 0, load: null } : null,
    xp: {}, eaten: 0, trips: 0, watch: null, log: ["Set off!"], ended: null,
  };
}
const say = (exp, s) => { exp.log = [s, ...(exp.log || [])].slice(0, 8); };
const itemsIn = (goods) => Object.values(goods || {}).reduce((a, b) => a + b, 0);
const addGoods = (into, add) => { for (const [k, n] of Object.entries(add || {})) if (n > 0) into[k] = (into[k] || 0) + n; };
export const fightType = (exp) => ((exp.fights + 1) % ELITE_EVERY === 0 ? "elite" : "fight");

// ── The fight (same set-up for the background and for someone watching) ─────
export function buildFight(exp, creatures, world) {
  const st = newTrip((exp.seed + exp.fights * 7919) >>> 0);
  st.tier = ZONES[exp.zone].tier; st.depth = exp.depth;
  st.squad = exp.fighters.map(cid => creatures[cid]).filter(Boolean).map(c => {
    const u = makeUnit(st, { ...c, energy: 100 }, 0);
    const f = exp.hp[c.id] ?? 1;
    u.hp = Math.max(1, Math.round(u.maxHp * f));
    for (const a of u.abs) a.auto = true;
    return u;
  });
  friendUp(st, creatures, world);
  startFight(st, fightType(exp));
  return st;
}
export function fightResult(st) {
  return { won: !!st.event?.won, hp: Object.fromEntries(st.squad.map(u => [u.cid, u.ko ? 0 : Math.round((u.hp / u.maxHp) * 1000) / 1000])), secs: Math.round(st.t) };
}
export function runFight(exp, creatures, world) {
  const st = buildFight(exp, creatures, world);
  let guard = 0;
  while (st.phase === "fight" && guard++ < 3000) stepTrip(st, DT);
  if (st.phase === "fight") st.event = { won: false };            // way too long: call it a loss
  return fightResult(st);
}

// ── After a fight ─────────────────────────────────────────────────────────────
// res: { won, hp: {cid: 0..1}, secs }. at: when the fight started (ms).
export function applyFight(exp, res, at, creatures) {
  const Z = ZONES[exp.zone], T = TIERS[Z.tier];
  const elite = fightType(exp) === "elite";
  exp.fights++;
  for (const cid of exp.fighters) exp.xp[cid] = (exp.xp[cid] || 0) + (res.won ? FIGHT_XP : LOSS_XP);
  for (const cid of exp.fighters) if (res.hp[cid] != null) exp.hp[cid] = Math.max(0, Math.min(1, Number(res.hp[cid]) || 0));
  const end = at + Math.max(3, Math.min(240, Number(res.secs) || 20)) * 1000;
  if (!res.won) { say(exp, `Fight ${exp.fights}: the team was beaten.`); noteHealth(exp, false); return endExpedition(exp, "beaten", end); }
  exp.wins++;
  // loot
  const d = exp.depth, k = elite ? 2 : 1;
  const coins = Math.round((2 + 1.5 * d) * T.loot * k * (exp.light ? 1.15 : 1));
  const goods = {};
  for (let i = 0, n = (elite ? 3 : 1) + (exp.light && rnd(exp) < 0.15 ? 1 : 0); i < n; i++) { const g = weighted(exp, Z.goods); goods[g] = (goods[g] || 0) + 1 + (rnd(exp) < 0.3 ? 1 : 0); }
  if (rnd(exp) < Z.crystal * (elite ? 3 : 1)) goods.crystal = 1;
  let egg = null;
  if (rnd(exp) < (elite ? 0.06 + 0.01 * d : 0.004)) egg = weighted(exp, T.egg);
  exp.carried.coins += coins; addGoods(exp.carried.goods, goods); if (egg) exp.carried.eggs.push(egg);
  say(exp, `Fight ${exp.fights} won${elite ? " (a big one!)" : ""}: +${coins} coins${egg ? `, a ${egg} egg!` : ""}`);
  // eat: everyone has a meal every few fights, and the hurt ones eat a bit more to heal
  const heal = RATIONS[exp.food] || 0.14;
  exp.hunger = (exp.hunger || 0) + (exp.fighters.length / MEAL_EVERY) * (exp.thrift ? 0.8 : 1);   // Trail Rations perk
  while (exp.hunger >= 1) {
    if (exp.supplies < 1) { say(exp, "Out of food: heading home."); return endExpedition(exp, "food", end); }
    exp.supplies--; exp.eaten++; exp.hunger -= 1;
  }
  for (const cid of exp.fighters) {
    for (let m = 0; m < HEAL_MEALS && exp.hp[cid] < HEAL_TO && exp.supplies >= 1; m++) { exp.supplies--; exp.eaten++; exp.hp[cid] = Math.min(1, exp.hp[cid] + heal); }
  }
  noteHealth(exp, true);
  // deeper?
  if (exp.mode === "push" && exp.wins % DEPTH_EVERY === 0) { exp.depth++; exp.maxDepth = Math.max(exp.maxDepth, exp.depth); say(exp, `Deeper in: level ${exp.depth + 1}.`); }
  exp.nextAt = end + FIGHT_GAP * 1000;
  if (exp.haul?.where === "team") sendHauler(exp, end, creatures);
  return exp;
}

// ── Team health, fight by fight ──────────────────────────────────────────────
// After each fight (and the meals after it) the team's average health is noted,
// so you can see at a glance whether they're holding up or slowly wearing down.
export const HP_HIST = 12;
export const teamHealth = (exp) => {
  const ids = exp.fighters.filter(id => exp.hp?.[id] != null);
  return ids.length ? Math.round((ids.reduce((s2, id) => s2 + exp.hp[id], 0) / ids.length) * 100) : 100;
};
function noteHealth(exp, addToLog) {
  const now = teamHealth(exp), prev = (exp.hpHist || []).at(-1);
  exp.hpHist = [...(exp.hpHist || []), now].slice(-HP_HIST);
  if (addToLog && exp.log?.length) {
    const d = prev == null ? 0 : now - prev;
    exp.log[0] = `${exp.log[0]} · team at ${now}%${prev == null || Math.abs(d) < 2 ? "" : d > 0 ? ` (up ${d})` : ` (down ${-d})`}`;
  }
}
// How it's going: "steady", "dropping" (lower over the last few fights) or "rising".
export function healthTrend(exp) {
  const h = exp.hpHist || [];
  const now = h.at(-1) ?? teamHealth(exp);
  if (h.length < 3) return { now, trend: "new", change: 0 };
  const back = h[Math.max(0, h.length - 4)], change = now - back;     // over the last 3 fights
  const trend = change <= -10 || (now < 45 && change < 0) ? "dropping" : change >= 10 ? "rising" : "steady";
  return { now, trend, change };
}

function sendHauler(exp, now, creatures) {
  const c = creatures[exp.hauler];
  if (!c || exp.ended) return;
  const car = exp.carried;
  if (!car.coins && !car.eggs.length && !itemsIn(car.goods)) { exp.haul = { where: "team", at: 0, load: null }; return; }
  const cap = haulCap(c.skills?.haul), load = { coins: car.coins, eggs: car.eggs, goods: {} };
  let room = cap;
  for (const [g, n] of Object.entries(car.goods)) { const take = Math.min(n, room); if (take > 0) { load.goods[g] = take; room -= take; car.goods[g] = n - take; if (!car.goods[g]) delete car.goods[g]; } }
  car.coins = 0; car.eggs = [];
  const secs = haulTrip(exp.depth, c.skills?.haul) / (exp.light ? 1.3 : 1);     // the Lighthouse: faster trips
  exp.xp[exp.hauler] = (exp.xp[exp.hauler] || 0) + secs;
  exp.haul = { where: "toFarm", at: now + secs * 1000, load, leftAt: now };
}

// ── Moving time forward ───────────────────────────────────────────────────────
// ctx: { creatures, food (farm storage, changed in place), deliver: { coins, goods, eggs }, budget: { fights } }
// Works through fights and hauler trips in time order up to nowMs. A watched
// expedition's fights wait for the watcher (unless they've gone quiet).
export function advanceExpedition(exp, nowMs, ctx) {
  let guard = 0;
  while (!exp.ended && guard++ < 400) {
    const watched = exp.watch && exp.watch.until > nowMs;
    const fightAt = watched ? Infinity : exp.nextAt;
    const haulAt = exp.haul && exp.haul.where !== "team" ? exp.haul.at : Infinity;
    const next = Math.min(fightAt, haulAt);
    if (next > nowMs) break;
    if (haulAt <= fightAt) { haulArrives(exp, ctx); continue; }
    if (ctx.budget.fights <= 0) break;                     // catching up: the rest next tick
    ctx.budget.fights--;
    applyFight(exp, runFight(exp, ctx.creatures, ctx.world), exp.nextAt, ctx.creatures);
  }
  return exp;
}
function haulArrives(exp, ctx) {
  const h = exp.haul, c = ctx.creatures[exp.hauler];
  const haul = c?.skills?.haul || 1;
  if (h.where === "toFarm") {
    deliver(exp, ctx, h.load);
    exp.trips++;
    // bring what the team needs: top it back up to what it set off with (at least a load's worth)
    const want = Math.min(haulCap(haul), Math.max(0, Math.max(exp.packed, haulCap(haul)) - exp.supplies));
    const take = Math.max(0, Math.min(want, Math.floor(ctx.food[exp.food] || 0)));
    ctx.food[exp.food] = (ctx.food[exp.food] || 0) - take;
    const secs = haulTrip(exp.depth, haul) / (exp.light ? 1.3 : 1);
    exp.xp[exp.hauler] = (exp.xp[exp.hauler] || 0) + secs;
    exp.haul = { where: "toTeam", at: h.at + secs * 1000, load: { food: take }, leftAt: h.at };
    if (!take && want) say(exp, `The hauler found no ${exp.food === "berry" ? "berries" : exp.food + "s"} at home.`);
  } else {
    exp.supplies += h.load?.food || 0;
    exp.haul = { where: "team", at: 0, load: null };
    sendHauler(exp, h.at, ctx.creatures);
  }
}
function deliver(exp, ctx, load) {
  if (!load) return;
  const D = ctx.deliver;
  D.coins += load.coins || 0; exp.home.coins += load.coins || 0;
  // Medals: 1 for every EXP_FIGHTS_PER_MEDAL fights won, handed over with each load (runLoot.js)
  const due = Math.floor((exp.wins || 0) / EXP_FIGHTS_PER_MEDAL) - (exp.medalsPaid || 0);
  if (due > 0) { D.medals = (D.medals || 0) + due; exp.medalsPaid = (exp.medalsPaid || 0) + due; exp.home.medals = (exp.home.medals || 0) + due; }
  addGoods(D.goods, load.goods); addGoods(exp.home.goods, load.goods);
  for (const e of load.eggs || []) { D.eggs.push({ rarity: e, by: exp.by }); exp.home.eggs.push(e); }
  if (load.food) ctx.food[exp.food] = (ctx.food[exp.food] || 0) + load.food;
}

// The end: the team comes home with whatever it's carrying (half of it if beaten), the hauler too.
export function endExpedition(exp, why, at) {
  if (exp.ended) return exp;
  const car = exp.carried;
  if (why === "beaten") {
    car.coins = Math.floor(car.coins / 2);
    for (const g of Object.keys(car.goods)) { car.goods[g] = Math.floor(car.goods[g] / 2); if (!car.goods[g]) delete car.goods[g]; }
  }
  exp.ended = { why, at };
  return exp;
}
// Called by the reducer once exp.ended is set: everything still out comes home now.
export function settle(exp, ctx) {
  const h = exp.haul;
  if (h?.where === "toFarm") deliver(exp, ctx, h.load);
  if (h?.where === "toTeam") deliver(exp, ctx, { food: h.load?.food || 0 });
  deliver(exp, ctx, exp.carried);
  ctx.food[exp.food] = (ctx.food[exp.food] || 0) + Math.max(0, exp.supplies);     // leftover supplies go back in storage
  exp.carried = { coins: 0, goods: {}, eggs: [] };
  exp.haul = exp.haul ? { where: "team", at: 0, load: null } : null;
  return exp;
}

// A line for the postcard.
const LINES = {
  beaten: ["The goop were too much this time, but everyone made it home.", "{a} put up a brave fight before the team had to run for it."],
  food: ["The food ran out, so the team marched home, tummies rumbling.", "{a} ate the very last berry and declared the trip over."],
  home: ["Called home. {a} wanted to keep going.", "Back home, a little muddy and very proud."],
};
export function postcardLine(exp, names) {
  const list = LINES[exp.ended?.why] || LINES.home;
  const a = names[(exp.fights + exp.wins) % Math.max(1, names.length)] || "Someone";
  return list[exp.fights % list.length].replaceAll("{a}", a);
}