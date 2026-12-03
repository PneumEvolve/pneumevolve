// src/Pages/Arcade/games/creature-farm/squads/frontier.js
//
// The Frontier: a hex map of goop around your farm, cleared one tile at a time. Beatable in
// an evening. Each player has their own (w.frontier[uid]).
//
//   Tiles     each goop tile has a level 0-8. Level 8 is a goop nest. Wreck every nest to win.
//   Reach     you can only go for a goop tile next to land you hold that has someone on it
//             (your farm always counts).
//   Level 0   free: send at least one creature to hold it.
//   Level 1-8 a Squad Battle with that many of your squads (tileRules in battleSim.js).
//             Win and the tile is yours (empty: put someone on it to hold it).
//   Squads    each of your 8 deck squads can fight once a turn. Then you end the turn.
//   Garrisons everyone NOT in your deck can hold a tile. A tile's defense is the total Fight of
//             the creatures on it (the farm gets a bit extra for the farmhouse).
//   Goop turn every tile you hold is attacked by the goop tiles touching it: the total of their
//             levels (× the map's goop strength). Attack bigger than defense: the tile falls
//             back to goop and its creatures come home. If the farm falls, the map is lost.
//             Then the goop next to a nest grow by 1.
import { canManage } from "../ranch";
import { deckSlots } from "./squads";

export const RADIUS = 3;
export const FARM = "0,0";
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const FARM_DEF = 10;
export const NESTS = 2;
export const FR_TUNE = { per: 300 };
export const key = (q, r) => `${q},${r}`;
export const parse = (k) => k.split(",").map(Number);
export const distOf = (k) => { const [q, r] = parse(k); return (Math.abs(q) + Math.abs(r) + Math.abs(-q - r)) / 2; };
export const neighbors = (k) => { const [q, r] = parse(k); return DIRS.map(([dq, dr]) => key(q + dq, r + dr)); };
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
  return Math.max(0.25, Math.min(2, Math.round(total / FR_TUNE.per * 4) / 4));
}

// ── a new map ────────────────────────────────────────────────────────────────
export function newMap(w, uid, seed) {
  const R = rng(seed);
  const keys = allKeys();
  const ring = keys.filter(k => distOf(k) === RADIUS);
  // two nests on the far edge, roughly opposite each other
  const first = ring[Math.floor(R() * ring.length)];
  const [fq, fr] = parse(first);
  const opposite = ring.slice().sort((a, b) => { const [aq, ar] = parse(a), [bq, br] = parse(b); return (Math.abs(aq + fq) + Math.abs(ar + fr)) - (Math.abs(bq + fq) + Math.abs(br + fr)); })[Math.floor(R() * 3)];
  const nests = [first, opposite].slice(0, NESTS);
  const tiles = {};
  for (const k of keys) {
    const d = distOf(k);
    if (k === FARM) { tiles[k] = { lv: 0, mine: true }; continue; }
    if (nests.includes(k)) { tiles[k] = { lv: 8, nest: true }; continue; }
    const near = nests.some(n => neighbors(n).includes(k));
    const base = [0, 0, 1, 2][d] + Math.floor(R() * (d + 1));          // further out = tougher
    let lv = Math.min(7, base + (near ? 2 : 0));
    if (d === 1 && R() < 0.5) lv = 0;                                    // a couple of freebies next to the farm
    tiles[k] = { lv };
  }
  return { seed, turn: 1, tiles, gar: {}, tired: [], A: goopStrength(w, uid), over: null, report: null, captured: 0 };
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
export const nestsLeft = (m) => Object.values(m.tiles).filter(t => t.nest && !t.mine).length;
export const squadsNeeded = (m, k, deckSize) => Math.max(1, Math.min(m.tiles[k].lv, deckSize));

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
  if (!t.mine) { x.tiles[k] = { lv: 0, mine: true }; x.captured++; }
  for (const tk of Object.keys(x.gar)) if (!x.gar[tk].length) delete x.gar[tk];
  return x;
}

// a fight on a goop tile happened: those squads are tired; a win takes the tile
export function afterFight(w, m, uid, k, squadIds, won) {
  if (m.over || !reachable(m, k) || m.tiles[k].lv < 1) return null;
  const deck = deckSlots(w, uid).filter(s => s.cids.length);
  const ids = [...new Set(squadIds || [])].filter(id => deck.some(s => s.id === id) && !m.tired.includes(id));
  if (ids.length < squadsNeeded(m, k, deck.length)) return null;
  const x = copy(m);
  x.tired.push(...ids);
  if (won) {
    const wasNest = x.tiles[k].nest;
    x.tiles[k] = { lv: 0, mine: true, was: m.tiles[k].lv, ...(wasNest ? { nestDown: true } : {}) };
    x.captured++;
    if (!nestsLeft(x)) x.over = "won";
  }
  return x;
}

// End turn: the goop attack every tile you hold (automatic), then grow next to their nests.
export function goopTurn(w, m, uid) {
  if (m.over) return null;
  const x = copy(m);
  const lost = [];
  const atk = Object.fromEntries(Object.keys(x.tiles).filter(k => x.tiles[k].mine).map(k => [k, threatOn(m, k)]));
  for (const [k, a] of Object.entries(atk)) {
    if (a <= 0 || a <= defenseOf(w, m, k, uid)) continue;
    if (k === FARM) { x.over = "lost"; lost.push(k); continue; }
    const goopN = neighbors(k).filter(n => isGoop(m, n));
    const lv = Math.max(1, Math.min(7, Math.round(goopN.reduce((t, n) => t + m.tiles[n].lv, 0) / Math.max(1, goopN.length))));
    x.tiles[k] = { lv };
    delete x.gar[k];
    lost.push(k);
  }
  // growth: goop next to a nest get tougher
  const grew = [];
  for (const k of Object.keys(m.tiles)) {
    const t = x.tiles[k];
    if (!t.mine && !t.nest && t.lv < 7 && neighbors(k).some(n => x.tiles[n]?.nest && !x.tiles[n].mine)) { x.tiles[k] = { ...t, lv: t.lv + 1 }; grew.push(k); }
  }
  x.turn++; x.tired = [];
  x.report = { turn: m.turn, lost, grew: grew.length };
  return x;
}

// quick helpers for the UI
// put the strongest free creatures on threatened tiles until each holds (most threatened first)
export function coverThreats(w, m, uid) {
  const used = new Set(Object.values(m.gar).flat());
  const free = garrisonPool(w, uid).filter(c => !used.has(c.id)).sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const plan = {};
  const mine = Object.keys(m.tiles).filter(k => m.tiles[k].mine).map(k => ({ k, need: threatOn(m, k) - defenseOf(w, m, k, uid) })).filter(t => t.need > 0).sort((a, b) => b.need - a.need);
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