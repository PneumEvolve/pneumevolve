// Gatekeepers: the real-time battle. No drawing in here, just the rules (drawBattle.js draws).
//
// Two sides: 0 = you (left), 1 = them (right). Each side has an army in RESERVE and creatures
// on the FIELD. The field holds at most `cap` power per side:
//   • the enemy fields up to 200 (FIELD_CAP) at a time;
//   • your cap is 200, or less if the enemy's whole army is smaller (then it's their total).
// Reinforcements: every time a side loses half its cap in power (100 when the cap is 200), it
// earns that much more to send in. If a side's field is ever empty, it can send a full cap.
//
// Creatures are placed in SQUADS (a little group of one kind). You can tap a squad and then a
// spot to send it there and hold; "Charge!" sends everyone back to fighting on their own.
// Spells cost mana (which slowly refills). Raise Dead turns fallen creatures into skeletons.
//
//   const st = newBattle({ mine, theirs, faction, seed });
//   placeSquad(st, 0, "skeleton", x, y);  autoDeploy(st, 0);  startFight(st);
//   stepBattle(st, dt);                  // every frame
//   command(st, 0, squadId, x, y);  chargeAll(st, 0);  castSpell(st, 0, "fireball", x, y);
//   st.phase: "deploy" | "fight" | "over";  st.result when over.
import { CREATURES, FIELD_CAP, HP_MUL, SPELLS, SPELL_CD, MANA_MAX, MANA_REGEN, armyPower } from "./gkData";

export const BW = 960, BH = 540;                 // the battlefield
export const TOP = 150, BOTTOM = 505;            // where creatures can stand (y)
export const ZONE = [[30, 250], [710, 930]];     // deploy / reinforcement areas (x) for each side
const CELL = 40;
const CORPSE_LIFE = 25;                          // seconds a fallen creature can still be raised

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// How many of a kind go in one squad (small ones come in bigger groups).
export const squadSize = (type) => clamp(Math.floor(24 / CREATURES[type].power), 1, 12);

export function newBattle({ mine, theirs, faction = "decaying", seed = (Math.random() * 1e9) | 0, enemyAi = true }) {
  const mp = armyPower(mine), tp = armyPower(theirs);
  const st = {
    phase: "deploy", t: 0, rand: mulberry(seed), nextId: 1,
    units: [], squads: [], proj: [], fx: [], corpses: [], events: [],
    sides: [
      { faction, reserve: { ...mine }, start: { ...mine }, cap: Math.min(FIELD_CAP, tp), points: 0, lostAcc: 0, lost: {}, raised: 0, mana: MANA_MAX, spellCd: {}, ai: false, aiT: 0 },
      { faction: "wild", reserve: { ...theirs }, start: { ...theirs }, cap: Math.min(FIELD_CAP, Math.max(tp, 1)), points: 0, lostAcc: 0, lost: {}, raised: 0, mana: 0, spellCd: {}, ai: enemyAi, aiT: 0 },
    ],
    totals: [mp, tp], result: null, grid: new Map(),
  };
  for (const s of st.sides) s.points = s.cap;
  if (enemyAi) autoDeploy(st, 1);
  return st;
}

// ── Power on the field and what you can still send ───────────────────────────
export const fieldPower = (st, side) => st.units.reduce((s, u) => s + (u.side === side && !u.raised ? CREATURES[u.type].power : 0), 0);
export function canSend(st, side) {
  const S = st.sides[side], fp = fieldPower(st, side);
  if (fp === 0) return S.cap;                                  // nobody out there: send a whole new line
  return Math.max(0, Math.min(S.points, S.cap - fp));
}
export const reserveLeft = (st, side) => Object.values(st.sides[side].reserve).reduce((a, b) => a + b, 0);

