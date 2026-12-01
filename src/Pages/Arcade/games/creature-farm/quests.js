// src/Pages/Arcade/games/creature-farm/quests.js
//
// The questline: 31 small quests in 8 chapters that walk you through everything
// the farm can do, one thing at a time, with a reward for each.
//   • Each player has their own questline (their own checkmarks and rewards).
//   • A quest is done when the farm shows it (a Jam Kitchen exists, Pip is beaten…)
//     or, for things you DO (plant, harvest, play a run), when you've done it
//     yourself (w.qs[player] counts those).
//   • You see one chapter at a time; claim all its rewards and the next opens.
//   • Farms that already did lots of this get a pile of rewards to claim.
import { stickerCount } from "./stickers";
import { farmerOf } from "./farmer";

// what counts as playing a run
const RUN_TYPES = new Set(["run_won", "run_loot", "market_end", "fair_end", "race_end", "hill_end", "wilds_end", "gauntlet_end", "story_done", "skirmish_done", "yard_done"]);
// per-player counters: action type → counter
const COUNT = { plant: "plant", harvest: "harvest", fill_trough: "trough", warm_egg: "warm", market_end: "market", wilds_end: "wilds", set_loadout: "moves", exp_go: "exp" };

const VETERAN = ["plant", "harvest", "trough", "befriend", "warm"];
const mine = (w, uid) => Object.values(w.creatures || {}).filter(c => c.owner === String(uid));
const anyJob = (w, job) => Object.values(w.creatures || {}).some(c => c.job === job);
const n = (q, k) => (q?.[k] || 0);

