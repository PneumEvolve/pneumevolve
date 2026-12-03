// src/Pages/Arcade/games/creature-farm/squads/frontier.js
//
// The Frontier: a hex map of goop around your farm, cleared one tile at a time. Beatable in
// an evening. Each player has their own (w.frontier[uid]).
//
//   Tiles     each goop tile has a level 0-8. Level 8 is a goop nest. Wreck every nest to win.
//   Reach     you can only go for a goop tile next to land you hold that has someone on it
//             (your farm always counts).
//   Level 0   free: send at least one creature to hold it.
//   Level 1-8 a Squad Battle against goop that tough (tileRules in battleSim.js), with every
//             squad you have rested. Win and the tile is yours (empty: put someone on it).
//   Squads    a squad that gets knocked out in a fight rests until next turn; ones still
//             standing when you win are ready again. Lose or retreat: everyone you played rests.
//             Play clean and you can take several tiles a turn.
//   Garrisons everyone NOT in your deck can hold a tile. A tile's defense is the total Fight of
//             the creatures on it (the farm gets a bit extra for the farmhouse).
//   Goop turn every tile you hold is attacked by the goop tiles touching it: the total of their
//             levels (× the map's goop strength). On top of that, each nest sends a WAVE at one
//             of your border tiles; the map shows where it's headed (and how strong) all turn.
//             Attack bigger than defense: the tile falls back to goop and its creatures come
//             home. If the farm falls, the map is lost.
//             Then the goop next to a nest grow by 1, and every SURGE_EVERY turns ALL goop
//             grow by 1. Goop next to a tile you took this turn don't grow (pushing slows them).
//             Holders on tiles with no goop next to them come home on their own.
//   Terrain   most goop tiles have a terrain that changes their fight (TERRAIN in battleSim.js):
//             one kind of creature fights better there, plus a twist (mud, wind, one lane…)
//   Features  some tiles have something on them (shown on the map):
//             resource   pays goods to the farm every turn you hold it
//             lost egg   win the fight there for an egg
//             shrine     while you hold it, your squads hit 10% harder in Frontier fights
//             spawner    goop: makes the goop around it grow every other turn, like a little nest
import { canManage } from "../ranch";
import { deckSlots, SQUAD_SPECIES, speciesName } from "./squads";

export const RADIUS = 3;
export const FARM = "0,0";
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const FARM_DEF = 10;
export const NESTS = 3;
// Map levels: each one unlocks when your farm is big enough for it (and always needs 3 of
// every kind, to fill a full deck). Higher levels have more nests, tougher tiles and goop,
// and better rewards. Your fewest-turns clear is kept for each level.
export const MAP_LEVELS = {
  1: { name: "Frontier 1", need: 30, nests: 2, bump: 0, goop: 0.85, coins: 300, egg: "uncommon" },
  2: { name: "Frontier 2", need: 45, nests: 3, bump: 0, goop: 1,    coins: 500, egg: "rare" },
  3: { name: "Frontier 3", need: 60, nests: 3, bump: 0, goop: 1.05,  coins: 800, egg: "rare" },
  4: { name: "Frontier 4", need: 80, nests: 3, bump: 1, goop: 1.1,  coins: 1200, egg: "epic" },
  5: { name: "Frontier 5", need: 100, nests: 4, bump: 1, goop: 1.1, coins: 1800, egg: "epic" },
};
export const mapLevel = (m) => MAP_LEVELS[m?.level] || MAP_LEVELS[2];
// can you play this level? { ok, kinds: [{ sp, have }], size, need }
export function unlockOf(w, uid, level) {
  const L = MAP_LEVELS[level];
  const mine = Object.values(w.creatures || {}).filter(c => canManage(c, uid) && c.grow == null);
  const kinds = SQUAD_SPECIES.map(sp => ({ sp, name: speciesName(sp), have: mine.filter(c => c.species === sp).length }));
  const short = kinds.filter(k => k.have < 3);
  return { ok: !!L && !short.length && mine.length >= L.need, kinds, short, size: mine.length, need: L?.need || 0 };
}
export const FR_TUNE = { per: 200, wave: 6, waveGrow: 2 };
export const SURGE_EVERY = 4;
export const FEATURES = {
  res:    { name: "Resource", desc: "Pays goods to your farm every turn you hold it." },
  egg:    { name: "Lost egg", desc: "Win the fight here and the egg is yours." },
  shrine: { name: "Old shrine", desc: "While you hold it, your squads hit 10% harder in Frontier fights." },
  spawn:  { name: "Goop spawner", desc: "Makes the goop around it grow every other turn, like a little nest. Take it and get 40 coins!" },
};
export const SHRINE_BONUS = 0.1;
const RES_ITEMS = ["pebble", "ember", "berry", "moss", "fluff", "glow", "spark", "bubble", "carrot"];
export const resPerTurn = (lv) => 3 + Math.floor((lv || 0) / 2);
export const key = (q, r) => `${q},${r}`;
export const parse = (k) => k.split(",").map(Number);
export const distOf = (k) => { const [q, r] = parse(k); return (Math.abs(q) + Math.abs(r) + Math.abs(-q - r)) / 2; };
export const neighbors = (k) => { const [q, r] = parse(k); return DIRS.map(([dq, dr]) => key(q + dq, r + dr)); };
// (the map is always 3 rings out; levels change what's on it)
export const allKeys = () => { const out = []; for (let q = -RADIUS; q <= RADIUS; q++) for (let r = -RADIUS; r <= RADIUS; r++) if (Math.abs(q + r) <= RADIUS) out.push(key(q, r)); return out; };

