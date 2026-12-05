// Drawing for Hill Climb Rally (canvas, everything in code).
import { drawCreature } from "../drawFarm";
import { MAPS, groundY, slopeAt, wheelCenters, WHEEL_R, npcX, VEHICLES } from "./hillSim";
import { mulberry } from "../minis/rng";
import { canvasDpr } from "../perf";

const TAU = Math.PI * 2;

// Camera keeps the cart a bit left of centre, looking ahead as it speeds up.
export function makeCamera() { return { x: 0, y: 0, z: 1, init: false }; }
export function moveCamera(cam, c, W, H, dt) {
  cam.z = Math.max(0.55, Math.min(1.5, H / 430));
  const tx = c.x + Math.max(-60, Math.min(160, c.vx * 0.35)) - (W * 0.36) / cam.z;
  const ty = c.y - (H * 0.42) / cam.z;
  if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
  const k = 1 - Math.exp(-dt * 6);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}

// Scenery bits along the track, the same every time. Each track has its own kinds.
const DECOR = {
  meadow: [["tree", 0.22], ["bush", 0.5], ["flower", 0.8], ["rock", 1]],
  desert: [["cactus", 0.3], ["rock", 0.55], ["skull", 0.62], ["tumble", 0.75], ["none", 1]],
  snow: [["pine", 0.4], ["snowman", 0.47], ["rock", 0.62], ["none", 1]],
  canyon: [["boulder", 0.35], ["cactus", 0.5], ["rock", 0.8], ["none", 1]],
  moon: [["crater", 0.35], ["rock", 0.6], ["flag", 0.63], ["dish", 0.67], ["none", 1]],
};
const decorCache = {};
function decorFor(T) {
  if (decorCache[T.map]) return decorCache[T.map];
  const kinds = DECOR[MAPS[T.map].decor] || DECOR.meadow;
  const r = mulberry(99 + T.map), out = [];
  for (let x = -300; x < T.len + 900; x += 60 + r() * 140) {
    const roll = r();
    const kind = kinds.find(([, p]) => roll < p)[0];
    if (kind !== "none") out.push({ x, kind, s: 0.7 + r() * 0.6, hue: Math.floor(r() * 360) });
  }
  return (decorCache[T.map] = out);
}
function drawDecor(ctx, d, X, Y, s, t) {
  switch (d.kind) {
    case "tree":
      ctx.fillStyle = "#7a5230"; ctx.fillRect(X - 4 * s, Y - 40 * s, 8 * s, 40 * s);
      ctx.fillStyle = "#3f8f3a"; for (const [dx, dy, rr] of [[0, -58, 22], [-14, -46, 16], [14, -46, 16]]) { ctx.beginPath(); ctx.arc(X + dx * s, Y + dy * s, rr * s, 0, TAU); ctx.fill(); }
      break;
    case "bush": ctx.fillStyle = "#4f9f45"; for (const [dx, rr] of [[-8, 10], [6, 12], [16, 8]]) { ctx.beginPath(); ctx.arc(X + dx * s, Y - rr * s * 0.7, rr * s, 0, TAU); ctx.fill(); } break;
    case "flower": ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y - 12 * s); ctx.stroke(); ctx.fillStyle = `hsl(${d.hue},80%,70%)`; ctx.beginPath(); ctx.arc(X, Y - 13 * s, 4 * s, 0, TAU); ctx.fill(); break;
    case "rock": ctx.fillStyle = "#9aa3ad"; ctx.beginPath(); ctx.ellipse(X, Y - 4 * s, 12 * s, 7 * s, 0, 0, TAU); ctx.fill(); break;
    case "cactus": {
      ctx.fillStyle = "#4e9a52"; ctx.strokeStyle = "#3b7a3f"; ctx.lineWidth = 2 * s;
      const arm = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || 7 * s, Math.abs(y1 - y0) || 7 * s, 3.5 * s); ctx.fill(); };
      arm(X - 5 * s, Y - 48 * s, X + 5 * s, Y);
      arm(X - 16 * s, Y - 30 * s, X - 5 * s, Y - 23 * s); arm(X - 16 * s, Y - 40 * s, X - 9 * s, Y - 23 * s);
      arm(X + 5 * s, Y - 22 * s, X + 15 * s, Y - 15 * s); arm(X + 8 * s, Y - 34 * s, X + 15 * s, Y - 15 * s);
      break;
    }
    case "skull": ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.ellipse(X, Y - 6 * s, 9 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#5a4a3a"; ctx.beginPath(); ctx.arc(X - 3 * s, Y - 7 * s, 1.6 * s, 0, TAU); ctx.arc(X + 3 * s, Y - 7 * s, 1.6 * s, 0, TAU); ctx.fill(); break;
    case "tumble": {
      ctx.strokeStyle = "#a9814a"; ctx.lineWidth = 1.5 * s; const r0 = 10 * s, rot = t * 2 + d.hue;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(X, Y - r0, r0, r0 * 0.5, rot + i * 0.5, 0, TAU); ctx.stroke(); }
      break;
    }
    case "pine":
      ctx.fillStyle = "#6a4a2e"; ctx.fillRect(X - 3 * s, Y - 12 * s, 6 * s, 12 * s);
      for (let i = 0; i < 3; i++) { const y0 = Y - 12 * s - i * 14 * s, w0 = (20 - i * 5) * s; ctx.fillStyle = "#2f6b4a"; ctx.beginPath(); ctx.moveTo(X - w0, y0); ctx.lineTo(X + w0, y0); ctx.lineTo(X, y0 - 22 * s); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#f6faff"; ctx.beginPath(); ctx.moveTo(X - w0 * 0.35, y0 - 14 * s); ctx.lineTo(X + w0 * 0.35, y0 - 14 * s); ctx.lineTo(X, y0 - 22 * s); ctx.closePath(); ctx.fill(); }
      break;
    case "snowman":
      ctx.fillStyle = "#fff"; for (const [dy, rr] of [[-10, 11], [-28, 8], [-41, 6]]) { ctx.beginPath(); ctx.arc(X, Y + dy * s, rr * s, 0, TAU); ctx.fill(); }
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(X - 2 * s, Y - 43 * s, 1.2 * s, 0, TAU); ctx.arc(X + 2 * s, Y - 43 * s, 1.2 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ff8a2a"; ctx.beginPath(); ctx.moveTo(X, Y - 41 * s); ctx.lineTo(X + 8 * s, Y - 40 * s); ctx.lineTo(X, Y - 39 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d84848"; ctx.fillRect(X - 7 * s, Y - 36 * s, 14 * s, 3 * s);
      break;
    case "boulder": ctx.fillStyle = "#a0553a"; ctx.beginPath(); ctx.ellipse(X, Y - 14 * s, 20 * s, 15 * s, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.ellipse(X + 6 * s, Y - 10 * s, 10 * s, 7 * s, 0.2, 0, TAU); ctx.fill(); break;
    case "crater": ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(X, Y + 2 * s, 18 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(X, Y, 20 * s, 6 * s, 0, Math.PI, TAU); ctx.stroke(); break;
    case "flag":
      ctx.fillStyle = "#ccc"; ctx.fillRect(X - 1.5 * s, Y - 46 * s, 3 * s, 46 * s);
      ctx.fillStyle = `hsl(${d.hue},70%,60%)`; ctx.fillRect(X + 1.5 * s, Y - 46 * s, 22 * s, 14 * s);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X + 12 * s, Y - 39 * s, 3.5 * s, 0, TAU); ctx.fill();
      break;
    case "dish":
      ctx.fillStyle = "#9aa0ad"; ctx.fillRect(X - 2 * s, Y - 22 * s, 4 * s, 22 * s);
      ctx.fillStyle = "#e6e9f0"; ctx.beginPath(); ctx.ellipse(X, Y - 28 * s, 16 * s, 9 * s, -0.5, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "#ff5d73"; ctx.beginPath(); ctx.arc(X + 4 * s, Y - 36 * s, 2.2 * s * (0.6 + 0.4 * Math.abs(Math.sin(t * 3))), 0, TAU); ctx.fill();
      break;
    default: break;
  }
}

export function drawHill(cv, view) {
  if (!cv) return;
  const { T, cam, me, meStats, myC, others, npcs, coins, t, phase, color } = view;
  const M = MAPS[T.map];
  const dpr = canvasDpr(2);
  const W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const z = cam.z;
  const SX = (x) => (x - cam.x) * z, SY = (y) => H - (y - cam.y) * z;
  const x0 = cam.x - 40, x1 = cam.x + W / z + 40;

  // sky, sun, clouds
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, M.sky[0]); g.addColorStop(1, M.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (M.stars) {
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 70; i++) { const sx = ((i * 137.5 - cam.x * 0.03) % W + W) % W, sy = (i * 61.7) % (H * 0.6); ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); ctx.fillRect(sx, sy, 1.6, 1.6); }
    ctx.globalAlpha = 1;
    // the Earth, far away
    const ex = W * 0.8, ey = H * 0.18;
    ctx.fillStyle = "#3a7bd5"; ctx.beginPath(); ctx.arc(ex, ey, 30, 0, TAU); ctx.fill();
    ctx.fillStyle = "#4fae5a"; for (const [dx, dy, rr] of [[-10, -8, 10], [8, 6, 12], [-4, 14, 6]]) { ctx.beginPath(); ctx.arc(ex + dx, ey + dy, rr, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(ex + 4, ey - 18, 14, 4, 0.2, 0, TAU); ctx.fill();
  } else {
  ctx.fillStyle = "rgba(255,240,170,0.9)"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = M.decor === "snow" ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.85)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 520 - cam.x * 0.15) % (W + 400) + W + 400) % (W + 400) - 200, cy = 40 + (i % 3) * 38;
    for (const [dx, dy, rr] of [[0, 0, 22], [24, -8, 26], [50, 0, 20], [24, 8, 18]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rr, 0, TAU); ctx.fill(); }
  }
  }
  // far hills (parallax)
  const far = M.far || ["rgba(120,180,120,0.55)", "rgba(95,160,90,0.7)"], tall = M.decor === "snow" || M.decor === "canyon" ? 1.8 : 1;
  for (const [k, col, amp, base] of [[0.2, far[0], 70 * tall, 0.55], [0.4, far[1], 55 * tall, 0.66]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 16) { const wx = x + cam.x * k; ctx.lineTo(x, H * base - amp * (Math.sin(wx * 0.006) * 0.6 + Math.sin(wx * 0.0021 + 2) * 0.4)); }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }

  // ground: dirt, then a thick grass edge
  ctx.beginPath(); ctx.moveTo(SX(x0), H + 10);
  for (let x = x0; x <= x1; x += 10) ctx.lineTo(SX(x), SY(groundY(T, x)));
  ctx.lineTo(SX(x1), H + 10); ctx.closePath();
  ctx.fillStyle = M.dirt; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { const gy = groundY(T, x); ctx.beginPath(); ctx.ellipse(SX(x + 20), SY(gy - 40), 14 * z, 6 * z, 0, 0, TAU); ctx.ellipse(SX(x + 60), SY(gy - 80), 10 * z, 5 * z, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.lineJoin = "round";
  ctx.beginPath(); for (let x = x0; x <= x1; x += 10) { const X = SX(x), Y = SY(groundY(T, x)); if (x === x0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
  ctx.strokeStyle = M.grass; ctx.lineWidth = 12 * z; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 3 * z; ctx.stroke();

  // scenery behind the track
  for (const d of decorFor(T)) {
    if (d.x < x0 - 60 || d.x > x1 + 60) continue;
    drawDecor(ctx, d, SX(d.x), SY(groundY(T, d.x) - 4), d.s * z, t);
  }

  // start, checkpoints, finish
  const pole = (x, h, col) => { const X = SX(x), Y = SY(groundY(T, x)); ctx.fillStyle = col; ctx.fillRect(X - 3 * z, Y - h * z, 6 * z, h * z); return { X, Y }; };
  if (x0 < 40 && x1 > -40) { const { X, Y } = pole(0, 90, "#fff"); ctx.fillStyle = "#e04848"; ctx.fillRect(X, Y - 90 * z, 40 * z, 22 * z); ctx.fillStyle = "#fff"; ctx.font = `900 ${12 * z}px system-ui`; ctx.textAlign = "left"; ctx.fillText("GO!", X + 6 * z, Y - 74 * z); }
  for (let cx = 3000; cx < T.len; cx += 3000) if (cx > x0 && cx < x1) { const { X, Y } = pole(cx, 70, "#e0e0e0"); ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.moveTo(X + 3 * z, Y - 70 * z); ctx.lineTo(X + 30 * z, Y - 62 * z + Math.sin(t * 4) * 2 * z); ctx.lineTo(X + 3 * z, Y - 54 * z); ctx.closePath(); ctx.fill(); }
  if (T.len > x0 - 80 && T.len < x1 + 80) {
    const a = pole(T.len - 50, 150, "#333"), b = pole(T.len + 50, 150, "#333");
    const top = Math.min(a.Y, b.Y) - 150 * z;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? "#222" : "#fff"; ctx.fillRect(a.X + i * (b.X - a.X) / 10, top + j * 12 * z, (b.X - a.X) / 10 + 1, 12 * z); }
    ctx.fillStyle = "#ffd65a"; ctx.font = `900 ${16 * z}px system-ui`; ctx.textAlign = "center"; ctx.fillText("FINISH", (a.X + b.X) / 2, top - 8 * z);
  }

  // coins
  for (const k of coins) {
    if (k.x < x0 || k.x > x1 || me.got[k.id]) continue;
    const X = SX(k.x), Y = SY(k.y), sq = Math.abs(Math.cos(t * 4 + k.id));
    ctx.fillStyle = "#e0a82e"; ctx.beginPath(); ctx.ellipse(X, Y, 9 * z * Math.max(0.2, sq), 9 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.ellipse(X, Y, 6 * z * Math.max(0.15, sq), 6 * z, 0, 0, TAU); ctx.fill();
  }

  // ghosts (neighbours, partner), then me in front
  for (const n of npcs) {
    const x = phase === "race" ? Math.min(T.len + 120, npcX(n, Math.max(0, t))) : 0;
    if (x < x0 - 80 || x > x1 + 80) continue;
    drawCart(ctx, n.veh || "truck", { x, y: groundY(T, x) + 30, a: Math.atan(slopeAt(T, x)), spin: x / WHEEL_R, comp: [4, 4, 4] }, n.species, { hue: n.hue, size: 1 }, "#c9a0ff", SX, SY, z, t, 0.5, n.name);
  }
  for (const o of others) {
    if (!o.c || o.x < x0 - 80 || o.x > x1 + 80) continue;
    drawCart(ctx, o.veh || "truck", { x: o.x, y: o.y, a: o.a, spin: o.x / WHEEL_R, comp: [3, 3, 3] }, o.c.species, o.c.traits, o.color, SX, SY, z, t, o.crashed ? 0.35 : 0.65, o.c.name);
  }
  if (myC) {
    const crashed = me.crashed > 0;
    const shown = crashed ? { ...me, a: me.a + (1.3 - me.crashed) * 5 } : me;
    if (!crashed || Math.floor(t * 10) % 2 === 0 || me.crashed > 0.6) drawCart(ctx, meStats?.veh || "truck", shown, myC.species, myC.traits, color, SX, SY, z, t, 1);
    if (crashed) {
      ctx.fillStyle = "#ffe14d";
      for (let i = 0; i < 5; i++) { const a = t * 6 + i * 1.26; ctx.beginPath(); ctx.arc(SX(me.x) + Math.cos(a) * 30 * z, SY(me.y + 40) + Math.sin(a) * 10 * z, 4 * z, 0, TAU); ctx.fill(); }
    }
    // dust
    if (me.onGround && Math.abs(me.vx) > 60 && !crashed) {
      ctx.fillStyle = M.decor === "snow" ? "rgba(255,255,255,0.7)" : M.decor === "moon" ? "rgba(220,224,232,0.5)" : "rgba(200,170,120,0.45)";
      for (const w of wheelCenters(me, meStats?.veh)) for (let i = 0; i < 3; i++) { const k = (t * 7 + i * 0.33) % 1; ctx.beginPath(); ctx.arc(SX(w.x - 10 - k * 30), SY(w.y - (meStats?.wr || WHEEL_R) + k * 12), (3 + k * 5) * z, 0, TAU); ctx.fill(); }
    }
  }
}

// A vehicle with your creature driving it. Body frame drawn with screen y down (body y up = -y here).
export function drawCart(ctx, veh, c, species, traits, color, SX, SY, z, t, alpha = 1, label) {
  const V = VEHICLES[veh] || VEHICLES.truck;
  ctx.save();
  ctx.globalAlpha = alpha;
  const wc = wheelCenters(c, veh);
  // suspension struts
  ctx.strokeStyle = "#444"; ctx.lineWidth = 3 * z;
  V.wheels.forEach((p, i) => { const ax = c.x + p.x * Math.cos(c.a) - p.y * Math.sin(c.a), ay = c.y + p.x * Math.sin(c.a) + p.y * Math.cos(c.a); ctx.beginPath(); ctx.moveTo(SX(ax), SY(ay)); ctx.lineTo(SX(wc[i].x), SY(wc[i].y)); ctx.stroke(); });
  ctx.save();
  ctx.translate(SX(c.x), SY(c.y)); ctx.rotate(-c.a); ctx.scale(z, z);
  (BODY[veh] || BODY.truck)(ctx, species, traits, color, t);
  ctx.restore();
  // wheels
  const R = (V.wr || WHEEL_R) * z;
  for (const w of wc) {
    const X = SX(w.x), Y = SY(w.y);
    ctx.fillStyle = "#24242b"; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill();
    if (veh === "quad") {                                      // knobbly tyres
      ctx.fillStyle = "#24242b";
      for (let i = 0; i < 8; i++) { const a = -c.spin + i * TAU / 8; ctx.beginPath(); ctx.arc(X + Math.cos(a) * R, Y + Math.sin(a) * R, R * 0.2, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = veh === "six" ? "#c9ced6" : "#d8b45e"; ctx.beginPath(); ctx.arc(X, Y, R * 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = veh === "six" ? "#7d838c" : "#8a6a2a"; ctx.lineWidth = 2 * z;
    for (let i = 0; i < 5; i++) { const a = -c.spin + i * TAU / 5; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a) * R * 0.5, Y + Math.sin(a) * R * 0.5); ctx.stroke(); }
  }
  if (label) { ctx.globalAlpha = Math.min(1, alpha + 0.3); ctx.font = `800 ${11 * z}px system-ui`; ctx.textAlign = "center"; ctx.fillStyle = color; ctx.fillText(label, SX(c.x), SY(c.y + 76)); }
  ctx.restore();
}

// the driver: a creature sitting with its feet at (x, y)
const driver = (ctx, x, y, species, traits, t, scale) => { ctx.save(); ctx.translate(x, y); drawCreature(ctx, 0, 0, species, traits, { face: 1, t, moving: false, scale }); ctx.restore(); };
const BODY = {
  // a red pickup: the bed at the back, the cab in the middle (the driver looks out the window), a long hood
  truck(ctx, species, traits, color) {
    ctx.fillStyle = "#c93b3b"; ctx.beginPath(); ctx.roundRect(-46, -16, 92, 20, 5); ctx.fill();          // the chassis
    ctx.fillStyle = "rgba(190,230,255,0.55)"; ctx.beginPath(); ctx.roundRect(-6, -40, 30, 26, 5); ctx.fill();   // window glass
    driver(ctx, 9, -14, species, traits, 0, 0.5);
    ctx.fillStyle = "#e04848";
    ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(-10, -44); ctx.lineTo(20, -44); ctx.lineTo(30, -24); ctx.lineTo(46, -22); ctx.lineTo(48, -6); ctx.lineTo(-10, -6); ctx.closePath();
    ctx.moveTo(-6, -16); ctx.lineTo(-6, -40); ctx.lineTo(24, -40); ctx.lineTo(24, -16); ctx.closePath();   // (the window is cut out)
    ctx.fill("evenodd");
    ctx.fillStyle = "#b02f2f"; ctx.fillRect(-46, -26, 4, 12); ctx.fillRect(-46, -26, 36, 4);   // the bed's tailgate and rail
    ctx.fillStyle = color; ctx.fillRect(-44, -8, 90, 4);                                         // stripe in your colour
    ctx.fillStyle = "#ffe68a"; ctx.beginPath(); ctx.arc(45, -15, 3, 0, TAU); ctx.fill();        // headlight
    ctx.fillStyle = "#9aa0a8"; ctx.fillRect(46, -8, 4, 6); ctx.fillRect(-50, -8, 4, 6);          // bumpers
  },
  // a yellow quad: fenders over the tyres, a seat, handlebars; the driver rides on top
  quad(ctx, species, traits, color) {
    ctx.fillStyle = "#444"; ctx.fillRect(-24, -10, 48, 6);                                       // frame
    ctx.fillStyle = "#f2b630";
    ctx.beginPath(); ctx.moveTo(-34, -10); ctx.quadraticCurveTo(-21, -30, -8, -10); ctx.closePath(); ctx.fill();   // back fender
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.quadraticCurveTo(21, -30, 34, -10); ctx.closePath(); ctx.fill();      // front fender
    ctx.beginPath(); ctx.roundRect(-14, -22, 30, 12, 4); ctx.fill();                             // tank
    ctx.fillStyle = "#3a3a44"; ctx.beginPath(); ctx.roundRect(-18, -26, 20, 6, 3); ctx.fill();   // seat
    driver(ctx, -6, -24, species, traits, 0, 0.5);
    ctx.strokeStyle = "#333"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, -20); ctx.lineTo(18, -36); ctx.lineTo(10, -38); ctx.stroke();   // handlebars
    ctx.fillStyle = color; ctx.fillRect(-12, -18, 26, 3);                                        // stripe
    ctx.fillStyle = "#ffe68a"; ctx.beginPath(); ctx.arc(31, -18, 2.6, 0, TAU); ctx.fill();
  },
  // a green rally car: low and long, a big spoiler, a racing number on the door
  rally(ctx, species, traits, color) {
    ctx.fillStyle = "rgba(190,230,255,0.55)"; ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(-4, -32); ctx.lineTo(18, -32); ctx.lineTo(28, -18); ctx.closePath(); ctx.fill();   // glass
    driver(ctx, 4, -12, species, traits, 0, 0.42);
    ctx.fillStyle = "#2fa85a";
    ctx.beginPath(); ctx.moveTo(-44, -8); ctx.lineTo(-42, -20); ctx.lineTo(-14, -20); ctx.lineTo(-6, -36); ctx.lineTo(20, -36); ctx.lineTo(32, -20); ctx.lineTo(46, -16); ctx.lineTo(48, -6); ctx.lineTo(-44, -6); ctx.closePath();
    ctx.moveTo(-10, -18); ctx.lineTo(28, -18); ctx.lineTo(18, -32); ctx.lineTo(-4, -32); ctx.closePath();   // (the window is cut out)
    ctx.fill("evenodd");
    ctx.fillStyle = "#1f7a40"; ctx.fillRect(-48, -30, 12, 4); ctx.fillRect(-44, -27, 3, 8);   // spoiler
    ctx.fillStyle = color; ctx.fillRect(-42, -12, 88, 4);                                    // stripe in your colour
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-24, -13, 6, 0, TAU); ctx.fill();        // racing number
    ctx.fillStyle = "#1a1a1a"; ctx.font = "900 8px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("7", -24, -12.5);
    ctx.fillStyle = "#ffe68a"; ctx.beginPath(); ctx.arc(45, -12, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#c0c6ce"; ctx.fillRect(-48, -8, 5, 3);                                  // exhaust
  },
  // a big blue 6-wheeler: a cab at the front and a long open bed
  six(ctx, species, traits, color) {
    ctx.fillStyle = "#2c5f9e"; ctx.beginPath(); ctx.roundRect(-56, -18, 112, 22, 5); ctx.fill();
    ctx.fillStyle = "#24507f"; ctx.fillRect(-56, -30, 5, 14); ctx.fillRect(-56, -30, 64, 4); ctx.fillRect(4, -30, 4, 14);   // the bed's rails
    ctx.fillStyle = "rgba(190,230,255,0.55)"; ctx.beginPath(); ctx.roundRect(14, -40, 26, 24, 5); ctx.fill();
    driver(ctx, 27, -16, species, traits, 0, 0.5);
    ctx.fillStyle = "#3a78c4";
    ctx.beginPath(); ctx.moveTo(10, -18); ctx.lineTo(10, -44); ctx.lineTo(38, -44); ctx.lineTo(48, -26); ctx.lineTo(58, -24); ctx.lineTo(58, -8); ctx.lineTo(10, -8); ctx.closePath();
    ctx.moveTo(14, -16); ctx.lineTo(14, -40); ctx.lineTo(40, -40); ctx.lineTo(40, -16); ctx.closePath();
    ctx.fill("evenodd");
    ctx.fillStyle = color; ctx.fillRect(-54, -10, 110, 4);
    ctx.fillStyle = "#ffe68a"; ctx.beginPath(); ctx.arc(56, -16, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = "#c0c6ce"; ctx.fillRect(4, -56, 4, 14);                                       // exhaust stack
    ctx.fillStyle = "#9aa0a8"; ctx.fillRect(58, -8, 4, 6);
  },
};

// Little race map strip across the top: everyone's place on the track.
export function drawProgress(cv, T, items) {
  if (!cv) return;
  const dpr = canvasDpr(2), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.roundRect(8, H / 2 - 4, W - 16, 8, 4); ctx.fill();
  for (let cx = 3000; cx < T.len; cx += 3000) { ctx.fillStyle = "#ffd65a"; ctx.fillRect(8 + (W - 16) * cx / T.len - 1, H / 2 - 7, 2, 14); }
  ctx.fillStyle = "#fff"; ctx.fillRect(W - 10, H / 2 - 8, 3, 16);
  for (const it of items) { ctx.fillStyle = it.color; ctx.beginPath(); ctx.arc(8 + (W - 16) * Math.min(1, Math.max(0, it.x / T.len)), H / 2, it.big ? 7 : 5, 0, TAU); ctx.fill(); if (it.big) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); } }
}