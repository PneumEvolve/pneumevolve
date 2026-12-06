// src/Pages/Arcade/games/creature-crashers/drawCrashers.js
//
// Everything in Creature Crashers is drawn here, in code (no pictures, no emoji):
// the three levels, the knights, the barbarians and their King, all eight creatures,
// hits and sparks, and the health bars.
//
// Screen: a 960x540 stage. The walkable lane starts at GROUND (its back edge) and runs
// LANE deep toward you. A thing at world (x, y, z) is drawn at
//   screen x = x - camX,   screen y = GROUND + y - z

import { CREATURES, ENEMIES, LEVELS, levelOf, powerOf } from "./ccData";
import { VIEW_W, VIEW_H, LANE } from "./ccSim";

export const GROUND = 330;
export const P_COLORS = ["#e2453c", "#3d7be0", "#4caf50", "#f0a020"];
export const P_NAMES = ["Red", "Blue", "Green", "Orange"];
const TAU = Math.PI * 2;

// ── little drawing helpers ────────────────────────────────────────────────────
function ell(ctx, x, y, rx, ry, fill, stroke, lw = 2.5, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function rr(ctx, x, y, w, h, r, fill, stroke, lw = 2.5) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function poly(ctx, pts, fill, stroke, lw = 2.5) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
const INK = "#1c1a24";

// ── Backgrounds: one per level, with layers that scroll at different speeds ──
const bgCache = {};
function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
export function drawBackground(ctx, theme, camX, t) {
  if (theme === "camp") return bgCamp(ctx, camX, t);
  if (theme === "keep") return bgKeep(ctx, camX, t);
  return bgGate(ctx, camX, t);
}
function sky(ctx, a, b) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, GROUND);
}
function layer(ctx, camX, k, spacing, draw) {
  const off = camX * k;
  const first = Math.floor(off / spacing) - 1;
  for (let i = first; i < first + Math.ceil(VIEW_W / spacing) + 3; i++) draw(i * spacing - off, i);
}
function groundBand(ctx, top, lane, edge, camX, stripe) {
  ctx.fillStyle = top; ctx.fillRect(0, GROUND - 14, VIEW_W, VIEW_H - GROUND + 14);
  ctx.fillStyle = lane; ctx.fillRect(0, GROUND - 4, VIEW_W, LANE + 30);
  ctx.fillStyle = edge; ctx.fillRect(0, GROUND - 8, VIEW_W, 5);
  if (stripe) layer(ctx, camX, 1, 90, (x, i) => { ctx.fillStyle = stripe; ctx.fillRect(x + hash(i) * 40, GROUND + 20 + hash(i + 3) * (LANE - 20), 22 + hash(i + 7) * 20, 4); });
}
function bgGate(ctx, camX, t) {
  sky(ctx, "#7cc4ef", "#d6efff");
  layer(ctx, camX, 0.08, 330, (x, i) => { const y = 50 + hash(i) * 60; ctx.fillStyle = "rgba(255,255,255,0.9)"; for (const [dx, dy, r] of [[0, 0, 22], [24, -8, 28], [52, 0, 20]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, TAU); ctx.fill(); } });
  layer(ctx, camX, 0.2, 260, (x, i) => ell(ctx, x + 130, GROUND - 10, 180, 70 + hash(i) * 40, "#8fc46a"));
  // the castle wall with towers, and the big gate
  layer(ctx, camX, 0.45, 420, (x, i) => {
    rr(ctx, x, GROUND - 150, 420, 150, 0, "#b9b0a2");
    for (let k = 0; k < 420; k += 30) rr(ctx, x + k + 2, GROUND - 168, 20, 20, 2, "#b9b0a2");
    ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 1.5;
    for (let row = 0; row < 7; row++) for (let k = row % 2 ? 0 : 20; k < 420; k += 40) ctx.strokeRect(x + k, GROUND - 150 + row * 21, 40, 21);
    rr(ctx, x + 40, GROUND - 210, 70, 210, 4, "#a59c8d");
    poly(ctx, [x + 32, GROUND - 210, x + 75, GROUND - 268, x + 118, GROUND - 210], "#c4473c");
    if (i % 2 === 0) { rr(ctx, x + 230, GROUND - 120, 110, 120, [55, 55, 0, 0], "#3d2a1c"); ctx.strokeStyle = "#6b5232"; ctx.lineWidth = 3; for (let k = 245; k < 340; k += 18) { ctx.beginPath(); ctx.moveTo(x + k, GROUND - 110); ctx.lineTo(x + k, GROUND); ctx.stroke(); } }
    else rr(ctx, x + 260, GROUND - 110, 26, 40, [13, 13, 0, 0], "#5a4a3a");
    ctx.fillStyle = "#c4473c"; ctx.fillRect(x + 74, GROUND - 300, 2, 34); poly(ctx, [x + 76, GROUND - 300, x + 100, GROUND - 292 + Math.sin(t * 3 + i) * 3, x + 76, GROUND - 284], "#ffd65a");
  });
  groundBand(ctx, "#6fae4a", "#c9a46a", "#8a6a3e", camX, "rgba(120,80,40,0.25)");
}
function bgCamp(ctx, camX, t) {
  sky(ctx, "#f08a4b", "#ffd59a");
  ctx.fillStyle = "rgba(255,240,180,0.9)"; ctx.beginPath(); ctx.arc(760, 120, 46, 0, TAU); ctx.fill();
  layer(ctx, camX, 0.15, 120, (x, i) => { const h = 120 + hash(i) * 60; poly(ctx, [x, GROUND - 20, x + 60, GROUND - 20 - h, x + 120, GROUND - 20], "#7a4a52"); });
  layer(ctx, camX, 0.35, 90, (x, i) => { const h = 140 + hash(i + 9) * 60; rr(ctx, x + 40, GROUND - 50, 10, 50, 0, "#3a2a2a"); for (let k = 0; k < 3; k++) poly(ctx, [x + 45 - 36 + k * 6, GROUND - 40 - k * h / 4, x + 45, GROUND - 40 - h + k * 10, x + 45 + 36 - k * 6, GROUND - 40 - k * h / 4], "#3f5a3a"); });
  // tents and campfires
  layer(ctx, camX, 0.6, 360, (x, i) => {
    const c = ["#c9a46a", "#a8553a", "#7a8a4a"][i % 3 < 0 ? 0 : i % 3] || "#c9a46a";
    poly(ctx, [x + 20, GROUND - 8, x + 110, GROUND - 120, x + 200, GROUND - 8], c, INK, 2);
    poly(ctx, [x + 95, GROUND - 8, x + 110, GROUND - 70, x + 125, GROUND - 8], "#2a1d14");
    ctx.fillStyle = "#3a2a1a"; ctx.fillRect(x + 108, GROUND - 150, 3, 32);
    poly(ctx, [x + 111, GROUND - 150, x + 136, GROUND - 142 + Math.sin(t * 4 + i) * 3, x + 111, GROUND - 134], "#d84a3a");
    const fx = x + 280, fy = GROUND - 6;
    for (const [dx, dy] of [[-12, 0], [12, 0], [0, -2]]) rr(ctx, fx + dx - 10, fy + dy - 3, 20, 6, 3, "#5a3a22");
    for (let k = 0; k < 3; k++) { const fl = 18 + Math.sin(t * 10 + k * 2 + i) * 5; poly(ctx, [fx - 10 + k * 6, fy - 2, fx - 4 + k * 6, fy - fl - k * 4, fx + 2 + k * 6, fy - 2], ["#ff7a2a", "#ffb02a", "#ffe066"][k]); }
  });
  groundBand(ctx, "#7a6a3a", "#b08a5a", "#5a4a2a", camX, "rgba(80,50,20,0.3)");
}
function bgKeep(ctx, camX, t) {
  ctx.fillStyle = "#4a3f5c"; ctx.fillRect(0, 0, VIEW_W, GROUND);
  layer(ctx, camX, 0.6, 240, (x, i) => {
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 1.5;
    for (let row = 0; row < 15; row++) for (let k = row % 2 ? 0 : 30; k < 240; k += 60) ctx.strokeRect(x + k, row * 22, 60, 22);
    // pillar, banner, torch
    rr(ctx, x + 10, 0, 40, GROUND, 0, "#5e5272");
    ctx.fillStyle = "#c2263a"; ctx.beginPath(); ctx.moveTo(x + 100, 40); ctx.lineTo(x + 160, 40); ctx.lineTo(x + 160, 170); ctx.lineTo(x + 130, 150); ctx.lineTo(x + 100, 170); ctx.closePath(); ctx.fill();
    ell(ctx, x + 130, 92, 14, 14, "#ffd65a");
    ctx.fillStyle = "#6a4a2a"; ctx.fillRect(x + 207, 150, 8, 30);
    const fl = 1 + Math.sin(t * 12 + i * 3) * 0.15;
    const g = ctx.createRadialGradient(x + 211, 140, 2, x + 211, 140, 60); g.addColorStop(0, "rgba(255,200,90,0.35)"); g.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = g; ctx.fillRect(x + 150, 80, 122, 120);
    poly(ctx, [x + 203, 150, x + 211, 150 - 22 * fl, x + 219, 150], "#ffb02a");
  });
  groundBand(ctx, "#6a6070", "#8a8090", "#3a3444", camX, "rgba(0,0,0,0.12)");
  ctx.fillStyle = "rgba(194,38,58,0.55)"; ctx.fillRect(0, GROUND + 50, VIEW_W, 50);          // the red carpet
}
// the throne at the end of the last level
function drawThrone(ctx, sx) {
  rr(ctx, sx - 50, GROUND - 160, 100, 160, [20, 20, 0, 0], "#c99a2e", INK, 3);
  rr(ctx, sx - 36, GROUND - 140, 72, 100, 10, "#8a2a3a");
  rr(ctx, sx - 60, GROUND - 50, 120, 50, 6, "#b88a28", INK, 3);
  for (const k of [-40, 0, 40]) ell(ctx, sx + k, GROUND - 168, 8, 8, "#ffd65a", INK, 2);
}

