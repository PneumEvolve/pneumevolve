import { hatBonus } from "../hats";
import { typeCounts } from "../eggs";
import { mulberry } from "../minis/rng";
// Gauntlet: a turn-based puzzle fight on a 5x5 board (Into the Breach style).
//
// Everything is known; nothing is random. Losses come from your own decisions.
//   Your turn   each creature may MOVE (up to 3 squares) and then ATTACK once, in any order
//               between creatures. Undo as much as you like until you press End Turn.
//   Goop turn   every goop does the attack it showed you (in order, numbered), from wherever
//               it is NOW: push it and its attack moves with it, possibly into another goop.
//               Then new goop arrive, and every goop moves and shows its next attack.
//   Pushing     a pushed thing moves one square per push. Into a rock, fence, creature, goop or
//               haystack: it doesn't move, and both things take 1 damage. Into water or off a
//               cliff edge: gone (a "ring-out").
//
// Your team is 3 of your real farm creatures (memberFromCreature): their main type decides their
// attack, a hybrid also gets its second type's attack, purebreds hit harder, Fight level adds
// health, golden adds 1 health, Care heals between fights, and Friends standing side by side
// push 1 further.
//
// A run is a chain of fights. Damage carries over; a creature that goes down is out for the run.
// Between fights you pick a reward (two picks if you hit the bonus goal).
//
// Board coordinates: x 0..4 left→right, y 0..4 top→bottom.

export const W = 5, H = 5;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];          // up, right, down, left
export const DIR_NAMES = ["up", "right", "down", "left"];
export const MOVE = 3;

// ── Attacks ───────────────────────────────────────────────────────────────────
// shape: adjacent (the square next to it) · line (first thing in a straight line) · charge (runs
// along a line and hits the first thing). All your creatures move the same way.
export const MOVES = {
  bash:   { name: "Shell Bash", shape: "adjacent", dmg: 1, push: 1, desc: "Hits the square next to it for 1 and pushes it 1.", power: "+1 damage" },
  gust:   { name: "Gust",       shape: "line",     dmg: 0, push: 2, desc: "A gust in a straight line: the first thing it reaches is pushed 2 (no damage).", power: "+1 push" },
  dash:   { name: "Blaze Dash", shape: "charge",   dmg: 2, push: 1, desc: "Charges in a straight line until it hits something: 2 damage and a push of 1.", power: "+1 damage" },
  snare:  { name: "Root Snare", shape: "line",     dmg: 1, root: true, desc: "Vines shoot in a line: the first thing takes 1 and is tangled (a goop can't move next turn).", power: "+1 damage" },
  dazzle: { name: "Dazzle",     shape: "line",     dmg: 0, turn: true, desc: "A flash in a line: the first goop it reaches spins round and attacks the other way.", power: "also does 1 damage" },
  splash: { name: "Splash",     shape: "line",     dmg: 0, pull: 1, heal: 1, desc: "Water in a line: pulls the first goop 1 toward you, or heals a friend (or the haystack) 1.", power: "+1 heal" },
  zap:    { name: "Chain Zap",  shape: "line",     dmg: 1, chain: true, desc: "A bolt in a line: 1 damage to the first thing AND everything touching it, chain-style. Careful: friends too!", power: "+1 damage" },
  freeze: { name: "Frost Breath", shape: "line",   dmg: 0, root: true, desc: "Icy breath in a line: the first goop is frozen solid: it can't move and skips its next attack.", power: "also does 1 damage" },
  // goop
  chomp:  { name: "Chomp", shape: "adjacent", dmg: 2 },
  spit:   { name: "Spit",  shape: "line",     dmg: 1 },
};
export const MOVE_OF = { pebblet: "bash", fluffwing: "gust", emberpup: "dash", mossling: "snare", glowmoth: "dazzle", puddlet: "splash", zapling: "zap", snowpuff: "freeze" };
export const BASE_HP = 3;

// ── Goop ──────────────────────────────────────────────────────────────────────
export const GOOP = {
  biter:   { name: "Biter",   hp: 2, move: 2, attack: "chomp", dmg: 2, look: "goop",    desc: "Chomps the square next to it for 2." },
  spitter: { name: "Spitter", hp: 2, move: 2, attack: "spit",  dmg: 1, look: "spitter", desc: "Spits in a straight line: the first thing in the way takes 1." },
};

