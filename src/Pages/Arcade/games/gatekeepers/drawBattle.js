// Gatekeepers: drawing the battle (and the creature pictures used in the menus).
// Every creature is drawn in code once, saved as a little picture (a "sprite"), and then just
// stamped onto the battlefield each frame, so hundreds of them stay fast on a tablet.
import { CREATURES, SPELLS } from "./gkData";
import { BW, BH, TOP, BOTTOM, ZONE } from "./battleSim";

const INK = "#1b1530";
const TAU = Math.PI * 2;
export const SIDE_COL = ["#4aa8ff", "#ff5d6b"];

function ell(ctx, x, y, rx, ry, fill, stroke, lw = 2) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function poly(ctx, pts, fill, stroke, lw = 2) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function rr(ctx, x, y, w, h, r, fill, stroke, lw = 2) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function line(ctx, x1, y1, x2, y2, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = "butt"; }

// ── Each creature, facing right, standing on (0,0). Drawn at "unit" scale: 1 = its size. ──
const ART = {
  skeleton(ctx) {
    line(ctx, -3, -8, -4, 0, "#e8e4d8", 2.5); line(ctx, 3, -8, 4, 0, "#e8e4d8", 2.5);       // legs
    rr(ctx, -5, -18, 10, 11, 3, "#e8e4d8", INK, 1.5);                                         // ribs
    for (const y of [-15, -12]) line(ctx, -4, y, 4, y, INK, 1);
    line(ctx, 4, -14, 13, -20, "#b8c0cc", 2.5);                                               // sword
    ell(ctx, 0, -24, 6.5, 6, "#f4f0e6", INK, 1.5);
    ell(ctx, 2, -25, 1.8, 2, INK); ell(ctx, 5, -25, 1.5, 1.8, INK);
  },
  zombie(ctx) {
    line(ctx, -3, -9, -4, 0, "#5a6a4a", 3.5); line(ctx, 3, -9, 5, 0, "#4a5a3a", 3.5);
    rr(ctx, -7, -22, 14, 15, 5, "#7a8a5a", INK, 1.5);
    poly(ctx, [-7, -12, -3, -9, 1, -12, 5, -9, 7, -12, 7, -8, -7, -8], "#5a4a3a");            // ragged shirt
    line(ctx, 3, -18, 14, -17, "#8a9a6a", 3.5); line(ctx, 1, -15, 12, -13, "#8a9a6a", 3.5);  // arms out in front
    ell(ctx, 2, -28, 7, 6.5, "#9aaa7a", INK, 1.5);
    ell(ctx, 4, -29, 1.8, 1.8, "#e8f06a"); ell(ctx, 7, -28, 1.5, 1.5, "#e8f06a");
  },
  bonearcher(ctx) {
    ART.skeleton(ctx);
    ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(8, -16, 8, -1.3, 1.3); ctx.stroke();   // bow
    line(ctx, 9.5, -24, 9.5, -8, "#ddd", 0.8);
  },
  ghost(ctx) {
    ctx.globalAlpha *= 0.85;
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(-10, -32, 0, -32); ctx.quadraticCurveTo(10, -32, 9, -6);
    for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(7 - k * 5, -2 + (k % 2) * 4, 4.5 - k * 4.5, -6);
    ctx.closePath(); ctx.fillStyle = "#d8ecff"; ctx.fill(); ctx.strokeStyle = "#6a8ab8"; ctx.lineWidth = 1.5; ctx.stroke();
    ell(ctx, 1, -22, 2.4, 3, INK); ell(ctx, 6, -22, 2, 2.6, INK);
    ell(ctx, 3.5, -15, 2.5, 2, "#3a3a5a");
    ctx.globalAlpha /= 0.85;
  },
  graveknight(ctx) {
    poly(ctx, [-6, -26, -12, -2, -2, -6], "#4a1a2a");                                          // cape
    line(ctx, -3, -10, -4, 0, "#3a3a46", 4); line(ctx, 3, -10, 4, 0, "#3a3a46", 4);
    rr(ctx, -8, -26, 16, 17, 4, "#4a4a58", INK, 1.5);
    line(ctx, 6, -18, 22, -34, "#c8ccd6", 3.5); line(ctx, 6, -21, 9, -15, "#8a6a2a", 3);        // big sword
    rr(ctx, -7, -38, 14, 13, 4, "#5a5a6a", INK, 1.5);                                         // helmet
    line(ctx, -2, -32, 6, -32, "#7fff7a", 2);                                                 // glowing eyes in the visor
  },
  bonedragon(ctx, t = 0) {
    const flap = Math.sin(t * 7) * 0.4;
    ctx.save(); ctx.translate(-2, -34); ctx.rotate(-0.4 - flap);
    poly(ctx, [0, 0, -18, -26, -22, -14, -30, -16, -26, -4, -34, 0, -12, 6], "rgba(200,190,170,0.55)", "#e8e0cc", 1.5); ctx.restore();
    line(ctx, -16, -26, -32, -18, "#e8e0cc", 2.5);                                            // tail
    ell(ctx, -2, -28, 14, 8, "#e8e0cc", INK, 1.5);
    for (let k = -8; k <= 6; k += 4) line(ctx, k, -34, k + 1, -22, INK, 1);                   // ribs
    line(ctx, -6, -21, -8, -10, "#e8e0cc", 2.5); line(ctx, 6, -21, 8, -10, "#e8e0cc", 2.5);
    line(ctx, 10, -32, 18, -40, "#e8e0cc", 3);                                                 // neck
    poly(ctx, [16, -46, 30, -42, 30, -38, 16, -36], "#f4f0e6", INK, 1.5);                      // skull
    poly(ctx, [16, -46, 12, -54, 19, -46], "#c8c0a8");
    ell(ctx, 21, -42, 1.8, 1.8, "#7fff7a");
    ctx.save(); ctx.translate(0, -34); ctx.rotate(0.3 + flap);
    poly(ctx, [0, 0, -16, -28, -20, -16, -28, -18, -24, -6, -32, -2, -10, 6], "rgba(220,210,190,0.7)", "#e8e0cc", 1.5); ctx.restore();
  },
  peasant(ctx) {
    line(ctx, -3, -8, -4, 0, "#6a4a2a", 3); line(ctx, 3, -8, 4, 0, "#6a4a2a", 3);
    rr(ctx, -6, -19, 12, 12, 4, "#a8743a", INK, 1.5);
    line(ctx, 2, -4, 10, -30, "#8a5a2a", 2);                                                  // pitchfork
    for (const dx of [-2, 0, 2]) line(ctx, 10 + dx, -30, 10 + dx, -35, "#aab0ba", 1.2);
    ell(ctx, 0, -24, 5.5, 5, "#f0c8a0", INK, 1.5);
    ell(ctx, 0, -28, 9, 2.5, "#e8d070", INK, 1); ell(ctx, 0, -30, 5, 3, "#e8d070", INK, 1);    // straw hat
    ell(ctx, 2.5, -24, 1, 1.2, INK);
  },
  spearman(ctx) {
    line(ctx, -3, -8, -4, 0, "#3a4a6a", 3); line(ctx, 3, -8, 4, 0, "#3a4a6a", 3);
    rr(ctx, -6, -20, 12, 13, 4, "#3d6ac8", INK, 1.5);
    line(ctx, -2, -6, 14, -40, "#8a5a2a", 2); poly(ctx, [14, -40, 12, -46, 17, -41], "#c8ccd6", INK, 1);   // spear
    ell(ctx, 0, -25, 5.5, 5, "#f0c8a0", INK, 1.5);
    poly(ctx, [-6, -26, 0, -34, 6, -26], "#9aa2ae", INK, 1.2);                                 // helmet
    ell(ctx, 2.5, -25, 1, 1.2, INK);
  },
  archer(ctx) {
    line(ctx, -3, -8, -4, 0, "#3a5a2a", 3); line(ctx, 3, -8, 4, 0, "#3a5a2a", 3);
    rr(ctx, -6, -20, 12, 13, 4, "#4a8a3a", INK, 1.5);
    ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(7, -16, 8, -1.3, 1.3); ctx.stroke();
    line(ctx, 8.5, -24, 8.5, -8, "#ddd", 0.8);
    ell(ctx, 0, -25, 5.5, 5, "#f0c8a0", INK, 1.5);
    poly(ctx, [-6, -24, -1, -33, 6, -25, 2, -28], "#3a7a2a", INK, 1.2);                        // hood
    ell(ctx, 2.5, -25, 1, 1.2, INK);
  },
  griffin(ctx, t = 0) {
    const flap = Math.sin(t * 9) * 0.5;
    ctx.save(); ctx.translate(-4, -26); ctx.rotate(-0.5 - flap); poly(ctx, [0, 0, -14, -20, -6, -18, -2, -24, 6, -4], "#c89a5a", INK, 1.2); ctx.restore();
    for (const x of [-10, -4, 6, 10]) line(ctx, x, -14, x, -2, "#c8944a", 3);
    ell(ctx, -1, -18, 13, 7, "#d8a85a", INK, 1.5);                                             // lion body
    line(ctx, -13, -18, -20, -24, "#c8944a", 2);
    ell(ctx, 12, -26, 6, 6, "#f4f0e6", INK, 1.5);                                              // eagle head
    poly(ctx, [17, -28, 23, -25, 17, -23], "#ffc040", INK, 1);
    ell(ctx, 13.5, -27, 1.3, 1.3, INK);
    ctx.save(); ctx.translate(-2, -24); ctx.rotate(0.3 + flap); poly(ctx, [0, 0, -16, -22, -8, -20, -3, -26, 7, -4], "#e8b86a", INK, 1.2); ctx.restore();
  },
  knight(ctx) {
    for (const x of [-11, -5, 7, 12]) line(ctx, x, -12, x, 0, "#e8e4dc", 3);                  // horse legs
    ell(ctx, 0, -15, 15, 7, "#f0ece4", INK, 1.5);                                              // horse
    poly(ctx, [12, -18, 20, -28, 24, -24, 16, -14], "#f0ece4", INK, 1.5);
    poly(ctx, [-6, -20, 4, -20, 6, -10, -8, -10], "#3d6ac8");                                  // blanket
    rr(ctx, -5, -32, 10, 12, 3, "#b8bcc6", INK, 1.5);                                         // rider
    ell(ctx, 0, -36, 5, 5, "#c8ccd6", INK, 1.5); line(ctx, 0, -36, 5, -36, INK, 1.2);
    line(ctx, 2, -26, 30, -32, "#8a6a3a", 2.5); poly(ctx, [30, -32, 36, -33, 30, -30], "#d8dce4");   // lance
  },
  angel(ctx, t = 0) {
    const flap = Math.sin(t * 4) * 0.25;
    ctx.save(); ctx.translate(-2, -26); ctx.rotate(-0.4 - flap); poly(ctx, [0, 0, -18, -24, -12, -20, -10, -28, -2, -12], "#ffe8a0", "#c8a040", 1.2); ctx.restore();
    poly(ctx, [-7, -24, 7, -24, 9, 0, -9, 0], "#f8f4ec", INK, 1.5);                            // robe
    line(ctx, 5, -18, 20, -34, "#e8e0b0", 3);                                                  // sword
    ell(ctx, 0, -30, 5.5, 5.5, "#f8dcc0", INK, 1.5);
    ell(ctx, 0, -38, 6, 2, null, "#ffd23a", 2);                                                // halo
    ell(ctx, 2.5, -30, 1, 1.2, INK);
    ctx.save(); ctx.translate(-1, -24); ctx.rotate(0.4 + flap); poly(ctx, [0, 0, -16, -26, -10, -22, -6, -30, 2, -12], "#fff2c0", "#c8a040", 1.2); ctx.restore();
  },
  wolf(ctx) {
    for (const x of [-9, -5, 5, 9]) line(ctx, x, -9, x, 0, "#6a6a76", 2.5);
    ell(ctx, 0, -12, 12, 5.5, "#8a8a98", INK, 1.5);
    line(ctx, -11, -13, -18, -18, "#8a8a98", 3);
    ell(ctx, 12, -16, 5.5, 4.5, "#8a8a98", INK, 1.5);
    poly(ctx, [15, -17, 22, -14, 15, -13], "#8a8a98", INK, 1);
    poly(ctx, [9, -19, 10, -25, 13, -20], "#8a8a98", INK, 1);
    ell(ctx, 13, -17, 1.2, 1.2, "#ffd23a");
  },
  slinger(ctx, t = 0) {
    line(ctx, -2, -6, -3, 0, "#3a5a2a", 2.5); line(ctx, 2, -6, 3, 0, "#3a5a2a", 2.5);
    rr(ctx, -5, -14, 10, 9, 3, "#7a5a3a", INK, 1.5);
    ell(ctx, 0, -18, 6, 5, "#6aaa4a", INK, 1.5);
    poly(ctx, [-5, -19, -11, -23, -5, -16], "#6aaa4a", INK, 1); poly(ctx, [5, -19, 10, -24, 5, -16], "#6aaa4a", INK, 1);   // ears
    ell(ctx, 2.5, -19, 1.2, 1.2, "#ffd23a");
    const a = t * 14; line(ctx, 4, -12, 4 + Math.cos(a) * 7, -16 + Math.sin(a) * 7, "#8a6a3a", 1.2);
  },
  spider(ctx) {
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = -6 + k * 4; line(ctx, x, -8, x + s * 3 - 2 + k, -15 + (s < 0 ? 0 : 14) * 0, "#222", 1.6); line(ctx, x - 2 + k, -15, x - 6 + k * 2.5, 0, "#222", 1.6); }
    ell(ctx, -5, -10, 9, 7, "#2a2430", INK, 1.5);
    ell(ctx, 6, -9, 5, 4.5, "#3a3440", INK, 1.5);
    ell(ctx, 8, -10, 1.2, 1.2, "#ff3a3a"); ell(ctx, 10, -9, 1, 1, "#ff3a3a");
    ell(ctx, -6, -12, 3, 2, "#a02a2a");
  },
  stonegiant(ctx) {
    line(ctx, -6, -16, -8, 0, "#6a6e78", 7); line(ctx, 6, -16, 9, 0, "#5a5e68", 7);            // legs
    ell(ctx, 0, -28, 14, 15, "#8a8e98", INK, 1.5);                                             // body
    for (const [x, y, r] of [[-6, -32, 3], [5, -24, 2.5], [-2, -20, 2]]) ell(ctx, x, y, r, r * 0.8, "#6a6e78");   // cracks and lumps
    ell(ctx, -1, -27, 6, 4, "#7fb06a");                                                         // moss
    line(ctx, -12, -34, -18, -16, "#7a7e88", 6);                                                // back arm
    line(ctx, 11, -34, 20, -22, "#7a7e88", 6);                                                  // front arm
    ell(ctx, 24, -28, 8, 7, "#6a6e78", INK, 1.5);                                               // the rock it slams with
    ell(ctx, 4, -46, 8, 7, "#9a9ea8", INK, 1.5);                                                // head
    line(ctx, 3, -49, 11, -48, INK, 2);                                                        // frown
    ell(ctx, 8, -45, 1.8, 1.8, "#ffb03a");
  },
  troll(ctx) {
    line(ctx, -5, -14, -6, 0, "#4a6a5a", 6); line(ctx, 5, -14, 7, 0, "#4a6a5a", 6);
    ell(ctx, 0, -26, 13, 14, "#6a8a7a", INK, 1.5);
    ell(ctx, 1, -21, 8, 8, "#8aaa8a");
    line(ctx, 10, -28, 18, -14, "#5a7a6a", 5);                                                 // arm
    line(ctx, 18, -14, 26, -36, "#6a4a2a", 5); ell(ctx, 26, -38, 5, 5, "#5a3a1a", INK, 1.2);   // club
    ell(ctx, 6, -40, 7, 6, "#7a9a8a", INK, 1.5);
    ell(ctx, 9, -41, 1.4, 1.4, "#ffd23a");
    poly(ctx, [10, -36, 12, -33, 14, -36], "#fff");                                            // tusk
  },
};

