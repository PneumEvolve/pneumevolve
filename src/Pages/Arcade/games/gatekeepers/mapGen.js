// Gatekeepers: making a level's map. Pure functions, no drawing.
//
// makeLevel(level, seed) always builds the SAME map for the same level and seed, so the save only
// keeps the seed plus what changed (what you took, what you own, guards you hurt).
//
// A level is either made up by the computer (procedural) or typed by hand in maps.js.
// Every map has:
//   tiles   one number per square (see T below)
//   objs    things on the map: { id, kind, x, y, ... } plus `guard` (a wild army) on guarded ones
//   start   where your hero appears when arriving on this level
//   gate    the boss gate to the next level, and gateExit (the road square in front of it)
import { CREATURES, MINES, GUARD_MIXES, LEVEL_MUL, armyPower } from "./gkData";
import { HANDMADE, LEVEL_MAPS } from "./maps";

export const MW = 36, MH = 24;                      // map size in squares (procedural maps)
export const T = { GRASS: 0, ROAD: 1, FOREST: 2, MOUNTAIN: 3, WATER: 4 };
export const passableTile = (t) => t === T.GRASS || t === T.ROAD;

// Objects you walk INTO (you stop there and "visit" them) rather than over.
export const STOPS = new Set(["town", "townsite", "mine", "den", "camp", "gate", "backgate"]);
// Objects your hero can stand on after visiting them.
export const ENTER = new Set(["town", "gate", "backgate"]);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const CACHE = new Map();
export function makeLevel(level, seed) {
  const key = level + ":" + seed;
  if (CACHE.has(key)) return CACHE.get(key);
  let map = null;
  const hand = LEVEL_MAPS[level] && HANDMADE[LEVEL_MAPS[level]];
  if (hand) {
    try { map = fromText(level, hand, seed); }
    catch (e) { console.warn(`[gatekeepers] map "${LEVEL_MAPS[level]}" has a problem, making a random one instead:`, e.message); }
  }
  if (!map) map = procedural(level, seed);
  finish(map, level, seed);
  CACHE.set(key, map);
  return map;
}

// ── The computer's maps ──────────────────────────────────────────────────────
function procedural(level, seed) {
  const R = rng(seed * 31 + level * 977), W = MW, H = MH;
  const tiles = new Uint8Array(W * H);               // all grass to start
  const objs = [];
  const add = (kind, x, y, extra = {}) => { const o = { id: "o" + objs.length, kind, x, y, ...extra }; objs.push(o); return o; };
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));

  // home on the left, the gate on the right
  const hx = 3, hy = ri(6, H - 7);
  if (level === 1) add("town", hx, hy, { start: true });
  else add("backgate", hx - 1, hy);
  const gx = W - 3, gy = ri(5, H - 6);
  add("gate", gx, gy);

  // everything else, spread out
  const want = ["mine:goldmine", "mine:goldmine", "mine:sawmill", "mine:quarry", "den:camp", "den:training",
    "chest", "chest", "chest", "chest", "chest", "chest", "pile:wood", "pile:wood", "pile:wood", "pile:stone", "pile:stone", "pile:stone",
    "camp", "camp", "camp", "camp"];
  if (level > 1) want.unshift("townsite");          // place the big one first while there's room
  for (const w of want) {
    for (let tries = 0; tries < 400; tries++) {
      const x = ri(2, W - 4), y = ri(2, H - 3);
      if (objs.some(o => Math.hypot(o.x - x, o.y - y) < (w === "townsite" ? 5 : 3.4))) continue;
      if (Math.hypot(x - hx, y - hy) < 3) continue;
      const [kind, sub] = w.split(":");
      add(kind, x, y, kind === "mine" ? { mine: sub } : kind === "den" ? { den: sub } : kind === "pile" ? { res: sub } : {});
      break;
    }
  }

  // roads: home → gate first, then every object joins the nearest bit of road
  const road = new Set(), K = (x, y) => y * W + x;
  const carve = (ax, ay, bx, by) => {
    let x = ax, y = ay, guard = 0;
    while ((x !== bx || y !== by) && guard++ < 400) {
      road.add(K(x, y));
      const dx = Math.sign(bx - x), dy = Math.sign(by - y);
      if (R() < 0.22) { if (R() < 0.5) y = clamp(y + (R() < 0.5 ? 1 : -1), 1, H - 2); else x = clamp(x + (dx || 1), 1, W - 2); }   // wobble
      else if (dx && (!dy || R() < Math.abs(bx - x) / (Math.abs(bx - x) + Math.abs(by - y)))) x += dx;
      else y += dy;
    }
    road.add(K(bx, by));
  };
  const home = objs[0];
  carve(home.x + 1, home.y, gx - 1, gy);
  const byDist = objs.slice(2).sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy));
  for (const o of byDist) {
    let best = null, bd = Infinity;
    for (const k of road) { const x = k % W, y = (k / W) | 0, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; best = [x, y]; } }
    carve(o.x, o.y, best[0], best[1]);
  }
  for (const k of road) tiles[k] = T.ROAD;

  // forests, mountains and lakes, never on a road or an object
  const busy = new Set(objs.map(o => K(o.x, o.y)));
  const blobs = 30;
  for (let b = 0; b < blobs; b++) {
    const roll = R(), type = roll < 0.55 ? T.FOREST : roll < 0.8 ? T.MOUNTAIN : T.WATER;
    const cx = ri(0, W - 1), cy = ri(0, H - 1), rad = 1.4 + R() * 2.4;
    for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const k = K(x, y);
      if (road.has(k) || busy.has(k)) continue;
      if (Math.hypot(x - cx, y - cy) < rad + (R() - 0.5) * 1.2) tiles[k] = type;
    }
  }
  // a frame of forest and mountains around the edge
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) if (!road.has(K(x, y))) tiles[K(x, y)] = R() < 0.7 ? T.FOREST : T.MOUNTAIN;
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) if (!road.has(K(x, y))) tiles[K(x, y)] = R() < 0.7 ? T.FOREST : T.MOUNTAIN;
  for (const o of objs) tiles[K(o.x, o.y)] = T.ROAD;

  return { level, w: W, h: H, tiles, objs, name: null, procedural: true };
}
// Roads can run through another building, and you can't walk through buildings. So for anything
// you can't reach, lay one more road from it to the nearest square you CAN reach.
function repair(map) {
  const { w, h } = map, busy = new Set(map.objs.map(o => o.y * w + o.x));
  for (let pass = 0; pass < 40; pass++) {
    const dist = distances(map, map.start);
    const lost = map.objs.find(o => dist[o.y * w + o.x] < 0);
    if (!lost) return;
    const from = new Int32Array(w * h).fill(-2), s = lost.y * w + lost.x, q = [s];
    from[s] = -1;
    let hit = -1;
    for (let i = 0; i < q.length && hit < 0; i++) {
      const k = q[i], x = k % w, y = (k / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = ny * w + nx;
        if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1 || from[nk] !== -2 || busy.has(nk)) continue;
        from[nk] = k;
        if (dist[nk] >= 0) { hit = nk; break; }
        q.push(nk);
      }
    }
    if (hit < 0) return;
    for (let k = hit; k !== s && k >= 0; k = from[k]) map.tiles[k] = T.ROAD;
  }
}