// ── The heroes ────────────────────────────────────────────────────────────────
// Each colour is a different hero, in a tunic of that colour, with a shield:
//   Red: a stout Dwarf with a big beard   Blue: an Elf with long hair and pointy ears
//   Green: a horned, tusked Urgal         Orange: a Skeleton
const HERO_SKIN = { Dwarf: "#e8b896", Elf: "#f2d2ae", Urgal: "#8f9f6c", Skeleton: "#f2ead8" };
export function drawKnight(ctx, p, sx, sy, t, color, opts = {}) {
  ctx.save();
  ctx.translate(sx, sy);
  if (p.down) { ctx.rotate(-Math.PI / 2 * p.f); ctx.translate(-10 * p.f, 6); }
  else if (p.hurtT > 0) ctx.rotate(-0.25 * p.f);
  ctx.scale(p.f, 1);
  const walk = p.moving && !p.act ? Math.sin(p.walk * 7) : 0;
  const bob = Math.abs(walk) * 2;
  const hero = powerOf(p.color ?? 0), weapon = hero.weapon, race = hero.race || "Dwarf", skin = HERO_SKIN[race] || "#e8c39e";
  // legs (a skeleton's are bones)
  for (const [lx, s] of [[-6, walk], [6, -walk]]) {
    if (race === "Skeleton") { rr(ctx, lx - 2 + s * 5, -20, 4, 20, 2, skin, INK, 1.5); ell(ctx, lx + s * 5, -10, 3, 3, skin, INK, 1.2); }
    else rr(ctx, lx - 4 + s * 5, -20, 8, 20, 3, race === "Elf" ? "#4a5a3a" : "#3a3444", INK, 2);
  }
  ctx.translate(0, -bob);
  // shield on the back arm (Orange carries a big round wooden one)
  if (weapon === "axe") { ell(ctx, -14, -33, 15, 15, "#a8743a", INK, 2.5); ell(ctx, -14, -33, 11, 11, null, "#c8ccd6", 2.5); ell(ctx, -14, -33, 4, 4, "#c8ccd6", INK, 1.5); }
  else { ell(ctx, -13, -33, 10, 13, "#b8bcc6", INK, 2.5); ctx.fillStyle = color; ctx.fillRect(-15, -43, 4, 20); ctx.fillRect(-21, -35, 16, 4); }
  // tunic (an Urgal's is broad, a Skeleton's is in tatters with ribs showing)
  const tw = race === "Urgal" ? 15 : race === "Dwarf" ? 13 : 12;
  rr(ctx, -tw, -44, tw * 2, 28, 7, color, INK, 2.5);
  if (race === "Skeleton") {
    poly(ctx, [-12, -18, -8, -22, -4, -17, 0, -22, 4, -17, 8, -22, 12, -18, 12, -16, -12, -16], "#1c1a24");   // ragged hem
    ctx.strokeStyle = skin; ctx.lineWidth = 2.5; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-7, -40 + k * 6); ctx.quadraticCurveTo(0, -37 + k * 6, 7, -40 + k * 6); ctx.stroke(); }
  }
  ctx.fillStyle = "#5a3a22"; ctx.fillRect(-tw, -24, tw * 2, 4);
  // weapon arm: the swing depends on which move
  let ang = weapon === "spear" ? 0.15 : 0.7, reach = 0;
  const a = p.act;
  if (a) {
    const k = Math.min(1, a.t / a.def.dur), hitK = Math.min(1, a.t / ((a.def.hits?.[0] || 0.1) * 1.6));
    if (a.slot === "air") ang = -1.4 + k * 3.2;                     // chop down
    else if (a.slot === "bow") ang = -0.05;
    else if (a.slot === "power" && a.def.bolt) ang = -1.05;           // held up to the sky
    else if (weapon === "spear") { ang = 0; reach = Math.sin(hitK * Math.PI) * 18; }   // thrust
    else if (a.slot === "power") ang = -2.4 + hitK * 3.6;           // a big wide swing
    else ang = -1.9 + hitK * 2.8;
  }
  ctx.save();
  ctx.translate(6 + reach, -36); ctx.rotate(ang);
  rr(ctx, -3, race === "Skeleton" ? -2 : -3, 14, race === "Skeleton" ? 4 : 7, 3, skin, INK, 2);   // arm
  if (a && a.slot === "bow") {                                       // the bow, drawn back
    const pull = Math.min(1, a.t / 0.12) * 8;
    ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(14, 0, 18, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = "#eee"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(14 + 18 * Math.cos(-1.25), 18 * Math.sin(-1.25)); ctx.lineTo(14 - pull, 0); ctx.lineTo(14 + 18 * Math.cos(1.25), 18 * Math.sin(1.25)); ctx.stroke();
  } else if (weapon === "spear") {
    rr(ctx, -10, -2, 74, 4, 2, "#8a5a34", INK, 1.5);                 // long shaft
    poly(ctx, [64, -5, 80, 0, 64, 5], "#c8ccd6", INK, 2);           // tip
    ctx.fillStyle = "#4caf50"; ctx.fillRect(58, -4, 5, 8);
  } else if (weapon === "hammer") {                                  // Red's hammer
    rr(ctx, 8, -2, 32, 5, 2, "#8a5a34", INK, 1.5);                   // handle
    rr(ctx, 36, -12, 16, 24, 3, "#b8bcc6", INK, 2.5);                // head
    ctx.fillStyle = "#e2453c"; ctx.fillRect(36, -3, 16, 6);           // red band
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fillRect(39, -10, 3, 5);
  } else if (weapon === "axe") {
    rr(ctx, 8, -2, 34, 5, 2, "#8a5a34", INK, 1.5);
    ctx.beginPath(); ctx.moveTo(34, -2); ctx.quadraticCurveTo(52, -20, 48, -4); ctx.lineTo(48, 6); ctx.quadraticCurveTo(52, 22, 34, 6); ctx.closePath();
    ctx.fillStyle = "#d8dce4"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  } else {
    rr(ctx, 10, -6, 4, 13, 1, "#5a3a22");                            // hilt guard
    poly(ctx, [14, -3, 46, -2, 52, 0, 46, 3, 14, 3], color === P_COLORS[1] ? "#cfe6ff" : "#e6ecf2", INK, 2);  // blade
  }
  if (a && a.slot === "power" && a.def.bolt) { ctx.strokeStyle = "rgba(255,240,120,0.9)"; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(58 + k * 4, -8 + k * 8); ctx.stroke(); } }
  ctx.restore();
  heroHead(ctx, race, skin, color, p.down);
  ctx.restore();
  if (p.down && !opts.noStars) for (let k = 0; k < 3; k++) { const a = t * 3 + k * TAU / 3; ell(ctx, sx + Math.cos(a) * 18, sy - 30 + Math.sin(a) * 6, 3, 3, "#ffe066"); }
}

