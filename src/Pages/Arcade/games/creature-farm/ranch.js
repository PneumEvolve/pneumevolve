// src/Pages/Arcade/games/creature-farm/ranch.js
//
// The Ranch: creatures as a workforce. Pure rules only — no drawing.
// farmWorld.js calls simulateRanch() from its "tick" and handles the player
// actions (jobs, upgrades, selling, buying, contracts).
//
// Phase 1 — colony core
//   • Needs: hunger, happiness, energy. Hungry (< 10) or sad (< 20) creatures
//     stop working. Tired ones (< 15 energy) rest until they're back to 80.
//     Nobody ever dies or leaves — they just get sad and stop working.
//   • Skills (1–10) grow with XP from doing the job (level n → n+1 takes n²
//     hours of work — a slow grind).
//   • Jobs: Forager, Feeder, Groomer, Farmhand.
//   • Friends (friends.js): creatures working the same job grow closer on their
//     own; working next to a friend is faster, and a Best friend keeps them happy.
//   • Buildings: Trough, Storage Shed, Beds, Market Stall, Warehouse.
//   • Real time. Coming back catches up (up to 24h) with a report.
//
// Phase 2 — production & overflow
//   • Creature goods: every happy creature slowly makes its species' item
//     (Mosslings → moss, Emberpups → embers, ...). Golden ones make double.
//   • Workshops turn goods into better goods (Jam Kitchen, Kiln, Loom, Bakery,
//     Lantern Workshop, Juice Press). A Crafter works one; you can also help by hand.
//   • Higher building levels cost bricks or blankets, not just coins.
//   • Market: fixed prices. You can buy food and creature goods (at double
//     price) for species you don't have.
//   • Haulers take goods to the Market Stall: they fill contracts first, then
//     sell, but only ever from what's above the "keep" amount you set. They never touch items
//     you've marked "hands off".
//   • Contracts board: "Deliver 6 bricks within 12 hours — pays 260".

import { projectDone } from "./projects";
import { hasPerk } from "./farmer";
import { HAT_MAKER_COST, hatJob, hatBonus, crownOnFarm, hatOf } from "./hats";
import { friendBonus, bestFriendOf, together } from "./friends";
import { SPECIES, CROPS } from "./species";
import { RARITY_INFO, GROW_SECS, growRate, settleSkills, lookFor, comboKey, hatcherySpeed, startEgg, seededRng, talentBoost, goodsRates, typeCounts } from "./eggs";
import { townBonus, cropHeadStart } from "./shop";

// ── Tuning ────────────────────────────────────────────────────────────────────
export const H = 3600;
export const CATCHUP_MAX = 24 * H;          // the farm runs up to 24h without anyone
export const HUNGER_DRAIN = 100 / (3 * H);  // full → empty in 3 hours
export const ENERGY_WORK = 100 / (2 * H);   // a full battery lasts 2 hours of work
export const ENERGY_REST = 100 / (45 * 60); // recharges in 45 minutes (beds make it faster)
export const HAPPY_DECAY = 100 / (16 * H);
export const HAPPY_STARVING = 100 / H;      // very hungry creatures get sad fast
export const HAPPY_CONTENT = 100 / (8 * H); // fed + rested creatures slowly cheer up
export const EAT_BELOW = 55;                // creatures eat on their own when hunger drops below this
export const MEAL = 35, LOVED_MEAL = 45;
export const STOP_HUNGER = 10, STOP_HAPPY = 20, TIRED = 15, RESTED = 80;
// Everyone tires and recharges at the same speed, so without this the whole farm
// would rest at the same moment (and stay in step). Each creature gets tired at
// its own point (TIRED ±5), and every nap ends at a different point (RESTED ±15,
// different each time), so the farm's naps spread out within a few hours.
const restJ = new Map();
export function restJitter(id) {
  let v = restJ.get(id);
  if (v == null) { let h = 2166136261; const s = String(id); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } v = ((h >>> 0) % 2001) / 100 - 10; restJ.set(id, v); }
  return v;
}

export const PRODUCE_SECS = 30 * 60;        // a happy creature makes 1 of its item every 30 min
export const PRODUCE_HAPPY = 50;            // ...but only while happiness is at least this
export const HAND_CRAFT = 0.2;              // one "help craft" by hand = 20% of an item
export const CONTRACT_MAX = 3;
export const PEN_START = 4;                 // pen spots a new farm starts with (shared by both players)
export const CONTRACT_GAP = 20 * 60;        // seconds before a new contract shows up

export const SKILLS = ["forage", "care", "farm", "craft", "haul", "fight"];
export const SKILL_NAMES = { forage: "Forage", care: "Care", farm: "Farm", craft: "Craft", haul: "Haul", fight: "Fight" };
export const JOBS = {
  forager:  { name: "Forager",  skill: "forage", desc: "Finds wild berries and carrots and brings them to storage." },
  feeder:   { name: "Feeder",   skill: "care",   desc: "Keeps the feeding trough topped up from storage. Uses the average of Haul and Care, and practises both." },
  groomer:  { name: "Groomer",  skill: "care",   desc: "Cheers up the saddest creatures on the farm." },
  farmhand: { name: "Farmhand", skill: "farm",   desc: "Plants empty plots, harvests ripe food crops and replants them. 1 plot per Farm level." },
  crafter:  { name: "Crafter",  skill: "craft",  desc: "Works a workshop, turning goods into better goods.", needs: "workshop" },
  // (the order it carries things in: materials to workshops, then with the stall: contracts, the pile over the storage limit, then anything above your keep amounts)
  hauler:   { name: "Hauler",   skill: "haul",   desc: "Carries things around the farm: brings your workshops what they need, and (with the Market Stall) sells your extra stuff." },
  defender: { name: "Defender", skill: "fight",  desc: "Practices on the Training Dummy to level up Fight. Every Defender also comes along when you Defend the Farm (on top of your picks).", needs: "dummy" },
  maker:    { name: "Maker",    skill: "craft",  desc: "Works at the Crafting Station making its own goods: twice as fast as usual, and faster still with more Craft (about 4.7× at Craft 10).", needs: "station" },
  carer:    { name: "Carer",    skill: "care",   desc: "Looks after the egg in a Hatchery until it hatches. Higher Care hatches it faster and makes a skill bonus more likely.", needs: "hatchery", hidden: true },
};
const FORAGE_RATE = 1 / 360;                // food per second at skill 1 (10 an hour)
const FEED_RATE = 2 / 60;                   // food moved to the trough per second at skill 1
const GROOM_RATE = 100 / (90 * 60);         // happiness per second given at skill 1
const HAUL_RATE = 6 / 60;                   // items carried to market per second at skill 1
export const skillFactor = (lvl) => 1 + 0.15 * (lvl - 1);
// The skill a job uses (a Feeder uses the average of Haul and Care) and the skills it practises.
export const jobSkills = (job) => (job === "feeder" ? ["haul", "care"] : JOBS[job] ? [JOBS[job].skill] : []);
export const jobSkill = (c, job) => { const ks = jobSkills(job); return ks.length ? ks.reduce((n, k) => n + (c.skills?.[k] || 1), 0) / ks.length : 1; };
export const xpForNext = (lvl) => lvl * lvl * H;  // seconds of work to reach the next level

// Starting skills by species (then personality + a little luck).
const SPECIES_SKILLS = {
  mossling:  { forage: 2, care: 1, farm: 3, craft: 1, haul: 2, fight: 2 },
  emberpup:  { forage: 3, care: 1, farm: 2, craft: 3, haul: 1, fight: 3 },
  puddlet:   { forage: 1, care: 3, farm: 2, craft: 2, haul: 2, fight: 1 },
  fluffwing: { forage: 2, care: 3, farm: 1, craft: 1, haul: 3, fight: 2 },
  glowmoth:  { forage: 1, care: 2, farm: 3, craft: 3, haul: 1, fight: 1 },
  pebblet:   { forage: 2, care: 1, farm: 3, craft: 2, haul: 3, fight: 3 },
  zapling:   { forage: 4, care: 1, farm: 1, craft: 2, haul: 2, fight: 2 },
  snowpuff:  { forage: 1, care: 3, farm: 2, craft: 3, haul: 1, fight: 3 },
};
const PERSONALITY_SKILLS = {
  playful: { care: 1 }, greedy: { forage: 1, haul: 1 }, shy: { farm: 1, craft: 1 }, bold: { forage: 1, haul: 1, fight: 1 }, sleepy: {}, grumpy: { care: -1, craft: 1, fight: 1 },
};
export const PERSONALITY_WORK = {        // how personality changes needs
  greedy: { hunger: 1.3 }, sleepy: { energy: 1.25 }, grumpy: { happy: 1.3 },
};

export const plotsPerFarmhand = (c) => Math.round((c.skills?.farm || 1) * (1 + talentBoost(c, "farm")));   // 1 plot per Farm level (+ Mossling talent)

// Personality chemistry: pairs that click grow closer faster, clashing pairs slower (friends.js).
const CLICK = [["shy", "bold"], ["playful", "sleepy"], ["greedy", "playful"], ["sleepy", "shy"]];
const CLASH = [["grumpy", "playful"], ["grumpy", "grumpy"], ["bold", "bold"], ["greedy", "greedy"]];
export function chemistry(a, b) {
  if (!a || !b) return 0;
  const pa = a.traits.personality, pb = b.traits.personality;
  const has = (list) => list.some(([x, y]) => (x === pa && y === pb) || (x === pb && y === pa));
  return has(CLICK) ? 1 : has(CLASH) ? -1 : 0;
}