// ── Sprite cache ──
const SPRITES = new Map();
const SCALE_OF = (type) => CREATURES[type].size / 10;          // art is drawn for size 10
const SUPER = 2;                                                // draw sprites at 2x for sharpness
export function sprite(type, frame = 0) {
  const key = type + ":" + frame;
  let c = SPRITES.get(key);
  if (c) return c;
  const s = SCALE_OF(type), W = Math.ceil(80 * s * SUPER), H = Math.ceil(80 * s * SUPER);
  c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = c.getContext("2d");
  ctx.translate(W / 2, H * 0.82); ctx.scale(s * SUPER, s * SUPER);
  (ART[type] || ART.skeleton)(ctx, frame * 0.25);
  c.ax = W / 2; c.ay = H * 0.82;
  SPRITES.set(key, c);
  return c;
}
// for menus: draw a creature at (x, y) feet, `px` tall-ish
export function drawCreatureIcon(ctx, type, x, y, scale = 1, f = 1) {
  const sp = sprite(type);
  ctx.save(); ctx.translate(x, y); ctx.scale(f * scale / SUPER, scale / SUPER); ctx.drawImage(sp, -sp.ax, -sp.ay); ctx.restore();
}

// for cards and menus: draw a creature fitted inside a w x h box (centred, feet near the bottom)
const BOUNDS = new Map();
function spriteBounds(type) {
  if (BOUNDS.has(type)) return BOUNDS.get(type);
  const sp = sprite(type);
  let b = { x0: 0, y0: 0, x1: sp.width, y1: sp.height };
  try {
    const tmp = Object.assign(document.createElement("canvas"), { width: sp.width, height: sp.height });
    const tc = tmp.getContext("2d"); tc.drawImage(sp, 0, 0);
    const d = tc.getImageData(0, 0, sp.width, sp.height).data;
    let x0 = sp.width, y0 = sp.height, x1 = 0, y1 = 0;
    for (let y = 0; y < sp.height; y += 2) for (let x = 0; x < sp.width; x += 2) {
      if (d[(y * sp.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 > x0) b = { x0, y0, x1: x1 + 2, y1: y1 + 2 };
  } catch { /* keep the whole sprite */ }
  BOUNDS.set(type, b);
  return b;
}
export function drawCreatureFit(ctx, type, w, h, f = 1) {
  const sp = sprite(type), b = spriteBounds(type);
  const bw = b.x1 - b.x0, bh = b.y1 - b.y0, s = Math.min((w * 0.9) / bw, (h * 0.9) / bh);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(f * s, s);
  ctx.drawImage(sp, b.x0, b.y0, bw, bh, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
}

// ── The battlefield ──
let BG = null;
function background() {
  if (BG) return BG;
  BG = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(BW, BH) : Object.assign(document.createElement("canvas"), { width: BW, height: BH });
  const ctx = BG.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, TOP); sky.addColorStop(0, "#7ab8e8"); sky.addColorStop(1, "#cfe6f4");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, BW, TOP);
  for (let i = 0; i < 9; i++) { const x = i * 120 - 20, h = 40 + ((i * 37) % 50); poly(ctx, [x, TOP - 10, x + 70, TOP - 10 - h, x + 150, TOP - 10], "#7a9ab8"); }   // far hills
  for (let i = 0; i < 26; i++) { const x = i * 40 + ((i * 17) % 20), h = 26 + ((i * 13) % 18); poly(ctx, [x - 10, TOP + 4, x, TOP - h, x + 10, TOP + 4], "#3f7a4a"); }     // tree line
  const g = ctx.createLinearGradient(0, TOP - 6, 0, BH); g.addColorStop(0, "#6aaa4a"); g.addColorStop(1, "#4f8a3a");
  ctx.fillStyle = g; ctx.fillRect(0, TOP - 6, BW, BH - TOP + 6);
  for (let i = 0; i < 260; i++) { const x = (i * 197) % BW, y = TOP + ((i * 89) % (BH - TOP)); line(ctx, x, y, x + 2, y - 5, "rgba(40,80,30,0.35)", 1.5); }    // grass tufts
  for (let i = 0; i < 18; i++) ell(ctx, (i * 271) % BW, TOP + 20 + ((i * 113) % (BH - TOP - 40)), 22 + (i % 3) * 8, 8, "rgba(120,90,50,0.22)");               // dirt patches
  return BG;
}

// view: { sel (squad id), placing (type), spell (id), pointer {x,y}, showZone }
export function drawBattle(ctx, st, t, view = {}) {
  ctx.drawImage(background(), 0, 0);
  // deploy / reinforcement area
  if (view.showZone) {
    const [x0, x1] = ZONE[0];
    ctx.fillStyle = `rgba(74,168,255,${0.14 + 0.06 * Math.sin(t * 4)})`; ctx.fillRect(x0, TOP - 6, x1 - x0, BOTTOM - TOP + 16);
    ctx.strokeStyle = "rgba(74,168,255,0.7)"; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.strokeRect(x0, TOP - 6, x1 - x0, BOTTOM - TOP + 16); ctx.setLineDash([]);
  }
  // the fallen (they can be raised for a while)
  for (const c of st.corpses) {
    const age = st.t - c.t; if (age > 30) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 30) * 0.7;
    line(ctx, c.x - 5, c.y - 2, c.x + 5, c.y + 1, "#ddd8cc", 2); line(ctx, c.x - 3, c.y + 2, c.x + 4, c.y - 3, "#ddd8cc", 2);
    ctx.globalAlpha = 1;
  }
  // hold flags for squads told to stay somewhere
  for (const q of st.squads) if (q.side === 0 && q.hold) {
    line(ctx, q.hold.x, q.hold.y, q.hold.x, q.hold.y - 22, "#5a4a3a", 2);
    poly(ctx, [q.hold.x, q.hold.y - 22, q.hold.x + 12, q.hold.y - 18, q.hold.x, q.hold.y - 14], q.id === view.sel ? "#ffe066" : SIDE_COL[0], INK, 1);
  }
  // creatures, back to front (fliers drawn last so they're on top)
  const list = st.units.slice().sort((a, b) => (CREATURES[a.type].fly ? 1 : 0) - (CREATURES[b.type].fly ? 1 : 0) || a.y - b.y);
  for (const u of list) {
    const D = CREATURES[u.type], s = D.size;
    const lift = D.fly ? 26 + Math.sin(t * 3 + u.id) * 4 : 0;
    // team marker under the feet
    ell(ctx, u.x, u.y, s * 0.95, s * 0.38, u.side ? "rgba(255,93,107,0.45)" : "rgba(74,168,255,0.5)");
    if (u.squad === view.sel && u.side === 0) ell(ctx, u.x, u.y, s * 1.2, s * 0.5, null, "#ffe066", 2);
    const sp = sprite(u.type, D.fly ? Math.floor((t * 6 + u.id) % 4) : 0);
    const bob = !D.fly ? Math.abs(Math.sin(t * 9 + u.id)) * 1.5 : 0, lunge = u.atkT > 0 ? Math.sin((u.atkT / 0.22) * Math.PI) * 5 : 0;
    ctx.save(); ctx.translate(u.x + lunge * u.f, u.y - lift - bob); ctx.scale(u.f / SUPER, 1 / SUPER);
    if (u.raised) ctx.filter = "hue-rotate(70deg)";
    ctx.drawImage(sp, -sp.ax, -sp.ay);
    ctx.filter = "none";
    ctx.restore();
    if (u.hitT > 0) ell(ctx, u.x, u.y - lift - s * 1.4, s * 0.9, s * 1.2, "rgba(255,255,255,0.45)");
    if (u.hasteT > 0 || u.rallyT > 0) ell(ctx, u.x, u.y - lift - s * 3.2, 2.5, 2.5, u.rallyT > 0 ? "#ffb040" : "#7fe0ff");
    if (u.slowT > 0) line(ctx, u.x - s, u.y - lift - s * 1.2, u.x + s, u.y - lift - s * 0.8, "rgba(240,240,240,0.8)", 1.5);   // webbed
    if (u.hp < u.maxHp) {                                     // a tiny health bar once it's hurt
      const w = Math.max(12, s * 1.8), y = u.y - lift - s * 3.4 - 4;
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(u.x - w / 2, y, w, 3);
      ctx.fillStyle = u.side ? "#ff5d6b" : "#6fe07a"; ctx.fillRect(u.x - w / 2, y, w * Math.max(0, u.hp / u.maxHp), 3);
    }
  }
  // arrows and stones
  for (const p of st.proj) {
    if (p.kind === "stone") ell(ctx, p.x, p.y, 2.5, 2.5, "#8a8a8a", INK, 1);
    else { const a = Math.atan2(p.ty - p.y, p.tx - p.x); line(ctx, p.x - Math.cos(a) * 8, p.y - Math.sin(a) * 8, p.x, p.y, "#5a3a1a", 1.6); }
  }
  // spells and other effects
  for (const f of st.fx) {
    const k = f.t / 1.2;
    if (f.k === "fireball") { ctx.globalAlpha = 1 - k; for (const [m, col] of [[1, "#ff5a1a"], [0.7, "#ffa02a"], [0.4, "#ffe066"]]) ell(ctx, f.x, f.y, f.r * (0.6 + k * 0.6) * m, f.r * 0.7 * (0.6 + k * 0.6) * m, col); ctx.globalAlpha = 1; }
    else if (SPELLS[f.k]) { ctx.globalAlpha = 1 - k; ell(ctx, f.x, f.y, f.r, f.r / 1.3, null, f.k === "heal" ? "#7fe07a" : f.k === "haste" ? "#7fe0ff" : f.k === "raise" ? "#9fe07a" : "#ffb040", 4); ctx.globalAlpha = 1; }
    else if (f.k === "raise") { ctx.globalAlpha = 1 - k; ell(ctx, f.x, f.y - 10 - k * 20, 8, 12, "rgba(160,255,140,0.6)"); ctx.globalAlpha = 1; }
    else if (f.k === "breath") { ctx.globalAlpha = Math.max(0, 1 - k * 3); for (let i = 0; i < 5; i++) ell(ctx, f.x + f.f * (40 + i * 16), f.y - 40 + (i % 2) * 8, 10 + i * 3, 7 + i * 2, "rgba(150,255,130,0.55)"); ctx.globalAlpha = 1; }
    else if (f.k === "slam") { ctx.globalAlpha = Math.max(0, 1 - k * 2); ell(ctx, f.x, f.y, 30 + k * 60, 10 + k * 20, null, "#d8c8a8", 4); ctx.globalAlpha = 1; }
    else if (f.k === "miss") { ctx.globalAlpha = Math.max(0, 1 - k * 2); ctx.font = "800 11px system-ui"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("miss", f.x, f.y - 20 - k * 20); ctx.globalAlpha = 1; }
  }
  // what you're about to do
  if (view.pointer && view.spell && SPELLS[view.spell]) ell(ctx, view.pointer.x, view.pointer.y, SPELLS[view.spell].radius, SPELLS[view.spell].radius / 1.3, "rgba(255,255,255,0.12)", "#fff", 2);
}