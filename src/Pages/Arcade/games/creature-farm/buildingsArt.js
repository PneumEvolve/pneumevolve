// src/Pages/Arcade/games/creature-farm/buildingsArt.js
//
// Drawings for the newer buildings (the Hat Maker and the Farm Projects), in the
// same style as the house and workshops: plank walls with light and dark lines,
// stone foundations, shingled roofs with a soft shine, cream window frames that
// glow, and soft outlines (no thick dark strokes). Everything is drawn with its
// feet at (x, y).

import { drawHat } from "./hats";

const TAU = Math.PI * 2;
const OUTLINE = "rgba(0,0,0,0.35)";

function shadow(ctx, x, y, rx, ry = rx * 0.18) {
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(x + 3, y + 1, rx, ry, 0, 0, TAU); ctx.fill();
}
// Plank wall: base colour, light and dark lines, darker corner posts. (x, y) = top left.
function planks(ctx, x, y, w, h, col) {
  ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(0,0,0,0.09)"; for (let yy = y + 6; yy < y + h; yy += 6) ctx.fillRect(x, yy, w, 1);
  ctx.fillStyle = "rgba(255,255,255,0.12)"; for (let yy = y + 1; yy < y + h; yy += 6) ctx.fillRect(x, yy, w, 1);
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x, y, 3, h); ctx.fillRect(x + w - 3, y, 3, h);
}
// Stone foundation strip along the bottom of a wall.
function foundation(ctx, x, y, w) {
  ctx.fillStyle = "#8c8781"; ctx.fillRect(x - 2, y, w + 4, 6);
  ctx.fillStyle = "#a39e98"; for (let xx = x - 1; xx < x + w; xx += 11) { ctx.beginPath(); ctx.roundRect(xx, y + 1, 9, 4, 1.5); ctx.fill(); }
}
// Shingled triangle roof from (l, base) to (r, base) peaking at (cx, apex).
function roof(ctx, l, r, base, apex, col, cx = (l + r) / 2) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(l, base); ctx.lineTo(cx, apex); ctx.lineTo(r, base); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.clip();
  for (let row = 0, yy = base; yy > apex - 4; yy -= 5, row++) {
    ctx.fillStyle = row % 2 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)";
    for (let xx = l - 6 + (row % 2) * 4; xx < r + 6; xx += 8) { ctx.beginPath(); ctx.arc(xx, yy, 4.2, 0, Math.PI); ctx.fill(); }
  }
  const shine = ctx.createLinearGradient(l, apex, cx, base);
  shine.addColorStop(0, "rgba(255,255,255,0.22)"); shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine; ctx.fillRect(l, apex, cx - l, base - apex);
  ctx.restore();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(l, base); ctx.lineTo(cx, apex); ctx.lineTo(r, base); ctx.stroke();
}
// The soft shadow a roof casts on the wall below it.
function eaveShade(ctx, x, y, w) {
  const g = ctx.createLinearGradient(0, y, 0, y + 8);
  g.addColorStop(0, "rgba(0,0,0,0.28)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(x, y, w, 8);
}
// Cream-framed window with a warm glass gradient. glow 0..1.
function windowGlass(ctx, x, y, w, h, glow = 0.5, tint = null) {
  ctx.fillStyle = "#f4ead8"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (tint) { g.addColorStop(0, tint[0]); g.addColorStop(1, tint[1]); }
  else { g.addColorStop(0, `rgba(255,244,194,${0.55 + glow * 0.45})`); g.addColorStop(1, `rgba(255,190,90,${0.4 + glow * 0.6})`); }
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#f4ead8"; ctx.fillRect(x + w / 2 - 0.5, y, 1, h); ctx.fillRect(x, y + h / 2 - 0.5, w, 1);
}
function door(ctx, x, y, w = 12, h = 17) {
  ctx.fillStyle = "#f4ead8"; ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 2, [5, 5, 0, 0]); ctx.fill();
  ctx.fillStyle = "#6b4429"; ctx.beginPath(); ctx.roundRect(x, y, w, h, [4, 4, 0, 0]); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(x + w / 2 - 0.5, y + 1, 1, h - 1);
  ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.arc(x + w - 2.5, y + h * 0.55, 1.1, 0, TAU); ctx.fill();
}
// A rounded stone (for walls, rings and towers).
function stone(ctx, x, y, w, h, light = "#b3ada6", dark = "#8c8781") {
  ctx.fillStyle = dark; ctx.beginPath(); ctx.roundRect(x, y + 0.8, w, h, 2); ctx.fill();
  ctx.fillStyle = light; ctx.beginPath(); ctx.roundRect(x, y, w, h - 0.8, 2); ctx.fill();
}
// ── The Hat Maker ─────────────────────────────────────────────────────────────
// A little shop: cream planks, a plum shingled roof, a bay window full of hats,
// a striped awning, and a big top hat sitting on the roof.
export function drawHatMakerArt(ctx, x, y, t = 0) {
  ctx.save();
  shadow(ctx, x, y, 40, 7);
  const wl = x - 30, ww = 60, top = y - 34;
  planks(ctx, wl, top, ww, 30, "#f1dcc0");
  foundation(ctx, wl, y - 5, ww);
  roof(ctx, x - 37, x + 37, top + 3, y - 62, "#7d5aa8");
  eaveShade(ctx, wl, top + 2, ww);
  // striped awning over the bay window
  const ax = x - 4, ay = top + 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#fff8e8" : "#e86a8a";
    ctx.beginPath(); ctx.moveTo(ax + i * 5.5, ay); ctx.lineTo(ax + i * 5.5 + 5.5, ay); ctx.lineTo(ax + i * 5.5 + 5.5, ay + 5); ctx.arc(ax + i * 5.5 + 2.75, ay + 5, 2.75, 0, Math.PI); ctx.closePath(); ctx.fill();
  }
  // bay window with three little hats on display
  windowGlass(ctx, ax + 1, ay + 9, 31, 13, 0.6);
  ctx.save(); ctx.beginPath(); ctx.rect(ax + 1, ay + 9, 31, 13); ctx.clip();
  [["hardhat", ax + 7], ["wizard", ax + 16.5], ["rainhat", ax + 26]].forEach(([h, hx], i) => { ctx.save(); ctx.translate(hx, ay + 20 + (i === 1 ? 1 : 0)); drawHat(ctx, h, 0, 0.32); ctx.restore(); });
  ctx.restore();
  door(ctx, x - 24, y - 22, 12, 17);
  // the big top hat on the roof ridge (bobs a little)
  const bob = Math.sin(t * 2) * 1;
  ctx.save(); ctx.translate(x, y - 64 + bob);
  const hg = ctx.createLinearGradient(-9, 0, 9, 0);
  hg.addColorStop(0, "#3a3352"); hg.addColorStop(0.45, "#55507a"); hg.addColorStop(1, "#2a2440");
  ctx.fillStyle = "#2a2440"; ctx.beginPath(); ctx.ellipse(0, 0, 14, 3.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(-9, -17, 18, 17, [3, 3, 0, 0]); ctx.fill();
  ctx.fillStyle = "#e86a8a"; ctx.fillRect(-9, -6, 18, 3.5);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(-6, -15, 2.5, 12);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-9, -17, 18, 17, [3, 3, 0, 0]); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// ── Farm Projects ─────────────────────────────────────────────────────────────
