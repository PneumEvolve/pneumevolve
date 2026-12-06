// src/Pages/Arcade/games/creature-crashers/ccData.js
//
// *** BASH'S FILE *** Everything you can tune in Creature Crashers lives here:
// the knight's moves, every creature you can turn into, the enemies, and the levels.
//
// Numbers to know:
//   dmg    how much a hit hurts          reach  how far in front it hits (pixels)
//   band   how far up/down the lane it hits (bigger = easier to land)
//   kx     how far it shoves             kz     how high it launches (0 = stays on the ground)
//   stun   seconds the enemy is dazed    radius hits everyone in a circle instead (pixels)
//   dur    how long the move takes       hits   when it hits, in seconds after you press

// ── Moves: every attack is a hitbox ──────────────────────────────────────────
export const HITS = {
  // the knight
  k_l1:   { dmg: 6,  reach: 58, band: 26, kx: 60 },
  k_l2:   { dmg: 6,  reach: 58, band: 26, kx: 60 },
  k_l3:   { dmg: 11, reach: 64, band: 28, kx: 260, stun: 0.5 },
  k_h:    { dmg: 13, reach: 62, band: 28, kx: 120, kz: 430 },           // launcher: pops them up
  k_air:  { dmg: 9,  reach: 56, band: 30, kx: 140, kz: -200, zr: 90 },  // jump slash: slams them down
  // each colour's power (X). Powers can't be blocked by shields.
  r_bolt:  { dmg: 15, kx: 60, stun: 0.9, power: true },                                 // Red: each lightning strike
  b_wave:  { dmg: 12, kx: 360, power: true },                                     // Blue: the water slash wave (it flies)
  g_spear: { dmg: 10, reach: 124, band: 24, kx: 120, power: true, poison: { dps: 6, secs: 3.5 } },   // Green: poison spear thrust
  o_flame: { dmg: 16, reach: 96, band: 40, kx: 260, power: true, burn: { dps: 7, secs: 2 } },          // Orange: flame slice
  bow:     { dmg: 6, kx: 70 },                                                    // each arrow from the bow (L)
  // wolf: fast bites, lunging dash
  w_l:    { dmg: 7,  reach: 54, band: 26, kx: 70 },
  w_l3:   { dmg: 10, reach: 58, band: 28, kx: 220, stun: 0.4 },
  w_sp:   { dmg: 12, reach: 60, band: 32, kx: 240, multi: 0.3 },
  // bear: big slow swipes, a roar that dazes everyone
  b_l:    { dmg: 15, reach: 74, band: 40, kx: 280, stun: 0.5 },
  b_sp:   { dmg: 6,  radius: 220, kx: 160, stun: 2.4 },
  // black rhino: horn toss, an unstoppable charge
  r_l:    { dmg: 12, reach: 68, band: 32, kx: 120, kz: 420 },
  r_sp:   { dmg: 14, reach: 70, band: 40, kx: 420, kz: 260, multi: 0.5 },
  // lion: claw combos, a huge pounce
  l_l:    { dmg: 9,  reach: 60, band: 28, kx: 80 },
  l_l3:   { dmg: 13, reach: 64, band: 30, kx: 260, stun: 0.5 },
  l_sp:   { dmg: 26, radius: 110, kx: 260, kz: 300 },
  // hippo: giant chomps, a belly-flop shockwave
  h_l:    { dmg: 18, reach: 66, band: 34, kx: 300, stun: 0.6 },
  h_sp:   { dmg: 22, radius: 180, kx: 300, kz: 380 },
  // crocodile: long snaps, a spinning death roll
  c_l:    { dmg: 13, reach: 90, band: 22, kx: 160 },
  c_sp:   { dmg: 7,  reach: 70, band: 34, kx: 30, stun: 0.4, multi: 0.15 },
  c_sp2:  { dmg: 12, reach: 76, band: 36, kx: 380, kz: 300 },
  // giant raven: pecks from the sky, a storm of feathers
  v_l:    { dmg: 10, reach: 60, band: 30, kx: 90, zr: 200 },
  v_sp:   { dmg: 9 },                                                  // each feather (they fly)
  // land shark: fin slashes, burrow underground and burst up
  s_l:    { dmg: 11, reach: 62, band: 30, kx: 120 },
  s_sp:   { dmg: 28, radius: 120, kx: 200, kz: 480 },
};

// The knight's moves. light = combo (press again to chain), air = attack while jumping.
export const KNIGHT = {
  name: "Knight", speed: 210, jump: 560,
  light: [{ dur: 0.28, hits: [0.1], kind: "k_l1" }, { dur: 0.28, hits: [0.1], kind: "k_l2" }, { dur: 0.42, hits: [0.14], kind: "k_l3" }],
  heavy: { dur: 0.5, hits: [0.22], kind: "k_h" },
  air:   { dur: 0.3, hits: [0.08], kind: "k_air" },
};

