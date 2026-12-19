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
  // ── evolved creatures ──
  // dire wolf: big clawed front arms
  w2_l:   { dmg: 9,  reach: 60, band: 28, kx: 80 },
  w2_l3:  { dmg: 13, reach: 64, band: 30, kx: 260, stun: 0.5 },
  // croc brute: claws and a tail whip, and a MEGA death roll
  c2_l:   { dmg: 14, reach: 70, band: 30, kx: 140 },
  c2_l3:  { dmg: 18, reach: 96, band: 30, kx: 320, stun: 0.5 },
  c2_sp:  { dmg: 9,  reach: 84, band: 42, kx: 30, stun: 0.4, multi: 0.12 },
  c2_sp2: { dmg: 26, reach: 90, band: 46, kx: 460, kz: 380 },
  // rhino warlord: a giant axe, and a whirlwind spin across the screen
  r2_l:   { dmg: 16, reach: 86, band: 36, kx: 200 },
  r2_l2:  { dmg: 22, reach: 90, band: 40, kx: 140, kz: 440 },
  r2_sp:  { dmg: 11, radius: 100, kx: 260, multi: 0.25 },
  // megalodrake: bites, and three earthquakes while it's underground
  s2_l:   { dmg: 14, reach: 68, band: 32, kx: 140 },
  s2_sp:  { dmg: 24, radius: 140, kx: 240, kz: 480 },
  // fire lion: burning claws, and a charge with its flaming mane
  l2_l:   { dmg: 11, reach: 66, band: 30, kx: 90 },
  l2_l3:  { dmg: 16, reach: 70, band: 32, kx: 280, stun: 0.5, burn: { dps: 6, secs: 2 } },
  l2_sp:  { dmg: 12, reach: 72, band: 44, kx: 300, multi: 0.4, burn: { dps: 9, secs: 3 } },
  // phoenix: fiery pecks, and a big fireball that explodes
  p2_l:   { dmg: 12, reach: 62, band: 32, kx: 100, zr: 200, burn: { dps: 4, secs: 1.5 } },
  p2_fire:{ dmg: 26, radius: 110, kx: 300, kz: 260, burn: { dps: 8, secs: 3 } },
  // bear warrior: a giant sword, and the MEGA SLASH
  b2_l:   { dmg: 17, reach: 94, band: 40, kx: 240 },
  b2_l3:  { dmg: 24, reach: 100, band: 44, kx: 380, stun: 0.6 },
  b2_sp:  { dmg: 38, reach: 170, band: 70, kx: 460, kz: 200 },
  // ninja hippo: kung fu punches and kicks, and a shadow strike from behind
  h2_l:   { dmg: 9,  reach: 58, band: 28, kx: 70 },
  h2_l3:  { dmg: 14, reach: 62, band: 30, kx: 300, stun: 0.6 },
  h2_sp:  { dmg: 34, reach: 74, band: 40, kx: 420, kz: 300, stun: 1 },
  // ── cheetah: quick swipes, and a dash too fast to see ──
  ch_l:   { dmg: 7,  reach: 56, band: 28, kx: 70 },
  ch_sp:  { dmg: 10, reach: 50, band: 40, kx: 200, multi: 0.3 },
  ch2_l:  { dmg: 10, reach: 60, band: 30, kx: 90 },
  ch2_sp: { dmg: 12, reach: 56, band: 44, kx: 240, stun: 0.8, multi: 0.25 },    // lightning dash: dazes them
  // ── panther: claws, and a sneak attack that does triple damage ──
  pa_l:   { dmg: 10, reach: 60, band: 30, kx: 110 },
  pa2_l:  { dmg: 13, reach: 64, band: 32, kx: 130 },
  pa2_sp: { dmg: 18, reach: 70, band: 40, kx: 180, stun: 0.5 },
  // ── dragon: flies, bites, breathes fire ──
  dr_l:   { dmg: 12, reach: 64, band: 32, kx: 140, zr: 200 },
  dr_sp:  { dmg: 8,  reach: 160, band: 50, kx: 60, multi: 0.15, zr: 200, burn: { dps: 6, secs: 2 } },
  dr2_l:  { dmg: 15, reach: 70, band: 34, kx: 180, zr: 200 },
  dr2_meteor: { dmg: 28, radius: 90, kx: 200, kz: 300, burn: { dps: 8, secs: 3 } },
  // ── Cerberus: three heads, three bites ──
  cb_l:   { dmg: 6,  reach: 58, band: 32, kx: 40 },
  cb_fire:{ dmg: 18, radius: 70, kx: 220, kz: 200, burn: { dps: 6, secs: 2.5 } },
  cb2_l:  { dmg: 8,  reach: 62, band: 34, kx: 60, burn: { dps: 3, secs: 1 } },
  cb2_sp: { dmg: 22, radius: 170, kx: 340, kz: 300, burn: { dps: 10, secs: 3 } },
};

