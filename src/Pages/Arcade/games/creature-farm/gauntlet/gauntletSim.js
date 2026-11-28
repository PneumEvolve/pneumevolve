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
// A run is a chain of fights. Damage carries over; a creature that goes down is out for the run.
// Between fights you pick a reward (two picks if you hit the bonus goal).
//
// Board coordinates: x 0..4 left→right, y 0..4 top→bottom.

export const W = 5, H = 5;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];          // up, right, down, left
export const DIR_NAMES = ["up", "right", "down", "left"];
export const MOVE = 3;

// ── Your creatures (v1: same movement, different attacks) ─────────────────────
export const CREATURES = {
  pebblet:   { name: "Pebblet",   hp: 3, move: "Shell Bash", desc: "Hits the square next to it for 1 and pushes it 1.", dmg: 1 },
  fluffwing: { name: "Fluffwing", hp: 3, move: "Gust",       desc: "Blows a gust in a straight line: the first thing it reaches is pushed 2 (no damage).", dmg: 0 },
  emberpup:  { name: "Emberpup",  hp: 3, move: "Blaze Dash", desc: "Charges in a straight line until it hits something: 2 damage and a push of 1.", dmg: 2 },
};
// ── Goop ──────────────────────────────────────────────────────────────────────
export const GOOP = {
  biter:   { name: "Biter",   hp: 2, move: 2, dmg: 2, look: "goop",    desc: "Chomps the square next to it for 2." },
  spitter: { name: "Spitter", hp: 2, move: 2, dmg: 1, look: "spitter", desc: "Spits in a straight line: the first thing in the way takes 1." },
};

// ── Fights ────────────────────────────────────────────────────────────────────
// map rows: . grass, # rock, ~ water, H haystack (must survive in "protect" fights)
// me: where your creatures start (in team order). goop: [kind, x, y]. spawn: { turn: [[kind, x, y]] }
// cliff: board sides that drop away (pushed off there = gone). Other sides are fences.
export const FIGHTS = [
  {
    name: "Goop in the Garden", turns: 3, kind: "clear",
    goal: "Survive 3 turns.", bonus: "Squash every goop.", bonusId: "clearAll",
    map: [
      ".....",
      ".#...",
      ".....",
      "...#.",
      ".....",
    ],
    me: [[1, 3], [2, 4], [3, 2]],
    goop: [["biter", 1, 0], ["biter", 4, 1], ["spitter", 0, 2]],
  },
  {
    name: "Save the Haystack", turns: 3, kind: "protect",
    goal: "Keep the haystack safe for 3 turns.", bonus: "Don't let the haystack get hit at all.", bonusId: "noHay",
    map: [
      ".....",
      ".....",
      "..H..",
      ".#...",
      ".....",
    ],
    me: [[2, 3], [1, 2], [3, 2]],
    goop: [["biter", 0, 0], ["biter", 4, 0], ["spitter", 4, 4]],
    spawn: { 2: [["biter", 0, 4]] },
  },
  {
    name: "Pond Push", turns: 4, kind: "clear", cliff: ["right"],
    goal: "Survive 4 turns. The right edge is a cliff, and the pond is deep!", bonus: "Ring out 2 goop (pond or cliff).", bonusId: "ringOut2",
    map: [
      ".....",
      "..~..",
      "..~..",
      ".....",
      "#....",
    ],
    me: [[0, 2], [1, 4], [1, 0]],
    goop: [["biter", 3, 1], ["biter", 3, 3], ["spitter", 4, 0], ["biter", 4, 4], ["spitter", 0, 4]],
    spawn: { 2: [["biter", 4, 2]], 3: [["biter", 3, 0], ["spitter", 2, 4]] },
  },
];

export const REWARDS = {
  heal:   { name: "Picnic", desc: "Every creature heals 2." },
  tough:  { name: "Tougher", desc: "One creature gets +1 max health (and heals 1).", pick: true },
  sharp:  { name: "Sharper", desc: "One creature's attack does +1 damage.", pick: true },
};