// Each colour is its own hero (a Dwarf, an Elf, an Urgal, a Skeleton) with its own weapon
// and power (the X button).
//   weapon: what it fights with. reach / dmg change the normal sword hits for that weapon.
export const POWERS = [
  { color: "Red", race: "Dwarf",    name: "Lightning",    weapon: "hammer", blurb: "A big hammer. Raise it to call lightning down on up to 3 enemies. Dazes them!",
    dur: 0.5, hits: [0.26], kind: "r_bolt", bolt: 3, range: 400, cd: 3 },
  { color: "Blue", race: "Elf",   name: "Water Slash",  weapon: "sword", blurb: "A wave of water rolls forward and washes enemies away.",
    dur: 0.45, hits: [0.18], kind: "b_wave", wave: true, cd: 2.5 },
  { color: "Green", race: "Urgal",  name: "Poison Spear", weapon: "spear", blurb: "A long spear. Its thrust poisons everyone in a line.",
    dur: 0.5, hits: [0.2], kind: "g_spear", cd: 2.5 },
  { color: "Orange", race: "Skeleton", name: "Flame Slice",  weapon: "axe",   blurb: "An axe and a big shield. Its flame slice sets enemies on fire.",
    dur: 0.5, hits: [0.22], kind: "o_flame", cd: 2.5 },
];
export const WEAPONS = { sword: { reach: 0, dmg: 1 }, spear: { reach: 24, dmg: 0.9 }, axe: { reach: -4, dmg: 1.2 }, hammer: { reach: -2, dmg: 1.2 } };
export const powerOf = (color) => POWERS[((color % 4) + 4) % 4];
// The bow (L): every knight has one. Quick arrows, little damage, and it never runs out.
export const BOW = { dur: 0.32, hits: [0.14], kind: "bow", arrow: true, cd: 0.45 };

// ── The creatures ─────────────────────────────────────────────────────────────
// unlock: the knight level you need.  armor: how much less damage you take (0.4 = 40% less).
// special: what the special move does (the code for each lives in ccSim.js's "special" switch).
export const CREATURES = {
  wolf: {
    name: "Wolf", unlock: 1, speed: 320, armor: 0.25, color: "#8d96a3",
    blurb: "Super fast. Quick bites and a lunging dash.",
    light: [{ dur: 0.18, hits: [0.06], kind: "w_l" }, { dur: 0.18, hits: [0.06], kind: "w_l" }, { dur: 0.3, hits: [0.1], kind: "w_l3" }],
    special: { name: "Lunge", dur: 0.4, cd: 1.4, kind: "w_sp", move: 700, every: 0.08 },
  },
  bear: {
    name: "Bear", unlock: 2, speed: 180, armor: 0.45, color: "#7a5236",
    blurb: "Tough and strong. Huge swipes and a roar that dazes everyone.",
    light: [{ dur: 0.5, hits: [0.22], kind: "b_l" }],
    special: { name: "Roar", dur: 0.8, cd: 4, kind: "b_sp", hits: [0.3] },
  },
  lion: {
    name: "Lion", unlock: 3, speed: 260, armor: 0.3, color: "#e0a83e",
    blurb: "Fierce claw combos and a giant pounce.",
    light: [{ dur: 0.22, hits: [0.08], kind: "l_l" }, { dur: 0.22, hits: [0.08], kind: "l_l" }, { dur: 0.36, hits: [0.12], kind: "l_l3" }],
    special: { name: "Pounce", dur: 0.8, cd: 2.2, kind: "l_sp", hits: [0.74], leap: 560, move: 230 },
  },
  croc: {
    name: "Crocodile", unlock: 4, speed: 200, armor: 0.4, color: "#4f8a3a",
    blurb: "Long-reach snaps and a spinning death roll.",
    light: [{ dur: 0.4, hits: [0.16], kind: "c_l" }],
    special: { name: "Death Roll", dur: 1.2, cd: 3, kind: "c_sp", every: 0.15, end: "c_sp2" },
  },
  hippo: {
    name: "Hippo", unlock: 5, speed: 170, armor: 0.55, color: "#8e7aa0",
    blurb: "The heaviest. Giant chomps and a belly-flop shockwave.",
    light: [{ dur: 0.55, hits: [0.24], kind: "h_l" }],
    special: { name: "Belly Flop", dur: 0.8, cd: 3, kind: "h_sp", hits: [0.62], leap: 480 },
  },
  rhino: {
    name: "Black Rhino", unlock: 6, speed: 220, armor: 0.5, color: "#4a4d55",
    blurb: "Tosses enemies with its horn and charges through everything.",
    light: [{ dur: 0.42, hits: [0.16], kind: "r_l" }],
    special: { name: "Charge", dur: 0.9, cd: 2.6, kind: "r_sp", move: 640, every: 0.06 },
  },
  raven: {
    name: "Giant Raven", unlock: 7, speed: 270, armor: 0.2, color: "#2a2840", fly: 70,
    blurb: "Flies over sword swings. Pecks from the sky and a feather storm.",
    light: [{ dur: 0.26, hits: [0.1], kind: "v_l" }, { dur: 0.26, hits: [0.1], kind: "v_l" }],
    special: { name: "Feather Storm", dur: 0.6, cd: 2, kind: "v_sp", hits: [0.2], shoot: 5 },
  },
  shark: {
    name: "Land Shark", unlock: 8, speed: 250, armor: 0.35, color: "#6b8aa8",
    blurb: "Slashes with its fin, then burrows underground and bursts up.",
    light: [{ dur: 0.3, hits: [0.1], kind: "s_l" }, { dur: 0.3, hits: [0.1], kind: "s_l" }],
    special: { name: "Burrow", dur: 1.4, cd: 2.8, kind: "s_sp", hits: [1.3], burrow: true, steer: 1.7 },   // steer it underground!
  },
};
export const CREATURE_IDS = Object.keys(CREATURES);
export const TRANSFORM_SECS = 14;                // how long you stay a creature
export const METER_PER_DMG = 1.1;                // creature meter gained per point of damage the knight deals