// The knight's moves. light = combo (press again to chain).
export const KNIGHT = {
  name: "Knight", speed: 210,
  light: [{ dur: 0.28, hits: [0.1], kind: "k_l1" }, { dur: 0.28, hits: [0.1], kind: "k_l2" }, { dur: 0.42, hits: [0.14], kind: "k_l3" }],
  heavy: { dur: 0.5, hits: [0.22], kind: "k_h" },
};
// The dash (Space): a quick burst. Nothing can hurt you while you're dashing!
//   speed: how fast   secs: how long it lasts   cd: seconds before you can dash again
export const DASH = { speed: 640, secs: 0.22, cd: 0.6 };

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
    evo: { name: "Dire Wolf", speed: 340, armor: 0.32, size: 1.15,
      blurb: "Huge clawed front arms. Rage makes it attack super fast!",
      light: [{ dur: 0.16, hits: [0.06], kind: "w2_l" }, { dur: 0.16, hits: [0.06], kind: "w2_l" }, { dur: 0.26, hits: [0.09], kind: "w2_l3" }],
      special: { name: "Rage", dur: 0.5, cd: 9, kind: "w2_l3", hits: [], rage: 5 } },   // rage: seconds of super-fast attacks
  },
  bear: {
    name: "Bear", unlock: 2, speed: 180, armor: 0.45, color: "#7a5236",
    blurb: "Tough and strong. Huge swipes and a roar that dazes everyone.",
    light: [{ dur: 0.5, hits: [0.22], kind: "b_l" }],
    special: { name: "Roar", dur: 0.8, cd: 4, kind: "b_sp", hits: [0.3] },
    evo: { name: "Bear Warrior", speed: 195, armor: 0.52, size: 1.1, tall: true,
      blurb: "Stands up tall with a giant sword. Its Mega Slash hits everything in front!",
      light: [{ dur: 0.42, hits: [0.18], kind: "b2_l" }, { dur: 0.55, hits: [0.24], kind: "b2_l3" }],
      special: { name: "Mega Slash", dur: 0.75, cd: 3.5, kind: "b2_sp", hits: [0.35] } },
  },
  lion: {
    name: "Lion", unlock: 3, speed: 260, armor: 0.3, color: "#e0a83e",
    blurb: "Fierce claw combos and a giant pounce.",
    light: [{ dur: 0.22, hits: [0.08], kind: "l_l" }, { dur: 0.22, hits: [0.08], kind: "l_l" }, { dur: 0.36, hits: [0.12], kind: "l_l3" }],
    special: { name: "Pounce", dur: 0.8, cd: 2.2, kind: "l_sp", hits: [0.74], leap: 560, move: 230 },
    evo: { name: "Fire Lion", speed: 280, armor: 0.38, size: 1.25,
      blurb: "Bigger, with a mane of fire. Charges in and sets enemies on fire!",
      light: [{ dur: 0.2, hits: [0.07], kind: "l2_l" }, { dur: 0.2, hits: [0.07], kind: "l2_l" }, { dur: 0.34, hits: [0.12], kind: "l2_l3" }],
      special: { name: "Blaze Charge", dur: 0.75, cd: 2.6, kind: "l2_sp", move: 640, every: 0.07 } },
  },
  croc: {
    name: "Crocodile", unlock: 4, speed: 200, armor: 0.4, color: "#4f8a3a",
    blurb: "Long-reach snaps and a spinning death roll.",
    light: [{ dur: 0.4, hits: [0.16], kind: "c_l" }],
    special: { name: "Death Roll", dur: 1.2, cd: 3, kind: "c_sp", every: 0.15, end: "c_sp2" },
    evo: { name: "Croc Brute", speed: 220, armor: 0.48, size: 1.1, tall: true,
      blurb: "Walks on two legs! Claws, a tail whip, and a Mega Death Roll.",
      light: [{ dur: 0.3, hits: [0.12], kind: "c2_l" }, { dur: 0.3, hits: [0.12], kind: "c2_l" }, { dur: 0.45, hits: [0.18], kind: "c2_l3" }],
      special: { name: "Mega Death Roll", dur: 1.6, cd: 3, kind: "c2_sp", every: 0.12, end: "c2_sp2" } },
  },
  hippo: {
    name: "Hippo", unlock: 5, speed: 170, armor: 0.55, color: "#8e7aa0",
    blurb: "The heaviest. Giant chomps and a belly-flop shockwave.",
    light: [{ dur: 0.55, hits: [0.24], kind: "h_l" }],
    special: { name: "Belly Flop", dur: 0.8, cd: 3, kind: "h_sp", hits: [0.62], leap: 480 },
    evo: { name: "Ninja Hippo", speed: 250, armor: 0.5, size: 1.1, tall: true,
      blurb: "Kung fu! Goes invisible and appears behind an enemy for a huge punch.",
      light: [{ dur: 0.2, hits: [0.07], kind: "h2_l" }, { dur: 0.2, hits: [0.07], kind: "h2_l" }, { dur: 0.32, hits: [0.12], kind: "h2_l3" }],
      special: { name: "Shadow Strike", dur: 0.7, cd: 3, kind: "h2_sp", hits: [0.42], blink: true } },   // blink: vanish and pop up behind the nearest enemy
  },
  rhino: {
    name: "Black Rhino", unlock: 6, speed: 220, armor: 0.5, color: "#4a4d55",
    blurb: "Tosses enemies with its horn and charges through everything.",
    light: [{ dur: 0.42, hits: [0.16], kind: "r_l" }],
    special: { name: "Charge", dur: 0.9, cd: 2.6, kind: "r_sp", move: 640, every: 0.06 },
    evo: { name: "Rhino Warlord", speed: 230, armor: 0.55, size: 1.15, tall: true,
      blurb: "An epic axe warrior on two legs. Whirlwind spins it across the screen!",
      light: [{ dur: 0.42, hits: [0.18], kind: "r2_l" }, { dur: 0.5, hits: [0.22], kind: "r2_l2" }],
      special: { name: "Whirlwind", dur: 1.3, cd: 3.2, kind: "r2_sp", move: 520, every: 0.1, spin: true } },
  },
  raven: {
    name: "Giant Raven", unlock: 7, speed: 270, armor: 0.2, color: "#2a2840", fly: 70,
    blurb: "Flies over sword swings. Pecks from the sky and a feather storm.",
    light: [{ dur: 0.26, hits: [0.1], kind: "v_l" }, { dur: 0.26, hits: [0.1], kind: "v_l" }],
    special: { name: "Feather Storm", dur: 0.6, cd: 2, kind: "v_sp", hits: [0.2], shoot: 5 },
    evo: { name: "Phoenix", speed: 290, armor: 0.3, size: 1.15, fly: 70,
      blurb: "A bird made of fire. Its fireball explodes and burns everyone nearby!",
      light: [{ dur: 0.24, hits: [0.1], kind: "p2_l" }, { dur: 0.24, hits: [0.1], kind: "p2_l" }],
      special: { name: "Fireball", dur: 0.55, cd: 2.2, kind: "p2_fire", hits: [0.25], fireball: 1 } },
  },
  shark: {
    name: "Land Shark", unlock: 8, speed: 250, armor: 0.35, color: "#6b8aa8",
    blurb: "Slashes with its fin, then burrows underground and bursts up.",
    light: [{ dur: 0.3, hits: [0.1], kind: "s_l" }, { dur: 0.3, hits: [0.1], kind: "s_l" }],
    special: { name: "Burrow", dur: 1.4, cd: 2.8, kind: "s_sp", hits: [1.3], burrow: true, steer: 1.7 },   // steer it underground!
    evo: { name: "Megalodrake", speed: 270, armor: 0.42, size: 1.15,
      blurb: "Half shark, half dragon! Burrows and makes three earthquakes in a row.",
      light: [{ dur: 0.28, hits: [0.1], kind: "s2_l" }, { dur: 0.28, hits: [0.1], kind: "s2_l" }],
      special: { name: "Triple Quake", dur: 1.9, cd: 3.2, kind: "s2_sp", hits: [0.6, 1.2, 1.8], burrow: true, steer: 1.9 } },
  },
  cheetah: {
    name: "Cheetah", unlock: 9, speed: 400, armor: 0.2, color: "#e8b84a",
    blurb: "The fastest creature of all. Blur Dash zips across the screen, hitting everyone!",
    light: [{ dur: 0.16, hits: [0.06], kind: "ch_l" }, { dur: 0.16, hits: [0.06], kind: "ch_l" }, { dur: 0.22, hits: [0.08], kind: "ch_l" }],
    special: { name: "Blur Dash", dur: 0.45, cd: 2, kind: "ch_sp", move: 980, every: 0.06 },
    evo: { name: "Storm Cheetah", speed: 430, armor: 0.28, size: 1.1,
      blurb: "Crackling with lightning. Its Lightning Dash stuns everything it runs through!",
      light: [{ dur: 0.15, hits: [0.05], kind: "ch2_l" }, { dur: 0.15, hits: [0.05], kind: "ch2_l" }, { dur: 0.2, hits: [0.07], kind: "ch2_l" }],
      special: { name: "Lightning Dash", dur: 0.6, cd: 2.2, kind: "ch2_sp", move: 1050, every: 0.05 } },
  },
  panther: {
    name: "Panther", unlock: 10, speed: 300, armor: 0.3, color: "#2f2c3a",
    blurb: "Stalk fades you out for 3 seconds (nothing can hit you), and your next hit does TRIPLE damage.",
    light: [{ dur: 0.24, hits: [0.09], kind: "pa_l" }, { dur: 0.24, hits: [0.09], kind: "pa_l" }],
    special: { name: "Stalk", dur: 0.3, cd: 6, kind: "pa_l", hits: [], stalk: 3 },   // stalk: seconds of sneaking
    evo: { name: "Shadow Panther", speed: 320, armor: 0.36, size: 1.15,
      blurb: "Made of shadow. Night Pounce vanishes, appears behind an enemy and claws three times.",
      light: [{ dur: 0.22, hits: [0.08], kind: "pa2_l" }, { dur: 0.22, hits: [0.08], kind: "pa2_l" }],
      special: { name: "Night Pounce", dur: 0.8, cd: 3, kind: "pa2_sp", hits: [0.36, 0.5, 0.64], blink: true } },
  },
  dragon: {
    name: "Dragon", unlock: 11, speed: 240, armor: 0.45, color: "#c8402a", fly: 60,
    blurb: "It flies! Fire Breath sets everything in front of it on fire.",
    light: [{ dur: 0.3, hits: [0.12], kind: "dr_l" }, { dur: 0.3, hits: [0.12], kind: "dr_l" }],
    special: { name: "Fire Breath", dur: 1.0, cd: 2.6, kind: "dr_sp", every: 0.15 },
    evo: { name: "Elder Dragon", speed: 250, armor: 0.55, size: 1.2, fly: 70,
      blurb: "A huge ancient dragon. Meteor Rain drops flaming rocks on up to 5 enemies!",
      light: [{ dur: 0.3, hits: [0.12], kind: "dr2_l" }, { dur: 0.3, hits: [0.12], kind: "dr2_l" }],
      special: { name: "Meteor Rain", dur: 0.8, cd: 4, kind: "dr2_meteor", hits: [0.3], meteor: 5 } },
  },
  cerberus: {
    name: "Cerberus", unlock: 12, speed: 260, armor: 0.4, color: "#ff7a2a",
    blurb: "The flaming three-headed dog. Three bites every attack, and Triple Flame shoots three fireballs!",
    light: [{ dur: 0.32, hits: [0.08, 0.15, 0.22], kind: "cb_l" }],
    special: { name: "Triple Flame", dur: 0.5, cd: 2.4, kind: "cb_fire", hits: [0.2], fireball: 3 },   // fireball: how many
    evo: { name: "Underworld Cerberus", speed: 280, armor: 0.5, size: 1.2,
      blurb: "Burning with blue underworld fire. Inferno Ring blasts fire all around it, three times!",
      light: [{ dur: 0.32, hits: [0.08, 0.15, 0.22], kind: "cb2_l" }],
      special: { name: "Inferno Ring", dur: 1.1, cd: 4, kind: "cb2_sp", hits: [0.25, 0.6, 0.95] } },
  },
};
export const CREATURE_IDS = Object.keys(CREATURES);

