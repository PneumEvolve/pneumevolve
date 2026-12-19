// src/Pages/Arcade/games/creature-crashers/ccSim.js
//
// The rules of Creature Crashers, with no drawing and no network in here (so it can
// be tested on its own). A side-scrolling brawler: walk right, the screen locks, a
// wave of barbarians comes in, beat them all, walk on. Hit things as the knight to
// fill your creature meter, then turn into a creature for a while.
//
// The world: x runs along the level, y is how far into the lane (0 back .. LANE front),
// z is height off the ground (launches, pounces, the raven flying).
//
// Who runs what (see CreatureCrashers.jsx): each device moves its OWN knight
// (stepPlayer). The host runs everything else: enemies, waves, hits (resolveHit),
// health, the creature meter and transforming.

import { HITS, KNIGHT, DASH, CREATURES, formDef, ENEMIES, LEVELS, TRANSFORM_SECS, METER_PER_DMG, BOW, WEAPONS, powerOf, knightHp, knightPower } from "./ccData";

export const VIEW_W = 960, VIEW_H = 540;
export const LANE = 150;                      // depth of the walkable lane
export const GRAV = 1500;
export const LIVES = 2;                       // extra lives per level (shared)
const DT = 1 / 60;
export { DT };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sgn = (v) => (v < 0 ? -1 : 1);
let uid = 1;

// ── Players ───────────────────────────────────────────────────────────────────
export function newPlayer(i, { lvl = 1, color = i, creature = "wolf", hat = "cap", x, evos = [] } = {}) {
  const maxHp = knightHp(lvl);
  return {
    i, x: x ?? 150 + i * 50, y: 50 + i * 50, z: 0, vz: 0, f: 1,
    hp: maxHp, maxHp, lvl, color, creature, hat,
    meter: 0, form: null, formT: 0,
    act: null, combo: -1, comboT: 0, spCd: 0, pwCd: 0, bowCd: 0,
    hurtT: 0, kx: 0, inv: 0, down: false, reviveT: 0, burrow: false,
    walk: 0, moving: false, dmgDealt: 0, flatT: 0, dashT: 0, dashCd: 0, dvx: 0, dvy: 0,
    evos: [...evos], rageT: 0, invis: false, fxp: 0, fxpId: null,   // evolved creatures; Dire Wolf rage; Ninja Hippo invisible; creature XP to hand out
  };
}
// what I am right now: null (a knight) or my creature (evolved, if it has)
export const formOf = (p) => (p.form ? formDef(p.form, p.evos) : null);
export const floorZ = (p) => { const F = formOf(p); return F && F.fly ? F.fly : 0; };

// Move my own knight for one frame. input: { left, right, up, down, atk, hvy, dash, beast, bow }
// (atk / hvy / dash / beast / bow are "just pressed this frame").
// The dash: a quick burst the way you're pushing (or facing). Nothing can hurt you mid-dash,
// so dash THROUGH a shockwave, a charge or a giant snowball.
// Returns what happened: [{ kind, x, y, z, f }] attack hits to resolve, { shoot } feathers,
// { tf: true } wants to turn into its creature.
export function stepPlayer(p, input, dt, bounds, world = null) {
  const out = [];
  const F = formOf(p);
  p.inv = Math.max(0, p.inv - dt);
  p.comboT = Math.max(0, p.comboT - dt);
  p.spCd = Math.max(0, p.spCd - dt);
  p.pwCd = Math.max(0, (p.pwCd || 0) - dt);
  p.bowCd = Math.max(0, (p.bowCd || 0) - dt);
  p.dashCd = Math.max(0, (p.dashCd || 0) - dt);
  p.rageT = Math.max(0, (p.rageT || 0) - dt);
  if (p.stalkT > 0) { p.stalkT = Math.max(0, p.stalkT - dt); p.invis = p.stalkT > 0; }   // the panther sneaking
  if (p.form) { p.formT -= dt; if (p.formT <= 0) { p.form = null; p.formT = 0; p.act = null; p.rageT = 0; p.invis = false; p.stalkT = 0; } }
  const fz = floorZ(p);

  if (p.down) { p.act = null; p.burrow = false; p.vz = 0; p.z = Math.max(0, p.z - 300 * dt); return out; }
  if (p.flatT > 0) {                                    // squished flat (the Yeti, a giant snowball): pop back up in a moment
    p.flatT = Math.max(0, p.flatT - dt); p.act = null; p.burrow = false; p.vz = 0; p.z = fz; p.moving = false; p.hurtT = 0;
    return out;
  }

  // gravity (the raven hovers at its flying height and bobs)
  if (p.z > fz || p.vz !== 0) {
    p.vz -= GRAV * dt; p.z += p.vz * dt;
    if (p.z <= fz) { p.z = fz; p.vz = 0; }
  }
  if (fz && p.z <= fz + 1) p.z = fz + Math.sin(performance_now() * 0.004 + p.i) * 4;
  const grounded = p.z <= fz + 6 && p.vz <= 0;

  // start a dash (you can cancel a sword combo into one, but not a power or a special)
  if (input.dash && p.dashCd <= 0 && !(p.dashT > 0) && p.hurtT <= 0 && grounded && (!p.act || p.act.slot === "light" || p.act.slot === "bow")) {
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0), my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (!mx && !my) mx = p.f;
    const n = Math.hypot(mx, my * 0.8) || 1;
    p.dvx = mx / n; p.dvy = (my * 0.8) / n; if (mx) p.f = mx;
    p.dashT = DASH.secs; p.dashCd = DASH.cd; p.act = null; p.burrow = false; p.invis = false; p.stalkT = 0;
  }
  if (p.dashT > 0) {                                    // mid-dash: zoom!
    const sp = DASH.speed * (F ? 0.85 : 1);
    p.dashT = Math.max(0, p.dashT - dt);
    p.x += p.dvx * sp * dt; p.y += p.dvy * sp * 0.7 * dt;
    p.moving = true; p.walk += dt * 6;
  } else if (p.hurtT > 0) {                                    // knocked back: no control for a moment
    p.hurtT -= dt; p.x += p.kx * dt; p.kx *= Math.pow(0.02, dt);
    p.act = null;
  } else if (p.act) {
    stepAct(p, dt, out, input, world);
  } else {
    // walk
    const sp = (F ? F.speed : KNIGHT.speed) * (p.rageT > 0 ? 1.25 : 1);
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0), my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (mx || my) { const n = Math.hypot(mx, my * 0.7) || 1; p.x += (mx / n) * sp * dt; p.y += ((my * 0.7) / n) * sp * dt; }
    if (mx) p.f = mx;
    p.moving = !!(mx || my);
    if (p.moving) p.walk += dt * (sp / 60);
    // attacks
    if (input.atk) {
      const list = F ? F.light : KNIGHT.light;
      const idx = p.comboT > 0 ? (p.combo + 1) % list.length : 0;
      p.combo = idx; start(p, "light", list[idx]);
    } else if (input.hvy) {
      if (!F) { if (p.pwCd <= 0) { const P = powerOf(p.color); start(p, "power", P); p.pwCd = P.cd; } }
      else if (p.spCd <= 0) { start(p, "special", F.special); p.spCd = F.special.cd; }
    } else if (input.bow && !F && p.bowCd <= 0) {
      start(p, "bow", BOW); p.bowCd = BOW.cd;
    }
    if (input.beast && !p.form && p.meter >= 100) out.push({ tf: true });
  }
  // a combo press during the end of a light hit chains straight into the next one
  if (input.atk && p.act && p.act.slot === "light" && p.act.t > p.act.def.dur * 0.55 && p.hurtT <= 0) {
    const list = F ? F.light : KNIGHT.light;
    if (list.length > 1) { const idx = (p.combo + 1) % list.length; p.combo = idx; start(p, "light", list[idx]); }
  }
  p.x = clamp(p.x, bounds.x0, bounds.x1);
  p.y = clamp(p.y, 0, LANE);
  return out;
}
// (performance.now only exists in browsers/node 16+; tests run in node, which has it)
const performance_now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function start(p, slot, def) {
  if (slot === "light" && p.rageT > 0) def = { ...def, dur: def.dur * 0.45, hits: def.hits.map(h => h * 0.45) };   // RAGE: swipes come super fast
  p.act = { slot, def, t: 0, done: 0, every: 0 };
  if (def.leap) { p.vz = def.leap; p.z += 1; }
  if (def.burrow) { p.burrow = true; }
  if (def.rage) p.rageT = def.rage;
  if (def.stalk) { p.stalkT = def.stalk; p.invis = true; }
  if (def.blink) p.invis = true;
  p.moving = false;
}
function stepAct(p, dt, out, input = {}, world = null) {
  const a = p.act, d = a.def;
  a.t += dt;
  if (d.blink && !a.blinked && a.t >= 0.2) {             // Shadow Strike: pop up right behind the nearest enemy
    a.blinked = true;
    let best = null;
    for (const e of world?.enemies || []) if (e.s !== "dead" && Math.abs(e.x - p.x) < 520 && (!best || Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < Math.abs(best.x - p.x) + Math.abs(best.y - p.y))) best = e;
    if (best) { const back = -(best.f || 1); p.x = best.x + back * 50; p.y = best.y; p.f = -back; }
  }
  if (d.move) p.x += p.f * d.move * dt;
  if (d.steer) {                                        // (the land shark steers while it's underground)
    const sp = KNIGHT.speed * d.steer, mx = (input.right ? 1 : 0) - (input.left ? 1 : 0), my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    p.x += mx * sp * dt; p.y += my * sp * 0.7 * dt; if (mx) p.f = mx;
  }
  const hit = (kind) => {
    const ev = { kind, x: p.x, y: p.y, z: p.z, f: p.f };
    if (p.stalkT > 0 && a.slot === "light") { ev.amb = 1; p.stalkT = 0; p.invis = false; }   // the panther's sneak attack: TRIPLE damage
    out.push(ev);
  };
  if (d.hits) while (a.done < d.hits.length && a.t >= d.hits[a.done]) {
    if (d.shoot) out.push({ shoot: d.shoot, x: p.x, y: p.y, z: p.z, f: p.f });
    else if (d.arrow) out.push({ arrow: 1, kind: d.kind, x: p.x, y: p.y, z: p.z, f: p.f });
    else if (d.wave) out.push({ wave: 1, kind: d.kind, x: p.x, y: p.y, z: p.z, f: p.f });
    else if (d.bolt) out.push({ bolt: d.bolt, range: d.range, kind: d.kind, x: p.x, y: p.y, z: p.z, f: p.f });
    else if (d.fireball) out.push({ fireball: d.fireball === true ? 1 : d.fireball, kind: d.kind, x: p.x, y: p.y, z: p.z, f: p.f });
    else if (d.meteor) out.push({ meteor: d.meteor, kind: d.kind, x: p.x, y: p.y, z: p.z, f: p.f });
    else { if (d.blink) p.invis = false; hit(d.kind); }
    a.done++;
  }
  if (d.every) { a.every += dt; while (a.every >= d.every) { a.every -= d.every; hit(d.kind); } }
  if (a.t >= d.dur) {
    if (d.end) hit(d.end);
    if (d.burrow) p.burrow = false;
    if (d.blink) p.invis = false;
    if (a.slot === "light") p.comboT = 0.4;
    p.act = null;
  }
}