// ── Your team from the farm ───────────────────────────────────────────────────
// A farm creature as a Gauntlet fighter. teamCids: the other picks (so friends can find each other).
export function memberFromCreature(c, teamCids = []) {
  const tc = typeCounts(c);
  const fight = c.skills?.fight || 1, care = c.skills?.care || 1;
  const main = MOVE_OF[c.species] || "bash";
  const second = tc.length > 1 ? MOVE_OF[tc.find(t => t.type !== c.species)?.type] : null;
  const maxHp = BASE_HP + Math.floor((fight - 1) / 3) + (c.traits?.rare ? 1 : 0) + Math.floor(hatBonus(c, "gHp")) + (c.species === "snowpuff" ? 1 : 0);   // Hard Hat / Crown: +1; Snowpuffs are sturdy
  return {
    id: c.id, kind: c.species, name: c.name, traits: c.traits || {}, fight,
    moves: second && second !== main ? [main, second] : [main],
    power: tc.length === 1 ? 1 : 0,                         // purebred power (main attack only)
    careHeal: Math.floor(care / 4),                         // heals this much after each fight
    friends: Object.keys(c.friends || {}).filter(id => c.friends[id] >= 2 && teamCids.includes(id)),   // Friends / Best friends on the team
    hp: maxHp, maxHp, bonusDmg: 0, down: false,
  };
}
// The built-in test team (no farm creatures).
export function memberFromKind(kind, i) {
  return { id: "m" + i, kind, name: kind[0].toUpperCase() + kind.slice(1), traits: {}, fight: 1, moves: [MOVE_OF[kind]], power: 0, careHeal: 0, friends: [], hp: BASE_HP, maxHp: BASE_HP, bonusDmg: 0, down: false };
}