function heroHead(ctx, race, skin, color, down) {
  const eyesOpen = !down;
  if (race === "Dwarf") {                                // iron helmet, big braided beard
    ell(ctx, 3, -56, 14, 14, skin, INK, 2.5);
    ctx.fillStyle = "#c8652e"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -52); ctx.quadraticCurveTo(-10, -26, 4, -22); ctx.quadraticCurveTo(18, -26, 17, -50); ctx.quadraticCurveTo(8, -44, 4, -46); ctx.quadraticCurveTo(-2, -44, -8, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
    rr(ctx, 1, -30, 6, 10, 3, "#a84e22", INK, 1.5); ell(ctx, 4, -20, 3, 3, "#ffd65a", INK, 1.2);   // braid with a gold bead
    rr(ctx, 5, -48, 13, 4, 2, "#a84e22");                             // moustache
    ell(ctx, 16, -51, 3.5, 3, "#e09a7a", INK, 1.2);                   // nose
    if (eyesOpen) { ctx.fillStyle = INK; ctx.fillRect(9, -55, 3, 3); ctx.fillRect(7, -58, 7, 1.6); }   // eye and bushy brow
    ctx.beginPath(); ctx.arc(3, -60, 15, Math.PI, 0); ctx.closePath(); ctx.fillStyle = "#9aa0ab"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();   // helmet
    rr(ctx, -13, -62, 32, 5, 2, "#7d838c", INK, 2);
    rr(ctx, 14, -62, 4, 8, 2, "#7d838c", INK, 1.5);                   // nose guard
    ctx.fillStyle = color; ctx.fillRect(-1, -76, 8, 4);
  } else if (race === "Elf") {                           // long hair, pointy ears, a silver circlet
    ctx.fillStyle = "#f2d27a"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -70); ctx.quadraticCurveTo(-20, -50, -14, -30); ctx.lineTo(-2, -34); ctx.quadraticCurveTo(-6, -50, 4, -70); ctx.closePath(); ctx.fill(); ctx.stroke();   // hair down the back
    ell(ctx, 3, -60, 14, 15, skin, INK, 2.5);
    poly(ctx, [-6, -60, -20, -74, -4, -66], skin, INK, 2);            // pointy ear
    ctx.fillStyle = "#f2d27a"; ctx.beginPath(); ctx.arc(3, -62, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(10, -66, -10, -64); ctx.closePath(); ctx.fill(); ctx.stroke();   // fringe
    rr(ctx, -11, -70, 28, 3, 1.5, "#d8dce4", INK, 1); ell(ctx, 14, -68.5, 2.5, 2.5, "#3d7be0", INK, 1);   // circlet and gem
    if (eyesOpen) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(10, -58, 2.6, 1.7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#3d7be0"; ctx.fillRect(10, -59, 1.6, 1.6); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(11, -52, 3, 0.2, 1.4); ctx.stroke();
  } else if (race === "Urgal") {                         // horns, tusks and a heavy brow
    ell(ctx, 3, -61, 16, 16, skin, INK, 2.5);
    ctx.lineCap = "round";
    for (const [bx, dir] of [[-6, -1], [8, 1]]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, -72); ctx.quadraticCurveTo(bx + dir * 14, -92, bx + dir * 4 - 10, -86); ctx.stroke();
      ctx.strokeStyle = "#d8c8a0"; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.lineCap = "butt";
    rr(ctx, -2, -68, 22, 5, 2, shade(skin, -40));                     // brow
    if (eyesOpen) { ell(ctx, 12, -62, 2.6, 2.2, "#ffd84a", INK, 1); }
    rr(ctx, 4, -54, 15, 6, 3, shade(skin, -25), INK, 1.5);            // jaw
    poly(ctx, [7, -54, 9, -62, 11, -54], "#fff6e0", INK, 1.2); poly(ctx, [14, -54, 16, -61, 18, -54], "#fff6e0", INK, 1.2);   // tusks
  } else {                                               // the Skeleton
    ell(ctx, 3, -61, 15, 15, skin, INK, 2.5);
    rr(ctx, 2, -52, 15, 8, 3, skin, INK, 2);                          // jaw
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; for (let k = 5; k < 17; k += 3) { ctx.beginPath(); ctx.moveTo(k, -52); ctx.lineTo(k, -45); ctx.stroke(); }
    ell(ctx, 10, -63, 4.2, 4.6, INK); ell(ctx, -1, -63, 3.4, 4.2, INK);   // eye holes
    if (eyesOpen) { ell(ctx, 10.5, -63, 1.6, 1.6, "#ff9a2a"); ell(ctx, -0.5, -63, 1.2, 1.2, "#ff9a2a"); }
    poly(ctx, [13, -58, 15, -54, 11, -54], INK);                      // nose hole
    ctx.strokeStyle = shade(skin, -50); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -72); ctx.lineTo(-1, -68); ctx.lineTo(-4, -64); ctx.stroke();   // a crack
  }
}