// Whatever a knight's move does when it lands (the host runs this for every knight).
// Returns true if it hit something (for the "crack" sound).
export function playerEvent(st, p, ev) {
  if (!p || p.down) return false;
  if (ev.tf) return transform(p);
  if (ev.shoot) { shoot(st, p, ev); return false; }
  if (ev.arrow) { st.proj.push({ id: uid++, kind: "parrow", owner: p.i, x: ev.x + ev.f * 26, y: ev.y, z: Math.max(30, ev.z + 34), vx: ev.f * 680, life: 1.1 }); st.events.push({ type: "sfx", s: "arrow" }); return false; }
  if (ev.wave) { st.proj.push({ id: uid++, kind: "wave", owner: p.i, x: ev.x + ev.f * 30, y: ev.y, z: 0, vx: ev.f * 470, life: 1.0, hit: {} }); st.events.push({ type: "sfx", s: "splash" }); return false; }
  if (ev.bolt) {                                          // lightning: the nearest few enemies in front
    const H = HITS[ev.kind];
    const targets = st.enemies.filter(e => e.s !== "dead" && e.s !== "down" && (e.x - ev.x) * ev.f > -20 && (e.x - ev.x) * ev.f < ev.range && Math.abs(e.y - ev.y) < 80)
      .sort((a, b) => Math.abs(a.x - ev.x) - Math.abs(b.x - ev.x)).slice(0, ev.bolt);
    for (const e of targets) { st.fx.push({ k: "bolt", x: e.x, y: e.y, z: 0, t: 0 }); hitEnemy(st, p, e, H, { x: e.x - ev.f * 10, f: ev.f }, knightPower(p.lvl)); }
    st.events.push({ type: "sfx", s: "zap" });
    if (!targets.length) st.fx.push({ k: "bolt", x: ev.x + ev.f * 160, y: ev.y, z: 0, t: 0 });
    return targets.length > 0;
  }
  if (ev.fireball) {                                      // the Phoenix's fireball, or Cerberus's three (one from each head)
    const n = ev.fireball;
    for (let k = 0; k < n; k++) st.proj.push({ id: uid++, kind: n > 1 ? "sfireball" : "fireball", boom: ev.kind, owner: p.i, x: ev.x + ev.f * 30, y: clamp(ev.y + (k - (n - 1) / 2) * 36, 0, LANE), z: Math.max(30, ev.z + 20), vx: ev.f * 520, life: 1.4 });
    st.events.push({ type: "sfx", s: "fire" }); return false;
  }
  if (ev.meteor) {                                        // the Elder Dragon's Meteor Rain: a flaming rock falls on each of the nearest enemies
    const near = st.enemies.filter(e => e.s !== "dead" && e.x > st.camX - 20 && e.x < st.camX + VIEW_W + 20)
      .sort((a, b) => Math.abs(a.x - ev.x) - Math.abs(b.x - ev.x)).slice(0, ev.meteor);
    for (let k = 0; k < ev.meteor; k++) {
      const e = near[k], x = e ? e.x : ev.x + ev.f * (120 + k * 110), y = e ? e.y : clamp(ev.y + (k % 2 ? 40 : -40), 0, LANE);
      st.proj.push({ id: uid++, kind: "meteor", boom: ev.kind, owner: p.i, x: x - ev.f * 60, y, z: 440 + k * 70, vx: ev.f * 80, vz: -760, life: 3 });
    }
    st.events.push({ type: "sfx", s: "fire" }); return false;
  }
  if (ev.kind === "cb2_sp") { st.fx.push({ k: "firering", x: ev.x, y: ev.y, z: 0, t: 0 }); st.events.push({ type: "sfx", s: "boom" }); }
  if (ev.kind === "s2_sp") { st.fx.push({ k: "quake", x: ev.x, y: ev.y, z: 0, t: 0 }); st.events.push({ type: "sfx", s: "boom" }); }
  if (ev.kind === "b2_sp") st.fx.push({ k: "slash", x: ev.x + ev.f * 60, y: ev.y, z: 50, t: 0, f: ev.f });
  if (ev.kind === "h2_sp") st.fx.push({ k: "hit", x: ev.x + ev.f * 50, y: ev.y, z: 50, t: 0, big: true });
  if (ev.kind === "o_flame") st.fx.push({ k: "flame", x: ev.x + ev.f * 46, y: ev.y, z: 34, t: 0, f: ev.f });
  if (ev.kind === "g_spear") st.fx.push({ k: "thrust", x: ev.x + ev.f * 60, y: ev.y, z: 34, t: 0, f: ev.f });
  return resolveHit(st, p, ev) > 0;
}