// ── Putting creatures on the field ───────────────────────────────────────────
export function placeSquad(st, side, type, x, y, want = null) {
  if (st.phase === "over") return null;
  const S = st.sides[side], D = CREATURES[type];
  if (!D || !(S.reserve[type] > 0)) return null;
  const fp = fieldPower(st, side), budget = fp === 0 ? Math.max(S.cap, D.power) : Math.min(S.points, S.cap - fp);
  const n = Math.min(S.reserve[type], want ?? squadSize(type), Math.floor(budget / D.power));
  if (n < 1) return null;
  const [x0, x1] = ZONE[side];
  x = clamp(x, x0, x1); y = clamp(y, TOP + 10, BOTTOM - 10);
  const sq = { id: st.nextId++, side, type, hold: null };
  st.squads.push(sq);
  const cols = Math.ceil(Math.sqrt(n)), gap = D.size * 2.3;
  for (let k = 0; k < n; k++) {
    const cx = (k % cols) - (cols - 1) / 2, cy = Math.floor(k / cols) - (Math.ceil(n / cols) - 1) / 2;
    st.units.push(makeUnit(st, type, side, clamp(x + cx * gap * (side ? 1 : -1), 10, BW - 10), clamp(y + cy * gap, TOP, BOTTOM), sq.id));
  }
  S.reserve[type] -= n;
  if (fp > 0 || st.phase === "fight") S.points = Math.max(0, S.points - n * D.power);
  if (st.phase === "deploy") S.points = S.cap - fieldPower(st, side);
  return sq;
}
function makeUnit(st, type, side, x, y, squad) {
  const D = CREATURES[type];
  return { id: st.nextId++, type, side, x, y, hp: D.hp * HP_MUL, maxHp: D.hp * HP_MUL, cd: st.rand() * D.cd, target: null, retarget: st.rand() * 0.4,
    squad, f: side ? -1 : 1, atkT: 0, hitT: 0, slowT: 0, hasteT: 0, rallyT: 0, lungeT: 0, lunged: false, charged: D.special === "charge", raised: false, ox: 0, oy: 0 };
}
// Before the fight: take a squad back off the field (tap it again).
export function removeSquad(st, side, squadId) {
  if (st.phase !== "deploy") return false;
  const sq = st.squads.find(q => q.id === squadId && q.side === side);
  if (!sq) return false;
  const mine = st.units.filter(u => u.squad === squadId);
  st.sides[side].reserve[sq.type] = (st.sides[side].reserve[sq.type] || 0) + mine.length;
  st.units = st.units.filter(u => u.squad !== squadId);
  st.squads = st.squads.filter(q => q !== sq);
  st.sides[side].points = st.sides[side].cap - fieldPower(st, side);
  return true;
}
export function clearField(st, side) { for (const q of st.squads.filter(q => q.side === side)) removeSquad(st, side, q.id); }
// the squad of the creature nearest (x, y), if it's close enough to count as tapping it
export function squadAt(st, side, x, y) {
  let best = null, bd = Infinity;
  for (const u of st.units) {
    if (u.side !== side) continue;
    const D = CREATURES[u.type], ly = D.fly ? 26 : 0, d = Math.hypot(u.x - x, (u.y - ly - D.size) - y);
    if (d < D.size + 14 && d < bd) { bd = d; best = u.squad; }
  }
  return best;
}
// Fill the field with a sensible line-up: tough ones in front, shooters behind, fliers in between.
export function autoDeploy(st, side) {
  const S = st.sides[side], [x0, x1] = ZONE[side];
  const front = side ? x0 + 30 : x1 - 30, back = side ? x1 - 30 : x0 + 30, mid = (front + back) / 2;
  const order = Object.keys(S.reserve).filter(t => S.reserve[t] > 0).sort((a, b) => CREATURES[b].power - CREATURES[a].power);
  let row = 0, guard = 0;
  while (guard++ < 200) {
    let placed = false;
    for (const t of order) {
      const D = CREATURES[t];
      if (!(S.reserve[t] > 0)) continue;
      const x = D.range ? back : D.fly ? mid : front;
      const y = TOP + 30 + ((row * 67) % (BOTTOM - TOP - 60));
      if (placeSquad(st, side, t, x, y)) { placed = true; row++; }
    }
    if (!placed) break;
  }
}
export function startFight(st) {
  if (st.phase !== "deploy") return;
  if (!st.units.some(u => u.side === 0)) autoDeploy(st, 0);
  st.phase = "fight";
  for (const s of st.sides) s.points = 0;                       // from now on, points come from losses
  st.events.push({ type: "sfx", s: "start" });
}

// ── Orders ───────────────────────────────────────────────────────────────────
export function command(st, side, squadId, x, y) {
  const sq = st.squads.find(q => q.id === squadId && q.side === side);
  if (!sq) return false;
  sq.hold = { x: clamp(x, 10, BW - 10), y: clamp(y, TOP, BOTTOM) };
  const mine = st.units.filter(u => u.squad === squadId);
  const cols = Math.ceil(Math.sqrt(mine.length)), gap = CREATURES[sq.type].size * 2.3;
  mine.forEach((u, k) => { u.ox = ((k % cols) - (cols - 1) / 2) * gap; u.oy = (Math.floor(k / cols) - (Math.ceil(mine.length / cols) - 1) / 2) * gap; u.target = null; });
  return true;
}
export function chargeAll(st, side) { for (const q of st.squads) if (q.side === side) q.hold = null; for (const u of st.units) if (u.side === side) u.target = null; }
export function retreat(st, side) { if (st.phase !== "over") finish(st, 1 - side, true); }