// ── Items ─────────────────────────────────────────────────────────────────────
// group: food (creatures eat it), goods (creatures make it), made (workshops make it).
// price = what it sells for (fixed; buying costs double).
export const ITEMS = {
  berry:   { name: "Berries",     group: "food",  price: 1,  color: "#5b6ff0" },
  carrot:  { name: "Carrots",     group: "food",  price: 2,  color: "#f08a24" },
  moss:    { name: "Moss",        group: "goods", price: 2,  color: "#6fbf4a", from: "mossling" },
  ember:   { name: "Embers",      group: "goods", price: 3,  color: "#ff7a2e", from: "emberpup" },
  bubble:  { name: "Bubbles",     group: "goods", price: 3,  color: "#7fd4ff", from: "puddlet" },
  fluff:   { name: "Fluff",       group: "goods", price: 3,  color: "#ffc4e6", from: "fluffwing" },
  glow:    { name: "Glow dust",   group: "goods", price: 4,  color: "#ffe36b", from: "glowmoth" },
  pebble:  { name: "Pebbles",     group: "goods", price: 2,  color: "#a89a8a", from: "pebblet" },
  spark:   { name: "Sparks",      group: "goods", price: 4,  color: "#c49bff", from: "zapling" },
  snow:    { name: "Snowflakes",  group: "goods", price: 6,  color: "#bfefff", from: "snowpuff" },
  crystal: { name: "Wild crystals", group: "goods", price: 18, color: "#7ff0e0", wild: true },    // only found in the Wilds
  jam:     { name: "Berry jam",   group: "made",  price: 7,  color: "#8a4be0" },
  juice:   { name: "Carrot juice", group: "made", price: 12, color: "#ff9a3c" },
  brick:   { name: "Bricks",      group: "made",  price: 20, color: "#c4573a" },
  blanket: { name: "Blankets",    group: "made",  price: 22, color: "#ff9ad0" },
  cake:    { name: "Carrot cake", group: "made",  price: 24, color: "#f0b060" },
  lantern: { name: "Lanterns",    group: "made",  price: 40, color: "#ffd65a" },
};
export const ITEM_KEYS = Object.keys(ITEMS);
export const ITEM_GROUPS = [["food", "Food"], ["goods", "Creature goods"], ["made", "Made in workshops"]];
export const STORE_ITEMS = ["berry", "carrot"];          // what goes in the trough
export const PRODUCT_OF = Object.fromEntries(Object.entries(ITEMS).filter(([, it]) => it.from).map(([k, it]) => [it.from, k]));
export const PRICES = Object.fromEntries(ITEM_KEYS.map(k => [k, ITEMS[k].price]));   // base prices
export const canBuy = (k) => ITEMS[k]?.group !== "made" && !ITEMS[k]?.wild;

// ── Workshops ─────────────────────────────────────────────────────────────────
export const WORKSHOPS = {
  kitchen: { name: "Jam Kitchen",      makes: "jam",     needs: { berry: 4 },                      secs: 5 * 60,  cost: 100 },
  juicer:  { name: "Juice Press",      makes: "juice",   needs: { carrot: 4 },                     secs: 6 * 60,  cost: 120 },
  kiln:    { name: "Kiln",             makes: "brick",   needs: { pebble: 2, ember: 1 },           secs: 10 * 60, cost: 250 },
  loom:    { name: "Loom",             makes: "blanket", needs: { fluff: 3, moss: 1 },             secs: 12 * 60, cost: 250 },
  bakery:  { name: "Bakery",           makes: "cake",    needs: { carrot: 3, jam: 1 },             secs: 10 * 60, cost: 350 },
  lantern: { name: "Lantern Workshop", makes: "lantern", needs: { glow: 2, spark: 1, bubble: 1 },  secs: 15 * 60, cost: 500 },
};
export const WS_MAX = 5;
export const wsSpeed = (lvl) => 1 + 0.3 * ((lvl || 1) - 1);
const WS_BRICKS = [0, 0, 0, 4, 10, 25];       // bricks needed to reach level n
export function nextWorkshop(w, key) {
  const ws = WORKSHOPS[key], lvl = w.workshops?.[key]?.level || 0;
  if (lvl >= WS_MAX) return null;
  const level = lvl + 1;
  return { level, cost: lvl ? Math.round(ws.cost * Math.pow(2.4, lvl)) : ws.cost, goods: WS_BRICKS[level] ? { brick: WS_BRICKS[level] } : null };
}

// ── Buildings ─────────────────────────────────────────────────────────────────
export const BUILDINGS = {
  trough:    { name: "Feeding Trough", desc: "Creatures eat from it on their own.", max: 5,
               caps: [12, 30, 75, 180, 450], cost: (lvl) => Math.round(30 * Math.pow(2.6, lvl)),
               goods: { 4: { brick: 5 }, 5: { brick: 15 } } },
  shed:      { name: "Storage Shed", desc: "How much food and creature goods you can keep (of each).", max: 6,
               caps: [40, 100, 250, 600, 1500, 4000], cost: (lvl) => Math.round(40 * Math.pow(2.6, lvl)),
               goods: { 4: { brick: 6 }, 5: { brick: 20 }, 6: { brick: 50 } } },
  warehouse: { name: "Warehouse", desc: "How many workshop-made goods you can keep (of each).", max: 5,
               caps: [10, 25, 60, 150, 400], cost: (lvl) => Math.round(80 * Math.pow(2.6, lvl)),
               goods: { 3: { brick: 4 }, 4: { brick: 12 }, 5: { brick: 30 } } },
  beds:      { name: "Comfy Beds", desc: "Tired creatures recharge faster.", max: 3,
               cost: (lvl) => Math.round(80 * Math.pow(3, lvl)),
               goods: { 2: { blanket: 3 }, 3: { blanket: 8 } } },
  dummy:     { name: "Training Dummy", desc: "Defenders practice fighting here. Each level: more Defender spots and faster training.", max: 3,
               cost: (lvl) => [150, 600, 2000][lvl], goods: { 2: { brick: 4 }, 3: { brick: 12, blanket: 4 } } },
  stall:     { name: "Market Stall", desc: "Haulers sell your extra goods here: everything over the storage limit, then anything above your keep amounts.", max: 1,
               cost: () => 100 },
  station:   { name: "Crafting Station", desc: "Makers work here making their own goods twice as fast (more with Craft). Each level: more Maker spots.", max: 3,
               cost: (lvl) => [200, 600, 1500][lvl], goods: { 2: { brick: 4 }, 3: { brick: 10, blanket: 2 } } },
  sanctuary: { name: "Creature Sanctuary", desc: "A quiet meadow where creatures can retire. They free up their pen spot and leave your lists, but still live on the farm: they eat from the trough and make their goods at the normal rate (no job, no Groomers needed). Bring them back any time.", max: 1,
               cost: () => 400, goods: { 1: { blanket: 3, moss: 20 } } },
  nursery:   { name: "Nursery Garden", desc: "When you make an egg, pick which of the parents' types leads: the baby looks like it, makes its goods and fights like it.", max: 1,
               cost: () => 800, goods: { 1: { brick: 6, blanket: 4, glow: 15 } } },
  yard:      { name: "Sparring Yard", desc: "A ring above the hatcheries. Rival trainers drop by to fight your Yard team, and you can watch, or step in and fight them yourself. Farmers can fight each other here too.", max: 1,
               cost: () => 300 },
  hatmaker:  { name: "Hat Maker", desc: "Makes hats from goods. A hat helps whoever wears it (most on its own type). See the Hats tab.", max: 1,
               cost: () => HAT_MAKER_COST },
};

export const troughCap = (w) => BUILDINGS.trough.caps[(w.buildings?.trough || 1) - 1];
export const storageCap = (w) => BUILDINGS.shed.caps[(w.buildings?.shed || 1) - 1];
export const warehouseCap = (w) => BUILDINGS.warehouse.caps[(w.buildings?.warehouse || 1) - 1];
export const capFor = (w, k) => (ITEMS[k]?.group === "made" ? warehouseCap(w) : storageCap(w));
// Peaceful Night: after you defend the farm everyone works and makes goods faster for a while.
export const PEACE_SECS = 2 * 3600;
export const PEACE_BOOST = [1.25, 1.35, 1.45, 1.6];          // by how tough the defence was
export const peaceBoost = (w, tMs) => (w.peace && tMs < w.peace.until ? w.peace.boost : 1);
// The neighbours say thanks the first time you beat each level of Defend the Farm.
export const DEFEND_FIRST = [
  { pens: 1, coins: 150, text: "a free pen spot and 150 coins" },
  { pens: 2, plots: 1, text: "2 pen spots and a free plot of land" },
  { pens: 2, goods: { blanket: 6, brick: 12 }, text: "2 pen spots, 6 blankets and 12 bricks" },
  { pens: 3, goods: { lantern: 6 }, coins: 2000, text: "3 pen spots, 6 lanterns and 2000 coins" },
];
// Training Dummy: how many Defenders can train at once, and how fast (× normal XP).
export const DUMMY_SPOTS = [0, 3, 6, 10];
// Crafting Station: Makers make their own goods there, faster (see MAKER_SPEED).
export const STATION_SPOTS = [0, 3, 6, 10];
export const stationSpots = (w) => STATION_SPOTS[w.buildings?.station || 0];
export const makers = (w) => new Set(Object.values(w.creatures || {}).filter(c => c.job === "maker").sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, stationSpots(w)).map(c => c.id));
// How much faster a Maker makes its goods: 2× at Craft 1 … 4.7× at Craft 10.
export const makerSpeed = (c) => 2 * skillFactor(c.skills?.craft || 1);
export const DUMMY_SPEED = [0, 1.5, 2.25, 3];
export const dummySpots = (w) => DUMMY_SPOTS[w.buildings?.dummy || 0];
export const dummySpeed = (w) => DUMMY_SPEED[w.buildings?.dummy || 0];
// The Defenders that fit on the dummy (oldest first); the rest wait for a spot.
export const training = (w) => new Set(Object.values(w.creatures || {}).filter(c => c.job === "defender").sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, dummySpots(w)).map(c => c.id));
export const bedsBoost = (w) => 1 + 0.5 * (w.buildings?.beds || 0);
// Jobs with a limited number of spots (the Training Dummy, the Crafting Station).
// jobCap → spots (null = no limit) · jobCount → how many have that job now.
export const CAPPED_JOBS = { defender: { building: "Training Dummy", key: "dummy" }, maker: { building: "Crafting Station", key: "station" } };
export const jobCap = (w, job) => (job === "defender" ? dummySpots(w) : job === "maker" ? stationSpots(w) : null);
export const jobCount = (w, job) => Object.values(w.creatures || {}).filter(c => c.job === job).length;
// Anyone past the limit (old saves, or a building that got fewer spots) goes back
// to no job, newest first, so the list always matches the spots. MUTATES w.
function trimCappedJobs(w) {
  for (const job of Object.keys(CAPPED_JOBS)) {
    const cap = jobCap(w, job), list = Object.values(w.creatures).filter(c => c.job === job);
    if (cap == null || list.length <= cap) continue;
    const keep = job === "defender" ? training(w) : makers(w);
    for (const c of list) if (!keep.has(c.id)) {
      c.job = null; c.station = null; c.work = 0;
      w._news = [...(w._news || []), `${c.name} had no spot at the ${CAPPED_JOBS[job].building} (${cap} max), so it's free for another job.`];
    }
  }
}