// Knocked back (on whichever device owns that knight).
export function applyKnock(p, kx, kz, flat) {
  if (!p) return;
  if (flat) { p.flatT = flat; p.hurtT = 0; p.kx = 0; p.act = null; p.burrow = false; return; }
  p.hurtT = 0.32; p.kx = kx; p.act = null; p.burrow = false; p.invis = false;
  if (kz) { p.vz = kz; p.z += 1; }
}

// Turn into the chosen creature (host decides; needs a full meter).
export function transform(p) {
  if (p.form || p.meter < 100 || p.down || !CREATURES[p.creature]) return false;
  p.rageT = 0; p.invis = false;
  p.form = p.creature; p.formT = TRANSFORM_SECS; p.meter = 0; p.act = null; p.spCd = 0.4;
  return true;
}

// ── A level ───────────────────────────────────────────────────────────────────
export function newGame(levelIdx, players, opts = {}) {
  const L = LEVELS[levelIdx];
  const n = players.length;
  return {
    level: levelIdx, len: L.len, phase: "play", t: 0,
    players,
    enemies: [], proj: [], drops: [], fx: [], events: [],
    camX: 0, lock: null, wave: 0, spawnQ: [], go: 0, exit: false, bossDead: false,
    lives: LIVES, upT: 0,                                // if everyone's knocked out, a life gets you all back up
    huts: (L.huts || []).map((x, k, all) => ({ x, hp: hutHp(L, k === all.length - 1), maxHp: hutHp(L, k === all.length - 1), big: k === all.length - 1 })),
    village: L.protect ? L.protect.hp : 0, villageMax: L.protect ? L.protect.hp : 0,
    haz: [], rollT: 3, banner: null, failWhy: null,
    hpMul: (L.tough || 1) * (1 + 0.5 * (n - 1)), dmgMul: 1 + 0.1 * levelIdx,
    rand: opts.rand || Math.random,
  };
}

const hutHp = (L, big) => (L.protect ? (big ? 60 : 32) : 0);

// side: -1 walks in from the left, 1 from the right.  pop: bursts out of the snow on screen instead (an ambush!)
export function spawnEnemy(st, type, side, opts = {}) {
  const D = ENEMIES[type];
  let x = side < 0 ? st.camX - 70 : st.camX + VIEW_W + 70;
  if (opts.pop) {
    x = st.camX + 110 + st.rand() * (VIEW_W - 220);
    for (const p of st.players) if (p && Math.abs(p.x - x) < 110) x += (x > p.x ? 1 : -1) * 150;
    x = clamp(x, st.camX + 60, st.camX + VIEW_W - 60);
  }
  const e = {
    id: uid++, type, x, y: 20 + st.rand() * (LANE - 40), z: 0, vz: 0, vx: 0, f: -side,
    hp: Math.round(D.hp * st.hpMul), maxHp: Math.round(D.hp * st.hpMul),
    s: "walk", t: 0, cd: 0.6 + st.rand() * 1.2, stun: 0, hitBy: {}, flash: 0, gone: 0,
    special: 6 + st.rand() * 2, slam: 10, summoned: 0, hitP: {}, raid: !!opts.raid, dash: 0,
  };
  if (opts.pop) { e.s = "pop"; e.z = 1; e.vz = 520; e.f = sgn((st.players[0]?.x ?? x) - x); st.fx.push({ k: "snow", x, y: e.y, z: 0, t: 0, big: 1 }); }
  st.enemies.push(e);
  return e;
}