// ── Spells ───────────────────────────────────────────────────────────────────
export function castSpell(st, side, id, x, y) {
  const S = st.sides[side], P = SPELLS[id];
  if (!P || st.phase !== "fight" || S.mana < P.cost || (S.spellCd[id] || 0) > 0) return false;
  S.mana -= P.cost; S.spellCd[id] = SPELL_CD;
  const inR = (u) => (u.x - x) ** 2 + ((u.y - y) * 1.3) ** 2 < P.radius ** 2;
  if (id === "fireball") { for (const u of st.units) if (u.side !== side && inR(u)) damage(st, u, P.dmg, null, true); st.events.push({ type: "sfx", s: "boom" }); }
  if (id === "heal") for (const u of st.units) if (u.side === side && inR(u)) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * P.heal);
  if (id === "haste") for (const u of st.units) if (u.side === side && inR(u)) u.hasteT = P.secs;
  if (id === "rally") for (const u of st.units) if (u.side === side && inR(u)) { u.rallyT = P.secs; u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.2); }
  if (id === "raise") {
    const sq = { id: st.nextId++, side, type: "skeleton", hold: null };
    let n = 0;
    st.corpses = st.corpses.filter(c => {
      if (n >= P.max || st.t - c.t > CORPSE_LIFE || (c.x - x) ** 2 + ((c.y - y) * 1.3) ** 2 > P.radius ** 2) return true;
      const u = makeUnit(st, "skeleton", side, c.x, c.y, sq.id); u.raised = true; st.units.push(u); n++;
      st.fx.push({ k: "raise", x: c.x, y: c.y, t: 0 });
      return false;
    });
    if (n) { st.squads.push(sq); S.raised += n; }
  }
  st.fx.push({ k: id, x, y, r: P.radius, t: 0 });
  if (id !== "fireball") st.events.push({ type: "sfx", s: "spell" });
  return true;
}

// ── The battle, one step ─────────────────────────────────────────────────────
export function stepBattle(st, dt) {
  for (const f of st.fx) f.t += dt;
  st.fx = st.fx.filter(f => f.t < 1.2);
  if (st.phase !== "fight") return;
  st.t += dt;
  for (const S of st.sides) {
    S.mana = Math.min(MANA_MAX, S.mana + MANA_REGEN * dt);
    for (const k in S.spellCd) S.spellCd[k] = Math.max(0, S.spellCd[k] - dt);
  }
  buildGrid(st);
  for (const u of st.units) stepUnit(st, u, dt);
  separate(st);
  stepProj(st, dt);
  // the fallen
  const dead = st.units.filter(u => u.hp <= 0);
  if (dead.length) {
    for (const u of dead) {
      const S = st.sides[u.side], p = CREATURES[u.type].power;
      if (!u.raised) { S.lost[u.type] = (S.lost[u.type] || 0) + 1; S.lostAcc += p; }
      st.corpses.push({ x: u.x, y: u.y, type: u.type, side: u.side, t: st.t });
    }
    st.units = st.units.filter(u => u.hp > 0);
    if (st.corpses.length > 260) st.corpses.splice(0, st.corpses.length - 260);
    st.events.push({ type: "sfx", s: "ko" });
    for (const S of st.sides) {                                 // reinforcements earned
      const step = Math.max(1, S.cap / 2);
      while (S.lostAcc >= step) { S.lostAcc -= step; S.points += step; if (S === st.sides[0]) st.events.push({ type: "reinforce" }); }
    }
  }
  // the enemy sends its reinforcements by itself
  for (let side = 0; side < 2; side++) {
    const S = st.sides[side];
    if (!S.ai) continue;
    S.aiT -= dt;
    if (S.aiT > 0 || reserveLeft(st, side) === 0) continue;
    const can = canSend(st, side);
    const types = Object.keys(S.reserve).filter(t => S.reserve[t] > 0 && CREATURES[t].power <= can);
    if (!types.length) continue;
    const t = types[Math.floor(st.rand() * types.length)], D = CREATURES[t];
    const [x0, x1] = ZONE[side];
    placeSquad(st, side, t, D.range ? (side ? x1 : x0) : (side ? x0 + 20 : x1 - 20), TOP + 20 + st.rand() * (BOTTOM - TOP - 40));
    S.aiT = 0.6;
  }
  // is it over?
  for (let side = 0; side < 2; side++) {
    if (!st.units.some(u => u.side === side) && reserveLeft(st, side) === 0) return finish(st, 1 - side, false);
  }
}