export function drawProjectArt(ctx, id, x, y, t = 0) {
  ctx.save();
  if (id === "well") drawWell(ctx, x, y, t);
  else if (id === "hotel") drawHotel(ctx, x, y, t);
  else if (id === "lighthouse") drawLighthouse(ctx, x, y, t);
  else if (id === "garden") drawGarden(ctx, x, y, t);
  else if (id === "tower") drawTower(ctx, x, y, t);
  ctx.restore();
}

function drawWell(ctx, x, y, t) {
  shadow(ctx, x, y, 22, 5);
  // stone ring (back half, water, front half)
  ctx.fillStyle = "#7a746d"; ctx.beginPath(); ctx.ellipse(x, y - 16, 17, 5.5, 0, 0, TAU); ctx.fill();
  const wg = ctx.createLinearGradient(0, y - 20, 0, y - 12);
  wg.addColorStop(0, "#5aa0d8"); wg.addColorStop(1, "#2f5f9a");
  ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(x, y - 16, 13.5, 3.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(x - 4 + Math.sin(t) * 1.5, y - 16.5, 3, 0.8, 0, 0, TAU); ctx.fill();
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const sx = x - 17 + i * 7 + (row % 2) * 3.5 - 1;
    if (sx > x + 14) continue;
    stone(ctx, sx, y - 15 + row * 5, 6.5, 4.6);
  }
  // posts
  for (const px of [x - 15, x + 12]) {
    ctx.fillStyle = "#7a5230"; ctx.fillRect(px, y - 44, 3.5, 30);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(px, y - 44, 1, 30);
  }
  // crank bar + rope + bucket
  ctx.fillStyle = "#5e3c22"; ctx.fillRect(x - 15, y - 36, 30, 2.5);
  ctx.strokeStyle = "#c9b593"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 27 + Math.sin(t * 1.2) * 1.5); ctx.stroke();
  const by = y - 27 + Math.sin(t * 1.2) * 1.5;
  ctx.fillStyle = "#8a5a34"; ctx.beginPath(); ctx.moveTo(x - 4, by); ctx.lineTo(x + 4, by); ctx.lineTo(x + 3, by + 6); ctx.lineTo(x - 3, by + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5e3c22"; ctx.fillRect(x - 4, by + 2, 8, 1);
  // little shingled roof
  roof(ctx, x - 22, x + 22, y - 42, y - 58, "#a0573a");
}