// Next upgrade for a building: { level, cost, goods } or null when maxed.
export function nextUpgrade(w, key) {
  const b = BUILDINGS[key], lvl = w.buildings?.[key] || 0;
  if (lvl >= b.max) return null;
  return { level: lvl + 1, cost: b.cost(lvl), goods: b.goods?.[lvl + 1] || null };
}
export const hasGoods = (w, goods) => !goods || Object.entries(goods).every(([k, n]) => (w.food?.[k] || 0) >= n);

// ── Market ────────────────────────────────────────────────────────────────────
// Prices are fixed: every item always sells for its listed price, and buying
// (food and creature goods only) costs double. The only thing whose value
// changes is a creature, by its skills and whether it's golden (rehomePrice).
// (the Town's Market Hall adds 2% a level to what things sell for; buying isn't affected)
export const priceOf = (w, k) => (ITEMS[k]?.price || 0) * (1 + townBonus(w, "market"));
export const buyPriceOf = (w, k) => (ITEMS[k]?.price || 0) * 2;
export const fmtCoins = (n) => (n >= 10 || Number.isInteger(n) ? String(Math.floor(n)) : n.toFixed(1));
// Sell n of item k right now. Returns coins earned.
export function sellNow(w, k, n, factor = 1) {
  const coins = priceOf(w, k) * n * factor;
  w.coins += coins;
  return coins;
}

// ── Contracts ─────────────────────────────────────────────────────────────────
// What the farm could make right now: food, goods of species you own, and
// whatever your workshops make.
export function contractPool(w) {
  const owned = new Set(Object.values(w.creatures || {}).map(c => c.species));
  const pool = [...STORE_ITEMS];
  for (const [sp, k] of Object.entries(PRODUCT_OF)) if (owned.has(sp)) pool.push(k);
  for (const [key, ws] of Object.entries(WORKSHOPS)) if (w.workshops?.[key]?.level) pool.push(ws.makes);
  return pool;
}
export function makeContract(w, rng, tMs, id) {
  const pool = contractPool(w);
  const k = pool[Math.floor(rng() * pool.length) % pool.length];
  const g = ITEMS[k].group;
  const n = g === "food" ? 5 * (6 + Math.floor(rng() * 11)) : g === "goods" ? 6 + Math.floor(rng() * 15) : 2 + Math.floor(rng() * 7);
  return { id, item: k, n, got: 0, reward: Math.round(n * ITEMS[k].price * (1.8 + rng() * 0.8)), until: tMs + Math.round((8 + rng() * 16) * H) * 1000 };
}
// Hand over what we have toward a contract. Returns { given, done }.
export function giveToContract(w, ct, maxGive) {
  const need = ct.n - ct.got;
  const given = Math.max(0, Math.min(need, Math.floor(w.food[ct.item] || 0), maxGive));
  w.food[ct.item] = (w.food[ct.item] || 0) - given;
  ct.got += given;
  const done = ct.got >= ct.n;
  if (done) w.coins += ct.reward;
  return { given, done };
}

// ── Creatures ─────────────────────────────────────────────────────────────────
export function rollSkills(species, personality, rng, have = {}) {
  const base = SPECIES_SKILLS[species] || {};
  const mod = PERSONALITY_SKILLS[personality] || {};
  const out = { ...have };
  for (const s of SKILLS) if (out[s] == null) out[s] = Math.max(1, Math.min(10, (base[s] || 1) + (mod[s] || 0) + (rng() < 0.35 ? 1 : 0)));
  return out;
}

// Fill in ranch fields on a creature that doesn't have them yet (old saves, new arrivals).
export function ranchify(c, rng) {
  const needSkills = !c.skills || SKILLS.some(s => c.skills[s] == null);
  return {
    energy: 100, job: null, friends: {}, resting: false,
    ...c,
    xp: { forage: 0, care: 0, farm: 0, craft: 0, haul: 0, ...(c.xp || {}) },
    skills: needSkills ? rollSkills(c.species, c.traits.personality, rng, c.skills || {}) : c.skills,
  };
}