// ── Enemies ──────────────────────────────────────────────────────────────────
export function drawEnemy(ctx, e, sx, sy, t) {
  const D = ENEMIES[e.type];
  ctx.save();
  ctx.translate(sx, sy);
  if (e.s === "down" || (e.s === "dead" && e.z <= 0)) { ctx.rotate(-Math.PI / 2 * e.f); ctx.translate(-12 * e.f, 4); }
  else if (e.s === "fly" || e.s === "dead") ctx.rotate(-0.8 * e.f + (e.s === "dead" ? e.t * 6 * e.f : 0));
  else if (e.s === "hurt") ctx.rotate(-0.22 * e.f);
  if (e.s === "dead") ctx.globalAlpha = Math.max(0, 1 - Math.max(0, e.t - 0.8) / 0.6);
  const sc = e.type === "king" ? 1.9 : D.big ? 1.45 : 1;
  ctx.scale(e.f * sc, sc);
  const walk = e.moving && e.s === "walk" ? Math.sin(t * 9 + e.id) : 0;
  const wind = e.s === "wind" || e.s === "cwind" || e.s === "swind";
  for (const [lx, s] of [[-6, walk], [6, -walk]]) rr(ctx, lx - 4 + s * 5, -20, 8, 20, 3, "#4a3424", INK, 2);
  ctx.translate(0, wind ? 3 : 0);
  if (e.type === "grunt") grunt(ctx, e, wind, t);
  else if (e.type === "archer") archer(ctx, e, wind, t);
  else if (e.type === "shield") shieldKnight(ctx, e, wind, t);
  else if (e.type === "brute") brute(ctx, e, wind, t);
  else king(ctx, e, wind, t);
  // just got hit: a white flash over the body; poisoned: a green glow (soft ovals, so nothing else gets painted)
  if (e.flash > 0 || e.dot?.k === "poison") {
    ctx.fillStyle = e.flash > 0 ? "rgba(255,255,255,0.55)" : "rgba(110,220,80,0.3)";
    ctx.beginPath(); ctx.ellipse(2, -58, 17, 17, 0, 0, TAU); ctx.ellipse(0, -30, 15, 15, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if (e.dot && e.s !== "dead") {                          // flames on a burning enemy, bubbles on a poisoned one
    const top = sy - 70 * sc;
    if (e.dot.k === "burn") for (let k = 0; k < 3; k++) { const fl = 12 + Math.sin(t * 14 + k * 2 + e.id) * 4; poly(ctx, [sx - 12 + k * 8, top + 10, sx - 8 + k * 8, top + 10 - fl, sx - 4 + k * 8, top + 10], ["#ff7a2a", "#ffb02a", "#ffe066"][k]); }
    else for (let k = 0; k < 3; k++) { const ph = (t * 1.2 + k / 3 + e.id * 0.1) % 1; ell(ctx, sx - 10 + k * 10, top + 6 - ph * 26, 3 + k, 3 + k, "rgba(120,220,90,0.75)", "#2f6a2a", 1); }
  }
  // a tiny health bar over a hurt enemy (the boss has the big one at the top of the screen)
  if (!D.boss && e.s !== "dead" && e.hp < e.maxHp) {
    const w = D.big ? 46 : 34, by = sy - (D.big ? 118 : 92) - (e.s === "down" ? -40 : 0);
    rr(ctx, sx - w / 2 - 1, by - 1, w + 2, 7, 3, INK);
    rr(ctx, sx - w / 2, by, Math.max(2, w * e.hp / e.maxHp), 5, 2.5, e.hp / e.maxHp > 0.35 ? "#7fdc8a" : "#ff5d73");
  }
  // the warning: a "!" over anyone about to hit you
  if (wind && Math.floor(t * 10) % 2 === 0) {
    const top = sy - 92 * sc;
    ctx.font = "900 26px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText("!", sx, top); ctx.fillStyle = "#ffe066"; ctx.fillText("!", sx, top);
  }
}
function head(ctx, x, y, r, skin) { ell(ctx, x, y, r, r, skin, INK, 2.5); }
function eyes(ctx, x, y, angry = true) {
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 2, 4, 4); ctx.fillRect(x + 6, y - 2, 4, 4);
  if (angry) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 3, y - 6); ctx.lineTo(x + 3, y - 3); ctx.moveTo(x + 12, y - 6); ctx.lineTo(x + 6, y - 3); ctx.stroke(); }
}
function grunt(ctx, e, wind) {
  rr(ctx, -12, -42, 24, 26, 7, "#8a5a34", INK, 2.5);                   // fur tunic
  ctx.fillStyle = "#6a4426"; for (let k = -10; k < 12; k += 6) ctx.fillRect(k, -20, 3, 4);
  // axe arm
  ctx.save(); ctx.translate(6, -34); ctx.rotate(wind ? -2 : e.s === "rest" ? 0.9 : 0.4);
  rr(ctx, -3, -3, 12, 7, 3, "#e0a87a", INK, 2);
  ctx.fillStyle = "#6a4426"; ctx.fillRect(9, -2, 26, 4);
  poly(ctx, [30, -12, 42, -8, 42, 8, 30, 12], "#c8ccd6", INK, 2);
  ctx.restore();
  head(ctx, 2, -56, 15, "#e0a87a");
  eyes(ctx, 4, -56);
  rr(ctx, -13, -70, 30, 10, [10, 10, 2, 2], "#8a8f9a", INK, 2);         // horned helmet
  poly(ctx, [-12, -66, -20, -84, -6, -70], "#f2ead8", INK, 2); poly(ctx, [16, -66, 24, -84, 10, -70], "#f2ead8", INK, 2);
  ctx.fillStyle = "#b8652e"; ctx.beginPath(); ctx.ellipse(4, -46, 9, 6, 0, 0, Math.PI); ctx.fill();   // beard
}
function archer(ctx, e, wind) {
  rr(ctx, -11, -42, 22, 26, 7, "#4a7a3a", INK, 2.5);
  head(ctx, 2, -56, 14, "#e8c39e");
  eyes(ctx, 4, -56, false);
  ctx.fillStyle = "#3a6a2a"; ctx.beginPath(); ctx.arc(2, -58, 17, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(18, -48); ctx.lineTo(-14, -48); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // bow (drawn back while aiming)
  const pull = wind ? 10 : 0;
  ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(16, -36, 20, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = "#ddd"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(16 + 20 * Math.cos(-1.2), -36 + 20 * Math.sin(-1.2)); ctx.lineTo(16 - pull, -36); ctx.lineTo(16 + 20 * Math.cos(1.2), -36 + 20 * Math.sin(1.2)); ctx.stroke();
  if (wind) { ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, -36); ctx.lineTo(40, -36); ctx.stroke(); }
}
function shieldKnight(ctx, e, wind) {
  rr(ctx, -12, -44, 24, 28, 6, "#8a8f9a", INK, 2.5);
  // sword behind
  ctx.save(); ctx.translate(-2, -34); ctx.rotate(wind ? -1.8 : e.s === "rest" ? 0.8 : -0.4);
  poly(ctx, [0, -2, 30, -2, 35, 0, 30, 2, 0, 2], "#e6ecf2", INK, 1.5);
  ctx.restore();
  head(ctx, 2, -58, 15, "#9aa0ab");
  rr(ctx, 4, -60, 13, 4, 2, INK);
  poly(ctx, [-4, -74, 2, -82, 8, -74], "#3d5aa8", INK, 2);
  // the big shield, out in front
  const sx = wind ? 4 : 14;
  rr(ctx, sx, -56, 16, 46, [8, 8, 14, 14], "#3d5aa8", INK, 2.5);
  ctx.fillStyle = "#ffd65a"; ctx.fillRect(sx + 6, -50, 4, 34); ctx.fillRect(sx + 1, -38, 14, 4);
}
function brute(ctx, e, wind) {
  rr(ctx, -15, -46, 30, 30, 9, "#6a3a7a", INK, 2.5);
  ctx.save(); ctx.translate(8, -38); ctx.rotate(wind ? -2.3 : e.s === "rest" ? 1 : 0.5);
  rr(ctx, -3, -4, 13, 8, 4, "#d89a6a", INK, 2);
  rr(ctx, 9, -5, 30, 10, 5, "#7a4a22", INK, 2);
  for (const k of [16, 26, 36]) poly(ctx, [k, -5, k + 3, -11, k + 6, -5], "#c8ccd6");
  ctx.restore();
  head(ctx, 2, -60, 16, "#d89a6a");
  eyes(ctx, 4, -60);
  ctx.fillStyle = INK; ctx.fillRect(2, -50, 10, 2);
  ctx.fillStyle = "#c2263a"; ctx.fillRect(-14, -66, 32, 4);           // headband
}
function king(ctx, e, wind, t) {
  ctx.fillStyle = "#a8203a"; ctx.beginPath(); ctx.moveTo(-14, -46); ctx.quadraticCurveTo(-30, -20, -24 + Math.sin(t * 4) * 2, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();   // cape
  rr(ctx, -15, -48, 30, 32, 9, "#5a3a22", INK, 2.5);
  ctx.fillStyle = "#ffd65a"; ctx.fillRect(-15, -26, 30, 5);
  const swing = e.s === "wind" ? -2.4 : e.s === "rest" ? 1.1 : e.s === "charge" ? 0.2 : e.s === "slam" ? -1.6 : 0.5;
  ctx.save(); ctx.translate(8, -40); ctx.rotate(swing);
  rr(ctx, -3, -4, 13, 8, 4, "#e0a87a", INK, 2);
  rr(ctx, 9, -6, 38, 12, 6, "#6a4426", INK, 2);
  for (const k of [20, 30, 40]) poly(ctx, [k, -6, k + 3, -13, k + 6, -6], "#c8ccd6", INK, 1);
  ctx.restore();
  head(ctx, 2, -62, 16, "#e0a87a");
  eyes(ctx, 4, -63);
  ctx.fillStyle = "#c8652e"; ctx.beginPath(); ctx.moveTo(-10, -56); ctx.quadraticCurveTo(4, -28, 18, -56); ctx.closePath(); ctx.fill();   // big beard
  poly(ctx, [-12, -74, -14, -90, -6, -82, 2, -94, 10, -82, 18, -90, 16, -74], "#ffd65a", INK, 2);   // crown
  ell(ctx, 2, -80, 2.5, 2.5, "#ff5d73");
}

// ── The creatures (side view, facing right; feet at 0,0) ─────────────────────
// Each wears its player's hat, in their colour, so you know whose it is.
export function drawCreatureForm(ctx, id, p, sx, sy, t, color, size = 1) {
  ctx.save();
  ctx.translate(sx, sy);
  if (p.down) ctx.rotate(-Math.PI / 2 * p.f);
  ctx.scale((p.f || 1) * size, size);
  const A = p.act, k = A ? Math.min(1, A.t / A.def.dur) : 0;
  const atk = A ? Math.sin(Math.min(1, A.t / ((A.def.hits?.[0] || A.def.dur * 0.4) * 1.4)) * Math.PI) : 0;
  const run = p.moving || (A && (A.def.move || A.def.steer)) ? p.walk * 7 + t * (A ? 18 : 0) : 0;
  const leg = (i) => (p.moving || (A && A.def.move) ? Math.sin(run + i * Math.PI) * 7 : 0);
  const drawers = { wolf, bear, lion, croc, hippo, rhino, raven, shark };
  wearing = { hat: p.hat || "cap", color };
  (drawers[id] || wolf)(ctx, { atk, k, leg, t, act: A, color, p, run });
  ctx.restore();
}
function legs4(ctx, xs, top, len, w, col, leg) {
  xs.forEach((x, i) => rr(ctx, x - w / 2 + leg(i % 2), top, w, len, w / 2, col, INK, 2.5));
}
// ── Hats: each player picks one, in their colour, so you know whose creature is whose ──
export const HATS = { cap: "Baseball cap", top: "Top hat", party: "Party hat", bandit: "Bandit mask" };
export const HAT_IDS = Object.keys(HATS);
let wearing = { hat: "cap", color: "#e2453c" };
// on a creature's head: (hx, hy) the top of the head, (ex, ey) the eye (for the bandit mask)
function wear(ctx, hx, hy, ex, ey, s = 1) {
  if (wearing.hat === "bandit") drawBandit(ctx, ex, ey, wearing.color, s);
  else drawHat(ctx, wearing.hat, hx, hy, wearing.color, s);
}
export function drawHat(ctx, kind, x, y, color, s = 1) {
  if (kind === "top") {
    ell(ctx, x, y, 14 * s, 3.5 * s, "#25212e", INK, 1.8);
    rr(ctx, x - 8 * s, y - 20 * s, 16 * s, 20 * s, 2 * s, "#25212e", INK, 1.8);
    ctx.fillStyle = color; ctx.fillRect(x - 8 * s, y - 7 * s, 16 * s, 5 * s);
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x - 5 * s, y - 18 * s, 2.5 * s, 9 * s);
  } else if (kind === "party") {
    poly(ctx, [x - 9 * s, y, x + 9 * s, y, x + 2 * s, y - 24 * s], color, INK, 1.8);
    ctx.save(); ctx.beginPath(); ctx.moveTo(x - 9 * s, y); ctx.lineTo(x + 9 * s, y); ctx.lineTo(x + 2 * s, y - 24 * s); ctx.closePath(); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.5 * s;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 2 * s - k * 7 * s); ctx.lineTo(x + 12 * s, y - 8 * s - k * 7 * s); ctx.stroke(); }
    ctx.restore();
    ell(ctx, x + 2 * s, y - 25 * s, 3.5 * s, 3.5 * s, "#fff", INK, 1.2);
  } else {                                                // baseball cap, peak to the front
    ctx.beginPath(); ctx.arc(x, y, 10 * s, Math.PI, 0); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
    ell(ctx, x + 12 * s, y - 0.5 * s, 9 * s, 2.6 * s, shade(color, -40), INK, 1.5);
    ell(ctx, x, y - 10 * s, 2 * s, 1.5 * s, shade(color, -40));
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(x - 2 * s, y - 6 * s, 4 * s, 3 * s);
  }
}
function drawBandit(ctx, ex, ey, color, s = 1) {
  rr(ctx, ex - 16 * s, ey - 4 * s, 28 * s, 8 * s, 3 * s, color, INK, 1.5);   // the band across the eyes
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;        // its tails flapping behind
  for (const dy of [-1, 3]) { ctx.beginPath(); ctx.moveTo(ex - 15 * s, ey + dy * s); ctx.quadraticCurveTo(ex - 22 * s, ey + (dy - 2) * s, ex - 28 * s, ey + (dy + 3) * s); ctx.lineTo(ex - 26 * s, ey + (dy + 5) * s); ctx.quadraticCurveTo(ex - 21 * s, ey + (dy + 1) * s, ex - 15 * s, ey + (dy + 3) * s); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ell(ctx, ex, ey, 3 * s, 2.4 * s, "#fff", INK, 1); ell(ctx, ex + 0.8 * s, ey, 1.4 * s, 1.4 * s, INK);   // the eye peeking through
}
function eye(ctx, x, y, r = 3.4) { ell(ctx, x, y, r, r, "#fff", INK, 1.5); ell(ctx, x + 1, y, r * 0.55, r * 0.55, INK); }
function wolf(ctx, { atk, leg, t, color }) {
  const c = "#8d96a3", d = "#6c7480";
  ctx.save(); ctx.translate(-34, -40); ctx.rotate(-0.6 + Math.sin(t * 6) * 0.15); ell(ctx, -10, 0, 16, 8, c, INK); ell(ctx, -20, -1, 6, 5, "#e8ecf0"); ctx.restore();   // bushy tail
  legs4(ctx, [-24, -14, 12, 22], -26, 26, 8, d, leg);
  ell(ctx, 0, -36, 32, 16, c, INK);
  ell(ctx, 2, -28, 22, 7, "#e8ecf0");
  ctx.save(); ctx.translate(30 + atk * 14, -46);
  poly(ctx, [-6, -12, 0, -30, 8, -12], c, INK, 2); poly(ctx, [6, -12, 14, -28, 18, -10], c, INK, 2);
  ell(ctx, 4, -4, 15, 13, c, INK);
  ctx.save(); ctx.rotate(atk * 0.3); poly(ctx, [12, -6, 34, 0, 30, 6, 12, 6], c, INK, 2); ctx.restore();
  if (atk > 0.3) poly(ctx, [12, 6, 30, 8 + atk * 8, 14, 12], "#c2263a", INK, 1.5);
  ell(ctx, 34, -1, 3.5, 3, INK);
  eye(ctx, 8, -8); wear(ctx, 5, -16, 8, -8);
  ctx.restore();
}
function bear(ctx, { atk, leg, color, act }) {
  const c = "#7a5236", d = "#5e3e28";
  legs4(ctx, [-26, -12, 14, 28], -28, 28, 13, d, leg);
  ell(ctx, -2, -48, 40, 26, c, INK);
  ell(ctx, 4, -34, 26, 10, "#a87a56");
  const roar = act && act.slot === "special" ? atk : 0;
  ctx.save(); ctx.translate(36, -60 - roar * 6); ctx.rotate(-roar * 0.3);
  ell(ctx, -6, -18, 7, 7, c, INK); ell(ctx, 12, -18, 7, 7, c, INK);
  ell(ctx, 4, -2, 20, 18, c, INK);
  ell(ctx, 18, 4, 11, 8 + roar * 6, "#c9a07a", INK, 2);
  if (roar > 0.2) ell(ctx, 22, 8, 5, 4 + roar * 5, "#5a1a1a");
  ell(ctx, 27, 0, 3.5, 3, INK);
  eye(ctx, 10, -6); wear(ctx, 4, -19, 10, -6, 1.1);
  ctx.restore();
  // swiping paw
  if (act && act.slot === "light") { ctx.save(); ctx.translate(30, -40); ctx.rotate(-1.4 + atk * 2.2); ell(ctx, 22, 0, 16, 9, c, INK); for (let k = -1; k <= 1; k++) poly(ctx, [36, k * 5 - 2, 44, k * 5, 36, k * 5 + 2], "#f2ead8"); ctx.restore(); }
}
function lion(ctx, { atk, leg, t, color, act }) {
  const c = "#e0a83e", d = "#c08a2a";
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-32, -42); ctx.quadraticCurveTo(-56, -50 + Math.sin(t * 5) * 6, -54, -70); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); ell(ctx, -54, -72, 6, 6, "#8a4a1a", INK, 2);
  legs4(ctx, [-24, -12, 14, 24], -28, 28, 9, d, leg);
  ell(ctx, -2, -40, 32, 16, c, INK);
  ctx.save(); ctx.translate(30 + atk * 10, -52);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ell(ctx, Math.cos(a) * 18, Math.sin(a) * 18, 9, 9, "#a8582a", INK, 1.5); }   // mane
  ell(ctx, 4, 0, 17, 16, c, INK);
  ell(ctx, 16, 6, 10, 7 + atk * 4, "#f0c878", INK, 2);
  ell(ctx, 24, 2, 3.5, 3, INK);
  eye(ctx, 9, -4); wear(ctx, 4, -23, 9, -4);
  ctx.restore();
  if (act && act.slot !== "special" && atk > 0.2) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(46, -42 + k * 8, 16, -1, 0.4); ctx.stroke(); } }
}
function croc(ctx, { atk, leg, t, color, act }) {
  const c = "#4f8a3a", d = "#3a6a2a";
  const roll = act && act.slot === "special" ? act.t * 14 : 0;
  ctx.save(); ctx.translate(0, -18); if (roll) ctx.rotate(roll);
  ctx.translate(0, 18);
  poly(ctx, [-30, -22, -78, -14 + Math.sin(t * 4) * 3, -30, -10], c, INK, 2.5);           // tail
  for (let k = 0; k < 5; k++) poly(ctx, [-36 - k * 9, -20 + k * 1.2, -32 - k * 9, -27 + k * 1.2, -28 - k * 9, -20 + k * 1.2], d);
  for (const x of [-22, 18]) for (const s of [0, 1]) rr(ctx, x - 5 + leg(s) * 0.6 + s * 8, -12, 9, 12, 4, d, INK, 2);
  rr(ctx, -34, -30, 64, 22, 11, c, INK, 2.5);
  for (let k = -24; k < 22; k += 10) poly(ctx, [k, -30, k + 4, -36, k + 8, -30], d);
  // long snout: the jaw opens on a snap
  ctx.save(); ctx.translate(26, -20);
  const open = act && act.slot === "light" ? atk : roll ? 0.4 : 0;
  ctx.save(); ctx.rotate(-open * 0.45); rr(ctx, 0, -10, 56, 11, 5, c, INK, 2); for (let k = 6; k < 54; k += 7) poly(ctx, [k, 1, k + 3, 5, k + 6, 1], "#fff"); ctx.restore();
  ctx.save(); ctx.rotate(open * 0.25); rr(ctx, 0, 0, 52, 8, 4, "#9ac27a", INK, 2); ctx.restore();
  ell(ctx, 6, -14, 6, 5, c, INK, 2); eye(ctx, 7, -15, 3); wear(ctx, 7, -19, 7, -15, 0.75);
  ctx.restore();
  ctx.restore();
}
function hippo(ctx, { atk, leg, color, act }) {
  const c = "#8e7aa0", d = "#6e5a80";
  legs4(ctx, [-30, -14, 14, 30], -24, 24, 15, d, leg);
  ell(ctx, -2, -46, 44, 28, c, INK);
  ell(ctx, 0, -30, 34, 10, "#b8a4c8");
  const chomp = act && act.slot === "light" ? atk : 0;
  ctx.save(); ctx.translate(36, -54);
  ell(ctx, -6, -24, 5, 5, c, INK, 2); ell(ctx, 6, -24, 5, 5, c, INK, 2);
  ell(ctx, 4, -8, 18, 16, c, INK);
  ctx.save(); ctx.rotate(-chomp * 0.6); rr(ctx, 4, -10, 30, 18, 9, c, INK, 2.5); ell(ctx, 28, -6, 2.5, 2, INK); ell(ctx, 22, -6, 2.5, 2, INK); ctx.restore();
  if (chomp > 0.15) { ctx.save(); ctx.rotate(chomp * 0.2); rr(ctx, 4, 6, 28, 12, 6, "#c86a8a", INK, 2); poly(ctx, [10, 6, 13, 13, 16, 6], "#fff"); poly(ctx, [24, 6, 27, 13, 30, 6], "#fff"); ctx.restore(); }
  else rr(ctx, 4, 6, 28, 8, 4, c, INK, 2);
  eye(ctx, 6, -14); wear(ctx, 3, -23, 6, -14, 1.1);
  ctx.restore();
}
function rhino(ctx, { atk, leg, color, act }) {
  const c = "#4a4d55", d = "#383a40";
  const charging = act && act.slot === "special";
  legs4(ctx, [-28, -14, 14, 28], -26, 26, 13, d, leg);
  ell(ctx, -2, -46, 42, 25, c, INK);
  ell(ctx, -10, -56, 18, 6, "#5c6068");
  ctx.save(); ctx.translate(38, -50); ctx.rotate(charging ? 0.25 : -atk * 0.7);
  poly(ctx, [-10, -18, -6, -30, 0, -18], c, INK, 2);
  ell(ctx, 6, 0, 20, 16, c, INK);
  rr(ctx, 10, -2, 22, 16, 8, c, INK, 2.5);
  poly(ctx, [24, -4, 40, -26, 32, -2], "#e8e0cc", INK, 2);           // big horn
  poly(ctx, [14, -10, 22, -22, 22, -8], "#e8e0cc", INK, 1.5);        // little horn
  eye(ctx, 6, -4, 3); wear(ctx, 1, -16, 6, -4);
  ctx.restore();
  if (charging) { ctx.fillStyle = "rgba(200,180,150,0.6)"; for (let k = 0; k < 4; k++) ell(ctx, -50 - k * 16, -6 - (k % 2) * 6, 10 - k, 7 - k * 0.8, "rgba(200,180,150,0.55)"); }
}
function raven(ctx, { atk, t, color, act }) {
  const c = "#2a2840", d = "#1a1830";
  const flap = Math.sin(t * 14) * (act ? 0.5 : 1);
  ctx.save(); ctx.translate(0, -36 + Math.sin(t * 7) * 3);
  // far wing
  ctx.save(); ctx.translate(-6, -8); ctx.rotate(-0.4 - flap * 0.7); poly(ctx, [0, 0, -46, -24, -40, -8, -52, 0, -34, 6], d, INK, 2); ctx.restore();
  poly(ctx, [-22, 0, -52, -8, -50, 8, -24, 8], d, INK, 2);            // tail
  ell(ctx, 0, 0, 28, 16, c, INK);
  ctx.save(); ctx.translate(24 + atk * 12, -12 + atk * 10);
  ell(ctx, 0, 0, 13, 12, c, INK);
  poly(ctx, [10, -4, 32, 2, 10, 6], "#e8b83a", INK, 2);
  eye(ctx, 4, -3, 3); wear(ctx, 0, -11, 4, -3, 0.85);
  ctx.restore();
  // near wing
  ctx.save(); ctx.translate(-2, -4); ctx.rotate(0.2 + flap * 0.8); poly(ctx, [0, 0, -50, -30, -44, -10, -56, 2, -34, 8], "#3a3858", INK, 2); ctx.restore();
  for (const s of [0, 1]) { ctx.strokeStyle = "#e8b83a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4 + s * 8, 12); ctx.lineTo(-6 + s * 8, 24); ctx.stroke(); }
  ctx.restore();
}
function shark(ctx, { atk, leg, t, color, act, p }) {
  const c = "#6b8aa8", d = "#4e6a88";
  if (p.burrow) {                                       // underground: just the fin cutting through the dirt
    for (let k = 0; k < 5; k++) ell(ctx, -20 - k * 14 + Math.sin(t * 20 + k) * 3, -2, 9 - k, 4, "rgba(120,90,60,0.7)");
    poly(ctx, [-14, 0, 4, -34, 16, 0], c, INK, 2.5);
    if (wearing.hat !== "bandit") drawHat(ctx, wearing.hat, 4, -32, color, 0.7);
    return;
  }
  for (const [x, s] of [[-16, 0], [14, 1]]) rr(ctx, x - 6 + leg(s), -22, 11, 22, 5, d, INK, 2.5);   // its little legs
  poly(ctx, [-34, -32, -66, -56 + Math.sin(t * 6) * 4, -58, -32, -66, -10 + Math.sin(t * 6) * 4], c, INK, 2.5);   // tail fin
  ell(ctx, 0, -32, 40, 18, c, INK);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -32, 40, 18, 0, 0, TAU); ctx.clip(); ell(ctx, 4, -20, 38, 10, "#e4ecf4"); ctx.restore();
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  poly(ctx, [-8, -48, 4, -76, 16, -48], c, INK, 2.5);               // the dorsal fin
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = d; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14 + k * 5, -36); ctx.lineTo(12 + k * 5, -26); ctx.stroke(); }   // gills
  ctx.save(); ctx.translate(30, -28);
  const bite = act && act.slot === "light" ? atk : 0;
  poly(ctx, [-4, 0, 14, 2 + bite * 6, -4, 6 + bite * 8], "#5a1a2a", INK, 1.5);
  for (let k = 0; k < 4; k++) poly(ctx, [-2 + k * 4, 1, 0 + k * 4, 5, 2 + k * 4, 1], "#fff");
  eye(ctx, 0, -10, 3.2); wear(ctx, -3, -15, 0, -10);
  ctx.restore();
}