export const CHAPTERS = [
  { n: 1, title: "The farm" },
  { n: 2, title: "Jobs" },
  { n: 3, title: "Eggs" },
  { n: 4, title: "Making things" },
  { n: 5, title: "Runs" },
  { n: 6, title: "Fighting" },
  { n: 7, title: "Collecting" },
  { n: 8, title: "Big goals" },
];
// done(w, uid, q): q = this player's counters · reward: { coins, medals, egg, goods }
export const QUESTS = [
  { id: "plant",    ch: 1, title: "Plant a seed",                 hint: "Walk to an empty plot and press E (pick a seed with 1–4).", done: (w, u, q) => n(q, "plant") >= 1, reward: { coins: 50 } },
  { id: "harvest",  ch: 1, title: "Harvest a crop",               hint: "When a crop is ready, walk to it and press E.", done: (w, u, q) => n(q, "harvest") >= 1, reward: { coins: 50 } },
  { id: "trough",   ch: 1, title: "Fill the trough",              hint: "Walk to the trough by the pen and press E. Creatures eat from it on their own.", done: (w, u, q) => n(q, "trough") >= 1, reward: { coins: 50 } },
  { id: "job",      ch: 1, title: "Give a creature a job",        hint: "Walk up to one of your creatures, press F, and pick a job (the star is its best one).", done: (w, u) => mine(w, u).some(c => c.job), reward: { coins: 75 } },
  { id: "befriend", ch: 1, title: "Make a new friend",            hint: "When a visitor wanders in, walk up and hold E until it trusts you. Lure crops bring visitors.", done: (w, u, q) => n(q, "befriend") >= 1, reward: { coins: 100 } },

  { id: "threejobs", ch: 2, title: "Have a Farmhand, a Forager and a Feeder", hint: "Farmhands tend the plots, Foragers find food, Feeders keep the trough full.", done: (w) => anyJob(w, "farmhand") && anyJob(w, "forager") && anyJob(w, "feeder"), reward: { coins: 100 } },
  { id: "plot",     ch: 2, title: "Buy a plot of land",           hint: "Walk to the dashed plot marked FOR SALE next to the field.", done: (w) => (w.plots || []).length >= 2, reward: { coins: 120 } },
  { id: "stall",    ch: 2, title: "Build the Market Stall",       hint: "The empty spot on the left side of the farm. Press F there.", done: (w) => !!w.buildings?.stall, reward: { coins: 150 } },
  { id: "hauler",   ch: 2, title: "Hire a Hauler",                hint: "Haulers sell your extra goods at the stall and bring materials to workshops.", done: (w) => anyJob(w, "hauler"), reward: { coins: 100 } },

  { id: "egg",      ch: 3, title: "Make an egg",                  hint: "Press F at a Hatchery and pick two creatures.", done: (w) => (w.hatcheries || []).some(h => h.egg) || Object.values(w.creatures || {}).some(c => c.parents), reward: { coins: 150 } },
  { id: "warm",     ch: 3, title: "Keep an egg warm",             hint: "Walk to a Hatchery with an egg in it and press E.", done: (w, u, q) => n(q, "warm") >= 1, reward: { coins: 75 } },
  { id: "hatch",    ch: 3, title: "Hatch a baby",                 hint: "Eggs hatch on their own. Warm them to make it faster.", done: (w) => Object.values(w.creatures || {}).some(c => c.parents), reward: { coins: 150, egg: "common" } },
  { id: "stickers5", ch: 3, title: "Collect 5 stickers",          hint: "Every new mix of types on your farm is a sticker. See the Sticker Book.", done: (w) => stickerCount(w) >= 5, reward: { coins: 150 } },

  { id: "kitchen",  ch: 4, title: "Build the Jam Kitchen",        hint: "The first empty spot on Workshop Lane (the path on the right).", done: (w) => !!w.workshops?.kitchen?.level, reward: { coins: 200 } },
  { id: "crafter",  ch: 4, title: "Put a Crafter to work",        hint: "Press F at the Jam Kitchen and add a Crafter. A Hauler brings it berries.", done: (w) => anyJob(w, "crafter"), reward: { coins: 200 } },
  { id: "jam",      ch: 4, title: "Have 10 jam",                  hint: "Your Crafter turns berries into jam. Keep berries coming!", done: (w) => (w.food?.jam || 0) >= 10, reward: { coins: 250, goods: { brick: 5 } } },

  { id: "run",      ch: 5, title: "Go on a run",                  hint: "Walk to the RUNS signpost in the middle of the farm and press E.", done: (w, u, q) => n(q, "runs") >= 1, reward: { coins: 200 } },
  { id: "story",    ch: 5, title: "Win a Story battle",           hint: "The Story is on the run board. Press Go, or turn on Auto and watch.", done: (w) => !!w.story?.cleared?.["1-1"], reward: { coins: 200 } },
  { id: "market",   ch: 5, title: "Play Market Rush",             hint: "On the run board: serve customers from your storage.", done: (w, u, q) => n(q, "market") >= 1, reward: { coins: 200, medals: 2 } },

  { id: "dummy",    ch: 6, title: "Build the Training Dummy",     hint: "The empty spot next to the RUNS signpost. Defenders practise Fight there.", done: (w) => !!w.buildings?.dummy, reward: { coins: 250 } },
  { id: "yard",     ch: 6, title: "Build the Sparring Yard",      hint: "The big empty spot above the hatcheries.", done: (w) => !!w.buildings?.yard, reward: { coins: 300 } },
  { id: "pip",      ch: 6, title: "Beat Pip at the Sparring Yard", hint: "Ring the bell at the Yard, or wait for Pip to visit. Watch, or fight Pip yourself.", done: (w) => (w.yard?.rank || 0) >= 1, reward: { coins: 300 } },
  { id: "wilds",    ch: 6, title: "Go on a Wilds trip",           hint: "On the run board. Pick a route that's green for your team.", done: (w, u, q) => n(q, "wilds") >= 1, reward: { coins: 300, medals: 3 } },

  { id: "ribbon",   ch: 7, title: "Win a ribbon",                 hint: "The Creature Fair, Critter Races or Hill Climb (on the run board).", done: (w) => Object.values(w.creatures || {}).some(c => Object.keys(c.ribbons || {}).length), reward: { coins: 300 } },
  { id: "hat",      ch: 7, title: "Make a hat",                   hint: "Build the Hat Maker, then make a hat in the Ranch's Hats tab. Hats help in battle too.", done: (w) => Object.values(w.creatures || {}).some(c => c.traits?.hat) || Object.values(w.hats || {}).some(x => x > 0), reward: { coins: 300 } },
  { id: "stickers20", ch: 7, title: "Collect 20 stickers",        hint: "Breed new mixes: the Hatchery suggests pairs that make new stickers.", done: (w) => stickerCount(w) >= 20, reward: { coins: 400 } },
  { id: "moves",    ch: 7, title: "Pick a creature's moves",      hint: "In a creature's Moves tab (or any team screen), tap the 2 moves it should bring.", done: (w, u, q) => n(q, "moves") >= 1, reward: { coins: 200, egg: "rare" } },

  { id: "project",  ch: 8, title: "Finish a Farm Project",        hint: "The Ranch's Projects tab: give what it needs together.", done: (w) => (w.projects?.done || []).length >= 1, reward: { coins: 600 } },
  { id: "town",     ch: 8, title: "Upgrade a Town building",      hint: "The Ranch's Town tab.", done: (w) => Object.values(w.town || {}).some(l => l >= 1), reward: { coins: 600 } },
  { id: "expedition", ch: 8, title: "Send an expedition",         hint: "The Ranch's Expeditions tab: a team goes off on its own and brings things back.", done: (w, u, q) => n(q, "exp") >= 1, reward: { coins: 500 } },
  { id: "juniper",  ch: 8, title: "Beat Champion Juniper",        hint: "The last rival at the Sparring Yard. Train your team up to Fight 10!", done: (w) => (w.yard?.rank || 0) >= 10, reward: { coins: 1000, egg: "rare", medals: 10 } },
];
export const questById = (id) => QUESTS.find(q => q.id === id);