// What a creature is doing right now (for the UI and the map).
// Pen spots: only creatures with a spot (or following someone) eat from the
// trough, rest, work, get groomed and make goods. The rest wait in the meadow,
// still getting hungry and sad, until they get a spot or are fed by hand.
export const inMeadow = (c) => !c.housed && !c.follow && !c.away;
export const housedCount = (w) => Object.values(w.creatures || {}).filter(c => c.housed).length;
export const penSlots = (w) => w.penSlots || PEN_START;          // hutches in the pen (what you've built; sets the price of the next one)
// The Creature Hotel has its own 8 rooms. They work like pen spots, but they're
// not hutches in the pen, so they never push up the price of the next hutch.
export const HOTEL_ROOMS = 8;
export const hotelRooms = (w) => ((w.projects?.done || []).includes("hotel") ? HOTEL_ROOMS : 0);
export const homeSpots = (w) => penSlots(w) + hotelRooms(w);      // everywhere a creature can live
// Who's staying at the Hotel (just for where they hang out): the newest
// creatures once the pen's hutches are full.
export function hotelGuests(w) {
  const rooms = hotelRooms(w); if (!rooms) return new Set();
  const housed = Object.values(w.creatures || {}).filter(c => c.housed).sort((a, b) => (parseInt(String(a.id).replace(/\D/g, ""), 10) || 0) - (parseInt(String(b.id).replace(/\D/g, ""), 10) || 0));
  return new Set(housed.slice(penSlots(w), penSlots(w) + rooms).map(c => c.id));
}
// Price of pen spot number n.
//   Spots 5–24: coins only, ramping up (20, 27, 36 … 163 at 12 … 635 at 24).
//   Spot 25 on: a steady price (+12 coins a spot) plus bricks and blankets, so
//   the workshops pay for the pen instead of runs having to: spot 40 ≈ 830
//   coins + 3 bricks + 1 blanket, spot 56 ≈ 1020 + 6 bricks + 3 blankets.
//   (It used to keep climbing 12% a spot forever: spot 56 was 23,900 coins.)
export const PEN_EASY = 24;
const penRamp = (n) => (n <= 12 ? Math.round(20 * Math.pow(1.35, n - PEN_START - 1)) : Math.round(163 * Math.pow(1.12, n - 12)));
export function penPrice(n) {
  if (n <= PEN_EASY) return { coins: penRamp(n), goods: {} };
  const k = n - PEN_EASY;
  const goods = { brick: 1 + Math.floor(k / 6) };
  if (k >= 8) goods.blanket = 1 + Math.floor((k - 8) / 10);
  return { coins: penRamp(PEN_EASY) + 12 * k, goods };
}
export const penCost = (n) => penPrice(n).coins;
export const canBuyPen = (w) => { const p = penPrice(penSlots(w) + 1); return (w.coins || 0) >= p.coins && hasGoods(w, p.goods); };
export const penPriceText = (w) => { const p = penPrice(penSlots(w) + 1); return [`${p.coins} coins`, ...Object.entries(p.goods).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`)].join(" + "); };
// "Find a new home": coins for a creature (more for good skills; golden ones are worth a lot).
// Mixed creatures are worth more (+60% per extra type), and so are ones from rare eggs.
const RARITY_VALUE = { common: 1, uncommon: 1.2, rare: 1.6, epic: 2.4, legendary: 4 };
export function rehomePrice(c) {
  const skills = SKILLS.reduce((n, s) => n + (c.skills?.[s] || 1), 0);
  const types = typeCounts(c).length;
  return Math.round((12 + skills * 1.6) * (c.traits?.rare ? 6 : 1) * (1 + 0.6 * (types - 1)) * (RARITY_VALUE[c.rarity] || 1));
}
export function stateOf(c) {
  if (c.away) return "away";
  if (c.follow) return "following";
  if (!c.housed) return "meadow";
  if (c.hurt > 0) return "hurt";
  if (c.hunger < STOP_HUNGER) return "starving";
  if (c.happy < STOP_HAPPY) return "sad";
  if (c.resting) return "resting";
  if (c.nest) return "nesting";
  if (c.grow != null) return "baby";
  if (!c.job) return "idle";
  return "working";
}
export const STATE_TEXT = {
  away: "away from the farm", hurt: "hurt: resting up in the pen", following: "following someone", meadow: "waiting in the meadow (no pen spot)", starving: "too hungry to work", sad: "too sad to work",
  resting: "resting", idle: "no job", working: "working", nesting: "nesting (making an egg)", baby: "a baby, growing up",
};
export const makesGoods = (c) => !inMeadow(c) && !c.away && c.grow == null && c.hunger >= STOP_HUNGER && c.happy >= PRODUCE_HAPPY;

// Can this player give this creature jobs? (Your own, or ones that trust you.)
export const canManage = (c, by) => c.owner === String(by) || (c.bond?.[String(by)] || 0) >= 50;

// Hauler rules: keep[item] = how many to keep (the rest gets sold); missing = hands off.
export const DEFAULT_KEEP = { berry: 40, carrot: 40 };

// ── World fields ──────────────────────────────────────────────────────────────
export function ranchDefaults() {
  return {
    coins: 80,                                   // your first plots, plus a head start on the Market Stall
    penSlots: PEN_START,
    buildings: { trough: 1, shed: 1, warehouse: 1, beds: 0, stall: 0 }, trough: { berry: 0, carrot: 0 },
    workshops: {}, market: {}, keep: { ...DEFAULT_KEEP }, contracts: [], contractAt: 0, nextContract: 1,
    hatcheries: [{ id: "h1", egg: null }], eggs: [], dex: {},   // the first Hatchery comes free
    simAt: null, report: null,
  };
}

const add = (obj, k, n) => { obj[k] = (obj[k] || 0) + n; };

// Storage holds up to OVERFLOW × its limit. Anything over the limit is an
// overflow pile waiting for a Hauler to sell it at the stall; past OVERFLOW × the
// limit there's no room at all and it's lost (the Ranch warns long before that).
export const OVERFLOW = 2;
export const holdFor = (w, k) => capFor(w, k) * OVERFLOW;
export const overflowOf = (w, k) => Math.max(0, Math.floor((w.food?.[k] || 0) - capFor(w, k)));
export function store(w, kind, n, rep, src) {
  if (rep && src) { rep.src = rep.src || {}; const b = (rep.src[src] = rep.src[src] || {}); b[kind] = (b[kind] || 0) + n; }
  const room = holdFor(w, kind);
  const have = w.food[kind] || 0;
  const fits = Math.max(0, Math.min(n, room - have));
  w.food[kind] = have + fits;
  if (rep) { add(rep.gained, kind, fits); add(rep.produced, kind, n); }
  const extra = n - fits;
  if (extra > 0) { if (rep) add(rep.wasted, kind, extra); else w._lost = { ...(w._lost || {}), [kind]: ((w._lost || {})[kind] || 0) + extra }; }
}

// Workshops never use the last FOOD_RESERVE berries/carrots: creatures eat first.
export const FOOD_RESERVE = 10;
export const usable = (w, k) => Math.max(0, Math.floor(w.food?.[k] || 0) - (ITEMS[k]?.group === "food" ? FOOD_RESERVE : 0));
export const missingInputs = (w, needs) => Object.entries(needs).filter(([k, n]) => usable(w, k) < n);
const hasInputs = (w, needs) => missingInputs(w, needs).length === 0;
// Each workshop crafts from its own little store of materials, which Haulers keep
// filled from storage (up to STOCK_CRAFTS crafts' worth of each).
export const STOCK_CRAFTS = 3;
export const stockOf = (st) => st?.stock || {};
export const hasStock = (st, needs) => Object.entries(needs).every(([k, n]) => (stockOf(st)[k] || 0) >= n);
export const stockMissing = (st, needs) => Object.entries(needs).filter(([k, n]) => (stockOf(st)[k] || 0) < n).map(([k]) => k);

// Why a workshop is waiting, in a few words (null = it's fine):
//   { why: "off" | "crafter" | "storage" | "hauler", items: [names] }
//   storage: not enough of something in storage · hauler: storage has it, but nobody's carrying it over
export function workshopWait(w, key) {
  const st = w.workshops?.[key], ws = WORKSHOPS[key];
  if (!st?.level) return null;
  if (st.on === false) return { why: "off", items: [] };
  const crew = Object.values(w.creatures || {}).some(c => c.job === "crafter" && c.station === key);
  if (!crew) return { why: "crafter", items: [] };
  const missing = stockMissing(st, ws.needs);
  if (!missing.length) return null;
  const short = missing.filter(k => usable(w, k) < ws.needs[k] - (stockOf(st)[k] || 0));
  // food the workshop can't have: the last FOOD_RESERVE are kept for the creatures to eat
  const saved = short.filter(k => ITEMS[k]?.group === "food" && Math.floor(w.food?.[k] || 0) > 0);
  if (short.length) return { why: "storage", items: short.map(k => ITEMS[k].name.toLowerCase()), saved: saved.map(k => ITEMS[k].name.toLowerCase()) };
  return { why: "hauler", items: missing.map(k => ITEMS[k].name.toLowerCase()) };
}
export const waitText = (ww, name) => (!ww ? "" : ww.why === "off" ? "paused" : ww.why === "crafter" ? `Nobody works at the ${name}`
  : ww.why === "storage" ? `waiting for ${ww.items.join(" and ")} (${ww.saved?.length ? `the last ${FOOD_RESERVE} ${ww.saved.join(" and ")} are kept for your creatures to eat: grow or forage more` : "none in storage"})` : `waiting for a Hauler to bring ${ww.items.join(" and ")}`);

// What a Wilds trip can look for (wildsSim.addRoll): most loot is then these goods.
// A list can repeat an item to weight it (bricks need 2 pebbles for every ember).
export const LOOT_FOCUS = {
  any:     { name: "Anything",      goods: null },
  brick:   { name: "Brick stuff",   goods: ["pebble", "pebble", "ember"], makes: "brick" },
  blanket: { name: "Blanket stuff", goods: ["fluff", "fluff", "fluff", "moss"], makes: "blanket" },
  lantern: { name: "Lantern stuff", goods: ["glow", "glow", "spark", "bubble"], makes: "lantern" },
};
export const focusFor = (item) => Object.keys(LOOT_FOCUS).find(k => LOOT_FOCUS[k].goods?.includes(item)) || null;

// About how many of an item your creatures make in an hour right now (happy ones only).
export function goodsPerHour(w, item) {
  const atStation = makers(w);
  let n = 0;
  for (const c of Object.values(w.creatures || {})) {
    if (!PRODUCT_OF[c.species] || !makesGoods(c)) continue;
    const base = (3600 / PRODUCE_SECS) * (c.happy / 100) * (c.traits?.rare ? 2 : 1) * (1 + hatBonus(c, "goods"))
      * (c.job === "maker" && atStation.has(c.id) ? makerSpeed(c) : 1);
    for (const { type, rate } of goodsRates(c)) if (PRODUCT_OF[type] === item) n += base * rate;
  }
  return n;
}

// A workshop out of creature goods: how fast they're coming, and what you can do about it.
// [{ item, text }] then tips; empty unless it's waiting on storage.
export function shortTips(w, key) {
  const ws = WORKSHOPS[key], st = w.workshops?.[key];
  const ww = workshopWait(w, key);
  if (!ww || ww.why !== "storage") return [];
  const short = Object.keys(ws.needs).filter(k => ITEMS[k].from && usable(w, k) < ws.needs[k] - (stockOf(st)[k] || 0));
  if (!short.length) return [];
  const lines = short.map(k => {
    const sp = SPECIES[ITEMS[k].from]?.name || ITEMS[k].from, name = ITEMS[k].name.toLowerCase(), rate = goodsPerHour(w, k);
    return rate >= 0.5
      ? `Your ${sp}s make about ${Math.round(rate)} ${name} an hour.`
      : `Nobody is making ${name} right now. You need a happy ${sp} (or a creature with ${sp} genes) in a pen spot.`;
  });
  const sp = SPECIES[ITEMS[short[0]].from]?.name;
  lines.push(w.buildings?.station
    ? `Tip: a ${sp} working as a Maker at the Crafting Station makes them at least twice as fast.`
    : `Tip: build the Crafting Station. A ${sp} working there as a Maker makes them at least twice as fast.`);
  const f = focusFor(short[0]);
  if (f) lines.push(`Need them now? Go on a Wilds trip and pick "${LOOT_FOCUS[f].name}" to find lots of them.`);
  return lines;
}

// Finish as many items as the workshop has progress + materials for.
export function finishCrafts(w, key, rep) {
  const st = w.workshops[key], ws = WORKSHOPS[key];
  while (st.progress >= 1) {
    if (!hasStock(st, ws.needs)) { st.progress = 1; st.stalled = true; return; }
    st.stock = { ...stockOf(st) };
    for (const [k, n] of Object.entries(ws.needs)) { st.stock[k] -= n; if (rep) add(rep.used, k, n); }
    st.progress -= 1;
    store(w, ws.makes, 1, rep, "craft");
    if (rep) add(rep.made, ws.makes, 1);
  }
  st.stalled = !hasStock(st, ws.needs);
}

// ── The simulation (one step of dt seconds at world time tMs) ─────────────────
// Mutates a copied world `w` (farmWorld clones before calling).
// rep: report counters (or null for live ticks).
// How fast a hurt creature heals (seconds of hurt gone per second): half speed out in the meadow,
// normal in the pen, faster in the pen with a Groomer on duty.
export function healRate(c, meadow, boost = 1) { return meadow ? 0.5 : boost; }
export function healBoostOf(w) {
  return 1 + 0.25 * Object.values(w.creatures || {}).reduce((m, c) => (c.job === "groomer" && stateOf(c) === "working" ? Math.max(m, c.skills?.care || 1) : m), 0);
}
// ── The Creature Sanctuary ──────────────────────────────────────────────────
// Retired creatures (w.sanctuary) don't take a pen spot or work, but they still
// eat from the trough and make their goods at the normal rate. They're calm out
// there: happiness drifts to 80 while they're fed (no Groomers needed) and sinks
// when they go hungry, and a hungry creature stops making goods.
export const SANCTUARY_HAPPY = 80;
function stepSanctuary(w, dt, calm, rep) {
  const rest = w.sanctuary && Object.values(w.sanctuary);
  if (!rest?.length) return;
  const garden = projectDone(w, "garden");
  for (const c of rest) {
    c.hunger = Math.max(0, (c.hunger ?? 80) - HUNGER_DRAIN * dt);
    const target = c.hunger < 25 ? 15 : SANCTUARY_HAPPY;
    c.happy = (c.happy ?? 70) + (target - (c.happy ?? 70)) * Math.min(1, dt / 1800);
    if (c.hunger < EAT_BELOW) {
      const loved = SPECIES[c.species]?.food;
      const k = (w.trough[loved] || 0) >= 1 ? loved : STORE_ITEMS.find(x => (w.trough[x] || 0) >= 1);
      if (k) { w.trough[k] -= 1; c.hunger = Math.min(100, c.hunger + (k === loved ? LOVED_MEAL : MEAL)); if (rep) rep.meals += 1; }
    }
    if (!PRODUCT_OF[c.species] || c.hunger < STOP_HUNGER || c.happy < PRODUCE_HAPPY) continue;
    const base = (dt / PRODUCE_SECS) * (c.happy / 100) * (c.traits?.rare ? 2 : 1) * calm * (garden ? 1.15 : 1);
    for (const { type, rate } of goodsRates(c)) {
      const item = PRODUCT_OF[type];
      if (!item) continue;
      if (type === c.species) {
        c.made = (c.made || 0) + base * rate;
        if (c.made >= 1) { const n = Math.floor(c.made); c.made -= n; store(w, item, n, rep, "goods"); }
      } else {
        c.madeX = { ...(c.madeX || {}) };
        c.madeX[type] = (c.madeX[type] || 0) + base * rate;
        if (c.madeX[type] >= 1) { const n = Math.floor(c.madeX[type]); c.madeX[type] -= n; store(w, item, n, rep, "goods"); }
      }
    }
  }
}

export function stepRanch(w, dt, tMs, rep) {
  trimCappedJobs(w);
  if (w.rules) applyRules(w);
  const calm = peaceBoost(w, tMs);                          // a Peaceful Night after defending the farm
  const list = Object.values(w.creatures);
  const byId = w.creatures;
  const tcap = troughCap(w);
  // Nothing sits above OVERFLOW × the limit (hand harvests, old saves): past that it's lost.
  for (const k of ITEM_KEYS) {
    const extra = Math.floor((w.food[k] || 0) - holdFor(w, k));
    if (extra <= 0) continue;
    w.food[k] -= extra;
    if (rep) add(rep.wasted, k, extra);
  }
  stepSanctuary(w, dt, calm, rep);
  const crafting = {};                                    // workshop → total crafting speed this step
  const crewed = {};                                      // workshops with a Crafter on shift this step

  const onDummy = training(w);
  const atStation = makers(w);
  const crown = crownOnFarm(w);
  const well = projectDone(w, "well"), garden = projectDone(w, "garden");
  const library = 1 + townBonus(w, "library"), fountain = 1 - townBonus(w, "fountain"), headStart = cropHeadStart(w);   // the Town
  // Snowpuffs (and Fluffy Earmuffs) keep the pen cozy: everyone housed gets a little happier
  const cozy = Math.min(0.8, list.reduce((n, c) => (c.housed && !c.away ? n + talentBoost(c, "happy") + (hatOf(c) === "earmuffs" ? 0.3 : 0) : n), 0));
  // who's working which job right now (friends on the same job work faster, and grow closer)
  const workingBy = {};
  for (const c of list) if (!c.away && stateOf(c) === "working" && c.job) (workingBy[c.job] = workingBy[c.job] || []).push(c.id);
  // Groomers on duty also patch up hurt creatures: the best one's Care speeds healing.
  const healBoost = 1 + 0.25 * list.reduce((m, c) => (c.job === "groomer" && stateOf(c) === "working" ? Math.max(m, c.skills?.care || 1) : m), 0);
  for (const c of list) {
    if (c.away) continue;                                  // out in the Wilds: frozen until they're back
    const pw = PERSONALITY_WORK[c.traits.personality] || {};
    const st = stateOf(c);
    const working = st === "working";
    const meadow = st === "meadow";
    const speed = working ? (1 + friendBonus(c, workingBy[c.job] || [])) * (1 + hatJob(c, c.job)) : 1;   // a friend on the same job, a hat that helps: faster
    const bf = bestFriendOf(c), bfHome = bf && byId[bf] && !byId[bf].away;

    // ── needs
    c.hunger = Math.max(0, c.hunger - HUNGER_DRAIN * dt * (pw.hunger || 1));
    if (working) c.energy = Math.max(0, c.energy - ENERGY_WORK * dt * (pw.energy || 1));
    else c.energy = Math.min(100, c.energy + ENERGY_REST * dt * bedsBoost(w) * (st === "resting" || st === "hurt" ? 1 : 0.5));
    if (c.hurt > 0) { c.hurt = Math.max(0, c.hurt - dt * healRate(c, meadow, healBoost)); if (!c.hurt) { delete c.hurt; w._news = rep ? w._news : [...(w._news || []), `${c.name} is all better.`]; } }
    if (c.resting && c.energy >= (c.restTo ?? RESTED)) { c.resting = false; delete c.restTo; }
    if (!c.resting && c.energy < TIRED + restJitter(c.id) / 2 && c.job) { c.resting = true; c.restN = (c.restN || 0) + 1; c.restTo = RESTED + restJitter(`${c.id}:${c.restN}`) * 1.5; }

    let dh = -HAPPY_DECAY * (pw.happy || 1) * (hasPerk(w, c.owner, "kindheart") ? 0.8 : 1) * (well ? 0.9 : 1) * fountain;   // Kind Heart perk, the Old Well, the Town's Fountain
    if (c.hunger < 25) dh -= HAPPY_STARVING * (pw.happy || 1);
    else if (c.hunger > 60 && c.energy > 30) dh += HAPPY_CONTENT;
    if (bfHome) dh += HAPPY_CONTENT * 0.6;                                  // their Best friend is home
    if (crown && !meadow) dh += HAPPY_CONTENT * 0.3;                        // the Golden Crown is on the farm
    if (cozy && !meadow) dh += HAPPY_CONTENT * 0.4 * cozy;                   // Snowpuffs make the pen cozy
    c.happy = Math.max(0, Math.min(100, c.happy + dh * dt));
    if (hatOf(c) === "crown") c.happy = 100;                                 // wearing the Crown: always happy

    // ── babies grow up (faster when they're fed and happy)
    if (c.grow != null && !meadow) {
      c.grow += (dt * growRate(c)) / GROW_SECS;
      if (c.grow >= 1) {
        c.grow = null;
        if (rep) rep.grownUp = [...(rep.grownUp || []), c.name];
        else w._news = [...(w._news || []), `${c.name} is all grown up and ready to work!`];
      }
    }

    // ── eating on their own
    if (c.hunger < EAT_BELOW && !meadow) {                 // followers eat too; meadow creatures can't reach the trough
      const loved = SPECIES[c.species].food;
      const pickFrom = (pool) => ((pool[loved] || 0) >= 1 ? loved : STORE_ITEMS.find(k => (pool[k] || 0) >= 1));
      const k = pickFrom(w.trough);
      if (k) {
        w.trough[k] -= 1;
        const yum = k === loved;
        c.hunger = Math.min(100, c.hunger + (yum ? LOVED_MEAL : MEAL));
        if (yum) c.happy = Math.min(100, c.happy + 6);
        if (rep) rep.meals += 1;
      }
    }

    // ── making its species' goods (happy creatures only; golden ones make double)
    //    Mixed creatures make the item of EVERY type they carry (main type at full
    //    speed, the rest at half); purebreds make theirs 50% faster. See goodsRates.
    if (PRODUCT_OF[c.species] && makesGoods(c)) {
      const base = (dt / PRODUCE_SECS) * (c.happy / 100) * (c.traits.rare ? 2 : 1) * calm * (1 + hatBonus(c, "goods")) * (garden ? 1.15 : 1)
        * (working && c.job === "maker" && atStation.has(c.id) ? makerSpeed(c) * (1 + talentBoost(c, "craft") * 0.5) : 1);   // at the Crafting Station
      for (const { type, rate } of goodsRates(c)) {
        const item = PRODUCT_OF[type];
        if (!item) continue;
        if (type === c.species) {
          c.made = (c.made || 0) + base * rate;
          if (c.made >= 1) { const n = Math.floor(c.made); c.made -= n; store(w, item, n, rep, "goods"); }
        } else {
          c.madeX = { ...(c.madeX || {}) };
          c.madeX[type] = (c.madeX[type] || 0) + base * rate;
          if (c.madeX[type] >= 1) { const n = Math.floor(c.madeX[type]); c.madeX[type] -= n; store(w, item, n, rep, "goods"); }
        }
      }
    }

    // ── working
    if (working) {
      const job = JOBS[c.job];
      const lvl = jobSkill(c, c.job);
      const f = skillFactor(lvl) * speed * (1 + talentBoost(c, job.skill)) * calm;   // type talents (eggs.js TALENTS)
      let learning = true;                                  // XP only while actually getting something done
      let xpMul = 1;
      c.work = (c.work || 0);
      if (c.job === "forager") {
        c.work += FORAGE_RATE * f * dt;
        while (c.work >= 1) { c.work -= 1; store(w, (c.forageFlip = !c.forageFlip) ? "berry" : "carrot", 1, rep, "forage"); }
      } else if (c.job === "feeder") {
        c.work += FEED_RATE * f * dt;
        while (c.work >= 1) {
          const inTrough = (w.trough.berry || 0) + (w.trough.carrot || 0);
          const k = STORE_ITEMS.slice().sort((a, b) => (w.trough[a] || 0) - (w.trough[b] || 0)).find(x => (w.food[x] || 0) >= 1);
          if (inTrough >= tcap || !k) { c.work = Math.min(c.work, 1); break; }
          c.work -= 1; w.food[k] -= 1; w.trough[k] = (w.trough[k] || 0) + 1;
          if (rep) add(rep.toTrough, k, 1);
        }
      } else if (c.job === "groomer") {
        const n = 1 + Math.floor(lvl / 3);
        const sad = list.filter(o => o.id !== c.id && o.happy < 95 && !inMeadow(o) && !o.away).sort((a, b) => a.happy - b.happy).slice(0, n);
        for (const o of sad) o.happy = Math.min(100, o.happy + GROOM_RATE * f * dt);
      } else if (c.job === "crafter") {
        const ws = c.station && w.workshops[c.station];
        if (ws?.level) crewed[c.station] = true;
        if (ws?.level && ws.on !== false && hasStock(ws, WORKSHOPS[c.station].needs)) crafting[c.station] = (crafting[c.station] || 0) + f;
        else learning = false;
      } else if (c.job === "maker") {
        if (!atStation.has(c.id) || !PRODUCT_OF[c.species] || !makesGoods(c)) learning = false;    // no spot at the station: nothing to practise
      } else if (c.job === "carer") {
        const h = (w.hatcheries || []).find(x => x.id === c.station);
        if (!h?.egg || h.egg.stage !== "hatching") learning = false;
      } else if (c.job === "defender") {
        if (!onDummy.has(c.id)) learning = false;           // no dummy, or no free spot on it
        else xpMul = dummySpeed(w) * (1 + talentBoost(c, "fight"));
      } else if (c.job === "hauler") {
        c.work += HAUL_RATE * f * dt;
        const carried = haul(w, Math.floor(c.work), tMs, rep, hasPerk(w, c.owner, "haggler") ? 1.1 : 1);   // Good Haggler works for your Haulers too
        c.work = carried < Math.floor(c.work) ? Math.min(c.work - carried, 1) : c.work - carried;
        if (!carried) learning = false;
      }
      // XP → skill levels
      if (learning) for (const s of jobSkills(c.job)) {        // (a Feeder practises Haul and Care)
        c.xp = { ...(c.xp || {}) };
        c.xp[s] = (c.xp[s] || 0) + dt * xpMul * (hasPerk(w, c.owner, "coach") ? 1.15 : 1) * library;   // Coach perk, the Town's Library
        if ((c.skills[s] || 1) < 10 && c.xp[s] >= xpForNext(c.skills[s] || 1)) {
          c.xp[s] -= xpForNext(c.skills[s] || 1);
          c.skills = { ...c.skills, [s]: (c.skills[s] || 1) + 1 };
          if (rep) rep.levelUps.push(`${c.name}: ${SKILL_NAMES[s]} ${c.skills[s]}`);
          else w._levelUps = [...(w._levelUps || []), `${c.name}'s ${SKILL_NAMES[s]} went up to ${c.skills[s]}!`];
        }
      }
    }
  }

  stepHatcheries(w, dt, tMs, rep);

  // ── workshops: crafters push progress along; finished items need their inputs
  for (const [key, st] of Object.entries(w.workshops)) {
    if (!st.level) continue;
    const sp = crafting[key] || 0;
    if (sp > 0) st.progress = (st.progress || 0) + (dt * sp * wsSpeed(st.level)) / WORKSHOPS[key].secs;
    if (rep && crewed[key] && st.on !== false) { if (sp > 0) add(rep.busy, key, dt); else add(rep.waiting, key, dt); }
    finishCrafts(w, key, rep);
  }

  // ── farmhands tend the field: each looks after 1 plot per Farm level.
  //    When a plot is empty or just harvested they plant their chosen crop
  //    (c.plant: "berry", "carrot", or auto = whichever food you have less of).
  const hands = list.filter(c => c.job === "farmhand" && stateOf(c) === "working");
  if (rep) {                                                // the Forecast: are there enough Farmhands for the field?
    const foodPlots = (w.plots || []).filter(p => !p || CROPS[p.kind]?.type === "food").length;
    // every Farmhand counts, resting or not: this is "do I have enough Farmhands?"
    const all = list.filter(c => c.job === "farmhand" && !c.away).reduce((n, c) => n + plotsPerFarmhand(c), 0);
    rep.fieldSecs = (rep.fieldSecs || 0) + dt;
    rep.untendedShort = (rep.untendedShort || 0) + Math.max(0, foodPlots - all) * dt;
    rep.foodPlots = foodPlots; rep.handRoom = Math.max(0, all - foodPlots);
  }
  if (hands.length) {
    const plots = w.plots;
    let i = 0;
    for (const h of hands) {
      let slots = plotsPerFarmhand(h);
      while (slots > 0 && i < plots.length) {
        const crop = plots[i];
        if (crop && CROPS[crop.kind].type !== "food") { i++; continue; }   // they leave lure crops alone
        slots--;
        // the owner's perks work for their Farmhands too (farmer.js)
        const sow = () => { const kind = plantChoice(w, h); return { kind, at: tMs - CROPS[kind].grow * ((hasPerk(w, h.owner, "greenthumb") ? 0.2 : 0) + headStart), by: null }; };   // Green Thumb perk, the Town's Clock Tower
        if (!crop) plots[i] = sow();
        else if (tMs - crop.at >= CROPS[crop.kind].grow) {
          store(w, crop.kind, CROPS[crop.kind].yield + (hasPerk(w, h.owner, "bigpockets") ? 1 : 0), rep, "farm");
          if (rep) rep.harvests += 1;
          plots[i] = sow();
        }
        i++;
      }
    }
  }
  // creatures on the same job grow closer (friends.js)
  if (w.bonds) for (const ids of Object.values(workingBy)) if (ids.length > 1) together(w, ids, dt, rep ? null : (s) => { w._news = [...(w._news || []), s]; });
}

