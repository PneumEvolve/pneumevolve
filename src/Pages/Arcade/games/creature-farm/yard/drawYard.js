// src/Pages/Arcade/games/creature-farm/yard/drawYard.js
//
// The Sparring Yard on the farm: the ring itself, and what's happening in it.
//   drawYardRing   the ring (part of the map: drawn under everyone)
//   yardScene      who stands where right now, their health, what they're doing
//   drawYardTop    health bars, damage numbers, move names, the countdown (on top)
// CreatureFarm draws the creatures and the rival trainer itself (so they sort
// with everyone else), using the positions from yardScene.
import { MAP } from "../farmWorld";
import { yardNow, yardOf, timeline, clock, rivalName, WARN_SECS, RESULT_SECS, INTRO_MS, ACT_MS } from "./yard";
import { SMOVES } from "../story/storySim";

const TAU = Math.PI * 2;
export const FOOT_Y = MAP.yard.y + 10;
// fighters stand in a row, facing each other: slot 0 nearest the middle
export const slotX = (side, i) => MAP.yard.x + (side === "A" ? -34 - i * 45 : 34 + i * 45);
const TRAINER = { x: MAP.yard.x + MAP.yard.w / 2 + 18, y: MAP.yard.y + 32 };

// ── the ring ──
export function drawYardRing(ctx, world, t) {
  const { x, y, w, h } = MAP.yard, x0 = x - w / 2, y0 = y - h / 2;
  ctx.save();
  // trampled sand
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.roundRect(x0 + 3, y0 + 5, w, h, 14); ctx.fill();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, "#e2c48a"); g.addColorStop(1, "#cfa966");
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(120,80,40,0.35)"; ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const sx = x0 + 20 + ((i * 97) % (w - 40)), sy = y0 + 8 + ((i * 53) % (h - 16)); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 5, sy + 1); ctx.stroke(); }
  // the middle line and the two corners (your side blue, the visitors red)
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(x, y0 + 6); ctx.lineTo(x, y0 + h - 6); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "rgba(80,150,255,0.18)"; ctx.beginPath(); ctx.roundRect(x0 + 6, y0 + 6, 40, h - 12, 8); ctx.fill();
  ctx.fillStyle = "rgba(255,90,90,0.18)"; ctx.beginPath(); ctx.roundRect(x0 + w - 46, y0 + 6, 40, h - 12, 8); ctx.fill();
  // posts and ropes
  const posts = [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h], [x, y0 - 2], [x, y0 + h + 2]];
  ctx.strokeStyle = "#f3efe6"; ctx.lineWidth = 2.2;
  for (const dy of [-10, -4]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + dy); ctx.quadraticCurveTo(x - w / 4, y0 + dy + 3, x, y0 + dy - 2); ctx.quadraticCurveTo(x + w / 4, y0 + dy + 3, x0 + w, y0 + dy);
    ctx.lineTo(x0 + w, y0 + h + dy); ctx.quadraticCurveTo(x + w / 4, y0 + h + dy + 3, x, y0 + h + dy + 2); ctx.quadraticCurveTo(x - w / 4, y0 + h + dy + 3, x0, y0 + h + dy); ctx.closePath();
    ctx.stroke();
  }
  for (const [px, py] of posts) {
    ctx.fillStyle = "#6b4426"; ctx.fillRect(px - 3, py - 16, 6, 18);
    ctx.fillStyle = px === x ? "#ffd65a" : px < x ? "#5b8cff" : "#ff6b6b"; ctx.beginPath(); ctx.arc(px, py - 17, 4, 0, TAU); ctx.fill();
  }
  // the bell (ring it to call the next rival)
  const bx = x0 - 18, by = y0 + 6;
  ctx.fillStyle = "#6b4426"; ctx.fillRect(bx - 2, by - 20, 4, 34); ctx.fillRect(bx - 2, by - 20, 12, 3);
  const sw = yardOf(world).fight ? Math.sin(t * 10) * 0.35 : 0;
  ctx.save(); ctx.translate(bx + 9, by - 17); ctx.rotate(sw);
  ctx.fillStyle = "#e8b83a"; ctx.beginPath(); ctx.moveTo(-6, 11); ctx.quadraticCurveTo(-6, 0, 0, 0); ctx.quadraticCurveTo(6, 0, 6, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b8862a"; ctx.beginPath(); ctx.arc(0, 12, 2, 0, TAU); ctx.fill();
  ctx.restore();
  // the sign
  const sx = x0 + w + 14, sy = y0 - 2;
  ctx.fillStyle = "#8a5a34"; ctx.fillRect(sx - 1.5, sy, 3, 22);
  ctx.fillStyle = "#f4e3c0"; ctx.beginPath(); ctx.roundRect(sx - 26, sy - 14, 52, 16, 4); ctx.fill();
  ctx.strokeStyle = "#8a5a34"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "#4a3018"; ctx.font = "900 8px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("SPARRING", sx, sy - 3);
  ctx.restore();
}