// ── Fights ────────────────────────────────────────────────────────────────────
// map rows: . grass, # rock, ~ water, H haystack (must survive in "protect" fights)
// me: where your creatures start (team order; the 4th spot is for co-op teams). goop: [kind, x, y].
// coopGoop: one more goop when the team has 4 creatures. spawn: { turn: [[kind, x, y]] }
// cliff: board sides that drop away (pushed off there = gone). Other sides are fences.
// tier: 1 easy, 2 medium, 3 hard. A run is one fight from each tier, picked at random.
export const FIGHTS = [
  // ── tier 1 ──
  {
    name: "Goop in the Garden", tier: 1, turns: 3, kind: "clear",
    goal: "Survive 3 turns.", bonus: "Squash every goop.", bonusId: "clearAll",
    map: [".....", ".#...", ".....", "...#.", "....."],
    me: [[1, 3], [2, 4], [3, 2], [0, 4]],
    goop: [["biter", 1, 0], ["biter", 4, 1], ["spitter", 0, 2]], coopGoop: [["biter", 4, 4]],
  },
  {
    name: "Rocky Path", tier: 1, turns: 3, kind: "clear",
    goal: "Survive 3 turns.", bonus: "Nobody on your team gets hurt.", bonusId: "noHurt",
    map: [".#...", "...#.", "#....", "..#..", "....."],
    me: [[0, 4], [2, 4], [4, 4], [1, 3]],
    goop: [["biter", 0, 1], ["spitter", 4, 0], ["biter", 3, 2]], coopGoop: [["biter", 4, 2]],
  },
  {
    name: "Morning Dew", tier: 1, turns: 3, kind: "clear",
    goal: "Survive 3 turns. Mind the puddles: they're deep!", bonus: "Knock a goop into the water.", bonusId: "ringOut1",
    map: [".....", ".....", "..~..", ".~...", "....."],
    me: [[0, 4], [4, 4], [2, 4], [0, 3]],
    goop: [["biter", 1, 0], ["spitter", 4, 1], ["biter", 3, 2]], coopGoop: [["spitter", 0, 0]],
  },
  // ── tier 2 ──
  {
    name: "Save the Haystack", tier: 2, turns: 3, kind: "protect",
    goal: "Keep the haystack safe for 3 turns.", bonus: "Don't let the haystack get hit at all.", bonusId: "noHay",
    map: [".....", ".....", "..H..", ".#...", "....."],
    me: [[2, 3], [1, 2], [3, 2], [3, 3]],
    goop: [["biter", 0, 0], ["biter", 4, 0], ["spitter", 4, 4]], coopGoop: [["biter", 2, 0]],
    spawn: { 2: [["biter", 0, 4]] },
  },
  {
    name: "Two Haystacks", tier: 2, turns: 3, kind: "protect",
    goal: "Keep BOTH haystacks safe for 3 turns.", bonus: "Neither haystack gets hit.", bonusId: "noHay",
    map: [".....", ".H...", ".....", "...H.", "....."],
    me: [[2, 2], [0, 2], [4, 2], [2, 4]],
    goop: [["biter", 0, 0], ["spitter", 4, 0], ["biter", 4, 4]], coopGoop: [["biter", 2, 0]],
    spawn: { 2: [["biter", 0, 4]] },
  },
  {
    name: "Spitter Alley", tier: 2, turns: 4, kind: "clear",
    goal: "Survive 4 turns. Spitters hit from far away: use the rocks!", bonus: "Squash every goop.", bonusId: "clearAll",
    map: ["..#..", ".....", "#...#", ".....", "..#.."],
    me: [[0, 4], [1, 3], [3, 3], [4, 4]],
    goop: [["spitter", 0, 0], ["spitter", 4, 0], ["spitter", 2, 1], ["biter", 1, 1]], coopGoop: [["biter", 1, 0]],
    spawn: { 2: [["biter", 2, 4]], 3: [["spitter", 3, 1], ["biter", 0, 3]], 4: [["biter", 4, 3]] },
  },
  {
    name: "Cliffside", tier: 2, turns: 4, kind: "clear", cliff: ["top"],
    goal: "Survive 4 turns. The top edge is a cliff!", bonus: "Ring out 2 goop (cliff or water).", bonusId: "ringOut2",
    map: [".....", "..#..", ".....", ".~...", "....."],
    me: [[1, 4], [3, 4], [2, 3], [4, 3]],
    goop: [["biter", 1, 1], ["biter", 3, 0], ["spitter", 4, 1], ["biter", 0, 0]], coopGoop: [["spitter", 2, 0]],
    spawn: { 2: [["biter", 2, 0]], 3: [["spitter", 0, 2], ["biter", 4, 0]], 4: [["biter", 1, 0], ["biter", 3, 2]] },
  },
  // ── tier 3 ──
  {
    name: "Pond Push", tier: 3, turns: 4, kind: "clear", cliff: ["right"],
    goal: "Survive 4 turns. The right edge is a cliff, and the pond is deep!", bonus: "Ring out 2 goop (pond or cliff).", bonusId: "ringOut2",
    map: [".....", "..~..", "..~..", ".....", "#...."],
    me: [[0, 2], [1, 4], [1, 0], [0, 0]],
    goop: [["biter", 3, 1], ["biter", 3, 3], ["spitter", 4, 0], ["biter", 4, 4], ["spitter", 0, 4]], coopGoop: [["biter", 2, 3]],
    spawn: { 2: [["biter", 4, 2]], 3: [["biter", 3, 0], ["spitter", 2, 4]] },
  },
  {
    name: "The Swarm", tier: 3, turns: 4, kind: "clear",
    goal: "Survive 4 turns. More goop keep coming!", bonus: "Nobody on your team goes down.", bonusId: "noneDown",
    map: [".....", ".#...", ".....", "...#.", "....."],
    me: [[2, 2], [1, 2], [3, 2], [2, 3]],
    goop: [["biter", 0, 0], ["biter", 4, 4], ["spitter", 4, 0]], coopGoop: [["biter", 2, 4]],
    spawn: { 2: [["biter", 0, 4], ["spitter", 4, 2]], 3: [["biter", 2, 0], ["biter", 0, 2]], 4: [["biter", 4, 4]] },
  },
  {
    name: "Barn Raid", tier: 3, turns: 4, kind: "protect", cliff: ["right"],
    goal: "Keep the haystack safe for 4 turns. The right edge is a cliff!", bonus: "Push a goop off the cliff.", bonusId: "ringOut1",
    map: ["#....", ".....", ".H...", ".....", "....#"],
    me: [[2, 2], [1, 3], [1, 1], [0, 2]],
    goop: [["biter", 3, 1], ["biter", 3, 3], ["spitter", 4, 0]], coopGoop: [["biter", 0, 4]],
    spawn: { 2: [["biter", 4, 2]], 3: [["spitter", 3, 4], ["biter", 2, 0]] },
  },
];
export const RUN_LENGTH = 3;
// One fight from each tier, in order, picked with the run's seed.
export function pickFights(seed) {
  const r = mulberry(seed);
  return [1, 2, 3].map(t => { const ids = FIGHTS.map((f, i) => (f.tier === t ? i : -1)).filter(i => i >= 0); return ids[Math.floor(r() * ids.length)]; });
}
export const REWARDS = {
  heal:   { name: "Picnic", desc: "Every creature heals 2." },
  tough:  { name: "Tougher", desc: "One creature gets +1 max health (and heals 1).", pick: true },
  sharp:  { name: "Sharper", desc: "One creature's attack does +1 damage.", pick: true },
};