// What a farmhand plants next. Auto picks whichever food you have less of,
// counting what's in storage plus what's already growing in the field (so a
// full shed still gets a mix instead of all one crop).
export const PLANT_CHOICES = ["auto", "berry", "carrot"];
export function plantChoice(w, c) {
  if (c.plant === "berry" || c.plant === "carrot") return c.plant;
  const have = { berry: w.food.berry || 0, carrot: w.food.carrot || 0 };
  for (const p of w.plots || []) if (p && have[p.kind] != null) have[p.kind] += CROPS[p.kind].yield;
  return have.berry <= have.carrot ? "berry" : "carrot";
}

// A Hauler carries up to n items to the stall, only ever from the extra above
// each keep amount: contracts first, then selling, best value first.
// Returns how many it carried.
// ── How much carrying the farm needs (for the Jobs board) ─────────────────────
// Rough per-hour numbers. Hauling: what your Haulers can carry, what the busy
// workshops eat, and what's piled up over the storage limit right now.
// Feeding: what your Feeders can move to the trough vs what everyone eats.
export function haulNeeds(w) {
  const cs = Object.values(w.creatures || {});
  const haulers = cs.filter(c => c.job === "hauler");
  const canCarry = haulers.reduce((n, c) => n + HAUL_RATE * 3600 * skillFactor(c.skills?.haul || 1) * (1 + talentBoost(c, "haul")), 0);
  let workshops = 0;
  for (const [key, st] of Object.entries(w.workshops || {})) {
    if (!st?.level || st.on === false) continue;
    const crew = cs.filter(c => c.job === "crafter" && c.station === key);
    if (!crew.length) continue;
    const speed = crew.reduce((n, c) => n + skillFactor(c.skills?.craft || 1), 0) * wsSpeed(st.level);
    workshops += (3600 * speed / WORKSHOPS[key].secs) * Object.values(WORKSHOPS[key].needs).reduce((a, b) => a + b, 0);
  }
  const overflow = ITEM_KEYS.reduce((n, k) => n + overflowOf(w, k), 0);
  const losing = ITEM_KEYS.filter(k => (w.food?.[k] || 0) >= holdFor(w, k) - 0.5);
  return { haulers: haulers.length, canCarry: Math.round(canCarry), workshops: Math.round(workshops), overflow, losing, stall: !!w.buildings?.stall };
}
// Groomers: how many creatures are sad, and how many the Groomers can cheer up at once.
export function groomNeeds(w) {
  const cs = Object.values(w.creatures || {}).filter(c => !c.away && !inMeadow(c));
  const groomers = cs.filter(c => c.job === "groomer");
  const atOnce = groomers.reduce((n, c) => n + 1 + Math.floor((c.skills?.care || 1) / 3), 0);
  const others = cs.filter(c => c.job !== "groomer");
  return {
    creatures: cs.length, groomers: groomers.length, atOnce,
    avg: Math.round(cs.reduce((n, c) => n + (c.happy || 0), 0) / Math.max(1, cs.length)),
    unhappy: others.filter(c => c.happy < PRODUCE_HAPPY).length, sad: others.filter(c => c.happy < STOP_HAPPY).length,
  };
}
export function feedNeeds(w) {
  const cs = Object.values(w.creatures || {});
  const feeders = cs.filter(c => c.job === "feeder");
  const canMove = feeders.reduce((n, c) => n + FEED_RATE * 3600 * skillFactor(jobSkill(c, "feeder")), 0);
  const eaters = cs.filter(c => c.housed && !c.away).length;
  const eat = eaters * (HUNGER_DRAIN * 3600) / MEAL;
  return { feeders: feeders.length, canMove: Math.round(canMove), eat: Math.round(eat), eaters };
}

