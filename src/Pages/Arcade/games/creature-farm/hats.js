// src/Pages/Arcade/games/creature-farm/hats.js
//
// Hats! Made at the Hat Maker (a building) from goods, worn by creatures.
//   One hat for each type's way of playing, plus the Golden Crown.
//   Any creature can wear any hat, and every hat works fully on everyone. Each
//   one still suits a type's way of playing best (a Rain Hat on a healer).
//   Each farmer can make one Crown (so two on a shared farm).
//
// A creature's hat lives in c.traits.hat (it's part of how it looks, so every
// place that draws a creature draws the hat too). Hats not being worn sit in
// w.hats = { hatId: count }.

export const HATS = {
  hardhat: {
    name: "Hard Hat", fits: "pebblet", color: "#ffc93c",
    needs: { pebble: 12, brick: 2 }, coins: 80,
    desc: "Tougher in fights (more health) and hauls faster.",
    fx: { hp: 0.2, gHp: 1, jobs: { hauler: 0.15 } },
  },
  flowerpot: {
    name: "Flower Pot", fits: "mossling", color: "#d0703c",
    needs: { moss: 12, berry: 10 }, coins: 80,
    desc: "Heals itself during fights; forages and farms faster.",
    fx: { regen: 1.5, jobs: { forager: 0.15, farmhand: 0.15 } },
  },
  firehelm: {
    name: "Fire Helmet", fits: "emberpup", color: "#e8402c",
    needs: { ember: 12, brick: 2 }, coins: 90,
    desc: "Hits harder in fights.",
    fx: { dmg: 0.2 },
  },
  rainhat: {
    name: "Rain Hat", fits: "puddlet", color: "#ffd23c",
    needs: { bubble: 12, juice: 2 }, coins: 90,
    desc: "Stronger heals; better at Feeding and Grooming.",
    fx: { heal: 0.25, jobs: { feeder: 0.15, groomer: 0.15 } },
  },
  goggles: {
    name: "Aviator Goggles", fits: "fluffwing", color: "#8a5a3a",
    needs: { fluff: 12, blanket: 1 }, coins: 90,
    desc: "Faster: in fights, Critter Races and Hill Climb.",
    fx: { spd: 0.2, race: 0.06 },
  },
  wizard: {
    name: "Wizard Hat", fits: "glowmoth", color: "#5a4ad0",
    needs: { glow: 10, lantern: 1 }, coins: 120,
    desc: "Makes its goods faster, and its moves come back sooner.",
    fx: { goods: 0.4, abCd: 0.1 },
  },
  propeller: {
    name: "Propeller Beanie", fits: "zapling", color: "#3cb4ff",
    needs: { spark: 10, brick: 1 }, coins: 100,
    desc: "Moves recharge faster in fights; crafts faster.",
    fx: { abCd: 0.25, jobs: { crafter: 0.15 } },
  },
  earmuffs: {
    name: "Fluffy Earmuffs", fits: "snowpuff", color: "#ff8fc4",
    needs: { snow: 10, blanket: 1 }, coins: 110,
    desc: "Freezes last longer in fights; keeps everyone nearby calm (happier).",
    fx: { abCd: 0.15, hp: 0.1, calm: true },
  },
  crown: {
    name: "Golden Crown", fits: null, color: "#ffd65a", perFarmer: true,
    needs: { crystal: 5, lantern: 3, cake: 3 }, coins: 600, medals: 5,
    desc: "A bit of everything, for anyone. Whoever wears it is always happy, and everyone in the pen is a little happier while it's on the farm.",
    fx: { hp: 0.1, dmg: 0.1, heal: 0.1, spd: 0.1, abCd: 0.1, goods: 0.2, race: 0.03, gHp: 1, allJobs: 0.1, happy: true },
  },
};
export const HAT_KEYS = Object.keys(HATS);
export const HAT_MAKER_COST = 250;

export const hatOf = (c) => (c?.traits?.hat && HATS[c.traits.hat] ? c.traits.hat : null);
// Hats work fully on everyone (they used to work half as well on the wrong type).
export const fitOf = (c, hat) => (HATS[hat] ? 1 : 0);
// The hat that suits a creature's type (null if none: Crowns aren't handed out automatically).
export const hatFor = (c) => HAT_KEYS.find(k => HATS[k].fits === c?.species) || null;