// ── Setup ─────────────────────────────────────────────────────────────────────
// team: member objects (memberFromCreature) or species names (test team).
// The goop toughen up to match your team, so the Gauntlet stays a puzzle:
// average Fight 1-3 → normal goop; 4-5 → +1 health; 6-7 → +2 health and they
// hit 1 harder; 8+ → +3 health and +1 damage. (The last fight's goop get +1 more.)
export function toughnessOf(team) {
  const f = team.map(m => m.fight || 1), avg = f.reduce((a, b) => a + b, 0) / Math.max(1, f.length);
  return avg < 4 ? 0 : Math.min(3, Math.floor((avg - 2) / 2));
}
export function newRun(team = ["pebblet", "fluffwing", "emberpup"], seed = Math.floor(Math.random() * 1e9), fights = null) {
  const members = team.map((m, i) => (typeof m === "string" ? memberFromKind(m, i) : { ...m }));
  const run = {
    phase: "fight", fight: 0, seed, fights: fights || pickFights(seed),
    team: members, tough: toughnessOf(members),
    bonuses: 0, rewardsLeft: 0, fightsWon: 0,
  };
  run.st = startFight(run, run.fights[0]);
  return run;
}

export function startFight(run, idx) {
  const F = FIGHTS[idx];
  const tiles = F.map.map(row => row.split(""));
  const st = {
    fight: idx, turn: 1, turns: F.turns, kind: F.kind, cliff: F.cliff || [], phase: "player",
    tiles: tiles.map(r => r.map(c => (c === "#" ? "rock" : c === "~" ? "water" : "grass"))),
    units: [], nextId: 1, spawns: [], events: [], stats: { ringOuts: 0, hayHit: 0, kills: 0, hurtMe: 0, downMe: 0 }, result: null,
    goopHp: (run.tough || 0) + (F.tier >= 3 ? 1 : 0), goopDmg: (run.tough || 0) >= 2 ? 1 : 0,   // toughnessOf
  };
  // haystack is an object (has health, blocks, can be pushed)
  let hays = 0;
  F.map.forEach((row, y) => row.split("").forEach((c, x) => { if (c === "H") st.units.push({ id: "hay" + hays++, side: "obj", kind: "hay", x, y, hp: 3, maxHp: 3 }); }));
  run.team.forEach((m, i) => {
    if (m.down) return;
    const [x, y] = F.me[i] || F.me[F.me.length - 1];
    st.units.push({ id: m.id, side: "me", kind: m.kind, name: m.name, traits: m.traits, x, y, hp: m.hp, maxHp: m.maxHp, bonusDmg: m.bonusDmg, moves: m.moves, power: m.power || 0, friends: m.friends || [], slot: m.slot || 0, moved: false, acted: false });
  });
  for (const [kind, x, y] of F.goop) addGoop(st, kind, x, y);
  if (run.team.length > 3) for (const [kind, x, y] of F.coopGoop || []) if (!unitAt(st, x, y)) addGoop(st, kind, x, y);
  planSpawns(st, F);
  for (const g of goops(st)) planGoop(st, g, true);
  return st;
}

function addGoop(st, kind, x, y) {
  const hp = GOOP[kind].hp + (st.goopHp || 0);
  const g = { id: "g" + st.nextId++, side: "goop", kind, x, y, hp, maxHp: hp, intent: null, moves: [GOOP[kind].attack], rooted: false };
  st.units.push(g);
  return g;
}
function planSpawns(st, F) { st.spawns = (F.spawn?.[st.turn + 1] || []).map(([kind, x, y]) => ({ kind, x, y })); }

// ── Queries ───────────────────────────────────────────────────────────────────
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const unitAt = (st, x, y) => st.units.find(u => u.x === x && u.y === y && u.hp > 0);
export const goops = (st) => st.units.filter(u => u.side === "goop" && u.hp > 0).sort((a, b) => order(a) - order(b));
export const mine = (st) => st.units.filter(u => u.side === "me" && u.hp > 0);
const order = (u) => Number(u.id.slice(1));
const tile = (st, x, y) => (inside(x, y) ? st.tiles[y][x] : "out");
const blocked = (st, x, y) => !inside(x, y) || tile(st, x, y) !== "grass" || !!unitAt(st, x, y);

// Squares a creature can walk to (orthogonal steps through open grass).
export function reach(st, u, range = MOVE) {
  const seen = new Map([[u.x + "," + u.y, 0]]), q = [[u.x, u.y, 0]], out = [];
  while (q.length) {
    const [x, y, d] = q.shift();
    if (d === range) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, k = nx + "," + ny;
      if (seen.has(k) || blocked(st, nx, ny)) continue;
      seen.set(k, d + 1); q.push([nx, ny, d + 1]); out.push({ x: nx, y: ny, d: d + 1 });
    }
  }
  return out;
}