// One Hauler's carrying this step: n items. In order:
//   1. materials from storage to the workshops (each kept up to STOCK_CRAFTS crafts' worth)
//   2. with the Market Stall: contracts, then anything over the storage limit (the
//      overflow pile), then anything above your keep amounts, best price first
// Returns how many items it carried.
function haul(w, n, tMs, rep, factor = 1) {
  let carried = 0;
  // 1. workshops (only ones that are switched on and have someone crafting there)
  const crewed = new Set(Object.values(w.creatures || {}).filter(c => c.job === "crafter" && c.station).map(c => c.station));
  for (const [key, st] of Object.entries(w.workshops || {})) {
    if (carried >= n) break;
    if (!st?.level || st.on === false || !crewed.has(key)) continue;
    const ws = WORKSHOPS[key];
    for (const [k, per] of Object.entries(ws.needs)) {
      const want = per * STOCK_CRAFTS - (stockOf(st)[k] || 0);
      const take = Math.min(n - carried, Math.max(0, want), usable(w, k));
      if (take <= 0) continue;
      w.food[k] -= take;
      st.stock = { ...stockOf(st), [k]: (stockOf(st)[k] || 0) + take };
      carried += take;
      if (rep) add(rep.supplied = rep.supplied || {}, k, take);
    }
  }
  if (!w.buildings?.stall) return carried;
  // 2. the stall: contracts, overflow, then above your keep amounts
  const spare = (k) => {
    const have = Math.floor(w.food[k] || 0), over = overflowOf(w, k);
    const keep = w.keep?.[k];
    return Math.max(over, keep != null ? have - keep : 0);
  };
  while (carried < n) {
    const ct = w.contracts.find(c => c.got < c.n && c.until > tMs && w.keep?.[c.item] != null && spare(c.item) >= 1);
    if (ct) {
      const { given, done } = giveToContract(w, ct, Math.min(n - carried, spare(ct.item)));
      carried += given;
      if (rep) add(rep.delivered, ct.item, given);
      if (done) {
        if (rep) { rep.contracts += 1; rep.contractCoins += ct.reward; }
        else w._contractsDone = [...(w._contractsDone || []), ct];
      }
      continue;
    }
    // the overflow first (it's at risk), then the best price
    let best = null, bestV = -1;
    for (const k of ITEM_KEYS) { const sp = spare(k); if (sp < 1) continue; const v = (overflowOf(w, k) > 0 ? 1e6 : 0) + priceOf(w, k); if (v > bestV) { bestV = v; best = k; } }
    if (!best) break;
    const take = Math.min(n - carried, spare(best));
    w.food[best] -= take;
    const coins = sellNow(w, best, take, factor);
    if (rep) { rep.hauled += coins; add(rep.sold, best, take); }
    carried += take;
  }
  if (w.contracts.some(c => c.got >= c.n)) w.contracts = w.contracts.filter(c => c.got < c.n);
  return carried;
}

