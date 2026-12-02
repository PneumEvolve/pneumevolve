// src/Pages/Arcade/games/creature-farm/stickers.js
//
// The Sticker Book: one sticker for every mix of types a creature can be.
//   Page 1  Purebreds        7   (one type)
//   Page 2  Two-type mixes  21
//   Page 3  Three-type      35
//   Page 4  Four-type       35      = 98 stickers
//   Page 5  Snowpuff mixes  64      (once the Hatchery Tower unlocks Snowpuffs: every mix with a Snowpuff in it)
// You get a sticker the first time you have a creature of that mix on the farm
// (hatched, befriended, brought home, anything), and you keep it forever.
// Collecting gives rewards you claim: every few stickers, plus a big one for
// finishing each page.

import { SPECIES, BASE_SPECIES } from "./species";
import { comboKey, eggPreview, canAfford, roomForBaby, breedOdds } from "./eggs";
import { canManage } from "./ranch";

export const TYPES = BASE_SPECIES;                     // pages 1–4: the original seven

function combos(list, k, start = 0, cur = [], out = []) {
  if (cur.length === k) { out.push(cur.slice()); return out; }
  for (let i = start; i < list.length; i++) { cur.push(list[i]); combos(list, k, i + 1, cur, out); cur.pop(); }
  return out;
}
// [{ key, types: [...], page: 1..4 }]
export const STICKERS = [
  ...[1, 2, 3, 4].flatMap(n => combos(TYPES, n).map(types => ({ key: types.slice().sort().join("+"), types, page: n }))),
  // page 5: every mix with a Snowpuff in it (1 purebred + 7 + 21 + 35 = 64)
  ...[0, 1, 2, 3].flatMap(n => combos(TYPES, n).map(rest => { const types = ["snowpuff", ...rest]; return { key: types.slice().sort().join("+"), types, page: 5 }; })),
];
export const PAGES = [
  { n: 1, name: "Purebreds" },
  { n: 2, name: "Two types" },
  { n: 3, name: "Three types" },
  { n: 4, name: "Four types" },
  { n: 5, name: "Snowpuffs", unlock: "snowpuff" },
];
export const pagesFor = (w) => PAGES.filter(p => !p.unlock || w?.unlocks?.[p.unlock]);

// Genes to draw a sticker with: spread 4 genes over its types (first gets extras).
export function stickerGenes(types) {
  const g = [];
  for (let i = 0; i < 4; i++) g.push(types[i < types.length ? i : 0]);
  return g;
}

// Rewards. kind: coins | pen | goods | egg | gold (golden babies more likely) | speed (all hatcheries faster)
export const MILESTONES = [
  { id: "m3",   at: 3,  text: "100 coins",                    reward: { coins: 100 } },
  { id: "m6",   at: 6,  text: "A free pen spot",              reward: { pen: 1 } },
  { id: "m10",  at: 10, text: "An uncommon egg",              reward: { egg: "uncommon" } },
  { id: "m15",  at: 15, text: "300 coins + 5 bricks",         reward: { coins: 300, goods: { brick: 5 } } },
  { id: "m20",  at: 20, text: "Lucky Charm: golden babies are more likely", reward: { gold: 0.05 } },
  { id: "m25",  at: 25, text: "A rare egg",                   reward: { egg: "rare" } },
  { id: "m30",  at: 30, text: "2 free pen spots",             reward: { pen: 2 } },
  { id: "m40",  at: 40, text: "Warm Nests: every Hatchery hatches 25% faster", reward: { speed: 0.25 } },
  { id: "m50",  at: 50, text: "An epic egg",                  reward: { egg: "epic" } },
  { id: "m65",  at: 65, text: "2000 coins + 10 blankets",     reward: { coins: 2000, goods: { blanket: 10 } } },
  { id: "m80",  at: 80, text: "A legendary egg",              reward: { egg: "legendary" } },
  { id: "m98",  at: 98, text: "Golden Charm: golden babies much more likely + a legendary egg", reward: { gold: 0.1, egg: "legendary" } },
];
export const PAGE_REWARDS = [
  { id: "p1", page: 1, text: "Purebred page done: a rare egg + 200 coins", reward: { egg: "rare", coins: 200 } },
  { id: "p2", page: 2, text: "Two-type page done: an epic egg + 500 coins", reward: { egg: "epic", coins: 500 } },
  { id: "p3", page: 3, text: "Three-type page done: a legendary egg", reward: { egg: "legendary" } },
  { id: "p4", page: 4, text: "Four-type page done: a legendary egg + 3000 coins", reward: { egg: "legendary", coins: 3000 } },
  { id: "p5", page: 5, text: "Snowpuff page done: 2 legendary eggs + 5000 coins", reward: { egg: "legendary", coins: 5000 }, unlock: "snowpuff" },
];