function drawHotel(ctx, x, y, t) {
  shadow(ctx, x, y, 42, 7);
  const wl = x - 32, ww = 64, top = y - 52;
  planks(ctx, wl, top, ww, 48, "#ffe2bd");
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(wl, top + 24, ww, 2);          // floor line between storeys
  foundation(ctx, wl, y - 5, ww);
  roof(ctx, x - 39, x + 39, top + 3, y - 78, "#c4573a");
  eaveShade(ctx, wl, top + 2, ww);
  // windows: blankets (pink stripes) at the bottom of each, warm light
  const glow = 0.5 + 0.2 * Math.sin(t * 0.7);
  for (const [wx, wy] of [[x - 26, top + 6], [x - 7, top + 6], [x + 12, top + 6], [x - 26, top + 30], [x + 12, top + 30]]) {
    windowGlass(ctx, wx, wy, 13, 11, glow);
    ctx.fillStyle = "#ff9ad0"; ctx.fillRect(wx, wy + 8, 13, 3);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(wx, wy + 9, 13, 0.8);
  }
  door(ctx, x - 6, y - 22, 12, 17);
  // little porch roof over the door
  ctx.fillStyle = "#c4573a"; ctx.beginPath(); ctx.moveTo(x - 11, y - 24); ctx.lineTo(x + 11, y - 24); ctx.lineTo(x + 8, y - 28); ctx.lineTo(x - 8, y - 28); ctx.closePath(); ctx.fill();
  // sign on the roof
  ctx.fillStyle = "#fff8e8"; ctx.beginPath(); ctx.roundRect(x - 15, top - 12, 30, 9, 3); ctx.fill();
  ctx.strokeStyle = "#8a5a34"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = "#8a4b3a"; ctx.font = "bold 7px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("HOTEL", x, top - 7.4);
}