// The camera, the waves and the level's end.
function stepWaves(st, dt) {
  const L = LEVELS[st.level];
  const up = st.players.filter(p => !p.down);
  const xs = (up.length ? up : st.players).map(p => p.x);
  const maxX = Math.max(...xs), minX = Math.min(...xs);
  if (st.lock == null) {
    const want = clamp(Math.min(maxX - VIEW_W * 0.5, minX - 40), st.camX, st.len - VIEW_W);
    st.camX += (want - st.camX) * Math.min(1, dt * 6);
    const w = L.waves[st.wave];
    if (w && maxX >= w.at) {
      st.lock = clamp(w.at - VIEW_W * 0.45, st.camX, st.len - VIEW_W);
      // on a protect level every other fighter is a raider who runs for the huts
      w.foes.forEach((type, k) => st.spawnQ.push({ type, side: w.boss ? 1 : (k % 2 ? -1 : 1), t: (w.ambush ? 0.15 : 0.4) + k * (w.ambush ? 0.25 : 0.7),
        pop: !!w.ambush, raid: !!L.protect && !w.boss && !ENEMIES[type].ranged && k % 2 === 0 }));
      st.go = 0;
      st.events.push({ type: "sfx", s: w.boss ? "boss" : "wave" });
      if (w.ambush) banner(st, "AMBUSH!", "#ff8a5a");
      else if (w.boss) banner(st, ENEMIES[w.foes[0]].name + "!", "#ffd65a");
      else if (L.protect && st.wave === 0) banner(st, "Protect the huts!", "#9fd8ff");
    }
  } else {
    st.camX += (st.lock - st.camX) * Math.min(1, dt * 4);
    for (const q of st.spawnQ) q.t -= dt;
    // a safety net: if the only enemies left are stuck off the screen (or broken), after a
    // few seconds bring them back on screen (or clear them), so a wave can never get stuck
    const left = st.enemies.filter(e => e.s !== "dead");
    const lost = (e) => !Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.z) || !Number.isFinite(e.hp) || e.x < st.camX - 20 || e.x > st.camX + VIEW_W + 20;
    if (!st.spawnQ.length && left.length && left.every(lost)) {
      st.stuckT = (st.stuckT || 0) + dt;
      if (st.stuckT > 4) {
        st.stuckT = 0;
        for (const e of left) {
          if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.hp)) { e.hp = 0; e.s = "dead"; e.t = 0; e.x = st.camX + VIEW_W / 2; e.y = LANE / 2; e.z = 0; e.vx = e.vz = 0; e.gone = 1; continue; }
          e.x = clamp(e.x, st.camX + 60, st.camX + VIEW_W - 60); e.z = Number.isFinite(e.z) ? e.z : 0; e.vx = 0;
        }
      }
    } else st.stuckT = 0;
    while (st.spawnQ.length && st.spawnQ[0].t <= 0) { const q = st.spawnQ.shift(); spawnEnemy(st, q.type, q.side, q); if (q.pop) st.events.push({ type: "sfx", s: "pop" }); }
    if (!st.spawnQ.length && !st.enemies.some(e => e.s !== "dead")) {
      st.lock = null; st.wave++;
      if (st.wave >= L.waves.length) { st.exit = true; st.exitT = 2.2; if (L.waves[L.waves.length - 1].boss) finish(st); }
      else st.go = 3;
      st.events.push({ type: "sfx", s: "go" });
    }
  }
  st.go = Math.max(0, st.go - dt);
  if (st.exit && st.phase === "play") {                // every wave beaten: done (no need to find the flag)
    st.exitT = (st.exitT ?? 2.2) - dt;
    if (st.exitT <= 0 || maxX >= st.len - 90) finish(st);
  }
}
function banner(st, text, color) { st.banner = { text, color, t: 2.2 }; }
// creature XP becomes an event: { type: "fxp", i: which player, id: which creature, n }
export function handOutCreatureXp(st, p) {
  if (!p || !p.fxpId) return;
  const n = Math.floor(p.fxp);
  if (n >= 1) { st.events.push({ type: "fxp", i: p.i, id: p.fxpId, n }); p.fxp -= n; }
  if (!p.form) { p.fxpId = null; p.fxp = 0; }
}
function finish(st) {
  if (st.phase !== "play") return;
  for (const p of st.players) handOutCreatureXp(st, p);
  st.phase = "clear";
  st.events.push({ type: "clear" });
}

// Bounds my knight can walk in this frame.
export function boundsFor(st) {
  const cx = st.lock != null ? st.lock : st.camX;
  const right = st.lock != null ? cx + VIEW_W - 30 : st.exit ? st.len - 20 : cx + VIEW_W - 30;
  return { x0: Math.max(20, Math.min(st.camX, cx) + 30), x1: right };
}

// ── Hits ─────────────────────────────────────────────────────────────────────
// A knight's attack lands: hurt every enemy in its hitbox.
export function resolveHit(st, p, ev) {
  let H = HITS[ev.kind];
  if (!H || p.down) return 0;
  let power = p.form ? 1 + 0.05 * (p.lvl - 1) : knightPower(p.lvl);
  if (ev.amb) { power *= 3; st.fx.push({ k: "hit", x: ev.x + ev.f * 50, y: ev.y, z: 40, t: 0, big: true }); }
  if (!p.form && ev.kind.startsWith("k_")) {              // a spear reaches further, an axe hits harder
    const W = WEAPONS[powerOf(p.color).weapon] || WEAPONS.sword;
    H = { ...H, reach: H.reach + W.reach }; power *= W.dmg;
  }
  let landed = 0;
  for (const e of st.enemies) {
    if (e.s === "dead" || e.s === "down") continue;
    const D = ENEMIES[e.type];
    if (H.radius) {
      if (Math.hypot(e.x - ev.x, (e.y - ev.y) * 1.6) > H.radius || Math.abs(e.z - ev.z) > 140) continue;
    } else {
      const dx = (e.x - ev.x) * ev.f;
      if (dx < -14 || dx > H.reach + (D.big ? 26 : 0)) continue;
      if (Math.abs(e.y - ev.y) > H.band + (D.big ? 10 : 0)) continue;
      if (Math.abs(e.z - ev.z) > (H.zr || 70)) continue;
    }
    const key = `${p.i}:${ev.kind}`;
    if (H.multi) { if (st.t - (e.hitBy[key] ?? -9) < H.multi) continue; e.hitBy[key] = st.t; }
    hitEnemy(st, p, e, H, ev, power);
    landed++;
  }
  return landed;
}
function hitEnemy(st, p, e, H, ev, power) {
  const D = ENEMIES[e.type];
  H = { kx: 0, ...H };                                   // (a hit with no shove still has to be a number)
  let dmg = H.dmg * power;
  const dir = H.radius ? (sgn(e.x - ev.x)) : ev.f;
  // a shield knight blocks the knight's hits from the front (launches, hits from behind,
  // and anything a creature does get through)
  if (D.blocks && !p.form && !H.power && !H.kz && !H.radius && sgn(ev.x - e.x) === e.f && e.s !== "hurt" && e.s !== "fly" && e.s !== "wind") {
    dmg *= 0.2;
    e.x += dir * 14;
    st.fx.push({ k: "block", x: e.x - dir * 16, y: e.y, z: e.z + 34, t: 0 });
    st.events.push({ type: "sfx", s: "block" });
  } else {
    const heavy = H.kz > 0 || (H.stun || 0) >= 0.5 || dmg >= 15;
    if (D.boss) {                                         // the King can't be launched; only big hits stagger him
      e.vx = dir * H.kx * 0.15;
      if (heavy && e.s !== "charge" && e.s !== "slam") { e.stun = Math.min(0.5, H.stun || 0.35); e.s = "hurt"; e.t = 0; }
    } else if (D.armor && !heavy) {
      e.vx = dir * H.kx * 0.2;                            // a brute shrugs off little hits
    } else {
      e.vx = dir * H.kx * (D.big ? 0.45 : 1);
      if (H.kz && (H.kz > 0 || e.z > 0)) { e.vz = H.kz * (D.big ? 0.55 : 1); e.z = Math.max(e.z, 1); e.s = "fly"; }
      else { e.s = "hurt"; e.stun = Math.max(H.stun || 0.28, 0.2); }
      e.t = 0;
    }
    st.fx.push({ k: "hit", x: e.x - dir * 8, y: e.y, z: e.z + (D.big ? 50 : 34), t: 0, big: dmg >= 14 });
  }
  e.flash = 0.12;
  e.raid = false;                                        // (a raider you hit forgets the huts and comes for you)
  if (H.burn) e.dot = { k: "burn", dps: H.burn.dps, t: H.burn.secs, acc: 0, owner: p.i };
  if (H.poison) e.dot = { k: "poison", dps: H.poison.dps, t: H.poison.secs, acc: 0, owner: p.i };
  e.hp -= dmg;
  p.dmgDealt += dmg;
  if (!p.form) p.meter = Math.min(100, p.meter + dmg * METER_PER_DMG);
  else creatureXp(p, dmg);
  if (e.hp <= 0) kill(st, e, dir);
}
// a creature gets XP for the damage it does (handed out every second, see stepWorld)
function creatureXp(p, dmg) {
  if (p.fxpId && p.fxpId !== p.form) return;
  p.fxpId = p.form; p.fxp = (p.fxp || 0) + Math.max(0, dmg);
}
function kill(st, e, dir) {
  const D = ENEMIES[e.type];
  e.hp = 0; e.s = "dead"; e.t = 0; e.vz = 300; e.z = Math.max(1, e.z); e.vx = dir * 220;
  st.events.push({ type: "xp", n: D.xp, x: e.x, y: e.y });
  st.events.push({ type: "sfx", s: D.boss ? "bossdown" : "ko" });
  if (D.boss) { st.bossDead = true; for (const o of st.enemies) if (o !== e && o.s !== "dead") { o.hp = 0; o.s = "dead"; o.t = 0; o.vz = 200; o.z = 1; } }
  if (D.drop && st.rand() < D.drop) st.drops.push({ id: uid++, x: e.x, y: e.y, kind: "apple", t: 0 });
}

