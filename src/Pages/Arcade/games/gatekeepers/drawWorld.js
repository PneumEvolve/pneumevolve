// Gatekeepers: drawing the overworld. All in code, no pictures.
//   drawWorld(ctx, w, view)   view = { map, cam: {x, y}, zoom, vw, vh, t, path, steps, sel, hero: {x, y} }
// The ground of each level is painted once into a big hidden canvas, then each frame we draw that,
// then buildings, guards, the hero, the fog, and the path on top.
import { CREATURES, FACTIONS } from "./gkData";
import { T } from "./mapGen";
import { objHere, guardOf, isMine, seen } from "./world";
import { drawCreatureIcon } from "./drawBattle";

export const TS = 48;                     // one map square, in pixels at zoom 1
const CS = 1.5;                           // the ground picture is painted 1.5x bigger, so it stays sharp when zoomed in
const INK = "#1b1530";
const TAU = Math.PI * 2;
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ell(ctx, x, y, rx, ry, fill, stroke, lw = 2) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function poly(ctx, pts, fill, stroke, lw = 2) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function rect(ctx, x, y, w, h, fill, stroke, lw = 2) { ctx.beginPath(); ctx.rect(x, y, w, h); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function line(ctx, x1, y1, x2, y2, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = "butt"; }

// ── The ground (painted once per level) ──────────────────────────────────────
const GROUND = new WeakMap();
function ground(map) {
  if (GROUND.has(map)) return GROUND.get(map);
  const W = map.w * TS, H = map.h * TS;
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(Math.ceil(W * CS), Math.ceil(H * CS)) : Object.assign(document.createElement("canvas"), { width: Math.ceil(W * CS), height: Math.ceil(H * CS) });
  const ctx = cv.getContext("2d"); ctx.scale(CS, CS);
  const tile = (x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? T.FOREST : map.tiles[y * map.w + x]);
  // grass everywhere first
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const v = hash(x, y);
    rect(ctx, x * TS, y * TS, TS + 0.5, TS + 0.5, v < 0.33 ? "#69a94b" : v < 0.66 ? "#6cad4d" : "#67a649");
  }
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (tile(x, y) !== T.GRASS) continue;
    for (let k = 0; k < 3; k++) { const px = x * TS + hash(x, y, k) * TS, py = y * TS + hash(y, x, k + 5) * TS; line(ctx, px, py, px + 2, py - 5, "rgba(40,90,30,0.35)", 1.5); }
    if (hash(x, y, 9) < 0.08) { const px = x * TS + 10 + hash(x, y, 10) * 28, py = y * TS + 14 + hash(x, y, 11) * 24; for (let k = 0; k < 4; k++) ell(ctx, px + Math.cos(k * 1.6) * 3, py + Math.sin(k * 1.6) * 3, 2.2, 2.2, hash(x, y, 12) < 0.5 ? "#fff6a0" : "#ffb0c8"); }
  }
  // water
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (tile(x, y) !== T.WATER) continue;
    const X = x * TS, Y = y * TS;
    rect(ctx, X - 2, Y - 2, TS + 4, TS + 4, "#d8c890");                                    // sandy shore under it
  }
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (tile(x, y) !== T.WATER) continue;
    const X = x * TS, Y = y * TS, inset = (dx, dy) => (tile(x + dx, y + dy) === T.WATER ? 0 : 5);
    rect(ctx, X + inset(-1, 0), Y + inset(0, -1), TS - inset(-1, 0) - inset(1, 0), TS - inset(0, -1) - inset(0, 1), "#4a8ad0");
    for (let k = 0; k < 2; k++) { const px = X + 8 + hash(x, y, k) * 26, py = Y + 12 + k * 16; ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(px, py, 5, 3.6, 5.8); ctx.stroke(); }
  }
  // roads: thick lines from each road square to its road neighbours
  const roads = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (tile(x, y) === T.ROAD) roads.push([x, y]);
  for (const [col, wid] of [["#a88454", TS * 0.5], ["#cfae74", TS * 0.38]]) {
    for (const [x, y] of roads) {
      const cx = x * TS + TS / 2, cy = y * TS + TS / 2;
      ell(ctx, cx, cy, wid / 2, wid / 2, col);
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        if (tile(x + dx, y + dy) !== T.ROAD) continue;
        if (dx && dy && (tile(x + dx, y) === T.ROAD || tile(x, y + dy) === T.ROAD)) continue;   // no ugly double corners
        line(ctx, cx, cy, cx + dx * TS, cy + dy * TS, col, wid);
      }
    }
  }
  for (const [x, y] of roads) if (hash(x, y, 3) < 0.5) ell(ctx, x * TS + 14 + hash(x, y, 4) * 20, y * TS + 16 + hash(x, y, 5) * 16, 2, 1.4, "#a88454");   // pebbles
  // mountains and trees, back to front so they overlap nicely
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = tile(x, y), X = x * TS, Y = y * TS;
    if (t === T.MOUNTAIN) {
      ell(ctx, X + TS / 2, Y + TS - 6, TS * 0.55, 9, "rgba(60,70,60,0.3)");
      const h = 40 + hash(x, y) * 14, cx = X + TS / 2 + (hash(x, y, 1) - 0.5) * 8;
      poly(ctx, [cx - 28, Y + TS - 4, cx, Y + TS - 4 - h, cx + 28, Y + TS - 4], "#8d8f9a", INK, 1.5);
      poly(ctx, [cx, Y + TS - 4 - h, cx + 28, Y + TS - 4, cx + 6, Y + TS - 4], "#757783");
      poly(ctx, [cx - 9, Y + TS - 4 - h + 13, cx, Y + TS - 4 - h, cx + 9, Y + TS - 4 - h + 13, cx + 3, Y + TS - 4 - h + 9, cx - 2, Y + TS - 4 - h + 14], "#f4f6fa");
    }
    if (t === T.FOREST) {
      const n = 2 + Math.floor(hash(x, y) * 2);
      const spots = [];
      for (let k = 0; k < n; k++) spots.push([X + 10 + hash(x, y, k + 1) * 28, Y + 18 + hash(x, y, k + 7) * 26]);
      spots.sort((a, b) => a[1] - b[1]);
      for (const [px, py] of spots) {
        const s = 0.8 + hash(px | 0, py | 0) * 0.4;
        ell(ctx, px, py + 2, 10 * s, 4 * s, "rgba(30,60,30,0.3)");
        rect(ctx, px - 2 * s, py - 6 * s, 4 * s, 7 * s, "#6a4a2a");
        poly(ctx, [px - 12 * s, py - 4 * s, px, py - 26 * s, px + 12 * s, py - 4 * s], "#2f6a3a", INK, 1.2);
        poly(ctx, [px - 9 * s, py - 14 * s, px, py - 34 * s, px + 9 * s, py - 14 * s], "#3b7d45", INK, 1.2);
      }
    }
  }
  GROUND.set(map, cv);
  return cv;
}

