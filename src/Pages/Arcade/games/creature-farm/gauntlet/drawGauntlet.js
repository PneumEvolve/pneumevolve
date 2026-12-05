// Drawing for the Gauntlet board (canvas, everything in code).
import { drawCreature } from "../drawFarm";
import { drawGoop } from "../stampede/drawStampede";
import { SPECIES } from "../species";
import { W, H, DIRS, GOOP, attackTarget, goops } from "./gauntletSim";
import { canvasDpr } from "../perf";

const TAU = Math.PI * 2;
export const P_COL = "#ffd65a";
const OWNER_COLS = ["#ffd65a", "#6fd3ff"];             // same as the mini-game player colours

// Fit the board in the canvas, leaving a margin for the cliff edge.
export function layout(cw, ch) {
  const T = Math.floor(Math.min((cw - 24) / W, (ch - 24) / H));
  return { T, ox: Math.round((cw - T * W) / 2), oy: Math.round((ch - T * H) / 2) };
}
export const tileAt = (L, px, py) => ({ x: Math.floor((px - L.ox) / L.T), y: Math.floor((py - L.oy) / L.T) });

// view: { st, pos (shown positions by id), sel, reachable, targets, preview, hover, t, fx, mode }
export function drawBoard(cv, view) {
  if (!cv) return null;
  const dpr = canvasDpr(2);
  const cw = cv.clientWidth, ch = cv.clientHeight;
  if (!cw || !ch) return null;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = layout(cw, ch), { T, ox, oy } = L;
  const { st, t } = view;
  const shown = view.preview || st;
  const cx = (x) => ox + x * T + T / 2, cy = (y) => oy + y * T + T / 2;
  ctx.clearRect(0, 0, cw, ch);

  // cliff sides: a dark drop beyond the board
  for (const side of st.cliff) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    if (side === "right") ctx.fillRect(ox + W * T, oy - 6, 18, H * T + 12);
    if (side === "left") ctx.fillRect(ox - 18, oy - 6, 18, H * T + 12);
    if (side === "top") ctx.fillRect(ox - 6, oy - 18, W * T + 12, 18);
    if (side === "bottom") ctx.fillRect(ox - 6, oy + H * T, W * T + 12, 18);
  }
  // fence posts on the other sides
  ctx.fillStyle = "#8a5a34";
  const fence = (side) => !st.cliff.includes(side);
  if (fence("top")) ctx.fillRect(ox - 4, oy - 6, W * T + 8, 4);
  if (fence("bottom")) ctx.fillRect(ox - 4, oy + H * T + 2, W * T + 8, 4);
  if (fence("left")) ctx.fillRect(ox - 6, oy - 4, 4, H * T + 8);
  if (fence("right")) ctx.fillRect(ox + W * T + 2, oy - 4, 4, H * T + 8);

  // tiles
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = st.tiles[y][x], X = ox + x * T, Y = oy + y * T;
    ctx.fillStyle = (x + y) % 2 ? "#6fb24a" : "#78bd52";
    ctx.fillRect(X, Y, T, T);
    if (k === "water") {
      ctx.fillStyle = "#3a8fd0"; ctx.fillRect(X + 2, Y + 2, T - 4, T - 4);
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { const yy = Y + T * (0.35 + i * 0.3) + Math.sin(t * 2 + x + i) * 2; ctx.beginPath(); ctx.moveTo(X + T * 0.2, yy); ctx.quadraticCurveTo(X + T * 0.35, yy - 5, X + T * 0.5, yy); ctx.quadraticCurveTo(X + T * 0.65, yy + 5, X + T * 0.8, yy); ctx.stroke(); }
    } else if (k === "rock") {
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(X + T / 2, Y + T * 0.72, T * 0.36, T * 0.12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#9aa3ad"; ctx.beginPath(); ctx.moveTo(X + T * 0.16, Y + T * 0.72); ctx.lineTo(X + T * 0.26, Y + T * 0.32); ctx.lineTo(X + T * 0.5, Y + T * 0.2); ctx.lineTo(X + T * 0.78, Y + T * 0.34); ctx.lineTo(X + T * 0.86, Y + T * 0.72); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.beginPath(); ctx.moveTo(X + T * 0.3, Y + T * 0.36); ctx.lineTo(X + T * 0.5, Y + T * 0.25); ctx.lineTo(X + T * 0.52, Y + T * 0.4); ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 1;
  for (let i = 0; i <= W; i++) { ctx.beginPath(); ctx.moveTo(ox + i * T, oy); ctx.lineTo(ox + i * T, oy + H * T); ctx.stroke(); }
  for (let i = 0; i <= H; i++) { ctx.beginPath(); ctx.moveTo(ox, oy + i * T); ctx.lineTo(ox + W * T, oy + i * T); ctx.stroke(); }

  // where new goop will pop up next turn
  for (const s of st.spawns) {
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = "#ff5d73"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx(s.x), cy(s.y), T * 0.32, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "#ff5d73"; ctx.font = `900 ${Math.round(T * 0.3)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("!", cx(s.x), cy(s.y));
  }

  // your options for the selected creature
  if (view.reachable) for (const p of view.reachable) {
    ctx.fillStyle = "rgba(111,211,255,0.28)"; ctx.fillRect(ox + p.x * T + 3, oy + p.y * T + 3, T - 6, T - 6);
    ctx.fillStyle = "rgba(111,211,255,0.9)"; ctx.beginPath(); ctx.arc(cx(p.x), cy(p.y), T * 0.08, 0, TAU); ctx.fill();
  }
  if (view.targets) for (const g of view.targets) {
    const on = view.previewDir === g.dir;
    ctx.strokeStyle = on ? "#fff" : "#ff9a3c"; ctx.lineWidth = on ? 4 : 3;
    ctx.strokeRect(ox + g.x * T + 4, oy + g.y * T + 4, T - 8, T - 8);
    ctx.fillStyle = on ? "rgba(255,255,255,0.18)" : "rgba(255,154,60,0.22)"; ctx.fillRect(ox + g.x * T + 4, oy + g.y * T + 4, T - 8, T - 8);
  }

  // goop attacks coming next turn (drawn from the board you're looking at, so a preview shows where they'd go)
  const danger = {};
  for (const g of goops(shown)) {
    if (g.intent == null) continue;
    const tg = attackTarget(shown, g, g.intent);
    if (!tg) continue;
    const gx = view.pos?.[g.id]?.x ?? g.x, gy = view.pos?.[g.id]?.y ?? g.y;
    const [dx, dy] = DIRS[g.intent];
    // line of travel
    ctx.strokeStyle = "rgba(255,70,90,0.85)"; ctx.lineWidth = Math.max(3, T * 0.06); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx(gx) + dx * T * 0.3, cy(gy) + dy * T * 0.3); ctx.lineTo(cx(tg.x) - dx * T * 0.25, cy(tg.y) - dy * T * 0.25); ctx.stroke();
    // arrow head
    const ax = cx(tg.x) - dx * T * 0.2, ay = cy(tg.y) - dy * T * 0.2;
    ctx.fillStyle = "rgba(255,70,90,0.95)"; ctx.beginPath();
    ctx.moveTo(ax + dx * T * 0.14, ay + dy * T * 0.14); ctx.lineTo(ax - dy * T * 0.12, ay + dx * T * 0.12); ctx.lineTo(ax + dy * T * 0.12, ay - dx * T * 0.12); ctx.closePath(); ctx.fill();
    const key = tg.x + "," + tg.y;
    danger[key] = (danger[key] || 0) + (tg.empty ? 0 : GOOP[g.kind].dmg + (st.goopDmg || 0));
    if (!tg.empty || true) { ctx.fillStyle = "rgba(255,70,90,0.22)"; ctx.fillRect(ox + tg.x * T + 2, oy + tg.y * T + 2, T - 4, T - 4); }
  }

  // friends standing side by side: a little heart between them (their pushes go 1 further)
  for (const u of shown.units) {
    if (u.side !== "me" || u.hp <= 0 || !u.friends?.length) continue;
    for (const b of shown.units.filter(v => v.id > u.id && u.friends.includes(v.id) && v.hp > 0)) {
    if (Math.abs(b.x - u.x) + Math.abs(b.y - u.y) !== 1) continue;
    const hx = (cx(u.x) + cx(b.x)) / 2, hy = (cy(u.y) + cy(b.y)) / 2 - T * 0.15, r = T * 0.07;
    ctx.fillStyle = "#ff6fae"; ctx.beginPath(); ctx.arc(hx - r * 0.5, hy, r * 0.6, 0, TAU); ctx.arc(hx + r * 0.5, hy, r * 0.6, 0, TAU); ctx.moveTo(hx - r * 1.05, hy + r * 0.2); ctx.lineTo(hx, hy + r * 1.2); ctx.lineTo(hx + r * 1.05, hy + r * 0.2); ctx.fill();
    }
  }
  // things on the board (sorted top to bottom so lower ones overlap)
  const units = shown.units.filter(u => u.hp > 0 || view.fading?.[u.id]).slice().sort((a, b) => (view.pos?.[a.id]?.y ?? a.y) - (view.pos?.[b.id]?.y ?? b.y));
  for (const u of units) {
    const px = view.pos?.[u.id]?.x ?? u.x, py = view.pos?.[u.id]?.y ?? u.y;
    const X = cx(px), Y = cy(py) + T * 0.28;
    const flash = view.flash?.[u.id] > 0;
    const alpha = u.hp > 0 ? 1 : Math.max(0, view.fading?.[u.id] || 0);
    ctx.save(); ctx.globalAlpha = alpha;
    if (u.side === "me") {
      if (view.coop) {                                   // playing together: a coloured patch under each creature shows whose it is
        ctx.fillStyle = OWNER_COLS[u.slot || 0]; ctx.globalAlpha = alpha * 0.55;
        ctx.beginPath(); ctx.ellipse(X, Y, T * 0.34, T * 0.12, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = alpha;
      }
      if (view.sel === u.id) { ctx.strokeStyle = view.coop ? "#ffffff" : P_COL; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(X, Y, T * 0.38, T * 0.14, 0, 0, TAU); ctx.stroke(); }
      const s = T / 70;
      ctx.save(); ctx.translate(X, Y); ctx.scale(s, s);
      const tr = u.traits && u.traits.hue != null ? { ...u.traits, size: 1 } : { hue: SPECIES[u.kind]?.hue ?? 0, size: 1 };
      drawCreature(ctx, 0, 0, u.kind, tr, { face: 1, t: t + (u.id.charCodeAt(u.id.length - 1) % 7), moving: false, scale: 1 });
      ctx.restore();
      if (u.acted && st.phase === "player") { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.font = `900 ${Math.round(T * 0.16)}px system-ui`; ctx.textAlign = "center"; ctx.fillText("done", X, Y - T * 0.62); }
    } else if (u.side === "goop") {
      const s = T / 64;
      ctx.save(); ctx.translate(X, Y); ctx.scale(s, s);
      drawGoop(ctx, { kind: GOOP[u.kind].look, x: 0, y: 0, id: Number(u.id.slice(1)), flash, hpFrac: 1 }, t);
      ctx.restore();
      if (u.rooted) {                                         // tangled in vines: won't move next turn
        ctx.strokeStyle = "#3f9f3a"; ctx.lineWidth = Math.max(2, T * 0.04);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(X - T * 0.3 + i * T * 0.3, Y + T * 0.05); ctx.quadraticCurveTo(X - T * 0.15 + i * T * 0.3, Y - T * 0.35, X - T * 0.05 + i * T * 0.25, Y - T * 0.05); ctx.stroke(); }
        ctx.fillStyle = "#7fdc8a"; ctx.beginPath(); ctx.ellipse(X - T * 0.18, Y - T * 0.25, T * 0.06, T * 0.03, -0.6, 0, TAU); ctx.ellipse(X + T * 0.2, Y - T * 0.2, T * 0.06, T * 0.03, 0.6, 0, TAU); ctx.fill();
      }
      // attack order number
      const n = goops(shown).filter(g => g.intent != null).findIndex(g => g.id === u.id);
      if (n >= 0 && st.phase !== "done") {
        ctx.fillStyle = "#ff465a"; ctx.beginPath(); ctx.arc(X + T * 0.3, Y - T * 0.6, T * 0.12, 0, TAU); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.round(T * 0.15)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(n + 1), X + T * 0.3, Y - T * 0.6);
      }
    } else if (u.kind === "hay") {
      ctx.fillStyle = "#e3b84a"; ctx.beginPath(); ctx.ellipse(X, Y - T * 0.15, T * 0.34, T * 0.26, 0, Math.PI, 0); ctx.lineTo(X + T * 0.34, Y); ctx.lineTo(X - T * 0.34, Y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#b48a2a"; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(X + i * T * 0.1, Y); ctx.lineTo(X + i * T * 0.08, Y - T * 0.3 + Math.abs(i) * T * 0.04); ctx.stroke(); }
      if (flash) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(X - T * 0.35, Y - T * 0.45, T * 0.7, T * 0.45); }
    }
    ctx.restore();
    // health pips
    if (u.hp > 0) {
      const n = u.maxHp, w = Math.min(T * 0.14, (T * 0.7) / n), gap = 2, total = n * w + (n - 1) * gap;
      const danger2 = danger[`${u.x},${u.y}`] || 0;
      for (let i = 0; i < n; i++) {
        const lost = i >= u.hp, willLose = !lost && i >= u.hp - danger2;
        ctx.fillStyle = lost ? "rgba(0,0,0,0.35)" : willLose ? (Math.floor(t * 4) % 2 ? "#ff465a" : "#ffb0b8") : u.side === "goop" ? "#ff8a9a" : u.id === "hay" ? "#ffd65a" : "#7fdc8a";
        ctx.fillRect(X - total / 2 + i * (w + gap), Y + T * 0.08, w, T * 0.08);
      }
    }
  }

  // floating effects (damage numbers, splashes)
  for (const f of view.fx || []) {
    const k = f.age / f.life;
    if (f.k === "num") { ctx.globalAlpha = 1 - k; ctx.fillStyle = f.color; ctx.font = `900 ${Math.round(T * 0.3)}px system-ui`; ctx.textAlign = "center"; ctx.fillText(f.text, cx(f.x), cy(f.y) - T * 0.3 - k * T * 0.4); ctx.globalAlpha = 1; }
    if (f.k === "splash") { ctx.strokeStyle = `rgba(200,235,255,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx(f.x), cy(f.y), T * (0.2 + k * 0.4), 0, TAU); ctx.stroke(); }
    if (f.k === "bonk") { ctx.fillStyle = `rgba(255,240,150,${1 - k})`; for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(cx(f.x) + Math.cos(a) * T * 0.3 * (0.5 + k), cy(f.y) + Math.sin(a) * T * 0.3 * (0.5 + k), 3, 0, TAU); ctx.fill(); } }
    if (f.k === "gust") { ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx(f.x0), cy(f.y0)); ctx.lineTo(cx(f.x0 + (f.x - f.x0) * Math.min(1, k * 2)), cy(f.y0 + (f.y - f.y0) * Math.min(1, k * 2))); ctx.stroke(); }
  }
  return L;
}