function drawLighthouse(ctx, x, y, t) {
  shadow(ctx, x, y, 16, 4);
  // stone base
  for (let i = 0; i < 4; i++) stone(ctx, x - 15 + i * 7.5, y - 6, 7, 6);
  // tapered tower with soft round shading
  const top = y - 62, bw = 11, tw = 7.5;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x - bw, y - 6); ctx.lineTo(x - tw, top); ctx.lineTo(x + tw, top); ctx.lineTo(x + bw, y - 6); ctx.closePath();
  const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
  g.addColorStop(0, "#d9d4cc"); g.addColorStop(0.4, "#ffffff"); g.addColorStop(1, "#cfc9c0");
  ctx.fillStyle = g; ctx.fill(); ctx.clip();
  // red bands (shaded too)
  for (const yy of [y - 20, y - 42]) {
    const rg = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
    rg.addColorStop(0, "#b83a3a"); rg.addColorStop(0.4, "#e85a5a"); rg.addColorStop(1, "#a83434");
    ctx.fillStyle = rg; ctx.fillRect(x - bw, yy - 9, bw * 2, 9);
  }
  ctx.fillStyle = "#9fe0ff"; ctx.fillRect(x - 2, y - 32, 4, 5);
  ctx.restore();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - bw, y - 6); ctx.lineTo(x - tw, top); ctx.lineTo(x + tw, top); ctx.lineTo(x + bw, y - 6); ctx.stroke();
  // balcony + lamp room
  ctx.fillStyle = "#5a5a66"; ctx.fillRect(x - 10, top - 2, 20, 3);
  const lg = ctx.createLinearGradient(0, top - 12, 0, top - 2);
  lg.addColorStop(0, "#fff6c2"); lg.addColorStop(1, "#ffcc4a");
  ctx.fillStyle = lg; ctx.fillRect(x - 6, top - 12, 12, 10);
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x - 0.5, top - 12, 1, 10);
  // red dome roof
  ctx.fillStyle = "#c84646"; ctx.beginPath(); ctx.moveTo(x - 8, top - 12); ctx.quadraticCurveTo(x, top - 24, x + 8, top - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.beginPath(); ctx.ellipse(x - 3, top - 15, 2, 1.2, -0.5, 0, TAU); ctx.fill();
  // the light: a warm glow and a slowly turning beam
  const lamp = ctx.createRadialGradient(x, top - 7, 1, x, top - 7, 22);
  lamp.addColorStop(0, "rgba(255,240,170,0.6)"); lamp.addColorStop(1, "rgba(255,240,170,0)");
  ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(x, top - 7, 22, 0, TAU); ctx.fill();
  const a = t * 1.2, len = 80;
  const beam = ctx.createLinearGradient(x, top - 7, x + Math.cos(a) * len, top - 7 + Math.sin(a) * 10);
  beam.addColorStop(0, "rgba(255,240,170,0.28)"); beam.addColorStop(1, "rgba(255,240,170,0)");
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x, top - 7);
  ctx.lineTo(x + Math.cos(a) * len, top - 7 + Math.sin(a) * 10 - 9); ctx.lineTo(x + Math.cos(a) * len, top - 7 + Math.sin(a) * 10 + 9); ctx.closePath(); ctx.fill();
}