// "Hat everyone": for each of your grown, hatless creatures, its type's hat:
// a spare one if the farm has it, otherwise a new one (if the Hat Maker's built).
// Returns the whole list plus how many you can afford right now, in order.
export function planHatAll(w, uid) {
  const mine = Object.values(w.creatures || {}).filter(c => c.owner === String(uid) && c.grow == null && !hatOf(c) && hatFor(c))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const spare = { ...(w.hats || {}) }, food = { ...(w.food || {}) };
  let coins = w.coins || 0;
  const list = [], total = { coins: 0, goods: {} };
  let afford = 0, stuck = false;
  for (const c of mine) {
    const hat = hatFor(c), H = HATS[hat];
    if ((spare[hat] || 0) > 0) { spare[hat]--; list.push({ cid: c.id, hat, make: false }); if (!stuck) afford++; continue; }
    if (!w.buildings?.hatmaker) { list.push({ cid: c.id, hat, make: true, blocked: true }); stuck = true; continue; }
    total.coins += H.coins;
    for (const [k, n] of Object.entries(H.needs)) total.goods[k] = (total.goods[k] || 0) + n;
    list.push({ cid: c.id, hat, make: true });
    if (stuck) continue;
    const ok = coins >= H.coins && Object.entries(H.needs).every(([k, n]) => (food[k] || 0) >= n);
    if (!ok) { stuck = true; continue; }
    coins -= H.coins; for (const [k, n] of Object.entries(H.needs)) food[k] -= n;
    afford++;
  }
  return { list, total, afford };
}
// One number for one effect, e.g. hatBonus(c, "dmg") → 0.2 for a Fire Helmet on an Emberpup.
export function hatBonus(c, key) {
  const h = hatOf(c);
  if (!h) return 0;
  const v = HATS[h].fx[key];
  return typeof v === "number" ? v * fitOf(c, h) : 0;
}
export function hatJob(c, job) {
  const h = hatOf(c);
  if (!h || !job) return 0;
  const fx = HATS[h].fx;
  return ((fx.jobs?.[job] || 0) + (fx.allJobs || 0)) * fitOf(c, h);
}
export const crownMadeBy = (w, uid) => !!w.crowns?.[String(uid)];
export const crownOnFarm = (w) => Object.values(w.creatures || {}).some(c => hatOf(c) === "crown" && !c.away);
export const hatsMade = (w, hat) => (w.hats?.[hat] || 0) + Object.values(w.creatures || {}).filter(c => hatOf(c) === hat).length;

// Who wears this hat best? Its own type first, then by how much the hat helps what they do.
export function bestWearers(list, hat) {
  const H = HATS[hat];
  const score = (c) => (H.fits === c.species ? 10 : 0) + (H.fx.jobs?.[c.job] ? 3 : 0) + (c.skills?.fight || 1) * 0.3 + (hatOf(c) ? -1 : 0);
  return [...list].sort((a, b) => score(b) - score(a));
}