// ── what's in the ring right now ──
// Returns null when nothing's happening, else
// { phase, ours: { cid: { x, y, face, moving, alpha, k } }, rivals: [{ key, species, traits, x, y, face, alpha }],
//   trainer: { x, y, face, moving, name, color, say }, bars: [...], texts: [...], big, small }
// k (0..1): how far a creature of yours has walked from its job spot to the ring (the caller mixes the two)
const ease = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
export function yardScene(world, now) {
  const Y = yardOf(world), st = yardNow(world, now);
  if (st.phase === "none" || st.phase === "idle" || st.phase === "manual") {
    if (st.phase === "manual") return { phase: "manual", ours: {}, rivals: [], trainer: trainerAt(st.rv, 1, ""), bars: [], texts: [], big: null, small: "fighting it themselves" };
    return null;
  }
  const rv = st.rv;
  const sc = { phase: st.phase, ours: {}, rivals: [], trainer: null, bars: [], texts: [], big: null, small: null };
  if (st.phase === "coming") {
    const start = Math.max((Y.nextAt || now) - WARN_SECS * 1000, Y.calledAt && Y.calledAt < Y.nextAt ? Y.calledAt : -Infinity);
    const span = Math.max(1000, (Y.nextAt || now) - start), walk = ease((now - start) / Math.min(7000, span * 0.6));
    (Y.team || []).forEach((id, i) => { if (world.creatures?.[id]) sc.ours[id] = { x: slotX("A", i), y: FOOT_Y, face: 1, moving: walk < 1, alpha: 1, k: walk }; });
    rv.team.forEach((sp, i) => sc.rivals.push({ key: `rv${i}`, species: sp, traits: { hue: rv.hues?.[i] || 0 }, x: slotX("B", i), y: FOOT_Y, face: -1, alpha: walk }));
    sc.trainer = trainerAt(rv, walk, rv.hi);
    sc.big = clock(st.in);
    sc.small = `${rivalName(rv)} · Fight ${rv.lvl}`;
    return sc;
  }
  if (st.phase === "fight") {
    const f = st.fight, tl = timeline(f), ms = st.since;
    const step = tl.steps.find(s => ms < s.t1) || null;
    const prev = step ? tl.steps[tl.steps.indexOf(step) - 1] : tl.steps[tl.steps.length - 1];
    // health shows after the hit lands (40% into the move)
    const landed = step && ms >= step.t0 + (step.t1 - step.t0) * 0.4;
    const hpNow = landed ? step.hp : prev?.hp || null, downNow = landed ? step.down : prev?.down || {};
    const posOf = {};
    for (const u of tl.units) {
      let x = slotX(u.side, u.i), y = FOOT_Y;
      const face = u.side === "A" ? 1 : -1;
      // the one acting lunges at its target (or hops, for a team move)
      if (step?.act && step.act.id === u.id && step.act.move !== "stunned" && ms >= step.t0) {
        const p = Math.min(1, (ms - step.t0) / (ACT_MS * 0.8)), arc = Math.sin(p * Math.PI);
        const tg = step.act.target && tl.units.find(v => v.id === step.act.target);
        if (tg) x += (slotX(tg.side, tg.i) - x) * 0.55 * arc;
        else y -= 10 * arc;
      }
      // the ones getting hit shake
      const hitMe = landed && step.ev.some(e => e.k === "hit" && e.id === u.id) && ms < step.t0 + (step.t1 - step.t0) * 0.75;
      if (hitMe) x += Math.sin(ms / 25) * 2.5;
      const down = !!downNow[u.id], hp = hpNow ? hpNow[u.id] : u.maxHp;
      posOf[u.id] = { x, y };
      if (u.side === "A") sc.ours[u.cid] = { x, y, face, moving: false, alpha: down ? 0.35 : 1, k: 1 };
      else sc.rivals.push({ key: u.id, species: u.species, traits: u.traits, x, y, face, alpha: down ? 0.35 : 1 });
      sc.bars.push({ x: slotX(u.side, u.i), y: FOOT_Y - 42, v: hp / u.maxHp, side: u.side, down });
    }
    // what's being done, and what it did
    if (ms < INTRO_MS) { sc.big = ms > INTRO_MS - 900 ? "FIGHT!" : "Get ready..."; }
    else if (step) {
      const a = step.act, by = a && tl.units.find(v => v.id === a.id), p = posOf[a?.id];
      if (a && p) sc.texts.push({ x: p.x, y: FOOT_Y - 52, text: a.move === "stunned" ? "stunned!" : SMOVES[a.move]?.name || a.move, color: a.super ? "#ffd65a" : by?.side === "A" ? "#bcd4ff" : "#ffc4c4", size: a.super ? 14 : 11 });
      if (a?.super) sc.big = `${SMOVES[a.move]?.name || ""}!`;
      if (landed) {
        const k2 = (ms - (step.t0 + (step.t1 - step.t0) * 0.4)) / ((step.t1 - step.t0) * 0.6 + 300);
        for (const e of step.ev) {
          const q = posOf[e.id];
          if (!q) continue;
          if (e.k === "hit") sc.texts.push({ x: q.x + 8, y: FOOT_Y - 30 - k2 * 14, text: `-${e.n}`, color: e.tags?.includes("weak") ? "#ffd65a" : "#ff6b6b", size: 13, alpha: 1 - Math.max(0, k2 - 0.6) * 2 });
          if (e.k === "heal") sc.texts.push({ x: q.x, y: FOOT_Y - 8 - k2 * 10, text: `+${e.n}`, color: "#7ee081", size: 13, alpha: 1 - Math.max(0, k2 - 0.6) * 2 });
          if (e.k === "combo" && e.id !== a?.id) sc.texts.push({ x: q.x, y: FOOT_Y - 64, text: e.text, color: "#ffd65a", size: 10 });
          if (e.k === "down") sc.texts.push({ x: q.x, y: FOOT_Y - 14, text: "out!", color: "#fff", size: 11 });
        }
      }
      sc.small = `Round ${step.round}`;
    } else {
      sc.big = f.aWins ? "You win!" : `${rv.name} wins!`;
    }
    const alive = (side) => tl.units.filter(u => u.side === side && !downNow[u.id]).length;
    sc.score = [alive("A"), alive("B")];
    sc.trainer = trainerAt(rv, 1, "");
    return sc;
  }
  // result: everyone stays a moment, then your team heads back
  if (st.phase === "result") {
    const L = st.last, left = RESULT_SECS * 1000 - (now - L.t), back = ease(1 - Math.min(1, left / 3000));
    (Y.team || []).slice(0, 4).forEach((id, i) => { if (world.creatures?.[id] && !L.manual) sc.ours[id] = { x: slotX("A", i), y: FOOT_Y, face: 1, moving: back > 0 && back < 1, alpha: 1, k: 1 - back }; });
    if (!L.manual) rv.team.forEach((sp, i) => sc.rivals.push({ key: `rv${i}`, species: sp, traits: { hue: rv.hues?.[i] || 0 }, x: slotX("B", i), y: FOOT_Y, face: -1, alpha: 1 - back }));
    sc.trainer = trainerAt(rv, 1 - back, L.won ? rv.lose : "Good fight! See you next time.");
    sc.big = L.won ? `You won! +${L.coins} coins` : `${rv.name} won`;
    sc.small = L.won && L.rankUp ? "A new rival will visit next!" : L.won && L.medals ? `+${L.medals} Medals` : !L.won ? "Better luck next time" : null;
    return sc;
  }
  return null;
}
function trainerAt(rv, k, say) {
  // walks in from the trees
  const from = { x: TRAINER.x + 30, y: MAP.wildEdge + 8 };
  const kk = Math.max(0, Math.min(1, k));
  return { x: from.x + (TRAINER.x - from.x) * kk, y: from.y + (TRAINER.y - from.y) * kk, face: -1, moving: kk > 0 && kk < 1, name: rv.name, color: rv.color, say, alpha: kk <= 0 ? 0 : 1 };
}