function buildGrid(st) {
  const g = st.grid; g.clear();
  for (const u of st.units) {
    const k = ((u.x / CELL) | 0) + ((u.y / CELL) | 0) * 1000;
    let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(u);
  }
}
function nearestEnemy(st, u, maxR = Infinity, cx = u.x, cy = u.y) {
  let best = null, bd = maxR * maxR;
  const R = Math.min(4, Math.ceil(maxR / CELL));
  const gx = (cx / CELL) | 0, gy = (cy / CELL) | 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const a = st.grid.get(gx + dx + (gy + dy) * 1000);
    if (a) for (const o of a) if (o.side !== u.side && o.hp > 0) { const d = (o.x - cx) ** 2 + (o.y - cy) ** 2; if (d < bd) { bd = d; best = o; } }
  }
  if (!best && !Number.isFinite(maxR)) for (const o of st.units) if (o.side !== u.side && o.hp > 0) { const d = (o.x - cx) ** 2 + (o.y - cy) ** 2; if (d < bd) { bd = d; best = o; } }
  return best;
}
const reachOf = (u, o) => (CREATURES[u.type].range || 0) + CREATURES[u.type].size + CREATURES[o.type].size + 4;

function stepUnit(st, u, dt) {
  const D = CREATURES[u.type];
  u.cd -= dt * (u.hasteT > 0 ? 1.5 : 1);
  u.atkT = Math.max(0, u.atkT - dt); u.hitT = Math.max(0, u.hitT - dt);
  u.slowT = Math.max(0, u.slowT - dt); u.hasteT = Math.max(0, u.hasteT - dt); u.rallyT = Math.max(0, u.rallyT - dt); u.lungeT = Math.max(0, u.lungeT - dt);
  if (D.regen) u.hp = Math.min(u.maxHp, u.hp + D.regen * HP_MUL * dt);
  if (D.special === "aura") { u.auraT = (u.auraT || 0) - dt; if (u.auraT <= 0) { u.auraT = 1; for (const o of st.units) if (o !== u && o.side === u.side && (o.x - u.x) ** 2 + (o.y - u.y) ** 2 < 90 * 90) o.hp = Math.min(o.maxHp, o.hp + 5 * HP_MUL); } }
  const sq = u.squad != null ? st.squads.find(q => q.id === u.squad) : null;
  const hold = sq?.hold;
  // pick a target now and then
  u.retarget -= dt;
  if (u.retarget <= 0 || (u.target && u.target.hp <= 0)) {
    u.retarget = 0.4 + st.rand() * 0.2;
    u.target = hold ? nearestEnemy(st, u, (D.range || 40) + D.size + 40, hold.x + u.ox, hold.y + u.oy) : nearestEnemy(st, u);
  }
  const o = u.target && u.target.hp > 0 ? u.target : null;
  let speed = D.speed * (u.slowT > 0 ? 0.5 : 1) * (u.hasteT > 0 ? 1.5 : 1) * (u.lungeT > 0 ? 2.6 : 1);
  if (o) {
    const dx = o.x - u.x, dy = o.y - u.y, d = Math.hypot(dx, dy) || 1, reach = reachOf(u, o);
    u.f = dx >= 0 ? 1 : -1;
    if (D.special === "lunge" && !u.lunged && d < 110) { u.lunged = true; u.lungeT = 0.35; }
    if (d > reach) { const s = Math.min(speed * dt, d - reach + 1); u.x += (dx / d) * s; u.y += (dy / d) * s; }
    else if (u.cd <= 0) attack(st, u, o);
  } else if (hold) {
    const tx = hold.x + u.ox, ty = hold.y + u.oy, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    if (d > 2) { const s = Math.min(speed * dt, d); u.x += (dx / d) * s; u.y += (dy / d) * s; u.f = dx >= 0 ? 1 : -1; }
  }
  u.x = clamp(u.x, 6, BW - 6); u.y = clamp(u.y, TOP, BOTTOM);
}