// First thing along a line from (x,y) going dir: { x, y, what: unit|"rock"|"edge", dist }
function lineHit(st, x, y, dir) {
  const [dx, dy] = DIRS[dir];
  for (let i = 1; ; i++) {
    const nx = x + dx * i, ny = y + dy * i;
    if (!inside(nx, ny)) return { x: nx - dx, y: ny - dy, what: "edge", dist: i - 1 };
    if (tile(st, nx, ny) === "rock") return { x: nx, y: ny, what: "rock", dist: i };
    const u = unitAt(st, nx, ny);
    if (u) return { x: nx, y: ny, what: u, dist: i };
  }
}

// Where an attack in a direction would land (for drawing and tapping). mi = which of its attacks.
// (a creature without a move list falls back to its type's attack; a goop to its own)
const movesOf = (u) => (u.moves && u.moves.length ? u.moves : [MOVE_OF[u.kind] || GOOP[u.kind]?.attack].filter(Boolean));
export const moveOf = (u, mi = 0) => MOVES[movesOf(u)[mi] || movesOf(u)[0]];
export function attackTarget(st, u, dir, mi = 0) {
  const M = moveOf(u, mi);
  if (!M) return null;
  const [dx, dy] = DIRS[dir];
  if (M.shape === "adjacent") {
    const x = u.x + dx, y = u.y + dy;
    if (!inside(x, y)) return null;
    return { x, y, dir };
  }
  if (M.shape === "line") {
    const h = lineHit(st, u.x, u.y, dir);
    if (h.what === "edge") return h.dist > 0 ? { x: h.x, y: h.y, dir, empty: true } : null;
    return { x: h.x, y: h.y, dir };
  }
  if (M.shape === "charge") {
    const h = lineHit(st, u.x, u.y, dir);
    if (h.what === "edge" && h.dist === 0) return null;
    if (h.what !== "edge" && h.dist === 1) return { x: h.x, y: h.y, dir, land: { x: u.x, y: u.y } };   // hits right next to it
    const land = h.what === "edge" ? { x: h.x, y: h.y } : { x: h.x - dx, y: h.y - dy };
    return { x: h.what === "edge" ? land.x : h.x, y: h.what === "edge" ? land.y : h.y, dir, land, empty: h.what === "edge" };
  }
  return null;
}

// ── Damage and pushing ────────────────────────────────────────────────────────
function hurt(st, u, n, why) {
  if (!u || u.hp <= 0 || n <= 0) return;
  u.hp -= n;
  if (u.kind === "hay") st.stats.hayHit += n;
  if (u.side === "me") st.stats.hurtMe += n;
  st.events.push({ k: "hit", id: u.id, n, x: u.x, y: u.y, why });
  if (u.hp <= 0) { u.hp = 0; st.events.push({ k: "down", id: u.id, x: u.x, y: u.y }); if (u.side === "goop") st.stats.kills++; if (u.side === "me") st.stats.downMe++; }
}
function ringOut(st, u, x, y, how) {
  u.x = x; u.y = y; u.hp = 0; u.gone = how;
  st.events.push({ k: "ringout", id: u.id, x, y, how });
  if (u.side === "goop") { st.stats.ringOuts++; st.stats.kills++; }
  if (u.side === "me") st.stats.downMe++;
}
export function push(st, u, dir, n = 1) {
  const [dx, dy] = DIRS[dir];
  for (let i = 0; i < n && u.hp > 0; i++) {
    const nx = u.x + dx, ny = u.y + dy;
    if (!inside(nx, ny)) {
      const side = nx >= W ? "right" : nx < 0 ? "left" : ny < 0 ? "top" : "bottom";
      if (st.cliff.includes(side)) { ringOut(st, u, nx, ny, "cliff"); return; }
      st.events.push({ k: "bump", id: u.id, x: u.x, y: u.y, dir }); hurt(st, u, 1, "bump"); return;
    }
    if (tile(st, nx, ny) === "rock") { st.events.push({ k: "bump", id: u.id, x: u.x, y: u.y, dir }); hurt(st, u, 1, "bump"); return; }
    const other = unitAt(st, nx, ny);
    if (other) { st.events.push({ k: "bump", id: u.id, x: u.x, y: u.y, dir, into: other.id }); hurt(st, u, 1, "bump"); hurt(st, other, 1, "bump"); return; }
    u.x = nx; u.y = ny;
    st.events.push({ k: "slide", id: u.id, x: nx, y: ny });
    if (tile(st, nx, ny) === "water") { ringOut(st, u, nx, ny, "water"); return; }
  }
}

// A Friend or Best friend standing right next to you: your pushes go 1 further.
export function buddyNear(st, u) {
  if (!u.friends?.length) return false;
  return st.units.some(v => u.friends.includes(v.id) && v.hp > 0 && Math.abs(v.x - u.x) + Math.abs(v.y - u.y) === 1);
}
export const buddyBoost = (st, u) => (buddyNear(st, u) ? 1 : 0);