// Run the farm forward by `secs` seconds ending at world time `endMs`, in chunks.
// Returns the report (or null for short live ticks).
// ── Ranch Rules ───────────────────────────────────────────────────────────────
// Each player can switch these on for THEIR creatures (w.rules[userId]):
//   autoHouse  creatures waiting in the meadow move into free pen spots (babies first)
//   autoJob    grown-ups with no job get one: whatever the farm needs most
//              (Feeder if the trough runs low, Groomer if spirits are low, Farmhand
//              for untended plots, a Crafter for a workshop nobody runs, a Hauler
//              once there's a stall), otherwise Forager. Best skill gets picked.
export function applyRules(w) {
  const rules = w.rules || {};
  const on = (c, r) => !!rules[c.owner]?.[r];
  const cs = Object.values(w.creatures);
  // pen spots
  const saved = (w.hatcheries || []).filter(h => h.egg).length;          // spots kept for babies on the way
  let free = homeSpots(w) - housedCount(w) - saved;
  if (free > 0) {
    const waiting = cs.filter(c => !c.housed && !c.away && on(c, "autoHouse"))
      .sort((a, b) => (b.grow != null) - (a.grow != null) || a.hunger - b.hunger);
    for (const c of waiting) { if (free <= 0) break; c.housed = true; free--; }
  }
  // jobs
  const idle = cs.filter(c => on(c, "autoJob") && stateOf(c) === "idle");
  if (!idle.length) return;
  const active = cs.filter(c => c.housed && !c.away);
  const has = (job, station) => active.some(c => c.job === job && (station == null || c.station === station));
  const take = (skill) => { idle.sort((a, b) => (b.skills?.[skill] || 1) - (a.skills?.[skill] || 1)); return idle.shift(); };
  const give = (c, job, station = null) => { c.job = job; c.station = station; c.work = 0; c.follow = null; };
  const inTrough = STORE_ITEMS.reduce((n, k) => n + (w.trough[k] || 0), 0);
  if (idle.length && inTrough < troughCap(w) * 0.3 && !has("feeder")) { idle.sort((a, b) => jobSkill(b, "feeder") - jobSkill(a, "feeder")); give(idle.shift(), "feeder"); }
  const avgHappy = active.length ? active.reduce((n, c) => n + c.happy, 0) / active.length : 100;
  if (idle.length && avgHappy < 60 && !has("groomer")) give(take("care"), "groomer");
  const foodPlots = (w.plots || []).filter(p => !p || CROPS[p.kind]?.type === "food").length;
  let covered = active.filter(c => c.job === "farmhand").reduce((n, c) => n + plotsPerFarmhand(c), 0);
  while (idle.length && covered < foodPlots) { const c = take("farm"); give(c, "farmhand"); covered += plotsPerFarmhand(c); }
  for (const [key, st] of Object.entries(w.workshops || {})) {
    if (!idle.length) break;
    if (st?.level && st.on !== false && !has("crafter", key)) give(take("craft"), "crafter", key);
  }
  // Haulers: one as soon as there's a workshop or the stall, another whenever a workshop's waiting on one or storage overflows
  const needHaul = Object.keys(w.workshops || {}).some(k => workshopWait(w, k)?.why === "hauler") || ITEM_KEYS.some(k => overflowOf(w, k) > capFor(w, k) * 0.5);
  if (idle.length && (w.buildings.stall || Object.values(w.workshops || {}).some(st => st?.level)) && (!has("hauler") || needHaul)) give(take("haul"), "hauler");
  while (idle.length) give(take("forage"), "forager");
}

// ── Hatcheries ────────────────────────────────────────────────────────────────
// laying:   both parents nest (no work) until the egg is laid, then the parent
//           with the better Care becomes its Carer
// hatching: the Carer keeps it warm; Care speeds it up
// The baby was rolled when the egg was made, so hatching has no randomness.
export function stepHatcheries(w, dt, tMs, rep) {
  for (const h of w.hatcheries || []) {     // startEgg changes h in place, so this loop stays valid
    const e = h.egg;
    if (!e) continue;
    if (e.stage === "laying") {
      const A = w.creatures[e.a], B = w.creatures[e.b];
      if (!A || !B) { if (A) { A.nest = null; A.nestSide = null; } if (B) { B.nest = null; B.nestSide = null; } h.egg = null; continue; }
      if (stateOf(A) !== "nesting" || stateOf(B) !== "nesting") continue;   // paused while either is hungry, sad or tired
      e.progress = (e.progress || 0) + dt / RARITY_INFO[e.rarity].lay;
      if (e.progress < 1) continue;
      A.nest = null; B.nest = null; A.nestSide = null; B.nestSide = null;
      const carer = (A.skills?.care || 1) >= (B.skills?.care || 1) ? A : B;
      carer.prevJob = carer.job && carer.job !== "carer" ? { job: carer.job, station: carer.station || null } : null;   // goes back to this after the hatch
      carer.job = "carer"; carer.station = h.id; carer.work = 0; carer.follow = null;
      e.stage = "hatching"; e.progress = 0;
      const rn = RARITY_INFO[e.rarity].name, art = /^[AEIOU]/.test(rn) ? "an" : "a";
      if (rep) rep.laid = (rep.laid || 0) + 1;
      else w._news = [...(w._news || []), `${A.name} and ${B.name} laid ${art} ${rn.toLowerCase()} egg! ${carer.name} is keeping it warm.`];
      continue;
    }
    // hatching
    const carers = Object.values(w.creatures).filter(c => c.job === "carer" && c.station === h.id && stateOf(c) === "working");
    if (!carers.length) continue;
    const care = Math.max(...carers.map(c => c.skills?.care || 1));
    e.progress = (e.progress || 0) + (dt * skillFactor(care) * (hatcherySpeed(h.level) + (w.perks?.hatch || 0))) / RARITY_INFO[e.rarity].hatch;
    if (e.progress < 1) continue;
    const b = e.baby, id = `c${w.nextId || 1}`;
    w.nextId = (w.nextId || 1) + 1;
    const look = lookFor(b.genes, b.species);
    const baby = {
      id, species: b.species, name: e.name || "Bean", genes: b.genes.slice(),
      traits: { ...b.traits, ...(look ? { look } : {}) },
      owner: e.by, bond: { [e.by]: 60 }, follow: null, born: tMs, petAt: 0,
      hunger: 70, happy: 85, energy: 100, job: null, friends: {}, resting: false,
      skills: settleSkills(b, care), xp: {}, grow: 0, parents: e.a ? [e.a, e.b] : null, rarity: e.rarity, wild: !!e.wild,
      housed: housedCount(w) < homeSpots(w),
    };
    w.creatures[id] = baby;
    w.dex = { ...(w.dex || {}), [comboKey(b.genes)]: ((w.dex || {})[comboKey(b.genes)] || 0) + 1 };
    h.egg = null;
    if (e.a) h.lastPair = { a: e.a, b: e.b, by: e.by };
    // the Carer's done: back to its old job (or no job, so Auto jobs can place it)
    for (const c of Object.values(w.creatures).filter(o => o.job === "carer" && o.station === h.id)) { const pj = c.prevJob; c.job = pj?.job || null; c.station = pj?.station || null; c.prevJob = null; c.work = 0; }
    // "repeat this pairing": the same two start the next egg straight away (if they can)
    if (h.repeat) {
      const A = w.creatures[h.repeat.a], B = w.creatures[h.repeat.b];
      const ok = startEgg(w, h, A, B, seededRng(`${h.id}:${w.nextId}`), h.repeat.by, true, h.repeat.lead || null);
      if (!ok && !rep) w._news = [...(w._news || []), `Hatchery ${String(h.id).replace(/\D/g, "")} couldn't start the next egg (parents busy, or not enough food or coins)`];
    }
    w._hatched = (w._hatched || 0) + 1;                      // farmWorld gives every farmer XP for it
    if (rep) rep.hatched = [...(rep.hatched || []), baby.name];
    else w._news = [...(w._news || []), `${baby.name} hatched! A ${b.traits.rare ? "golden " : ""}baby ${SPECIES[b.species].name}${baby.housed ? "" : " (no pen spot free, it's waiting in the meadow)"}.`];
  }
}

