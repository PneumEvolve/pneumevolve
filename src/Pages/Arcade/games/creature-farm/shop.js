// src/Pages/Arcade/games/creature-farm/shop.js
//
// Late-game coin sinks:
//   • Looks     recolour a creature, give it a pattern or an aura (just for looks)
//   • Town      five town buildings with endless levels; each level costs more
//               and adds a small permanent bonus to the farm
//   • Trainer   pay for an hour of Fight practice (pricier the higher the Fight
//               level; once per creature per farm day; needs the Training Dummy)
// Pure rules only (no imports from ranch.js), so ranch.js can use the bonuses.

// ── Looks ─────────────────────────────────────────────────────────────────────
export const PATTERNS = { spots: "Spots", stripes: "Stripes", stars: "Stars", patches: "Patches" };
export const AURAS = { sparkle: "Sparkles", hearts: "Hearts" };
export const LOOK_COST = { hue: 400, pattern: 1500, pHue: 300, aura: 5000, aHue: 500 };
const hueOk = (h) => Number.isFinite(Number(h)) && Number(h) >= 0 && Number(h) < 360;

// The new look a request asks for (only allowed values), and what it costs.
// Taking a pattern or an aura off is free. Golden creatures stay golden (no body dye).
export function lookChange(traits, ask) {
  const t = traits || {}, next = {}, parts = [];
  let cost = 0;
  if (ask.hue != null && !t.rare && hueOk(ask.hue) && Math.round(ask.hue) !== Math.round(t.hue ?? -1)) { next.hue = Math.round(ask.hue); cost += LOOK_COST.hue; parts.push("a new colour"); }
  if (ask.pattern !== undefined && (ask.pattern === null || PATTERNS[ask.pattern]) && (ask.pattern || null) !== (t.pattern || null)) {
    next.pattern = ask.pattern || null;
    if (ask.pattern) { cost += LOOK_COST.pattern; parts.push(PATTERNS[ask.pattern].toLowerCase()); } else parts.push("no pattern");
  }
  const pattern = next.pattern !== undefined ? next.pattern : t.pattern;
  if (pattern && ask.pHue != null && hueOk(ask.pHue) && Math.round(ask.pHue) !== Math.round(t.pHue ?? -1)) {
    next.pHue = Math.round(ask.pHue);
    if (next.pattern === undefined) { cost += LOOK_COST.pHue; parts.push("a new pattern colour"); }   // (free with a new pattern)
  }
  if (ask.aura !== undefined && (ask.aura === null || AURAS[ask.aura]) && (ask.aura || null) !== (t.aura || null)) {
    next.aura = ask.aura || null;
    if (ask.aura) { cost += LOOK_COST.aura; parts.push(AURAS[ask.aura].toLowerCase()); } else parts.push("no aura");
  }
  const aura = next.aura !== undefined ? next.aura : t.aura;
  if (aura && ask.aHue != null && hueOk(ask.aHue) && Math.round(ask.aHue) !== Math.round(t.aHue ?? -1)) {
    next.aHue = Math.round(ask.aHue);
    if (next.aura === undefined) { cost += LOOK_COST.aHue; parts.push("a new aura colour"); }
  }
  return { next, cost, parts, changed: Object.keys(next).length > 0 };
}

// ── Town ──────────────────────────────────────────────────────────────────────
// Each level adds `per` to its bonus (2% = 0.02). Level n → n+1 costs base × grow^n.
export const TOWN = {
  market:   { name: "Market Hall",  per: 0.02, base: 1000, desc: "Everything you sell is worth more", unit: "more coins for everything sold" },
  library:  { name: "Library",      per: 0.02, base: 1000, desc: "Creatures learn faster at their jobs", unit: "faster job practice" },
  fountain: { name: "Fountain",     per: 0.02, base: 1000, desc: "Happiness drops more slowly", unit: "slower happiness drop", max: 0.6 },
  clock:    { name: "Clock Tower",  per: 0.02, base: 1000, desc: "Crops grow faster", unit: "faster crops" },
  arena:    { name: "Arena",        per: 0.03, base: 1200, desc: "More Fight practice from Sparring, Skirmishes and the Story", unit: "more Fight practice from battles" },
};
export const TOWN_GROW = 1.5;
export const townLevel = (w, k) => Math.max(0, Math.floor(w?.town?.[k] || 0));
export const townCost = (k, lvl) => { const c = TOWN[k].base * Math.pow(TOWN_GROW, lvl); return c < 10000 ? Math.round(c / 50) * 50 : Math.round(c / 500) * 500; };
export const townBonus = (w, k) => (TOWN[k] ? Math.min(TOWN[k].max ?? Infinity, TOWN[k].per * townLevel(w, k)) : 0);
export const townLevels = (w) => Object.keys(TOWN).reduce((n, k) => n + townLevel(w, k), 0);
// crops: a Clock Tower level makes them grow 2% faster, so a new crop starts this share of the way grown
export const cropHeadStart = (w) => { const b = townBonus(w, "clock"); return b > 0 ? 1 - 1 / (1 + b) : 0; };

// ── Trainer (not the Coach perk) ──────────────────────────────────────────────
// An hour of practice in one skill. Price grows with that skill's level. Each
// creature can be trained once per farm day. Fight needs the Training Dummy.
export const TRAINER_SECS = 3600;
export const TRAIN_SKILLS = ["forage", "care", "farm", "craft", "haul", "fight"];
export const trainerCost = (c, skill = "fight") => { const f = c?.skills?.[skill] || 1; return f >= 10 ? null : 30 * f * f; };
export const trainedToday = (w, c) => c?.trainedDay != null && c.trainedDay === w?.day;
export const canTrainSkill = (w, skill) => skill !== "fight" || !!w?.buildings?.dummy;
// "Train everyone": each of your creatures trains in skillFor(c) (its job's skill),
// cheapest first or priciest first, until the budget runs out.
// Returns [{ cid, skill, cost }] and the total.
export function planTrainAll(w, by, order, budget, skillFor) {
  const list = [];
  for (const c of Object.values(w?.creatures || {})) {
    if (c.owner !== String(by) || c.away || c.grow != null || trainedToday(w, c)) continue;
    const skill = skillFor(c);
    if (!skill || !canTrainSkill(w, skill)) continue;
    const cost = trainerCost(c, skill);
    if (cost != null) list.push({ cid: c.id, skill, cost });
  }
  list.sort((a, b) => (order === "pricey" ? b.cost - a.cost : a.cost - b.cost) || (a.cid < b.cid ? -1 : 1));
  const out = [];
  let total = 0;
  for (const p of list) { if (total + p.cost > budget) continue; out.push(p); total += p.cost; }
  return { plan: out, total, possible: list.length };
}