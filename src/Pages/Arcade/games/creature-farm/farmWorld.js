// src/Pages/Arcade/games/creature-farm/farmWorld.js
//
// The farm's saved world + every rule that changes it, in one PURE reducer
// (runs identically on both devices — see useArcadeWorld). No drawing here.
//
// Time (real time now — the Ranch keeps running):
//   • The host sends a "tick" once a second. The reducer works out how much
//     real time passed since the world's `simAt` and runs the farm forward.
//   • Coming back after a while: the first tick catches up (up to 24 hours,
//     see ranch.js) and leaves a "while you were away" report.
//   • Crops grow on real time (timestamps).
//   • Visitors only arrive while someone is actually playing.
//
// The Ranch (creatures as workers: needs, skills, jobs, friends, buildings,
// coins) lives in ranch.js.
//
// Randomness: actions carry `r` (a random number picked by whoever sent it),
// and the reducer seeds a tiny PRNG from it — so both devices roll the same dice.

import { currentProject, givenTo, haveFor, needName, projectReady, projectDone } from "./projects";
import { openSpecies } from "./species";
import { addXp, pickPerk, hasPerk, XP_FOR, GAMES, BEFRIEND_XP, PERK_EVERY, PERKS, expeditionXp } from "./farmer";
import { HATS, hatOf, hatsMade, planHatAll } from "./hats";
import { toggleFav } from "./favorites";
import { runMinutes, addRunLoot } from "./runLoot";
import { movePool } from "./wilds/wildsSim";
import { townBonus, cropHeadStart, townCost, townLevel, TOWN, lookChange, trainerCost, trainedToday, TRAINER_SECS, TRAIN_SKILLS, canTrainSkill, planTrainAll } from "./shop";
import { QUESTS, CHAPTERS as QCHAPTERS, questById, questState, countQuests, rewardText } from "./quests";
import { tickYard, settle as settleYard, yardOf, rivalFor, rivalName, whyNot as yardWhyNot, okForTeam, YARD_TEAM, CALL_SECS, SESSION_SECS, RIVALS, bestTeam } from "./yard/yard";
import { chapterOf, findBattle, replayScale, replayPay, hasChapter } from "./story/story";
import { SPECIES, CROPS, PERSONALITIES, NAMES } from "./species";
import {
  ranchDefaults, ranchify, jobSkills, SKILL_NAMES, simulateRanch, CATCHUP_MAX, JOBS, canManage, nextUpgrade, troughCap, STORE_ITEMS,
  ITEMS, SKILLS, WORKSHOPS, BUILDINGS, nextWorkshop, hasGoods, capFor, priceOf, buyPriceOf, canBuy, sellNow, finishCrafts,
  makeContract, giveToContract, CONTRACT_MAX, CONTRACT_GAP, HAND_CRAFT, fmtCoins, missingInputs,
  housedCount, penSlots, homeSpots, jobCap, jobCount, penCost, penPrice, penPriceText, rehomePrice, PEN_START, addSkillXp, store,
  PEACE_SECS, PEACE_BOOST, DEFEND_FIRST,
} from "./ranch";
import { collectStickers, claimable, STICKERS, stickerName } from "./stickers";
import { withTogether, partWays, forget, migrateBuddies, TEAM_SECS } from "./friends";
import { ZONES, FIGHTERS, FOODS, PACK_MAX, FIGHTS_PER_TICK, newExpedition, advanceExpedition, applyFight, endExpedition, settle, postcardLine } from "./expeditions/expeditionSim";
import { cleanSquads } from "./squads/squads";
import * as FR from "./squads/frontier";
const FRONTIER_TILE_COINS = 6;
import { LEVELS as SB_LEVELS } from "./squads/battleSim";
import { GAUNTLET_COINS, BONUS_COINS, FIGHT_XP_SECS, STORY_XP_SECS, MEDALS_FOR_WIN, gauntletEgg, MEDAL_SHOP } from "./gauntlet/gauntletSim";
import { wildEgg, hatcheryCost, HATCHERY_MAX, RARITY_INFO, RARITY, startEgg, hatcheryUpgrade, PET_GROW, WARM_TAP, roomForBaby, genesOf } from "./eggs";

// ── Map (world units; the canvas scales to fit) ──────────────────────────────
// The farm is laid out in neighbourhoods, left to right:
//   Home (house, crate, Hat Maker, stall, hotel)  ·  Nursery (hatcheries, under
//   the trees)  ·  the Field  ·  Workshop Lane (six workshops + the Crafting
//   Station along their own path). The Pen sits along the south, with the
//   Training Yard (dummy + Runs sign) between it and the Field, and a road
//   running east from the pen gate to Workshop Lane.
export const WORLD_W = 1240;
export const VIEW_W = 960;                        // walking zoom: how much farm fits across the screen (the camera follows you)
export const WORLD_H = 600;
export const MAP = {
  wildEdge: 74,                                   // trees above this line; visitors come from here
  house: { x: 70,  y: 120, w: 150, h: 110 },
  store: { x: 145, y: 300 },                      // the shared food crate
  field: { x: 680, y: 100, cols: 4, rows: 4, size: 58, gap: 12 },   // the first 16 plots
  east:  { x: 1270, y: 100, rows: 6 },            // plot 17 onward: new land, column by column to the east
  pen:   { x: 330, y: 410, w: 440, h: 170 },
  road:  { y: 374, h: 20 },                        // pen gate → Workshop Lane, just under the field
  lane:  { x: 1096, y: 140, w: 22 },               // Workshop Lane's path, north to south
  sign:  { x: 470, y: 340 },                      // run board signpost (go on runs like Critter Stampede)
  trough: { x: 270, y: 470 },                     // feeding trough (creatures eat from it on their own)
  stall: { x: 60, y: 420 },                       // market stall (once built)
  dummy: { x: 592, y: 330 },                      // training dummy (once built): Defenders practice here
  hatmaker: { x: 56, y: 340 },                    // the Hat Maker (once built)
  station: { x: 1103, y: 575 },                   // the Crafting Station (once built): Makers work here
  sanctuary: { x: 915, y: 592 },                  // the Creature Sanctuary (once built): retired creatures live here
  projects: {                                     // Farm Projects, once finished
    well: { x: 250, y: 395 }, hotel: { x: 128, y: 548 }, lighthouse: { x: 1214, y: 590 }, garden: { x: 862, y: 478 }, tower: { x: 36, y: 236 },
  },
  meadow: { x: 250, y: 80, w: 400, h: 16 },       // creatures without a pen spot wait here, under the trees
  yard: { x: 442, y: 162, w: 400, h: 50 },        // the Sparring Yard (once built): a ring above the hatcheries (x, y: its middle)
  workshops: {                                    // each appears once it's built: two rows along Workshop Lane
    kitchen: { x: 1036, y: 170 },
    juicer:  { x: 1170, y: 170 },
    bakery:  { x: 1036, y: 302 },
    lantern: { x: 1170, y: 302 },
    kiln:    { x: 1036, y: 445 },
    loom:    { x: 1170, y: 445 },
  },
  spawn: [{ x: 230, y: 320 }, { x: 270, y: 345 }],
  hatcheries: [{ x: 304, y: 218 }, { x: 396, y: 218 }, { x: 488, y: 218 }, { x: 580, y: 218 }],   // the Nursery: one per hatchery you build
};
export const PLOT_COUNT = MAP.field.cols * MAP.field.rows;   // the home field (16); land keeps going east after that
// Little hutches along the back of the pen, one per pen spot (the first 20 are drawn).
// Pen spots never run out: the first 20 hutches sit along the back of the pen
// (leaving the gate clear); after that the pen grows SOUTH, a new row of 14
// hutches at a time, and the farm gets taller with it.
export const PEN_ROW_H = 32, PEN_BASE_SPOTS = 20, PEN_ROW_SPOTS = 14;
const slotsOf = (w) => (typeof w === "number" ? w : Math.max(4, w?.penSlots || 4));
export const penExtraRows = (w) => Math.max(0, Math.ceil((slotsOf(w) + 1 - PEN_BASE_SPOTS) / PEN_ROW_SPOTS));   // +1: the for-sale hutch
export const penRect = (w) => ({ ...MAP.pen, h: MAP.pen.h + penExtraRows(w) * PEN_ROW_H });
export const worldHeight = (w) => WORLD_H + penExtraRows(w) * PEN_ROW_H;
export function hutchSpots(w) {
  const p = MAP.pen, out = [];
  for (const row of [0, 1]) for (let x = p.x + 22; x <= p.x + p.w - 20; x += 30) {
    if (x > p.x + 40 && x < p.x + 150) continue;           // keep the gate clear
    out.push({ x, y: p.y + 30 + row * 30 });
  }
  const extra = penExtraRows(w);
  for (let r = 0; r < extra; r++) for (let x = p.x + 22, k = 0; k < PEN_ROW_SPOTS; x += 30, k++) out.push({ x, y: p.y + p.h + 20 + r * PEN_ROW_H });
  return out;
}

// Price of plot number n (you start with 1). The home field is cheap; new land gets pricier.
export const plotCost = (n) => (n <= PLOT_COUNT ? Math.round(3 * Math.pow(1.25, n - 2)) : Math.round(100 * Math.pow(1.1, n - PLOT_COUNT)));
// The farm's width: grows east as you buy land (room for the next plot for sale too).
export function worldWidth(w) {
  const n = (w?.plots?.length || 1) + 1;
  if (n <= PLOT_COUNT) return WORLD_W;
  const step = MAP.field.size + MAP.field.gap;
  return MAP.east.x + Math.ceil((n - PLOT_COUNT) / MAP.east.rows) * step + 50;
}
export const REACH = 50;                          // how close you need to be to interact

export function plotRect(i) {
  const f = MAP.field, step = f.size + f.gap;
  let x, y;
  if (i < PLOT_COUNT) { x = f.x + (i % f.cols) * step; y = f.y + Math.floor(i / f.cols) * step; }
  else { const k = i - PLOT_COUNT, e = MAP.east; x = e.x + Math.floor(k / e.rows) * step; y = e.y + (k % e.rows) * step; }
  return { x, y, w: f.size, h: f.size, cx: x + f.size / 2, cy: y + f.size / 2 };
}

// ── Tuning ────────────────────────────────────────────────────────────────────
export const DAY_LEN         = 1200;              // real seconds per in-game day (20 minutes)
export const VISIT_MAX       = 150;               // seconds a visitor hangs around
export const MAX_VISITORS    = 2;                 // at most this many wild visitors at once
export const LURE_WAIT       = 12;                // avg seconds a ripe lure waits before something shows up
export const BEFRIEND_SECS   = { withFood: 7, withoutFood: 14 };
export const PET_COOLDOWN_MS = 8000;
export const FOLLOW_BOND     = 50;                // bond needed to make someone else's creature follow you
export const FEED_BELOW      = 85;                // creatures refuse food when fuller than this

// ── Helpers ───────────────────────────────────────────────────────────────────
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;