// ── on top: bars, numbers, the countdown ──
export function drawYardTop(ctx, sc, t) {
  if (!sc) return;
  ctx.save();
  ctx.textAlign = "center";
  for (const b of sc.bars) {
    const w = 32, x = b.x - w / 2;
    ctx.globalAlpha = b.down ? 0.4 : 1;
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.beginPath(); ctx.roundRect(x - 1, b.y - 1, w + 2, 7, 3); ctx.fill();
    ctx.fillStyle = b.v > 0.5 ? "#7ee081" : b.v > 0.25 ? "#ffcf5a" : "#ff6b6b";
    ctx.beginPath(); ctx.roundRect(x, b.y, Math.max(0, w * b.v), 5, 2); ctx.fill();
    ctx.fillStyle = b.side === "A" ? "#5b8cff" : "#ff6b6b"; ctx.fillRect(x - 5, b.y, 3, 5);
  }
  ctx.globalAlpha = 1;
  for (const x of sc.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, x.alpha ?? 1));
    ctx.font = `900 ${x.size || 10}px system-ui, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(20,14,30,0.85)"; ctx.strokeText(x.text, x.x, x.y);
    ctx.fillStyle = x.color || "#fff"; ctx.fillText(x.text, x.x, x.y);
  }
  ctx.globalAlpha = 1;
  // the trainer's speech bubble
  const tr = sc.trainer;
  if (tr?.say && tr.alpha > 0 && !tr.moving) {
    ctx.font = "800 9px system-ui, sans-serif";
    const w = Math.min(170, ctx.measureText(tr.say).width + 14), bx = tr.x - 10, by = tr.y - 68;
    ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.beginPath(); ctx.roundRect(bx - w / 2, by - 12, w, 17, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx + 4, by + 5); ctx.lineTo(bx + 10, by + 11); ctx.lineTo(bx + 12, by + 5); ctx.fill();
    ctx.fillStyle = "#2a2036"; ctx.fillText(tr.say, bx, by, w - 8);
  }
  // the big line over the ring (countdown, FIGHT!, the result)
  const { x, y, h } = MAP.yard, top = y - h / 2 - 30;
  if (sc.big) {
    const pulse = sc.phase === "coming" ? 1 + Math.max(0, Math.sin(t * 6)) * 0.04 : 1;
    ctx.font = `900 ${Math.round(18 * pulse)}px system-ui, sans-serif`;
    const w = ctx.measureText(sc.big).width + 22;
    ctx.fillStyle = "rgba(20,14,30,0.82)"; ctx.beginPath(); ctx.roundRect(x - w / 2, top - 15, w, 22, 9); ctx.fill();
    ctx.fillStyle = sc.phase === "result" ? "#ffd65a" : "#fff"; ctx.fillText(sc.big, x, top + 1);
  }
  if (sc.small || sc.score) {
    const text = [sc.score ? `you ${sc.score[0]} – ${sc.score[1]} them` : null, sc.small].filter(Boolean).join(" · ");
    ctx.font = "800 9px system-ui, sans-serif";
    const w = ctx.measureText(text).width + 14, yy = sc.big ? top + 18 : top;
    ctx.fillStyle = "rgba(20,14,30,0.7)"; ctx.beginPath(); ctx.roundRect(x - w / 2, yy - 9, w, 13, 6); ctx.fill();
    ctx.fillStyle = "#e8e2f4"; ctx.fillText(text, x, yy + 1);
  }
  ctx.restore();
}

// one line for the farm's top bar / the Overview ("" = nothing to say)
export function yardHeadline(world, now) {
  const st = yardNow(world, now);
  if (st.phase === "coming") return { text: `${rivalName(st.rv)} is at the Sparring Yard! Fight in ${clock(st.in)}`, hot: true };
  if (st.phase === "fight") {
    const tl = timeline(st.fight), step = tl.steps.find(s => st.since < s.t1);
    const down = step ? step.down : tl.steps[tl.steps.length - 1]?.down || {};
    const a = tl.units.filter(u => u.side === "A" && !down[u.id]).length, b = tl.units.filter(u => u.side === "B" && !down[u.id]).length;
    return { text: `Sparring now: your team vs ${st.rv.name} (${a} – ${b}) at the Yard`, hot: true };
  }
  if (st.phase === "result") return { text: st.last.won ? `You beat ${st.rv.name}! +${st.last.coins} coins` : `${st.rv.name} won this time`, hot: false };
  if (st.phase === "manual") return { text: `Fighting ${st.rv.name} at the Sparring Yard`, hot: false };
  return null;
}