function drawGarden(ctx, x, y, t) {
  shadow(ctx, x, y, 28, 6);
  // soil bed with a stone border
  ctx.fillStyle = "#6b4a2e"; ctx.beginPath(); ctx.ellipse(x, y - 5, 25, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(x - 16 + i * 6.5, y - 5 + (i % 2) * 2 - 1, 2, 0.8, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, sx = x + Math.cos(a) * 25, sy = y - 5 + Math.sin(a) * 8;
    if (Math.sin(a) < -0.2) continue;                                              // back stones hidden behind the bed
    stone(ctx, sx - 3.5, sy - 2.5, 7, 4.5);
  }
  // crystals: shaded facets, a shine, gently growing
  const cols = [["#3fc9b8", "#9ff6ea"], ["#8a5ad8", "#d2b8ff"], ["#3f86d8", "#a9d4ff"], ["#d85a9a", "#ffb8dc"], ["#3fc9b8", "#9ff6ea"]];
  [[-13, 13], [-5, 20], [3, 15], [12, 21], [-1, 9]].forEach(([cx, h], i) => {
    const g = h + Math.sin(t * 1.1 + i) * 1.2, bx = x + cx, by = y - 6 + (i === 4 ? 3 : 0);
    ctx.fillStyle = cols[i][0]; ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx - 3, by - g * 0.75); ctx.lineTo(bx, by - g); ctx.lineTo(bx + 3, by - g * 0.75); ctx.lineTo(bx + 4, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = cols[i][1]; ctx.beginPath(); ctx.moveTo(bx - 3, by - g * 0.75); ctx.lineTo(bx, by - g); ctx.lineTo(bx, by); ctx.lineTo(bx - 4, by); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx - 3, by - g * 0.75); ctx.lineTo(bx, by - g); ctx.lineTo(bx + 3, by - g * 0.75); ctx.lineTo(bx + 4, by); ctx.stroke();
    const tw = (Math.sin(t * 3 + i * 1.7) + 1) / 2;
    if (tw > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(tw - 0.85) * 6})`; ctx.beginPath(); ctx.arc(bx - 1, by - g + 3, 1.6, 0, TAU); ctx.fill(); }
  });
}

function drawTower(ctx, x, y, t) {
  shadow(ctx, x, y, 20, 5);
  const top = y - 92, w = 26;
  // stone tower: rows of offset rounded stones, darker toward the edges
  ctx.save();
  ctx.beginPath(); ctx.rect(x - w / 2, top, w, y - top); ctx.clip();
  ctx.fillStyle = "#8c8781"; ctx.fillRect(x - w / 2, top, w, y - top);
  for (let row = 0, yy = y - 6; yy > top - 6; yy -= 6, row++) for (let xx = x - w / 2 - 4 + (row % 2) * 4; xx < x + w / 2; xx += 8) stone(ctx, xx, yy, 7.2, 5.4, "#c9c2b6", "#a39e98");
  const sg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  sg.addColorStop(0, "rgba(0,0,0,0.22)"); sg.addColorStop(0.35, "rgba(255,255,255,0.08)"); sg.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = sg; ctx.fillRect(x - w / 2, top, w, y - top);
  ctx.restore();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5; ctx.strokeRect(x - w / 2, top, w, y - top);
  // windows up the tower + a door
  for (const yy of [y - 70, y - 48]) windowGlass(ctx, x - 4, yy, 8, 10, 0.6, ["#cfefff", "#7cc6e0"]);
  door(ctx, x - 5, y - 18, 10, 14);
  // pointy shingled roof
  roof(ctx, x - 18, x + 18, top + 2, top - 26, "#7d5aa8");
  // a glass dome at the top with a frosty egg glowing inside
  const pulse = 0.5 + Math.sin(t * 2) * 0.25;
  const halo = ctx.createRadialGradient(x, top - 34, 2, x, top - 34, 18);
  halo.addColorStop(0, `rgba(191,239,255,${0.55 * pulse + 0.2})`); halo.addColorStop(1, "rgba(191,239,255,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, top - 34, 18, 0, TAU); ctx.fill();
  ctx.fillStyle = "#5a5a66"; ctx.fillRect(x - 7, top - 27, 14, 2.5);
  const eg = ctx.createLinearGradient(x - 4, top - 42, x + 4, top - 28);
  eg.addColorStop(0, "#ffffff"); eg.addColorStop(1, "#9fd8f0");
  ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(x, top - 34, 4.8, 6.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(124,198,224,0.8)"; for (const [ex, ey] of [[-1.5, -36], [1.8, -32]]) { ctx.beginPath(); ctx.arc(x + ex, top + ey, 0.9, 0, TAU); ctx.fill(); }
  ctx.fillStyle = "rgba(220,245,255,0.25)"; ctx.beginPath(); ctx.arc(x, top - 34, 8.5, Math.PI, 0); ctx.lineTo(x + 8.5, top - 27); ctx.lineTo(x - 8.5, top - 27); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, top - 34, 8.5, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
}

// ── The Crafting Station ──────────────────────────────────────────────────────
// An open-sided shed on posts (so you can see the Makers at work): a shingled
// green roof, a long workbench with a spinning wheel, a basket of fluff, a jar
// and a little brick stack, and a lantern that glows.
export function drawStationArt(ctx, x, y, t = 0) {
  ctx.save();
  shadow(ctx, x, y + 2, 46, 8);
  // floor boards
  ctx.fillStyle = "#b98a5a"; ctx.beginPath(); ctx.roundRect(x - 42, y - 8, 84, 10, 3); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let xx = x - 38; xx < x + 40; xx += 9) ctx.fillRect(xx, y - 8, 1, 10);
  // back wall (low planks) and posts
  planks(ctx, x - 38, y - 34, 76, 26, "#c99a68");
  ctx.fillStyle = "#7a4f2e"; for (const px of [x - 40, x + 35]) { ctx.beginPath(); ctx.roundRect(px, y - 46, 5, 40, 1.5); ctx.fill(); }
  // tools hanging on the back wall
  ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 26, y - 30); ctx.lineTo(x - 26, y - 20); ctx.stroke();
  ctx.fillStyle = "#9aa3ad"; ctx.fillRect(x - 29, y - 32, 6, 3);
  ctx.beginPath(); ctx.arc(x - 16, y - 26, 3.5, 0, TAU); ctx.stroke();
  // roof
  roof(ctx, x - 50, x + 50, y - 42, y - 70, "#4f9a5e");
  eaveShade(ctx, x - 38, y - 42, 76);
  ctx.fillStyle = "#3e7a4a"; ctx.fillRect(x - 50, y - 43, 100, 3);
  // workbench
  ctx.fillStyle = "#8a5a34"; ctx.beginPath(); ctx.roundRect(x - 30, y - 20, 60, 6, 2); ctx.fill();
  ctx.fillStyle = "#6b4429"; ctx.fillRect(x - 27, y - 14, 4, 10); ctx.fillRect(x + 23, y - 14, 4, 10);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x - 29, y - 20, 58, 1.5);
  // spinning wheel (turns slowly)
  const wx = x - 14, wy = y - 29;
  ctx.strokeStyle = "#6b4429"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, wy, 7, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 7, wy - Math.sin(a) * 7); ctx.lineTo(wx + Math.cos(a) * 7, wy + Math.sin(a) * 7); ctx.stroke(); }
  ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.arc(wx, wy, 1.6, 0, TAU); ctx.fill();
  // basket of fluff
  ctx.fillStyle = "#c48a4a"; ctx.beginPath(); ctx.roundRect(x - 2, y - 27, 12, 7, [1, 1, 3, 3]); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.fillRect(x - 2, y - 24, 12, 1);
  ctx.fillStyle = "#fff4fb"; for (const [dx, r] of [[1, 3], [5, 3.6], [9, 2.8]]) { ctx.beginPath(); ctx.arc(x + dx, y - 28, r, 0, TAU); ctx.fill(); }
  // a jar of jelly
  ctx.fillStyle = "rgba(110,190,255,0.85)"; ctx.beginPath(); ctx.roundRect(x + 13, y - 29, 6, 9, 2); ctx.fill();
  ctx.fillStyle = "#e8e8e8"; ctx.fillRect(x + 12.5, y - 30.5, 7, 2);
  // brick stack
  ctx.fillStyle = "#c0603c"; ctx.fillRect(x + 21, y - 24, 8, 4); ctx.fillRect(x + 23, y - 28, 6, 4);
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x + 21, y - 24, 8, 0.8); ctx.fillRect(x + 23, y - 28, 6, 0.8);
  // lantern
  const glow = 0.5 + 0.2 * Math.sin(t * 2.2);
  const lg = ctx.createRadialGradient(x + 30, y - 36, 1, x + 30, y - 36, 14);
  lg.addColorStop(0, `rgba(255,220,120,${0.45 * glow})`); lg.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + 30, y - 36, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = "#3a2a1a"; ctx.fillRect(x + 29.5, y - 42, 1, 3);
  ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.roundRect(x + 27.5, y - 39, 5, 6, 1.5); ctx.fill();
  // sign on the roof peak: a little spool
  ctx.fillStyle = "#f4ead8"; ctx.beginPath(); ctx.roundRect(x - 9, y - 62, 18, 10, 3); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "#8a5a34"; ctx.fillRect(x - 4, y - 60, 8, 1.5); ctx.fillRect(x - 4, y - 54.5, 8, 1.5);
  ctx.fillStyle = "#e06aa0"; ctx.fillRect(x - 3, y - 58.5, 6, 4);
  ctx.restore();
}

// ── The Creature Sanctuary ────────────────────────────────────────────────────
// A cosy lavender-roofed cottage with a heart over the door, a little picket
// fence, flowers, and a couple of retired creatures dozing on the lawn.
export function drawSanctuaryArt(ctx, x, y, t = 0, guests = 0) {
  ctx.save();
  shadow(ctx, x, y + 2, 46, 8);
  foundation(ctx, x - 30, y - 6, 60);
  planks(ctx, x - 28, y - 40, 56, 34, "#f2e6d0");
  roof(ctx, x - 38, x + 38, y - 38, y - 70, "#a98ad8");
  eaveShade(ctx, x - 28, y - 38, 56);
  windowGlass(ctx, x - 22, y - 30, 11, 10, 0.55);
  windowGlass(ctx, x + 11, y - 30, 11, 10, 0.55);
  door(ctx, x - 6, y - 23, 12, 17);
  // heart sign
  const hx = x, hy = y - 50, pulse = 1 + 0.05 * Math.sin(t * 2);
  ctx.save(); ctx.translate(hx, hy); ctx.scale(pulse, pulse);
  ctx.fillStyle = "#ff7aa8"; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(-8, -2, -5, -8, 0, -4); ctx.bezierCurveTo(5, -8, 8, -2, 0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.arc(-2.5, -3.5, 1.2, 0, TAU); ctx.fill();
  ctx.restore();
  // picket fence on the left
  ctx.fillStyle = "#fff7ea"; ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) { const px = x - 54 + i * 6; ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y - 9); ctx.lineTo(px + 2, y - 11); ctx.lineTo(px + 4, y - 9); ctx.lineTo(px + 4, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillRect(x - 55, y - 7, 25, 2);
  // flowers
  for (const [fx, col] of [[x + 34, "#ff9ad0"], [x + 40, "#ffd65a"], [x + 46, "#9ad0ff"], [x - 34, "#ffd65a"]]) {
    ctx.strokeStyle = "#4f9a5e"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx, y - 6); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(fx, y - 7, 2.2, 0, TAU); ctx.fill();
  }
  // dozing guests (round sleepy blobs with little Zs), more if more have retired
  const n = Math.min(3, guests);
  for (let i = 0; i < n; i++) {
    const gx = x + 26 + i * 13, gy = y + 8 + (i % 2) * 3, hue = [300, 30, 190][i];
    ctx.fillStyle = `hsl(${hue} 55% 72%)`; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(gx, gy, 6, 4.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#3a2a3a"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(gx - 2, gy - 0.5, 1.2, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx + 2, gy - 0.5, 1.2, 0.2, Math.PI - 0.2); ctx.stroke();
    const z = (t * 0.6 + i * 0.33) % 1;
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - z)})`; ctx.font = "bold 6px sans-serif"; ctx.fillText("z", gx + 4 + z * 4, gy - 6 - z * 8);
  }
  ctx.restore();
}