export function simulateRanch(w, secs, endMs, withReport) {
  if (!w.bonds) w.bonds = {};
  const rep = withReport ? newReport() : null;
  const CHUNK = secs > 60 ? 30 : secs;
  let left = secs, t = endMs - secs * 1000;
  while (left > 0.0001) {
    const dt = Math.min(CHUNK, left);
    t += dt * 1000;
    stepRanch(w, dt, t, rep);
    left -= dt;
  }
  return rep;
}

function newReport() {
  return {
    gained: {}, produced: {}, src: {}, wasted: {}, made: {}, used: {}, sold: {}, eaten: {}, toTrough: {}, delivered: {}, busy: {}, waiting: {},
    meals: 0, harvests: 0, autoSold: 0, hauled: 0, contracts: 0, contractCoins: 0, levelUps: [],
  };
}

// ── Forecast ──────────────────────────────────────────────────────────────────
// "If nothing changes, where will the farm be in N seconds?" Runs the real
// simulation on a copy of the world (it has no randomness, so it's a fair
// preview).
export function cloneRanch(w) {
  return {
    ...w,
    creatures: Object.fromEntries(Object.values(w.creatures || {}).map(c => [c.id, { ...c, skills: { ...c.skills }, xp: { ...(c.xp || {}) } }])),
    food: { ...w.food }, trough: { ...w.trough }, plots: (w.plots || []).slice(), buildings: { ...w.buildings },
    market: { ...(w.market || {}) }, keep: { ...(w.keep || {}) },
    workshops: Object.fromEntries(Object.entries(w.workshops || {}).map(([k, v]) => [k, { ...v }])),
    contracts: (w.contracts || []).map(c => ({ ...c })),
    hatcheries: (w.hatcheries || []).map(h => ({ ...h, egg: h.egg ? { ...h.egg } : null })),
    bonds: { ...(w.bonds || {}) },
    ...(w.sanctuary ? { sanctuary: Object.fromEntries(Object.values(w.sanctuary).map(c => [c.id, { ...c }])) } : {}),
    _levelUps: [], _contractsDone: [], _news: [],
  };
}
export function forecast(w, secs, nowMs) {
  const sim = cloneRanch(w);
  const coins0 = sim.coins || 0;
  const rep = simulateRanch(sim, secs, nowMs + secs * 1000, true);
  return { sim, rep, coins: (sim.coins || 0) - coins0 };
}

// How fast a creature does its job right now (for the creature cards).
export function jobRate(w, c) {
  if (!c.job) return null;
  const lvl = c.skills?.[JOBS[c.job].skill] || 1;
  const mates = Object.values(w.creatures || {}).filter(o => o.id !== c.id && o.job === c.job && !o.away && stateOf(o) === "working").map(o => o.id);
  const f = skillFactor(lvl) * (1 + friendBonus(c, mates)) * (1 + hatJob(c, c.job)) * (1 + talentBoost(c, JOBS[c.job].skill));
  if (c.job === "forager") return { every: 1 / (FORAGE_RATE * f), what: "brings back a berry or carrot", perHour: 3600 * FORAGE_RATE * f, coins: 3600 * FORAGE_RATE * f * 1.5 };   // half berries (1), half carrots (2)
  if (c.job === "feeder") return { every: 1 / (FEED_RATE * f), what: "moves 1 food from storage to the trough", perHour: 3600 * FEED_RATE * f };
  if (c.job === "groomer") return { text: `cheers up the ${1 + Math.floor(lvl / 3)} saddest creature${lvl >= 3 ? "s" : ""} at once, +${Math.round(GROOM_RATE * f * 3600)} happiness an hour each` };
  if (c.job === "hauler") return { every: 1 / (HAUL_RATE * f), what: "carries 1 item to the stall", perHour: 3600 * HAUL_RATE * f };
  if (c.job === "farmhand") {
    const r = farmhandShare(w, c);
    const parts = Object.entries(r.perHour).filter(([, n]) => n > 0).map(([k, n]) => `${Math.round(n)} ${ITEMS[k].name.toLowerCase()}`);
    const can = plotsPerFarmhand(c);
    return {
      text: `looks after ${r.plots} plot${r.plots === 1 ? "" : "s"}${parts.length ? `: about ${parts.join(" and ")} an hour (${Math.round(r.coins)} coins)` : ""}` +
        (r.plots < can ? `. It could handle ${can}, but ${r.plots ? "only " + r.plots + " are" : "none are"} left for it: buy more land` : ""),
    };
  }
  if (c.job === "maker") {
    if (!makers(w).has(c.id)) return { text: `is waiting for a spot at the Crafting Station (${stationSpots(w)} spots)` };
    const per = (PRODUCE_SECS / makerSpeed(c)) / (1.5);            // about, for a happy purebred
    return { text: `makes its goods ${makerSpeed(c).toFixed(1)}× as fast as usual at the Crafting Station (about 1 every ${Math.max(1, Math.round(per / 60))} min when happy)` };
  }
  if (c.job === "defender") {
    if (!w.buildings?.dummy) return { text: "needs a Training Dummy (Buildings tab)" };
    if (!training(w).has(c.id)) return { text: `waiting for a spot on the Training Dummy (it fits ${dummySpots(w)}; upgrade it for more)` };
    const lvl2 = c.skills?.fight || 1, mul = dummySpeed(w) * (1 + talentBoost(c, "fight"));
    if (lvl2 >= 10) return { text: "Fight 10: as good as it gets. Still comes along to Defend the Farm" };
    return { text: `trains at ${mul.toFixed(1)}× speed: Fight ${lvl2 + 1} in about ${Math.max(1, Math.round((xpForNext(lvl2) - (c.xp?.fight || 0)) / mul / 60))} min of practice` };
  }
  if (c.job === "crafter") return { text: `works at Craft ${lvl} (${Math.round(f * 100)}% speed${friendBonus(c, mates) ? ", friend bonus" : ""})` };
  return null;
}

// Add skill XP (seconds of "work") and level up. Returns the level-up lines.
export function addSkillXp(c, s, secs) {
  const ups = [];
  c.xp = { ...(c.xp || {}) };
  c.skills = { ...c.skills };
  c.xp[s] = (c.xp[s] || 0) + secs;
  while ((c.skills[s] || 1) < 10 && c.xp[s] >= xpForNext(c.skills[s] || 1)) {
    c.xp[s] -= xpForNext(c.skills[s] || 1);
    c.skills[s] = (c.skills[s] || 1) + 1;
    ups.push(`${c.name}'s ${SKILL_NAMES[s]} went up to ${c.skills[s]}!`);
  }
  return ups;
}

// Which plots a Farmhand covers (they share the field in order, like the
// simulation does) and what that's worth per hour.
export function farmhandShare(w, c) {
  const hands = Object.values(w.creatures || {}).filter(o => o.job === "farmhand" && (o.id === c.id || stateOf(o) === "working"));
  const perHour = {};
  let plots = 0, coins = 0, i = 0;
  const all = w.plots || [];
  for (const h of hands) {
    let slots = plotsPerFarmhand(h);
    while (slots > 0 && i < all.length) {
      const crop = all[i++];
      if (crop && CROPS[crop.kind]?.type !== "food") continue;          // lure crops are left alone
      slots--;
      if (h.id !== c.id) continue;
      // steady state: what it replants. Auto ends up roughly half and half.
      const mix = h.plant === "berry" || h.plant === "carrot" ? { [h.plant]: 1 } : { berry: 0.5, carrot: 0.5 };
      for (const [kind, share] of Object.entries(mix)) {
        const n = share * (CROPS[kind].yield || 0) * (3600000 / CROPS[kind].grow);
        perHour[kind] = (perHour[kind] || 0) + n;
        coins += n * (ITEMS[kind]?.price || 0);
      }
      plots++;
    }
    if (h.id === c.id) break;
  }
  return { plots, perHour, coins };
}