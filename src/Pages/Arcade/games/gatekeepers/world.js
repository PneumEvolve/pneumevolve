// Gatekeepers: the rules of the overworld. Pure functions on a plain `world` object that lives in
// the player's save. Nothing in here draws or talks to the server.
//
// The world remembers:
//   day          day 1, 2, 3... (7 days = a week; a new week brings new creatures)
//   res          { gold, wood, stone }
//   steps        squares the hero can still walk today
//   hero         { lv (which level it's on), x, y, army, face }
//   levels[n]    { seed, taken, owned, guards, explored } for each level you've been to
//   towns[id]    { lv, obj, built, pool, garrison, builtDay } for each town you own
//
// Every function here CHANGES the world it's given; the screens copy it first (cloneWorld).
import {
  CREATURES, FACTIONS, STEPS_PER_DAY, START_RES, TOWN_INCOME, GROWTH, BUILDINGS, MINES, DENS, MARKET, DWELLING_NAMES, ids, armyPower,
} from "./gkData";
import { makeLevel, objAt, passableTile, STOPS, ENTER, DIRS8 } from "./mapGen";

export const WORLD_V = 2;
export const cloneWorld = (w) => JSON.parse(JSON.stringify(w));
const addArmy = (a, b) => { for (const [t, n] of Object.entries(b || {})) if (n > 0) a[t] = (a[t] || 0) + n; return a; };
const tidy = (a) => { for (const k of Object.keys(a)) if (!(a[k] > 0)) delete a[k]; return a; };

export function newWorld(faction, army, gold = START_RES.gold, seed = (Math.random() * 1e9) | 0) {
  const w = {
    v: WORLD_V, faction, seed, day: 1, res: { ...START_RES, gold }, steps: STEPS_PER_DAY,
    hero: { lv: 1, x: 0, y: 0, army: { ...army }, face: 1 },
    maxLevel: 1, levels: {}, towns: {}, news: [],
  };
  enterLevel(w, 1, "start");
  const map = levelMap(w, 1), home = map.objs[0];
  w.towns[townId(1, home.id)] = newTown(w, 1, home.id);
  explore(w, 1, home.x, home.y, 6);
  return w;
}
const levelSeed = (w, lv) => (w.seed + lv * 7919) >>> 0;
export const levelMap = (w, lv) => makeLevel(lv, w.levels[lv]?.seed ?? levelSeed(w, lv));
export const townId = (lv, objId) => `${lv}:${objId}`;

function newTown(w, lv, objId) {
  return { lv, obj: objId, built: { d1: true }, pool: { [ids(w.faction)[0]]: GROWTH[0] }, garrison: {}, builtDay: 0 };
}
function ensureLevel(w, lv) {
  if (!w.levels[lv]) w.levels[lv] = { seed: levelSeed(w, lv), taken: {}, owned: {}, guards: {}, explored: "" };
  return w.levels[lv];
}
// Put the hero on a level. how: "start" (arrive at the start), "gate" (come back through a level's gate)
export function enterLevel(w, lv, how = "start") {
  ensureLevel(w, lv);
  const map = levelMap(w, lv), spot = how === "gate" ? map.gateExit : map.start;
  w.hero.lv = lv; w.hero.x = spot.x; w.hero.y = spot.y;
  w.maxLevel = Math.max(w.maxLevel, lv);
  explore(w, lv, spot.x, spot.y, 5);
}

// ── Fog: which squares you've seen ───────────────────────────────────────────
export function seen(w, lv, x, y) {
  const L = w.levels[lv], map = levelMap(w, lv);
  return L.explored.charCodeAt(y * map.w + x) === 49;              // "1"
}
export function explore(w, lv, cx, cy, r = 4) {
  const L = ensureLevel(w, lv), map = levelMap(w, lv), n = map.w * map.h;
  const a = (L.explored.length === n ? L.explored : "0".repeat(n)).split("");
  for (let y = Math.max(0, cy - r); y <= Math.min(map.h - 1, cy + r); y++)
    for (let x = Math.max(0, cx - r); x <= Math.min(map.w - 1, cx + r); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1) a[y * map.w + x] = "1";
  L.explored = a.join("");
}

// ── What's on a square right now ─────────────────────────────────────────────
export function objHere(w, lv, x, y) {
  const o = objAt(levelMap(w, lv), x, y);
  if (!o) return null;
  const L = w.levels[lv];
  if (L.taken[o.id] && (o.kind === "chest" || o.kind === "pile" || o.kind === "camp")) return null;   // gone
  return o;
}
export function guardOf(w, lv, o) {
  const L = w.levels[lv];
  if (!o?.guard || L.taken[o.id]) return null;
  return L.guards[o.id] || o.guard;
}
export const isMine = (w, lv, o) => !!w.levels[lv]?.owned[o.id];