// This player's questline right now: the chapter they're on and its quests.
export function questState(w, uid) {
  const u = String(uid), claimed = w.quests?.[u] || {};
  // farmers who were here before the questline (farmer level 3+) have obviously planted,
  // harvested and so on: those count as done, so an old farm gets its rewards
  const q = { ...(w.qs?.[u] || {}) };
  if (farmerOf(w, u).level >= 3) for (const k of VETERAN) q[k] = Math.max(q[k] || 0, 1);
  const rows = QUESTS.map(x => ({ quest: x, done: !!claimed[x.id] || !!x.done(w, u, q), claimed: !!claimed[x.id] }));
  const open = rows.find(r => !r.claimed);
  const ch = open ? open.quest.ch : CHAPTERS.length + 1;
  const list = rows.filter(r => r.quest.ch === ch);
  return {
    ch, chapter: CHAPTERS.find(c => c.n === ch) || null, list,
    ready: list.filter(r => r.done && !r.claimed).length,                // rewards waiting
    next: list.find(r => !r.done) || null,                               // what to do next
    claimedCount: rows.filter(r => r.claimed).length, total: QUESTS.length,
  };
}
export const rewardText = (r) => [r.coins ? `${r.coins} coins` : "", r.medals ? `${r.medals} Medals` : "", r.egg ? `a ${r.egg} egg` : "", ...Object.entries(r.goods || {}).map(([k, v]) => `${v} ${k}${v > 1 && !k.endsWith("s") ? "s" : ""}`)].filter(Boolean).join(" + ");

// Bump this player's counters after an action that changed the farm (farmWorld.farmReducer).
export function countQuests(w, out, a) {
  if (a.by == null || out === w) return out;
  const u = String(a.by), q = { ...(out.qs?.[u] || {}) };
  let changed = false;
  const bump = (k) => { q[k] = (q[k] || 0) + 1; changed = true; };
  if (COUNT[a.type]) bump(COUNT[a.type]);
  if (RUN_TYPES.has(a.type)) bump("runs");
  if (a.type === "offer" && Object.keys(out.creatures || {}).length > Object.keys(w.creatures || {}).length) bump("befriend");
  return changed ? { ...out, qs: { ...(out.qs || {}), [u]: q } } : out;
}