function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── who can hold tiles ───────────────────────────────────────────────────────
export const deckCids = (w, uid) => new Set(deckSlots(w, uid).flatMap(s => s.cids));
export function garrisonPool(w, uid) {
  const inDeck = deckCids(w, uid);
  return Object.values(w.creatures || {}).filter(c => canManage(c, uid) && c.grow == null && !inDeck.has(c.id));
}
// goop strength: scaled to how much your garrisons can hold, so a small farm and a big one both get a fair map
export function goopStrength(w, uid) {
  const total = garrisonPool(w, uid).reduce((n, c) => n + (c.skills?.fight || 1), 0);
  return Math.max(0.25, Math.min(4, Math.round(total / FR_TUNE.per * 4) / 4));
}

// ── a new map ────────────────────────────────────────────────────────────────
export function newMap(w, uid, seed, level = 2) {
  const LV = MAP_LEVELS[level] || MAP_LEVELS[2];
  const R = rng(seed);
  const keys = allKeys();
  const ring = keys.filter(k => distOf(k) === RADIUS);
  // nests on the far edge, spread evenly around it
  const angle = (k) => { const { x, y } = (([q, r]) => ({ x: q + r / 2, y: r * 0.866 }))(parse(k)); return Math.atan2(y, x); };
  ring.sort((a, b) => angle(a) - angle(b));
  const start = Math.floor(R() * ring.length);
  const nests = Array.from({ length: LV.nests }, (_, i) => ring[(start + Math.round(i * ring.length / LV.nests)) % ring.length]);
  const tiles = {};
  for (const k of keys) {
    const d = distOf(k);
    if (k === FARM) { tiles[k] = { lv: 0, mine: true }; continue; }
    if (nests.includes(k)) { tiles[k] = { lv: 8, nest: true }; continue; }
    const near = nests.some(n => neighbors(n).includes(k));
    const base = [0, 0, 1, 2, 3][d] + Math.floor(R() * Math.min(4, d + 1));   // further out = tougher
    let lv = Math.min(7, base + (near ? 2 : 0) + (d >= 2 ? LV.bump : 0));
    if (d === 1 && R() < 0.5) lv = 0;                                    // a couple of freebies next to the farm
    tiles[k] = { lv };
  }
  // features: 2 bricks' worth of resources first (pebbles, embers), then 2 more, 2 lost eggs, a
  // shrine and 2 spawners, on goop tiles of level 1+
  const spots = keys.filter(k => k !== FARM && !tiles[k].nest && tiles[k].lv >= 1);
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  const take = (ok) => { const i = spots.findIndex(ok); return i < 0 ? null : spots.splice(i, 1)[0]; };
  const extra = RES_ITEMS.slice(2).sort(() => R() - 0.5);
  for (const item of ["pebble", "ember", extra[0], extra[1]]) { const k = take(() => true); if (k) tiles[k].f = { k: "res", item, n: resPerTurn(tiles[k].lv) }; }
  for (let i = 0; i < 2; i++) { const k = take(t => distOf(t) >= 2); if (k) tiles[k].f = { k: "egg" }; }
  { const k = take(t => distOf(t) === 2); if (k) tiles[k].f = { k: "shrine" }; }
  for (let i = 0; i < 2; i++) { const k = take(t => distOf(t) >= 2 && !nests.some(n => neighbors(n).includes(t))); if (k) { tiles[k].f = { k: "spawn" }; tiles[k].lv = Math.max(3, tiles[k].lv); } }
  // terrain: about 6 in 10 goop tiles (never the nests)
  const TER = ["marsh", "rocky", "burnt", "windy", "pass"];
  for (const k of keys) if (k !== FARM && !tiles[k].nest && R() < 0.6) tiles[k].ter = TER[Math.floor(R() * TER.length)];
  const m = { seed, level: MAP_LEVELS[level] ? level : 2, turn: 1, tiles, gar: {}, tired: [], took: [], A: Math.round(goopStrength(w, uid) * LV.goop * 4) / 4 || 0.25, over: null, report: null, captured: 0, waves: [] };
  m.waves = planWaves(m);
  return m;
}