// ── Hand-typed maps (see maps.js for the letters) ────────────────────────────
const LETTER_TILE = { ".": T.GRASS, ",": T.GRASS, "=": T.ROAD, "#": T.FOREST, "^": T.MOUNTAIN, "~": T.WATER };
const LETTER_OBJ = {
  T: ["town"], G: ["gate"], B: ["backgate"],
  $: ["mine", { mine: "goldmine" }], W: ["mine", { mine: "sawmill" }], Q: ["mine", { mine: "quarry" }],
  R: ["den", { den: "camp" }], X: ["den", { den: "training" }],
  c: ["chest"], w: ["pile", { res: "wood" }], s: ["pile", { res: "stone" }], m: ["camp"],
};
export function fromText(level, hand, seed) {
  const rows = (Array.isArray(hand.rows) ? hand.rows : String(hand.rows).split("\n")).map(r => r.replace(/\s+$/, "")).filter(r => r.length);
  const H = rows.length, W = Math.max(...rows.map(r => r.length));
  if (W < 8 || H < 6) throw new Error("map is too small (at least 8 wide and 6 tall)");
  const tiles = new Uint8Array(W * H).fill(T.FOREST);
  const objs = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = rows[y][x] ?? "#";
    if (ch in LETTER_TILE) { tiles[y * W + x] = LETTER_TILE[ch]; continue; }
    const o = LETTER_OBJ[ch];
    if (!o) throw new Error(`unknown letter "${ch}" at row ${y + 1}, column ${x + 1}`);
    let kind = o[0];
    if (kind === "town" && level > 1) kind = "townsite";     // on later levels a T is a town you have to win
    objs.push({ id: "o" + objs.length, kind, x, y, ...(o[1] || {}) });
    tiles[y * W + x] = T.ROAD;
  }
  // home first, then the gate (the rest of the game expects that order)
  const homeKind = level === 1 ? "town" : "backgate";
  const home = objs.find(o => o.kind === homeKind), gate = objs.find(o => o.kind === "gate");
  if (!home) throw new Error(level === 1 ? "level 1 needs a T (your town)" : "this level needs a B (the gate back)");
  if (!gate) throw new Error("the map needs a G (the boss gate)");
  if (level === 1) home.start = true;
  const rest = objs.filter(o => o !== home && o !== gate);
  const ordered = [home, gate, ...rest].map((o, i) => ({ ...o, id: "o" + i }));
  void seed;
  return { level, w: W, h: H, tiles, objs: ordered, name: hand.name || null };
}