// Do an attack (yours or a goop's). Returns false if it can't be done.
export function doAttack(st, u, dir, mi = 0) {
  const t = attackTarget(st, u, dir, mi);
  if (!t) return false;
  const id = movesOf(u)[mi] || movesOf(u)[0];
  const M = MOVES[id];
  const p = mi === 0 ? (u.power || 0) : 0;                  // purebred power: main attack only
  const extra = u.bonusDmg || 0;                            // "Sharper" reward
  const shove = buddyBoost(st, u);
  st.events.push({ k: "attack", id: u.id, dir, x: t.x, y: t.y, move: id });
  if (M.shape === "charge" && (t.land.x !== u.x || t.land.y !== u.y)) { u.x = t.land.x; u.y = t.land.y; st.events.push({ k: "slide", id: u.id, x: u.x, y: u.y }); }
  const v = !t.empty && unitAt(st, t.x, t.y);
  if (!v) return true;
  const friendly = u.side !== "goop" && (v.side === "me" || v.side === "obj");
  switch (id) {
    case "bash": case "dash":
      hurt(st, v, M.dmg + p + extra, u.id); if (v.hp > 0) push(st, v, dir, M.push + shove); break;
    case "gust":
      if (extra) hurt(st, v, extra, u.id); if (v.hp > 0) push(st, v, dir, M.push + p + shove); break;
    case "snare":
      hurt(st, v, M.dmg + p + extra, u.id); if (v.hp > 0 && v.side === "goop") { v.rooted = true; st.events.push({ k: "root", id: v.id, x: v.x, y: v.y }); } break;
    case "dazzle":
      if (p + extra) hurt(st, v, p + extra, u.id);
      if (v.hp > 0 && v.side === "goop" && v.intent != null) { v.intent = (v.intent + 2) % 4; st.events.push({ k: "dazzle", id: v.id, x: v.x, y: v.y }); }
      break;
    case "splash":
      if (friendly) { const before = v.hp; v.hp = Math.min(v.maxHp, v.hp + M.heal + p); if (v.hp > before) st.events.push({ k: "heal", id: v.id, n: v.hp - before, x: v.x, y: v.y }); }
      else { if (extra) hurt(st, v, extra, u.id); if (v.hp > 0) push(st, v, (dir + 2) % 4, M.pull + shove); }
      break;
    case "zap": {
      // the bolt jumps through everything touching the first thing it hits (not back into the zapper)
      const hitList = [v], seen = new Set([v.id, u.id]);
      for (let i = 0; i < hitList.length; i++) {
        const a = hitList[i];
        for (const [dx, dy] of DIRS) { const n = unitAt(st, a.x + dx, a.y + dy); if (n && !seen.has(n.id)) { seen.add(n.id); hitList.push(n); } }
      }
      for (const a of hitList) { st.events.push({ k: "zap", id: a.id, x: a.x, y: a.y }); hurt(st, a, M.dmg + p + extra, u.id); }
      break;
    }
    case "freeze":
      if (p + extra) hurt(st, v, p + extra, u.id);
      if (v.hp > 0 && v.side === "goop") { v.rooted = true; v.intent = null; st.events.push({ k: "freeze", id: v.id, x: v.x, y: v.y }); }
      break;
    case "chomp": hurt(st, v, GOOP.biter.dmg + (st.goopDmg || 0), u.id); break;
    case "spit": hurt(st, v, GOOP.spitter.dmg + (st.goopDmg || 0), u.id); break;
    default: break;
  }
  return true;
}

// ── Your turn ─────────────────────────────────────────────────────────────────
export const clone = (st) => JSON.parse(JSON.stringify(st));
export function canMove(st, u) { return st.phase === "player" && u.side === "me" && u.hp > 0 && !u.moved && !u.acted; }
export function moveTo(st, id, x, y) {
  const u = st.units.find(v => v.id === id);
  if (!u || !canMove(st, u) || !reach(st, u).some(p => p.x === x && p.y === y)) return false;
  u.x = x; u.y = y; u.moved = true;
  st.events.push({ k: "slide", id: u.id, x, y, walk: true });
  return true;
}
export function attack(st, id, dir, mi = 0) {
  const u = st.units.find(v => v.id === id);
  if (!u || st.phase !== "player" || u.side !== "me" || u.hp <= 0 || u.acted) return false;
  if (!doAttack(st, u, dir, mi)) return false;
  u.acted = true; u.moved = true;
  checkEnd(st, false);
  return true;
}