const hexDist = (a, b) => { const [aq, ar] = parse(a), [bq, br] = parse(b); return (Math.abs(aq - bq) + Math.abs(ar - br) + Math.abs(aq + ar - bq - br)) / 2; };
// your tiles that touch goop
export const border = (m) => Object.keys(m.tiles).filter(k => m.tiles[k].mine && neighbors(k).some(n => isGoop(m, n)));
// Where each nest's wave is headed next goop turn: the border tile closest to it (the weaker one on
// a tie). Strength grows a little every turn.
export function planWaves(m) {
  const b = border(m);
  if (!b.length) return [];
  const power = Math.ceil((FR_TUNE.wave + FR_TUNE.waveGrow * (m.turn - 1)) * m.A);
  return Object.keys(m.tiles).filter(k => m.tiles[k].nest && !m.tiles[k].mine).map(n => {
    const to = [...b].sort((a, c) => hexDist(n, a) - hexDist(n, c) || threatOn(m, c) - threatOn(m, a) || (a < c ? -1 : 1))[0];
    return { from: n, to, power };
  });
}
export const waveOn = (m, k) => (m.waves || []).filter(v => v.to === k && m.tiles[v.from] && !m.tiles[v.from].mine).reduce((t, v) => t + v.power, 0);
// everything coming at a tile on the goop's turn
export const incoming = (m, k) => threatOn(m, k) + waveOn(m, k);
export const turnsToSurge = (m) => SURGE_EVERY - ((m.turn - 1) % SURGE_EVERY);
// holders on tiles with no goop next to them aren't needed: they come home
export function releaseSafe(m) {
  const home = [];
  for (const k of Object.keys(m.gar)) if (k !== FARM && m.tiles[k]?.mine && !neighbors(k).some(n => isGoop(m, n))) { home.push(...m.gar[k]); delete m.gar[k]; }
  return home;
}

// ── reading the map ──────────────────────────────────────────────────────────
export const isGoop = (m, k) => !!m.tiles[k] && !m.tiles[k].mine;
export const holders = (m, k) => (m.gar[k] || []);
export function defenseOf(w, m, k, uid) {
  const inDeck = deckCids(w, uid);
  const sum = holders(m, k).filter(id => w.creatures?.[id] && !inDeck.has(id)).reduce((n, id) => n + (w.creatures[id].skills?.fight || 1), 0);
  return sum + (k === FARM ? FARM_DEF : 0);
}
export const tileAttack = (m, k) => (isGoop(m, k) ? Math.ceil(m.tiles[k].lv * m.A) : 0);
export const threatOn = (m, k) => neighbors(k).filter(n => m.tiles[n]).reduce((t, n) => t + tileAttack(m, n), 0);
// can you go for this goop tile? (next to land you hold with someone on it, or the farm)
export const reachable = (m, k) => isGoop(m, k) && neighbors(k).some(n => m.tiles[n]?.mine && (n === FARM || holders(m, n).length > 0));
export const shrinesHeld = (m) => Object.values(m.tiles).filter(t => t.mine && t.f?.k === "shrine").length;
// what your resource tiles pay each turn: { item: n }
export function income(m) {
  const out = {};
  for (const t of Object.values(m.tiles)) if (t.mine && t.f?.k === "res") out[t.f.item] = (out[t.f.item] || 0) + t.f.n;
  return out;
}
// a tile changing hands keeps what's on it (a found egg is gone)
const keepF = (t) => ({ ...(t?.f && t.f.k !== "egg" ? { f: t.f } : {}), ...(t?.ter ? { ter: t.ter } : {}) });
export const nestsTotal = (m) => Object.values(m.tiles).filter(t => t.nest).length;
export const nestsLeft = (m) => Object.values(m.tiles).filter(t => t.nest && !t.mine).length;
export const restedSquads = (w, m, uid) => deckSlots(w, uid).filter(s => s.cids.length && !m.tired.includes(s.id));

// ── changes (used by the farm reducer; each returns a new map or null if not allowed) ──
const copy = (m) => ({ ...m, tiles: { ...m.tiles }, gar: { ...m.gar }, tired: [...m.tired] });

