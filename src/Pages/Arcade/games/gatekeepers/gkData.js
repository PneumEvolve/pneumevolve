// Gatekeepers: all the numbers in one place (creatures, factions, spells, wild camps).
// Change anything here to tune the game. Every creature has a POWER value: the battlefield
// holds at most 200 power per side at a time (see battleSim.js).
//
// Creature fields:
//   power   how strong it counts as (the 200-power battlefield limit uses this)
//   cost    gold to buy one at camp
//   hp, dmg, cd (seconds between attacks), speed (pixels a second), size (radius)
//   range   how far it attacks from (melee creatures leave this out)
//   fly     flies over everyone (nothing blocks it)
//   armor   0..1, the share of damage it ignores
//   dodge   0..1, the chance a hit misses it completely
//   regen   health it heals a second
//   special: "breath" (hits everyone in front), "web" (slows what it bites), "charge" (first hit
//            does double), "pike" (extra damage on big creatures), "aura" (heals friends nearby),
//            "lunge" (leaps at the first enemy)

export const FIELD_CAP = 200;              // most power each side can have on the battlefield at once
export const HP_MUL = 4;                 // everyone's health is multiplied by this: bigger = longer battles
export const START_GOLD = 600;
export const MANA_MAX = 30, MANA_REGEN = 0.8;   // the hero's mana in a battle (per second)

export const CREATURES = {
  // ── The Decaying (Bash's undead; placeholders until Bash designs them) ──
  skeleton:   { name: "Skeleton",     faction: "decaying", tier: 1, power: 2,  cost: 20,  hp: 18,  dmg: 4,  cd: 1.0, speed: 55, size: 9 },
  zombie:     { name: "Rotting Zombie", faction: "decaying", tier: 2, power: 4, cost: 40, hp: 58,  dmg: 6,  cd: 1.4, speed: 32, size: 11 },
  bonearcher: { name: "Bone Archer",  faction: "decaying", tier: 3, power: 4,  cost: 45,  hp: 22,  dmg: 12, cd: 1.6, speed: 45, size: 9, range: 230 },
  ghost:      { name: "Ghost",        faction: "decaying", tier: 4, power: 7,  cost: 80,  hp: 48,  dmg: 9,  cd: 1.1, speed: 72, size: 11, fly: true, dodge: 0.35 },
  graveknight:{ name: "Grave Knight", faction: "decaying", tier: 5, power: 15, cost: 170, hp: 125, dmg: 18, cd: 1.3, speed: 50, size: 14, armor: 0.3 },
  bonedragon: { name: "Bone Dragon",  faction: "decaying", tier: 6, power: 40, cost: 500, hp: 440, dmg: 28, cd: 2.0, speed: 55, size: 24, fly: true, range: 70, special: "breath" },

  // ── Stand-in Kingdom (Shea's faction goes here once it's picked) ──
  peasant:    { name: "Peasant",      faction: "kingdom", tier: 1, power: 1,  cost: 10,  hp: 11,  dmg: 3,  cd: 1.1, speed: 55, size: 8 },
  spearman:   { name: "Spearman",     faction: "kingdom", tier: 2, power: 3,  cost: 30,  hp: 30,  dmg: 6,  cd: 1.2, speed: 50, size: 9, special: "pike" },
  archer:     { name: "Archer",       faction: "kingdom", tier: 3, power: 4,  cost: 45,  hp: 21,  dmg: 12, cd: 1.5, speed: 48, size: 9, range: 240 },
  griffin:    { name: "Griffin",      faction: "kingdom", tier: 4, power: 8,  cost: 90,  hp: 76,  dmg: 11, cd: 1.0, speed: 88, size: 14, fly: true },
  knight:     { name: "Knight",       faction: "kingdom", tier: 5, power: 16, cost: 180, hp: 125, dmg: 16, cd: 1.2, speed: 78, size: 15, armor: 0.25, special: "charge" },
  angel:      { name: "Angel",        faction: "kingdom", tier: 6, power: 40, cost: 500, hp: 470, dmg: 34, cd: 1.4, speed: 60, size: 22, fly: true, special: "aura" },

  // ── Wild creatures (they guard camps, mines and gates) ──
  wolf:       { name: "Wolf",         faction: "wild", power: 2,  hp: 14,  dmg: 4,  cd: 0.8, speed: 92, size: 9, special: "lunge" },
  slinger:    { name: "Goblin Slinger", faction: "wild", power: 3, hp: 14, dmg: 6.5, cd: 1.4, speed: 50, size: 8, range: 200 },
  spider:     { name: "Giant Spider", faction: "wild", power: 4,  hp: 44,  dmg: 6,  cd: 1.2, speed: 62, size: 11, special: "web" },
  troll:      { name: "Troll",        faction: "wild", power: 22, hp: 240, dmg: 20, cd: 1.6, speed: 40, size: 18, regen: 3 },
};
export const ids = (faction) => Object.keys(CREATURES).filter(id => CREATURES[id].faction === faction).sort((a, b) => CREATURES[a].tier - CREATURES[b].tier);