// ── Setup ─────────────────────────────────────────────────────────────────────
export function newRun(team = ["pebblet", "fluffwing", "emberpup"]) {
  const run = {
    phase: "fight", fight: 0,
    team: team.map((kind, i) => ({ id: "m" + i, kind, hp: CREATURES[kind].hp, maxHp: CREATURES[kind].hp, bonusDmg: 0, down: false })),
    bonuses: 0, rewardsLeft: 0,
  };
  run.st = startFight(run, 0);
  return run;
}

export function startFight(run, idx) {
  const F = FIGHTS[idx];
  const tiles = F.map.map(row => row.split(""));
  const st = {
    fight: idx, turn: 1, turns: F.turns, kind: F.kind, cliff: F.cliff || [], phase: "player",
    tiles: tiles.map(r => r.map(c => (c === "#" ? "rock" : c === "~" ? "water" : "grass"))),
    units: [], nextId: 1, spawns: [], events: [], stats: { ringOuts: 0, hayHit: 0, kills: 0 }, result: null,
  };
  // haystack is an object (has health, blocks, can be pushed)
  F.map.forEach((row, y) => row.split("").forEach((c, x) => { if (c === "H") st.units.push({ id: "hay", side: "obj", kind: "hay", x, y, hp: 3, maxHp: 3 }); }));
  run.team.forEach((m, i) => {
    if (m.down) return;
    const [x, y] = F.me[i];
    st.units.push({ id: m.id, side: "me", kind: m.kind, x, y, hp: m.hp, maxHp: m.maxHp, bonusDmg: m.bonusDmg, moved: false, acted: false });
  });
  for (const [kind, x, y] of F.goop) addGoop(st, kind, x, y);
  planSpawns(st, F);
  for (const g of goops(st)) planGoop(st, g, true);
  return st;
}