// ── Effects, projectiles, pick-ups ───────────────────────────────────────────
function drawFx(ctx, f, sx, sy) {
  const k = f.t / 0.6;
  if (f.k === "hit") {
    const r = (f.big ? 26 : 18) * (0.5 + k);
    ctx.save(); ctx.translate(sx, sy); ctx.globalAlpha = 1 - k;
    ctx.fillStyle = "#fff6b0"; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr2 = i % 2 ? r : r * 0.45; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#ff8a2a"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  } else if (f.k === "block") {
    ctx.globalAlpha = 1 - k; ell(ctx, sx, sy, 10 + k * 20, 16 + k * 24, null, "#8ec4ff", 4); ctx.globalAlpha = 1;
  } else if (f.k === "dust") {
    ctx.globalAlpha = 0.6 * (1 - k); for (const s of [-1, 1]) ell(ctx, sx + s * (10 + k * 30), sy - 4, 12 - k * 6, 6, "#d8c8a8"); ctx.globalAlpha = 1;
  } else if (f.k === "ouch") {
    ctx.globalAlpha = 1 - k; ell(ctx, sx, sy, 18 + k * 10, 18 + k * 10, null, "#ff5d73", 3); ctx.globalAlpha = 1;
  } else if (f.k === "heal") {
    ctx.globalAlpha = 1 - k; ctx.fillStyle = "#7fdc8a"; ctx.fillRect(sx - 3, sy - 12 - k * 30, 6, 18); ctx.fillRect(sx - 9, sy - 6 - k * 30, 18, 6); ctx.globalAlpha = 1;
  } else if (f.k === "bolt") {                          // lightning from the sky
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = "#fff6a0"; ctx.lineWidth = 7 - k * 4; ctx.lineJoin = "round";
    ctx.beginPath(); let x = sx, y = -10; ctx.moveTo(x, y);
    for (let i = 1; i <= 7; i++) { x = sx + (i % 2 ? 14 : -10) * (1 - i / 8); y = -10 + (sy + 10) * i / 7; ctx.lineTo(x, y); }
    ctx.stroke(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
    ell(ctx, sx, sy - 4, 26 * (1 - k * 0.5), 8, "rgba(255,240,120,0.5)");
    ctx.globalAlpha = 1;
  } else if (f.k === "flame") {                         // Orange's flame slice
    ctx.save(); ctx.translate(sx, sy); ctx.scale(f.f || 1, 1); ctx.globalAlpha = 1 - k;
    for (const [r, c] of [[56, "#ff5a1a"], [44, "#ffa02a"], [30, "#ffe066"]]) { ctx.strokeStyle = c; ctx.lineWidth = 12 - k * 6; ctx.beginPath(); ctx.arc(-20, 0, r * (0.7 + k * 0.5), -1.2, 1.2); ctx.stroke(); }
    ctx.restore();
  } else if (f.k === "thrust") {                        // Green's poison thrust
    ctx.save(); ctx.translate(sx, sy); ctx.scale(f.f || 1, 1); ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = "#7fdc5a"; ctx.lineWidth = 10 - k * 6; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(70 + k * 20, 0); ctx.stroke();
    for (let i = 0; i < 5; i++) ell(ctx, -20 + i * 22, -8 + Math.sin(i * 2) * 8 - k * 14, 4, 4, "rgba(120,220,90,0.8)");
    ctx.restore();
  } else if (f.k === "splash") {
    ctx.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.15 + i * 0.14); ell(ctx, sx + Math.cos(a) * (10 + k * 30), sy + Math.sin(a) * (10 + k * 30), 4, 4, "#8ec8ff"); } ctx.globalAlpha = 1;
  } else if (f.k === "wave") {
    ctx.globalAlpha = 1 - k; ell(ctx, sx, sy, 30 + k * 220, 8 + k * 60, null, "#ffe066", 6); ell(ctx, sx, sy, 20 + k * 180, 6 + k * 48, null, "#ff8a2a", 3); ctx.globalAlpha = 1;
  }
}
function drawProj(ctx, b, sx, sy) {
  const f = Math.sign(b.vx) || 1;
  if (b.kind === "wave") {                              // Blue's rolling wave of water
    ctx.save(); ctx.translate(sx, sy); ctx.scale(f, 1);
    const g = ctx.createLinearGradient(0, -50, 0, 0); g.addColorStop(0, "#bfe4ff"); g.addColorStop(1, "#2f7ad0");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-30, -36, 4, -48); ctx.quadraticCurveTo(26, -50, 22, -30); ctx.quadraticCurveTo(10, -36, 8, -22); ctx.quadraticCurveTo(14, -6, 30, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#1f4a8a"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#fff"; for (let i = 0; i < 4; i++) ell(ctx, 6 + i * 5, -46 + Math.sin(i) * 3, 3, 2, "#ffffff");
    ctx.restore();
    return;
  }
  if (b.kind === "arrow" || b.kind === "parrow") {
    ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - f * 18, sy); ctx.lineTo(sx + f * 14, sy); ctx.stroke();
    poly(ctx, [sx + f * 20, sy, sx + f * 12, sy - 4, sx + f * 12, sy + 4], "#c8ccd6");
    poly(ctx, [sx - f * 18, sy, sx - f * 24, sy - 5, sx - f * 14, sy], "#e8e0cc"); poly(ctx, [sx - f * 18, sy, sx - f * 24, sy + 5, sx - f * 14, sy], "#e8e0cc");
  } else {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(f, 1);
    poly(ctx, [-16, 0, 0, -5, 16, 0, 0, 5], "#2a2840", "#5a5878", 1.5);
    ctx.strokeStyle = "#5a5878"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.restore();
  }
}
function drawApple(ctx, sx, sy, t) {
  const b = Math.sin(t * 4) * 3;
  ell(ctx, sx, sy + 2, 10, 4, "rgba(0,0,0,0.25)");
  ell(ctx, sx, sy - 12 + b, 10, 10, "#e23a3a", INK, 2);
  ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(sx - 4, sy - 16 + b, 3, 2, -0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = "#5a3a1a"; ctx.fillRect(sx - 1, sy - 26 + b, 2, 6);
  ell(ctx, sx + 5, sy - 24 + b, 5, 2.5, "#4caf50", null, 0, -0.4);
}

// ── The whole scene ──────────────────────────────────────────────────────────
// st: the game (players, enemies, proj, drops, fx, camX); t: seconds; me: my player index
export function drawScene(ctx, st, t, opts = {}) {
  const L = LEVELS[st.level];
  const cam = st.camX;
  let shake = 0;
  for (const f of st.fx) if (f.k === "wave" || (f.k === "hit" && f.big)) shake = Math.max(shake, (f.k === "wave" ? 10 : 4) * (1 - f.t / 0.6));
  ctx.save();
  if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawBackground(ctx, L.theme, cam, t);
  if (L.theme === "keep") drawThrone(ctx, st.len - 120 - cam);
  // the exit flag once a level's waves are all beaten
  if (st.exit && L.theme !== "keep") { const fx = st.len - 60 - cam; ctx.fillStyle = "#5a3a1a"; ctx.fillRect(fx, GROUND - 90, 5, 110); poly(ctx, [fx + 5, GROUND - 90, fx + 50, GROUND - 76 + Math.sin(t * 5) * 4, fx + 5, GROUND - 62], "#ffd65a", INK, 2); }

  const things = [];
  for (const d of st.drops) things.push({ y: d.y, draw: () => drawApple(ctx, d.x - cam, GROUND + d.y, t) });
  for (const e of st.enemies) things.push({ y: e.y, draw: () => { shadow(ctx, e.x - cam, GROUND + e.y, ENEMIES[e.type].big ? 36 : 22, e.z); drawEnemy(ctx, e, e.x - cam, GROUND + e.y - e.z, t); } });
  st.players.forEach((p, i) => {
    if (!p) return;
    things.push({ y: p.y, draw: () => {
      const blink = p.inv > 0 && !p.down && Math.floor(t * 16) % 2 === 0;
      const sx = p.x - cam, sy = GROUND + p.y - p.z;
      const color = P_COLORS[p.color % P_COLORS.length];
      shadow(ctx, sx, GROUND + p.y, p.form ? 34 : 20, p.z);
      ctx.save(); if (blink) ctx.globalAlpha = 0.45;
      if (p.form) drawCreatureForm(ctx, p.form, p, sx, sy, t, color, 1.3); else drawKnight(ctx, p, sx, sy, t, color);
      ctx.restore();
      // name tag, and the revive ring over a knocked-out knight
      ctx.font = "800 12px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = INK;
      const tag = opts.names?.[i] || P_NAMES[p.color % 4];
      const ty = sy - (p.form ? (p.form === "raven" ? 118 : 112) : 96);
      ctx.strokeText(tag, sx, ty); ctx.fillStyle = color; ctx.fillText(tag, sx, ty);
      if (p.down) {
        ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.arc(sx, sy - 50, 18, 0, TAU); ctx.stroke();
        ctx.strokeStyle = "#7fdc8a"; ctx.beginPath(); ctx.arc(sx, sy - 50, 18, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, (p.reviveT || 0) / 1.6)); ctx.stroke();
      }
    } });
  });
  things.sort((a, b) => a.y - b.y);
  for (const th of things) th.draw();
  for (const b of st.proj) drawProj(ctx, b, b.x - cam, GROUND + b.y - b.z);
  for (const f of st.fx) drawFx(ctx, f, f.x - cam, GROUND + f.y - f.z);
  ctx.restore();
  drawHud(ctx, st, t, opts);
}
function shadow(ctx, sx, sy, r, z) { ell(ctx, sx, sy, r * Math.max(0.5, 1 - z / 300), r * 0.32 * Math.max(0.5, 1 - z / 300), "rgba(0,0,0,0.25)"); }