// ── Buildings and things ─────────────────────────────────────────────────────
function flag(ctx, x, y, col) {
  line(ctx, x, y, x, y - 22, "#5a4a3a", 2);
  poly(ctx, [x, y - 22, x + 13, y - 18, x, y - 13], col, INK, 1);
}
function castle(ctx, X, Y, stone, roof, banner, ruined = false) {
  const cx = X + TS / 2, by = Y + TS - 2;
  ell(ctx, cx, by, TS * 0.7, 9, "rgba(30,40,30,0.3)");
  if (ruined) {
    poly(ctx, [cx - 30, by, cx - 30, by - 26, cx - 20, by - 30, cx - 14, by - 18, cx - 6, by - 22, cx + 4, by - 12, cx + 14, by - 26, cx + 30, by - 20, cx + 30, by], stone, INK, 1.5);
    for (const [x, y] of [[-22, -4], [18, -6], [2, -3]]) ell(ctx, cx + x, by + y, 5, 3, "#8a8a92", INK, 1);
    return;
  }
  rect(ctx, cx - 26, by - 30, 52, 30, stone, INK, 1.5);                                 // wall
  for (let i = 0; i < 5; i++) rect(ctx, cx - 26 + i * 11, by - 35, 7, 6, stone, INK, 1.2);   // battlements
  for (const sx of [-1, 1]) {                                                           // towers
    rect(ctx, cx + sx * 30 - 8, by - 46, 16, 46, stone, INK, 1.5);
    poly(ctx, [cx + sx * 30 - 11, by - 46, cx + sx * 30, by - 62, cx + sx * 30 + 11, by - 46], roof, INK, 1.5);
  }
  rect(ctx, cx - 8, by - 50, 16, 50, stone, INK, 1.5);                                  // keep
  poly(ctx, [cx - 11, by - 50, cx, by - 70, cx + 11, by - 50], roof, INK, 1.5);
  ctx.beginPath(); ctx.moveTo(cx - 7, by); ctx.lineTo(cx - 7, by - 12); ctx.arc(cx, by - 12, 7, Math.PI, 0); ctx.lineTo(cx + 7, by); ctx.closePath(); ctx.fillStyle = "#3a2a1a"; ctx.fill();   // door
  flag(ctx, cx, by - 70, banner);
}
function drawObj(ctx, w, lv, o, t, banner) {
  const X = o.x * TS, Y = o.y * TS, cx = X + TS / 2, by = Y + TS - 4;
  const mine = isMine(w, lv, o), F = FACTIONS[w.faction];
  if (o.kind === "town") castle(ctx, X, Y, w.faction === "decaying" ? "#7a7684" : "#d8d4c8", w.faction === "decaying" ? "#4a3a5a" : "#3d6ac8", banner);
  else if (o.kind === "townsite") { if (mine) castle(ctx, X, Y, w.faction === "decaying" ? "#7a7684" : "#d8d4c8", w.faction === "decaying" ? "#4a3a5a" : "#3d6ac8", banner); else castle(ctx, X, Y, "#9a96a0", null, null, true); }
  else if (o.kind === "mine" && o.mine === "goldmine") {
    ell(ctx, cx, by + 2, 26, 7, "rgba(30,40,30,0.3)");
    poly(ctx, [cx - 26, by, cx - 18, by - 22, cx - 4, by - 32, cx + 12, by - 28, cx + 26, by], "#8a6e4e", INK, 1.5);
    ctx.beginPath(); ctx.moveTo(cx - 9, by); ctx.lineTo(cx - 9, by - 12); ctx.arc(cx, by - 12, 9, Math.PI, 0); ctx.lineTo(cx + 9, by); ctx.closePath(); ctx.fillStyle = "#24180e"; ctx.fill();
    line(ctx, cx - 10, by - 12, cx + 10, by - 12, "#6a4a2a", 3);
    for (const [x, y] of [[-18, -6], [16, -8], [20, -3]]) ell(ctx, cx + x, by + y, 4, 3, "#ffcc4d", INK, 1);
  } else if (o.kind === "mine" && o.mine === "sawmill") {
    ell(ctx, cx, by + 2, 26, 7, "rgba(30,40,30,0.3)");
    rect(ctx, cx - 20, by - 24, 30, 24, "#a8743a", INK, 1.5);
    poly(ctx, [cx - 24, by - 24, cx - 5, by - 38, cx + 14, by - 24], "#7a4a2a", INK, 1.5);
    ell(ctx, cx + 16, by - 14, 9, 9, "#c8ccd6", INK, 1.5); ell(ctx, cx + 16, by - 14, 3, 3, "#6a6e78");
    for (let i = 0; i < 3; i++) ell(ctx, cx - 14 + i * 7, by - 2, 4, 4, "#c8945a", INK, 1);
  } else if (o.kind === "mine" && o.mine === "quarry") {
    ell(ctx, cx, by + 2, 26, 7, "rgba(30,40,30,0.3)");
    for (const [x, y, w2, h2] of [[-24, -14, 18, 14], [-6, -14, 18, 14], [12, -12, 14, 12], [-15, -26, 18, 12], [3, -26, 16, 12]]) rect(ctx, cx + x, by + y, w2, h2, "#a8adb8", INK, 1.2);
    line(ctx, cx + 20, by - 4, cx + 26, by - 30, "#6a4a2a", 2); poly(ctx, [cx + 26, by - 30, cx + 18, by - 32, cx + 30, by - 34], "#8a8e98", INK, 1);
  } else if (o.kind === "den" && o.den === "camp") {
    ell(ctx, cx, by + 2, 24, 7, "rgba(30,40,30,0.3)");
    poly(ctx, [cx - 22, by, cx, by - 32, cx + 22, by], "#c8483a", INK, 1.5);
    poly(ctx, [cx - 5, by, cx, by - 14, cx + 5, by], "#3a1a1a");
    line(ctx, cx - 9, by - 10, cx + 9, by - 10, "#f0e0c8", 3);
  } else if (o.kind === "den") {
    ell(ctx, cx, by + 2, 24, 7, "rgba(30,40,30,0.3)");
    for (let i = 0; i < 5; i++) line(ctx, cx - 22 + i * 11, by, cx - 22 + i * 11, by - 16, "#8a5a2a", 3);
    line(ctx, cx - 23, by - 10, cx + 23, by - 10, "#8a5a2a", 2.5);
    ell(ctx, cx + 4, by - 26, 9, 9, "#f4f0e6", INK, 1.5); ell(ctx, cx + 4, by - 26, 5, 5, "#e0483a"); ell(ctx, cx + 4, by - 26, 2, 2, "#f4f0e6");
    line(ctx, cx + 4, by - 17, cx + 4, by - 10, "#6a4a2a", 2);
  } else if (o.kind === "chest") {
    const bob = Math.sin(t * 3 + o.x) * 1.2;
    ell(ctx, cx, by + 1, 14, 5, "rgba(30,40,30,0.3)");
    rect(ctx, cx - 12, by - 14 + bob, 24, 14, "#8a5a2a", INK, 1.5);
    ctx.beginPath(); ctx.moveTo(cx - 12, by - 14 + bob); ctx.quadraticCurveTo(cx, by - 26 + bob, cx + 12, by - 14 + bob); ctx.closePath(); ctx.fillStyle = "#a8743a"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    line(ctx, cx - 12, by - 9 + bob, cx + 12, by - 9 + bob, "#ffcc4d", 2.5); rect(ctx, cx - 2.5, by - 12 + bob, 5, 6, "#ffcc4d", INK, 1);
  } else if (o.kind === "pile" && o.res === "wood") {
    ell(ctx, cx, by + 1, 16, 5, "rgba(30,40,30,0.3)");
    for (const [x, y] of [[-8, -4], [2, -4], [12, -4], [-3, -12], [7, -12], [2, -20]]) { rect(ctx, cx + x - 13, by + y - 4, 13, 8, "#b07a3a", INK, 1); ell(ctx, cx + x, by + y, 4, 4, "#e0b070", INK, 1); }
  } else if (o.kind === "pile") {
    ell(ctx, cx, by + 1, 16, 5, "rgba(30,40,30,0.3)");
    for (const [x, y, r] of [[-8, -5, 7], [6, -5, 8], [-1, -14, 7]]) ell(ctx, cx + x, by + y, r, r * 0.8, "#a8adb8", INK, 1.2);
  } else if (o.kind === "gate" || o.kind === "backgate") {
    const open = o.kind === "backgate" || w.levels[lv].taken[o.id];
    ell(ctx, cx, by + 3, 30, 8, "rgba(30,40,30,0.3)");
    rect(ctx, cx - 28, by - 54, 14, 54, "#8a8f9e", INK, 1.5); rect(ctx, cx + 14, by - 54, 14, 54, "#8a8f9e", INK, 1.5);
    ctx.beginPath(); ctx.moveTo(cx - 28, by - 54); ctx.quadraticCurveTo(cx, by - 84, cx + 28, by - 54); ctx.lineTo(cx + 14, by - 54); ctx.quadraticCurveTo(cx, by - 70, cx - 14, by - 54); ctx.closePath(); ctx.fillStyle = "#8a8f9e"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 14, by); ctx.lineTo(cx - 14, by - 54); ctx.quadraticCurveTo(cx, by - 70, cx + 14, by - 54); ctx.lineTo(cx + 14, by); ctx.closePath();
    ctx.fillStyle = open ? `rgba(${o.kind === "backgate" ? "120,190,255" : "190,120,255"},${0.65 + 0.2 * Math.sin(t * 3)})` : "#241e34"; ctx.fill();
    if (!open) for (let i = 0; i < 4; i++) line(ctx, cx - 10 + i * 6.7, by - 58, cx - 10 + i * 6.7, by, "#5a5e6a", 2);
    for (const y of [-40, -26, -12]) { line(ctx, cx - 28, by + y, cx - 14, by + y, "#6a6e7a", 1.2); line(ctx, cx + 14, by + y, cx + 28, by + y, "#6a6e7a", 1.2); }
  }
  if (mine && (o.kind === "mine" || o.kind === "den")) flag(ctx, X + 8, Y + TS - 4, banner);
  void F;
}
// A guard: its strongest creature, with how many there are.
function drawGuard(ctx, army, x, y, big, col) {
  const types = Object.keys(army).sort((a, b) => CREATURES[b].power - CREATURES[a].power);
  if (!types.length) return;
  const top = types[0], D = CREATURES[top];
  const sc = (big ? 1.25 : 0.85) * Math.min(1, 16 / D.size);
  ell(ctx, x, y, D.size * sc * 1.1, D.size * sc * 0.4, "rgba(255,93,107,0.45)");
  drawCreatureIcon(ctx, top, x, y - (D.fly ? 8 : 0), sc, -1);
  const n = Object.values(army).reduce((a, b) => a + b, 0), txt = String(n);
  ctx.font = "800 11px system-ui, sans-serif"; const tw = ctx.measureText(txt).width + 10;
  ctx.fillStyle = "rgba(20,16,36,0.85)"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y + 2, tw, 15, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y + 10);
}
// The hero: a rider with a banner in its side's colour.
export function drawHero(ctx, x, y, face, faction, t, walking) {
  const col = FACTIONS[faction]?.color || "#7ec8ff", bob = walking ? Math.abs(Math.sin(t * 12)) * 2 : 0;
  const undead = faction === "decaying";
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(face, 1);
  ell(ctx, 0, bob + 1, 18, 5, "rgba(20,30,20,0.35)");
  const legs = walking ? Math.sin(t * 12) * 4 : 0;
  const horse = undead ? "#e8e4d8" : "#8a5a3a", dark = undead ? "#b8b4a8" : "#6a4428";
  for (const [lx, s] of [[-10, 1], [-5, -1], [7, 1], [11, -1]]) line(ctx, lx, -10, lx + legs * s, 0, dark, 3);
  ell(ctx, 0, -14, 15, 7, horse, INK, 1.5);
  poly(ctx, [11, -17, 19, -28, 24, -24, 16, -12], horse, INK, 1.5);
  if (undead) { ell(ctx, 19, -24, 1.6, 1.6, "#7fff7a"); for (let k = -6; k <= 6; k += 4) line(ctx, k, -19, k, -10, INK, 1); }
  else line(ctx, 14, -26, 6, -14, "#3a2a1a", 3);                                           // mane
  poly(ctx, [-6, -18, -16, -6, -2, -10], col, INK, 1);                                       // cape
  rect(ctx, -5, -31, 10, 13, undead ? "#5a5a6a" : "#b8bcc6", INK, 1.5);                      // rider
  ell(ctx, 0, -35, 5.5, 5.5, undead ? "#f4f0e6" : "#f0c8a0", INK, 1.5);
  if (undead) { ell(ctx, 2, -36, 1.5, 1.8, INK); ell(ctx, 4.5, -36, 1.3, 1.6, INK); } else ell(ctx, 2.5, -35, 1, 1.2, INK);
  poly(ctx, [-5, -38, 0, -44, 5, -38], undead ? "#4a3a5a" : "#3d6ac8", INK, 1);               // helmet
  line(ctx, -8, -24, -8, -54, "#5a4a3a", 2);                                                // banner pole
  poly(ctx, [-8, -54, 8, -50, -8, -44], col, INK, 1);
  ctx.restore();
}