// Hurt a knight (host). Returns the knock to apply on that knight's own device, or null.
export function hurtPlayer(st, p, dmg, kx, kz = 0, flat = 0) {
  if (p.down || p.inv > 0 || p.burrow || p.invis || p.dashT > 0) return null;     // (you can't be hit mid-dash, underground or invisible)
  const F = formOf(p);
  dmg *= st.dmgMul * (F ? 1 - F.armor : 1);
  p.hp -= dmg; p.inv = 0.55 + flat;
  if (flat) { p.flatT = flat; st.fx.push({ k: "squish", x: p.x, y: p.y, z: 0, t: 0 }); st.events.push({ type: "sfx", s: "squish" }); }
  st.fx.push({ k: "ouch", x: p.x, y: p.y, z: p.z + 40, t: 0 });
  st.events.push({ type: "sfx", s: "ouch" });
  if (p.hp <= 0) {
    p.hp = 0; p.down = true; p.form = null; p.formT = 0; p.reviveT = 0;
    st.events.push({ type: "sfx", s: "down" });
  }
  const knock = { i: p.i, kx: F ? kx * 0.4 : kx, kz: F ? 0 : kz, fl: p.down ? 0 : flat };
  if (p.down) p.flatT = 0;
  st.events.push({ type: "knock", ...knock });
  return knock;
}

// Feathers from the raven's special.
export function shoot(st, p, ev) {
  for (let k = 0; k < ev.shoot; k++) {
    st.proj.push({ id: uid++, kind: "feather", owner: p.i, x: ev.x + ev.f * 20, y: clamp(ev.y + (k - (ev.shoot - 1) / 2) * 16, 0, LANE), z: Math.max(20, ev.z), vx: ev.f * 560, life: 1.1, dz: -ev.z / 1.1 * 0.6 });
  }
}

// ── The world, one frame (host) ───────────────────────────────────────────────
export function stepWorld(st, dt) {
  st.t += dt;
  if (st.phase !== "play") {                             // the level's over: bodies still fall and effects still fade
    stepBodies(st, dt);
    for (const f of st.fx) f.t += dt;
    st.fx = st.fx.filter(f => f.t < 0.6);
    st.proj = []; st.haz = [];
    return;
  }
  stepWaves(st, dt);
  if (st.banner) { st.banner.t -= dt; if (st.banner.t <= 0) st.banner = null; }
  st.fxT = (st.fxT || 0) + dt;
  if (st.fxT >= 1) { st.fxT = 0; for (const p of st.players) handOutCreatureXp(st, p); }
  stepRollers(st, dt);
  for (const e of st.enemies) stepDot(st, e, dt);
  for (const e of st.enemies) stepEnemy(st, e, dt);
  stepBodies(st, dt);
  stepProj(st, dt);
  // apples heal 25
  for (const d of st.drops) {
    d.t += dt;
    const p = st.players.find(q => !q.down && Math.abs(q.x - d.x) < 34 && Math.abs(q.y - d.y) < 26 && q.z < 90);
    if (p) { p.hp = Math.min(p.maxHp, p.hp + 25); d.gone = true; st.fx.push({ k: "heal", x: p.x, y: p.y, z: p.z + 60, t: 0 }); st.events.push({ type: "sfx", s: "heal" }); }
    if (d.t > 18) d.gone = true;
  }
  st.drops = st.drops.filter(d => !d.gone);
  // revive a downed partner by standing next to them
  for (const p of st.players) {
    if (!p.down) continue;
    const helper = st.players.find(q => q !== p && !q.down && Math.abs(q.x - p.x) < 70 && Math.abs(q.y - p.y) < 40);
    p.reviveT = helper ? p.reviveT + dt : Math.max(0, p.reviveT - dt * 0.5);
    if (p.reviveT >= 1.6) { p.down = false; p.hp = Math.round(p.maxHp * 0.45); p.inv = 2; p.reviveT = 0; st.events.push({ type: "sfx", s: "revive" }); st.events.push({ type: "revive", i: p.i }); }
  }
  if (st.players.every(p => p.down)) {
    if (st.lives > 0) {                                  // everyone's down: spend a life and all get back up
      st.upT += dt;
      if (st.upT >= 1.6) {
        st.lives--; st.upT = 0;
        for (const p of st.players) { p.down = false; p.hp = Math.round(p.maxHp * 0.6); p.inv = 2.5; p.reviveT = 0; st.events.push({ type: "revive", i: p.i }); }
        for (const e of st.enemies) if (e.s !== "dead" && !ENEMIES[e.type].boss) { e.vx = sgn(e.x - st.players[0].x) * 380; e.s = "hurt"; e.stun = 0.8; }
        st.events.push({ type: "sfx", s: "revive" });
      }
    } else { st.phase = "fail"; st.events.push({ type: "fail" }); }
  } else st.upT = 0;
  if (st.villageMax && st.village <= 0 && st.phase === "play") { st.phase = "fail"; st.failWhy = "village"; st.events.push({ type: "fail", why: "village" }); }
  for (const f of st.fx) f.t += dt;
  st.fx = st.fx.filter(f => f.t < 0.6);
}