// ── Walking ──────────────────────────────────────────────────────────────────
function walkable(w, map, x, y, dest) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
  if (!passableTile(map.tiles[y * map.w + x])) return false;
  const o = objHere(w, map.level, x, y);
  if (o && STOPS.has(o.kind) && !(x === dest.x && y === dest.y)) {
    // you can walk over your own buildings (and open gates), never through a guarded one
    if (guardOf(w, map.level, o) || !(ENTER.has(o.kind) || isMine(w, map.level, o))) return false;
  }
  return true;
}
// The squares to walk from the hero to (tx, ty), not counting where the hero stands. null = can't get there.
export function findPath(w, tx, ty) {
  const { lv, x: sx, y: sy } = w.hero, map = levelMap(w, lv), W = map.w;
  const dest = { x: tx, y: ty };
  if (!walkable(w, map, tx, ty, dest) || (tx === sx && ty === sy)) return null;
  const cost = new Float32Array(W * map.h).fill(Infinity), from = new Int32Array(W * map.h).fill(-1);
  const start = sy * W + sx, goal = ty * W + tx;
  cost[start] = 0;
  const open = [start];
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]] + h(open[i]) < cost[open[bi]] + h(open[bi])) bi = i;
    const k = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (k === goal) break;
    const x = k % W, y = (k / W) | 0;
    if (k !== start) { const o = objHere(w, lv, x, y); if (o && STOPS.has(o.kind) && guardOf(w, lv, o)) continue; }
    for (const [dx, dy] of DIRS8) {
      const nx = x + dx, ny = y + dy;
      if (!walkable(w, map, nx, ny, dest)) continue;
      if (dx && dy && (!passableTile(map.tiles[y * W + nx]) || !passableTile(map.tiles[ny * W + x]))) continue;
      const nk = ny * W + nx, c = cost[k] + (dx && dy ? 1.001 : 1);     // diagonal costs a step too (a hair more, so paths look straight)
      if (c < cost[nk]) { if (cost[nk] === Infinity) open.push(nk); cost[nk] = c; from[nk] = k; }
    }
  }
  if (from[goal] < 0) return null;
  const path = [];
  for (let k = goal; k !== start; k = from[k]) path.push({ x: k % W, y: (k / W) | 0 });
  return path.reverse();
  function h(k) { return Math.max(Math.abs((k % W) - tx), Math.abs(((k / W) | 0) - ty)); }
}

// Take one step onto (x, y), next to the hero. Returns what happened:
//   { k: "moved" }  { k: "picked", text }  { k: "visit", obj }  { k: "tired" }
export function step(w, x, y) {
  if (w.steps < 1) return { k: "tired" };
  const { lv } = w.hero, o = objHere(w, lv, x, y);
  if (o && STOPS.has(o.kind) && !(o.kind !== "camp" && (ENTER.has(o.kind) || isMine(w, lv, o)) && !guardOf(w, lv, o))) {
    w.hero.face = x >= w.hero.x ? 1 : -1;
    return { k: "visit", obj: o };                              // stop and visit (the screens decide what then)
  }
  w.hero.face = x > w.hero.x ? 1 : x < w.hero.x ? -1 : w.hero.face;
  w.hero.x = x; w.hero.y = y; w.steps -= 1;
  explore(w, lv, x, y, 5);
  if (o && (o.kind === "chest" || o.kind === "pile")) {
    w.levels[lv].taken[o.id] = true;
    if (o.kind === "chest") { w.res.gold += o.gold; return { k: "picked", text: `Treasure chest: +${o.gold} gold` }; }
    w.res[o.res] += o.n; return { k: "picked", text: `+${o.n} ${o.res}` };
  }
  if (o && (o.kind === "town" || o.kind === "townsite")) { const n = pickUpGarrison(w); return { k: "town", obj: o, picked: n }; }
  if (o && (o.kind === "gate" || o.kind === "backgate")) return { k: "gate", obj: o };
  return { k: "moved" };
}