// ── Creature levels and evolving ─────────────────────────────────────────────
// A creature gets XP for every point of damage it does while you're it. At level 8
// (EVOLVE_AT) it evolves into its "evo" form above, for good.
export const EVOLVE_AT = 8;
export const cxpForLevel = (lvl) => 250 + 75 * (lvl - 1);          // XP to go from lvl to lvl+1 (3325 XP in all to evolve)
export function creatureLevelOf(xp) {
  let lvl = 1, need = cxpForLevel(1), left = Math.max(0, xp || 0);
  while (left >= need && lvl < EVOLVE_AT) { left -= need; lvl++; need = cxpForLevel(lvl); }
  return { lvl, into: left, need, evolved: lvl >= EVOLVE_AT };
}
export const evolvedList = (cxp) => CREATURE_IDS.filter(id => creatureLevelOf(cxp?.[id]).evolved);
// a creature's moves and numbers: its evolved form if it has evolved
export const formDef = (id, evos) => (CREATURES[id] ? (evos?.includes(id) && CREATURES[id].evo ? { ...CREATURES[id], ...CREATURES[id].evo, base: CREATURES[id] } : CREATURES[id]) : null);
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
  // the Ice Yeti's crew
  pbear:  { name: "Polar Bear",    hp: 60,  dmg: 11, speed: 78,  reach: 56, wind: 0.6, cd: 1.5, xp: 14, drop: 0.14 },              // a little bear with a big hammer
  awolf:  { name: "Arctic Wolf",   hp: 34,  dmg: 5,  speed: 125, reach: 50, wind: 0.28, cd: 0.75, xp: 12, drop: 0.12 },            // two daggers: quick, quick, quick
  sarcher:{ name: "Snowball Thrower", hp: 30, dmg: 7, speed: 95, range: 300, wind: 0.6, cd: 2.2, xp: 12, drop: 0.12, ranged: true, snowball: true },
  // ── bosses ──
  //   summon: who they call for help (at 2/3 health, then 1/3)
  //   charge: the rampage across the screen (dashes = how many in a row)
  //   slam:   the big jump. shock = shockwave size (dash through it!), squish = land right on you and flatten you
  king:   { name: "The Barbarian King", hp: 720, dmg: 18, speed: 90, reach: 90, wind: 0.75, cd: 1.6, xp: 220, armor: true, big: true, boss: true, size: 1.9,
            summon: [["grunt", "grunt"], ["grunt", "grunt", "archer"]],
            charge: { speed: 560, dmg: 16, wind: 0.9 },
            slam: { shock: 240, shockDmg: 15 } },
  yeti:   { name: "The Ice Yeti", hp: 700, dmg: 17, speed: 95, reach: 92, wind: 0.7, cd: 1.6, xp: 240, armor: true, big: true, boss: true, size: 1.9, swings: 2,   // two bats!
            summon: [["pbear", "awolf"], ["pbear", "awolf", "sarcher"]],
            charge: { speed: 620, dmg: 17, wind: 0.85, smashHuts: 8 },
            slam: { squish: 90, squishDmg: 22, flat: 1.4, shock: 170, shockDmg: 10 } },
  alpha:  { name: "Frostfang the Alpha Wolf", hp: 560, dmg: 14, speed: 125, reach: 80, wind: 0.5, cd: 1.1, xp: 240, armor: true, big: true, boss: true, size: 1.7,
            summon: [["awolf", "awolf"], ["awolf", "awolf", "awolf"]],
            charge: { speed: 800, dmg: 14, wind: 0.6, dashes: 3 } },
};