export const stickerCount = (w) => Object.keys(w.stickers || {}).length;
export const pageCount = (w, page) => STICKERS.filter(s => s.page === page && (w.stickers || {})[s.key]).length;
export const pageSize = (page) => STICKERS.filter(s => s.page === page).length;

// Every reward and whether you can claim it now. [{ id, text, reward, ready, claimed, at|page }]
export function rewardsFor(w) {
  const n = stickerCount(w), claimed = w.stickerClaimed || {};
  return [
    ...MILESTONES.map(m => ({ ...m, ready: n >= m.at, claimed: !!claimed[m.id] })),
    ...PAGE_REWARDS.filter(p => !p.unlock || w?.unlocks?.[p.unlock]).map(p => ({ ...p, ready: pageCount(w, p.page) >= pageSize(p.page), claimed: !!claimed[p.id] })),
  ];
}
export const claimable = (w) => rewardsFor(w).filter(r => r.ready && !r.claimed);

// New stickers from the creatures on the farm right now. Returns the new keys
// (and adds them to w.stickers, which must be a copy).
export function collectStickers(w, t) {
  const got = [];
  for (const c of Object.values(w.creatures || {})) {
    const genes = Array.isArray(c.genes) && c.genes.length === 4 ? c.genes : [c.species, c.species, c.species, c.species];
    const key = comboKey(genes);
    if (!(w.stickers || {})[key]) { w.stickers = { ...(w.stickers || {}), [key]: { at: t, by: c.name } }; got.push(key); }
  }
  return got;
}
export const stickerName = (s) => s.types.length === 1 ? `Purebred ${SPECIES[s.types[0]].name}` : s.types.map(t => SPECIES[t].name).join(" + ");

// Chance (0..1) that an egg from these two gives a sticker you don't have yet.
export function newStickerChance(w, a, b) {
  return breedOdds(a, b).reduce((n, o) => n + (!(w.stickers || {})[o.types.slice().sort().join("+")] ? o.chance : 0), 0);
}
export const isNewSticker = (w, types) => !(w.stickers || {})[types.slice().sort().join("+")];
// The best pair to try for a new sticker: one parent yours, both free, affordable.
// Returns { a, b, chance } or null.
export function suggestPair(w0, userId) { const r = suggestInfo(w0, userId); return r.best; }
// The same search, plus why there's no suggestion when there isn't one (so the
// button can say so instead of just not being there).
//   { best: { a, b, chance } | null, why: "" | "pen" | "money" | "none" | "few" }
export function suggestInfo(w0, userId) {
  if (!roomForBaby(w0)) return { best: null, why: "pen" };
  // eggs already in a Hatchery know which baby they'll hatch: count those stickers as on their way,
  // so pressing it again doesn't suggest a second pair for the same new sticker
  const coming = {};
  for (const h of w0.hatcheries || []) {
    const b = h.egg?.baby;
    if (!b) continue;
    const genes = Array.isArray(b.genes) && b.genes.length === 4 ? b.genes : [b.species, b.species, b.species, b.species];
    coming[comboKey(genes)] = true;
  }
  const w = Object.keys(coming).length ? { ...w0, stickers: { ...(w0.stickers || {}), ...coming } } : w0;
  const free = Object.values(w.creatures || {}).filter(c => c.housed && !c.away && c.grow == null && !c.nest);
  const mine = free.map(c => canManage(c, userId));
  // every pair once (A+B is the same egg as B+A), one of them yours; odds come from breedOdds' cache
  if (free.length < 2 || !mine.some(Boolean)) return { best: null, why: "few" };
  let best = null, anyNew = false;
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      if (!mine[i] && !mine[j]) continue;
      const A = free[i], B = free[j];
      const chance = newStickerChance(w, A, B);
      if (chance <= 0) continue;
      anyNew = true;
      if (best && chance <= best.chance) continue;
      if (!eggPreview(A, B).every(o => canAfford(w, o.rarity))) continue;          // only checked for a new best
      best = mine[i] ? { a: A.id, b: B.id, chance } : { a: B.id, b: A.id, chance };
    }
  }
  return { best, why: best ? "" : anyNew ? "money" : "none" };
}
export const SUGGEST_WHY = {
  pen: "No pen spot for another baby: build a pen spot (or move someone to the meadow) and it'll find you a pair.",
  money: "There's a pair that could make a new sticker, but you can't afford the egg yet (you need enough for its priciest outcome).",
  none: "None of your free creatures can make a sticker you don't have (counting eggs already on the way). Nesting, away and baby creatures don't count.",
  few: "You need at least two free grown-up creatures (one of them yours).",
};