// ── Everything ───────────────────────────────────────────────────────────────
export function drawWorld(ctx, w, view) {
  const { map, cam, zoom, vw, vh, t } = view, lv = w.hero.lv, banner = FACTIONS[w.faction]?.color || "#4aa8ff";
  ctx.fillStyle = "#0d0b1a"; ctx.fillRect(0, 0, vw, vh);
  ctx.save(); ctx.scale(zoom, zoom); ctx.translate(-cam.x, -cam.y);
  const g = ground(map);
  ctx.drawImage(g, 0, 0, g.width / CS, g.height / CS);
  const x0 = Math.max(0, Math.floor(cam.x / TS) - 1), y0 = Math.max(0, Math.floor(cam.y / TS) - 1);
  const x1 = Math.min(map.w - 1, Math.ceil((cam.x + vw / zoom) / TS) + 1), y1 = Math.min(map.h - 1, Math.ceil((cam.y + vh / zoom) / TS) + 2);
  // the selected square
  if (view.sel) { ctx.fillStyle = "rgba(255,224,102,0.22)"; ctx.fillRect(view.sel.x * TS, view.sel.y * TS, TS, TS); ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 2; ctx.strokeRect(view.sel.x * TS + 1, view.sel.y * TS + 1, TS - 2, TS - 2); }
  // the path: green = today, orange = later days
  if (view.path?.length) {
    view.path.forEach((p, i) => {
      const today = i < view.steps, last = i === view.path.length - 1;
      const px = p.x * TS + TS / 2, py = p.y * TS + TS / 2;
      if (last) { ell(ctx, px, py, 9, 9, today ? "#7ee081" : "#ffa04a", INK, 2); }
      else ell(ctx, px, py, 4.5, 4.5, today ? "#7ee081" : "#ffa04a", "rgba(0,0,0,0.4)", 1);
    });
  }
  // things on the map + the hero, back to front
  const things = [];
  for (const o of map.objs) {
    if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
    if (!objHere(w, lv, o.x, o.y)) continue;
    things.push({ y: o.y * TS + TS, draw: () => {
      drawObj(ctx, w, lv, o, t, banner);
      const guard = guardOf(w, lv, o);
      if (guard) {
        const col = view.dangerOf ? view.dangerOf(guard) : "#ff5d6b";
        if (o.kind === "camp") drawGuard(ctx, guard, o.x * TS + TS / 2, o.y * TS + TS - 10, true, col);
        else drawGuard(ctx, guard, o.x * TS + TS - 6, o.y * TS + TS - 6, false, col);
      }
    } });
  }
  const hp = view.hero;
  things.push({ y: hp.y * TS + TS + 0.5, draw: () => drawHero(ctx, hp.x * TS + TS / 2, hp.y * TS + TS - 6, w.hero.face, w.faction, t, view.walking) });
  things.sort((a, b) => a.y - b.y);
  for (const th of things) th.draw();
  // fog over squares you haven't seen yet (soft at the edges)
  const near = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < map.w && ny < map.h && seen(w, lv, nx, ny)) return true; } return false; };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (seen(w, lv, x, y)) continue;
    const soft = near(x, y, 1) ? "rgba(13,11,26,0.6)" : near(x, y, 2) ? "rgba(13,11,26,0.86)" : null;
    ctx.fillStyle = soft || "#0d0b1a";
    if (soft) ctx.fillRect(x * TS, y * TS, TS, TS);
    else ctx.fillRect(x * TS - 1.5, y * TS - 1.5, TS + 3, TS + 3);       // solid fog overlaps a bit so no lines show when zoomed out
  }
  ctx.restore();
}