// burning and poison hurt every half second
function stepDot(st, e, dt) {
  const d = e.dot;
  if (!d) return;
  if (e.s === "dead") { e.dot = null; return; }
  d.t -= dt; d.acc += dt;
  while (d.acc >= 0.5 && e.s !== "dead") {
    d.acc -= 0.5;
    const dmg = d.dps * 0.5, p = st.players[d.owner];
    e.hp -= dmg;
    if (p) { p.dmgDealt += dmg; if (!p.form) p.meter = Math.min(100, p.meter + dmg * METER_PER_DMG * 0.5); else creatureXp(p, dmg); }
    if (e.hp <= 0) kill(st, e, e.f ? -e.f : 1);
  }
  if (d.t <= 0) e.dot = null;
}

function stepBodies(st, dt) {
  for (const e of st.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.z > 0 || e.vz) {
      e.vz -= GRAV * dt; e.z += e.vz * dt;
      if (e.z <= 0) {
        e.z = 0;
        if (e.s === "fly") { e.s = "down"; e.t = 0; e.vz = 0; st.fx.push({ k: "dust", x: e.x, y: e.y, z: 0, t: 0 }); }
        else if (e.s === "dead") { e.vz = 0; }
        else e.vz = 0;
      }
    }
    e.x += e.vx * dt;
    e.vx *= Math.pow(e.z > 0 ? 0.5 : 0.006, dt);
    if (e.s === "dead") { e.t += dt; if (e.t > 1.4) e.gone = 1; }
    e.y = clamp(e.y, 0, LANE);
  }
  st.enemies = st.enemies.filter(e => !e.gone);
}

function stepProj(st, dt) {
  for (const b of st.proj) {
    b.x += b.vx * dt; b.life -= dt;
    if (b.dz) b.z = Math.max(8, b.z + b.dz * dt);
    if (b.kind === "arrow" || b.kind === "snow") {
      for (const p of st.players) {
        if (p.down || Math.abs(p.x - b.x) > 22 || Math.abs(p.y - b.y) > 18 || p.z > 110) continue;
        if (hurtPlayer(st, p, b.dmg, sgn(b.vx) * (b.kind === "snow" ? 120 : 160))) { b.life = 0; if (b.kind === "snow") st.fx.push({ k: "snow", x: b.x, y: b.y, z: b.z, t: 0 }); break; }
      }
    } else if (b.kind === "parrow") {
      const p = st.players[b.owner];
      if (!p) { b.life = 0; continue; }
      for (const e of st.enemies) {
        if (e.s === "dead" || e.s === "down" || Math.abs(e.x - b.x) > 24 || Math.abs(e.y - b.y) > 22 || e.z > 80) continue;
        hitEnemy(st, p, e, HITS.bow, { x: b.x - sgn(b.vx) * 30, f: sgn(b.vx) }, knightPower(p.lvl));
        b.life = 0; break;
      }
    } else if (b.kind === "wave") {
      const p = st.players[b.owner];
      if (!p) { b.life = 0; continue; }
      for (const e of st.enemies) {
        if (e.s === "dead" || b.hit[e.id] || Math.abs(e.x - b.x) > 34 || Math.abs(e.y - b.y) > 34 || e.z > 70) continue;
        b.hit[e.id] = 1;
        hitEnemy(st, p, e, HITS.b_wave, { x: b.x - sgn(b.vx) * 20, f: sgn(b.vx) }, knightPower(p.lvl));
        st.fx.push({ k: "splash", x: e.x, y: e.y, z: 20, t: 0 });
      }
    } else if (b.kind === "meteor") {                    // falls from the sky and explodes where it lands
      b.z += b.vz * dt;
      if (b.z <= 0) {
        const p = st.players[b.owner], H = HITS[b.boom || "dr2_meteor"], ev = { x: b.x, y: b.y, z: 0, f: sgn(b.vx) || 1 };
        if (p) for (const e of st.enemies) if (e.s !== "dead" && e.s !== "down" && Math.hypot(e.x - b.x, (e.y - b.y) * 1.6) < H.radius) hitEnemy(st, p, e, H, ev, 1 + 0.05 * (p.lvl - 1));
        st.fx.push({ k: "fireboom", x: b.x, y: b.y, z: 0, t: 0 }); st.events.push({ type: "sfx", s: "boom" });
        b.life = 0;
      }
    } else if (b.kind === "fireball" || b.kind === "sfireball") {   // the Phoenix's fireball (and Cerberus's): explodes on the first enemy it touches
      const p = st.players[b.owner];
      if (!p) { b.life = 0; continue; }
      const touch = st.enemies.some(e => e.s !== "dead" && e.s !== "down" && Math.abs(e.x - b.x) < 30 && Math.abs(e.y - b.y) < 28 && e.z < 90);
      if (touch || b.life <= 0.05) {
        const H = HITS[b.boom || "p2_fire"], ev = { x: b.x, y: b.y, z: 0, f: sgn(b.vx) };
        for (const e of st.enemies) if (e.s !== "dead" && e.s !== "down" && Math.hypot(e.x - b.x, (e.y - b.y) * 1.6) < H.radius) hitEnemy(st, p, e, H, ev, 1 + 0.05 * (p.lvl - 1));
        st.fx.push({ k: "fireboom", x: b.x, y: b.y, z: 20, t: 0 }); st.events.push({ type: "sfx", s: "boom" });
        b.life = 0;
      }
    } else if (b.kind === "feather") {
      const p = st.players[b.owner];
      for (const e of st.enemies) {
        if (e.s === "dead" || e.s === "down" || Math.abs(e.x - b.x) > 26 || Math.abs(e.y - b.y) > 22) continue;
        hitEnemy(st, p, e, { dmg: HITS.v_sp.dmg, kx: 120, stun: 0.3 }, { x: b.x, f: sgn(b.vx) }, 1 + 0.05 * (p.lvl - 1));
        b.life = 0; break;
      }
    }
  }
  st.proj = st.proj.filter(b => b.life > 0 && b.x > st.camX - 200 && b.x < st.camX + VIEW_W + 200);
}

