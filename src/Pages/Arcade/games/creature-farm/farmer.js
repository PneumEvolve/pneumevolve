// src/Pages/Arcade/games/creature-farm/farmer.js
//
// The farmer (you!) levels up too. Each player has their own level and perks.
//   XP          for almost everything you do: planting, harvesting, feeding,
//               befriending, building, making things, every game you play,
//               expeditions coming home…
//   Levels      level N → N+1 takes 100 × N XP.
//   Perks       every 2 levels, pick 1 of 3 perks. Each perk is yours (it helps
//               what YOU do and YOUR creatures), and you can only take each once.
//
// Stored in w.farmers = { userId: { xp, level, perks: [...], picks, offer: [...] } }.

import { mulberry } from "./minis/rng";

export const PERKS = {
  greenthumb: { name: "Green Thumb",    desc: "Crops you and your Farmhands plant grow 20% faster." },
  bigpockets: { name: "Big Pockets",    desc: "Every harvest by you or your Farmhands gives 1 extra." },
  bargain:    { name: "Bargain Hunter", desc: "Buy things 10% cheaper." },
  haggler:    { name: "Good Haggler",   desc: "You and your Haulers sell things for 10% more." },
  coach:      { name: "Coach",          desc: "Your creatures learn their skills 15% faster." },
  kindheart:  { name: "Kind Heart",     desc: "Your creatures stay happy longer (happiness drops 20% slower)." },
  battlecry:  { name: "Battle Cry",     desc: "Your creatures hit 10% harder in the Wilds and on Expeditions." },
  lucky:      { name: "Prize Winner",   desc: "15% more coins from the games you play (Market, Fair, Races, Hill Climb, Stampede, Wilds, Gauntlet)." },
  boots:      { name: "Speedy Boots",   desc: "You walk 20% faster around the farm." },
  tailor:     { name: "Hat Tailor",     desc: "Hats cost you 25% fewer coins." },
  rations:    { name: "Trail Rations",  desc: "Your expedition teams eat 20% less." },
};
export const PERK_KEYS = Object.keys(PERKS);
export const PERK_EVERY = 2;
export const xpForLevel = (lvl) => 100 * lvl;          // XP to go from lvl to lvl + 1

// XP for each thing you do (only when it actually happens).
export const XP_FOR = {
  plant: 1, harvest: 3, feed: 1, pet: 1, fill_trough: 1, sell: 2, buy: 1, adopt: 10, deliver: 15,
  ws_build: 20, hand_craft: 2, upgrade: 20, buy_plot: 10, buy_pen: 15, build_hatchery: 25, make_egg: 15, upgrade_hatchery: 20,
  claim_sticker: 20, quest_claim: 10, hat_make: 15, warm_egg: 1, project_give: 5, exp_go: 10, gauntlet_go: 5, wilds_go: 5, stampede_go: 5,
  run_won: 30, market_end: 30, fair_end: 30, race_end: 30, hill_end: 30, wilds_end: 50, gauntlet_end: 30,
};
export const GAMES = ["run_won", "run_loot", "market_end", "fair_end", "race_end", "hill_end", "wilds_end", "gauntlet_end"];
export const BEFRIEND_XP = 25;
export const expeditionXp = (wins) => Math.min(150, 10 + wins * 4);

const blank = () => ({ xp: 0, level: 1, perks: [], picks: 0, offer: null });
export const farmerOf = (w, uid) => (uid != null && w.farmers?.[String(uid)]) || blank();
export const hasPerk = (w, uid, perk) => uid != null && !!w.farmers?.[String(uid)]?.perks?.includes(perk);

// Three perks you don't have yet, picked with the action's random number (the same on everyone's screen).
function makeOffer(f, r) {
  const left = PERK_KEYS.filter(k => !f.perks.includes(k));
  const rng = mulberry(Math.floor((((Number(r) || 0.37) * 7.31 + f.level * 0.113) % 1) * 4294967295));
  const out = [];
  while (out.length < 3 && left.length) out.push(left.splice(Math.floor(rng() * left.length) % left.length, 1)[0]);
  return out;
}

// Give a player XP. Returns { w, ups: [level reached, …] }.
export function addXp(w, uid, n, r) {
  if (uid == null || !(n > 0)) return { w, ups: [] };
  const key = String(uid);
  const f = { ...farmerOf(w, key), perks: [...farmerOf(w, key).perks] };
  f.xp += n;
  const ups = [];
  while (f.xp >= xpForLevel(f.level)) {
    f.xp -= xpForLevel(f.level); f.level++; ups.push(f.level);
    if (f.level % PERK_EVERY === 0 && f.perks.length + f.picks < PERK_KEYS.length) f.picks++;
  }
  if (f.picks > 0 && !f.offer) f.offer = makeOffer(f, r);
  f.xp = Math.round(f.xp * 10) / 10;
  return { w: { ...w, farmers: { ...(w.farmers || {}), [key]: f } }, ups };
}
// Take one of the offered perks.
export function pickPerk(w, uid, perk, r) {
  const key = String(uid);
  const f0 = w.farmers?.[key];
  if (!f0 || f0.picks < 1 || !f0.offer?.includes(perk) || f0.perks.includes(perk)) return null;
  const f = { ...f0, perks: [...f0.perks, perk], picks: f0.picks - 1, offer: null };
  if (f.picks > 0) f.offer = makeOffer(f, r);
  return { ...w, farmers: { ...w.farmers, [key]: f } };
}