function rngFrom(r) {                              // mulberry32
  let s = (Math.floor((Number(r) || 0.5) * 4294967296) >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
// a name nobody on the farm has yet (falls back to any name once they're all used)
function freshName(rng, w) {
  const used = new Set([...Object.values(w.creatures || {}), ...(w.visitors || [])].map(c => c.name));
  const free = NAMES.filter(n => !used.has(n));
  return pick(rng, free.length ? free : NAMES);
}

export const growth = (crop, now) => clamp((now - crop.at) / CROPS[crop.kind].grow, 0, 1);

function rollTraits(species, rng) {
  const sp = SPECIES[species];
  return {
    hue: (sp.hue + Math.round((rng() - 0.5) * 50) + 360) % 360,
    size: r2(0.85 + rng() * 0.35),
    personality: pick(rng, Object.keys(PERSONALITIES)),
  };
}

function addLog(log, a, text, kind = "info") {
  return [{ t: a.t, by: a.by != null ? String(a.by) : null, text, kind }, ...(log || [])].slice(0, 12);
}

// Where a visitor is, worked out from its age (no streaming needed).
export function visitorPos(v, age) {
  const ARRIVE = 5;
  if (age < ARRIVE) {
    const k = 1 - Math.pow(1 - age / ARRIVE, 2);
    return { x: v.sx + (v.tx - v.sx) * k, y: 30 + (v.ty - 30) * k, face: v.tx >= v.sx ? 1 : -1 };
  }
  const x = v.tx + Math.sin(age * 0.6 + v.seed) * 28;
  const y = v.ty + Math.cos(age * 0.45 + v.seed * 1.3) * 16;
  return { x, y, face: Math.cos(age * 0.6 + v.seed) >= 0 ? 1 : -1 };
}

// Where a creature wanders inside the pen (cosmetic, same on both devices).
// The pen is split into a 7×3 grid of home spots; creature number n gets spot
// (n × 8) mod 21, which scatters new arrivals across the pen instead of
// stacking them. Each one wanders a little around its spot.
const PEN_COLS = 7, PEN_ROWS = 3, PEN_SLOTS = PEN_COLS * PEN_ROWS;
export function penPos(c, tSec) {
  const n = parseInt(String(c.id).replace(/\D/g, ""), 10) || 1;
  const p = MAP.pen;
  const slot = (n * 8) % PEN_SLOTS;
  const lap = Math.floor(n / PEN_SLOTS);                 // 22nd+ creature: nudge so it doesn't sit exactly on another
  const col = slot % PEN_COLS, row = Math.floor(slot / PEN_COLS);
  const cellW = (p.w - 70) / PEN_COLS, cellH = (p.h - 48) / PEN_ROWS;
  const bx = p.x + 35 + cellW * (col + 0.5) + (lap % 2 ? cellW * 0.4 : 0);
  const by = p.y + 40 + cellH * (row + 0.5) + (lap % 2 ? cellH * 0.3 : 0);
  const ph = n * 1.7;
  const x = clamp(bx + Math.sin(tSec * 0.35 + ph) * 12, p.x + 25, p.x + p.w - 25);
  const y = clamp(by + Math.cos(tSec * 0.27 + ph * 1.3) * 4, p.y + 35, p.y + p.h - 10);
  return { x, y, face: Math.cos(tSec * 0.35 + ph) >= 0 ? 1 : -1 };
}

// Where a creature is this frame, based on what it's doing (cosmetic, same on both devices):
//   foragers roam the forest edge, farmhands work the field, feeders shuttle
//   between the food crate and the trough, groomers bustle around the pen,
//   tired creatures nap by the house, everyone else hangs out in the pen.
// Retired creatures potter about the Sanctuary's lawn (up to SANCTUARY_SHOWN of them are drawn).
// Lawn spots either side of the cottage (relative to it): 9 on the left, 6 on the right.
const SANCTUARY_SPOTS = [
  [-122, -76], [-94, -76], [-66, -76], [-122, -49], [-94, -49], [-66, -49], [-122, -22], [-94, -22], [-66, -22],
  [64, -68], [92, -68], [64, -40], [92, -40], [64, -12], [92, -12],
];
export const SANCTUARY_SHOWN = SANCTUARY_SPOTS.length;
export function sanctuaryPos(c, i, tSec) {
  const s = MAP.sanctuary, n = parseInt(String(c.id).replace(/\D/g, ""), 10) || i + 1, ph = n * 2.3;
  const [dx, dy] = SANCTUARY_SPOTS[i % SANCTUARY_SPOTS.length];
  const x = s.x + dx + Math.sin(tSec * 0.25 + ph) * 4;
  const y = s.y + dy + Math.cos(tSec * 0.2 + ph) * 2.5;
  const nap = Math.sin(tSec * 0.05 + ph) > 0.55;                                 // now and then one has a little nap
  return { x, y, face: Math.cos(tSec * 0.25 + ph) >= 0 ? 1 : -1, moving: false, nap };
}

// Hotel guests potter about on the Hotel's front lawn.
export function hotelPos(c, tSec) {
  const n = parseInt(String(c.id).replace(/\D/g, ""), 10) || 1, ph = n * 1.7, h = MAP.projects.hotel;
  const col = n % 4, row = Math.floor(n / 4) % 2;
  return { x: h.x + 56 + col * 24 + Math.sin(tSec * 0.3 + ph) * 6, y: h.y - 14 + row * 24 + Math.cos(tSec * 0.25 + ph) * 3, face: Math.cos(tSec * 0.3 + ph) >= 0 ? 1 : -1 };
}
export function workerPos(c, tSec, state, plotCount = PLOT_COUNT, guest = false) {
  const n = parseInt(String(c.id).replace(/\D/g, ""), 10) || 1;
  const ph = n * 1.7;
  if (state === "meadow") {                        // waiting for a pen spot: mooching about under the trees
    const m = MAP.meadow;
    const bx = m.x + ((n * 53) % m.w), by = m.y + ((n * 19) % m.h);
    return { x: clamp(bx + Math.sin(tSec * 0.25 + ph) * 18, m.x, m.x + m.w), y: by + Math.cos(tSec * 0.2 + ph) * 5, face: Math.cos(tSec * 0.25 + ph) >= 0 ? 1 : -1, moving: false };
  }
  const pingPong = (speed, off) => { const u = (tSec * speed + off) % 2; return u > 1 ? { u: 2 - u, dir: -1 } : { u, dir: 1 }; };
  if (state === "working" && c.job === "forager") {
    const { u, dir } = pingPong(0.035, n * 0.37);
    return { x: 290 + u * (WORLD_W - 380), y: MAP.wildEdge + 22 + Math.sin(tSec * 0.9 + ph) * 8, face: dir, moving: true };
  }
  if (state === "working" && c.job === "farmhand") {
    const r = plotRect((n * 5) % Math.max(1, plotCount));
    return { x: r.cx + Math.sin(tSec * 0.6 + ph) * 26, y: r.y + r.h + 4, face: Math.cos(tSec * 0.6 + ph) >= 0 ? 1 : -1, moving: true };
  }
  if (state === "working" && c.job === "feeder") {
    const { u, dir } = pingPong(0.09, n * 0.3);
    const a = MAP.store, b = MAP.trough;
    return { x: a.x + 30 + (b.x - a.x - 30) * u, y: a.y + 20 + (b.y - 10 - a.y - 20) * u, face: dir, moving: true };
  }
  if (state === "working" && c.job === "groomer") return { ...penPos(c, tSec * 3.5), moving: true };
  if (state === "working" && c.job === "crafter" && MAP.workshops[c.station]) {
    const ws = MAP.workshops[c.station];
    const side = n % 2 ? 1 : -1;                                   // beside the workshop, not in front of it
    return { x: ws.x + side * (46 + Math.sin(tSec * 1.3 + ph) * 4), y: ws.y + 18 + ((n * 7) % 10), face: -side, moving: true };
  }
  if ((state === "nesting" || (state === "working" && c.job === "carer")) && MAP.hatcheries.length) {
    const hid = state === "nesting" ? c.nest : c.station;
    const h = MAP.hatcheries[Math.max(0, (parseInt(String(hid).replace(/\D/g, ""), 10) || 1) - 1) % MAP.hatcheries.length];
    const side = state === "nesting" ? (c.nestSide || (n % 2 ? 1 : -1)) : 0;      // the two parents sit on opposite sides
    return { x: h.x + side * 30 + Math.sin(tSec * 0.8 + ph) * 3, y: h.y + 26 + (side ? 0 : 6), face: side ? -side : 1, moving: false };
  }
  if (state === "working" && c.job === "defender") {
    // take turns on either side of the dummy: dash in, bonk, hop back (never in front, so you can see it)
    const d = MAP.dummy, side = n % 2 ? 1 : -1, row = Math.floor(n / 2) % 3;
    const ph2 = (tSec * 0.9 + (n % 6) * 0.37) % 1, lunge = ph2 < 0.25 ? Math.sin(ph2 / 0.25 * Math.PI) : 0;
    return { x: d.x + side * (36 + row * 18 - lunge * 16), y: d.y + 6 + (row - 1) * 12, face: -side, moving: lunge > 0 };
  }
  if (state === "working" && c.job === "maker" && MAP.station) {
    const s = MAP.station, side = n % 2 ? 1 : -1, row = Math.floor(n / 2) % 3;
    return { x: s.x + side * (54 + row * 13), y: s.y - 2 + (row % 2) * 10 + Math.sin(tSec * 2 + ph) * 1.5, face: -side, moving: false };
  }
  if (state === "working" && c.job === "hauler") {
    const { u, dir } = pingPong(0.07, n * 0.41);
    const a = MAP.store, b = MAP.stall;
    return { x: a.x - 20 + (b.x + 10 - a.x + 20) * u, y: a.y + 22 + (b.y + 30 - a.y - 22) * u, face: -dir, moving: true };
  }
  if (state === "resting") {
    const h = MAP.house;
    return { x: h.x + 14 + ((n * 37) % (h.w - 10)), y: h.y + h.h + 26 + ((n * 13) % 14), face: n % 2 ? 1 : -1, moving: false };
  }
  return { ...(guest ? hotelPos(c, tSec) : penPos(c, tSec)), moving: false };
}

function makeVisitor(species, rng, n, near, w) {
  // Somewhere in the open grass, pulled toward the crop that lured it.
  const tx = clamp((280 + rng() * 640) * 0.5 + near.x * 0.5, 260, WORLD_W - 50);
  const ty = clamp(110 + rng() * 260, 110, 370);
  return {
    id: `v${n}`, species, name: w ? freshName(rng, w) : pick(rng, NAMES), traits: rollTraits(species, rng),
    sx: clamp(tx + (rng() - 0.5) * 240, 40, WORLD_W - 40), tx, ty, seed: r2(rng() * 6.28),
    age: 0, trust: 0, helpers: {},
  };
}

// ── World ─────────────────────────────────────────────────────────────────────
export function initFarm() {
  return {
    v: 4,
    ...ranchDefaults(),
    day: 1,
    dayTime: 0,
    nextId: 1,
    food: { berry: 2, carrot: 2 },                // a little to start, so the first befriend works
    plots: [null],                                // { kind, at, by } | null — you start with 1 plot and buy more
    creatures: {},                                // id → creature
    visitors: [],                                 // wild creatures on the farm right now
    starters: {},                                 // userId → creature id
    log: [],
  };
}

// A new creature joins: ranch fields, and a pen spot if one is free (otherwise it waits in the meadow).
function arrive(w, c, a) {
  const saved = (w.hatcheries || []).filter(h => h.egg).length;          // babies on the way keep their spots
  return { ...ranchify(c, rngFrom(((Number(a.r) || 0.5) * 7.31) % 1)), housed: housedCount(w) + saved < homeSpots(w) };
}

// Farms that finished the Hotel before it had its own rooms got 8 extra hutches
// in the pen instead (which made the next hutch pricey). Hand those back once.
function fixHotel(w) {
  if (w.hotelV || !(w.projects?.done || []).includes("hotel")) return w;
  return { ...w, hotelV: 1, penSlots: Math.max(PEN_START, (w.penSlots || PEN_START) - 8) };
}

// Old saves: the Sparring League (teams that fought each other) became the Sparring
// Yard. A saved team becomes the Yard team, and "sparring only" creatures go back to normal.
// Parents nesting from before each got a side: the first parent sits left, the second right.
function fixNestSides(w) {
  const creatures = { ...w.creatures };
  for (const h of w.hatcheries || []) if (h.egg) [[h.egg.a, -1], [h.egg.b, 1]].forEach(([id, side]) => { if (creatures[id]?.nest && !creatures[id].nestSide) creatures[id] = { ...creatures[id], nestSide: side }; });
  for (const [id, c] of Object.entries(creatures)) if (c.nest && !c.nestSide) creatures[id] = { ...c, nestSide: 1 };
  return { ...w, creatures };
}
function retireLeague(w) {
  const teams = (w.league?.teams || []).filter(t => (t.cids || []).length === 4);
  const pick = teams.find(t => t.focus) || [...teams].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
  const creatures = { ...w.creatures };
  for (const [id, c] of Object.entries(creatures)) if (c.spar != null) { const { spar: _s, ...rest } = c; creatures[id] = rest; }
  const Y = yardOf(w);
  const { league: _l, ...rest } = w;
  return { ...rest, creatures, yard: { ...Y, team: Y.team?.length ? Y.team : (pick?.cids || []).filter(id => creatures[id]) } };
}

// Old saves (before the Ranch, or before Phase 2) get the new fields filled in.
function ensureRanch(w, a) {
  if (w.v >= 5 && w.simAt != null && Object.values(w.creatures).every(c => c.skills && SKILLS.every(s => c.skills[s] != null))) return w;
  const rng = rngFrom(a.r ?? 0.42);
  const creatures = {};
  const before = (w.v || 1) < 4;                       // farms from before pen spots: everyone keeps a spot
  for (const c of Object.values(w.creatures)) creatures[c.id] = { ...ranchify(c, rng), ...(before ? { housed: true } : {}) };
  const d = ranchDefaults();
  return {
    ...d, ...w, v: 5, creatures,
    hatcheries: w.hatcheries?.length ? w.hatcheries : d.hatcheries,   // v5: every farm gets its first Hatchery free
    penSlots: before ? Math.max(PEN_START, Object.keys(w.creatures).length) : (w.penSlots || PEN_START),
    buildings: { ...d.buildings, ...(w.buildings || {}) },
    trough: { ...d.trough, ...(w.trough || {}) },
    keep: w.keep || d.keep,
    simAt: w.simAt ?? a.t,
  };
}

// ── Rules ─────────────────────────────────────────────────────────────────────
// A Farm Project is finished: its reward happens, the next one opens (projects.js).
function finishProject(w, p, a) {
  let x = { ...w, projects: { done: [...(w.projects?.done || []), p.id], given: {} } };
  let log = addLog(w.log, a, `${a.by ? "finished" : "The farm finished"} the ${p.name}! ${p.reward}`, "catch");
  if (p.id === "hotel") x.hotelV = 1;                                     // its 8 rooms come from hotelRooms (ranch.js), not extra hutches
  if (p.id === "tower") {
    x.unlocks = { ...(w.unlocks || {}), snowpuff: true };
    const rng = rngFrom(((Number(a.r) || 0.5) * 3.7 + 0.21) % 1);
    x.eggs = [...(w.eggs || []), { id: `e${x.nextId}`, ...wildEgg("rare", rng, ["snowpuff"]), by: a.by ? String(a.by) : null, name: freshName(rng, w) }];
    x.nextId = x.nextId + 1;
    log = addLog(log, { ...a, by: null }, "A Snowpuff egg is waiting for a Hatchery! Wild Snowpuffs will start wandering in, and there's a new page in the Sticker Book.", "catch");
  }
  return { ...x, log };
}

// A team that's been through fights together grows closer (friends.js). Returns the new world.
function teamUp(w, ids, secs, a) {
  const r = withTogether(w, [...new Set(ids)], secs);
  let log = r.w.log;
  for (const s of r.news) log = addLog(log, { ...a, by: null }, s, "catch");
  return { ...r.w, log };
}

// ── Expeditions ──────────────────────────────────────────────────────────────
// Every tick moves each expedition forward (fights, hauler trips) with a fixed
// fight budget, so both players' copies match. Loot the hauler brings home lands
// in storage; finished expeditions bring the team home and leave a postcard.
const POSTCARDS_MAX = 12;
const cloneExp = (e) => JSON.parse(JSON.stringify(e));
const newExpCtx = (w) => ({ world: w, creatures: w.creatures, food: { ...w.food }, deliver: { coins: 0, goods: {}, eggs: [], medals: 0 }, budget: { fights: FIGHTS_PER_TICK } });
function expDue(e, t) {
  return (e.haul && e.haul.where !== "team" && e.haul.at <= t) || (!(e.watch && e.watch.until > t) && e.nextAt <= t);
}
// Put a context's deliveries into the world, bring ended teams home. list: the updated expeditions.
function mergeExp(w, a, ctx, list) {
  const food = ctx.food, D = ctx.deliver;
  for (const [k, n] of Object.entries(D.goods)) food[k] = (food[k] || 0) + n;
  let nextId = w.nextId, eggs = w.eggs || [], log = w.log, postcards = w.postcards || [];
  const creatures = { ...w.creatures };
  if (D.eggs.length) {
    const rng = rngFrom(((Number(a.r) || 0.5) * 4.7 + nextId * 0.17) % 1);
    for (const e of D.eggs) eggs = [...eggs, { id: `e${nextId++}`, ...wildEgg(e.rarity, rng, openSpecies(w)), by: e.by, name: freshName(rng, w) }];
  }
  const keep = [];
  for (const e of list) {
    if (!e.ended) { keep.push(e); continue; }
    const cids = [...e.fighters, ...(e.hauler ? [e.hauler] : [])];
    const hurt = {};
    for (const id of cids) {
      const c0 = creatures[id];
      if (!c0 || c0.away !== "expedition") continue;
      const c = { ...c0, away: false, skills: { ...c0.skills }, xp: { ...(c0.xp || {}) } };   // (runs never touch energy: that's only for jobs)
      const hp = e.hp[id];
      if (hp != null && hp <= 0) hurt[id] = 45 * 60; else if (hp != null && hp < 0.3) hurt[id] = 15 * 60;
      if (hurt[id]) c.hurt = (c0.hurt || 0) + hurt[id];
      c.happy = Math.min(100, (c0.happy || 0) + (e.ended.why === "beaten" ? 0 : 6));
      const skill = id === e.hauler ? "haul" : "fight";
      for (const line of addSkillXp(c, skill, (e.xp[id] || 0) * (skill === "fight" ? 1 + townBonus(w, "arena") : 1))) log = addLog(log, { ...a, by: null }, line, "catch");   // the Town's Arena: every battle
      creatures[id] = c;
    }
    const names = cids.map(id => creatures[id]?.name).filter(Boolean);
    postcards = [...postcards, {
      id: e.id, by: e.by, zone: e.zone, why: e.ended.why, at: e.ended.at, cids, hauler: e.hauler, hurt,
      fights: e.fights, wins: e.wins, maxDepth: e.maxDepth, eaten: e.eaten, trips: e.trips, home: e.home, line: postcardLine(e, names),
    }].slice(-POSTCARDS_MAX);
    const why = e.ended.why === "beaten" ? "after a tough fight" : e.ended.why === "food" ? "when the food ran out" : "early";
    log = addLog(log, { ...a, by: e.by }, `welcomed the expedition home from ${ZONES[e.zone].name} ${why}: ${e.wins} fight${e.wins === 1 ? "" : "s"} won${e.home.eggs.length ? `, ${e.home.eggs.length} egg${e.home.eggs.length > 1 ? "s" : ""}` : ""}`, "catch");
  }
  let out = { ...w, food, creatures, coins: Math.round(((w.coins || 0) + D.coins) * 100) / 100, eggs, nextId, log, postcards, expeditions: keep, ...(D.medals ? { medals: (w.medals || 0) + D.medals } : {}) };
  for (const e of list) if (e.ended && e.fights) out = teamUp(out, e.fighters, TEAM_SECS.expedition * e.fights, a);
  for (const e of list) if (e.ended) out = farmerXp(out, e.by, expeditionXp(e.wins), a);   // the owner's farmer XP
  return out;
}
function tickExpeditions(w, a) {
  const list = w.expeditions || [];
  if (!list.some(e => expDue(e, a.t))) return w;
  const ctx = newExpCtx(w);
  const out = list.map(e0 => {
    if (!expDue(e0, a.t)) return e0;
    const e = advanceExpedition(cloneExp(e0), a.t, ctx);
    if (e.ended) settle(e, ctx);
    return e;
  });
  return mergeExp(w, a, ctx, out);
}
// Change one expedition (owner only). fn(e, ctx) mutates a copy.
function withExp(w, a, fn) {
  const e0 = (w.expeditions || []).find(x => x.id === a.id);
  if (!e0 || a.by == null || e0.by !== String(a.by)) return w;
  const ctx = newExpCtx(w), e = cloneExp(e0);
  if (fn(e, ctx) === false) return w;
  if (e.ended) settle(e, ctx);
  return mergeExp(w, a, ctx, w.expeditions.map(x => (x.id === e.id ? e : x)));
}

// Every action goes through here: the farm's rules, then XP (and perks) for the
// player who did it, if it actually happened (farmer.js).
export function farmReducer(w0, a) {
  const w = fixHotel(ensureRanch(w0, a));
  let out = farmRules(w, a);
  if (out === w || a.by == null || a.type === "tick") return out;
  // every run ends with the same shared loot on top of its own (runLoot.js)
  const run = runMinutes(w, a);
  if (run && run.min > 0) {
    const r = addRunLoot(out, run.min, run.won);
    out = r.w;
    if (r.medals || r.crystals) out = { ...out, log: addLog(out.log, a, `also got ${[r.medals ? `${r.medals} Medal${r.medals === 1 ? "" : "s"}` : "", r.crystals ? `${r.crystals} wild crystal${r.crystals === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ")}`, "catch") };
  }
  out = countQuests(w, out, a);                                  // the questline's "you did it yourself" counters
  return rewardFarmer(w, out, a);
}
// The skill a trainer works on by default: the job's skill (a Feeder: whichever of
// Haul and Care is lower). Once the job's skill is maxed at 10 (or with no job),
// its next highest skill that isn't maxed yet, until every skill is 10.
// (Fight needs the Training Dummy: pass the world and it's skipped without one.)
export function trainSkillFor(c, w = null) {
  if (!c) return null;
  const lv = (k) => c.skills?.[k] || 1;
  const can = (k) => lv(k) < 10 && (!w || canTrainSkill(w, k));
  const job = (c.job ? jobSkills(c.job) : []).filter(can);
  if (job.length) return job.sort((a, b) => lv(a) - lv(b))[0];
  const rest = TRAIN_SKILLS.filter(can);
  return rest.sort((a, b) => lv(b) - lv(a) || TRAIN_SKILLS.indexOf(a) - TRAIN_SKILLS.indexOf(b))[0] || null;
}
// An egg hatched: every farmer on the farm gets XP (it's a shared moment).
export const HATCH_XP = 40;
function hatchXp(w, n, a) {
  if (!n) return w;
  for (const uid of Object.keys(w.starters || {})) w = farmerXp(w, uid, HATCH_XP * n, a);
  return w;
}
function farmerXp(w, uid, n, a) {
  const r = addXp(w, uid, n, a.r);
  let log = r.w.log;
  for (const lvl of r.ups) log = addLog(log, { ...a, by: String(uid) }, `reached farmer level ${lvl}!${lvl % PERK_EVERY === 0 ? " Time to pick a perk." : ""}`, "catch");
  return r.ups.length ? { ...r.w, log } : r.w;
}
function rewardFarmer(w, out, a) {
  const by = String(a.by);
  let x = out;
  // perks that change what an action gave you
  if (GAMES.includes(a.type) && hasPerk(w, by, "lucky") && x.coins > w.coins) x = { ...x, coins: Math.round((x.coins + (x.coins - w.coins) * 0.15) * 100) / 100 };
  if (a.type === "sell" && hasPerk(w, by, "haggler") && x.coins > w.coins) x = { ...x, coins: Math.round((x.coins + (x.coins - w.coins) * 0.1) * 100) / 100 };
  if (a.type === "buy" && hasPerk(w, by, "bargain") && x.coins < w.coins) x = { ...x, coins: Math.round((x.coins + (w.coins - x.coins) * 0.1) * 100) / 100 };
  if (a.type === "hat_make" && hasPerk(w, by, "tailor") && HATS[a.hat]) x = { ...x, coins: Math.round((x.coins + HATS[a.hat].coins * 0.25) * 100) / 100 };
  if (a.type === "harvest" && hasPerk(w, by, "bigpockets") && w.plots[a.i]) { const k = w.plots[a.i].kind; x = { ...x, food: { ...x.food, [k]: (x.food[k] || 0) + 1 } }; }
  if (a.type === "plant" && hasPerk(w, by, "greenthumb") && x.plots[a.i]) {
    const plots = x.plots.slice(); const p = plots[a.i];
    plots[a.i] = { ...p, at: p.at - CROPS[p.kind].grow * 0.2 };         // starts a fifth of the way grown
    x = { ...x, plots };
  }
  // XP
  let n = XP_FOR[a.type] || 0;
  if (a.type === "offer" && Object.keys(x.creatures).length > Object.keys(w.creatures).length) n = BEFRIEND_XP;   // befriended someone
  if (a.type === "gauntlet_end") n += 15 * Math.max(0, Math.min(3, Number(a.fightsWon) || 0));
  return n ? farmerXp(x, by, n, a) : x;
}

function farmRules(w0, a) {
  let w = fixHotel(ensureRanch(w0, a));
  // Sticker Book: any mix on the farm that isn't in the book yet becomes a sticker
  if (a.type === "tick") {
    const x = { ...w }, got = collectStickers(x, a.t);
    if (got.length) {
      const names = got.map(k => stickerName(STICKERS.find(s => s.key === k) || { types: k.split("+") }));
      w = { ...x, log: addLog(w.log, { ...a, by: null }, `New sticker${got.length > 1 ? "s" : ""} for the Sticker Book: ${names.join(", ")}!`, "catch") };
    }
  }
  const by = a.by != null ? String(a.by) : null;

  switch (a.type) {
    // Host sends this every second of play.
    case "tick": {
      const real = clamp((a.t - w.simAt) / 1000, 0, CATCHUP_MAX);
      if (real < 0.2) return w;
      w = migrateBuddies(w);                                   // old saves: buddy pairs become Best friends
      { const p = currentProject(w); if (p && projectReady(w, p)) w = finishProject(w, p, { ...a, by: null }); }
      if ((w.expeditions || []).length) w = tickExpeditions(w, a);
      if (w.league) w = retireLeague(w);
      if (Object.values(w.creatures || {}).some(c => c.nest && !c.nestSide)) w = fixNestSides(w);   // eggs from before parents had sides                       // old saves: the Sparring League became the Sparring Yard
      if (w.buildings?.yard) {                                 // rivals visit the Sparring Yard
        const y = tickYard(w, a.t);
        w = y.w;
        if (y.lines.length) { let log = w.log; for (const msg of y.lines) log = addLog(log, { ...a, by: null }, msg, "catch"); w = { ...w, log }; }
      }
      if (w.stampede && a.t - w.stampede.at > 15 * 60 * 1000) {    // a Stampede crew that never got sent home (closed tab)
        const creatures = { ...w.creatures };
        for (const id of w.stampede.cids) if (creatures[id]?.away === "stampede") creatures[id] = { ...creatures[id], away: false };
        return farmReducer({ ...w, creatures, stampede: null, log: addLog(w.log, a, "The Stampede crew wandered home on their own", "day") }, a);
      }
      if (w.gauntlet && a.t - w.gauntlet.at > 45 * 60 * 1000) {   // a Gauntlet team that never got sent home (closed tab)
        const creatures = { ...w.creatures };
        for (const id of w.gauntlet.cids) if (creatures[id]?.away === "gauntlet") creatures[id] = { ...creatures[id], away: false };
        return farmReducer({ ...w, creatures, gauntlet: null, log: addLog(w.log, a, "The Gauntlet team wandered home on their own", "day") }, a);
      }
      if (w.wilds && a.t - w.wilds.at > 40 * 60 * 1000) {        // a trip that never came back (closed tab): everyone walks home
        const creatures = { ...w.creatures };
        for (const id of w.wilds.squad) if (creatures[id]) creatures[id] = { ...creatures[id], away: false };
        const food = { ...w.food };
        for (const [k, n] of Object.entries(w.wilds.rations || {})) food[k] = (food[k] || 0) + n;
        return farmReducer({ ...w, creatures, food, wilds: null, log: addLog(w.log, a, "The Wilds squad wandered home on their own", "day") }, a);
      }
      // a tab in the background only ticks about once a minute (the browser slows it down):
      // that still counts as playing, not "came back after a while" (no log line every minute, visitors stay)
      const live = real <= 90;
      const dt = real;
      const rng = rngFrom(a.r);
      let { day, dayTime, nextId, log } = w;

      dayTime += dt;
      if (dayTime >= DAY_LEN) {
        const passed = Math.floor(dayTime / DAY_LEN);
        dayTime -= passed * DAY_LEN; day += passed;
        if (live) log = addLog(log, a, `Day ${day} begins`, "day");
      }

      // the Ranch: needs, eating, jobs, skills, storage (works on copies)
      const sim = {
        ...w,
        creatures: Object.fromEntries(Object.values(w.creatures).map(c => [c.id, { ...c }])),
        food: { ...w.food }, trough: { ...w.trough }, plots: w.plots.slice(), buildings: { ...w.buildings },
        market: { ...w.market }, keep: { ...w.keep },
        workshops: Object.fromEntries(Object.entries(w.workshops || {}).map(([k, v]) => [k, { ...v }])),
        contracts: (w.contracts || []).map(c => ({ ...c })),
        hatcheries: (w.hatcheries || []).map(h => ({ ...h, egg: h.egg ? { ...h.egg } : null })),
        bonds: { ...(w.bonds || {}) },
        ...(w.sanctuary ? { sanctuary: Object.fromEntries(Object.values(w.sanctuary).map(c => [c.id, { ...c }])) } : {}),
      };
      const report = simulateRanch(sim, dt, a.t, !live && dt > 120);
      nextId = Math.max(nextId || 1, sim.nextId || 1);                // hatching babies take ids too
      const creatures = {};
      for (const c of Object.values(sim.creatures)) creatures[c.id] = { ...c, hunger: r2(c.hunger), happy: r2(c.happy), energy: r2(c.energy) };
      for (const msg of sim._levelUps || []) log = addLog(log, { ...a, by: null }, msg, "catch");
      for (const msg of sim._news || []) log = addLog(log, { ...a, by: null }, msg, "catch");   // farm news, nobody "did" it
      for (const ct of sim._contractsDone || []) log = addLog(log, a, `A Hauler finished a contract: ${ct.n} ${ITEMS[ct.item].name.toLowerCase()} for ${ct.reward} coins`, "catch");

      // contracts: drop expired ones, post new ones now and then (all at once after being away)
      let contracts = sim.contracts.filter(ct => {
        if (ct.until > a.t) return true;
        if (live) log = addLog(log, a, `The contract for ${ct.n} ${ITEMS[ct.item].name.toLowerCase()} ran out of time`, "flee");
        return false;
      });
      let { contractAt = 0, nextContract = 1 } = w;
      if (Object.keys(w.creatures).length && contracts.length < CONTRACT_MAX && a.t >= contractAt) {
        const want = live ? 1 : CONTRACT_MAX - contracts.length;
        for (let i = 0; i < want; i++) contracts = [...contracts, makeContract(sim, rng, a.t, nextContract++)];
        contractAt = a.t + CONTRACT_GAP * 1000;
        if (live) log = addLog(log, a, `New contract: ${contracts[contracts.length - 1].n} ${ITEMS[contracts[contracts.length - 1].item].name.toLowerCase()}`, "visit");
      }

      const ranchOut = {
        bonds: sim.bonds,
        food: sim.food, trough: sim.trough, coins: Math.round(sim.coins * 100) / 100, simAt: a.t,
        market: Object.fromEntries(Object.entries(sim.market).map(([k, v]) => [k, Math.round(v * 1000) / 1000])),
        workshops: sim.workshops, contracts, contractAt, nextContract,
        hatcheries: sim.hatcheries, dex: sim.dex || w.dex || {}, nextId,
        ...(sim.sanctuary ? { sanctuary: Object.fromEntries(Object.values(sim.sanctuary).map(c => [c.id, { ...c, hunger: r2(c.hunger), happy: r2(c.happy) }])) } : {}),
        ...(report ? { report: { ...report, from: w.simAt, to: a.t } } : {}),
      };
      if (!live) {
        // came back after a while: no visitors pile up, just the farm's work
        const mins = Math.round(dt / 60);
        if (mins >= 1) log = addLog(log, a, mins >= 120 ? `The farm kept going for ${Math.round(mins / 60)} hours` : `The farm kept going for ${mins} minute${mins > 1 ? "s" : ""}`, "day");
        return hatchXp({ ...w, ...ranchOut, day, dayTime: r2(dayTime), creatures, plots: sim.plots, visitors: [], log }, sim._hatched, a);
      }

      const visitors = [];
      for (const v of w.visitors) {
        const age = r2(v.age + dt);
        // it only wanders off if nobody's in the middle of befriending it (in the last few seconds)
        if (age > VISIT_MAX && !(v.heldAt && a.t - v.heldAt < 4000)) { log = addLog(log, a, `${v.name} the ${SPECIES[v.species].name} wandered off`, "flee"); continue; }
        visitors.push({ ...v, age });
      }

      // Ripe lure crops pull visitors in ONE at a time, after a random wait,
      // and only while there's room (MAX_VISITORS) — so they trickle in.
      const plots = sim.plots;
      const ripeLures = [];
      for (let i = 0; i < plots.length; i++) {
        const crop = plots[i];
        if (crop && CROPS[crop.kind].type === "lure" && growth(crop, a.t) >= 1 &&
            Object.keys(SPECIES).some(k => SPECIES[k].lure === crop.kind)) ripeLures.push(i);
      }
      if (ripeLures.length && visitors.length < MAX_VISITORS && rng() < dt / LURE_WAIT) {
        const i = ripeLures[Math.floor(rng() * ripeLures.length) % ripeLures.length];
        const crop = plots[i];
        const options = Object.keys(SPECIES).filter(k => SPECIES[k].lure === crop.kind);
        const pr = plotRect(i);
        const v = makeVisitor(pick(rng, options), rng, nextId++, { x: pr.cx, y: pr.cy }, { creatures, visitors });
        visitors.push(v);
        plots[i] = null;
        log = addLog(log, a, `${v.name} the ${SPECIES[v.species].name} smelled the ${CROPS[crop.kind].name.toLowerCase()}`, "visit");
      }

      // Now and then something wanders in on its own (the only way to meet some creatures).
      if (visitors.length === 0 && rng() < dt / 240) {
        const wild = openSpecies(w).filter(k => !SPECIES[k].starter);
        const v = makeVisitor(pick(rng, wild), rng, nextId++, { x: 300 + rng() * 500, y: 120 + rng() * 200 }, { creatures, visitors });
        visitors.push(v);
        log = addLog(log, a, `A wild ${SPECIES[v.species].name} wandered in!`, "visit");
      }

      return hatchXp({ ...w, ...ranchOut, day, dayTime: r2(dayTime), nextId, creatures, visitors, plots, log }, sim._hatched, a);
    }

    case "choose_starter": {
      if (!by || w.starters[by] || !SPECIES[a.species]?.starter) return w;
      const rng = rngFrom(a.r);
      const id = `c${w.nextId}`;
      const c = {
        id, species: a.species, name: freshName(rng, w), traits: rollTraits(a.species, rng),
        hunger: 90, happy: 70, bond: { [by]: 30 }, owner: by, follow: by, born: a.t, petAt: 0,
      };
      return {
        ...w, nextId: w.nextId + 1,
        creatures: { ...w.creatures, [id]: arrive(w, c, a) },
        starters: { ...w.starters, [by]: id },
        log: addLog(w.log, a, `picked ${c.name} the ${SPECIES[c.species].name}`, "starter"),
      };
    }

    case "plant": {
      if (!(a.i >= 0 && a.i < w.plots.length) || w.plots[a.i] || !CROPS[a.kind]) return w;
      const plots = w.plots.slice();
      plots[a.i] = { kind: a.kind, at: a.t - CROPS[a.kind].grow * cropHeadStart(w), by };   // the Town's Clock Tower: crops start a little way grown
      return { ...w, plots };
    }

    case "harvest": {
      const crop = w.plots[a.i];
      if (!crop || CROPS[crop.kind].type !== "food" || growth(crop, a.t) < 1) return w;
      const plots = w.plots.slice();
      plots[a.i] = null;
      const k = crop.kind;
      return { ...w, plots, food: { ...w.food, [k]: (w.food[k] || 0) + CROPS[k].yield } };
    }

    // Holding "offer" next to a visitor. s = seconds held since the last offer.
    case "offer": {
      const idx = w.visitors.findIndex(v => v.id === a.vid);
      if (idx < 0 || !by) return w;
      const v = w.visitors[idx];
      const sp = SPECIES[v.species];
      const hasFav = (w.food[sp.food] || 0) > 0;
      const pers = v.traits.personality;
      const mult = pers === "shy" ? 0.7 : pers === "bold" ? 1.4 : pers === "grumpy" ? 0.8 : 1;
      const add = (100 / (hasFav ? BEFRIEND_SECS.withFood : BEFRIEND_SECS.withoutFood)) * clamp(Number(a.s) || 0, 0, 1) * mult;
      const helpers = { ...v.helpers, [by]: r2((v.helpers[by] || 0) + add) };
      const trust = r2(v.trust + add);

      if (trust < 100) {
        const visitors = w.visitors.slice();
        visitors[idx] = { ...v, trust, helpers, heldAt: a.t };       // being befriended right now: it won't wander off
        return { ...w, visitors };
      }

      // Befriended! Whoever helped most becomes its person; every helper gets some bond.
      const total = Object.values(helpers).reduce((s, n) => s + n, 0) || 1;
      const owner = Object.entries(helpers).sort((x, y) => y[1] - x[1])[0][0];
      const bond = {};
      for (const [uid, amt] of Object.entries(helpers)) bond[uid] = Math.round(20 + 30 * (amt / total));
      const id = `c${w.nextId}`;
      const c = {
        id, species: v.species, name: v.name, traits: v.traits,
        hunger: 60, happy: 55, bond, owner, follow: null, born: a.t, petAt: 0,
      };
      const food = hasFav ? { ...w.food, [sp.food]: w.food[sp.food] - 1 } : w.food;
      return {
        ...w, food, nextId: w.nextId + 1,
        visitors: w.visitors.filter(x => x.id !== v.id),
        creatures: { ...w.creatures, [id]: arrive(w, c, a) },
        log: addLog(w.log, { ...a, by: owner }, `befriended ${c.name} the ${sp.name}!`, "catch"),
      };
    }

    // Rushing up to a visitor scares it.
    case "spook": {
      const idx = w.visitors.findIndex(v => v.id === a.vid);
      if (idx < 0) return w;
      const v = w.visitors[idx];
      if (v.traits.personality === "sleepy" || v.trust <= 0) return w;
      const visitors = w.visitors.slice();
      visitors[idx] = { ...v, trust: r2(Math.max(0, v.trust - 20)) };
      return { ...w, visitors };
    }

    case "feed": {
      const c = w.creatures[a.cid];
      if (!c || !by) return w;
      const fav = SPECIES[c.species].food;
      let foodKey = (w.food[fav] || 0) >= 1 ? fav : STORE_ITEMS.find(k => (w.food[k] || 0) >= 1);
      if (!foodKey || c.hunger >= FEED_BELOW) return w;          // not hungry → don't waste food
      const loved = foodKey === fav;
      const grumpy = c.traits.personality === "grumpy";
      const next = {
        ...c,
        hunger: r2(Math.min(100, c.hunger + (loved ? 45 : 30))),
        happy: r2(Math.min(100, c.happy + (loved ? 12 : 4) * (grumpy ? 0.6 : 1))),
        bond: { ...c.bond, [by]: Math.min(100, (c.bond[by] || 0) + 5) },
      };
      return { ...w, food: { ...w.food, [foodKey]: w.food[foodKey] - 1 }, creatures: { ...w.creatures, [c.id]: next } };
    }

    case "pet": {
      const c = w.creatures[a.cid];
      if (!c || !by || a.t - (c.petAt || 0) < PET_COOLDOWN_MS) return w;
      const playful = c.traits.personality === "playful";
      const next = {
        ...c, petAt: a.t,
        happy: r2(Math.min(100, c.happy + (playful ? 12 : 8))),
        bond: { ...c.bond, [by]: Math.min(100, (c.bond[by] || 0) + (playful ? 5 : 3)) },
        ...(c.grow != null ? { grow: Math.min(0.999, c.grow + PET_GROW) } : {}),   // babies grow when you play with them
      };
      return { ...w, creatures: { ...w.creatures, [c.id]: next } };
    }

    // Bring a creature home from a run (e.g. Critter Stampede). It joins the pen as yours.
    case "adopt": {
      if (!by || !SPECIES[a.species]) return w;
      const rng = rngFrom(a.r);
      const id = `c${w.nextId}`;
      const traits = {
        hue: Number.isFinite(a.hue) ? ((Math.round(a.hue) % 360) + 360) % 360 : SPECIES[a.species].hue,
        size: Number.isFinite(a.size) ? clamp(r2(a.size), 0.7, 1.4) : 1,
        personality: pick(rng, Object.keys(PERSONALITIES)),
        ...(a.rare ? { rare: true } : {}),
      };
      const c = {
        id, species: a.species, name: freshName(rng, w), traits,
        hunger: 70, happy: 70, bond: { [by]: 40 }, owner: by, follow: null, born: a.t, petAt: 0,
      };
      return {
        ...w, nextId: w.nextId + 1,
        creatures: { ...w.creatures, [id]: arrive(w, c, a) },
        log: addLog(w.log, a, `brought ${c.name} the ${a.rare ? "golden " : ""}${SPECIES[c.species].name} home from a run!`, "catch"),
      };
    }

    // Beat a Critter Stampede level — unlocks the next one for this farm (both players).
    case "run_won": {
      if (!["easy", "medium", "hard"].includes(a.level)) return w;
      const beaten = w.runsBeaten || {};
      if (beaten[a.level]) return w;
      return {
        ...w, runsBeaten: { ...beaten, [a.level]: true },
        log: addLog(w.log, a, `beat Critter Stampede on ${a.level}!`, "catch"),
      };
    }

    // Critter Stampede rewards (sent once by the run host): coins, the goods the
    // herd made, and the Goop King's egg.
    case "run_loot": {
      if (!by || !["easy", "medium", "hard"].includes(a.level)) return w;
      const x = { ...w, food: { ...w.food }, market: { ...w.market } };
      // the crew comes home with some Fight practice (3× the run time)
      const back = new Set([...(a.crew || []), ...(w.stampede?.cids || [])]);
      if (back.size) {
        x.creatures = { ...w.creatures };
        for (const id of back) {
          const c = x.creatures[id];
          if (!c || c.away !== "stampede") continue;
          const nc = { ...c, skills: { ...c.skills }, xp: { ...(c.xp || {}) }, away: false, resting: false };
          if ((a.crew || []).includes(id)) addSkillXp(nc, "fight", Math.min(4800, Math.max(0, Number(a.secs) || 0) * 4) * (1 + townBonus(w, "arena")));   // ~4 min of practice a minute
          x.creatures[id] = nc;
        }
        x.stampede = null;
      }
      if (!(Number(a.coins) > 0) && !Object.keys(a.goods || {}).length && !a.egg) return { ...x, log: addLog(w.log, a, "The Stampede crew came home", "info") };
      for (const [k, n] of Object.entries(a.goods || {})) if (ITEMS[k] && n > 0) store(x, k, Math.min(5000, Math.floor(n)), null);
      x.coins = Math.round((x.coins + Math.max(0, Math.min(5000, Number(a.coins) || 0))) * 100) / 100;
      let log = w.log, nextId = w.nextId;
      if (RARITY.includes(a.egg)) {
        const rng = rngFrom(((Number(a.r) || 0.5) * 6.1 + nextId * 0.19) % 1);
        x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(a.egg, rng, openSpecies(w)), by, name: freshName(rng, w) }];
        log = addLog(log, a, `brought home a ${RARITY_INFO[a.egg].name.toLowerCase()} egg from Critter Stampede! (put it in a Hatchery)`, "catch");
      }
      const goodsN = Object.values(a.goods || {}).reduce((s, n) => s + (Number(n) || 0), 0);
      log = addLog(log, a, `Critter Stampede paid out ${Math.round(Number(a.coins) || 0)} coins and ${goodsN} goods`, "catch");
      return { ...x, nextId, log };
    }

    // Your Stampede crew: up to 3 of your own grown-ups that start runs in your herd.
    case "set_crew": {
      if (!by) return w;
      const cids = (a.cids || []).filter(id => { const c = w.creatures[id]; return c && canManage(c, by) && c.grow == null; }).slice(0, 3);
      return { ...w, crew: { ...(w.crew || {}), [by]: cids } };
    }
    // ── The Gauntlet ─────────────────────────────────────────────────────────
    // A run started: up to 3 of your grown-ups are away (no farm work) until gauntlet_end.
    // In co-op the partner sends their own (coop: true) and they join the run that just started.
    // ── Expeditions ──
    case "exp_go": {
      if (!by || !ZONES[a.zone] || !FOODS.includes(a.food)) return w;
      const free = (id) => { const c = w.creatures[id]; return c && canManage(c, by) && !c.away && !c.nest && c.grow == null && !c.hurt; };
      const fighters = [...new Set(a.fighters || [])].filter(free).slice(0, FIGHTERS);
      const hauler = a.hauler && free(a.hauler) && !fighters.includes(a.hauler) ? a.hauler : null;
      const packed = Math.max(0, Math.min(PACK_MAX, Math.floor(Number(a.packed) || 0), Math.floor(w.food?.[a.food] || 0)));
      if (!fighters.length || packed < fighters.length) return w;
      const id = `x${w.nextId}`;
      const exp = newExpedition({ id, by, zone: a.zone, fighters, hauler, food: a.food, packed, mode: a.mode, t: a.t, seed: Math.floor((Number(a.r) || 0.5) * 4294967295), creatures: w.creatures });
      if (hasPerk(w, by, "rations")) exp.thrift = true;
      if (projectDone(w, "lighthouse")) exp.light = true;
      const creatures = { ...w.creatures };
      for (const cid of [...fighters, ...(hauler ? [hauler] : [])]) creatures[cid] = { ...creatures[cid], away: "expedition", resting: false, follow: null };
      return { ...w, creatures, food: { ...w.food, [a.food]: w.food[a.food] - packed }, nextId: w.nextId + 1, expeditions: [...(w.expeditions || []), exp],
        log: addLog(w.log, a, `sent ${fighters.map(i => creatures[i].name).join(", ")}${hauler ? ` (with ${creatures[hauler].name} hauling)` : ""} to ${ZONES[a.zone].name} with ${packed} ${ITEMS[a.food].name.toLowerCase()}`, "info") };
    }
    case "exp_recall": return withExp(w, a, (e) => { endExpedition(e, "home", a.t); });
    case "exp_mode": return withExp(w, a, (e) => { if (a.mode !== "push" && a.mode !== "hold") return false; e.mode = a.mode; });
    case "exp_back": return withExp(w, a, (e) => { if (e.depth <= 0) return false; e.depth--; e.mode = "hold"; e.log = [`Backed up to level ${e.depth + 1} (holding there).`, ...e.log].slice(0, 8); });   // hold, or it would just push deeper again
    // Someone's watching: the fights wait for them (they keep this fresh every few seconds).
    case "exp_watch": return withExp(w, a, (e) => { e.watch = a.off ? null : { by, until: a.t + 15000 }; });
    case "exp_skip": return withExp(w, a, (e) => { if (!e.watch || e.watch.by !== by || e.nextAt <= a.t) return false; e.nextAt = a.t; });
    // A fight the watcher played live.
    case "exp_fight": return withExp(w, a, (e, ctx) => {
      if (!e.watch || e.watch.by !== by || a.n !== e.fights || a.t < e.nextAt - 5000) return false;
      const hp = {};
      for (const cid of e.fighters) hp[cid] = Math.max(0, Math.min(1, Number(a.hp?.[cid]) || 0));
      applyFight(e, { won: !!a.won, hp, secs: a.secs }, Math.min(e.nextAt, a.t), ctx.creatures);
    });
    case "postcard_seen": {
      const pc = (w.postcards || []).find(x => x.id === a.id);
      if (!pc || (by && pc.by !== by)) return w;
      return { ...w, postcards: w.postcards.filter(x => x.id !== a.id) };
    }

    case "gauntlet_go": {
      if (!by) return w;
      const joining = a.coop && w.gauntlet && w.gauntlet.by !== by && a.t - w.gauntlet.at < 2 * 60 * 1000;
      if (a.coop ? !joining : w.gauntlet) return w;      // a co-op join only ever adds to the host's run, never starts one
      const ids = [...new Set(a.cids || [])].filter(id => { const c = w.creatures[id]; return c && canManage(c, by) && !c.away && !c.nest && c.grow == null && !c.hurt; }).slice(0, 3);
      if (!ids.length) return w;
      const creatures = { ...w.creatures };
      for (const id of ids) creatures[id] = { ...creatures[id], away: "gauntlet", resting: false };
      const gauntlet = joining ? { ...w.gauntlet, cids: [...w.gauntlet.cids, ...ids].slice(0, 6) } : { at: a.t, cids: ids, by };
      return { ...w, creatures, gauntlet, log: addLog(w.log, a, `took ${ids.map(id => creatures[id].name).join(", ")} into the Gauntlet`, "info") };
    }
    // A run ended (won, lost or left): the team comes home with Fight practice; coins, Medals and maybe an egg.
    case "gauntlet_end": {
      if (!w.gauntlet || (by && w.gauntlet.by !== by)) return w;
      const fightsWon = Math.max(0, Math.min(3, Math.floor(Number(a.fightsWon) || 0)));
      const bonuses = Math.max(0, Math.min(fightsWon, Math.floor(Number(a.bonuses) || 0)));
      const won = !!a.won && fightsWon === 3;
      const played = Math.min(3, fightsWon + (won || a.quit ? 0 : 1));
      const creatures = { ...w.creatures };
      let log = w.log, nextId = w.nextId;
      const back = new Map((a.team || []).map(m => [m.cid, m]));
      for (const id of w.gauntlet.cids) {
        const c0 = creatures[id];
        if (!c0) continue;
        const m = back.get(id) || {};
        const c = { ...c0, away: false, happy: Math.max(0, Math.min(100, (c0.happy || 0) + (won ? 6 : m.down ? -5 : 0))) };
        for (const line of addSkillXp(c, "fight", FIGHT_XP_SECS * played * (1 + townBonus(w, "arena")))) log = addLog(log, a, line, "catch");
        creatures[id] = c;
      }
      const coins = GAUNTLET_COINS[fightsWon] + BONUS_COINS * bonuses;
      const medals = bonuses + (won ? MEDALS_FOR_WIN : 0);
      const x = { ...w, creatures, gauntlet: null, coins: Math.round((w.coins + coins) * 100) / 100, medals: (w.medals || 0) + medals, gauntletWins: (w.gauntletWins || 0) + (won ? 1 : 0), gauntletBest: Math.max(w.gauntletBest || 0, won ? 3 + bonuses : fightsWon) };
      if (won) {
        const rarity = gauntletEgg(bonuses, !w.gauntletWins);
        const rng = rngFrom(((Number(a.r) || 0.5) * 5.3 + nextId * 0.23) % 1);
        x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(rarity, rng, openSpecies(w)), by, name: freshName(rng, w) }];
        log = addLog(log, a, `beat the Gauntlet! +${coins} coins, ${medals} Medal${medals === 1 ? "" : "s"} and a ${RARITY_INFO[rarity].name.toLowerCase()} egg`, "catch");
      } else {
        log = addLog(log, a, `came back from the Gauntlet after ${fightsWon} win${fightsWon === 1 ? "" : "s"}${coins ? ` (+${coins} coins${medals ? `, ${medals} Medal${medals === 1 ? "" : "s"}` : ""})` : ""}`, "info");
      }
      return teamUp({ ...x, nextId, log }, w.gauntlet.cids, TEAM_SECS.gauntlet * Math.max(1, played), a);
    }
    // ── The Story (story/) ──
    // How far the farm has got in the current chapter (only ever goes forward).
    case "story_at": {
      if (!by) return w;
      const ch = Math.max(1, Math.floor(Number(a.ch) || 1)), at = Math.max(0, Math.floor(Number(a.at) || 0));
      if (!hasChapter(ch)) return w;
      const cur = w.story || { ch: 1, at: 0, cleared: {} };
      if (ch > (cur.ch || 1) + 1 || (ch > (cur.ch || 1) && (cur.at || 0) < chapterOf(cur.ch || 1).steps.length)) return w;   // a new chapter opens only after the last one's done
      if (ch < (cur.ch || 1) || (ch === (cur.ch || 1) && at <= (cur.at || 0))) return w;
      const steps = chapterOf(ch).steps.length;
      return { ...w, story: { ...cur, ch, at: Math.min(at, steps) } };
    }
    // A Story battle ended: Fight practice for the team; the first win pays its reward
    // (coins, goods, maybe an egg) and moves the story on; replays pay 30%.
    case "story_done": {
      if (!by) return w;
      const f = findBattle(a.bid);
      if (!f) return w;
      const cur = w.story || { ch: 1, at: 0, cleared: {} };
      const won = !!a.won, first = won && !cur.cleared?.[a.bid];
      const share = first ? 1 : replayPay(replayScale([...new Set(a.cids || [])].slice(0, 4).map(id => w.creatures[id]), f.b));   // replays: half, more for tougher goop
      const creatures = { ...w.creatures };
      let log = w.log, nextId = w.nextId;
      for (const id of [...new Set(a.cids || [])].slice(0, 4)) {
        const c0 = creatures[id];
        if (!c0) continue;
        const c = { ...c0, skills: { ...c0.skills }, xp: { ...(c0.xp || {}) } };
        for (const line of addSkillXp(c, "fight", STORY_XP_SECS * (won ? 1 : 0.4) * (1 + townBonus(w, "arena")))) log = addLog(log, a, line, "catch");   // the Town's Arena
        creatures[id] = c;
      }
      const x = { ...w, creatures };
      if (won) {
        const R = f.b.reward || {};
        x.coins = Math.round((w.coins + Math.round((R.coins || 0) * share)) * 100) / 100;
        x.food = { ...w.food };
        for (const [k, n] of Object.entries(R.goods || {})) store(x, k, Math.max(1, Math.round(n * share)), null, "story");
        if (first && R.egg) {
          const rng = rngFrom(((Number(a.r) || 0.5) * 3.7 + nextId * 0.19) % 1);
          x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(R.egg, rng, openSpecies(w)), by, name: freshName(rng, w) }];
        }
        const idx = f.ch.steps.findIndex(s => s.battle?.id === a.bid);
        const at = f.ch.n === (cur.ch || 1) ? Math.max(cur.at || 0, idx + 1) : cur.at || 0;
        x.story = { ...cur, at, cleared: { ...(cur.cleared || {}), [a.bid]: true } };
        log = addLog(log, a, `${first ? "won" : "replayed"} "${f.b.name}" in the Story: +${Math.round((R.coins || 0) * share)} coins${first && R.egg ? ` and a ${RARITY_INFO[R.egg].name.toLowerCase()} egg` : ""}`, "catch");
      }
      return { ...x, nextId, log };
    }

    // Medal Shop.
    case "medal_buy": {
      const item = MEDAL_SHOP[a.item];
      if (!by || !item || (w.medals || 0) < item.cost) return w;
      const x = { ...w, medals: w.medals - item.cost };
      let nextId = w.nextId, log;
      if (item.egg) {
        const rng = rngFrom(((Number(a.r) || 0.5) * 3.7 + nextId * 0.31) % 1);
        x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(item.egg, rng, openSpecies(w)), by, name: freshName(rng, w) }];
        log = addLog(w.log, a, `traded ${item.cost} Medals for a ${item.name.toLowerCase()} (put it in a Hatchery)`, "catch");
      } else if (a.item === "pen") {
        x.penSlots = (w.penSlots || 4) + 1;
        log = addLog(w.log, a, `traded ${item.cost} Medals for a pen spot`, "catch");
      }
      return { ...x, nextId, log };
    }

    // A Stampede run started: the crew is out (no farm work) until run_loot brings them back.
    case "stampede_go": {
      if (!by) return w;
      const ids = (a.cids || []).filter(id => { const c = w.creatures[id]; return c && (!c.away || c.away === "stampede") && !c.nest && c.grow == null; });
      if (!ids.length) return w;
      const creatures = { ...w.creatures };
      for (const id of ids) creatures[id] = { ...creatures[id], away: "stampede", resting: false };
      const cids = [...new Set([...(w.stampede?.cids || []), ...ids])];
      return { ...w, creatures, stampede: { at: a.t, cids } };
    }

    // ── Ranch actions ────────────────────────────────────────────────────────
    // Give a creature a job (or none). Your own creatures, or ones that trust you.
    case "set_job": {
      const c = w.creatures[a.cid];
      if (!c || !by || !canManage(c, by) || c.grow != null || c.nest) return w;     // babies can't work; nesting parents are busy
      const job = a.job && JOBS[a.job] && !JOBS[a.job].hidden ? a.job : null;
      const station = job === "crafter" ? (w.workshops?.[a.station]?.level ? a.station : c.station && w.workshops?.[c.station]?.level ? c.station : Object.keys(w.workshops || {}).find(k => w.workshops[k].level)) : null;
      if (job === "crafter" && !station) return w;                 // no workshop to work at yet
      if (job === "defender" && !w.buildings?.dummy) return w;      // nothing to practice on
      if (job === "maker" && !w.buildings?.station) return w;       // nowhere to make things
      if (job && c.job !== job && jobCap(w, job) != null && jobCount(w, job) >= jobCap(w, job)) return w;   // full (Training Dummy / Crafting Station)
      if (c.job === job && (c.station || null) === (station || null)) return w;
      const next = { ...c, job, station, follow: job ? null : c.follow, work: 0 };
      return {
        ...w, creatures: { ...w.creatures, [c.id]: next },
        log: addLog(w.log, a, job === "crafter" ? `put ${c.name} to work at the ${WORKSHOPS[station].name}` : job ? `made ${c.name} a ${JOBS[job].name}` : `gave ${c.name} the day off`, "info"),
      };
    }

    // What a farmhand plants: "auto" (whichever food you have less of), "berry" or "carrot".
    case "set_plant": {
      const c = w.creatures[a.cid];
      if (!c || !by || !canManage(c, by) || !["auto", "berry", "carrot"].includes(a.plant)) return w;
      if ((c.plant || "auto") === a.plant) return w;
      return { ...w, creatures: { ...w.creatures, [c.id]: { ...c, plant: a.plant } } };
    }

    // Put something toward the current Farm Project (projects.js).
    case "project_give": {
      const p = currentProject(w), k = a.need;
      if (!by || !p || !p.needs[k] || k === "ribbons") return w;
      const n = Math.min(p.needs[k] - givenTo(w, k), haveFor(w, k));
      if (n <= 0) return w;
      let x = { ...w };
      if (k === "coins") x.coins = Math.round((w.coins - n) * 100) / 100;
      else if (k === "medals") x.medals = (w.medals || 0) - n;
      else if (k === "epicEggs") {
        let left = n;
        const order = (w.eggs || []).filter(e => e.rarity === "epic").concat((w.eggs || []).filter(e => e.rarity === "legendary"));
        const drop = new Set(order.slice(0, left).map(e => e.id)); left = 0;
        x.eggs = w.eggs.filter(e => !drop.has(e.id));
      } else x.food = { ...w.food, [k]: (w.food[k] || 0) - n };
      x.projects = { done: [...(w.projects?.done || [])], given: { ...(w.projects?.given || {}), [k]: givenTo(w, k) + n } };
      x.log = addLog(w.log, a, `put ${k === "coins" ? n : n + " " + needName(k)}${k === "coins" ? " coins" : ""} toward the ${p.name}`, "info");
      return projectReady(x, p) ? finishProject(x, p, a) : x;
    }

    // Pick one of the perks you've been offered (farmer.js).
    case "perk_pick": {
      if (!by) return w;
      const x = pickPerk(w, by, a.perk, a.r);
      return x ? { ...x, log: addLog(w.log, a, `took the ${PERKS[a.perk].name} perk`, "catch") } : w;
    }

    // ── Hats (hats.js) ──
    case "hat_make": {
      const H = HATS[a.hat];
      if (!by || !H || !w.buildings?.hatmaker) return w;
      if (H.max && hatsMade(w, a.hat) >= H.max) return w;
      if (H.perFarmer && w.crowns?.[by]) return w;                 // one Crown per farmer
      if ((w.coins || 0) < H.coins || (w.medals || 0) < (H.medals || 0) || !hasGoods(w, H.needs)) return w;
      const food = { ...w.food };
      for (const [k, n] of Object.entries(H.needs)) food[k] -= n;
      return { ...w, food, coins: Math.round((w.coins - H.coins) * 100) / 100, medals: (w.medals || 0) - (H.medals || 0), hats: { ...(w.hats || {}), [a.hat]: (w.hats?.[a.hat] || 0) + 1 },
        ...(H.perFarmer ? { crowns: { ...(w.crowns || {}), [by]: true } } : {}),
        log: addLog(w.log, a, a.hat === "crown" ? "made the Golden Crown!" : `made a ${H.name}`, "catch") };
    }
    // Put a hat on (from the wardrobe) or take it off (hat: null). The old hat goes back in the wardrobe.
    case "hat_wear": {
      const c = w.creatures[a.cid];
      if (!by || !c || !canManage(c, by) || c.grow != null) return w;
      const old = hatOf(c), hat = a.hat || null;
      if (hat === old) return w;
      if (hat && (!HATS[hat] || (w.hats?.[hat] || 0) < 1)) return w;
      const hats = { ...(w.hats || {}) };
      if (hat) hats[hat] -= 1;
      if (old) hats[old] = (hats[old] || 0) + 1;
      const { hat: _drop, ...rest } = c.traits || {};
      return { ...w, hats, creatures: { ...w.creatures, [c.id]: { ...c, traits: hat ? { ...rest, hat } : rest } },
        log: addLog(w.log, a, hat ? `put the ${HATS[hat].name} on ${c.name}` : `took ${c.name}'s ${HATS[old].name} off`, "info") };
    }

    // ── The Creature Sanctuary: retire a creature (it leaves the farm's lists and
    // frees its spot, but keeps everything) and bring it back any time. ──
    case "retire": {
      const c = w.creatures[a.cid];
      if (!by || !c || !w.buildings?.sanctuary || c.owner !== by || c.grow != null || c.away || c.nest || Object.values(w.starters || {}).includes(c.id)) return w;   // starters stay on the farm
      const { [c.id]: _gone, ...creatures } = w.creatures;
      for (const id of Object.keys(creatures)) if (creatures[id].follow == null && creatures[id].station === c.id) creatures[id] = { ...creatures[id], station: null };
      const hats = { ...(w.hats || {}) }, hat = hatOf(c);
      if (hat) hats[hat] = (hats[hat] || 0) + 1;                   // its hat goes back in the wardrobe
      const { hat: _h, ...traits } = c.traits || {};
      const rested = { ...c, traits, job: null, station: null, follow: null, housed: false, prevJob: null, work: 0, friends: {}, retiredAt: a.t };
      return forget({ ...w, creatures, hats, sanctuary: { ...(w.sanctuary || {}), [c.id]: rested }, log: addLog(w.log, a, `${c.name} retired to the Sanctuary`, "info") }, c.id);   // friendships end (frees friend spots)
    }
    case "unretire": {
      const c = w.sanctuary?.[a.cid];
      if (!by || !c || c.owner !== by) return w;
      const { [c.id]: _back, ...sanctuary } = w.sanctuary;
      const housed = housedCount(w) < homeSpots(w);
      return { ...w, sanctuary, creatures: { ...w.creatures, [c.id]: { ...c, housed, retiredAt: undefined, happy: Math.max(c.happy ?? 70, 70) } },
        log: addLog(w.log, a, `${c.name} came back from the Sanctuary${housed ? "" : " (waiting in the meadow for a spot)"}`, "info") };
    }

    // "Hat everyone": your hatless creatures each get their type's hat (spares
    // first, then new ones), as many as you can afford, in order (hats.js).
    case "hat_all": {
      if (!by) return w;
      const { list, afford } = planHatAll(w, by);
      if (!afford) return w;
      let coins = w.coins || 0;
      const hats = { ...(w.hats || {}) }, food = { ...(w.food || {}) }, creatures = { ...w.creatures };
      for (const p of list.slice(0, afford)) {
        if (p.make) { const H = HATS[p.hat]; coins -= H.coins; for (const [k, n] of Object.entries(H.needs)) food[k] -= n; }
        else hats[p.hat] -= 1;
        const c = creatures[p.cid];
        creatures[p.cid] = { ...c, traits: { ...(c.traits || {}), hat: p.hat } };
      }
      return { ...w, coins: Math.round(coins * 100) / 100, hats, food, creatures, log: addLog(w.log, a, `put hats on ${afford} creature${afford === 1 ? "" : "s"}`, "info") };
    }

    // Two creatures part ways: no longer friends, and they start over from nothing.
    case "part_ways": {
      const c = w.creatures[a.cid], o = w.creatures[a.other];
      if (!by || !c || !o || !canManage(c, by) || !c.friends?.[o.id]) return w;
      return { ...partWays(w, c.id, o.id), log: addLog(w.log, a, `helped ${c.name} and ${o.name} part ways`, "info") };
    }

    // Top up the feeding trough from storage (by hand — Feeders do this automatically).
    case "fill_trough": {
      if (!by) return w;
      const cap = troughCap(w);
      const food = { ...w.food }, trough = { ...w.trough };
      let room = cap - STORE_ITEMS.reduce((n, k) => n + (trough[k] || 0), 0), moved = 0;
      while (room > 0) {
        const k = STORE_ITEMS.slice().sort((x, y) => (trough[x] || 0) - (trough[y] || 0)).find(x => (food[x] || 0) >= 1);
        if (!k) break;
        food[k] -= 1; trough[k] = (trough[k] || 0) + 1; room--; moved++;
      }
      if (!moved) return w;
      return { ...w, food, trough };
    }

    // Sell food for coins. n = -1 sells it all.
    // Sell items at their (fixed) price.
    case "sell": {
      const k = a.kind;
      if (!by || !ITEMS[k]) return w;
      const have = Math.floor(w.food[k] || 0);
      const n = a.n === -1 ? have : Math.max(0, Math.min(have, Math.floor(Number(a.n) || 0)));
      if (!n) return w;
      const x = { coins: w.coins, market: { ...w.market } };
      const got = sellNow(x, k, n);
      return {
        ...w, food: { ...w.food, [k]: (w.food[k] || 0) - n }, coins: Math.round(x.coins * 100) / 100, market: x.market,
        log: addLog(w.log, a, `sold ${n} ${ITEMS[k].name.toLowerCase()} for ${fmtCoins(got)} coins`, "info"),
      };
    }

    // Buy food or creature goods at double the market price (for things your creatures don't make).
    case "buy": {
      const k = a.kind;
      if (!by || !canBuy(k)) return w;
      const room = Math.floor(capFor(w, k) - (w.food[k] || 0));
      const price = buyPriceOf(w, k);
      const n = Math.max(0, Math.min(room, Math.floor(Number(a.n) || 0), Math.floor(w.coins / price)));
      if (!n) return w;
      return {
        ...w, food: { ...w.food, [k]: (w.food[k] || 0) + n }, coins: Math.round((w.coins - n * price) * 100) / 100,
        log: addLog(w.log, a, `bought ${n} ${ITEMS[k].name.toLowerCase()} for ${fmtCoins(n * price)} coins`, "info"),
      };
    }

    // Hauler rules: keep this many of an item (the rest gets sold), or keep: null = hands off.
    case "set_keep": {
      if (!by || !ITEMS[a.kind]) return w;
      const keep = { ...w.keep };
      if (a.keep == null) delete keep[a.kind];
      else keep[a.kind] = Math.max(0, Math.min(99999, Math.floor(Number(a.keep) || 0)));
      return { ...w, keep };
    }

    // Hand over items toward a contract (partial deliveries count).
    case "deliver": {
      const i = (w.contracts || []).findIndex(c => c.id === a.id);
      if (!by || i < 0 || w.contracts[i].until <= a.t) return w;
      const x = { food: { ...w.food }, coins: w.coins };
      const ct = { ...w.contracts[i] };
      const { given, done } = giveToContract(x, ct, Infinity);
      if (!given) return w;
      const contracts = w.contracts.slice();
      if (done) contracts.splice(i, 1); else contracts[i] = ct;
      return {
        ...w, food: x.food, coins: Math.round(x.coins * 100) / 100, contracts,
        contractAt: done ? Math.max(w.contractAt || 0, a.t + CONTRACT_GAP * 1000) : w.contractAt,
        log: addLog(w.log, a, done ? `finished a contract: ${ct.n} ${ITEMS[ct.item].name.toLowerCase()} for ${ct.reward} coins` : `delivered ${given} ${ITEMS[ct.item].name.toLowerCase()} (${ct.got}/${ct.n})`, done ? "catch" : "info"),
      };
    }

    // Build or upgrade a workshop (coins, plus bricks for the higher levels).
    case "ws_build": {
      const up = by && WORKSHOPS[a.key] ? nextWorkshop(w, a.key) : null;
      if (!up || w.coins < up.cost || !hasGoods(w, up.goods)) return w;
      const food = { ...w.food };
      for (const [k, n] of Object.entries(up.goods || {})) food[k] -= n;
      const cur = w.workshops?.[a.key] || { progress: 0, on: true };
      return {
        ...w, food, coins: Math.round((w.coins - up.cost) * 100) / 100,
        workshops: { ...w.workshops, [a.key]: { ...cur, level: up.level } },
        log: addLog(w.log, a, up.level === 1 ? `built the ${WORKSHOPS[a.key].name}` : `upgraded the ${WORKSHOPS[a.key].name} to level ${up.level}`, "catch"),
      };
    }

    // Pause / restart a workshop (so it stops using up its inputs).
    case "ws_toggle": {
      const st = w.workshops?.[a.key];
      if (!by || !st?.level) return w;
      return { ...w, workshops: { ...w.workshops, [a.key]: { ...st, on: st.on === false } } };
    }

    // Help out at a workshop by hand (walk mode) — anyone can, even with no Crafter.
    case "hand_craft": {
      const st = w.workshops?.[a.key];
      if (!by || !st?.level || st.progress >= 1) return w;
      if (missingInputs(w, WORKSHOPS[a.key].needs).length) return w;   // missing inputs (or only the creatures' food reserve left)
      const x = { ...w, food: { ...w.food }, coins: w.coins, market: { ...w.market }, workshops: { ...w.workshops, [a.key]: { ...st, progress: (st.progress || 0) + HAND_CRAFT } } };
      // crafting by hand: you carry the materials over yourself (no Hauler needed)
      if (x.workshops[a.key].progress >= 1) {
        const wst = x.workshops[a.key], stock = { ...(wst.stock || {}) };
        for (const [k, n] of Object.entries(WORKSHOPS[a.key].needs)) { const take = Math.max(0, n - (stock[k] || 0)); x.food[k] -= take; stock[k] = (stock[k] || 0) + take; }
        x.workshops[a.key] = { ...wst, stock };
      }
      const before = x.food[WORKSHOPS[a.key].makes] || 0;
      finishCrafts(x, a.key, null);
      const made = (x.food[WORKSHOPS[a.key].makes] || 0) > before;
      return { ...x, coins: Math.round(x.coins * 100) / 100, log: made ? addLog(w.log, a, `made ${ITEMS[WORKSHOPS[a.key].makes].name.toLowerCase()} by hand`, "catch") : w.log };
    }

    // Upgrade (or build) a ranch building with coins.
    case "upgrade": {
      const up = by ? nextUpgrade(w, a.key) : null;
      if (!up || w.coins < up.cost || !hasGoods(w, up.goods)) return w;
      const food = { ...w.food };
      for (const [k, n] of Object.entries(up.goods || {})) food[k] -= n;
      return {
        ...w, food, coins: Math.round((w.coins - up.cost) * 100) / 100, buildings: { ...w.buildings, [a.key]: up.level },
        ...(a.key === "yard" ? { yard: { ...yardOf(w), team: yardOf(w).team?.length ? yardOf(w).team : bestTeam(w), nextAt: a.t + 3 * 60000 } } : {}),   // a first team is picked for you; the first rival comes in 3 minutes
        log: addLog(w.log, a, up.level === 1 ? `built the ${BUILDINGS[a.key].name}${a.key === "yard" ? `. The first rival, ${rivalName(rivalFor(w))}, comes by in 3 minutes` : ""}` : `upgraded the ${BUILDINGS[a.key].name} to level ${up.level}`, "catch"),
      };
    }

    // Buy the next plot of land (home field first, then new land to the east, forever).
    case "buy_plot": {
      const cost = plotCost(w.plots.length + 1);
      if (!by || w.coins < cost) return w;
      return {
        ...w, coins: Math.round((w.coins - cost) * 100) / 100, plots: [...w.plots, null],
        log: addLog(w.log, a, `bought plot ${w.plots.length + 1} for ${cost} coins`, w.plots.length + 1 === PLOT_COUNT + 1 ? "catch" : "info"),
      };
    }

    // ── The Wilds ────────────────────────────────────────────────────────────
    // Setting off: the squad leaves the farm (frozen while away), rations come out of storage.
    case "wilds_go": {
      if (!by || w.wilds) return w;
      const ids = (a.squad || []).filter(id => w.creatures[id] && !w.creatures[id].away && !w.creatures[id].hurt).slice(0, 10);   // 4 picks + Defenders
      if (!ids.length) return w;
      const food = { ...w.food }, rations = {};
      for (const [k, n0] of Object.entries(a.rations || {})) {
        const n = Math.max(0, Math.min(Math.floor(Number(n0) || 0), Math.floor(food[k] || 0)));
        if (n && ITEMS[k]) { food[k] -= n; rations[k] = n; }
      }
      const creatures = { ...w.creatures };
      for (const id of ids) creatures[id] = { ...creatures[id], away: true, resting: false };
      return { ...w, food, creatures, wilds: { at: a.t, squad: ids, rations, by, mode: a.mode === "defend" ? "defend" : "wilds", tier: Math.max(0, Math.min(3, Number(a.tier) || 0)) }, log: addLog(w.log, a, a.mode === "defend" ? `stood guard at the Barn with ${ids.map(id => creatures[id].name).join(", ")}` : `set off into the Wilds with ${ids.map(id => creatures[id].name).join(", ")}`, "visit") };
    }
    // Coming home: loot, Fight XP, tired creatures, new friends.
    // ── Farm games ───────────────────────────────────────────────────────────
    // Market Rush: sold items leave storage; coins can't be more than the goods were worth ×3 + 200.
    case "market_end": {
      if (!by) return w;
      const food = { ...w.food };
      let worth = 0, n = 0;
      for (const [k, q0] of Object.entries(a.sold || {})) {
        if (!ITEMS[k]) continue;
        const q = Math.max(0, Math.min(Math.floor(Number(q0) || 0), Math.floor(food[k] || 0)));
        food[k] -= q; worth += ITEMS[k].price * q; n += q;
      }
      const coins = Math.max(0, Math.min(Number(a.coins) || 0, Math.round(worth * 3) + 200));
      const served = Math.max(0, Math.floor(Number(a.served) || 0));
      return {
        ...w, food, coins: Math.round((w.coins + coins) * 100) / 100,
        marketBest: Math.max(w.marketBest || 0, coins),
        log: addLog(w.log, a, n ? `ran the market stall: ${served} happy customer${served === 1 ? "" : "s"}, ${n} item${n === 1 ? "" : "s"} sold for ${Math.round(coins)} coins` : "opened the market stall, but nobody bought anything", "catch"),
      };
    }

    // Creature Fair: ribbons on the creature, coins, a happy creature and a bit of Care practice.
    case "fair_end": {
      if (!by) return w;
      const creatures = { ...w.creatures };
      let coins = 0, wins = 0, log = w.log;
      const OK = ["gold", "silver", "bronze", "green", "blue", "purple", "pink"];
      for (const e of (a.entries || []).slice(0, 2)) {
        const c0 = creatures[e.cid];
        if (!c0) continue;
        const ribbons = (e.ribbons || []).filter(r => OK.includes(r)).slice(0, 4);
        const c = { ...c0, happy: Math.min(100, (c0.happy || 0) + 15), ribbons: { ...(c0.ribbons || {}) } };
        for (const r of ribbons) c.ribbons[r] = (c.ribbons[r] || 0) + 1;
        for (const line of addSkillXp(c, "care", 20 * 60)) log = addLog(log, a, line, "catch");
        creatures[c.id] = c;
        coins += Math.max(0, Math.min(Number(e.coins) || 0, 200));
        if (e.place === 1) wins++;
        log = addLog(log, a, e.place === 1 ? `${c.name} won the Creature Fair!` : `${c.name} came ${e.place === 2 ? "2nd" : e.place === 3 ? "3rd" : e.place + "th"} at the Creature Fair`, "catch");
      }
      return { ...w, creatures, coins: Math.round((w.coins + coins) * 100) / 100, fairWins: (w.fairWins || 0) + wins, log };
    }

    // Critter Races: coins, a ribbon, a little Forage practice, best times per track.
    case "race_end": {
      if (!by) return w;
      const level = Math.max(0, Math.min(2, Number(a.level) || 0));
      const creatures = { ...w.creatures };
      let coins = 0, log = w.log, wins = 0;
      const raceBest = { ...(w.raceBest || {}) };
      for (const e of (a.entries || []).slice(0, 2)) {
        const c0 = creatures[e.cid];
        if (!c0) continue;
        const c = { ...c0, happy: Math.min(100, (c0.happy || 0) + 8), ribbons: { ...(c0.ribbons || {}) } };
        const rb = ["gold", "silver", "bronze", "green"].includes(e.ribbon) ? e.ribbon : "green";
        c.ribbons[rb] = (c.ribbons[rb] || 0) + 1;
        for (const line of addSkillXp(c, "forage", 10 * 60)) log = addLog(log, a, line, "catch");
        creatures[c.id] = c;
        coins += Math.max(0, Math.min(Number(e.coins) || 0, 200));
        const time = Number(e.time);
        if (Number.isFinite(time) && time > 10 && (!raceBest[level] || time < raceBest[level])) raceBest[level] = Math.round(time * 10) / 10;
        if (e.place === 1) wins++;
        log = addLog(log, a, e.place === 1 ? `${c.name} won the race!` : `${c.name} came ${e.place === 2 ? "2nd" : e.place === 3 ? "3rd" : e.place + "th"} in the race`, "catch");
      }
      return { ...w, creatures, coins: Math.round((w.coins + coins) * 100) / 100, raceBest, raceWins: (w.raceWins || 0) + wins, log };
    }

    // Hill Climb Rally: like the races, with Haul practice (they pull the cart) and best times per map.
    case "hill_end": {
      if (!by) return w;
      const map = Math.max(0, Math.min(9, Number(a.map) || 0));
      const creatures = { ...w.creatures };
      let coins = 0, log = w.log, wins = 0;
      const hillBest = { ...(w.hillBest || {}) };
      for (const e of (a.entries || []).slice(0, 2)) {
        const c0 = creatures[e.cid];
        if (!c0) continue;
        const c = { ...c0, happy: Math.min(100, (c0.happy || 0) + 8), ribbons: { ...(c0.ribbons || {}) } };
        const rb = ["gold", "silver", "bronze", "green"].includes(e.ribbon) ? e.ribbon : "green";
        c.ribbons[rb] = (c.ribbons[rb] || 0) + 1;
        for (const line of addSkillXp(c, "haul", 10 * 60)) log = addLog(log, a, line, "catch");
        creatures[c.id] = c;
        coins += Math.max(0, Math.min(Number(e.coins) || 0, 450));
        const time = Number(e.time);
        if (Number.isFinite(time) && time > 10 && (!hillBest[map] || time < hillBest[map])) hillBest[map] = Math.round(time * 10) / 10;
        if (e.place === 1) wins++;
        log = addLog(log, a, e.place === 1 ? `${c.name} won the Hill Climb Rally!` : `${c.name} came ${e.place === 2 ? "2nd" : e.place === 3 ? "3rd" : e.place + "th"} in the Hill Climb Rally`, "catch");
      }
      // finishing a track (any place) opens the next one, for both farmers
      const finished = (a.entries || []).slice(0, 2).some(e => creatures[e.cid] && Number.isFinite(Number(e.time)) && Number(e.time) > 10);
      const top = w.hillTop || 0, hillTop = finished && map === top ? Math.min(4, map + 1) : top;   // (only the newest open track counts)
      if (hillTop > top) log = addLog(log, a, `opened a new Hill Climb track!`, "catch");
      return { ...w, creatures, coins: Math.round((w.coins + coins) * 100) / 100, hillBest, hillTop, hillWins: (w.hillWins || 0) + wins, log };
    }
    // Buy a Hill Climb vehicle for the farm's garage (both farmers can drive it).
    case "hill_buy": {
      const car = { six: [200, "6-Wheeler"], rally: [200, "Rally Car"] }[a.v];
      if (!by || !car || w.hillCars?.[a.v] || (w.coins || 0) < car[0]) return w;
      return { ...w, coins: Math.round((w.coins - car[0]) * 100) / 100, hillCars: { ...(w.hillCars || {}), [a.v]: true }, log: addLog(w.log, a, `bought a ${car[1]} for Hill Climb Rally!`, "catch") };
    }

    case "wilds_end": {
      if (!w.wilds) return w;
      const x = { ...w, food: { ...w.food }, coins: w.coins, market: { ...w.market }, buildings: w.buildings };
      const creatures = { ...w.creatures };
      let log = w.log;
      const res = new Map((a.squad || []).map(s => [s.cid, s]));
      for (const id of w.wilds.squad) {
        const c0 = creatures[id];
        if (!c0) continue;
        const r = res.get(id) || { hp: 0.3, xp: 0 };
        const c = { ...c0, away: false, happy: Math.max(0, Math.min(100, c0.happy + (a.won ? 8 : -6))) };
        for (const line of addSkillXp(c, "fight", Math.max(0, Math.min(6 * 3600, Number(r.xp) || 0)) * (1 + townBonus(w, "arena")))) log = addLog(log, a, line, "catch");
        creatures[id] = c;
      }
      x.creatures = creatures;
      for (const [k, n] of Object.entries(a.rations || {})) if (ITEMS[k] && n > 0) store(x, k, Math.floor(n), null);      // uneaten rations come back
      for (const [k, n] of Object.entries(a.goods || {})) if (ITEMS[k] && n > 0) store(x, k, Math.floor(n), null);
      x.coins = Math.round((x.coins + Math.max(0, Math.min(5000, Number(a.coins) || 0))) * 100) / 100;
      let nextId = w.nextId;
      for (const f of (a.friends || []).slice(0, 4)) {
        if (!SPECIES[f.species]) continue;
        const rng = rngFrom(((Number(a.r) || 0.5) * 3.7 + nextId * 0.13) % 1);
        const id = `c${nextId++}`;
        const owner = f.by != null ? String(f.by) : by;
        const c = { id, species: f.species, name: freshName(rng, x), traits: { hue: Number.isFinite(f.hue) ? Math.round(f.hue) % 360 : SPECIES[f.species].hue, size: 1, personality: pick(rng, Object.keys(PERSONALITIES)), ...(f.rare ? { rare: true } : {}) },
          hunger: 60, happy: 70, bond: { [owner]: 40 }, owner, follow: null, born: a.t, petAt: 0 };
        x.creatures = { ...x.creatures, [id]: arrive(x, c, a) };
        log = addLog(log, a, `${c.name} the ${f.rare ? "golden " : ""}${SPECIES[f.species].name} came home from the Wilds!`, "catch");
      }
      const eggs = [...(x.eggs || [])];
      for (const e of (a.eggs || []).slice(0, 3)) {
        if (!RARITY.includes(e?.rarity)) continue;
        const rng = rngFrom(((Number(a.r) || 0.5) * 5.9 + nextId * 0.17) % 1);
        const egg = wildEgg(e.rarity, rng, openSpecies(w));
        eggs.push({ id: `e${nextId++}`, ...egg, by: e.by != null ? String(e.by) : by, name: freshName(rng, x) });
        log = addLog(log, a, `brought home a ${RARITY_INFO[e.rarity].name.toLowerCase()} wild egg! (put it in a Hatchery)`, "catch");
      }
      x.eggs = eggs;
      if (w.wilds.mode === "defend") {
        const tier = w.wilds.tier || 0;
        if (a.won) {
          x.peace = { until: a.t + PEACE_SECS * 1000, boost: PEACE_BOOST[tier] || PEACE_BOOST[0], tier };
          log = addLog(log, a, `kept the farm safe! Peaceful Night: everyone works ${Math.round((x.peace.boost - 1) * 100)}% faster for 2 hours`, "catch");
          if (!(w.defendBeaten || {})[tier]) {
            const F = DEFEND_FIRST[tier];
            x.defendBeaten = { ...(w.defendBeaten || {}), [tier]: true };
            x.penSlots = (x.penSlots || 4) + (F.pens || 0);
            if (F.plots) x.plots = [...(x.plots || []), ...Array(F.plots).fill(null)];
            if (F.coins) x.coins = Math.round((x.coins + F.coins) * 100) / 100;
            for (const [k, n] of Object.entries(F.goods || {})) store(x, k, n, null);
            log = addLog(log, a, `The neighbours say thank you: ${F.text}!`, "catch");
          }
        } else log = addLog(log, a, `couldn't hold the Barn this time (+${Math.round(Number(a.coins) || 0)} coins)`, "catch");
        return teamUp({ ...x, nextId, wilds: null, log }, w.wilds.squad, TEAM_SECS.wilds * 3, a);
      }
      log = addLog(log, a, a.won ? `came home from the Wilds victorious! (+${Math.round(Number(a.coins) || 0)} coins)` : `limped home from the Wilds (+${Math.round(Number(a.coins) || 0)} coins)`, "catch");
      return teamUp({ ...x, nextId, wilds: null, log }, w.wilds.squad, TEAM_SECS.wilds * (a.won ? 6 : 3), a);
    }

    // ── Pen spots ────────────────────────────────────────────────────────────
    // Give a creature a pen spot (if one is free) or send it out to the meadow.
    case "house": {
      const c = w.creatures[a.cid];
      if (!c || !by || !canManage(c, by)) return w;
      const want = a.on !== false;
      if (!!c.housed === want) return w;
      if (want && housedCount(w) >= homeSpots(w)) return w;
      return {
        ...w, creatures: { ...w.creatures, [c.id]: { ...c, housed: want, resting: false } },
        log: addLog(w.log, a, want ? `gave ${c.name} a pen spot` : `moved ${c.name} out to the meadow`, "info"),
      };
    }
    // Buy one more pen spot (shared by both players).
    case "buy_pen": {
      const price = penPrice(penSlots(w) + 1), cost = price.coins;
      if (!by || w.coins < cost || !hasGoods(w, price.goods)) return w;
      const food = { ...w.food };
      for (const [k, n] of Object.entries(price.goods)) food[k] -= n;
      return { ...w, food, coins: Math.round((w.coins - cost) * 100) / 100, penSlots: penSlots(w) + 1, log: addLog(w.log, a, `built pen spot ${penSlots(w) + 1} for ${penPriceText(w)}`, "info") };
    }
    // "Find a new home": the owner says goodbye to a creature for coins. Starters stay forever.
    // ── Hatcheries & eggs ─────────────────────────────────────────────────────
    case "build_hatchery": {
      const n = (w.hatcheries || []).length;
      const cost = n < HATCHERY_MAX && hatcheryCost(n);
      if (!by || !cost || w.coins < cost.coins || (cost.brick && (w.food.brick || 0) < cost.brick)) return w;
      const food = { ...w.food };
      if (cost.brick) food.brick -= cost.brick;
      return {
        ...w, food, coins: Math.round((w.coins - cost.coins) * 100) / 100,
        hatcheries: [...(w.hatcheries || []), { id: `h${n + 1}`, egg: null }],
        log: addLog(w.log, a, `built ${n ? "another" : "a"} Hatchery`, "info"),
      };
    }
    // Two creatures make an egg together. Both nest (no work) until it's laid.
    case "make_egg": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      const A = w.creatures[a.a], B = w.creatures[a.b];
      // co-op: one parent has to be yours (or trust you); the other can be anyone's on the farm
      if (!by || !h || !A || !B || ![A, B].some(c => canManage(c, by))) return w;
      const x = { ...w, creatures: { ...w.creatures, [A.id]: { ...A }, [B.id]: { ...B } }, hatcheries: w.hatcheries.map(y => ({ ...y })) };
      const hx = x.hatcheries.find(y => y.id === h.id);
      const lead = a.lead && w.buildings?.nursery && [A, B].some(c => genesOf(c).includes(a.lead)) ? a.lead : null;   // Nursery Garden
      if (!startEgg(x, hx, x.creatures[A.id], x.creatures[B.id], rngFrom(a.r), by, !!a.repeat, lead)) return w;
      const egg = hx.egg;
      return { ...x, log: addLog(w.log, a, `put ${A.name} and ${B.name} in a Hatchery together (${RARITY_INFO[egg.rarity].name.toLowerCase()} egg on the way)`, "info") };
    }
    // Claim a Sticker Book reward.
    case "claim_sticker": {
      const r = claimable(w).find(x => x.id === a.id);
      if (!by || !r) return w;
      const R = r.reward;
      const x = { ...w, food: { ...w.food }, market: { ...w.market }, stickerClaimed: { ...(w.stickerClaimed || {}), [r.id]: a.t }, perks: { ...(w.perks || {}) } };
      if (R.coins) x.coins = Math.round((x.coins + R.coins) * 100) / 100;
      if (R.pen) x.penSlots = penSlots(w) + R.pen;
      for (const [k, n] of Object.entries(R.goods || {})) store(x, k, n, null);
      if (R.gold) x.perks.gold = (x.perks.gold || 0) + R.gold;
      if (R.speed) x.perks.hatch = (x.perks.hatch || 0) + R.speed;
      let nextId = w.nextId;
      if (R.egg) {
        const rng = rngFrom(((Number(a.r) || 0.5) * 4.7 + nextId * 0.13) % 1);
        x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(R.egg, rng, openSpecies(w)), by, name: freshName(rng, w) }];
      }
      return { ...x, nextId, log: addLog(w.log, a, `claimed a Sticker Book reward: ${r.text}!`, "catch") };
    }
    // Warm an egg by hand (walk up to the Hatchery and tap): 5% along each tap.
    case "warm_egg": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      if (!by || !h?.egg) return w;
      const e = h.egg;
      if (e.stage === "laying" && e.progress >= 0.999) return w;
      return { ...w, hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, egg: { ...e, progress: Math.min(e.stage === "laying" ? 0.999 : 1, (e.progress || 0) + WARM_TAP) } } : x)) };
    }
    // Star / unstar a favorite (each farmer has their own).
    case "fav": return toggleFav(w, by, a.cid, a.on);

    // ── The questline (quests.js): claim a finished quest's reward (each player their own) ──
    case "quest_claim": {
      const Q = questById(a.id);
      if (!by || !Q) return w;
      const st = questState(w, by), row = st.list.find(r => r.quest.id === Q.id);
      if (!row || !row.done || row.claimed) return w;                // only quests in your current chapter
      const R = Q.reward || {};
      const x = { ...w, quests: { ...(w.quests || {}), [by]: { ...(w.quests?.[by] || {}), [Q.id]: a.t } } };
      if (R.coins) x.coins = Math.round(((w.coins || 0) + R.coins) * 100) / 100;
      if (R.medals) x.medals = (w.medals || 0) + R.medals;
      if (R.goods) { x.food = { ...w.food }; for (const [k, n] of Object.entries(R.goods)) store(x, k, n, null); }
      let nextId = w.nextId;
      if (R.egg) {
        const rng = rngFrom(((Number(a.r) || 0.5) * 5.3 + nextId * 0.13) % 1);
        x.eggs = [...(w.eggs || []), { id: `e${nextId++}`, ...wildEgg(R.egg, rng, openSpecies(w)), by, name: freshName(rng, w) }];
      }
      const done = QUESTS.filter(q => q.ch === Q.ch).every(q => q.id === Q.id || x.quests[by][q.id]);
      let log = addLog(w.log, a, `finished the quest "${Q.title}": ${rewardText(R)}`, "catch");
      if (done) log = addLog(log, a, `finished quest chapter ${Q.ch}: ${QCHAPTERS.find(c => c.n === Q.ch)?.title}!${Q.ch < QCHAPTERS.length ? " A new chapter is open." : " That's every quest!"}`, "catch");
      return { ...x, nextId, log };
    }

    // ── The Sparring Yard (yard/yard.js) ──
    case "yard_team": {                                     // the 4 creatures that fight the visiting rivals
      if (!by || !w.buildings?.yard) return w;
      const cids = [...new Set((a.cids || []).map(String))].filter(id => okForTeam(w.creatures[id])).slice(0, YARD_TEAM);
      const Y = yardOf(w);
      if (Y.fight) return w;                                  // not mid-fight
      return { ...w, yard: { ...Y, team: cids }, log: addLog(w.log, a, cids.length ? `picked the Yard team: ${cids.map(id => w.creatures[id].name).join(", ")}` : "cleared the Yard team", "info") };
    }
    case "yard_call": {                                     // ring the bell: the next rival comes right away
      const Y = yardOf(w);
      if (!by || !w.buildings?.yard || Y.fight || Y.manual || yardWhyNot(w)) return w;
      const at = a.t + CALL_SECS * 1000;
      if (Y.nextAt && Y.nextAt <= at && Y.nextAt > a.t) return w;
      return { ...w, yard: { ...Y, nextAt: at, calledAt: a.t, paused: false }, log: addLog(w.log, a, `rang the bell at the Sparring Yard: here comes ${rivalName(rivalFor(w))}!`, "info") };
    }
    case "yard_pause": {
      const Y = yardOf(w);
      if (!by || !w.buildings?.yard) return w;
      return { ...w, yard: { ...Y, paused: !!a.on }, log: addLog(w.log, a, a.on ? "paused the rival visits at the Sparring Yard" : "opened the Sparring Yard to rivals again", "info") };
    }
    case "yard_take": {                                     // fight the rival yourself (the Skirmish screen); a fight on the farm starts over
      const Y = yardOf(w);
      if (!by || !w.buildings?.yard || Y.manual) return w;
      const rv = Y.fight ? { ...RIVALS[Y.fight.rival], idx: Y.fight.rival, rematch: !!Y.fight.rematch } : rivalFor(w);
      return { ...w, yard: { ...Y, fight: null, manual: { by, at: a.t, rival: rv.idx, rematch: !!rv.rematch } }, log: addLog(w.log, a, `stepped into the ring to fight ${rivalName(rv)}`, "info") };
    }
    case "yard_leave": {                                    // left the fight-it-yourself screen before it finished
      const Y = yardOf(w);
      if (!Y.manual) return w;
      return { ...w, yard: { ...Y, manual: null, nextAt: a.t + 2 * 60000 } };
    }
    // the rival at the Yard, fought yourselves (skirmish/skirmishRoom.js, mode "rival")
    case "yard_done": {
      const Y = yardOf(w);
      if (!by || !Y.manual) return w;
      const R = RIVALS[Y.manual.rival], cur = rivalFor(w);
      const rv = cur.idx === Y.manual.rival && !!cur.rematch === !!Y.manual.rematch ? cur : { ...R, idx: Y.manual.rival, champ: false, rematch: !!Y.manual.rematch, power: R.pow || 1 };
      const cids = [...new Set((a.cids || []).map(String))].filter(id => w.creatures[id]).slice(0, YARD_TEAM);
      if (!cids.length) return { ...w, yard: { ...Y, manual: null, nextAt: a.t + 2 * 60000 } };
      const out = settleYard(w, { won: !!a.won, cids, rv, tMs: a.t, manual: true });
      let log = out.w.log;
      for (const msg of out.lines) log = addLog(log, { ...a, by: null }, msg, "catch");
      return { ...out.w, log };
    }
    // a Skirmish you played yourselves (skirmish/skirmishRoom.js): Fight practice for both teams
    case "skirmish_done": {
      if (!by) return w;
      const win = [...new Set((a.cidsWin || []).map(String))].slice(0, 8), lose = [...new Set((a.cidsLose || []).map(String))].filter(id => !win.includes(id)).slice(0, 8);
      if (!win.length || !lose.length) return w;
      const creatures = { ...w.creatures };
      let log = w.log;
      const pay = (id, secs) => {
        if (!creatures[id]) return;
        const c = { ...creatures[id] };
        for (const msg of addSkillXp(c, "fight", secs)) log = addLog(log, { ...a, by: null }, msg, "catch");
        creatures[id] = c;
      };
      const arena = 1 + townBonus(w, "arena");                       // the Town's Arena
      for (const id of win) pay(id, Math.round(SESSION_SECS * (a.upset ? 1.5 : 1) * arena));
      for (const id of lose) pay(id, Math.round(SESSION_SECS * 0.5 * arena));
      const who = (ids) => { const c = creatures[ids[0]]; return c ? `${c.name}'s team` : "a team"; };
      // farmer vs farmer: the Yard keeps score
      const Y = yardOf(w), pvp = { ...(Y.pvp || {}) };
      if (a.winner != null) pvp[String(a.winner)] = (pvp[String(a.winner)] || 0) + 1;
      return { ...w, creatures, yard: a.winner != null ? { ...Y, pvp } : w.yard, log: addLog(log, a, `sparred at the Yard: ${who(win)} beat ${who(lose)}${a.upset ? " (upset!)" : ""}`, "catch") };
    }
    // Name a creature (owner only, any time).
    // ── Late-game coin sinks (shop.js) ──
    // The Town: one more level for one of its buildings (shared by the farm)
    case "town_up": {
      const T = TOWN[a.k];
      if (!by || !T) return w;
      const lvl = townLevel(w, a.k), cost = townCost(a.k, lvl);
      if ((w.coins || 0) < cost) return w;
      return { ...w, coins: Math.round((w.coins - cost) * 100) / 100, town: { ...(w.town || {}), [a.k]: lvl + 1 },
        log: addLog(w.log, a, `upgraded the ${T.name} to level ${lvl + 1} (${cost} coins)`, "info") };
    }
    // A new look for one of your creatures: colour, pattern, aura (just for looks)
    case "dye": {
      const c = w.creatures[a.cid];
      if (!by || !c || c.owner !== by) return w;
      const ch = lookChange(c.traits, a);
      if (!ch.changed || (w.coins || 0) < ch.cost) return w;
      const traits = { ...c.traits };
      for (const [k, v] of Object.entries(ch.next)) { if (v == null) delete traits[k]; else traits[k] = v; }
      if (!traits.pattern) delete traits.pHue;
      if (!traits.aura) delete traits.aHue;
      return { ...w, coins: Math.round((w.coins - ch.cost) * 100) / 100, creatures: { ...w.creatures, [c.id]: { ...c, traits } },
        log: addLog(w.log, a, `gave ${c.name} ${ch.parts.join(", ")}${ch.cost ? ` (${ch.cost} coins)` : ""}`, "info") };
    }
    // Hire a trainer: an hour of practice in one skill (its job's skill unless you pick), once per creature per farm day
    case "trainer": {
      const c = w.creatures[a.cid];
      const skill = TRAIN_SKILLS.includes(a.skill) ? a.skill : trainSkillFor(c, w);
      const cost = c && skill ? trainerCost(c, skill) : null;
      if (!by || !c || !canManage(c, by) || !skill || !canTrainSkill(w, skill) || cost == null || trainedToday(w, c) || c.away || c.grow != null || (w.coins || 0) < cost) return w;
      const nc = { ...c, trainedDay: w.day };
      let log = w.log;
      for (const line of addSkillXp(nc, skill, TRAINER_SECS)) log = addLog(log, { ...a, by: null }, line, "catch");
      return { ...w, coins: Math.round((w.coins - cost) * 100) / 100, creatures: { ...w.creatures, [c.id]: nc },
        log: addLog(log, a, `hired a trainer for ${c.name}: an hour of ${SKILL_NAMES[skill]} practice (${cost} coins)`, "info") };
    }
    // Train everyone (your creatures, in their job's skill), cheapest or priciest first, up to a budget
    case "train_all": {
      if (!by) return w;
      const budget = Math.max(0, Math.min(w.coins || 0, Number(a.budget) || 0));
      const { plan, total } = planTrainAll(w, by, a.order === "pricey" ? "pricey" : "cheap", budget, trainSkillFor);
      if (!plan.length) return w;
      const creatures = { ...w.creatures };
      let log = w.log;
      const ups = [];
      for (const p of plan) {
        const nc = { ...creatures[p.cid], trainedDay: w.day }, from = nc.skills?.[p.skill] || 1;
        for (const line of addSkillXp(nc, p.skill, TRAINER_SECS)) log = addLog(log, { ...a, by: null }, line, "catch");
        if ((nc.skills?.[p.skill] || 1) > from) ups.push({ cid: p.cid, skill: p.skill, from, to: nc.skills[p.skill] });
        creatures[p.cid] = nc;
      }
      // what happened, for the "Training done!" popup (TrainAllCard)
      const trainResult = { by, t: a.t, n: plan.length, cost: total, ups, skills: plan.map(p => [p.cid, p.skill]) };
      return { ...w, coins: Math.round((w.coins - total) * 100) / 100, creatures, trainResult, log: addLog(log, a, `hired trainers for ${plan.length} creature${plan.length === 1 ? "" : "s"} (${total} coins)${ups.length ? `: ${ups.length} leveled up` : ""}`, "info") };
    }
    // the 2 moves a creature brings to every battle, from the ones its genes allow (wildsSim.movePool)
    // The Frontier (squads/frontier.js): each player's own map of goop around the farm
    case "frontier_new": {
      const level = Number(a.level) || 1;
      if (!by || !FR.unlockOf(w, by, level).ok) return w;
      return { ...w, frontier: { ...(w.frontier || {}), [by]: FR.newMap(w, by, (Number(a.seed) >>> 0) || 1, level) } };
    }
    case "frontier_quit": {
      if (!by || !w.frontier?.[by]) return w;
      const { [by]: _gone, ...rest } = w.frontier;
      return { ...w, frontier: rest };
    }
    case "frontier_gar": {
      const m = w.frontier?.[by];
      if (!by || !m) return w;
      const was = m.tiles[a.key]?.mine;
      const x = FR.setGarrison(w, m, by, String(a.key), a.cids);
      if (!x) return w;
      return { ...w, frontier: { ...w.frontier, [by]: x }, log: was ? w.log : addLog(w.log, a, "claimed a tile of the Frontier", "visit") };
    }
    case "frontier_garall": {
      const m = w.frontier?.[by];
      if (!by || !m) return w;
      const x = FR.setAll(w, m, by, a.plan);
      return x ? { ...w, frontier: { ...w.frontier, [by]: x } } : w;
    }
    case "frontier_fight": {
      const m = w.frontier?.[by];
      if (!by || !m) return w;
      const lv = m.tiles[a.key]?.lv || 0, won = !!a.won;
      const x = FR.afterFight(w, m, by, String(a.key), a.squads, won);
      if (!x) return w;
      const secs = Math.max(0, Math.min(600, Number(a.secs) || 0));
      const creatures = { ...w.creatures };
      let log = w.log, nextId = w.nextId;
      for (const id of [...new Set(a.cids || [])].slice(0, 30)) {
        const c0 = creatures[id];
        if (!c0 || !canManage(c0, by)) continue;
        const c = { ...c0, skills: { ...c0.skills }, xp: { ...(c0.xp || {}) } };
        for (const line of addSkillXp(c, "fight", Math.min(1200, secs * 1.5 * (won ? 1 : 0.5)) * (1 + townBonus(w, "arena")))) log = addLog(log, a, line, "catch");
        creatures[id] = c;
      }
      const out = { ...w, creatures, frontier: { ...w.frontier, [by]: x } };
      if (won) {
        const f = m.tiles[a.key].f;
        const ML = FR.mapLevel(m);
        const coins = FRONTIER_TILE_COINS * lv + (x.over === "won" ? ML.coins : 0) + (f?.k === "spawn" ? 40 : 0);
        out.coins = Math.round((w.coins + coins) * 100) / 100;
        if (x.over === "won") {
          const lvl = x.level || 2, best = w.frontierBest?.[by]?.[lvl];
          out.frontierBest = { ...(w.frontierBest || {}), [by]: { ...(w.frontierBest?.[by] || {}), [lvl]: best ? Math.min(best, x.turn) : x.turn } };
        }
        const eggs = [...(x.over === "won" ? [ML.egg] : []), ...(f?.k === "egg" ? [lv >= 4 ? "rare" : "uncommon"] : [])];
        for (const rar of eggs) {
          const rng = rngFrom(((Number(a.r) || 0.5) * 2.9 + nextId * 0.13) % 1);
          out.eggs = [...(out.eggs || w.eggs || []), { id: `e${nextId++}`, ...wildEgg(rar, rng, openSpecies(w)), by, name: freshName(rng, w) }];
        }
        if (f?.k === "egg") log = addLog(log, a, `found a lost egg on the Frontier`, "visit");
        log = addLog(log, a, x.over === "won" ? `cleared ${ML.name} in ${x.turn} turns! Every goop nest is down (+${coins} coins and ${/^[aeiou]/.test(ML.egg) ? "an" : "a"} ${ML.egg} egg)` : m.tiles[a.key].nest ? `wrecked a goop nest on the Frontier (+${coins} coins)` : `took a level ${lv} tile on the Frontier (+${coins} coins)`, "visit");
      }
      return { ...out, nextId, log };
    }
    case "frontier_end": {
      const m = w.frontier?.[by];
      if (!by || !m) return w;
      const x = FR.goopTurn(w, m, by);
      if (!x) return w;
      // resource tiles you still hold send their goods home
      const food = { ...w.food };
      for (const [item, n] of Object.entries(x.report?.income || {})) food[item] = (food[item] || 0) + n;
      return { ...w, food, frontier: { ...w.frontier, [by]: x }, log: x.over === "lost" ? addLog(w.log, a, "lost the farm to the goop on the Frontier", "visit") : w.log };
    }

    // Squads (squads/squads.js): the whole list, checked (your creatures, each in one squad)
    case "squads_set": {
      if (!by) return w;
      return { ...w, squads: { ...(w.squads || {}), [by]: cleanSquads(w, by, a.list) } };
    }
    // A Squad Battle ended: coins for the level, Fight practice for everyone who got dropped in
    case "squadbattle_end": {
      if (!by) return w;
      const L = SB_LEVELS[a.level] || SB_LEVELS.normal, won = !!a.won;
      const secs = Math.max(0, Math.min(900, Number(a.secs) || 0));
      const creatures = { ...w.creatures };
      let log = w.log;
      for (const id of [...new Set(a.cids || [])].slice(0, 40)) {
        const c0 = creatures[id];
        if (!c0 || !canManage(c0, by)) continue;
        const c = { ...c0, skills: { ...c0.skills }, xp: { ...(c0.xp || {}) } };
        for (const line of addSkillXp(c, "fight", Math.min(1800, secs * 2 * (won ? 1 : 0.5)) * (1 + townBonus(w, "arena")))) log = addLog(log, a, line, "catch");
        creatures[id] = c;
      }
      const coins = secs >= 20 ? Math.round(L.coins * (won ? 1 : 0.25)) : 0;
      return { ...w, creatures, coins: Math.round((w.coins + coins) * 100) / 100,
        log: addLog(log, a, won ? `wrecked a Goop Nest in a Squad Battle (${L.name}, +${coins} coins)` : `fought off goop in a Squad Battle (${L.name}, +${coins} coins)`, "visit") };
    }
    case "set_loadout": {
      const c = w.creatures[a.cid];
      if (!by || !c || c.owner !== by) return w;
      const pool = movePool(c).map(m => m.k);
      const moves = [...new Set((a.moves || []).map(String))].filter(k => pool.includes(k)).slice(0, 2);
      return { ...w, creatures: { ...w.creatures, [c.id]: { ...c, loadout: moves } } };
    }
    case "rename": {
      const c = w.creatures[a.cid];
      const name = String(a.name || "").replace(/[^\p{L}\p{N} '\-]/gu, "").trim().slice(0, 14);
      if (!c || !by || c.owner !== by || !name) return w;
      return { ...w, creatures: { ...w.creatures, [c.id]: { ...c, name } } };
    }
    // Keep making eggs from the same two parents (or stop).
    case "egg_repeat": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      if (!by || !h) return w;
      const e = h.egg;
      const pair = a.on ? (e && e.a ? { a: e.a, b: e.b, by, lead: e.lead || null } : h.lastPair || null) : null;
      return { ...w, hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, repeat: pair } : x)) };
    }
    // Hatchery levels: each one hatches eggs 25% faster.
    case "upgrade_hatchery": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      const up = h && hatcheryUpgrade(h.level || 1);
      if (!by || !up || w.coins < up.coins || !Object.entries(up.goods).every(([k, n]) => (w.food[k] || 0) >= n)) return w;
      const food = { ...w.food };
      for (const [k, n] of Object.entries(up.goods)) food[k] -= n;
      return {
        ...w, food, coins: Math.round((w.coins - up.coins) * 100) / 100,
        hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, level: (h.level || 1) + 1 } : x)),
        log: addLog(w.log, a, `upgraded Hatchery ${String(h.id).replace(/\D/g, "")} to level ${(h.level || 1) + 1}`, "info"),
      };
    }
    // Ranch Rules: per player, for their own creatures.
    case "set_rule": {
      if (!by || !["autoJob", "autoHouse"].includes(a.rule)) return w;
      const mine = { ...((w.rules || {})[by] || {}), [a.rule]: !!a.on };
      return { ...w, rules: { ...(w.rules || {}), [by]: mine }, log: addLog(w.log, a, `${a.on ? "turned on" : "turned off"} ${a.rule === "autoJob" ? "automatic jobs" : "automatic pen spots"}`, "info") };
    }
    // Change your mind before the egg is laid: parents go back to work, the food comes back.
    case "cancel_egg": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      if (!by || !h?.egg || h.egg.stage !== "laying") return w;
      const creatures = { ...w.creatures };
      for (const id of [h.egg.a, h.egg.b]) if (creatures[id]) creatures[id] = { ...creatures[id], nest: null, nestSide: null };
      const food = { ...w.food };
      for (const [k, n] of Object.entries(h.egg.cost || {})) food[k] = (food[k] || 0) + n;
      return { ...w, food, creatures, coins: Math.round((w.coins + (h.egg.coins || 0)) * 100) / 100, hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, egg: null, repeat: null } : x)), log: addLog(w.log, a, "called off an egg", "info") };
    }
    // Who keeps an egg warm (any grown-up creature you can manage).
    case "set_carer": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      const c = w.creatures[a.cid];
      if (!by || !h || !c || !canManage(c, by) || c.grow != null || c.nest || c.away) return w;
      const creatures = { ...w.creatures };
      for (const o of Object.values(creatures)) if (o.job === "carer" && o.station === h.id && o.id !== c.id) creatures[o.id] = { ...o, job: null, station: null };
      creatures[c.id] = { ...c, job: "carer", station: h.id, follow: null, work: 0, prevJob: c.job && c.job !== "carer" ? { job: c.job, station: c.station || null } : null };
      return { ...w, creatures, log: addLog(w.log, a, `asked ${c.name} to look after the Hatchery`, "info") };
    }
    // Put a wild egg (from the Wilds) into an empty Hatchery.
    case "place_egg": {
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      const e = (w.eggs || []).find(x => x.id === a.eid);
      if (!by || !h || h.egg || !e || !roomForBaby(w)) return w;      // a pen spot for the baby first
      // your best carer (who isn't busy with an egg already) starts keeping it warm
      const carer = w.creatures && Object.values(w.creatures)
        .filter(c => canManage(c, by) && c.housed && !c.away && c.grow == null && !c.nest && c.job !== "carer")
        .sort((p, q) => (q.skills?.care || 1) - (p.skills?.care || 1))[0];
      const creatures = carer ? { ...w.creatures, [carer.id]: { ...carer, job: "carer", station: h.id, follow: null, work: 0, prevJob: carer.job ? { job: carer.job, station: carer.station || null } : null } } : w.creatures;
      return {
        ...w, creatures, eggs: w.eggs.filter(x => x.id !== e.id),
        hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, egg: { ...e, stage: "hatching", progress: 0, by: e.by || by } } : x)),
        log: addLog(w.log, a, `put a ${RARITY_INFO[e.rarity].name.toLowerCase()} wild egg in a Hatchery`, "info"),
      };
    }

    // Give one of your creatures to the other farmer on this farm (a present!).
    // It leaves your Stampede crew, your Squad Battle deck and your Frontier holders.
    case "give_creature": {
      const c = w.creatures[a.cid], to = a.to != null ? String(a.to) : null;
      if (!c || !by || c.owner !== by || !to || to === by || !(w.starters || {})[to]) return w;
      if (c.away || Object.values(w.starters || {}).includes(c.id)) return w;   // not while out on a trip; starters stay put
      const x = {
        ...w,
        creatures: { ...w.creatures, [c.id]: { ...c, owner: to, follow: c.follow === by ? null : c.follow, bond: { ...c.bond, [to]: Math.max(c.bond?.[to] || 0, 30) } } },
      };
      const drop = (list) => (Array.isArray(list) ? list.filter(id => id !== c.id) : list);
      if (w.crew?.[by]) x.crew = { ...w.crew, [by]: drop(w.crew[by]) };
      if (Array.isArray(w.squads?.[by])) x.squads = { ...w.squads, [by]: w.squads[by].map(sq => (sq && Array.isArray(sq.cids) ? { ...sq, cids: drop(sq.cids) } : sq)) };
      const fm = w.frontier?.[by];
      if (fm?.gar) {
        const gar = {};
        for (const [k, list] of Object.entries(fm.gar)) { const left = drop(list); if (left.length) gar[k] = left; }
        x.frontier = { ...w.frontier, [by]: { ...fm, gar } };
      }
      return { ...x, log: addLog(w.log, a, `gave ${c.name} the ${c.traits?.rare ? "golden " : ""}${SPECIES[c.species]?.name || "creature"} to the other farmer`, "catch") };
    }
    // Whose baby an egg will be: the egg's farmer can hand it to the other farmer.
    case "give_egg": {
      const to = a.to != null ? String(a.to) : null;
      if (!by || !to || to === by || !(w.starters || {})[to]) return w;
      const h = (w.hatcheries || []).find(x => x.id === a.hid);
      if (h?.egg) {
        if ((h.egg.by || by) !== by) return w;
        return { ...w, hatcheries: w.hatcheries.map(x => (x.id === h.id ? { ...x, egg: { ...x.egg, by: to } } : x)), log: addLog(w.log, a, "gave an egg (and the baby inside) to the other farmer", "info") };
      }
      const e = (w.eggs || []).find(x => x.id === a.eid);
      if (!e || (e.by || by) !== by) return w;
      return { ...w, eggs: w.eggs.map(x => (x.id === e.id ? { ...x, by: to } : x)), log: addLog(w.log, a, "gave a wild egg to the other farmer", "info") };
    }

    case "rehome": {
      const c = w.creatures[a.cid];
      if (!c || !by || c.owner !== by || Object.values(w.starters || {}).includes(c.id)) return w;
      const price = rehomePrice(c);
      const creatures = { ...w.creatures };
      delete creatures[c.id];
      const keptHat = hatOf(c);                                   // its hat stays on the farm
      return {
        ...forget({ ...w, creatures, hats: keptHat ? { ...(w.hats || {}), [keptHat]: (w.hats?.[keptHat] || 0) + 1 } : w.hats }, c.id), coins: Math.round((w.coins + price) * 100) / 100,
        log: addLog(w.log, a, `found ${c.name} the ${c.traits.rare ? "golden " : ""}${SPECIES[c.species].name} a happy new home (+${price} coins)`, "catch"),
      };
    }

    // Make a creature follow you (or send it back to the pen if it already is).
    case "follow": {
      const c = w.creatures[a.cid];
      if (!c || !by) return w;
      const allowed = c.owner === by || (c.bond[by] || 0) >= FOLLOW_BOND;
      if (!allowed) return w;
      const creatures = { ...w.creatures };
      if (c.follow === by) {
        creatures[c.id] = { ...c, follow: null };
      } else {
        for (const o of Object.values(creatures)) if (o.follow === by) creatures[o.id] = { ...o, follow: null };
        creatures[c.id] = { ...creatures[c.id], follow: by };
      }
      return { ...w, creatures };
    }

    default:
      return w;
  }
}