// put creatures on a tile you hold (or claim a free level-0 tile with them). Moving someone
// takes them off wherever they were.
export function setGarrison(w, m, uid, k, cids) {
  if (m.over || !m.tiles[k]) return null;
  const inDeck = deckCids(w, uid);
  const ok = [...new Set(cids || [])].filter(id => { const c = w.creatures?.[id]; return c && canManage(c, uid) && c.grow == null && !inDeck.has(id); }).slice(0, 12);
  const t = m.tiles[k];
  if (!t.mine && !(t.lv === 0 && reachable(m, k) && ok.length)) return null;
  const x = copy(m);
  for (const [tk, list] of Object.entries(x.gar)) if (tk !== k) x.gar[tk] = list.filter(id => !ok.includes(id));
  x.gar[k] = ok;
  if (!t.mine) { x.tiles[k] = { lv: 0, mine: true, ...keepF(t) }; x.captured++; x.took = [...(x.took || []), k]; releaseSafe(x); }
  for (const tk of Object.keys(x.gar)) if (!x.gar[tk].length) delete x.gar[tk];
  return x;
}

// a fight on a goop tile happened: those squads rest (knocked out, or all played if you lost); a win takes the tile
export function afterFight(w, m, uid, k, squadIds, won) {
  if (m.over || !reachable(m, k) || m.tiles[k].lv < 1) return null;
  const rested = restedSquads(w, m, uid);
  const ids = [...new Set(squadIds || [])].filter(id => rested.some(s => s.id === id));
  const x = copy(m);
  x.tired.push(...ids);
  if (won) {
    const wasNest = x.tiles[k].nest;
    x.tiles[k] = { lv: 0, mine: true, was: m.tiles[k].lv, ...keepF(m.tiles[k]), ...(wasNest ? { nestDown: true } : {}) };
    x.captured++; x.took = [...(x.took || []), k];
    releaseSafe(x);
    if (!nestsLeft(x)) x.over = "won";
  }
  return x;
}

// End turn: the goop attack every tile you hold (automatic), then grow next to their nests.
export function goopTurn(w, m, uid) {
  if (m.over) return null;
  const x = copy(m);
  const lost = [];
  const atk = Object.fromEntries(Object.keys(x.tiles).filter(k => x.tiles[k].mine).map(k => [k, incoming(m, k)]));
  for (const [k, a] of Object.entries(atk)) {
    if (a <= 0 || a <= defenseOf(w, m, k, uid)) continue;
    if (k === FARM) { x.over = "lost"; lost.push(k); continue; }
    const goopN = neighbors(k).filter(n => isGoop(m, n));
    const lv = Math.max(1, Math.min(7, Math.round(goopN.reduce((t, n) => t + m.tiles[n].lv, 0) / Math.max(1, goopN.length))));
    x.tiles[k] = { lv, ...keepF(m.tiles[k]) };
    delete x.gar[k];
    lost.push(k);
  }
  // growth: goop next to a nest get tougher; on a surge turn, all of them do. Goop next to a
  // tile you took this turn are held back.
  const surge = m.turn % SURGE_EVERY === 0;
  const calm = new Set((m.took || []).flatMap(neighbors));
  const grew = [];
  for (const k of Object.keys(m.tiles)) {
    const t = x.tiles[k];
    if (t.mine || t.nest || t.lv >= 7 || calm.has(k)) continue;
    const nextToNest = neighbors(k).some(n => x.tiles[n]?.nest && !x.tiles[n].mine);
    const nextToSpawner = m.turn % 2 === 0 && neighbors(k).some(n => x.tiles[n]?.f?.k === "spawn" && !x.tiles[n].mine);
    if (surge || nextToNest || nextToSpawner) { x.tiles[k] = { ...t, lv: t.lv + 1 }; grew.push(k); }
  }
  const home = releaseSafe(x);
  x.turn++; x.tired = []; x.took = [];
  x.waves = x.over ? [] : planWaves(x);
  x.report = { turn: m.turn, lost, grew: grew.length, surge, home: home.length, waves: (m.waves || []).filter(v => !m.tiles[v.from]?.mine).length, income: x.over ? {} : income(x) };
  return x;
}

// quick helpers for the UI
// put the strongest free creatures on threatened tiles until each holds (most threatened first)
export function coverThreats(w, m, uid) {
  const used = new Set(Object.values(m.gar).flat());
  const free = garrisonPool(w, uid).filter(c => !used.has(c.id)).sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const plan = {};
  const mine = Object.keys(m.tiles).filter(k => m.tiles[k].mine).map(k => ({ k, need: incoming(m, k) - defenseOf(w, m, k, uid) })).filter(t => t.need > 0).sort((a, b) => (b.k === FARM) - (a.k === FARM) || b.need - a.need);
  for (const t of mine) {
    let need = t.need;                                                 // (a tie holds: the attack has to be bigger)
    const add = [];
    while (need > 0 && free.length) {
      // the smallest creature that covers what's left, else the strongest
      const fit = [...free].reverse().find(c => (c.skills?.fight || 1) >= need) || free[0];
      free.splice(free.indexOf(fit), 1); add.push(fit.id); need -= fit.skills?.fight || 1;
    }
    if (add.length) plan[t.k] = [...holders(m, t.k), ...add];
  }
  return plan;
}