// ── Levels ───────────────────────────────────────────────────────────────────
// Each wave: when the players walk to `at`, the screen locks and those enemies come in.
// Beat them all and the screen scrolls on again. Clear every wave to finish the level.
//   protect: enemies run for the village huts (hit them and they fight you instead). If the
//            village bar runs out, you lose.
//   ambush:  that wave's enemies burst out of the snow right next to you
//   rollers: giant snowballs roll down the pass every few seconds (dash through them or step up/down!)
export const LEVELS = [
  {
    name: "The Castle Gate", len: 3400, theme: "gate", tough: 1, foe: "The barbarians",
    blurb: "Barbarians are storming the castle! Knock them back out the gate.",
    tip: "Watch for the \"!\" over an enemy, and step out of the way.",
    waves: [
      { at: 600,  foes: ["grunt", "grunt", "grunt"] },
      { at: 1300, foes: ["grunt", "grunt", "archer", "grunt"] },
      { at: 2000, foes: ["shield", "grunt", "shield", "archer"] },
      { at: 2800, foes: ["brute", "grunt", "grunt", "archer"] },
    ],
  },
  {
    name: "The Barbarian Camp", len: 4000, theme: "camp", tough: 1.12, foe: "The barbarians",
    blurb: "Follow them back to their camp in the woods. Watch out for archers!",
    tip: "Shield Knights block from the front: hit them from behind, or use your power (X).",
    waves: [
      { at: 600,  foes: ["grunt", "archer", "grunt", "archer", "grunt"] },
      { at: 1400, foes: ["shield", "shield", "archer", "archer"] },
      { at: 2200, foes: ["grunt", "grunt", "grunt", "grunt", "grunt", "archer"] },
      { at: 3000, foes: ["brute", "shield", "archer", "archer", "grunt"] },
      { at: 3500, foes: ["brute", "brute", "grunt"] },
    ],
  },
  {
    name: "The Throne Room", len: 3600, theme: "keep", tough: 1.25, foe: "The barbarians",
    blurb: "The Barbarian King took over the castle. Kick him off the throne!",
    tip: "Dash (Space) right through the King's shockwave and his charge, and watch for the \"!\"",
    win: "You saved the castle!",
    waves: [
      { at: 600,  foes: ["shield", "shield", "shield", "archer", "archer"] },
      { at: 1400, foes: ["grunt", "grunt", "grunt", "brute", "grunt"] },
      { at: 2200, foes: ["archer", "archer", "archer", "shield", "shield", "grunt", "grunt"] },
      { at: 3000, foes: ["king"], boss: true },
    ],
  },
  {
    name: "The Snow Village", len: 4200, theme: "village", tough: 1.3, foe: "The Ice Yeti's crew",
    blurb: "The Ice Yeti and his crew are raiding the Snow Village! Stop them before they wreck the huts.",
    tip: "Stop the raiders running at the huts: hit one and it turns to fight you instead. Dash out of the red ring before the Yeti lands!",
    win: "You saved the Snow Village!",
    protect: { name: "Snow Village", hp: 100 },
    huts: [420, 900, 1260, 1660, 2060, 2460, 2880, 3330, 3880],    // where the huts stand (the last one is the big hall)
    waves: [
      { at: 600,  foes: ["awolf", "pbear", "awolf"] },
      { at: 1400, foes: ["pbear", "sarcher", "awolf", "sarcher", "pbear"] },
      { at: 2200, foes: ["awolf", "awolf", "pbear", "sarcher", "awolf", "pbear"] },
      { at: 3000, foes: ["pbear", "pbear", "sarcher", "awolf", "sarcher", "awolf", "pbear"] },
      { at: 3700, foes: ["yeti"], boss: true },
    ],
  },
  {
    name: "Ambush in the Frozen Pass", len: 4400, theme: "pass", tough: 1.4, foe: "Frostfang's pack",
    blurb: "Off to warn the next village, Pinecrest... but something is hiding in the snow. Watch for rolling snowballs!",
    tip: "Dash through the giant snowballs (or step up or down out of the way). Frostfang dashes three times in a row!",
    win: "You made it through the pass!",
    rollers: { every: 6.5 },
    waves: [
      { at: 600,  foes: ["awolf", "awolf", "grunt", "awolf"], ambush: true },
      { at: 1300, foes: ["pbear", "sarcher", "awolf", "sarcher"] },
      { at: 2000, foes: ["pbear", "grunt", "awolf", "shield", "awolf", "sarcher"], ambush: true },
      { at: 2700, foes: ["brute", "pbear", "sarcher", "awolf", "sarcher"] },
      { at: 3400, foes: ["awolf", "awolf", "awolf", "sarcher", "awolf", "sarcher"], ambush: true },
      { at: 4000, foes: ["alpha"], boss: true },
    ],
  },
];
export const CLEAR_XP = 50;                      // bonus XP for finishing a level