export const FACTIONS = {
  decaying: {
    name: "The Decaying", color: "#9fe07a", blurb: "The undead. Hordes of skeletons, ghosts that are hard to hit, and the Bone Dragon. Their spell Raise Dead brings the fallen back as skeletons.",
    start: { skeleton: 20, zombie: 6, bonearcher: 4 }, spell: "raise",
  },
  kingdom: {
    name: "Stand-in Kingdom", color: "#7ec8ff", blurb: "A stand-in until Shea picks his faction. Peasants, spearmen, archers, griffins, charging knights and an Angel that heals everyone near it.",
    start: { peasant: 20, spearman: 10, archer: 6 }, spell: "rally",
  },
};

// Spells. Tap one, then tap the battlefield to cast it there.
export const SPELLS = {
  fireball: { name: "Fireball",   cost: 10, radius: 60, dmg: 110, desc: "Burns every enemy in a circle." },
  heal:     { name: "Heal",       cost: 8,  radius: 80, heal: 0.4, desc: "Heals your creatures in a circle." },
  haste:    { name: "Haste",      cost: 8,  radius: 90, secs: 8, desc: "Your creatures in a circle move and attack faster." },
  raise:    { name: "Raise Dead", cost: 12, radius: 90, max: 8, desc: "Up to 8 fallen creatures in the circle get up as YOUR skeletons." },
  rally:    { name: "Rally",      cost: 12, radius: 100, secs: 8, desc: "Your creatures in the circle hit harder for a while and heal a little." },
};
export const SPELL_CD = 3;                 // seconds before the same spell can be cast again
export const spellsFor = (faction) => ["fireball", "heal", "haste", FACTIONS[faction]?.spell].filter(Boolean);

// Wild camps to fight in the battle sandbox. Each one is bigger than the last; the last two
// are over 200 power, so they fight in waves and you'll need reinforcements.
export const CAMPS = [
  { id: "wolves",  name: "Wolf Den",      army: { wolf: 20 },                                  gold: 180 },
  { id: "goblins", name: "Goblin Camp",   army: { slinger: 14, wolf: 12 },                     gold: 260 },
  { id: "spiders", name: "Spider Nest",   army: { spider: 24, wolf: 6 },                       gold: 420 },
  { id: "trolls",  name: "Troll Bridge",  army: { troll: 6, slinger: 20, wolf: 10 },           gold: 650 },
  { id: "horde",   name: "The Big Horde", army: { wolf: 40, spider: 30, slinger: 30, troll: 10 }, gold: 1200 },
];
export const armyPower = (army) => Object.entries(army || {}).reduce((s, [id, n]) => s + (CREATURES[id]?.power || 0) * n, 0);
// how scary a camp looks next to your army
export function danger(campPower, myPower) {
  const r = campPower / Math.max(1, myPower);
  if (r < 0.5) return { label: "Easy", color: "#7ee081" };
  if (r < 0.9) return { label: "Fair", color: "#ffe066" };
  if (r < 1.4) return { label: "Hard", color: "#ffa04a" };
  return { label: "Deadly", color: "#ff5d6b" };
}