// Visit something without a guard (or after beating it). Returns a message.
export function claim(w, o) {
  const { lv } = w.hero, L = w.levels[lv];
  if (o.kind === "mine") { L.owned[o.id] = true; L.taken[o.id] = true; explore(w, lv, o.x, o.y, 2); return `The ${MINES[o.mine].name} is yours! ${incomeText(MINES[o.mine].income)} a day.`; }
  if (o.kind === "den") { L.owned[o.id] = true; L.taken[o.id] = true; return `The ${DENS[o.den].name} is yours: ${DENS[o.den].desc}.`; }
  if (o.kind === "camp") { L.taken[o.id] = true; w.res.gold += o.gold || 0; return `The camp is cleared. +${o.gold || 0} gold.`; }
  if (o.kind === "townsite") {
    L.owned[o.id] = true; L.taken[o.id] = true;
    w.towns[townId(lv, o.id)] = newTown(w, lv, o.id);
    explore(w, lv, o.x, o.y, 5);
    return "You won a new town! Build it up and recruit there.";
  }
  if (o.kind === "gate") { L.taken[o.id] = true; return `The Gatekeeper is beaten! Walk through the gate to reach level ${lv + 1}.`; }
  return "";
}
const incomeText = (inc) => Object.entries(inc).map(([r, n]) => `+${n} ${r}`).join(", ");

// After a battle on the map. result = battleSim's st.result. Returns { text, home } (home = sent to town).
export function afterBattle(w, o, result) {
  const { lv } = w.hero, L = w.levels[lv];
  const me = result.sides[0];
  w.hero.army = tidy({ ...me.survivors });
  w.steps = Math.max(0, w.steps - 1);
  // the Hospital saves half of the fallen (they wait in that town)
  let saved = 0;
  const hosp = Object.entries(w.towns).find(([, t]) => t.built.hospital);
  if (hosp) {
    for (const [t, n] of Object.entries(me.lost)) { const s = Math.floor(n / 2); if (s > 0) { hosp[1].garrison[t] = (hosp[1].garrison[t] || 0) + s; saved += s; } }
  }
  const savedText = saved ? ` The Hospital saved ${saved} of your fallen creatures; they're waiting in town.` : "";
  if (result.winner === 0) {
    delete L.guards[o.id];
    const text = claim(w, o);
    if (o.kind === "townsite") { w.hero.x = o.x; w.hero.y = o.y; }
    return { text: text + savedText, home: false };
  }
  // they keep what's left of their army
  L.guards[o.id] = tidy({ ...result.sides[1].survivors });
  if (!Object.keys(L.guards[o.id]).length) delete L.guards[o.id];
  if (result.retreated) return { text: "You got away. Your survivors are still with you." + savedText, home: false };
  goHome(w);
  const back = saved && townAtHero(w) === hosp[1] ? ` The Hospital saved ${saved} of your fallen creatures and they're back with you.` : savedText;
  return { text: "Your army was beaten. Your hero ran back to town." + back, home: true };
}
// Send the hero to the nearest town you own (this level first).
export function goHome(w) {
  const towns = Object.values(w.towns);
  if (!towns.length) { enterLevel(w, 1, "start"); return; }
  towns.sort((a, b) => Math.abs(a.lv - w.hero.lv) - Math.abs(b.lv - w.hero.lv));
  const t = towns[0], map = (ensureLevel(w, t.lv), levelMap(w, t.lv)), o = map.objs.find(p => p.id === t.obj);
  w.hero.lv = t.lv; w.hero.x = o.x; w.hero.y = o.y;
  pickUpGarrison(w);
}
// Walking through a gate.
export function passGate(w, o) {
  if (o.kind === "gate") enterLevel(w, w.hero.lv + 1, "start");
  else if (o.kind === "backgate") enterLevel(w, w.hero.lv - 1, "gate");
}