// ── Goop turn ─────────────────────────────────────────────────────────────────
// Call endTurn once; then goopStep repeatedly (the screen animates each) until it returns false.
export function endTurn(st) {
  if (st.phase !== "player") return false;
  st.phase = "goop"; st.queue = goops(st).filter(g => g.intent != null).map(g => g.id);
  return true;
}
export function goopStep(st) {
  if (st.phase !== "goop") return false;
  while (st.queue.length) {
    const g = st.units.find(u => u.id === st.queue[0]);
    st.queue.shift();
    if (g && g.hp > 0 && g.intent != null) { doAttack(st, g, g.intent); if (checkEnd(st, false)) return false; return true; }
  }
  // all attacks done → end of turn
  if (st.turn >= st.turns) { checkEnd(st, true); return false; }
  st.turn++;
  // new goop arrive (a creature standing on the spot blocks it and takes 1)
  for (const s of st.spawns) { const occ = unitAt(st, s.x, s.y); if (occ) { hurt(st, occ, 1, "spawn"); st.events.push({ k: "blocked", x: s.x, y: s.y }); } else { const g = addGoop(st, s.kind, s.x, s.y); st.events.push({ k: "spawn", id: g.id, x: s.x, y: s.y }); } }
  planSpawns(st, FIGHTS[st.fight]);
  for (const g of goops(st)) planGoop(st, g, false);
  for (const u of mine(st)) { u.moved = false; u.acted = false; }
  st.phase = "player";
  checkEnd(st, false);
  return false;
}

// Goop AI: pick the spot (within 2 squares, or stay) and direction that hits the best target.
// Creatures and the haystack are what they want; they don't like hitting each other.
function planGoop(st, g, first) {
  const spots = [{ x: g.x, y: g.y, d: 0 }, ...(g.rooted ? [] : reach(st, g, GOOP[g.kind].move))];
  if (g.rooted) { g.rooted = false; st.events.push({ k: "unroot", id: g.id }); }
  let best = null;
  for (const p of spots) {
    if (tile(st, p.x, p.y) !== "grass") continue;
    const ox = g.x, oy = g.y; g.x = p.x; g.y = p.y;
    for (let dir = 0; dir < 4; dir++) {
      const t = attackTarget(st, g, dir);
      if (!t || t.empty) continue;
      const v = unitAt(st, t.x, t.y);
      if (!v || v === g) continue;
      let score = v.side === "me" ? 10 + (v.hp <= GOOP[g.kind].dmg + (st.goopDmg || 0) ? 3 : 0) : v.kind === "hay" ? 9 : -8;
      score -= p.d * 0.1;
      // tie-break: prefer standing nearer the middle, then the lower spot index (fixed order, no randomness)
      score -= (Math.abs(p.x - 2) + Math.abs(p.y - 2)) * 0.01;
      if (!best || score > best.score) best = { score, x: p.x, y: p.y, dir };
    }
    g.x = ox; g.y = oy;
  }
  if (best && best.score > 0) {
    if (best.x !== g.x || best.y !== g.y) { g.x = best.x; g.y = best.y; st.events.push({ k: "slide", id: g.id, x: g.x, y: g.y, walk: true }); }
    g.intent = best.dir;
  } else {
    // nothing to hit: shuffle toward the nearest creature
    const targets = [...mine(st), ...st.units.filter(u => u.kind === "hay" && u.hp > 0)];
    let step = null;
    for (const p of spots) { const dist = Math.min(...targets.map(t => Math.abs(t.x - p.x) + Math.abs(t.y - p.y))); if (!step || dist < step.dist) step = { ...p, dist }; }
    if (step && (step.x !== g.x || step.y !== g.y)) { g.x = step.x; g.y = step.y; st.events.push({ k: "slide", id: g.id, x: g.x, y: g.y, walk: true }); }
    g.intent = null;
  }
}