// ── Drawing a hat on a creature (creature units: feet at 0,0; head top at about headY) ──
export function drawHat(ctx, hat, headY, s = 1) {
  const H = HATS[hat];
  if (!H) return;
  const TAU = Math.PI * 2;
  const ol = "rgba(40,24,16,0.85)";
  ctx.save();
  ctx.translate(0, headY);
  ctx.scale(s, s);
  ctx.lineWidth = 1.6; ctx.strokeStyle = ol; ctx.lineJoin = "round";
  const shape = (fill, path) => { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); ctx.stroke(); };
  if (hat === "hardhat") {
    shape(H.color, () => { ctx.ellipse(0, 1, 13, 3.2, 0, 0, TAU); });
    shape(H.color, () => { ctx.moveTo(-9, 1); ctx.quadraticCurveTo(-9, -10, 0, -10); ctx.quadraticCurveTo(9, -10, 9, 1); ctx.closePath(); });
    ctx.strokeStyle = "rgba(160,110,10,0.9)"; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 0); ctx.stroke();
  } else if (hat === "flowerpot") {
    shape(H.color, () => { ctx.moveTo(-8, 1); ctx.lineTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(8, 1); ctx.closePath(); });
    shape("#b05a2c", () => { ctx.rect(-7.5, -10, 15, 3); });
    ctx.strokeStyle = "#3f8a32"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -17); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.fillStyle = "#ff8fc4"; ctx.beginPath(); ctx.arc(Math.cos(a) * 3, -19 + Math.sin(a) * 3, 2.3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "#ffe36b"; ctx.beginPath(); ctx.arc(0, -19, 1.8, 0, TAU); ctx.fill();
  } else if (hat === "firehelm") {
    shape(H.color, () => { ctx.moveTo(-10, 1); ctx.quadraticCurveTo(-10, -11, 0, -11); ctx.quadraticCurveTo(10, -11, 10, 1); ctx.lineTo(12, 3); ctx.lineTo(-12, 3); ctx.closePath(); });
    shape("#ffd23c", () => { ctx.moveTo(-3, -9); ctx.lineTo(0, -16); ctx.lineTo(3, -9); ctx.closePath(); });
    ctx.fillStyle = "#ffd23c"; ctx.beginPath(); ctx.arc(0, -4, 2.6, 0, TAU); ctx.fill();
  } else if (hat === "rainhat") {
    shape(H.color, () => { ctx.ellipse(0, 0.5, 14, 4, 0, 0, TAU); });
    shape(H.color, () => { ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-7, -11, 0, -11); ctx.quadraticCurveTo(7, -11, 8, 0); ctx.closePath(); });
    ctx.strokeStyle = "rgba(170,120,0,0.8)"; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(0, -6, 6, -4); ctx.stroke();
  } else if (hat === "goggles") {
    shape(H.color, () => { ctx.moveTo(-10, 2); ctx.quadraticCurveTo(-10, -10, 0, -10); ctx.quadraticCurveTo(10, -10, 10, 2); ctx.closePath(); });
    for (const x of [-4.5, 4.5]) { shape("#9fe0ff", () => { ctx.arc(x, -3.5, 3.6, 0, TAU); }); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(x - 1.2, -4.6, 1.1, 0, TAU); ctx.fill(); }
  } else if (hat === "wizard") {
    shape(H.color, () => { ctx.ellipse(0, 0.5, 13, 3.4, 0, 0, TAU); });
    shape(H.color, () => { ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-2, -12, 2, -22); ctx.quadraticCurveTo(5, -10, 8, 0); ctx.closePath(); });
    ctx.fillStyle = "#ffe36b";
    for (const [x, y, r] of [[-2, -6, 1.8], [3, -11, 1.4], [0, -16, 1.2]]) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i / 10) * TAU; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  } else if (hat === "propeller") {
    const q = ["#ff5a5a", "#ffd23c", "#3cb4ff", "#5fd35a"];
    for (let i = 0; i < 4; i++) shape(q[i], () => { ctx.moveTo(0, 0); ctx.arc(0, 0, 9, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4); ctx.closePath(); });
    ctx.strokeStyle = ol; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -12); ctx.stroke();
    shape("#e0e0e0", () => { ctx.ellipse(0, -12.5, 7, 1.6, 0, 0, TAU); });
  } else if (hat === "earmuffs") {
    ctx.strokeStyle = "#8a8f9a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 2, 10, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const x of [-10, 10]) { ctx.lineWidth = 1.6; ctx.strokeStyle = ol; ctx.fillStyle = H.color; ctx.beginPath(); ctx.arc(x, 3, 4.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(x - 1.3, 1.8, 1.4, 0, TAU); ctx.fill(); }
  } else if (hat === "crown") {
    shape(H.color, () => { ctx.moveTo(-9, 1); ctx.lineTo(-10, -9); ctx.lineTo(-5, -4); ctx.lineTo(0, -12); ctx.lineTo(5, -4); ctx.lineTo(10, -9); ctx.lineTo(9, 1); ctx.closePath(); });
    for (const [x, col] of [[-5, "#ff5a8a"], [0, "#5ad0ff"], [5, "#7fdc5a"]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, -2, 1.7, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(-8, -7, 1, 0, TAU); ctx.arc(8, -7, 1, 0, TAU); ctx.arc(0, -10.5, 1, 0, TAU); ctx.fill();
  }
  ctx.restore();
}