function attack(st, u, o) {
  const D = CREATURES[u.type];
  u.cd = D.cd; u.atkT = 0.22;
  const mul = u.rallyT > 0 ? 1.4 : 1;
  if (D.range && D.special !== "breath") {
    st.proj.push({ x: u.x + u.f * 8, y: u.y - 10, tx: o.x, ty: o.y, target: o, dmg: D.dmg * mul, from: u, kind: u.type === "slinger" ? "stone" : "arrow", sp: 430 });
    if (st.proj.length % 4 === 0) st.events.push({ type: "sfx", s: "shoot" });
    return;
  }
  let dmg = D.dmg * mul;
  if (u.charged) { dmg *= 2; u.charged = false; }
  if (D.special === "pike" && CREATURES[o.type].size >= 14) dmg *= 1.6;
  damage(st, o, dmg, u);
  if (D.special === "web") o.slowT = 2;
  if (D.special === "slam") {                                   // the Stone Giant's slam hits everyone around its target
    for (const e of st.units) if (e !== o && e.side !== u.side && Math.hypot(e.x - o.x, e.y - o.y) < 60) damage(st, e, D.dmg * 0.6 * mul, u);
    st.fx.push({ k: "slam", x: o.x, y: o.y, t: 0 });
    st.events.push({ type: "sfx", s: "boom" });
  }
  if (D.special === "breath") {                                 // the Bone Dragon's breath hits everyone in front of it
    for (const e of st.units) if (e !== o && e.side !== u.side && (e.x - u.x) * u.f > -10 && Math.hypot(e.x - u.x, e.y - u.y) < 110) damage(st, e, D.dmg * 0.55 * mul, u);
    st.fx.push({ k: "breath", x: u.x, y: u.y, f: u.f, t: 0 });
  }
}
export function damage(st, o, dmg, from, magic = false) {
  const D = CREATURES[o.type];
  if (!magic && D.dodge && st.rand() < D.dodge) { st.fx.push({ k: "miss", x: o.x, y: o.y - 20, t: 0 }); return; }
  o.hp -= dmg * (magic ? 1 : 1 - (D.armor || 0));
  o.hitT = 0.12;
}
function stepProj(st, dt) {
  for (const p of st.proj) {
    if (p.target.hp > 0) { p.tx = p.target.x; p.ty = p.target.y; }
    const dx = p.tx - p.x, dy = p.ty - 8 - p.y, d = Math.hypot(dx, dy);
    if (d < p.sp * dt + 4) { p.done = true; if (p.target.hp > 0) damage(st, p.target, p.dmg, p.from); continue; }
    p.x += (dx / d) * p.sp * dt; p.y += (dy / d) * p.sp * dt;
  }
  st.proj = st.proj.filter(p => !p.done);
}
// Creatures push apart so they don't stack (fliers float over everyone).
function separate(st) {
  for (const [k, a] of st.grid) {
    const gx = k % 1000, gy = (k / 1000) | 0;
    for (const u of a) {
      const Du = CREATURES[u.type];
      if (Du.fly) continue;
      for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (dy === 0 && dx < 0) continue;
        const b = dx === 0 && dy === 0 ? a : st.grid.get(gx + dx + (gy + dy) * 1000);
        if (!b) continue;
        for (const v of b) {
          if (v === u || (b === a && v.id < u.id) || CREATURES[v.type].fly) continue;
          const min = (Du.size + CREATURES[v.type].size) * 0.9, ex = v.x - u.x, ey = v.y - u.y, d2 = ex * ex + ey * ey;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2), push = (min - d) / 2, wu = CREATURES[v.type].size / (Du.size + CREATURES[v.type].size);
          u.x -= (ex / d) * push * 2 * wu; u.y -= (ey / d) * push * 2 * wu;
          v.x += (ex / d) * push * 2 * (1 - wu); v.y += (ey / d) * push * 2 * (1 - wu);
        }
      }
    }
  }
}

// ── The end ──────────────────────────────────────────────────────────────────
function finish(st, winner, retreated) {
  st.phase = "over";
  const sides = st.sides.map((S, side) => {
    const survivors = { ...S.reserve };
    for (const u of st.units) if (u.side === side) survivors[u.type] = (survivors[u.type] || 0) + 1;   // (raised skeletons join you!)
    for (const k of Object.keys(survivors)) if (!survivors[k]) delete survivors[k];
    return { survivors, lost: { ...S.lost }, raised: S.raised };
  });
  st.result = { winner, retreated, time: Math.round(st.t), sides };
  st.events.push({ type: "sfx", s: winner === 0 ? "win" : "lose" });
}