// ── Winning and losing ────────────────────────────────────────────────────────
function checkEnd(st, timeUp) {
  if (st.result) return true;
  const squashed = st.units.some(u => u.kind === "hay" && u.hp <= 0);
  if (!mine(st).length) { st.result = { won: false, why: "Everyone's down." }; }
  else if (st.kind === "protect" && squashed) { st.result = { won: false, why: "A haystack got squashed." }; }
  else if (!goops(st).length && !st.spawns.length && !hasLaterSpawns(st)) { st.result = { won: true, why: "All the goop are gone!" }; }
  else if (timeUp) { st.result = { won: true, why: "You held them off!" }; }
  if (st.result) { st.phase = "done"; st.result.bonus = bonusMet(st); }
  return !!st.result;
}
function hasLaterSpawns(st) { const S = FIGHTS[st.fight].spawn || {}; return Object.keys(S).some(t => Number(t) > st.turn); }
export function bonusMet(st) {
  const id = FIGHTS[st.fight].bonusId;
  if (id === "clearAll") return !goops(st).length;
  if (id === "noHay") return st.stats.hayHit === 0;
  if (id === "ringOut2") return st.stats.ringOuts >= 2;
  if (id === "ringOut1") return st.stats.ringOuts >= 1;
  if (id === "noHurt") return st.stats.hurtMe === 0;
  if (id === "noneDown") return st.stats.downMe === 0;
  return false;
}
export function bonusProgress(st) {
  const id = FIGHTS[st.fight].bonusId;
  if (id === "clearAll") return `${st.stats.kills} squashed, ${goops(st).length} left`;
  if (id === "noHay") return st.stats.hayHit ? "the haystack got hit" : "not a scratch so far";
  if (id === "ringOut2") return `${st.stats.ringOuts}/2 rung out`;
  if (id === "ringOut1") return st.stats.ringOuts ? "done!" : "not yet";
  if (id === "noHurt") return st.stats.hurtMe ? "someone got hurt" : "no scratches so far";
  if (id === "noneDown") return st.stats.downMe ? "someone went down" : "everyone's standing";
  return "";
}

// ── The run ───────────────────────────────────────────────────────────────────
// After a fight: carry health back to the team, then rewards (or the end of the run).
export function finishFight(run) {
  const st = run.st;
  if (!st.result) return false;
  for (const m of run.team) {
    const u = st.units.find(v => v.id === m.id);
    if (!u || m.down) continue;
    m.hp = Math.max(0, u.hp);
    if (m.hp <= 0) m.down = true;
  }
  if (!st.result.won) { run.phase = "lost"; return true; }
  run.fightsWon++;
  if (st.result.bonus) run.bonuses++;
  for (const m of run.team) if (!m.down && m.careHeal) m.hp = Math.min(m.maxHp, m.hp + m.careHeal);   // good carers patch themselves up
  if (run.fight >= run.fights.length - 1) { run.phase = "won"; return true; }
  run.phase = "reward"; run.rewardsLeft = st.result.bonus ? 2 : 1;
  return true;
}
export function takeReward(run, key, memberId) {
  if (run.phase !== "reward" || run.rewardsLeft <= 0) return false;
  const alive = run.team.filter(m => !m.down);
  if (key === "heal") for (const m of alive) m.hp = Math.min(m.maxHp, m.hp + 2);
  else if (key === "tough" || key === "sharp") {
    const m = alive.find(x => x.id === memberId);
    if (!m) return false;
    if (key === "tough") { m.maxHp++; m.hp = Math.min(m.maxHp, m.hp + 1); } else m.bonusDmg++;
  } else return false;
  run.rewardsLeft--;
  return true;
}
export function nextFight(run) {
  if (run.phase !== "reward") return false;
  run.fight++; run.phase = "fight"; run.rewardsLeft = 0;
  run.st = startFight(run, run.fights[run.fight]);
  return true;
}
export function retryFight(run) {
  // (testing helper / "try again" after losing the first fight: fresh run)
  return newRun(run.team.map(m => m.kind));
}

// ── What a run brings home to the farm (used by farmWorld's gauntlet_end / medal_buy) ──
export const GAUNTLET_COINS = [0, 40, 100, 200];           // by fights won (whole run: 200)
export const BONUS_COINS = 25;                               // per bonus goal
// Fight practice per minute played is about the same in every mode (~5 minutes of
// practice a minute): a Gauntlet fight takes a while to think through, so it pays 12.
export const FIGHT_XP_SECS = 12 * 60;                        // Fight practice per fight played
export const STORY_XP_SECS = 8 * 60;                         // per Story battle (about 1.5 minutes each)
export const MEDALS_FOR_WIN = 2;                             // + 1 per bonus goal
// Beating the whole run: an egg, better with more bonus goals (your first win: at least rare).
export function gauntletEgg(bonuses, firstWin) {
  const r = bonuses >= 3 ? "epic" : bonuses >= 1 ? "rare" : "uncommon";
  return firstWin && r === "uncommon" ? "rare" : r;
}
export const MEDAL_SHOP = {
  pen:       { name: "Pen spot",        cost: 3,  desc: "One more spot in the pens." },
  rare:      { name: "Rare egg",        cost: 5,  egg: "rare", desc: "Goes straight to a Hatchery." },
  epic:      { name: "Epic egg",        cost: 12, egg: "epic", desc: "Goes straight to a Hatchery." },
  legendary: { name: "Legendary egg",   cost: 25, egg: "legendary", desc: "The best eggs there are." },
};