function addGoop(st, kind, x, y) {
  const g = { id: "g" + st.nextId++, side: "goop", kind, x, y, hp: GOOP[kind].hp, maxHp: GOOP[kind].hp, intent: null };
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

// Where a creature's attack in a direction would land (for drawing and tapping).
export function attackTarget(st, u, dir) {
  const [dx, dy] = DIRS[dir];
  if (u.kind === "pebblet" || u.kind === "biter") {
    const x = u.x + dx, y = u.y + dy;
    if (!inside(x, y)) return null;
    return { x, y, dir };
  }
  if (u.kind === "fluffwing" || u.kind === "spitter") {
    const h = lineHit(st, u.x, u.y, dir);
    if (h.what === "edge") return h.dist > 0 ? { x: h.x, y: h.y, dir, empty: true } : null;
    return { x: h.x, y: h.y, dir };
  }
  if (u.kind === "emberpup") {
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
  if (u.id === "hay") st.stats.hayHit += n;
  st.events.push({ k: "hit", id: u.id, n, x: u.x, y: u.y, why });
  if (u.hp <= 0) { u.hp = 0; st.events.push({ k: "down", id: u.id, x: u.x, y: u.y }); if (u.side === "goop") st.stats.kills++; }
}
function ringOut(st, u, x, y, how) {
  u.x = x; u.y = y; u.hp = 0; u.gone = how;
  st.events.push({ k: "ringout", id: u.id, x, y, how });
  if (u.side === "goop") { st.stats.ringOuts++; st.stats.kills++; }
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

// Do an attack (yours or a goop's). Returns false if it can't be done.
export function doAttack(st, u, dir) {
  const t = attackTarget(st, u, dir);
  if (!t) return false;
  const dmg = (k) => k + (u.bonusDmg || 0);
  st.events.push({ k: "attack", id: u.id, dir, x: t.x, y: t.y });
  if (u.kind === "pebblet") { const v = unitAt(st, t.x, t.y); if (v) { hurt(st, v, dmg(1), u.id); if (v.hp > 0) push(st, v, dir, 1); } }
  else if (u.kind === "fluffwing") { const v = !t.empty && unitAt(st, t.x, t.y); if (v) { if (u.bonusDmg) hurt(st, v, u.bonusDmg, u.id); if (v.hp > 0) push(st, v, dir, 2); } }
  else if (u.kind === "emberpup") {
    if (t.land.x !== u.x || t.land.y !== u.y) { u.x = t.land.x; u.y = t.land.y; st.events.push({ k: "slide", id: u.id, x: u.x, y: u.y }); }
    const v = !t.empty && unitAt(st, t.x, t.y);
    if (v) { hurt(st, v, dmg(2), u.id); if (v.hp > 0) push(st, v, dir, 1); }
  }
  else if (u.kind === "biter") { const v = unitAt(st, t.x, t.y); if (v) hurt(st, v, GOOP.biter.dmg, u.id); }
  else if (u.kind === "spitter") { const v = !t.empty && unitAt(st, t.x, t.y); if (v) hurt(st, v, GOOP.spitter.dmg, u.id); }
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
export function attack(st, id, dir) {
  const u = st.units.find(v => v.id === id);
  if (!u || st.phase !== "player" || u.side !== "me" || u.hp <= 0 || u.acted) return false;
  if (!doAttack(st, u, dir)) return false;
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
  const spots = [{ x: g.x, y: g.y, d: 0 }, ...reach(st, g, GOOP[g.kind].move)];
  let best = null;
  for (const p of spots) {
    if (tile(st, p.x, p.y) !== "grass") continue;
    const ox = g.x, oy = g.y; g.x = p.x; g.y = p.y;
    for (let dir = 0; dir < 4; dir++) {
      const t = attackTarget(st, g, dir);
      if (!t || t.empty) continue;
      const v = unitAt(st, t.x, t.y);
      if (!v || v === g) continue;
      let score = v.side === "me" ? 10 + (v.hp <= GOOP[g.kind].dmg ? 3 : 0) : v.id === "hay" ? 9 : -8;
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
    const targets = [...mine(st), ...st.units.filter(u => u.id === "hay" && u.hp > 0)];
    let step = null;
    for (const p of spots) { const dist = Math.min(...targets.map(t => Math.abs(t.x - p.x) + Math.abs(t.y - p.y))); if (!step || dist < step.dist) step = { ...p, dist }; }
    if (step && (step.x !== g.x || step.y !== g.y)) { g.x = step.x; g.y = step.y; st.events.push({ k: "slide", id: g.id, x: g.x, y: g.y, walk: true }); }
    g.intent = null;
  }
}

// ── Winning and losing ────────────────────────────────────────────────────────
function checkEnd(st, timeUp) {
  if (st.result) return true;
  const hay = st.units.find(u => u.id === "hay");
  if (!mine(st).length) { st.result = { won: false, why: "Everyone's down." }; }
  else if (st.kind === "protect" && hay && hay.hp <= 0) { st.result = { won: false, why: "The haystack got squashed." }; }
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
  return false;
}
export function bonusProgress(st) {
  const id = FIGHTS[st.fight].bonusId;
  if (id === "clearAll") return `${st.stats.kills} squashed, ${goops(st).length} left`;
  if (id === "noHay") return st.stats.hayHit ? "the haystack got hit" : "not a scratch so far";
  if (id === "ringOut2") return `${st.stats.ringOuts}/2 rung out`;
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
  if (st.result.bonus) run.bonuses++;
  if (run.fight >= FIGHTS.length - 1) { run.phase = "won"; return true; }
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
  run.st = startFight(run, run.fight);
  return true;
}
export function retryFight(run) {
  // (testing helper / "try again" after losing the first fight: fresh run)
  return newRun(run.team.map(m => m.kind));
}