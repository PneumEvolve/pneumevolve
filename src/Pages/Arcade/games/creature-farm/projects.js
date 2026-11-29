// src/Pages/Arcade/games/creature-farm/projects.js
//
// Farm Projects: big builds you work on together, one after another. Each one
// needs a mix of things only certain parts of the game give you (bricks from
// the Kiln, Medals from the Gauntlet, wild crystals from the Wilds, ribbons from
// the Fair and the Races, epic eggs…), and finishing it changes the farm for good.
// The last one unlocks a whole new species.
//
//   Chip in   anyone can put things toward the current project, a bit at a time.
//             Coins, goods, Medals and eggs are used up; ribbons just have to have
//             been won (your creatures keep them).
//   Done      the reward happens straight away and the next project opens.
//
// Stored in w.projects = { done: [ids], given: { need: amount } } (given = toward the current one).

import { ITEMS } from "./ranch";

export const PROJECTS = [
  {
    id: "well", name: "The Old Well",
    desc: "Dig out the old well behind the house. Fresh cool water for everyone.",
    needs: { coins: 300, pebble: 25, bubble: 15 },
    reward: "Every creature's happiness drops 10% slower.",
  },
  {
    id: "hotel", name: "Creature Hotel",
    desc: "A cozy little hotel next to the pen, with blankets on every bed.",
    needs: { coins: 800, brick: 10, blanket: 6, ribbons: 5 },
    reward: "8 Hotel rooms, free: they work like pen spots, but don't make the next hutch cost more.",
  },
  {
    id: "lighthouse", name: "The Lighthouse",
    desc: "A light on the edge of the farm, so expedition teams always find their way home.",
    needs: { coins: 1200, lantern: 4, glow: 20, medals: 4 },
    reward: "Expedition haulers walk 30% faster, and teams find 15% more loot.",
  },
  {
    id: "garden", name: "Crystal Garden",
    desc: "Plant wild crystals in a garden and see what grows.",
    needs: { coins: 1500, crystal: 8, spark: 20, cake: 4 },
    reward: "Creatures make their goods 15% faster.",
  },
  {
    id: "tower", name: "Hatchery Tower",
    desc: "The tallest thing on the farm. Something new is waiting at the top…",
    needs: { coins: 3000, crystal: 12, lantern: 6, cake: 6, epicEggs: 2 },
    reward: "A new species: the Snowpuff! You get a Snowpuff egg, and wild Snowpuffs start turning up.",
  },
];
export const PROJECT_IDS = PROJECTS.map(p => p.id);

export const NEED_NAMES = { coins: "coins", medals: "Medals", ribbons: "ribbons won", epicEggs: "epic (or better) eggs" };
export const needName = (k) => NEED_NAMES[k] || ITEMS[k]?.name.toLowerCase() || k;

export const projectDone = (w, id) => !!w.projects?.done?.includes(id);
export const currentProject = (w) => PROJECTS.find(p => !projectDone(w, p.id)) || null;
export const givenTo = (w, k) => w.projects?.given?.[k] || 0;

// How much of a need you could put in right now.
export function haveFor(w, k) {
  if (k === "coins") return Math.floor(w.coins || 0);
  if (k === "medals") return w.medals || 0;
  if (k === "ribbons") return Object.values(w.creatures || {}).reduce((n, c) => n + Object.values(c.ribbons || {}).reduce((a, b) => a + b, 0), 0);
  if (k === "epicEggs") return (w.eggs || []).filter(e => e.rarity === "epic" || e.rarity === "legendary").length;
  return Math.floor(w.food?.[k] || 0);
}
// Progress of a need: ribbons count what you've won; everything else what's been put in.
export const progressOf = (w, k) => (k === "ribbons" ? haveFor(w, "ribbons") : givenTo(w, k));
export const projectReady = (w, p) => Object.entries(p.needs).every(([k, n]) => progressOf(w, k) >= n);