// ── Knight levels (from XP) ──────────────────────────────────────────────────
export const xpForLevel = (lvl) => 100 + 60 * (lvl - 1);          // XP to go from lvl to lvl+1
export function levelOf(xp) {
  let lvl = 1, need = xpForLevel(1), left = Math.max(0, xp || 0);
  while (left >= need && lvl < 30) { left -= need; lvl++; need = xpForLevel(lvl); }
  return { lvl, into: left, need };
}
export const knightHp = (lvl) => 100 + 10 * (lvl - 1);
export const knightPower = (lvl) => 1 + 0.06 * (lvl - 1);
export const unlockedCreatures = (lvl) => CREATURE_IDS.filter(id => CREATURES[id].unlock <= lvl);

// ── Enemies ──────────────────────────────────────────────────────────────────
//   reach: how close it needs to be to hit you   wind: how long it winds up (your warning!)
export const ENEMIES = {
  grunt:  { name: "Barbarian",     hp: 40,  dmg: 8,  speed: 90,  reach: 52, wind: 0.5, cd: 1.3, xp: 10, drop: 0.12 },
  archer: { name: "Archer",        hp: 30,  dmg: 7,  speed: 95,  range: 300, wind: 0.7, cd: 2.4, xp: 12, drop: 0.12, ranged: true },
  shield: { name: "Shield Knight", hp: 70,  dmg: 10, speed: 70,  reach: 56, wind: 0.55, cd: 1.5, xp: 16, drop: 0.15, blocks: true },
  brute:  { name: "Brute",         hp: 170, dmg: 16, speed: 60,  reach: 76, wind: 0.8, cd: 2,  xp: 40, drop: 0.5, armor: true, big: true },
  king:   { name: "The Barbarian King", hp: 720, dmg: 18, speed: 90, reach: 90, wind: 0.75, cd: 1.6, xp: 220, armor: true, big: true, boss: true },
};

// ── Levels ───────────────────────────────────────────────────────────────────
// Each wave: when the players walk to `at`, the screen locks and those enemies come in.
// Beat them all and the screen scrolls on again. Clear every wave to finish the level.
export const LEVELS = [
  {
    name: "The Castle Gate", len: 3400, theme: "gate", tough: 1,
    blurb: "Barbarians are storming the castle! Knock them back out the gate.",
    waves: [
      { at: 600,  foes: ["grunt", "grunt", "grunt"] },
      { at: 1300, foes: ["grunt", "grunt", "archer", "grunt"] },
      { at: 2000, foes: ["shield", "grunt", "shield", "archer"] },
      { at: 2800, foes: ["brute", "grunt", "grunt", "archer"] },
    ],
  },
  {
    name: "The Barbarian Camp", len: 4000, theme: "camp", tough: 1.12,
    blurb: "Follow them back to their camp in the woods. Watch out for archers!",
    waves: [
      { at: 600,  foes: ["grunt", "archer", "grunt", "archer", "grunt"] },
      { at: 1400, foes: ["shield", "shield", "archer", "archer"] },
      { at: 2200, foes: ["grunt", "grunt", "grunt", "grunt", "grunt", "archer"] },
      { at: 3000, foes: ["brute", "shield", "archer", "archer", "grunt"] },
      { at: 3500, foes: ["brute", "brute", "grunt"] },
    ],
  },
  {
    name: "The Throne Room", len: 3600, theme: "keep", tough: 1.25,
    blurb: "The Barbarian King took over the castle. Kick him off the throne!",
    waves: [
      { at: 600,  foes: ["shield", "shield", "shield", "archer", "archer"] },
      { at: 1400, foes: ["grunt", "grunt", "grunt", "brute", "grunt"] },
      { at: 2200, foes: ["archer", "archer", "archer", "shield", "shield", "grunt", "grunt"] },
      { at: 3000, foes: ["king"], boss: true },
    ],
  },
];
export const CLEAR_XP = 50;                      // bonus XP for finishing a level