// ── Towns ────────────────────────────────────────────────────────────────────
export const townAtHero = (w) => {
  const o = objHere(w, w.hero.lv, w.hero.x, w.hero.y);
  return o && (o.kind === "town" || o.kind === "townsite") ? w.towns[townId(w.hero.lv, o.id)] || null : null;
};
export function pickUpGarrison(w) {
  const t = townAtHero(w);
  if (!t || !Object.keys(t.garrison).length) return 0;
  const n = Object.values(t.garrison).reduce((a, b) => a + b, 0);
  addArmy(w.hero.army, t.garrison); t.garrison = {};
  return n;
}
export const buildingName = (w, b) => b.tier ? DWELLING_NAMES[w.faction]?.[b.tier - 1] || `Tier ${b.tier} dwelling` : b.name;
export const canAfford = (w, cost) => Object.entries(cost).every(([r, n]) => (w.res[r] || 0) >= n);
// Why you can't build something right now (null = you can).
export function cantBuild(w, t, b) {
  if (t.built[b.id]) return "built";
  if (b.needs && !t.built[b.needs]) return `needs ${buildingName(w, BUILDINGS.find(x => x.id === b.needs))}`;
  if (t.builtDay === w.day) return "already built today";
  if (!canAfford(w, b.cost)) return "not enough";
  return null;
}
export function build(w, tid, bid) {
  const t = w.towns[tid], b = BUILDINGS.find(x => x.id === bid);
  if (!t || !b || cantBuild(w, t, b)) return false;
  for (const [r, n] of Object.entries(b.cost)) w.res[r] -= n;
  t.built[bid] = true; t.builtDay = w.day;
  if (b.tier) { const type = ids(w.faction)[b.tier - 1]; t.pool[type] = (t.pool[type] || 0) + GROWTH[b.tier - 1]; }
  return true;
}
// Buy creatures from a town. They join the hero if it's in that town, otherwise wait in the town.
export function recruit(w, tid, type, n) {
  const t = w.towns[tid], D = CREATURES[type];
  n = Math.min(n, t?.pool[type] || 0, Math.floor(w.res.gold / D.cost));
  if (!t || n < 1) return 0;
  w.res.gold -= n * D.cost; t.pool[type] -= n;
  if (townAtHero(w) === t) w.hero.army[type] = (w.hero.army[type] || 0) + n;
  else t.garrison[type] = (t.garrison[type] || 0) + n;
  return n;
}
export function trade(w, res, n) {           // n > 0 buys, n < 0 sells
  if (n > 0 && w.res.gold >= n * MARKET.buy) { w.res.gold -= n * MARKET.buy; w.res[res] += n; return true; }
  if (n < 0 && w.res[res] >= -n) { w.res[res] += n; w.res.gold += -n * MARKET.sell; return true; }
  return false;
}
export const hasMageTower = (w) => Object.values(w.towns).some(t => t.built.mage);

// ── Ending the day ───────────────────────────────────────────────────────────
export function dailyIncome(w) {
  const inc = { gold: 0, wood: 0, stone: 0 };
  for (const t of Object.values(w.towns)) {
    inc.gold += TOWN_INCOME;
    for (const b of BUILDINGS) if (b.income && t.built[b.id]) inc.gold += b.income;
  }
  for (const [lv, L] of Object.entries(w.levels)) {
    const map = makeLevel(+lv, L.seed);
    for (const o of map.objs) if (L.owned[o.id] && o.kind === "mine") for (const [r, n] of Object.entries(MINES[o.mine].income)) inc[r] += n;
  }
  return inc;
}
export const weekOf = (day) => Math.floor((day - 1) / 7) + 1;
export const dayOfWeek = (day) => ((day - 1) % 7) + 1;
export function endDay(w) {
  const inc = dailyIncome(w), news = [];
  w.day += 1; w.steps = STEPS_PER_DAY;
  for (const r of Object.keys(inc)) w.res[r] += inc[r];
  news.push(`Day ${dayOfWeek(w.day)}: ${incomeText(Object.fromEntries(Object.entries(inc).filter(([, n]) => n)))}`);
  if (dayOfWeek(w.day) === 1) {                          // a new week
    const fac = ids(w.faction);
    for (const t of Object.values(w.towns)) for (const b of BUILDINGS) if (b.tier && t.built[b.id]) t.pool[fac[b.tier - 1]] = (t.pool[fac[b.tier - 1]] || 0) + GROWTH[b.tier - 1];
    let free = 0;
    for (const [lv, L] of Object.entries(w.levels)) {
      const map = makeLevel(+lv, L.seed);
      for (const o of map.objs) if (L.owned[o.id] && o.kind === "den") {
        const D = DENS[o.den], type = fac[D.tier - 1], home = nearestTown(w, +lv);
        if (home) { home.garrison[type] = (home.garrison[type] || 0) + D.n; free += D.n; }
      }
    }
    news.push(`Week ${weekOf(w.day)} begins! New creatures are ready in your towns.` + (free ? ` Your camps sent ${free} free creatures to town.` : ""));
  }
  pickUpGarrison(w);
  return news;
}
function nearestTown(w, lv) {
  const towns = Object.values(w.towns);
  towns.sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv));
  return towns[0] || null;
}

// ── Upgrading a save from the first test (the battle camp) ───────────────────
export function upgradeSave(save) {
  if (!save.faction || save.world?.v === WORLD_V) return null;
  const army = Object.keys(save.army || {}).length ? save.army : FACTIONS[save.faction].start;
  return { world: newWorld(save.faction, army, Math.max(START_RES.gold, save.gold || 0)) };
}
export const heroPower = (w) => armyPower(w.hero.army);