// ── Guards, rewards, start squares (same for both kinds of map) ──────────────
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function distances(map, from) {
  const { w, h, tiles } = map, dist = new Int32Array(w * h).fill(-1);
  const objAt = new Map(map.objs.map(o => [o.y * w + o.x, o]));
  const q = [from.y * w + from.x]; dist[q[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % w, y = (k / w) | 0;
    if (i > 0 && objAt.has(k) && STOPS.has(objAt.get(k).kind)) continue;     // can't walk THROUGH a building
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nk = ny * w + nx;
      if (dist[nk] >= 0 || !passableTile(tiles[nk])) continue;
      if (dx && dy && (!passableTile(tiles[y * w + nx]) || !passableTile(tiles[ny * w + x]))) continue;   // no squeezing between corners
      dist[nk] = dist[k] + 1; q.push(nk);
    }
  }
  return dist;
}
function standNear(map, o, prefer = 1) {
  const { w, h, tiles } = map;
  const order = [[prefer, 0], [0, 1], [0, -1], [-prefer, 0], [prefer, 1], [prefer, -1], [-prefer, 1], [-prefer, -1]];
  for (const [dx, dy] of order) {
    const x = o.x + dx, y = o.y + dy;
    if (x >= 0 && y >= 0 && x < w && y < h && passableTile(tiles[y * w + x]) && !map.objs.some(p => p.x === x && p.y === y)) return { x, y };
  }
  return { x: o.x, y: o.y };
}

export function guardArmy(power, R, boss = 0) {
  const army = {};
  if (boss) { army.stonegiant = boss; power -= boss * CREATURES.stonegiant.power; }
  const fits = GUARD_MIXES.filter(m => power >= m.min);
  const { mix } = fits[Math.floor(R() * fits.length)] || GUARD_MIXES[0];
  for (const [t, share] of Object.entries(mix)) {
    const n = Math.round((power * share) / CREATURES[t].power);
    if (n > 0) army[t] = (army[t] || 0) + n;
  }
  if (!Object.keys(army).length) army.wolf = Math.max(1, Math.round(power / 2));
  return army;
}

function finish(map, level, seed) {
  const R = rng(seed * 7 + level * 131 + 5);
  const home = map.objs[0], gate = map.objs[1];
  map.start = standNear(map, home, 1);
  map.gate = { x: gate.x, y: gate.y };
  map.gateExit = standNear(map, gate, -1);
  if (map.procedural) repair(map);
  const dist = distances(map, map.start);
  const far = Math.max(1, dist[gate.y * map.w + gate.x]);
  const mul = LEVEL_MUL(level);
  for (const o of map.objs) {
    const d = dist[o.y * map.w + o.x];
    o.reach = d >= 0;
    const t = clamp((d < 0 ? far : d) / far, 0, 1) ** 1.5;      // things near the start stay easy for longer
    const p = (base, span, m = 1) => Math.round((base + span * t) * mul * m * (0.85 + R() * 0.3));
    if (o.kind === "mine") o.guard = guardArmy(p(25, 230, MINES[o.mine].guardMul), R);
    if (o.kind === "den") o.guard = guardArmy(p(35, 220, 1.1), R);
    if (o.kind === "townsite") o.guard = guardArmy(p(80, 220, 1.4), R);
    if (o.kind === "camp") { o.guard = guardArmy(p(30, 270), R); o.gold = Math.round(p(120, 500) / 10) * 10; }
    if (o.kind === "chest") o.gold = Math.round((250 + 350 * t + R() * 150) * mul / 10) * 10;
    if (o.kind === "pile") o.n = 3 + Math.floor(R() * 4) + (level - 1);
    if (o.kind === "gate") o.guard = guardArmy(Math.round(380 * mul), R, 1 + Math.floor((level - 1) / 2));
  }
  // always a couple of easy fights close to the start
  const near = map.objs.filter(o => o.guard && o.kind !== "gate" && o.kind !== "townsite").sort((a, b) => dist[a.y * map.w + a.x] - dist[b.y * map.w + b.x]);
  [40, 60].forEach((cap, i) => {
    const o = near[i];
    if (o && armyPower(o.guard) > cap * mul) { o.guard = guardArmy(Math.round(cap * mul * (0.8 + R() * 0.2)), R); if (o.kind === "camp") o.gold = Math.round(cap * mul * 2.5 / 10) * 10 + 60; }
  });
}

export function objAt(map, x, y) { return map.objs.find(o => o.x === x && o.y === y) || null; }
export const DIRS8 = DIRS;