// ── HUD: health, the creature meter, lives, the boss bar, GO! ─────────────────
function drawHud(ctx, st, t, opts) {
  st.players.forEach((p, i) => {
    if (!p) return;
    const right = i === 1, x = right ? VIEW_W - 250 : 14, y = 12;
    const color = P_COLORS[p.color % P_COLORS.length];
    rr(ctx, x, y, 236, 74, 14, "rgba(20,16,32,0.72)", "rgba(255,255,255,0.18)", 1.5);
    // a little helmet portrait (or the creature's face)
    ctx.save(); ctx.beginPath(); ctx.arc(x + 34, y + 37, 26, 0, TAU); ctx.fillStyle = shade(color, -40); ctx.fill(); ctx.clip();
    if (p.form) drawCreatureForm(ctx, p.form, { f: 1, walk: 0, hat: p.hat }, x + 10, y + 74 + (p.form === "raven" ? 18 : 0), t, color, 0.75);
    else drawKnight(ctx, { f: 1, walk: 0, color: p.color }, x + 32, y + 104, t, color, { noStars: true });
    ctx.restore();
    ctx.font = "900 13px system-ui"; ctx.textAlign = "left"; ctx.fillStyle = color;
    const nm = opts.names?.[i] || P_NAMES[p.color % 4];
    ctx.fillText(`${nm}  Lv ${p.lvl}`, x + 68, y + 20);
    bar(ctx, x + 68, y + 28, 156, 12, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? "#7fdc8a" : "#ff5d73");
    if (p.form) {
      bar(ctx, x + 68, y + 46, 156, 10, p.formT / 14, CREATURES[p.form].color);
      ctx.font = "800 11px system-ui"; ctx.fillStyle = "#fff"; ctx.fillText(`${CREATURES[p.form].name}!  X = ${CREATURES[p.form].special.name}`, x + 68, y + 69);
    } else {
      const full = p.meter >= 100;
      bar(ctx, x + 68, y + 46, 156, 10, p.meter / 100, full ? (Math.floor(t * 6) % 2 ? "#ffe066" : "#ff9a2a") : "#c9a7ff");
      ctx.font = "800 11px system-ui"; ctx.fillStyle = full ? "#ffe066" : "rgba(255,255,255,0.75)";
      ctx.fillText(full ? `Press C: become a ${CREATURES[p.creature]?.name || "creature"}!` : `${CREATURES[p.creature]?.name || ""} meter`, x + 68, y + 69);
      const P = powerOf(p.color), ready = !(p.pwCd > 0);
      ctx.textAlign = "right"; ctx.fillStyle = ready ? color : "rgba(255,255,255,0.4)";
      ctx.fillText(ready ? `X: ${P.name}` : `${P.name} ${Math.ceil(p.pwCd)}`, x + 224, y + 20); ctx.textAlign = "left";
    }
  });
  // lives
  const heartsY = st.enemies.some(e => ENEMIES[e.type].boss && e.s !== "dead") ? 100 : 76;
  for (let k = 0; k < (st.lives ?? 0); k++) heart(ctx, VIEW_W / 2 - (st.lives - 1) * 16 + k * 32, heartsY);
  // boss bar, across the top between the two players' panels
  const boss = st.enemies.find(e => ENEMIES[e.type].boss && e.s !== "dead");
  if (boss) {
    rr(ctx, VIEW_W / 2 - 200, 44, 400, 40, 12, "rgba(20,16,32,0.72)", "rgba(255,214,90,0.5)", 1.5);
    ctx.font = "900 14px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = INK;
    ctx.strokeText(ENEMIES[boss.type].name, VIEW_W / 2, 60); ctx.fillStyle = "#ffd65a"; ctx.fillText(ENEMIES[boss.type].name, VIEW_W / 2, 60);
    bar(ctx, VIEW_W / 2 - 186, 66, 372, 12, boss.hp / boss.maxHp, "#e2453c");
  }
  if (st.go > 0 && Math.floor(t * 3) % 2 === 0) {
    ctx.font = "900 46px system-ui"; ctx.textAlign = "right"; ctx.lineWidth = 6; ctx.strokeStyle = INK;
    ctx.strokeText("GO!", VIEW_W - 90, 200); ctx.fillStyle = "#ffe066"; ctx.fillText("GO!", VIEW_W - 90, 200);
    poly(ctx, [VIEW_W - 76, 170, VIEW_W - 30, 186, VIEW_W - 76, 202], "#ffe066", INK, 3);
  }
  if (st.t < 3) {
    const L = LEVELS[st.level];
    ctx.globalAlpha = Math.min(1, (3 - st.t) * 1.5);
    ctx.font = "900 44px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 7; ctx.strokeStyle = INK;
    ctx.strokeText(L.name, VIEW_W / 2, 190); ctx.fillStyle = "#fff"; ctx.fillText(L.name, VIEW_W / 2, 190);
    ctx.font = "800 16px system-ui"; ctx.lineWidth = 4; ctx.strokeText(`Level ${st.level + 1}`, VIEW_W / 2, 148); ctx.fillStyle = "#ffd65a"; ctx.fillText(`Level ${st.level + 1}`, VIEW_W / 2, 148);
    ctx.globalAlpha = 1;
  }
  if (st.exit && st.phase === "play" && !st.enemies.some(e => e.s !== "dead")) {
    ctx.font = "900 40px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 7; ctx.strokeStyle = INK;
    ctx.strokeText("All clear!", VIEW_W / 2, 210); ctx.fillStyle = "#ffe066"; ctx.fillText("All clear!", VIEW_W / 2, 210);
  }
  if (st.players.every(p => p && p.down) && st.lives > 0) {
    ctx.font = "900 26px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = INK;
    ctx.strokeText("Using a life...", VIEW_W / 2, 220); ctx.fillStyle = "#ff8ab8"; ctx.fillText("Using a life...", VIEW_W / 2, 220);
  }
}
function bar(ctx, x, y, w, h, frac, color) {
  rr(ctx, x, y, w, h, h / 2, "rgba(0,0,0,0.5)");
  if (frac > 0) rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2, color);
  rr(ctx, x, y, w, h, h / 2, null, "rgba(255,255,255,0.35)", 1.2);
}
function heart(ctx, x, y) {
  ctx.fillStyle = "#ff5d73"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 14, y - 2, x - 6, y - 12, x, y - 4); ctx.bezierCurveTo(x + 6, y - 12, x + 14, y - 2, x, y + 8); ctx.fill(); ctx.stroke();
}

// A creature's picture for the menus (standing still, facing right).
export function drawCreatureCard(ctx, id, w, h, t, color, locked, hat = "cap") {
  ctx.clearRect(0, 0, w, h);
  const s = Math.min(w / 170, h / 120);
  ctx.save(); ctx.translate(w / 2 - 6 * s, h - 12 * s); ctx.scale(s, s);
  if (locked) { ctx.globalAlpha = 0.9; ctx.filter = "brightness(0)"; }
  drawCreatureForm(ctx, id, { f: 1, walk: 0, moving: false, act: null, hat }, 0, id === "raven" ? -10 : 0, t, color);
  ctx.restore();
  ctx.filter = "none"; ctx.globalAlpha = 1;
}
export { levelOf };