// ── Enemy brains ─────────────────────────────────────────────────────────────
function stepEnemy(st, e, dt) {
  const D = ENEMIES[e.type];
  e.t += dt;
  if (e.s === "dead" || e.s === "fly") return;
  if (e.s === "down") { if (e.t > (D.big ? 0.5 : 0.75)) { e.s = "walk"; e.t = 0; e.cd = Math.max(e.cd, 0.4); } return; }
  if (e.s === "hurt") { e.stun -= dt; if (e.stun <= 0) { e.s = "walk"; e.t = 0; } return; }
  if (e.s === "pop") { if (e.z <= 0 && e.t > 0.25) { e.s = "walk"; e.t = 0; e.cd = Math.max(e.cd, 0.5); } return; }   // just jumped out of the snow
  const up = st.players.filter(p => !p.down);
  if (!up.length && !e.raid) return;
  if (e.raid && !D.boss) return stepRaider(st, e, D, dt);
  let tgt = up[0];
  for (const p of up) if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < Math.abs(tgt.x - e.x) + Math.abs(tgt.y - e.y)) tgt = p;
  e.cd -= dt;
  if (D.boss) return stepBoss(st, e, tgt, dt);
  if (e.s === "wind") {
    if (e.t >= D.wind) {
      if (D.ranged) {
        st.proj.push({ id: uid++, kind: D.snowball ? "snow" : "arrow", x: e.x + e.f * 24, y: e.y, z: 38, vx: e.f * (D.snowball ? 380 : 420), life: 2.4, dmg: D.dmg });
        st.events.push({ type: "sfx", s: D.snowball ? "throw" : "arrow" });
      } else {
        for (const p of up) {
          const dx = (p.x - e.x) * e.f;
          if (dx > -10 && dx < D.reach + 14 && Math.abs(p.y - e.y) < (D.big ? 34 : 24) && p.z < 46) hurtPlayer(st, p, D.dmg, e.f * (D.big ? 360 : 220), D.big ? 220 : 0);
        }
        st.events.push({ type: "sfx", s: D.big ? "smash" : "swing" });
      }
      e.s = "rest"; e.t = 0; e.cd = D.cd * (0.8 + st.rand() * 0.5);
    }
    return;
  }
  if (e.s === "rest") { if (e.t > 0.3) { e.s = "walk"; e.t = 0; } return; }
  // walk: melee foes take turns (two at a time per knight get close, the rest hang back);
  // archers keep their distance and line up a shot
  const side = sgn(e.x - tgt.x);
  let wantX, wantY = tgt.y;
  if (D.ranged) {                                       // keep back, but stay on screen (swap sides if there's no room)
    wantX = tgt.x + side * 250;
    if (wantX < st.camX + 50 || wantX > st.camX + VIEW_W - 50) wantX = tgt.x - side * 250;
    wantX = clamp(wantX, st.camX + 50, st.camX + VIEW_W - 50);
  }
  else {
    const close = st.enemies.filter(o => o.s !== "dead" && !ENEMIES[o.type].ranged && Math.abs(o.x - tgt.x) < Math.abs(e.x - tgt.x) && o !== e).length;
    const hold = close < 2 ? D.reach * 0.75 : 150 + close * 26;
    wantX = tgt.x + side * hold;
    if (close >= 2) wantY = clamp(tgt.y + ((e.id % 3) - 1) * 40, 0, LANE);
  }
  const dx = wantX - e.x, dy = wantY - e.y;
  const sp = D.speed * (e.dot?.k === "poison" ? 0.55 : 1);   // poison slows them down
  if (Math.abs(dx) > 6) e.x += sgn(dx) * Math.min(Math.abs(dx), sp * dt);
  if (Math.abs(dy) > 4) e.y += sgn(dy) * Math.min(Math.abs(dy), sp * 0.7 * dt);
  e.f = sgn(tgt.x - e.x);
  e.moving = Math.abs(dx) > 6 || Math.abs(dy) > 4;
  // stay roughly on screen (and walk in from the edges)
  e.x = clamp(e.x, st.camX - 80, st.camX + VIEW_W + 80);
  if (e.x < st.camX + 30) e.x += sp * 0.6 * dt; else if (e.x > st.camX + VIEW_W - 30) e.x -= sp * 0.6 * dt;
  const inX = Math.abs(tgt.x - e.x), inY = Math.abs(tgt.y - e.y);
  const onScreen = e.x > st.camX + 10 && e.x < st.camX + VIEW_W - 10;
  if (e.cd <= 0 && onScreen && tgt.z < 46 && (D.ranged ? inY < 16 && inX > 110 && inX < D.range : inX <= D.reach && inY < 20)) { e.s = "wind"; e.t = 0; }
  // keep foes from standing inside each other
  for (const o of st.enemies) {
    if (o === e || o.s === "dead") continue;
    const ox = e.x - o.x, oy = e.y - o.y;
    if (Math.abs(ox) < 26 && Math.abs(oy) < 14) { e.y = clamp(e.y + (oy >= 0 ? 1 : -1) * 40 * dt, 0, LANE); e.x += (ox >= 0 ? 1 : -1) * 20 * dt; }
  }
}

// ── Raiders (protect levels): run for the nearest hut on screen and smash it ──
function stepRaider(st, e, D, dt) {
  let h = null;
  for (const o of st.huts) if (o.hp > 0 && o.x > st.camX + 20 && o.x < st.camX + VIEW_W - 20 && (!h || Math.abs(o.x - e.x) < Math.abs(h.x - e.x))) h = o;
  if (!h) { e.raid = false; return; }
  e.cd -= dt;
  const side = e.x < h.x ? -1 : 1, wantX = h.x + side * 34, wantY = 6;
  if (e.s === "wind") {
    if (e.t >= D.wind) { hitHut(st, h, D.dmg); e.s = "rest"; e.t = 0; e.cd = D.cd * (0.9 + st.rand() * 0.4); }
    return;
  }
  if (e.s === "rest") { if (e.t > 0.3) { e.s = "walk"; e.t = 0; } return; }
  const dx = wantX - e.x, dy = wantY - e.y, sp = D.speed * 1.1 * (e.dot?.k === "poison" ? 0.55 : 1);
  if (Math.abs(dx) > 6) e.x += sgn(dx) * Math.min(Math.abs(dx), sp * dt);
  if (Math.abs(dy) > 4) e.y += sgn(dy) * Math.min(Math.abs(dy), sp * 0.7 * dt);
  e.moving = Math.abs(dx) > 6 || Math.abs(dy) > 4;
  e.f = sgn(h.x - e.x);
  if (!e.moving && e.cd <= 0) { e.s = "wind"; e.t = 0; }
}
export function hitHut(st, h, dmg) {
  if (h.hp <= 0 || st.phase !== "play") return;
  const was = h.hp;
  h.hp = Math.max(0, h.hp - dmg);
  st.village = Math.max(0, st.village - (was - h.hp));
  st.fx.push({ k: "chip", x: h.x, y: 0, z: 40 + st.rand() * 40, t: 0 });
  st.events.push({ type: "sfx", s: "smash" });
  if (h.hp <= 0) { st.fx.push({ k: "snow", x: h.x, y: 0, z: 0, t: 0, big: 1 }); st.events.push({ type: "sfx", s: "boom" }); banner(st, "A hut fell!", "#ff8ab8"); }
}

// ── Rolling snowballs (the Frozen Pass): they roll in from the right, after a warning ──
function stepRollers(st, dt) {
  const R = LEVELS[st.level].rollers;
  if (R && st.lock != null && st.phase === "play") {
    st.rollT -= dt;
    if (st.rollT <= 0) {
      const up = st.players.filter(p => p && !p.down), aim = up.length ? up[Math.floor(st.rand() * up.length)].y : LANE / 2;
      st.haz.push({ id: uid++, x: st.camX + VIEW_W + 70, y: clamp(aim + (st.rand() - 0.5) * 30, 14, LANE - 14), vx: -470, warn: 1.2, hit: {} });
      st.rollT = R.every * (0.8 + st.rand() * 0.5);
    }
  }
  for (const b of st.haz) {
    if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) st.events.push({ type: "sfx", s: "rumble" }); continue; }
    b.x += b.vx * dt;
    for (const p of st.players) {                        // flattens a knight (dash through it, or step out of its lane!)
      if (!p || p.down || b.hit["p" + p.i] || Math.abs(p.x - b.x) > 36 || Math.abs(p.y - b.y) > 26 || p.z > 34) continue;
      b.hit["p" + p.i] = 1;
      hurtPlayer(st, p, 12, 0, 0, 1);
    }
    for (const e of st.enemies) {                        // and bowls over enemies too!
      if (e.s === "dead" || ENEMIES[e.type].boss || b.hit[e.id] || Math.abs(e.x - b.x) > 40 || Math.abs(e.y - b.y) > 28 || e.z > 34) continue;
      b.hit[e.id] = 1;
      e.hp -= 35; e.vx = -320; e.vz = 380; e.z = 1; e.s = "fly"; e.t = 0; e.flash = 0.12; e.raid = false;
      st.fx.push({ k: "snow", x: e.x, y: e.y, z: 20, t: 0 });
      if (e.hp <= 0) kill(st, e, -1);
    }
  }
  st.haz = st.haz.filter(b => b.x > st.camX - 120);
}

// ── Bosses: the Barbarian King, the Ice Yeti, Frostfang ───────────────────────
// Big swings (the Yeti swings both bats), a rampage across the screen, and a big jump:
// the King's makes a shockwave (dash through it!), the Yeti lands right on you and squishes you
// flat (get out from under him!). They call their crew for help twice.
function stepBoss(st, e, tgt, dt) {
  const D = ENEMIES[e.type], C = D.charge, S = D.slam;
  e.special -= dt; if (S) e.slam -= dt;
  const hurtAll = (test, dmg, kx, kz, flat) => { for (const p of st.players) if (!p.down && test(p) && !e.hitP[p.i]) { if (hurtPlayer(st, p, dmg, kx(p), kz, flat)) e.hitP[p.i] = 1; } };
  const swing = (mul = 1) => {
    e.hitP = {};
    hurtAll(p => { const dx = (p.x - e.x) * e.f; return dx > -20 && dx < D.reach + 20 && Math.abs(p.y - e.y) < 40 && p.z < 50; }, D.dmg * mul, () => e.f * 380, 260);
    st.events.push({ type: "sfx", s: "smash" });
  };
  for (const [frac, k] of [[0.66, 1], [0.33, 2]]) {
    if (e.hp < e.maxHp * frac && e.summoned < k) {
      e.summoned = k;
      (D.summon[k - 1] || []).forEach((type, n) => spawnEnemy(st, type, n % 2 ? 1 : -1, { raid: st.villageMax > 0 && n % 2 === 0 && !ENEMIES[type].ranged }));   // (the Yeti's crew go for the huts)
      st.events.push({ type: "sfx", s: e.type === "alpha" ? "howl" : "horn" });
    }
  }
  switch (e.s) {
    case "wind":
      if (e.t >= D.wind) {
        swing();
        if (D.swings > 1) { e.s = "wind2"; e.t = 0; }        // the second bat is coming!
        else { e.s = "rest"; e.t = 0; e.cd = D.cd; }
      }
      return;
    case "wind2":
      if (e.t >= 0.6) { swing(0.8); e.s = "rest"; e.t = 0; e.cd = D.cd; }
      return;
    case "cwind":                                         // stomping, about to charge (Frostfang lines up each dash)
      if (e.dash > 0) { e.y += sgn(tgt.y - e.y) * Math.min(Math.abs(tgt.y - e.y), 160 * dt); e.f = sgn(tgt.x - e.x); }
      if (e.t >= (e.dash > 0 ? 0.4 : C.wind)) { e.s = "charge"; e.t = 0; e.hitP = {}; e.hutHit = {}; st.events.push({ type: "sfx", s: "charge" }); }
      return;
    case "charge": {
      e.x += e.f * C.speed * dt;
      hurtAll(p => Math.abs(p.x - e.x) < 50 && Math.abs(p.y - e.y) < 34 && p.z < 46, C.dmg, () => e.f * 420, 200);
      if (C.smashHuts) for (const h of st.huts) if (h.hp > 0 && !e.hutHit[h.x] && Math.abs(h.x - e.x) < 40) { e.hutHit[h.x] = 1; hitHut(st, h, C.smashHuts); }   // the Yeti rampages right through the huts
      if (e.t > 1.5 || e.x < st.camX + 40 || e.x > st.camX + VIEW_W - 40) {
        e.x = clamp(e.x, st.camX + 40, st.camX + VIEW_W - 40);
        if (e.dash === 0 && C.dashes > 1) e.dash = C.dashes;
        if (e.dash > 1) { e.dash--; e.s = "cwind"; e.t = 0; e.f = -e.f; }
        else { e.dash = 0; e.s = "rest"; e.t = -0.6; e.special = 7 + st.rand() * 2; }
      }
      return;
    }
    case "swind":                                         // crouching, about to jump
      if (e.t >= 0.6) { e.s = "slam"; e.t = 0; e.vz = 760; e.z = 1; e.landed = false; }
      return;
    case "slam":
      e.x += sgn(tgt.x - e.x) * Math.min(Math.abs(tgt.x - e.x), 260 * dt);
      if (S.squish) e.y += sgn(tgt.y - e.y) * Math.min(Math.abs(tgt.y - e.y), 120 * dt);
      if (e.t > 0.2 && e.z <= 0 && !e.landed) {
        e.landed = true; e.hitP = {};
        st.fx.push({ k: "wave", x: e.x, y: e.y, z: 0, t: 0, big: S.squish ? 0 : 1 });
        if (S.squish) hurtAll(p => Math.hypot(p.x - e.x, (p.y - e.y) * 1.5) < S.squish && p.z < 40, S.squishDmg, () => 0, 0, S.flat);   // SQUISH
        hurtAll(p => Math.hypot(p.x - e.x, (p.y - e.y) * 1.5) < S.shock && p.z < 16, S.shockDmg, (p) => sgn(p.x - e.x) * 300, 320);
        st.events.push({ type: "sfx", s: "boom" });
        e.s = "rest"; e.t = -0.4; e.slam = 10 + st.rand() * 3;
      }
      return;
    case "rest":
      if (e.t > 0.4) { e.s = "walk"; e.t = 0; }
      return;
    default: {
      const dx = tgt.x - e.x, dy = tgt.y - e.y;
      e.f = sgn(dx);
      if (e.special <= 0 && Math.abs(dy) < 50) { e.s = "cwind"; e.t = 0; e.dash = 0; return; }
      if (S && e.slam <= 0) { e.s = "swind"; e.t = 0; return; }
      if (Math.abs(dx) > D.reach * 0.8) e.x += sgn(dx) * D.speed * dt;
      if (Math.abs(dy) > 6) e.y += sgn(dy) * D.speed * 0.6 * dt;
      e.moving = Math.abs(dx) > D.reach * 0.8 || Math.abs(dy) > 6;
      if (e.cd <= 0 && Math.abs(dx) <= D.reach && Math.abs(dy) < 30) { e.s = "wind"; e.t = 0; }
    }
  }
}