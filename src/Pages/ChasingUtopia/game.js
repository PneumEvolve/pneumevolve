// Chasing Utopia: the rules, the world and the drawing.
// This file knows nothing about React. createGame(canvas, onUi) runs the game on a canvas
// and calls onUi(ui) with a plain object whenever the menus need to change.
import {
  ART,
  AXE,
  BAG,
  BIRD,
  BONE,
  CHIMNEY,
  FLAMES,
  OAKS,
  PANES,
  POSE,
  RIPPLES,
  TUFTS,
  dusty,
  hash,
  hills,
  puff,
  tufts,
  COLLAR,
  TREAT,
  FIELD,
  HEN,
  SPROUT,
  plots,
  HUT,
  ICONS,
  EMBLEMS,
  LAMP,
  LOG,
  STALL,
  STALLBACK,
  STUMP,
  TENT,
  dress,
  sprites,
  tents,
  BOY,
  BOARD,
  BR,
  BRANCH,
  BED,
  BENCH,
  BERRIES,
  BUSH,
  CHAIR,
  COOKED,
  DEN,
  FIRE,
  FLINT,
  FUR,
  HEAP,
  HH,
  HOUSES,
  MEAT,
  PINES,
  PREY,
  ROCK,
  ROCKER,
  ROCKING,
  MAN,
  OLDMAN,
  RW,
  SHED,
  SIGNS,
  SIT,
  STONE,
  STORE,
  X0,
  X1,
  bushes,
  dressWolf,
  undress,
  ground,
  homes,
  push,
  riverX,
  rocks,
  setLand,
  setWater,
  STRIP,
  strips,
  trees,
  wet,
} from "./art.js";
import { hushSound, play as playSound, setPlace, soundOn, toggleSound, wakeSound } from "./sound.js";
import {
  PEOPLE_TALK,
  PHRASES,
  SAYINGS,
  WOLF_TALK,
  grasp,
  growly,
  knows,
  read,
  readMixed,
  understands,
  wordsIn,
} from "./language.js";

// ---------- Two more drawings ----------
const paint = (w, h, parts) => {
  const c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = w;
  c.height = h;
  for (const [col, ...box] of parts) {
    g.fillStyle = col;
    g.fillRect(...box);
  }
  return c;
};
// The trader's shop, with leaves for a roof and a fur on the counter
const STAND = (() => {
  const c = document.createElement("canvas");
  c.width = STALL.width;
  c.height = STALL.height;
  const g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  g.drawImage(STALL, 0, 0);
  for (let i = 0; i < 6; i++) {
    f(i % 2 ? "#5f9a55" : "#3f7a4b", 2 + i * 6, 1, 6, 8);
    f(i % 2 ? "#4a8850" : "#2f6140", 3 + i * 6, 9, 4, 2);
    f("#7fb86a", 3 + i * 6, 3 + (i % 3), 2, 1);
  }
  f("#22302d", 4, 23, 7, 4);
  f("#a3713f", 5, 24, 5, 3);
  f("#e3c79c", 7, 24, 2, 1);
  return c;
})();
// Two forked sticks with a fur hung between them, and leaves all over it. Somebody could hide behind it.
const GROUND = paint(44, 26, [
  ["#22302d", 3, 3, 5, 23],
  ["#22302d", 36, 3, 5, 23],
  ["#22302d", 1, 6, 42, 5],
  ["#22302d", 7, 9, 30, 13],
  ["#8a5f39", 4, 4, 3, 21],
  ["#6f4a2b", 37, 4, 3, 21],
  ["#b98a5a", 2, 7, 40, 3],
  ["#a3713f", 8, 10, 28, 11],
  ["#c98a4f", 10, 11, 24, 6],
  ["#e3c79c", 12, 19, 4, 2],
  ["#e3c79c", 20, 18, 5, 3],
  ["#e3c79c", 29, 19, 3, 2],
  ["#22302d", 15, 13, 4, 2],
  ["#22302d", 25, 13, 4, 2],
  ["#22302d", 0, 17, 14, 9],
  ["#22302d", 30, 16, 14, 10],
  ["#3f7a4b", 1, 18, 12, 7],
  ["#5f9a55", 3, 18, 6, 3],
  ["#3f7a4b", 31, 17, 12, 8],
  ["#5f9a55", 34, 17, 6, 3],
  ["#22302d", 12, 1, 14, 7],
  ["#4a8850", 13, 2, 12, 5],
  ["#5f9a55", 15, 2, 5, 2],
]);
// A lookout on two legs, with a flag that has a paw on it
const POST = paint(24, 38, [
  ["#22302d", 3, 12, 18, 12],
  ["#22302d", 4, 23, 5, 15],
  ["#22302d", 15, 23, 5, 15],
  ["#22302d", 6, 27, 12, 5],
  ["#22302d", 10, 0, 13, 13],
  ["#8a5f39", 5, 23, 3, 14],
  ["#6f4a2b", 16, 23, 3, 14],
  ["#a9794b", 7, 28, 10, 3],
  ["#b98a5a", 4, 13, 16, 10],
  ["#8a5f39", 4, 17, 16, 1],
  ["#8a5f39", 4, 21, 16, 2],
  ["#d9b98c", 4, 13, 16, 1],
  ["#7f5b38", 11, 1, 2, 12],
  ["#e24d8f", 13, 1, 9, 8],
  ["#ffffff", 16, 5, 3, 2],
  ["#ffffff", 15, 3, 1, 1],
  ["#ffffff", 17, 2, 1, 2],
  ["#ffffff", 19, 3, 1, 1],
]);
const SEEDS = paint(10, 11, [
  ["#22302d", 1, 2, 8, 9],
  ["#22302d", 2, 0, 6, 3],
  ["#d8c9a4", 2, 3, 6, 7],
  ["#a8956c", 2, 8, 6, 2],
  ["#d8c9a4", 3, 1, 4, 1],
  ["#7a5534", 2, 2, 6, 1],
  ["#f28c3a", 4, 6, 2, 3],
  ["#5fbf5a", 4, 4, 2, 2],
]);
const PELT = paint(16, 16, [
  ["#22302d", 2, 1, 12, 14],
  ["#22302d", 0, 2, 16, 7],
  ["#a3713f", 1, 3, 14, 5],
  ["#a3713f", 3, 2, 10, 12],
  ["#c98a4f", 4, 4, 8, 8],
  ["#e3c79c", 5, 2, 6, 3],
  ["#22302d", 7, 2, 2, 2],
  ["#7c5229", 3, 12, 10, 2],
  ["#e3c79c", 4, 9, 1, 2],
  ["#e3c79c", 10, 7, 1, 2],
]);
ICONS.pelt = PELT.toDataURL();
// A hollow log hanging between two sticks, and another stick to hit it with
const BELL = paint(30, 28, [
  ["#22302d", 1, 2, 5, 26],
  ["#22302d", 24, 2, 5, 26],
  ["#22302d", 1, 1, 28, 5],
  ["#8a5f39", 2, 3, 3, 24],
  ["#6f4a2b", 25, 3, 3, 24],
  ["#b98a5a", 2, 2, 26, 3],
  ["#e3c79c", 10, 5, 1, 4],
  ["#e3c79c", 19, 5, 1, 4],
  ["#22302d", 7, 8, 16, 11],
  ["#a9794b", 8, 9, 14, 9],
  ["#d9b98c", 8, 9, 14, 2],
  ["#7f5b38", 8, 15, 14, 3],
  ["#22302d", 8, 11, 5, 5],
  ["#0d0907", 9, 12, 3, 3],
  ["#22302d", 18, 18, 9, 4],
  ["#d9b98c", 19, 19, 7, 2],
]);
// Everything made of cotton
const COTTON = paint(14, 14, [
    ["#22302d", 1, 1, 12, 9],
    ["#ffffff", 2, 2, 5, 5],
    ["#f1f0ea", 7, 2, 5, 5],
    ["#ffffff", 4, 4, 6, 5],
    ["#d8d6cb", 4, 8, 6, 1],
    ["#22302d", 5, 9, 4, 5],
    ["#5fbf5a", 6, 10, 2, 3],
  ]),
  CLOTH = paint(16, 13, [
    ["#22302d", 0, 1, 16, 12],
    ["#f1ead9", 1, 2, 14, 4],
    ["#d5ccb6", 1, 6, 14, 1],
    ["#f1ead9", 1, 7, 14, 4],
    ["#d5ccb6", 1, 11, 14, 1],
  ]),
  COTTONSEEDS = paint(10, 11, [
    ["#22302d", 0, 2, 10, 9],
    ["#22302d", 2, 0, 6, 3],
    ["#d9b98c", 1, 3, 8, 7],
    ["#d9b98c", 3, 1, 4, 2],
    ["#ffffff", 3, 5, 4, 3],
  ]),
  SHIRT = paint(16, 15, [
    ["#22302d", 0, 1, 16, 7],
    ["#22302d", 3, 0, 10, 15],
    ["#f1ead9", 1, 2, 14, 5],
    ["#f1ead9", 4, 1, 8, 13],
    ["#d5ccb6", 4, 12, 8, 2],
    ["#22302d", 6, 1, 4, 2],
    ["#4a86d8", 7, 5, 2, 1],
    ["#4a86d8", 7, 8, 2, 1],
  ]),
  VEST = paint(16, 12, [
    ["#22302d", 1, 0, 14, 8],
    ["#f1ead9", 2, 1, 12, 6],
    ["#d8455f", 2, 3, 12, 1],
    ["#22302d", 1, 7, 4, 5],
    ["#22302d", 11, 7, 4, 5],
    ["#f1ead9", 2, 7, 2, 4],
    ["#f1ead9", 12, 7, 2, 4],
  ]);
const WHOLE_BONE = paint(15, 11, [
  ["#22302d", 0, 0, 6, 6],
  ["#22302d", 9, 5, 6, 6],
  ["#22302d", 3, 2, 9, 7],
  ["#f4ecd8", 1, 1, 4, 2],
  ["#f4ecd8", 1, 3, 3, 2],
  ["#f4ecd8", 4, 3, 4, 3],
  ["#f4ecd8", 7, 5, 4, 3],
  ["#f4ecd8", 11, 6, 3, 2],
  ["#f4ecd8", 10, 8, 4, 2],
  ["#cfc3a4", 5, 6, 3, 1],
  ["#cfc3a4", 10, 9, 3, 1],
]);
// The same bone, small enough to lie on the ground or on a shelf
const LITTLE_BONE = paint(9, 6, [
  ["#22302d", 0, 0, 4, 4],
  ["#22302d", 5, 2, 4, 4],
  ["#22302d", 2, 1, 5, 4],
  ["#f4ecd8", 1, 1, 2, 1],
  ["#f4ecd8", 1, 2, 4, 1],
  ["#f4ecd8", 4, 3, 4, 1],
  ["#f4ecd8", 6, 4, 2, 1],
  ["#cfc3a4", 3, 3, 1, 1],
]);
const POLE = paint(14, 14, [
  ["#0a1613", 1, 11, 4, 3],
  ...Array.from({ length: 11 }, (_, i) => ["#0a1613", 1 + i, 10 - i, 3, 3]),
  ...Array.from({ length: 11 }, (_, i) => ["#a9794b", 2 + i, 11 - i, 1, 1]),
  ["#f1f7e8", 12, 2, 1, 7],
  ["#f4ecd8", 10, 9, 3, 1],
  ["#f4ecd8", 10, 8, 1, 1],
]);
// Three teeth on a string
const TOOTH = paint(12, 10, [
  ["#0a1613", 0, 0, 3, 5],
  ["#0a1613", 9, 0, 3, 5],
  ["#0a1613", 1, 3, 10, 7],
  ["#a9794b", 1, 1, 1, 3],
  ["#a9794b", 10, 1, 1, 3],
  ["#a9794b", 2, 4, 8, 1],
  ["#f1f7e8", 2, 5, 2, 2],
  ["#f1f7e8", 5, 5, 2, 4],
  ["#f1f7e8", 8, 5, 2, 2],
]);
// For a wolf: a strap with bones hanging off it
const FANG = paint(12, 11, [
  ["#0a1613", 1, 0, 10, 5],
  ["#0a1613", 0, 1, 12, 3],
  ["#0a1613", 2, 4, 3, 5],
  ["#0a1613", 4, 4, 4, 7],
  ["#0a1613", 7, 4, 3, 5],
  ["#a9794b", 2, 1, 8, 1],
  ["#7c5229", 1, 2, 10, 2],
  ["#f1f7e8", 3, 4, 1, 4],
  ["#f1f7e8", 5, 4, 2, 6],
  ["#f1f7e8", 8, 4, 1, 4],
  ["#b9c4c4", 6, 5, 1, 4],
]);
// The village's version: wooden beads, painted
const BEADS = paint(12, 10, [
  ["#0a1613", 0, 0, 3, 5],
  ["#0a1613", 9, 0, 3, 5],
  ["#0a1613", 1, 3, 10, 7],
  ["#c98f5a", 1, 1, 1, 3],
  ["#c98f5a", 10, 1, 1, 3],
  ["#e8b04a", 2, 4, 2, 3],
  ["#d9594c", 4, 6, 2, 3],
  ["#5aa3c9", 6, 6, 2, 3],
  ["#e8b04a", 8, 4, 2, 3],
]);
// A wolf made out of bones, for a hut
const SCULPTURE = paint(24, 28, [
  ["#22302d", 1, 23, 22, 5],
  ["#a9794b", 2, 24, 20, 3],
  ["#c99a63", 2, 24, 20, 1],
  // legs
  ["#22302d", 4, 14, 4, 10],
  ["#22302d", 13, 14, 4, 10],
  ["#cfc3a4", 5, 15, 2, 8],
  ["#cfc3a4", 14, 15, 2, 8],
  // back, ribs and tail
  ["#22302d", 0, 7, 4, 7],
  ["#f4ecd8", 1, 8, 2, 4],
  ["#22302d", 2, 10, 16, 8],
  ["#f4ecd8", 3, 11, 14, 2],
  ["#cfc3a4", 6, 13, 1, 4],
  ["#cfc3a4", 8, 13, 1, 4],
  ["#cfc3a4", 10, 13, 1, 4],
  ["#cfc3a4", 12, 13, 1, 3],
  // neck and skull
  ["#22302d", 13, 5, 5, 8],
  ["#f4ecd8", 14, 6, 3, 6],
  ["#22302d", 13, 0, 3, 5],
  ["#22302d", 17, 0, 3, 5],
  ["#22302d", 13, 3, 11, 7],
  ["#f4ecd8", 14, 1, 1, 4],
  ["#f4ecd8", 18, 1, 1, 4],
  ["#f4ecd8", 14, 4, 6, 4],
  ["#f4ecd8", 20, 5, 3, 3],
  ["#cfc3a4", 16, 8, 7, 1],
  ["#22302d", 17, 5, 2, 2],
  ["#22302d", 22, 5, 1, 1],
]);
// The two ends of the bar for where he spends his day
ICONS.woods = paint(12, 14, [
  ["#0a1613", 4, 0, 4, 4],
  ["#0a1613", 2, 2, 8, 5],
  ["#0a1613", 0, 6, 12, 5],
  ["#0a1613", 4, 10, 4, 4],
  ["#5f9a55", 5, 1, 2, 3],
  ["#5f9a55", 3, 4, 6, 3],
  ["#3f7a4b", 1, 7, 10, 3],
  ["#7cb86a", 3, 7, 4, 1],
  ["#8a5f39", 5, 10, 2, 3],
]).toDataURL();
ICONS.homes = paint(14, 14, [
  ["#0a1613", 5, 0, 4, 3],
  ["#0a1613", 3, 2, 8, 3],
  ["#0a1613", 0, 4, 14, 4],
  ["#0a1613", 1, 7, 12, 7],
  ["#4a6ba8", 6, 1, 2, 2],
  ["#4a6ba8", 4, 3, 6, 2],
  ["#4a6ba8", 1, 5, 12, 2],
  ["#c79a63", 2, 8, 10, 5],
  ["#ffe27a", 3, 9, 2, 2],
  ["#7a5238", 7, 9, 3, 4],
]).toDataURL();
// Lightning, for how much energy he has
ICONS.bolt = paint(11, 16, [
  ["#0a1613", 4, 0, 7, 4],
  ["#0a1613", 3, 3, 6, 4],
  ["#0a1613", 1, 6, 10, 4],
  ["#0a1613", 3, 9, 6, 3],
  ["#0a1613", 2, 11, 5, 3],
  ["#0a1613", 1, 13, 4, 3],
  ["#ffe27a", 5, 1, 5, 2],
  ["#ffe27a", 4, 3, 4, 2],
  ["#ffe27a", 3, 5, 4, 2],
  ["#ffe27a", 2, 7, 8, 2],
  ["#ffe27a", 5, 9, 3, 1],
  ["#ffe27a", 4, 10, 3, 2],
  ["#ffe27a", 3, 12, 2, 1],
  ["#ffe27a", 2, 13, 2, 2],
  ["#fff6c9", 6, 1, 3, 1],
  ["#fff6c9", 4, 4, 2, 1],
]).toDataURL();
// What the river carries during a flood
const CRATE = paint(18, 15, [
  ["#22302d", 0, 0, 18, 15],
  ["#b98a5a", 1, 1, 16, 13],
  ["#d9b98c", 1, 1, 16, 2],
  ["#8a5f39", 1, 5, 16, 1],
  ["#8a5f39", 1, 9, 16, 1],
  ["#6f4a2b", 1, 1, 2, 13],
  ["#6f4a2b", 15, 1, 2, 13],
  ["#c4463a", 7, 6, 4, 3],
]);
const DRIFTWOOD = paint(24, 8, [
  ["#22302d", 0, 2, 24, 6],
  ["#22302d", 15, 0, 6, 3],
  ["#8a7a66", 1, 3, 22, 4],
  ["#b3a48e", 1, 3, 22, 1],
  ["#8a7a66", 16, 1, 3, 2],
  ["#5f5344", 6, 5, 7, 1],
]);
// Two seats next to the river, with a bucket between them
const DOCK = paint(26, 34, [
  ["#22302d", 0, 0, 26, 12],
  ["#22302d", 0, 22, 26, 12],
  ["#a9794b", 1, 1, 24, 9],
  ["#bb8a58", 1, 1, 24, 3],
  ["#8a5f39", 1, 6, 24, 1],
  ["#a9794b", 1, 23, 24, 9],
  ["#bb8a58", 1, 23, 24, 3],
  ["#8a5f39", 1, 28, 24, 1],
  ["#22302d", 8, 11, 10, 11],
  ["#7a5238", 9, 12, 8, 9],
  ["#4f829c", 9, 12, 8, 3],
  ["#c9d2d6", 11, 12, 4, 1],
]);
EMBLEMS.fish = paint(12, 12, [
  ["#0a1613", 0, 2, 12, 8],
  ["#7fc0e6", 3, 3, 6, 6],
  ["#7fc0e6", 2, 4, 8, 4],
  ["#7fc0e6", 0, 3, 2, 2],
  ["#7fc0e6", 0, 7, 2, 2],
  ["#7fc0e6", 1, 5, 2, 2],
  ["#cfe9f6", 4, 7, 4, 1],
  ["#0a1613", 8, 5, 1, 1],
]).toDataURL();
Object.assign(ICONS, {
  bones: WHOLE_BONE.toDataURL(),
  axe: AXE.toDataURL(),
  pole: POLE.toDataURL(),
  necklace: TOOTH.toDataURL(),
  fang: FANG.toDataURL(),
  beads: BEADS.toDataURL(),
  cotton: COTTON.toDataURL(),
  cloth: CLOTH.toDataURL(),
  cseeds: COTTONSEEDS.toDataURL(),
  shirt: SHIRT.toDataURL(),
  vest: VEST.toDataURL(),
});
// The weaving shop in the city
const SHOP = {
  w: 188,
  h: 164,
  seats: [
    { x: 34, y: 78 },
    { x: 94, y: 78 },
    { x: 154, y: 78 },
  ],
  baskets: [
    { x: 30, y: 134, c: "red" },
    { x: 62, y: 134, c: "blue" },
    { x: 94, y: 134, c: "yellow" },
  ],
  counter: { x: 156, y: 134 },
  start: { x: 124, y: 112 },
};
const DYE = { red: ["#d8455f", "#9c2a42"], blue: ["#4a86d8", "#2d5796"], yellow: ["#f2c14e", "#b98420"] };
const WEAVERS = [
  ["#c9ccd1", "#6f7fb0", "#4d5a85"],
  ["#5a2f1b", "#c06a7f", "#8e4659"],
  ["#1d1b26", "#4f9a84", "#32705e"],
];
const SHOPPIC = (() => {
  const { w, h } = SHOP,
    c = paint(w, h, [["#22302d", 0, 0, w, h]]),
    g = c.getContext("2d"),
    f = (col, ...box) => {
      g.fillStyle = col;
      g.fillRect(...box);
    };
  // White walls and a stone floor. Nothing in here comes from a forest.
  f("#e6dfcf", 3, 3, w - 6, 42);
  f("#cfc5b0", 3, 41, w - 6, 4);
  f("#8d8576", 3, 45, w - 6, 2);
  f("#b9b2a4", 3, 47, w - 6, h - 50);
  for (let y = 47, i = 0; y < h - 4; y += 12, i++) {
    f("#a39b8b", 3, y + 11, w - 6, 1);
    for (let x = 14 + (i % 2) * 14; x < w - 4; x += 28) f("#a39b8b", x, y, 1, 11);
  }
  // The counter
  const k = SHOP.counter;
  f("#22302d", k.x - 25, k.y - 6, 50, 22);
  f("#b98a5a", k.x - 24, k.y - 5, 48, 8);
  f("#d9b98c", k.x - 24, k.y - 5, 48, 2);
  f("#8a5f39", k.x - 24, k.y + 3, 48, 12);
  f("#f2c14e", k.x + 12, k.y - 3, 4, 3);
  return c;
})();
const LOOM = paint(38, 32, [
  ["#22302d", 0, 0, 38, 32],
  ["#8a5f39", 1, 1, 5, 30],
  ["#8a5f39", 32, 1, 5, 30],
  ["#b98a5a", 1, 1, 36, 4],
  ["#b98a5a", 1, 25, 36, 4],
  ["#f1ead9", 6, 5, 26, 20],
  ...Array.from({ length: 8 }, (_, i) => ["#d5ccb6", 8 + i * 3, 5, 1, 20]),
]);
const BASKETS = Object.fromEntries(
  Object.entries(DYE).map(([k, [a, b]]) => [
    k,
    paint(24, 20, [
      ["#22302d", 1, 6, 22, 14],
      ["#a9794b", 2, 9, 20, 10],
      ["#7f5b38", 2, 12, 20, 2],
      ["#7f5b38", 2, 16, 20, 2],
      ["#22302d", 3, 0, 10, 9],
      ["#22302d", 11, 1, 10, 8],
      [a, 4, 1, 8, 7],
      [a, 12, 2, 8, 6],
      [b, 4, 4, 8, 1],
      [b, 12, 5, 8, 1],
      [b, 7, 1, 1, 7],
    ]),
  ]),
);
// The stream at the top of the village, with a bridge over it and a path up from the fire
const NORTH = 784; // where that bridge is
const BROOK = { y: 31, w: 3200, x: -800, h: 238 };
const BROOKPIC = (() => {
  const c = paint(BROOK.w, BROOK.h, []),
    g = c.getContext("2d"),
    at = NORTH - BROOK.x;
  for (let x = 0; x < BROOK.w; x++) {
    const up = Math.round(Math.sin(x / 41) * 2 + Math.sin(x / 13)),
      bank = 25 + up + Math.round((hills(x, 0, 6, 401) - 0.5) * 2.4);
    for (let y = 0; y < 31 + up; y++) {
      const deep = bank - y + (hills(x / 2.4, y, 7, 402) - 0.5) * 6;
      g.fillStyle =
        y >= bank
          ? y === bank
            ? "#7f6c48"
            : y === bank + 1
              ? "#a98c5a"
              : hills(x, y, 4, 403) > 0.55
                ? "#d6bb84"
                : "#c6a86f"
          : deep < 1.2
            ? "#78bfe0"
            : deep < 4
              ? "#519fcd"
              : deep < 11
                ? "#408dc1"
                : "#3882b6";
      g.fillRect(x, y, 1, 1);
    }
  }
  const f = (col, ...box) => {
    g.fillStyle = col;
    g.fillRect(...box);
  };
  for (let y = 0; y < 34; y += 5) {
    f("#4f3423", at - 12, y, 24, 5);
    f(hash(y, 1, 404) > 0.5 ? "#a9794b" : "#b9875a", at - 11, y, 22, 4);
    f("#cf9f6c", at - 11, y, 22, 1);
    f("#7d5536", at - 8 + ((hash(y, 2, 404) * 12) | 0), y + 2, 5, 1);
  }
  for (const x of [at - 14, at + 11]) {
    f("#2b1d14", x - 1, 0, 5, 36);
    f("#8a5f39", x, 0, 3, 35);
    f("#c08f5c", x, 0, 1, 35);
    for (const y of [2, 29]) {
      f("#2b1d14", x - 2, y - 1, 7, 9);
      f("#9a6b42", x - 1, y, 5, 7);
      f("#c99a66", x - 1, y, 5, 2);
    }
  }
  return c;
})();
// A box on a pole with a little flag
const MAILBOX = paint(18, 26, [
  ["#22302d", 7, 12, 5, 14],
  ["#8a5f39", 8, 12, 3, 13],
  ["#22302d", 0, 2, 16, 12],
  ["#22302d", 1, 1, 14, 1],
  ["#b98a5a", 1, 3, 14, 10],
  ["#d9b98c", 1, 3, 14, 2],
  ["#8a5f39", 1, 11, 14, 2],
  ["#22302d", 3, 6, 8, 2],
  ["#22302d", 14, 0, 4, 9],
  ["#e2512f", 15, 1, 2, 4],
  ["#cdb27a", 15, 5, 1, 3],
]);
// Everything that goes in a hut
const TREE = paint(18, 32, [
  ["#22302d", 5, 0, 8, 6],
  ["#22302d", 3, 5, 12, 7],
  ["#22302d", 0, 11, 18, 9],
  ["#3f7a4b", 6, 1, 6, 6],
  ["#5f9a55", 4, 6, 10, 5],
  ["#3f7a4b", 1, 12, 16, 7],
  ["#7cb86a", 3, 12, 6, 2],
  ["#22302d", 7, 19, 4, 5],
  ["#8a5f39", 8, 19, 2, 5],
  ["#22302d", 3, 23, 12, 9],
  ["#98a2a3", 4, 24, 10, 7],
  ["#c4cbcc", 4, 24, 10, 2],
]);
const TABLE = paint(28, 20, [
  ["#22302d", 0, 4, 28, 8],
  ["#b98a5a", 1, 5, 26, 4],
  ["#d9b98c", 1, 5, 26, 1],
  ["#8a5f39", 1, 9, 26, 2],
  ["#22302d", 2, 11, 5, 9],
  ["#22302d", 21, 11, 5, 9],
  ["#8a5f39", 3, 11, 3, 8],
  ["#8a5f39", 22, 11, 3, 8],
  ["#22302d", 11, 0, 7, 6],
  ["#e9e2cf", 12, 1, 5, 4],
]);
const WOODBED = paint(26, 34, [
  ["#22302d", 0, 0, 26, 34],
  ["#8a5f39", 1, 1, 24, 6],
  ["#b98a5a", 1, 1, 24, 2],
  ["#6f4a2b", 1, 7, 24, 24],
  ["#f1f7e8", 3, 7, 20, 7],
  ["#cdd7d2", 3, 13, 20, 2],
  ["#5a78b8", 3, 15, 20, 15],
  ["#7c97cf", 3, 15, 20, 3],
  ["#8a5f39", 1, 30, 24, 3],
]);
// A hut from the inside
const HUTROOM = {
  w: 144,
  h: 116,
  bed: { x: 34, y: 58 },
  fire: { x: 108, y: 58 },
  left: { x: 24, y: 96 },
  right: { x: 118, y: 96 },
  door: { x: 72, y: 108 },
  home: { x: 72, y: 62 }, // where whoever lives here stands
};
const HUTPIC = (() => {
  const { w, h } = HUTROOM,
    c = paint(w, h, [["#0b1110", 0, 0, w, h]]),
    g = c.getContext("2d"),
    f = (col, ...box) => {
      g.fillStyle = col;
      g.fillRect(...box);
    };
  f("#22302d", 1, 1, w - 2, h - 2);
  // Boards on the wall, and boards on the floor
  f("#8a5f39", 4, 4, w - 8, 30);
  for (let x = 4; x < w - 4; x += 11) {
    f("#6f4a2b", x, 4, 1, 30);
    f("#9d6f44", x + 1, 4, 1, 30);
  }
  f("#b98a5a", 3, 2, w - 6, 4);
  f("#4a3222", 4, 33, w - 8, 2);
  f("#b08457", 4, 35, w - 8, h - 40);
  for (let y = 35, i = 0; y < h - 5; y += 9, i++) {
    for (let x = 14 + (i % 2) * 26 - 52; x < w - 6; x += 52) {
      const a = Math.max(4, x),
        b = Math.min(w - 4, x + 52),
        tone = hash(x, y, 431);
      f(tone > 0.66 ? "#bb905f" : tone > 0.33 ? "#b08457" : "#a87c50", a, y, b - a, 8);
      f("#c9a070", a, y, b - a, 1);
      for (let k = 0; k < 3; k++)
        f(
          "#9c7247",
          Math.min(b - 9, a + 2 + hash(x, k, y) * 38) | 0,
          y + 2 + ((hash(k, x, y) * 5) | 0),
          7,
          1,
        );
      if (x > 4) f("#8a6438", x, y, 1, 8);
    }
    f("#8a6438", 4, y + 8, w - 8, 1);
  }
  // A window
  f("#22302d", 60, 10, 24, 16);
  f("#7fc0e6", 62, 12, 20, 12);
  f("#b7e0f5", 62, 12, 8, 4);
  f("#22302d", 71, 12, 2, 12);
  // The door
  f("#22302d", 58, h - 7, 28, 7);
  f("#a5854f", 60, h - 6, 24, 6);
  f("#cdb27a", 64, h - 4, 16, 4);
  return c;
})();
ICONS.seeds = SEEDS.toDataURL();
ICONS.carrot = ICONS.townCarrot;

// ---------- The den ----------
// Its door is right below the middle of the pile. Everybody inside is really standing there, as far as the map knows.
const DOOR = { x: DEN.x, y: DEN.y + 16 };
// One floor: nine places for wolves, one for a fire, and one for his bed
const ROOM = {
  w: 224,
  h: 152,
  spots: [
    [74, 58],
    [150, 58],
    [112, 74],
    [40, 78],
    [184, 78],
    [36, 106],
    [188, 106],
    [66, 130],
    [158, 130],
  ].map(([x, y]) => ({ x, y })),
  fire: { x: 112, y: 104 },
  bunk: { x: 112, y: 50 },
  door: { x: 112, y: 144 },
  down: { x: 200, y: 48 },
  up: { x: 24, y: 48 },
};
// What it looks like from the outside: a hill with a door in it
const MOUND = (() => {
  const w = 104,
    h = 62,
    c = paint(w, h, []),
    g = c.getContext("2d"),
    f = (col, ...box) => {
      g.fillStyle = col;
      g.fillRect(...box);
    },
    half = (y) => Math.round(50 * Math.sqrt(Math.max(0, 1 - ((h - 6 - y) / (h - 8)) ** 2)));
  const inside = (x, y) =>
      y >= 3 &&
      y < h - 2 &&
      Math.abs(x - 52) < half(Math.min(y, h - 6)) + (hills(x > 52 ? 9 : 0, y, 6, 421) - 0.5) * 3,
    // Where the grass stops and the dirt starts
    hem = (x) => 35 + ((x * 7) % 5) + ((x * 3) % 4);
  for (let y = 1; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) {
        if (inside(x, y + 1) || inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1))
          f(y < hem(x) ? "#143428" : "#22302d", x, y, 1, 1);
        continue;
      }
      const grain = hills(x, y, 7, 422) - 0.5,
        light = 0.64 - ((x - 52) / 52) * 0.34 - ((y - 26) / 34) * 0.42,
        at = (tones, n) => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(n * tones.length)))];
      if (y < hem(x)) {
        const k = hash(x, y >> 1, 423);
        f(
          at(
            ["#2a6038", "#347440", "#3e8247", "#4a914d", "#5ba457", "#78bd66"],
            light + grain * 0.7 + (k > 0.9 ? 0.2 : k < 0.1 ? -0.2 : 0),
          ),
          x,
          y,
          1,
          1,
        );
      } else
        f(
          y < hem(x) + 2
            ? "#46301c"
            : at(["#54381f", "#64452a", "#755032", "#855d3a", "#956b44"], light + 0.22 + grain * 0.8),
          x,
          y,
          1,
          1,
        );
    }
  // Long grass around the edge, and a few flowers
  for (let x = 6; x < 98; x += 2)
    if (hash(x, 1, 424) > 0.35) {
      let y = 0;
      while (y < h && !inside(x, y)) y++;
      if (y < 40) f(hash(x, 2, 424) > 0.5 ? "#3e8247" : "#5ba457", x, y - 2, 1, 3);
    }
  for (const [x, y, c] of [
    [22, 22, "#ffffff"],
    [34, 11, "#8f9bff"],
    [70, 13, "#ffffff"],
    [84, 26, "#8f9bff"],
  ]) {
    f(c, x, y, 3, 1);
    f(c, x + 1, y - 1, 1, 3);
    f("#ffd257", x + 1, y, 1, 1);
  }
  // Stones along the bottom
  for (const x of [6, 14, 23, 73, 82, 91]) {
    f("#22302d", x - 1, h - 8, 9, 7);
    f("#98a2a3", x, h - 7, 7, 5);
    f("#c4cbcc", x, h - 7, 5, 2);
  }
  // The door
  f("#22302d", 34, 28, 36, 33);
  f("#8a5f39", 35, 32, 5, 28);
  f("#6f4a2b", 64, 32, 5, 28);
  f("#b98a5a", 33, 28, 38, 6);
  f("#d9b98c", 33, 28, 38, 1);
  f("#7f5b38", 33, 33, 38, 1);
  f("#120d0a", 41, 35, 22, 26);
  f("#2b1d12", 41, 56, 22, 4);
  // A paw above it
  f("#3b2a1a", 50, 30, 4, 2);
  for (const x of [48, 51, 54]) f("#3b2a1a", x, 28, 1, 1);
  return c;
})();
const BUNK = paint(30, 34, [
  ["#22302d", 0, 0, 30, 34],
  ["#8a5f39", 1, 1, 28, 6],
  ["#b98a5a", 1, 1, 28, 2],
  ["#6f4a2b", 1, 7, 28, 24],
  ["#e3c79c", 4, 7, 22, 9],
  ["#fff3d6", 6, 8, 18, 6],
  ["#a3713f", 3, 15, 24, 15],
  ["#c98a4f", 4, 16, 22, 12],
  ["#e3c79c", 4, 16, 22, 2],
  ["#7c5229", 9, 21, 3, 1],
  ["#7c5229", 18, 24, 3, 1],
  ["#8a5f39", 1, 30, 28, 3],
]);
// The room, without anybody in it
const drawRoom = (first) => {
  const { w, h } = ROOM,
    c = paint(w, h, [["#0b1110", 0, 0, w, h]]),
    g = c.getContext("2d"),
    f = (col, ...box) => {
      g.fillStyle = col;
      g.fillRect(...box);
    },
    // The same spots every time
    dots = (n, seed, x, y, wide, tall, fn) => {
      let q = seed;
      for (let i = 0; i < n; i++) {
        q = (q * 16807) % 2147483647;
        const a = x + (q % wide);
        q = (q * 16807) % 2147483647;
        fn(a, y + (q % tall), i);
      }
    };
  // The back wall is dirt, held up with wood
  f("#4a3222", 6, 4, w - 12, 34);
  dots(70, 7, 8, 6, w - 18, 28, (x, y, i) => f(i % 3 ? "#5b3f2b" : "#3a271b", x, y, 3, 1));
  dots(9, 31, 14, 8, w - 34, 18, (x, y) => {
    f("#2b1d14", x - 1, y - 1, 6, 5);
    f("#7d8788", x, y, 4, 3);
    f("#a3acac", x, y, 3, 1);
  });
  // The floor, worn down in the middle
  f("#8a6540", 6, 36, w - 12, h - 42);
  g.fillStyle = "#99734a";
  g.beginPath();
  g.ellipse(w / 2, 98, 92, 46, 0, 0, 6.3);
  g.fill();
  g.fillStyle = "#a57f54";
  g.beginPath();
  g.ellipse(w / 2, 100, 62, 30, 0, 0, 6.3);
  g.fill();
  dots(120, 99, 10, 42, w - 22, h - 52, (x, y, i) => f(i % 2 ? "#7b5836" : "#b08a5e", x, y, 2, 1));
  f("#5a3f28", 6, 36, w - 12, 3);
  // Wood all the way around
  for (const x of [6, 74, 146, w - 12]) {
    f("#22302d", x - 1, 3, 8, 36);
    f("#8a5f39", x, 4, 6, 34);
    f("#b98a5a", x, 4, 2, 34);
  }
  f("#22302d", 2, 1, w - 4, 7);
  f("#a9794b", 3, 2, w - 6, 4);
  f("#d9b98c", 3, 2, w - 6, 1);
  for (const x of [2, w - 7]) {
    f("#22302d", x, 7, 5, h - 9);
    f("#6f4a2b", x + 1, 7, 3, h - 10);
  }
  f("#22302d", 2, h - 7, w - 4, 6);
  f("#6f4a2b", 3, h - 6, w - 6, 4);
  f("#8a5f39", 3, h - 6, w - 6, 1);
  if (first) {
    // The way out
    f("#22302d", 96, h - 8, 32, 8);
    f("#a5854f", 98, h - 8, 28, 8);
    f("#cdb27a", 102, h - 6, 20, 6);
  }
  return c;
};
const ROOMS = [drawRoom(true), drawRoom(false)];
// A ladder going up through the ceiling, and a hole with one going down
const LADDER = paint(20, 42, [
  ["#22302d", 1, 0, 18, 42],
  ["#120d0a", 5, 0, 10, 41],
  ["#a9794b", 2, 0, 3, 41],
  ["#8a5f39", 15, 0, 3, 41],
  ...[4, 11, 18, 25, 32].map((y) => ["#d9b98c", 5, y, 10, 2]),
]);
const HOLE = paint(28, 18, [
  ["#22302d", 1, 0, 26, 18],
  ["#22302d", 0, 2, 28, 14],
  ["#7f5b38", 1, 2, 26, 14],
  ["#0d0907", 3, 4, 22, 10],
  ["#a9794b", 8, 1, 2, 12],
  ["#a9794b", 18, 1, 2, 12],
  ["#d9b98c", 10, 5, 8, 1],
  ["#b98a5a", 10, 9, 8, 1],
]);

// ---------- The numbers. Change these to tune the game. ----------
export const CFG = {
  // Time, in seconds
  evening: 80, // when it starts getting dark and you can howl
  nightfall: 95, // when it's fully dark. Sleeping during the day skips to here
  firstLight: 142, // when the dark starts to lift
  dayLength: 150, // morning. Everyone eats and everything grows back
  moon: 6, // days from one full moon to the next
  // The river rises on a full moon, and nobody can cross
  flood: {
    warn: 4, // the first one is at least this many days away when he finds out
    days: 3, // how long the first one stays
    more: 1, // and how much longer each one is than the last
    most: 6,
    every: 3, // it comes back every third full moon
    high: 6, // how much wider the river is on each side
    // What floats by while it's up
    drift: [7, 12], // seconds between them
    speed: 40,
    lane: [15, 43], // how far from the forest's edge of the river they float
    snag: 14, // how close to the bobber one has to get
    crates: 0.65, // how many of them are crates. The rest is driftwood
    crateFight: 1.05,
    woodFight: 0.8,
  },
  // Fishing. Hold Space to reel. The line gets redder the harder he pulls, and snaps at 1.
  fishing: {
    reach: 26, // how close to the water he has to stand
    wait: [2, 6.5], // seconds until something bites
    bite: 1, // seconds to press Space once it does
    start: 0.55, // how far away it is when it's hooked. 0 is caught, and 1 is gone
    reel: 0.21, // how fast it comes in
    pull: 0.36, // how fast the line gets redder while he reels
    calm: 0.95, // and how fast it calms down when he lets go
    drift: 0.045, // how fast the fish swims away when he isn't reeling
    skill: 0.09, // every level makes all of it this much easier
    crew: 14, // seconds for each fish somebody else catches at level 1. Every level is a quarter faster
    big: 0.3, // how much likelier each level after that makes a fish worth 2 meat
    cost: 2,
    // meat: how much is on it, fight: how hard it pulls, rare: how often it bites, from: the fishing level it takes
    // cm: how long they get
    kinds: {
      minnow: { name: "minnow", meat: 1, fight: 0.75, often: 5, from: 0, cm: [6, 14] },
      perch: { name: "perch", meat: 1, fight: 0.95, often: 5, from: 0, cm: [15, 35] },
      trout: { name: "trout", meat: 2, fight: 1.15, often: 3, from: 0.5, cm: [28, 60] },
      pike: { name: "pike", meat: 3, fight: 1.45, often: 1.5, from: 1.5, cm: [50, 110] },
      catfish: { name: "catfish", meat: 3, fight: 1.35, often: 4, from: 1, cm: [45, 120], night: true },
    },
  },
  leave: 3, // days in a row that somebody goes hungry before the newest one leaves

  // Hunting
  speed: { boy: 80, man: 88, wolf: 94, rabbit: 74, deer: 82 },
  animals: {
    // hp: how much hunting it takes, time: seconds until it gets away
    // meat, fur and bones: what's on it, cut: seconds to harvest it
    // level: the tracking skill where it starts to show up. One level higher, you can tell its tracks apart
    rabbit: { hp: 8, time: 12, meat: 1, fur: 1, bones: 1, cut: 1.5, level: 0 },
    deer: { hp: 30, time: 16, meat: 3, fur: 2, bones: 2, cut: 3, level: 1 },
  },
  deerChance: [0.05, 0.15, 0.65], // up to tracking 1, added for each level after that, and the most it gets
  reach: 32, // how close hunters must be
  alone: 3.2, // how much harder people hunt when they're out by themselves
  pounceWait: 0.7, // seconds between pounces

  // Tracking
  marks: 3, // sets of prints in each trail
  trails: 4, // trails in the forest at once, and one more for every new piece of forest
  noTracks: 25, // seconds a day that a pair goes without any before it says so
  trailRegrow: 18, // seconds before a used trail is replaced. Each one comes back by itself
  sniff: 13, // seconds a wolf spends on each set of prints, divided by its tracking skill
  manSniff: 5, // the same, for people. They only have the day
  townTime: 20, // seconds in the village before it counts
  roam: 360, // how far a wolf goes from home to follow tracks

  // Everything that makes somebody wilder or tamer is worth exactly 2, so one thing always cancels out another.
  // On top of that, everybody gets this much closer to the middle every night.
  calm: 1,

  // Comfort is counted every morning, one wolf at a time. The forest's comfort is everyone's added up.
  wolfComfort: {
    meal: 3,
    pile: 2,
    howl: 2,
    forest: 2, // a day in the forest. Everybody gets this or the village one, and nobody gets both
    fire: 2,
    pet: 2,
    growl: 2, // he growled at it instead of petting it
    treat: 2,
    collar: 2,
    fang: 2, // a collar made of bones, the opposite of a sparkly one
    vest: 2, // little clothes
    bed: 2,
    den: 4,
    town: 2, // a day in the village: living there, working there, or following him around it
    dinner: 2, // somebody called everybody to eat after sunset
    bell: 2, // with the bell. Howling is worth the same
  },
  // Each side has a most it could reach, and it gets bigger as the boy learns. Petting, treats, collars, beds, time in the village and the den are extra.
  // Everybody who's in the middle takes up to this much extra food to the other side every night, if it has less.
  // They always leave this many days of food at home.
  share: { each: 5, keep: 2, low: 2 }, // low: how many days of food are left when it says so on the list
  goodNight: 0.8, // how much of that makes a good night
  goodRow: 3, // good nights in a row that bring somebody new
  tents: 3, // how many people can be in a tent before nobody new comes
  maxPack: 7, // including the boy. Every new piece of forest makes room for 2 more
  // The boy's comfort has two halves, worth 10 each. The wolf half counts for the forest, the human half for the village.
  wolfHalf: { meal: 3, pile: 3, howl: 2, hunt: 2 },
  humanHalf: { cooked: 4, fire: 4, chair: 2 },
  // Sleeping in the den, on top of what the pile gives him. The human part is small, and adds up.
  denHalf: { den: 3, room: 1, hearth: 1, bunk: 1 }, // the pack all around him, a roof, a fire on that floor, his own bed
  awake: 2, // staying up all night makes him this much wilder. It isn't a comfort
  // Where he spends his day isn't either: a point for every 20 seconds on one side, and 5 at most
  lean: { every: 20, most: 5 },
  woodsHalf: 2, // a hut in the forest: this much for each half, so it doesn't change him
  townHalf: 3, // a hut in the village, on top of being indoors. The den's match
  // What the boy wears, every night. Fur clothes and a bone necklace add wildness. Human clothes, a village necklace and a
  // collar take it away. The whistle hangs around his neck too, but it doesn't count, so there's still room for one of these.
  wear: { body: 3, neck: 2 },
  bellHalf: 2, // ringing the bell himself, instead of howling
  // What goes in a hut: how much comfort it is for whoever sleeps there, where it goes, and which way it changes them
  room: {
    furbed: { worth: 2, at: ["bed"], way: 1 },
    woodbed: { worth: 2, at: ["bed"], way: -1 },
    fire: { worth: 2, at: ["fire"], way: -1 }, // the same fire he builds anywhere else
    tree: { worth: 2, at: ["left", "right"], way: 1 },
    table: { worth: 2, at: ["left", "right"], way: -1 },
    sculpture: { worth: 2, at: ["left", "right"], way: 1 },
  },
  // Every comfort also makes somebody wilder (1) or tamer (-1), by exactly as much as it's worth.
  // Anything that isn't here is just home or food, and doesn't change anybody.
  ways: {
    boy: {
      meal: 1,
      pile: 1,
      den: 1,
      howl: 1,
      hunt: 1,
      awake: 1,
      outside: 1,
      among: -1,
      cooked: -1,
      fire: -1,
      chair: -1,
      room: -1,
      hearth: -1,
      bunk: -1,
      town: -1,
      bell: -1,
      wildroom: 1,
      tameroom: -1,
      pelt: 1,
      necklace: 1,
      beads: -1,
      shirt: -1,
      collar: -1,
    },
    wolf: {
      pile: 1,
      howl: 1,
      forest: 1,
      growl: 1,
      fang: 1,
      fire: -1,
      bed: -1,
      pet: -1,
      treat: -1,
      collar: -1,
      vest: -1,
      town: -1,
      bell: -1,
      tamegoods: -1,
      wildwork: 1,
      tamework: -1,
    },
    person: {
      howl: 1,
      forest: 1,
      village: -1,
      pelt: 1,
      necklace: 1,
      beads: -1,
      shirt: -1,
      wildgoods: 1,
      tamegoods: -1,
      wildwork: 1,
      tamework: -1,
      wildroom: 1,
      bell: -1,
      tameroom: -1,
    },
  },
  berryMeal: 3, // berries that count as a meal
  carrotMeal: 2, // and carrots

  // Energy. Everything the boy does costs a little.
  energy: 50,
  cost: { track: 1, pounce: 1, pick: 1, stones: 2, harvest: 1, build: 1 }, // build is per second
  eat: { berries: 6, carrot: 8, meat: 15, cooked: 30 },
  nap: 25, // energy from sleeping until dark
  worn: [0.75, 0.15, 0.4], // speed with no energy, how much worse each day without food makes it, and the slowest it gets

  // Carrying. A slot holds one kind of thing.
  reachCrew: 125, // how close somebody has to be for him to give them things, when they're following him
  slots: { boy: 2, person: 2, wolf: 1 }, // without a bag. A wolf without one only carries raw meat for itself
  bag: 4, // how many more slots a bag gives anybody who wears one
  stack: 5, // how many fit in one slot
  tiny: { berries: 10, seeds: 20, cseeds: 20 }, // unless they're really small
  huge: { log: 2 }, // or so big that one takes this many slots, and this much room in storage
  // Harvesting and hauling
  harvHunt: 0.06, // the little bit of hunting anybody learns from harvesting
  moreEach: 0.1, // how much more meat and fur somebody gets off an animal, for each hunting level after the first
  furs: 3, // for one bag, or one bed
  finders: 12, // seconds he has to harvest something he caught before anybody else does
  patience: 5, // seconds somebody stops for him before they get back to work
  quick: 0.08, // how much faster somebody hauls with each level
  haulMeat: 3, // raw meat to carry home for the hauler. A new hunter leaves 2 or 3 a day
  rots: 2, // mornings an animal can lie out there before it's gone
  // Storing. Each side of the river only uses its own.
  // How many slots each one has. They work like his pockets: 5 of one thing in each, 10 berries, 20 bags of seeds, or half a log.
  house: 10, // a stockpile
  shed: 20, // a storehouse

  // Scavenging
  grab: 3, // seconds it takes him to pick something up or look at some tracks. Level 1 is twice as fast, level 2 three times
  perBush: 3, // berries
  perRock: { stone: 2, flint: 1 },
  pay: 3, // meat a day for a job that isn't your own. People only take it cooked
  forget: 5, // seconds before somebody who got interrupted has to start over
  wage: 6, // or this many copper, once they know what it's for
  nightNose: 2, // tracking or hunting a wolf needs to do it in the dark
  firelight: 70, // how far the light of a fire or a lantern reaches
  nightEyes: 4, // tracking needed to see tracks in the dark, and hunting needed to see animals
  flintLevel: 1, // scavenging needed to spot flint
  gather: 4, // seconds to pick something up, divided by scavenging
  placeRange: 72, // how far from the boy he can place something

  // Cooking and fire
  four: 4, // cooked meat the cook asks for: one for everybody in the village
  nearPile: 135, // a fire this close lights up the pile: it keeps you warm, and the wolves see it all night
  cookTime: 4, // seconds for each meat at cooking 1, one at a time, with somebody standing there. It takes twice as long before that
  // Seconds to make each one. Building has its own numbers.
  // What he learns from making one. Everybody else learns half of that.
  makeGain: {
    whistle: 0.12,
    pole: 0.12,
    necklace: 0.12,
    fang: 0.12,
    tool: 0.15,
    clothbag: 0.2,
    toolbag: 0.2,
    beads: 0.12,
    bag: 0.12,
    pelt: 0.15,
    cloth: 0.12,
    shirt: 0.2,
    vest: 0.2,
  },
  // How many fit at each station, for every kind of work there
  crew: {
    fire: { cook: 2 },
    spot: { craft: 2 },
    bench: { craft: 2 },
    loom: { craft: 1 },
    field: { farm: 2 },
    patch: { farm: 1 },
    post: { guard: 1 },
    shop: { trade: 1 },
    ground: { hunt: 2 },
    dock: { fish: 2 },
    store: { haul: 2, scav: 2 }, // for a whole side, and one more for every storage after the first
  },
  whistle: { most: 3, wait: 40 }, // how many come running, and how long they stay
  boneHunt: 2, // how well he hunts before he hears about bones
  crafter: 0.6, // how fast somebody with the Craft job works, next to the boy
  makeTime: {
    tool: 5,
    clothbag: 5,
    toolbag: 5,
    whistle: 4,
    pole: 4,
    necklace: 4,
    fang: 4,
    beads: 4,
    bag: 3,
    pelt: 4,
    cloth: 2,
    shirt: 4,
    vest: 4,
  },
  // Nothing, flint and bone. The old man's axe counts as flint, so that's what the boy starts from when he chops.
  tools: [1, 1.5, 2],
  sawTime: 4, // seconds for each log at the workbench
  wreck: 1.5, // seconds to destroy something he built. Half of what it took comes back
  smartHaul: 2, // from this level on, haulers bring ingredients along when they go to get what's done
  benchHold: 6, // logs haulers leave on one workbench. The rest go in storage
  logSpare: 4, // and storage always keeps this many slots free of logs
  sawn: 4, // boards from one log
  queue: 20, // meat you can put on a fire at once
  stove: 10, // raw meat haulers keep on a fire somebody cooks at. Other stations get what one stack takes
  branches: 20, // branches lying under the trees each morning
  townBranches: 5, // and in the village

  // Teaching is a skill too. It starts at 1, and goes up whenever somebody learns something from the boy.
  teachBonus: 0.25, // how much faster everyone learns with each level of it
  teachGain: 0.03, // each time someone learns by watching
  teachFire: 0.25, // each wolf who learns that fire is safe
  fireLesson: 8, // seconds to teach an ordinary wolf about fire, with teaching at 1
  townFar: 62, // how close a wolf who's scared of fire will go to the town fire
  yellFrom: 62, // how close somebody has to be to scare a wolf off
  fireFar: 125, // how far a wolf stays from its first fire

  manFar: 150, // how far a wolf stays from somebody it doesn't get along with

  // All the way over: they get this many levels better at what their side is good at, and forget what the other side
  // taught them, until they start coming back
  swap: {
    bonus: 2,
    wild: { good: ["track", "kill", "scav"], lost: ["cook", "craft", "farm"] },
    dog: { good: ["guard", "haul"], lost: ["track", "kill"] },
  },
  almost: { wolf: 25, person: 75 }, // how wild they are when it starts to show
  comeHome: 10, // how much closer to home somebody gets when you ask them to come back, once a day
  // How wild everybody is goes from 0 (tame) to 100 (wild). Wolves and the boy start at 100, and people start at 0.
  // Anybody in the middle gets along with both sides. For the boy: past one edge the wolves can't understand him, and past the other the village can't.
  fading: 40, // the wolves start to sound far away
  blurry: 60, // and so do the people
  found: 60, // how wild he turns out to be when he finally looks at himself
  feral: 70, // above this the village doesn't understand him anymore
  deaf: 30, // below this they don't understand him anymore
  hunts: 40, // whoever learned to hunt before anybody knew about wildness starts out this wild

  // Growing the village
  storeGoal: 25, // meat that has to go into the storehouse, raw or cooked, to get the word out
  crowd: 10, // of any one thing that isn't food, before the storehouse needs help
  storeNight: 25, // how much has to be in there at night for people to sleep better
  peopleMax: 11, // every new piece of land for the village makes room for 4 more
  // New land. The village pays in copper and the forest in raw meat. The first piece costs this much, the second twice
  // as much, and so on.
  land: 100,
  landMax: 10, // pieces on each side
  landPeople: 4,
  landWolves: 2,
  silver: 100, // copper in one silver
  villageComfort: {
    meal: 4,
    home: 4,
    store: 2,
    howl: 2,
    carrot: 2,
    forest: 2, // a day in the forest: living there, working there, or following him there
    village: 2, // and a day at home. Everybody gets one or the other
    guard: 2,
    dinner: 2,
    bell: 2,
    pelt: 2,
    shirt: 2, // human clothes, the opposite of fur clothes
    necklace: 2, // made of bones
    beads: 2, // the village's own
    talk: 2, // he understood them, and gave them an answer that fits
  }, // each night, for each person. guard is a wolf looking after the carrots, and pelt is fur clothes
  chop: 2.5, // seconds to chop down a tree
  // The farm. The farmer moves in once somebody in the village is this wild.
  farmWild: 15,
  hens: 4, // how many she brings. One more hatches every day
  hensMax: 12,
  tend: 1.1, // seconds for the farmer to pick or plant one plot
  // His own carrots
  patch: 6, // plants in one plot, and how many one bag of seeds is enough for
  bringSeeds: 15, // bags the farmer brings with her: enough to plant her whole field 6 times
  // Four deer come out every night, and come back until morning unless somebody keeps them away. They split up between
  // every place with carrots, and every two patches of his own bring one more.
  deer: 4,
  deerMore: 2,
  deerEat: 3, // plots each one eats before it's full
  deerBite: 2.2, // seconds for each plot
  deerWait: 2, // seconds a scared one waits before it tries again, once nobody's watching
  deerSpeed: [50, 112], // sneaking over, and running home
  guard: {
    reach: 110, // how far from a guard post the carrots are safe
    zone: 130, // how close to one the boy has to be, to be guarding
    night: 42, // seconds of guarding after dark that make 1 in guarding: about one whole night
    boy: 56, // how close a deer gets to him. Every level adds 7
    wolf: 50, // the same for a guard
    person: 34,
    puff: { wolf: [3.4, 1], person: [5, 1] }, // seconds to catch their breath after a chase, minus this for every level
    awake: 2, // seconds a person stays awake for, plus 10 for every level
    asleep: 10, // and sleeps for, minus 2 for every level
    safe: 2, // carrots that can get eaten on a night that still counts as safe
  },
  bushDays: 2, // days for a raspberry bush to grow
  bushMax: 6,
  // The trader. He never has less copper than this in the morning, and he keeps whatever he makes. He falls asleep unless
  // somebody pays him.
  purse: 60,
  wake: 2,
  sell: {
    meat: 1,
    cooked: 3,
    berries: 1,
    branch: 1,
    stone: 1,
    flint: 3,
    board: 2,
    carrot: 2,
    bags: 10,
    clothbag: 32,
    toolbag: 32,
    necklace: 6,
    ...Object.fromEntries(
      ["axe", "hoe", "pole", "spear", "pick"].flatMap((k) => [
        ["flint" + k, 14],
        ["bone" + k, 22],
      ]),
    ),
    cotton: 2,
    cloth: 6,
    fur: 1,
  },
  lot: { fur: 3 }, // he pays that for this many
  buy: { seeds: 5, cseeds: 10, treat: 6, collar: 40, lantern: 60 },
  // What he has to sell: one of these in each pocket, the most important first. A bag has room for more of them.
  wares: {
    pockets: 4,
    order: ["seeds", "cseeds", "treat", "collar", "lantern", "seeds", "cseeds", "treat", "cseeds", "seeds"],
    each: { seeds: 10, cseeds: 10, treat: 5, collar: 2, lantern: 1 },
    slow: 0.3, // how much of that he finds in a day by himself. With a mailbox, the city sends everything
    cost: 0.5, // what he pays for it, out of what he sells it for
  },

  // Language and the village
  berryStart: 30, // berries in the storehouse at the start. That's all the village has been eating
  berryComfort: 2, // what a meal of berries is worth to somebody in the village. Cooked meat is worth 4
  // What everybody else learns each time they do their own job. It slows down as they get better.
  works: {
    track: 0.05,
    kill: 0.08,
    scav: 0.05,
    cook: 0.05,
    haul: 0.05,
    guard: 0.04,
    farm: 0.05,
    craft: 0.05,
    trade: 0.07,
    fish: 0.06,
  },
  // Farming. Each level picks this many more carrots a day.
  farmEach: 5,
  // Crafting. Every level after the first gets one more board out of a log.
  woodGain: 0.05, // what the boy learns from each tree he chops and each log he saws
  buildGain: 0.15, // and from each thing he builds
  woodLogs: 4, // how many logs the old man saws before he hands over the saw
  woodLesson: 0.13, // what the boy learns from each tree and each log while the old man teaches him
  withHim: 2, // how much faster the first hut goes with the old man there
  lumberjack: 1, // what the old man still remembers
  woodEach: 2, // logs a day for each level, for somebody with the job
  // Working in the city. A shift goes from whenever he gets there until dusk.
  city: {
    bridge: NORTH, // the bridge at the top of the village
    late: 20, // seconds after waking up. Later than this, somebody else gets the job
    wild: 50, // they don't let in anybody who's wilder than this
    pay: { thread: 2, towel: 6, blanket: 12, shirt: 20 },
    learn: { thread: 0.035, towel: 0.08, blanket: 0.1, shirt: 0.12 },
    // At home: how much crafting each thing takes
    level: { shirt: 2, vest: 3 },
    call: 14, // seconds before a weaver gets up and gets the thread herself
    busy: 4, // how long a thread lasts her
    order: 7, // seconds between orders
    weave: 1.6, // seconds at the loom for each color
    time: { towel: 24, blanket: 32, shirt: 36 }, // before an order is gone
  },
  // The city's mailbox
  mail: {
    // What there's always room for: this much copper for this many
    open: { cooked: [2, 1], fur: [1, 2], bones: [1, 2], board: [1, 1] },
    keep: 100, // the most he can tell a standing order to leave at home: a whole storehouse
    batch: 5, // a hauler waits until there's this much to bring
    more: 1.5, // contracts pay this much more than the trader
    offers: 3, // how many contracts there are at once
    sizes: { board: 30, branch: 40, stone: 40, flint: 15, carrot: 30, bags: 6, necklace: 8, cloth: 10 },
  },
  // Trading. Customers only spend what he paid them, and everybody buys one thing a day at most.
  trade: {
    // In copper. A wolf pays the same amount in meat
    price: {
      berries: 1,
      branch: 1,
      stone: 1,
      meat: 2,
      carrot: 2,
      board: 3,
      cotton: 3,
      cooked: 4,
      flint: 4,
      fur: 4,
      cloth: 8,
    },
    each: 3, // customers a day for every level of whoever runs the shop
    keep: 5, // it never sells the last few of anything
    move: 2, // how much closer to the middle somebody gets from the other side's things. It's comfort, too
    lesson: 0.3, // what the boy learns from each customer the first time
    saves: 20, // the most copper anybody holds on to
    // When the boy works there himself
    rush: {
      line: 4, // customers in line
      wait: 45, // seconds each of them stays for
      gap: [1.5, 4], // seconds the bar has left when somebody gets there
      most: 3, // how many of one thing they ask for
      visits: 3, // how often the same person comes back in a day
      again: 20, // and the seconds in between
      near: 170, // they keep coming while he's this close, so he can run and get things
      tip: 1, // copper, for serving somebody before half of their time is up
    },
    spree: 5, // the trader shops in the forest once a day, and buys this many of one thing
    shelf: 10, // things from the forest that he has room for
    near: 170, // how far from the bridge the hut can be, or nobody from the village would go
  },
  // Working at the same station
  pair: {
    learn: 2, // how much faster somebody learns next to somebody better
    along: 2, // comfort for a wolf and a person who worked together that day. It moves them both toward the middle
    mixed: 1.5, // how much better a person and a wolf are together
    near: 160, // how close they have to be
  },
  farmGain: 0.05, // what the boy learns from each carrot he picks or plants
  farmer: 3, // what the farmer already knows
  // What somebody learns each time they watch you. Wolves: a fixed amount. People: this much of the gap between you.
  watch: {
    track: { wolf: 0.24, person: 0.06 }, // each set of prints
    kill: { wolf: 0.3, person: 0.22 }, // each catch
    scav: { wolf: 0.2, person: 0.12 }, // each thing you pick up
    cook: { wolf: 0.3, person: 0.25 }, // each meat you cook
    haul: { wolf: 0.3, person: 0.3 }, // each slot of things you put away
    farm: { wolf: 0.4, person: 0.3 }, // each patch you pick or plant
    craft: { wolf: 0.2, person: 0.15 }, // each tree you chop and each log you saw
    trade: { wolf: 0.3, person: 0.3 }, // each customer
    fish: { wolf: 0.3, person: 0.3 }, // each fish
    guard: { wolf: 0.12, person: 0.1 }, // each deer you scare, after the first night
  },
  manPile: [105, 170], // how far the hunter stays from the pile: with you, and alone
  manDen: [64, 78], // and once the wolves rest inside the den
};

// Things the boy can make, once he knows how
export const RECIPES = {
  fire: {
    name: "Fire",
    about: "A cooking recipe. Cook on it and rest by it. Close to the pile, it keeps you warm all night.",
    needs: { branch: 5, flint: 2, stone: 4 },
    work: 8, // seconds of building
  },
  stock: {
    name: "Stockpile",
    about: `${CFG.house} slots, on whichever side of the river you build it. ${CFG.stack} of one thing fit in each. You choose what goes in.`,
    needs: { branch: 5, stone: 4 }, // one slot of each, so he can carry it all with just his hands
    work: 6,
    where: "any",
  },
};
// where: "in" is in the pile, "pile" is near the wolves, "forest" is anywhere on their side, "village" is across the
// river, "any" is either side.
// big: how much more room it needs than a fire.
Object.assign(RECIPES, {
  bench: {
    name: "Workbench",
    about: `Where logs turn into boards. One log makes ${CFG.sawn}, and one more for every level of crafting after the first.`,
    needs: { log: 1 },
    work: 4,
    where: "any",
    big: 2,
  },
  chair: {
    name: "Rocking chair",
    about: `Your own one. Sit in it once a day for +${CFG.humanHalf.chair} comfort, instead of the one next to the old man.`,
    needs: { board: 4 },
    work: 5,
    where: "any",
    big: -3,
  },
  hut: {
    name: "Hut",
    about: "A home for one person. You decide who lives in it, and it can be you.",
    needs: { board: 12, stone: 6 },
    work: 14,
    where: "any",
    big: 13,
  },
  stall: {
    name: "Shop",
    about: "A little market shop for the trader.",
    needs: { board: 8, branch: 4 },
    work: 10,
    where: "village",
    big: 10,
  },
  lamp: {
    name: "Lantern",
    about: "A fire that nobody is scared of. Hang it close to the pile and every wolf gets the comfort.",
    needs: { lantern: 1 },
    work: 1,
    where: "any",
    big: -5,
  },
});
RECIPES.stock.big = 9;
RECIPES.spot = {
  name: "Crafting spot",
  about: "A clearing, and somewhere to sit. Bags and fur clothes get made here.",
  needs: {},
  work: 3,
  where: "any",
  big: 4,
};
RECIPES.loom = {
  name: "Loom",
  about: "Like the ones in the city. Cloth gets made here, and everything that's made out of cloth.",
  needs: { board: 8, branch: 4 },
  work: 10,
  where: "any",
  big: 6,
};
RECIPES.shed = {
  name: "Storehouse",
  about: `${CFG.shed} slots, twice as many as a stockpile. You choose what goes in, and it goes on either side of the river.`,
  needs: { board: 20, stone: 10 },
  work: 16,
  where: "any",
  big: 12,
};
RECIPES.bush = {
  name: "Raspberry bush",
  about: `Takes ${CFG.bushDays} days to grow. After that it has berries every morning.`,
  needs: { berries: 12 },
  work: 2,
  where: "pile",
  big: -3,
};
RECIPES.patch = {
  name: "Plot",
  about: `Room for ${CFG.patch} plants, on either side of the river. You pick which seeds go in it and who farms it. Deer like everything that's green.`,
  needs: { branch: 4 },
  work: 3,
  where: "any",
  big: 5,
};
RECIPES.post = {
  name: "Guard post",
  about: "Whoever guards here keeps the deer away from everything that grows inside the circle.",
  needs: { board: 4, branch: 5 },
  work: 5,
  where: "any",
  big: -4,
};
RECIPES.stand = {
  name: "Trading hut",
  about: "Sells the forest's things to the village. It has to be close to the bridge. You can only have one.",
  needs: { board: 10, branch: 5, fur: 2 },
  work: 10,
  where: "forest",
  big: 10,
};
RECIPES.ground = {
  name: "Hunting spot",
  about: "Two hunters who get along share it. The better one teaches the other twice as fast.",
  needs: { branch: 8, fur: 2 },
  work: 5,
  where: "forest",
  big: 2,
};
const NAMES = { branch: "Branches", flint: "Flint", stone: "Stones" };
RECIPES.bag = {
  name: "Bag",
  about: `${CFG.bag} more slots for whoever wears it. The first one is yours.`,
  needs: { fur: CFG.furs },
  gives: { bags: 1 },
};
RECIPES.bed = {
  name: "Little bed",
  about: `Goes in the pile. One wolf claims it, and it's +${CFG.wolfComfort.bed} comfort every night.`,
  needs: { fur: CFG.furs },
  work: 3,
  where: "in",
};
RECIPES.den = {
  name: "Den",
  about: "A home for all of you. It gets dug right into the pile, and you can go inside.",
  needs: { board: 16, stone: 10, branch: 10 },
  work: 20,
  where: "den",
};
RECIPES.floor = {
  name: "New floor",
  about: "Dig deeper. It has room for nine more little beds, and its own fire and a bed for you.",
  needs: { board: 10, stone: 10 },
  work: 16,
  where: "den",
};
RECIPES.bunk = {
  name: "Bed for you",
  about: `One on each floor of the den. +${CFG.denHalf.bunk} comfort for you when you sleep on that floor.`,
  needs: { board: 4, fur: 3 },
  work: 5,
  where: "den",
};
RECIPES.pelt = {
  name: "Fur clothes",
  about: `For somebody in the village. +${CFG.villageComfort.pelt} comfort and +${CFG.villageComfort.pelt} wildness every day.`,
  needs: { fur: 4 },
  gives: { pelt: 1 },
};
RECIPES.whistle = {
  name: "Bone whistle",
  about: "Blow it at a station, and the best workers who don't have one come running.",
  needs: { bones: 2 },
  gives: { whistle: 1 },
};
RECIPES.pole = {
  name: "Fishing pole",
  about: "A stick, a string and a hook made out of bone.",
  needs: { branch: 2, bones: 1, fur: 1 },
  gives: { pole: 1 },
};
RECIPES.necklace = {
  name: "Bone necklace",
  about: `For you, or somebody in the village. +${CFG.wear.neck} comfort and +${CFG.wear.neck} wildness every night. The trader pays ${CFG.sell.necklace} copper for one.`,
  needs: { bones: 2 },
  gives: { necklace: 1 },
};
RECIPES.fang = {
  name: "Bone collar",
  about: `For a wolf. +${CFG.wolfComfort.fang} comfort and +${CFG.wolfComfort.fang} wildness every night. Nobody can wear two collars.`,
  needs: { bones: 2, fur: 1 },
  gives: { fang: 1 },
};
RECIPES.beads = {
  name: "Village necklace",
  about: `Wooden beads, for you or somebody in the village. +${CFG.wear.neck} comfort and −${CFG.wear.neck} wildness every night. Nobody can wear two necklaces.`,
  needs: { board: 2 },
  gives: { beads: 1 },
};
RECIPES.dock = {
  name: "Fishing spot",
  about:
    "Two seats next to the river. Whoever fishes here puts the meat in storage, and the better one teaches the other.",
  needs: { branch: 6, stone: 2 },
  work: 5,
  where: "bank",
};
RECIPES.cloth = {
  name: "Cloth",
  about: "Over, under, over, under.",
  needs: { cotton: 2 },
  gives: { cloth: 1 },
};
RECIPES.shirt = {
  name: "Human clothes",
  about: `For somebody in the village. +${CFG.villageComfort.shirt} comfort and −${CFG.villageComfort.shirt} wildness every day. They can't wear fur clothes at the same time.`,
  needs: { cloth: 3 },
  gives: { shirt: 1 },
};
RECIPES.vest = {
  name: "Little wolf clothes",
  about: `For a wolf. +${CFG.wolfComfort.vest} comfort and −${CFG.wolfComfort.vest} wildness every night. It can wear a collar too.`,
  needs: { cloth: 2 },
  gives: { vest: 1 },
};
// What a workbench and a fire are for
RECIPES.board = {
  name: "Boards",
  about: "",
  needs: { log: 1 },
  gives: { board: CFG.sawn }, // more, for somebody who's better at it
};
RECIPES.cooked = {
  name: "Cooked meat",
  about: "One at a time, and only while you stand next to it.",
  needs: { meat: 1 },
  gives: { cooked: 1 },
};
RECIPES.bell = {
  name: "Dinner bell",
  about:
    "A hollow log, and a stick to hit it with. Ring it after sunset instead of howling, and everybody loses wildness instead of gaining it.",
  needs: { log: 1, branch: 3 },
  work: 4,
  where: "any",
  big: -2,
};
RECIPES.mailbox = {
  name: "Mailbox",
  about:
    "For writing to the city. They buy a lot at once, and they don't care who you are. There's room for one on each side of the river, and then each one only takes care of its own side.",
  needs: { board: 3, branch: 2 },
  work: 5,
  where: "any",
  big: -2,
};
const inRoom = (k) =>
  `+${CFG.room[k].worth} comfort and ${CFG.room[k].way > 0 ? "+" : "−"}${CFG.room[k].worth} wildness for whoever sleeps here.`;
Object.assign(RECIPES, {
  furbed: { name: "Fur pile", about: inRoom("furbed"), needs: { fur: 3 }, work: 3, where: "hut" },
  woodbed: { name: "Wooden bed", about: inRoom("woodbed"), needs: { board: 4 }, work: 4, where: "hut" },
  tree: { name: "Little tree", about: inRoom("tree"), needs: { branch: 4, stone: 2 }, work: 3, where: "hut" },
  table: { name: "Table", about: inRoom("table"), needs: { board: 3 }, work: 3, where: "hut" },
  sculpture: {
    name: "Bone sculpture",
    about: inRoom("sculpture"),
    needs: { bones: 6 },
    work: 5,
    where: "hut",
  },
});
const WOOD = { log: "Logs", board: "Boards" };
// Where people put what they find
const FARMER_LOOK = ["#d9b04a", "#6b8f4e", "#4a6b38"];
const TOWN = {
  meat: "town",
  cooked: "townCooked",
  berries: "townBerries",
  carrot: "townCarrot",
  branch: "townBranch",
  log: "townLog",
  board: "townBoard",
  stone: "townStone",
  flint: "townFlint",
  fur: "townFur",
  bags: "townBags",
  treat: "townTreat",
  collar: "townCollar",
  pelt: "townPelt",
  bones: "townBones",
  necklace: "townNecklace",
  fang: "townFang",
  beads: "townBeads",
  cotton: "townCotton",
  cloth: "townCloth",
  cseeds: "townCseeds",
  shirt: "townShirt",
  vest: "townVest",
  lantern: "townLantern",
  seeds: "townSeeds",
};
// ---------- Tools ----------
// Five kinds, in flint and in bone. A bone one is made out of a flint one, so nobody skips a step.
// Whoever holds the right one for their job is better at it. The wrong one does nothing.
const TOOLKINDS = {
  axe: { name: "axe", job: "Making boards", does: ["1.5 times the logs a day", "Twice the logs a day"] },
  hoe: { name: "hoe", job: "Farming", does: ["1.5 times the carrots a day", "Twice the carrots a day"] },
  pole: { name: "fishing pole", job: "Fishing", does: ["Fishes 1.5 times as fast", "Fishes twice as fast"] },
  spear: { name: "spear", job: "Hunting", does: ["Hunts 1.5 times as well", "Hunts twice as well"] },
  pick: {
    name: "pickaxe",
    job: "Scavenging",
    does: ["1.5 times the stone and flint", "Twice the stone and flint"],
  },
};
// What the boy gets out of his own. He has no limit on logs or carrots, so his are about how fast he goes.
const HIS_TOOLS = {
  axe: ["Like the old man's", "Chops a third faster"],
  hoe: ["Picks and plants 1.5 times as fast", "Picks and plants twice as fast"],
  pole: ["Works just as well for you", "Works just as well for you"],
  spear: ["Pounces 1.5 times as hard", "Pounces twice as hard"],
  pick: ["1.5 times the stone and flint", "Twice the stone and flint"],
};
const TOOLS = {}; // flintaxe: { kind: "axe", tier: 1, name, job, does }
["flint", "bone"].forEach((m, i) => {
  for (const [kind, q] of Object.entries(TOOLKINDS))
    TOOLS[m + kind] = {
      kind,
      tier: i + 1,
      job: q.job,
      does: q.does[i],
      name: `${i ? "Bone" : "Flint"} ${q.name}`,
    };
});
const toolArt = (kind, tier) => {
  const [edge, dark] = tier > 1 ? ["#f4ecd8", "#cfc3a4"] : ["#aebbc4", "#74838e"],
    line = "#22302d",
    wood = "#a9794b",
    // A handle from the bottom left to the top right
    slope = (from, to) => [
      ...Array.from({ length: to - from }, (_, i) => [line, from + i, 13 - from - i, 3, 3]),
      ...Array.from({ length: to - from }, (_, i) => [wood, from + 1 + i, 14 - from - i, 1, 1]),
    ];
  return paint(
    16,
    16,
    {
      axe: [
        ...slope(1, 11),
        [line, 6, 0, 6, 4],
        [line, 4, 1, 6, 7],
        [dark, 7, 1, 4, 2],
        [edge, 5, 2, 4, 5],
        [dark, 8, 3, 2, 3],
      ],
      hoe: [...slope(1, 11), [line, 5, 0, 9, 4], [line, 4, 1, 4, 7], [dark, 6, 1, 7, 2], [edge, 5, 2, 2, 5]],
      pole: [
        ...slope(1, 12),
        [edge, 13, 3, 1, 7],
        [line, 10, 9, 5, 4],
        [edge, 11, 10, 3, 1],
        [edge, 11, 11, 1, 1],
        [edge, 13, 9, 1, 2],
      ],
      spear: [
        ...slope(0, 10),
        [line, 9, 0, 7, 7],
        [dark, 10, 3, 3, 3],
        [edge, 11, 2, 3, 3],
        [edge, 13, 1, 2, 2],
      ],
      pick: [
        ...slope(1, 11),
        [line, 3, 0, 8, 4],
        [line, 10, 2, 5, 9],
        [edge, 4, 1, 6, 2],
        [dark, 10, 3, 2, 2],
        [edge, 12, 4, 2, 6],
      ],
    }[kind],
  );
};
// Two more bags, out of cloth. A tool backpack is for wolves, and it holds one tool.
const bagArt = (tool) =>
  paint(14, 15, [
    ["#22302d", 4, 0, 6, 4],
    ["#22302d", 0, 3, 14, 12],
    ["#c9b98f", 5, 1, 4, 1],
    [tool ? "#7fa06a" : "#e9e2cf", 1, 4, 12, 10],
    [tool ? "#93b67c" : "#f7f2e4", 1, 4, 12, 3],
    ["#22302d", 1, 8, 12, 1],
    [tool ? "#c98a4f" : "#c9b98f", 5, 7, 4, 4],
    ...(tool
      ? [
          ["#a9794b", 11, 1, 1, 9],
          ["#aebbc4", 10, 0, 3, 2],
        ]
      : []),
  ]);
const TOOLPICS = {
  ...Object.fromEntries(Object.entries(TOOLS).map(([k, q]) => [k, toolArt(q.kind, q.tier)])),
  clothbag: bagArt(false),
  toolbag: bagArt(true),
};
// How many more slots each one gives
const BAGS = { bags: CFG.bag, clothbag: CFG.bag + 2, toolbag: CFG.bag };
// What a wolf's backpack turns into, once there's something in it
const PACKS = {
  axe: "Tree cutting backpack",
  hoe: "Farming backpack",
  pole: "Fishing backpack",
  spear: "Hunting backpack",
  pick: "Digging backpack",
};
for (const [k, q] of Object.entries(TOOLS))
  RECIPES[k] = {
    name: q.name,
    about: `${q.job}: ${q.does[0].toLowerCase() + q.does.slice(1)}. For somebody in the village, a wolf with a tool backpack, or you.`,
    needs: q.tier > 1 ? { ["flint" + q.kind]: 1, bones: 4 } : { flint: 2, board: 2 },
    gives: { [k]: 1 },
  };
Object.assign(RECIPES, {
  clothbag: {
    name: "Cloth bag",
    about: `${BAGS.clothbag} more slots, for you or anybody else. That's ${BAGS.clothbag - BAGS.bags} more than a little bag.`,
    needs: { cloth: 4 },
    gives: { clothbag: 1 },
  },
  toolbag: {
    name: "Tool backpack",
    about: `For a wolf. ${BAGS.toolbag} more slots, and it holds one tool, so the wolf can use it. Put an axe in it, and it's a tree cutting backpack.`,
    needs: { cloth: 4 },
    gives: { toolbag: 1 },
  },
});
for (const [k, im] of Object.entries(TOOLPICS)) {
  ICONS[k] = im.toDataURL();
  TOWN[k] = "town" + k[0].toUpperCase() + k.slice(1);
}
// The village's things have the same pictures
for (const k in TOWN) ICONS[TOWN[k]] ??= ICONS[k];
// Everything that takes up room, and the six kinds a stockpile can be told to keep
const KINDS = [
  "meat",
  "cooked",
  "berries",
  "carrot",
  "fur",
  "branch",
  "log",
  "board",
  "stone",
  "flint",
  "bags",
  "treat",
  "collar",
  "lantern",
  "seeds",
  "pelt",
  "bones",
  "necklace",
  "fang",
  "beads",
  "cotton",
  "cloth",
  "cseeds",
  "shirt",
  "vest",
];
KINDS.push(...Object.keys(TOOLPICS));
const GROUPS = {
  meat: ["Meat", ["meat", "cooked"]],
  food: ["Berries", ["berries"]],
  carrot: ["Carrots", ["carrot"]],
  seeds: ["Seeds", ["seeds", "cseeds"]],
  cotton: ["Cotton", ["cotton"]],
  wood: ["Wood", ["branch", "log", "board"]],
  stone: ["Stones and flint", ["stone", "flint"]],
  fur: ["Furs", ["fur"]],
  gear: [
    "Everything else",
    [
      ...Object.keys(TOOLPICS),
      "bags",
      "treat",
      "collar",
      "lantern",
      "pelt",
      "bones",
      "necklace",
      "fang",
      "beads",
      "cloth",
      "shirt",
      "vest",
    ],
  ],
};
// Everything that grows in a plot: what comes out of each kind of seed
const CROPS = {
  seeds: { crop: "carrot", name: "carrots", bag: "carrot seeds", from: "The trader sells more." },
  cseeds: { crop: "cotton", name: "cotton", bag: "cotton seeds", from: "The mailbox sells more." },
};
const GROUP = Object.fromEntries(
  Object.entries(GROUPS).flatMap(([id, [, kinds]]) => kinds.map((k) => [k, id])),
);
const groupOf = (k) => GROUP[k];
const ALL = {
  meat: true,
  food: true,
  carrot: true,
  seeds: true,
  cotton: true,
  wood: true,
  stone: true,
  fur: true,
  gear: true,
};
// Everything the morning report keeps track of
const THINGS = {
  berries: "Berries",
  meat: "Raw meat",
  cooked: "Cooked meat",
  ...NAMES,
  town: "Raw meat",
  townCooked: "Cooked meat",
  townBerries: "Berries",
  townBranch: "Branches",
  townStone: "Stones",
  townFlint: "Flint",
  townLog: "Logs",
  townBoard: "Boards",
  townCarrot: "Carrots",
  fur: "Furs",
  townFur: "Furs",
  townBags: "Bags",
  townTreat: "Dog treats",
  townCollar: "Sparkly collars",
  townPelt: "Fur clothes",
  townLantern: "Lanterns",
  townSeeds: "Carrot seeds",
  carrot: "Carrots",
  seeds: "Carrot seeds",
  ...WOOD,
  pack: "Raw meat on the wolves",
  copper: "Copper",
  treat: "Dog treats",
  collar: "Sparkly collars",
  pelt: "Fur clothes",
  bones: "Bones",
  townBones: "Bones",
  necklace: "Bone necklaces",
  townNecklace: "Bone necklaces",
  fang: "Bone collars",
  townFang: "Bone collars",
  beads: "Village necklaces",
  townBeads: "Village necklaces",
  cotton: "Cotton",
  townCotton: "Cotton",
  cloth: "Cloth",
  townCloth: "Cloth",
  cseeds: "Cotton seeds",
  townCseeds: "Cotton seeds",
  shirt: "Human clothes",
  townShirt: "Human clothes",
  vest: "Little wolf clothes",
  townVest: "Little wolf clothes",
  bags: "Bags",
  lantern: "Lanterns",
};
for (const k of Object.keys(TOOLPICS))
  THINGS[k] = THINGS[TOWN[k]] = TOOLS[k]
    ? `${TOOLS[k].name}s`
    : { clothbag: "Cloth bags", toolbag: "Tool backpacks" }[k];

export const JOBS = {
  hunt: "Hunt",
  cook: "Cook",
  scav: "Scavenge",
  haul: "Haul",
  farm: "Farm",
  craft: "Craft",
  guard: "Guard",
  trade: "Trade",
  fish: "Fish",
  follow: "Follow",
  rest: "Rest",
};
// Wolves who join later: [name, tracking, hunting]
const NEW = [
  ["The grey wolf", 1.4, 0.8],
  ["The loud wolf", 0.6, 1.6],
  ["The quiet wolf", 1.6, 0.6],
];
// After those three, they're made up as they arrive: a name, and a coat of [body, dark, light]
const PACK_NAMES = [
  "spotted",
  "tall",
  "sleepy",
  "red",
  "scruffy",
  "white",
  "limping",
  "young",
  "hungry",
  "curious",
].concat([
  "dusty",
  "silver",
  "stubborn",
  "small",
  "one-eared",
  "black",
  "gentle",
  "fast",
  "muddy",
  "old grey",
]);
const COATS = [
  ["#7d6a58", "#574839", "#bba88f"],
  ["#4a4f5a", "#30343d", "#868d9b"],
  ["#b9734a", "#874f30", "#ecc09a"],
  ["#c9c2b4", "#9a9385", "#f7f3e8"],
  ["#6c7a6a", "#4a5649", "#a9b7a5"],
  ["#93837a", "#695c55", "#cfc1b8"],
];

// People who come to live in the village. The trader is always first. The rest are made up as they arrive.
const TRADER_LOOK = ["#2b2233", "#7a4f9a", "#573572"];
const HAIR = ["#2d1c14", "#6b3f22", "#b98a3a", "#a5482e", "#1f1f28", "#8a8378"];
const SHIRTS = [
  ["#4f8a6b", "#376450"],
  ["#c08a3e", "#8f642a"],
  ["#5a78b8", "#3f568a"],
  ["#b0607a", "#814358"],
  ["#7d7a55", "#59573b"],
  ["#4c9aa8", "#336d78"],
];
// [name, is it a woman]
const ROMANS = [
  ["Marcus", false],
  ["Livia", true],
  ["Quintus", false],
  ["Flavia", true],
  ["Gaius", false],
  ["Tullia", true],
  ["Lucius", false],
  ["Cassia", true],
  ["Titus", false],
  ["Drusilla", true],
  ["Septimus", false],
  ["Aurelia", true],
  ["Felix", false],
  ["Claudia", true],
  ["Rufus", false],
  ["Octavia", true],
  ["Cassius", false],
  ["Marcella", true],
  ["Decimus", false],
  ["Sabina", true],
  ["Hadrian", false],
  ["Valeria", true],
  ["Nero", false],
  ["Priscilla", true],
  ["Brutus", false],
  ["Junia", true],
];
const TRADES = [
  { track: 1.2, kill: 1.3, furs: true, job: "hunt" },
  { scav: 1.5, job: "scav" },
  { cook: 1.5, job: "cook" },
  { haul: 1.5, job: "haul" },
];

const STICK = 46; // how far the thumb can push, in screen pixels
// The saves live in localStorage. The first one keeps the name it had when there was only one.
const KEY = "chasing-utopia-2d-v1",
  SLOT = "chasing-utopia-2d-slot"; // which one he played last
export const SAVES = [1, 2, 3];
const keyOf = (n) => (n === 1 ? KEY : `${KEY}-${n}`);
const readSave = (n) => {
  try {
    const j = JSON.parse(localStorage.getItem(keyOf(n)));
    return j && j.v === 1 && j.open ? j : null;
  } catch {
    return null;
  }
};
export function lastSlot() {
  try {
    const n = Number(localStorage.getItem(SLOT));
    return SAVES.includes(n) ? n : 1;
  } catch {
    return 1;
  }
}
export function setSlot(n) {
  try {
    localStorage.setItem(SLOT, n);
  } catch {
    /* storage is off */
  }
}
export function wipeSave(n) {
  try {
    localStorage.removeItem(keyOf(n));
  } catch {
    /* storage is off */
  }
}
// What's in each save, for the list
export const listSaves = () =>
  SAVES.map((n) => {
    const s = readSave(n);
    return {
      n,
      day: s ? s.day : null,
      wolves: s?.beings ? s.beings.length - 1 : 0,
      people: s?.village ? s.people?.length || 0 : 0,
    };
  });
const rnd = (a, b) => a + Math.random() * (b - a),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(canvas, onUi, saveNo = 1) {
  const timers = [],
    later = (f, ms) => timers.push(setTimeout(f, ms));

  // ---------- State ----------
  const HUNTER = { x: FIRE.x - 18, y: FIRE.y + 36 }; // where he stands in the village
  const HOMES = {
    cook: { x: FIRE.x + 26, y: FIRE.y - 10 },
    hunter: HUNTER,
    man: MAN,
    hauler: { x: STORE.x - 29, y: STORE.y + 8 },
  };
  const being = (id, name, track, kill, job, more) => ({
    id,
    name,
    track,
    kill,
    scav: 0,
    cook: 0,
    furs: false, // knows how to get the fur off what they harvest
    boned: false, // and the bones out of it
    haul: 0,
    guard: 0,
    farm: 0,
    craft: 0,
    trade: 0,
    fish: 0,
    cash: 0, // what's left of what he paid them for extra jobs: copper, or meat for a wolf
    bought: 0, // the last day they bought something
    shopping: null, // the shop they're on their way to
    shopAt: null, // the side of the shop they work in
    weave: 0, // only the boy: how far the weavers let him go in their shop
    log: false, // carrying one to the workbench
    mat: null, // what they're making at a station. They're holding everything it takes
    cuts: null, // trees they chopped today: [day, how many]
    reaped: null, // carrots they picked today: [day, how many]
    post: null, // the guard post they work at
    pair: null, // the hunting spot they share with somebody
    teach: 0, // only the boy, so far
    job,
    own: null, // people: the job they do for free. For wolves it's hunting
    paid: 0, // the last day they got paid for any other job
    seen: 0, // people: the last day they got a good look at a wolf with a collar
    town: 0, // wolves: seconds they've been working in the village since the morning
    hen: 0, // wolves: the last night they got a chicken for guarding
    waited: 0, // wolves: the last day they stayed out of the forest because people were in it
    carry: null, // what they're bringing home: { branch: 1 }
    load: null, // what they're hauling: { k, n, from, to }
    meat: 0, // the raw meat in their mouth, or their pockets. It's what wolves eat
    fur: 0, // and the furs
    bones: 0, // and the bones
    cut: 0, // seconds they've been harvesting
    bag: false, // wears a bag: true is the little one, and the others are "clothbag" and "toolbag"
    tool: null, // what they're holding. A wolf needs a tool backpack for it
    hungry: false, // didn't get breakfast
    thin: 0, // and how many days in a row that's been
    ate: "berries", // people: what they had for breakfast
    worked: false,
    hunted: false, // followed tracks or was in on a catch today
    fire: 0, // how used to fire it is, from 0 to 1
    wild: 100,
    dog: false,
    collar: false,
    fang: false, // wolves: wearing a bone collar instead
    pelt: false, // people: wearing fur clothes
    neck: null, // people: "necklace" or "beads", and only the boy can wear a "collar"
    shirt: false, // or human clothes
    vest: false, // wolves: wearing little clothes
    treated: false, // had a treat today
    tent: null, // people: which tent they sleep in
    petted: false,
    growled: false, // instead of petting it
    last: null, // last night's comfort
    x: DEN.x,
    y: DEN.y,
    f: 1,
    mv: false,
    ...more,
  });
  const folk = () => [
    being("cook", "The cook", 0, 0, "cook", {
      human: true,
      own: "cook",
      wild: 0,
      ...HOMES.cook,
      f: -1,
      cook: 5,
    }),
    // He picks berries until somebody teaches him to hunt. Then he's the hunter
    being("hunter", "The scavenger", 0.2, 0.3, "scav", {
      human: true,
      own: "scav",
      scav: 1.5,
      wild: 10,
      ...HUNTER,
      f: -1,
      furs: true,
    }),
    being("man", "The old man", 0, 0, "sit", { human: true, wild: 0, ...MAN }),
    being("hauler", "The hauler", 0, 0, "haul", {
      human: true,
      own: "haul",
      wild: 0,
      ...HOMES.hauler,
      f: 1,
      haul: 1,
    }),
  ];
  const fresh = () => ({
    v: 1,
    stage: "wake",
    t: 0,
    day: 1,
    meat: 0,
    howled: false,
    came: 0, // how many wolves have joined
    mine: { meal: 0, pile: 0, howl: 0, hunt: 0, cooked: 0, fire: 0, chair: 0 }, // the boy's comfort last night
    good: { forest: 0, village: 0 }, // good nights in a row on each side
    rocked: 0, // the last day he sat in the rocking chair
    pocket: {}, // what he's carrying: { branch: 5 }
    bag: false,
    fur: 0,
    townFur: 0,
    furKnown: false, // the hunter showed him how to harvest
    // In the forest's storage. The ones he's carrying are in his pockets, like everything else.
    bags: 0,
    townBags: 0,
    townTreat: 0,
    townCollar: 0,
    pelt: 0,
    townPelt: 0,
    bones: 0,
    townBones: 0,
    necklace: 0,
    fang: 0,
    townFang: 0,
    townNecklace: 0,
    beads: 0,
    townBeads: 0,
    boneKnown: false, // the pup showed him what a bone can do
    whistle: false, // he made one
    cotton: 0,
    townCotton: 0,
    cloth: 0,
    townCloth: 0,
    cseeds: 0,
    townCseeds: 0,
    shirt: 0,
    townShirt: 0,
    vest: 0,
    townVest: 0,
    shared: null, // who took food to the other side last night
    shareSeen: false,
    coming: {}, // what he bought from the city today
    spots: [], // crafting spots
    spotSeen: false, // he's made one before
    looms: [],
    // What crafters should make on each side: how many, or -1 for as many as they can.
    toMake: { forest: {}, village: {} },
    sawn: 0, // logs the old man sawed for him
    clothKnown: false, // he learned to weave
    vestKnown: false, // the pup tried on a shirt
    coinPay: false, // somebody in the village worked for copper
    payCoin: false, // that's what everybody gets paid in
    peltKnown: false, // somebody in the village tried on a fur
    dinnerKnown: false, // howling after sunset means it's time to eat
    rung: false, // he rang the bell tonight, instead of howling
    bellKnown: false, // the cook hit a log with a stick
    bells: [], // { x, y }
    mailKnown: false, // the trader wrote a letter
    mails: [], // mailboxes: { x, y }
    ordered: false, // he's used a standing order
    mailSeen: false, // he's looked inside
    offers: [], // what the city wants: { id, k, n, pay, has }
    owed: 0, // copper that's coming in the morning
    sent: {}, // what went to the city today
    hauled: {}, // and how much of that the haulers brought
    owedLot: {}, // furs and bones that didn't add up to a whole copper yet
    // What haulers bring to each mailbox by themselves, and how much of it stays in storage. While there's only one
    // mailbox, what it says counts for both sides.
    standing: Object.fromEntries(
      ["forest", "village"].map((side) => [
        side,
        {
          cooked: { on: false, keep: 25 },
          fur: { on: false, keep: 10 },
          bones: { on: false, keep: 10 },
          board: { on: false, keep: 25 },
        },
      ]),
    ),
    shift: null, // { day }: when they're expecting him at the weaving shop
    shifts: 0, // how many he's worked
    cityDay: 0, // the last day he worked there
    lean: 0, // points for where he's been today. Above 0 is the forest, and below is the village
    leanT: 0, // seconds toward the next one, the same way around
    leanSeen: false,
    roomKnown: false, // he's been inside a hut
    // What's inside the houses that were already there. The old man's bed isn't worth anything, because it's just home.
    houses: { 0: { bed: "oldbed" }, 1: {}, 2: {}, 3: {} },
    townLantern: 0,
    beds: [], // little beds in the pile: { x, y }. The first one belongs to the first wolf, and so on
    listed: {}, // which of the three lists he has filled in, and when
    bedSeen: false, // a wolf has claimed one
    forestTold: false, // the hunter has gone out by himself
    haulKnown: false, // the hauler showed him how to haul
    haulJob: 0, // helping the hauler: 1 is bringing home what the hunter left behind, 3 is going back to him, 4 is done
    haulGot: 0, // how much of that he's carrying
    haulN: 0, // how far along that is
    haulOff: 0, // the day the hauler took off
    // the village has seen him with raw meat. Nobody has anything for him to do until then
    seenMeat: false,
    four: 0, // cooking for everybody: 1 is asked, 2 is done, 3 is when the cook points at the scavenger
    fourN: 0,
    fourDay: 0,
    order: { forest: -1, village: -1 }, // how much more the cook on each side should cook. -1 is forever
    put: 0, // meat that has gone into the storehouse since the old man asked
    crowded: null, // what's taking up the meat's room in the storehouse
    nap: null, // the pup is asleep somewhere else: { x, y, up, day }
    piles: [], // what he dropped: { id, x, y, has }. It stays there until he comes back for it
    took: { forest: {}, village: {} }, // what he's carrying from each side's storage. Putting it back there teaches nobody
    noTracks: 0, // the last day there weren't enough tracks for everybody
    // Every crafting spot, loom, workbench and fire has has: { fur: 6 }, what's waiting there to be used, and
    // out: { bags: 2 }, what's done.
    // Workbenches also have want: how many logs crafters should saw there. -1 is as many as they can
    benches: [],
    ...Object.fromEntries(
      Object.keys(TOOLPICS).flatMap((k) => [
        [k, 0],
        [TOWN[k], 0],
      ]),
    ),
    tools: { axe: null, hoe: null, pole: null, spear: null, pick: null }, // his own, one of each kind
    toolsKnown: false, // he cut his thumb on a piece of flint
    packKnown: false, // he learned to sew bags
    logs: [], // logs on the ground: { id, x, y, n }
    chair: null, // his own rocking chair
    fires: [], // any other ones he built. The cook and the haulers use the first one in the forest
    chairs: [], // and any other chairs
    goneBush: [], // bushes that got built over
    denKnown: false, // he had the idea for a den
    denAsk: false, // he slept in a hut, and somebody's at the door
    den: null, // { floors: [{ fire: the same as your own, bunk: whether he has a bed there }] }
    floorKnown: false, // and the idea to dig deeper
    floorAsk: null, // who had to sleep outside
    // Comfort comes one side at a time: the wolves first, then the village, and himself last.
    dinnerDay: 0, // the day the wolves learned dinner
    wildWolf: false, // he knows that comfort makes wolves wilder or tamer
    cozyTown: false, // he asked the village if he can make them more comfortable
    cozyDay: 0, // the day he finished what they asked for
    zones: false, // he's heard where people can work
    // Things that happened, until he talks to whoever they happened to: { k: what, id: who, ... }
    word: [],
    fedOnce: false, // he's had his first breakfast
    stared: false, // he's seen the village look at his meat
    pupAsk: false, // the pup caught his first rabbit
    furAsk: false, // the hunter has something to show him
    jealous: false, // the middle wolf isn't
    coldCook: false, // the cook said how cold his house is
    fillDone: false, // there's enough in storage for the old man
    howlAsk: false, // he howled on the village's side
    felled: false, // the old man chopped down a tree to show him
    chopped: false, // and then he did
    sawedOne: false, // and he sawed a log on the old man's bench
    holeSeen: false, // he's climbed down to another floor of the den
    woodsSeen: false, // somebody got too wild for the village
    wildTown: false, // he knows that comfort changes people too
    goalsTold: false, // somebody asked how he slept, and he thought about himself
    tamed: false, // he's been out of the wild end before. Until then, nobody expects him to make sense
    strange: false, // the village has stopped understanding him before
    slept: null, // where he slept last: "den", "pile", "hut" (in the forest) or "town"
    bedKnown: false, // the old wolf asked for something softer
    noRoom: 0, // the last day a hauler said there was no room for meat
    // what's been caught and is still lying there: { id, k, x, y, whole, n: meat, f: furs, b: bones, man: people caught it, day }
    bodies: [],
    heaped: false, // the pack has seen a stockpile
    caught: false, // the pack caught something today
    energy: 25,
    eaten: {}, // what the boy ate today
    missed: 0, // days in a row he didn't eat
    berries: 0,
    picked: {}, // which day each bush was last picked
    flinted: {}, // which day each stone deposit last gave flint
    sites: [], // everything half built: { id, k, x, y, at: where in a hut or the den, work, has }
    fireWarm: false, // the boy takes comfort from fire
    open: false,
    pup: false,
    village: false, // he has met somebody
    townFire: false, // the cook lets him use the fire
    tasted: false, // he has eaten cooked meat
    comfort: false, // the old man taught him what comfort is
    home: false, // he brought the idea back to the wolves
    cooked: 0,
    given: 0, // how much he has cooked on the town fire
    // the town fire. left: seconds until the cook is done with this piece, out of how many
    hearth: { x: FIRE.x, y: FIRE.y, has: {}, out: {}, left: 0, of: 1 },
    fireKnown: false,
    phrases: [], // phrases the boy has learned
    words: [], // words he picked up from them
    lang: 0, // the language meter
    asked: {}, // which day he last asked each villager about a phrase
    helping: false, // he agreed to help the scavenger
    taught: false, // the hunter can hunt
    askedCook: false, // the cook has come along before
    town: 0, // raw meat in the town stockpile
    townCooked: 0,
    townBerries: CFG.berryStart,
    townBranch: 0,
    townStone: 0,
    townFlint: 0,
    townLog: 0,
    townBoard: 0,
    townCarrot: 0,
    shed: false, // the village already had a storehouse, before he could build one
    houseKeep: { ...ALL }, // what the village's first stockpile is for
    meatOnly: false, // he's saved it for the meat once, so the quest is done
    houseHas: {}, // and what's in it
    houseUp: false, // it's being turned into a storehouse
    shedDone: false, // he has built one
    shedIdea: false, // the old man said they need more room, and he came up with a storehouse
    shedEarly: false, // he already knew how, from before the old man had to say it
    stores: [], // stockpiles on both sides: { id, x, y, keep, has, shed, up }
    townStock: false, // he brought the stockpile back to the village
    shopAsk: false, // he understood what the trader wants
    townHowl: false, // the village howls too
    farming: false, // he knows how to grow things
    farm: null, // { plots: how grown each one is (0 to 3), hens, seen: he saw what the deer did, came: the last night they came, eaten, first }
    chased: false, // he's seen somebody chase a wolf out of the village
    collarSeen: false, // and somebody who didn't, because of the collar
    guardKnown: false, // the pack knows about guarding
    collarAsk: false, // the farmer said which wolves she'll let in
    planted: [], // raspberry bushes he planted, back when he could: { x, y, day }
    // his own plots: { x, y, plots: how grown each one is (0 to 3), grow: what each one is, seed: what gets planted next,
    // open and left: the bag they're using and how many seeds are left in it, eaten }
    patches: [],
    seedRule: 2, // every plant uses up a seed
    posts: [], // guard posts: { id, x, y }
    grounds: [], // hunting spots: { id, x, y }
    docks: [], // fishing spots: { id, x, y }
    groundKnown: false,
    stand: null, // the trading hut in the forest
    runAsk: 0, // the last day the trader asked him to run the shop
    running: false, // learning it, behind the trader's counter
    tradeKnown: false, // he can trade, and so can anybody he teaches. The trader can do other things now
    goods: {
      forest: { fur: true, berries: true, branch: true },
      village: { carrot: true, berries: true, board: true },
    },
    tradeSold: { forest: [0, 0], village: [0, 0] }, // [day, how many customers]
    sales: [], // what sold today: [side, what, copper]
    wares: { seeds: 10, treat: 5, collar: 2, lantern: 1 }, // what the trader has left to sell
    shelf: {}, // what he bought in the forest, to sell at his shop
    spree: 0, // the last day he went
    // The old man's quest: 1 follow him, 2 chop your own tree, 3 build his workbench, 4 bring him logs until you're
    // at 1, 5 saw one yourself, 6 build the first hut together, 7 give it to somebody
    woodQ: 0,
    woodTree: null, // the one he's going to show you
    hutSeen: false, // he asked who the first hut is for
    chatted: false, // he's given somebody an answer that fits
    manUp: false, // and he's working again
    carrot: 0,
    seeds: 0,
    townSeeds: 0,
    bone: null, // the pup planted one of his own
    nightTold: false, // he knows why the tracks disappear at night
    fill: false, // the old man asked for a full storehouse
    full: false, // and got one
    axe: false, // he gave the boy his axe
    log: 0,
    board: 0,
    cut: {}, // which day each tree was chopped
    // Dogs who live with a person, and wild people who live with a wolf. mate is the friend they follow around.
    kin: [],
    // { at: the day the water comes, until: the day it goes down, up: it's here, n: how many there were before,
    // told: how much he knows about the next one, hurt: how many went hungry, left: who left, upTold: somebody said it's here,
    // last: how the last one went, until somebody talks about it }
    flood: null,
    fishKnown: false, // the old man showed him how
    pole: false,
    tooth: false, // he made his first necklace
    worn: false, // he's tried something on
    crates: 0, // how many he has pulled out of the river
    wolfFish: false, // a wolf has learned to fish
    fishLog: {}, // { pike: [how many, the longest one] }
    goneTold: false, // he's seen somebody leave
    voiceTold: false, // he's noticed that they sound different
    wentWild: false, // somebody has gone wild before
    land: [], // new pieces of land in the order he got them: "e" for the village, "w" for the forest
    signs: {}, // where the signs are: { e: { x, y }, w: { x, y } }
    signMeat: 0, // raw meat he's put toward the next piece of forest
    signRead: false, // he's read the village's sign, so there's one in the forest too
    gone: [], // trees that were cleared for good
    townRocks: null, // where the village's stones are
    huts: [], // { x, y, who }: nobody means it's the boy's
    traderMet: false,
    coin: false, // the boy knows what money is
    copper: 0,
    stall: null,
    awake: 0, // the last day the trader was paid to wake up
    purse: CFG.purse, // copper he has left today
    sold: false,
    bought: false,
    treat: 0,
    lantern: 0,
    lamps: [],
    forgot: false, // the wolves have stopped listening before
    kinWork: true, // wildlings and dogs have jobs
    dogs: false, // a wolf has become a dog before
    stockKnown: false, // he knows how to make a stockpile
    brought: {}, // what everyone carried home today
    people: folk(),
    branch: 0,
    flint: 0,
    stone: 0,
    firstTrust: false, // a wolf has got used to fire
    history: [], // everything that happened: [day, message]
    collar: 0, // sparkly collars in the forest's storage
    news: [], // the important parts, for the morning
    wolfCook: false, // a wolf has learned to cook
    wolfHaul: false, // and one has worn a bag
    spread: [], // what each side knows how to do, like "wolf|cook". The boy has to teach the first one himself
    passed: false, // somebody has learned something from somebody else
    payKnown: false, // he told the wolves about jobs, and they told him what it costs
    pay: { pack: 0, town: 0 }, // meat spent on that today
    got: {}, // what came in today
    start: null, // what there was this morning
    mined: {}, // which day each stone deposit last gave stone
    // your fire: { x, y, n: raw meat on it, want: asked for, but nobody has brought it yet, left: seconds for this one, ready }
    fire: null,
    beings: [
      being("boy", "You", 0, 0, "none"),
      being("old", "The old wolf", 3, 2, "rest", { meat: 1 }),
      being("mid", "The middle wolf", 1.5, 3.2, "rest", { meat: 1 }),
      being("pup", "The pup", 0.2, 0.2, "rest", { meat: 1 }),
    ],
  });
  let S = fresh(),
    trails = [],
    prey = [],
    floats = [],
    talking = null,
    keys = {},
    stick = null, // the thumb on a touch screen: where it landed, and where it is now
    touch = window.matchMedia?.("(pointer: coarse)").matches || false,
    hover = null, // whoever the mouse is over
    whoId = null, // whose menu is open
    lying = false, // asleep in the pile
    told = null, // the last part of the day you were told about
    sitting = false, // resting by your fire
    rocking = null, // the chair he's in
    vend = null, // working at a shop: { side, t, of: when the next one gets there, next: who, line: [{ id, k, n, left }] }
    sewing = null, // what he's making: { k, t, of: seconds for each one, n: how many, made }
    slotAt = null, // which slot's little menu is open: { k, i }
    moved = { by: {}, far: {}, raw: 0 }, // what he put away since he opened the storage
    storeId = null, // which stockpile he's looking into
    bodyId = 0,
    carving = null, // what he's harvesting: { id, t, of }
    grab = null, // what he's picking up or looking at: { l, x, y, f, t }
    rooted = false, // he started that on the move, so the keys he's still holding don't count
    sticks = [],
    stickId = 0,
    tick = 0,
    raid = [], // the four deer: { k, x, y, spot, bold, full, foe: who scared it, plot, ... }
    raidDay = 0, // the night they came out
    chases = {}, // which deer each guard is after
    puffs = {}, // when each guard has caught their breath
    naps = {}, // people who guard: { t: seconds until they fall asleep or wake up, on }
    shoo = null, // somebody chasing a wolf out of the village: { p, w, t }
    lesson = null, // the wolves he's teaching about fire
    pounce = 0,
    faceY = "d",
    clock = 0,
    howlT = 0,
    fading = false,
    doze = null, // he's asleep, and this says when to wake him up
    gateT = 0,
    menu = null, // "panel", "who", "craft", "shop", "log", "report" or null
    tab = "goals", // which page of the menu is open
    report = null, // what the morning screen shows
    scene = null, // something to say as soon as nothing else is open
    chop = null,
    // { phase: "cast" | "wait" | "bite" | "reel", t, x, y: the bobber, k, cm, far, red, run }
    fishing = null,
    holding = false, // Space, or a finger, while he's fishing // the tree being chopped: { i, t }
    inside = null, // the hut the boy is asleep in, or DOOR if it's the den
    hutIn = null, // the hut he's inside of: { h: which one, x, y }
    shop = null, // his shift at the weaving shop in the city, while he's there
    down = null, // where he is inside the den: { f: which floor, x, y }
    lessonAt = null, // the fire he's teaching at
    // something that happens once it closes
    placing = null, // what you're choosing a spot for: { k, x, y }
    working = false, // building something
    wreck = null, // destroying something: { id, t }
    openedAt = 0, // when the last conversation opened
    heldSpace = false,
    regrow = CFG.trailRegrow,
    toasts = [],
    toastId = 0;
  const boy = () => S.beings[0],
    by = (i) => S.beings.find((b) => b.id === i) || S.kin.find((k) => !k.human && k.id === i),
    wolves = () => S.beings.slice(1),
    eff = (b, k) => lv(b, k) * (b.id === "boy" ? strength() : b.hungry ? 0.5 : 1);
  // What kind of bag, and how many more slots it is
  const bagKind = (b) => (b.bag === true ? "bags" : b.bag || null),
    bagSize = (b) => BAGS[bagKind(b)] || 0,
    // The tool somebody can use right now, and how much better it makes them
    toolOf = (b, kind) =>
      b.id === "boy" ? S.tools[kind] : b.human || b.bag === "toolbag" ? b.tool || null : null,
    withTool = (b, kind) => {
      const q = TOOLS[toolOf(b, kind)];
      return CFG.tools[q?.kind === kind ? q.tier : 0];
    };
  // Everything the boy does slows down when he's out of energy
  const strength = () => {
    const [empty, worse, least] = CFG.worn;
    return S.energy > 0 ? 1 : Math.max(least, empty - worse * S.missed);
  };
  function spend(n) {
    if (S.energy > 0 && S.energy <= n) toast("You're worn out. Eat something or get some sleep.");
    S.energy = Math.max(0, S.energy - n);
  }
  // You're only comforted by what you're used to
  const likesFire = (b) => (b.id === "boy" ? S.fireWarm : b.fire >= 1);
  // Every fire he built outside, and every chair
  const ownFires = () => [...(S.fire ? [S.fire] : []), ...S.fires],
    ownChairs = () => [...(S.chair ? [S.chair] : []), ...S.chairs],
    denFires = () => (S.den ? S.den.floors.map((o) => o.fire).filter(Boolean) : []),
    forestLit = () => ownFires().some(inForest) || denFires().length > 0 || S.lamps.length > 0;
  const nearFire = () => ownFires().find((f) => dist(f, DEN) < CFG.nearPile);
  const nearLamp = () => S.lamps.some((l) => dist(l, DEN) < CFG.nearPile);
  const inForest = (o) => o.x < riverX(o.y);
  // Things wolves keep away from, how far, and how used to each one a wolf is (1 is completely)
  const scares = () => [
    ...ownFires().map((f) => ({ x: f.x, y: f.y, far: CFG.fireFar, used: (w) => w.fire, f })),
    ...workers()
      .filter((p) => (p.with || p.out) && inForest(p))
      .map((p) => ({
        x: p.x,
        y: p.y,
        far: CFG.manFar,
        // Closer and closer, until one of them is in the middle
        used: (w) =>
          friends(w, p)
            ? 1
            : Math.max(0, Math.min(0.99, Math.max((100 - w.wild) / (100 - CFG.feral), p.wild / CFG.deaf))),
      })),
    { x: FIRE.x, y: FIRE.y, far: CFG.townFar, used: (w) => w.fire },
  ];
  const keepOff = (w, s) => (s.used(w) >= 1 ? 0 : 18 + (s.far - 18) * (1 - s.used(w)));
  // The nearest place to p that this wolf will go
  const safe = (w, p) => {
    for (const s of scares()) {
      const far = keepOff(w, s),
        d = dist(p, s);
      if (d >= far) continue;
      const a = d > 1 ? Math.atan2(p.y - s.y, p.x - s.x) : Math.atan2(w.y - s.y, w.x - s.x);
      p = { x: s.x + Math.cos(a) * (far + 2), y: s.y + Math.sin(a) * (far + 2) };
    }
    return p;
  };
  // Too scared to sleep in the pile, or there's no room for it in the den
  const scared = (w, i) =>
    S.den && !wildHome(w) ? !denSpot(w) || safe(w, DOOR).x !== DOOR.x : safe(w, slot(i)).x !== slot(i).x;
  // Wolves who aren't out working, and still think the fire will bite
  const students = () =>
    wolves().filter((w) => !cantHear(w) && !likesFire(w) && (["follow", "rest"].includes(w.job) || !task(w)));
  // A few more seconds of showing a wolf that the fire is safe
  function warmUp(w, secs) {
    w.fire = Math.min(1, w.fire + (secs * teaching()) / CFG.fireLesson);
    if (w.fire < 1) return;
    improve("teach", CFG.teachFire);
    note(`${w.name} isn't scared of fire anymore.`);
    if (S.firstTrust) return;
    S.firstTrust = true;
    leaveWord("warm", w);
  }
  const person = (id) => S.people.find((p) => p.id === id) || S.kin.find((k) => k.human && k.id === id);
  // Best friends with this wolf or person, all the way over on their side: a wildling, or a dog
  const kinOf = (b) => S.kin.find((k) => k.mate === b.id && !!k.human !== !!b.human),
    swapOf = (b) => (b.human ? CFG.swap.wild : CFG.swap.dog),
    // How good somebody really is at something. Wildlings and dogs are better at some of it, unless they're hungry.
    lv = (b, k) =>
      b[k] + (b[k] > 0 && b.forgot && !b.hungry && swapOf(b).good.includes(k) ? CFG.swap.bonus : 0);
  const hunter = () => person("hunter");
  // Everyone in the village who can get up and do something
  // The old man sits in his chair until he gets going again
  const retired = (p) => p.id === "man" && !S.manUp,
    // Is he done learning from him? Whoever got the axe before there was anything to learn already knows
    knowsWood = () => S.axe && !(S.woodQ > 0 && S.woodQ < 5),
    // The old man has a bed, so he goes inside when it gets dark
    bedtime = (p) =>
      p.id === "man" && S.manUp && S.cozyTown && sky() !== "light" && !saving(p) && !woodsy(p) && !p.with,
    inBed = (p) => bedtime(p) && !p.mv && dist(p, doorOf(abode("o0"))) < 6 && !hutOf(p),
    seated = (p) =>
      p.id === "man" &&
      !bedtime(p) &&
      ((!S.manUp && !S.woodQ) ||
        ((S.manUp || sky() !== "light") && !p.mv && dist(p, MAN) < 26 && !p.with && !p.out)),
    whereIs = (p) => (seated(p) ? MAN : p);
  // The trader only does his own job, until somebody else can do it too
  const merchant = (p) => p.id === "trader" && !S.tradeKnown;
  const workers = () => S.people.filter((p) => !retired(p) && !merchant(p));
  // Wildlings and dogs work like everybody else, but only on the side they live on
  const isKin = (b) => S.kin.includes(b),
    crew = () => [...workers(), ...S.kin.filter((k) => k.human)],
    hands = () => [...wolves(), ...workers(), ...S.kin];
  const low1 = (p) => (p.look && p.id !== "trader" && p.id !== "farmer" ? p.name : low(p.name)); // names keep their capital
  const He = (p) => (p.she ? "She" : "He"),
    his = (p) => (p.she ? "her" : "his"),
    him = (p) => (p.she ? "her" : "him");
  const inVillage = (o) => o.x > riverX(o.y);
  const hutOf = (p) => S.huts.find((h) => h.who === p.id);
  // Wild people without a hut in the forest sleep on the ground, close to the pack
  const outdoors = (p) => woodsy(p) && !(hutOf(p) && inForest(hutOf(p))),
    grass = (p) =>
      LAWN[(11 + 2 * [...S.people, ...S.kin].filter(outdoors).findIndex((o) => o.id === p.id)) % 27];
  // Wildlings sleep with the wolves, in the den or in the pile. If there's no room, and during the day, it's the grass.
  const wildlings = () => S.kin.filter((k) => k.human),
    wildBed = (p) => {
      if (!isKin(p) || sky() === "light") return grass(p);
      if (S.den) return denSpot(p) ? DOOR : grass(p);
      const free = SPOTS.filter((q) => !onBed(q));
      return free[S.beings.length + wildlings().indexOf(p)] || grass(p);
    };
  // During a flood, somebody can get too wild or too tame for the side they're on. They can't cross, so they wait by the
  // water until it goes down. They eat what's over here, but nobody lets them work.
  const stranded = (b) => flooded() && b.id !== "boy" && !b.mate && sideOf(b) !== mySide(b),
    shore = (b) => {
      const n = Math.max(
          0,
          [...wolves(), ...S.people]
            .filter((o) => stranded(o) && sideOf(o) === sideOf(b))
            .findIndex((o) => o.id === b.id),
        ),
        off = CFG.flood.high + 20 + n * 15;
      return {
        x: sideOf(b) === "forest" ? riverX(BR) - off : riverX(BR) + RW + off,
        y: BR + (n % 2 ? 12 : -6),
      };
    };
  // there: where they really live, even if they can't get to it
  const homeOf = (p, there = false) => {
    if (there !== true && stranded(p)) return shore(p);
    if (outdoors(p)) return wildBed(p);
    const hut = hutOf(p),
      tent = p.tent !== null && tents[p.tent];
    if (p.id === "man" && !hut) return { x: MAN.x, y: MAN.y + 12 };
    return hut ? { x: hut.x, y: hut.y + 14 } : tent ? { x: tent.x, y: tent.y + 13 } : HOMES[p.id] || HUNTER;
  };
  // How close people get to where the wolves sleep
  const manFar = (i) => (S.den ? CFG.manDen : CFG.manPile)[i];
  // Too tame for the pack: it sleeps on the doorstep of whoever is the most like it
  const townBed = (w) => {
    const p = favorite(w),
      n = wolves().filter(towny).indexOf(w),
      at = p && !woodsy(p) ? homeOf(p) : { x: STORE.x, y: STORE.y + 22 };
    return safe(w, { x: at.x + 17 + n * 13, y: at.y + 3 });
  };
  const housed = (p) => !!hutOf(p) || (!woodsy(p) && p.tent === null);

  // ---------- Carrying and storing ----------
  // Each side of the river has its own supplies. What the boy is carrying works on both.
  // S.meat, S.branch and so on are the forest's. S.town, S.townBranch and so on are the village's.
  const sideOf = (o) => (o.x > riverX(o.y) + RW / 2 ? "village" : "forest"),
    here = () => sideOf(boy()),
    key = (side, k) => (side === "village" ? TOWN[k] : k),
    held = (side, k) => S[key(side, k)] || 0;
  const pocket = (k) => S.pocket[k] || 0,
    slots = () => CFG.slots.boy + bagSize(S),
    // Most things are 5 to a slot. Berries and seeds are tiny, and one log is so big that it takes two.
    stackOf = (k) => CFG.tiny[k] || CFG.stack,
    slotsFor = (k, n) => (CFG.huge[k] ? CFG.huge[k] * n : Math.ceil(n / stackOf(k))),
    // How much more of something fits next to what's already there
    roomIn = (o, max, k) => {
      const free = Math.max(0, max - Object.entries(o).reduce((a, [m, n]) => a + slotsFor(m, n), 0)),
        s = stackOf(k);
      return CFG.huge[k] ? Math.floor(free / CFG.huge[k]) : free * s + ((s - ((o[k] || 0) % s)) % s);
    },
    filled = () => Object.entries(S.pocket).reduce((a, [k, n]) => a + slotsFor(k, n), 0),
    // How many more of something fit in his hands or his bag
    fits = (k) => roomIn(S.pocket, slots(), k);
  // What the village's first one is called
  const barn = () => (S.shed ? "storehouse" : "stockpile");
  // Everywhere things can go on one side
  const allPlaces = (side) => [
    ...(side === "village"
      ? [
          {
            id: "house",
            name: S.shed
              ? "The storehouse"
              : S.stores.some((q) => !q.shed && inVillage(q))
                ? "Stockpile 1"
                : "Stockpile",
            size: S.shed ? CFG.shed : CFG.house,
            keep: S.houseKeep,
            shed: S.shed,
            up: S.houseUp,
            x: STORE.x,
            y: STORE.y,
          },
        ]
      : []),
    ...S.stores
      .filter((q) => sideOf(q) === side)
      .map((q, i, all) => {
        // The village's first one counts too
        const same = all.filter((o) => !!o.shed === !!q.shed),
          first = side === "village" && !!S.shed === !!q.shed ? 1 : 0,
          name = q.shed ? "Storehouse" : "Stockpile";
        return {
          ...q,
          name: same.length + first > 1 ? `${name} ${same.indexOf(q) + 1 + first}` : name,
          size: q.shed ? CFG.shed : CFG.house,
        };
      }),
  ];
  // While one is being turned into a storehouse, it's closed, and nobody can use what's inside. If it's the only one,
  // there's nowhere to put things.
  const CLOSED = Object.fromEntries(Object.keys(ALL).map((k) => [k, false]));
  const places = (side) => {
    const all = allPlaces(side),
      open = all.filter((q) => !q.up);
    return open.length || !all.length ? open : [{ ...all[0], size: 0, keep: CLOSED }];
  };
  // Every place keeps its own things. S.town, S.branch and the rest are the totals for a side, so whenever one of
  // those changes, this works out which place it went into or came out of.
  // It's the same slots as his pockets.
  const usedBy = (has) => Object.entries(has).reduce((a, [k, n]) => a + slotsFor(k, n), 0),
    // How many more of something fit in one place
    spaceFor = (q, k) => roomIn(q.has, q.size, k);
  const bin = (id) => (id === "house" ? S.houseHas : (S.stores.find((q) => q.id === id).has ||= {})),
    picky = (q) => Object.values(q.keep).filter(Boolean).length,
    // New things go to the pickiest place that takes them, so a storehouse that's only for meat gets the meat
    takers = (list, k) => list.filter((q) => q.keep[groupOf(k)]).sort((a, b) => picky(a) - picky(b)),
    // and get used up from wherever they don't belong, then from the least picky place
    givers = (list, k) =>
      list
        .filter((q) => q.has[k] > 0)
        .sort((a, b) => !!a.keep[groupOf(k)] - !!b.keep[groupOf(k)] || picky(b) - picky(a));
  // Somebody who's making up their mind asks what's in storage many times, and nothing moves until they're done. So this
  // looks once, and remembers it until they decided. Only for things that don't change what's in storage.
  let looked = null;
  function still(f) {
    if (looked) return f();
    looked = {};
    try {
      return f();
    } finally {
      looked = null;
    }
  }
  function layout(side) {
    if (!looked) return sortOut(side);
    return (looked[side] ||= sortOut(side));
  }
  function sortOut(side) {
    const list = places(side).map((q) => {
      const has = q.up ? {} : bin(q.id);
      return { ...q, has, used: usedBy(has) };
    });
    if (!list.length) return list;
    const put = (q, k, n) => {
      q.has[k] = (q.has[k] || 0) + n;
      if (!q.has[k]) delete q.has[k];
      q.used = usedBy(q.has);
    };
    for (const [, kinds] of Object.values(GROUPS))
      for (const k of kinds) {
        let n = held(side, k);
        for (const q of list) n -= q.has[k] || 0;
        // This gets asked hundreds of times a second, and almost nothing moved since the last time
        if (!n) continue;
        const to = n > 0 ? takers(list, k) : [],
          fill = (n) => {
            for (const t of to) {
              const part = Math.min(n, spaceFor(t, k));
              if (part) put(t, k, part);
              n -= part;
            }
            return n;
          };
        // Nothing new goes in when it's full, so this is only for saves from before that
        if (n > 0 && (n = fill(n)) > 0) put(to[0] || list[0], k, n);
        for (const q of n < 0 ? givers(list, k) : []) {
          const part = Math.min(-n, q.has[k]);
          put(q, k, -part);
          if (!(n += part)) break;
        }
      }
    // Too much in one place? It moves to another one that has room
    for (const q of list.filter((o) => o.used > o.size))
      for (const k of Object.keys(q.has))
        for (const o of q.used > q.size ? takers(list, k) : []) {
          const part =
            o === q
              ? 0
              : Math.min((q.used - q.size) * (CFG.huge[k] ? 1 : stackOf(k)), q.has[k] || 0, spaceFor(o, k));
          if (part > 0) (put(q, k, -part), put(o, k, part));
        }
    return list;
  }
  // Things that are lying where they don't belong anymore, because somebody changed what a place is for. They stay there
  // until the boy or a hauler moves them: { k, n: how many, q: where they are, fits: how many fit where they belong }
  const strays = (side) => still(() => straysNow(side));
  function straysNow(side) {
    const list = layout(side);
    return KINDS.flatMap((k) => {
      const q = givers(list, k)[0];
      if (!q || q.keep[groupOf(k)]) return [];
      return [{ k, n: q.has[k], q, fits: takers(list, k).reduce((a, o) => a + spaceFor(o, k), 0) }];
    });
  }
  const roomNow = (side, k) => {
      const group = groupOf(k);
      return layout(side).reduce((a, q) => a + (q.keep[group] ? spaceFor(q, k) : 0), 0);
    },
    room = (side, k) => (looked ? (looked[side + k] ??= roomNow(side, k)) : roomNow(side, k));
  // Put something in his pockets, or in storage. Both say how much of it fit.
  function pocketIn(k, n) {
    n = Math.max(0, Math.min(n, fits(k)));
    if (!n) return 0;
    S.pocket[k] = pocket(k) + n;
    S.got[k] = (S.got[k] || 0) + n;
    return n;
  }
  // Before there's any storage at all, the village and the pack just keep things in a heap
  function stash(side, k, n) {
    if (places(side).length) n = Math.max(0, Math.min(n, room(side, k)));
    if (n) gain(key(side, k), n);
    return n;
  }
  // The same, for things that were counted already
  function shelve(side, k, n) {
    if (places(side).length) n = Math.max(0, Math.min(n, room(side, k)));
    S[key(side, k)] += n;
    return n;
  }
  function unpocket(k, n) {
    S.pocket[k] = pocket(k) - n;
    if (S.pocket[k] <= 0) delete S.pocket[k];
    // What he found goes first, and then what came out of storage
    for (const side of ["forest", "village"]) {
      const o = S.took[side === "forest" ? "village" : "forest"][k] || 0;
      if (S.took[side][k]) S.took[side][k] = Math.max(0, Math.min(S.took[side][k], pocket(k) - o));
    }
  }
  // What he can use right now: his pockets, and this side's storage. Copper and collars don't take up room.
  const have = (k) => (KINDS.includes(k) ? pocket(k) + held(here(), k) : S[k]);
  function use(k, n) {
    if (!KINDS.includes(k)) return void (S[k] -= n);
    const mine = Math.min(n, pocket(k));
    if (mine) unpocket(k, mine);
    S[key(here(), k)] -= n - mine;
    if (here() === "village") putIn(k, mine - n);
  }
  // The old man counts what goes into the storehouse. The village can eat from it, but if the boy takes some
  // back out, that comes off.
  function putIn(k, n) {
    if ((k === "meat" || k === "cooked") && S.fill && !S.full) S.put = Math.max(0, S.put + n);
  }
  // Give something back to him, wherever there's room. Returns what didn't fit
  function giveBack(k, n) {
    if (!KINDS.includes(k)) return ((S[k] += n), 0);
    const mine = Math.min(n, fits(k));
    if (mine) S.pocket[k] = pocket(k) + mine;
    n -= mine;
    if (n) n -= shelve(here(), k, n);
    return n;
  }
  // All of it, or none of it. what() is anything else that has to happen first, and it can say no
  function takeBack(needs, what = () => true) {
    const was = JSON.stringify([S.pocket, S.houseHas, S.stores, KINDS.map((k) => S[key(here(), k)]), S.got]),
      ok = what() && Object.entries(needs).every(([k, n]) => !giveBack(k, n));
    if (ok) return true;
    const [pockets, house, stores, held, got] = JSON.parse(was);
    Object.assign(S, { pocket: pockets, houseHas: house, stores, got });
    KINDS.forEach((k, i) => (S[key(here(), k)] = held[i]));
    toast("There's no room for all of that. Make some space first.");
    return false;
  }
  // Where somebody can be: only the village under 30, both sides from 30 to 70, and only the forest above that.
  // Nobody pays attention to it before the boy has heard about wild and tame.
  const mayRoam = (p) => !p.human || !S.wildTown || p.wild >= CFG.deaf,
    tooWild = (p) =>
      !!p.human && (isKin(p) || (S.wildTown && S.taught && p.wild > CFG.feral && mayGoWild(p))),
    // Where they live is slower than where they work. Somebody who got too wild moves to the forest, and stays there until
    // they're under 30 again. In between, home is wherever they lived last.
    woodsy = (p) => tooWild(p) || (!!p.human && S.wildTown && !!p.woods && p.wild >= CFG.deaf),
    // In the middle, it's whichever side has something for them to do
    zoned = (w) => !w.human && !w.dog && S.wildWolf && S.taught && S.payKnown,
    // A wolf with a wild friend stays with them, and the old wolf stays until he's asked for his bed
    tooTame = (w) =>
      !!w.dog || (zoned(w) && w.wild < CFG.deaf && !kinOf(w) && !(w.id === "old" && !S.bedKnown)),
    // The same thing for wolves: whoever moved to the village stays there until it's too wild for it
    towny = (w) =>
      tooTame(w) ||
      (zoned(w) && !!w.doorstep && w.wild <= CFG.feral && !kinOf(w) && !(w.id === "old" && !S.bedKnown)),
    inPack = () => wolves().filter((w) => !towny(w)),
    townies = () => S.people.filter((p) => !woodsy(p)),
    flooded = () => !!S.flood?.up,
    // Nobody can work on the other side while the water is up
    both = (b) => !flooded() && (b.human ? S.wildTown : zoned(b)) && middle(b.wild),
    mySide = (b) =>
      b.human
        ? tooWild(b) || (both(b) && b.base ? b.base === "forest" : woodsy(b))
          ? "forest"
          : "village"
        : tooTame(b) || (both(b) && b.base ? b.base === "village" : towny(b))
          ? "village"
          : "forest",
    // Every side somebody could work on
    mySides = (b) => (both(b) ? ["forest", "village"] : [mySide(b)]),
    // Is there room for any of what somebody is carrying home?
    canDrop = (b) => !places(mySide(b)).length || Object.keys(b.carry).some((k) => room(mySide(b), k) > 0);
  // How to make room, and a clue for before he can use any storage: even one berry takes up a whole slot
  const putSome = () => `${touch ? "Tap" : "Click on"} what you're carrying to put some down.`,
    makeRoom = () =>
      pocket("berries") && !S.stockKnown ? "Eat or destroy all your berries to make some room." : putSome(),
    fullHands = (how = putSome()) => toast(`You can't carry any more. ${how}`);

  // ---------- What's lying on the ground ----------
  // Whatever gets caught stays where it fell until somebody harvests it. Then it's meat and fur, and anybody can take it.
  const slotsOf = (b) => (b.human ? CFG.slots.person : CFG.slots.wolf) + bagSize(b),
    // Everything on them: what's theirs, and what they're hauling. It all goes in the same slots.
    onThem = (b) => {
      const o = { meat: b.meat || 0, fur: b.fur || 0, bones: b.bones || 0 };
      for (const [k, n] of Object.entries(b.carry || {})) o[k] = (o[k] || 0) + n;
      return o;
    },
    // Only what there's any of, for lists
    onThemNow = (b) => Object.fromEntries(Object.entries(onThem(b)).filter(([, n]) => n > 0)),
    spare = (b) => roomIn(onThem(b), slotsOf(b), "meat"),
    // How many furs or bones they can hold. A wolf without a bag only has its mouth, and that's for meat.
    // Hunters fill up on whatever they harvest, until nothing else fits
    bagRoom = (b, k) => (b.human || b.bag ? roomIn(onThem(b), slotsOf(b), k) : 0),
    loadOf = (b, k = "meat") => roomIn({}, slotsOf(b), k),
    packMeat = () => wolves().reduce((a, w) => a + w.meat, 0),
    packHauler = () =>
      wolves().some(
        (w) =>
          w.job === "haul" && !novice(w) && !tooTame(w) && !tooHungry(w) && (isPaid(w) || wage(w, "haul")),
      ) && room("forest", "meat") > 0,
    // Nobody hunts on a full stomach, unless a hauler is saving it for later
    packFull = () => !packHauler() && inPack().every((w) => !spare(w)),
    // Somebody comes by for whatever doesn't fit, so the hunters can stay out there
    fetched = () =>
      [...haulers("forest"), ...haulers("village")].some(
        (h) =>
          (h.human ? mayRoam(h) : !tooTame(h)) &&
          !tooHungry(h) &&
          (isPaid(h) || !extra(h) || wage(h, "haul")),
      ),
    // Hunters keep all they can carry. With a wolf hauling, the others only keep enough for breakfast.
    wantsMeat = (w) => (packHauler() && w.job !== "hunt" ? (w.meat ? 0 : 1) : spare(w)),
    night = () => sky() !== "light";
  function fell(k, n, x, y, man, whole = true, f = 0, bones = 0) {
    const q = {
      id: `${S.day}-${++bodyId}-${Math.random().toString(36).slice(2, 6)}`,
      k,
      n,
      f,
      b: bones,
      x,
      y,
      man,
      whole,
      day: S.day,
    };
    S.bodies.push(q);
    return q;
  }
  // Harvesting is part of hunting: the better they hunt, the faster it goes and the more they get off it.
  // Nobody gets the fur or the bones until they've learned how.
  const PART = { meat: "n", fur: "f", bones: "b" },
    onIt = (q) =>
      Object.fromEntries(Object.entries(PART).flatMap(([k, at]) => (q[at] > 0 ? [[k, q[at]]] : []))),
    knowsBones = (b) => (b.id === "boy" ? S.boneKnown : b.boned);
  const cutTime = (b, q) => CFG.animals[q.k].cut / (1 + 0.25 * lv(b, "kill"));
  function harvest(b, q) {
    const more = 1 + CFG.moreEach * Math.max(0, lv(b, "kill") - 1);
    q.whole = false;
    q.n = Math.round(q.n * more);
    if (b.id === "boy") improve("kill", CFG.harvHunt);
    else {
      practice(b, "kill", CFG.harvHunt);
      showParts(b);
    }
    if (b.furs) q.f = Math.round(CFG.animals[q.k].fur * more);
    if (knowsBones(b)) q.b = Math.round(CFG.animals[q.k].bones * more);
  }
  function takeFrom(q, k, n) {
    n = Math.max(0, Math.min(n, q[PART[k]]));
    q[PART[k]] -= n;
    if (!Object.keys(onIt(q)).length) S.bodies = S.bodies.filter((o) => o !== q);
    return n;
  }
  // He has a little while to get to what he caught himself
  const hisFirst = (q) => carving?.id === q.id || ((q.wait || 0) > clock && dist(q, boy()) < 110);
  // Which of these a wolf would go and get. What people caught is theirs until it gets dark.
  const bite = (b) => still(() => biteNow(b));
  function biteNow(b) {
    if (S.stage !== "play" || !S.bodies.length) return null;
    const can = (w, q) =>
        ((q.n > 0 && wantsMeat(w) > 0) ||
          (w.job !== "haul" && ["fur", "bones"].some((k) => q[PART[k]] > 0 && bagRoom(w, k) > 0)) ||
          // Hunters harvest whatever they catch, even with a full mouth
          (q.whole && w.job === "hunt" && dist(w, q) < 140)) &&
        (night() || !q.man || (w.pair && !!pal(w))) &&
        !hisFirst(q) &&
        !w.flee &&
        !tooTame(w) &&
        // Whoever is working in the village doesn't run back for it
        (w.job === "hunt" || mySide(w) === "forest") &&
        w.job !== "guard" &&
        !w.load &&
        (w.job !== "follow" || dist(q, boy()) < 110) &&
        safe(w, q) === q,
      // Whoever has nothing to eat goes first, then whoever is closest
      turn = (w, q) => dist(w, q) + (w.meat ? 500 : 0) - (w.cut > 0 && dist(w, q) < 14 ? 900 : 0);
    return (
      S.bodies
        .filter((q) => can(b, q) && !wolves().some((w) => w !== b && can(w, q) && turn(w, q) < turn(b, q)))
        .sort((p, q) => dist(p, b) - dist(q, b))[0] || null
    );
  }
  // Standing over it: harvest it, keep what fits, and leave the rest
  function handle(b, q, dt) {
    if (q.whole) {
      b.cut += dt;
      b.cutOf = cutTime(b, q);
      if (b.cut < b.cutOf) return;
      b.cut = 0;
      harvest(b, q);
    }
    // While the hauler takes a day off, the hunter leaves everything for the boy to carry
    const leave = b.human && S.haulJob === 1;
    // Food matters more than furs and bones that nobody has room for
    const side = mySide(b);
    for (const k of ["bones", "fur"])
      while (!leave && q.n > 0 && b[k] > 0 && spare(b) < 1 && room(side, k) < 1) {
        const off = Math.min(CFG.stack, b[k]);
        b[k] -= off;
        q[PART[k]] += off;
      }
    const got = {};
    for (const k of leave ? [] : Object.keys(PART)) {
      const n = takeFrom(
        q,
        k,
        k === "meat" && !b.human ? wantsMeat(b) : k === "meat" ? spare(b) : bagRoom(b, k),
      );
      b[k] += n;
      if (n) got[k] = n;
    }
    if (!b.human) S.got.pack = (S.got.pack || 0) + (got.meat || 0);
    if (Object.keys(got).length) pop(b.x, b.y - (b.human ? 28 : 18), list(got, "+"), "#ffd0b8");
  }
  // Which one somebody would haul next. People only go out by day, and they don't go near the pile.
  // They take what other people caught, and whatever the wolves had no room for. Somebody has to harvest it first.
  function nextBody(b) {
    const side = mySide(b),
      taken = hands()
        .filter((o) => o !== b)
        .map((o) => o.load?.id),
      full = b.human && !packHauler() && wolves().every((w) => !spare(w)),
      can = b.human
        ? (q) =>
            !night() &&
            mayRoam(b) &&
            (woodsy(b) || !flooded()) &&
            (woodsy(b) || dist(q, DEN) > manFar(1) + 15) &&
            (woodsy(b) || q.man || q.day < S.day || full)
        : (q) => !tooTame(b) && (night() || !q.man) && safe(b, q) === q;
    return (
      S.bodies
        .filter(
          (q) =>
            !taken.includes(q.id) &&
            !hisFirst(q) &&
            !q.whole &&
            Object.keys(onIt(q)).some((k) => room(side, k) > 0) &&
            can(q),
        )
        // If there's nothing left but bones, it can wait
        .sort((p, q) => !(p.n + p.f) - !(q.n + q.f) || dist(p, b) - dist(q, b))[0] || null
    );
  }
  // He takes as much as he can carry
  function pickBody(q) {
    const got = {};
    for (const k of Object.keys(PART)) {
      const n = pocketIn(k, takeFrom(q, k, fits(k)));
      if (n) got[k] = n;
    }
    if (!Object.keys(got).length) return fullHands();
    if (S.haulJob === 1 && q.man) S.haulGot += got.meat || 0;
    pop(q.x, q.y - 12, list(got, "+"), "#ffd0b8");
  }
  function carve(dt) {
    const me = boy(),
      q = S.bodies.find((o) => o.id === carving.id);
    if (!q || me.mv || dist(q, me) > 30) return (carving = null);
    carving.t += dt * strength();
    if (carving.t < carving.of) return;
    carving = null;
    spend(CFG.cost.harvest);
    harvest(me, q);
    pickBody(q);
    teachParts();
  }

  const atWork = new WeakMap(), // when each of them last got anywhere with what they're doing
    busyNow = (b) => clock - (atWork.get(b)?.at ?? clock) < 0.4;
  // ---------- Who lives in which hut ----------
  // He decides. An empty hut is one nobody lives in, that he didn't keep either.
  const inTents = () => S.people.filter((p) => p.tent !== null),
    tentRoom = () => inTents().length < CFG.tents,
    freeHuts = (side = "village") => S.huts.filter((h) => !h.who && !h.mine && sideOf(h) === side),
    // The cook, the hunter, the hauler and the old man have a house in the village. They only need a hut if they go wild.
    mayLive = (p, hut) => (inForest(hut) ? woodsy(p) : !woodsy(p) && !!p.look),
    // Whoever needs a hut the most comes first
    wantHut = (side = "village") =>
      side === "village" ? inTents() : S.people.filter(outdoors).sort((a, b) => b.wild - a.wild);
  // Somewhere to put up a tent
  function pitch(p) {
    const taken = S.people.map((o) => o.tent),
      tent = tents.findIndex((_, i) => !taken.includes(i));
    p.tent = tent < 0 ? null : tent;
    return tent >= 0;
  }
  // who is somebody's id, "boy", or null for nobody. If somebody already lives there, the two of them trade places.
  function giveHut(hut, who) {
    const p = person(who),
      was = person(hut.who),
      old = p && hutOf(p);
    if (p ? old === hut || !mayLive(p, hut) : was && !inForest(hut) && !tentRoom()) return false;
    const tent = p ? p.tent : null;
    hut.who = p ? p.id : null;
    hut.mine = who === "boy";
    if (p) p.tent = null;
    if (old) old.who = was ? was.id : null;
    else if (was && !inForest(hut)) {
      if (tent === null) pitch(was);
      else was.tent = tent;
    }
    const where = inForest(hut) ? " in the forest" : "";
    note(
      p
        ? `${p.name} lives in the hut${where} now.${was ? ` ${was.name} ${old ? "took the old one" : inForest(hut) ? "sleeps in the grass" : "is back in a tent"}.` : ""}`
        : who === "boy"
          ? `The hut${where} is yours now.`
          : was
            ? `${was.name} moved out of the hut${where}, and ${inForest(hut) ? "sleeps in the grass" : "is back in a tent"}.`
            : `The hut${where} is empty now.`,
    );
    save();
    return true;
  }
  // The list of everybody who could live in a hut. It works like the list of who works at a station.
  const hutId = (hut) => `hut|${flat(hut)}`,
    hutBy = (id) => S.huts.find((h) => hutId(h) === id);
  function hutMenu(hut) {
    const side = sideOf(hut),
      was = person(hut.who),
      now = (p) => {
        return hutOf(p)
          ? "Has a hut"
          : p.tent !== null
            ? p.id === "trader" && !S.coin
              ? "In a tent with a hole in it"
              : "In a tent"
            : "Sleeps in the grass";
      },
      stuck = was && side === "village" && !tentRoom();
    return {
      id: hutId(hut),
      hut: true,
      hint: was
        ? `Whoever you pick trades places with ${low1(was)}.${stuck ? ` ${He(was)} can't just move out, because all ${CFG.tents} tents are taken.` : ""}`
        : S.people.some((p) => mayLive(p, hut))
          ? ""
          : side === "village"
            ? "Everybody else has a house."
            : `Nobody else lives in the forest. People move there above ${CFG.feral} wild.`,
      note: "",
      jobs: [
        {
          job: "live",
          name: "Who lives here",
          most: 1,
          here: was
            ? [[was.id, was.name, "", "Lives here", faceFor(was), !stuck]]
            : hut.mine
              ? [["boy", "You", "", "It's yours", faceFor(boy()), true]]
              : [],
          near: [
            ...S.people
              // An empty one is for somebody who needs it, unless nobody does
              .filter((p) => p !== was && mayLive(p, hut) && (was || !hutOf(p) || !wantHut(side).length))
              .sort((a, b) => !!hutOf(a) - !!hutOf(b))
              .map((p) => [p.id, p.name, "", "", now(p), faceFor(p)]),
            ...(hut.mine || stuck ? [] : [["boy", "You", "", "", "Keep it for yourself", faceFor(boy())]]),
          ],
          whistle: null,
        },
      ],
    };
  }
  function hutList(hut) {
    const inside = hutIn && abode(hutIn.h)?.hut === hut,
      waits = wantHut(sideOf(hut));
    talk(
      hut.who || hut.mine ? "The hut" : "Whose hut is this?",
      hut.who
        ? ""
        : waits.length
          ? `${names(waits)} ${waits.length > 1 ? "don't" : "doesn't"} have one yet.`
          : "",
      [
        ...(inside || dist(doorOf(hut), boy()) > 40
          ? []
          : [["Go inside", () => goIn(abodes().find((q) => q.hut === hut))]]),
        ["Leave", null],
      ],
      { crew: hutId(hut), redo: () => hutList(hut) },
    );
  }
  let askHut = null; // the hut he just finished, until he's picked somebody
  // He's asked right away, but not while the old man still has something to say about it
  function askWho() {
    if (!askHut || talking || menu || scene || placing || fading || hutIn || down || shop) return;
    const hut = askHut;
    if (S.woodQ === 7 && !S.manUp) return;
    askHut = null;
    if (S.huts.includes(hut) && !hut.who && !hut.mine) hutList(hut);
  }
  // Somebody new only comes if there's room for another tent
  function arrive(p) {
    if (!tentRoom() || !pitch(p)) return null;
    dress(p.id, p.look);
    Object.assign(p, homeOf(p, true));
    S.people.push(p);
    return p;
  }
  // Somebody nobody has met before: a name, a look, and one thing they're good at
  function stranger() {
    const any = (list) => list[(Math.random() * list.length) | 0],
      free = ROMANS.filter(([n]) => ![...S.people, ...S.kin].some((p) => p.name === n)),
      [name, she] = any(free.length ? free : ROMANS),
      { job, ...skills } = any(TRADES);
    return being("p" + S.day + "-" + S.people.length, name, 0, 0, job, {
      human: true,
      own: job,
      wild: 0,
      she,
      look: [any(HAIR), ...any(SHIRTS)],
      ...skills,
    });
  }
  // A side's comfort: everyone who lives there added up. Somebody who's too wild or too tame counts for the other side.
  const personTotal = (p) => (p.last ? sum(p.last) : 0),
    comfortOf = (side) => livesIn(side).reduce((a, b) => a + (S.kin.includes(b) ? 0 : personTotal(b)), 0),
    villageTotal = () => (S.goalsTold ? humanHalf() : 0) + comfortOf("village"),
    stored = (side = "village") => S[key(side, "meat")] + S[key(side, "cooked")],
    livesBy = (p) => (woodsy(p) ? "forest" : "village"),
    // Where somebody's day counts: whoever lives in the forest, and whoever worked there or followed him there
    forestDay = (p) => woodsy(p) || !!p.wentOut,
    storeLabel = (side) => `${CFG.storeNight} meat in storage (${side})`;

  // The most each side could have, with everything they know so far
  const humanBest = () => sum(CFG.humanHalf) - (S.fireKnown ? 0 : CFG.humanHalf.fire),
    villageBest = () => {
      const { howl, carrot, ...always } = CFG.villageComfort;
      for (const k of [
        "forest", // the village one is worth the same, and everybody gets one of them
        "guard",
        "dinner",
        "bell",
        "pelt",
        "shirt",
        "necklace",
        "beads",
        "talk",
      ])
        delete always[k]; // these are extra
      return (
        (S.goalsTold ? humanBest() : 0) +
        townies().length * (sum(always) + (S.townHowl ? howl : 0) + (S.farming ? carrot : 0)) +
        // Nobody over here has a pile for them, so there's less a tame wolf could get
        wolves().filter(towny).length * (CFG.wolfComfort.meal + CFG.wolfComfort.town + CFG.wolfComfort.howl)
      );
    },
    forestBest = () => {
      const { meal, pile, howl, forest, fire } = CFG.wolfComfort;
      return (
        (S.goalsTold ? sum(CFG.wolfHalf) : 0) +
        inPack().length * (meal + pile + forest + howl + (forestLit() ? fire : 0)) +
        S.people.filter(woodsy).length *
          (CFG.villageComfort.meal + CFG.villageComfort.forest + (S.townHowl ? CFG.villageComfort.howl : 0))
      );
    },
    // What makes a good night
    goodAt = (best) => Math.ceil(best * CFG.goodNight),
    // Is there anybody left to come?
    moreWolves = () => S.goalsTold && S.beings.length + S.kin.filter((k) => !k.human).length < maxPack(),
    morePeople = () =>
      S.goalsTold &&
      S.full &&
      !!person("trader") &&
      S.people.length + S.kin.filter((k) => k.human).length < peopleMax();
  // ---------- Land ----------
  const owned = (side) => S.land.filter((o) => o === side).length,
    maxPack = () => CFG.maxPack + CFG.landWolves * owned("w"),
    peopleMax = () => CFG.peopleMax + CFG.landPeople * owned("e"),
    landPrice = (side) => CFG.land * (owned(side) + 1),
    money = (n) => {
      const s = Math.floor(n / CFG.silver),
        c = n % CFG.silver;
      return [s ? `${s} silver` : "", c || !s ? `${c} copper` : ""].filter(Boolean).join(" and ");
    };
  const seeTrees = () => {
    // Nothing grows in the stream, or on the path to the bridge
    const stream = (t) => inVillage(t) && (t.y < 40 || (Math.abs(t.x - CFG.city.bridge) < 22 && t.y < 230));
    // Nothing grows right in front of a door
    const door = (t) => homes.some((h) => Math.abs(t.x - h.x) < 18 && t.y > h.y && t.y < h.y + 34);
    // or right in front of a stone, where nobody would ever find it
    const hidesStone = (t) => rocks.some((q) => Math.abs(t.x - q.x) < 18 && t.y > q.y + 3 && t.y < q.y + 47);
    trees.forEach(
      (t, i) => (t.gone = !!t.thin || S.gone.includes(i) || stream(t) || door(t) || hidesStone(t)),
    );
    // The ones he planted remember it themselves
    bushes.forEach((q, i) => q.day === undefined && (q.gone = S.goneBush.includes(i)));
  };
  // The sign stands at the edge of the map, wherever nothing is in the way
  function putSign(side) {
    const x = side === "e" ? X1 - 24 : X0 + 24,
      full = [...rocks, ...bushes, ...blocks(), ...S.sites],
      y =
        [340, 200, 420, 260, 470, 140, 520, 90].find((y) => !full.some((o) => dist(o, { x, y }) < 34)) || 340;
    S.signs[side] = { x, y };
  }
  function signs() {
    for (const [side, on] of [
      ["e", S.stall],
      ["w", S.signRead],
    ])
      if (on && !S.signs[side] && owned(side) < CFG.landMax) {
        putSign(side);
        clearSigns();
      }
  }
  // No trees right on top of a sign
  function clearSigns() {
    for (const s of Object.values(S.signs))
      if (s)
        for (const t of trees)
          if (Math.abs(t.x - s.x) < 20 && t.y > s.y - 14 && t.y < s.y + 40) t.gone = true;
  }
  function openLand(side) {
    // Bushes he planted come after the wild ones, so they move up when there are new wild ones
    const wild = bushes.length - S.planted.length,
      picked = S.picked;
    S.land.push(side);
    S.signs[side] = null;
    setLand(S.land);
    townStones();
    const more = bushes.length - wild;
    S.picked = Object.fromEntries(Object.entries(picked).map(([i, d]) => [+i < wild ? +i : +i + more, d]));
    for (const q of S.planted) bushes.push({ ...q, r: 6 });
    for (const b of [...S.beings, ...S.people, ...S.kin]) b.goal = null;
    seeTrees();
    signs();
    clearSigns();
    fillSticks();
    if (side === "w") while (trails.length < trailMax() && addTrail());
    note(
      side === "e"
        ? `The village got bigger. There's room for ${CFG.landPeople} more people.`
        : `The forest got bigger. There's room for ${CFG.landWolves} more wolves, and one more set of tracks.`,
    );
    pop(boy().x, boy().y - 40, "new land!", "#ffe27a", true);
    save();
  }
  function signTalk(side) {
    const cost = landPrice(side);
    if (side === "e") {
      S.signRead = true;
      signs();
      return talk(
        "A sign",
        `There's a picture of the grass behind it, and a picture of ${cost / CFG.silver > 1 ? "some coins" : "a coin"}.\n\nIt costs ${money(cost)}. You have ${money(S.copper)}.`,
        [
          ...(S.copper >= cost
            ? [
                [
                  `Buy the land for ${money(cost)}`,
                  () => {
                    S.copper -= cost;
                    openLand("e");
                  },
                ],
              ]
            : []),
          ["Leave it", save],
        ],
      );
    }
    const need = cost - S.signMeat,
      most = Math.min(need, have("meat"));
    talk(
      "A sign",
      `There's a picture of some trees, and a picture of a very big pile of meat.\n\nIt has ${S.signMeat} of ${cost} raw meat. ${most ? `You have ${have("meat")}, counting the stockpiles.` : "You don't have any with you or in the stockpiles."}`,
      [
        ...(most
          ? [
              [
                "Put in {n}",
                (n) => {
                  n = Math.min(n, have("meat"), cost - S.signMeat);
                  use("meat", n);
                  S.signMeat += n;
                  pop(boy().x, boy().y - 28, `+${n}`, "#e0b98a");
                  if (S.signMeat < cost) return save();
                  S.signMeat = 0;
                  openLand("w");
                },
              ],
            ]
          : []),
        ["Leave it", null],
      ],
      most ? { slider: { max: most, start: most } } : {},
    );
  }
  // More forest, more to find in it
  const trailMax = () => CFG.trails + owned("w"),
    branchMax = () => CFG.branches + 5 * owned("w");

  // Move somebody toward wild (up) or tame (down)
  const deaf = () => boy().wild < CFG.deaf,
    feral = () => S.tamed && boy().wild > CFG.feral,
    // The villagers don't let him into their houses like that. His own huts are always open, and so are the forest's.
    shutOut = (q) => S.tamed && boy().wild >= CFG.feral && !!q.who && inVillage(q);
  function shift(b, n) {
    const wasFeral = feral(),
      was = b.wild,
      now = Math.max(0, Math.min(100, was + n));
    b.wild = now;
    if (b.id === "boy") {
      if (was >= CFG.fading && now < CFG.fading)
        note("The wolves sound a little farther away than they used to.");
      if (was < CFG.deaf && now >= CFG.deaf)
        note("You can understand the wolves again. They'll listen to you.");
      if (was >= CFG.deaf && now < CFG.deaf) forget();
      if (now <= CFG.feral) S.tamed = true;
      if (S.tamed && was <= CFG.blurry && now > CFG.blurry)
        note("The people sound a little farther away than they used to.");
      if (wasFeral && !feral()) note("You can understand the village again.");
      if (!wasFeral && feral()) lose();
      return;
    }
    // Somebody who lives with a friend from the other side stays the way they are, and so does that friend
    if (S.kin.includes(b)) return void (b.wild = was);
    if (kinOf(b)) return void (b.wild = Math.max(1, Math.min(99, now)));
    if (b.human) {
      if (!S.taught) return;
      if (goalsOn() && was < CFG.deaf && now >= CFG.deaf)
        note(`${b.name} is ${CFG.deaf} wild. ${He(b)} can work in the forest now, too.`);
      const back = !!b.woods && now < CFG.deaf;
      if (back) note(`${b.name} moved back to the village.`);
      else if (goalsOn() && was >= CFG.deaf && now < CFG.deaf)
        note(`${b.name} is too tame for the forest now, and only works in the village.`);
      if (back) rehome(b);
      if (!mayGoWild(b)) return;
      if (was <= CFG.feral && now > CFG.feral) {
        if (b.woods) note(`${b.name} is too wild to work in the village again.`);
        else intoWoods(b);
      }
      if (was > CFG.feral && now <= CFG.feral)
        note(
          `${b.name} can work in the village again, but ${low(He(b))} still lives in the forest. That changes under ${CFG.deaf}.`,
        );
      if (was < CFG.almost.person && now >= CFG.almost.person) note(`${b.name} took ${his(b)} shoes off.`);
      if (was < 100 && now >= 100) note(`${b.name} wants to live in the forest.`);
    } else {
      const home = zoned(b) && !(b.id === "old" && !S.bedKnown);
      if (home && was >= CFG.deaf && now < CFG.deaf) {
        if (b.doorstep) note(`${b.name} is too tame to work in the forest again.`);
        else intoTown(b);
      }
      const back = home && !!b.doorstep && now > CFG.feral;
      if (home && b.doorstep && was < CFG.deaf && now >= CFG.deaf)
        note(
          `${b.name} can work in the forest again, but it still lives in the village. That changes over ${CFG.feral}.`,
        );
      if (back) note(`${b.name} sleeps with the pack again.`);
      if (home) resettle(b);
      if (home && goalsOn() && was > CFG.feral && now <= CFG.feral)
        note(`${b.name} is ${CFG.feral} wild. It can work in the village now, too.`);
      if (home && goalsOn() && !back && was <= CFG.feral && now > CFG.feral)
        note(`${b.name} is too wild for the village now, and only works in the forest.`);
      if (was > CFG.almost.wolf && now <= CFG.almost.wolf) note(`${b.name} keeps bringing people sticks.`);
      if (now <= 0) b.tame = true;
      else if (now >= 10) b.tame = false;
    }
  }
  // What last night did to somebody, and how much of it really changed them
  // Everybody also gets a little closer to the middle every night, all on their own
  const calming = (b) => {
      const far = (CFG.deaf + CFG.feral) / 2 - b.wild;
      return Math.sign(far) * Math.min(CFG.calm, Math.abs(far));
    },
    calmWord = (n) => (n > 0 ? "Loosening up" : "Calming down"),
    // How much last night moved somebody, all together
    allPull = (b) => pull(b.last, b.human ? "person" : "wolf") + (b.calm || 0);
  function overnight(b, kind) {
    const was = b.wild;
    b.calm = calming(b);
    shift(b, pull(b.last, kind) + b.calm);
    b.drift = b.wild - was;
  }
  // Too wild for the village, but not all the way gone yet
  function intoWoods(p) {
    unload(p, true);
    rehome(p);
    if (flooded())
      return note(
        `${p.name} is too wild for the village now, but ${low(He(p))} can't cross the river. ${He(p)} waits by the water, and won't work over here.`,
      );
    note(`${p.name} lives in the forest now.`);
    if (S.woodsSeen || !S.wildTown) return;
    S.woodsSeen = true;
    leaveWord("woods", p);
  }
  const woodsScene = (p) =>
    talk(
      nameOf(p),
      `${p.she ? "Her" : "His"} bed is cold. Nobody slept in it.\n\nThere's a dent in the grass next to the pack, about as big as ${low1(p)}.`,
      [
        [
          "Lie down in the dent",
          () =>
            talk(
              "Too wild for the village",
              `Above ${CFG.feral}, people live in the forest. ${p.name} eats what the forest has, and works on this side of the river. ${He(p)} sleeps in the grass until you give ${him(p)} a hut in the forest.\n\n${He(p)} lives here until ${low(He(p))}'s under ${CFG.deaf} again. At 100, ${low(He(p))} becomes a wildling, and sleeps with the wolves. If you want ${him(p)} back in the village, go and talk to ${him(p)}.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  // Too tame for the pack, but not a dog yet
  function intoTown(w) {
    const { bag } = w;
    unload(w, true);
    Object.assign(w, { bag, base: null, doorstep: true });
    if (flooded())
      return note(
        `${w.name} is too tame for the pack now, but it can't cross the river. It waits by the water, and won't work over here.`,
      );
    note(`${w.name} lives in the village now.`);
    if (S.doorSeen) return;
    S.doorSeen = true;
    leaveWord("doorstep", w);
  }
  const doorScene = (w) =>
    talk(
      w.name,
      `There's a hole in the pile this morning, about as big as ${low(w.name)}.\n\nIt slept over here, on somebody's doorstep. Somebody put a blanket on it.`,
      [
        [
          "Leave the blanket on",
          () =>
            talk(
              "Too tame for the pack",
              `Under ${CFG.deaf}, wolves live in the village. ${w.name} sleeps on a doorstep, eats what the village has, and can't hunt under ${CFG.deaf}. It can still do any other job it knows over there.\n\nIt lives here until it's over ${CFG.feral} again. At 0, it becomes a dog. If you want it back in the pile, go and talk to it.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  // How it works for everybody
  const ZONES = `Under ${CFG.deaf} wild, everybody lives and works in the village. From ${CFG.deaf} to ${CFG.feral}, they go wherever there's something to do. Above ${CFG.feral}, they live and work in the forest. It's the same for people and wolves.\n\nHome is slower than that. People who moved to the forest want a hut there, and they stay until they're under ${CFG.deaf}. Wolves who moved to the village stay until they're over ${CFG.feral}.\n\nPeople become wildlings at 100, and wolves become dogs at 0. They get really good at what that side does, and forget the rest until you ask them to come back.`;
  function zoneTalk() {
    S.zones = true;
    talk("Who works where", ZONES, [["Got it", save]]);
  }
  // ---------- Dogs and wild people ----------
  // The two sides work the same way. A wolf with no wild left in it moves in with its favorite person. A person
  // who's all the way wild moves into a hut in the forest with the wolf that knows them best. They can't work alone
  // anymore, but their friend gets a lot better at everything.
  // Anybody who still has something to teach stays until they've done it
  const mayGoWild = (p) =>
    p.id !== "farmer" &&
    !merchant(p) &&
    !retired(p) &&
    (!!p.look ||
      p.id === "man" ||
      (S.fireKnown && S.firstTrust && !["cook", "hunter", "hauler"].includes(whose())));
  // The friend who's the most like them already: the wildest person, or the tamest wolf
  const favorite = (b) =>
    b.human
      ? wolves()
          .filter((w) => !kinOf(w) && !w.tame)
          .sort((x, y) => x.wild - y.wild)[0]
      : workers()
          .filter((p) => !kinOf(p) && !woodsy(p))
          .sort((x, y) => y.wild - x.wild)[0];
  // Whoever got too wild leaves their place in the village for somebody else, and whoever got tame enough does the same with
  // their hut in the forest
  function rehome(p) {
    const wild = woodsy(p);
    if (!!p.woods === wild) return;
    p.woods = wild;
    p.base = null;
    const had = hutOf(p);
    if (had) had.who = null;
    p.tent = null;
    if (wild) {
      if (had) p.old = [had.x, had.y];
      return;
    }
    // The ones who came later don't have a house. They get their old hut back if it's still empty. If it isn't, they put
    // up a tent, even if there are already enough of them: nobody gets sent away.
    const same = p.look && freeHuts().find((h) => h.x === p.old?.[0] && h.y === p.old[1]);
    delete p.old;
    if (same) same.who = p.id;
    else if (p.look) pitch(p);
  }
  // A wolf only has to remember which side it sleeps on
  function resettle(w) {
    if (w.human || w.dog || !!w.doorstep === towny(w)) return;
    w.doorstep = towny(w);
    w.base = null;
  }
  const ripe = (b) =>
    b.human
      ? S.taught && mayGoWild(b) && b.wild >= 100 && !kinOf(b)
      : (b.tame || b.dog) && !kinOf(b) && !(b.id === "old" && !S.bedKnown);
  // Whoever is ready to move, and has somewhere to go
  function settle(asleep) {
    if (S.stage !== "play" || !S.payKnown) return;
    for (const w of wolves().filter(ripe)) {
      const p = favorite(w);
      if (p && housed(p) && wolves().length > 1) becomeDog(w, p, asleep);
    }
    for (const p of workers().filter(ripe)) {
      const w = favorite(p);
      if (w && workers().length > 1) liveWild(p, w, asleep);
    }
  }
  // Whatever they were carrying goes into storage
  function unload(b, keep) {
    setDown(b);
    const side = mySide(b);
    for (const k of Object.keys(PART)) if (b[k]) shelve(side, k, b[k]);
    if (keep)
      return void Object.assign(b, {
        meat: 0,
        fur: 0,
        bones: 0,
        tr: null,
        goal: null,
        sn: 0,
        cut: 0,
        with: false,
      });
    if (b.bag) giveBack(bagKind(b), 1);
    if (b.tool) giveBack(b.tool, 1);
    b.tool = null;
    Object.assign(b, {
      meat: 0,
      fur: 0,
      bones: 0,
      bag: false,
      tr: null,
      goal: null,
      sn: 0,
      cut: 0,
      bite: false,
    });
    Object.assign(b, { out: false, with: false, flee: false, job: "rest" });
  }
  function kinHome(k) {
    Object.assign(k, k.human ? homeOf(k) : dogBed(k), { mv: false, lie: !k.human, with: false });
  }
  const dogBed = (k) => {
    const p = person(k.mate),
      at = p && !woodsy(p) ? homeOf(p) : { x: STORE.x + 17, y: STORE.y + 22 };
    return { x: at.x - 15, y: at.y + 3 };
  };
  // At 100 or 0: they forget some of what they knew, and get a lot better at the rest
  function changeOver(k) {
    const { good, lost } = swapOf(k);
    k.forgot = Object.fromEntries(lost.map((q) => [q, k[q] || 0]));
    for (const q of lost) k[q] = 0;
    for (const q of good) k[q] = Math.max(1, k[q] || 0);
    if (S.furKnown) k.furs = true;
    if (S.boneKnown) k.boned = true;
  }
  function recall(k) {
    for (const [q, n] of Object.entries(k.forgot || {})) k[q] = Math.max(k[q] || 0, n);
    delete k.forgot;
  }
  // They keep their job, if they can still do it over there
  function keepJob(b) {
    const q = b.job === "guard" && S.posts.find((o) => o.id === b.post);
    if (!canDo(b).includes(b.job) || (q && sideOf(q) !== mySide(b)) || ["follow", "rest"].includes(b.job))
      Object.assign(b, { job: ownJob(b) || "rest", post: null });
    if (b.job !== "hunt") b.pair = null;
  }
  function becomeDog(w, p, asleep) {
    unload(w, true);
    S.beings = S.beings.filter((b) => b !== w);
    const was = w.name;
    Object.assign(w, { dog: true, tame: true, wild: 0, mate: p.id, name: was.replace(/wolf$/, "dog") });
    S.kin.push(w);
    changeOver(w);
    keepJob(w);
    if (asleep) kinHome(w);
    note(`${w.name} lives with ${low1(p)} now.`);
    if (S.dogs) return;
    S.dogs = true;
    leaveWord("dog", w, { was });
  }
  const dogScene = (w, { was }) =>
    talk(
      was,
      "It drops a stick at your feet. You pick it up to add it to the pile.\n\nThere's a bark. That's not what the stick was for.",
      [
        [
          "Throw it",
          () =>
            talk(
              "A wolf became a dog",
              `It lives with ${low1(person(w.mate) || { name: "its favorite person" })} now. It hauls and guards like it's ${CFG.swap.bonus} levels better, and it has no idea how to hunt or track anymore.\n\nIt only works in the village. It listens to you for as long as the village understands you.`,
              [["Throw it again", save]],
            ),
        ],
      ],
    );
  const FURS = ["#7d5b3c", "#573c26"];
  const dressWild = (p) => dress(p.id, [p.look?.[0] || (p.id === "man" ? "#ecebe4" : "#2d1c14"), ...FURS]);
  function liveWild(p, w, asleep) {
    unload(p, true);
    p.out = false;
    S.people = S.people.filter((o) => o !== p);
    for (const h of S.huts) if (h.who === p.id) h.who = null;
    Object.assign(p, { mate: w.id, wild: 100, tent: null, woods: true });
    S.kin.push(p);
    changeOver(p);
    keepJob(p);
    dressWild(p);
    if (p.pelt) S.pelt++; // he doesn't need them anymore
    if (p.shirt) S.shirt++;
    if (p.neck) S[p.neck]++;
    p.pelt = p.shirt = false;
    p.neck = null;
    if (asleep) kinHome(p);
    note(`${p.name} sleeps with the pack now, next to ${low(w.name)}.`);
    if (S.wentWild) return;
    S.wentWild = true;
    leaveWord("wild", p);
  }
  const wildScene = (p) =>
    talk(
      nameOf(p),
      `${He(p)}'s only wearing one shoe. The pup has the other one.\n\n${He(p)} doesn't look like ${low(He(p))} wants it back.`,
      [
        [
          "Look at your own feet",
          () =>
            talk(
              "A villager became a wildling",
              `${He(p)} sleeps with the pack now. ${He(p)} tracks, hunts and scavenges like ${p.she ? "she's" : "he's"} ${CFG.swap.bonus} levels better, even at night. ${He(p)} forgot how to cook, farm and craft.\n\n${He(p)} only works for the forest. ${He(p)}'ll listen to you for as long as the wolves understand you.`,
              [["Howl hello", save]],
            ),
        ],
      ],
    );
  // Once a day he can ask somebody to come home, and they come a little closer
  const mayAsk = (b) => b.asked !== S.day && !cantHear(b);
  function askHome(b) {
    b.asked = S.day;
    setDown(b);
    shift(b, b.human ? -CFG.comeHome : CFG.comeHome);
    toast(
      (b.human ? woodsy(b) : towny(b))
        ? `${b.name} is ${Math.round(b.wild)} wild now. ${b.human ? `${He(b)} comes home under ${CFG.deaf}` : `It comes home over ${CFG.feral}`}, so ask again tomorrow.`
        : `${b.name} came home.`,
    );
    closeMenu();
  }
  function sendBack(k) {
    setDown(k);
    k.asked = S.day;
    S.kin = S.kin.filter((o) => o !== k);
    const mate = k.human ? by(k.mate) : person(k.mate);
    if (k.human) {
      // Still wild enough to live in the forest, but not with the wolves anymore
      Object.assign(k, {
        mate: null,
        wild: 100 - CFG.comeHome,
        woods: true,
        tent: null,
        lie: false,
        over: false,
      });
      recall(k);
      undress(k.id, k.look);
      S.people.push(k);
      if (!canDo(k).includes(k.job)) k.job = ownJob(k) || "rest";
      note(`${k.name} is ${k.wild} wild now, and remembers how to do everything.`);
    } else {
      recall(k);
      Object.assign(k, { mate: null, dog: false, tame: false, wild: CFG.comeHome });
      k.name = k.name.replace(/dog$/, "wolf");
      S.beings.push(k);
      note(`${k.name} is ${k.wild} wild now, and remembers how to hunt.`);
    }
    if (mate) pop(mate.x, mate.y - 24, "...", "#ffffff");
    closeMenu();
    save();
  }
  const backTalk = (k) =>
    talk(
      nameOf(k),
      `${k.human ? `${He(k)} looks at ${his(k)} feet, and then at the village.` : "It looks at you, and then at the forest."}\n\n${k.human ? He(k) : "It"}'ll be ${k.human ? 100 - CFG.comeHome : CFG.comeHome} wild, and remember everything ${k.human ? low(He(k)) : "it"} forgot. After that, you can ask again once a day.${k.human ? ` ${He(k)} lives in the forest until ${low(He(k))}'s under ${CFG.deaf}.` : ""}`,
      [
        [k.human ? `Ask ${him(k)} to come home` : "Tell it to come home", () => sendBack(k)],
        ["Never mind", null],
      ],
    );
  // They go wherever their friend goes, and lie down when there's nothing to do
  // ---------- Keeping it all in the middle ----------
  // Dogs and wolves who are too tame live in the village. Wildlings and people who are too wild live in the forest.
  const livesIn = (side) =>
      side === "forest"
        ? [...inPack(), ...S.people.filter(woodsy), ...S.kin.filter((k) => k.human)]
        : [...townies(), ...wolves().filter(towny), ...S.kin.filter((k) => !k.human)],
    middle = (n) => n >= CFG.deaf && n <= CFG.feral,
    // The three goals show up at the very end, once he thinks about himself too
    goalsOn = () => S.goalsTold,
    // What the village asked for: a fur pile for the hunter, and a fire for the cook
    furnished = (id, k) => {
      const p = person(id),
        q = p && bedroom(p);
      return !q || Object.values(q.has).includes(k);
    },
    cozyDone = () => S.cozyTown && furnished("hunter", "furbed") && furnished("cook", "fire");
  // How much wildness a night's comfort adds, or takes away (below 0)
  const pull = (parts, kind) =>
      Object.entries(CFG.ways[kind]).reduce((a, [k, way]) => a + way * (parts[k] || 0), 0),
    // "+3", "−2" or "0"
    signed = (n) => (n ? `${n > 0 ? "+" : "−"}${Math.abs(n)}` : "0"),
    turn = (n) => `${signed(n)} wildness`,
    // Everything that added wildness last night, and everything that took it away
    upDown = (parts, kind) =>
      Object.entries(CFG.ways[kind]).reduce(
        ([up, down], [k, way]) => (way > 0 ? [up + (parts[k] || 0), down] : [up, down + (parts[k] || 0)]),
        [0, 0],
      );
  // He's looked after everybody else. Now it's his turn.
  // Everything he learned over there was making him tamer the whole time, and he's the last one to notice.
  const lookAtSelf = () => {
    boy().wild = CFG.found;
    S.tamed = true;
  };
  // Somebody asks him how he slept, and it's the first time anybody has
  function bridgeTalk(w) {
    S.goalsTold = true;
    lookAtSelf();
    talk(
      w.name,
      `"The wolves have soft beds," says ${low(w.name)}. "The hunter's floor is warm. Everybody has had dinner."\n\nThen it's quiet for a while. "How did you sleep?"\n\nYou try to remember when somebody last asked you that.`,
      [
        [
          "Look at yourself in the water",
          () =>
            talk(
              "You've been changing too",
              `You used to be 100 wild. The first time you crossed this bridge, everybody over there was just noise.\n\nThen you learned to cook. You learned their words. You sat in a chair. You've been losing your wildness this whole time, and you're ${CFG.found} now.\n\nYou were so busy with everybody else that you didn't notice.`,
              [
                [
                  "Growl, just to check",
                  () =>
                    talk(
                      "You still can",
                      "It sounds a little different than it used to.\n\nYour own comfort counts from now on, and it changes you like it changes everybody else. What the wolves do adds wildness, and what the people do takes it away. Where you spend your day counts too, and the bar at the top shows which way it's going. Next to the day is how wild you are, and your goals are in the menu.",
                      [
                        [
                          "Look both ways",
                          () =>
                            talk(
                              "Three things to look after",
                              `You, the forest and the village.\n\nTry to keep all three between ${CFG.deaf} and ${CFG.feral}. Below ${CFG.deaf}, the wolves won't understand you. Above ${CFG.feral}, the people won't.`,
                              [["Say you slept okay", save]],
                            ),
                        ],
                      ],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
  }
  // The morning after the first dinner: what comfort does to a wolf
  const howWild = (list) =>
    list.map((o) => `${o.name}: ${turn(allPull(o))}, now ${Math.round(o.wild)} wild`).join("\n");
  function wolfMorning(b) {
    S.wildWolf = true;
    const w = CFG.wolfComfort;
    talk(
      b.name,
      `"I could get used to that little bed," says ${low(b.name)}.\n\nThen he hears himself say it, and he stands up very straight.`,
      [
        [
          "Ask him what's wrong",
          () =>
            talk(
              "Wild and tame",
              `Comfort changes whoever gets it. Everybody is somewhere between 0 (tame) and 100 (wild).\n\nThings from the village take wildness away: a bed, being petted, and sleeping next to a fire are −${w.pet} each. Things wolves have always done add it: the pile, howling, and a day in the forest are +${w.howl} each. If somebody is getting too tame, you can growl at them instead of petting them.\n\nEverybody also gets ${CFG.calm} closer to the middle every night, all on their own.`,
              [
                [
                  "Look at the wolves",
                  () =>
                    talk(
                      "Last night",
                      `${howWild(wolves())}\n\nBetween ${CFG.deaf} and ${CFG.feral}, they get along with both sides. The forest has its own bar now, with a mark for every wolf.`,
                      [["Keep going", save]],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
  }
  // Taking the idea back over the bridge
  function cozyTalk() {
    S.cozyTown = true;
    talk(
      "The cook",
      "You show him with your hands: the pile, the little beds, the old wolf snoring. Then you point at everybody here.\n\nHe thinks about it for a long time. Nobody has ever asked him that.",
      [
        [
          "Wait for him",
          () =>
            talk(
              "Making the village comfortable",
              "He points at the hunter first, because the hunter sleeps on the floor.\n\nToday's list in the menu shows what helps the village now. The hunter's house is at the bottom right of the village. Walk up to the door to go in.",
              [["Go and look", save]],
            ),
        ],
      ],
    );
  }
  // What they think of what he built
  function cozyBuilt(id, k) {
    if (id === "hunter" && k === "furbed") leaveWord("hisBed", person(id));
    if (id === "cook" && k === "fire") leaveWord("hisFire", person(id));
  }
  // The cook has seen the fur pile
  function coldTalk(p) {
    talk(
      p.name,
      "He points at the hunter's house, and then at his own. He cooks for everybody all day, next to the biggest fire in the village.\n\nThen he goes home, and it's cold.",
      [
        [
          "He needs a fire of his own",
          () => {
            S.coldCook = true;
            save();
          },
        ],
      ],
    );
  }
  // The morning after that: what comfort does to people
  function townMorning() {
    S.wildTown = S.zones = true;
    const v = CFG.villageComfort,
      two = ["hunter", "cook"].map(person).filter(Boolean);
    talk("The hunter", "He has fur in his hair. He sniffs the air, and he looks surprised that it worked.", [
      [
        "Sniff it too",
        () =>
          talk(
            "It changes people too",
            `It works the same way over here. Things from the forest add wildness: a fur pile, howling back, and a day in the forest are +${v.forest} each. Things from the village take it away: a fire and a day in the village are −${v.village} each.\n\nFood and a place to live make them happy, but they don't change anybody.\n\n${howWild(two)}`,
            [
              [
                "Look at everybody",
                () =>
                  talk(
                    "The village",
                    `People start at 0, and nobody can go any lower than that. The village wants to be between ${CFG.deaf} and ${CFG.feral} too, so it needs more of the forest in it.\n\n${ZONES}\n\nThe village has its own bar now.`,
                    [["Keep going", save]],
                  ),
              ],
            ],
          ),
      ],
    ]);
  }
  // What somebody was doing before they lost him, and where, so they can pick it up again. Anything that's their own job
  // anyway doesn't need it. Whoever was following him goes back to the place they had before that.
  function remember(b) {
    const job = b.job === "follow" ? b.work?.job : b.job;
    if (!b.before && job && job !== ownJob(b)) b.before = { job, id: b.work?.job === job ? b.work.id : null };
  }
  // Everybody who doesn't understand him anymore goes back to what they do best
  function ownWork() {
    for (const b of hands().filter(cantHear)) {
      if (b.id === "hunter" && !S.taught) continue; // he's still learning
      remember(b);
      if (!b.human && !isKin(b)) {
        goWild(b);
        continue;
      }
      setDown(b);
      const along = b.human && b.job === "follow";
      Object.assign(b, { job: ownJob(b) || "rest", post: null, tr: null, goal: null, sn: 0 });
      if (along) b.with = false;
    }
  }
  // Too many human comforts: the wolves can't understand him, and go back to what they do best
  function forget() {
    ownWork();
    note("The wolves don't understand you anymore.");
    if (S.forgot) return;
    S.forgot = true;
    leaveWord("forgot");
  }
  const forgotScene = (w) =>
    talk(
      w.name,
      `You call ${w.id === "pup" ? "him" : "it"} over. ${w.id === "pup" ? "He tilts his" : "It tilts its"} head at you, one way and then the other.`,
      [
        [
          `Call ${w.id === "pup" ? "him" : "it"} again`,
          () =>
            talk(
              "You forgot how to talk to wolves",
              `To ${w.id === "pup" ? "him" : "it"}, it's just noise.\n\nThey've all gone back to what they do best, until they understand you again. Then they'll pick up the jobs you gave them.\n\nSleep ${S.den ? "in the den" : "in the pile"}, howl and hunt until you're ${CFG.deaf} wild again. Until then, only dogs and wolves who are under ${CFG.deaf} too know what you mean.`,
              [["Okay", save]],
            ),
        ],
      ],
    );
  // The same thing the other way: too many wolf comforts, and the village can't understand him
  function lose() {
    ownWork();
    note("The village doesn't understand you anymore.");
    if (S.strange) return;
    S.strange = true;
    leaveWord("strange");
  }
  const strangeScene = (p) =>
    talk(nameOf(p), `You say hello. It comes out as a growl.\n\n${He(p)} growls back, very politely.`, [
      [
        "Try another word",
        () =>
          talk(
            "You forgot how to talk to people",
            `The village won't understand a thing you say, except anybody who's over ${CFG.feral} too. The others have gone back to their own jobs, until they understand you again. Then they'll pick up the ones you gave them.\n\nThe trader won't trade with you. Nobody lets you into their house, either. You can still sleep in your own hut.\n\nEat cooked meals, sit in your chair, sleep in a village hut and don't howl, until you're ${CFG.feral} wild again.`,
            [["Okay", save]],
          ),
      ],
    ]);
  // Anybody he talks to while he's that wild
  const noise = (p) =>
    talk(
      nameOf(p),
      "It's all noise. Some of it sounds like a question.\n\nYou growl, as nicely as you can.",
      [["Leave", null]],
    );
  const hear = (p, f) => first(p, () => (cantHear(p) ? noise(p) : f()));
  function goWild(w) {
    setDown(w);
    Object.assign(w, { job: "hunt", tr: null, goal: null, sn: 0 });
  }
  // Can these two be near each other? One of them has to be in the middle, or past it. A sparkly collar works too.
  const friends = (w, p) => w.dog || !!w.collar || w.wild <= CFG.feral || p.wild >= CFG.deaf;
  const strangers = (w) =>
    S.taught &&
    sky() === "light" &&
    workers().some((p) => (p.out || (p.with && inForest(p))) && !friends(w, p));
  // A wolf who's following you that this person doesn't get along with yet
  const clash = (p) => wolves().find((w) => w.job === "follow" && !friends(w, p));
  // The farmer only lets a wolf near her carrots if they get along. In the beginning, that takes a collar.
  const farmerCalm = () => (person("farmer")?.wild || 0) >= CFG.deaf;
  const mayGuard = (w, q = seat(w)) =>
    w.human || (q && inForest(q)) || w.dog || (!!person("farmer") && friends(w, person("farmer")));
  // The post somebody guards at, or the closest one they could take. One guard fits at each, and people only guard on
  // their own side of the river.
  const guardAt = (q) => hands().find((b) => b.job === "guard" && b.post === q.id),
    postOf = (b) => (b.job === "guard" && S.posts.find((q) => q.id === b.post)) || null,
    freePost = (b) =>
      S.posts
        .filter((q) => !guardAt(q) && ((!b.human && !tooTame(b)) || both(b) || sideOf(q) === mySide(b)))
        .sort((p, q) => dist(p, b) - dist(q, b))[0] || null,
    seat = (b) => postOf(b) || freePost(b);
  // The farmer pays a wolf in chickens. In the forest it's an extra job like any other.
  const forHens = (b) => !b.human && !(seat(b) && inForest(seat(b)));
  // Which jobs somebody can do
  const canDo = (b) =>
    b.human
      ? [
          ...(b.farm >= 1 && (S.farming || b.own === "farm") ? ["farm"] : []),
          ...(b.track >= 1 && b.kill >= 1 ? ["hunt"] : []),
          ...(b.cook >= 1 ? ["cook"] : []),
          ...(b.scav >= 1 ? ["scav"] : []),
          ...(b.haul >= 1 ? ["haul"] : []),
          ...(b.craft >= 1 ? ["craft"] : []),
          ...(b.guard >= 1 && S.farming && seat(b) ? ["guard"] : []),
          ...(b.trade >= 1 && S.tradeKnown && !isKin(b) ? ["trade"] : []),
          ...(b.fish >= 1 ? ["fish"] : []),
          "follow",
          "rest",
        ]
      : [
          ...(b.dog ? [] : ["hunt"]),
          ...(b.cook >= 1 && S.payKnown ? ["cook"] : []),
          ...(b.scav >= 1 && S.payKnown ? ["scav"] : []),
          ...(b.haul >= 1 && S.payKnown ? ["haul"] : []),
          ...(b.craft >= 1 && S.payKnown ? ["craft"] : []),
          ...(b.farm >= 1 && S.payKnown && S.farming ? ["farm"] : []),
          ...(b.guard >= 1 && S.farming && likesFire(b) && seat(b) ? ["guard"] : []),
          ...(b.trade >= 1 && S.tradeKnown && !b.dog ? ["trade"] : []),
          ...(b.fish >= 1 && S.payKnown ? ["fish"] : []),
          "follow",
          "rest",
        ];

  // ---------- One job each ----------
  // Everyone works during the day. Wolves are the exception: once people are in the forest all day, the good ones
  // track and hunt at night instead. Anything that isn't somebody's own job costs meat, once a day.
  const WORK = ["hunt", "cook", "scav", "haul", "farm", "craft", "guard", "trade", "fish"];
  const ownJob = (b) =>
    b.human
      ? // A wildling who forgot its own job hunts instead
        b.forgot && !["hunt", "scav", "haul"].includes(b.own)
        ? "hunt"
        : b.own
      : b.dog
        ? "haul"
        : "hunt";
  // Somebody who's still learning works for free
  const extra = (b, job = b.job) =>
    S.payKnown && WORK.includes(job) && job !== ownJob(b) && !cutOff(b) && !(novice(b) && b.job === job);
  const isPaid = (b, job = b.job) => (job === "guard" && forHens(b) ? b.hen : b.paid) === S.day;
  // Whoever is hungry only does their own job, which is always free, even if they already got paid. So when the food runs
  // out, the boy has to hunt and cook for them himself until there's some again.
  const tooHungry = (b, job = b.job) =>
    !!b.hungry && S.payKnown && WORK.includes(job) && job !== ownJob(b) && !cutOff(b);
  // What would pay for it. People only take it cooked, or in copper once he's shown them what that is. Wolves, dogs and
  // wildlings only take it raw, and a cook also needs something left to cook.
  function wage(b, job, side = mySide(b)) {
    if (tooHungry(b, job)) return null;
    if (job === "guard" && forHens(b)) return S.farm?.hens > 0 ? "hen" : null;
    const [raw, done] = [key(side, "meat"), key(side, "cooked")];
    if (b.human && !isKin(b))
      return S.payCoin && S.copper >= CFG.wage ? "copper" : S[done] >= CFG.pay ? done : null;
    return S[raw] >= CFG.pay + (job === "cook" && !inIt(fireOf(side), "meat") ? 1 : 0) ? raw : null;
  }
  const price = (b) =>
      !b.human || isKin(b)
        ? `${CFG.pay} raw meat`
        : S.payCoin
          ? `${CFG.wage} copper`
          : `${CFG.pay} cooked meat`,
    untilFed = (b) => `until ${b.human ? low(He(b)) : "it"} eats`,
    // The real reason somebody isn't getting paid
    cantPay = (b, job = b.job, side = mySide(b)) => {
      const raw = !b.human || isKin(b),
        meat = raw ? "raw meat" : "cooked meat",
        n = held(side, raw ? "meat" : "cooked"),
        where = `in the ${side}'s storage`,
        it = b.human ? him(b) : "it",
        wants = `${b.human ? low(He(b)) : "it"} wants ${CFG.pay}`;
      if (S.payCoin && !raw)
        return `${He(b)} wants ${CFG.wage} copper, and you ${S.copper ? `only have ${S.copper}` : "don't have any"}`;
      if (n >= CFG.pay && job === "cook")
        return `There's only ${n} ${meat} ${where}. That's enough to pay ${it}, but not to cook`;
      return n
        ? `There's only ${n} ${meat} ${where}, and ${wants}`
        : `There's no ${meat} ${where} to pay ${it} with`;
    },
    // What a job costs, and whether there's enough for it
    perDay = (b, job) =>
      `${price(b)} a day${
        tooHungry(b, job)
          ? `, but not ${untilFed(b)}`
          : isPaid(b, job)
            ? ", paid today"
            : wage(b, job)
              ? ""
              : ", but there isn't enough"
      }`,
    // Why somebody turns down a job he's trying to give them
    refusal = (b, w, job) => {
      if (tooHungry(b, job))
        return `Too hungry. Only does ${b.human ? his(b) : "its"} own job ${untilFed(b)}`;
      if (!able(b, job) || !extra(b, job)) return "";
      // The farmer pays a wolf in chickens, but only on his side
      const guards = job === "guard" && !b.human,
        hens = guards && w.side === "village";
      if ((hens ? b.hen : b.paid) === S.day) return "";
      if (hens) return S.farm?.hens > 0 ? "" : "No chickens left to pay it";
      return (guards ? held(w.side, "meat") >= CFG.pay : wage(b, job, w.side)) ? "" : cantPay(b, job, w.side);
    };
  function payFor(b, job) {
    if (tooHungry(b, job)) return false;
    if (!extra(b, job) || isPaid(b, job)) return true;
    const from = wage(b, job);
    if (!from) return false;
    if (from === "hen") {
      S.farm.hens--;
      b.hen = S.day;
      pop(b.x, b.y - 18, "one chicken", "#ffd0b8");
      return true;
    }
    if (from === "copper") {
      S.copper -= CFG.wage;
      S.pay.coin = (S.pay.coin || 0) + CFG.wage;
      b.cash = Math.min(CFG.trade.saves, (b.cash || 0) + CFG.wage);
      b.paid = S.day;
      pop(b.x, b.y - 28, `-${CFG.wage} copper`, "#ffb08c");
      return true;
    }
    S[from] -= CFG.pay;
    S.pay[b.human && !isKin(b) ? "town" : "pack"] += CFG.pay;
    if (!b.human) b.cash = Math.min(CFG.trade.saves, (b.cash || 0) + CFG.pay);
    b.paid = S.day;
    pop(
      b.x,
      b.y - (b.human ? 28 : 18),
      `-${CFG.pay} ${b.human && !isKin(b) ? "cooked meat" : "raw meat"}`,
      "#ffb08c",
    );
    return true;
  }
  // Is there anywhere to put what a scavenger finds?
  const FINDS = { s: "branch", r: "stone", b: "berries" },
    canStore = (side) => still(() => Object.values(FINDS).some((k) => room(side, k) > 0));
  // Can this wolf go out right now?
  const canHunt = (w) =>
    !tooTame(w) &&
    !packFull() &&
    (sky() === "light"
      ? !strangers(w)
      : w.waited === S.day && Math.max(lv(w, "track"), lv(w, "kill")) >= CFG.nightNose);
  // What somebody is doing right now, which can be nothing. If they can't do an extra job, they go back to their own.
  // Their work is on the other side of a flood. The wolves hunt, and people pick berries.
  const cutOff = (b) => {
    if (!flooded() || !WORK.includes(b.job)) return false;
    // The river's too fast for people. Wolves don't mind.
    if (b.job === "fish" && b.human) return true;
    if (b.job === "hunt") return !!b.human && mySide(b) === "village";
    const w = workOf(b);
    return !!w && w.side !== mySide(b);
  };
  // Somebody who stays home until the boy comes by. The old man has something to say about the river, and the hunter about
  // his bed.
  const saving = (b) =>
    !b.with &&
    ((b.id === "man" &&
      S.manUp &&
      !woodsy(b) &&
      (riverAsk() || (S.flood?.told === 1 && !S.flood.up) || (fishAsk() && inVillage(boy())))) ||
      (b.id === "hunter" && townAsk() && day()));
  // He's seen what the boy does with bones
  const fishAsk = () => S.boneKnown && S.comfort && S.payKnown && !S.fishKnown;
  const task = (b) => still(() => taskNow(b));
  function taskNow(b) {
    let job = b.job;
    if (!WORK.includes(job)) return job;
    if (stranded(b)) return b.human ? "rest" : null;
    if (saving(b)) return "rest";
    if (cutOff(b)) {
      if (b.human) return mySide(b) === "village" && b.scav >= 1 && canStore("village") ? "scav" : "rest";
      return !towny(b) && canHunt(b) ? "hunt" : null;
    }
    if (novice(b) && !tooHungry(b)) return sky() === "light" ? "learn" : b.human ? "rest" : null;
    const set =
        (job === "trade"
          ? !!shopOf(tradeSide(b)) && mayTrade(b)
          : b.human && (job !== "guard" || !!postOf(b))) ||
        (job === "cook"
          ? mySides(b).some((side) => toCook(side, b))
          : job === "scav"
            ? mySides(b).some(canStore)
            : job === "haul"
              ? mySides(b).some((side) => places(side).length > 0)
              : job === "farm"
                ? mySides(b).some((side) => crops().some((c) => cropSide(c) === side))
                : job === "fish"
                  ? !!dockOf(b) && room(workOf(b).side, "meat") > 0
                  : job === "craft"
                    ? workplace(b)
                    : job === "guard"
                      ? !!postOf(b) && mayGuard(b) && !(tooTame(b) && inForest(postOf(b)))
                      : !b.human),
      able = set && !tooHungry(b, job) && (!extra(b, job) || isPaid(b, job) || wage(b, job));
    if (!able) job = ownJob(b);
    if (b.human) return job;
    if (!job) return null;
    // The deer only come after dark
    if (job === "guard") return sky() === "light" ? null : job;
    return job === "hunt" ? (canHunt(b) ? job : null) : sky() === "light" || job === "haul" ? job : null;
  }
  // Where everybody sleeps in the pile: in their own bed, or anywhere that isn't somebody else's
  const SPOTS = [
      [0, 8],
      [-26, -8],
      [20, -13],
      [-4, 18],
      [30, 6],
      [-30, 12],
      [4, -18],
      // Around the outside, once the pack gets big
      ...Array.from({ length: 20 }, (_, i) => [
        Math.round(Math.cos(i * 2.4 + 0.5) * (i < 9 ? 47 : 62)),
        Math.round(Math.sin(i * 2.4 + 0.5) * (i < 9 ? 27 : 38)),
      ]),
    ].map(([x, y]) => ({ x: DEN.x + x, y: DEN.y + y })),
    onBed = (p, wide = 22, tall = 10) =>
      S.beds.some((q) => Math.abs(q.x - p.x) < wide && Math.abs(q.y - p.y) < tall),
    // Around the den, once there is one
    LAWN = Array.from({ length: 27 }, (_, i) => {
      const a = [0.12, 0.88, 0.3, 0.7, 0.42, 0.58, -0.02, 1.02, 0.5][i % 9] * Math.PI,
        far = 1 + ((i / 9) | 0) * 0.32 + (i % 9 === 8 ? 0.35 : 0);
      return { x: DEN.x + Math.cos(a) * 66 * far, y: DEN.y + 6 + Math.sin(a) * 34 * far };
    }),
    // awake: where it waits for the boy. Otherwise it rests in the pile, or in the den once there is one
    slot = (i, awake) => {
      if (i.dog) return dogBed(i);
      if (i > 0 && wolves()[i - 1] && towny(wolves()[i - 1])) return townBed(wolves()[i - 1]);
      if (S.den) {
        if (!i) return { x: DOOR.x, y: DOOR.y + 4 };
        const w = wolves()[i - 1];
        return !awake && w && !scared(w, i) ? DOOR : LAWN[(i - 1) % LAWN.length];
      }
      const bed = i > 0 && S.beds[i - 1];
      if (bed) return { x: bed.x, y: bed.y };
      const free = SPOTS.filter((p) => !onBed(p));
      return free[i && i - Math.min(S.beds.length, i - 1)] || SPOTS[i % SPOTS.length];
    };
  // ---------- Dinner ----------
  // The second meal of the day. He calls everybody with a howl or with the bell, and only one of them a night.
  // Nobody eats what they need for breakfast.
  const called = () => S.howled || S.rung;
  function serve() {
    if (!S.dinnerKnown) return;
    S.dinnerDay ||= S.day;
    const pack = wolves(),
      wild = S.kin.filter((k) => k.human).length;
    let ate = 0,
      extra = packMeat() + S.meat + S.cooked - pack.length - wild;
    for (const w of pack) {
      if (extra-- < 1) break;
      const from = w.meat ? w : [...pack].sort((a, b) => b.meat - a.meat)[0];
      if (from.meat) from.meat--;
      else S[S.meat >= 1 ? "meat" : "cooked"]--;
      w.dined = true;
      ate++;
      pop(w.x, w.y - 30, "dinner", "#ffd0b8");
    }
    let fed = 0;
    if (S.townHowl || S.rung) {
      const mouths = S.people.length + S.kin.filter((k) => !k.human).length;
      let left = atFire("village") + S.townCooked + plainMeals("village") - mouths;
      for (const p of S.people) {
        if (left-- < 1) break;
        if (!eatCooked("village")) plainMeal("village");
        p.dined = true;
        fed++;
        const at = whereIs(p);
        pop(at.x, at.y - 40, "dinner", "#ffd0b8");
      }
    }
    toast(
      ate + fed
        ? `Dinner! ${ate} of ${pack.length} wolves and ${fed} of ${S.people.length} people ate.`
        : "There's only enough food for breakfast, so nobody had dinner.",
    );
  }
  function dinnerTalk(w) {
    talk(
      w.name,
      "It's looking at the meat. It looks at you. Then it looks at the meat again, very slowly, so you don't miss it.",
      [
        [
          "Look at the meat too",
          () => {
            S.dinnerKnown = true;
            note("You learned dinner. Howling after sunset means it's time to eat.");
            talk(
              "You learned dinner",
              `From now on, when you howl after sunset, everybody who hears it gets a second meal. It's +${CFG.wolfComfort.dinner} comfort for each of them.\n\nThey only eat what they don't need for breakfast. If there isn't enough, nobody goes hungry, they just don't get the comfort.`,
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }
  // The cook heard the howling, and everybody got fed. He wants one too.
  function bellTalk() {
    S.bellKnown = true;
    talk(
      "The cook",
      "He howls, very quietly, to see if anybody comes. Nobody does.\n\nHe looks around. Then he hits a log with his stick. Bonk.\n\nEverybody turns around.",
      [
        [
          "Hit it too",
          () =>
            talk(
              "You learned to make a dinner bell",
              `It's a hollow log and a stick. Build one anywhere, and ring it after sunset instead of howling.\n\nEverybody still gets dinner, and the same comfort. But a howl is +${CFG.wolfComfort.howl} wildness, and the bell is −${CFG.wolfComfort.bell} wildness. You can only call them once a night.`,
              [["Bonk", save]],
            ),
        ],
      ],
    );
  }
  function ring(q) {
    pop(q.x, q.y - 32, "bonk bonk", "#ffe27a", true);
    sfx("bell");
    if (sky() === "light") return toast("It's too early for dinner. Ring it after sunset.");
    if (called())
      return toast(S.rung ? "You already rang it tonight." : "You already howled for dinner tonight.");
    S.rung = true;
    if (S.dinnerKnown) serve();
    save();
  }
  // ---------- Getting paid in copper ----------
  function coinTalk(p) {
    S.coinPay = S.payCoin = true;
    talk(
      p.name,
      `You hold out ${CFG.wage} copper. ${He(p)} takes one, and bites it.\n\nIt isn't food. ${He(p)} looks at the trader's shop, and then at the copper, and then at the shop again.\n\n${He(p)} puts out ${his(p)} other hand.`,
      [
        [
          "Give the rest",
          () =>
            talk(
              "You learned to pay in copper",
              `Anybody in the village will do an extra job for ${CFG.wage} copper a day, instead of ${CFG.pay} cooked meat. If you run out of copper, they'll take the meat.\n\nYou can change it back by clicking on somebody who's next to you.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // ---------- Fur clothes ----------
  function wearTalk(p) {
    S.peltKnown = true;
    const who = nameOf(p);
    talk(
      who,
      `${He(p)} can't stop touching the fur you're carrying. ${He(p)} holds it up to ${his(p)} chest, and looks down at ${him(p)}self.\n\nThen ${low(He(p))} growls, very quietly, to see how it feels.`,
      [
        [
          "Growl back",
          () =>
            talk(
              "You learned to make fur clothes",
              `They take ${RECIPES.pelt.needs.fur} furs. Make them at a crafting spot, then click on somebody in the village who's next to you to put them on.\n\nWhoever wears them gets +${CFG.villageComfort.pelt} comfort and +${CFG.villageComfort.pelt} wildness a day.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // Fur clothes and human clothes go on the same body, so the old ones come off first
  function dressUp(p, k, on) {
    const was = p.pelt ? "pelt" : p.shirt ? "shirt" : null;
    if (on) unpocket(k, 1);
    if (was && !pocketIn(was, 1)) {
      if (on) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    p.pelt = on && k === "pelt";
    p.shirt = on && k === "shirt";
    if (p.id === "boy") S.worn = true;
    pop(p.x, p.y - 30, !on ? "brr" : k === "pelt" ? "grr" : "ooh", "#ffe27a");
  }
  // A necklace for somebody in the village, or null to take it back. The old one comes off first.
  function hang(p, k) {
    const was = p.neck;
    if (k) unpocket(k, 1);
    if (was && !pocketIn(was, 1)) {
      if (k) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    p.neck = k;
    pop(p.x, p.y - 30, { necklace: "grr", beads: "ooh" }[k] || "brr", "#ffe27a");
  }
  // What he can put on or take off himself: [what it does, what the button says]
  const WEARS = { pelt: "body", shirt: "body", necklace: "neck", beads: "neck", collar: "neck" },
    NECK = { necklace: "Bone necklace", beads: "Village necklace", collar: "Sparkly collar" },
    bodyActs = () => {
      const me = boy();
      return [
        ...(me.pelt || me.shirt ? [["bare", "Take off"]] : []),
        ...(pocket("pelt") && !me.pelt ? [["pelt", "Wear fur clothes"]] : []),
        ...(pocket("shirt") && !me.shirt ? [["shirt", "Wear human clothes"]] : []),
      ];
    },
    neckActs = () => {
      const me = boy();
      return [
        ...(me.neck ? [["none", "Take off"]] : []),
        ...Object.keys(NECK)
          .filter((k) => pocket(k) && me.neck !== k)
          .map((k) => [k, `Wear ${low(NECK[k]).replace("sparkly ", "")}`]),
      ];
    };
  // His own tools and bag. The axe and the pole can be traded for another one, but he always has one.
  const kitActs = () => [
      ...Object.keys(TOOLS)
        .filter((k) => pocket(k) && S.tools[TOOLS[k].kind] !== k)
        .map((k) => [k, "Use"]),
      ...["hoe", "spear", "pick"].filter((k) => S.tools[k]).map((k) => [`off:${k}`, "Put away"]),
      ...(S.bag
        ? ["bags", "clothbag"].filter((k) => pocket(k) && bagKind(S) !== k).map((k) => [k, "Use"])
        : []),
    ],
    myActs = () => [...bodyActs(), ...neckActs(), ...kitActs()];
  function useKit(what) {
    const off = what.startsWith("off:"),
      k = off ? null : what,
      bag = !!BAGS[k],
      kind = off ? what.slice(4) : TOOLS[k]?.kind,
      was = bag ? bagKind(S) : S.tools[kind],
      set = (q) => (bag ? (S.bag = q === "bags" ? true : q) : (S.tools[kind] = q));
    if (k) unpocket(k, 1);
    set(k);
    // The old one has to fit, and so does everything else
    const put = was && pocketIn(was, 1);
    if ((was && !put) || filled() > slots()) {
      if (put) unpocket(was, 1);
      set(was);
      if (k) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    pop(boy().x, boy().y - 30, k ? low(GEAR[k]) : "brr", "#ffe27a");
  }
  function wear(what) {
    const me = boy();
    if (!myActs().some(([id]) => id === what)) return;
    if (menu === "slot") {
      menu = null;
      slotAt = null;
    }
    if (kitActs().some(([id]) => id === what)) useKit(what);
    else if (what === "bare") dressUp(me, me.pelt ? "pelt" : "shirt", false);
    else if (WEARS[what] === "body") dressUp(me, what, true);
    else {
      // One at a time. Whatever he had on goes back in his pocket, if there's room
      const old = me.neck,
        on = what === "none" ? null : what;
      if (on) unpocket(on, 1);
      if (old && !pocketIn(old, 1)) {
        if (on) pocketIn(on, 1);
        return void (fullHands(), closeMenu());
      }
      me.neck = on;
      S.worn = true;
      pop(me.x, me.y - 30, { necklace: "grr", beads: "ooh", collar: "ooh" }[on] || "brr", "#ffe27a");
    }
    sfx("rustle");
    save();
    emit();
  }
  function dressWolfUp(w, on) {
    if (on) unpocket("vest", 1);
    else if (!pocketIn("vest", 1)) return void (fullHands(), closeMenu());
    w.vest = on;
    pop(w.x, w.y - 22, on ? "♥" : "brr", on ? "#ff9db0" : "#ffe27a");
  }
  // Somebody asleep on the ground, which is only the ones who live in the forest without a hut
  const onGround = (p) => {
    const at = sky() !== "light" && !p.mv && outdoors(p) && wildBed(p);
    return at && Math.hypot(at.x - p.x, at.y - p.y) < 5;
  };
  // Things he only thinks of because of somebody in the village. One at a time: the bell, then fur clothes
  const wearIdea = () =>
      goalsOn() &&
      day() &&
      !S.peltKnown &&
      S.bells.length &&
      S.furKnown &&
      pocket("fur") &&
      (workers().find((p) => p.look && idle1(p)) || workers().find(idle1)),
    coinIdea = () =>
      goalsOn() &&
      !S.coinPay &&
      S.sold &&
      S.copper >= CFG.wage &&
      workers().find((p) => extra(p) && idle1(p));
  // ---------- Inside the huts ----------
  // Every hut he built, and the three houses where the cook, the hunter and the hauler live.
  // { id, x, y, who: whose it is (nobody means it's his), has: what's in each spot }
  const LIVE = { 0: "man", 1: "cook", 2: "hunter", 3: "hauler" },
    abodes = () => [
      ...S.huts.map((h, i) => ({ id: "h" + i, x: h.x, y: h.y, who: h.who, hut: h, has: (h.has ||= {}) })),
      ...Object.entries(LIVE).map(([i, who]) => ({
        id: "o" + i,
        x: homes[i].x,
        y: homes[i].y,
        who: person(who) && !hutOf(person(who)) ? who : "nobody",
        has: S.houses[i],
      })),
    ],
    abode = (id) => abodes().find((q) => q.id === id),
    doorOf = (q) => ({ x: q.x, y: q.y + 14 }),
    // Where somebody spends the night
    bedroom = (p) => abodes().find((q) => q.who === p.id && inForest(q) === woodsy(p)),
    // What a room does for whoever sleeps in it
    roomFor = (q) => {
      const out = { wildroom: 0, tameroom: 0 };
      for (const k of Object.values(q?.has || {}))
        if (CFG.room[k]) out[CFG.room[k].way > 0 ? "wildroom" : "tameroom"] += CFG.room[k].worth;
      return out;
    },
    // Everything in the hut he's in, added up
    hutSum = () => {
      if (!hutIn) return null;
      const { wildroom, tameroom } = roomFor(abode(hutIn.h));
      return { comfort: wildroom + tameroom, up: wildroom, down: tameroom, net: wildroom - tameroom };
    },
    nearIn = (p, d) => Math.hypot(p.x - hutIn.x, p.y - hutIn.y) < d,
    // Who's inside with him right now
    host = () => {
      const q = abode(hutIn.h),
        p = q.who && [...S.people, ...S.kin].find((o) => o.id === q.who);
      return p && !p.with && !p.mv && dist(p, doorOf(q)) < 12 ? p : null;
    },
    // Which spot something would go in: an empty one if there is one
    spotFor = (k) => {
      const { has } = abode(hutIn.h),
        at = CFG.room[k].at.filter((s) => !S.sites.some((q) => q.at?.h === hutIn.h && q.at.s === s));
      return at.find((s) => !has[s]) || at.find((s) => has[s] !== k && has[s] !== "oldbed") || null;
    };
  function goIn(q) {
    Object.assign(boy(), doorOf(q), { mv: false });
    hutIn = { h: q.id, x: HUTROOM.door.x, y: HUTROOM.door.y - 10 };
    faceY = "u";
    if (S.roomKnown || !S.cozyTown) return;
    S.roomKnown = true;
    talk("Inside", "It's one room, and it's empty. Your voice comes back when you growl at it.", [
      [
        "Growl again",
        () =>
          talk(
            "You can put things in here",
            "There's a spot for a bed, one for a fire, and one in each corner. Press C in here to see what fits.\n\nEverything is comfort for whoever sleeps here.",
            [["Keep going", save]],
          ),
      ],
    ]);
  }
  function goOut() {
    const at = doorOf(abode(hutIn.h));
    hutIn = null;
    Object.assign(boy(), { x: at.x, y: at.y + 4, mv: false });
    faceY = "d";
  }
  function walkHut(vx, vy, dt) {
    const d = Math.hypot(vx, vy),
      s = CFG.speed.boy * strength() * dt;
    hutIn.x = Math.max(12, Math.min(HUTROOM.w - 12, hutIn.x + (vx / d) * s));
    hutIn.y = Math.max(42, Math.min(HUTROOM.h - 6, hutIn.y + (vy / d) * s));
    if (Math.abs(vx) > 0.01) boy().f = Math.sign(vx);
    faceY = Math.abs(vx) >= Math.abs(vy) * 0.9 ? "s" : vy < 0 ? "u" : "d";
  }
  const say2 = (p) =>
    hear(
      p,
      { cook: cookTalk, hunter: hunterTalk, trader: traderTalk, farmer: farmerTalk, hauler: haulerTalk }[
        p.id
      ] || (() => neighbourTalk(p)),
    );
  function hutOption() {
    if (working) return { l: "Take a break", f: () => (working = false) };
    if (wreck) return { l: "Stop", f: () => (wreck = null) };
    const q = abode(hutIn.h),
      p = host();
    if (siteHere()) return siteOption();
    if (nearIn(HUTROOM.door, 16)) return { l: "Go outside", f: goOut };
    if (p && !p.mate && sky() === "light" && nearIn(HUTROOM.home, 26))
      return { l: "Talk to " + low1(p), f: say2(p) };
    if (boy().mv) return null;
    if (q.who) return q.hut ? { l: "Pick who lives here", f: () => hutList(q.hut) } : null;
    return { l: "Sleep", f: () => sleepTalk(q.hut) };
  }
  // ---------- The den ----------
  const wildHome = (w) => towny(w),
    // Who gets which spot: wolves with their own bed first, and then everybody else, wherever there's room. A wolf
    // who's scared of fire stays off any floor that has one.
    denSpots = () => {
      const all = {},
        full = new Set(),
        ok = (w, f) => !S.den.floors[f].fire || w.human || likesFire(w),
        take = (w, f, s) => {
          all[w.id] = { f, s };
          full.add(f * 9 + s);
        };
      wolves().forEach((w, i) => {
        const q = S.beds[i];
        if (q && !wildHome(w) && ok(w, q.f)) take(w, q.f, q.s);
      });
      // Wildlings get what's left after the wolves
      for (const w of [...wolves(), ...wildlings()]) {
        if (all[w.id] || wildHome(w)) continue;
        // Somebody else's bed is only for when there's nothing left
        for (const free of [(f, s) => !S.beds.some((q) => q.f === f && q.s === s), () => true])
          for (let n = 0; n < S.den.floors.length * 9 && !all[w.id]; n++) {
            const f = (n / 9) | 0,
              s = n % 9;
            if (!full.has(n) && ok(w, f) && free(f, s)) take(w, f, s);
          }
      }
      return all;
    },
    denSpot = (w) => (S.den ? denSpots()[w.id] : null),
    sleepers = () => wolves().filter((w) => !wildHome(w)).length + wildlings().length,
    denFull = () => !!S.den && sleepers() > S.den.floors.length * 9,
    // It's lying right inside the door, as far as the map knows
    denned = (b) =>
      !!S.den &&
      b.id !== "boy" &&
      (b.human ? isKin(b) && !b.mv && !b.out && !b.with && sky() !== "light" : b.lie) &&
      Math.hypot(b.x - DOOR.x, b.y - DOOR.y) < 5,
    // Somewhere in the room, as a place on the map. The boy himself is always at the door.
    denAt = (p) => ({ x: DOOR.x + p.x - down.x, y: DOOR.y + p.y - down.y }),
    seenAt = (b) => {
      const q = down && denned(b) && denSpot(b);
      return q ? denAt(ROOM.spots[q.s]) : b;
    },
    roomies = () => {
      const all = denSpots();
      return [...wolves(), ...wildlings()].filter((w) => denned(w) && all[w.id]?.f === down.f);
    },
    floor = () => S.den.floors[down.f],
    near = (p, d) => Math.hypot(p.x - down.x, p.y - down.y) < d,
    // Warm at night, one way or the other
    warm = (w) => likesFire(w) && !!(nearFire() || S.den?.floors[denSpot(w)?.f]?.fire);
  function enterDen() {
    Object.assign(boy(), DOOR, { mv: false });
    down = { f: 0, x: ROOM.door.x, y: ROOM.door.y - 8 };
    faceY = "u";
    if (S.denSeen) return;
    S.denSeen = true;
    talk(
      "The den",
      "It took all day, and there's dirt in your teeth.\n\nNobody goes in. They look at the door, and then they look at you.",
      [["Go first", firstLook]],
    );
  }
  function firstLook() {
    talk(
      "Your den",
      "It smells like dirt and wet wolf.\n\nThe pup runs all the way around the room. Then he runs around it the other way, to make sure.",
      [
        [
          "Look around",
          () =>
            talk(
              "Your den",
              `There's room for nine wolves. Sleeping in here is +${CFG.wolfComfort.den} comfort for every one of them, on top of what the pile gave them.\n\nPress C in here to make little beds, a fire, and a bed of your own.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  function leaveDen() {
    down = null;
    Object.assign(boy(), { x: DOOR.x, y: DOOR.y + 5, mv: false });
    faceY = "d";
  }
  function climb(by) {
    down.f += by;
    Object.assign(down, { x: (by > 0 ? ROOM.up : ROOM.down).x + (by > 0 ? 8 : -8), y: 62 });
    faceY = "d";
    if (S.holeSeen) return;
    S.holeSeen = true;
    talk(
      "Another floor",
      "Somebody howls down the hole, just to hear what it does.\n\nThen everybody has to try it.",
      [["Wait your turn", save]],
    );
  }
  // Walking around in there. The world outside keeps going.
  function walkDen(vx, vy, dt) {
    const d = Math.hypot(vx, vy),
      s = CFG.speed.boy * strength() * dt,
      hole = down.f < S.den.floors.length - 1;
    down.x = Math.max(14, Math.min(ROOM.w - 14, down.x + (vx / d) * s));
    down.y = Math.max(44, Math.min(ROOM.h - 8, down.y + (vy / d) * s));
    // The fire, and the hole in the floor
    for (const o of [floor().fire && { ...ROOM.fire, r: 13 }, hole && { ...ROOM.down, r: 13 }]) {
      const far = o && Math.hypot(down.x - o.x, down.y - o.y);
      if (!o || far >= o.r || !far) continue;
      down.x = o.x + ((down.x - o.x) / far) * o.r;
      down.y = Math.max(44, o.y + ((down.y - o.y) / far) * o.r);
    }
    if (Math.abs(vx) > 0.01) boy().f = Math.sign(vx);
    faceY = Math.abs(vx) >= Math.abs(vy) * 0.9 ? "s" : vy < 0 ? "u" : "d";
  }
  // What the action button does in there
  function denOption() {
    if (working) return { l: "Take a break", f: () => (working = false) };
    if (wreck) return { l: "Stop", f: () => (wreck = null) };
    const { fire } = floor();
    if (siteHere()) return siteOption();
    if (down.f < S.den.floors.length - 1 && near(ROOM.down, 24))
      return { l: "Climb down", f: () => climb(1) };
    if (down.f && near(ROOM.up, 22)) return { l: "Climb up", f: () => climb(-1) };
    if (!down.f && near(ROOM.door, 16)) return { l: "Go outside", f: leaveDen };
    if (fire && near(ROOM.fire, 24)) return { l: "Use the fire", f: () => useFire(fire) };
    const bed = { l: floor().bunk ? "Sleep in your bed" : "Sleep", f: () => sleepTalk(DOOR) };
    if (near(ROOM.bunk, 22) && floor().bunk) return bed;
    const all = denSpots(),
      has = roomies().find((b) => taleOf(b) && near(ROOM.spots[all[b.id].s], 20));
    if (has) return { l: talkTo(has), f: taleOf(has).f };
    const w = roomies().find((b) => !b.human && mayTouch(b) && near(ROOM.spots[all[b.id].s], 17));
    if (w) return { l: "Pet " + low(w.name), f: () => pet(w) };
    return boy().mv ? null : bed;
  }
  const sitePlace = (at) => (typeof at.s === "number" ? ROOM.spots[at.s] : ROOM[at.s]);
  // The idea. He slept somewhere else for one night, and somebody noticed.
  function clawTalk(who) {
    talk(
      who.name,
      inWords(
        "{He}'s been up all night. There are scratches all the way down the door of your hut, and they start about as high as {he} can reach.",
        who,
      ),
      [
        [
          inWords("Show {him} your hut", who),
          () =>
            talk(
              who.name,
              inWords(
                "{He} walks right past you and sniffs the whole thing. Then {he} lies down on your feet.\n\nThe rest of the pack is standing outside, looking in. There isn't any room for them.",
                who,
              ),
              [
                [
                  "Think about it",
                  () => {
                    S.denKnown = true;
                    S.denAsk = false;
                    note("You had an idea: a den, for you and the wolves.");
                    talk(
                      "You had an idea",
                      "They need a hut. You need a pile.\n\nWhat if it was the same thing, and big enough for everybody?\n\nGo outside and press C to start the den. It goes right where the pile is.",
                      [["Keep going", save]],
                    );
                  },
                ],
              ],
            ),
        ],
      ],
    );
  }
  // The first night somebody doesn't fit
  function outsideTalk(w) {
    talk(
      "No room",
      `${w.name} slept outside last night. All the spots in the den are taken.\n\nIt's lying right in front of the door, so everybody has to step over it.`,
      [
        [
          "Look at the floor",
          () => {
            S.floorKnown = true;
            S.floorAsk = null;
            note("You had an idea: another floor for the den.");
            talk(
              "You had an idea",
              "It's only dirt under there. You could dig.\n\nAnother floor has room for nine more wolves, a fire and a bed. Go into the den and press C.",
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }

  const home = () =>
    S.beings.forEach((b, i) => {
      const at = !i
        ? slot(0)
        : stranded(b)
          ? shore(b)
          : S.den && !wildHome(b) && !scared(b, i)
            ? DOOR
            : safe(b, slot(i));
      Object.assign(b, { x: at.x, y: at.y, mv: false, lie: i > 0, flee: false });
    });
  const low = (t) => t[0].toLowerCase() + t.slice(1);
  // Messages show for a few seconds, then stay in the log. note() also puts them in the morning report.
  const toast = (m) => {
    toasts.push({ id: ++toastId, m, until: clock + 6 });
    if (toasts.length > 4) toasts.shift();
    S.history.push([S.day, m]);
    if (S.history.length > 120) S.history.shift();
  };
  const note = (m) => {
    toast(m);
    S.news.push(m);
  };
  // Everything you or the village gets goes through here, so the morning report can add it up
  const gain = (k, n) => {
    S[k] += n;
    S.got[k] = (S.got[k] || 0) + n;
    if (k === "copper" && n > 0) sfx("coin");
  };
  // What the forest has, counting what he's carrying
  const total = (k) =>
    k === "pack" ? packMeat() : (S[k] || 0) + pocket(k) + S.piles.reduce((a, q) => a + (q.has[k] || 0), 0);
  const snapshot = () => ({
    ...Object.fromEntries(Object.keys(THINGS).map((k) => [k, total(k)])),
    skills: [...S.beings, ...S.people, ...S.kin].map((b) => ({ ...b, x: 0 })),
  });
  // Skills are rounded down, so 1.0 always means 1
  const fmt = (n) => (Math.floor(n * 10 + 1e-6) / 10).toFixed(1);
  // The wolf half's meal. Cooked meat is the human half's, so one meal never pulls him both ways
  const ateMeal = () => (S.eaten.meat || 0) > 0 || S.eaten.berries >= CFG.berryMeal,
    ateAny = () => Object.keys(S.eaten).length > 0;
  const pop = (x, y, t, c = "#fff", big = false) => {
    // The same thing again in the same place, like one carrot after another, only shows up once
    const again = t[0] === "+" && floats.find((f) => f.t === t && Math.hypot(f.x - x, f.y - y) < 44);
    if (again) return void (again.a = 1.4);
    // They go on top of each other, never through each other
    for (let i = 0; i < 6 && floats.some((f) => Math.abs(f.x - x) < 34 && Math.abs(f.y - y) < 10); i++)
      y -= 10;
    floats.push({ x, y, t, c, big, a: big ? 2.6 : 1.4 });
    // Somebody just got better at something
    if (big && /\d|now!/.test(t)) sfxAt("up", { x, y }, { wait: 0.4 });
  };
  const resting = () => lying || sitting || rocking;
  // Light, getting dark, or dark. The boy has no clock, only the sky.
  const sky = () => (S.t < CFG.evening ? "light" : S.t < CFG.nightfall ? "dusk" : "dark");
  const blocks = () => [
    ...[...ownFires(), ...S.sites]
      .filter((f) => f && !["bed", "den", "floor"].includes(f.k) && !f.at)
      .map((f) =>
        f.k === "stock"
          ? { x: f.x, y: f.y - 4, r: 11 }
          : f.k === "hut" || f.k === "stall" || f.k === "shed"
            ? { x: f.x, y: f.y - 8, r: 13 }
            : { x: f.x, y: f.y, r: 5 },
      ),
    ...S.huts.map((h) => ({ x: h.x, y: h.y - 9, r: 15 })),
    ...[S.stall, S.stand].filter(Boolean).map((q) => ({ x: q.x, y: q.y - 3, r: 10, shop: true })),
    ...S.people
      .filter((p) => p.tent !== null)
      .map((p) => ({ x: tents[p.tent].x, y: tents[p.tent].y - 5, r: 9 })),
    ...S.lamps.map((l) => ({ x: l.x, y: l.y, r: 1 })),
    ...S.planted.filter((q) => !q.gone).map((q) => ({ x: q.x, y: q.y, r: 5 })),
    ...S.stores.map((q) => ({ x: q.x, y: q.y - (q.shed ? 6 : 4), r: q.shed ? 13 : 11 })),
    ...S.benches.map((q) => ({ x: q.x, y: q.y - 3, r: 9 })),
    ...S.looms.map((q) => ({ x: q.x, y: q.y - 5, r: 12 })),
    ...S.posts.map((q) => ({ x: q.x, y: q.y - 2, r: 5 })),
    ...S.grounds.map((q) => ({ x: q.x, y: q.y - 4, r: 13 })),
    ...ownChairs().map((q) => ({ x: q.x, y: q.y - 3, r: 6 })),
    ...S.bells.map((q) => ({ x: q.x, y: q.y - 2, r: 7 })),
    ...S.mails.map((q) => ({ x: q.x, y: q.y - 2, r: 5 })),
    ...(S.den ? [-30, -10, 10, 30].map((x) => ({ x: DEN.x + x, y: DEN.y - 6, r: 14 })) : []),
    ...Object.values(S.signs)
      .filter(Boolean)
      .map((q) => ({ x: q.x, y: q.y - 2, r: 5 })),
  ];
  const sum = (o, keys = Object.keys(o)) => keys.reduce((a, k) => a + o[k], 0);
  // A night in the den adds a few more things
  const wolfHalf = () =>
      sum(S.mine, Object.keys(CFG.wolfHalf)) +
      ["den", "wildroom", "pelt", "necklace"].reduce((a, k) => a + (S.mine[k] || 0), 0),
    humanHalf = () =>
      sum(S.mine, Object.keys(CFG.humanHalf)) +
      ["room", "hearth", "bunk", "town", "bell", "tameroom", "shirt", "beads", "collar"].reduce(
        (a, k) => a + (S.mine[k] || 0),
        0,
      ),
    forestTotal = () => (S.goalsTold ? wolfHalf() : 0) + comfortOf("forest");

  // ---------- Talking ----------
  // talk(title, text, [[button label, what it does], ...], options) pauses the game until a button is pressed.
  // options.line: phrases being said. options.who: whose they are, so the boy can ask about one.
  // options.again: reopens this conversation afterwards. options.learned: a phrase to show off.
  // ---------- Sound ----------
  // Nothing plays while he sleeps, or he'd hear the whole night at once
  const sfx = (name, more) => !fading && !doze && playSound(name, more),
    // Quieter from far away
    sfxAt = (name, at, more) => sfx(name, { gain: Math.max(0, 1 - dist(at, boy()) / 230), ...more }),
    voiceOf = (b) =>
      b.dog
        ? "dog"
        : b.id === "pup" && soundOf(b) === "wild"
          ? "yip"
          : (b.human ? "person" : "wolf") + soundOf(b);
  function talkSound(h, o) {
    const from =
      o.from || (o.who && person(o.who)) || [...wolves(), ...S.kin, ...S.people].find((b) => b.name === h);
    if (/^You (learned|taught|changed)|^They did it/.test(h)) sfx("learn");
    else if (from) sfx(voiceOf(from), { high: !!from.she || from.id === "pup", wait: 0.25 });
    else sfx("open");
  }
  const raining = () => {
    const F = S.flood;
    return !!F && (F.up ? S.day < F.until - 1 || sky() === "light" : floodIn() === 1);
  };
  // Every frame: footsteps, whatever he's working on, and what's around him
  const beats = {};
  function runSound() {
    const me = boy(),
      every = (k, sec) => {
        if (clock - (beats[k] ?? -9) < sec && clock >= (beats[k] ?? 0)) return false;
        beats[k] = clock;
        return true;
      },
      inside1 = down || hutIn || shop,
      busy = talking || menu || fading || placing;
    if (!busy) {
      if (me.mv && every("step", 0.27))
        sfx(
          inside1 || (Math.abs(me.y - BR) < 11 && Math.abs(me.x - riverX(me.y) - RW / 2) < RW / 2 + 8)
            ? "plank"
            : "step",
        );
      for (const [is, k, sec] of [
        [chop, "chop", 0.42],
        [usingA("bench"), "saw", 0.5],
        [usingA("fire"), "sizzle", 0.55],
        [working || wreck, "knock", 0.36],
        [sewing && !usingA("bench") && !usingA("fire"), "sew", 0.3],
        [grab, "rustle", 0.26],
        [fishing?.phase === "reel" && holding, "reel", 0.09],
        [carving, "cut", 0.3],
      ])
        if (is && every(k, sec)) sfx(k, { red: fishing?.red });
    }
    const near = (d, far) => Math.max(0, 1 - d / far) ** 2,
      walls = inside1 ? 0.25 : 1,
      wet1 = flooded(),
      fires = [...(S.townFire || S.seenMeat ? [FIRE] : []), ...ownFires()],
      fire = inside1 ? 0 : near(fires.length ? Math.min(...fires.map((f) => dist(f, me))) : 999, 100),
      river = near(Math.abs(me.x - riverX(me.y) - RW / 2), wet1 ? 420 : 240) * walls,
      quiet = fading ? 0.2 : 1;
    if (every("place", 0.2))
      setPlace({
        river: river * (wet1 ? 0.16 : 0.07) * quiet,
        deep: river * (wet1 ? 0.5 : 0.06) * quiet,
        fire: fire * 0.09 * quiet,
        rain: (raining() ? 0.022 : 0) * walls * quiet,
        wind: (inForest(me) ? 0.05 : 0.03) * walls * quiet,
      });
    if (fire > 0.05 && every("crackle", beats.pop || 1)) {
      beats.pop = rnd(0.5, 2.6);
      sfx("crackle", { gain: fire });
    }
    if (inside1 || raining()) return;
    if (sky() === "light" && every("bird", beats.wait || 5)) {
      beats.wait = rnd(3, inForest(me) ? 9 : 16);
      sfx("bird");
    }
    if (sky() === "dark" && every("cricket", beats.hush || 1)) {
      beats.hush = rnd(0.7, 1.8);
      sfx("cricket");
    }
  }
  function talk(h, p, c, o = {}) {
    talking = { h, p, c, ...o };
    talkSound(h, o);
    keys = {};
    stick = null;
    menu = null;
    openedAt = performance.now();
    emit();
  }
  // One phrase a day from each person, no exceptions
  const canAsk = () => !!talking?.who && S.village && S.asked[talking.who] !== S.day;
  // You can only answer somebody once you understand enough of it: 2 out of 3 words
  const got = (line) => understands(line, S),
    // How they'd act it out if she was the one saying it
    asHer = (text) =>
      text.replace(
        /\b(he|his|him|himself)\b/gi,
        (w) => ({ he: "she", He: "She", his: "her", His: "Her", him: "her", himself: "herself" })[w] || w,
      ),
    // What it says under somebody's words
    howMuch = () => {
      const { line, who, gate, chat } = talking;
      if (!who || !line?.length) return null;
      const [n, all] = grasp(line, S),
        need = Math.ceil((all * 2) / 3),
        some = n ? `You understand ${n} of ${all} words` : "You don't understand any of it yet";
      if (n === all) return null;
      if (!gate && !chat) return `${some}.`;
      if (got(line)) return `${some}, and that's enough to answer.`;
      return `${some}. You can answer once you understand ${all > 1 ? need : "it"}.`;
    };
  const bye = (line) => [got(line) ? "Nod" : "Shrug", null];
  // Ask about one phrase: he says it again, acts it out, and you keep it
  function askAbout(id) {
    if (!canAsk() || !talking.line.includes(id) || knows(id, S)) return;
    const { who, again, h } = talking,
      p = PHRASES[id],
      first = !S.phrases.length;
    S.asked[who] = S.day;
    S.phrases.push(id);
    S.words = [...new Set([...S.words, ...wordsIn(id)])];
    S.lang = Math.min(100, S.lang + 100 / Object.keys(PHRASES).length);
    const back = () =>
      first
        ? talk(
            "You learned what language is",
            "They aren't just noises. They mean something, and they mean the same thing every time.",
            [["Listen again", again]],
          )
        : again();
    const she = person(who)?.she;
    talk(
      h,
      `You say it back to ${she ? "her. She" : "him. He"} says it again, slower.\n\n${she ? asHer(p.show) : p.show}`,
      [["Oh.", back]],
      {
        learned: { la: p.la, en: p.en },
      },
    );
  }
  // n is where the slider is, if there was one
  function choose(i, n) {
    const c = talking && talking.c[i],
      s = talking?.slider;
    if (!c) return;
    talking = null;
    sfx("click");
    if (c[1]) c[1](s ? Math.max(1, Math.min(s.max, Math.round(n || s.start))) : undefined);
    talesAt = NaN; // somebody else might have something for him now
    emit();
  }
  function wake() {
    home();
    fillSticks();
    talk(
      "Morning",
      "You wake up at the bottom of a pile of wolves. Somebody's tail is in your mouth.\n\nIt doesn't taste like breakfast.",
      [["Go and find some berries", () => (S.stage = "berries")]],
    );
  }
  // The full moon he was found under comes around again
  function birthday() {
    talk(
      "The old wolf",
      `"Full moon tonight, small one. It was full the night we found you, too."\n\n"That was many seasons ago, and we've decided it's time for you to learn more of our ways."`,
      [["Follow the old wolf", lead]],
    );
  }
  function lead() {
    S.stage = "lead";
    trails = [
      {
        k: "deer",
        i: 0,
        script: true,
        marks: [
          { x: DEN.x + 92, y: DEN.y - 28 },
          { x: DEN.x + 142, y: DEN.y - 62 },
          { x: DEN.x + 196, y: DEN.y - 46 },
        ],
      },
    ];
  }
  // There's an empty chair next to the old man
  function comfortTalk() {
    rock();
    talk(
      "The empty chair",
      "It tips back, and you grab on with both hands.\n\nThen it tips forward again, all by itself.",
      [
        [
          "Let it rock",
          () => {
            S.comfort = true;
            S.phrases = [...new Set([...S.phrases, "comfort"])];
            S.words = [...new Set([...S.words, "solacium"])];
            S.mine = { ...S.mine, ...CFG.wolfHalf, cooked: 0, fire: 0, chair: 0 };
            talk(
              "You learned comfort",
              "Neither of you says anything until the shadows move.\n\nThe chair is yours now. The wolves have never had anything like this.",
              [["Stay a little longer", save]],
            );
          },
        ],
      ],
    );
  }
  function rock(seat = CHAIR) {
    rocking = seat;
    sitting = working = false;
    Object.assign(boy(), { x: seat.x, y: seat.y + 9, mv: false, f: 1 });
    if (S.rocked === S.day) return;
    S.rocked = S.day;
    if (S.goalsTold) pop(seat.x, seat.y - 34, `−${CFG.humanHalf.chair} wildness tonight`, "#ffcf8a");
  }
  function askOld() {
    talk(
      "The old wolf",
      `You ask him why he wasn't in the lead.\n\n"I can see everybody. It's others' turn to take the lead."\n\nHe looks at the pup. Then he looks at you.`,
      [
        [
          "Take the pup with you",
          () => {
            const me = boy();
            me.teach = 1;
            S.open = true;
            S.stage = "play";
            by("old").job = by("mid").job = "hunt";
            by("pup").job = "follow";
            for (let i = 0; i < trailMax(); i++) addTrail();
            S.start = snapshot();
            S.news.push("You learned to teach.");
            pop(me.x, me.y - 46, "teach 1.0!", "#ffe27a", true);
            talk(
              "You learned to teach",
              "Whoever follows you learns what you do.\n\nThe better you get at teaching, the faster everybody learns.",
              [["Look at the pup", save]],
            );
          },
        ],
      ],
    );
  }
  // What you can do with someone who's right next to you
  // Whoever is following him doesn't have to be as close, so he can reach all of them without walking around
  const beside = (b) =>
    dist(seated(b) ? MAN : seenAt(b), boy()) < (withHim(b) ? CFG.reachCrew : b.human ? 36 : 40);
  function gestures(b) {
    const bag = [];
    if (b.human && !retired(b) && !merchant(b) && S.coinPay && !S.kin.includes(b))
      bag.push([
        "coin",
        S.payCoin ? "Pay everybody in cooked meat" : "Pay everybody in copper",
        () => {
          S.payCoin = !S.payCoin;
          toast(`Extra jobs in the village cost ${price(b)} a day now.`);
          closeMenu();
        },
      ]);
    if (!beside(b)) return [];
    if (S.kin.includes(b))
      return [
        ["talk", "Talk", first(b, () => (b.human ? wildTalk(b) : wolfTalk(b)))],
        ...(b.human ? [] : [["pet", "Pet", () => pop(b.x, b.y - 20, "♥", "#ff9db0")]]),
        ...bag,
        ...(mayAsk(b)
          ? [
              [
                "back",
                b.human ? "Talk about going home" : "Talk about going back to the pack",
                () => backTalk(b),
              ],
            ]
          : []),
      ];
    for (const [l, f] of b.human && S.people.includes(b) ? moveIn(b) : [])
      bag.push(["hut", l, () => (f(), closeMenu())]);
    if (woodsy(b) && mayAsk(b)) bag.push(["home", `Ask ${him(b)} to come home`, () => askHome(b)]);
    if (towny(b) && !isKin(b) && mayAsk(b)) bag.push(["home", "Tell it to come home", () => askHome(b)]);
    if (b.out) return taleOf(b) ? [["talk", "Talk", taleOf(b).f], ...bag] : bag;
    if (b.human) {
      const say = {
        cook: cookTalk,
        hunter: hunterTalk,
        man: manTalk,
        trader: S.tradeKnown ? null : traderTalk,
        farmer: farmerTalk,
        hauler: haulerTalk,
      }[b.id];
      return [["talk", "Talk", hear(b, say || (() => neighbourTalk(b)))], ...bag];
    }
    return [
      ...(S.stage === "play" || taleOf(b) ? [["talk", "Talk", first(b, () => wolfTalk(b))]] : []),
      ...(mayTouch(b) ? [["pet", "Pet", () => pet(b)]] : []),
      ...(mayTouch(b) && S.wildWolf ? [["growl", "Growl", () => growlAt(b)]] : []),
      ...(pocket("treat") && !b.treated
        ? [["treat", `Give a treat (${pocket("treat")})`, () => treat(b)]]
        : []),
      ...(towny(b) ? bag : []),
    ];
  }
  // ---------- What everybody has on ----------
  // One slot for each kind of thing. A slot only shows up once he knows there's something to put in it.
  const GEAR = {
    ...NECK,
    pelt: "Fur clothes",
    shirt: "Human clothes",
    vest: "Little wolf clothes",
    fang: "Bone collar",
    bags: "Little bag",
    clothbag: "Cloth bag",
    toolbag: "Tool backpack",
    ...Object.fromEntries(Object.entries(TOOLS).map(([k, q]) => [k, q.name])),
  };
  function gearOf(b) {
    if (retired(b)) return [];
    const home = !S.kin.includes(b),
      slot = (id, use, on, kinds, put, off, known) =>
        known || on || kinds.some((k) => pocket(k)) ? [{ id, use, on: on || null, kinds, put, off }] : [],
      worn = b.pelt ? "pelt" : b.shirt ? "shirt" : null;
    return [
      ...(!home
        ? []
        : b.human
          ? [
              ...slot(
                "body",
                "Clothes",
                worn,
                ["pelt", "shirt"],
                (k) => dressUp(b, k, true),
                () => dressUp(b, worn, false),
                S.peltKnown || S.clothKnown,
              ),
              ...slot(
                "neck",
                "Neck",
                b.neck,
                ["necklace", "beads"],
                (k) => hang(b, k),
                () => hang(b, null),
                S.tooth,
              ),
            ]
          : [
              ...slot(
                "body",
                "Clothes",
                b.vest && "vest",
                ["vest"],
                () => dressWolfUp(b, true),
                () => dressWolfUp(b, false),
                S.vestKnown,
              ),
              ...slot(
                "neck",
                "Neck",
                b.collar ? "collar" : b.fang && "fang",
                ["collar", "fang"],
                (k) => collar(b, k),
                () => collar(b, null),
                S.collarSeen,
              ),
            ]),
      ...(b.human && merchant(b)
        ? []
        : slot(
            "bag",
            "Bag",
            bagKind(b),
            b.human ? ["bags", "clothbag"] : ["bags", "clothbag", "toolbag"],
            (k) => packUp(b, k),
            () => packUp(b, null),
            S.bag,
          )),
      ...((b.human && !merchant(b)) || b.bag === "toolbag"
        ? slot(
            "tool",
            "Tool",
            b.tool,
            Object.keys(TOOLS),
            (k) => handTool(b, k),
            () => handTool(b, null),
            S.toolsKnown,
          )
        : []),
    ];
  }
  // What clicking on something in a slot does: "neck:beads" puts it on, and "neck:off" takes it off
  function gearDo(b, id) {
    const [at, k] = id.split(":"),
      q = k && beside(b) && gearOf(b).find((o) => o.id === at);
    if (!q) return null;
    if (k === "off") return q.on ? q.off : null;
    return q.kinds.includes(k) && pocket(k) && q.on !== k ? () => q.put(k) : null;
  }
  // The same slot for the page: what's in it, and what he's carrying that would fit
  const NOTHING = {
    body: "any clothes that fit",
    neck: "anything to wear around a neck",
    bag: "a spare bag",
    tool: "any tools",
  };
  // One of his own tool slots, for the You page
  const myTool = (use, kind, has) => {
    const on = has ? S.tools[kind] : null;
    return [
      use,
      on || "flint" + kind,
      on ? GEAR[on] : "",
      ...(has && S.toolsKnown
        ? [
            {
              ...slotView(boy(), { id: kind, use, on, kinds: ["flint" + kind, "bone" + kind] }, (k) =>
                k === "off" ? `off:${kind}` : k,
              ),
              ...(["axe", "pole"].includes(kind) ? { off: null } : {}),
              ...(on ? {} : { none: `You aren't carrying a ${TOOLKINDS[kind].name}.` }),
            },
          ]
        : []),
    ];
  };
  const slotView = (b, { id, use, on, kinds }, name = (k) => `${id}:${k}`) => {
    const kind = b.id === "boy" ? "boy" : b.human ? "person" : "wolf",
      worth = (k) =>
        kind === "boy" ? CFG.wear[id] : (kind === "person" ? CFG.villageComfort : CFG.wolfComfort)[k];
    return {
      id,
      use,
      on,
      name: on ? (on === "toolbag" && PACKS[TOOLS[b.tool]?.kind]) || GEAR[on] : "",
      off: on ? name("off") : null,
      picks: kinds
        .filter((k) => pocket(k) && k !== on)
        .map((k) => [
          name(k),
          k,
          GEAR[k],
          pocket(k),
          BAGS[k] || TOOLS[k] || !goalsOn() ? 0 : CFG.ways[kind][k] * worth(k),
          k === "toolbag"
            ? `${BAGS[k]} more slots, and it holds a tool`
            : BAGS[k]
              ? `${BAGS[k]} more slots`
              : TOOLS[k]
                ? kind === "boy"
                  ? HIS_TOOLS[TOOLS[k].kind][TOOLS[k].tier - 1]
                  : `${TOOLS[k].job}: ${low(TOOLS[k].does)}`
                : "",
        ]),
      none: `You aren't carrying ${NOTHING[id] || "a better one"}.`,
    };
  };
  function openWho(b) {
    if (!b) return;
    whoId = b.id;
    hover = null;
    cv.style.cursor = "";
    openMenu("who");
  }
  const who = () => by(whoId) || person(whoId);
  function gesture(id) {
    const f = menu === "who" && (gestures(who()).find((x) => x[0] === id)?.[2] || gearDo(who(), id));
    if (!f) return;
    if (id === "talk" || id === "back") menu = null;
    f();
    emit();
  }
  // One box for each slot: [what, its name, how many]
  const boxes = (o, max) => {
    const all = Object.entries(o).flatMap(([k, n]) =>
      CFG.huge[k]
        ? Array.from({ length: n * CFG.huge[k] }, (_, i) => [k, THINGS[k], i % CFG.huge[k] ? 0 : 1])
        : Array.from({ length: Math.ceil(n / stackOf(k)) }, (_, i) => [
            k,
            THINGS[k],
            Math.min(stackOf(k), n - i * stackOf(k)),
          ]),
    );
    return Array.from({ length: Math.max(max, all.length) }, (_, i) => all[i] || null);
  };
  // Wolves share what's in their mouths. People only let him into their pockets while they still understand him.
  const hasPockets = (b) => !b.mate && !(b.human && (retired(b) || merchant(b) || !S.tamed)),
    canSwap = (b) => hasPockets(b) && (!b.human || (!cantHear(b) && (boy().wild < CFG.feral || wildEnd(b))));
  // ---------- Slots next to each other ----------
  // Wherever his slots are next to something else's, things go back and forth the same way: storage, every station, and the
  // wolves and people who let him. This is what's on the other side:
  // has: what's in there. goes(k): does that belong there? no(k): what it says if it doesn't. most(k): how many more fit.
  // full(has): would that be too much? move(k, n): put n in, or take them out if it's less than 0.
  function across() {
    const side = here();
    if (menu === "store") {
      const q = openPlace(side);
      return (
        q && {
          id: q.id,
          has: q.has,
          boxes: boxes(q.has, q.size),
          goes: (k) => !!q.keep[groupOf(k)],
          no: (k) => `${q.name} isn't for ${low(THINGS[k])}. You can change that below.`,
          most: (k) => spaceFor(q, k),
          full: (o) => usedBy(o) > Math.max(q.size, usedBy(q.has)),
          move: (k, n) => nowHas(q, side, k, pocket(k) - n),
        }
      );
    }
    if (menu === "station" && station) {
      const q = station,
        makes = known().filter((k) => MADE_AT[k] === stationKind(q)),
        needs = (m) => Math.max(0, ...makes.map((k) => (RECIPES[k].needs[m] || 0) * unitsOf(k)));
      return {
        id: "station",
        has: stocked(q),
        boxes: boxes(stocked(q), 3),
        goes: (k) => needs(k) > 0,
        no: (k) => `Nothing here takes ${low(THINGS[k])}.`,
        most: (k) => Math.max(CFG.stove, needs(k)) - inIt(q, k),
        full: () => false,
        move: (k, n) => {
          if (n > 0) return (unpocket(k, n), addTo(q, "has", k, n));
          n = pocketIn(k, -n);
          const done = Math.min(n, doneIn(q, k));
          if (done) lessOf(q.out, k, done);
          if (n > done) lessOf(q.has, k, n - done);
        },
      };
    }
    const w = menu === "who" && who();
    if (!w || !canSwap(w) || !beside(w)) return null;
    const mouth = !w.human && !w.bag;
    return {
      id: w.id,
      has: onlySome(onThem(w)),
      boxes: boxes(onThem(w), slotsOf(w)),
      goes: (k) => !!PART[k] && (k === "meat" || !mouth),
      no: (k) =>
        mouth && PART[k]
          ? "It only carries raw meat, unless it has a bag."
          : `${w.human ? He(w) : "It"} only carries raw meat, furs and bones.`,
      most: (k) => (k === "meat" ? spare(w) : bagRoom(w, k)),
      // Logs are for whoever is dragging them
      keeps: (k) => k === "log",
      full: (o) => usedBy(o) > Math.max(slotsOf(w), usedBy(onThem(w))),
      move: (k, n) => {
        if (n > 0) {
          unpocket(k, n);
          w[k] = (w[k] || 0) + n;
          return;
        }
        n = pocketIn(k, -n);
        // What it's hauling comes last
        const own = Math.min(n, w[k] || 0),
          load = n - own;
        if (own) w[k] -= own;
        if (!load) return;
        w.carry[k] -= load;
        if (!w.carry[k]) delete w.carry[k];
        if (!Object.keys(w.carry).length) w.carry = null;
        if (w.fresh?.[k]) w.fresh[k] = Math.min(w.fresh[k], w.carry?.[k] || 0);
      },
    };
  }
  // What the page needs to draw both sides, and to know what a click would do
  const tradeMenu = () => {
    const o = across();
    if (!o) return null;
    const kinds = [...new Set([...Object.keys(S.pocket), ...Object.keys(o.has)])].filter((k) =>
      KINDS.includes(k),
    );
    return {
      id: o.id,
      theirs: o.boxes,
      mine: boxes(S.pocket, slots()),
      // { how many he could give, how many he could take, what it says if it can't go there, and if it has to stay there }
      can: Object.fromEntries(
        kinds.map((k) => [
          k,
          {
            give: o.goes(k) ? Math.max(0, Math.min(pocket(k), o.most(k))) : 0,
            take: o.keeps?.(k) ? 0 : Math.min(o.has[k] || 0, fits(k)),
            no: o.goes(k) ? "" : o.no(k),
            stays: !!o.keeps?.(k),
          },
        ]),
      ),
      tip: makeRoom(),
    };
  };
  // One slot at a time: put is from his side to the other one
  function moveSlot(k, n, put) {
    const o = across();
    if (!o || !KINDS.includes(k)) return;
    n = put
      ? Math.min(n, pocket(k), o.goes(k) ? o.most(k) : 0)
      : Math.min(n, o.keeps?.(k) ? 0 : o.has[k] || 0, fits(k));
    if (!(n > 0)) return;
    o.move(k, put ? n : -n);
    if (!firstTaste()) emit();
  }
  // Trade stacks when there's no room to move them: what he gives, and what he gets, as [what, how many].
  // Nothing moves unless all of it fits. Returns what's wrong: "no" if what he's giving doesn't go there, and "give" or
  // "get" if he has to give or get another stack first, like for a log that takes two slots.
  function swapStacks(give, get) {
    const o = across();
    if (!o) return "gone";
    const mine = { ...S.pocket },
      theirs = { ...o.has },
      pass = (from, to, all) =>
        all.every(([k, n]) => {
          if (!KINDS.includes(k) || !(n > 0) || !(from[k] >= n)) return false;
          if (!(from[k] -= n)) delete from[k];
          to[k] = (to[k] || 0) + n;
          return true;
        });
    if (!pass(mine, theirs, give) || !pass(theirs, mine, get)) return "gone";
    if (get.some(([k]) => o.keeps?.(k))) return "gone";
    if (give.some(([k]) => !o.goes(k))) return "no";
    if (usedBy(mine) > Math.max(slots(), filled())) return "give";
    if (o.full(theirs)) return "get";
    // What he gives goes first, so there's room for the rest
    const change = KINDS.map((k) => [k, pocket(k) - (mine[k] || 0)]).filter(([, n]) => n);
    for (const [k, n] of change.sort((a, b) => b[1] - a[1])) o.move(k, n);
    if (!firstTaste()) emit();
    return "";
  }
  function whoMenu() {
    const b = who(),
      wolfish = !!b.human === isKin(b),
      lost = cantHear(b) && deaf(),
      noisy = cantHear(b) && feral(),
      near = beside(b);
    return {
      kind: "who",
      who: { ...card(b), name: nameOf(b) },
      text: lost
        ? "Grrf. Rrrrf. Awoo? You used to know what that meant."
        : noisy
          ? "It's all noise. You used to know what that meant."
          : "",
      acts: gestures(b).map(([id, label]) => [id, label]),
      near,
      gear: gearOf(b).map((q) => slotView(b, q)),
      // What a wolf is carrying, and what he could give it
      swap: !hasPockets(b)
        ? null
        : {
            near: near && canSwap(b),
            who: b.human ? He(b) : "It",
            trade: tradeMenu(),
            note:
              near && !canSwap(b)
                ? deaf()
                  ? `${He(b)} doesn't understand what you want.`
                  : `You're too wild for ${him(b)} to let you do that. It has to be less than ${CFG.feral}.`
                : "",
            theirs: boxes(onThem(b), slotsOf(b)),
          },
      hint: near
        ? ""
        : b.human || b.mate
          ? `Get closer to talk${canSwap(b) ? `, or to trade what's in your pockets` : ""}.`
          : `Get closer to ${S.home ? "pet it or " : ""}take what it's carrying.`,
    };
  }
  // What the boy calls people before he knows them
  const nameOf = (b) =>
    (b.id === "hunter" && S.four < 3 && !S.helping && "The one with the berries") ||
    (b.id === "cook" && !S.seenMeat && "The one by the fire") ||
    (b.id === "hauler" && !S.tasted && "The one with his arms out") ||
    (b.id === "man" && !S.tasted && "The man in the rocking chair") ||
    b.name;
  // What something from the village does for a wolf
  const tonight = (n) => `+${n} comfort${S.wildWolf ? `, −${n} wildness` : ""} tonight`;
  function treat(b) {
    unpocket("treat", 1);
    b.treated = true;
    pop(b.x, b.y - 18, tonight(CFG.wolfComfort.treat), "#ffcf8a");
  }
  // k is which collar to put on, or null to take it off. The old one comes off first.
  function collar(b, k) {
    const was = b.collar ? "collar" : b.fang ? "fang" : null;
    if (k) unpocket(k, 1);
    if (was && !pocketIn(was, 1)) {
      if (k) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    b.collar = k === "collar";
    b.fang = k === "fang";
    pop(b.x, b.y - 18, { collar: "so shiny", fang: "GRRR" }[k] || "brr", "#ffe27a");
  }
  // k is which bag to put on, or null to take it off. A tool comes out of a backpack before the backpack does.
  function packUp(b, k) {
    const was = bagKind(b),
      loose = !b.human && was === "toolbag" ? b.tool : null;
    if (k) unpocket(k, 1);
    const back = [was, loose].filter(Boolean),
      put = back.filter((q) => pocketIn(q, 1));
    if (put.length < back.length) {
      for (const q of put) unpocket(q, 1);
      if (k) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    if (loose) b.tool = null;
    b.bag = k === "bags" ? true : k || false;
    const over = !b.bag || usedBy(onThem(b)) > slotsOf(b);
    if (b.human) {
      // Whatever doesn't fit goes into storage
      if (over) for (const q of Object.keys(PART)) if (b[q]) b[q] -= shelve(mySide(b), q, b[q]);
      if (k && !was) return thankBag(b);
      return void pop(b.x, b.y - 30, k ? "♥" : "brr", k ? "#ff9db0" : "#ffe27a");
    }
    // Without it, whatever doesn't fit falls out
    if (over && b.fur + b.bones > 0) {
      fell("rabbit", 0, b.x, b.y + 6, false, false, b.fur, b.bones);
      b.fur = b.bones = 0;
    }
    const extra = Math.max(0, b.meat - slotsOf(b) * CFG.stack);
    if (extra) {
      fell("rabbit", extra, b.x, b.y + 6, false, false);
      b.meat -= extra;
    }
    if (!k || S.wolfHaul) return;
    S.wolfHaul = true;
    talk(
      b.name,
      "You tie the little bag onto its back. It walks in a circle, trying to see it.\n\nThen it tries the other way.",
      [["Tell it that it looks great", save]],
    );
  }
  // A tool for somebody else, or null to take it back
  function handTool(b, k) {
    const was = b.tool;
    if (k) unpocket(k, 1);
    if (was && !pocketIn(was, 1)) {
      if (k) pocketIn(k, 1);
      return void (fullHands(), closeMenu());
    }
    b.tool = k;
    pop(b.x, b.y - (b.human ? 30 : 20), k ? "ooh" : "brr", "#ffe27a");
  }
  function thankBag(p) {
    const o = { line: ["thanks"] };
    if (p.id === "hunter")
      return talk(
        "The hunter",
        "He looks inside. He puts his whole arm in, all the way up to the shoulder.\n\nHe nods. Everything he catches in a day fits in there, so the hauler can stop following him around.",
        [["Nod back", save]],
        o,
      );
    if (p.id === "hauler")
      return talk(
        "The hauler",
        "He puts everything he's carrying into it. Then he looks at his empty hands, and he doesn't know what to do with them.",
        [["Shake one of them", save]],
        o,
      );
    pop(p.x, p.y - 30, "♥", "#ff9db0");
  }
  // Whoever has something for him stops when he walks up to them
  const hail = (p) => !resting() && dist(p, boy()) < 55 && !!taleOf(p),
    // The cook and the old man both want to show him something about the stockpile
    showsAt = (p) =>
      p.mate || sky() !== "light"
        ? null
        : p.id === "cook" && showing()
          ? { x: STORE.x - 13, y: STORE.y + 11 }
          : p.id === "man" && !p.with && !woodsy(p) && inVillage(boy()) && shedAsk()
            ? { x: STORE.x - 15, y: STORE.y + 12 }
            : null;
  // Somebody who could use the bag he's holding. They stop for that, wherever they are.
  const gift = (p) =>
    pocket("bags") > 0 &&
    !p.bag &&
    (p.id === "hunter" || p.id === "hauler") &&
    S.taught &&
    !resting() &&
    dist(p, boy()) < 60;
  // Two ideas that come from somebody else's hands: tools, once the old man is back at work, and bags, once he can weave
  const toolIdea = () =>
      S.manUp &&
      S.bag &&
      S.payKnown &&
      !S.toolsKnown &&
      knowsWood() &&
      S.spots.length &&
      boy().scav >= CFG.flintLevel,
    packIdea = () => S.bag && S.payKnown && !S.packKnown && S.clothKnown;
  function packTalk(p) {
    talk(
      p.name,
      inWords(
        "{He} has berries in the front of {his} shirt, and {he}'s holding it shut with both hands. {He} looks very proud of it.\n\nThen {he} waves at you.",
        p,
      ),
      [
        [
          `Help ${him(p)} pick them up`,
          () => {
            S.packKnown = true;
            talk(
              "You learned to sew bags",
              `If cloth can be a shirt, and a shirt can hold berries, then cloth can be a bag. You can make two new ones at a loom.\n\nA cloth bag has ${BAGS.clothbag} more slots, and anybody can wear it. That's ${BAGS.clothbag - BAGS.bags} more than a little bag.\n\nA tool backpack is for wolves. It has ${BAGS.toolbag} more slots, and it holds one tool. Put an axe in it, and it's a tree cutting backpack.`,
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }
  function toolTalk(p) {
    talk(
      p.name,
      inWords(
        "{He}'s looking at your thumb. You cut it on a piece of flint, and you were hoping nobody would notice.\n\n{He} points at the flint. Then {he} points at your axe. It's the same thing, with a handle.",
        p,
      ),
      [
        [
          "Look for a handle",
          () => {
            S.toolsKnown = true;
            talk(
              "You learned to make tools",
              `They take ${list(RECIPES.flintaxe.needs)}, at a crafting spot.${S.boneKnown ? " Then you can turn a flint one into a bone one, which is even better." : ""}\n\nYou use your own tools without thinking about it. Everybody in the village can hold one too. Click on somebody next to you, and then on their Tool slot. It only helps if it's the right one for their job.\n\nWolves don't have hands, so they need a special backpack${S.packKnown ? "" : ". You'd have to know how to weave for that"}.`,
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }
  // The pup's idea. It only takes the boy a minute to do something with it.
  function boneTalk(w) {
    const it = w.id === "pup" ? ["He", "his"] : ["It", "its"];
    S.boneKnown = true;
    pocketIn("bones", 1) || stash(here(), "bones", 1);
    talk(
      w.name,
      `There's something in ${it[1]} mouth. It's a bone from something you all ate last week, and it's been chewed right through the middle.\n\nYou pull on the other end.`,
      [
        [
          "Pull harder",
          () =>
            talk(
              w.name,
              `${it[0]} lets go, and you fall over. There's a hole all the way through it. You look at ${w.id === "pup" ? "him" : "it"} through the hole.\n\nThen you blow in it, just to see.\n\nEvery wolf in the forest looks up.`,
              [
                [
                  "Do it again",
                  () =>
                    talk(
                      "You learned to use bones",
                      `It only makes half a sound. With one more bone, you could make a real whistle at a crafting spot.\n\nThere are some in every animal, and now you get them when you harvest something. Whoever is following you when you do learns it too.`,
                      [["Keep this one", save]],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
  }
  function whistleTalk() {
    talk(
      "The bone whistle",
      "You blow into it as hard as you can.\n\nThe pup sits up so fast that he falls over.",
      [
        [
          "Blow it again",
          () =>
            talk(
              "You made a bone whistle",
              `Open any station and blow it there. The best ${CFG.whistle.most} who know how to do that work come running, and you pick who stays.\n\nAnybody who already has a station stays where they are. It doesn't change anybody's wildness.`,
              [["Hang it around your neck", save]],
            ),
        ],
      ],
    );
  }
  function spotTalk(q) {
    talk(
      "A place to make things",
      "You sit down in the middle of it. The ground is flat, and nobody is stepping on anything.\n\nYour hands already know what they want to do.",
      [
        [
          "Look at your hands",
          () =>
            talk(
              "You learned to craft",
              `Pick something to make. You can use what you're carrying, and anything in a stockpile on the same side of the river. The more you make, the better you get.\n\nWhoever follows you learns it too, and can work there without you. It goes faster if a hauler brings them what they need.`,
              [["Keep going", () => (save(), openStation(q))]],
            ),
        ],
      ],
    );
  }
  function bagTalk() {
    talk(
      "You invented the bag",
      `You fold one fur around the other two. Then you put your lunch in it.\n\nIt's ${CFG.bag} more slots for whoever wears one. ${hunter().name} and the hauler only have their hands, too.`,
      [["Put it on", save]],
    );
  }
  // Once he knows about comfort, the old wolf wants more of it
  const wantsBed = () => S.home && S.furKnown && !S.bedKnown && !cantHear(by("old")) && !by("old").dog;
  function bedTalk() {
    talk(
      "The old wolf",
      '"The ground used to be softer," he says.\n\nHe turns around three times and lies down. Then he gets up, and does it again.',
      [
        [
          "Look at a fur",
          () => {
            S.bedKnown = true;
            talk(
              "You learned to make a little bed",
              `It takes ${CFG.furs} furs, and it goes in the ${S.den ? "den" : "pile"}. It's +${CFG.wolfComfort.bed} comfort every night for the wolf who sleeps in it.\n\nPress C to pick a spot.`,
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }
  // The oldest wolf gets the first bed. After the pup, it goes by who has been in the pack the longest.
  const bedOf = (w) => S.beds[wolves().indexOf(w)];
  function claimed() {
    const w = wolves()[S.beds.length - 1];
    if (!w) return note("Nobody needs this bed yet. The next wolf who joins gets it.");
    if (S.bedSeen || S.den) return note(`${w.name} claimed the new bed.`);
    S.bedSeen = true;
    leaveWord("bed", w);
  }
  const bedScene = (w) =>
    talk(w.name, "It sniffs the bed. It turns around three times.\n\nThen it lies down right next to it.", [
      [
        "Give it a minute",
        () =>
          talk(
            "A bed of its own",
            `That's +${CFG.wolfComfort.bed} comfort every night this wolf sleeps in the pile.\n\nThe next bed goes to the next oldest. After that, it's whoever has been in the pack the longest.`,
            [["Keep going", save]],
          ),
      ],
    ]);
  // Then the next wolf wants one
  function jealousTalk(w) {
    S.jealous = true;
    talk(
      w.name,
      `It looks at the bed. It looks at you. It looks at the bed again.\n\n"I'm not jealous," it says.`,
      [["Go and find more furs", save]],
    );
  }
  function pet(b) {
    b.petted = true;
    b.f = boy().x < b.x ? -1 : 1;
    const at = seenAt(b);
    pop(at.x, at.y - 18, "♥", "#ff9db0");
    pop(at.x, at.y - 30, tonight(CFG.wolfComfort.pet), "#ff9db0");
  }

  // The opposite. It's one or the other, once a day, and it works on a wolf who doesn't understand him anymore
  const mayTouch = (b) => S.home && !b.petted && !b.growled;
  function growlAt(b) {
    b.growled = true;
    b.f = boy().x < b.x ? -1 : 1;
    const at = seenAt(b),
      n = CFG.wolfComfort.growl;
    pop(boy().x, boy().y - 30, "grrr", "#ffe27a");
    pop(at.x, at.y - 18, { tame: "?!", middle: "grr?" }[soundOf(b)] || "GRRR", "#8fd07a");
    pop(at.x, at.y - 30, `+${n} comfort, +${n} wildness tonight`, "#8fd07a");
    sfx(voiceOf(b), { wait: 0.35 });
  }

  // ---------- Eating ----------
  const FOOD = { berries: "Berries", carrot: "Carrots", meat: "Raw meat", cooked: "Cooked meat" };
  const some = (k, n) => `${n} ${n === 1 && k !== "meat" && k !== "cooked" ? ONE[k] : low(FOOD[k])}`;
  // Click on something he's carrying: use it, drop it or destroy it
  function openSlot(k, i = 0) {
    if (talking || (menu && menu !== "slot") || placing || fading || !pocket(k)) return;
    if (menu === "slot" && slotAt.k === k && slotAt.i === i) return closeMenu();
    menu = "slot";
    slotAt = { k, i };
    keys = {};
    stick = null;
    openedAt = performance.now();
    emit();
  }
  const slotMenu = () => ({
    ...slotAt,
    name: THINGS[slotAt.k],
    acts: [
      ...(FOOD[slotAt.k] && canEatNow(slotAt.k) ? [["use", "Use"]] : []),
      ...(myActs().some(([id]) => id === slotAt.k)
        ? [["wear", BAGS[slotAt.k] || TOOLS[slotAt.k] ? "Use" : "Wear"]]
        : []),
      ["drop", "Drop"],
      // Things he'd be sad to lose can only be dropped
      ...(["gear", "seeds", "cotton"].includes(groupOf(slotAt.k)) ? [] : [["destroy", "Destroy"]]),
    ],
  });
  function slotDo(what) {
    if (menu !== "slot") return;
    const { k } = slotAt;
    if (!slotMenu().acts.some(([id]) => id === what)) return;
    if (what === "use") return eat(k);
    if (what === "wear") return wear(k);
    const drop = what === "drop";
    talk(
      `${drop ? "Drop" : "Destroy"} ${low(THINGS[k])}`,
      drop ? "It'll all be right here when you come back." : "It'll be gone for good.",
      [
        [
          `${drop ? "Drop" : "Destroy"} {n}`,
          (n) => {
            n = Math.min(n, pocket(k));
            unpocket(k, n);
            if (drop) dropAt(k, n);
            else pop(boy().x, boy().y - 24, `-${n}`, "#ffb08c");
            save();
          },
        ],
        ["Keep it", null],
      ],
      { slider: { max: pocket(k), start: Math.min(pocket(k), CFG.huge[k] ? 1 : stackOf(k)) } },
    );
  }
  function eat(k) {
    if (!pocket(k)) return;
    if (k === "cooked" && !S.tasted) return ((menu = null), tasteTalk());
    unpocket(k, 1);
    sfx("eat");
    S.energy = Math.min(CFG.energy, S.energy + CFG.eat[k]);
    S.missed = 0;
    S.eaten[k] = (S.eaten[k] || 0) + 1;
    pop(boy().x, boy().y - 24, "+energy", "#ffe27a");
    // It stays open while there's more of it, so he can have another one
    if (S.stage === "berries" || !pocket(k)) menu = null;
    else if (slotAt) slotAt.i = Math.min(slotAt.i, slotsFor(k, pocket(k)) - 1);
    if (S.stage === "berries") S.fedOnce = true;
    emit();
  }

  // ---------- Piles ----------
  // What he drops stays where it is. Nobody touches it, unless they're starving.
  function dropAt(k, n) {
    const me = boy(),
      q = S.piles.find((o) => dist(o, me) < 24) || {
        id: `${S.day}-${++bodyId}-${Math.random().toString(36).slice(2, 6)}`,
        x: me.x,
        y: me.y + 3,
        has: {},
      };
    if (!S.piles.includes(q)) S.piles.push(q);
    q.has[k] = (q.has[k] || 0) + n;
  }
  function lessPile(q, k, n) {
    q.has[k] -= n;
    if (q.has[k] <= 0) delete q.has[k];
    if (!Object.keys(q.has).length) S.piles = S.piles.filter((o) => o !== q);
  }
  function takePile(q) {
    const got = {};
    for (const [k, all] of Object.entries(q.has)) {
      const n = Math.min(all, fits(k));
      if (n < 1) continue;
      S.pocket[k] = pocket(k) + n;
      got[k] = n;
      lessPile(q, k, n);
    }
    if (!Object.keys(got).length) return fullHands();
    pop(q.x, q.y - 12, list(got, "+"), "#e0b98a");
  }
  // Somebody who missed breakfast, with nothing in storage to eat: [the pile, what they'd take, how many]
  function starving(b) {
    if (!b.hungry) return null;
    const meals = b.human
      ? [["cooked", 1], ...PLAIN]
      : [
          ["meat", 1],
          ["cooked", 1],
        ];
    if (towny(b)) return null;
    if (b.human ? S.townCooked || plainMeals("village") : S.meat || S.cooked) return null;
    return S.piles
      .filter((q) => inVillage(q) === !!b.human && (b.human || safe(b, q) === q))
      .sort((p, q) => dist(p, b) - dist(q, b))
      .flatMap((q) => meals.filter(([k, n]) => q.has[k] >= n).map(([k, n]) => [q, k, n]))[0];
  }
  function eatPile(b, [q, k, n]) {
    lessPile(q, k, n);
    b.hungry = false;
    if (b.human) b.ate = k;
    pop(b.x, b.y - (b.human ? 28 : 20), "ate", "#ffd0b8");
  }
  const canEatNow = (k) => S.stage !== "berries" || k === "berries";

  // ---------- The village ----------
  // One person at a time has a quest for him. Everybody else will still talk, and what he learns early counts later.
  const whose = () =>
    !S.seenMeat
      ? null
      : S.four < 3
        ? "cook"
        : !S.furKnown || !S.bag || !S.taught
          ? "hunter"
          : !S.stockKnown
            ? "cook"
            : !S.heaped
              ? null
              : !S.fireKnown
                ? "cook"
                : !S.firstTrust
                  ? null
                  : S.haulJob < 4
                    ? "hauler"
                    : !S.comfort
                      ? "man"
                      : S.home && !S.full && (goalsOn() || cozyDone())
                        ? "man"
                        : null;
  // ---------- Who has something for him ----------
  // Nothing in the story starts by itself. Whoever has something for him gets a speech bubble over their head, and it waits
  // until he walks up and talks to them.
  //
  // Can somebody tell him something right now? They have to understand each other, and be on the same side of a flood.
  const mayTell = (b) => !!b && !b.flee && !cantHear(b) && !(flooded() && sideOf(b) !== here()),
    // Whoever it should come from, or somebody else if they don't live there anymore
    fromPack = (...ids) => [...ids.map(by), ...wolves()].find((w) => mayTell(w) && !w.dog),
    fromTown = (...ids) => [...ids.map(person), ...workers()].find((p) => mayTell(p) && !isKin(p)),
    fromHere = () => (here() === "forest" ? fromPack("old") : fromTown("man", "cook")),
    // Somebody who's just standing around in the village
    idle1 = (p) => !p.with && !p.out && inVillage(p) && mayTell(p);
  // When each part of the story is ready to be told
  const readyAsk = () => S.helping && !S.taught && hunter()?.track >= 1 && hunter().kill >= 1,
    furAsk = () => !S.furKnown && (S.furAsk || S.taught),
    heapAsk = () => S.stockKnown && !S.heaped && S.stores.some(inForest),
    jealousAsk = () => S.bedSeen && !S.jealous && S.beds.length === 1 && !goalsOn() && wolves().length > 1,
    dinnerAsk = () => S.home && (goalsOn() || S.beds.length > 1) && !S.dinnerKnown,
    morningAsk = () => S.home && !S.wildWolf && !goalsOn() && S.dinnerDay > 0 && S.day > S.dinnerDay,
    cozyAsk = () => S.home && S.wildWolf && !S.cozyTown && !goalsOn(),
    coldAsk = () =>
      S.cozyTown &&
      !S.wildTown &&
      !goalsOn() &&
      !S.coldCook &&
      furnished("hunter", "furbed") &&
      !furnished("cook", "fire"),
    townAsk = () => S.cozyTown && !S.wildTown && !goalsOn() && S.cozyDay > 0 && S.day > S.cozyDay,
    selfAsk = () => S.wildTown && !goalsOn(),
    fullAsk = () => S.fill && !S.full && S.fillDone,
    // Every piece of woodworking the old man shows him starts with a talk
    woodAsk = () =>
      !S.manUp &&
      !!{
        1: S.felled,
        2: S.chopped,
        3: hisBench(),
        4: S.sawn >= CFG.woodLogs,
        5: S.sawedOne,
        7: !S.hutSeen || handed(),
      }[S.woodQ],
    shedAsk = () =>
      S.manUp &&
      S.stockKnown &&
      !S.shedIdea &&
      !S.shedDone &&
      !S.shed &&
      !building("shed") &&
      !S.stores.some((q) => q.shed),
    tradeAsk = () => S.running && boy().trade >= 1,
    howlAsk = () => S.howlAsk && !S.townHowl,
    jobsAsk = () => S.helping && !S.payKnown,
    deerAsk = () => !!S.farm?.seen && !S.guardKnown,
    // The water's coming for the first time, and nobody has said so yet
    riverAsk = () => !!S.flood && !S.flood.up && !S.flood.n && S.flood.told < 1;
  const wants = {
    hunter: () => whose() === "hunter" && !S.helping,
    hauler: () => whose() === "hauler" && S.haulJob !== 1,
    farmer: () => !S.farming || (S.guardKnown && !S.collarAsk && !farmerCalm()),
    trader: () => !S.traderMet || (hutOf(person("trader")) && (!S.coin || !S.shopAsk)),
    // Only when it's his turn to say something, not while he's waiting for somebody to cook
    cook: () =>
      whose() === "cook" &&
      (S.four === 2
        ? S.day > S.fourDay
        : S.four === 1
          ? pocket("cooked") + doneIn(S.hearth, "cooked") > 0
          : !S.townFire || S.tasted),
    man: () =>
      (S.flood?.told === 1 && !S.flood.up) ||
      (fishAsk() && manKnows()) ||
      (whose() === "man" && !S.fill) ||
      (S.traderMet && !S.axe && !S.woodQ) ||
      (S.axe && !S.woodQ && !S.manUp) ||
      woodAsk(),
  };
  // [who has it right now (or nothing), what starts when he talks to them, whether nothing else in the quests mentions it]
  // If somebody has more than one, they go in this order.
  const TALES = [
    // The beginning
    [() => S.stage === "berries" && S.fedOnce && by("old"), birthday],
    [() => S.stage === "ask" && by("old"), askOld],
    // The pack
    [() => S.pupAsk && !S.pup && fromPack("pup"), pupTalk],
    [() => jobsAsk() && fromPack("old"), jobsTalk],
    [() => heapAsk() && fromPack("old"), heapTalk],
    [() => S.comfort && !S.home && fromPack("pup"), homeTalk],
    [() => wantsBed() && mayTell(by("old")) && by("old"), bedTalk],
    [() => jealousAsk() && mayTell(wolves()[1]) && wolves()[1], jealousTalk],
    [() => dinnerAsk() && fromPack("mid"), dinnerTalk],
    [() => morningAsk() && fromPack("old"), wolfMorning],
    [() => selfAsk() && fromPack("old"), bridgeTalk],
    [() => deerAsk() && fromPack("mid", "old"), deerTalk],
    [() => S.denAsk && !S.denKnown && fromPack("pup"), clawTalk, true],
    [() => S.den && !S.floorKnown && mayTell(by(S.floorAsk)) && by(S.floorAsk), outsideTalk, true],
    [() => boneIdea(), boneTalk, true],
    [() => hideIdea(), hideTalk, true],
    [() => vestIdea(), vestTalk],
    // The village
    [() => readyAsk() && hunter(), hunterNow],
    [() => furAsk() && hunter(), furTalk],
    [() => townAsk() && day() && mayTell(hunter()) && hunter(), townMorning],
    [() => cozyAsk() && day() && fromTown("cook"), cozyTalk],
    [() => coldAsk() && fromTown("cook"), coldTalk],
    [() => S.farm?.scene && day() && mayTell(person("farmer")) && person("farmer"), farmScene],
    [() => fullAsk() && fromTown("man"), fullTalk],
    [() => tradeAsk() && person("trader"), tradeTalk],
    ...[
      ["hunter", hunterTalk],
      ["cook", cookTalk],
      ["hauler", haulerTalk],
      ["trader", traderTalk],
      ["farmer", farmerTalk],
      ["man", manTalk],
    ].map(([id, f]) => [
      () => mayTell(person(id)) && !isKin(person(id)) && wants[id]() && person(id),
      () => f(),
    ]),
    [() => shedAsk() && fromTown("man"), shedTalk],
    [() => howlAsk() && fromTown("man", "cook"), howlTalk],
    [() => toolIdea() && fromTown("man"), toolTalk, true],
    [() => packIdea() && fromTown("hauler"), packTalk, true],
    [() => goalsOn() && S.dinnerKnown && S.townHowl && !S.bellKnown && fromTown("cook"), bellTalk, true],
    [() => wearIdea(), wearTalk],
    [() => coinIdea(), coinTalk],
    // The river
    [
      () =>
        riverAsk() &&
        (manKnows() && mayTell(person("man"))
          ? person("man")
          : oldKnows() && mayTell(by("old"))
            ? by("old")
            : fromTown("cook")),
      riverTalk,
    ],
    [() => S.flood?.told === 2 && !S.flood.up && oldKnows() && mayTell(by("old")) && by("old"), moonTalk],
    [() => S.flood?.up && !S.flood.upTold && fromHere(), upTalk, true],
    [() => S.flood?.last && !S.flood.up && fromHere(), downTalk, true],
    [() => fishAsk() && !manKnows() && (fromPack("pup") || fromTown("cook")), fishTalk],
    // Somebody took food over to the other side
    [
      () =>
        S.shared?.day === S.day &&
        !S.shareSeen &&
        [...wolves(), ...S.people].find(
          (b) => (S.shared.id ? b.id === S.shared.id : b.name === S.shared.name) && mayTell(b),
        ),
      shareTalk,
      true,
    ],
  ];
  // What happened to somebody: [whose it is, what starts when he talks to them]
  const theirs = (q) => {
      const b = by(q.id) || person(q.id);
      return mayTell(b) ? b : null;
    },
    SAID = {
      warm: [
        theirs,
        (b) =>
          talk("A warm wolf", `${b.name} flops down so close to the fire that you can smell the fur.`, [
            ["Make room", save],
          ]),
      ],
      wolfFish: [
        theirs,
        (b) =>
          talk(
            b.name,
            "It looks at your pole. It looks at the river. Then it puts its whole head in the water, and comes back up with a fish.\n\nIt looks at your pole again.",
            [["Put the pole down", save]],
          ),
      ],
      wolfCook: [
        theirs,
        (b) =>
          talk(
            b.name,
            "It pushes a piece of raw meat into the fire with its nose. Then it lies down and stares at it.\n\nIt doesn't blink.",
            [["Wait with it", save]],
          ),
      ],
      laugh: [
        theirs,
        (b) =>
          talk(
            b.name,
            "He looks at what he just caught. He looks at his hands. Then he starts laughing, and he doesn't stop until he has to sit down.",
            [["Laugh too", save]],
          ),
      ],
      bed: [theirs, (b, q) => bedScene(b, q)],
      hisBed: [
        theirs,
        (b) =>
          talk(
            b.name,
            "He pokes it with his foot. He sits on it. Then he lies down with his boots on, and he doesn't get up again.\n\nIt smells like the forest, so he'll gain a little wildness.",
            [["Leave him there", save]],
          ),
      ],
      hisFire: [
        theirs,
        (b) =>
          talk(
            b.name,
            "He holds his hands out to it. Then he turns around and warms the other side.\n\nIt's a village thing, so he'll lose a little wildness.",
            [["Warm your other side too", save]],
          ),
      ],
      dig: [
        theirs,
        (b, q) =>
          talk(
            b.name,
            "He watched you dig a hole and put nothing in it. He's been thinking about it for a long time.\n\nThen he comes back with a bone.",
            [
              [
                "Help him dig",
                () => {
                  S.bone = { x: q.x, y: q.y, day: S.day };
                  save();
                },
              ],
            ],
          ),
      ],
      collar: [theirs, collarScene],
      chased: [
        theirs,
        (b) =>
          talk(
            b.name,
            `${He(b)}'s still out of breath. ${He(b)} waves both arms and screams, in case you missed it the first time.\n\nYou can hear something crash through the trees on the other side of the river.`,
            [["Put your hands up", save]],
            { line: ["bewareWolves"] },
          ),
      ],
      joined: [
        theirs,
        (b) =>
          talk(
            "Somebody new",
            `A wolf you've never seen is lying at the edge of the clearing.\n\n"You all looked comfortable," says ${low(b.name)}. "Is there room?"`,
            [["Make room in the pile", save]],
          ),
      ],
      gone: [(q) => (q.side === "forest" ? fromPack("old") : fromTown("cook")), (b, q) => goneTalk(q)],
      forest: [() => fromPack("old"), (b, q) => forestScene(b, q)],
      woods: [(q) => (woodsy(person(q.id) || {}) ? theirs(q) : null), (b, q) => woodsScene(b, q)],
      doorstep: [(q) => (by(q.id) && towny(by(q.id)) ? theirs(q) : null), (b, q) => doorScene(b, q)],
      dog: [(q) => (by(q.id)?.dog ? theirs(q) : null), (b, q) => dogScene(b, q)],
      wild: [(q) => (isKin(person(q.id)) ? theirs(q) : null), (b, q) => wildScene(b, q)],
      // These two can't understand him, and that's what it's about
      forgot: [() => deaf() && (by("pup") || wolves()[0]), (b, q) => forgotScene(b, q)],
      strange: [() => feral() && (person("cook") || workers()[0]), (b, q) => strangeScene(b, q)],
      guard: [() => fromTown("farmer"), (b, q) => guardScene(b, q)],
      kept: [() => fromTown("farmer"), (b, q) => keptScene(b, q)],
      stock: [() => fromTown("man"), stockScene],
    },
    // Only once for each thing
    leaveWord = (k, b, more) => {
      if (!S.word.some((q) => q.k === k && q.id === b?.id)) S.word.push({ k, id: b?.id, ...more });
    };
  // Everybody who has something for him right now: { b: who, f: what starts, hint, is: which one }. It only gets worked out once a frame.
  let tales = new Map(),
    talesAt = NaN;
  function allTales() {
    if (talesAt === clock) return tales;
    talesAt = clock;
    tales = new Map();
    const put = (b, f, hint, is) => b && !tales.has(b.id) && tales.set(b.id, { b, f, hint, is });
    for (const [who, f, hint] of TALES) {
      const b = who();
      put(b, () => f(b), hint, f);
    }
    if (S.stage === "play")
      for (const q of S.word) {
        const [who, f] = SAID[q.k] || [];
        const b = who?.(q);
        put(
          b,
          () => {
            S.word = S.word.filter((o) => o !== q);
            f(b, q);
          },
          true,
        );
      }
    return tales;
  }
  const taleOf = (b) => allTales().get(b.id),
    // What they have for him comes before anything else they'd say
    first = (b, f) => () => (taleOf(b) ? taleOf(b).f() : f()),
    talkTo = (b) => `Talk to ${b.human ? low1({ ...b, name: nameOf(b) }) : low(b.name)}`,
    // Whoever has something for him and is close enough to say it
    teller = () =>
      [...allTales().values()]
        .filter(({ b }) => !denned(b) && !inBed(b))
        .map((q) => ({ ...q, d: dist(whereIs(q.b), boy()) - (seated(q.b) ? 12 : 0) }))
        .filter((q) => q.d < 32)
        .sort((a, b) => a.d - b.d)[0] || null;
  // The first time he walks in with raw meat. They all look up, and the cook has something to say about it.
  function smellMeat() {
    S.seenMeat = S.village = true;
    for (const p of S.people) {
      p.f = boy().x < p.x ? -1 : 1;
      if (p.id !== "man") pop(p.x, p.y - 28, "!", "#ffe27a", true);
    }
    pop(MAN.x, MAN.y - 28, "!", "#ffe27a", true);
    save();
  }
  function cookTalk() {
    const o = (line, more) => ({ line, who: "cook", again: cookTalk, ...more }),
      raw = pocket("meat"),
      // He can take it right off the fire, too
      done = pocket("cooked") + doneIn(S.hearth, "cooked");
    S.village = true;
    if (!S.seenMeat)
      return talk(
        "The one by the fire",
        "He's boiling berries. They smell like hot berries.",
        [["Back away", null]],
        o(["who", "whence"]),
      );
    if (!S.townFire && !S.stared)
      return talk(
        "The village",
        "Everybody stops.\n\nThey aren't looking at you. They're looking at your meat.",
        [
          [
            "Look at it too",
            () => {
              S.stared = true;
              save();
              cookTalk();
            },
          ],
        ],
      );
    if (!S.townFire)
      return talk(
        "The cook",
        raw
          ? "He's staring at your meat. He's holding a stick with nothing on it."
          : "He's holding a stick with nothing on it. He looks at your hands, and then behind your back.",
        [
          ...(raw && got(["youHaveMeat"])
            ? [
                [
                  "Hold out raw meat",
                  () =>
                    talk(
                      "The cook",
                      "You hold it out with both hands and growl, so nobody else takes it.\n\nHe laughs so hard he has to sit down. Then he moves over and makes room at the fire.",
                      [
                        [
                          "Step closer",
                          () => {
                            S.townFire = true;
                            note("You can use the town fire.");
                            save();
                          },
                        ],
                      ],
                    ),
                ],
              ]
            : []),
          ["Leave", null],
        ],
        o(["youHaveMeat"], { gate: true }),
      );
    if (!S.tasted)
      return talk(
        "The cook",
        doneIn(S.hearth, "cooked") && !fits("cooked")
          ? pocket("berries")
            ? "He points at your meat on the fire. Then he points at your berries, and pretends to chew."
            : "He points at your meat on the fire. Then he points at your hands, and opens his own."
          : "He points at the fire. Then he points at you.",
        [[doneIn(S.hearth, "cooked") && !fits("cooked") ? "Look at your hands" : "Point at yourself", null]],
        o(["learn"]),
      );
    if (S.four < 1) return fourTalk();
    if (S.four === 1)
      return talk(
        "The cook",
        `He's holding up ${["four fingers", "three fingers", "two fingers", "one finger"][S.fourN] || "a finger"}.`,
        [
          ...(done
            ? [
                [
                  "Give him {n} cooked meat",
                  (n) => {
                    n = Math.min(n, done, CFG.four - S.fourN);
                    const mine = Math.min(n, pocket("cooked"));
                    if (mine) unpocket("cooked", mine);
                    if (n > mine) lessOf(S.hearth.out, "cooked", n - mine);
                    S.fourN += n;
                    pop(person("cook").x, person("cook").y - 30, `${S.fourN} of ${CFG.four}`, "#ffcf8a");
                    if (S.fourN >= CFG.four) feast();
                  },
                ],
              ]
            : []),
          ["Leave", null],
        ],
        {
          ...o(["good"]),
          ...(done
            ? {
                slider: {
                  max: Math.min(done, CFG.four - S.fourN),
                  start: Math.min(done, CFG.four - S.fourN),
                },
              }
            : {}),
        },
      );
    if (S.four === 2 && S.day > S.fourDay)
      return talk(
        "The cook",
        "He holds up four fingers.\n\n" +
          (raw + done
            ? "You look at what you're carrying."
            : "You look at your hands. There's nothing in them."),
        [
          [
            "Look at the forest",
            () =>
              talk(
                "The cook",
                "He looks at the forest too.\n\nThen he turns around and points at the scavenger.",
                [
                  [
                    "Look at the scavenger",
                    () => {
                      S.four = 3;
                      save();
                    },
                  ],
                ],
              ),
          ],
        ],
      );
    if (whose() === "cook" && S.four > 2) return S.stockKnown ? teachFire() : saveTalk();
    const c = person("cook"),
      line = S.fire
        ? ["haveFire", "good", "bewareWolves"]
        : S.fireKnown
          ? ["makeFire", "bewareWolves"]
          : ["haveMeat", "good", "bewareWolves"],
      jobs = () => [
        // The game never tells you to do this
        ...(S.taught && c.job !== "follow" ? [[`Say "${PHRASES.letsGo.la}"`, () => askCook(c)]] : []),
        ...(c.job === "follow" ? [["Go back to your fire", () => setJob("cook", "cook")]] : []),
        ...(S.taught && c.job === "cook" ? [["Orders for the cook", () => openStation(S.hearth)]] : []),
      ];
    if (sayingOf(c)) return smallTalk(c, jobs);
    talk(
      "The cook",
      c.job === "follow"
        ? "He has taken off his apron."
        : S.four === 2
          ? "He's asleep on his feet, smiling."
          : "",
      [...jobs(), bye(line)],
      o(line),
    );
  }
  // He wants the same for everybody
  function fourTalk() {
    S.four = 1;
    talk(
      "The cook",
      "He's holding up four fingers. He points at the old man, at the hauler, at the scavenger, and at himself.",
      [["Hold up four fingers too", save]],
    );
  }
  function feast() {
    Object.assign(S, { four: 2, fourDay: S.day });
    for (const p of S.people) {
      Object.assign(p, { ate: "cooked", hungry: false });
      const at = whereIs(p);
      pop(at.x, at.y - 28, "\u2665", "#ff9db0", true);
    }
    talk(
      "The village",
      "They all eat at the same time, and nobody talks.\n\nThe old man licks his fingers. Then he checks them again.",
      [["Check yours", save]],
    );
  }
  // They've never had anything left over before. He opens the storehouse and waits for one more.
  const showing = () => whose() === "cook" && S.four > 2 && !S.stockKnown;
  function saveTalk() {
    const k = ["meat", "cooked"].find((k) => pocket(k));
    talk(
      "The cook",
      `${S.shed ? "He's holding the storehouse door open." : "He's holding a big leaf over the stockpile, like a lid."} He looks at your ${k ? "meat" : "hands"}.`,
      [
        ...(k
          ? [
              [
                "Put one in",
                () => {
                  unpocket(k, 1);
                  stash("village", k, 1);
                  learnSaving();
                },
              ],
            ]
          : []),
        ["Leave", null],
      ],
      { line: ["saveIt"], who: "cook", again: saveTalk },
    );
  }
  function learnSaving() {
    const { branch, stone } = RECIPES.stock.needs;
    S.stockKnown = true;
    talk(
      "The cook",
      `${S.shed ? "He closes the door. He opens it." : "He puts the leaf down on top of it. He picks it up."}\n\nIt's still there.`,
      [
        [
          S.shed ? "Open it one more time" : "Pick it up one more time",
          () =>
            talk(
              "You learned to stockpile",
              `Food that isn't for today. The wolves have never heard of this.\n\nPress C to build them a stockpile. It takes ${branch} branches and ${stone} stones.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // The pack sees its first stockpile
  function heapTalk(w) {
    talk(
      w.name,
      `"So we put food in here," says ${low(w.name)}, "and nobody eats it."\n\nYou nod.\n\n"And then it's tomorrow."`,
      [
        [
          "Nod again",
          () => {
            S.heaped = true;
            // The pup really is asleep on it
            const q = S.stores.filter((o) => sideOf(o) === "forest").pop();
            if (q) S.nap = { x: q.x, y: q.y + 3, up: 13, day: S.day };
            talk(
              "You taught the pack to save",
              `Whatever the wolves can't carry can go in here. If anybody goes hungry, they eat from it, and extra jobs get paid from it.\n\nThe pup is already asleep on top of it.`,
              [["Let him sleep", save]],
            );
          },
        ],
      ],
    );
  }
  // Asking the cook to come along
  function askCook(c) {
    const go = () => setJob("cook", "follow");
    if (S.askedCook) return go();
    S.askedCook = true;
    talk(
      c.name,
      "He looks at his fire. He looks at the forest. He looks at you.\n\nThen he takes off his apron.",
      [["Lead the way", go]],
    );
  }
  function teachFire() {
    const need = RECIPES.fire.needs;
    talk(
      "The cook",
      "He drops a branch in your hand, then a grey stone. Then he taps the ring of stones around his fire, twice, so you won't forget it.",
      [
        ...(got(["makeFire"])
          ? [
              [
                "Knock the stones together",
                () => {
                  S.fireKnown = true;
                  talk(
                    "You learned to make fire",
                    `You need ${need.branch} branches, ${need.flint} flint, and ${need.stone} stones to put around it.\n\nBranches fall under the trees. Flint and stones come from the stone deposits in the forest. Press C to pick a spot for it.`,
                    [["Go and look", save]],
                  );
                },
              ],
            ]
          : []),
        ["Leave", null],
      ],
      { line: ["makeFire"], who: "cook", again: teachFire, gate: true },
    );
  }

  // The scavenger, who becomes the hunter. He trusts the boy because he's human, but not the wolves.
  function hunterTalk() {
    const o = (line) => ({ line, who: "hunter", again: hunterTalk }),
      h = hunter(),
      first = !S.village;
    S.village = true;
    if (!S.helping && S.four < 3)
      return talk(
        first ? "Somebody new" : "The one with the berries",
        first
          ? "He's shaped like you. He sounds angry, and you don't understand a single word."
          : "He moves his berries to the other side of him, away from you.",
        [["Back away", null]],
        o(S.seenMeat ? ["sawYou", "villageNeeds"] : ["sawYou", "bewareWolves"]),
      );
    if (!S.helping) {
      const line = ["sawYou", "villageNeeds", "helpMe"],
        clear = got(line);
      return talk(
        "The scavenger",
        clear ? "He isn't angry. He needs something." : "He sounds angry, and you don't know why.",
        [...(clear ? [["Nod", agree]] : []), ["Back away", null]],
        { ...o(line), gate: true },
      );
    }
    if (S.taught && !S.furKnown) return furTalk();
    const w = clash(h);
    if (!S.taught && w)
      return talk(
        h.name,
        `${w.name} is following you, and he knows it.`,
        [["Leave", null]],
        o(["seeWolves", "notComing"]),
      );
    if (sayingOf(h)) return smallTalk(h, () => tell(h));
    talk(
      h.name,
      S.taught && sky() !== "light" ? "After dark, he won't go any farther than the bridge." : "",
      [...tell(h), ["Leave", null]],
      o(h.job === "follow" ? ["letsGo"] : ["hello", "thanks"]),
    );
  }
  function agree() {
    S.helping = true;
    hunter().job = "follow";
    talk(
      "The scavenger",
      "He points at you, at the forest, and then at himself. He wants you to show him how to hunt.",
      [
        [
          "Show him",
          () =>
            talk(
              "You learned about jobs",
              "In the village, everybody has one thing they do. The cook cooks. The scavenger scavenges. Nobody has to do everything.\n\nThe wolves have never heard of this.",
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // Their first catch together. He shows the boy what he's been leaving behind.
  function furTalk() {
    const h = hunter();
    talk(
      h.name,
      "He looks at it for a long time. He puts a hand on his chest, and leaves it there.\n\nThen he takes out his berry knife.",
      [
        [
          "Watch closely",
          () => {
            S.furKnown = true;
            boy().furs = true;
            talk(
              "You learned about furs",
              "There's one on the outside of every animal. You've been leaving them behind.\n\nNow you get it when you harvest something. Whoever is following you when you do learns it too. You already have two ideas: something to carry it all in, and somewhere to sit down and make it. Press C to start with the clearing.",
              [["Keep going", save]],
            );
          },
        ],
      ],
      { line: ["thanks"] },
    );
  }
  // He can do it by himself now
  function hunterNow(h) {
    Object.assign(h, { job: "hunt", own: "hunt", name: "The hunter" });
    hunts(h);
    S.taught = true;
    S.news.push("The scavenger can hunt by himself. He's the hunter now.");
    if (!S.furKnown) return furTalk();
    talk(
      "The hunter",
      "He puts his berries down on the ground.\n\nHe doesn't pick them up again.",
      [["Nod", save]],
      {
        line: ["thanks"],
      },
    );
  }
  // The hauler. He works for the hunter and the cook, and he only has his hands.
  function haulerTalk() {
    const o = (line, more) => ({ line, who: "hauler", again: haulerTalk, ...more }),
      p = person("hauler");
    S.village = true;
    S.village = true;
    if (!S.helping)
      return talk(
        S.tasted ? "The hauler" : "The one with his arms out",
        "He's holding both arms out, like somebody is about to put something in them.\n\nNobody does.",
        [["Back away", null]],
        o(["heavy"]),
      );
    if (whose() === "hauler" && !S.haulJob)
      return talk(
        "The hauler",
        "He points at the forest and counts on his fingers. He runs out of fingers. He looks at yours.",
        [...(got(["helpCarry"]) ? [["Hold them up", helpHauler]] : []), ["Leave", null]],
        o(["helpCarry"], { gate: true }),
      );
    if (S.haulJob === 3) return learnHauling();
    if (S.haulOff === S.day)
      return talk("The hauler", "He waves at you with one foot.", [["Wave back", null]], o(["heavy"]));
    if (sayingOf(p)) return smallTalk(p, () => (S.taught ? tell(p) : []));
    talk("The hauler", "", [...(S.taught ? tell(p) : []), ["Leave", null]], o(["heavy"]));
  }
  function helpHauler() {
    Object.assign(S, { haulJob: 1, haulN: 0, haulGot: 0, haulOff: S.day });
    talk("The hauler", "He shakes your hand. Then he lies down right where he is, and closes his eyes.", [
      [
        `Look at the ${barn()}`,
        () =>
          talk(
            "It's your turn",
            `The hunter harvests what he catches. Whatever he can't carry stays in the forest, and the hauler goes and gets it. Today he's leaving all of it for you.\n\nCarry ${CFG.haulMeat} raw meat home to the ${barn()}. After dark, the wolves take whatever is still out there.`,
            [["Keep going", save]],
          ),
      ],
    ]);
  }
  function learnHauling() {
    S.haulJob = 4;
    S.haulKnown = true;
    boy().haul = Math.max(1, boy().haul);
    talk(
      "The hauler",
      `He opens one eye, and you point at the ${barn()}. He gets up to look.\n\nThen he points at his knees, bends them, and lifts. He makes you do it too, and then again, with something in your hands.`,
      [
        [
          "Bend your knees",
          () =>
            talk(
              "You learned to haul",
              "One of you catches it, one of you cooks it, and somebody has to carry it.\n\nWhoever follows you while you put things away can learn it. A hauler walks faster with every level.",
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }

  // ---------- The old man teaches him woodworking ----------
  // He's done working, until somebody needs him to show them how
  const hisBench = () => S.benches.find(inVillage);
  function followTalk() {
    talk(
      "The old man",
      "The chair stops.\n\nHe looks at his axe. Then he looks at you for a long time, and you can see him make up his mind.\n\nHe gets up. It takes a while, and his knees have a lot to say about it.",
      [
        [
          "Follow him",
          () => {
            const p = person("man");
            S.woodQ = 1;
            Object.assign(p, homeOf(p), { mv: false, sn: 0 });
            save();
          },
        ],
      ],
    );
  }
  function axeTalk() {
    talk(
      "The old man",
      "The tree comes down exactly where he pointed. He's breathing hard, and he can't stop smiling.\n\nThen he holds out the axe. \"I can see everybody. It's others' turn to take the lead.\" You don't have half the words, so he uses his hands for the rest.",
      [
        [
          "Take it with both hands",
          () => {
            S.axe = true;
            S.tools.axe = "flintaxe";
            S.woodQ = 2;
            talk(
              "You learned to chop down trees",
              `Stand next to a tree and press E. A log is so big that it takes up ${CFG.huge.log} slots.\n\nHe's watching you. Try one.`,
              [["Try one", save]],
            );
          },
        ],
      ],
    );
  }
  function markTalk() {
    S.woodQ = 3;
    markBench();
    talk(
      "The old man",
      "He knocks on your log and listens to it. He looks happy with what it said.\n\nThen he goes back to his house and draws a big square in the dirt with his heel. He points at your log, and then at the square.",
      [["Bring it over", save]],
    );
  }
  // The closest open spot to his house
  function markBench() {
    if (hisBench() || S.sites.some((q) => q.k === "bench" && inVillage(q))) return;
    for (let d = 34; d < 190; d += 7)
      for (let a = 0; a < 6.28; a += 0.35) {
        const p = { k: "bench", x: MAN.x + 12 + Math.cos(a) * d, y: MAN.y + 40 + Math.sin(a) * d * 0.7 };
        // With enough room to use it, without opening the mailbox by accident
        if (
          !inVillage(p) ||
          problem(p) ||
          [STORE, CHAIR, HOMES.cook, ...S.stores, ...S.mails, ...S.posts, ...S.bells].some(
            (q) => dist(q, p) < (q === STORE ? 62 : 42),
          )
        )
          continue;
        clearGround(p);
        return startSite(p);
      }
  }
  function benchTalk() {
    S.woodQ = 4;
    talk(
      "The old man",
      "He runs his hand along the whole thing, twice. Then he spits on his palms, and pulls out a saw you've never seen before.",
      [
        [
          "Get him some logs",
          () =>
            talk(
              "He saws, you chop",
              "Bring your logs to the workbench, and he turns them into boards. They go in the village's storage.\n\nYou learn something from every tree you chop, and from every log you watch him saw.",
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  function sawTalk() {
    S.woodQ = 5;
    boy().craft = Math.max(1, boy().craft);
    talk(
      "The old man",
      "He's about to start on another one. Then he stops, and looks at your hands. There's sawdust all over them.\n\nHe turns the saw around, and holds out the handle.",
      [
        [
          "Take the saw",
          () =>
            talk(
              "You learned to use a workbench",
              `You're at ${fmt(boy().craft)} crafting now. One log makes ${boards(boy())} boards.\n\nYou can build your own workbench too, on either side of the river. But first, he wants to see you saw one on his.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  function hutTalk() {
    S.woodQ = 6;
    const need = RECIPES.hut.needs;
    talk(
      "The old man",
      "He holds up your board and looks down the side of it with one eye closed. It isn't straight at all. He nods anyway.\n\nThen he points at the tents.",
      [
        [
          "Look at the tents too",
          () =>
            talk(
              "You learned to build a hut",
              `It takes ${need.board} boards and ${need.stone} stones. Press C to pick a spot in the village.\n\nHe'll come and build it with you, so this one goes twice as fast.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // Looking at it, then giving it to somebody, and then it's his own turn
  function handTalk() {
    const late = sky() !== "light", // he's in his chair by then
      look = late
        ? "He isn't rocking. He's looking at the house that wasn't there before, and you look at it too. It goes on for so long that it gets a little embarrassing."
        : "There's a house where there wasn't one before. You both look at it for so long that it gets a little embarrassing.",
      pick = [
        "Decide who gets it",
        () => {
          S.hutSeen = true;
          askHut = null;
          save();
          hutList(newHut());
        },
      ];
    if (handed()) return endTalk(late);
    if (S.hutSeen)
      return talk("The old man", "He points at the new hut. Then he points at you, and he waits.", [
        pick,
        ["Not yet", null],
      ]);
    talk(
      "The old man",
      `${look}

Then he points at the tents. He points at the door. Then he points at you.`,
      [pick],
    );
  }
  function endTalk(late) {
    const hut = S.huts.filter((h) => inVillage(h) && (h.who || h.mine)).at(-1),
      p = hut && person(hut.who);
    askHut = null;
    talk(
      p ? p.name : "The old man",
      `${
        p
          ? `${He(p)} carries everything ${p.she ? "she" : "he"} owns inside. It only takes one trip.`
          : hut
            ? "It's yours. You look at it a little longer, just to make sure."
            : "There's a house where there wasn't one before. You both look at it for so long that it gets a little embarrassing."
      }

${p ? "The old man watches the door close" : hut ? "The old man looks at the tents, and then at you" : "The old man nods at it"}. Then he ${
        late
          ? "leans his saw against his chair, where he can reach it in the morning."
          : "goes back to his chair. He looks at it, and walks right past it, toward the trees."
      }`,
      [
        [
          "Isn't it somebody else's turn?",
          () =>
            talk("The old man", `"It is," he says. He doesn't even ${late ? "look up" : "turn around"}.`, [
              [late ? "Say good night" : "Let him go", getUp],
            ]),
        ],
      ],
    );
  }
  // If he gave you his axe before he had anything to show you
  function lateTalk() {
    talk(
      "The old man",
      "He's looking at your hands. There's sawdust all over them, and it's been there for days.\n\nThe chair stops. He looks at the wall where his axe used to be. Then he gets up. It takes a while, and his knees have a lot to say about it.",
      [["Show him your workbench", getUp]],
    );
  }
  function getUp() {
    const p = person("man");
    S.manUp = true;
    S.woodQ = 7;
    Object.assign(p, seated(p) ? homeOf(p) : {}, {
      job: "craft",
      own: "craft",
      tent: null,
      mv: false,
      over: false,
      sn: 0,
    });
    p.craft = Math.max(p.craft || 0, CFG.lumberjack);
    talk(
      "The old man went back to work",
      `Crafting is his own job, so he does it for free. He makes boards at his workbench. Anybody who crafts also stops to build what you pick a spot for, once a hauler brought everything it needs.\n\nHe can learn everything else too, and he can go wild like anybody else. He still sits in his chair at night.`,
      [["Keep going", save]],
    );
  }
  // There's more in there than there used to be, and now there are boards too
  function shedTalk(p) {
    const need = RECIPES.shed.needs;
    talk(
      nameOf(p),
      inWords(
        `{He}'s trying to fit one more board into the stockpile. It falls out. {He} puts it back in, and two fall out.\n\n"We're gonna need a bigger stockpile," {he} says.`,
        p,
      ),
      [
        [
          "Think about it",
          () =>
            talk(
              "You think about it",
              "You look at the stockpile. You look at the hut you built. You look at the stockpile again.\n\nA hut keeps people dry. What if there was one for everything else?",
              [
                [
                  "Draw it in the dirt",
                  () => {
                    S.shedIdea = true;
                    note("You came up with a storehouse.");
                    talk(
                      "You came up with a storehouse",
                      `It's a hut with shelves in it instead of a bed. It has ${CFG.shed} slots, and a stockpile only has ${CFG.house}. It takes ${need.board} boards and ${need.stone} stones.\n\nPress C to pick a spot on either side of the river. Or open a stockpile, and turn that one into a storehouse.`,
                      [[`Show ${him(p)} the drawing`, save]],
                    );
                  },
                ],
              ],
            ),
        ],
      ],
    );
  }
  // There's enough in storage now
  function fullTalk(p) {
    talk(
      nameOf(p),
      "He counts on his fingers. He runs out, and starts again on yours.\n\nThen he looks down the road, and he smiles.",
      [
        [
          "Look down the road",
          () => {
            S.full = true;
            save();
          },
        ],
      ],
    );
  }
  // The one they built together, and whether it's somebody's by now
  const newHut = () => freeHuts()[0] || S.huts.filter(inVillage).at(-1),
    handed = () =>
      !freeHuts().length || !inTents().length || S.huts.some((h) => inVillage(h) && (h.who || h.mine));
  // What he does while he's teaching
  function runOldMan(dt) {
    const p = person("man");
    if (S.manUp || !S.woodQ || !p) return;
    const me = boy(),
      close = !down && !hutIn && !shop && dist(p, me) < 80;
    p.over = true;
    // He's waiting to show him the next thing
    if (taleOf(p) && dist(p, me) < 55 && !resting())
      return void ((p.mv = false), (p.f = me.x < p.x ? -1 : 1));
    if (sky() !== "light") return void to(p, homeOf(p), CFG.speed.man * 0.7, dt, 12);
    const go = (at, stop) => to(p, at, CFG.speed.man * 0.7, dt, stop),
      face = (o) => (p.f = o.x < p.x ? -1 : 1);
    if (S.woodQ === 1 && S.felled) return void face(me);
    if (S.woodQ === 1) {
      const hidden = (t) => homes.some((h) => Math.abs(t.x - h.x) < 46 && t.y < h.y + 4 && t.y > h.y - 66),
        ok = (i) =>
          trees[i] && !trees[i].gone && S.cut[i] !== S.day && inVillage(trees[i]) && !hidden(trees[i]);
      if (!ok(S.woodTree))
        S.woodTree = trees
          .map((_, i) => i)
          .filter((i) => ok(i) && trees[i].y > 60)
          .sort((a, b) => dist(trees[a], MAN) - dist(trees[b], MAN))[0];
      const t = trees[S.woodTree];
      if (!t || !go(t, 20)) return;
      face(t);
      // He won't start until you're there to see it
      if (!close) return void (p.sn = 0);
      p.sn = (p.sn || 0) + dt;
      if (p.sn < CFG.chop * 1.4) return;
      p.sn = 0;
      S.cut[S.woodTree] = S.day;
      pop(t.x, t.y - 20, "timber", "#e0b98a");
      S.felled = true;
      return;
    }
    if (S.woodQ === 2) return void face(me);
    // It has to be there, even if he took it apart
    if (S.woodQ === 3) markBench();
    const bench = hisBench() || S.sites.find((q) => q.k === "bench" && inVillage(q)),
      hut = S.woodQ === 6 ? S.sites.find((q) => q.k === "hut" && inVillage(q)) : S.woodQ === 7 && newHut(),
      at = hut ? { x: hut.x + 32, y: hut.y + 12 } : bench && { x: bench.x + 24, y: bench.y + 5 };
    if (!at || !go(at, 7)) return;
    face(hut || bench);
    if (S.woodQ === 4) {
      if (S.sawn >= CFG.woodLogs || !inIt(bench, "log")) return;
      p.sn = (p.sn || 0) + dt;
      if (p.sn < CFG.sawTime) return;
      p.sn = 0;
      lessOf(bench.has, "log", 1);
      S.sawn++;
      addTo(bench, "out", "board", CFG.sawn - stash("village", "board", CFG.sawn));
      S.got.townBoard = (S.got.townBoard || 0) + CFG.sawn;
      pop(bench.x, bench.y - 24, `+${CFG.sawn} boards`, "#e0b98a");
      if (close) improve("craft", CFG.woodLesson);
    }
  }
  // The old man in the rocking chair
  function manTalk() {
    const o = (line) => ({ line, who: "man", again: manTalk });
    S.village = true;
    if (S.flood?.told === 1 && !flooded()) return waterTalk();
    if (fishAsk() && manKnows()) return fishTalk(person("man"));
    if (!S.tasted)
      return talk(
        "The man in the rocking chair",
        "He's been watching you since the bridge. The chair never stops moving.",
        [["Back away", null]],
        o(["waited"]),
      );
    if (!S.comfort && whose() !== "man")
      return talk(
        "The old man",
        "The chair next to his is empty. He's watching the bridge.",
        [["Leave him to it", null]],
        o(["waited", "hello"]),
      );
    if (!S.comfort)
      return talk(
        "The old man",
        "There's an empty chair next to his. He pats the arm of it.",
        [...(got(["sit"]) ? [["Sit down", comfortTalk]] : []), ["Not now", null]],
        { ...o(["sit"]), gate: true },
      );
    if (whose() === "man" && !S.fill)
      return talk(
        "The old man",
        `He points at the ${barn()}, then holds his hand flat above his head. All the way up.`,
        [
          ...(got(["fillIt"])
            ? [
                [
                  "Hold your hand up too",
                  () => {
                    S.fill = true;
                    S.put = 0;
                    talk(
                      "You learned what a village needs",
                      `Nobody sleeps well next to an empty ${barn()}.\n\nPut ${CFG.storeGoal} meat in there, raw or cooked. The hunter's counts too, and it's okay if they eat some of it.`,
                      [["Keep going", save]],
                    );
                  },
                ],
              ]
            : []),
          ["Leave", null],
        ],
        { ...o(["fillIt"]), gate: true },
      );
    if (S.woodQ === 7 && !S.manUp) return handTalk();
    if (woodAsk()) return [axeTalk, markTalk, benchTalk, sawTalk, hutTalk][S.woodQ - 1]();
    if (S.woodQ > 0 && !S.manUp)
      return talk(
        "The old man",
        [
          "",
          "He points at the trees, and waits for you to keep up.",
          "He looks at the axe. He looks at a tree. Then he looks at you.",
          "He taps the square in the dirt with his foot.",
          `He holds his hand out for the next log. He's holding up ${CFG.woodLogs} fingers, and ${S.sawn ? `${S.sawn} of them ${S.sawn > 1 ? "are" : "is"} bent` : "none of them are bent yet"}.`,
          "He moves over, so there's room for you at the workbench.",
          "He's counting the tents on his fingers.",
        ][S.woodQ],
        [bye(["hello", "grows"])],
        o(["hello", "grows"]),
      );
    if (S.axe && !S.manUp && !S.woodQ) return lateTalk();
    if (S.traderMet && !S.axe) {
      return talk(
        "The old man",
        "You point at the tents. He looks at his axe. He looks at his hands. Then he shakes his head and goes back to rocking.",
        [
          ...(got(["makeHut"]) ? [["Tell him what the old wolf told you", followTalk]] : []),
          ["Leave him alone", null],
        ],
        { ...o(["makeHut"]), gate: true },
      );
    }
    if (sayingOf(person("man"))) return smallTalk(person("man"), () => []);
    if (S.manUp)
      return talk(
        "The old man",
        S.benches.some(inVillage)
          ? "He shows you his hands. There's a splinter in almost every finger. He looks so proud of them."
          : "He puts both hands flat on a workbench that isn't there. Then he looks at you.",
        [bye(["hello", "grows"])],
        o(["hello", "grows"]),
      );
    talk(
      "The old man",
      S.axe
        ? "The wall behind him is a different color where the axe used to lean."
        : S.townBranch
          ? "He counts the branches in the stockpile, twice. Then he looks at his old axe."
          : "An old axe leans against his wall. The handle is worn to the shape of his hands.",
      [bye(["hello", "grows"])],
      o(["hello", "grows"]),
    );
  }

  // ---------- The storage menu ----------
  // One slider for each thing, between what he's carrying and what's in storage on this side
  function openStore(id) {
    storeId = id;
    moved = { by: {}, far: {}, raw: 0 };
    openMenu("store");
  }
  const openPlace = (side) => {
    const list = layout(side);
    return list.find((q) => q.id === storeId) || list[0];
  };
  function lookIn(id) {
    storeId = id;
    emit();
  }
  function moveThing(k, mine) {
    if (menu !== "store" || !KINDS.includes(k)) return;
    const side = here(),
      was = pocket(k),
      q = openPlace(side),
      most = was + Math.min(q?.has[k] || 0, fits(k)),
      least = was - Math.min(was, q?.keep[groupOf(k)] ? spaceFor(q, k) : 0),
      now = Math.max(least, Math.min(most, Math.round(mine)));
    if (now === was) return;
    nowHas(q, side, k, now);
    emit();
  }
  // He's carrying this many of something now, and the rest is in this place
  function nowHas(q, side, k, now) {
    const was = pocket(k);
    // Hauling is bringing something new, or bringing something over from the other side of the river. What came out of
    // this side's storage doesn't count when it goes back in.
    const ours = S.took[side],
      other = S.took[side === "forest" ? "village" : "forest"];
    if (now < was) {
      const back = Math.min(was - now, ours[k] || 0),
        far = Math.min(was - now - back, other[k] || 0);
      ours[k] = (ours[k] || 0) - back;
      other[k] = (other[k] || 0) - far;
      moved.far[k] = (moved.far[k] || 0) + far;
      moved.by[k] = (moved.by[k] || 0) + was - now - back;
    } else {
      // Changed his mind before closing it, so it's still from wherever it was from
      const undo = Math.min(now - was, moved.by[k] || 0),
        far = Math.min(undo, moved.far[k] || 0);
      moved.by[k] = (moved.by[k] || 0) - undo;
      moved.far[k] = (moved.far[k] || 0) - far;
      other[k] = (other[k] || 0) + far;
      ours[k] = (ours[k] || 0) + now - was - undo;
    }
    if (now) S.pocket[k] = now;
    else delete S.pocket[k];
    q.has[k] = (q.has[k] || 0) + was - now;
    S[key(side, k)] += was - now;
    if (k === "meat") moved.raw += was - now;
    // The morning report counts each side by itself
    if (side === "village") {
      putIn(k, was - now);
      const got = S.got[key(side, k)] || 0;
      if (now < was) S.got[key(side, k)] = got + was - now;
      else S.got[k] = (S.got[k] || 0) + now - was;
    }
  }
  // Everything at once: into storage, or into his slots until they're full
  function moveAll(put) {
    for (const k of KINDS) moveThing(k, put ? 0 : 1e9);
  }
  // Choose what a stockpile is for
  function setKeep(id, group) {
    const q = id === "house" ? S.houseKeep : S.stores.find((o) => o.id === id)?.keep;
    if (menu !== "store" || !q) return;
    q[group] = !q[group];
    if (Object.entries(S.houseKeep).every(([k, on]) => on === (k === "meat"))) S.meatOnly = true;
    emit();
  }
  function unbuild(id) {
    const q = S.stores.find((o) => o.id === id);
    if (menu === "store" && q) startWreck(`${q.shed ? "shed" : "stock"}|${id}`);
  }
  // ---------- From a stockpile to a storehouse ----------
  // It closes with everything in it, and takes what it needs for the storehouse out of that first. The stockpile's own
  // stones count too. Haulers and crafters can do the rest, like with everything else that gets built.
  const upgradeOwn = () => {
      const own = RECIPES.stock.needs,
        all = RECIPES.shed.needs;
      return Object.fromEntries(
        Object.keys(all)
          .map((k) => [k, Math.min(all[k], own[k] || 0)])
          .filter(([, n]) => n > 0),
      );
    },
    upgradeInfo = (q) => {
      const own = upgradeOwn(),
        food = list(
          Object.fromEntries(
            ["meat", "cooked", "berries", "carrot"].map((k) => [k, q.has[k] || 0]).filter(([, n]) => n > 0),
          ),
        );
      return {
        id: q.id,
        about: `${CFG.shed} slots instead of ${CFG.house}. It's closed until it's done, and nobody can use what's inside. What it needs comes out of there first.`,
        needs: Object.entries(RECIPES.shed.needs).map(([k, need]) => {
          const left = need - (own[k] || 0),
            here1 = Math.min(left, q.has[k] || 0);
          return `${list({ [k]: left })}${here1 ? ` (${here1 === left ? "all" : here1} in here already)` : ""}`;
        }),
        food: food ? `That locks up ${food}.` : "",
        only: allPlaces(here()).filter((o) => !o.up).length < 2,
      };
    };
  function upgrade(id) {
    const side = here(),
      q = layout(side).find((o) => o.id === id);
    if (menu !== "store" || !q || q.shed || q.up || !shedKnown()) return;
    closeMenu();
    const has = q.has,
      own = upgradeOwn(),
      out = {},
      put = { ...own };
    // Everything in there stops counting as this side's storage
    for (const [k, n] of Object.entries(has)) S[key(side, k)] -= n;
    for (const [k, need] of Object.entries(RECIPES.shed.needs)) {
      const n = Math.min(need - (put[k] || 0), has[k] || 0);
      if (n < 1) continue;
      out[k] = n;
      put[k] = (put[k] || 0) + n;
      has[k] -= n;
      if (!has[k]) delete has[k];
    }
    const real = S.stores.find((o) => o.id === id);
    if (real) real.up = true;
    else S.houseUp = true;
    startSite({ k: "shed", x: q.x, y: q.y, up: id, name: q.name, own, out });
    S.sites[S.sites.length - 1].has = put;
    if (Object.keys(out).length) pop(q.x, q.y - 26, `+${list(out)}`, "#e0b98a");
    toast(`${q.name} is closed until it's a storehouse.`);
    save();
    emit();
  }
  // Open it again, as a storehouse or the way it was. Whatever is inside counts again.
  function reopen(site, shed) {
    const side = sideOf(site),
      real = S.stores.find((o) => o.id === site.up),
      has = real ? (real.has ||= {}) : S.houseHas;
    if (!shed) for (const [k, n] of Object.entries(site.out)) has[k] = (has[k] || 0) + n;
    // The branches the stockpile was made of aren't needed anymore
    else has.branch = (has.branch || 0) + RECIPES.stock.needs.branch;
    for (const [k, n] of Object.entries(has)) S[key(side, k)] += n;
    if (real) {
      delete real.up;
      if (shed) real.shed = true;
    } else {
      S.houseUp = false;
      if (shed) S.shed = true;
    }
  }
  // He put things away. Whoever is following him sees how it's done.
  function putAway() {
    const { by, raw } = moved,
      all = sum(by),
      village = here() === "village";
    moved = { by: {}, far: {}, raw: 0 };
    if (village && S.haulJob === 1) {
      // Only what he found in the forest counts
      const n = raw > 0 ? Math.min(raw, S.haulGot) : raw;
      S.haulGot -= n;
      S.haulN = Math.max(0, S.haulN + n);
      if (S.haulN >= CFG.haulMeat) {
        S.haulJob = 3;
        const p = person("hauler");
        if (p) pop(p.x, p.y - 28, "!", "#ffe27a", true);
        toast("That's enough meat. The hauler heard you.");
      }
    }
    if (all < 1 || !S.haulKnown) return;
    // The more he puts away, the more everybody learns
    improve("haul", (0.16 * all) / CFG.stack);
    teach("haul", all / CFG.stack);
  }
  const storeMenu = () => {
    const side = here(),
      list = layout(side),
      q = openPlace(side),
      wrong = q ? KINDS.filter((k) => q.has[k] > 0 && !q.keep[groupOf(k)]) : [];
    return {
      crew: S.stockKnown ? crewMenu(crewId()) : null,
      kind: "store",
      title: side === "village" ? "The village's storage" : "The forest's storage",
      tabs: list.map((o) => ({ id: o.id, name: o.name, used: o.used, size: o.size })),
      open: q?.id || null,
      name: q?.name,
      // What's waiting to be moved somewhere else
      wrong: wrong.length
        ? `${wrong.map((k, i) => (i ? low(THINGS[k]) : THINGS[k])).join(", ")}: ${
            !wrong.some((k) => takers(list, k).length)
              ? "nowhere else takes this, so it's staying here for now."
              : haulers(side)[0]
                ? `${low(haulers(side)[0].name)} will move this, or you can do it yourself.`
                : "this doesn't go here anymore. Move it yourself, or put somebody to work here as a hauler."
          }`
        : "",
      keep: q ? Object.keys(GROUPS).map((id) => [id, GROUPS[id][0], !!q.keep[id]]) : [],
      built: !!q && !q.up && q.id !== "house",
      upgrade: q && !q.shed && !q.up && shedKnown() ? upgradeInfo(q) : null,
      note:
        side === "village"
          ? [
              `The village eats ${S.people.length} cooked meat a day. When there isn't any, a meal is ${S.farming ? `${CFG.carrotMeal} carrots or ` : ""}${CFG.berryMeal} berries.`,
              `A slot holds ${CFG.stack} of one thing, or ${CFG.tiny.berries} berries.${S.farming ? ` Seeds are tiny, so ${CFG.tiny.seeds} bags fit.` : ""}`,
              S.full ? `People sleep better when there's ${CFG.storeNight} meat in here.` : "",
            ]
              .filter(Boolean)
              .join(" ")
          : `The wolves eat ${inPack().length} meat a day. They're carrying ${packMeat()}.${
              S.people.some(woodsy)
                ? ` People who live over here want it cooked, and they sleep better when there's ${CFG.storeNight} meat in here.`
                : ""
            }`,
      rows: KINDS.filter(
        (k) =>
          pocket(k) + (q?.has[k] || 0) > 0 ||
          (k === "carrot" && side === "village" && S.farming && q?.keep.carrot),
      ).map((k) => {
        const mine = pocket(k),
          theirs = q?.has[k] || 0,
          space = q?.keep[groupOf(k)] ? spaceFor(q, k) : 0;
        return {
          id: k,
          name: THINGS[k],
          mine,
          theirs,
          min: mine - Math.min(mine, space),
          max: mine + Math.min(theirs, fits(k)),
        };
      }),
      slots: `${filled()} of ${slots()}`,
      trade: tradeMenu(),
    };
  };

  // The trader
  function traderTalk() {
    const o = (line) => ({ line, who: "trader", again: traderTalk }),
      p = person("trader");
    if (!S.traderMet) {
      S.traderMet = true;
      return talk(
        "The trader",
        "His tent has a hole in it. He's put a bucket under the hole, and now the bucket has a hole in it.\n\nHe points at the tent, and then at you, as if you did it.",
        [["Back away slowly", save]],
        o(["wantHut"]),
      );
    }
    if (!hutOf(p))
      return talk(
        "The trader",
        "He pokes the hole in his tent. It gets bigger.",
        [...moveIn(p), bye(["wantHut"])],
        o(["wantHut"]),
      );
    if (!S.coin)
      return talk(
        "The trader",
        "He likes his hut. He puts something small and shiny in your hand.\n\nYou bite it. It isn't food.",
        [
          [
            "Bite it again",
            () => {
              S.coin = true;
              gain("copper", 5);
              talk(
                "You learned what money is",
                "It isn't food, and it isn't warm. But if you give enough of them away, somebody gives you something else.",
                [["Put them in your cheek", save]],
              );
            },
          ],
        ],
        o(["money"]),
      );
    if (!S.stall)
      return talk(
        "The trader",
        "He's drawing a tiny shop in the dirt with his toe.",
        [
          ...(got(["wantShop"]) && !S.shopAsk
            ? [
                [
                  "Draw a roof on it",
                  () => {
                    S.shopAsk = true;
                    note("You can build the trader a shop now.");
                    save();
                  },
                ],
              ]
            : []),
          bye(["wantShop"]),
        ],
        { ...o(["wantShop"]), gate: !S.shopAsk },
      );
    if (sky() !== "light")
      return talk("The trader", "He only works during the day. Barely.", [["Leave", null]], o(["money"]));
    if (S.running)
      return talk(
        "The trader",
        "He's standing in line at his own shop. He waves at the counter with both hands.",
        [
          ["Open the shop", () => startVend("village")],
          ["Trade with him", () => openMenu("shop")],
        ],
        o(["money"]),
      );
    if (S.awake === S.day || S.tradeKnown) return openShop();
    talk(
      "The trader",
      "He's asleep on his own counter. Next to him there's a little dish with a coin painted on it.",
      [
        ...(S.copper >= CFG.wake
          ? [
              [
                `Drop in ${CFG.wake} copper`,
                () => {
                  S.copper -= CFG.wake;
                  openShop();
                },
              ],
            ]
          : []),
        ...(have("cooked")
          ? [
              [
                "Wave a cooked meat under his nose",
                () => {
                  use("cooked", 1);
                  openShop();
                },
              ],
            ]
          : []),
        ["Let him sleep", null],
      ],
    );
  }
  function openShop() {
    S.awake = S.day;
    if (S.sold && goalsOn() && !S.mailKnown) return mailTalk();
    if (S.sold && goalsOn() && !S.tradeKnown && !S.running && S.runAsk !== S.day) return runTalk();
    openMenu("shop");
  }
  function sell(k, n) {
    const price = CFG.sell[k];
    const lot = CFG.lot[k] || 1;
    // n is how many times he pays: once for each thing, or once for every 3 furs
    n = Math.min(n, Math.floor(pocket(k) / lot), Math.floor(S.purse / price));
    if (menu !== "shop" || n < 1) return;
    unpocket(k, n * lot);
    S.purse -= n * price;
    S.sold = true;
    gain("copper", n * price);
    emit();
  }
  // What he'd carry if he had everything. The seeds from far away only come through a mailbox.
  const fullWares = () => {
      const { pockets, order, each } = CFG.wares,
        out = {};
      order
        .filter((k) => k !== "cseeds" || S.mails.length > 0 || S.wares?.cseeds > 0)
        .slice(0, pockets + bagSize(person("trader") || {}))
        .forEach((k) => (out[k] = (out[k] || 0) + each[k]));
      return out;
    },
    // In the morning he fills up his pockets again, as far as his copper goes
    restock = () => {
      const { slow, cost } = CFG.wares;
      for (const [k, most] of Object.entries(fullWares())) {
        const got = S.wares[k] || 0,
          want = Math.min(most - got, S.mails.length && !flooded() ? most : Math.ceil(most * slow)),
          n = Math.max(0, Math.min(want, Math.floor(S.purse / (CFG.buy[k] * cost))));
        S.wares[k] = got + n;
        S.purse -= Math.ceil(n * CFG.buy[k] * cost);
      }
      S.purse = Math.max(CFG.purse, S.purse);
    };
  function buy(k, n = 1) {
    const price = CFG.buy[k];
    if (menu !== "shop" || S.copper < price) return;
    n = pocketIn(k, Math.min(n, Math.floor(S.copper / price), S.wares[k] || 0));
    if (!n) return;
    S.copper -= price * n;
    S.wares[k] -= n;
    S.purse += price * n;
    S.bought = true;
    emit();
  }

  // The farmer
  function farmerTalk() {
    const o = (line) => ({ line, who: "farmer", again: farmerTalk });
    if (wants.farmer() && S.farming) return collarTalk();
    if (S.farming) return neighbourTalk(person("farmer"));
    const ready = () => {
      S.farming = true;
      talk(
        "You learned farming",
        `You eat most of it, and put a tiny bit back in the ground. Then you wait, and there's more.\n\nShe'll grow carrots for the village now. Anyone who gets one with dinner is more comfortable. You can pick some yourself, and whoever follows you learns how.\n\nEvery plant takes a new seed. She put ${CFG.bringSeeds} bags in the village's storage, and the trader sells more.`,
        [["Check your teeth", save]],
      );
    };
    talk(
      "The farmer",
      "She's kneeling next to the carrots, tasting the dirt.\n\nShe holds out a carrot in one hand, and something tiny in the other. She looks from one to the other, and waits.",
      [...(got(["plantIt"]) ? [["Oh", ready]] : []), ["Leave", null]],
      { ...o(["plantIt"]), gate: true },
    );
  }
  function collarTalk() {
    talk(
      "The farmer",
      "You point at the field. You howl a little. You chase a deer that isn't there.\n\nShe understands. She shakes her head for a long time.",
      [
        [
          "Do the deer again",
          () => {
            S.collarAsk = true;
            talk(
              "The farmer",
              "She picks up a chicken, ties a ribbon around its neck, and puts it down in the carrots. She smiles at it.\n\nThen she points at the forest, and waits until you get it.",
              [
                [
                  "Oh",
                  () =>
                    talk(
                      "Dressed for the job",
                      `She'll let a wolf guard the field if it's wearing a sparkly collar. The trader sells them for ${CFG.buy.collar} copper.\n\nA wolf who's ${CFG.feral} wild or less can come as it is.`,
                      [["Give the chicken a nod", save]],
                    ),
                ],
              ],
            );
          },
        ],
      ],
      { line: ["bewareWolves"], who: "farmer", again: collarTalk },
    );
  }
  // The wildest person in the village
  const brave = () => [...workers()].sort((a, b) => b.wild - a.wild)[0];

  // What he can ask somebody to do. What they work on is up to whichever station he puts them at.
  const tell = (p) =>
    [
      ["work", p.work ? "Go back to work" : "Go and do what you're best at"],
      ["follow", "Come with me"],
      ["rest", "Take a break"],
    ]
      .filter(([j]) => j !== (WORK.includes(p.job) ? "work" : p.job))
      .map(([j, l]) => [l, () => setJob(p.id, j)]);
  // Whoever doesn't have a hut can be given an empty one by talking to them, too
  const moveIn = (p) => {
    const [hut] = freeHuts(woodsy(p) ? "forest" : "village");
    return hut && !hutOf(p) && mayLive(p, hut)
      ? [[`Give ${him(p)} the empty hut`, () => (giveHut(hut, p.id), emit())]]
      : [];
  };
  // ---------- What they want to say ----------
  // Everybody in the village has one thing to say every day. Once he understands 2 out of 3 words, he can answer, and one
  // of his two answers fits. It's what petting is for a wolf: a little more comfort for whoever it was.
  // These are when each one is true. Being hungry always comes first.
  const TRUE_NOW = {
      tent: (p) => p.tent !== null,
      wolves: (p) => p.wild < CFG.deaf && wolves().some((w) => inVillage(w) && dist(w, whereIs(p)) < 90),
      river: () => S.flood?.told > 0 && !S.flood.up,
      rain: raining,
      sleepy: () => sky() !== "light",
    },
    TRUE_TODAY = {
      cook: (p) => p.job === "cook",
      heavy: (p) => p.job === "haul",
      wild: (p) => p.wild >= CFG.deaf,
      calling: (p) => p.wild >= CFG.deaf,
      howls: () => S.townHowl,
      fur: (p) => S.peltKnown && !p.pelt,
      carrot: () => S.farming,
      fish: () => S.fishKnown,
      money: () => S.sold,
      fire: () => !!S.fire,
      needs: () => stored() < CFG.storeNight,
      thanks: (p) => p.ate === "cooked",
      beware: (p) => p.wild < CFG.deaf,
      smell: (p) => p.wild < CFG.deaf,
      sit: () => true,
      grows: () => true,
      hello: () => true,
    },
    // The same all day, and something else tomorrow
    seed = (p) => S.day + [...p.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  function sayingOf(p) {
    if (!S.cozyTown || !p || p.talked || p.misheard === S.day || merchant(p)) return null;
    const is = p.saying,
      still =
        is && (is.id === "hungry" ? p.hungry : !p.hungry && (TRUE_NOW[is.id] || TRUE_TODAY[is.id])?.(p));
    if (is?.day !== S.day || !still) {
      const now = Object.keys(TRUE_NOW).filter((k) => TRUE_NOW[k](p)),
        // What's going on right now comes up a lot more
        all = [...now, ...now, ...now, ...Object.keys(TRUE_TODAY).filter((k) => TRUE_TODAY[k](p))];
      p.saying = { day: S.day, id: p.hungry ? "hungry" : all[seed(p) % all.length] };
    }
    return SAYINGS[p.saying.id];
  }
  // more: what else he could ask them to do
  function smallTalk(p, more) {
    const q = sayingOf(p),
      can = got(q.line),
      k = { hungry: "cooked", carrot: "carrot" }[p.saying.id],
      gives = !!q.give && pocket(k) > 0,
      say1 = ([label, then], fits) => [
        inWords(label, p),
        () => {
          if (!fits) {
            p.misheard = S.day;
            return talk(nameOf(p), inWords(then, p), [["Try again tomorrow", changed(p)]]);
          }
          if (gives) {
            unpocket(k, 1);
            if (k === "cooked") Object.assign(p, { hungry: false, ate: "cooked" });
          }
          p.talked = S.chatted = true;
          const at = whereIs(p);
          pop(at.x, at.y - 28, "♥", "#ff9db0");
          pop(at.x, at.y - 40, `+${CFG.villageComfort.talk} comfort tonight`, "#ff9db0");
          talk(nameOf(p), inWords(then, p), [["Keep going", changed(p)]]);
        },
      ],
      answers = can ? [say1(gives ? q.give : q.yes, true), say1(q.no, false)] : [];
    if (seed(p) % 3 > 0) answers.reverse();
    talk(nameOf(p), inWords(q.see, p), [...answers, ...more(), [can ? "Leave" : "Shrug", changed(p)]], {
      line: q.line,
      who: p.id,
      again: () => smallTalk(p, more),
      chat: true,
    });
  }
  // Anybody else who moved here
  function neighbourTalk(p, again) {
    if (sayingOf(p)) return smallTalk(p, () => [...moveIn(p), ...tell(p)]);
    const n = again ?? nextLine(p);
    talk(
      p.name,
      p.hungry
        ? inWords(PEOPLE_TALK.hungry, p)
        : p.tent !== null
          ? `${He(p)} sleeps in a tent. ${He(p)} wouldn't mind a hut.`
          : inWords(oneBy(PEOPLE_TALK[soundOf(p)], n), p),
      [...moveIn(p), ...tell(p), ["Leave", changed(p)]],
      { line: ["hello", "thanks"], who: p.id, again: () => neighbourTalk(p, n) },
    );
  }
  // ---------- How they talk ----------
  // Everybody sounds like how wild they are: wolves pick up words, and people lose them.
  const soundOf = (b) =>
      b.dog ? "dog" : b.wild > CFG.feral ? "wild" : b.wild < CFG.deaf ? "tame" : "middle",
    // Something else every time he asks, and every day
    lines = new Map(),
    nextLine = (b) => {
      const n = lines.get(b.id) ?? S.day + b.id.length;
      lines.set(b.id, n + 1);
      return n;
    },
    oneBy = (list, n) => list[n % list.length],
    // Every wolf but the pup is an it
    inWords = (t, p) => {
      const [He1, his1] = p.human || p.id === "pup" ? [He(p), his(p)] : ["It", "its"],
        words = {
          name: low1(p),
          He: He1,
          he: low(He1),
          his: his1,
          His: his1[0].toUpperCase() + his1.slice(1),
          him: p.human || p.id === "pup" ? him(p) : "it",
        };
      return t.replace(/\{(\w+)\}/g, (_, k) => words[k]);
    };
  // The first time somebody doesn't sound like they used to
  const changed = (b) =>
    S.voiceTold || !goalsOn() || soundOf(b) === (b.human ? "tame" : "wild")
      ? save
      : () => {
          S.voiceTold = true;
          talk(
            "They're starting to sound different",
            "The tamer a wolf gets, the more it talks like the village. The wilder a person gets, the more they talk like the pack.\n\nYou can hear how somebody is doing before you look.",
            [["Keep listening", save]],
          );
        };
  function wolfTalk(b) {
    const pet1 =
      mayTouch(b) && !S.kin.includes(b)
        ? [
            ["Pet it", () => (pet(b), changed(b)())],
            ...(S.wildWolf ? [["Growl at it", () => (growlAt(b), changed(b)())]] : []),
          ]
        : [];
    if (cantHear(b))
      return talk(nameOf(b), "It's all noise. You used to know what that meant.", [["Leave", null]], {
        voice: readMixed(b.dog ? "Woof!" : "Hrrm. Wuf.", S),
      });
    const how = WOLF_TALK[soundOf(b)],
      F = S.flood,
      topic = (b.hungry && how.hungry) ||
        (F?.up && how.up) ||
        (F && !F.up && F.told > 2 && floodIn() <= 4 && how.soon) ||
          // The three he grew up with have their own things to say too
          [...(how[b.id] || []), ...how.any],
      q = oneBy(topic, nextLine(b));
    talk(
      nameOf(b),
      inWords(q.text, b),
      [...pet1, ["Leave", changed(b)]],
      q.say ? { voice: readMixed(q.say, S), from: b } : { line: q.line, from: b },
    );
  }
  function wildTalk(p) {
    const q = oneBy(PEOPLE_TALK.wildling, nextLine(p));
    if (cantHear(p)) return noise(p);
    talk(nameOf(p), inWords(q.text, p), [["Leave", changed(p)]], { voice: readMixed(q.say, S), from: p });
  }

  // Bringing the idea home
  function homeTalk(w) {
    S.home = true;
    S.nap = { x: boy().x + 9, y: boy().y + 2, up: 0, day: S.day, until: clock + 9 };
    talk(
      "Home",
      "You try to tell the wolves about the chair. The pup falls asleep on your foot halfway through.",
      [
        [
          "Scratch his ears",
          () => {
            pet(w);
            talk(
              "You learned to pet a wolf",
              "His back leg starts kicking all by itself.\n\nClick on a wolf next to you to pet it. That's comfort: anything that helps them sleep better. Today's list in the menu shows what counts tonight.",
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }

  // ---------- Crafting ----------
  // Pick something from the menu, choose a spot near you, then walk up to it and build it.
  // Telling the pack about the deer is how he gets the idea. If they can't understand him anymore, he works it out alone.
  const knowsPosts = () => S.guardKnown || S.posts.length > 0 || (!!S.farm?.seen && deaf());
  const shedKnown = () => S.stockKnown && (S.shedIdea || S.shedEarly || S.shedDone);
  // Bone ones come after bones, and nobody needs a hoe before there's a farm
  const knownTools = () => {
    const ok = { axe: true, pick: true, spear: S.taught, hoe: S.farming, pole: S.fishKnown };
    return Object.keys(TOOLS).filter((k) => ok[TOOLS[k].kind] && (TOOLS[k].tier < 2 || S.boneKnown));
  };
  const known = () => [
    ...(S.fireWarm ? ["cooked"] : []),
    ...(S.benches.length ? ["board"] : []),
    ...(S.denKnown && !S.den ? ["den"] : []),
    ...(S.floorKnown ? ["floor"] : []),
    ...(S.furKnown
      ? [
          "spot",
          ...(S.boneKnown && !S.whistle ? ["whistle"] : []),
          ...(S.fishKnown && !S.pole ? ["pole"] : []),
          ...(S.whistle ? ["necklace"] : []),
          ...(S.whistle && S.wildWolf ? ["fang"] : []),
          ...(S.tooth && knowsWood() ? ["beads"] : []),
          "bag",
        ]
      : []),
    ...(S.bedKnown ? ["bed"] : []),
    ...(S.den ? ["bunk"] : []),
    ...(S.peltKnown ? ["pelt"] : []),
    ...(S.clothKnown ? ["loom", "cloth", ...(boy().craft >= CFG.city.level.shirt ? ["shirt"] : [])] : []),
    ...(S.vestKnown ? ["vest"] : []),
    ...(S.packKnown ? ["clothbag", "toolbag"] : []),
    ...(S.toolsKnown ? knownTools() : []),
    ...(S.bellKnown ? ["bell"] : []),
    ...(S.mailKnown ? ["mailbox"] : []),
    ...(S.roomKnown
      ? [
          ...(S.furKnown ? ["furbed"] : []),
          ...(goalsOn() ? ["tree", ...(knowsWood() ? ["woodbed", "table"] : [])] : []),
          ...(goalsOn() && S.boneKnown ? ["sculpture"] : []),
        ]
      : []),
    ...(knowsWood() ? ["bench", ...(S.woodQ === 5 ? [] : ["hut"]), "chair"] : []),
    ...(S.coin && S.shopAsk && !S.stall ? ["stall"] : []),
    ...(have("lantern") ? ["lamp"] : []),
    ...(S.farming ? ["patch"] : []),
    ...(knowsPosts() ? ["post"] : []),
    ...(S.groundKnown ? ["ground"] : []),
    ...(Object.keys(S.fishLog).length ? ["dock"] : []),
    ...(S.tradeKnown && !S.stand ? ["stand"] : []),
    ...(S.stockKnown ? ["stock"] : []),
    ...(shedKnown() ? ["shed"] : []),
    ...(S.fireKnown ? ["fire"] : []),
  ];
  // What's waiting at the station he's using counts too
  const atIt = (m) => (menu === "station" ? station : sewing?.at)?.has?.[m] || 0;
  const enough = (k) => Object.entries(RECIPES[k].needs).every(([m, n]) => have(m) + atIt(m) >= n);
  // Is he in the middle of building one of these?
  const building = (k) => S.sites.some((q) => q.k === k);
  // The one he's standing next to, wherever he is
  function siteHere() {
    if (hutIn) return S.sites.find((q) => q.at?.h === hutIn.h && nearIn(HUTROOM[q.at.s], 28));
    if (down)
      return S.sites.find((q) =>
        q.k === "floor"
          ? down.f === S.den.floors.length - 1 && near(ROOM.down, 30)
          : q.at?.f === down.f && near(sitePlace(q.at), 24),
      );
    return S.sites
      .filter((q) => !q.at && q.k !== "floor" && dist(q, boy()) < 30)
      .sort((p, q) => dist(p, boy()) - dist(q, boy()))[0];
  }
  const cannot = (k) =>
    RECIPES[k].gives
      ? enough(k)
        ? null
        : "You need more materials."
      : ["den", "floor", "stall", "stand"].includes(k) && building(k)
        ? "You already started one."
        : k === "mailbox" && bothMails(building(k))
          ? "There's one on each side already."
          : CFG.room[k] && k !== "fire" && !hutIn
            ? "Go into a hut first."
            : hutIn && !CFG.room[k]
              ? "Go outside first."
              : hutIn && CFG.room[k] && !spotFor(k)
                ? abode(hutIn.h).has.bed === "oldbed" && CFG.room[k].at.includes("bed")
                  ? "This is the old man's bed. He's old, and he needs it."
                  : "There's already one in here."
                : S.den && ["bed", "bunk", "floor"].includes(k) && !down
                  ? "Go into the den first."
                  : down && S.sites.some((q) => q.at?.f === down.f && q.at.s === k)
                    ? "You already started one on this floor."
                    : down && !["bed", "bunk", "floor", "fire"].includes(k)
                      ? "There's no room for that in here."
                      : down && k === "fire" && floor().fire
                        ? "This floor already has a fire."
                        : down && k === "bunk" && floor().bunk
                          ? "You already have a bed on this floor."
                          : down && k === "bed" && !openSpots().length
                            ? "There's a bed in every spot on this floor."
                            : null;
  // Where a little bed could go on this floor
  const openSpots = () =>
    ROOM.spots
      .map((_, i) => i)
      .filter(
        (s) => ![...S.beds, ...S.sites.map((q) => q.at || {})].some((q) => q.f === down.f && q.s === s),
      );
  // What's still missing from whatever he's building
  const lacking = (site) =>
    Object.fromEntries(
      Object.entries(RECIPES[site.k].needs)
        .map(([m, n]) => [m, n - (site.has[m] || 0)])
        .filter(([, n]) => n > 0),
    );
  // Put in everything he has for it, from his pockets and this side's storage
  function feed(site) {
    if (!site || sideOf(site) !== here()) return 0;
    let n = 0;
    for (const [m, need] of Object.entries(lacking(site))) {
      const part = Math.min(need, have(m));
      if (!part) continue;
      use(m, part);
      site.has[m] = (site.has[m] || 0) + part;
      n += part;
    }
    if (n) pop(site.x, site.y - 26, `+${n}`, "#e0b98a");
    return n;
  }
  // What's wrong with this spot, or null if it's fine. He can build over trees and bushes once he's harvested them, but
  // never over stones or the pile.
  function problem(p) {
    if (p.den) return openSpots().includes(p.s) ? null : "There's already a bed there";
    const { where = "any", big = 0 } = RECIPES[p.k],
      across = inVillage(p),
      bank = riverX(p.y);
    if (where === "bank") {
      const far = across ? p.x - bank - RW : bank - p.x;
      if (far < 15 || far > 34) return "It has to be right next to the river";
      if (Math.abs(p.y - BR) < 40) return "Too close to the bridge";
    } else if (p.x > bank - 22 - big && p.x < bank + RW + 20 + big) return "Too close to the water";
    if (S.docks.some((q) => dist(q, p) < 36 + big)) return "Something's in the way";
    const edge = 22 + big;
    if (p.x < X0 + edge || p.x > X1 - edge || p.y < 40 + big || p.y > HH - edge)
      return "Nobody could get to it";
    const pile = (wide, tall) => Math.hypot((p.x - DEN.x) / wide, (p.y - DEN.y) / tall) < 1;
    if (where === "in")
      return !pile(46, 28) ? "It goes in the pile" : onBed(p, 27, 12) ? "There's already a bed there" : null;
    if (!across && where === "village") return "That belongs in the village";
    if (
      p.k === "mailbox" &&
      [...S.mails, ...S.sites.filter((q) => q.k === p.k)].some((q) => inVillage(q) === across)
    )
      return "There's already a mailbox on this side";
    if (across && where === "forest") return "That belongs in the forest";
    if (p.k === "stand" && dist(p, { x: riverX(BR), y: BR }) > CFG.trade.near)
      return "Too far from the bridge";
    if (pile(62 + big, 42 + big)) return "Not on the pile";
    if (dist(p, boy()) < 13 + big / 2) return "You're standing there";
    if (across) {
      if (dist(p, FIRE) < 44 + big) return "Too close to the fire";
      if (homes.some((h) => Math.abs(h.x - p.x) < 34 + big && p.y > h.y - 52 && p.y < h.y + 34 + big))
        return "Something's in the way";
      if (p.x > 728 - big && p.x < 824 + big && p.y > 350 && p.y < 392 + big * 2) return "Not on the carrots";
      if (dist(p, HUNTER) < 26 + big) return "Somebody stands there";
      if (dist(p, STORE) < 34 + big || dist(p, MAN) < 30 + big) return "Something's in the way";
    }
    if (S.spots.some((q) => Math.abs(q.x - p.x) < 26 + big && Math.abs(q.y - p.y) < 20 + big))
      return "Something's in the way";
    if (S.patches.some((q) => Math.abs(q.x - p.x) < 30 + big && Math.abs(q.y - p.y) < 22 + big))
      return "Not on the plot";
    if (rocks.some((t) => dist(t, p) < 17 + big)) return "Not on the stones";
    const planted = S.planted.filter((q) => !q.gone);
    if (blocks().some((o) => !planted.some((q) => q.x === o.x && q.y === o.y) && dist(o, p) < o.r + 22 + big))
      return "Something's in the way";
    const { tree, bush } = under(p);
    if (tree.some((i) => S.cut[i] !== S.day))
      return S.axe ? "Chop down the tree first" : "There's a tree in the way";
    if (bush.some((i) => !bare(i))) return "Pick the berries first";
    return null;
  }
  // The trees and bushes he'd be building on top of
  const under = (p) => {
    const far = 17 + (RECIPES[p.k].big || 0),
      hit = (list) => list.flatMap((t, i) => (!t.gone && dist(t, p) < far ? [i] : []));
    return { tree: hit(trees), bush: hit(bushes) };
  };
  // They don't grow back after that
  function clearGround(p) {
    const { tree, bush } = under(p),
      wild = bushes.length - S.planted.length;
    for (const i of tree) {
      trees[i].gone = true;
      S.gone.push(i);
    }
    for (const i of bush) {
      bushes[i].gone = true;
      if (i < wild) S.goneBush.push(i);
      else S.planted[i - wild].gone = true;
    }
  }
  // How many he can make right now: what he has for it, and room for what comes out
  // Without a hauler he only gets one stack's worth out of storage, so the rest has to be on him.
  const canMake = (k) => {
    const { needs } = RECIPES[k],
      most = (of) => Math.min(...Object.entries(needs).map(([q, n]) => Math.floor(of(q) / n))),
      all = most((q) => have(q) + atIt(q));
    return helpAt(station)
      ? all
      : Math.min(
          all,
          Math.max(
            unitsOf(k),
            most((q) => pocket(q) + atIt(q)),
          ),
        );
  };
  function make(k, n) {
    if (menu !== (RECIPES[k].gives ? "station" : "craft") || !known().includes(k) || cannot(k)) return;
    if (RECIPES[k].gives) {
      closeMenu();
      sitAt(station);
      sitting = working = false;
      rocking = null;
      sewing = {
        k,
        t: 0,
        of: timeFor(k),
        n: Math.max(1, Math.min(canMake(k), n | 0 || 1)),
        made: 0,
        got: 0, // how many came out of that, because a log is a few boards
        mine: 0, // how many of what's lying at the station are the ones he just made
        wait: "", // what he's waiting for a hauler to do: "take" the stack, or "bring" what the next one needs
        from: 0, // how many were done when he last did that himself
        at: station,
      };
      return;
    }
    const me = boy();
    menu = null;
    keys = {};
    // Most things in the den only have one place to go. The den itself is always the pile.
    const only =
      k === "den"
        ? { x: DEN.x, y: DEN.y + 6 }
        : k === "floor"
          ? { x: DOOR.x, y: DOOR.y }
          : hutIn
            ? { ...doorOf(abode(hutIn.h)), at: { h: hutIn.h, s: spotFor(k) } }
            : down && k !== "bed" && { x: DOOR.x, y: DOOR.y, at: { f: down.f, s: k } };
    if (only) {
      startSite({ k, ...only });
      if (k === "den" && !atPile()) toast("Bring everything for the den to the pile.");
      if (k === "floor") toast("Bring everything for it to the corner of the room.");
      if (hutIn && only.at)
        toast(`Walk over to the spot for the ${low(RECIPES[k].name)}, and put it together.`);
      save();
      return emit();
    }
    if (down) {
      placing = { k, den: true, ...denAt(down) };
      moveSpot(placing.x, placing.y);
      return emit();
    }
    // Start on a spot that works, if there is one
    placing = { k, x: me.x + me.f * 30, y: me.y + 6 };
    for (let r = 18; r <= CFG.placeRange && problem(placing); r += 6)
      for (let a = 0; a < 6.28; a += 0.2) {
        const p = { k, x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r };
        if (problem(p)) continue;
        Object.assign(placing, p);
        break;
      }
    emit();
  }
  function moveSpot(x, y) {
    if (placing.den) {
      const a = denAt({ x: 20, y: 44 }),
        b = denAt({ x: ROOM.w - 20, y: ROOM.h - 8 });
      placing.x = Math.max(a.x, Math.min(b.x, x));
      placing.y = Math.max(a.y, Math.min(b.y, y));
      const far = (i) => dist(denAt(ROOM.spots[i]), placing);
      placing.s = openSpots().sort((a, b) => far(a) - far(b))[0];
      return;
    }
    const me = boy(),
      d = Math.hypot(x - me.x, y - me.y),
      k = Math.min(1, CFG.placeRange / (d || 1));
    placing.x = me.x + (x - me.x) * k;
    placing.y = me.y + (y - me.y) * k;
  }
  function place(yes) {
    if (!placing || (yes && problem(placing))) return;
    const p = placing;
    placing = null;
    keys = {};
    if (yes) {
      if (p.den) startSite({ k: p.k, x: DOOR.x, y: DOOR.y, at: { f: down.f, s: p.s } });
      else {
        clearGround(p);
        startSite({ k: p.k, x: p.x, y: p.y });
      }
      save();
    }
    emit();
  }
  let siteN = 0;
  function startSite(q) {
    S.sites.push({ id: `c${S.day}-${Date.now() % 1e7}-${siteN++}`, ...q, work: 0, has: {} });
  }
  function takeApart(id) {
    const site = S.sites.find((q) => q.id === id);
    // What came out of the stockpile goes back in there. Only what was brought to it goes to him.
    const extra = Object.fromEntries(
      Object.entries(site?.has || {})
        .map(([k, n]) => [k, n - (site.own?.[k] || 0) - (site.out?.[k] || 0)])
        .filter(([, n]) => n > 0),
    );
    if (!site || !takeBack(extra)) return emit();
    if (site.up) reopen(site);
    if (working === site) working = false;
    S.sites = S.sites.filter((q) => q !== site);
    toast(site.up ? `${site.name} is open again.` : "You took it apart and kept everything.");
    save();
    emit();
  }
  // ---------- Destroying things ----------
  // Everything he built on this side of the river, on this floor of the den, or in this hut:
  // { id, k, name, x, y, info: what's worth knowing first, inside: what's in it, stays: why it can't go, gone() }
  const halfOf = (k) =>
    Object.fromEntries(
      Object.entries(RECIPES[k].needs)
        .map(([m, n]) => [m, k === "lamp" ? n : Math.floor(n / 2)])
        .filter(([, n]) => n > 0),
    );
  // Whoever worked there looks for another place, or goes back to what they do best
  function quit(id, home) {
    for (const o of crewOf(id)) {
      if (o.mat) dropMat(o);
      Object.assign(o, { work: null, pair: null, sn: 0 });
      if (home && o.job === id.split("|")[0].replace("post", "guard").replace("shop", "trade"))
        setJob(o.id, ownJob(o) || "rest");
    }
  }
  const onlySome = (o) => Object.fromEntries(Object.entries(o).filter(([, n]) => n > 0)),
    // Everything at a station, what's done first
    stocked = (q) => {
      const o = { ...(q.out || {}) };
      for (const [k, n] of Object.entries(q.has || {})) o[k] = (o[k] || 0) + n;
      return onlySome(o);
    },
    has = (o) => (Object.keys(o).length ? `${list(o)} in it` : "");
  function builtHere() {
    const out = [],
      add = (k, key, at, gone, more = {}) =>
        out.push({
          id: `${k}|${key}`,
          k,
          name: RECIPES[k].name,
          x: at.x,
          y: at.y,
          gone,
          inside: {},
          ...more,
        });
    if (hutIn) {
      const q = abode(hutIn.h);
      for (const [s, k] of Object.entries(q.has))
        if (RECIPES[k]) add(k, s, boy(), () => delete q.has[s], { near: true });
      return out;
    }
    if (down) {
      const f = down.f,
        o = floor();
      if (o.fire) add("fire", "den", boy(), () => (o.fire = null), { near: true, inside: stocked(o.fire) });
      if (o.bunk) add("bunk", "den", boy(), () => (o.bunk = false), { near: true });
      S.beds.forEach((q, i) => {
        if (q.f !== f) return;
        const w = wolves()[i];
        add("bed", `${q.f}-${q.s}`, boy(), () => (S.beds = S.beds.filter((p) => p !== q)), {
          near: true,
          info: w ? `${w.name} sleeps in it` : "",
        });
      });
      return out;
    }
    const side = here(),
      mine = (q) => q && sideOf(q) === side,
      drop = (name, q) => () => (S[name] = S[name].filter((o) => o !== q)),
      each = (name, k, more = () => ({})) => {
        for (const q of S[name].filter(mine)) add(k, flat(q), q, drop(name, q), more(q));
      };
    S.huts.forEach((q, i) => {
      if (!mine(q)) return;
      const p = [...S.people, ...S.kin].find((o) => o.id === q.who),
        // What's inside gets destroyed with it. What was only half built in there comes back whole.
        half = {};
      for (const k of Object.values(q.has || {}))
        for (const [m, n] of Object.entries(RECIPES[k] ? halfOf(k) : {})) half[m] = (half[m] || 0) + n;
      for (const c of S.sites)
        if (c.at?.h === "h" + i) for (const [m, n] of Object.entries(c.has)) half[m] = (half[m] || 0) + n;
      const villager = p && S.people.includes(p);
      add(
        "hut",
        flat(q),
        q,
        () => {
          S.huts = S.huts.filter((o) => o !== q);
          S.sites = S.sites.filter((c) => c.at?.h !== "h" + i);
          for (const c of S.sites) {
            const n = c.at?.h?.[0] === "h" ? +c.at.h.slice(1) : -1;
            if (n > i) c.at.h = "h" + (n - 1);
          }
          if (villager && !hutOf(p)) {
            if (inVillage(q)) pitch(p);
            note(`${p.name} ${inVillage(q) ? "is back in a tent" : "sleeps in the grass again"}.`);
          }
        },
        {
          info: [
            p
              ? `${p.name} lives here${villager ? `, and goes back to ${inVillage(q) ? "a tent" : "the grass"}` : ""}`
              : q.mine
                ? "It's yours"
                : "",
            Object.keys(q.has || {}).length ? "Everything inside goes too" : "",
          ]
            .filter(Boolean)
            .join(". "),
          extra: half,
          stays:
            villager && inVillage(q) && !tentRoom()
              ? `All ${CFG.tents} tents are taken, so ${low1(p)} has nowhere to go`
              : "",
        },
      );
    });
    for (const f of ownFires().filter(mine)) {
      const main = f === S.fire;
      add(
        "fire",
        flat(f),
        f,
        () => {
          S.fires = S.fires.filter((o) => o !== f);
          if (!main) return;
          // The cook moves on to the next one
          S.fire = S.fires.find(inForest) || null;
          S.fires = S.fires.filter((o) => o !== S.fire);
        },
        { inside: stocked(f) },
      );
    }
    if (!S.den)
      for (const q of S.beds.filter(mine)) {
        const w = wolves()[S.beds.indexOf(q)];
        add("bed", flat(q), q, drop("beds", q), { info: w ? `${w.name} sleeps in it` : "" });
      }
    for (const q of ownChairs().filter(mine))
      add("chair", flat(q), q, () => {
        const left = ownChairs().filter((o) => o !== q);
        S.chair = left[0] || null;
        S.chairs = left.slice(1);
      });
    each("lamps", "lamp");
    const crewed = (name, k, inside) =>
      each(name, k, (q) => ({
        inside: onlySome(inside(q)),
        gone: () => {
          quit(`${k}|${flat(q)}`);
          S[name] = S[name].filter((o) => o !== q);
        },
      }));
    crewed("spots", "spot", stocked);
    crewed("looms", "loom", stocked);
    crewed("benches", "bench", stocked);
    crewed("patches", "patch", (q) => {
      // Whatever is ready to pick comes along
      const ripe = {};
      q.plots.forEach((n, n1) => {
        if (n === 3) ripe[grown(q, n1)] = (ripe[grown(q, n1)] || 0) + 1;
      });
      return ripe;
    });
    for (const q of S.stores.filter((o) => mine(o) && !o.up)) {
      const now = layout(side).find((o) => o.id === q.id);
      add(
        q.shed ? "shed" : "stock",
        q.id,
        q,
        () => {
          const all = { ...now.has };
          for (const [k, n] of Object.entries(all)) S[key(side, k)] -= n;
          S.stores = S.stores.filter((o) => o.id !== q.id);
          // Into the other storage first. Only the rest is for him.
          if (places(side).length) for (const k of Object.keys(all)) all[k] -= shelve(side, k, all[k]);
          return onlySome(all);
        },
        {
          name: now.name,
          info:
            has(onlySome(now.has)) &&
            `${has(onlySome(now.has))}. It moves to your other storage, if there's room`,
        },
      );
    }
    for (const q of S.docks.filter(mine))
      add("dock", q.id, q, () => (quit(`dock|${q.id}`), (S.docks = S.docks.filter((o) => o !== q))));
    for (const q of S.grounds.filter(mine))
      add("ground", q.id, q, () => (quit(`ground|${q.id}`), (S.grounds = S.grounds.filter((o) => o !== q))));
    for (const q of S.posts.filter(mine))
      add("post", q.id, q, () => {
        const w = guardAt(q);
        if (w) setJob(w.id, ownJob(w) || "rest");
        S.posts = S.posts.filter((o) => o !== q);
      });
    each("mails", "mailbox");
    each("bells", "bell");
    if (mine(S.stall))
      add("stall", "village", S.stall, () => (quit("shop|village", true), (S.stall = null)), {
        stays: S.running ? "Finish running the shop first" : "",
      });
    if (mine(S.stand)) add("stand", "forest", S.stand, () => (quit("shop|forest", true), (S.stand = null)));
    return out.sort((p, q) => dist(p, boy()) - dist(q, boy()));
  }
  // Which way to walk
  function wayTo(q) {
    const me = boy(),
      d = dist(q, me);
    if (q.near) return "";
    if (d < 70) return "Right here";
    const ns = Math.abs(q.y - me.y) > d * 0.4 ? (q.y < me.y ? "north" : "south") : "",
      ew = Math.abs(q.x - me.x) > d * 0.4 ? (q.x < me.x ? "west" : "east") : "";
    return `${d < 260 ? "Close by" : "Far away"}, to the ${ns}${ew}`;
  }
  const backFrom = (q) => {
    const all = halfOf(q.k);
    for (const o of [q.inside, q.extra || {}])
      for (const [k, n] of Object.entries(o)) all[k] = (all[k] || 0) + n;
    return all;
  };
  const builtRows = () =>
    builtHere().map((q) => {
      const back = backFrom(q);
      return {
        id: q.id,
        name: q.name,
        info: [wayTo(q), q.info || has(q.inside)].filter(Boolean).join(". "),
        back: Object.keys(back).length ? `Gives back ${list(back)}.` : "Nothing comes back.",
        stays: q.stays || "",
      };
    });
  function startWreck(id) {
    const q = builtHere().find((o) => o.id === id);
    if (!q || q.stays) return toast(q?.stays || "It isn't here anymore.");
    if (menu) closeMenu();
    sitting = working = lying = false;
    rocking = null;
    wreck = { id, t: 0, name: q.name };
    emit();
  }
  function wrecking(dt) {
    wreck.t += dt;
    if (wreck.t < CFG.wreck) return;
    const q = builtHere().find((o) => o.id === wreck.id);
    wreck = null;
    if (!q || q.stays) return;
    const back = backFrom(q);
    if (rocking) rocking = null;
    const rest = q.gone();
    if (["stock", "shed"].includes(q.k))
      for (const [k, n] of Object.entries(rest)) back[k] = (back[k] || 0) + n;
    // Into his pockets, and then onto the ground
    const me = boy(),
      fell1 = {};
    for (const [k, n] of Object.entries(back)) {
      const mine = Math.min(n, fits(k));
      if (mine > 0) S.pocket[k] = pocket(k) + mine;
      if (n - mine < 1) continue;
      fell1[k] = n - mine;
      if (k === "log") dropLogs(me, n - mine);
      else dropAt(k, n - mine);
    }
    sfx("done");
    if (Object.keys(back).length) pop(me.x, me.y - 28, list(back, "+"), "#e0b98a");
    toast(
      `You destroyed the ${low(q.name)}.${Object.keys(fell1).length ? ` ${list(fell1)} fell on the ground${hutIn || down ? " outside the door" : ""}.` : ""}`,
    );
    save();
    emit();
  }
  function build(dt) {
    const site = working; // the one he's building
    if (!S.sites.includes(site) || dist(site, boy()) > 34 || Object.keys(lacking(site)).length)
      return (working = false);
    const him = person("man"),
      helping = S.woodQ === 6 && site.k === "hut" && him && dist(him, site) < 60;
    site.work += dt * strength() * handy(boy()) * (helping ? CFG.withHim : 1);
    spend(dt * CFG.cost.build);
    if (site.work < RECIPES[site.k].work) return;
    working = false;
    woodwork(CFG.buildGain);
    built(site);
  }
  // Something is done. who is the crafter who built it, if it wasn't him
  function built(site, who) {
    const told = (t) => note(who ? t.replace("You built", `${who.name} built`) : t);
    S.sites = S.sites.filter((q) => q !== site);
    sfxAt("done", site);
    if (S.woodQ === 6 && site.k === "hut" && inVillage(site)) S.woodQ = 7;
    if (site.k === "den") digDen();
    else if (site.k === "floor") {
      S.den.floors.push({ fire: null, bunk: false });
      told("You dug another floor for the den.");
    } else if (site.k === "bunk") {
      S.den.floors[site.at.f].bunk = true;
      told("You built yourself a bed in the den.");
    } else if (site.at?.h) {
      const { has } = abode(site.at.h),
        old = has[site.at.s];
      // Whatever was there before gets taken apart
      let lost = 0;
      if (old) for (const [m, n] of Object.entries(RECIPES[old].needs)) lost += giveBack(m, n);
      if (lost) toast("There wasn't room to keep everything from the old one.");
      has[site.at.s] = site.k;
      toast(`You built a ${low(RECIPES[site.k].name)}.`);
      const q = abode(site.at.h);
      if (site.at.s === "bed" && q.hut && !q.hut.who && !q.hut.mine) scene = () => hutList(q.hut);
      if (S.cozyTown && !S.wildTown) cozyBuilt(abode(site.at.h).who, site.k);
    } else if (site.k === "mailbox") {
      S.mails.push({ x: site.x, y: site.y });
      const side = sideOf(site);
      // The new one starts out with the same orders as the other one
      if (bothMails() && mailAt(side).length < 2)
        S.standing[side] = structuredClone(S.standing[otherSide(side)]);
      told(
        bothMails()
          ? `You built a mailbox in the ${side}. Each one has its own standing orders now, for its own side.`
          : "You built a mailbox.",
      );
    } else if (site.k === "bell") {
      S.bells.push({ x: site.x, y: site.y });
      told("You built a dinner bell. Ring it after sunset.");
    } else if (site.k === "hut") {
      const side = sideOf(site),
        // The first one in the forest is his own idea, so it's his until he gives it to somebody
        mine = side === "forest" && !S.huts.some(inForest),
        hut = { x: site.x, y: site.y, who: null, mine },
        waits = !mine && wantHut(side).length;
      S.huts.push(hut);
      told(
        mine
          ? "You built a hut in the forest. It's yours."
          : `You built a hut in the ${side}.${waits ? " You decide who lives in it." : ""}`,
      );
      if (waits && !who) askHut = hut;
      settle();
    } else if (site.k === "bed") {
      S.beds.push(site.at ? { ...site.at } : { x: site.x, y: site.y });
      claimed();
    } else if (site.k === "stall") {
      S.stall = { x: site.x, y: site.y };
      told("You built the trader a shop.");
    } else if (site.k === "bench") {
      S.benches.push({ x: site.x, y: site.y });
      told(S.woodQ === 3 ? "You built a workbench." : "You built a workbench. Bring it some logs.");
    } else if (site.k === "spot") {
      S.spots.push({ x: site.x, y: site.y });
      told("You built a crafting spot.");
    } else if (site.k === "loom") {
      S.looms.push({ x: site.x, y: site.y });
      told("You built a loom.");
    } else if (site.k === "chair") {
      if (S.chair) S.chairs.push({ x: site.x, y: site.y });
      else S.chair = { x: site.x, y: site.y };
      told(S.chairs.length ? "You built another rocking chair." : "You built your own rocking chair.");
    } else if (site.k === "bush") {
      // Started before he could plant carrots
      const b = { x: site.x, y: site.y, day: S.day };
      S.planted.push(b);
      bushes.push({ ...b, r: 6 });
      told("You planted a raspberry bush.");
    } else if (site.k === "post") {
      const q = { id: "g" + S.day + "-" + (Date.now() % 1e6), x: site.x, y: site.y };
      S.posts.push(q);
      told("You built a guard post.");
      if (!hands().some((b) => b.guard >= 1))
        toast("Have somebody follow you, and guard here together for one night.");
    } else if (site.k === "stand") {
      S.stand = { x: site.x, y: site.y };
      told("You built a trading hut. Now somebody has to run it.");
    } else if (site.k === "ground") {
      const q = { id: "u" + S.day + "-" + (Date.now() % 1e6), x: site.x, y: site.y };
      S.grounds.push(q);
      told("You built a hunting spot. Pick two hunters for it.");
    } else if (site.k === "dock") {
      S.docks.push({ id: "d" + S.day + "-" + (Date.now() % 1e6), x: site.x, y: site.y });
      told("You built a fishing spot. There's room for two.");
    } else if (site.k === "patch") {
      const q = { x: site.x, y: site.y, plots: Array(CFG.patch).fill(0), eaten: 0, seed: site.seed || null },
        pick = () => farmTalk(`patch|${flat(q)}`);
      S.patches.push(q);
      told("You dug a plot. Pick what grows in it.");
      scene = pick;
      if (!S.bone && inForest(site) && by("pup"))
        leaveWord("dig", by("pup"), { x: site.x + 28, y: site.y + 5 });
    } else if (site.k === "lamp") {
      S.lamps.push({ x: site.x, y: site.y });
      told(
        nearLamp()
          ? "The lantern lights up the pile. Nobody is scared of it."
          : "The lantern is lit, but the pile is too far away.",
      );
    } else if (site.up) {
      reopen(site, true);
      S.shedDone = true;
      told(
        `You built a storehouse out of ${low(site.name)}. It has ${CFG.shed} slots, and everything is still in it.`,
      );
    } else if (site.k === "stock" || site.k === "shed") {
      if (site.k === "shed") S.shedDone = true;
      const shed = site.k === "shed",
        q = { id: "s" + S.day + "-" + (Date.now() % 1e6), x: site.x, y: site.y, keep: { ...ALL } };
      S.stores.push(shed ? { ...q, shed } : q);
      if (shed) told(`You built a storehouse. It has ${CFG.shed} slots.`);
      else told(inVillage(site) ? "You built the village a stockpile." : "You built a stockpile.");
      if (inVillage(site) && !S.townStock) {
        S.townStock = true;
        leaveWord("stock");
      }
    } else {
      const f = { x: site.x, y: site.y, has: {}, out: {}, left: 0, of: 1 };
      if (site.at) {
        S.den.floors[site.at.f].fire = f;
        told("You built a fire in the den.");
        if (wolves().some((w) => !likesFire(w)))
          toast("Any wolf who's scared of fire won't sleep on this floor.");
        return save();
      }
      if (S.fire || !inForest(f)) S.fires.push(f);
      else S.fire = f;
      told(S.fires.length ? "You built another fire." : "You built a fire. The wolves run from it.");
      if (f === nearFire()) toast("Its light reaches the pile. Use the fire to teach them it's safe.");
    }
    save();
  }

  // The pile turns into the den, and everybody's bed goes inside
  function digDen() {
    const extra = Math.max(0, S.beds.length - 9);
    S.beds = S.beds.slice(0, 9).map((_, s) => ({ f: 0, s }));
    if (extra) giveBack("fur", extra * CFG.furs);
    S.den = { floors: [{ fire: null, bunk: false }] };
    note("You built the den. Go in first, or nobody will.");
    clearDoor();
  }
  // Nobody gets stuck in the wall
  function clearDoor() {
    const me = boy();
    if (dist(me, DEN) < 60) Object.assign(me, { x: DOOR.x, y: DOOR.y + 5 });
    wolves().forEach((w, i) => {
      if (dist(w, DEN) < 60) Object.assign(w, safe(w, slot(i + 1, true)), { lie: false });
    });
  }
  // Chopping down a tree takes a moment. It grows back by morning, unless you build on the stump.
  function chopping(dt) {
    chop.t += (dt * strength() * handy(boy()) * withTool(boy(), "axe")) / CFG.tools[1];
    if (chop.t < CFG.chop) return;
    const t = trees[chop.i];
    S.cut[chop.i] = S.day;
    chop = null;
    sfx("timber");
    spend(2);
    // It goes in his pocket if there's room. If not, it stays where it fell
    const got = pocketIn("log", 1);
    if (!got) dropLogs(t, 1);
    pop(t.x, t.y - 20, got ? "+1 log" : "timber", "#e0b98a");
    if (knowsWood()) return woodwork(CFG.woodGain);
    improve("craft", CFG.woodLesson);
    if (S.woodQ === 2) S.chopped = true;
  }

  // ---------- Woodworking ----------
  // The better somebody is at it, the faster it goes, and the more boards they get out of a log
  const handy = (b) => 1 + 0.25 * Math.max(0, lv(b, "craft") - 1),
    boards = (b) => CFG.sawn + Math.max(0, Math.floor(lv(b, "craft") + 1e-6) - 1);
  function woodwork(gain) {
    improve("craft", gain);
    teach("craft", gain / CFG.woodGain);
  }
  // ---------- The place is the job ----------
  // Every station has room for a few, and whoever belongs there does that work. b.work is their place: which station,
  // and what they do there. They keep it while they follow him or rest. Anybody without one does what they're best at.
  const flat = (q) => `${Math.round(q.x)},${Math.round(q.y)}`,
    WORKS = {
      fire: fireOf,
      spot: (k) => S.spots.find((q) => flat(q) === k),
      bench: (k) => S.benches.find((q) => flat(q) === k),
      loom: (k) => S.looms.find((q) => flat(q) === k),
      patch: (k) => S.patches.find((q) => flat(q) === k),
      field: () => S.farm && S.farming && FIELD,
      post: (k) => S.posts.find((q) => q.id === k),
      ground: (k) => S.grounds.find((q) => q.id === k),
      dock: (k) => S.docks.find((q) => q.id === k),
      shop: (k) => shopOf(k),
      // One team for each side of the river, and it's the same at every stockpile. This is the closest one to him.
      store: (side) =>
        SIDES.includes(side) && places(side).length
          ? places(side)
              .map((q) => (q.id === "house" ? STORE : S.stores.find((o) => o.id === q.id)))
              .filter(Boolean)
              .sort((a, b) => dist(a, boy()) - dist(b, boy()))[0]
          : null,
    },
    teamRoom = (side) => {
      const more = allPlaces(side).length - 1;
      return Object.fromEntries(Object.entries(CFG.crew.store).map(([job, n]) => [job, n + more]));
    },
    findWork = (id) => {
      const [kind, k] = (id || "").split("|"),
        q = WORKS[kind]?.(k);
      return q
        ? { id, kind, k, q, side: sideOf(q), jobs: kind === "store" ? teamRoom(k) : CFG.crew[kind] }
        : null;
    },
    workOf = (b) => (b.work ? findWork(b.work.id) : null),
    crewOf = (id, job) => hands().filter((b) => b.work?.id === id && (!job || b.work.job === job)),
    workName = (w) =>
      ({
        fire: w.side === "village" ? "the town fire" : "your fire",
        spot: "the crafting spot",
        bench: "the workbench",
        loom: "the loom",
        patch: seedOf(w.q) ? `your ${CROPS[seedOf(w.q)].name}` : "your plot",
        field: "the farmer's field",
        post: "the guard post",
        ground: "the hunting spot",
        dock: "the fishing spot",
        shop: w.side === "village" ? "the shop" : "the trading hut",
        store: `the ${w.side}'s storage`,
      })[w.kind],
    // Every station where somebody could do one kind of work
    worksFor = (job) =>
      ({
        cook: () => ["fire|village", ...(S.fire ? ["fire|forest"] : [])],
        craft: () => [
          ...S.benches.map((q) => `bench|${flat(q)}`),
          ...S.spots.map((q) => `spot|${flat(q)}`),
          ...S.looms.map((q) => `loom|${flat(q)}`),
        ],
        farm: () => [...(S.farm && S.farming ? ["field|"] : []), ...S.patches.map((q) => `patch|${flat(q)}`)],
        haul: () => SIDES.map((side) => `store|${side}`).filter(findWork),
        scav: () => SIDES.map((side) => `store|${side}`).filter(findWork),
        fish: () => S.docks.map((q) => `dock|${q.id}`),
      })[job];
  const sitesFor = (job) => (worksFor(job)?.() || []).map(findWork);
  function belong(b, id, job) {
    if (!id) b.work = null;
    else if (b.work?.id !== id || b.work.job !== job) b.work = { id, job };
  }
  // Somebody has work to do but no station: they find one by themselves. Hunting, hauling, scavenging and farming can
  // be done anywhere, as long as it's what they're best at.
  function findPlace(b) {
    const { job } = b;
    if (!WORK.includes(job)) return;
    if (job === "guard") return belong(b, b.post && `post|${b.post}`, job);
    if (job === "trade") return belong(b, `shop|${tradeSide(b)}`, job);
    if (job === "hunt") return belong(b, b.pair && `ground|${b.pair}`, job);
    const w = workOf(b),
      own = job === ownJob(b);
    if (w && b.work.job === job && mySides(b).includes(w.side)) return;
    b.work = null;
    if (own && job === "farm") return;
    const free = (q) => crewOf(q.id, job).length < q.jobs[job],
      home = mySide(b),
      best = sitesFor(job)
        .filter((q) => mySides(b).includes(q.side))
        .sort(
          (p, q) =>
            free(q) - free(p) ||
            crewOf(p.id, job).length - crewOf(q.id, job).length ||
            (q.side === home) - (p.side === home),
        )[0];
    if (best && (free(best) || !own)) belong(b, best.id, job);
  }
  // ---------- Teaching each other ----------
  // Whoever is better at a station teaches everybody else there, twice as fast. Somebody who can't do the work yet can
  // go there too, as long as there's somebody to learn from. They stay close and watch, and they don't cost anything.
  const skillsOf = (job) => (job === "hunt" ? ["track", "kill"] : [job]),
    able = (b, job) => (job === "hunt" && !b.human) || skillsOf(job).every((k) => b[k] >= 1),
    novice = (b) => !!b.work && b.job === b.work.job && !able(b, b.job),
    others = (b, { id, job } = b.work || {}) => (id ? crewOf(id, job).filter((o) => o !== b) : []),
    onTheJob = (b) => !!b.work && b.job === b.work.job && !b.with && !cantHear(b) && task(b) === b.job,
    // Their name in the middle of a sentence
    calledIn = (q) => (q.human ? low1(q) : low(q.name)),
    // Who could teach them there. Whoever is working right now comes first, and then whoever is best at it.
    teachers = (b, w = b.work) =>
      others(b, w)
        .filter((o) => able(o, w.job) && getAlong(b, o))
        .sort((p, q) => onTheJob(q) - onTheJob(p) || level(q, w.job) - level(p, w.job)),
    // The boy has to teach the first wolf and the first person himself. After that, it spreads.
    kindOf = (b) => (b.human ? "person" : "wolf"),
    spreads = (b, job) =>
      S.spread.includes(`${kindOf(b)}|${job}`) ||
      hands().some((o) => !!o.human === !!b.human && able(o, job));
  function keepSpread() {
    for (const b of hands())
      for (const job of WORK) {
        const id = `${kindOf(b)}|${job}`;
        if ((able(b, job) || b.forgot?.[job] >= 1) && !S.spread.includes(id)) S.spread.push(id);
      }
  }
  // Somebody just did something at their station. Whoever is learning there sees it, and a wolf and a person who work
  // together both get a little closer to the middle.
  function workedAt(b, k, g) {
    if (!b.work || b.job !== b.work.job || novice(b)) return;
    for (const o of others(b)) {
      const learning = novice(o) && task(o) === "learn" && dist(o, b) < CFG.pair.near;
      if (!learning && !(b.job === "hunt" ? helpFrom(b) === o : onTheJob(o))) continue;
      if (!!o.human !== !!b.human && !isKin(b) && !isKin(o)) b.along = o.along = S.day;
      if (learning && skillsOf(b.job).includes(k) && o[k] < lv(b, k)) {
        S.passed = true;
        practice(o, k, g);
      }
    }
  }
  // Is somebody better working at the same station?
  const taughtBy = (b, k) =>
    b.work && b.job === b.work.job && b.work.job !== "hunt" && skillsOf(b.job).includes(k)
      ? others(b).some((o) => lv(o, k) > b[k] && onTheJob(o))
      : false;
  // Where somebody stands while they learn: right behind their teacher, or at the station until there's one
  function lessonSpot(b) {
    const w = workOf(b),
      [o] = teachers(b),
      n = others(b).filter((q) => novice(q) && q.id < b.id).length;
    if (
      o &&
      onTheJob(o) &&
      mySides(b).includes(sideOf(o)) &&
      (!o.human || inForest(o) === inForest(w.q) || o.out)
    )
      return { x: o.x - o.f * (20 + n * 14), y: o.y + 7 + (n % 2) * 8, o };
    return { x: w.q.x - 30 - n * 14, y: w.q.y + 10 + (n % 2) * 8, o: null };
  }
  // Where somebody is at night
  const abedAt = (p) =>
    isKin(p)
      ? S.den
        ? denSpot(p)
          ? "Asleep in the den"
          : "Asleep in the grass"
        : "Asleep in the pile"
      : outdoors(p)
        ? "Asleep in the grass"
        : "Home until morning";
  const TO_LEARN = { hunt: "hunt", scav: "scavenge" };
  function learning(b) {
    const [o] = teachers(b),
      what = TO_LEARN[b.job] || b.job,
      name = calledIn;
    if (sky() !== "light") return b.human ? abedAt(b) : "Done for the day";
    return o && onTheJob(o)
      ? `Learning to ${what} from ${name(o)}`
      : `Waiting for ${o ? name(o) : "somebody"} to teach ${b.human ? him(b) : "it"}`;
  }
  // They understand him again, so they go back to what he had them doing. If their place is gone or somebody took it, they
  // look for another one like it. Otherwise they stay with their own job, and it says why.
  function rejoin(b) {
    const { job, id } = b.before;
    if (!WORK.includes(job)) {
      setJob(b.id, job);
      return true;
    }
    const all = [
        findWork(id),
        ...(job === "guard"
          ? S.posts.map((q) => findWork(`post|${q.id}`))
          : job === "trade"
            ? SIDES.map((side) => findWork(`shop|${side}`))
            : sitesFor(job)),
      ].filter(Boolean),
      here1 = findWork(id)?.side || mySide(b),
      roomy = all.filter((w) => crewOf(w.id, job).filter((o) => o !== b).length < w.jobs[job]),
      fits1 = roomy.filter((q) => !unfit(b, q, job)),
      // The same one, then another one on the same side
      w = fits1.find((q) => q.id === id) || fits1.find((q) => q.side === here1) || fits1[0];
    if (w) {
      putTo(b, w.id, job);
      return true;
    }
    if (flooded()) return false; // it's only the river, so they wait
    b.before = null;
    const no = roomy.length
      ? unfit(b, roomy[0], job)
      : all.length
        ? "Somebody else has the spot"
        : "The spot is gone";
    note(`${b.name} can't go back to ${low(WORKING[job])}: ${low(no)}.`);
    return false;
  }
  function rejoinAll() {
    // The ones who know how go first, so there's somebody to learn from
    const all = hands().filter((b) => b.before && !cantHear(b) && !cutOff(b));
    if (!all.length) return;
    // Everybody leaves the place they've been filling in at, so nobody is in somebody else's way
    for (const b of all) if (b.work && b.job === b.work.job) b.work = null;
    const back = all
      .sort((a, b) => able(b, b.before.job) - able(a, a.before.job))
      .filter(rejoin)
      .map((b, i) => (i ? calledIn(b) : b.name));
    if (!back.length) return;
    const some =
      back.length > 3 ? `${back.length} of them` : back.join(" and ").replace(/ and (?=.* and )/, ", ");
    note(`${some} went back to the job${back.length > 1 ? "s" : ""} you gave them.`);
  }
  // A station that's gone, or somebody who got too wild or too tame to work there
  let checked = -9;
  function keepPlaces(now) {
    if (!now && clock - checked < 0.5) return;
    checked = clock;
    for (const p of S.people) rehome(p);
    for (const w of wolves()) resettle(w);
    keepSpread();
    rejoinAll();
    for (const b of hands()) {
      // Too far apart to understand each other, so they stop following
      if (b.job === "follow" && cantHear(b) && !(b.id === "hunter" && !S.taught)) {
        remember(b);
        Object.assign(b, {
          job: ownJob(b) || "rest",
          tr: null,
          goal: null,
          sn: 0,
          ...(b.human && { with: false }),
        });
        toast(`${b.name} doesn't understand you anymore, and stopped following you.`);
      }
      const w = workOf(b);
      // Nobody is left to learn from
      if (w && !able(b, b.work.job) && !teachers(b).length) {
        note(`${b.name} doesn't have anybody to learn from at ${workName(w)} anymore.`);
        Object.assign(b, { work: null, pair: null });
        if (b.job !== "follow") b.job = ownJob(b) || "rest";
        continue;
      }
      if (b.work && !w) b.work = null;
      if (cutOff(b)) continue; // they'll be back
      if (w && !["guard", "trade", "hunt"].includes(b.work.job) && !mySides(b).includes(w.side)) {
        const { job } = b.work;
        note(`${b.name} is too ${w.side === "village" ? "wild" : "tame"} to work in the ${w.side} now.`);
        b.work = null;
        if (b.job === job && job !== ownJob(b)) {
          setDown(b);
          b.job = ownJob(b) || "rest";
        }
      }
      findPlace(b);
    }
  }
  // Why somebody can't work there, or nothing if they can
  function unfit(b, w, job) {
    // Whoever is stuck over here gets the real reason, further down
    if (flooded() && w.side !== (stranded(b) ? sideOf(b) : mySide(b)))
      return "Can't cross the river right now";
    if (flooded() && job === "fish" && b.human) return "The river's too fast for people right now";
    const it = b.human ? him(b) : "it",
      hunts = job === "hunt",
      knows1 = hunts ? !b.human || (b.track >= 1 && b.kill >= 1) : b[job] >= 1;
    if (!b.human && !S.payKnown) return "Wolves don't know about jobs yet";
    if (b.forgot?.[job] >= 1) return "Forgot how";
    if (!knows1) {
      const yet = hunts
        ? `Has to be at 1 in tracking and hunting`
        : `Hasn't learned this yet${b[job] ? `, and is at ${fmt(b[job])} of 1` : ""}`;
      // There's only room for one
      if (w.jobs[job] < 2) return yet;
      if (skillsOf(job).some((k) => b.forgot?.[k] !== undefined)) return "Can't learn this on this side";
      if (!spreads(b, job)) return `${yet}. You have to teach the first ${kindOf(b)} yourself`;
      if (!teachers(b, { id: w.id, job }).length) return `${yet}. Somebody who can has to work here first`;
      if (job === "cook" && !b.human && !likesFire(b)) return "Still scared of fire";
    }
    if (hunts) {
      if (b.dog || tooTame(b) || !mayRoam(b)) return "Too tame to hunt";
      const o = crewOf(w.id, job).find((q) => q !== b && !getAlong(b, q));
      return o ? `Doesn't get along with ${o.human ? low1(o) : low(o.name)}` : "";
    }
    if (job === "guard") {
      if (!b.human && !likesFire(b)) return "Still scared of fire";
      if (!mayGuard(b, w.q)) return "The farmer won't allow it without a sparkly collar";
      if (!((!b.human && !towny(b)) || mySides(b).includes(w.side)))
        return `Too ${w.side === "village" ? "wild" : "tame"} to work over here`;
      return "";
    }
    if (job === "trade") return mayTrade(b) ? "" : `Has to be between ${CFG.deaf} and ${CFG.feral} wild`;
    if (!mySides(b).includes(w.side))
      return b.dog
        ? "Dogs only work in the village"
        : `Too ${w.side === "village" ? "wild" : "tame"} to work on this side. That takes ${w.side === "village" ? `${CFG.feral} or less` : `${CFG.deaf} or more`}, and ${it === "it" ? "it" : low(He(b))}'s at ${Math.round(b.wild)}`;
    return "";
  }
  function putTo(b, id, job) {
    const w = findWork(id);
    if (!w) return;
    if (w.kind === "post") b.post = w.k;
    if (w.kind === "shop") b.shopAt = w.k;
    if (w.kind === "ground") b.pair = w.k;
    b.work = { id, job };
    if (both(b)) b.base = w.side;
    setJob(b.id, job);
    if (w.kind !== "ground") b.pair = null;
  }
  // From a station's own menu
  const hisCrew = () => (menu || talking ? (talking ? talking.crew : crewId()) : null);
  function assign(id, job, who) {
    const hut = hutBy(id);
    if (hut) {
      if (hisCrew() !== id || !giveHut(hut, who)) return;
      const p = person(who);
      if (p) pop(hut.x, hut.y - 44, "home", "#ffe59a");
      talking = null;
      return emit();
    }
    const b = by(who) || person(who),
      w = findWork(id);
    if (!b || !w || hisCrew() !== id || cantHear(b)) return;
    if (!followers().includes(b) || unfit(b, w, job) || refusal(b, w, job)) return;
    if (crewOf(id, job).filter((o) => o !== b).length >= w.jobs[job]) return;
    rally?.ids.delete(b.id);
    putTo(b, id, job);
    pop(b.x, b.y - (b.human ? 28 : 18), JOBS[job], "#8fd07a");
    note(`${b.name} ${able(b, job) ? "works" : "is learning"} at ${workName(w)} now.`);
    save();
    talking?.redo?.();
    emit();
  }
  // They don't belong there anymore. If it was their own job anyway, they take a break.
  function letGo(who) {
    const hut = hutBy(hisCrew());
    if (hut) {
      if (giveHut(hut, null)) talking?.redo?.();
      return emit();
    }
    const b = by(who) || person(who),
      w = b && workOf(b);
    if (!w || hisCrew() !== w.id || cantHear(b)) return;
    const { job } = b.work,
      own = ownJob(b);
    Object.assign(b, { work: null, pair: null, post: null });
    setJob(b.id, own && (own !== job || ["hunt", "farm"].includes(own)) ? own : "rest");
    save();
    talking?.redo?.();
    emit();
  }
  function backToWork(b) {
    const w = workOf(b);
    if (w) {
      const no = refusal(b, w, b.work.job);
      if (no) toast(`${b.name}: ${low(no)}.`);
      putTo(b, w.id, b.work.job);
    } else setJob(b.id, ownJob(b) || "rest");
  }
  // ---------- The bone whistle ----------
  // The best few at some kind of work who don't have a station come running. The ones he doesn't pick go back to
  // whatever they were doing.
  let rally = null; // { id, job, ids, t, still, seen }
  const level = (b, job) => lv(b, job === "hunt" ? "kill" : job),
    called1 = (b) => !!rally?.ids.has(b.id),
    // Everybody he could put to work: whoever is following him, and whoever came when he whistled
    followers = () =>
      hands().filter(
        (b) =>
          !cantHear(b) &&
          (called1(b)
            ? dist(b, boy()) < 90
            : b.job === "follow" && (b.human ? b.with : !waiting(b) && dist(b, boy()) < 260)),
      ),
    answer = (w, job) =>
      hands()
        .filter(
          (b) =>
            !b.work &&
            b.job !== "follow" &&
            !b.flee &&
            !cantHear(b) &&
            !(b.id === "hauler" && S.haulOff === S.day) &&
            able(b, job) &&
            !unfit(b, w, job),
        )
        .sort((p, q) => level(q, job) - level(p, job))
        .slice(0, CFG.whistle.most);
  // mid: it isn't the start of a sentence
  const names = (list, mid) =>
    list
      .map((b, i) => (i || mid ? (b.human ? low1(b) : low(b.name)) : b.name))
      .join(", ")
      .replace(/, ([^,]*)$/, " and $1");
  function blow(id, job) {
    const w = findWork(id),
      list = w && S.whistle && hisCrew() === id ? answer(w, job) : [];
    if (!list.length) return;
    sfx("whistle");
    rally = { id, job, ids: new Set(list.map((b) => b.id)), t: 0, still: true, seen: false };
    talking = null;
    if (menu) closeMenu();
    pop(boy().x, boy().y - 34, "tweeeet", "#f4ecd8", true);
    for (const b of list) {
      if (b.id === "pup") S.nap = null;
      pop(b.x, b.y - (b.human ? 30 : 20), "!", "#ffe27a");
    }
    toast(`${names(list)} ${list.length > 1 ? "are" : "is"} coming.`);
    emit();
  }
  const rallySpot = (b) => {
    const i = [...rally.ids].indexOf(b.id),
      me = boy();
    return { x: me.x + [-26, 26, 0][i % 3], y: me.y + [8, 8, 24][i % 3] };
  };
  function rallying(dt) {
    if (!rally) return;
    const me = boy(),
      w = findWork(rally.id),
      list = hands().filter(called1),
      here = list.filter((b) => dist(b, me) < 60);
    rally.t += dt;
    if (me.mv) rally.still = false;
    if (!w || !list.length || rally.seen || rally.t > CFG.whistle.wait || dist(w.q, me) > 150)
      return void (rally = null);
    // They're all here, and he's still waiting for them
    if (rally.still && here.length && (here.length === list.length || rally.t > 9)) openWork(w);
  }
  function openWork(w) {
    ({
      fire: () => openStation(w.q),
      spot: () => openStation(w.q),
      loom: () => openStation(w.q),
      bench: () => useBench(w.q),
      patch: () => farmTalk(w.id),
      field: () => farmTalk(w.id),
      post: () => postTalk(w.q),
      ground: () => groundTalk(w.q),
      dock: () => dockTalk(w.q),
      shop: () => shopTalk(w.k),
      store: () => openStore(storeId),
    })[w.kind]();
  }
  const crewId = () =>
    menu === "station" && station && !(stationKind(station) === "bench" && wasTeaching())
      ? stationId(station)
      : menu === "store"
        ? `store|${here()}`
        : null;
  const WORKING = {
    cook: "Cooking",
    craft: "Crafting",
    farm: "Farming",
    guard: "Guarding",
    trade: "Trading",
    hunt: "Hunting",
    haul: "Hauling",
    scav: "Scavenging",
    fish: "Fishing",
  };
  // Who works at a station, and who could
  function crewMenu(id) {
    const hut = hutBy(id);
    if (hut) return hutMenu(hut);
    const w = (S.taught || S.payKnown) && S.stage === "play" && findWork(id);
    if (!w || (w.kind === "shop" && !S.tradeKnown)) return null;
    const near = followers();
    if (rally?.id === id && near.some(called1)) rally.seen = true;
    return {
      id,
      note:
        w.kind === "store" && allPlaces(w.side).length > 1
          ? `Everybody here works for all of the ${w.side}'s storage. Each one you build makes room for one more hauler and scavenger. Whoever is best at it teaches the others twice as fast.`
          : Object.values(w.jobs).some((n) => n > 1) && w.kind !== "ground"
            ? "Whoever is better at it teaches the other one twice as fast, even if they've never done it before."
            : "",
      jobs: Object.entries(w.jobs).map(([job, most]) => {
        const here1 = crewOf(id, job),
          full = here1.length >= most,
          list = answer(w, job);
        return {
          job,
          name: WORKING[job],
          most,
          here: here1.map((b) => [
            b.id,
            b.name,
            fmt(level(b, job)),
            b.job === "follow"
              ? "With you"
              : b.job === "rest"
                ? "Taking a break"
                : able(b, job)
                  ? ""
                  : `Still learning${teachers(b).length ? ` from ${calledIn(teachers(b)[0])}` : ""}`,
            faceFor(b),
          ]),
          near: near
            .filter((b) => !here1.includes(b))
            .sort(
              (p, q) =>
                !!(unfit(p, w, job) || refusal(p, w, job)) - !!(unfit(q, w, job) || refusal(q, w, job)) ||
                level(q, job) - level(p, job),
            )
            .map((b) => [
              b.id,
              b.name,
              fmt(level(b, job)),
              full ? "There's no room for anybody else" : unfit(b, w, job) || refusal(b, w, job),
              !able(b, job)
                ? `free until ${b.human ? low(He(b)) : "it"} learns how`
                : extra(b, job)
                  ? job === "guard" && !b.human && w.side === "village"
                    ? "1 chicken a night"
                    : `${price(b)} a day`
                  : "",
              faceFor(b),
            ]),
          whistle:
            S.whistle && !full && !rally?.seen
              ? list.length
                ? [true, `${names(list)} would come`]
                : [
                    false,
                    hands().some((b) => b.work && !here1.includes(b) && able(b, job) && !unfit(b, w, job))
                      ? "Everybody who can do this has a station already"
                      : "Nobody else can do this yet",
                  ]
              : null,
        };
      }),
      hint:
        near.length || !Object.entries(w.jobs).some(([job, most]) => crewOf(id, job).length < most)
          ? ""
          : S.whistle
            ? "Nobody is following you."
            : "Only somebody who's following you can work here. Click on them, and pick Follow.",
    };
  }
  // The field and the patches don't have anything else to use
  function farmTalk(id) {
    const w = findWork(id);
    if (!w) return;
    const at = w.kind === "field" ? S.farm : w.q,
      now = seedOf(at),
      n = (f) => at.plots.filter(f).length,
      ripe = n((q) => q === 3),
      small = n((q) => q === 1 || q === 2),
      empty = n((q) => !q),
      bags = (k) => {
        const has = have(k);
        return has ? `${has} ${has === 1 ? "bag" : "bags"}` : "no bags";
      },
      // Whatever he's heard of
      kinds = Object.keys(CROPS).filter((k) => k === "seeds" || k === now || S.clothKnown || have(k)),
      grow = (k) => () => {
        at.seed = k;
        save();
        farmTalk(id);
      },
      change = kinds
        .filter((k) => k !== now)
        .map((k) => [`${now ? "Switch to" : "Grow"} ${CROPS[k].name} (${bags(k)})`, grow(k)]),
      left = at.open === now && at.left ? ` There are ${at.left} seeds left in the open one.` : "";
    talk(
      w.kind === "field" ? "The farmer's field" : "Your plot",
      [
        now
          ? `This grows ${CROPS[now].name}. You have ${bags(now)} of ${CROPS[now].bag} here, and one bag plants ${CFG.patch}.${left}`
          : "Nothing gets planted here until you pick some seeds.",
        `${[ripe && `${ripe} ready to pick`, small && `${small} growing`, empty && `${empty} empty ${empty === 1 ? "spot" : "spots"}`].filter(Boolean).join(", ")}.`,
        ...(change.length && now && ripe + small
          ? ["If you switch, whatever's growing stays until somebody picks it."]
          : []),
      ].join("\n\n"),
      now ? [["Leave", null], ...change, ["Stop planting here", grow(null)]] : [...change, ["Leave", null]],
      { crew: id, redo: () => farmTalk(id) },
    );
  }

  // ---------- Crafting stations ----------
  // Everything he can carry gets made at one. His own idea was the crafting spot, the weavers showed him the loom, the old
  // man showed him the workbench, and a fire makes cooked meat. They all work the same way: has is what's waiting there
  // to be used, and out is what's done. Whoever works there makes what he asks for, a stack at a time, and haulers take
  // that away and bring what the next stack takes.
  const MADE_AT = {
    board: "bench",
    cooked: "fire",
    whistle: "spot",
    pole: "spot",
    necklace: "spot",
    fang: "spot",
    ...Object.fromEntries(Object.keys(TOOLS).map((k) => [k, "spot"])),
    clothbag: "loom",
    toolbag: "loom",
    beads: "spot",
    bag: "spot",
    pelt: "spot",
    cloth: "loom",
    shirt: "loom",
    vest: "loom",
  };
  let station = null; // the one he's using
  const inIt = (q, k) => q?.has?.[k] || 0,
    doneIn = (q, k) => q?.out?.[k] || 0,
    addTo = (q, at, k, n) => {
      if (n > 0) (q[at] ||= {})[k] = (q[at][k] || 0) + n;
    },
    stationKind = (q) =>
      S.looms.includes(q)
        ? "loom"
        : S.benches.includes(q)
          ? "bench"
          : q === S.hearth || ownFires().includes(q) || denFires().includes(q)
            ? "fire"
            : "spot",
    // Is he making something at one of these right now?
    usingA = (kind) => (sewing && stationKind(sewing.at) === kind ? sewing.at : null),
    // What comes out of one try. The better somebody is with wood, the more boards they get out of a log
    givesOf = (k, b = boy()) => (k === "board" ? { board: boards(b) } : RECIPES[k].gives),
    // How many tries it takes to make a whole stack
    unitsOf = (k) => {
      const [[m, each]] = Object.entries(givesOf(k));
      return Math.ceil(stackOf(m) / each);
    },
    // How many seconds one takes him
    timeFor = (k) =>
      k === "cooked"
        ? CFG.cookTime / cookSpeed(boy())
        : k === "board"
          ? CFG.sawTime / handy(boy())
          : (CFG.makeTime[k] ?? CFG.makeTime.tool),
    // How many more of something crafters should make there. -1 is forever, which is what fires and workbenches start
    // out with. Only one fire on each side has a cook.
    orderOf = (q, k) =>
      k === "board"
        ? wantOf(q)
        : k === "cooked"
          ? mainFire(q)
            ? S.order[sideOf(q)]
            : 0
          : toMake(sideOf(q), k),
    mainFire = (q) => q === S.hearth || q === S.fire,
    // Is there somebody else to carry things to this one and away from it?
    helpAt = (q, b) => (stationKind(q) === "fire" ? fireHelp(q, b) : helpers(sideOf(q), b)),
    // The one they work at, if that's where it gets made
    stationFor = (b, k) => {
      const w = b.job === "craft" && workOf(b);
      return w && w.kind === MADE_AT[k] ? w.q : null;
    },
    // Where somebody sits or stands to use one
    seatAt = (q, n = 0) =>
      stationKind(q) === "loom" ? { x: q.x + n * 12, y: q.y + 11 } : { x: q.x + n * 12, y: q.y + 2 };
  function openStation(q) {
    // The first time he sits down at one
    if (!S.spotSeen && S.spots.includes(q)) {
      S.spotSeen = true;
      if (!S.bag) return spotTalk(q);
    }
    station = q;
    openMenu("station");
  }
  function sitAt(q) {
    const me = boy(),
      kind = stationKind(q);
    me.mv = false;
    // He stands next to a fire or a workbench, wherever he already is
    if (kind === "fire" || kind === "bench") {
      me.f = q.x < me.x ? -1 : 1;
      faceY = Math.abs(q.x - me.x) > 9 ? "s" : q.y < me.y ? "u" : "d";
      return;
    }
    Object.assign(me, seatAt(q));
    faceY = kind === "loom" ? "u" : "d";
  }
  // How many of something crafters should make on one side
  const toMake = (side, k) => S.toMake[side][k] ?? 0;
  function takeMade(k) {
    if (menu !== "station" || !doneIn(station, k)) return;
    const n = pocketIn(k, station.out[k]);
    if (!n) return fullHands(makeRoom());
    lessOf(station.out, k, n);
    pop(boy().x, boy().y - 24, `+${list({ [k]: n })}`, k === "cooked" ? "#ffcf8a" : "#e0b98a");
    if (!firstTaste()) emit();
  }
  function askFor(k, n) {
    if (menu !== "station") return;
    n = n < 0 ? -1 : Math.max(0, Math.min(999, Math.round(n) || 0));
    if (k === "board") station.want = n;
    else if (k === "cooked") S.order[here()] = n;
    else S.toMake[here()][k] = n;
    emit();
  }
  // What a crafter can build without him. The den and anything inside it is his, and so are gardens and whatever the
  // old man is teaching him to build.
  const HIS_OWN = ["den", "floor", "patch", "bush"];
  const plansOn = (side) =>
      S.sites.filter(
        (q) =>
          !q.at &&
          !HIS_OWN.includes(q.k) &&
          q !== working &&
          sideOf(q) === side &&
          !(S.woodQ === 3 && q.k === "bench") &&
          !(S.woodQ === 6 && q.k === "hut"),
      ),
    readyPlan = (side, b) =>
      plansOn(side).find((q) => !Object.keys(lacking(q)).length && !b.cant?.includes(q.id)),
    ordersOn = (side) =>
      known().filter(
        (k) =>
          MADE_AT[k] &&
          !["whistle", "pole"].includes(k) &&
          (k !== "necklace" || S.tooth) &&
          (k !== "bag" || S.bag) &&
          toMake(side, k),
      ),
    missing = (side, k) =>
      Object.fromEntries(
        Object.entries(RECIPES[k].needs)
          .map(([m, n]) => [m, n - held(side, m)])
          .filter(([, n]) => n > 0),
      );
  // Something on the list that they can start on: there's room for it at the station, and everything it takes is there.
  // If nobody hauls, what's in storage counts too.
  const atHand = (q, k) => Object.entries(RECIPES[k].needs).every(([m, n]) => (q.has?.[m] || 0) >= n),
    isFull = (q, m, each, busy = 0) => (q.out?.[m] || 0) + each * (busy + 1) > stackOf(m);
  function nextCraft(b) {
    const side = mySide(b),
      help = helpers(side, b);
    return ordersOn(side).find((k) => {
      const q = stationFor(b, k),
        [[m, n]] = Object.entries(RECIPES[k].gives),
        busy = (at) =>
          hands().filter((o) => o !== b && o.mat === k && mySide(o) === side && (!at || workOf(o)?.q === at))
            .length;
      return (
        q &&
        !isFull(q, m, n, busy(q)) &&
        (atHand(q, k) || (!help && !Object.keys(missing(side, k)).length)) &&
        (toMake(side, k) < 0 || toMake(side, k) > busy())
      );
    });
  }
  const workplace = (b) => b.work?.job === "craft" && !!workOf(b);
  // Whoever crafts, at a crafting spot, a loom or a workbench, stops what they're doing to build what he picked a spot for,
  // as soon as everything it needs is there. What they were making waits for them until that's done.
  const builders = (side) => hands().filter((b) => b.job === "craft" && mySide(b) === side && workplace(b));
  function craftStep(b, dt) {
    const side = mySide(b),
      speed = dt * handy(b) * (b.hungry ? 0.5 : 1) * CFG.crafter,
      w = workOf(b);
    if (!w) return null;
    const plan = readyPlan(side, b);
    // Can't get to this one, so they leave it for somebody else
    if (plan && (b.late = (b.late || 0) + dt) > 30) {
      b.cant = [...(b.cant || []), plan.id].slice(-8);
      b.late = 0;
      return null;
    }
    if (plan) {
      const at = Math.max(0, builders(side).indexOf(b));
      return {
        at: { x: plan.x + ((at % 3) - 1) * 13, y: plan.y + 15 + ((at / 3) | 0) * 5 },
        stop: 8,
        then: () => {
          b.f = plan.x < b.x ? -1 : 1;
          b.late = 0;
          plan.work += speed;
          if (plan.work < RECIPES[plan.k].work || !S.sites.includes(plan)) return;
          practice(b, "craft", CFG.buildGain / 2);
          built(plan, b);
        },
      };
    }
    if (w.kind === "bench") return woodStep(b, dt);
    const n = crewOf(w.id).indexOf(b);
    if (b.mat) {
      const k = b.mat,
        q = stationFor(b, k),
        [[m, each]] = Object.entries(RECIPES[k].gives);
      if (!q) return (dropMat(b), null);
      return {
        at: seatAt(q, sewing?.at === q ? 1 : [0, 1, -1][n % 3]),
        stop: 6,
        then: () => {
          b.f = 1;
          b.sn = (b.sn || 0) + speed;
          if (b.sn < (CFG.makeTime[k] ?? CFG.makeTime.tool)) return;
          b.sn = 0;
          b.mat = null;
          // It stays at the station until somebody takes it to storage
          addTo(q, "out", m, each);
          const mine = (S.brought[b.id] ||= {});
          mine[m] = (mine[m] || 0) + each;
          pop(b.x, b.y - (b.human ? 28 : 18), `+${list({ [m]: each })}`, "#e0b98a");
          practice(b, "craft", (CFG.makeGain[k] ?? CFG.makeGain.tool) / 2);
          if (S.toMake[side][k] > 0 && !--S.toMake[side][k])
            note(`${b.name} finished the ${low(THINGS[m])} you asked for.`);
        },
      };
    }
    const k = nextCraft(b),
      q = w.q;
    if (k && atHand(q, k))
      return {
        at: seatAt(q, sewing?.at === q ? 1 : [0, 1, -1][n % 3]),
        stop: 6,
        then: () => {
          for (const [m, need] of Object.entries(RECIPES[k].needs)) lessOf(q.has, m, need);
          b.mat = k;
          b.sn = 0;
        },
      };
    if (k) {
      const [first] = Object.keys(RECIPES[k].needs);
      return {
        at: errandSpot({ ...b, carry: null }, "store", first, side),
        stop: 14,
        then: () => {
          if (Object.keys(missing(side, k)).length) return;
          for (const [m, need] of Object.entries(RECIPES[k].needs)) S[key(side, m)] -= need;
          b.mat = k;
          b.sn = 0;
        },
      };
    }
    // Nobody hauls, so they put it all away by themselves
    const [done] = helpers(side, b) ? [] : Object.keys(q.out || {}).filter((m) => room(side, m) > 0);
    if (done)
      return {
        at: errandSpot({ ...b, carry: { [done]: 1 } }, "store", done, side),
        stop: 14,
        then: () => lessOf(q.out, done, stash(side, done, q.out[done] || 0)),
      };
    return null;
  }
  // Take some out of a station, and forget about it when there's none left
  function lessOf(o, k, n) {
    o[k] -= n;
    if (!(o[k] > 0)) delete o[k];
  }
  // They got another job, so everything they were holding goes back
  function dropMat(b) {
    if (!b.mat) return;
    const needs = Object.entries(RECIPES[b.mat].needs),
      side = mySide(b);
    if (needs.some(([m, n]) => room(side, m) < n)) return;
    for (const [m, n] of needs) shelve(side, m, n);
    b.mat = null;
    b.sn = 0;
  }
  const stuck = (side, k, n, help) =>
    room(side, k) < 1
      ? `No room for ${low(THINGS[k])} in the ${side} storage`
      : help
        ? `Waiting for a hauler to take ${list({ [k]: n })} to storage`
        : `Taking ${list({ [k]: n })} to storage`;
  function craftNote(b) {
    const side = mySide(b),
      kind = workOf(b)?.kind,
      a = (k) => ({ bag: "a bag" })[k] || low(RECIPES[k].name),
      q = workOf(b)?.q,
      help = helpers(side, b);
    if (!kind) return "Needs a station to work at";
    const plan = readyPlan(side, b);
    if (plan) return `Building the ${low(RECIPES[plan.k].name)}`;
    if (kind === "bench") return woodNote(b);
    if (b.mat) return `Making ${a(b.mat)}`;
    const k = nextCraft(b);
    if (k) return atHand(q, k) ? `Making ${a(k)}` : `Getting ${list(RECIPES[k].needs)} to make ${a(k)}`;
    // It's full, so somebody has to come and get it
    const full = ordersOn(side)
      .filter((o) => MADE_AT[o] === kind)
      .map((o) => Object.entries(RECIPES[o].gives)[0])
      .find(([m, n]) => isFull(q, m, n));
    if (full) return stuck(side, full[0], q.out[full[0]], help);
    const wait =
      help && ordersOn(side).find((o) => MADE_AT[o] === kind && !Object.keys(missing(side, o)).length);
    if (wait) return `Waiting for a hauler to bring ${list(RECIPES[wait].needs)}`;
    // What everybody is waiting for
    const late = plansOn(side)[0];
    if (late)
      return `Waiting for ${list(lacking(late))} for the ${low(RECIPES[late.k].name)}${haulers(side).length ? "" : ". Nobody is hauling over here"}`;
    const short = ordersOn(side).find((o) => MADE_AT[o] === kind && Object.keys(missing(side, o)).length);
    if (short) return `Needs ${list(missing(side, short))} in storage to make ${a(short)}`;
    return `Waiting for you to ask for something at ${workName(workOf(b))}`;
  }
  // Boards. Chop down a tree on their side, bring it to the closest workbench, and saw it.
  // People use an axe. Wolves chew.
  // Logs stay on the ground until somebody carries them off
  function dropLogs(at, n) {
    const near = S.logs.find((q) => dist(q, at) < 16);
    if (near) return void (near.n += n);
    S.logs.push({ id: `l${S.day}-${Math.random().toString(36).slice(2, 7)}`, x: at.x, y: at.y + 7, n });
  }
  // Nothing stays where nobody can get to it. Whatever is lying where something got built slides out from under it, to the
  // closest spot that somebody can stand on, and in front of a house instead of behind it if it can.
  let slidAt = -9;
  function slideOut() {
    if (Math.abs(clock - slidAt) < 0.5) return;
    slidAt = clock;
    const loose = [...S.logs, ...S.piles, ...S.bodies, ...sticks].filter((q) => q.id !== carving?.id);
    if (!loose.length) return;
    const built = blocks(),
      houses = [
        ...homes,
        ...S.huts,
        ...S.stores.filter((q) => q.shed),
        ...S.sites.filter((q) => ["hut", "shed"].includes(q.k) && !q.at),
      ],
      // How far this spot is from the closest one somebody could stand on
      off = (p) => {
        const q = { x: p.x, y: p.y + 0.01 };
        push(q, built);
        return dist(q, p);
      },
      over = (p, up) => houses.some((h) => Math.abs(h.x - p.x) < 25 && p.y > h.y - up && p.y < h.y + 3);
    for (const q of loose) {
      if (off(q) < 5 && !over(q, 26)) continue;
      let best = null;
      for (let r = 3; r < 75; r += 3)
        for (let a = 0; a < 6.28; a += 0.26) {
          const p = { x: q.x + Math.sin(a) * r, y: q.y + Math.cos(a) * r },
            far = r + (over(p, 48) ? 30 : 0);
          if (best && best.far <= far) continue;
          if (sideOf(p) !== sideOf(q) || [-12, 12].some((n) => wet(p.x + n, p.y)) || inStream(p.x, p.y))
            continue;
          if (off(p) < 1 && !over(p, 26)) best = { ...p, far };
        }
      if (best) Object.assign(q, { x: best.x, y: best.y });
    }
  }
  // Somebody who keeps bumping into things on the way can reach a little farther, so they never run in circles forever
  const armsOut = (b, stop) =>
    stop + (clock - (b.bumped ?? -9) < 1 ? 5 * Math.max(0, (b.tries || 0) - 1) : 0);
  function takeLogs(q, n) {
    q.n -= n;
    if (q.n < 1) S.logs = S.logs.filter((o) => o !== q);
  }
  // The ones somebody could get to, closest first
  const looseLogs = (b) =>
      S.logs
        .filter((q) => sideOf(q) === mySide(b) && (b.human || safe(b, q) === q))
        .sort((p, q) => dist(p, b) - dist(q, b)),
    wantOf = (q) => q.want ?? -1,
    // Whoever is carrying logs over there, while there's somebody to do it
    logHaulers = (side) => haulers(side).filter((o) => !o.with && !novice(o)),
    // Every log this workbench could still get today
    logsFor = (q) => {
      const side = sideOf(q);
      return (
        inIt(q, "log") +
        held(side, "log") +
        S.logs.reduce((a, o) => a + (sideOf(o) === side ? o.n : 0), 0) +
        hands().reduce((a, o) => a + (o.log && benchFor(o) === q ? 1 : 0) + (o.carry?.log || 0), 0)
      );
    };
  const canCut = (b) => Math.floor(CFG.woodEach * lv(b, "craft") * withTool(b, "axe") + 1e-6),
    hasCut = (b) => (b.cuts?.[0] === S.day ? b.cuts[1] : 0),
    benchFor = (b) =>
      (b.job === "craft" && b.work?.id.startsWith("bench|") && workOf(b)?.q) ||
      S.benches.filter((q) => sideOf(q) === mySide(b)).sort((p, q) => dist(p, b) - dist(q, b))[0] ||
      null;
  function treeFor(b, bench) {
    const taken = hands()
        .filter((o) => o !== b && o.job === "craft")
        .map((o) => o.tree),
      ok = (t, i) =>
        !t.gone &&
        S.cut[i] !== S.day &&
        !taken.includes(i) &&
        !b.skip?.includes(i) &&
        sideOf(t) === mySide(b) &&
        t.x > X0 + 24 &&
        t.x < X1 - 24 &&
        t.y > 44 &&
        t.y < HH - 26 &&
        (b.human || safe(b, t) === t);
    if (b.tree != null && trees[b.tree] && ok(trees[b.tree], b.tree)) return b.tree;
    let best = null;
    trees.forEach((t, i) => {
      if (ok(t, i) && (best === null || dist(t, bench) < dist(trees[best], bench))) best = i;
    });
    b.late = 0;
    return (b.tree = best);
  }
  // Where to go next and what to do there, or null if there's nothing left to do today
  function woodStep(b, dt) {
    const bench = benchFor(b),
      side = mySide(b);
    if (!bench) return null;
    const speed = dt * handy(b) * (b.hungry ? 0.5 : 1) * 0.6;
    // A whole stack is waiting there, so nobody saws any more until it's gone
    const done = doneIn(bench, "board"),
      full = done >= CFG.stack,
      help = helpers(side, b),
      clear = () =>
        !help && done > 0 && room(side, "board") > 0
          ? {
              at: errandSpot({ ...b, carry: { board: 1 } }, "store", "board", side),
              stop: 14,
              then: () => lessOf(bench.out, "board", stash(side, "board", doneIn(bench, "board"))),
            }
          : null;
    if (full && (b.log || !help)) return clear();
    if (b.log)
      return {
        at: bench,
        stop: 22,
        then: () => {
          b.f = bench.x < b.x ? -1 : 1;
          b.sn = (b.sn || 0) + speed;
          if (b.sn < CFG.sawTime) return;
          b.sn = 0;
          b.log = false;
          const n = boards(b),
            mine = (S.brought[b.id] ||= {});
          addTo(bench, "out", "board", n);
          mine.board = (mine.board || 0) + n;
          pop(bench.x, bench.y - 24, `+${n} boards`, "#e0b98a");
          practice(b, "craft", CFG.works.craft);
          if (bench.want > 0 && !--bench.want)
            note(`The workbench in the ${side} finished what you asked for.`);
        },
      };
    if (!wantOf(bench)) return ((b.tree = null), clear());
    // There's one waiting on the workbench
    if (inIt(bench, "log") > 0 && !full)
      return {
        at: bench,
        stop: 22,
        then: () => {
          lessOf(bench.has, "log", 1);
          b.log = true;
          b.sn = 0;
          b.tree = null;
        },
      };
    const enough = bench.want > 0 && logsFor(bench) >= bench.want,
      i = hasCut(b) >= canCut(b) || enough ? null : treeFor(b, bench);
    // Nothing to cut, so they get one that's already down
    if (i === null) {
      b.tree = null;
      if (full) return null;
      const q = looseLogs(b)[0];
      if (q)
        return {
          at: q,
          stop: 14,
          then: () => {
            takeLogs(q, 1);
            b.log = true;
          },
        };
      if (held(side, "log") < 1) return clear();
      return {
        at: errandSpot(b, "store", "log", side),
        stop: 14,
        then: () => {
          S[key(side, "log")]--;
          b.log = true;
        },
      };
    }
    // Can't get to this one, so try another
    b.late = (b.late || 0) + dt;
    if (b.late > 12) {
      b.skip = [...(b.skip || []), i].slice(-12);
      b.tree = null;
      return null;
    }
    const t = trees[i];
    return {
      at: t,
      stop: 20,
      then: () => {
        b.f = t.x < b.x ? -1 : 1;
        b.sn = (b.sn || 0) + speed * withTool(b, "axe");
        b.late = 0;
        if (b.sn < CFG.chop) return;
        b.sn = 0;
        S.cut[i] = S.day;
        b.tree = null;
        // If somebody hauls, they'll come for it, and there's time for another tree
        if (logHaulers(side).length) dropLogs(t, 1);
        else b.log = true;
        b.cuts = [S.day, hasCut(b) + 1];
        pop(t.x, t.y - 20, b.human ? "timber" : "crunch", "#e0b98a");
      },
    };
  }
  function woodNote(b) {
    const side = mySide(b);
    if (!benchFor(b)) return b.human ? "No workbench in the village" : "No workbench over here";
    const bench = benchFor(b);
    if (doneIn(bench, "board") >= CFG.stack && (b.log || b.tree == null))
      return stuck(side, "board", doneIn(bench, "board"), helpers(side, b));
    if (b.log) return "Making boards";
    if (!wantOf(bench)) return "Not making boards, because you said so";
    if (inIt(bench, "log")) return "Making boards";
    if (b.tree != null)
      return `${b.human ? "Chopping down" : "Chewing on"} a tree. ${hasCut(b)} of ${canCut(b)} logs today`;
    if (looseLogs(b).length || held(side, "log") > 0) return "Getting a log";
    if (hasCut(b) >= canCut(b))
      return `Done for today. Level ${fmt(lv(b, "craft"))} cuts ${canCut(b)} logs a day`;
    return "No trees left to cut today";
  }
  // Switching jobs with a log or some raw meat in hand: it goes in storage
  function dropLog(b) {
    const kind = b.job === "craft" && workOf(b)?.kind;
    if (b.raw && task(b) !== "cook") b.raw -= shelve(mySide(b), "meat", b.raw);
    if (b.mat && MADE_AT[b.mat] !== kind) dropMat(b);
    if (b.log && kind !== "bench" && stash(mySide(b), "log", 1)) b.log = false;
  }

  // ---------- Trading ----------
  // One shop on each side, and one person or wolf in each. They have to be in the middle, so both sides trust them.
  // Everybody comes once a day to buy one thing with what he paid them. Things from the other side bring them closer
  // to the middle.
  const SIDES = ["forest", "village"],
    shopOf = (side) => (side === "village" ? S.stall : S.stand),
    tradeSide = (b) => b.shopAt || "village",
    backOf = (side, by) => ({
      x: shopOf(side).x - (by && vend?.side === side ? 24 : 0),
      y: shopOf(side).y - 9,
    }),
    mayTrade = (b) => b.id === "trader" || (middle(b.wild) && !isKin(b)),
    clerkAt = (side) =>
      [...hands(), ...S.people.filter(merchant)].find((b) => b.job === "trade" && tradeSide(b) === side),
    // Close enough to the counter to hand somebody something
    atShop = (side) => {
      const q = shopOf(side);
      return !!q && !down && !hutIn && !shop && !resting() && dist(boy(), q) < 34;
    },
    // Whoever is selling right now
    seller = (side) => {
      if (!shopOf(side) || sky() !== "light") return null;
      // While the boy is working there, he does it
      if (S.running || vend?.side === side) return null;
      const b = clerkAt(side);
      if (
        b &&
        !b.with &&
        task(b) === "trade" &&
        dist(b, backOf(side)) < 16 &&
        (b.id !== "trader" || S.tradeKnown || S.awake === S.day)
      )
        return b;
      return null;
    },
    soldAt = (side) => (S.tradeSold[side][0] === S.day ? S.tradeSold[side][1] : 0),
    mostAt = (b) => Math.floor(CFG.trade.each * lv(b, "trade") + 1e-6),
    // What it has enough of to sell
    onSale = (side) =>
      KINDS.filter(
        (k) =>
          CFG.trade.price[k] &&
          ((S.goods[side][k] && held(side, k) > CFG.trade.keep) || (side === "village" && S.shelf[k] > 0)),
      ),
    // The best thing they can afford
    wish = (b, side) =>
      onSale(side)
        .filter((k) => CFG.trade.price[k] <= (b.cash || 0))
        .sort((x, y) => CFG.trade.price[y] - CFG.trade.price[x])[0],
    livesAt = (b) => ((b.human ? woodsy(b) : !towny(b)) ? "forest" : "village"),
    shopper = (b) =>
      sky() === "light" &&
      b.bought !== S.day &&
      !b.with &&
      !isKin(b) &&
      b.job !== "trade" &&
      !(b.load || b.cut > 0 || b.flee) &&
      (b.human || (b.job !== "follow" && (b.collar || b.wild <= CFG.feral)));
  // ---------- Working at a shop ----------
  // The boy opens it from the shop's menu. Customers show up one after another, and ask for something that side sells. He
  // has to have it on him, so he runs to a stockpile and back while they wait, and he has to serve them in order.
  const buysToday = (b) => (b.buys?.[0] === S.day ? b.buys[1] : 0),
    justWent = (b) => b.buys?.[0] === S.day && S.t - (b.buys[2] ?? -99) < CFG.trade.rush.again,
    inLine = (b) => vend?.line.find((e) => e.id === b.id),
    someone = (id) => hands().find((b) => b.id === id) || S.people.find((b) => b.id === id),
    // What's left of something, after everybody in line gets theirs
    spareFor = (side, k) =>
      held(side, k) + pocket(k) - vend.line.reduce((a, e) => a + (e.k === k && !e.free ? e.n : 0), 0),
    wishes = (b) =>
      Object.keys(CFG.trade.price).filter(
        (k) =>
          S.goods[vend.side][k] &&
          spareFor(vend.side, k) > 0 &&
          CFG.trade.price[k] <= (b.id === "trader" ? S.purse : b.cash || 0),
      ),
    customer = (b) =>
      !inLine(b) &&
      !justWent(b) &&
      !b.with &&
      !b.flee &&
      !isKin(b) &&
      !(b.load || b.cut > 0) &&
      !stranded(b) &&
      b.job !== "follow" &&
      (!flooded() || livesAt(b) === vend.side) &&
      (S.running
        ? b.human && b.id !== "trader"
        : b.id === "trader"
          ? vend.side === "forest" && willSpree()
          : b.job !== "trade" &&
            (b.human || vend.side === "forest" || b.collar || b.wild <= CFG.feral) &&
            buysToday(b) < CFG.trade.rush.visits) &&
      (S.running || wishes(b).length > 0);
  function startVend(side) {
    if (sky() !== "light" || !shopOf(side)) return;
    closeMenu();
    // A little to the left, so nobody's order covers his face
    Object.assign(boy(), { x: shopOf(side).x - 10, y: shopOf(side).y - 9, mv: false });
    faceY = "d";
    sitting = working = false;
    vend = {
      side,
      t: 0,
      of: 0,
      next: null,
      line: [],
      look: 0,
      away: 0,
      served: 0,
      lost: 0,
      made: 0,
      tips: 0,
    };
    emit();
  }
  function stopVend(why = "") {
    if (!vend) return;
    const { side, served, lost, made, tips } = vend;
    for (const b of [...hands(), ...S.people]) b.shopping = null;
    vend = null;
    toast(
      `${why}${
        served
          ? `You served ${served} ${served === 1 ? "customer" : "customers"}${lost ? `, and ${lost} gave up` : ""}.${
              made
                ? side === "village"
                  ? ` The trader made ${made} copper${tips ? `, and you got ${tips} in tips` : ""}.`
                  : ` You made ${made} copper${tips ? `, and ${tips} in tips` : ""}.`
                : ""
            }`
          : lost
            ? "Nobody got what they came for."
            : "You closed the shop."
      }`,
    );
    if (served) save();
  }
  function vendStep(dt) {
    const { side, line } = vend,
      q = shopOf(side),
      R = CFG.trade.rush;
    if (!q || S.stage !== "play" || resting() || down || shop) return stopVend();
    if (sky() !== "light") return stopVend("It's getting dark. ");
    // Everybody has their own timer, and they all run at the same time
    for (const e of [...line]) {
      const b = someone(e.id);
      if (b && (e.left -= dt) > 0) continue;
      line.splice(line.indexOf(e), 1);
      if (!b) continue;
      vend.lost++;
      b.shopping = null;
      b.buys = [S.day, R.visits];
      pop(b.x, b.y - (b.human ? 30 : 20), "forget it", "#ff9a7a", true);
      sfxAt("close", b);
    }
    // He can run off and get things, but not for the rest of the day
    const at = atShop(side);
    if (at) vend.away = 0;
    else if (!line.length && (vend.away += dt) > 25) return stopVend("You walked away. ");
    const next = vend.next && someone(vend.next);
    if (vend.next) {
      vend.t += dt;
      // Something got in their way
      if (!next || vend.t > vend.of + 12) {
        if (next) Object.assign(next, { shopping: null, buys: [S.day, buysToday(next) + 1] });
        vend.next = null;
      }
      return;
    }
    if (dist(boy(), q) > R.near || line.length >= R.line || (vend.look -= dt) > 0) return;
    vend.look = 1;
    const near = [...hands(), ...S.people.filter((p) => p.id === "trader" && !hands().includes(p))]
      .filter(customer)
      .sort((a, b) => dist(a, q) - dist(b, q));
    vend.none = near.length
      ? ""
      : !S.running && !Object.keys(CFG.trade.price).some((k) => S.goods[side][k] && spareFor(side, k) > 0)
        ? "There's nothing left to sell"
        : hands().some((b) => justWent(b))
          ? "Waiting for customers"
          : "Nobody else has anything to spend";
    const b = near[(Math.random() * Math.min(4, near.length)) | 0];
    if (!b) return;
    // The bar runs out a little after they get there
    const [lo, hi] = R.gap;
    Object.assign(vend, {
      next: b.id,
      t: 0,
      of: dist(b, q) / (CFG.speed.man * 0.8) + lo + Math.random() * (hi - lo),
    });
    b.shopping = side;
  }
  // They made it to the counter, and say what they want
  function joinLine(b) {
    b.f = boy().x < b.x ? -1 : 1;
    if (vend.next !== b.id) return;
    vend.next = null;
    vend.look = 0.4;
    const R = CFG.trade.rush,
      free = S.running,
      all = free ? ["carrot", "branch", "stone", "berries", "fur"] : wishes(b),
      k = oneOf(all);
    if (!k) return void (b.shopping = null);
    const most = b.id === "trader" ? CFG.trade.spree : R.most,
      purse = b.id === "trader" ? S.purse : b.cash || 0,
      top = free ? 1 : Math.min(most, spareFor(vend.side, k), Math.floor(purse / CFG.trade.price[k]));
    vend.line.push({
      id: b.id,
      k,
      n: b.id === "trader" ? top : 1 + ((Math.random() * top) | 0),
      left: R.wait,
      // The first time, it's all the trader's own stuff
      free,
    });
    sfxAt("pick", b);
  }
  function serveNext() {
    const [e] = vend.line,
      b = e && someone(e.id),
      { side } = vend;
    if (!b) return;
    if (!e.free && pocket(e.k) < e.n) {
      toast(
        `You need ${list({ [e.k]: e.n })} on you. Get ${e.n === 1 ? "it" : "them"} from a stockpile, and come back.`,
      );
      return sfx("close");
    }
    const fast = e.left / CFG.trade.rush.wait > 0.5;
    vend.line.shift();
    vend.served++;
    vend.look = 0.4;
    b.shopping = null;
    b.buys = [S.day, buysToday(b) + 1, S.t];
    pop(b.x, b.y - (b.human ? 30 : 20), list({ [e.k]: e.n }), "#ffe0b8");
    if (!e.free) {
      const cost = e.n * CFG.trade.price[e.k];
      unpocket(e.k, e.n);
      vend.made += cost;
      paidFor(b, side, e.k, e.n, cost);
      const tip =
        b.human && fast && (b.id === "trader" ? S.purse : b.cash) >= CFG.trade.rush.tip
          ? CFG.trade.rush.tip
          : 0;
      if (tip) {
        if (b.id === "trader") S.purse -= tip;
        else b.cash -= tip;
        vend.tips += tip;
        gain("copper", tip);
      }
      pop(boy().x, boy().y - 34, `+${cost}${tip ? ` and ${tip} tip` : ""}`, "#ffb08c");
      sfx("coin");
    } else sfx("pick");
    improve("trade", S.running ? CFG.trade.lesson : CFG.works.trade * 2);
    teach("trade");
    if (S.running && boy().trade >= 1) {
      stopVend();
      toast("The trader is counting what's in the dish.");
    }
  }
  // The copper: the village's shop is the trader's, and the one in the forest is the boy's
  function paidFor(b, side, k, n, cost) {
    const human = b.human;
    if (b.id === "trader") {
      S.purse -= cost;
      S.shelf[k] = (S.shelf[k] || 0) + n;
      S.spree = S.day;
    } else {
      b.cash -= cost;
      b.bought = S.day;
      // Something from the other side, but never past the middle
      const mid = (CFG.deaf + CFG.feral) / 2,
        way =
          side === livesAt(b) ? 0 : side === "forest" ? Math.max(0, mid - b.wild) : Math.min(0, mid - b.wild);
      b.tradeWay = Math.sign(way) * Math.min(CFG.trade.move, Math.ceil(Math.abs(way)));
    }
    if (side === "village") S.purse += cost;
    else if (human) gain("copper", cost);
    else stash("forest", "meat", cost);
    S.sales.push([
      side,
      k,
      human || side === "village" ? cost : 0,
      human || side === "village" ? 0 : cost,
      n,
    ]);
  }
  // Once a day the trader goes to the forest himself, if somebody's selling there and he has the copper
  const willSpree = () =>
    S.tradeKnown &&
    S.spree !== S.day &&
    S.purse > CFG.purse / 2 &&
    sum(S.shelf) < CFG.trade.shelf &&
    !person("trader")?.with;
  // Which shop somebody is going to, if any
  function shopTrip(b) {
    if (vend && (vend.next === b.id || inLine(b))) return (b.shopping = vend.side);
    if (!S.tradeKnown) return (b.shopping = null);
    if (b.id === "trader") {
      const go =
        willSpree() &&
        S.t > 25 &&
        sky() === "light" &&
        !flooded() &&
        seller("forest") &&
        onSale("forest").some((k) => CFG.trade.price[k] <= S.purse);
      return (b.shopping = go ? "forest" : null);
    }
    if (!shopper(b)) return (b.shopping = null);
    // Not everybody at once
    const line = hands(),
      turn = 6 + (line.indexOf(b) % 12) * 6;
    if (S.t < turn) return null;
    const ok = (side) => {
      const by = seller(side);
      return (
        !!by &&
        (b.human || side === "village") &&
        !!wish(b, side) &&
        (!flooded() || side === livesAt(b)) &&
        soldAt(side) + line.filter((o) => o !== b && o.shopping === side).length < mostAt(by)
      );
    };
    if (b.shopping && ok(b.shopping)) return b.shopping;
    const home = livesAt(b);
    return (b.shopping = [...SIDES].sort((x, y) => (x === home) - (y === home)).find(ok) || null);
  }
  const counter = (b, side) => {
    const q = shopOf(side);
    // One behind the other, and whoever is on the way stops at the end
    if (vend?.side === side) {
      const at = vend.line.findIndex((e) => e.id === b.id);
      return { x: q.x + 11 + (at < 0 ? vend.line.length : at) * 27, y: q.y + 14 };
    }
    const n = hands()
      .filter((o) => o.shopping === side)
      .indexOf(b);
    return { x: q.x + [0, 15, -15, 28, -28][Math.max(0, n) % 5], y: q.y + 13 + (n > 2 ? 9 : 0) };
  };
  function purchase(b, side) {
    if (vend?.side === side) return joinLine(b);
    const by = seller(side);
    b.shopping = null;
    if (!by) return;
    b.f = by.x < b.x ? -1 : 1;
    const trader = b.id === "trader",
      k = trader
        ? onSale(side)
            .filter((m) => CFG.trade.price[m] <= S.purse)
            .sort((x, y) => CFG.trade.price[y] - CFG.trade.price[x])[0]
        : wish(b, side);
    if (!k) return void (trader && (S.spree = S.day));
    const price = CFG.trade.price[k],
      n = trader ? Math.min(CFG.trade.spree, held(side, k) - CFG.trade.keep, Math.floor(S.purse / price)) : 1;
    // What the trader brought back from the forest goes first
    if (side === "village" && S.shelf[k] > 0) lessOf(S.shelf, k, n);
    else S[key(side, k)] -= n;
    paidFor(b, side, k, n, price * n);
    S.tradeSold[side] = [S.day, soldAt(side) + 1];
    pop(b.x, b.y - (b.human ? 30 : 20), list({ [k]: n }), "#ffe0b8");
    pop(by.x, by.y - 34, `+${price * n} ${b.human ? "copper" : "meat"}`, "#ffb08c");
    practice(by, "trade", CFG.works.trade);
  }
  // The first time he sells the trader something after the mail, the trader has an idea
  function runTalk() {
    S.runAsk = S.day;
    talk(
      "The trader",
      "He takes off his purple hat and puts it on you. It's way too big, and it covers your eyes.\n\nThen he goes around to the front of the shop and taps on the counter, like a customer.",
      [
        [
          "Go behind the counter",
          () => {
            S.running = true;
            talk(
              "Your turn",
              "When you open the shop, people get in line. Serve them in order, before they give up.\n\nIt's all his stuff and his copper this time, so you can't lose anything. In your own shop, you need to have what they want on you.",
              [
                ["Open the shop", () => (save(), startVend("village"))],
                ["Fix your hat first", save],
              ],
            );
          },
        ],
        ["Give it back for now", () => openMenu("shop")],
      ],
    );
  }
  function tradeTalk() {
    S.running = false;
    S.tradeKnown = true;
    const p = person("trader");
    p.trade = Math.max(3, p.trade || 0);
    p.shopAt = "village";
    p.job = p.own = "trade";
    talk(
      "The trader",
      "He counts what's in the dish. Then he counts it again, because it can't be that much.\n\nHe looks at you behind his counter. He looks at the trees on the other side of the river. You can tell that he's never thought about going over there before.",
      [
        [
          "Look at the trees too",
          () =>
            talk(
              "You learned to trade",
              `You can build a trading hut in the forest now, close to the bridge. What it makes is yours. The shop in the village is still his, so he keeps what it makes, and spends it on your things.\n\nCustomers spend what you paid them for extra jobs. Something from the other side brings them ${CFG.trade.move} closer to the middle.\n\nYou can work there yourself, or pick somebody between ${CFG.deaf} and ${CFG.feral} wild. Have them follow you while you sell, and they'll learn it.`,
              [["Keep the hat", save]],
            ),
        ],
      ],
    );
  }
  // Everything about one shop
  function shopTalk(side) {
    const now = clerkAt(side),
      rich = hands().filter(
        (b) => (b.human || side === "village") && !isKin(b) && b.cash > 0 && b.job !== "trade",
      );
    if (side === "village" && merchant(person("trader"))) return traderTalk();
    talk(
      side === "village" ? "The trader's shop" : "Your trading hut",
      [
        side === "village"
          ? `It's his shop, so he keeps what it makes. He has ${S.purse} copper to buy things from you with${sum(S.shelf) ? `, and ${list(S.shelf)} from the forest to sell` : ""}.`
          : "What it makes is yours.",
        now
          ? mayTrade(now)
            ? `${now.name} runs it, and can serve ${mostAt(now)} customers a day. ${soldAt(side) ? `${soldAt(side)} so far today.` : "Nobody came by yet today."}`
            : `${now.name} is too ${now.wild < CFG.deaf ? "tame" : "wild"} to run it.`
          : `Nobody runs it. Somebody between ${CFG.deaf} and ${CFG.feral} wild who can trade could, or you can work here yourself.`,
        onSale(side).length
          ? `It's selling ${list(Object.fromEntries(onSale(side).map((k) => [k, 0]))).replace(/\b0 /g, "")}.`
          : `There's nothing to sell. It keeps the last ${CFG.trade.keep} of everything.`,
        rich.length
          ? `${rich.length} ${rich.length === 1 ? "customer has" : "customers have"} something to spend.`
          : S.payCoin
            ? "Nobody has any copper. They only get it when you pay them for an extra job."
            : "Nobody has any copper. Pay people in copper for their extra jobs, and they'll spend it here.",
      ]
        .filter(Boolean)
        .join(" "),
      [
        ...(sky() === "light" ? [["Work here", () => startVend(side)]] : []),
        ...(side === "village" ? [["Trade with him", () => openShop()]] : []),
        ["Pick what it sells", () => goodsTalk(side)],
        ...(side === "forest" ? [["Destroy it", () => startWreck("stand|forest")]] : []),
        ["Leave", null],
      ],
      { crew: `shop|${side}`, redo: () => shopTalk(side) },
    );
  }
  function goodsTalk(side) {
    talk(
      side === "village" ? "What the shop sells" : "What the trading hut sells",
      `Pick anything from the ${side}'s storage. Customers only ask for these. Whoever works here never sells the last ${CFG.trade.keep}, but you can.`,
      [
        ...KINDS.filter((k) => CFG.trade.price[k] && (held(side, k) > 0 || S.goods[side][k])).map((k) => [
          `${S.goods[side][k] ? "✓ " : ""}${THINGS[k]}, ${CFG.trade.price[k]} copper (${held(side, k)})`,
          () => {
            S.goods[side][k] = !S.goods[side][k];
            goodsTalk(side);
          },
        ]),
        ["Done", () => (save(), shopTalk(side))],
      ],
    );
  }

  // ---------- The mailbox ----------
  function mailTalk() {
    S.mailKnown = true;
    talk(
      "The trader",
      "He's scratching little marks on a piece of wood. He puts it in a box, closes the lid, and waits.\n\nThen he points up the road. Somebody very far away is going to look at it.",
      [
        [
          "Look up the road",
          () =>
            talk(
              "You learned to make a mailbox",
              "The city buys a lot more than he does, and it pays a little better. They write down what they want, and you put it in the box.\n\nPress C, and pick a spot on either side of the river. You can have one on each.",
              [["Keep going", () => (save(), openMenu("shop"))]],
            ),
        ],
      ],
    );
  }
  // Three different things they want, out of what he knows how to get
  function writeOffers() {
    const m = CFG.mail,
      can = {
        board: knowsWood(),
        branch: true,
        stone: true,
        flint: boy().scav >= CFG.flintLevel,
        carrot: S.farming,
        bags: S.bag,
        necklace: S.tooth,
        cloth: S.clothKnown,
      };
    while (S.offers.length < m.offers) {
      const kinds = Object.keys(m.sizes).filter((k) => can[k] && !S.offers.some((o) => o.k === k)),
        k = kinds[(Math.random() * kinds.length) | 0];
      if (!k) return;
      const n = Math.round(m.sizes[k] * (Math.random() < 0.35 ? 1.5 : 1));
      S.offers.push({
        id: `${S.day}-${k}`,
        k,
        n,
        pay: Math.round((n * CFG.sell[k] * m.more) / 5) * 5,
        has: 0,
      });
    }
  }
  function openMail() {
    // Nobody picks anything up during a flood
    if (flooded())
      return talk(
        "The mailbox",
        "There's a board nailed over the slot. Somebody drew a very big wave on it, and a very small mailbox.\n\nIt's closed until the water goes down. Your contracts and standing orders will still be here.",
        [["Pat the mailbox", null]],
      );
    S.mailSeen = true;
    writeOffers();
    openMenu("mail");
  }
  // Cooked meat, furs and bones, as much as anybody wants to send
  function posted(k, n) {
    const [pay, lot] = CFG.mail.open[k];
    S.sent[k] = (S.sent[k] || 0) + n;
    if (lot === 1) return void (S.owed += n * pay);
    const all = (S.owedLot[k] || 0) + n;
    S.owed += Math.floor(all / lot) * pay;
    S.owedLot[k] = all % lot;
  }
  // There's room for one mailbox on each side. With only one, it takes care of both sides, and haulers cross the river for it
  // if they can. With two, each of them has its own orders, and only for its own side.
  const otherSide = (side) => (side === "village" ? "forest" : "village"),
    mailAt = (side) => S.mails.filter((q) => sideOf(q) === side),
    // extra: counting what isn't finished yet
    bothMails = (extra) =>
      SIDES.every(
        (side) =>
          mailAt(side).length || (extra && S.sites.some((q) => q.k === "mailbox" && sideOf(q) === side)),
      ),
    // Which one somebody on this side would use
    boxSide = (side) => (bothMails() ? side : mailAt("forest").length ? "forest" : "village");
  // Turn a standing order on or off, or change how much stays home
  function standing(k, keep) {
    const o = S.standing[boxSide(here())][k];
    if (menu !== "mail" || !o) return;
    if (keep === undefined) o.on = !o.on;
    else o.keep = Math.max(0, Math.min(CFG.mail.keep, keep | 0));
    if (o.on) S.ordered = true;
    emit();
  }
  // Can somebody go over there? People have to get along with that side, and a wolf has to be welcome in the village.
  const mayReach = (b, side) =>
      side === "forest"
        ? b.human
          ? b.wild >= CFG.deaf
          : !tooTame(b)
        : b.human
          ? !tooWild(b)
          : !!b.collar || b.wild <= CFG.feral,
    // Whose storage somebody can fill an order from, and which mailbox it goes in
    routes = (b) =>
      !S.mails.length || flooded()
        ? []
        : (b.human ? ["village", "forest"] : ["forest", "village"])
            .map((src) => ({ src, box: boxSide(src) }))
            .filter((r) => mayReach(b, r.src) && mayReach(b, r.box));
  function orderFor(b) {
    for (const { src: side, box } of routes(b))
      for (const [k, o] of Object.entries(S.standing[box])) {
        if (!o.on) continue;
        const taken = [...haulers("village"), ...haulers("forest")].reduce(
            (a, h) =>
              a +
              (h !== b && h.load?.act === "stock" && h.load.src === side && h.drops[0]?.k === k
                ? h.drops[0].n
                : 0),
            0,
          ),
          most = loadOf(b, k),
          n = Math.min(most, held(side, k) - o.keep - taken);
        if (n >= Math.min(most, CFG.mail.batch) && n > 0) return { k, n, src: side, box };
      }
    return null;
  }
  // Put something in the box. The copper comes in the morning.
  function send(id, n) {
    if (menu !== "mail") return;
    if (CFG.mail.open[id]) {
      n = Math.min(n, have(id));
      if (n < 1) return;
      use(id, n);
      posted(id, n);
      return emit();
    }
    const o = S.offers.find((q) => q.id === id);
    if (!o) return;
    n = Math.min(n, o.n - o.has, have(o.k));
    if (n < 1) return;
    use(o.k, n);
    o.has += n;
    if (o.has >= o.n) {
      S.owed += o.pay;
      S.offers = S.offers.filter((q) => q !== o);
      note(`You filled a contract for ${list({ [o.k]: o.n })}. ${o.pay} copper is coming in the morning.`);
    }
    emit();
  }
  // Who can't bring anything to this mailbox, and why
  const whoPosts = () => {
    const box = boxSide(here());
    return (bothMails() ? [box] : ["village", "forest"])
      .map((side) => {
        const all = haulers(side);
        if (!all.length) return `Nobody is hauling in the ${side}.`;
        if (all.some((b) => routes(b).some((r) => r.src === side))) return "";
        return box === "village"
          ? `Whoever hauls in the forest can't come over here. People and wolves have to be ${CFG.feral} wild or less, and a wolf can also wear a sparkly collar. Or build a mailbox in the forest, too.`
          : `Whoever hauls in the village can't come over here. They have to be ${CFG.deaf} wild or more. Or build a mailbox in the village, too.`;
      })
      .filter(Boolean)
      .join(" ");
  };
  const mailMenu = () => ({
    kind: "mail",
    copper: S.copper,
    job: {
      taken: !!S.shift,
      name: "The weaving shop",
      about: !boy().weave
        ? "Bring thread to three weavers. You don't have to know anything yet."
        : boy().weave < 1
          ? `Bring thread to three weavers. You're ${Math.round(boy().weave * 100)}% of the way to your own loom.`
          : `They have a loom for you. ${["You get orders for towels, and blankets are next.", "You get orders for towels and blankets, and shirts are next.", "You get orders for everything they make."][Math.min(2, Math.floor(boy().weave) - 1)]}`,
      late: CFG.city.late,
      most: goalsOn() ? CFG.lean.most : 0,
      warn:
        boy().wild > CFG.city.wild
          ? `They only take people who are ${CFG.city.wild} wild or less. You're ${Math.round(boy().wild)}, so lose some wildness before the morning.`
          : "",
    },
    owed: S.owed,
    side: here(),
    both: bothMails(),
    haulers: whoPosts(),
    open: Object.entries(CFG.mail.open)
      .filter(([k]) => ({ bones: S.boneKnown, board: knowsWood() })[k] ?? true)
      .map(([k, [pay, lot]]) => ({
        id: k,
        icon: k,
        name: THINGS[k],
        price: lot === 1 ? `${pay} copper each` : `${lot} for ${pay} copper`,
        mine: pocket(k),
        most: have(k),
        sent: S.sent[k] || 0,
        ...S.standing[boxSide(here())][k],
        top: CFG.mail.keep,
        there: [held("village", k), held("forest", k)],
      })),
    offers: S.offers.map((o) => ({
      id: o.id,
      icon: o.k,
      name: THINGS[o.k],
      n: o.n,
      has: o.has,
      pay: o.pay,
      mine: Math.min(pocket(o.k), o.n - o.has),
      most: Math.min(have(o.k), o.n - o.has),
    })),
  });

  // ---------- Working in the city ----------
  // The road north, over the stream at the top of the village. The boy is the only one who ever goes there.
  const onBridge = (x) => Math.abs(x - CFG.city.bridge) < 11,
    inStream = (x, y) => y < BROOK.y && x > riverX(y) + RW / 2 && !onBridge(x);
  function northRoad() {
    const me = boy(),
      c = CFG.city,
      back = () => Object.assign(me, { x: c.bridge, y: BROOK.y + 9, mv: false });
    back();
    keys = {};
    stick = null;
    if (S.shift?.day !== S.day)
      return talk(
        "The road to the city",
        S.shift
          ? "They're expecting you tomorrow, right after you wake up."
          : S.mails.length
            ? "It goes on for a very long time. Nobody at the end of it is expecting you.\n\nThere's a page about jobs in the mailbox."
            : "It goes on for a very long time. Nobody at the end of it is expecting you.",
        [["Turn around", null]],
      );
    S.shift = null;
    if (me.wild > c.wild)
      return talk(
        "The weaving shop",
        `A door opens a little bit. Somebody looks at your feet, then your hair, then your teeth.\n\nThe door closes again. They only take people who are ${c.wild} wild or less, and you're ${Math.round(me.wild)}.`,
        [["Close your mouth", save]],
      );
    // Nobody else comes along to work
    for (const p of crew()) if (p.with) Object.assign(p, homeOf(p), { with: false, mv: false, f: -1 });
    for (const w of wolves()) if (w.job === "follow") w.job = "hunt";
    startShift();
  }
  const COLORS = Object.keys(DYE),
    oneOf = (list) => list[(Math.random() * list.length) | 0],
    // How many colors each thing takes
    GOODS = { towel: 1, blanket: 2, shirt: 3 },
    GOODNAME = { towel: "towel", blanket: "striped blanket", shirt: "shirt" },
    canWeave = (k) => boy().weave >= GOODS[k],
    // Where something in the shop is on the canvas. It's far away from everything else.
    AWAY = 100000,
    inShop = (o) => ({ x: AWAY + o.x, y: o.y }),
    byShop = (o, d) => Math.hypot(o.x - shop.x, o.y - shop.y) < d,
    shopPop = (o, t, c, big) => pop(AWAY + o.x, o.y, t, c, big);
  function startShift() {
    const own = boy().weave >= 1,
      first = !S.shifts;
    WEAVERS.forEach((look, i) => dress("weaver" + i, look));
    floats = [];
    shop = {
      ...SHOP.start,
      own, // his own loom, or bringing thread to everybody else's
      hand: null, // { c } for thread, or { k, steps } for something finished
      seats: SHOP.seats.map((_, i) => ({ c: null, left: 0, busy: 1 + i * 2.5 })),
      orders: [],
      next: 1,
      loom: null, // { id: which order, done: colors so far, work, of }
      earned: 0,
      made: 0,
      from: S.t,
    };
    faceY = "u";
    const lines = own
      ? [
          "Your own loom",
          "The one in the middle is empty. Somebody put a little cushion on the chair.\n\nOrders go up on the wall. Pick one, get the colors in the right order, and stand at your loom until each one is done. Then put it on the counter before the time runs out.\n\nThe grey ones are for the others.",
        ]
      : [
          "The weaving shop",
          "Three people, three looms, and more colors than you've ever seen in one place. All of them start talking at once.\n\nThey hold up a color when they need more of it. Get it from the baskets, and bring it to whoever is asking.",
        ];
    if (first || (own && !S.loomSeen)) {
      if (own) S.loomSeen = true;
      talk(...lines, [["Get to work", save]]);
    }
  }
  function endShift() {
    const { earned, made, own } = shop,
      me = boy();
    shop = null;
    floats = [];
    Object.assign(me, { x: CFG.city.bridge, y: BROOK.y + 9, mv: false });
    faceY = "d";
    S.shifts++;
    S.cityDay = S.day;
    S.lean = -CFG.lean.most;
    S.leanT = 0;
    gain("copper", earned);
    note(`You worked in the city, and made ${earned} copper.`);
    talk(
      "Dusk",
      `${own ? `You finished ${made} ${made === 1 ? "order" : "orders"}.` : `You brought them ${made} ${made === 1 ? "thread" : "threads"}.`} One of the weavers counts ${earned} copper into your hand, and you walk home before it gets dark.${!own && me.weave >= 1 ? "\n\nShe points at an empty loom, and then at you. Next time, that one's yours." : ""}`,
      [["Go home", () => (me.weave >= 1 && !S.clothKnown ? clothTalk() : save())]],
    );
  }
  // What the next level of crafting brings, once he knows how to weave
  function craftNews(was) {
    const { shirt, vest } = CFG.city.level,
      now = boy().craft;
    if (!S.clothKnown) return;
    if (was < shirt && now >= shirt)
      note(
        `Crafting ${shirt}. You can make human clothes at a loom now, out of ${RECIPES.shirt.needs.cloth} cloth.`,
      );
    if (was < vest && now >= vest && !S.vestKnown)
      note(`Crafting ${vest}. You could make clothes for anybody now.`);
  }
  function clothTalk() {
    S.clothKnown = true;
    talk(
      "You learned to weave",
      `Your hands keep doing it the whole way home. Over, under, over, under.\n\nYou can weave at home now, too, once you build a loom. It takes ${list(RECIPES.loom.needs)}. ${RECIPES.cloth.needs.cotton} cotton makes one cloth${boy().craft < CFG.city.level.shirt ? `, and at ${CFG.city.level.shirt} crafting you can make human clothes` : ", and you can turn cloth into human clothes"}.\n\nCotton comes from a plant, and the city sells the seeds. They're in the mailbox.`,
      [["Over, under", save]],
    );
  }
  // He's carrying a shirt, and the pup finds it
  function vestTalk() {
    S.vestKnown = true;
    talk(
      "The pup",
      "He smells the shirt you're carrying. He puts his nose in it. Then he puts the rest of himself in it.\n\nHis head comes out of a sleeve. He looks very serious.",
      [
        [
          "Don't laugh",
          () =>
            talk(
              "You learned to make little wolf clothes",
              `It's a shirt with four sleeves. They take ${RECIPES.vest.needs.cloth} cloth.\n\nClick on a wolf next to you to put them on. It's +${CFG.wolfComfort.vest} comfort and −${CFG.wolfComfort.vest} wildness every night. A wolf can wear a collar too, so be careful, or you'll end up with a dog.`,
              [["Laugh a little", save]],
            ),
        ],
      ],
    );
  }
  // Things he only thinks of because of a wolf: lying down next to one that's hunting, a chewed bone, and a shirt
  const hideIdea = () =>
      !S.groundKnown &&
      S.traderMet &&
      goalsOn() &&
      S.taught &&
      S.payKnown &&
      S.furKnown &&
      day() &&
      [by("mid"), ...wolves()].find(
        (o) => o && !o.dog && o.job === "hunt" && !towny(o) && inForest(o) && mayTell(o),
      ),
    boneIdea = () =>
      !S.boneKnown &&
      S.payKnown &&
      S.taught &&
      S.bag &&
      S.spots.length &&
      boy().kill >= CFG.boneHunt &&
      day() &&
      (by("pup") && !by("pup").dog ? mayTell(by("pup")) && by("pup") : fromPack()),
    vestIdea = () =>
      !S.vestKnown &&
      boy().craft >= CFG.city.level.vest &&
      pocket("shirt") &&
      by("pup") &&
      !by("pup").dog &&
      mayTell(by("pup")) &&
      by("pup");
  function newOrder() {
    const kinds = Object.keys(GOODS),
      mine = kinds.filter(canWeave),
      above = kinds.find((k) => !canWeave(k)),
      // The hardest one he knows comes up the most
      other = above && Math.random() < 0.2,
      k = other ? above : Math.random() < 0.6 ? mine[mine.length - 1] : oneOf(mine),
      steps = [];
    while (steps.length < GOODS[k]) {
      const c = oneOf(COLORS);
      if (c !== steps[steps.length - 1]) steps.push(c);
    }
    const of = other ? 8 : CFG.city.time[k];
    shop.orders.push({ id: Math.random(), k, steps, other, left: of, of });
  }
  // Learning in the city: the number goes up over his head there
  const learnWeave = (g) => {
    const me = boy(),
      was = Math.floor(me.weave);
    grow(me, "weave", g);
    improve("craft", g);
    // How far they let him go
    if (Math.floor(me.weave) > was && me.weave < 4)
      shopPop(
        SHOP.seats[1],
        ["your own loom tomorrow!", "blankets now!", "shirts now!"][Math.floor(me.weave) - 1],
        "#ffe27a",
        true,
      );
  };
  // Where he spends his day changes him, a point at a time. Where he sleeps counts by itself, so this stops then.
  function leaning(dt) {
    const me = boy(),
      { every, most } = CFG.lean,
      way = inForest(me) ? 1 : inVillage(me) ? -1 : 0;
    if (S.stage !== "play" || lying) return;
    // A shift goes all the way to the end, however much of the day is left
    if (shop) {
      const at = S.lean + S.leanT / every,
        next = at - (dt * (at + most)) / Math.max(dt, CFG.evening - S.t);
      S.lean = Math.trunc(next);
      S.leanT = (next - S.lean) * every;
      return;
    }
    S.leanT += dt * way;
    if (S.lean * way >= most) S.leanT = way * Math.min(0, S.leanT * way);
    if (Math.abs(S.leanT) < every) return;
    S.lean += way;
    S.leanT -= way * every;
    if (S.leanSeen || !goalsOn()) return;
    S.leanSeen = true;
    toast(
      `You've been in the ${way > 0 ? "forest" : "village"} for a while. Where you spend your day changes you too, up to ${most} wildness either way.`,
    );
  }
  function workShift(vx, vy, dt) {
    const me = boy(),
      c = CFG.city;
    if (S.t >= CFG.evening) return endShift();
    if (me.mv) {
      const d = Math.hypot(vx, vy),
        v = CFG.speed.boy * strength() * dt;
      shop.x = Math.max(12, Math.min(SHOP.w - 12, shop.x + (vx / d) * v));
      shop.y = Math.max(84, Math.min(SHOP.h - 10, shop.y + (vy / d) * v));
      // Around the baskets and the counter, not over them
      if (shop.y > 122 && (shop.x < 112 || shop.x > 128)) shop.y = Math.min(shop.y, 122);
      if (Math.abs(vx) > 0.01) me.f = Math.sign(vx);
      faceY = Math.abs(vx) >= Math.abs(vy) * 0.9 ? "s" : vy < 0 ? "u" : "d";
    }
    if (!shop.own) {
      for (const [i, q] of shop.seats.entries()) {
        if (q.c) {
          if ((q.left -= dt) > 0) continue;
          shopPop(SHOP.seats[i], "never mind", "#ffc9ad");
          Object.assign(q, { c: null, busy: c.busy });
        } else if ((q.busy -= dt) <= 0) Object.assign(q, { c: oneOf(COLORS), left: c.call });
      }
      return;
    }
    if ((shop.next -= dt) <= 0) {
      shop.next = c.order;
      if (shop.orders.length < 3) newOrder();
    }
    for (const o of [...shop.orders]) {
      if (o.made || (o.left -= dt) > 0) continue;
      shop.orders = shop.orders.filter((q) => q !== o);
      if (shop.loom?.id === o.id) {
        shop.loom = null;
        shopPop(SHOP.seats[1], "too late", "#ffc9ad");
      }
    }
    // Weaving goes by itself while he stands there
    const m = shop.loom;
    if (!m?.c || me.mv || !byShop(SHOP.seats[1], 34)) return;
    m.work += dt * handy(me) * strength();
    if (m.work < c.weave) return;
    const o = shop.orders.find((q) => q.id === m.id);
    m.done.push(m.c);
    m.c = null;
    m.work = 0;
    if (m.done.length < o.steps.length) return;
    o.made = true;
    shop.loom = null;
    shop.hand = { k: o.k, steps: o.steps, id: o.id };
    shopPop(SHOP.seats[1], GOODNAME[o.k], "#ffe27a", true);
  }
  // Which order a color would go to: the one on the loom, or the oldest one that starts with it
  const wanted = (c) => {
    const m = shop.loom;
    if (m) {
      const o = shop.orders.find((q) => q.id === m.id);
      return !m.c && o.steps[m.done.length] === c ? o : null;
    }
    return shop.orders.find((o) => !o.other && !o.made && o.steps[0] === c) || null;
  };
  function shopOption() {
    const { hand, own } = shop,
      c = CFG.city,
      near = [
        ...SHOP.baskets.map((q) => ({ q, basket: q.c })),
        ...SHOP.seats.map((q, i) => ({ q, seat: i })),
        { q: SHOP.counter, counter: true },
      ]
        .map((o) => ({ ...o, d: Math.hypot(o.q.x - shop.x, o.q.y - shop.y) }))
        .filter((o) => o.d < 34)
        .sort((a, b) => a.d - b.d)[0];
    if (!near) return null;
    if (near.basket) {
      if (hand?.k || hand?.c === near.basket) return null;
      return { l: `Take the ${near.basket} thread`, f: () => (shop.hand = { c: near.basket }) };
    }
    if (near.counter) {
      if (!hand?.k) return null;
      return {
        l: `Hand over the ${GOODNAME[hand.k]}`,
        f: () => {
          shop.orders = shop.orders.filter((o) => o.id !== hand.id);
          shop.hand = null;
          shop.made++;
          shop.earned += c.pay[hand.k];
          shopPop(SHOP.counter, `+${c.pay[hand.k]} copper`, "#ffcf8a");
          learnWeave(c.learn[hand.k]);
        },
      };
    }
    if (!own) {
      const q = shop.seats[near.seat];
      if (!hand?.c || !q.c) return null;
      return {
        l: `Give the ${hand.c} thread`,
        f: () => {
          if (q.c !== hand.c) return shopPop(SHOP.seats[near.seat], `not ${hand.c}, ${q.c}`, "#ffc9ad");
          shop.hand = null;
          shop.made++;
          shop.earned += c.pay.thread;
          Object.assign(q, { c: null, busy: c.busy });
          shopPop(SHOP.seats[near.seat], `+${c.pay.thread} copper`, "#ffcf8a");
          learnWeave(c.learn.thread);
        },
      };
    }
    if (near.seat !== 1 || !hand?.c) return null;
    return {
      l: `Weave with ${hand.c}`,
      f: () => {
        const o = wanted(hand.c);
        if (!o)
          return shopPop(SHOP.seats[1], shop.loom ? "not that one yet" : "nobody wants that", "#ffc9ad");
        shop.loom ||= { id: o.id, done: [], work: 0 };
        shop.loom.c = hand.c;
        shop.hand = null;
      },
    };
  }
  // The job in the mailbox
  function takeJob() {
    if (menu !== "mail" || S.shift) return;
    S.shift = { day: S.day + 1 };
    note("They're expecting you at the weaving shop tomorrow morning.");
    emit();
  }

  // ---------- The workbench ----------
  function useBench(q) {
    // His hands know how to do it. Yours don't yet
    if (S.woodQ !== 4) return openStation(q);
    const logs = have("log"),
      there = inIt(q, "log");
    talk(
      "The old man's workbench",
      `${there ? `He's still working on ${list({ log: there })}. ` : ""}${logs ? `You have ${list({ log: logs })}.` : "You don't have any logs. Chop down a tree and bring it here."}`,
      [
        ...(logs
          ? [
              [
                "Give him {n}",
                (n) => {
                  n = Math.min(n, have("log"));
                  use("log", n);
                  addTo(q, "has", "log", n);
                  save();
                },
              ],
            ]
          : []),
        ["Leave", null],
      ],
      logs ? { slider: { max: logs, start: pocket("log") || logs } } : {},
    );
  }
  // The old man is still showing him, so he keeps everything on him
  const wasTeaching = () => S.woodQ > 0 && S.woodQ < 7;

  // The pack got the idea from the storehouse, and used it for everything. Now the village gets that back.
  function stockScene(p) {
    talk(
      nameOf(p),
      inWords(
        "{He} walks around your new stockpile twice. {He} picks up a branch and puts it in. Then {he} takes it out, and puts it in again.",
        p,
      ),
      [
        [
          `Let ${him(p)} have this`,
          () =>
            talk(
              S.shed ? "You brought the stockpile back" : "You gave the village more room",
              S.shed
                ? "The storehouse can be just for meat now. Open it and pick what goes where."
                : "There are two of them now, so one can be just for meat. Open it and pick what goes where.",
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }

  // ---------- Using a fire ----------
  // The one that belongs to a side: S.hearth is the town's, and S.fire is the first one he built
  function fireOf(side) {
    return side === "village" ? S.hearth : S.fire;
  }
  function useFire(f) {
    if (S.fireWarm) return openStation(f);
    S.fireWarm = true;
    talk(
      "You learned to trust fire",
      "You hold out your hands, and nothing bites you.\n\nYou never noticed you were cold before.",
      [["Lean in closer", () => openStation(f)]],
    );
  }
  // What else he can do at one that's his: [id, what the button says]
  const stationActs = (q) =>
    stationKind(q) !== "fire" || q === S.hearth
      ? []
      : [
          ...(denFires().includes(q)
            ? []
            : [["sit", students().length && inForest(q) ? "Teach the wolves about fire" : "Rest here"]]),
          ...(inIt(q, "meat") ? [] : [["out", "Put it out"]]),
        ];
  function stationDo(id) {
    const f = station;
    if (menu !== "station" || !stationActs(f).some((a) => a[0] === id)) return;
    closeMenu();
    if (id === "out") return startWreck(`fire|${down ? "den" : flat(f)}`);
    lesson = inForest(f) ? students().map((w) => w.id) : null;
    lessonAt = f;
    sitting = true;
    boy().f = f.x < boy().x ? -1 : 1;
    faceY = "s";
    emit();
  }
  // Half as fast before you've learned it, and twice as fast at 3. The boy is quicker than anybody who does it all day.
  const cookSpeed = (b) => (1 + lv(b, "cook")) / 2;
  // One meat at a time, and only while somebody's standing there. A speed of 1 is somebody who just learned.
  function cookOn(f, speed, dt) {
    if (inIt(f, "meat") < 1) return false;
    if (!(f.left > 0)) f.left = f.of = CFG.cookTime;
    f.left -= dt * speed;
    if (f.left > 0) return false;
    f.left = 0;
    lessOf(f.has, "meat", 1);
    return true;
  }
  // Nobody else hauls, so whoever cooks gets the raw meat and puts the rest away by themselves, like a crafter. Nobody
  // does that before the hauler has shown everybody how.
  const fetches = (side, b) => S.haulKnown && !hisFire(fireOf(side)) && !fireHelp(fireOf(side), b),
    // Is there anything for a cook to do over there?
    toCook = (side, b) => {
      const f = fireOf(side);
      if (!f) return false;
      return (
        b.raw > 0 ||
        (!!S.order[side] &&
          inIt(f, "meat") +
            (fetches(side, b) || haulers(side).some((h) => h !== b) ? held(side, "meat") : 0) >
            0) ||
        (fetches(side, b) && atFire(side) > 0 && room(side, "cooked") > 0)
      );
    };
  // n: which side of the fire to stand on
  function cookStep(b, dt, n) {
    const side = mySide(b),
      f = fireOf(side);
    if (!f) return null;
    const done = doneIn(f, "cooked"),
      full = done >= CFG.stack,
      order = S.order[side],
      here1 = {
        at: b.human
          ? { x: f.x + [17, -17, 12, -12][n % 4], y: f.y + (n % 4 < 2 ? 3 : 14) }
          : { x: f.x + [21, -21, 15, -15][n % 4], y: f.y + (n % 4 < 2 ? 3 : 15) },
        stop: b.human ? 2 : 5,
      };
    if (b.raw > 0)
      return {
        ...here1,
        then: () => {
          addTo(f, "has", "meat", b.raw);
          b.raw = 0;
        },
      };
    if (order && !full && inIt(f, "meat") > 0)
      return {
        ...here1,
        then: () => {
          b.f = f.x < b.x ? -1 : 1;
          if (!cookOn(f, 0.46 * cookSpeed(b), dt)) return;
          addTo(f, "out", "cooked", 1);
          if (f === S.hearth) S.given++;
          cookedOrder(side);
          pop(b.x, b.y - (b.human ? 28 : 18), "+1 cooked", "#ffcf8a");
          practice(b, "cook", CFG.works.cook);
        },
      };
    if (!fetches(side, b)) return null;
    const raw = order && !full ? Math.min(held(side, "meat"), CFG.stack, order < 0 ? CFG.stack : order) : 0;
    if (raw > 0)
      return {
        at: errandSpot({ ...b, carry: null }, "store", "meat", side),
        stop: 14,
        far: true,
        then: () => {
          b.raw = Math.min(raw, held(side, "meat"));
          S[key(side, "meat")] -= b.raw;
        },
      };
    if (done > 0 && room(side, "cooked") > 0)
      return {
        at: errandSpot({ ...b, carry: { cooked: 1 } }, "store", "cooked", side),
        stop: 14,
        far: true,
        then: () => lessOf(f.out, "cooked", stash(side, "cooked", doneIn(f, "cooked"))),
      };
    return null;
  }
  function cookNote(b) {
    const side = mySide(b),
      f = fireOf(side),
      help = f && fireHelp(f, b),
      done = doneIn(f, "cooked"),
      raw = held(side, "meat");
    if (!f) return "No fire to cook on";
    if (side === "village" && !S.townFire) return "Boiling berries";
    if (b.raw > 0) return "Bringing raw meat to the fire";
    if (done >= CFG.stack)
      return help || fetches(side, b)
        ? stuck(side, "cooked", done, help)
        : `There's ${list({ cooked: done })} on the fire, and somebody has to take it`;
    if (!S.order[side]) return "Not cooking, because you said so";
    if (inIt(f, "meat")) return side === "village" ? "Cooking for the village" : "Cooking on your fire";
    if (raw && fetches(side, b)) return "Getting raw meat from storage";
    if (raw) return `Waiting for somebody to bring ${b.human ? him(b) : "it"} raw meat`;
    return S.stockKnown ? "There's no raw meat to cook" : "Looking after the fire";
  }
  // His very first one. It goes straight in his mouth, if he has a hand free
  function firstBite(f) {
    sewing = null;
    if (fits("cooked")) {
      lessOf(f.out, "cooked", pocketIn("cooked", 1));
      return tasteTalk();
    }
    talk(
      "It's done",
      `You reach for it, but your hands are full.\n\nIt can wait on the fire. ${makeRoom()}`,
      [[pocket("berries") ? "Look at your berries" : "Look at your hands", save]],
    );
  }
  // He just took it off the fire
  function firstTaste() {
    if (S.tasted || !pocket("cooked")) return false;
    menu = null;
    tasteTalk();
    return true;
  }
  // His first bite. He's holding it, so eating it is what frees up the slot.
  function tasteTalk() {
    talk("It's done", "It's hot and soft, and it falls apart in your mouth.", [
      [
        "Eat all of it",
        () => {
          S.tasted = true;
          boy().cook = Math.max(1, boy().cook);
          unpocket("cooked", 1);
          S.energy = Math.min(CFG.energy, S.energy + CFG.eat.cooked);
          S.missed = 0;
          S.eaten.cooked = (S.eaten.cooked || 0) + 1;
          talk(
            "You learned to cook",
            "Meat, a fire, and waiting. That's all it was.\n\nThe better you get, the faster it goes.",
            [["Lick your fingers", save]],
          );
        },
      ],
    ]);
  }
  // Haulers only look after the main fire on each side
  // Until he's allowed to use the village's storage, what he cooks over there stays on the fire until he takes it himself
  const hisFire = (f) => f === S.hearth && !S.stockKnown;
  const fireHelp = (f, b) =>
    !!f &&
    mainFire(f) &&
    !hisFire(f) &&
    logHaulers(f === S.hearth ? "village" : "forest").some((o) => o !== b && (o.human || likesFire(o)));

  // ---------- Hauling ----------
  // Somebody with this job carries whatever is needed on their side of the river
  const cookedOrder = (side) => {
    if (S.order[side] <= 0 || --S.order[side]) return;
    note(
      `${side === "village" ? "The cook" : "The wolf at the fire"} finished what you asked for, and stopped cooking.`,
    );
  };
  const onSide = (side) => hands().filter((b) => mySide(b) === side),
    haulers = (side) => onSide(side).filter((b) => b.job === "haul" && b.haul >= 1),
    // Is there somebody at the fire who needs things brought to them?
    hasCook = (side) =>
      (side === "village" || !!S.fire) &&
      onSide(side).some((b) => b.job === "cook" && !b.with && !novice(b) && (b.human || b.cook >= 1));
  // Storage doesn't fill up with logs, so there's always room for food
  const logRoom = (side) => {
    const free = layout(side).reduce((a, q) => a + Math.max(0, q.size - q.used), 0);
    return Math.min(room(side, "log"), Math.floor((free - CFG.logSpare) / CFG.huge.log));
  };
  // ---------- Keeping the stations going ----------
  // Whoever cooks or crafts makes one stack of something, and then it's up to the haulers: they take it to storage, and
  // bring what the next stack takes. That comes before everything else they do.
  const helpers = (side, b) => logHaulers(side).some((o) => o !== b),
    allStations = () => [...S.spots, ...S.looms, ...S.benches, S.hearth, ...(S.fire ? [S.fire] : [])],
    stationsOn = (side) => allStations().filter((q) => sideOf(q) === side && !hisFire(q)),
    // The ones somebody would go to. Not everybody likes fire
    stationsFor = (b) =>
      stationsOn(mySide(b)).filter((q) => stationKind(q) !== "fire" || b.human || likesFire(b)),
    // Nobody works at his other fires
    stationId = (q) => {
      const kind = stationKind(q);
      return kind !== "fire" ? `${kind}|${flat(q)}` : mainFire(q) ? `fire|${sideOf(q)}` : null;
    },
    stationOf = (l) => allStations().find((q) => stationId(q) === l.st),
    // What a station should have ready: [recipe, how many of it]
    wantsAt = (q) => {
      const side = sideOf(q),
        kind = stationKind(q),
        units = unitsOf;
      if (sewing?.at === q) {
        // He got what the first stack takes by himself
        const { k, n, made } = sewing,
          later = n - Math.max(made, units(k));
        if (later > 0) return [[k, Math.min(units(k), later)]];
      }
      // Cooks and sawyers only have one thing to make, and they go through a lot of it
      if (kind === "fire" || kind === "bench") {
        const k = kind === "fire" ? "cooked" : "board",
          n = orderOf(q, k),
          most = kind === "fire" ? CFG.stove : CFG.benchHold,
          here1 =
            kind === "fire"
              ? hasCook(side)
              : crewOf(stationId(q), "craft").some((b) => !b.with && !novice(b));
        return n && here1 ? [[k, n < 0 ? most : Math.min(most, n)]] : [];
      }
      const crew = crewOf(stationId(q), "craft").filter((b) => !b.with && !novice(b)).length;
      return !crew
        ? []
        : ordersOn(side)
            .filter(
              (k) =>
                MADE_AT[k] === stationKind(q) &&
                Object.entries(RECIPES[k].needs).every(([m, n]) => (q.has?.[m] || 0) + held(side, m) >= n),
            )
            .slice(0, Math.max(2, crew))
            .map((k) => [k, toMake(side, k) < 0 ? units(k) : Math.min(units(k), toMake(side, k))]);
    };
  // Take away what's done. full: only whole stacks, because the next one can't start until they're gone.
  function madeErrand(b, full) {
    const side = mySide(b),
      others = haulers(side).filter((o) => o !== b && o.load?.act === "take"),
      all = stationsFor(b)
        .flatMap((q) =>
          Object.entries(q.out || {}).map(([k, n]) => ({
            from: "station",
            st: stationId(q),
            k,
            n,
            his: sewing?.at === q,
          })),
        )
        .map((o) => ({
          ...o,
          left:
            o.n -
            others.reduce(
              (a, { load: l }) => a + (l.from === o.from && l.k === o.k && l.st === o.st ? l.n : 0),
              0,
            ),
        }))
        .filter((o) => o.left > 0 && (full ? o.n >= stackOf(o.k) : !o.his) && takeable(b, o.k) > 0)
        .sort((p, q) => q.left - p.left),
      [o] = all;
    if (!o) return null;
    const { from, k, st } = o;
    return { act: "take", k, n: Math.min(o.left, takeable(b, k)), from, st };
  }
  // Nobody is going to use this anymore, so it goes back
  function backErrand(b) {
    const side = mySide(b);
    for (const q of stationsFor(b)) {
      if (sewing?.at === q) continue;
      const uses = wantsAt(q).flatMap(([k]) => Object.keys(RECIPES[k].needs));
      for (const [k, n] of Object.entries(q.has || {}))
        if (!uses.includes(k) && takeable(b, k) > 0 && !haulers(side).some((o) => o !== b && o.load?.back))
          return {
            act: "take",
            k,
            n: Math.min(n, takeable(b, k)),
            from: "station",
            st: stationId(q),
            back: true,
          };
    }
    return null;
  }
  // ---------- One trip after another ----------
  // A hauler has one inventory, and packs it as full as it can. Every stop is one of these:
  // take: pick up something that's done, or lying on the ground
  // stock: go to storage, put away what's in the bag, and load what a few places need
  // drop: bring some of that to one of them
  // stow: put everything away, because the bag is full or there's nothing else to do
  // b.drops is what's in the bag for somewhere special: { to, id, k, n, got }. Everything else is for storage.
  const slotsFree = (b, k) => {
      const o = onThem(b);
      // Without a bag there's only its mouth, and its breakfast doesn't count
      if (!b.human && !b.bag) o.meat = Math.max(0, o.meat - 1);
      const n = roomIn(o, slotsOf(b), k);
      // Everybody can drag at least one log
      return k === "log" && !b.carry ? Math.max(1, n) : n;
    },
    bagFull = (b) => {
      const o = onThem(b);
      if (!b.human && !b.bag) o.meat = Math.max(0, o.meat - 1);
      return usedBy(o) >= slotsOf(b);
    },
    promised = (b, k) => (b.drops || []).reduce((a, d) => a + (d.got && d.k === k ? d.n : 0), 0),
    // What's in the bag that isn't for anywhere special
    spareIn = (b) =>
      Object.fromEntries(
        Object.entries(b.carry || {})
          .map(([k, n]) => [k, n - promised(b, k)])
          .filter(([, n]) => n > 0),
      ),
    // Nobody picks up something that there's no room for in storage
    takeable = (b, k) => Math.min(slotsFree(b, k), room(mySide(b), k) - (spareIn(b)[k] || 0)),
    // What would go in storage right now: [kind, how many]
    stowable = (b) => {
      const side = mySide(b),
        all = { ...spareIn(b) };
      for (const k of Object.keys(PART)) {
        const n = (b[k] || 0) - (!b.human && k === "meat" ? 1 : 0);
        if (n > 0) all[k] = (all[k] || 0) + n;
      }
      return Object.entries(all)
        .map(([k, n]) => [k, places(side).length ? Math.min(n, room(side, k)) : n])
        .filter(([, n]) => n > 0);
    },
    madeAt = (l) => l.st || l.from;
  // What everybody on this side is waiting for, the most important first: { to, id, k, n, now }.
  // now: a station that somebody works at, so it comes before building.
  function needsOn(b) {
    const side = mySide(b),
      crew = haulers(side),
      coming = (id, k) =>
        crew.reduce(
          (a, o) =>
            a +
            (o.drops || []).reduce(
              (c, d) => c + (d.id === id && d.k === k && (d.got || o.load?.act === "stock") ? d.n : 0),
              0,
            ),
          0,
        ),
      out = [],
      add = (to, id, k, n, now) => {
        n -= coming(id, k);
        if (n > 0) out.push({ to, id, k, n, now });
      };
    if (night()) return out;
    for (const q of stationsFor(b).sort((p, o) => sum(p.has || {}) - sum(o.has || {})))
      for (const [k, units] of wantsAt(q))
        for (const [m, need] of Object.entries(RECIPES[k].needs)) {
          // Nobody walks over there for every single piece of meat
          if (m === "meat" && sewing?.at !== q && inIt(q, m) + coming(stationId(q), m) >= CFG.stack) continue;
          add("station", stationId(q), m, need * units - inIt(q, m), true);
        }
    for (const site of S.sites)
      if (sideOf(site) === side)
        for (const [k, n] of Object.entries(lacking(site)))
          if (KINDS.includes(k)) add("site", `site|${site.id}`, k, n, false);
    return out.filter((d) => d.n > 0);
  }
  // Where one of those places is, or nothing if it's gone
  function dropAtSpot(b, d) {
    const id = d.id.split("|").slice(1).join("|");
    if (d.to === "station") {
      const q = stationOf({ st: d.id });
      return q && { q, ...byStation(q, -1) };
    }
    if (d.to === "site") {
      const q = S.sites.find((o) => o.id === id);
      return q && { q, x: q.x, y: q.y + 14 };
    }
    if (d.to === "mail") {
      const q =
        !flooded() &&
        S.mails
          .filter((o) => mayReach(b, sideOf(o)) && (!id || sideOf(o) === id))
          .sort((p, o) => dist(p, b) - dist(o, b))[0];
      return q && { q, x: q.x + 4, y: q.y + 10 };
    }
    return null;
  }
  // Where a hauler stands at a station. way: -1 is where things go in, and 1 is where they come out
  function byStation(q, way) {
    const kind = stationKind(q);
    return kind === "bench"
      ? { x: q.x, y: q.y + 14 }
      : { x: q.x + (kind === "fire" ? -17 : 14 * way), y: q.y + 9 };
  }
  // Fill the bag for as many places as it can. first: which one matters most
  function packFor(b, needs, first) {
    const side = mySide(b),
      bag = onThem(b),
      left = {};
    // What's in there now gets put away before anything goes in
    for (const [k, n] of stowable(b)) bag[k] -= n;
    if (!b.human && !b.bag) bag.meat = 0;
    const drops = [];
    for (const d of [...needs].sort((p, q) => (q.id === first) - (p.id === first))) {
      left[d.k] ??=
        held(side, d.k) -
        haulers(side).reduce(
          (a, o) =>
            a +
            (o !== b && o.load?.act === "stock"
              ? (o.drops || []).reduce((c, x) => c + (!x.got && x.k === d.k ? x.n : 0), 0)
              : 0),
          0,
        );
      const fit = roomIn(bag, slotsOf(b), d.k),
        n = Math.min(d.n, left[d.k], d.k === "log" && !usedBy(bag) ? Math.max(1, fit) : fit);
      if (n < 1) continue;
      bag[d.k] = (bag[d.k] || 0) + n;
      left[d.k] -= n;
      drops.push({ to: d.to, id: d.id, k: d.k, n, got: false, now: d.now });
    }
    return drops;
  }
  // What to do next, without doing it yet: { load, drops }. Null means there's nothing to do.
  const plan = (b) => still(() => planNow(b));
  function planNow(b) {
    const side = mySide(b),
      day = !night(),
      kept = (b.drops || []).filter((d) => d.got && b.carry?.[d.k] > 0 && dropAtSpot(b, d)),
      me = { ...b, drops: kept },
      go = (load, drops = kept) => ({ load, drops }),
      goods = Object.keys(spareIn(me)).length > 0,
      stow = () => (stowable(me).length ? go({ act: "stow" }) : null);
    // Whatever is already packed for somewhere goes there first, the closest one before the others
    if (kept.length) {
      const [d] = [...kept].sort((p, q) => dist(dropAtSpot(b, p), b) - dist(dropAtSpot(b, q), b));
      return go({ act: "drop", to: d.to, id: d.id });
    }
    const needs = needsOn(me),
      // Something in the bag could go straight to somebody who's waiting for it, like logs to a workbench
      bag = spareIn(me),
      direct = needs.flatMap((d) => {
        const n = Math.min(d.n, bag[d.k] || 0);
        if (n < 1) return [];
        bag[d.k] -= n;
        return [{ ...d, n, got: true }];
      }),
      hand = () => go({ act: "drop", to: direct[0].to, id: direct[0].id }, direct);
    // The first time it's full, everything goes. If the last stack isn't full yet, and there's more right here, take that too.
    const q = nextBody(me),
      body = q &&
        Object.keys(onIt(q)).some((k) => takeable(me, k) > 0) && {
          act: "take",
          from: "body",
          id: q.id,
          at: q,
        };
    if (bagFull(me) && !(body && dist(q, b) < 90)) {
      if (direct.length) return hand();
      const s = stow();
      if (s) return s;
    }
    if (!day) return body ? go(body) : direct.length ? hand() : stow();
    const smart = b.haul >= CFG.smartHaul,
      ready = clock > (b.noStock || 0),
      packed = (list, first) => (ready ? packFor(me, list, first) : []),
      now = needs.filter((d) => d.now),
      made = madeErrand(me, true),
      // Something else on the way, before it goes back to storage
      close = (l, far = 220) => l && goods && dist(l.at || takeSpot(l), b) < far,
      log = looseLogs(me).find((o) => !haulers(side).some((h) => h !== b && h.load?.id === o.id)),
      wood = log &&
        slotsFree(me, "log") > 0 &&
        (needs.some((d) => d.to === "station" && d.k === "log") || logRoom(side) - (bag.log || 0) > 0) && {
          act: "take",
          from: "log",
          k: "log",
          id: log.id,
          at: log,
        },
      some = madeErrand(me);
    if (made) {
      // A good hauler brings what the next stack takes, and only then picks up the last one
      const at = madeAt(made),
        bring = smart && !goods && now.some((d) => d.id === at) ? packed(now, at) : [];
      return bring.some((d) => d.id === at) ? go({ act: "stock" }, bring) : go(made);
    }
    if (body && held(side, "meat") < CFG.stack) return go(body);
    // Then whoever is waiting for something, and what's being built. It all goes in the same trip.
    const bring = needs.length ? packed(needs) : [];
    if (bring.length || direct.length) {
      for (const l of [some, body, wood]) if (close(l)) return go(l);
      return direct.length ? hand() : go({ act: "stock" }, bring);
    }
    if (body) return go(body);
    if (wood) return go(wood);
    if (some) return go(some);
    // It doesn't fit in storage, but maybe the city wants it
    const way = goods && !stowable(me).length && routes(me).find((r) => r.src === side);
    if (way) {
      const all = S.standing[way.box],
        [k, n] = Object.entries(spareIn(me)).find(([m]) => all[m]?.on && held(side, m) >= all[m].keep) || [],
        id = `mail|${way.box}`;
      if (k) return go({ act: "drop", to: "mail", id }, [{ to: "mail", id, k, n, got: true }]);
    }
    const post = !b.carry && ready && orderFor(b);
    if (post)
      return go({ act: "stock", to: "mail", src: post.src }, [
        { to: "mail", id: `mail|${post.box}`, k: post.k, n: post.n, got: false },
      ]);
    const back = backErrand(me);
    if (back) return go(back);
    // With nothing better to do, put it all away, and then take things to the stockpile they belong in
    if (stow()) return stow();
    for (const o of strays(side)) {
      const taken = haulers(side).reduce(
          (a, h) => a + (h !== b && h.load?.sort?.k === o.k ? h.load.sort.n : 0),
          0,
        ),
        n = Math.min(o.n - taken, o.fits - taken, slotsFree(me, o.k));
      if (n > 0 && ready) return go({ act: "stock", sort: { k: o.k, n } });
    }
    return null;
  }
  // Where to walk for this. Stand in front of it, not on it.
  function storeSpot(b, k, out, side = mySide(b)) {
    const list = layout(side),
      q = (out ? givers(list, k)[0] : takers(list, k).find((o) => spaceFor(o, k) > 0)) || list[0];
    return q ? { x: q.x + 5, y: q.y + 15 } : { x: b.x, y: b.y };
  }
  // Everybody else still says it like this: carry is empty when they're getting something
  const errandSpot = (b, where, k, side = mySide(b)) => storeSpot(b, k, !b.carry, side);
  const takeSpot = (l) => byStation(stationOf(l), 1);
  // Into the bag. isNew: it wasn't in storage before, so it counts when it gets there.
  function bagIn(b, k, n, isNew) {
    if (n < 1) return;
    b.carry ||= {};
    b.carry[k] = (b.carry[k] || 0) + n;
    if (isNew) (b.fresh ||= {})[k] = (b.fresh[k] || 0) + n;
  }
  function bagOut(b, k, n) {
    n = Math.min(n, b.carry?.[k] || 0);
    if (n < 1) return 0;
    const side = mySide(b),
      isNew = Math.min(n, b.fresh?.[k] || 0);
    b.carry[k] -= n;
    if (!b.carry[k]) delete b.carry[k];
    if (!Object.keys(b.carry).length) b.carry = null;
    if (isNew) {
      b.fresh[k] -= isNew;
      S.got[key(side, k)] = (S.got[key(side, k)] || 0) + isNew;
      // What the cook cooked was counted when it was raw
      if (b.human && k !== "cooked") putIn(k, isNew);
      if (PART[k] || k === "log") {
        const mine = (S.brought[b.id] ||= {});
        mine[k] = (mine[k] || 0) + isNew;
      }
    }
    if (!b.carry) b.fresh = {};
    return n;
  }
  // Put away everything there's room for
  function stowAll(b) {
    const side = mySide(b),
      told = {};
    for (const [k, n] of Object.entries(spareIn(b))) {
      const put = bagOut(b, k, places(side).length ? Math.min(n, room(side, k)) : n);
      if (!put) continue;
      S[key(side, k)] += put;
      told[k] = put;
    }
    if (Object.keys(told).length) pop(b.x, b.y - (b.human ? 28 : 18), list(told, "+"), "#e0b98a");
    empty(b, Object.keys(PART));
    return Object.keys(told).length > 0;
  }
  // One step of the job. Returns where to go, and what to do there. Null means there's nothing to carry.
  function haulStep(b) {
    if (!b.load) {
      const next = plan(b);
      if (!next) return void (b.drops = []) || null;
      Object.assign(b, next);
    }
    const l = b.load,
      side = mySide(b),
      // On to the next thing right away
      done = () => {
        b.load = null;
        b.worked = true;
        if (b.human && inForest(b)) b.wentOut = true;
        Object.assign(b, plan(b));
      },
      gone = () => ((b.load = null), null);
    if (l.act === "take") {
      if (l.from === "body" || l.from === "log") {
        const q = (l.from === "body" ? S.bodies : S.logs).find((o) => o.id === l.id && !o.whole);
        if (!q) return gone();
        return {
          at: q,
          then: () => {
            if (l.from === "log") {
              const bench = needsOn(b).some((d) => d.to === "station" && d.k === "log"),
                n = Math.min(
                  q.n,
                  slotsFree(b, "log"),
                  bench ? Infinity : Math.max(0, logRoom(side) - (spareIn(b).log || 0)),
                );
              takeLogs(q, n);
              bagIn(b, "log", n, true);
            } else {
              if (!b.carry && both(b)) b.base = hungrier(b);
              for (const k of Object.keys(PART))
                bagIn(b, k, takeFrom(q, k, Math.max(0, takeable(b, k))), true);
            }
            done();
          },
        };
      }
      const from = l.from === "station" && stationOf(l)?.[l.back ? "has" : "out"];
      if (!(from?.[l.k] > 0)) return gone();
      return {
        at: takeSpot(l),
        then: () => {
          grabFrom(b, l, from);
          done();
        },
      };
    }
    if (l.act === "drop") {
      const at = dropAtSpot(b, l);
      if (!at) return gone();
      return {
        at,
        then: () => {
          const told = {};
          for (const d of b.drops.filter((o) => o.id === l.id && o.got)) {
            const n = bagOut(b, d.k, d.n);
            if (!n) continue;
            told[d.k] = (told[d.k] || 0) + n;
            if (d.to === "mail") {
              posted(d.k, n);
              S.hauled[d.k] = (S.hauled[d.k] || 0) + n;
            } else addTo(at.q, "has", d.k, n);
          }
          b.drops = b.drops.filter((o) => o.id !== l.id);
          if (Object.keys(told).length)
            pop(
              b.x,
              b.y - (b.human ? 28 : 18),
              l.to === "mail" ? `sent ${list(told)}` : list(told, "+"),
              "#e0b98a",
            );
          // While it's here anyway
          if (b.haul >= CFG.smartHaul && l.to === "station") takeHere(b, l.id);
          done();
          practice(b, "haul", CFG.works.haul);
        },
      };
    }
    // To storage: everything goes in, and what other places need comes out
    if (l.act === "stow" && !stowable(b).length) return gone();
    const wants = l.sort || b.drops.find((d) => !d.got),
      from = l.src || side;
    if (l.act === "stock" && !wants) return gone();
    return {
      at: wants ? storeSpot(b, wants.k, true, from) : storeSpot(b, stowable(b)[0][0], false),
      then: () => {
        const put = from === side && !l.sort && stowAll(b);
        if (l.sort) {
          const n = Math.min(l.sort.n, held(side, l.sort.k), slotsFree(b, l.sort.k));
          S[key(side, l.sort.k)] -= n;
          bagIn(b, l.sort.k, n);
          b.drops = [];
          if (n < 1) {
            b.noStock = clock + 4;
            return done();
          }
          b.worked = true;
          // It goes to the right place next
          b.load = { act: "stow", sort: null };
          return;
        }
        for (const d of b.drops) {
          if (d.got) continue;
          d.n = Math.max(0, Math.min(d.n, held(from, d.k), slotsFree(b, d.k)));
          if (d.n) S[key(from, d.k)] -= d.n;
          bagIn(b, d.k, d.n);
          d.got = true;
        }
        b.drops = b.drops.filter((d) => d.n > 0);
        // It didn't work out, so something else gets a turn
        if (l.act === "stock" && !b.drops.length) b.noStock = clock + 4;
        done();
        if (put) practice(b, "haul", CFG.works.haul);
      },
    };
  }
  function grabFrom(b, l, from) {
    const n = Math.max(0, Math.min(from[l.k], l.back ? slotsFree(b, l.k) : takeable(b, l.k)));
    if (!n) return;
    lessOf(from, l.k, n);
    bagIn(b, l.k, n, !l.back);
  }
  // Take what's done at the station it's standing at
  function takeHere(b, id) {
    const q = stationOf({ st: id });
    if (sewing?.at !== q) for (const k of Object.keys(q.out || {})) grabFrom(b, { k }, q.out);
  }
  // Told to do something else halfway there: it all goes back
  function setDown(b) {
    b.load = null;
    b.drops = [];
    if (!b.carry) return;
    // Out in the forest, meat and furs stay where they were dropped
    if (b.job === "haul" && inForest(b) && Object.keys(b.carry).some((k) => PART[k]) && dist(b, DEN) > 150) {
      const [n, f, o] = Object.keys(PART).map((k) => b.carry[k] || 0);
      fell("rabbit", n, b.x, b.y + 4, !!b.human, false, f, o);
      for (const k of Object.keys(PART)) delete b.carry[k];
      if (!Object.keys(b.carry).length) b.carry = null;
    }
    if (b.carry) putDown(b); // what there's no room for stays with them
  }
  function fillSticks() {
    const west = () => sticks.filter(inForest).length;
    for (let n = 0; n < 400 && west() < branchMax(); n++) addStick();
    const most = CFG.townBranches + 2 * owned("e");
    for (let n = 0; n < 400 && sticks.length - west() < most; n++) addStick(true);
  }
  function addStick(town) {
    const standing = trees.filter((o) => !o.gone && inVillage(o) === !!town),
      t = standing[(Math.random() * standing.length) | 0];
    if (!t) return;
    const p = { x: t.x + rnd(-15, 15), y: t.y + rnd(5, 14), f: Math.random() < 0.5 ? -1 : 1 };
    if ((town ? townLand(p) : land(p) && dist(p, DEN) > 60) && !sticks.some((q) => dist(p, q) < 40))
      sticks.push({ ...p, id: ++stickId });
  }
  // Somewhere in the village where nothing is in the way
  const townLand = (o) =>
    o.x < X1 - 26 &&
    o.x > riverX(o.y) + RW + 18 &&
    o.y > BROOK.y + 34 &&
    o.y < HH - 20 &&
    dist(o, FIRE) > 90 &&
    !homes.some((h) => Math.abs(h.x - o.x) < 34 && o.y > h.y - 52 && o.y < h.y + 30) &&
    !(Math.abs(o.x - FIELD.x) < 60 && Math.abs(o.y - FIELD.y) < 36) &&
    !tents.some((t) => dist(t, o) < 28) &&
    !S.patches.some((q) => dist(q, o) < 34) &&
    ![STORE, MAN].some((q) => dist(q, o) < 40) &&
    !trees.some((t) => !t.gone && dist(t, o) < 13) &&
    ![...rocks, ...bushes, ...blocks()].some((t) => dist(t, o) < 18);
  // Two stones in the village. Nobody has built anything there yet, and they stay where they are after that.
  function townStones() {
    if (!S.townRocks) {
      S.townRocks = [];
      const free = [];
      for (let y = 60; y < HH - 30; y += 12)
        for (let x = 580; x < X1 - 40; x += 12)
          if (
            townLand({ x, y }) &&
            !trees.some(
              (t) => dist(t, { x, y }) < 24 || (Math.abs(t.x - x) < 24 && t.y > y && t.y < y + 52),
            ) &&
            !blocks().some((b) => dist(b, { x, y }) < 40)
          )
            free.push({ x, y });
      for (const far of [150, 240]) {
        const [q] = free
          .filter((o) => S.townRocks.every((k) => dist(k, o) > 140))
          .sort((a, b) => Math.abs(dist(a, FIRE) - far) - Math.abs(dist(b, FIRE) - far));
        if (q) S.townRocks.push(q);
      }
    }
    for (const q of S.townRocks) rocks.push({ ...q, r: 7 });
  }

  // ---------- Trails, prey and learning ----------
  const land = (o) =>
    o.x > X0 + 26 &&
    o.y > 34 &&
    o.y < HH - 20 &&
    o.x < riverX(o.y) - 18 &&
    !trees.some((t) => !t.gone && dist(t, o) < 13) &&
    ![...rocks, ...bushes, ...blocks()].some((t) => dist(t, o) < 18);
  function addTrail(away) {
    for (let n = 0; n < 80; n++) {
      const far = away || Math.random() < 0.5,
        a = rnd(0, 6.28),
        r = far ? rnd(200, 330) : rnd(85, 150),
        // Some of them are out on the new land
        out = owned("w") && Math.random() < 0.4,
        m = [
          out
            ? { x: rnd(X0 + 30, 40), y: rnd(50, HH - 40) }
            : { x: DEN.x + Math.cos(a) * r, y: DEN.y + Math.sin(a) * r },
        ];
      if (!land(m[0])) continue;
      let d = rnd(0, 6.28);
      for (let g = 0; g < 60 && m.length < CFG.marks; g++) {
        const l = m[m.length - 1],
          p = { x: l.x + Math.cos(d) * rnd(36, 52), y: l.y + Math.sin(d) * rnd(30, 44) };
        if (land(p) && dist(p, DEN) > 70) m.push(p);
        else d += rnd(0.5, 1.5);
        d += rnd(-0.5, 0.5);
      }
      if (m.length < CFG.marks) continue;
      // The better you track, the more deer you find. They stay farther from the pile.
      const [low, more, most] = CFG.deerChance,
        // Only rabbits until the pup has caught his first one
        deer = S.pup ? Math.min(most, low + more * Math.max(0, boy().track - 1)) * (far ? 1.4 : 0.6) : 0;
      trails.push({ k: Math.random() < deer ? "deer" : "rabbit", i: 0, marks: m });
      return true;
    }
    return false;
  }
  // Can you tell whose tracks these are?
  // How dark it is, from 0 to 1
  const gloom = () => {
    const part = (from, to) => Math.max(0, Math.min(1, (S.t - from) / (to - from)));
    return part(CFG.evening, CFG.nightfall) * (1 - part(CFG.firstLight, CFG.dayLength));
  };
  // Tracks and animals fade into the dark until the boy is good enough to see them at night. The wolves don't need to.
  const clear = (skill) => (boy()[skill] >= CFG.nightEyes ? 1 : Math.max(0, 1 - gloom() / 0.7)),
    // Firelight and the village's side of the bridge are bright enough for anybody. 1 is easy to see, 0 is invisible.
    lights = () => [FIRE, ...ownFires(), ...S.lamps],
    seen = (o) =>
      o.x > riverX(o.y) + RW / 2
        ? 1
        : Math.max(
            clear("kill"),
            ...lights().map((f) => Math.min(1, (CFG.firelight + 14 - dist(f, o)) / 24)),
          ),
    inSight = () => prey.filter((p) => seen(p) > 0),
    // The deer that come for the carrots are real ones. Once somebody scares them back into the forest, wolves can chase
    // them too.
    loose = (d) => d.foe && inForest(d) && !(d.wary > clock),
    quarry = () => [...prey, ...raid.filter(loose)],
    pounceable = () => [...inSight(), ...raid.filter((d) => seen(d) > 0)];
  const canTell = (k) => boy().track >= CFG.animals[k].level + 1;
  const grow = (b, k, g, cap = 6) => {
    if (b[k] < cap) b[k] = Math.min(cap, b[k] + g / (1 + b[k] * 0.4));
  };
  const SAY = {
    track: "track",
    kill: "hunt",
    scav: "scavenge",
    cook: "cook",
    haul: "haul",
    guard: "guard",
    farm: "farm",
    craft: "craft",
    trade: "trade",
    fish: "fish",
    teach: "teach",
  };
  // Everybody else gets better at whatever they're doing, and their number shows up the same way
  function practice(b, k, g) {
    workedAt(b, k, g);
    const was = b[k],
      hunts = k === "track" || k === "kill",
      o = hunts && b.pair && helpFrom(b),
      better = novice(b) ? skillsOf(b.job).includes(k) : hunts ? o && lv(o, k) > b[k] : taughtBy(b, k);
    grow(b, k, better ? g * CFG.pair.learn : g);
    if (b[k] === was) return; // as good as anybody gets
    // A number over every head all day is too much, so it's only when they reach a whole new level
    if (Math.floor(b[k] + 1e-6) > Math.floor(was + 1e-6))
      pop(b.x, b.y - (b.human ? 38 : 28), `${SAY[k]} ${fmt(b[k])}!`, "#ffe27a", true);
    learned(b, k, was);
  }
  // The boy gets better at something, and the number shows up over his head
  function improve(k, g) {
    const me = boy(),
      was = me[k];
    grow(me, k, g);
    if (me[k] === was) return;
    if (k === "craft") craftNews(was);
    const level = Math.floor(me[k] + 1e-6) > Math.floor(was + 1e-6);
    const at = shop ? inShop(shop) : me;
    pop(
      at.x,
      at.y - (k === "teach" ? 46 : 36),
      `${SAY[k]} ${fmt(me[k])}${level ? "!" : ""}`,
      level ? "#ffe27a" : "#8fd07a",
      level,
    );
  }
  // Whoever is following you watches what you do, and learns it
  function teach(k, times = 1) {
    const me = boy(),
      how = CFG.watch[k],
      say = SAY[k],
      can = `can ${say} now!`;
    let taught = false;
    for (const b of hands()) {
      if (b[k] >= me[k] || dist(b, me) > 130 || b.forgot?.[k] !== undefined) continue;
      if (b.human ? !b.with : b.job !== "follow") continue;
      if (k === "cook" && !b.human && !likesFire(b)) continue; // too scared to look
      const was = b[k];
      if (b.human) b[k] += (me[k] - b[k]) * Math.min(0.8, how.person * times * teaching());
      else grow(b, k, how.wolf * times * teaching(), me[k]);
      taught = true;
      // What they're at now, and a bigger moment when they can do it by themselves
      if (was < 1 && b[k] >= 1) pop(b.x, b.y - (b.human ? 30 : 20), can, "#ffe27a", true);
      else pop(b.x, b.y - (b.human ? 28 : 18), `${say} ${fmt(b[k])}`, "#8fd07a");
      learned(b, k, was);
    }
    if (taught && me.teach) improve("teach", CFG.teachGain);
  }
  // Furs and bones are like fire: every wolf and person learns it once, by being there while somebody does it
  const LORE = { furs: "furs", boned: "bones" };
  function getsIt(b, k) {
    b[k] = true;
    pop(
      b.x,
      b.y - (b.human ? 30 : 20) - (k === "boned" ? 10 : 0),
      `knows about ${LORE[k]}!`,
      "#ffe27a",
      true,
    );
    note(`${b.name} knows about ${LORE[k]} now.`);
  }
  function teachParts() {
    const me = boy(),
      know = [...(S.furKnown ? ["furs"] : []), ...(S.boneKnown ? ["boned"] : [])];
    let taught = false;
    for (const b of hands()) {
      if (dist(b, me) > 130 || (b.human ? !b.with : b.job !== "follow")) continue;
      for (const k of know)
        if (!b[k]) {
          getsIt(b, k);
          taught = true;
        }
    }
    if (taught && me.teach) improve("teach", CFG.teachGain);
  }
  // Hunters who are out there together show each other, whichever of them does the harvesting. A wolf and a person only
  // do that at the same hunting spot, and the boy still has to teach the first wolf and the first person himself.
  function showParts(b) {
    if (task(b) !== "hunt") return;
    const together = (o) =>
        o !== b &&
        dist(o, b) < CFG.pair.near &&
        ["hunt", "learn"].includes(task(o)) &&
        o.job === "hunt" &&
        !o.flee &&
        (!!o.human === !!b.human || (!!b.pair && o.pair === b.pair && getAlong(b, o))),
      crew = [b, ...hands().filter(together)];
    for (const k of Object.keys(LORE))
      if (crew.some((o) => o[k]))
        for (const o of crew) if (!o[k] && hands().some((q) => q[k] && !!q.human === !!o.human)) getsIt(o, k);
  }
  // How much faster everyone learns from him: 1 is normal
  const teaching = () => 1 + CFG.teachBonus * Math.max(0, boy().teach - 1);
  // Somebody knows how to hunt now. It doesn't change how wild they are. That only happens overnight, a little at a time.
  // The ones who learned before there was a number start out wild enough for it.
  function hunts(p) {
    if (p.track < 1 || p.kill < 1) return;
    if (!S.wildTown) p.wild = Math.max(p.wild, CFG.hunts);
    if (p.id === "hunter") return; // he has a scene for it
    note(
      `${p.name} can hunt now.` +
        (mayRoam(p)
          ? ""
          : ` ${He(p)} has to be ${CFG.deaf} wild to go without you, and ${low(He(p))}'s at ${Math.round(p.wild)}.`),
    );
  }
  // Somebody got good enough at something to do it by themselves
  function learned(b, k, was) {
    if (was >= 1 || b[k] < 1) return;
    if (b.human && (k === "track" || k === "kill")) hunts(b);
    if (
      k === "scav" ||
      k === "cook" ||
      k === "haul" ||
      k === "guard" ||
      k === "farm" ||
      k === "craft" ||
      k === "trade" ||
      k === "fish"
    ) {
      note(
        `${b.name} can ${{ scav: "scavenge" }[k] || k} now.` +
          (b.id === "boy" || (b.work?.job === k && b.job === k)
            ? ""
            : k === "guard"
              ? ` Take ${b.human ? him(b) : "it"} to a guard post to put ${b.human ? him(b) : "it"} to work.`
              : b.human || S.payKnown
                ? ` Take ${b.human ? him(b) : "it"} to ${{ scav: "a stockpile", haul: "a stockpile", cook: "a fire", farm: "a field", craft: "a crafting spot", trade: "a shop", fish: "a fishing spot" }[k]} to put ${b.human ? him(b) : "it"} to work.`
                : ""),
      );
      if (k === "fish" && !b.human && !S.wolfFish) {
        S.wolfFish = true;
        leaveWord("wolfFish", b);
      }
      if (k === "cook" && !b.human && !S.wolfCook) {
        S.wolfCook = true;
        leaveWord("wolfCook", b);
      }
    } else if (b.id === "cook" && b.track >= 1 && b.kill >= 1) {
      leaveWord("laugh", b);
    }
  }
  // Bringing jobs home. The pack comes to the pile while he's there, and has some notes once he tells them.
  const meeting = () =>
    S.stage === "play" &&
    !down &&
    !hutIn &&
    !shop &&
    !deaf() &&
    inForest(boy()) &&
    dist(boy(), DEN) < 190 &&
    (jobsAsk() || deerAsk());
  function deerTalk(w) {
    S.guardKnown = true;
    talk(
      w.name,
      `"So every night," says ${low(w.name)}, very slowly, "all the deer go to the same place."\n\nYou nod.\n\n"And the people are upset about this."`,
      [
        [
          "Ask for somebody to guard it",
          () =>
            talk("The old wolf", '"And what do we get?"', [
              [
                "Do your best chicken",
                () =>
                  talk("The pack", 'Nobody says anything for a while.\n\n"Do it again," says the pup.', [
                    [
                      "Do it again",
                      () =>
                        talk(
                          "An idea for the carrots",
                          `They've never guarded anything, and they need somewhere to do it from. Press C and build a guard post close to her field.\n\nThen have a wolf follow you, and guard there together for one night. After that, you can pick who guards from the post. A wolf does it for one chicken a night.\n\nThe field is right next to the town fire, so it has to be a wolf who isn't scared of fire.${farmerCalm() ? "" : " Tell the farmer first. They're her carrots."}`,
                          [["Keep going", save]],
                        ),
                    ],
                  ]),
              ],
            ]),
        ],
      ],
    );
  }
  function jobsTalk() {
    S.payKnown = true;
    talk(
      "Home",
      "You tell the pack about jobs. One wolf, one thing, every day, because you said so.\n\nNobody moves. Then the middle wolf starts to growl, and it spreads.",
      [
        [
          "Wait for it to stop",
          () =>
            talk(
              "The old wolf",
              '"Tracking and hunting, we do anyway," he says. "Anything else is extra."\n\nThey all look at your meat.',
              [
                [
                  "Fair enough",
                  () =>
                    talk(
                      "You taught the wolves about jobs",
                      `Every station is a job now. Have a wolf follow you while you do something, and it learns how. Then open the place where you do that, like a fire or a stockpile, and leave it there.\n\nTracking and hunting are free. Anything else costs ${CFG.pay} raw meat a day${places("forest").length ? " from the stockpile" : ". Right now, nobody has that much saved"}.\n\nOnce the people hear about this, they'll want the same deal, but cooked.`,
                      [["Keep going", save]],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
  }
  function advance(tr, who) {
    who.worked = who.hunted = true;
    const at = tr.marks[tr.i];
    if (who.id === "boy") {
      spend(CFG.cost.track);
      const better = wolves().some((w) => w.track > who.track && dist(w, who) < 90);
      const was = who.track;
      improve("track", better ? 0.15 : 0.1);
      for (const k of Object.keys(CFG.animals)) {
        const at = CFG.animals[k].level + 1;
        if (was < at && who.track >= at) note(`Tracking ${at}. You can tell ${k} tracks apart now.`);
      }
      if (was < CFG.nightEyes && who.track >= CFG.nightEyes)
        note(`Tracking ${CFG.nightEyes}. You can see tracks in the dark now.`);
      for (const w of wolves()) if (w.job === "follow" && dist(w, who) < 95) w.worked = w.hunted = true;
      teach("track");
    } else {
      practice(who, "track", CFG.works.track);
      // Whoever is learning from them sees how it's done
      const o = who.pair && helpFrom(who);
      if (o && lv(o, "track") < lv(who, "track")) practice(o, "track", CFG.works.track);
    }
    if (++tr.i >= tr.marks.length) {
      trails.splice(trails.indexOf(tr), 1);
      const p = {
        k: tr.k,
        x: at.x + rnd(-14, 14),
        y: at.y - 22,
        got: 0,
        left: null,
        f: 1,
        script: tr.script,
        by: new Set(),
        a: rnd(0, 6),
      };
      if (!land(p)) p.y = at.y + 8;
      prey.push(p);
      if (tr.script) {
        S.stage = "hunt";
        talk(
          "The kill",
          'The middle wolf pushes past you, low to the ground. "Stay close to it, and jump when you can."',
          [["Run", null]],
        );
      } else toast((who.id === "boy" ? "You" : who.name) + " found a " + tr.k + ".");
      if (who.human) p.man = who.id;
    } else if (tr.script) toast(["Split hoofprints. A deer.", "Scat, and it's still warm."][tr.i - 1]);
  }
  function caught(p) {
    if (p.spot) {
      // One less tonight
      raid = raid.filter((d) => d !== p);
      S.farm.down = [S.day, (S.farm.down?.[0] === S.day ? S.farm.down[1] : 0) + 1];
    } else prey.splice(prey.indexOf(p), 1);
    const a = CFG.animals[p.k],
      me = boy(),
      mine = p.by.has(me);
    // Being close by counts as hunting together, for everyone who came along
    const near = !p.script && !resting() && dist(me, p) < 150;
    if (mine || near) {
      sfxAt("caught", p);
      for (const h of crew()) if (h.with && dist(h, p) < 150) p.by.add(h);
      for (const w of wolves()) if (w.job === "follow" && dist(w, p) < 150) p.by.add(w);
    }
    // It stays where it fell, until somebody harvests it
    const people = [...p.by].filter((b) => b.human),
      forTown = people.length > 0,
      q = fell(p.k, a.meat, p.x, p.y, forTown);
    if (!forTown) S.caught = true;
    if (mine) q.wait = clock + CFG.finders;
    if (mine || near) {
      const was = me.kill;
      improve("kill", p.script ? 0.5 : mine ? 0.32 : 0.16);
      if (was < CFG.nightEyes && me.kill >= CFG.nightEyes)
        note(`Hunting ${CFG.nightEyes}. You can see animals in the dark now.`);
    }
    for (const b of p.by) {
      if (b !== me) b.worked = b.hunted = true;
      // Everybody in the chase learns a little, even the ones who are better at it than he is. Whoever is still learning
      // from him gets their part below.
      const student = b.human ? b.with : b.job === "follow";
      if (b !== me && (!student || b.kill >= me.kill)) practice(b, "kill", CFG.works.kill);
    }
    if (mine || near) teach("kill");
    const pup = by("pup");
    if (S.stage === "play" && !S.pup && p.k === "rabbit" && ready(pup) && dist(pup, p) < 150) S.pupAsk = true;
    if (S.helping && !S.furKnown && people.includes(hunter()) && dist(hunter(), me) < 200) S.furAsk = true;
    if (p.script) {
      S.stage = "ask";
      boy().track = Math.max(0.5, boy().track);
      toast("Your first hunt.");
    } else
      toast(
        (forTown
          ? (mine ? "You and " + (people[0].look ? people[0].name : low(people[0].name)) : people[0].name) +
            " caught"
          : mine
            ? "You helped catch"
            : "The pack caught") + ` a ${p.k}.`,
      );
  }

  // The pup can track and hunt, so the next rabbit is his
  const ready = (b) => b.track >= 1 && b.kill >= 1;
  function pupTalk() {
    S.pup = true;
    S.news.push("The pup caught his first rabbit.");
    talk(
      "The pup's first catch",
      "The pup is dragging a rabbit home and tripping over it the whole way.\n\nHe drops it at your feet.",
      [
        [
          "Tell him he did well",
          () => {
            if (S.village)
              return talk("The old wolf", '"You\'re a good teacher."', [
                ["Sit up a little straighter", save],
              ]);
            talk(
              "The old wolf",
              '"You\'re a good teacher."\n\nHe lifts his nose. There\'s smoke across the river. "They walk on two legs over there. Like you."',
              [["Look east", save]],
            );
          },
        ],
      ],
    );
  }

  // ---------- Scavenging for others ----------
  // Everything this wolf or person could go and pick up. Each has a key, so two of them don't go for the same one.
  // No berries: picked already today, or still growing
  const bare = (i) => bushes[i].gone || S.picked[i] === S.day || S.day < (bushes[i].day || -9) + CFG.bushDays;
  const young = (i) => S.day < (bushes[i].day || -9) + CFG.bushDays;
  function findable(b) {
    return [
      // stop: how close they need to get
      ...sticks.map((q) => ({ key: "s" + q.id, x: q.x, y: q.y, stop: 7 })),
      ...rocks.flatMap((q, i) => (leftIn(i, b).length ? [{ key: "r" + i, x: q.x, y: q.y, stop: 17 }] : [])),
      ...bushes.flatMap((q, i) => (bare(i) ? [] : [{ key: "b" + i, x: q.x, y: q.y, stop: 16 }])),
    ];
  }
  const nextFind = (b, ok) => still(() => nextFindNow(b, ok));
  function nextFindNow(b, ok) {
    const side = mySide(b),
      fits = (k) => room(side, k) > 0 || (both(b) && room(poorer(k), k) > 0),
      all = findable(b).filter((q) => ok(q) && b.skip?.[q.key] !== S.day && fits(FINDS[q.key[0]]));
    const now = b.goal && all.find((q) => q.key === b.goal);
    if (now) {
      // Not getting any closer? Leave it for today
      const d = dist(now, b);
      if (d < b.near - 3 || d <= now.stop) {
        b.near = d;
        b.nearAt = clock;
      }
      if (clock - b.nearAt < 6) return now;
      b.skip = { [now.key]: S.day, ...(b.skip || {}) };
    }
    const taken = hands()
      .filter((o) => o !== b)
      .map((o) => o.goal);
    const next = all.filter((q) => !taken.includes(q.key)).sort((p, q) => dist(p, b) - dist(q, b))[0];
    b.goal = next ? next.key : null;
    b.near = 1e4;
    b.nearAt = clock;
    b.sn = 0;
    return next;
  }
  // Standing over it: a few seconds later it's in their mouth or hands
  function pickUp(b, dt) {
    if (b.carry) return;
    b.sn = (b.sn || 0) + dt * eff(b, "scav");
    if (b.sn < CFG.gather) return;
    const kind = b.goal[0],
      i = +b.goal.slice(1);
    if (kind === "s") {
      sticks = sticks.filter((q) => q.id !== i);
      b.carry = { branch: 1 };
    } else if (kind === "r") {
      const found = leftIn(i, b);
      b.carry = Object.fromEntries(found.map((k) => [k, digs(b, k)]));
      for (const k of found) (k === "flint" ? S.flinted : S.mined)[i] = S.day;
    } else {
      S.picked[i] = S.day;
      b.carry = { berries: CFG.perBush };
    }
    b.goal = null;
    b.sn = 0;
    b.worked = true;
    if (both(b)) b.base = poorer(Object.keys(b.carry)[0]);
    practice(b, "scav", CFG.works.scav);
  }
  function putDown(b) {
    const mine = (S.brought[b.id] ||= {});
    const out = {};
    for (const [k, n] of Object.entries(b.carry)) {
      const put = stash(mySide(b), k, n);
      if (!put) continue;
      out[k] = put;
      mine[k] = (mine[k] || 0) + put;
      if (put < n) b.carry[k] = n - put;
      else delete b.carry[k];
    }
    if (Object.keys(out).length) pop(b.x, b.y - 20, list(out, "+"), "#e0b98a");
    if (!Object.keys(b.carry).length) b.carry = null;
  }
  // { branch: 1, stone: 2 } becomes "1 branch, 2 stones"
  const ONE = {
    carrot: "carrot",
    seeds: "bag of carrot seeds",
    fur: "fur",
    bags: "bag",
    treat: "dog treat",
    collar: "sparkly collar",
    pelt: "fur outfit",
    bones: "bone",
    necklace: "bone necklace",
    fang: "bone collar",
    beads: "village necklace",
    cotton: "cotton",
    cloth: "cloth",
    cseeds: "bag of cotton seeds",
    shirt: "human outfit",
    vest: "little wolf outfit",
    branch: "branch",
    stone: "stone",
    flint: "flint",
    berries: "berry",
    meat: "raw meat",
    cooked: "cooked meat",
    log: "log",
    board: "board",
    lantern: "lantern",
    copper: "copper",
  };
  const MANY = {
    ...ONE,
    carrot: "carrots",
    seeds: "bags of carrot seeds",
    fur: "furs",
    bags: "bags",
    treat: "dog treats",
    collar: "sparkly collars",
    pelt: "fur outfits",
    bones: "bones",
    necklace: "bone necklaces",
    fang: "bone collars",
    beads: "village necklaces",
    cseeds: "bags of cotton seeds",
    shirt: "human outfits",
    vest: "little wolf outfits",
    lantern: "lanterns",
    branch: "branches",
    stone: "stones",
    berries: "berries",
    log: "logs",
    board: "boards",
  };
  for (const [k, one] of [
    ...Object.entries(TOOLS).map(([k, q]) => [k, low(q.name)]),
    ["clothbag", "cloth bag"],
    ["toolbag", "tool backpack"],
  ]) {
    ONE[k] = one;
    MANY[k] = one + "s";
  }
  const list = (o, sign = "") =>
    Object.entries(o)
      .map(([k, n]) => `${sign}${n} ${(n === 1 ? ONE : MANY)[k]}`)
      .join(", ");

  // ---------- Movement and wolf behaviour ----------
  // Something's in the way: slide around it, and try the other side if that isn't working.
  // Every try lasts longer than the one before, so nobody goes back and forth behind a big house forever.
  // px, py: which way it pushed them. Sliding along its edge always gets them past it, whatever angle they came from.
  function around(b, dt, px, py) {
    if (clock - (b.bumped || 0) > 2) b.tries = 0;
    b.bumped = clock;
    b.blocked = (b.blocked || 0) + dt;
    if (b.blocked > 1.1 * (1 + (b.tries || 0))) {
      b.blocked = 0;
      b.tries = Math.min(6, (b.tries || 0) + 1);
      b.turn = b.turn === -1 ? 1 : -1;
    }
    const far = Math.hypot(px, py) || 1,
      way = (0.9 * (b.turn || 1)) / far;
    return { x: py * way, y: -px * way };
  }
  // A guard on the way to the village, or anyone over there on the way home, has to use the bridge
  const bank = (o) => (o.x < riverX(o.y) - 2 ? 0 : o.x > riverX(o.y) + RW + 2 ? 2 : 1);
  function viaBridge(b, p) {
    if (bank(b) === bank(p)) return p;
    return bank(b) !== 1 && Math.abs(b.y - BR) > 6
      ? { x: bank(b) ? riverX(BR) + RW + 16 : riverX(BR) - 16, y: BR }
      : { x: b.x + (p.x > b.x ? 30 : -30), y: BR };
  }
  // Bumped by somebody else, but never off the bridge
  function shove(b, dx, dy) {
    if (!wet(b.x + dx, b.y)) b.x += dx;
    if (!wet(b.x, b.y + dy)) b.y += dy;
  }
  // One step, without getting wet. Where the river bends, they step away from it and keep going
  function alongRiver(b, nx, ny, s) {
    if (!wet(nx, ny)) return void Object.assign(b, { x: nx, y: ny });
    if (!wet(b.x, ny) && Math.abs(ny - b.y) > s * 0.2) return void (b.y = ny);
    const out = b.x < riverX(b.y) + RW / 2 ? -1 : 1;
    for (let k = 1; k < 5 && Math.abs(ny - b.y) > s * 0.2; k++)
      if (!wet(b.x + out * s * k, ny))
        return void Object.assign(b, { x: b.x + out * Math.min(k, 2) * s, y: b.y });
    if (!wet(nx, b.y)) b.x = nx;
  }
  // Anybody who ends up in the river anyway climbs out: onto the bridge if it's close, or onto the nearest side
  function climbOut(b, dt) {
    // The very edge counts too. From there they'd try to walk to the bridge through the water
    const edge = b.id !== "boy" && bank(b) === 1 && Math.abs(b.y - BR) > 20;
    if (!wet(b.x, b.y) && !edge) return;
    const go = 60 * dt,
      mid = riverX(b.y) + RW / 2;
    if (Math.abs(b.y - BR) < 60 && !flooded()) b.y += Math.sign(BR - b.y) * go;
    else b.x += (b.x < mid ? -1 : 1) * go;
    b.mv = true;
    b.lie = false;
  }
  function to(b, goal, sp, dt, stop = 3) {
    const over = !!b.over || (!b.human && b.x > riverX(b.y) - 9),
      p = over ? viaBridge(b, goal) : goal;
    if (p !== goal) stop = 0;
    const dx = p.x - b.x,
      dy = p.y - b.y,
      d = Math.hypot(dx, dy);
    b.mv = d > stop;
    if (!b.mv) return true;
    const s = Math.min(sp * dt, d),
      nx = b.x + (dx / d) * s,
      ny = b.y + (dy / d) * s;
    if (over) alongRiver(b, nx, ny, s);
    else Object.assign(b, { x: nx, y: ny });
    if (Math.abs(dx) > 2) b.f = Math.sign(dx);
    if (!over) b.x = Math.min(b.x, riverX(b.y) - 10);
    const ox = b.x,
      oy = b.y;
    push(b, b.job === "trade" ? blocks().filter((o) => !o.shop) : blocks());
    if (ox !== b.x || oy !== b.y) {
      const slide = around(b, dt, b.x - ox, b.y - oy);
      const sx = b.x + slide.x * s,
        sy = b.y + slide.y * s;
      if (!over || !wet(sx, sy)) {
        b.x = sx;
        b.y = sy;
      }
    } else b.blocked = 0;
    return false;
  }
  // ---------- Where everybody stands when he stops ----------
  // Whoever is with him gathers around him, each in their own spot: next to him first, and then behind him. Not in the
  // river, and not behind a tree or a button if there's anywhere else to stand.
  const withHim = (b) =>
      b.id !== "boy" && (called1(b) || (b.human ? !!b.with : b.job === "follow" && !waiting(b))),
    // From the best spots to the worst: next to him, then rows behind him, and in front of him last
    AROUND = [2, -18, -40, -60, -80, -100, 24]
      .flatMap((y, row) =>
        [0, -24, 24, -47, 47, -70, 70].map((x) => [x, y, Math.hypot(x, y) + (row === 6) * 200]),
      )
      .filter(([x, y]) => (x || y < -30) && Math.hypot(x, y) < 112)
      .sort((a, b) => a[2] - b[2]);
  let covered = { t: -9, list: [] }, // every button and list on the screen, in the game's own pixels
    crowd = { t: -9, at: new Map() };
  function onScreen() {
    if (clock - covered.t < 0.25 && clock >= covered.t) return covered.list;
    const o = cv.getBoundingClientRect(),
      me = boy(),
      find = (q, bad) =>
        [...cv.parentElement.querySelectorAll(q)]
          .map((e) => e.getBoundingClientRect())
          .filter((e) => e.width && e.height)
          .map((e) => ({
            bad,
            l: (e.left - o.left) / sc,
            r: (e.right - o.left) / sc,
            t: (e.top - o.top) / sc,
            b: (e.bottom - o.top) / sc,
          }));
    // Some buttons come and go with whoever is close. Until he walks again, nobody steps back under one of those.
    const now = [
        // He can still click on somebody through the day, but not through a button
        ...find(".cu-actions button, .cu-toasts, .cu-hud button", 8),
        ...find(".cu-corner > *", 4),
      ],
      same = (p, q) => ["bad", "l", "r", "t", "b"].every((k) => Math.abs(p[k] - q[k]) < 1),
      kept =
        covered.at === `${me.x},${me.y}`
          ? covered.list
              .filter((q) => !now.some((p) => same(p, q)))
              .map((q) => ({ ...q, bad: Math.min(q.bad, 5) }))
          : [];
    covered = {
      t: clock,
      at: `${me.x},${me.y}`,
      list: [...now, ...kept],
    };
    return covered.list;
  }
  // How bad a spot is: 8 for behind a button or off the screen, 4 for behind a list, and 2 for behind a tree
  function hides(p) {
    const x = p.x - cam.x,
      y = p.y - cam.y;
    if (x < 12 || x > cv.width - 12 || y < 26 || y > cv.height - 6) return 8;
    return Math.max(
      0,
      ...onScreen()
        .filter((q) => x + 11 > q.l && x - 11 < q.r && y + 3 > q.t && y - 24 < q.b)
        .map((q) => q.bad),
      trees.some((t) => !t.gone && Math.abs(t.x - p.x) < 15 && t.y > p.y && t.y - p.y < 44) ? 2 : 0,
    );
  }
  const standable = (p) =>
    p.x > X0 + 14 &&
    p.x < X1 - 14 &&
    p.y > 34 &&
    p.y < HH - 10 &&
    (p.x < riverX(p.y) - 6 || p.x > riverX(p.y) + RW + 6) &&
    (bank(boy()) === 1 || bank(p) === bank(boy())) && // on his side of the river
    !blocks().some((o) => dist(o, p) < o.r + 7);
  function gatherCrew() {
    const me = boy(),
      was = crowd.at,
      at = new Map(),
      spots = AROUND.map(([x, y, far], i) => ({ i, far, x: me.x + x, y: me.y + y }))
        .filter(standable)
        .map((p) => ({ ...p, bad: hides(p) })),
      // Some wolves won't go near a fire or somebody they don't know, so they get to pick first
      list = hands()
        .filter(withHim)
        .map((b) => ({ b, ok: b.human ? spots : spots.filter((p) => safe(b, p) === p) }))
        .sort((p, q) => p.ok.length - q.ok.length),
      taken = new Set(),
      take = (b, p) => (taken.add(p.i), at.set(b.id, p)),
      best = (ok) => Math.min(...ok.filter((p) => !taken.has(p.i)).map((p) => p.bad));
    // Whoever already has a good spot keeps it
    for (const { b, ok } of list) {
      const p = ok.find((q) => q.i === was.get(b.id)?.i);
      if (p && !taken.has(p.i) && p.bad <= best(ok) + 2) take(b, p);
    }
    // The rest take one that's out in the open, close to him, and on their way
    for (const { b, ok } of list) {
      if (at.has(b.id)) continue;
      const [p] = ok
        .filter((q) => !taken.has(q.i))
        .sort(
          (p, q) =>
            p.bad - q.bad || Math.floor(p.far / 26) - Math.floor(q.far / 26) || dist(p, b) - dist(q, b),
        );
      if (p) take(b, p);
    }
    crowd = { t: clock, at, x: me.x, y: me.y };
  }
  // The spot for one of them, or nothing while he's walking or indoors
  let stood = 0;
  function crewSpot(b) {
    const me = boy();
    if (me.mv) stood = clock;
    if (me.mv || clock - stood < 0.15 || down || hutIn || shop) return null;
    if (
      clock - crowd.t > 0.3 ||
      clock < crowd.t ||
      !crowd.at.has(b.id) ||
      crowd.x !== me.x ||
      crowd.y !== me.y
    )
      gatherCrew();
    return crowd.at.get(b.id) || null;
  }
  // Somebody chased them out of the village once. Now they wait on the other side of the bridge.
  // They stay there until he comes back, or until nobody over there would be scared of them
  const waiting = (b) =>
    b.job === "follow" &&
    !inForest(boy()) &&
    (flooded()
      ? sideOf(b) === "forest"
      : S.payKnown
        ? !!b.shy && workers().some((p) => !friends(b, p))
        : S.chased);
  // The pup sleeps wherever he fell asleep, until morning or until he's told to do something
  const napping = (b) =>
    b.id === "pup" && S.nap?.day === S.day && (!S.nap.until || S.nap.until > clock) && !b.flee;
  // Everybody who's out hunting for the pack right now, and isn't busy with something else
  const pack = () =>
    wolves().filter((w) => task(w) === "hunt" && !w.flee && !w.full && !w.load && !napping(w) && !pal(w));
  // The pack splits up into pairs, and each pair has its own tracks. One of them follows those, and the other one stays
  // close, and is in front once there's something to chase. With an odd number, one of them goes along with a pair.
  const teamed = { at: -9, list: [] },
    by2 = (of) => (a, b) => of(b) - of(a) || (a.id < b.id ? -1 : 1);
  function huntTeams() {
    if (teamed.at === clock) return teamed.list;
    teamed.at = clock;
    // Somebody who's only bringing something home is still part of it
    const all = wolves()
        .filter((w) => task(w) === "hunt" && !napping(w) && !pal(w))
        .sort(by2((w) => lv(w, "track") - lv(w, "kill") / 2)),
      n = Math.max(1, all.length >> 1),
      noses = all.slice(0, n).sort(by2((w) => lv(w, "track"))),
      teeth = all.slice(n).sort(by2((w) => -lv(w, "kill")));
    // The best tracker gets the weakest hunter, so every pair catches something
    teamed.list = noses.map((w, i) => [w, ...(i === n - 1 ? teeth.slice(i) : teeth.slice(i, i + 1))]);
    return teamed.list;
  }
  const teamOf = (b) => huntTeams().find((q) => q.includes(b)) || [b],
    // Whoever is out there right now. If one of them is busy, the other one does both.
    teamNow = (b) => {
      const out = pack(),
        now = teamOf(b).filter((w) => out.includes(w));
      return now.length ? now : [b];
    },
    tracker = (b) => teamNow(b)[0],
    // Once they've found something, the best hunter is in front
    chasers = (b) => [...teamNow(b)].sort(by2((w) => lv(w, "kill"))),
    // What they'd go after: anything that gets up close to them. Nobody runs across the whole forest for somebody else's
    prizes = (b, buddy = pal(b)) => {
      const near = buddy ? [leads(b, buddy) ? b : buddy] : [b, tracker(b)];
      return quarry().filter(
        (o) =>
          safe(b, o) === o &&
          ((buddy && o.man === buddy.id) || near.some((w) => dist(o, w) < (o.spot && !buddy ? 420 : 200))),
      );
    },
    // The tracks that other hunters are on already
    tracksFor = (b) => {
      const ours = b.human ? [b] : teamOf(b),
        taken = new Set([...wolves(), ...crew()].filter((o) => !ours.includes(o) && o.tr).map((o) => o.tr));
      return trails.filter((q) => q !== boy().tr && !taken.has(q));
    };
  // More pairs than tracks. It says so once a day, when it keeps happening
  let wanting = { day: 0, t: 0 };
  function noTracks(dt) {
    if (wanting.day !== S.day) wanting = { day: S.day, t: 0 };
    if (S.noTracks === S.day || huntTeams().length < 2 || (wanting.t += dt) < CFG.noTracks) return;
    S.noTracks = S.day;
    toast(
      `There aren't enough tracks for all your hunters.${owned("w") < CFG.landMax ? ` A bigger forest has more.${S.signs.w ? " Read the sign at the edge of it." : ""}` : ""}`,
    );
  }
  // Tracks can end up under a tree or something somebody built. After a couple of seconds right next to them, that's
  // close enough, or they'd walk around it all day.
  const circling = new WeakMap(),
    closeTo = (b, m, dt) => {
      const t = dist(b, m) < 30 ? (circling.get(b) || 0) + dt : 0;
      circling.set(b, t);
      return t > 2 ? 30 : 6;
    };
  function sniffOut(b, sp, dt, roam) {
    if (!b.tr || !trails.includes(b.tr) || !roam(b.tr.marks[b.tr.i])) {
      const from = groundOf(b) || b;
      b.tr =
        tracksFor(b)
          .filter((t) => roam(t.marks[t.i]))
          .sort((a, c) => dist(a.marks[a.i], from) - dist(c.marks[c.i], from))[0] || null;
      b.sn = 0;
    }
    if (!b.tr) return (noTracks(dt), false);
    const mark = b.tr.marks[b.tr.i];
    if (!to(b, mark, sp * 0.9, dt, closeTo(b, mark, dt))) return true;
    // Everybody who came along sniffs around too
    const help = pack().reduce((a, w) => a + (w !== b && dist(w, b) < 90 ? eff(w, "track") / 2 : 0), 0);
    const o = b.pair && helpFrom(b);
    b.sn =
      (b.sn || 0) + dt * (eff(b, "track") + help + (o ? eff(o, "track") / 2 : 0)) * (o ? mixed(b, o) : 1);
    if (b.sn >= CFG.sniff) {
      b.sn = 0;
      advance(b.tr, b);
    }
    return true;
  }
  // Guarding all night counts, and so does one good walk through it with him. Running to the mailbox doesn't.
  // If he sleeps through the night, whoever guards over there was still out there for all of it.
  const townDay = (w) =>
    w.town >= CFG.townTime ||
    (task(w) === "guard" && inVillage(postOf(w)) && (isPaid(w, "guard") || !extra(w, "guard")));
  // Whoever lives over there is there all day anyway
  const villageDay = (w) => towny(w) || townDay(w);
  function brain(b, i, dt) {
    const me = boy(),
      sp = CFG.speed.wolf * (b.hungry ? 0.7 : 1),
      ok = (o) => safe(b, o) === o,
      roam = (o) => dist(o, DEN) < CFG.roam + owned("w") * STRIP && ok(o);
    b.lie = b.full = false;
    if (inVillage(b) && !b.flee && (b.job === "follow" || task(b))) b.town = (b.town || 0) + dt;
    if (napping(b)) {
      b.x = S.nap.x;
      b.y = S.nap.y;
      b.lie = true;
      b.mv = false;
      return;
    }
    if (S.stage === "berries") {
      b.lie = to(b, slot(i), 58, dt) && b.id !== "old";
      return;
    }
    if (S.stage === "lead") {
      const m = trails[0].marks[trails[0].i];
      if (b.id === "old") return to(b, { x: m.x - 16, y: m.y - 4 }, 62, dt);
      if (b.id === "mid") return to(b, { x: me.x - 26, y: me.y + 12 }, 80, dt, 10);
      b.lie = true;
      return;
    }
    if (S.stage === "hunt") {
      const p = prey[0];
      if (b.id === "mid" && p) return to(b, p, sp, dt, 12);
      if (b.id === "old" && p) return to(b, { x: p.x - 100, y: p.y + 24 }, 55, dt, 20);
      b.lie = true;
      return;
    }
    if (S.stage === "ask") {
      if (b.id === "old") {
        b.mv = false;
        return;
      }
      if (b.id === "mid") return to(b, slot(2), 60, dt);
      b.lie = true;
      return;
    }
    if (lesson?.includes(b.id) && lessonAt) return atLesson(b, dt);
    // Somebody yelled. Straight home, no looking back
    if (stranded(b)) b.flee = false;
    if (b.flee) {
      b.over = false;
      if (waiting(b) && bank(b) === 0) b.flee = false;
      else if (to(b, slot(i, true), 215, dt) || dist(b, DEN) < 60) b.flee = false;
      return;
    }
    // He whistled for it
    if (called1(b)) {
      b.over = true;
      b.lie = false;
      if (to(b, crewSpot(b) || rallySpot(b), 215, dt, 6)) b.f = me.x < b.x ? -1 : 1;
      return;
    }
    // It can't get home, so it lies down next to the water
    if (stranded(b) && b.job !== "follow") {
      b.over = false;
      b.lie = to(b, shore(b), sp, dt, 4);
      return;
    }
    if (b.job === "follow") {
      b.over = true; // they'll follow you anywhere, even over the bridge
      // And into the den, if there's room
      if (down && !scared(b, i)) return void (b.lie = to(b, DOOR, sp, dt));
      const n = wolves()
          .filter((w) => w.job === "follow")
          .indexOf(b),
        p = quarry().find((p) => ok(p) && dist(p, me) < 140 && (!p.spot || p.left !== null));
      if (waiting(b))
        return void (b.lie = to(b, { x: riverX(BR) - 24 - n * 14, y: BR + (n % 2 ? 12 : -8) }, sp, dt, 4));
      if (p && !resting()) return to(b, p, sp * 1.1, dt, 12);
      const left = bite(b);
      if (left) return void (to(b, left, sp, dt, 9) && handle(b, left, dt));
      const beside = crewSpot(b) || {
          x: me.x - me.f * (20 + n * 4) + (n % 2 ? 10 : -4),
          y: me.y + (n % 2 ? 12 : -6) + (n % 4) * 5,
        },
        spot = safe(b, beside),
        there = to(b, spot, sp, dt, me.mv ? 8 : 3);
      // Too scared to come closer: it stands and watches you
      if (there && spot !== beside) b.f = me.x < b.x ? -1 : 1;
      b.lie = there && resting() && (spot === beside || b.fire > 0.6);
      return;
    }
    // It has something for him, so it stops when he walks up to it, and waits at the pile while he's around
    const tale = taleOf(b);
    if (dist(b, me) > 90) b.held = 0;
    if (tale && !down && dist(b, me) < 55 && !resting() && (b.held || 0) < CFG.patience * 3) {
      b.held = (b.held || 0) + dt;
      b.mv = false;
      b.f = me.x < b.x ? -1 : 1;
      return;
    }
    // The old wolf has a question, and the end of the bridge is the best place for it
    if (b.id === "old" && selfAsk()) return void to(b, { x: riverX(BR) - 20, y: BR - 9 }, 80, dt);
    if (
      tale &&
      !down &&
      dist(b, DEN) < 190 &&
      inForest(me) &&
      dist(me, DEN) < 160 &&
      !prey.length &&
      !(S.den && sky() === "dark") &&
      ["hunt", "rest", null].includes(task(b))
    )
      return void (b.lie = to(b, safe(b, slot(i, true)), 80, dt));
    // Everybody comes home to hear the news
    if (meeting()) return void (b.lie = to(b, safe(b, slot(i, true)), 120, dt));
    if (strangers(b)) b.waited = S.day;
    const visit = shopTrip(b);
    if (visit) {
      b.over = true;
      if (to(b, safe(b, counter(b, visit)), sp * 0.8, dt, 8)) purchase(b, visit);
      return;
    }
    const job = task(b);
    if (job === "trade" && payFor(b, job)) {
      b.over = true;
      if (to(b, backOf(tradeSide(b), b), sp * 0.8, dt, 3)) b.f = 1;
      return;
    }
    if (job && job !== "guard") pickSide(b, job);
    const buddy = job === "hunt" ? pal(b) : null,
      // Whoever is showing somebody how to hunt finds their own tracks
      first =
        job === "hunt" &&
        (buddy
          ? leads(b, buddy)
          : tracker(b) === b || (!!b.pair && others(b).some((o) => task(o) === "learn")));
    if (!first) b.tr = null;
    b.over =
      job === "guard" ||
      (job === "haul" && (b.load?.to === "mail" || b.x > riverX(b.y))) ||
      zoned(b) ||
      !!b.dog;
    if (b.load && job !== "haul") setDown(b);
    if (job === "guard") return guard(b, dt);
    // Starving, and he left some food out
    const meal = starving(b);
    if (meal) return void (to(b, meal[0], sp * 0.9, dt, 9) && eatPile(b, meal));
    if (job === "learn") {
      const at = lessonSpot(b);
      b.over = true;
      if (to(b, safe(b, at), sp * (at.o ? 0.95 : 0.8), dt, 7) && at.o) b.f = at.o.x < b.x ? -1 : 1;
      return;
    }
    // Something is lying in the forest, and it has room for it. A chase comes first.
    const left = !b.load && !b.carry && !(job === "hunt" && prizes(b).length) && bite(b);
    b.bite = !!left;
    if (left) return void (to(b, left, sp * 0.9, dt, armsOut(b, 9)) && handle(b, left, dt));
    b.cut = 0;
    // Hunters bring home everything but their breakfast: when they're done for the day, or when they're full and
    // nobody hauls the rest
    if (b.job === "hunt" && S.payKnown && S.haulKnown && b.meat + b.fur + b.bones > 1) {
      const full = job === "hunt" && !spare(b) && !prizes(b).length && !fetched();
      if (full || job !== "hunt") {
        pickSide(b, "hunt");
        const side = mySide(b);
        if (
          places(side).length &&
          Object.keys(PART).some((k) => b[k] > (k === "meat" ? 1 : 0) && room(side, k) > 0)
        ) {
          b.full = full;
          const first = Object.keys(PART).find((k) => b[k] > (k === "meat" ? 1 : 0) && room(side, k) > 0),
            at = errandSpot({ carry: { [first]: 1 } }, "store", first, side);
          if (to(b, safe(b, at), sp * 0.8, dt, 20)) empty(b, Object.keys(PART));
          return;
        }
      }
    }
    if (job === "hunt") {
      // A chase that has already started comes first
      const p = prizes(b, buddy).sort(
        (a, c) => (a.left === null) - (c.left === null) || dist(a, b) - dist(c, b),
      )[0];
      if (p) {
        // The best hunter is in front, and the rest run behind it in order
        const line = chasers(b),
          at = Math.max(0, line.indexOf(b)),
          front = line[0] || b,
          a = Math.atan2(front.y - p.y, front.x - p.x),
          back = Math.min(26, at * 9),
          // Hungry wolves can still run down a rabbit, but not a deer
          v = b.hungry && p.k === "rabbit" ? CFG.speed.wolf * 0.95 : sp;
        return to(
          b,
          at ? { x: p.x + Math.cos(a) * back, y: p.y + Math.sin(a) * back + (at % 2 ? 7 : -7) } : p,
          v * 1.1,
          dt,
          at ? 6 : 11,
        );
      }
      // The best tracker follows the tracks, and everybody else stays close
      if (first && sniffOut(b, sp, dt, roam)) return;
      if (buddy && !first)
        return to(b, safe(b, { x: buddy.x - buddy.f * 24, y: buddy.y + 10 }), sp * 0.95, dt, 9);
      // Right behind whoever they're out with. Without any tracks left, they help somebody else
      const mate = !first && tracker(b);
      if (mate && mate !== b && mate.tr)
        return to(
          b,
          safe(b, { x: mate.x - mate.f * 24, y: mate.y + (teamOf(b).indexOf(b) % 2 ? 12 : -10) }),
          sp * 0.95,
          dt,
          9,
        );
      const lead = [me, ...wolves()]
        .filter((o) => (o === me ? !resting() && inForest(me) && dist(me, DEN) > 90 : o.tr))
        .sort((a, c) => dist(a, b) - dist(c, b))[0];
      if (lead) {
        const side = i % 2 ? 1 : -1;
        return to(b, safe(b, { x: lead.x - lead.f * 26, y: lead.y + side * 14 }), sp * 0.9, dt, 9);
      }
    }
    if (job === "cook") {
      // Next to your fire, one raw meat at a time
      const n = wolves()
        .filter((w) => task(w) === "cook")
        .indexOf(b);
      const f = fireOf(mySide(b));
      if (!f) return;
      payFor(b, job);
      const q = cookStep(b, dt, n);
      if (q?.far) {
        if (to(b, safe(b, q.at), sp * 0.8, dt, q.stop)) q.then();
        return;
      }
      // With nothing to cook, it still waits next to the fire
      const by = { x: f.x + [21, -21, 15, -15][n % 4], y: f.y + (n % 4 < 2 ? 3 : 15) };
      if (!to(b, by, 70, dt, 5)) return;
      b.f = f.x < b.x ? -1 : 1;
      q?.then();
      return;
    }
    b.crop = null;
    dropLog(b);
    if (job === "craft") {
      const q = craftStep(b, dt);
      if (q && payFor(b, job)) {
        if (to(b, safe(b, q.at), sp * 0.8, dt, q.stop)) q.then();
        return;
      }
    }
    if (job === "farm") {
      const c = nextCrop(b);
      if (c && payFor(b, job)) {
        b.crop = c.id;
        if (to(b, safe(b, { x: c.x - 9, y: c.y + 4 }), sp * 0.8, dt, 5)) farmOne(b, c, dt);
        return;
      }
    }
    if (job === "fish") {
      const q = fishStep(b, dt);
      if (q && payFor(b, job)) {
        if (to(b, safe(b, q.at), sp * 0.8, dt, q.stop)) q.then();
        return;
      }
    }
    if (job === "haul" || b.load) {
      const e = haulStep(b);
      if (e && payFor(b, "haul")) {
        if (
          to(
            b,
            e.at,
            sp * (0.8 + CFG.quick * (lv(b, "haul") - 1)),
            dt,
            armsOut(b, ["body", "log"].includes(b.load.from) ? 9 : 14),
          )
        )
          e.then();
        return;
      }
    }
    if ((job === "scav" && mySides(b).some(canStore)) || (b.carry && canDrop(b))) {
      if (b.carry) {
        const list = layout(mySide(b)),
          q =
            takers(list, Object.keys(b.carry)[0]).find((o) => spaceFor(o, Object.keys(b.carry)[0]) > 0) ||
            list[0],
          at = { x: q.x + (i % 2 ? 6 : -6), y: q.y };
        if (to(b, safe(b, at), sp * 0.8, dt, 24)) putDown(b);
        return;
      }
      const q = nextFind(
        b,
        (o) => (inVillage(o) ? mySides(b).includes("village") : !tooTame(b) && roam(o)) && ok(o),
      );
      if (q && payFor(b, job)) {
        if (to(b, q, sp * 0.8, dt, q.stop)) pickUp(b, dt);
        return;
      }
    }
    // Nothing else to do, so any furs and bones in its bag go in the stockpile
    const loose = (side) =>
        b.fur > 0 || b.bones > 0
          ? still(() => ["fur", "bones"].filter((k) => b[k] > 0 && room(side, k) > 0))
          : [],
      spot = !loose(mySide(b)).length && mySides(b).find((side) => loose(side).length);
    if (spot) b.base = spot;
    const extras = loose(mySide(b));
    if (extras.length) {
      const at = errandSpot({ carry: { [extras[0]]: 1 } }, "store", extras[0], mySide(b));
      if (to(b, safe(b, at), sp * 0.7, dt, 20)) empty(b, extras);
      return;
    }
    const rest = slot(i);
    // The door is in the front, so anybody behind the hill walks around it first
    if (rest === DOOR && b.y < DOOR.y - 2 && Math.abs(b.y - DOOR.y) + Math.abs(b.x - DOOR.x) > 12) {
      const left = b.x < DOOR.x ? -1 : 1,
        wide = Math.abs(b.x - DOOR.x) > 60;
      b.lie = false;
      return void to(b, safe(b, { x: DOOR.x + left * 70, y: wide ? DOOR.y + 12 : b.y }), 58, dt, 3);
    }
    b.lie = to(b, safe(b, rest), 58, dt);
  }
  // Everything in somebody's pockets goes into storage
  function empty(b, kinds) {
    const mine = (S.brought[b.id] ||= {}),
      out = {};
    for (const k of kinds) {
      if (!b[k]) continue;
      // A wolf keeps its breakfast
      const n = b[k] - (!b.human && k === "meat" ? 1 : 0);
      if (n < 1) continue;
      const put = stash(mySide(b), k, n);
      if (!put) continue;
      out[k] = put;
      if (b.human) putIn(k, put);
      mine[k] = (mine[k] || 0) + put;
      b[k] -= put;
    }
    if (Object.keys(out).length) pop(b.x, b.y - (b.human ? 28 : 20), list(out, "+"), "#e0b98a");
  }
  // Wolves who followed him into the village. Somebody who's scared of them comes running, the hunter first.
  function runShoo(dt) {
    const here = S.stage === "play" ? wolves().filter((w) => w.job === "follow" && bank(w) === 2) : [];
    for (const w of wolves()) w.here = here.includes(w) ? (w.here || 0) + dt : 0;
    const home = workers()
      .filter((p) => bank(p) === 2 && !p.with)
      .sort((a, b) => (b.id === "hunter") - (a.id === "hunter") || dist(a, boy()) - dist(b, boy()));
    const shiny = !S.collarSeen && here.find((w) => w.collar && w.here > 1),
      fan = shiny && home.find((p) => p.wild < CFG.deaf && dist(p, shiny) < 130);
    if (fan) {
      S.collarSeen = true;
      pop(fan.x, fan.y - 30, "Cave lu...?", "#ff9b7a");
      leaveWord("collar", fan);
    }
    if (shoo && (!here.includes(shoo.w) || !home.includes(shoo.p))) shoo = null;
    if (!shoo)
      for (const p of home) {
        const w = here.find((o) => o.here > 1 && !friends(o, p));
        if (!w) continue;
        shoo = { p, w, t: 0 };
        break;
      }
    if (!shoo || dist(shoo.p, shoo.w) > (shoo.t ? 110 : CFG.yellFrom)) return;
    const { p, w } = shoo;
    if (!shoo.t) pop(p.x, p.y - 30, "Cave lupos!", "#ff9b7a");
    shoo.t += dt;
    if (shoo.t < 0.9) return;
    const gone = here.filter((o) => !friends(o, p) && dist(o, p) < 170);
    for (const o of gone) {
      // They still want to come along, so they wait for him at the bridge
      Object.assign(o, { shy: true, flee: true, lie: false, tr: null });
      pop(o.x, o.y - 18, "!", "#ffe27a");
    }
    shoo = null;
    note(
      `${nameOf(p)} chased ${gone.length > 1 ? "the wolves" : low(w.name)} out of the village.${S.payKnown ? ` ${gone.length > 1 ? "They're" : "It's"} waiting for you at the bridge.` : ""}`,
    );
    if (S.chased) return;
    S.chased = true;
    leaveWord("chased", p);
  }
  function collarScene(p) {
    talk(
      nameOf(p),
      `${He(p)} was about to start screaming. Then ${low(He(p))} saw the collar.\n\n${He(p)} squints at it. Then ${low(He(p))} goes to get somebody else to look at it too.`,
      [
        [
          "Stand very still",
          () =>
            talk(
              "The collar works",
              `Nobody is scared of a wolf in a sparkly collar. It can follow you anywhere in the village.\n\nWithout one, a wolf has to be ${CFG.feral} wild or less.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // ---------- Carrots ----------
  // Every carrot there is: the farmer's field, and his own patches. { x, y, list: how grown they are, i, at: whose }
  const inPatch = (q, i) => ({ x: q.x - 11 + (i % 3) * 11, y: q.y + ((i / 3) | 0) * 9 });
  const crops = () => [
    ...(S.farm
      ? plots.map((q, i) => ({ x: q.x, y: q.y, list: S.farm.plots, i, at: S.farm, id: `f${i}` }))
      : []),
    ...S.patches.flatMap((q, n) =>
      q.plots.map((_, i) => ({ ...inPatch(q, i), list: q.plots, i, at: q, id: `${n}-${i}` })),
    ),
  ];
  // Which seeds he picked for a plot. Plots from before he could pick kept growing what they had.
  const seedOf = (at) => (at.seed === undefined ? (at.plant === "cotton" ? "cseeds" : "seeds") : at.seed),
    // What's growing in one spot, or what would go in it next
    grown = (at, i) => at.grow?.[i] || at.plant || "carrot",
    cropOf = (c) => (c.list[c.i] ? grown(c.at, c.i) : CROPS[seedOf(c.at)]?.crop || "carrot"),
    // The plots with something in them, or with seeds picked
    gardens = () => S.patches.filter((q) => seedOf(q) || q.plots.some((n) => n));
  // Every plant uses up a seed. There are enough for a whole plot in one bag, and an open bag stays with its plot.
  const seedsLeft = (c, stock = held(cropSide(c), seedOf(c.at))) =>
    !!seedOf(c.at) && ((c.at.open === seedOf(c.at) && c.at.left > 0) || stock > 0);
  function sow(c, he) {
    const { at, i, list } = c,
      k = seedOf(at);
    if (!seedsLeft(c, he ? have(k) : undefined)) return false;
    if (at.open !== k || !at.left) {
      if (he) use(k, 1);
      else S[key(cropSide(c), k)]--;
      Object.assign(at, { open: k, left: CFG.patch });
    }
    at.left--;
    (at.grow ||= at.plots.map((_, j) => grown(at, j)))[i] = CROPS[k].crop;
    list[i] = 1;
    return true;
  }
  // Where the seeds ran out: [side, which seeds, how many spots are empty]
  function dryPlots() {
    const n = {};
    for (const c of crops())
      if (!c.list[c.i] && seedOf(c.at) && !seedsLeft(c)) {
        const k = `${cropSide(c)}|${seedOf(c.at)}`;
        n[k] = (n[k] || 0) + 1;
      }
    return Object.entries(n).map(([k, q]) => [...k.split("|"), q]);
  }
  const sameCrop = (a, b) => a && b && a.list === b.list && a.i === b.i;
  // The carrots he can reach: the closest ones first, and as many at once as a patch has
  const byHand = () =>
    crops()
      .filter(
        (c) =>
          dist(c, boy()) < 34 &&
          (c.at !== S.farm || S.farming) &&
          (c.list[c.i] === 3 || (!c.list[c.i] && seedOf(c.at) && seedsLeft(c, have(seedOf(c.at))))),
      )
      .sort((a, b) => dist(a, boy()) - dist(b, boy()))
      .filter((c, _, all) => cropOf(c) === cropOf(all[0])) // one kind at a time
      .slice(0, CFG.patch);
  // Pick whatever's ripe, and plant whatever's empty
  function tend(list0) {
    const [c0] = list0,
      crop = cropOf(c0);
    let got = 0,
      put = 0,
      out = null;
    for (const c of list0) {
      if (c.list[c.i] === 3) {
        if (!pocketIn(crop, 1)) continue;
        got++;
        c.list[c.i] = 0;
      }
      if (c.list[c.i]) continue;
      if (sow(c, true)) put++;
      else out ||= seedOf(c.at);
    }
    if (!got && !put) return fullHands();
    spend(CFG.cost.pick);
    pop(c0.x, c0.y - 14, got ? `+${list({ [crop]: got })}` : "planted", "#ffb36b");
    farmed(Math.max(got, put));
    if (list0.some((o) => o.list[o.i] === 3)) fullHands();
    else if (out) toast(`You're out of ${CROPS[out].bag}. ${CROPS[out].from}`);
  }
  // He got better at it, and so did whoever is following him
  function farmed(n) {
    improve("farm", CFG.farmGain * n);
    teach("farm", n / CFG.patch);
  }
  // How many carrots somebody can pick in a day, and how many they have so far
  const canPick = (b) => Math.floor(CFG.farmEach * lv(b, "farm") * withTool(b, "hoe") + 1e-6),
    hasPicked = (b) => (b.reaped?.[0] === S.day ? b.reaped[1] : 0),
    farmSide = mySide,
    cropSide = (c) => (c.at === S.farm ? "village" : sideOf(c.at)),
    fields = (b) => crops().filter((c) => cropSide(c) === farmSide(b));
  // The next one for somebody with the Farm job. People look after the village's side, and wolves the forest's.
  function nextCrop(b) {
    const ripe = (c) => hasPicked(b) < canPick(b) && room(farmSide(b), cropOf(c)) > 0,
      taken = hands()
        .filter((o) => o !== b && o.job === "farm")
        .map((o) => o.crop);
    // The plot he picked for them comes first, and then they help with the rest
    const w = workOf(b),
      own = w && (w.kind === "field" ? S.farm : w.q),
      first = (c) => c.at === own;
    return (
      fields(b)
        .filter((c) => (c.list[c.i] ? c.list[c.i] === 3 && ripe(c) : seedsLeft(c)) && !taken.includes(c.id))
        .sort(
          (p, q) => (q.id === b.crop) - (p.id === b.crop) || first(q) - first(p) || dist(p, b) - dist(q, b),
        )[0] || null
    );
  }
  // Standing over it. The better they are, the faster it goes.
  function farmOne(b, c, dt) {
    b.sn = (b.sn || 0) + dt * withTool(b, "hoe") * (0.5 + 0.25 * lv(b, "farm")) * (b.hungry ? 0.5 : 1);
    if (b.sn < CFG.tend) return;
    b.sn = 0;
    b.crop = null;
    if (c.list[c.i] === 3) {
      b.reaped = [S.day, hasPicked(b) + 1];
      const k = cropOf(c),
        mine = (S.brought[b.id] ||= {});
      stash(farmSide(b), k, 1);
      mine[k] = (mine[k] || 0) + 1;
      pop(c.x, c.y - 10, `+1 ${ONE[k]}`, "#ffb36b");
      c.list[c.i] = 0;
    }
    sow(c);
    practice(b, "farm", CFG.works.farm);
  }
  // What they're up to, or why they stopped
  function farmNote(b) {
    const all = fields(b);
    if (!all.length) return "Nothing growing over here";
    if (b.crop) return `Farming. Picked ${hasPicked(b)} of ${canPick(b)} today`;
    if (hasPicked(b) >= canPick(b))
      return `Done for today. Level ${fmt(lv(b, "farm"))} picks ${canPick(b)} a day`;
    if (all.some((c) => c.list[c.i] === 3 && !room(farmSide(b), cropOf(c))))
      return "There's no room for it in storage";
    const dry = all.find((c) => !c.list[c.i] && seedOf(c.at) && !seedsLeft(c));
    if (dry) return `Out of ${CROPS[seedOf(dry.at)].bag}`;
    if (all.every((c) => !c.list[c.i] && !seedOf(c.at))) return "Nobody picked what to plant";
    return `Waiting for things to grow. Picked ${hasPicked(b)} today`;
  }

  // ---------- Guarding them ----------
  const covers = (q, o) => dist(q, o) < CFG.guard.reach;
  // What a post is close to
  const watches = (q) => {
    const his = S.patches.filter((o) => covers(q, o)).length;
    return [
      ...(S.farm && covers(q, FIELD) ? ["the farmer's field"] : []),
      ...(his ? [his > 1 ? `${his} of your plots` : "your plot"] : []),
    ].join(" and ");
  };
  function postTalk(q) {
    const what = watches(q);
    talk(
      "The guard post",
      [
        what ? `It protects ${what}.` : "There isn't anything growing close enough to protect.",
        hands().some((b) => b.guard >= 1)
          ? ""
          : "Nobody knows how to guard. Have somebody follow you, and stay here together for one whole night.",
      ]
        .filter(Boolean)
        .join(" "),
      [
        ["Destroy it", () => startWreck(`post|${q.id}`)],
        ["Leave", null],
      ],
      { crew: `post|${q.id}`, redo: () => postTalk(q) },
    );
  }
  // ---------- Hunting together ----------
  // Two hunters share a spot. Whoever is better leads, the other one stays close and learns twice as fast.
  const pairAt = (q) => hands().filter((b) => b.job === "hunt" && b.pair === q.id),
    groundOf = (b) => (b.pair && S.grounds.find((q) => q.id === b.pair)) || null,
    // A wolf and a person have to trust each other first
    getAlong = (a, b) => !!a.human === !!b.human || (a.human ? friends(b, a) : friends(a, b)),
    outNow = (b) =>
      b.human
        ? !!b.out && !b.with && task(b) === "hunt"
        : task(b) === "hunt" && !b.flee && !b.full && !napping(b),
    // Whoever they're hunting with right now
    pal = (b) => {
      if (b.id === "boy" || !b.pair || b.job !== "hunt" || !groundOf(b)) return null;
      const o = hands().find((h) => h !== b && h.pair === b.pair && h.job === "hunt");
      return o && getAlong(b, o) && outNow(b) && outNow(o) ? o : null;
    },
    nose = (b) => lv(b, "track") + lv(b, "kill"),
    leads = (b, o) => nose(b) > nose(o) || (nose(b) === nose(o) && b.id < o.id),
    // A person and a wolf together are better than two of the same
    mixed = (a, b) => (!!a.human !== !!b.human ? CFG.pair.mixed : 1),
    // How much their partner helps, if they're close enough
    helpFrom = (b) => {
      const o = pal(b);
      return o && dist(o, b) < CFG.pair.near ? o : null;
    };
  function groundTalk(q) {
    const now = pairAt(q),
      [a, b] = now;
    talk(
      "The hunting spot",
      now.length === 2
        ? now.some(novice)
          ? `${(novice(a) ? b : a).name} is teaching ${calledIn(novice(a) ? a : b)} how to hunt.`
          : getAlong(a, b)
            ? `${a.name} and ${low(b.name)} hunt here together. ${nose(a) === nose(b) ? "They're just as good as each other." : `${leads(a, b) ? a.name : b.name} is better at it, so ${leads(a, b) ? low(b.name) : low(a.name)} learns twice as fast.`}${mixed(a, b) > 1 ? " A person and a wolf are quicker together than two of the same." : ""}`
            : `${a.name} and ${low(b.name)} don't get along anymore, so they hunt alone.`
        : now.length
          ? `${a.name} hunts here, and there's room for one more. A person and a wolf are the best team.`
          : "There's room for two hunters. Whoever is better at it teaches the other one.",
      [
        ["Destroy it", () => startWreck(`ground|${q.id}`)],
        ["Leave", null],
      ],
      { crew: `ground|${q.id}`, redo: () => groundTalk(q) },
    );
  }
  // One day he sees how they do it
  function hideTalk(w) {
    S.groundKnown = true;
    talk(
      w.name,
      "It's lying flat in the grass, and it isn't moving at all. You lie down next to it.\n\nNothing happens for a long time. Then you notice that it moved over, to make room for you.",
      [
        [
          "Stay very still",
          () =>
            talk(
              "You learned to make a hunting spot",
              `Two hunters can share one. They go out together, and whoever is better teaches the other one twice as fast.\n\nThey have to get along. A person and a wolf are the best team, but the person has to be ${CFG.deaf} wild or more, or the wolf ${CFG.feral} or less. A sparkly collar works too.\n\nPress C to pick a spot in the forest.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  const onDuty = (b) => b.job === "guard" && task(b) === "guard" && !b.with && sky() !== "light" && isPaid(b);
  const awake = (b) => !naps[b.id]?.on;
  // The boy guards by staying close to a post
  const postHere = () => S.posts.find((q) => dist(q, boy()) < CFG.guard.zone);
  const boyGuards = () => !resting() && !fading && !!postHere();
  function guardGoal(b, dt) {
    const c = CFG.guard,
      good = lv(b, "guard"),
      q = postOf(b);
    // People nod off now and then
    if (b.human) {
      const n = (naps[b.id] ||= { t: (c.awake + 10 * good) * rnd(0.5, 1), on: false });
      if ((n.t -= dt) <= 0) {
        n.on = !n.on;
        n.t = (n.on ? Math.max(5, c.asleep - 2 * good) : c.awake + 10 * good) * rnd(0.7, 1.2);
        delete chases[b.id];
      }
      if (n.on) return { nap: true };
    }
    // Chase one until it's back in the forest, then go back for the next one
    let d = raid.includes(chases[b.id]) ? chases[b.id] : null;
    const kind = b.human ? "person" : "wolf";
    if (d && !d.bold && bank(d) !== 2) {
      d = null;
      puffs[b.id] = clock + Math.max(0, c.puff[kind][0] - c.puff[kind][1] * good);
    }
    const tired = puffs[b.id] > clock;
    if (!d && !tired) {
      const taken = Object.entries(chases).map(([id, o]) => id !== b.id && o);
      d = raid
        .filter((o) => o.bold && !taken.includes(o) && covers(q, o))
        .sort((p, q) => dist(p, b) - dist(q, b))[0];
    }
    chases[b.id] = d;
    // The better they are at it, the faster they get back
    const quick = (b.human ? 0.9 : 1) + 0.1 * (good - 1);
    if (d) {
      if (d.bold && dist(d, b) < (b.human ? c.person : c.wolf)) {
        scareDeer(d, b.id);
        practice(b, "guard", CFG.works.guard);
        pop(b.x, b.y - (b.human ? 28 : 18), b.human ? "hey!" : "grrr", "#ffd97a");
      }
      return { at: { x: d.x, y: d.y }, stop: 14, quick };
    }
    return { at: { x: q.x + 15, y: q.y + 5 }, stop: 8, quick };
  }
  function guard(b, dt) {
    const go = guardGoal(b, dt),
      there = to(b, go.at, CFG.speed.wolf * go.quick, dt, go.stop);
    if (covers(postOf(b), b)) payFor(b, "guard");
    b.lie = there && !chases[b.id];
  }
  function scareDeer(d, id) {
    if (d.bold && seen(d) > 0) pop(d.x, d.y - 20, "!", "#ffd97a");
    Object.assign(d, { bold: false, foe: id, wait: 0, plot: null });
  }
  // Is whoever scared this one still watching?
  const watched = (d) => {
    if (d.foe === "boy") return boyGuards();
    const b = by(d.foe) || person(d.foe);
    return !!b && onDuty(b) && awake(b);
  };
  // The deer live in the wolves' forest. After dark they split up between the farmer's field and his own patches, over the
  // bridge if they have to, and eat until they're full.
  // Somebody scares one? It darts past them, back over the bridge, and hides until nobody's watching.
  function runRaid(dt) {
    const F = S.farm,
      c = CFG.guard,
      me = boy();
    if (!F || !S.farming) return;
    if (raidDay !== S.day && S.t > CFG.nightfall + 1) {
      raidDay = F.came = S.day;
      const n =
          CFG.deer + Math.floor(gardens().length / CFG.deerMore) - (F.down?.[0] === S.day ? F.down[1] : 0),
        // They can't cross a flood either
        fields = [...(flooded() ? [] : [F]), ...gardens().filter((q) => !flooded() || inForest(q))];
      const spots = [
        [500, 100],
        [470, 440],
        [545, 200],
        [420, 505],
        [520, 330],
        [400, 80],
        [540, 480],
        [350, 520],
      ];
      // More than eight come from the same places
      raid = Array.from({ length: fields.length ? Math.max(0, n) : 0 }, (_, i) => spots[i % 8]).map(
        ([x, y], i) => {
          let at = { x, y };
          for (let k = 0; k < 40 && (i > 7 && !k ? true : !land(at)); k++)
            at = { x: x + rnd(-40, 40), y: y + rnd(-30, 30) };
          return {
            k: "deer",
            ...at,
            spot: at,
            field: fields[i % fields.length], // where it goes first
            over: true,
            human: true, // so it walks over the bridge like people do
            bold: false,
            foe: null,
            wait: -i * 0.5,
            ate: 0,
            bite: 0,
            plot: null,
            got: 0,
            left: null,
            by: new Set(),
            a: rnd(0, 6),
            f: 1,
          };
        },
      );
    }
    const here = boyGuards();
    if (here && S.t > CFG.nightfall) learnGuard(dt);
    for (const d of [...raid]) {
      const reach = c.boy + 7 * me.guard;
      if (!resting() && dist(me, d) < reach && (d.bold || !d.foe)) {
        const brave = d.bold;
        scareDeer(d, "boy");
        if (brave && here && me.guard >= 1) {
          improve("guard", 0.08);
          teach("guard");
        }
      }
      // Somebody's hunting it. In the forest it runs like any other deer
      const chased = [me, ...wolves(), ...workers()].some(
        (b) =>
          dist(b, d) < 78 &&
          (b.id === "boy" ? !resting() : b.human ? b.with : ["hunt", "follow"].includes(task(b))),
      );
      if (loose(d) && chased) {
        runPrey(d, dt);
        continue;
      }
      if (d.left !== null) {
        if (d.got >= CFG.animals.deer.hp) {
          caught(d);
          continue;
        }
        if ((d.left -= dt) <= 0) Object.assign(d, { left: null, got: 0 });
      }
      if (d.bold) {
        if (!d.plot || !d.plot.list[d.plot.i]) {
          // The ripest one that nobody else is eating, in the place it picked if there's anything left there
          const free = crops()
            .filter((q) => q.list[q.i] > 0 && !raid.some((o) => o !== d && sameCrop(o.plot, q)))
            .filter((q) => !flooded() || cropSide(q) === "forest")
            .sort(
              (a, b) =>
                (b.at === d.field) - (a.at === d.field) ||
                b.list[b.i] - a.list[a.i] ||
                dist(a, d) - dist(b, d),
            )[0];
          d.bite = 0;
          if (!free || d.ate >= CFG.deerEat) {
            Object.assign(d, { bold: false, full: true, plot: null });
            continue;
          }
          d.plot = free;
        }
        const q = d.plot;
        if (to(d, { x: q.x + 6, y: q.y + 3 }, CFG.deerSpeed[0], dt, 5) && (d.bite += dt) >= CFG.deerBite) {
          q.list[q.i] = 0;
          q.at.eaten++;
          d.ate++;
          d.plot = null;
        }
        continue;
      }
      // On the way home, around whoever is in the way
      let goal = d.spot;
      const by0 = bank(d),
        foe = d.foe && (d.foe === "boy" ? me : by(d.foe) || person(d.foe));
      if (by0 === 2 && foe && dist(foe, d) < 60) {
        const p = viaBridge(d, goal),
          far = Math.max(1, dist(p, d)),
          off = Math.max(1, dist(foe, d)),
          tx = (p.x - d.x) / far,
          ty = (p.y - d.y) / far,
          ax = (d.x - foe.x) / off,
          ay = (d.y - foe.y) / off,
          turn = tx * ay - ty * ax >= 0 ? 1 : -1,
          push2 = (60 - off) / 30;
        goal = {
          x: d.x + (tx - ty * turn * push2 + ax * 0.4) * 24,
          y: d.y + (ty + tx * turn * push2 + ay * 0.4) * 24,
        };
        if (bank(goal) !== 2) goal = d.spot;
      }
      const home = to(d, goal, CFG.deerSpeed[d.full && !d.foe ? 0 : 1], dt, 5);
      if (home && goal === d.spot && !d.full && !(d.foe && watched(d)) && (d.wait += dt) > CFG.deerWait)
        Object.assign(d, { bold: true, foe: null, wait: 0 });
    }
  }
  // One whole night of guarding is what it takes to learn it, for him and for whoever is following him
  function learnGuard(dt) {
    const me = boy(),
      step = dt / CFG.guard.night,
      first = me.guard < 1,
      up = (b, by2) => {
        const was = b.guard;
        b.guard = Math.min(1, was + by2);
        if (b.guard >= 1 || Math.floor(b.guard * 5) > Math.floor(was * 5)) {
          const done = b.guard >= 1;
          pop(
            b.x,
            b.y - (b === me ? 36 : b.human ? 28 : 18),
            done && b !== me ? "can guard now!" : `guard ${fmt(b.guard)}${done ? "!" : ""}`,
            done ? "#ffe27a" : "#8fd07a",
            done,
          );
          learned(b, "guard", was);
        }
      };
    let taught = false;
    if (me.guard < 1) up(me, step);
    for (const b of hands()) {
      if (b.guard >= 1 || dist(b, me) > 130 || (b.human ? !b.with : b.job !== "follow")) continue;
      if (!b.human && !(likesFire(b) && mayGuard(b, postHere()))) continue;
      // They can't know more than he does, so they're never ahead of him
      const most = me.guard >= 1 ? 1 : Math.max(b.guard, me.guard);
      up(b, Math.min(step * teaching(), most - b.guard));
      taught ||= b.guard >= 1;
    }
    if (taught && me.teach) improve("teach", CFG.teachGain);
    if (first && me.guard >= 1) leaveWord("guard");
  }
  const guardScene = (p) =>
      talk(
        nameOf(p),
        inWords(
          "{He}'s counting carrots, and {he}'s never gotten this far before.\n\nThe deer came all night, and went home hungry.",
          p,
        ),
        [
          [
            "Stretch your legs",
            () =>
              talk(
                "You learned to guard",
                "Whoever follows you while you guard learns it too. Use the guard post to pick who does it while you're asleep.",
                [["Keep going", save]],
              ),
          ],
        ],
      ),
    keptScene = (p, q) =>
      talk(
        nameOf(p),
        inWords(
          `${q.lost ? "Almost every" : "Every"} carrot is still there. So is ${q.by}, asleep in the middle of them.\n\n{He} looked at that for a long time. Then {he} started planting around it.`,
          p,
        ),
        [["Leave them to it", save]],
      );
  const lessonScare = () => scares().find((o) => o.f === lessonAt) || scares()[0];
  // Learning about fire: they sit across from the boy, and creep closer as they get braver
  function atLesson(b, dt) {
    const me = boy(),
      f = lessonAt,
      n = lesson.indexOf(b.id) - (lesson.length - 1) / 2,
      a = Math.atan2(f.y - me.y, f.x - me.x) + n * (lesson.length > 5 ? 0.5 : 0.7),
      far = Math.max(24, keepOff(b, lessonScare()) + 2),
      there = to(b, { x: f.x + Math.cos(a) * far, y: f.y + Math.sin(a) * far }, 110, dt, 6);
    if (there) b.f = f.x < b.x ? -1 : 1;
    b.lie = there && likesFire(b);
  }
  // Somebody in the middle looks for work on the side they're on. If there isn't any, they try the other one.
  const thought = new WeakMap(); // when they last thought about it
  const poorer = (k) => {
    // Whoever has less of it, as long as there's room for more
    const [a, b] = ["village", "forest"].map((side) => ({ side, n: held(side, k), ok: room(side, k) > 0 }));
    return a.ok && (!b.ok || a.n <= b.n) ? "village" : b.ok ? "forest" : "village";
  };
  // Which side has less food, as long as there's room for more
  const hungrier = (b) => {
    const now = mySide(b),
      other = now === "village" ? "forest" : "village",
      ok = (side) => room(side, "meat") > 0;
    return ok(other) && (!ok(now) || daysOf(other) < daysOf(now)) ? other : now;
  };
  function pickSide(p, job) {
    if (!both(p) || novice(p) || p.with || p.load || p.carry || p.log || p.mat || p.raw || p.cut > 0) return;
    if (p.human && p.meat + p.fur + p.bones > 0) return;
    if (clock - (thought.get(p) ?? -9) < 1.5) return;
    thought.set(p, clock);
    const now = mySide(p),
      other = now === "village" ? "forest" : "village",
      busy = (side) => {
        p.base = side;
        if (job === "cook") return toCook(side, p);
        if (job === "farm") return !!nextCrop(p);
        if (job === "haul") return !!plan(p);
        if (job === "scav") return canStore(side);
        return false;
      };
    // Most stations stay where they are, and so does whoever works there. Haulers, scavengers and farmers start with
    // their own side, and help out on the other one.
    const w = p.job === job && workOf(p);
    if (w && ["fire", "spot", "bench", "loom", "shop"].includes(w.kind)) {
      if (p.base !== w.side) Object.assign(p, { base: w.side, tree: null, crop: null });
      return;
    }
    if (w && ["store", "field", "patch"].includes(w.kind)) {
      const far = w.side === "village" ? "forest" : "village";
      p.base = busy(w.side) || !busy(far) ? w.side : far;
      if (p.base !== now) p.tree = p.crop = null;
      return;
    }
    // What they catch goes to whoever has less food
    if (job === "hunt") p.base = hungrier(p);
    else p.base = ["cook", "craft", "farm", "haul"].includes(job) && !busy(now) && busy(other) ? other : now;
    if (p.base !== now) p.tree = p.crop = null;
  }
  // People walk by themselves, and use the bridge to cross the river
  function personBrain(p, dt) {
    const wanted = called1(p);
    // They stay in while he's visiting
    if (hutIn && sky() === "light" && host() === p) return void (p.mv = false);
    const me = boy(),
      day = sky() === "light",
      at = Math.max(0, crew().indexOf(p)),
      wolf = clash(p),
      job = task(p),
      // He's too scared of the wolves to cross the river by himself, so berries are all he brings back
      berries = p.id === "hunter" && !S.taught && job === "scav",
      come = S.helping && p.job === "follow" && !wolf,
      // After dark they'll go anywhere in the village, but no farther than the bridge
      wild = woodsy(p),
      side1 = (day && pickSide(p, job), mySide(p)),
      stay = come && !day && !inVillage(me) && !wild,
      side = (o) => (o.x < riverX(o.y) - 2 ? 0 : o.x > riverX(o.y) + RW + 2 ? 2 : 1);
    if (come && !stay && !p.with && dist(p, me) < 70) {
      p.with = true;
      toast(p.name + " is coming with you.");
    }
    if (p.with && !come) {
      p.with = false;
      toast(
        wolf
          ? `${wolf.name} is following you, so ${p.she === undefined ? low(p.name) : p.name} went home.`
          : p.name + " stopped following you.",
      );
    }
    if (p.with && stay && !p.wait) toast(`It's too dark for ${low1(p)}. ${He(p)} won't go past the bridge.`);
    p.wait = p.with && stay;
    // He's holding a bag for them, or walking up to somebody who has something to say. They stop right where they are.
    // If he doesn't say anything for a few seconds, they get back to work.
    if (dist(p, me) > 90) p.held = 0;
    // Unless there's a place where they want to say it, and they aren't there yet
    const goes = showsAt(p);
    if (
      !wanted &&
      !p.with &&
      (gift(p) || hail(p)) &&
      !(goes && dist(p, goes) > 6) &&
      (p.held || 0) < CFG.patience * (taleOf(p) ? 3 : 1)
    ) {
      p.held = (p.held || 0) + dt;
      p.mv = false;
      p.f = me.x < p.x ? -1 : 1;
      return;
    }
    const keeping = job === "guard" && !day && !p.with && S.farming && payFor(p, job);
    if (!keeping) delete naps[p.id];
    dropLog(p);
    // The hauler takes a day off
    const pause = p.id === "hauler" && S.haulOff === S.day;
    if (p.load && !p.carry && (job !== "haul" || p.with || !day || pause)) p.load = null;
    if (p.load && (job !== "haul" || p.with)) setDown(p);
    // Whatever he's already carrying comes home with him, even after dark
    const trip =
      job === "haul" && S.helping && !p.with && !(shoo && !wild) && (p.carry || (day && !pause))
        ? haulStep(p)
        : null;
    const visit = S.helping && !stranded(p) ? shopTrip(p) : null;
    p.out =
      S.helping &&
      !visit &&
      !p.with &&
      (p.load?.from === "body" ||
        ((day || (isKin(p) && job === "hunt")) &&
          ((job === "hunt" && mayRoam(p) && room(side1, "meat") > 0) ||
            (job === "scav" && !berries && (canStore(side1) || (both(p) && canStore("forest"))))) &&
          canDo(p).includes(job)));
    const lesson = S.helping && !p.with && job === "learn" ? lessonSpot(p) : null;
    if (lesson) p.out = inForest(lesson) && side1 !== "forest";
    const buddy = p.out && job === "hunt" ? pal(p) : null,
      boss = buddy && !leads(p, buddy) ? buddy : p;
    const cooks =
      job === "cook" && day && !p.with && (S.townFire || side1 === "forest") ? cookStep(p, dt, at) : null;
    const busy = cooks && payFor(p, job);
    if (p.out && job !== "haul") payFor(p, job);
    if ((p.out || p.with) && inForest(p)) p.worked = p.wentOut = true;
    const chase = p.with
      ? !p.wait && !resting() && prey.find((o) => o.left !== null && dist(o, me) < 95)
      : p.out &&
        job === "hunt" &&
        inForest(p) &&
        prey.find((o) => o.man === p.id || (buddy && (o.man === buddy.id || dist(o, boss) < 140)));
    const roams = mayRoam(p) && (wild || !flooded());
    const away = (o) => (roams ? (wild ? inForest(o) : dist(o, DEN) > manFar(1) + 15) : inVillage(o)),
      // Hunters harvest what they catch, and empty their pockets at the end of the day
      kill =
        S.helping &&
        job !== "guard" &&
        // They finish what's lying there before they go home, even if it's getting dark
        (p.with
          ? S.taught && !p.wait && !me.mv
          : job === "hunt" && (sky() !== "dark" || isKin(p)) && inForest(p)) &&
        !chase &&
        S.bodies
          .filter((q) => q.whole && q.man && !hisFirst(q) && away(q) && (!p.with || dist(q, p) < 110))
          .filter((q) => !crew().some((o) => o !== p && o.cut > 0 && dist(o, q) < 14))
          .sort((a, c) => dist(a, p) - dist(c, p))[0],
      unload =
        Object.keys(PART).some((k) => p[k] > 0 && (!places(side1).length || room(side1, k) > 0)) &&
        !p.with &&
        !kill &&
        !(p.out && job === "hunt" && (spare(p) > 0 || chase || (fetched() && !isKin(p))));
    if (!kill) p.cut = 0;
    // At night, everybody goes in
    const inn = !day && S.cozyTown && !outdoors(p) && bedroom(p),
      drop = (k) =>
        side1 === "forest"
          ? errandSpot(p, "store", k, side1)
          : { x: STORE.x + 8 - (at % 4) * 8, y: STORE.y + 15 + (at >> 2) * 8 };
    let t = inn ? doorOf(inn) : p.id === "man" && saving(p) ? { x: MAN.x, y: MAN.y + 12 } : homeOf(p),
      stop = p.id === "man" && !bedtime(p) ? 12 : 2, // close enough to sit down
      quick = 1,
      then = null; // what to do on arriving
    const wolfHere = shoo?.p === p && shoo.w,
      meal = !p.with && !p.out && starving(p);
    if (wanted) {
      t = crewSpot(p) || rallySpot(p);
      stop = 6;
      quick = 2.2;
      then = () => (p.f = me.x < p.x ? -1 : 1);
    } else if (meal) {
      t = meal[0];
      stop = 8;
      then = () => eatPile(p, meal);
    } else if (keeping) {
      const go = guardGoal(p, dt);
      if (go.nap) return void (p.mv = false);
      t = go.at;
      stop = go.stop;
      quick = go.quick;
    } else if (wolfHere) {
      t = wolfHere;
      stop = CFG.yellFrom - 14;
      then = () => (p.f = wolfHere.x < p.x ? -1 : 1);
    } else if (stranded(p) && !p.with) {
      t = shore(p);
      then = () => (p.f = sideOf(p) === "forest" ? 1 : -1);
    } else if (visit) {
      t = counter(p, visit);
      stop = 7;
      then = () => purchase(p, visit);
    } else if (lesson) {
      t = lesson;
      stop = 7;
      quick = lesson.o ? 1.05 : 1;
      then = () => (p.f = (lesson.o || workOf(p).q).x < p.x ? -1 : 1);
    } else if (trip && payFor(p, "haul")) {
      t = trip.at;
      stop = p.load?.to === "mail" ? 16 : 6;
      then = trip.then;
    } else if (busy) {
      t = cooks.at;
      stop = cooks.stop;
      then = cooks.then;
    } else if (unload) {
      t = drop(
        Object.keys(PART).find((k) => p[k] > 0 && room(side1, k) > 0) ||
          Object.keys(PART).find((k) => p[k] > 0),
      );
      stop = side1 === "forest" ? 12 : 5;
      then = () => empty(p, Object.keys(PART));
    } else if (p.carry && !p.with && canDrop(p)) {
      t = drop(Object.keys(p.carry)[0]);
      stop = side1 === "forest" ? 12 : 5;
      then = () => putDown(p);
    } else if (berries && day && room("village", "berries") > 0) {
      const i = bushes
        .map((q, i) => i)
        .filter((i) => bushes[i].town && !bare(i))
        .sort((a, b) => dist(bushes[a], p) - dist(bushes[b], p))[0];
      if (i !== undefined) {
        t = { x: bushes[i].x, y: bushes[i].y + 3 };
        stop = 15;
        then = () => {
          p.f = bushes[i].x < p.x ? -1 : 1;
          p.sn = (p.sn || 0) + dt;
          if (p.sn < CFG.gather) return;
          p.sn = 0;
          S.picked[i] = S.day;
          p.carry = { berries: CFG.perBush };
        };
      }
    } else if (goes) {
      t = goes;
      then = () => (p.f = 1);
    } else if (p.id === "farmer" && day && !S.farming) {
      // Waiting by the carrots until he comes to see what she wants
      t = { x: FIELD.x - 40, y: FIELD.y - 4 };
      then = () => (p.f = 1);
    } else if (job === "craft" && day && !p.with && workplace(p)) {
      const s = craftStep(p, dt),
        q = s && payFor(p, job) ? s : null,
        o = workOf(p)?.q;
      t = q ? q.at : o ? { x: o.x - 22 - (at % 3) * 11, y: o.y + 8 } : homeOf(p);
      stop = q ? q.stop : 6;
      then = () => (q ? q.then() : void (p.f = 1));
    } else if (job === "farm" && day && S.farming && !p.with) {
      // Pick whatever's ripe, and plant whatever's empty
      const c = payFor(p, job) ? nextCrop(p) : null;
      p.crop = c?.id || null;
      t = c
        ? { x: c.x + 3, y: c.y + 7 }
        : side1 === "forest"
          ? homeOf(p)
          : { x: FIELD.x - 36 - (at % 4) * 11, y: FIELD.y };
      then = () => (c ? farmOne(p, c, dt) : void (p.f = 1));
    } else if (job === "fish" && day && !p.with && dockOf(p)) {
      const s = fishStep(p, dt),
        q = s && payFor(p, job) ? s : null;
      t = q ? q.at : homeOf(p);
      stop = q ? q.stop : 6;
      then = () => (q ? q.then() : void (p.f = 1));
    } else if (p.job === "trade" && !p.with) {
      const q = shopOf(tradeSide(p));
      if (merchant(p) && S.running && S.stall && day) t = { x: S.stall.x + 40, y: S.stall.y + 4 };
      else if (q && day && job === "trade" && payFor(p, job)) {
        t = backOf(tradeSide(p), p);
        then = () => (p.f = 1);
      }
    } else if (chase) {
      t = chase;
      stop = 12;
    } else if (kill) {
      t = kill;
      stop = 8;
      then = () => handle(p, kill, dt);
    } else if (p.wait) {
      t = { x: riverX(BR) + RW - 12 - (at % 4) * 9, y: BR + (at % 2 ? 4 : -2) };
      then = () => (p.f = -1);
    } else if (p.with) {
      const spot = crewSpot(p);
      t = spot || { x: me.x - me.f * (22 + (at % 4) * 14), y: me.y + 9 - (at % 3) * 12 };
      stop = spot ? 3 : 9;
      then = () => (p.f = me.x < p.x ? -1 : 1);
    } else if (p.out && job === "hunt" && boss !== p) {
      // Right behind whoever is teaching them
      p.tr = null;
      t = { x: boss.x - boss.f * 22, y: boss.y + 9 };
      stop = 10;
    } else if (p.out && job === "hunt") {
      // On their own they look for tracks well away from the pile
      if (!trails.includes(p.tr)) {
        if (p.tr) p.sn = 0;
        p.tr = tracksFor(p)
          .filter((q) => q.marks.every(away))
          .sort((a, c) => {
            const from = groundOf(p) || p;
            return dist(a.marks[a.i], from) - dist(c.marks[c.i], from);
          })[0];
      }
      t = p.tr
        ? p.tr.marks[p.tr.i]
        : inForest(p) && away(p)
          ? { x: p.x, y: p.y }
          : { x: riverX(BR) - 60 - (at % 5) * 24, y: BR };
      stop = p.tr ? closeTo(p, t, dt) : 6;
      then = () => {
        // Nothing out this way? Wait a bit, and something new comes through
        const o = p.pair && helpFrom(p);
        p.sn =
          (p.sn || 0) +
          dt * (p.tr ? (lv(p, "track") + (o ? eff(o, "track") / 2 : 0)) * (o ? mixed(p, o) : 1) : 1);
        if (p.sn < (p.tr ? CFG.manSniff : 3)) return;
        p.sn = 0;
        if (p.tr) advance(p.tr, p);
        else addTrail(true);
      };
    } else if (p.out && job === "scav") {
      const q = nextFind(p, away);
      t = q || (roams ? { x: riverX(BR) - 60 - (at % 5) * 24, y: BR } : homeOf(p));
      stop = q ? q.stop : 9;
      then = () => q && pickUp(p, dt);
    }
    if (side(p) !== side(t)) {
      const bank = riverX(BR);
      t =
        side(p) !== 1 && Math.abs(p.y - BR) > 6
          ? { x: side(p) ? bank + RW + 16 : bank - 16, y: BR }
          : { x: t.x > p.x ? p.x + 30 : p.x - 30, y: BR };
      stop = 1;
      then = null;
    }
    // Something is standing right on top of where they're going, so as close as they can get is close enough. Without
    // this they'd walk around it all night.
    for (const o of [...trees, ...rocks, ...bushes, ...blocks()]) {
      if (o.gone || Math.abs(o.x - t.x) > 24 || Math.abs(o.y - t.y) > 24) continue;
      const over = o.r + 5 - dist(o, t);
      if (over > 0) stop = Math.max(stop, over + 3);
    }
    const dx = t.x - p.x,
      dy = t.y - p.y,
      d = Math.hypot(dx, dy);
    p.mv = d > (then ? armsOut(p, stop) : stop);
    if (!p.mv) {
      if (then) then();
      else if (!p.with && !p.out) p.f = -1;
      return;
    }
    const s = Math.min(
        d,
        CFG.speed.man *
          (trip ? 1 + CFG.quick * (lv(p, "haul") - 1) : quick) *
          (wolfHere ? 1.5 : p.hungry ? 0.7 : 1) *
          (p.out && job === "scav" ? 0.85 : 1) *
          dt,
      ),
      nx = p.x + (dx / d) * s,
      ny = p.y + (dy / d) * s;
    alongRiver(p, nx, ny, s);
    if (Math.abs(dx) > 2) p.f = Math.sign(dx);
    const ox = p.x,
      oy = p.y;
    push(p, p.job === "trade" ? blocks().filter((o) => !o.shop) : blocks()); // he has to get behind his counter
    const bumped = p.x !== ox || p.y !== oy;
    if (bumped) {
      const slide = around(p, dt, p.x - ox, p.y - oy),
        sx = p.x + slide.x * s,
        sy = p.y + slide.y * s;
      if (!wet(sx, sy)) {
        p.x = sx;
        p.y = sy;
      }
    }
    // They won't go near the pile
    const pile = dist(p, DEN),
      far =
        side1 === "forest" || p.load?.src === "forest" || p.load?.id === "mail|forest"
          ? 0
          : manFar(p.with ? 0 : 1) + (p.wide || 0);
    // If a tree is standing right on that edge, go wider until there's room to get past it
    p.wide = Math.max(0, Math.min(30, (p.wide || 0) + (bumped && pile < far + 14 ? 40 : -8) * dt));
    if (pile < far) {
      // Walk around the edge toward where they're going
      const from = Math.atan2(p.y - DEN.y, p.x - DEN.x),
        ahead = Math.atan2(t.y - DEN.y, t.x - DEN.x) - from,
        turn = Math.atan2(Math.sin(ahead), Math.cos(ahead)),
        a = from + Math.sign(turn) * Math.min(Math.abs(turn), s / far);
      // As close as they dare to get. Wait here
      if (Math.abs(turn) < 0.06) p.mv = false;
      p.x = DEN.x + Math.cos(a) * far;
      p.y = DEN.y + Math.sin(a) * far;
    }
  }
  function runPrey(p, dt) {
    const hunters = [...S.beings, ...crew().filter((o) => o.with || (o.out && task(o) === "hunt"))].filter(
      (b) =>
        b.human
          ? true
          : b.id === "boy"
            ? !resting()
            : S.stage === "hunt"
              ? b.id === "mid"
              : ["follow", "hunt"].includes(task(b)),
    );
    const near = hunters.filter((b) => dist(b, p) < CFG.reach),
      scare = hunters.filter((b) => dist(b, p) < 78).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (near.length && p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
    near.slice(0, 4).forEach((b) => {
      p.by.add(b);
      // Rabbits are small enough that being hungry doesn't matter much
      p.got +=
        (b.hungry && !b.human && p.k === "rabbit" ? b.kill * 0.8 : eff(b, "kill")) *
        dt *
        withTool(b, "spear") *
        (b.out ? CFG.alone : 1) *
        (b.pair && helpFrom(b) ? mixed(b, helpFrom(b)) : 1);
    });
    p.mv = !!scare;
    if (scare) {
      let a = Math.atan2(p.y - scare.y, p.x - scare.x);
      const pull = Math.atan2(DEN.y - 30 - p.y, DEN.x + 90 - p.x),
        e = Math.min(p.x - X0 - 20, p.y - 30, HH - 24 - p.y, riverX(p.y) - 22 - p.x) < 34;
      if (e) a = pull + Math.sin(p.a) * 0.9;
      p.a += dt * 2;
      a += Math.sin(p.a * 1.7) * 0.5;
      const s = CFG.speed[p.k] * (p.script ? 0.8 : 1) * dt;
      p.x += Math.cos(a) * s;
      p.y += Math.sin(a) * s;
      p.f = Math.cos(a) < 0 ? -1 : 1;
      push(p, blocks());
      p.x = Math.min(p.x, riverX(p.y) - 14);
    }
    if (p.got >= CFG.animals[p.k].hp) return caught(p);
    if (p.left !== null && (p.left -= dt) <= 0) {
      if (p.spot) Object.assign(p, { left: null, got: 0, wary: clock + 12 });
      else prey.splice(prey.indexOf(p), 1);
      pop(p.x, p.y - 12, "got away");
      toast("A " + p.k + " got away.");
    }
  }

  // ---------- What the action button does ----------
  // Serving whoever is first. If he doesn't have it, and he's closer to a stockpile, that comes first.
  function vendOption() {
    if (!vend || !atShop(vend.side)) return null;
    const [e] = vend.line;
    if (!e)
      return {
        l: vend.next ? "Somebody's coming" : vend.none || "Waiting for customers",
        idle: true,
        f: () => {},
      };
    const b = someone(e.id),
      has = e.free || pocket(e.k) >= e.n,
      me = boy();
    if (!b) return null;
    if (
      !has &&
      [...(here() === "village" ? [STORE] : []), ...S.stores].some(
        (q) => dist(q, me) < 32 && dist(q, me) < dist(shopOf(vend.side), me),
      )
    )
      return null;
    return {
      l: has ? `Give ${low1(b)} ${list({ [e.k]: e.n })}` : `${nameOf(b)} wants ${list({ [e.k]: e.n })}`,
      f: serveNext,
    };
  }
  function option() {
    const me = boy();
    if (talking || menu || fading || placing) return null;
    const sale = vendOption();
    if (sale) return sale;
    if (fishing)
      return fishing.phase === "bite"
        ? { l: "Now!", f: () => reelIn(true) }
        : { l: fishing.phase === "reel" ? "Hold to reel" : "Wait for a bite", f: () => {} };
    const p =
      !down &&
      !hutIn &&
      !shop &&
      pounceable()
        .filter((p) => dist(p, me) < CFG.reach + 4)
        .sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (p && !resting())
      return {
        l: "Pounce",
        f: () => {
          if (pounce > 0) return;
          grab = carving = chop = null;
          pounce = CFG.pounceWait / strength();
          sfx("pounce");
          spend(CFG.cost.pounce);
          p.by.add(me);
          me.worked = true; // just being close while the wolves do it doesn't count
          if (p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
          p.got += (1.4 + me.kill * 1.6) * strength() * withTool(me, "spear");
          me.x += (p.x - me.x) * 0.5;
          me.y += (p.y - me.y) * 0.5;
          pop(p.x, p.y - 14, "!", "#ffd97a");
        },
      };
    if (sitting || rocking)
      return {
        l: "Get up",
        f: () => {
          sitting = false;
          rocking = null;
        },
      };
    if (sewing)
      return {
        l: `${
          sewing.wait === "take" && fits(Object.keys(RECIPES[sewing.k].gives)[0])
            ? "Take them and keep going"
            : sewing.wait === "bring"
              ? "Get more and keep going"
              : sewing.wait
                ? "Waiting for a hauler"
                : `Stop ${makingIt(sewing.k)}`
        } (${sewing.n - sewing.made} left)`,
        f: () =>
          sewing.wait === "bring" || (sewing.wait === "take" && fits(Object.keys(RECIPES[sewing.k].gives)[0]))
            ? carryOn()
            : stopSewing(),
      };
    if (down) return denOption();
    if (hutIn) return hutOption();
    if (shop) return shopOption();
    // Whoever has something for him comes first, unless he's closer to what he's working on
    const has = teller(),
      // or standing right next to
      closer = [
        siteHere(),
        ...S.benches,
        ...S.spots,
        ...S.looms,
        ...S.stores,
        ...ownFires(),
        S.townFire && FIRE,
        S.stockKnown && STORE,
      ].some((q) => q && dist(q, me) < Math.min(27, has?.d - (has?.hint ? 0 : 8)));
    if (has && !working && !closer) return { l: talkTo(has.b), f: has.f };
    // Walking up to a door comes before whoever is standing in it
    const inn =
      S.stage === "play" && !me.mv && abodes().find((q) => Math.hypot(q.x - me.x, q.y + 13 - me.y) < 15);
    // Something he's building inside doesn't get in the way of the door
    if (inn && !working && !S.sites.some((q) => !q.at && dist(q, me) < 20)) {
      const p = inn.who && person(inn.who);
      if (shutOut(inn))
        return {
          l: "Too wild to go in",
          f: () => {
            sfx("close");
            toast(
              `${p ? `${nameOf(p)} doesn't let you in` : "The door doesn't open"}. You have to be less than ${CFG.feral} wild. You're at ${Math.round(me.wild)}.`,
            );
          },
        };
      if (inn.hut && freeHuts(sideOf(inn)).includes(inn.hut) && wantHut(sideOf(inn)).length)
        return { l: "Pick who lives here", f: () => hutList(inn.hut) };
      return {
        l: p ? `Go into ${p.look ? low1(p) : low(nameOf(p))}'s ${inn.hut ? "hut" : "house"}` : "Go inside",
        f: () => goIn(inn),
      };
    }
    // Whoever is closest, or the town fire
    const free = (p) => (p.mv || inBed(p) || p.out || p.with || p.load || p.mate ? 999 : dist(me, p)),
      near = [
        {
          d: free(person("cook")),
          l: "Talk to " + low(nameOf(person("cook"))),
          f: hear(person("cook"), cookTalk),
        },
        {
          d: gift(hunter()) ? dist(me, hunter()) : free(hunter()),
          l: gift(hunter()) ? "Give the hunter a bag" : "Talk to " + low(nameOf(hunter())),
          f: () => (gift(hunter()) ? packUp(hunter(), "bags") : hear(hunter(), hunterTalk)()),
        },
        {
          d:
            gift(person("hauler")) || hail(person("hauler"))
              ? dist(me, person("hauler")) - 14 // he comes before the storehouse behind him
              : free(person("hauler")),
          l: gift(person("hauler")) ? "Give the hauler a bag" : "Talk to " + low(nameOf(person("hauler"))),
          f: () =>
            gift(person("hauler")) ? packUp(person("hauler"), "bags") : hear(person("hauler"), haulerTalk)(),
        },
        ...S.people
          .filter((p) => p.look)
          .map((p) => ({
            // You talk to the trader over the counter
            d: merchant(p) && S.stall && dist(p, S.stall) < 14 ? free(p) - 8 : free(p),
            l: "Talk to " + low1(p),
            f: hear(
              p,
              { trader: S.tradeKnown ? null : traderTalk, farmer: farmerTalk }[p.id] ||
                (() => neighbourTalk(p)),
            ),
          })),
        ...(showing()
          ? [{ d: dist(me, STORE) - 6, l: "Talk to the cook", f: hear(person("cook"), saveTalk) }]
          : S.stockKnown && !S.houseUp
            ? [{ d: dist(me, STORE) - 6, l: `Open the ${barn()}`, f: () => openStore("house") }]
            : []),
        ...(S.comfort ? [{ d: dist(me, CHAIR), l: "Sit in your chair", f: () => rock() }] : []),
        {
          // He's always right next to a workbench, so that comes before talking to him
          d: seated(person("man"))
            ? dist(me, MAN) - (wants.man() ? 14 : 0)
            : siteHere() || [...S.benches, ...S.spots, ...S.looms].some((q) => dist(q, me) < 27)
              ? 999
              : free(person("man")),
          l: "Talk to the " + (S.tasted ? "old man" : "man in the rocking chair"),
          f: hear(person("man"), manTalk),
        },
        ...(S.townFire
          ? [
              {
                d: dist(me, FIRE) - 4,
                // He can't get home during a flood, so this is his bed unless he has a hut
                ...(flooded() && sky() !== "light" && !S.huts.some((h) => h.mine && inVillage(h))
                  ? { l: "Sleep by the fire", f: () => sleepTalk(CAMP) }
                  : { l: "Use the town fire", f: () => useFire(S.hearth) }),
              },
            ]
          : []),
      ].sort((a, b) => a.d - b.d)[0];
    // Something he's building or a workbench wins if he's closer to it than to whoever is standing around
    const thing = [
      siteHere(),
      ...S.benches,
      ...S.spots,
      ...S.looms,
      ...(S.tradeKnown ? [S.stall, S.stand] : []),
    ]
      .filter((q) => q && dist(q, me) < 27)
      .sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (S.stage === "play" && near.d < 30 && !(thing && dist(thing, me) < near.d)) return near;
    // What you're building comes before any tracks that happen to run past it
    if (working) return { l: "Take a break", f: () => (working = false) };
    if (wreck) return { l: "Stop", f: () => (wreck = null) };
    if (siteHere()) return siteOption();
    const t = clear("track") && trails.find((t) => dist(t.marks[t.i], me) < 20);
    if (t) {
      const { i } = t;
      return hold(
        canTell(t.k) ? `Follow the ${t.k} tracks` : "Look at the tracks",
        t.marks[i],
        () => trails.includes(t) && t.i === i && advance(t, me),
        "track",
      );
    }
    if (S.stage !== "play") return null;
    const pile = S.stores.filter((q) => !q.up).sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (pile && dist(pile, me) < 32)
      return { l: `Open the ${pile.shed ? "storehouse" : "stockpile"}`, f: () => openStore(pile.id) };
    for (const [side, q] of Object.entries(S.signs))
      if (q && dist(q, me) < 26) return { l: "Read the sign", f: () => signTalk(side) };
    if (S.tradeKnown)
      for (const side of SIDES) {
        const q = shopOf(side);
        if (q && dist(q, me) < 30)
          return { l: side === "village" ? "Use the shop" : "Use the trading hut", f: () => shopTalk(side) };
      }
    const bell = S.bells.find((q) => dist(q, me) < 26);
    if (bell) return { l: sky() === "light" ? "Hit the bell" : "Ring for dinner", f: () => ring(bell) };
    const box = S.mails.find((q) => dist(q, me) < 24);
    if (box) return { l: "Open the mailbox", f: openMail };
    const post = S.posts.find((q) => dist(q, me) < 26);
    if (post) return { l: "Use the guard post", f: () => postTalk(post) };
    const ground = S.grounds.find((q) => dist(q, me) < 30);
    if (ground) return { l: "Use the hunting spot", f: () => groundTalk(ground) };
    const dock = S.docks.find((q) => dist(q, me) < 24);
    if (dock) return { l: "Use the fishing spot", f: () => dockTalk(dock) };
    const bench = S.benches.find((q) => dist(q, me) < 27);
    if (bench)
      return {
        l: "Use the workbench",
        f: () => useBench(bench),
      };
    const place = [...S.looms, ...S.spots].find((q) => dist(q, me) < 27);
    if (place) return { l: `Use the ${low(RECIPES[stationKind(place)].name)}`, f: () => openStation(place) };
    const chair = ownChairs().find((q) => dist(q, me) < 24);
    if (chair) return { l: "Sit in your chair", f: () => rock(chair) };
    const fire = ownFires().find((q) => dist(q, me) < 28);
    if (fire) return { l: "Use the fire", f: () => useFire(fire) };
    if (S.den && dist(DOOR, me) < 20) return { l: "Go into the den", f: enterDen };
    const plot =
      S.farming &&
      !me.mv &&
      [
        ...S.patches.map((q) => [dist(q, me) < 26, `patch|${flat(q)}`]),
        [S.farm && dist(FIELD, me) < 46, "field|"],
      ].find((q) => q[0]);
    if (plot) return { l: "Use the plot", f: () => farmTalk(plot[1]) };
    // Nothing else while you're on the move or chasing something
    if (me.mv || pounceable().some((p) => p.left !== null && p.by.has(me))) return null;
    // Never fall asleep with an animal in sight
    if (!inSight().some((p) => dist(p, me) < 170)) {
      if (atPile() && !S.den) return { l: "Sleep", f: () => sleepTalk() };
      if (S.pole && byWater()) return { l: "Fish", f: castLine };
    }
    return null;
  }
  // Whatever he's building: put things in, or build it
  function siteOption() {
    const site = siteHere(),
      need = lacking(site),
      got = Object.fromEntries(
        Object.entries(need)
          .map(([k, n]) => [k, Math.min(n, have(k))])
          .filter(([, n]) => n > 0),
      );
    return !Object.keys(need).length
      ? {
          l: "Build the " + (site.k === "bunk" ? "bed" : low(RECIPES[site.k].name)),
          f: () => (working = site),
        }
      : Object.keys(got).length
        ? { l: "Put in " + list(got), f: () => feed(site) }
        : {
            l: "Needs " + list(need),
            f: () => toast(`Bring ${list(need)}, or have somebody haul it here.`),
          };
  }
  // Picking something up or looking at tracks takes a second, standing still
  // The better he is at it, the faster it goes: twice as fast at 1, three times at 2
  const hold = (l, at, done, skill = "scav") => ({
    l,
    f: () =>
      grab ||
      start({
        grab: {
          l,
          x: at.x,
          y: at.y,
          t: 0,
          of: CFG.grab / (1 + boy()[skill]) / (skill === "farm" ? withTool(boy(), "hoe") : 1),
          done,
        },
      }),
  });
  function start(what) {
    grab = what.grab || null;
    carving = what.carving || null;
    chop = what.chop || null;
    rooted = boy().mv;
    working = false;
  }
  // What he's making comes out of the station first, then his pockets. Storage only counts for the first stack.
  const inReach = (k, store) =>
    Object.entries(RECIPES[k].needs).every(
      ([m, n]) => atIt(m) + pocket(m) + (store ? held(here(), m) : 0) >= n,
    );
  function spendMats(k) {
    for (const [m, n] of Object.entries(RECIPES[k].needs)) {
      const there = Math.min(n, sewing.at.has?.[m] || 0);
      if (there) lessOf(sewing.at.has, m, there);
      if (n > there) use(m, n - there);
    }
  }
  // Pick up the ones he made himself
  // all: whatever somebody else made there, too
  function grabMade(all) {
    const [m] = Object.keys(RECIPES[sewing.k].gives),
      out = (sewing.at.out ||= {}),
      n = pocketIn(m, all ? out[m] || 0 : Math.min(out[m] || 0, sewing.mine));
    if (n) lessOf(out, m, n);
    sewing.mine = Math.max(0, Math.min(out[m] || 0, sewing.mine - n));
    return n;
  }
  // The first one of some things goes straight to him
  const firstOne = (k) =>
      ["whistle", "pole"].includes(k) ||
      (k === "bag" && !S.bag) ||
      (k === "necklace" && !S.tooth) ||
      (k === "cooked" && !S.tasted) ||
      (k === "board" && S.woodQ === 5),
    makingIt = (k) => ({ cooked: "cooking", board: "sawing" })[k] || `making ${low(RECIPES[k].name)}`;
  // One at a time, standing still. What it takes is only gone once it's done. After a whole stack, a hauler has to take it
  // away and bring what the next one takes. If nobody hauls, he puts the stack in his pocket.
  function sew(dt) {
    const { k, at: q } = sewing,
      gives = givesOf(k);
    // He sits right at a crafting spot, but only stands next to a fire
    if (boy().mv || dist(q, boy()) > (usingA("fire") || usingA("bench") ? 46 : 30)) return stopSewing(true);
    const [[what, each]] = Object.entries(gives),
      first = firstOne(k),
      help = helpAt(q);
    if (!first && doneIn(q, what) >= stackOf(what)) {
      if (help && !wasTeaching() && room(here(), what) > 0) return void (sewing.wait = "take");
      grabMade(true);
      if (doneIn(q, what) >= stackOf(what)) return stopSewing();
    }
    if (!inReach(k, first || (sewing.made - sewing.from) * each < stackOf(what))) {
      if (help && inReach(k, true)) return void (sewing.wait = "bring");
      return stopSewing();
    }
    sewing.wait = "";
    if ((sewing.t += dt * strength()) < sewing.of) return;
    const me = boy(),
      [[m, n]] = Object.entries(gives);
    if (k === "bag" && !S.bag) {
      spendMats(k);
      S.bag = true;
      sewing = null;
      woodwork(CFG.makeGain.bag);
      return bagTalk();
    }
    if (k === "pole") {
      spendMats(k);
      S.pole = true;
      S.tools.pole = "bonepole";
      sewing = null;
      woodwork(CFG.makeGain.pole);
      return talk(
        "Your fishing pole",
        "It bends when you shake it. That's either really good or really bad.\n\nWalk up to the river and press Space.",
        [["Shake it again", save]],
      );
    }
    if (k === "necklace" && !S.tooth) {
      const free = !me.neck;
      if (!free && fits(m) + room(here(), m) < n) {
        fullHands();
        return stopSewing();
      }
      spendMats(k);
      S.tooth = S.worn = true;
      if (free) me.neck = k;
      else stash(here(), m, n - pocketIn(m, n));
      sewing = null;
      woodwork(CFG.makeGain.necklace);
      return talk(
        "Your bone necklace",
        `You hang it next to the whistle. It clicks when you walk. You try walking faster.\n\nIt's +${CFG.wear.neck} wildness every night you wear it. ${free ? "You already have it on" : `You're still wearing the ${low(NECK[me.neck]).replace("sparkly ", "")}`}, and you can change that on the You page.\n\nThe trader would pay ${CFG.sell.necklace} copper for one of these.`,
        [["Click", save]],
      );
    }
    if (k === "whistle") {
      spendMats(k);
      S.whistle = true;
      sewing = null;
      woodwork(CFG.makeGain.whistle);
      return whistleTalk();
    }
    spendMats(k);
    addTo(q, "out", m, n);
    sewing.mine += n;
    sewing.got += n;
    pop(me.x, me.y - 28, `+${list({ [m]: n })}`, k === "cooked" ? "#ffcf8a" : "#e0b98a");
    sewing.made++;
    sewing.t = 0;
    const done = sewing.made >= sewing.n;
    if (k === "cooked") {
      if (me.cook) improve("cook", 0.08);
      teach("cook");
      if (q === S.hearth) S.given++;
      if (!S.tasted) return firstBite(q);
    } else {
      spend(CFG.cost.pick);
      woodwork(k === "board" ? CFG.woodGain : (CFG.makeGain[k] ?? CFG.makeGain.tool));
    }
    if (!sewing) return;
    // The old man is still showing him, so he keeps every board on him
    if (k === "board" && wasTeaching()) grabMade();
    if (k === "board" && S.woodQ === 5) {
      sewing = null;
      S.sawedOne = true;
      return;
    }
    // He might have gotten faster at it
    sewing.of = timeFor(k);
    if (done) stopSewing();
  }
  // He doesn't feel like waiting for the hauler, so he takes what's done, gets what the next stack needs out of storage,
  // and keeps going
  function carryOn() {
    const [m] = Object.keys(RECIPES[sewing.k].gives),
      { out } = sewing.at;
    if (sewing.wait === "take") {
      const n = pocketIn(m, out[m]);
      if (!n) return fullHands();
      lessOf(out, m, n);
      sewing.mine = Math.min(sewing.mine, out[m] || 0);
      pop(boy().x, boy().y - 24, `+${list({ [m]: n })}`, "#e0b98a");
      sfx("pick");
    }
    sewing.from = sewing.made;
    sewing.wait = "";
  }
  // left: he walked away before he was done
  function stopSewing(left) {
    const { k, at: q, made, got: n } = sewing || {};
    if (sewing && !made && !left && doneIn(q, Object.keys(RECIPES[k].gives)[0]) >= CFG.stack)
      toast(`There's no room here until somebody takes what's done. ${makeRoom()}`);
    if (sewing && (made || left)) {
      const [m] = Object.keys(RECIPES[k].gives),
        who = k === "cooked" ? "cook" : "crafter",
        id = stationId(q);
      grabMade();
      toast(
        (made
          ? `You made ${list({ [m]: n })}${left ? ", and then you walked away" : ""}.`
          : `You stopped ${makingIt(k)}.`) +
          (sewing.mine
            ? ` What you can't carry is still there.${hisFire(q) ? ` ${makeRoom()}` : ""}`
            : made && !left && m === "bags"
              ? " Give one to somebody next to you, or sell it."
              : "") +
          (left && S.payKnown && !firstOne(k) && id && !(crewOf(id).length && orderOf(q, k))
            ? crewOf(id).length
              ? ` Ask a ${who} for it if you want it made while you're gone.`
              : ` Put a ${who} to work here if you want it made while you're gone.`
            : ""),
      );
    }
    sewing = null;
  }
  function grabbing(dt) {
    grab.t += dt * strength();
    if (grab.t < grab.of) return;
    const { done } = grab;
    grab = null;
    sfx("pick");
    done();
  }
  // What pressing E does: everything he can gather. It has its own button, so it never gets in the way of a hunt.
  function reach() {
    const me = boy();
    if (talking || menu || fading || placing || down || hutIn || shop || resting() || sewing) return null;
    if (vend && atShop(vend.side)) return { l: "Close the shop", f: () => stopVend() };
    if (carving) return { l: "Harvesting", f: () => {} };
    if (chop) return { l: "Chopping", f: () => {} };
    if (S.stage !== "play" && S.stage !== "ask" && S.stage !== "berries") return null;
    const body = S.stage !== "berries" && [...S.bodies].sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (body && dist(body, me) < 22)
      return body.whole
        ? {
            l: "Harvest the " + body.k,
            f: () => start({ carving: { id: body.id, t: 0, of: cutTime(me, body) } }),
          }
        : hold(`Pick up ${list(onIt(body))}`, body, () => {
            if (!S.bodies.includes(body)) return;
            spend(CFG.cost.pick);
            pickBody(body);
          });
    if (S.stage === "ask") return null;
    const logs = S.logs.find((q) => dist(q, me) < 20);
    if (logs && fits("log"))
      return hold(`Pick up ${list({ log: Math.min(logs.n, fits("log")) })}`, logs, () => {
        if (!S.logs.includes(logs)) return;
        const n = pocketIn("log", logs.n);
        takeLogs(logs, n);
        spend(CFG.cost.pick);
        pop(me.x, me.y - 24, `+${list({ log: n })}`, "#e0b98a");
      });
    const mine = S.piles.find((q) => dist(q, me) < 22);
    if (mine)
      return hold(`Pick up ${list(mine.has)}`, mine, () => {
        if (!S.piles.includes(mine)) return;
        spend(CFG.cost.pick);
        takePile(mine);
      });
    const bush = bushes.findIndex((q, i) => !bare(i) && dist(q, me) < 24);
    if (bush >= 0) return hold("Pick berries", bushes[bush], () => !bare(bush) && pickBerries(bush));
    if (S.stage !== "play") return null;
    const near = byHand(),
      ripe = near.filter((c) => c.list[c.i] === 3).length;
    if (near.length)
      return hold(
        ripe ? `Pick ${list({ [cropOf(near[0])]: ripe })}` : `Plant ${CROPS[seedOf(near[0].at)].name}`,
        near[0],
        () => {
          const now = byHand();
          if (now.length) tend(now);
        },
        "farm",
      );
    const b = sticks.find((q) => dist(q, me) < 18);
    if (b)
      return hold("Pick up the branch", b, () => {
        if (!sticks.includes(b)) return;
        if (!pocketIn("branch", 1)) return fullHands();
        sticks.splice(sticks.indexOf(b), 1);
        scavenge(CFG.cost.pick);
        pop(b.x, b.y - 8, "+1 branch", "#e0b98a");
      });
    const k = rocks.findIndex((q, i) => leftIn(i).length && dist(q, me) < 26);
    if (k >= 0) return hold("Search the stones", rocks[k], () => leftIn(k).length && searchStones(k));
    const lamp = S.lamps.find((l) => dist(l, me) < 20);
    if (lamp)
      return hold("Pick up the lantern", lamp, () => {
        if (!pocketIn("lantern", 1)) return fullHands();
        S.lamps = S.lamps.filter((l) => l !== lamp);
      });
    const i = S.axe ? trees.findIndex((t, n) => !t.gone && S.cut[n] !== S.day && dist(t, me) < 19) : -1;
    if (i >= 0)
      return {
        l: "Chop down the tree",
        f: () => start({ chop: { i, t: 0 } }),
      };
    // Last, so it's never in the way of something he does have room for
    if (logs)
      return hold("Pick up a log", logs, () =>
        fullHands(
          `A log takes up ${CFG.huge.log} spots, and you have ${Math.max(0, slots() - filled()) || "none"} open. ${putSome()}`,
        ),
      );
    return null;
  }
  // ---------- Scavenging ----------
  // Every bush and stone deposit gives each thing once a day
  const leftIn = (i, b = boy()) =>
    Object.keys(CFG.perRock).filter((k) =>
      k === "flint" ? !b.human && b.scav >= CFG.flintLevel && S.flinted[i] !== S.day : S.mined[i] !== S.day,
    );
  // A pickaxe gets more out of each deposit. Half of something is a coin toss.
  const digs = (b, k) => {
    const n = CFG.perRock[k] * withTool(b, "pick");
    return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  };
  function scavenge(cost) {
    const me = boy(),
      was = me.scav;
    spend(cost);
    improve("scav", 0.16);
    teach("scav");
    if (was < CFG.flintLevel && me.scav >= CFG.flintLevel)
      note(
        `Scavenging ${CFG.flintLevel}. You can spot flint in the stone deposits now, even ones you already searched.`,
      );
  }
  function pickBerries(i) {
    const n = pocketIn("berries", CFG.perBush);
    if (!n) return fullHands();
    S.picked[i] = S.day;
    pop(bushes[i].x, bushes[i].y - 14, `+${n} berries`, "#ff9db0");
    if (!boy().scav) note("You learned to scavenge.");
    scavenge(CFG.cost.pick);
  }
  function searchStones(i) {
    const got = {};
    for (const k of leftIn(i)) {
      const n = pocketIn(k, digs(boy(), k));
      if (!n) continue;
      got[k] = n;
      (k === "flint" ? S.flinted : S.mined)[i] = S.day;
    }
    if (!Object.keys(got).length) return fullHands();
    pop(rocks[i].x, rocks[i].y - 14, list(got, "+"), "#d5dee2");
    scavenge(CFG.cost.stones);
  }
  const atPile = () => Math.hypot(boy().x - DEN.x, (boy().y - DEN.y) * 1.4) < 52;

  // The panel (F), crafting (C) and the log (L) open anywhere, and pause the game
  const canMenu = () => S.stage === "play" && !shop && !talking && !menu && !fading && !placing;
  function openMenu(which) {
    if (!canMenu()) return;
    menu = which;
    sfx("open");
    working = false;
    wreck = null;
    // A quick look at the menu doesn't stop him
    if (!["panel", "log"].includes(which)) sewing = null;
    openedAt = performance.now();
    keys = {};
    stick = null;
    emit();
  }
  function closeMenu() {
    if (!menu) return;
    if (menu === "store") putAway();
    menu = null;
    sfx("close");
    save();
    emit();
  }
  const setTab = (id) => {
    tab = id;
    emit();
  };
  const openGoals = () => {
    if (!canMenu()) return;
    tab = "goals";
    openMenu("panel");
  };
  // Who understands him. In the middle, everybody does. Under 30, it's people like before, but not the ones over 70, and
  // the wolves and dogs who are as tame as he is. Over 70, it's wolves like before, but not the ones under 30, and the
  // people and wildlings who are as wild as he is.
  const wildEnd = (b) => (isKin(b) ? !!b.human : b.wild > CFG.feral),
    tameEnd = (b) => (isKin(b) ? !b.human : b.wild < CFG.deaf),
    // Somebody at the other end, whatever they are
    farOff = (b) => (deaf() && wildEnd(b)) || (feral() && tameEnd(b)),
    cantHear = (b) =>
      deaf()
        ? wildEnd(b) || (!b.human && !tameEnd(b))
        : feral()
          ? tameEnd(b) || (!!b.human && !wildEnd(b))
          : false;
  function setJob(id, job) {
    const b = by(id) || person(id);
    if (b && job === "work") return backToWork(b);
    if (b && cantHear(b)) return toast(`${nameOf(b)} doesn't understand you.`);
    if (b) b.before = null;
    // Hunting is the one job that doesn't need a station, so they leave the one they had
    if (b && job === "solo") {
      if (b.mat) dropMat(b);
      Object.assign(b, { work: null, pair: null });
      job = "hunt";
    }
    if (b && !b.human && !S.payKnown) return; // they've never heard of jobs
    if (b && id !== "boy") {
      if (b.load || (b.carry && job !== "scav")) setDown(b);
      if (b.id === "pup") S.nap = null;
      if (job === "guard") {
        const q = S.posts.find((o) => o.id === b.post && (guardAt(o) || b) === b) || freePost(b);
        if (!q) return toast("Every guard post is taken. Build another one.");
        b.post = q.id;
      } else b.post = null;
      if (job === "trade") {
        if (!mayTrade(b))
          return toast(`${nameOf(b)} has to be between ${CFG.deaf} and ${CFG.feral} wild to run a shop.`);
        const free = [b.shopAt, "forest", "village"].find((q) => q && shopOf(q) && (clerkAt(q) || b) === b);
        if (!free)
          return toast(
            S.stand
              ? "Both shops have somebody already."
              : "The shop has somebody already. Build a trading hut in the forest.",
          );
        b.shopAt = free;
      }
      if (job !== "hunt") b.pair = null;
      b.job = job;
      b.tr = null;
      b.sn = 0;
      b.goal = null;
      findPlace(b);
      if (menu === "who") {
        // Picked from someone's own menu, so go straight back to the game
        pop(b.x, b.y - (b.human ? 28 : 18), b.human && job === "rest" ? "Home" : JOBS[job], "#8fd07a");
        closeMenu();
      }
      emit();
    }
  }

  const howlOk = () => S.open && !talking && !menu && !placing && !called() && S.t >= CFG.evening;
  function howl() {
    if (!howlOk()) return;
    S.howled = true;
    howlT = 3;
    sfx("howl");
    if (S.townHowl) later(() => sfxAt("people", FIRE, inVillage(boy()) ? { gain: 1 } : { gain: 0.6 }), 900);
    wolves().forEach((w) => pop(w.x, w.y - 20, "awoo", "#cdd5ff"));
    const first = S.helping && !S.townHowl && inVillage(boy());
    if (S.townHowl || first) S.people.forEach((p) => pop(p.x, p.y - 28, "awoo", "#ffe0b8"));
    if (first) S.howlAsk = true;
    toast(
      S.townHowl
        ? "You howled together, and the village howled back."
        : first
          ? "Everybody stops what they're doing. Across the river, the pack answers you."
          : "You howled together. Something far off howled back.",
    );
    serve();
    emit();
  }
  // Somebody over there wants to try it too
  function howlTalk(p) {
    talk(
      nameOf(p),
      inWords("{He} howls. It's the worst one you've ever heard.\n\nThen {he} looks at you, and waits.", p),
      [
        [
          `Howl with ${him(p)}`,
          () => {
            S.townHowl = true;
            talk(
              "You taught the village to howl",
              S.comfort
                ? `From now on, when the pack howls at night, the village howls back. It's +${CFG.villageComfort.howl} comfort and +${CFG.villageComfort.howl} wildness for everyone over there.`
                : "From now on, when the pack howls at night, the village howls back.",
              [["One more time", save]],
            );
          },
        ],
      ],
    );
  }

  // ---------- Days ----------
  // Sleeping in daylight skips to nightfall. Sleeping any later skips to morning.
  // The time really passes, so everyone keeps working while you sleep.
  // A few things are only comfort until he finds out what else they do
  const wildAbout = (id) => {
    const { about } = RECIPES[id];
    if ((id === "chair" || id === "bunk") && goalsOn())
      return about.replace(/\+(\d+) comfort/, "−$1 wildness");
    if (id === "bed" && S.wildWolf) return about.replace(/\+(\d+) comfort/, "+$1 comfort and −$1 wildness");
    return about;
  };
  // What the things in a hut add
  const roomNote = (hut) => {
    const { wildroom, tameroom } = roomFor(hut);
    return wildroom + tameroom
      ? ` What's in here is ${[wildroom && `+${wildroom} wildness`, tameroom && `−${tameroom} wildness`].filter(Boolean).join(" and ")}.`
      : "";
  };
  function sleepTalk(hut = null) {
    const nap = sky() === "light",
      left = nap || !goalsOn() ? [] : today().mine.filter((x) => !x.done && !x.tonight);
    talk(
      (nap ? "Sleep until dark?" : "Sleep until morning?") +
        (hut?.camp ? " By the fire?" : hut && hut !== DOOR ? " In here?" : ""),
      hut && !nap
        ? hut === DOOR
          ? `It's warm, and somebody's tail is in your mouth.\n\nIt's +${CFG.wolfHalf.pile + CFG.denHalf.den} wildness for the pack, and up to −${CFG.denHalf.room + CFG.denHalf.hearth + CFG.denHalf.bunk} wildness for the roof, a fire and your own bed.`
          : hut.camp
            ? `The ground is hard, but it's warm here. The cook moves over a little.\n\nIt's −${CFG.humanHalf.fire} wildness.`
            : inForest(hut)
              ? `It's warm, and nobody's tail is in your mouth. The wolves will wonder where you are.\n\nIt's +${CFG.woodsHalf} and −${CFG.woodsHalf}, so the hut itself won't change your wildness.${roomNote(hut)}`
              : `Nobody snores. Nobody kicks. It's so quiet that you can hear yourself think in words.\n\nIt's −${CFG.humanHalf.fire + CFG.townHalf} wildness.${roomNote(hut)}${hut.mine ? "" : "\n\nNobody lives here yet."}`
        : left.length
          ? "Still on today's list: " + left.map((x) => low(x.label)).join(", ") + "."
          : "",
      [
        ["Sleep", () => sleep(hut)],
        ...(S.huts.includes(hut) ? [["Pick who lives here", () => hutList(hut)]] : []),
        ["Not yet", null],
      ],
      { guard: 700 },
    );
  }
  function sleep(hut = null) {
    const nap = sky() === "light",
      day = S.day,
      meat = S.meat + packMeat();
    fading = lying = true;
    sitting = working = false;
    vend = null;
    rocking = null;
    sewing = carving = grab = rally = null;
    chop = null;
    inside = hut;
    // Anyone who's with you goes home, or the wolves wouldn't sleep
    for (const p of crew()) if (p.with) Object.assign(p, homeOf(p), { with: false, mv: false, f: -1 });
    keys = {};
    stick = null;
    emit();
    // The night goes by a little at a time, so the page never hangs
    const night = {
      on: () => !talking && !menu && S.day === day && !(nap && S.t >= CFG.nightfall),
      done() {
        lying = false;
        inside = null;
        floats = [];
        if (nap && !talking) {
          const got = S.meat + packMeat() - meat;
          toasts = [];
          told = "dark";
          S.energy = Math.min(CFG.energy, S.energy + CFG.nap);
          toast("You slept until dark." + (got > 0 ? ` The pack brought home ${got} meat.` : ""));
          save();
        }
        emit();
      },
    };
    later(() => {
      if (!debug.stop) return void (doze = night);
      fading = false;
      while (night.on()) step(0.05);
      night.done();
    }, 750);
  }
  // Tell the player when the light changes
  function watchSky() {
    const now = sky();
    if (now === told) return;
    if (told && now === "dusk")
      toast(ateAny() ? "It's getting dark." : "It's getting dark, and you haven't eaten today.");
    if (told && now === "dark") {
      toast(`It's dark. You can sleep in the ${S.den ? "den" : "pile"} until morning.`);
      if (!S.nightTold && !(clear("track") && clear("kill"))) {
        S.nightTold = true;
        note("You can't see tracks or animals in the dark yet. The wolves can still smell them.");
      }
    }
    told = now;
  }
  const todayOn = () => goalsOn() || (here() === "forest" ? S.home : S.cozyTown);
  // Everybody gets something for their day. Where they spent it decides which way it changes them.
  const dayRows = (all, worth) => {
    const out = all.filter((b) => (b.human ? forestDay(b) : !villageDay(b))).length;
    return [
      ["A day in the forest", out, "wilder"],
      ["A day in the village", all.length - out, "tamer"],
    ]
      .filter(([, n]) => n)
      .map(([label, n, way]) => ({
        label,
        more: `${n} of ${all.length}, ${way}`,
        done: true,
        worth: worth * n,
        each: worth,
      }));
  };
  // Today's list: what will count in the morning, and what's done so far
  function today() {
    const pack = inPack(),
      folk = townies(),
      wildFolk = S.people.filter(woodsy),
      n = pack.length,
      a = CFG.wolfHalf,
      b = CFG.humanHalf,
      c = CFG.wolfComfort,
      v = CFG.villageComfort,
      used = pack.filter(likesFire).length,
      pets = pack.filter((w) => w.petted).length,
      growls = pack.filter((w) => w.growled).length,
      chats = folk.filter((p) => p.human && !merchant(p)),
      out = wolves().filter((w, i) => !towny(w) && scared(w, i + 1)).length,
      berries = S.eaten.berries || 0,
      fed = pack.filter((w) => !w.hungry).length,
      folks = folk.length,
      had = (k) => folk.filter((p) => !p.hungry && p.ate === k).length,
      plainFed = had("berries") + had("carrot"),
      // He hasn't heard about wild and tame yet
      // way: 1 is wilder, -1 is tamer, and 0 doesn't change anybody. It's what color the number is
      plain = (rows, knows, many) =>
        rows.map((x) => ({
          ...x,
          way: knows ? (/wilder$/.test(x.more) ? 1 : /tamer$/.test(x.more) ? -1 : 0) : 0,
          each: x.each ?? x.worth / Math.max(1, many), // how much wildness that is for each of them
          more: x.more && x.more.replace(/(, )?(wilder|tamer)$/, ""),
        }));
    return {
      mine: !goalsOn()
        ? []
        : [
            {
              label: `Eat like a wolf: 1 raw meat or ${CFG.berryMeal} berries`,
              more: !ateMeal() && berries ? `${berries} of ${CFG.berryMeal}` : "",
              done: ateMeal(),
              worth: a.meal,
              meal: true,
            },
            { label: "Track or pounce", done: boy().worked, worth: a.hunt },
            {
              label: S.bellKnown ? "Howl for dinner" : "Howl after sunset",
              more: S.rung ? "you rang the bell" : "",
              done: S.howled,
              one: "call",
              worth: a.howl,
            },
            S.den
              ? { label: "Sleep in the den", tonight: true, one: "sleep", worth: a.pile + CFG.denHalf.den }
              : { label: "Sleep in the pile", tonight: true, one: "sleep", worth: a.pile },
            {
              label: "Eat like a person: 1 cooked meat",
              human: true,
              done: !!S.eaten.cooked,
              worth: b.cooked,
            },
            ...(S.bells.length
              ? [
                  {
                    label: "Ring for dinner",
                    human: true,
                    more: S.howled ? "you howled" : "instead of howling",
                    done: S.rung,
                    one: "call",
                    worth: CFG.bellHalf,
                  },
                ]
              : []),
            ...(S.lean
              ? [
                  {
                    label:
                      S.lean > 0
                        ? "Time in the forest"
                        : S.cityDay === S.day
                          ? "Time in the city and the village"
                          : "Time in the village",
                    human: S.lean < 0,
                    done: true,
                    extra: true,
                    worth: Math.abs(S.lean),
                  },
                ]
              : []),
            { label: "Sit in your chair", human: true, done: S.rocked === S.day, worth: b.chair },
            // What he has on counts, as long as he's still wearing it in the morning
            ...Object.entries(worn()).map(([k, worth]) => ({
              label: `Wearing ${WORN[k][0]}`,
              human: WORN[k][1] < 0,
              done: true,
              extra: true,
              worth,
            })),
            ...(S.fireKnown
              ? [
                  {
                    label: S.den ? "Sleep in a village hut" : "Sleep by a fire (or inside)",
                    human: true,
                    tonight: true,
                    one: "sleep",
                    more: S.den
                      ? "or up to −3 in the den. A forest hut is +2 and −2"
                      : S.fire && !nearFire()
                        ? "Your fire is too far from the pile"
                        : `−${b.fire + CFG.townHalf} in a village hut`,
                    worth: S.den ? b.fire + CFG.townHalf : b.fire,
                  },
                ]
              : []),
          ],
      pack: S.home
        ? plain(
            [
              {
                label: "Breakfast for every wolf",
                more: `${fed} of ${n}${fed < n ? ". Give a hungry one some meat" : ""}`,
                done: fed === n,
                worth: c.meal * n,
              },
              ...(S.wildWolf ? dayRows([...pack, ...wildFolk], c.forest) : []),
              ...(S.dinnerKnown
                ? [
                    {
                      label: "Dinner after sunset",
                      more: called() ? `${pack.filter((w) => w.dined).length} of ${n}` : "",
                      done: called() && pack.every((w) => w.dined),
                      worth: c.dinner * n,
                    },
                  ]
                : []),
              ...(S.dinnerKnown || goalsOn()
                ? [
                    {
                      label: S.rung ? "Called with the bell" : "Howl together",
                      more: S.rung ? "tamer" : "wilder",
                      done: called(),
                      worth: c.howl * n,
                    },
                  ]
                : []),
              {
                label: `Everyone sleeps in the ${S.den ? "den" : "pile"}`,
                more:
                  (out ? (denFull() ? `no room for ${out}, ` : `${out} too scared of the fire, `) : "") +
                  "wilder",
                tonight: true,
                ready: !out,
                worth: c.pile * n,
              },
              ...(S.den
                ? [{ label: "A roof over all of them", tonight: true, ready: !out, worth: c.den * n }]
                : []),
              ...(S.wildWolf && (S.fire || denFires().length)
                ? [
                    {
                      label: "Used to the fire",
                      more: `${used} of ${n}, tamer`,
                      done: used === n && pack.every(warm),
                      worth: c.fire * n,
                    },
                  ]
                : []),
              ...(S.bedKnown
                ? [
                    {
                      label: "Sleep in its own bed",
                      more: `${Math.min(n, S.beds.length)} of ${n}, tamer`,
                      tonight: true,
                      ready: S.beds.length >= n,
                      worth: c.bed * n,
                    },
                  ]
                : []),
              S.wildWolf
                ? {
                    label: "Pet or growl at each wolf",
                    more: `${pets + growls} of ${n}`,
                    done: pets + growls === n,
                    worth: c.pet * n,
                  }
                : { label: "Pet each wolf", more: `${pets} of ${n}`, done: pets === n, worth: c.pet * n },
              // The people who live over here like it just as much as they did at home
              ...(wildFolk.length
                ? [
                    {
                      label: storeLabel("forest"),
                      more: `${stored("forest")} right now, for ${wildFolk.length === 1 ? low1(wildFolk[0]) : `the ${wildFolk.length} people over here`}`,
                      done: stored("forest") >= CFG.storeNight,
                      worth: v.store * wildFolk.length,
                      each: v.store,
                    },
                  ]
                : []),
            ],
            S.wildWolf,
            n,
          )
        : [],
      town: S.cozyTown
        ? plain(
            [
              {
                label: "A cooked breakfast for everyone",
                more: `${had("cooked")} of ${folks}${plainFed ? `, and ${plainFed} had carrots or berries, for half` : ""}`,
                done: had("cooked") === folks,
                worth: v.meal * folks,
              },
              {
                label: "A home for everyone",
                more: folk.every(housed) ? "" : `${folk.filter((p) => !housed(p)).length} in a tent`,
                done: folk.every(housed),
                worth: v.home * folks,
              },
              ...(S.wildTown ? dayRows(folk, v.village) : []),
              {
                label: "Understand everybody, and answer",
                more: `${chats.filter((p) => p.talked).length} of ${chats.length}`,
                done: chats.every((p) => p.talked),
                worth: v.talk * chats.length,
              },
              ...(S.fill || goalsOn()
                ? [
                    {
                      label: storeLabel("village"),
                      more: `${stored()} right now`,
                      done: stored() >= CFG.storeNight,
                      worth: v.store * folks,
                    },
                  ]
                : []),
              ...(S.townHowl
                ? [
                    ...(S.dinnerKnown
                      ? [
                          {
                            label: "Dinner after sunset",
                            more: called() ? `${folk.filter((p) => p.dined).length} of ${folks}` : "",
                            done: called() && folk.every((p) => p.dined),
                            worth: v.dinner * folks,
                          },
                        ]
                      : []),
                    {
                      label: S.rung ? "Called with the bell" : "Howl with the pack",
                      more: S.rung ? "tamer" : "wilder",
                      done: called(),
                      worth: v.howl * folks,
                    },
                  ]
                : []),
              ...(S.farming
                ? [
                    {
                      label: "A carrot with dinner",
                      more: `${Math.min(S.townCarrot, folks)} of ${folks}`,
                      done: S.townCarrot >= folks && (!S.dinnerKnown || called()),
                      worth: v.carrot * folks,
                    },
                  ]
                : []),
            ],
            S.wildTown,
            folks,
          )
        : [],
    };
  }
  // What his list adds up to so far. Where he sleeps still counts after that.
  function soFar() {
    const done = today().mine.filter((x) => x.done),
      add = (rows) => rows.reduce((a, x) => a + x.worth, 0),
      up = add(done.filter((x) => !x.human)),
      down = add(done.filter((x) => x.human));
    return { up, down, net: up - down };
  }
  // Each goal's list is a quest until he fills the whole thing in on one day.
  // He can't do two calls or sleep in two places, so either one counts.
  const listOf = (id) => {
    const rows = today()[{ you: "mine", forest: "pack", village: "town" }[id]].filter((x) => !x.extra),
      ones = [...new Set(rows.map((x) => x.one).filter(Boolean))];
    return [
      ...rows.filter((x) => !x.one),
      ...ones.map((k) => {
        const some = rows.filter((x) => x.one === k);
        return k === "sleep"
          ? { label: "Sleep anywhere", tonight: true, ready: true }
          : { label: some.map((x) => low(x.label)).join(" or "), done: some.some((x) => x.done) };
      }),
    ];
  };
  // Called at dawn, before anybody eats
  function checkLists(slept) {
    for (const [id, name] of LISTS) {
      if (S.listed[id]) continue;
      const rows = listOf(id);
      if (!rows.length || !rows.every((x) => (x.tonight ? slept && x.ready : x.done))) continue;
      S.listed[id] = S.day;
      S.news.push(`You filled in the whole list in one day. \u201c${name}\u201d is done.`);
    }
  }
  const LISTS = [
    ["you", "What changes you"],
    ["forest", "What changes the wolves"],
    ["village", "What changes the people"],
  ];
  function listQuest(id, about) {
    const rows = listOf(id);
    if (S.listed[id] || !rows.length) return null;
    const left = rows.filter((x) => (x.tonight ? !x.ready : !x.done)),
      sleep = rows.some((x) => x.tonight && x.ready);
    return [
      LISTS.find(([k]) => k === id)[1],
      `Fill in everything on today's list in one day. ${
        left.length ? `Still to do: ${left.map((x) => low(x.label)).join(", ")}` : "You did everything"
      }${sleep ? `${left.length ? ", and then" : ". Now"} go to sleep` : ""}.\n\n${about}`,
    ];
  }
  // What counts as a meal when there isn't any cooked meat, in the order they eat it: [what, how many]
  const PLAIN = [
      ["carrot", CFG.carrotMeal],
      ["berries", CFG.berryMeal],
    ],
    plainMeals = (side) => PLAIN.reduce((a, [k, n]) => a + Math.floor((S[key(side, k)] || 0) / n), 0),
    plainFood = (p) => p.ate === "berries" || p.ate === "carrot",
    // Eats one, and says what it was
    plainMeal = (side) => {
      const m = PLAIN.find(([k, n]) => (S[key(side, k)] || 0) >= n);
      if (m) S[key(side, m[0])] -= m[1];
      return m?.[0];
    };
  // One cooked meat, right off the fire if there's any, and then out of storage
  const atFire = (side) => (hisFire(fireOf(side)) ? 0 : doneIn(fireOf(side), "cooked"));
  function eatCooked(side) {
    if (atFire(side) > 0) lessOf(fireOf(side).out, "cooked", 1);
    else if (S[key(side, "cooked")] >= 1) S[key(side, "cooked")]--;
    else return null;
    return "cooked";
  }
  // Somebody in the village eats: cooked meat if there is any, then carrots, then berries
  function feedPerson(p) {
    p.hungry = false;
    if (woodsy(p) !== stranded(p)) {
      // Whatever the forest has. Not raw, not yet
      p.ate = eatCooked("forest") || plainMeal("forest");
      p.hungry = !p.ate;
      return !p.hungry;
    }
    p.ate = eatCooked("village") || plainMeal("village");
    p.hungry = !p.ate;
    return !p.hungry;
  }
  // A wolf who lives in the village eats what it has, or what the village has
  function feedTame(w) {
    const k = ["townCooked", "town"].find((m) => S[m] >= 1);
    w.hungry = !w.meat && !k;
    if (w.meat) w.meat--;
    else if (k) S[k]--;
    return !w.hungry;
  }
  // Dogs eat with the village, and wild people eat with the pack
  function feedKin(k) {
    if (!k.human) return feedPerson(k);
    const w = by(k.mate),
      from = ["meat", "cooked"].find((m) => S[m] >= 1);
    k.hungry = !(w?.meat > 0) && !from;
    if (w?.meat > 0) w.meat--;
    else if (from) S[from]--;
    return !k.hungry;
  }
  // Anybody who missed breakfast eats as soon as there's something
  function lateBreakfast() {
    for (const k of S.kin) if (k.hungry && feedKin(k)) pop(k.x, k.y - 24, "ate", "#ffd0b8");
    for (const w of wolves())
      if (w.hungry && towny(w) !== stranded(w)) {
        if (feedTame(w)) pop(w.x, w.y - 20, "ate", "#ffd0b8");
      } else if (w.hungry && w.meat > 0) {
        w.meat--;
        w.hungry = false;
        pop(w.x, w.y - 20, "ate", "#ffd0b8");
      }
    for (const p of S.people)
      if (p.hungry && feedPerson(p)) pop(whereIs(p).x, whereIs(p).y - 28, "ate", "#ffd0b8");
  }
  // ---------- Sharing ----------
  // Being in the middle is what makes somebody think of the other side. How much food each side has, and for how many.
  const mouths = (side) => livesIn(side).length,
    foodOf = (side) =>
      side === "forest" ? packMeat() + S.meat + S.cooked : S.town + S.townCooked + plainMeals("village"),
    daysOf = (side) => foodOf(side) / Math.max(1, mouths(side)),
    // Dogs and wildlings already live on the other side, so they eat there instead
    sharers = (side) => (side === "forest" ? wolves() : S.people).filter((b) => middle(b.wild));
  // One meat at a time, so nobody ends up with less than the side they're helping
  // late: after breakfast, when there's a little more room. Returns how much each of them gave, if a full storage stopped them.
  function shareFood(late, given = new Map()) {
    if (flooded()) return false;
    let stopped = false;
    for (const [from, to] of [
      ["forest", "village"],
      ["village", "forest"],
    ]) {
      const who = sharers(from),
        gave = [];
      let full = null;
      for (const b of who) {
        let n = 0;
        while (
          n + (given.get(b) || 0) < CFG.share.each &&
          daysOf(from) > Math.max(CFG.share.keep, daysOf(to) + 0.5)
        ) {
          const k = from === "forest" ? "meat" : S.town >= 1 ? "meat" : "cooked";
          if (places(to).length && room(to, k) < 1) {
            full = to;
            break;
          }
          if (from === "forest") {
            const w = [...wolves()].sort((a, c) => c.meat - a.meat)[0];
            if (S.meat >= 1) S.meat--;
            else if (w?.meat) w.meat--;
            else break;
          } else {
            const at = key("village", k);
            if (S[at] < 1) break;
            S[at]--;
          }
          stash(to, k, 1);
          n++;
        }
        if (n) {
          gave.push([b, n]);
          given.set(b, (given.get(b) || 0) + n);
        }
      }
      if (full) {
        stopped = true;
        if (late && !given.size)
          S.news.push(`The ${full}'s storage is full, so nobody could bring any extra food over.`);
      }
      if (!gave.length) continue;
      const total = gave.reduce((a, [, n]) => a + n, 0);
      S.news.push(
        from === "forest"
          ? `${gave.length === 1 ? gave[0][0].name : `${gave.length} wolves`} took ${total} extra meat to the village.`
          : `${gave.length === 1 ? gave[0][0].name : `${gave.length} people`} took ${total} extra food to the forest.`,
      );
      // They're still on the way home when he wakes up
      gave.forEach(([b], i) => {
        if (from === "forest") Object.assign(b, { x: STORE.x - 6 + i * 16, y: STORE.y + 26, lie: false });
        else if (!b.with) Object.assign(b, { x: riverX(BR) - 22 - i * 12, y: BR });
      });
      S.shared = { day: S.day + 1, from, id: gave[0][0].id, name: gave[0][0].name, n: total };
    }
    return stopped && given;
  }
  // The first time it happens
  function shareTalk(b) {
    const { from, name, n } = S.shared,
      wolf = from === "forest";
    S.shareSeen = true;
    talk(
      name,
      wolf
        ? `It smells like the village, and it looks very pleased with itself.\n\nThere's ${n} more meat in the village's storage than there was last night.`
        : `There's food at the edge of the forest that wasn't there last night. ${name} has leaves in ${his(b)} hair, and is trying to look like nothing happened.`,
      [
        [
          "Nobody asked them to",
          () =>
            talk(
              "This is what the middle is for",
              `Anybody who's between ${CFG.deaf} and ${CFG.feral} wild thinks about both sides. When their own side has plenty, they take up to ${CFG.share.each} food a night to the side that has less.\n\nAnybody who's too wild or too tame keeps everything at home. So the more of them you keep in the middle, the less you have to carry.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }
  // What somebody bought from the other side
  const fromShop = (b) => {
    const n = b.bought === S.day ? b.tradeWay || 0 : 0;
    return { wildgoods: Math.max(0, n), tamegoods: Math.max(0, -n) };
  };
  // What the boy is wearing, and what it's worth
  const worn = () => {
    const me = boy(),
      { body, neck } = CFG.wear;
    return {
      ...(me.pelt ? { pelt: body } : {}),
      ...(me.shirt ? { shirt: body } : {}),
      ...(me.neck ? { [me.neck]: neck } : {}),
    };
  };
  const WORN = {
    pelt: ["fur clothes", 1],
    shirt: ["human clothes", -1],
    necklace: ["your bone necklace", 1],
    beads: ["your village necklace", -1],
    collar: ["a sparkly collar", -1],
  };
  // A day of working with somebody from the other side, but never past the middle
  const workedWith = (b) => {
    const far = b.along === S.day ? (CFG.deaf + CFG.feral) / 2 - b.wild : 0,
      n = Math.min(CFG.pair.along, Math.ceil(Math.abs(far)));
    return { wildwork: far > 0 ? n : 0, tamework: far < 0 ? n : 0 };
  };
  // ---------- Going hungry ----------
  // Whoever goes days without eating leaves, starting with the newest one. Everybody the story needs stays.
  const STAYS = ["old", "mid", "pup", "cook", "hunter", "hauler", "man", "trader", "farmer"],
    // The newest one on a side who's gone this many days without food
    leaver = (side, days) =>
      livesIn(side)
        .filter((b) => b.thin >= days && !S.kin.includes(b) && !STAYS.includes(b.id) && !kinOf(b))
        .pop();
  function moveAway(b) {
    unload(b, true);
    S.beings = S.beings.filter((o) => o !== b);
    S.people = S.people.filter((o) => o !== b);
    for (const h of S.huts) if (h.who === b.id) h.who = null;
    for (const [k, on] of [
      ["pelt", b.pelt],
      ["shirt", b.shirt],
      [b.neck, b.neck],
      [bagKind(b), b.bag],
      [b.tool, b.tool],
    ])
      if (on) S[k]++;
  }
  // Every morning, before anybody eats. Returns whoever left.
  function thinOut() {
    if (!goalsOn()) return null;
    let gone = null;
    for (const side of ["village", "forest"]) {
      const all = livesIn(side);
      for (const b of all) b.thin = b.hungry ? (b.thin || 0) + 1 : 0;
      if (flooded()) S.flood.hurt = Math.max(S.flood.hurt, all.filter((b) => b.hungry).length);
      const b = leaver(side, CFG.leave),
        next = leaver(side, CFG.leave - 1);
      if (b) {
        moveAway(b);
        gone = { b, side };
        S.news.push(`${b.name} left to find somewhere with more food.`);
        if (flooded()) S.flood.left.push(b.name);
      } else if (next)
        S.news.push(
          `${next.name} hasn't eaten in ${next.thin} days, and will leave tomorrow if nothing changes.`,
        );
    }
    return gone;
  }
  function goneTalk(b) {
    const { side } = b;
    talk(
      b.human ? "One less for breakfast" : "There's more room in the pile",
      b.human
        ? `${b.name} is gone. ${He(b)} folded ${his(b)} blanket first.\n\nNobody in the ${side} says anything. They just look at the storage.`
        : `${b.name} is gone. There's a warm spot where it was, and nobody will lie down in it.`,
      [
        [
          "Look at the storage too",
          () =>
            talk(
              "Nobody stays where there's no food",
              `Anybody who goes hungry for ${CFG.leave} days in a row leaves, and the newest one goes first. It's one every morning, until everybody eats.\n\nThe ones who were here from the start never leave.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }

  // ---------- Fishing for others ----------
  // Two can sit at a fishing spot. People use a pole and wolves use their mouths, and the meat goes straight to storage.
  const dockOf = (b) => (b.job === "fish" && workOf(b)?.kind === "dock" ? workOf(b).q : null),
    angling = new WeakMap(), // when each of them last had something in the water
    handyFish = (b) => (1 + 0.25 * Math.max(0, lv(b, "fish") - 1)) * withTool(b, "pole");
  function dockSeat(q, n) {
    const y = q.y + (n % 2 ? 15 : -7),
      way = inForest(q) ? 1 : -1;
    return { x: way > 0 ? riverX(y) - 13 : riverX(y) + RW + 13, y, way };
  }
  function fishStep(b, dt) {
    const q = dockOf(b);
    if (!q || room(workOf(b).side, "meat") < 1) return null;
    const at = dockSeat(q, crewOf(b.work.id).indexOf(b));
    return {
      at,
      stop: 4,
      then: () => {
        b.f = at.way;
        angling.set(b, clock);
        b.sn = (b.sn || 0) + dt * handyFish(b) * (b.hungry ? 0.5 : 1);
        if (Math.random() < dt * 0.5) splash(at.x + at.way * 26, at.y + 2, 2, 35);
        if (b.sn < CFG.fishing.crew) return;
        b.sn = 0;
        const n = stash(
            workOf(b).side,
            "meat",
            Math.random() < (lv(b, "fish") - 1) * CFG.fishing.big ? 2 : 1,
          ),
          mine = (S.brought[b.id] ||= {});
        mine.meat = (mine.meat || 0) + n;
        splash(at.x + at.way * (b.human ? 26 : 16), at.y + 2, 12, 70);
        pop(b.x, b.y - (b.human ? 28 : 18), `+${n} raw meat`, "#ffb3a8");
        practice(b, "fish", CFG.works.fish);
      },
    };
  }
  function fishNote(b) {
    const w = workOf(b);
    if (!w || w.kind !== "dock") return "Nowhere to fish. Build a fishing spot";
    if (room(w.side, "meat") < 1) return "There's no room for meat";
    return "Fishing";
  }
  // A pole for people. A wolf just stares at the water.
  function drawAngler(b) {
    if (!b.human || clock - (angling.get(b) ?? -9) > 0.3) return;
    const x = Math.round(b.x - cam.x + b.f * 5),
      y = Math.round(b.y - cam.y - 9),
      bob = Math.round(Math.sin(clock * 2.4 + b.y));
    g.fillStyle = "#a9794b";
    for (let i = 0; i < 12; i++) g.fillRect(x + b.f * i, y - i, 1, 1);
    g.fillStyle = "#f1f7e8";
    for (let i = 0; i < 11; i++) g.fillRect(x + b.f * (12 + i * 0.8), y - 11 + Math.round(i * 2), 1, 1);
    g.fillStyle = "#f0342e";
    g.fillRect(x + b.f * 21 - 1, y + 11 + bob, 3, 2);
    g.fillStyle = "#fff";
    g.fillRect(x + b.f * 21 - 1, y + 13 + bob, 3, 1);
  }
  function dockTalk(q) {
    const id = `dock|${q.id}`,
      n = crewOf(id).length;
    talk(
      "The fishing spot",
      `${
        n
          ? "What they catch goes straight into storage, as raw meat."
          : "There's room for two. What they catch goes straight into storage, as raw meat."
      }${flooded() ? " The river's too fast for people right now, but wolves don't mind." : ""}`,
      [
        ...(S.pole && byWater() ? [["Fish here yourself", castLine]] : []),
        ["Destroy it", () => startWreck(id)],
        ["Leave", null],
      ],
      { crew: id, redo: () => dockTalk(q) },
    );
  }
  // ---------- Fishing ----------
  function fishTalk(w) {
    S.fishKnown = true;
    const learned1 = () =>
      talk(
        "You learned to fish",
        `Make your own pole at a crafting spot, and use it next to the river. It takes ${list(RECIPES.pole.needs)}.\n\nWhen the bobber goes under, you have one second to press Space. Then hold it to reel. If the line turns red, let go for a moment, or it'll snap.`,
        [["Look at the river", save]],
      );
    if (w.id !== "man")
      return talk(
        w.name,
        inWords(
          "{He}'s soaking wet, and {he} keeps looking at the river. Something in there splashed {him}.\n\nYou look at your bone. One end of it is already almost a hook.",
          w,
        ),
        [["Look for a long stick", learned1]],
      );
    talk(
      "The old man",
      "There's a long stick across his knees, with a string tied to the end of it. There's nothing on the other end of the string.\n\nHe looks at your bone.",
      [
        [
          "Give it to him",
          () =>
            talk(
              "The old man",
              "He breaks it, very carefully, and holds up the half that looks like a hook. Then he points at the river, and holds his hands as far apart as they go.\n\nHe thinks about it, and moves them a little closer together.",
              [["Move them apart again", learned1]],
            ),
        ],
      ],
    );
  }
  // Which way the water is, if he's right next to it
  const byWater = () => {
    const me = boy(),
      left = riverX(me.y) - (flooded() ? CFG.flood.high : 0) - me.x,
      right = me.x - riverX(me.y) - RW - (flooded() ? CFG.flood.high : 0);
    if (Math.abs(me.y - BR) < 20 && !flooded()) return 0;
    return left > 0 && left < CFG.fishing.reach ? 1 : right > 0 && right < CFG.fishing.reach ? -1 : 0;
  };
  const splashes = []; // { x, y, vx, vy, a }
  function splash(x, y, n, up = 60) {
    for (let i = 0; i < n; i++)
      splashes.push({ x, y, vx: rnd(-34, 34), vy: -rnd(up * 0.4, up), a: rnd(0.35, 0.7), top: y });
  }
  function castLine() {
    const me = boy(),
      way = byWater();
    if (!way) return;
    if (S.energy <= 0) return toast("You're too tired to fish. Eat something or get some sleep.");
    spend(CFG.fishing.cost);
    grab = carving = chop = sewing = null;
    working = false;
    me.f = way;
    faceY = "s";
    const edge = way > 0 ? riverX(me.y) : riverX(me.y) + RW;
    fishing = { phase: "cast", t: 0, x: edge + way * rnd(20, 32), y: me.y + rnd(-3, 5), way };
    holding = false;
    sfx("cast");
    emit();
  }
  // ---------- What the river carries ----------
  // During a flood, crates and driftwood come down from the city. One that runs into his bobber gets caught on the hook.
  let drift = [], // { k, x, y, held, spin }
    nextDrift = 2;
  function drifting(dt) {
    const c = CFG.flood;
    if (!flooded()) return void (drift = []);
    if ((nextDrift -= dt) <= 0) {
      nextDrift = rnd(...c.drift);
      drift.push({
        k: Math.random() < c.crates ? "crate" : "wood",
        lane: rnd(...c.lane),
        y: -12,
        spin: rnd(0, 6),
      });
    }
    for (const q of drift) if (!q.held) q.y += c.speed * dt;
    drift = drift.filter((q) => q.held || q.y < HH + 14);
  }
  const driftX = (q) => riverX(q.y) + q.lane + Math.sin(clock * 1.3 + q.spin) * 2;
  // The one that's running into the bobber right now
  const snagged = (f) =>
    drift.find((q) => !q.held && Math.hypot(driftX(q) - f.x, (q.y - f.y) * 0.8) < CFG.flood.snag);
  function letDrift(f) {
    if (!f?.load) return;
    Object.assign(f.load, { held: false, y: f.y + 10 });
    f.load = null;
  }
  function drawDrift(q, x, y) {
    const im = q.k === "crate" ? CRATE : DRIFTWOOD,
      up = Math.round(Math.sin(clock * 2.2 + q.spin) * 1.2),
      left = Math.round(x - cam.x - im.width / 2),
      top = Math.round(y - cam.y - im.height / 2) + up;
    g.drawImage(im, 0, 0, im.width, im.height - 3, left, top, im.width, im.height - 3);
    g.fillStyle = "#cfe3ea";
    g.fillRect(left - 2, top + im.height - 4, im.width + 4, 1);
    g.fillRect(left + 2, top + im.height - 2, im.width - 5, 1);
  }
  // What's inside one: [what, how many, how likely], and only things he knows what to do with
  const cargo = () => [
    ["cooked", 3, 4],
    ["berries", 8, 3],
    ["meat", 3, 3],
    ["flint", 2, S.fireKnown ? 1.5 : 0],
    ["carrot", 4, S.farming ? 3 : 0],
    ["seeds", 2, S.farming ? 1.5 : 0],
    ["board", 4, knowsWood() ? 3 : 0],
    ["cloth", 2, S.clothKnown ? 2 : 0],
    ["cseeds", 2, S.clothKnown ? 1 : 0],
    ["copper", 8, S.coin ? 2 : 0],
    ["treat", 1, S.traderMet ? 1 : 0],
    ["shirt", 1, S.clothKnown ? 0.4 : 0],
  ];
  function landed(q) {
    const me = boy(),
      open = (k, n) => {
        const got = k === "copper" ? n : pocketIn(k, n);
        if (k === "copper") gain("copper", n);
        else if (got < n) dropAt(k, n - got);
        pop(me.x, me.y - 28, `+${list({ [k]: n })}`, "#ffe0b8");
        return `${list({ [k]: n })}${got < n ? ", and what didn't fit is on the ground" : ""}`;
      };
    drift = drift.filter((o) => o !== q);
    splash(fishing.x, fishing.y, 16, 80);
    sfx("done");
    improve("fish", 0.12);
    if (q.k === "wood") {
      const what = open("branch", 3 + Math.floor(Math.random() * 2));
      return void toast(`You pulled out some driftwood: ${what}.`);
    }
    // The first one always has food in it
    const all = S.crates ? cargo() : [["cooked", 4, 1]];
    let n = Math.random() * all.reduce((a, o) => a + o[2], 0);
    const [k, many] = all.find((o) => (n -= o[2]) < 0) || all[0],
      what = open(k, many);
    S.crates++;
    if (S.flood) S.flood.crates = (S.flood.crates || 0) + 1;
    if (S.crates > 1) return void toast(`There was something in the crate: ${what}.`);
    scene = () =>
      talk(
        "A crate from the river",
        "Somebody nailed it shut, and then nailed it shut again. You get it open with a rock.\n\nIt's full of cooked meat, wrapped in cloth and packed very carefully. Somebody up the river was getting ready for the water, too.",
        [
          [
            "Look up the river",
            () =>
              talk(
                "The river carries things",
                "While the water is up, crates and driftwood float by. Put your bobber in front of one. When it runs into your line, press Space, and hold it to pull it in.\n\nAnything that doesn't fit in your pockets stays on the ground next to you.",
                [["Watch the water", save]],
              ),
          ],
        ],
      );
  }
  // The river's faster during a flood, so everything in it pulls harder
  const easier = () => (1 + boy().fish * CFG.fishing.skill) / (flooded() ? 1.25 : 1);
  function hooked() {
    if (fishing.load) {
      Object.assign(fishing, {
        phase: "reel",
        t: 0,
        fight: fishing.load.k === "crate" ? CFG.flood.crateFight : CFG.flood.woodFight,
        far: CFG.fishing.start,
        red: 0.1,
        run: 0,
        next: rnd(1.2, 2.6),
      });
      holding = true;
      sfx("hook");
      return emit();
    }
    const c = CFG.fishing,
      all = Object.entries(c.kinds).filter(([, q]) => boy().fish >= q.from && (!q.night || sky() === "dark"));
    let n = Math.random() * all.reduce((a, [, q]) => a + q.often, 0);
    const [k, q] = all.find(([, o]) => (n -= o.often) < 0) || all[0],
      // The long ones are rare
      size = Math.random() ** 1.7;
    Object.assign(fishing, {
      phase: "reel",
      t: 0,
      k,
      cm: Math.round(q.cm[0] + (q.cm[1] - q.cm[0]) * size),
      fight: q.fight * (0.9 + size * 0.3),
      far: c.start,
      red: 0.1,
      run: 0,
      next: rnd(0.8, 2),
    });
    holding = true;
    sfx("hook");
    emit();
  }
  // Space, a click or a finger
  function reelIn(on) {
    if (!fishing) return void (holding = false);
    if (on && fishing.phase === "bite") return hooked();
    holding = on && fishing.phase === "reel";
  }
  function lostFish(why, sound) {
    toast(why);
    if (sound) sfx(sound);
    splash(fishing.x, fishing.y, 8);
    letDrift(fishing);
    fishing = null;
    holding = false;
    emit();
  }
  function runFishing(dt) {
    const f = fishing,
      c = CFG.fishing,
      me = boy();
    if (me.mv) {
      letDrift(f);
      fishing = null;
      holding = false;
      return emit();
    }
    f.t += dt;
    if (f.phase === "cast") {
      if (f.t < 0.45) return;
      Object.assign(f, { phase: "wait", t: 0, wait: rnd(...c.wait), nibble: rnd(0.8, 2) });
      splash(f.x, f.y, 5, 40);
      sfx("plop");
      return emit();
    }
    if (f.phase === "wait") {
      // Something's looking at it
      if (f.t > f.nibble && f.t < f.wait - 0.7) {
        f.nibble = f.t + rnd(0.9, 2.2);
        f.dip = clock;
      }
      const load = snagged(f);
      if (load) {
        load.held = true;
        f.load = load;
      } else if (f.t < f.wait) return;
      Object.assign(f, { phase: "bite", t: 0 });
      splash(f.x, f.y, 48, 130);
      f.crown = clock;
      pop(me.x, me.y - 34, "!", "#ffe27a", true);
      sfx("bite");
      return emit();
    }
    if (f.phase === "bite") {
      if (Math.random() < dt * 14) splash(f.x, f.y, 3, 60);
      if (f.t < c.bite) return;
      Object.assign(f, { phase: "wait", t: 0, wait: rnd(...c.wait), nibble: rnd(0.8, 2) });
      toast(
        f.load
          ? "It came loose. Your line is still in the water."
          : "It got away. Your line is still in the water.",
      );
      letDrift(f);
      return emit();
    }
    // Every so often it makes a run for it
    f.next -= dt;
    if (f.next <= 0) {
      f.run = f.run ? 0 : 1;
      f.next = f.run ? rnd(0.5, 1.1) : rnd(0.9, 2.2);
      if (f.run) splash(f.x, f.y, 12, 80);
    }
    const strong = (f.fight * (f.run ? 1.9 : 1)) / easier();
    if (holding) {
      f.red += c.pull * strong * dt;
      f.far -= c.reel * (f.run ? 0.35 : 1) * dt;
    } else {
      f.red -= c.calm * dt;
      f.far += c.drift * strong * dt;
    }
    f.red = Math.max(0, f.red);
    if (Math.random() < dt * (f.run ? 9 : 3)) splash(f.x, f.y, 2, 45);
    if (f.red >= 1)
      return lostFish("The line snapped, and it took the hook with it. You tie on another one.", "snap");
    if (f.far >= 1) return lostFish(f.load ? "The river took it back." : "It swam away.");
    if (f.far > 0) return;
    if (f.load) {
      landed(f.load);
      fishing = null;
      holding = false;
      return emit();
    }
    // Got it
    const q = c.kinds[f.k],
      was = S.fishLog[f.k],
      record = was && f.cm > was[1];
    S.fishLog[f.k] = [(was?.[0] || 0) + 1, Math.max(was?.[1] || 0, f.cm)];
    const mine = pocketIn("meat", q.meat);
    if (mine < q.meat) fell("rabbit", q.meat - mine, me.x - f.way * 8, me.y + 4, false, false, 0);
    splash(f.x, f.y, 16, 80);
    pop(me.x, me.y - 46, `${q.name}, ${f.cm} cm!`, "#ffe27a", true);
    pop(me.x, me.y - 28, `+${q.meat} raw meat`, "#ffb3a8");
    toast(
      !was
        ? `You caught your first ${q.name}. It's ${f.cm} cm long.`
        : record
          ? `Your longest ${q.name} so far: ${f.cm} cm.`
          : `You caught a ${q.name}. It's ${f.cm} cm long.`,
    );
    sfx("done");
    improve("fish", 0.1 + q.fight * 0.12);
    teach("fish");
    fishing = null;
    holding = false;
    emit();
  }
  // White, then yellow, then red
  const lineColor = (n) => {
    const a = n < 0.5 ? [241, 247, 232] : [255, 217, 122],
      b = n < 0.5 ? [255, 217, 122] : [240, 52, 46],
      t = n < 0.5 ? n * 2 : Math.min(1, (n - 0.5) * 2.2);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  };
  function drawFishing() {
    for (let i = splashes.length - 1; i >= 0; i--) {
      const q = splashes[i];
      if (q.a <= 0 || (q.vy > 0 && q.y > q.top + 2)) splashes.splice(i, 1);
      else {
        g.fillStyle = i % 3 ? "#ffffff" : "#bfe4f7";
        g.fillRect((q.x - cam.x) | 0, (q.y - cam.y) | 0, 2, i % 2 ? 3 : 2);
      }
    }
    const f = fishing;
    if (!f) return;
    const me = boy(),
      reel = f.phase === "reel",
      red = reel ? f.red : 0,
      shake = red > 0.7 ? Math.sin(clock * 70) * (red - 0.6) * 4 : 0,
      hx = me.x + f.way * 6,
      hy = me.y - 10,
      bend = reel ? 3 + red * 7 : 0,
      tx = hx + f.way * (15 - bend * 0.4),
      ty = hy - 14 + bend,
      out = f.phase === "cast" ? Math.min(1, f.t / 0.45) : 1,
      // It comes closer as he reels it in
      near = reel ? Math.max(0, Math.min(1, f.far / CFG.fishing.start)) : 1,
      edge = f.way > 0 ? riverX(me.y) + 5 : riverX(me.y) + RW - 5,
      goal = edge + (f.x - edge) * near,
      bx = tx + (goal - tx) * out + (reel ? Math.sin(clock * (f.run ? 26 : 9)) * (f.run ? 4 : 1.5) : 0),
      by1 = ty + (f.y - ty) * out - Math.sin(out * Math.PI) * 16 * (out < 1 ? 1 : 0),
      under = f.phase === "bite" || reel,
      bob = under ? 2 + Math.sin(clock * 30) : f.dip && clock - f.dip < 0.3 ? 2 : Math.sin(clock * 2.6) * 0.8,
      by = by1 + (out < 1 ? 0 : bob);
    const dots = (x0, y0, x1, y1, col, sag = 0, wide = 1) => {
      g.fillStyle = col;
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        g.fillRect(
          Math.round(x0 + (x1 - x0) * t - cam.x),
          Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag - cam.y),
          wide,
          wide,
        );
      }
    };
    if (f.load) drawDrift(f.load, bx, f.y + 2);
    // Rings around the bobber
    if (out >= 1) {
      g.strokeStyle = "#cfe9f6";
      for (const w of under ? [0, 0.33, 0.66] : [0]) {
        const t = (clock * (under ? 2.2 : 0.7) + w) % 1;
        g.globalAlpha = 1 - t;
        g.beginPath();
        g.ellipse(
          bx - cam.x,
          f.y + 2 - cam.y,
          3 + t * (under ? 15 : 7),
          1.5 + t * (under ? 6 : 3),
          0,
          0,
          6.3,
        );
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    // The water jumps up around it, so nobody can miss a bite
    const up = clock - (f.crown ?? -9);
    if (up < 0.6) {
      const tall = Math.sin((up / 0.6) * Math.PI) ** 0.6;
      for (let i = -4; i <= 4; i++) {
        const h = Math.round((17 - Math.abs(i) * 2.6 + (i % 2 ? 4 : 0)) * tall),
          x = Math.round(bx - cam.x + i * (2.6 + up * 5)),
          y = Math.round(f.y + 3 - Math.abs(i) * 0.5 - cam.y);
        g.fillStyle = "#bfe4f7";
        g.fillRect(x - 1, y - h, 3, h);
        g.fillStyle = "#fff";
        g.fillRect(x - 1, y - h, 3, Math.min(4, h));
      }
    }
    dots(hx, hy, tx, ty, "#0a1613", -1, 2);
    dots(hx, hy, tx, ty, "#a9794b", -1);
    dots(tx, ty + shake, bx, by - 2, lineColor(red), reel ? (holding ? 0 : 4) : 7, red > 0.7 ? 2 : 1);
    if (!under || Math.sin(clock * 22) > -0.2) {
      const x = Math.round(bx - cam.x),
        y = Math.round(by - cam.y);
      g.fillStyle = "#0a1613";
      g.fillRect(x - 3, y - 5, 6, 7);
      g.fillStyle = "#f0342e";
      g.fillRect(x - 2, y - 4, 4, 3);
      g.fillStyle = "#fff";
      g.fillRect(x - 2, y - 1, 4, 2);
    }
    if (!reel) return;
    // How close it is, and the color of the line around it
    const x = (me.x - cam.x - 17) | 0,
      y = (me.y - cam.y - 34) | 0;
    g.fillStyle = "#0a1613";
    g.fillRect(x - 2, y - 2, 38, 8);
    g.fillStyle = lineColor(red);
    g.fillRect(x - 1, y - 1, 36, 6);
    g.fillStyle = "#0a1613";
    g.fillRect(x, y, 34, 4);
    g.fillStyle = "#8fd07a";
    g.fillRect(x, y, Math.round(34 * Math.max(0, Math.min(1, 1 - f.far))), 4);
  }

  // ---------- The Flood ----------
  // It comes on a full moon. The bridge is under water, so nobody can cross, and each side has to live on what it has.
  const moonDay = (d) => (d - 1) % CFG.moon === 0,
    floodDays = () => Math.min(CFG.flood.most, CFG.flood.days + S.flood.n * CFG.flood.more),
    daysText = (n) => `${n} ${n === 1 ? "day" : "days"}`,
    // How many days until the water comes, or until it goes down
    floodIn = () => (flooded() ? S.flood.until : S.flood.at) - S.day,
    // Both sides get time to get ready: it only starts once the farm is running
    floodReady = () => !S.flood && goalsOn() && S.farming && S.guardKnown && S.comfort,
    // Whoever can tell him about it. They might be living somewhere else by now.
    manKnows = () => !!person("man") && !woodsy(person("man")),
    oldKnows = () => !!by("old") && !towny(by("old")),
    bothFood = () =>
      `The village has food for ${daysText(Math.floor(daysOf("village")))}, and the forest for ${daysText(Math.floor(daysOf("forest")))}.`,
    CAMP = { x: FIRE.x + 22, y: FIRE.y - 6, camp: true, has: {} }; // by the town fire, when he can't get home
  function planFlood() {
    let at = S.day + CFG.flood.warn;
    while (!moonDay(at)) at++;
    S.flood = { at, until: 0, up: false, n: 0, told: 0, hurt: 0, left: [] };
  }
  // Somebody notices it first. The old wolf has always been a he in the stories.
  const heWords = (t, b) => inWords(t, b.id === "old" ? { ...b, human: true } : b);
  function riverTalk(b) {
    S.flood.told = b.id === "man" ? 1 : oldKnows() ? 2 : 3;
    talk(
      nameOf(b),
      heWords(
        "{He}'s looking at the river. It's louder than it was yesterday. The water is touching the bottom of the bridge, and it never does that.\n\nA whole tree floats by. There's a squirrel on it. It looks as surprised as you are.",
        b,
      ),
      [["Wave at the squirrel", b.id === "man" ? waterTalk : floodFacts]],
    );
  }
  // The old man has seen it before
  function waterTalk() {
    const n = floodIn();
    S.flood.told = oldKnows() ? 2 : 3;
    talk(
      "The old man",
      `He isn't watching the bridge today. He's watching the water under it.\n\nHe holds his hand flat next to his knee. Then next to his hip. Then he points at the bridge, and slowly shakes his head.`,
      [
        [
          "Point at the moon",
          () =>
            talk(
              "The old man",
              `He nods. He holds up ${n} ${n === 1 ? "finger" : "fingers"}.\n\nThen he looks at you for a long time, like he's trying to remember something. The empty chair next to him creaks all by itself.`,
              [["Look at the river", floodFacts]],
            ),
        ],
      ],
    );
  }
  function floodFacts() {
    talk(
      "The water is coming",
      `It gets here in ${daysText(floodIn())}, on the full moon, and it stays for ${daysText(floodDays())}. Nobody can cross until it goes down, and that means you too.\n\nEach side has to live on what it has and what you taught it. ${bothFood()} When the cooked meat is gone, the village eats carrots and berries.`,
      [["Get ready", save]],
    );
  }
  // And so has the old wolf
  function moonTalk() {
    S.flood.told = 3;
    talk(
      "The old wolf",
      `You tell the pack about the water. Everybody looks at the old wolf.\n\n"It did this once before," it says. "The moon was full that night, too. The river took the bridge, and it brought us something."`,
      [
        [
          "What did it bring?",
          () =>
            talk(
              "The old wolf",
              `"Something small," says the old wolf. "Very wet. Very loud."\n\nThe pup wants to know if they ate it. Nobody answers him. They're all looking at you.`,
              [["Look at the river", save]],
            ),
        ],
      ],
    );
  }
  // Every morning. Returns what to say about it, if the water came or went.
  function turnTide() {
    const F = S.flood;
    if (!F) return null;
    if (!F.up && S.day >= F.at) {
      F.until = S.day + floodDays();
      Object.assign(F, { up: true, hurt: 0, left: [], told: 3, crates: 0, upTold: false, last: null });
      setWater(CFG.flood.high);
      rally = null;
      // Everybody got home before it came. Only he can be on the wrong side.
      for (const b of [...wolves(), ...S.people, ...S.kin]) {
        if (b.load) setDown(b);
        b.load = null;
        if (sideOf(b) === mySide(b) && !wet(b.x, b.y)) continue;
        const at = b.human
          ? homeOf(b, true)
          : b.dog
            ? dogBed(b)
            : towny(b)
              ? townBed(b)
              : slot(S.beings.indexOf(b));
        Object.assign(b, { x: at.x, y: at.y, mv: false, with: false });
      }
      const me = boy();
      if (wet(me.x, me.y)) me.x = riverX(me.y) + (sideOf(me) === "forest" ? -14 : RW + 14);
      return `The bridge is under water. You're in the ${here()}, and nobody can cross for ${daysText(floodIn())}.`;
    }
    if (F.up && S.day >= F.until) {
      const { hurt, left, crates } = F;
      let at = F.at + CFG.moon * CFG.flood.every;
      while (at < S.day + CFG.flood.warn) at += CFG.moon;
      Object.assign(F, { up: false, n: F.n + 1, at, last: { hurt, left, crates } });
      setWater(0);
      return "The water went down. You can cross the bridge again.";
    }
    if (!F.up && F.n && floodIn() === 3)
      note(
        `The river is getting loud again. The water comes in 3 days, and stays for ${daysText(floodDays())}.`,
      );
    return null;
  }
  function upTalk(b) {
    const home2 = here() === "forest",
      first = !S.flood.n;
    S.flood.upTold = true;
    talk(
      nameOf(b),
      first
        ? `${heWords("{He}'s", b)} looking at where the bridge used to be.\n\nIt isn't really gone. It's just under the river now, and the river is going much faster than you can swim.`
        : "The bridge is under the river again. It's getting used to it.",
      [
        [
          home2 ? "Look for the village" : "Look for the wolves",
          () =>
            talk(
              `You're stuck in the ${here()}`,
              `${
                home2
                  ? "Somebody on the other side is waving with both arms."
                  : "Somebody on the other side howls. Then everybody does."
              }\n\nThe water goes down in ${daysText(floodIn())}. ${bothFood()} Whoever worked on the other side finds something to do at home until then.${
                S.pole ? " The river is carrying things past, and you have a fishing pole." : ""
              }${home2 ? "" : " If you don't have a hut here, you can sleep by the town fire."}`,
              [[home2 ? "Wave back" : "Howl back", save]],
            ),
        ],
      ],
    );
  }
  function downTalk(b) {
    const { hurt, left, crates = 0 } = S.flood.last,
      well = !hurt && !left.length;
    S.flood.last = null;
    talk(
      nameOf(b),
      `${heWords("{He}", b)} looks at the bridge. It's still there, and it's covered in mud. There's one very confused fish on it.`,
      [
        [
          "Help the fish",
          () =>
            talk(
              well ? "They did it without you" : "They almost did it without you",
              `${
                left.length
                  ? `${left.join(", ").replace(/, ([^,]*)$/, " and $1")} left while the water was up, because there wasn't enough food.`
                  : hurt
                    ? `${hurt === 1 ? "Somebody" : `${hurt} of them`} went hungry, but everybody's still here.`
                    : "Nobody went hungry on either side. Everything they needed, they already knew how to do."
              }${crates ? ` You pulled ${crates} ${crates > 1 ? "crates" : "crate"} out of the river.` : ""}\n\nThe river comes back every ${["", "", "second", "third", "fourth"][CFG.flood.every]} full moon, and it stays a little longer each time.`,
              [["Wipe your feet", save]],
            ),
        ],
      ],
    );
  }
  // Morning comes whether or not you slept. The pile only comforts you if you were in it.
  function dawn(slept) {
    const gone = thinOut(),
      pack = wolves(),
      lamp = nearLamp(),
      flame = !!nearFire(),
      lit = flame || lamp,
      inDen = slept && inside === DOOR,
      indoors = slept && !!inside && !inDen,
      woods = indoors && inForest(inside), // a hut on the wolves' side
      inPile = slept && !indoors, // the den counts too: the whole pile is in there
      d = CFG.denHalf,
      spots = S.den ? denSpots() : {},
      c = CFG.wolfComfort,
      a = CFG.wolfHalf,
      b = CFG.humanHalf,
      yes = (ok, worth) => (ok ? worth : 0);
    if (goalsOn()) checkLists(slept);
    // Work out who sleeps where before anybody moves
    const out = pack.map((w, i) => scared(w, i + 1));
    // First, what the day that just ended was worth. Breakfast comes after, and counts for the new day.
    pack.forEach((w, i) => {
      w.last = {
        meal: yes(!w.hungry, c.meal),
        pile: yes(!out[i] && !towny(w), c.pile),
        howl: yes(S.howled, c.howl),
        // Where it spent the day: one or the other
        forest: yes(!villageDay(w), c.forest),
        fire: yes(!towny(w) && (lamp || warm(w)), c.fire),
        pet: yes(w.petted, c.pet),
        growl: yes(w.growled, c.growl),
        treat: yes(w.treated, c.treat),
        collar: yes(w.collar, c.collar),
        fang: yes(w.fang, c.fang),
        vest: yes(w.vest, c.vest),
        bed: yes(S.beds[i] && !out[i] && !towny(w), c.bed),
        den: yes(S.den && !out[i] && !wildHome(w), c.den),
        town: yes(villageDay(w), c.town),
        dinner: yes(w.dined, c.dinner),
        bell: yes(S.rung, c.bell),
        ...fromShop(w),
        ...workedWith(w),
      };
    });
    S.mine = {
      meal: yes(ateMeal(), a.meal),
      pile: inPile ? a.pile : woods ? CFG.woodsHalf : 0,
      den: yes(inDen, d.den),
      howl: yes(S.howled, a.howl),
      hunt: yes(boy().worked, a.hunt),
      cooked: yes(S.comfort && S.eaten.cooked, b.cooked),
      fire: yes(
        S.fireKnown && S.comfort && (indoors || (!inDen && S.fireWarm && (slept ? lit : sitting))),
        woods ? CFG.woodsHalf : b.fire,
      ),
      town: yes(S.comfort && indoors && !woods && !inside.camp, CFG.townHalf),
      bell: yes(S.comfort && S.rung, CFG.bellHalf),
      ...(indoors && S.comfort ? roomFor(inside) : {}),
      room: yes(S.comfort && inDen, d.room),
      hearth: yes(S.comfort && inDen && S.fireWarm && floor().fire, d.hearth),
      bunk: yes(S.comfort && inDen && floor().bunk, d.bunk),
      chair: yes(S.comfort && S.rocked === S.day, b.chair),
      outside: Math.max(0, S.lean),
      among: Math.max(0, -S.lean),
      awake: yes(!slept, CFG.awake),
      ...worn(),
    };
    S.slept = inDen ? "den" : woods ? "hut" : indoors ? "town" : inPile ? "pile" : null;
    // One night on his own in the forest, and they come looking for him
    if (woods && !S.denKnown && !deaf()) S.denAsk = true;
    const left = S.den && pack.find((w) => !wildHome(w) && !spots[w.id]);
    if (left && denFull() && !S.floorKnown) S.floorAsk = left.id;
    const ate = ateAny();
    S.missed = ate ? 0 : S.missed + 1;
    // Food and sleep both, and he's as good as new. One of them, and he gets by. Neither, and there's nothing left.
    if (slept) S.energy = Math.max(S.energy, ate ? CFG.energy : CFG.energy / 2);
    else if (!ate) {
      S.energy = 0;
      S.news.push("You didn't eat or sleep, so you have no energy left.");
    }
    const dinner = S.people.map(
        (p) =>
          !p.hungry && !woodsy(p) && (!S.dinnerKnown || called()) && S.townCarrot > 0 && !!S.townCarrot--,
      ),
      vc = CFG.villageComfort,
      guarded = [...pack, ...S.kin].some((w) => w.hen === S.day),
      came = [];
    S.people.forEach((p, i) => {
      p.lastSide = livesBy(p);
      p.last = {
        meal: p.hungry ? 0 : plainFood(p) ? CFG.berryComfort : vc.meal,
        home: yes(housed(p), vc.home), // a hut in the forest counts too
        store: yes(stored(livesBy(p)) >= CFG.storeNight, vc.store),
        howl: yes(S.howled && S.townHowl, vc.howl),
        carrot: yes(dinner[i], vc.carrot),
        forest: yes(forestDay(p), vc.forest),
        village: yes(!forestDay(p), vc.village),
        guard: yes(guarded && !woodsy(p), vc.guard),
        dinner: yes(p.dined, vc.dinner),
        bell: yes(S.rung, vc.bell),
        pelt: yes(p.pelt, vc.pelt),
        shirt: yes(p.shirt, vc.shirt),
        necklace: yes(p.neck === "necklace", vc.necklace),
        beads: yes(p.neck === "beads", vc.beads),
        talk: yes(p.talked, vc.talk),
        ...fromShop(p),
        ...workedWith(p),
        ...roomFor(bedroom(p)),
      };
    });
    const more = goalsOn() && shareFood();
    // Breakfast. A wolf eats what it's carrying first. If it has nothing, it gets some from whoever has the most,
    // then from storage, and then from what the boy is carrying. He always feeds himself.
    let fed = 0,
      shared = 0;
    for (const w of pack) {
      if (towny(w) !== stranded(w)) {
        if (feedTame(w)) fed++;
        continue;
      }
      const from = w.meat ? w : [...pack].sort((a, b) => b.meat - a.meat)[0],
        kept = ["meat", "cooked"].find((k) => S[k] >= 1),
        mine = inPile && ["meat", "cooked"].find((k) => pocket(k));
      w.hungry = false;
      if (from.meat) from.meat--;
      else if (kept) S[kept]--;
      else if (mine) {
        unpocket(mine, 1);
        shared++;
      } else w.hungry = true;
      if (!w.hungry) fed++;
    }
    // The village eats from its own storage
    const villageFed = S.people.filter(feedPerson).length;
    // Whoever hunted all night brings it home first
    for (const k of S.kin) if (k.human) empty(k, Object.keys(PART));
    S.kin.forEach(feedKin);
    if (more) shareFood(true, more);
    // Every comfort made somebody a little wilder, or a little tamer
    // Nothing changes before he's about to find out about it
    S.lean = S.leanT = 0;
    if (goalsOn()) shift(boy(), pull(S.mine, "boy"));
    if (goalsOn() && !slept) S.news.push(`You stayed up all night. That's +${CFG.awake} wildness.`);
    if (S.wildWolf || S.dinnerKnown) for (const w of pack) overnight(w, "wolf");
    if (S.wildTown || S.cozyDay) for (const p of S.people) overnight(p, "person");
    // The mail came
    if (S.mailSeen) writeOffers();
    if (S.owed) {
      gain("copper", S.owed);
      S.news.push(`The city paid you ${S.owed} copper.`);
    }
    const hauled = Object.entries(S.hauled).filter(([, n]) => n);
    if (hauled.length) S.news.push(`Your haulers sent ${list(Object.fromEntries(hauled))} to the city.`);
    for (const side of SIDES) {
      const sold = S.sales.filter((q) => q[0] === side),
        sum2 = (i) => sold.reduce((a, q) => a + q[i], 0),
        what = {};
      for (const [, k, , , n = 1] of sold) what[k] = (what[k] || 0) + n;
      if (sold.length)
        S.news.push(
          `${side === "village" ? "The trader's shop" : "Your trading hut"} sold ${list(what)} for ${[sum2(2) && `${sum2(2)} copper`, sum2(3) && `${sum2(3)} meat`].filter(Boolean).join(" and ")}.`,
        );
    }
    S.sales = [];
    S.owed = 0;
    S.sent = {};
    S.hauled = {};
    const late = {};
    for (const [k, ordered] of Object.entries(S.coming)) {
      const n = stash("village", k, ordered);
      if (n < ordered) {
        late[k] = ordered - n;
        S.news.push(
          `${list({ [k]: ordered - n })} didn't fit in the storage, so the city will send it again tomorrow.`,
        );
      }
      if (!n) continue;
      S.news.push(
        `${list({ [k]: n })} came in the mail. You'll find ${n > 1 ? "them" : "it"} in the village's storage.`,
      );
    }
    S.coming = late;
    // How the carrots did
    const F = S.farm,
      kept =
        F &&
        F.eaten <= CFG.guard.safe &&
        F.came === S.day &&
        [...pack, ...S.kin].some((w) => w.hen === S.day);
    if (F?.eaten) S.news.push(`Something ate ${F.eaten} plants in the farmer's field in the night.`);
    if (kept) {
      S.news.push("A wolf kept the field safe.");
    }
    const mine = S.patches.reduce((a, q) => a + q.eaten, 0);
    if (mine) S.news.push(`Something ate ${mine} of the plants in your own plots in the night.`);
    for (const q of S.patches) {
      q.plots = q.plots.map((n) => (n ? Math.min(3, n + 1) : 0));
      q.eaten = 0;
    }
    if (F && S.farming) {
      F.plots = F.plots.map((n) => (n ? Math.min(3, n + 1) : 0));
      if (F.hens > 1) F.hens = Math.min(CFG.hensMax, F.hens + 1);
    }
    if (S.farming)
      for (const [side, k, n] of dryPlots())
        S.news.push(
          `The ${side} is out of ${CROPS[k].bag}, so ${n > 1 ? `${n} spots are` : "1 spot is"} empty.`,
        );
    const pups =
      S.bone &&
      {
        1: "The pup checked on his bone. Nothing yet.",
        3: "The pup watered his bone. Nobody asked how.",
        6: "The pup says it's a slow kind of bone.",
      }[S.day + 1 - S.bone.day];
    if (pups) S.news.push(pups);
    if (out.some(Boolean)) {
      const n = out.filter(Boolean).length;
      const why = left && denFull() ? "outside. There wasn't enough room in the den" : "away from the fire";
      S.news.push(n === 1 ? `One wolf slept ${why}.` : `${n} wolves slept ${why}.`);
    }
    if (S.taught) for (const p of workers().filter((o) => o.worked)) S.news.push(`${p.name} came home safe.`);
    if (goalsOn())
      S.news.push(
        ["forest", "village"]
          .map((side) => {
            const all = livesIn(side);
            return `${all.filter((b) => middle(b.wild)).length} of ${all.length} in the ${side} are in the middle.`;
          })
          .join(" "),
      );
    // Three good nights in a row bring somebody new
    const marks = {};
    for (const [side, had, best, on] of [
      ["forest", forestTotal(), forestBest(), goalsOn()],
      ["village", villageTotal(), villageBest(), goalsOn() && S.helping],
    ]) {
      S.good[side] = on && had >= goodAt(best) ? Math.min(CFG.goodRow, S.good[side] + 1) : 0;
      const more = side === "forest" ? moreWolves() : morePeople();
      marks[side] = { best, need: goodAt(best), nights: S.good[side], of: more ? CFG.goodRow : 0 };
    }
    let joined = null;
    if (slept && moreWolves() && !flooded() && S.good.forest >= CFG.goodRow) {
      const look = COATS[(Math.random() * COATS.length) | 0],
        free = PACK_NAMES.map((n) => `The ${n} wolf`).filter(
          (n) => ![...S.beings, ...S.kin].some((b) => b.name.replace(/dog$/, "wolf") === n),
        ),
        n = NEW[S.came] || [
          free[(Math.random() * free.length) | 0] || "Another wolf",
          rnd(0.6, 1.6),
          rnd(0.6, 1.6),
        ];
      S.came++;
      joined = n[0];
      S.good.forest = 0;
      S.news.push(joined + " joined the pack.");
      const id = "new" + S.came;
      S.beings.push(being(id, n[0], n[1], n[2], "rest", S.came > NEW.length ? { look } : {}));
      if (S.came > NEW.length) dressWolf(id, look);
    }
    // The farmer won't live next to people who are scared of wolves
    const farmer =
      S.stall && !person("farmer") && (S.kin.some((k) => k.human) || (brave()?.wild || 0) >= CFG.farmWild)
        ? arrive(
            being("farmer", "The farmer", 0, 0, "farm", {
              farm: CFG.farmer,
              human: true,
              own: "farm",
              wild: 0,
              she: true,
              look: FARMER_LOOK,
            }),
          )
        : null;
    if (farmer) {
      S.farm = { plots: plots.map(() => 3), hens: CFG.hens, seen: false, came: 0, eaten: 0, first: false };
      S.townSeeds += CFG.bringSeeds; // all of it, even if storage is full
      S.farm.scene = "new"; // she says hello the next time he crosses the river
      came.push(farmer);
    }
    if (S.full && goalsOn() && !person("trader")) {
      came.push(
        arrive(
          being("trader", "The trader", 0, 0, "trade", {
            human: true,
            wild: 0,
            she: false,
            look: TRADER_LOOK,
          }),
        ),
        arrive(stranger()),
      );
    } else if (!farmer && morePeople() && !flooded() && S.good.village >= CFG.goodRow && tentRoom()) {
      came.push(arrive(stranger()));
      S.good.village = 0;
    }
    const strangers = came.filter(Boolean);
    for (const p of strangers) S.news.push(`${p.name} put up a tent in the village.`);
    report = morning({ slept, fed, shared, marks, packSize: pack.length, villageFed });
    S.bodies = S.bodies.filter((q) => S.day - q.day < (q.n ? CFG.rots : 1)); // furs don't last as long out there
    // A new day: everything grows back
    S.day++;
    S.t = 0;
    S.howled = S.rung = S.caught = false;
    restock();
    S.eaten = {};
    S.got = {};
    S.brought = {};
    S.pay = { pack: 0, town: 0 };
    if (S.haulJob === 1) S.haulOff = S.day; // still lying there
    S.news = [];
    raid = [];
    chases = {};
    naps = {};
    const lost = F?.eaten || 0;
    if (F) F.eaten = 0;
    for (const x of [...S.beings, ...S.people, ...S.kin]) {
      x.worked = x.wentOut = x.hunted = x.growled = x.petted = x.talked = x.treated = x.dined = false;
      x.town = 0;
      x.goal = null;
    }
    sticks = [];
    fillSticks();
    while (trails.length < trailMax() && addTrail());
    told = "light";
    toasts = [];
    if (slept) {
      for (const x of S.beings) x.tr = null;
      prey = [];
      const at = inside && { x: inside.x, y: inside === DOOR ? DOOR.y : inside.y + 12 };
      home();
      S.kin.forEach(kinHome);
      if (at) Object.assign(boy(), at);
    }
    settle(true);
    const tide = turnTide();
    later(() => playSound(tide && flooded() ? "flood" : gone ? "sad" : "morning"), slept ? 900 : 0);
    S.start = snapshot();
    S.history.push([S.day, slept ? "You woke up." : "The sun came up. You never slept."]);
    if (lost && !F.seen && !F.scene) F.scene = "deer";
    if (kept && !F.first) {
      F.first = true;
      const w = pack.find((o) => o.hen === S.day - 1);
      leaveWord("kept", null, { lost: !!lost, by: w ? low(w.name) : "the wolf" });
    }
    if (joined && S.came === 1) leaveWord("joined", S.beings.at(-1));
    if (tide) {
      report.news.unshift(tide);
      toast(tide);
    }
    if (gone && !S.goneTold) {
      S.goneTold = true;
      const { name, human, she } = gone.b;
      leaveWord("gone", null, { name, human, she, side: gone.side });
    }
    menu = "report";
    keys = {};
    stick = null;
    openedAt = performance.now();
    save();
    emit();
  }
  // Everything the morning screen shows about yesterday
  function morning({ slept, fed, shared, marks, packSize, villageFed }) {
    const start = S.start || {},
      was = start.skills || [],
      lived = S.people.filter((p) => p.last), // not the ones who only just got here
      // Everybody who lives on one side, so nobody goes missing when they move
      residents = (side) =>
        livesIn(side)
          .filter((b) => b.last || S.kin.includes(b))
          .map((b) => {
            if (S.kin.includes(b)) {
              const friend = b.human ? by(b.mate) : person(b.mate);
              return {
                name: b.name,
                have: null,
                why: `A ${b.human ? "wildling" : "dog"} now, and always ${b.wild} wild. Best friends with ${b.human ? low(friend?.name || "a wolf") : low1(friend)}`,
              };
            }
            const kind = b.human ? "person" : "wolf";
            return {
              name: b.name,
              have: personTotal(b),
              why: `${why(b.last, b.human ? { ...TOWN_WHY, store: storeLabel(b.lastSide || livesBy(b)) } : WOLF_WHY, kind, b.calm)}${b.calm || upDown(b.last, kind).some(Boolean) ? " = " : ". "}${turn(allPull(b))}, now ${Math.round(b.wild)} wild${woodsy(b) ? ". Lives in the forest" : towny(b) ? ". Lives in the village" : ""}`,
            };
          }),
      row = (k) => {
        const now = total(k),
          from = start[k] ?? now,
          got = S.got[k] || 0;
        return { id: k, name: THINGS[k], from, got, used: from + got - now, now };
      },
      SK = {
        track: "Tracking",
        kill: "Hunting",
        scav: "Scavenging",
        cook: "Cooking",
        haul: "Hauling",
        guard: "Guarding",
        farm: "Farming",
        craft: "Crafting",
        trade: "Trading",
        fish: "Fishing",
        teach: "Teaching",
      },
      ate = Object.entries(S.eaten).map(([k, n]) => some(k, n));
    return {
      day: S.day,
      slept,
      things: [
        "copper",
        "pack",
        "berries",
        "carrot",
        "meat",
        "cooked",
        "fur",
        "bones",
        "branch",
        "stone",
        "flint",
        "log",
        "board",
      ]
        .map(row)
        .filter((x) => x.from || x.got || x.now),
      ate: [
        ate.length ? `You ate ${ate.join(" and ")}.` : "You didn't eat.",
        fed === packSize
          ? `All ${packSize} wolves had breakfast, one meat each.`
          : `${fed ? `Only ${fed} of ${packSize} wolves had breakfast. The others are` : "None of the wolves had breakfast. They're"} hungry, so they'll be half as quick until they get some meat.`,
        ...(shared ? [`You shared ${shared} of the meat you were carrying.`] : []),
        ...(S.pay.pack ? [`You paid ${S.pay.pack} meat for extra jobs.`] : []),
      ],
      mine: goalsOn() ? { ...myNight(), parts: myParts() } : null,
      wild: goalsOn() ? { from: Math.round(was[0]?.wild ?? 100), to: boy().wild } : null,
      forest: S.wildWolf
        ? {
            total: forestTotal(),
            ...marks.forest,
            who: [
              ...(goalsOn()
                ? [
                    {
                      name: "You (wolf half)",
                      have: wolfHalf(),
                      why: why({ ...S.mine, fire: 0, collar: 0, town: 0, bell: 0 }, WOLF_WHY, "boy"),
                    },
                  ]
                : []),
              ...residents("forest"),
            ],
          }
        : null,
      village: S.seenMeat
        ? {
            things: [
              "town",
              "townCooked",
              "townCarrot",
              "townBerries",
              "townBranch",
              "townLog",
              "townBoard",
              "townStone",
              "townFlint",
              "townFur",
            ]
              .map(row)
              .filter((x, i) => i < 2 || (i === 2 && S.farming) || x.from || x.got || x.now),
            text:
              (villageFed === lived.length
                ? "Everyone in the village had breakfast." +
                  (lived.every(plainFood)
                    ? " It was all carrots and berries."
                    : lived.some(plainFood)
                      ? " Some of them had carrots or berries."
                      : "")
                : `Only ${villageFed} of ${lived.length} people had breakfast. The village needs more food.`) +
              (S.farming
                ? ` ${lived.filter((p) => p.last.carrot).length} of ${lived.length} had a carrot with dinner.`
                : "") +
              (S.pay.town ? ` Extra jobs cost ${S.pay.town} cooked meat.` : "") +
              (S.pay.coin ? ` You paid ${S.pay.coin} copper for extra jobs.` : ""),
            total: S.wildTown ? villageTotal() : null,
            ...marks.village,
            who: S.wildTown
              ? [
                  ...(goalsOn()
                    ? [{ name: "You (human half)", have: humanHalf(), why: why(S.mine, HUMAN_WHY, "boy") }]
                    : []),
                  ...residents("village"),
                ]
              : [],
          }
        : null,
      skills: [...S.beings, ...S.people, ...S.kin].flatMap((x) => {
        const old = was.find((o) => o.id === x.id);
        if (!old) return [];
        return Object.keys(SK)
          .filter(
            (k) =>
              fmt(x[k] || 0) !== fmt(old[k] || 0) && (x[k] || 0) > (old[k] ?? (k === "craft" ? x[k] : 0)),
          )
          .map((k) => ({ name: x.name, skill: SK[k], from: fmt(old[k] || 0), to: fmt(x[k]) }));
      }),
      brought: [...S.beings, ...S.people, ...S.kin]
        .filter((x) => S.brought[x.id])
        .map((x) => [x.name, list(S.brought[x.id])]),
      news: S.news,
    };
  }
  // Where comfort came from, in a few words
  const WOLF_WHY = {
    meal: "ate",
    pile: "pile",
    den: "den",
    howl: "howled",
    hunt: "hunt", // his own
    forest: "a day in the forest",
    fire: "fire",
    pet: "petted",
    growl: "growled at",
    treat: "treat",
    collar: "collar",
    fang: "bone collar",
    vest: "little clothes",
    pelt: "fur clothes",
    necklace: "bone necklace",
    bed: "its own bed",
    town: "a day in the village",
    dinner: "dinner",
    bell: "bell",
    tamegoods: "bought something from the village",
    wildwork: "worked with a person",
    tamework: "worked with a person",
    wildroom: "forest things in the hut",
  };
  const HUMAN_WHY = {
    shirt: "human clothes",
    beads: "village necklace",
    collar: "collar",
    cooked: "cooked meal",
    fire: "fire",
    chair: "chair",
    room: "indoors",
    hearth: "fire",
    bunk: "your bed",
    town: "village",
    bell: "bell",
    tameroom: "village things in the hut",
  };
  const TOWN_WHY = {
    meal: "ate",
    home: "has a home",
    store: "meat in storage", // which side it was on gets added in the morning
    howl: "howled",
    carrot: "carrot",
    forest: "a day in the forest",
    village: "a day in the village",
    guard: "a wolf on guard",
    dinner: "dinner",
    bell: "bell",
    pelt: "fur clothes",
    shirt: "human clothes",
    necklace: "bone necklace",
    beads: "village necklace",
    talk: "talked with you",
    wildgoods: "bought something from the forest",
    tamegoods: "bought something from the village",
    wildwork: "worked with a wolf",
    tamework: "worked with a wolf",
    wildroom: "forest things at home",
    tameroom: "village things at home",
  };
  // {w:+3} adds wildness and {t:−3} takes it away. The page turns them into colors. What's only comfort comes first.
  const why = (parts, names, kind, calm) => {
    const got = Object.keys(names).filter((k) => parts[k]),
      way = (k) => CFG.ways[kind][k] || 0,
      list = (keys, say) => keys.map((k) => `${names[k]} ${say(k)}`).join(", ");
    return (
      [
        list(
          got.filter((k) => !way(k)),
          (k) => `+${parts[k]} comfort`,
        ),
        [
          list(got.filter(way), (k) => `{${way(k) > 0 ? "w" : "t"}:${signed(way(k) * parts[k])}}`),
          calm ? `${low(calmWord(calm))} {${calm > 0 ? "w" : "t"}:${signed(calm)}}` : "",
        ]
          .filter(Boolean)
          .join(", "),
      ]
        .filter(Boolean)
        .join(". ") || "nothing"
    );
  };
  // His own night: what added wildness, what took it away, and where that got him
  const myNight = () => {
    const [up, down] = upDown(S.mine, "boy");
    return { up, down, net: up - down, wild: Math.round(boy().wild), low: deaf(), high: feral() };
  };
  const myParts = () => myRows().map(([label, got, worth, human]) => [label, got, worth, human ? -1 : 1]);
  const myRows = () => [
    ["Ate like a wolf", S.mine.meal, CFG.wolfHalf.meal],
    [
      S.slept === "hut" ? "Slept close to the pack" : S.den ? "Slept with the pack" : "Slept in the pile",
      S.mine.pile,
      CFG.wolfHalf.pile,
    ],
    ...(S.mine.den ? [["Slept in the den", S.mine.den, CFG.denHalf.den]] : []),
    ["Howled", S.mine.howl, CFG.wolfHalf.howl],
    ["Tracked or hunted", S.mine.hunt, CFG.wolfHalf.hunt],
    ...["pelt", "necklace"].filter((k) => S.mine[k]).map((k) => [`Wore ${WORN[k][0]}`, S.mine[k], S.mine[k]]),
    ...(S.mine.outside ? [["Spent the day in the forest", S.mine.outside, CFG.lean.most]] : []),
    ...(S.mine.awake ? [["Stayed up all night", S.mine.awake, CFG.awake]] : []),
    ...(S.mine.wildroom ? [["Forest things in the hut", S.mine.wildroom, S.mine.wildroom]] : []),
    ["Ate like a person", S.mine.cooked, CFG.humanHalf.cooked, true],
    ...["shirt", "beads", "collar"]
      .filter((k) => S.mine[k])
      .map((k) => [`Wore ${WORN[k][0]}`, S.mine[k], S.mine[k], true]),
    ...(S.mine.bell ? [["Rang the bell", S.mine.bell, CFG.bellHalf, true]] : []),
    ...(S.mine.tameroom ? [["Village things in the hut", S.mine.tameroom, S.mine.tameroom, true]] : []),
    ["Sat in your chair", S.mine.chair || 0, CFG.humanHalf.chair, true],
    ...(S.mine.among
      ? [
          [
            S.cityDay === S.day - 1 && S.mine.among === CFG.lean.most
              ? "Spent the day in the city"
              : "Spent the day in the village",
            S.mine.among,
            CFG.lean.most,
            true,
          ],
        ]
      : []),
    ...(S.slept === "den"
      ? [
          ["Slept indoors", S.mine.room, CFG.denHalf.room, true],
          ["Slept by the fire", S.mine.hearth, CFG.denHalf.hearth, true],
          ["Slept in your own bed", S.mine.bunk, CFG.denHalf.bunk, true],
        ]
      : S.fireKnown
        ? [
            ["Slept by a fire (or inside)", S.mine.fire, CFG.humanHalf.fire, true],
            ...(S.mine.town ? [["Slept in the village", S.mine.town, CFG.townHalf, true]] : []),
          ]
        : []),
  ];

  // ---------- Every frame ----------
  function step(dt) {
    clock += dt;
    // Somebody who got interrupted starts over after a few seconds
    for (const b of [...wolves(), ...S.people]) {
      const q = atWork.get(b);
      if (!q || q.sn !== b.sn || q.cut !== b.cut) atWork.set(b, { sn: b.sn, cut: b.cut, at: clock });
      else if ((b.sn > 0 || b.cut > 0) && clock - q.at > CFG.forget) b.sn = b.cut = 0;
    }
    if (placing) {
      const v = 70 * dt;
      moveSpot(
        placing.x + ((keys.r ? v : 0) - (keys.l ? v : 0)),
        placing.y + ((keys.d ? v : 0) - (keys.u ? v : 0)),
      );
    }
    askWho();
    if (scene && !talking && !menu && !fading && !placing) {
      const next = scene;
      scene = null;
      return next();
    }
    // Something opened while he was fishing
    if (fishing && (talking || menu || fading || placing)) {
      letDrift(fishing);
      fishing = null;
    }
    if (talking || menu || fading || placing) return;
    if (floodReady()) planFlood();
    const me = boy();
    keepPlaces();
    rallying(dt);
    if (talking || menu) return;
    pounce -= dt;
    howlT -= dt;
    gateT -= dt;
    let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
      vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (stick?.moved) {
      vx = stick.x - stick.x0;
      vy = stick.y - stick.y0;
      if (Math.hypot(vx, vy) * sc < 9) vx = vy = 0;
    }
    // He stops to pick something up, even if he's still holding a key down. Any new step gets him moving again.
    if (!(vx || vy) || !(grab || carving || chop)) rooted = false;
    if (rooted) vx = vy = 0;
    me.mv = !!(vx || vy);
    if (grab) {
      if (me.mv) grab = null;
      else grabbing(dt);
    }
    if (talking) return;
    drifting(dt);
    if (fishing) runFishing(dt);
    if (working && !me.mv) build(dt);
    if (wreck) me.mv ? (wreck = null) : wrecking(dt);
    if (carving) carve(dt);
    if (talking) return;
    if (chop && !me.mv) chopping(dt);
    if (sewing) sew(dt);
    if (talking) return;
    if (vend) vendStep(dt);
    if (talking) return;
    if (me.mv) {
      lying = sitting = working = false;
      rocking = null;
      chop = null;
      if (down) walkDen(vx, vy, dt);
      if (hutIn) walkHut(vx, vy, dt);
    }
    leaning(dt);
    if (shop) workShift(vx, vy, dt);
    if (talking) return;
    if (me.mv && !down && !hutIn && !shop) {
      const d = Math.hypot(vx, vy),
        s = CFG.speed.boy * strength() * dt,
        nx = me.x + (vx / d) * s,
        ny = me.y + (vy / d) * s;
      if (!wet(nx, me.y) && !(inStream(nx, me.y) && !inStream(me.x, me.y))) me.x = nx;
      if (!wet(me.x, ny) && !(ny < me.y && inStream(me.x, ny))) me.y = ny;
      if (Math.abs(vx) > 0.01) me.f = Math.sign(vx);
      faceY = Math.abs(vx) >= Math.abs(vy) * 0.9 ? "s" : vy < 0 ? "u" : "d";
      const bx = me.x,
        by0 = me.y;
      push(me, blocks());
      if (me.x !== bx || me.y !== by0) {
        // Slide around tree trunks instead of stopping dead
        const side = vx * (me.y - by0) - vy * (me.x - bx) >= 0 ? 1 : -1;
        const sx = me.x - (vy / d) * s * 0.7 * side,
          sy = me.y + (vx / d) * s * 0.7 * side;
        if (!wet(sx, sy) && !inStream(sx, sy)) {
          me.x = sx;
          me.y = sy;
        }
      }
      for (const h of [...homes, ...S.huts])
        if (Math.abs(me.x - h.x) < (h.i === undefined ? 24 : 31) && me.y > h.y - 24 && me.y < h.y + 4) {
          if (me.y > h.y - 10) me.y = h.y + 4;
          else me.y = h.y - 24;
        }
      if (S.stage !== "play" && me.x > riverX(me.y) - 9) {
        me.x = riverX(me.y) - 9;
        if (gateT < 0) {
          gateT = 6;
          toast("There's nothing over there you need.");
        }
      }
    }
    if (S.stage === "play" && !shop && me.y < 23 && inVillage(me) && onBridge(me.x)) return northRoad();
    if (S.shift && !shop && (S.shift.day < S.day || (S.shift.day === S.day && S.t > CFG.city.late))) {
      S.shift = null;
      note("You didn't show up at the weaving shop, so somebody else got the job today.");
    }
    if (S.stage === "play") {
      S.t += dt;
      // Keep the forest stocked with fresh trails
      const used = trailMax() - trails.length;
      if (used > 0 && (regrow -= dt * used) <= 0) {
        regrow = CFG.trailRegrow;
        addTrail();
      }
      if (S.t >= CFG.dayLength) return dawn(lying);
      watchSky();
    }
    const fire = ownFires().includes(lessonAt) ? lessonAt : null;
    slideOut();
    wolves().forEach((b, i) => brain(b, i + 1, dt));
    S.kin.forEach((k) => (k.human ? personBrain(k, dt) : brain(k, k, dt)));
    for (const a of wolves())
      for (const b of S.beings)
        if (a !== b && !a.lie && !denned(b)) {
          const d = dist(a, b);
          if (d < 11 && d > 0) {
            shove(a, ((a.x - b.x) / d) * 0.5, ((a.y - b.y) / d) * 0.5);
          }
        }
    for (const b of [...S.beings, ...S.people, ...S.kin]) climbOut(b, dt);
    // Wolves back away from whatever they don't trust yet
    for (const scare of scares())
      for (const w of wolves()) {
        const d = dist(w, scare),
          far = keepOff(w, scare);
        if (d >= far || d === 0) continue;
        const go = Math.min(far - d, 130 * dt);
        shove(w, ((w.x - scare.x) / d) * go, ((w.y - scare.y) / d) * go);
        if (!w.over && !inVillage(w)) w.x = Math.min(w.x, riverX(w.y) - 10);
        w.mv = true;
        w.lie = false;
      }
    runShoo(dt);
    if (talking) return;
    [...workers(), ...S.people.filter(merchant)].forEach((p) => personBrain(p, dt));
    if (talking) return;
    runOldMan(dt);
    [...prey].forEach((p) => runPrey(p, dt));
    runRaid(dt);
    // Teaching by the fire
    if (!sitting || !fire) lesson = null;
    if (lesson) {
      const scare = lessonScare();
      for (const w of lesson.map(by))
        if (!likesFire(w) && dist(w, fire) < keepOff(w, scare) + 40) warmUp(w, dt);
      if (lesson.map(by).every(likesFire)) lesson = null;
      if (talking) return;
    }
    // Walking into the village with raw meat gets everybody's attention
    if (S.stage === "play" && !S.seenMeat && pocket("meat") && inVillage(me) && dist(me, FIRE) < 105)
      smellMeat();
    // Every second or so: late breakfasts, and what's filling up the storehouse
    if ((tick += dt) > 1) {
      tick = 0;
      signs();
      lateBreakfast();
      // The only hint that the forest could use a second stockpile
      const full =
        S.noRoom !== S.day &&
        !room("forest", "meat") &&
        S.stores.some(inForest) &&
        haulers("forest").find((b) => !cantHear(b));
      if (full) {
        S.noRoom = S.day;
        pop(full.x, full.y - 20, "no room!", "#ffb08c", true);
        note(`"There's no room for meat," says ${low(full.name)}.`);
      }
      if (!S.crowded && S.stockKnown && !S.stores.some(inVillage)) {
        layout("village");
        const food = ["meat", "cooked", "berries", "carrot"];
        S.crowded =
          Object.keys(S.houseHas).find((k) => !food.includes(k) && S.houseHas[k] >= CFG.crowd) || null;
        if (S.crowded) note(`The ${barn()} is filling up with ${MANY[S.crowded]}.`);
      }
    }
    // The first time the hunter goes out alone. The wolves have something to say about it.
    if (S.taught && !S.forestTold && hunter().out && inForest(hunter())) {
      S.forestTold = true;
      leaveWord("forest");
    }
    if (S.fill && !S.full && !S.fillDone && S.put >= CFG.storeGoal) {
      S.fillDone = true;
      note(`${CFG.storeGoal} meat went into storage.`);
    }
    if (S.cozyTown && !S.wildTown && !S.cozyDay && S.full && cozyDone()) S.cozyDay = S.day;
  }
  const forestScene = (w) =>
    talk(
      w.name,
      `"There's somebody in the trees," says ${low(w.name)}. "He walks very loudly."\n\nIt's the hunter. He's out there by himself now.`,
      [
        [
          "Say he's a friend",
          () =>
            talk(
              "You changed the forest",
              `The hunter is always home before dark. The wolves smell people in the trees, so they'll wait for night.\n\nThey need ${CFG.nightNose} in tracking or hunting to do it in the dark.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  // What happened over there while he was at home. The farmer tells him once he's crossed the river.
  function farmScene() {
    const F = S.farm,
      which = F.scene;
    F.scene = null;
    if (which === "new")
      return talk(
        "Somebody from the city",
        "There's a woman in the field, and she brought four chickens. One of them is asleep on her foot.",
        [["Say hello to the chicken", () => (save(), farmerTalk())]],
      );
    F.seen = true;
    talk(
      "The farmer",
      "She's standing in the middle of the field, holding one leaf.\n\nThere are tracks everywhere.",
      [
        [
          "Look at the tracks",
          () =>
            talk(
              "Deer",
              "You'd know them anywhere. There were four of them, and they weren't in a hurry. They came over the bridge, just like you.\n\nNobody over here is awake at night.",
              [["Look across the river", save]],
            ),
        ],
      ],
    );
  }
  // Every job he knows how to teach by now, and which wolf can do it: [somebody can, job, who, or how to teach it].
  // The ones nobody can do yet come first.
  function wolfJobs() {
    if (!S.payKnown) return [];
    const pack = wolves(),
      know = (job) =>
        pack
          .filter((w) => (job === "hunt" ? !w.dog : able(w, job)))
          .sort((a, b) => level(b, job) - level(a, job))[0],
      ifBrave = (text) =>
        pack.some(likesFire) ? text : "None of the wolves trust fire yet. Show them it's safe first.",
      stock = S.stores.some(inForest);
    return [
      ["hunt", pack.some((w) => !w.dog)],
      ["scav", stock, "Pick things up."],
      ["haul", stock && S.haulKnown, "Put things in the stockpile, or bring some over from the village's."],
      ["cook", S.fire, ifBrave("Cook on your fire. It can't be a wolf who's scared of it.")],
      ["craft", knowsWood() && S.benches.length, "Chop, saw, build or make something."],
      ["farm", S.farming, "Pick or plant something."],
      [
        "guard",
        S.guardKnown && S.posts.length,
        ifBrave("Stay at a guard post from dark until morning. It can't be a wolf who's scared of fire."),
      ],
      ["fish", Object.keys(S.fishLog).length, "Catch something in the river."],
      [
        "trade",
        S.tradeKnown && SIDES.some(shopOf),
        `Run a shop. The wolf has to be between ${CFG.deaf} and ${CFG.feral} wild.`,
      ],
    ]
      .filter(([, yet]) => yet)
      .map(([job, , how]) => {
        const w = know(job);
        if (w) return [true, JOBS[job], w.name];
        // Whoever is the closest to knowing it
        const near = [...pack].sort((a, b) => b[job] - a[job])[0];
        return [
          false,
          JOBS[job],
          how + (near?.[job] > 0 ? ` ${near.name} is at ${fmt(near[job])}\u00a0of\u00a01.` : ""),
        ];
      })
      .sort((a, b) => a[0] - b[0]);
  }
  // The story always has one next step. Everything else goes in a smaller list under it.
  function goals() {
    const p = by("pup"),
      l = S.stage,
      story = [],
      also = [],
      add = (title, text) => story.push([title, text]),
      side = (title, text, rows) => also.push([title, text, rows]),
      done = () => ({
        main: story[0] || null,
        also: [...story.slice(1), ...also],
        story: story.map(([t]) => t),
      });
    if (l === "wake") return done();
    if (l === "berries") {
      if (S.fedOnce)
        add(
          "Talk to the old wolf",
          "Anybody with a speech bubble over their head has something for you. Walk up to him and press Space.",
        );
      else if (pocket("berries"))
        add("Eat some berries", "Click on the berries you're carrying, and use them.");
      else
        add(
          "Find some breakfast",
          "Walk with WASD. Raspberry bushes grow around the clearing. Walk up to one and press E.",
        );
      return done();
    }
    if (l === "lead")
      add("Follow the old wolf", "He'll wait by the tracks. Look at each set to find the next.");
    if (l === "hunt") add("Help catch the deer", "Stay close to it and pounce.");
    if (l === "ask")
      add(
        ...(S.bodies.some((q) => q.whole)
          ? ["Harvest the deer", "Walk up to it and press E."]
          : ["Talk to the old wolf", "He never came near the deer."]),
      );
    if (story.length) return done();
    const asked = (id) => S.asked[id] === S.day,
      tomorrow = "You can only ask each person about one phrase a day. Come back tomorrow.",
      // What to do next, or that he has to wait for a phrase
      wait = (who, line, text) => (!got([line]) && asked(who) ? tomorrow : text),
      pile = RECIPES.stock.needs,
      need = RECIPES.fire.needs,
      needs = (k) =>
        Object.entries(RECIPES[k].needs)
          .map(([m, n]) => `${low(THINGS[m])} ${Math.min(n, have(m))} of ${n}`)
          .join(", "),
      // Only if he's short. Every animal has some.
      moreBones = (k) =>
        have("bones") < RECIPES[k].needs.bones ? " You get bones from every animal you harvest." : "",
      stocks = (where) => S.stores.filter((q) => sideOf(q) === where);
    for (const site of S.sites) {
      // The old man's quest already talks about this one
      if ((S.woodQ === 3 && site.k === "bench") || (S.woodQ === 6 && site.k === "hut")) continue;
      const more = lacking(site);
      // Something for the village is what he's doing right now
      (["bench", "spot"].includes(site.k) ||
        (!goalsOn() && (["bed", "furbed"].includes(site.k) || (site.k === "fire" && site.at?.h))) ||
        (["hut", "stall", "stock"].includes(site.k) && !inForest(site))
        ? add
        : side)(
        "Finish your " + low(RECIPES[site.k].name),
        Object.keys(more).length
          ? `It still needs ${list(more)}. Walk up to it with some and press Space.${!site.at && !HIS_OWN.includes(site.k) && builders(sideOf(site)).length ? " Or let a hauler bring it, and any crafter on this side will stop and build it." : ""}`
          : "Walk up to it and press Space.",
      );
    }
    if (!S.order.village && S.town && !S.townCooked)
      side(
        "The cook is waiting for orders",
        `There are ${S.town} raw meat in storage, and nothing cooked. Use the town fire to tell the cook what to do.`,
      );
    // In the village, whatever the village wants comes first
    const pup = () =>
        S.pupAsk
          ? add("The pup caught something", "He's been carrying it around ever since. Talk to him.")
          : add(
              "Teach the pup",
              ready(p)
                ? "He's ready. The next rabbit is his, so find one together."
                : `He learns what you do while he follows you. Tracking ${fmt(Math.min(1, p.track))} of 1, hunting ${fmt(Math.min(1, p.kill))} of 1.${clear("track") ? "" : " It's too dark to see any tracks, so wait for morning."}`,
            ),
      later = !S.pup && S.seenMeat && here() === "village";
    if (!S.pup && !later) pup();
    if (!S.seenMeat) {
      if (S.village)
        add(
          "Something they don't have",
          "They've only got berries over there. Show up in the village with raw meat.",
        );
      else if (S.pup) add("Smoke across the river", "Follow the path east and cross the bridge.");
      return done();
    }
    const me = boy(),
      h = hunter(),
      trader = person("trader"),
      farmer = person("farmer");
    // Somebody's waiting for him
    if (S.shift?.day === S.day)
      add(
        "Be at work",
        `Go over the bridge at the top of the village. You have ${Math.max(0, Math.ceil(CFG.city.late - S.t))} seconds.`,
      );
    for (const side2 of goalsOn() ? ["village", "forest"] : []) {
      const d = daysOf(side2),
        other = side2 === "village" ? "forest" : "village",
        n = sharers(other).length;
      if (flooded() && here() !== side2) continue; // nothing he can do about it
      if (d >= CFG.share.low) continue;
      side(
        side2 === "village" ? "The village is running out of food" : "The pack is running out of food",
        `There's enough for ${Math.floor(d)} more ${Math.floor(d) === 1 ? "day" : "days"}. ${
          flooded()
            ? "Nobody can bring any over the river, so look for it on this side."
            : daysOf(other) > CFG.share.keep
              ? `The ${other} has plenty. ${n ? `${n} of them ${n === 1 ? "is" : "are"} bringing some over every night` : "But nobody over there is in the middle, so nobody shares"}. You can carry some yourself, too.`
              : `The ${other} doesn't have any extra. Somebody has to hunt more.`
        }`,
      );
    }
    // Somebody's about to leave
    for (const side2 of goalsOn() ? ["village", "forest"] : []) {
      const b = leaver(side2, 1);
      if (!b || !b.hungry || (flooded() && here() !== side2)) continue;
      add(
        `${b.name} is hungry`,
        `${He(b)} hasn't eaten in ${daysText(b.thin)}, and leaves after ${CFG.leave}. ${
          b.human && held(side2, "meat") > 0
            ? `There's raw meat in the ${side2}, but people want it cooked. Put somebody to work at the fire.`
            : b.human
              ? `Bring cooked meat, carrots or berries to the ${side2}'s storage.`
              : "Bring some meat to the pack."
        }`.replace(/^He /, b.human ? "He " : "It "),
      );
    }
    // ----- The story, in order -----
    if (deaf())
      add(
        "The wolves can't understand you",
        `Sleep ${S.den ? "in the den" : "in the pile"}, howl and hunt until you're ${CFG.deaf} wild. You're at ${me.wild}. People over ${CFG.feral} can't, either. Dogs still do, and so do wolves under ${CFG.deaf}.`,
      );
    if (feral())
      add(
        "The village can't understand you",
        `Get down to ${CFG.feral} wild. You're at ${me.wild}. Wolves under ${CFG.deaf} and dogs can't, either. People over ${CFG.feral} still do. Do the human half of today's list, and skip the wolf half. Sleeping in a village hut helps the most.`,
      );
    if (S.flood) {
      const F = S.flood,
        n = floodIn();
      if (F.up)
        add(
          "The water is up",
          `It goes down in ${daysText(n)}. Nobody can cross until then. ${bothFood()}${
            S.pole
              ? " Crates and driftwood are floating by. Put your bobber in front of one, and press Space when it runs into your line."
              : S.fishKnown
                ? " Things are floating by, and you could pull them out if you had a fishing pole."
                : ""
          }`,
        );
      else if (F.told < 1)
        add(
          "The river is loud today",
          `${manKnows() ? "The old man" : oldKnows() ? "The old wolf" : "The cook"} has been watching it all morning. Talk to ${oldKnows() || manKnows() ? "him" : him(person("cook") || {})}.`,
        );
      else if (F.told === 1) add("Something's wrong with the river", "Talk to the old man about it.");
      else if (F.told === 2 && !cantHear(by("old")))
        add("Tell the wolves about the water", "Talk to the old wolf.");
      if (!F.up && F.told > 1 && n <= 6)
        add(
          "Get ready for the water",
          `It comes in ${daysText(n)} and stays for ${floodDays()}. ${bothFood()} You'll be stuck on whichever side you wake up on.`,
        );
    }
    const turn = whose();
    if (!S.townFire)
      add(
        "They're looking at your meat",
        wait("cook", "youHaveMeat", "Talk to the one with the stick, and bring some raw meat."),
      );
    else if (!S.tasted)
      add(
        "Your turn to cook",
        pocket("cooked")
          ? "Click on the cooked meat you're carrying, and use it."
          : doneIn(S.hearth, "cooked")
            ? fits("cooked")
              ? "It's done. Use the town fire to take it, and try it."
              : `It's done, but your hands are full. ${makeRoom()} Then take it off the fire.`
            : `Bring some raw meat to the town fire, cook it, and stay next to it.${
                filled() < slots()
                  ? ""
                  : pocket("berries")
                    ? " You need an empty slot for it when it's done, so you might have to eat or destroy all your berries."
                    : " You need an empty slot for it when it's done, so you might have to put something down."
              }`,
      );
    else if (S.four < 1) add("The cook has an idea", "He saw you eat that. Talk to him.");
    else if (S.four < 2)
      add(
        "Four fingers",
        `One cooked meat for everybody in the village. Cook it on the town fire, then give it to the cook. ${S.fourN} of ${CFG.four} so far.`,
      );
    else if (S.four === 2)
      add(
        S.day > S.fourDay ? "Four fingers again" : "Everybody's full",
        S.day > S.fourDay ? "Talk to the cook." : "Get some sleep, and talk to the cook tomorrow.",
      );
    else if (!S.helping)
      add(
        "The scavenger",
        got(["sawYou", "villageNeeds", "helpMe"])
          ? "You understand him now. Go and talk to him."
          : asked("hunter")
            ? tomorrow
            : "Understand 2 of the 3 things he says. You can ask about one a day.",
      );
    else if (turn === "hunter") {
      if (!S.payKnown)
        add(
          "Tell the wolves about jobs",
          `They do whatever they want. Go home, and talk to the old wolf.${clash(h) ? ` After that, you can tell ${low(clash(h).name)} to stop following you, and ${low(h.name)} will come along.` : ""}`,
        );
      const name = low(h.name),
        lesson =
          (clash(h)
            ? "He won't come while a wolf is following you. " +
              (S.payKnown
                ? "Click on it and send it back to work. "
                : "The wolves need to hear about jobs first. ")
            : h.with
              ? ""
              : sky() === "light"
                ? "Go and get him from the village, then track and hunt together. "
                : "He only goes out during the day. ") +
          `Tracking ${fmt(Math.min(1, h.track))} of 1, hunting ${fmt(Math.min(1, h.kill))} of 1.`;
      if (readyAsk()) add(h.name, "He can do it all by himself now. Talk to him.");
      else if (furAsk()) add(h.name, "He has something to show you. Talk to him.");
      // One thing at a time: he can't come along before the wolves know what a job is
      const stuck = !S.payKnown && clash(h);
      if (!S.taught && !S.furKnown && !stuck && !readyAsk() && !furAsk()) add(`Hunt with ${name}`, lesson);
      if (S.furKnown && !S.bag)
        S.spots.length
          ? add(
              "Make a bag",
              `Harvest what you catch, then use your crafting spot. You have ${have("fur")} furs, and a bag takes ${CFG.furs}.`,
            )
          : !building("spot") &&
            add(
              "Two ideas at once",
              "You want a bag, and somewhere to sit down and make it. Press C, and pick a spot for a clearing. It doesn't cost anything.",
            );
      if (!S.taught && S.furKnown && !readyAsk()) add(`Teach ${name} to hunt`, lesson);
    } else if (!S.stockKnown)
      add(
        S.shed ? "The cook is holding a door open" : "The cook is holding a big leaf",
        `He's waiting next to the ${barn()}. Bring a meat, raw or cooked.`,
      );
    else if (!S.heaped) {
      if (heapAsk()) add("Show the pack", "The old wolf is sniffing your stockpile. Talk to him.");
      else if (!building("stock"))
        add(
          "Take a stockpile home",
          `The wolves can only save what fits in their mouths. Press C to pick a spot in the forest. It takes ${pile.branch} branches and ${pile.stone} stones, and you can bring them a little at a time.`,
        );
    } else if (!S.fireKnown)
      add("The cook is waving at you", wait("cook", "makeFire", "He has one more thing to show you."));
    else if (!S.fire) {
      if (!building("fire"))
        add(
          "Build your fire",
          `Press C to pick a spot close to the pile. It takes ${need.branch} branches from under the trees, and ${need.stone} stones and ${need.flint} flint from the stone deposits. You can bring them a little at a time.` +
            (me.scav < CFG.flintLevel
              ? ` You'll spot flint when scavenging reaches ${CFG.flintLevel}. It's ${fmt(me.scav)} now.`
              : ""),
        );
    } else if (!S.firstTrust)
      add("Teach the wolves about fire", "They won't go near it. Use your fire, and show them it's safe.");
    else if (turn === "hauler") {
      if (!S.haulJob)
        add(
          "The hauler could use some help",
          wait("hauler", "helpCarry", "Talk to him. He stops when you walk up to him."),
        );
      else if (S.haulJob === 1)
        add(
          "What the hunter left behind",
          `The hauler is taking the day off. Find what the hunter leaves in the forest, and carry ${CFG.haulMeat} raw meat home to the ${barn()}. ${S.haulN} so far${S.haulGot > 0 ? `, and ${S.haulGot} on you` : ""}.`,
        );
      else add("Go back to the hauler", "He's awake. Talk to him.");
    } else if (!S.comfort)
      add("The old man in the rocking chair", wait("man", "sit", "There's an empty chair next to his."));
    else if (!S.home) add("Bring it home", "Tell the pup about the chair.");
    else if (!goalsOn() && !S.wildWolf) {
      const bed = `It takes ${CFG.furs} furs. Press C, and pick a spot in the pile. You have ${have("fur")}.`;
      if (!S.bedKnown)
        add("The old wolf can't get comfortable", "He keeps turning around in circles. Talk to him.");
      else if (!S.beds.length) !building("bed") && add("A bed for the old wolf", bed);
      else if (S.beds.length < 2 && wolves().length > 1)
        !S.jealous
          ? add(`${wolves()[1].name} keeps looking at the bed`, "Talk to it.")
          : !building("bed") && add(`${wolves()[1].name} isn't jealous`, `Build it a bed of its own. ${bed}`);
      else if (!S.dinnerKnown) add("They keep looking at the meat", "Talk to the middle wolf about it.");
      else if (!S.dinnerDay)
        add(
          "Call everybody for dinner",
          S.howled ? "You already howled tonight. Try again tomorrow." : "Howl after sunset.",
        );
      else if (S.day <= S.dinnerDay) add("Get some sleep", "See how everybody feels in the morning.");
      else add("Check on the wolves", "Talk to the old wolf, and see how everybody slept.");
    } else if (!goalsOn() && !S.cozyTown)
      add(
        "Take it across the river",
        "The wolves are comfortable. Talk to the cook during the day, and ask if you can do the same for the village.",
      );
    else if (!goalsOn() && !furnished("hunter", "furbed"))
      !building("furbed") &&
        add(
          "The hunter sleeps on the floor",
          S.roomKnown
            ? `Press C inside his house, and make him a fur pile. His house is at the bottom right of the village. You have ${needs("furbed")}.`
            : "Go into his house. It's the one at the bottom right of the village.",
        );
    else if (!goalsOn() && !furnished("cook", "fire") && !S.coldCook && !building("fire"))
      add("The cook saw the hunter's bed", "Now he has something to say about his own house. Talk to him.");
    else if (!goalsOn() && !furnished("cook", "fire"))
      !building("fire") &&
        add(
          "The cook's house is cold",
          `Press C inside his house, and build him a fire, just like yours. It's the one at the top right of the village. You have ${needs("fire")}.`,
        );
    else if (!S.fill)
      add("The old man again", wait("man", "fillIt", `He's looking at the ${barn()} and sighing.`));
    else if (fullAsk()) add(`The ${barn()} is full enough`, "Talk to the old man.");
    else if (!S.full)
      add(
        `Fill the ${barn()}`,
        `${S.put} of ${CFG.storeGoal} meat put in, raw or cooked. The hunter's counts too, and it's okay if the village eats some of it.${room("village", "meat") ? "" : " It's full right now, so nothing else fits."}`,
      );
    if (S.home && !goalsOn() && S.full && cozyDone()) {
      if (S.wildTown)
        add(
          "Somebody you forgot",
          "Everybody else is comfortable now. The old wolf is waiting for you at his end of the bridge. Talk to him.",
        );
      else if (!S.cozyDay || S.day <= S.cozyDay)
        add("Get some sleep", "See how the village feels in the morning.");
      else add("Check on the village", "Talk to the hunter during the day, and see how he slept.");
    }
    if (S.crowded && !stocks("village").length && !building("stock"))
      add(
        `The ${barn()} is getting crowded`,
        `There are ${S.houseHas[S.crowded] || 0} ${MANY[S.crowded]} in there, taking the meat's room. Build the village ${S.shed ? "a stockpile like the pack's" : "another one"}.`,
      );
    else if (S.crowded && stocks("village").length && !S.meatOnly)
      add(`Save the ${barn()} for meat`, "Open the first one, and turn off everything except the meat.");
    if (S.bag && S.taught) {
      const without = [h, person("hauler")].filter((o) => !o.bag).map((o) => low(o.name));
      if (without.length)
        side(
          without.length > 1 ? "They only have their hands" : `A bag for ${without[0]}`,
          pocket("bags")
            ? `Walk up to ${without.join(" or ")}, wherever he is. He'll stop for you.`
            : `Make a bag for ${without.join(" and ")}. You have ${have("fur")} furs, and a bag takes ${CFG.furs}.`,
        );
    }
    if (S.bag && !S.spots.length && !building("spot"))
      side(
        "Make a crafting spot",
        "Bags and fur clothes get made at one now, instead of wherever you're standing. Press C, and pick a spot. It doesn't cost anything.",
      );
    if (fishAsk())
      side(
        manKnows() ? "The old man has a stick" : "Somebody fell in the river",
        manKnows()
          ? "He's sitting in his chair with it, and he keeps looking at your bone. Talk to him."
          : "Look for whoever is dripping, and talk to them.",
      );
    if (S.fishKnown && !S.pole)
      side("Make a fishing pole", `Use a crafting spot. You have ${needs("pole")}.${moreBones("pole")}`);
    if (S.pole && !Object.keys(S.fishLog).length)
      side(
        "Catch a fish",
        "Walk up to the river and press Space. When the bobber goes under, press it again.",
      );
    if (Object.keys(S.fishLog).length && S.payKnown) {
      const angler = hands().sort((a, b) => b.fish - a.fish)[0];
      if (angler?.fish >= 1 && !S.docks.length && !building("dock"))
        side(
          "A place to fish",
          `Build a fishing spot next to the river, and put ${angler.human ? low1(angler) : low(angler.name)} to work there. You have ${needs("dock")}.`,
        );
    }
    if (S.boneKnown && !S.whistle)
      side("Make a whistle", `Use a crafting spot. You have ${needs("whistle")}.${moreBones("whistle")}`);
    if (S.fire && S.firstTrust && students().length)
      side("Teach the wolves about fire", "Use your fire, and show the rest of them it's safe.");
    if (later) pup();
    // Growing the village
    if (S.full && goalsOn() && !trader) add("Word gets around", "Somebody might show up by morning.");
    if (trader) {
      const waiting = S.people
          .filter((q) => q.tent !== null && (q !== farmer || S.farm?.scene !== "new"))
          .slice(freeHuts().length), // the empty ones only have to be given to somebody
        who =
          waiting.length > 1 ? `${waiting.length} people are` : waiting.length ? `${waiting[0].name} is` : "";
      const full1 = shedAsk() && fromTown("man");
      if (full1)
        add(
          `${full1.name} can't fit anything else in`,
          `${He(full1)}'s looking at the stockpile. Talk to ${him(full1)}.`,
        );
      if (S.traderMet && !(S.woodQ === 7 && !S.manUp) && freeHuts().length && inTents().length)
        add(
          "Pick who gets the hut",
          `There's an empty hut in the village, and ${names(inTents(), true)} ${inTents().length > 1 ? "are" : "is"} in a tent. Go to its door and decide.`,
        );
      if (!S.traderMet) add("The man in purple", "He's waiting next to his tent in the village.");
      else if (S.woodQ > 0 && S.woodQ < 7) {
        const dark = sky() !== "light",
          [title, text] = [
            null,
            [
              "Follow the old man",
              dark
                ? "He's back in his chair for the night. He'll get up again in the morning, and he wants you to see something."
                : "He got up. He's walking over to the trees by his house, and he wants you to see this.",
            ],
            ["Chop down a tree", "Stand next to one and press E. The old man is watching."],
            [
              "Build the old man's workbench",
              `He marked a spot next to his house. Bring it your log, and put it together. You have ${needs("bench")}.`,
            ],
            [
              "Bring the old man logs",
              `Chop down trees, and take the logs to his workbench. He turns them into boards. He's done ${S.sawn} of ${CFG.woodLogs}.${dark ? " He'll start again in the morning." : ""}`,
            ],
            ["Your turn to saw", "Bring a log to the old man's workbench, and saw it yourself."],
            [
              "Build the first hut together",
              building("hut")
                ? `You picked a spot. Bring it what it needs, and he'll build it with you${dark ? " in the morning" : ""}.`
                : `Press C to pick a spot in the village, and the old man will come and help. You have ${needs("hut")}.`,
            ],
          ][S.woodQ];
        if (woodAsk())
          add(
            ...[
              ["Timber", "The old man is holding out his axe. Talk to him."],
              ["Show the old man your log", "You chopped down a tree. Talk to him."],
              ["The workbench is done", "The old man can't stop touching it. Talk to him."],
              ["That's enough boards", "The old man is looking at your hands. Talk to him."],
              ["Show the old man your board", "You sawed it yourself. Talk to him."],
            ][S.woodQ - 1],
          );
        else add(title, text);
      } else if (S.woodQ === 7 && !S.manUp)
        add(
          ...(handed()
            ? [
                S.hutSeen ? "Show the old man" : "Look at it together",
                `${sky() !== "light" ? "He's back in his chair, and he's still up" : newHut() ? "He's waiting next to the new hut" : "He's waiting by his workbench"}. He wants to ${newHut() ? "see who got it" : "talk about it"}.`,
              ]
            : S.hutSeen
              ? [
                  "Pick who gets the hut",
                  `The old man wants to know who it's for, and ${names(inTents(), true)} ${inTents().length > 1 ? "are" : "is"} in a tent. Go to its door and pick somebody. You could keep it, too.`,
                ]
              : [
                  "Look at it together",
                  sky() !== "light"
                    ? "The old man is back in his chair. Talk to him, even if it's late."
                    : "The old man is waiting for you next to the new hut. Talk to him.",
                ]),
        );
      else if (!S.axe)
        add(
          "They need huts",
          got(["makeHut"]) || !asked("man") ? "The old man knows something about that." : tomorrow,
        );
      else if (!S.benches.length && !building("bench"))
        add(
          "Make a workbench",
          `Chop down a tree. Then press C to pick a spot, on either side of the river. You have ${needs("bench")}.`,
        );
      else if (who && !building("hut") && !building("bench"))
        add(
          "Build a hut",
          `${who} sleeping in a tent. Chop trees, turn the logs into boards at your workbench, and press C to pick a spot in the village. You have ${needs("hut")}.`,
        );
      if (S.axe && hutOf(trader) && !S.coin) add("The trader has something for you", "He's at his new hut.");
      if (S.coin && !S.shopAsk)
        add(
          "The trader wants something else",
          got(["wantShop"]) || !asked("trader") ? "He's drawing in the dirt." : tomorrow,
        );
      if (S.shopAsk && !S.stall && !building("stall"))
        add("Build the trader a shop", `Press C to pick a spot in the village. You have ${needs("stall")}.`);
      if (S.stall && !S.sold)
        add(
          "Open for business",
          "Wake up the trader and sell him something. He's only there during the day.",
        );
      if (S.stall && !farmer) {
        const b = brave();
        add(
          "Word from the city",
          `The trader knows a farmer, but she won't live next to people who are scared of wolves. Somebody over here has to be ${CFG.farmWild} wild. ${b.name} is ${Math.round(b.wild)}. Days in the forest and howling at night help.`,
        );
      }
    }
    // The farm
    if (farmer && S.farm.scene)
      add(
        S.farm.scene === "new" ? "Another new tent" : "Something ate the carrots",
        S.farm.scene === "new"
          ? "Somebody is standing next to the carrots. Talk to her during the day."
          : "Talk to the farmer during the day.",
      );
    else if (farmer) {
      if (!S.farming)
        add(
          "The farmer",
          got(["plantIt"]) || !asked("farmer") ? "She's in the village, next to the carrots." : tomorrow,
        );
      if (S.farm.seen && !S.guardKnown)
        add(
          "Tell the wolves about the deer",
          "Everybody in the village sleeps at night. Go home, and talk to the middle wolf.",
        );
      if (S.guardKnown && !S.collarAsk && !farmerCalm())
        add("Tell the farmer", "You found somebody to guard her carrots. She should hear about it first.");
      else if (S.guardKnown && !S.posts.length)
        add(
          "Build a guard post",
          building("post")
            ? "You picked a spot. Bring it what it needs, and put it together."
            : `Press C, and pick a spot in the village close to the farmer's field. It protects everything inside the circle. You have ${needs("post")}.`,
        );
      else if (S.guardKnown && !wolves().some((w) => w.job === "guard" && mayGuard(w))) {
        const able = wolves().filter((w) => likesFire(w) && mayGuard(w)),
          best = able.sort((a, b) => b.guard - a.guard)[0];
        add(
          "Guard the carrots",
          best
            ? best.guard >= 1
              ? `Have ${low(best.name)} follow you to the guard post, and put it to work there.`
              : `Have ${farmerCalm() ? "a wolf who isn't scared of fire" : low(best.name)} follow you, and guard together from dark until morning. Stay close to the guard post.${best.guard ? ` It's at ${fmt(best.guard)} of 1.` : ""}`
            : !wolves().some(likesFire)
              ? "It has to be a wolf who isn't scared of fire. Teach one first."
              : have("collar")
                ? "Put the collar on a wolf who isn't scared of fire."
                : !S.stall
                  ? "The wolf needs a sparkly collar. The trader can sell you one once he has a shop."
                  : `The wolf needs a sparkly collar. The trader sells them for ${CFG.buy.collar} copper. You have ${S.copper}.`,
        );
      }
      // Until there's a wolf who can learn it
      if (
        S.farm.seen &&
        !hands().some((b) => b.job === "guard") &&
        !(S.guardKnown && wolves().some((w) => likesFire(w) && mayGuard(w)))
      )
        side(
          "Keep the deer away",
          "Four deer cross the bridge after dark, all night long. They won't come near you. Anybody from the village who follows you while you're at a guard post learns to guard too, but people get tired.",
        );
    }
    // Once the story is caught up, growing both sides is what's left
    const nights = (n) => `That's ${n} of ${CFG.goodRow} good nights in a row.`;
    if (morePeople())
      (story.length ? side : add)(
        "Make the village comfortable",
        `${goodAt(villageBest())} or more is a good night, and ${CFG.goodRow} in a row bring somebody new. It was ${villageTotal()}. ${nights(S.good.village)}` +
          (tentRoom()
            ? ""
            : ` But all ${CFG.tents} tents are taken, so nobody new comes until you give somebody a hut.`),
      );
    if (moreWolves())
      (story.length ? side : add)(
        "Make the forest comfortable",
        `${goodAt(forestBest())} or more is a good night, and ${CFG.goodRow} in a row bring somebody new. It was ${forestTotal()}. ${nights(S.good.forest)}`,
      );
    // ----- Whenever you feel like it -----
    const helpers = workers();
    const jobs = wolfJobs();
    if (jobs.some(([known]) => !known))
      side(
        "A wolf for every job",
        `Have a wolf follow you while you do one of these, and it learns how. Then take it to the place where you do that, and put it to work. Most jobs cost ${CFG.pay} raw meat a day.`,
        jobs,
      );
    if (S.taught && !helpers.some((o) => (o.id !== "cook" && o.cook >= 1) || o.scav >= 1))
      side("People learn by watching too", "Cook or pick things up while the hunter is following you.");
    if (S.fire && !nearFire() && !S.den)
      side("Your fire is too far away", "It can't reach the pile. Put it out and build one closer.");
    if (S.bag && h.bag && person("hauler").bag && !wolves().some((w) => w.bag))
      side(
        "A little bag for a wolf",
        "Make another one. Then click on a wolf next to you, and on its empty Bag slot.",
      );
    if (!S.denKnown && !deaf() && S.huts.some((q) => !q.who && inForest(q)))
      side("Try out your hut", "Sleep in your hut in the forest for a night, and see what it's like.");
    if (S.denKnown && !S.den && !building("den"))
      side(
        "A home for everybody",
        `Press C and start the den. It goes where the pile is. You have ${needs("den")}.`,
      );
    if (S.den && S.den.floors.every((o) => !o.fire || !o.bunk) && !building("bunk"))
      side(
        "Make yourself at home",
        "Go into the den and press C. There's a spot on every floor for a fire, and one for your own bed.",
      );
    if (S.floorKnown && denFull() && !building("floor"))
      side(
        "Somebody's sleeping outside",
        `Go into the den, press C, and dig another floor. You have ${needs("floor")}.`,
      );
    if (goalsOn() && wantsBed())
      side("The old wolf can't get comfortable", "He keeps turning around in circles. Talk to him.");
    if (goalsOn() && S.bedKnown && !S.beds.length && !building("bed"))
      side(
        "A bed for the old wolf",
        `${S.den ? "Go into the den, press C," : "Press C,"} and pick a spot${S.den ? "" : " in the pile"}. You have ${needs("bed")}. The oldest wolf always gets the first one.`,
      );
    if (S.furKnown && S.payKnown && wolves().some((w) => !w.furs && !w.dog))
      side(
        "Teach the wolves about furs",
        `Have one follow you while you harvest something. After that, wolves who hunt together show each other. ${wolves().filter((w) => w.furs).length} of ${wolves().length} know.`,
      );
    if (S.toolsKnown && !hands().some((b) => b.tool))
      side(
        "A tool for somebody",
        Object.keys(TOOLS).some(pocket)
          ? "Click on somebody in the village who's next to you, and then on their empty Tool slot."
          : `Make one at a crafting spot, and give it to whoever does that job. You have ${needs("flintaxe")}.`,
      );
    if (S.packKnown && S.toolsKnown && !wolves().some((w) => w.bag === "toolbag"))
      side("A tool for a wolf", `Make a tool backpack at a loom. You have ${needs("toolbag")}.`);
    if (S.boneKnown && S.payKnown && wolves().some((w) => !w.boned && !w.dog))
      side(
        "Teach the wolves about bones",
        `Have one follow you while you harvest something. After that, wolves who hunt together show each other. ${wolves().filter((w) => w.boned).length} of ${wolves().length} know.`,
      );
    if (goalsOn() && S.townHowl && !S.dinnerKnown && !deaf())
      side("Everybody's looking at the meat", "Talk to the middle wolf about it.");
    if (S.bellKnown && !S.bells.length && !building("bell"))
      side("Make a dinner bell", `Press C, and pick a spot. You have ${needs("bell")}.`);
    if (goalsOn() && S.bells.length && S.furKnown && !S.peltKnown)
      side(
        "Show somebody a fur",
        pocket("fur")
          ? "Somebody in the village wants to touch it. Talk to them during the day."
          : "Carry one into the village during the day.",
      );
    if (S.peltKnown && !S.people.some((p) => p.pelt))
      side(
        "Dress somebody up",
        pocket("pelt")
          ? "Click on somebody in the village who's next to you, then on their empty Clothes slot."
          : `Make fur clothes at a crafting spot, for somebody in the village. You have ${needs("pelt")}.`,
      );
    if (goalsOn() && !S.roomKnown)
      side("Look inside a hut", "Walk up to the door of any hut or house, and press Space.");
    if (
      goalsOn() &&
      S.roomKnown &&
      knowsWood() &&
      trader &&
      hutOf(trader) &&
      !S.huts.some((q) => q.mine && inVillage(q)) &&
      !S.sites.some((q) => q.at?.h && q.at.s === "bed")
    )
      side(
        "A place of your own",
        `${freeHuts().length ? "There's an empty hut in the village. Go" : "Build a hut in the village, then go"} to its door, and pick yourself. You can go inside and put a bed in it.`,
      );
    if (goalsOn() && S.sold && !S.coinPay && workers().some((p) => extra(p)))
      side(
        "Pay somebody in copper",
        `Extra jobs cost ${CFG.pay} cooked meat a day. Talk to somebody who's doing one in the village, with at least ${CFG.wage} copper. You have ${S.copper}.`,
      );
    if (S.sold && !S.bought)
      side("Something for the forest", "See if the trader has anything the wolves would like.");
    if (have("lantern") && !building("lamp")) side("Hang the lantern", "Press C, close to the pile.");
    if (S.cozyTown && !S.chatted && !feral())
      side(
        "Everybody has something to say",
        `Talk to people in the village, and ask about what you don't understand. Once you understand 2 out of 3 words, you can answer. If your answer fits, it's +${CFG.villageComfort.talk} comfort for them tonight.`,
      );
    if (howlAsk())
      side(
        "Somebody wants to howl",
        `${manKnows() ? "The old man" : "The cook"} heard you last time. Talk to him.`,
      );
    else if (goalsOn() && !S.townHowl)
      side("It's quiet over there", "After sunset, go to the village and howl.");
    // Somebody is changing
    const calmer = S.payKnown && wolves().find((w) => w.wild <= CFG.almost.wolf && !ripe(w) && !kinOf(w)),
      waits = S.payKnown && wolves().find(ripe),
      wilder =
        S.taught &&
        workers().find((p) => mayGoWild(p) && p.wild >= CFG.almost.person && !ripe(p) && !kinOf(p));
    if (calmer && favorite(calmer))
      side(
        `${calmer.name} is turning into a dog`,
        `It's ${Math.round(calmer.wild)} wild. At 0, it moves in with its favorite person, ${low1(favorite(calmer))}, and forgets how to hunt and track, but gets a lot better at hauling and guarding. ${calmer.collar && calmer.vest ? "Take off its collar and its clothes" : calmer.vest ? "Take off its clothes" : calmer.collar ? "Take off its collar" : calmer.fang ? "Keep growling at it" : S.whistle ? "Make it a bone collar, or growl at it instead of petting it" : "Growl at it instead of petting it"} if you want it to stay a wolf.`,
      );
    if (waits && favorite(waits) && !housed(favorite(waits)))
      side(
        `${waits.name} wants to move in`,
        `Its favorite person is ${low1(favorite(waits))}, who doesn't have a home yet. Give ${him(favorite(waits))} a hut.`,
      );
    if (wilder && favorite(wilder))
      side(
        `${wilder.name} is turning into a wildling`,
        `${He(wilder)}'s ${Math.round(wilder.wild)} wild. At 100, ${wilder.she ? "she" : "he"} becomes a wildling, and forgets how to cook, farm and craft, but gets a lot better at hunting, tracking and scavenging. Talk to ${him(wilder)} once a day if you want ${him(wilder)} to come home.`,
      );
    if (S.axe && !S.woodQ && !S.manUp)
      side("The old man is looking at your hands", "He's in his chair. Go and talk to him during the day.");
    if (
      S.manUp &&
      person("man").job === "craft" &&
      mySide(person("man")) === "village" &&
      !S.benches.some(inVillage)
    )
      side(
        "A bench for the old man",
        "He wants to work, but he needs a station. Build a workbench or a crafting spot in the village.",
      );
    if (tradeAsk())
      side("The trader is counting", "He's going through the dish, one coin at a time. Talk to him.");
    else if (S.running)
      side(
        "Run the shop",
        `Talk to the trader during the day, and open the shop. Serve people in order, before they give up. You're at ${fmt(boy().trade)} of 1 trading.`,
      );
    else if (S.sold && goalsOn() && S.mailKnown && !S.tradeKnown && S.runAsk !== S.day)
      side(
        "The trader has an idea",
        "Wake him up at his shop during the day. He keeps looking at you, and then at his hat.",
      );
    if (S.tradeKnown && !S.stand && !building("stand"))
      side(
        "A trading hut in the forest",
        `Press C to pick a spot in the forest, close to the bridge. You have ${needs("stand")}.`,
      );
    const trader1 = person("trader");
    if (S.tradeKnown && S.bag && S.mails.length && trader1 && !trader1.bag)
      side(
        "A bag for the trader",
        "He can only sell what fits in his pockets. Make another bag, and give it to him.",
      );
    if (S.tradeKnown && trader1 && trader1.job === "rest" && !(trader1.track >= 1 && trader1.kill >= 1))
      side(
        "The trader wants to see the forest",
        "Somebody else is at his shop, so he has all day. Have him follow you, and track and hunt together until he can do it himself.",
      );
    for (const id of SIDES)
      if (S.tradeKnown && shopOf(id) && !clerkAt(id))
        side(
          id === "village" ? "Nobody is at the trader's shop" : "Somebody for the forest's trading hut",
          hands().some((b) => b.trade >= 1 && mayTrade(b) && b.job !== "trade")
            ? "Go to the counter and pick who runs it."
            : `Have somebody who's between ${CFG.deaf} and ${CFG.feral} wild follow you, and work there together. ${S.payCoin ? "" : "Pay people in copper first, or they can't buy anything. "}You can only teach them when there's something to sell and somebody to buy it.`,
        );
    if (shedKnown() && !S.shedDone && !S.stores.some((q) => q.shed) && !building("shed"))
      (S.shedIdea ? add : side)(
        "Build a storehouse",
        `It has ${CFG.shed} slots, and a stockpile only has ${CFG.house}. Press C to pick a spot on either side of the river, or open a stockpile and turn it into one. You have ${needs("shed")}.`,
      );
    // Whoever has something for him that none of these mention
    for (const side1 of SIDES) {
      const some1 = [...allTales().values()].filter((q) => q.hint && sideOf(q.b) === side1).map((q) => q.b);
      if (some1.length)
        side(
          `Somebody in the ${side1} has something for you`,
          `${names(some1)} ${some1.length > 1 ? "have bubbles over their heads. Talk to them" : `has a bubble over ${some1[0].human || some1[0].id === "pup" ? his(some1[0]) : "its"} head. Talk to ${some1[0].human || some1[0].id === "pup" ? him(some1[0]) : "it"}`}.`,
        );
    }
    const cold = S.people.find(outdoors);
    if (cold && (freeHuts("forest").length || !building("hut")))
      side(
        `A hut in the forest for ${low1(cold)}`,
        `${cold.name} lives in the forest now, and sleeps in the grass. ${freeHuts("forest").length ? "There's an empty hut over there. Go to its door and pick who lives in it" : S.huts.some(inForest) ? "Build another hut over there, or give up your own" : "Build a hut over there"}. A home is +${CFG.villageComfort.home} comfort every night.`,
      );
    const shy =
      S.wildTown &&
      workers().find(
        (p) => ["hunt", "scav"].includes(p.job) && p.track >= 1 && p.wild < CFG.deaf + 5 && !p.with,
      );
    if (shy && shy.job === "hunt")
      side(
        `${shy.name} is ${shy.wild < CFG.deaf ? "too" : "getting too"} tame to hunt`,
        `${He(shy)}'s ${Math.round(shy.wild)} wild, and people under ${CFG.deaf} stay out of the forest. Take ${him(shy)} with you for a day, howl for dinner instead of ringing the bell, or put fur clothes on ${him(shy)}.`,
      );
    // More room
    const crowdE = goalsOn() && !morePeople() && S.full && !!trader,
      crowdW = goalsOn() && !moreWolves();
    if (S.signs.e && (!owned("e") || crowdE))
      side(
        crowdE ? "The village is full" : "Room to grow",
        `There's a sign at the edge of the village, on the far right side of the map. New land costs ${money(landPrice("e"))}. You have ${money(S.copper)}.`,
      );
    if (S.signs.w && (!owned("w") || crowdW))
      side(
        crowdW ? "The forest is full" : "A sign in the forest",
        `There's one here too, on the far left side of the map. It has ${S.signMeat} of ${landPrice("w")} raw meat.`,
      );
    if (S.farming && !S.patches.length && !building("patch"))
      side(
        "Make your own plot",
        `Press C, and find a spot in the village or the forest. You have ${needs("patch")}. The trader sells carrot seeds for ${CFG.buy.seeds} copper.`,
      );
    const dry = S.farming && dryPlots()[0];
    if (dry)
      side(
        "Buy more seeds",
        `There are no ${CROPS[dry[1]].bag} in the ${dry[0]}'s storage, so ${dry[2] > 1 ? `${dry[2]} spots are` : "1 spot is"} empty. ${CROPS[dry[1]].from}`,
      );
    if (S.mailKnown && !S.mails.length && !building("mailbox"))
      side("Write to the city", `Press C to build a mailbox. You have ${needs("mailbox")}.`);
    if (S.shift?.day === S.day + 1)
      side(
        "Work tomorrow",
        `Be on the bridge at the top of the village within ${CFG.city.late} seconds of waking up. ${me.wild > CFG.city.wild ? `You have to be ${CFG.city.wild} wild or less, and you're ${Math.round(me.wild)}.` : "It takes all day, until dusk."}`,
      );
    else if (S.mailSeen && !S.shifts && !S.shift)
      side("Get a job in the city", "There's one in the mailbox. They only take you if you show up early.");
    // From a seed to somebody's back
    if (S.clothKnown) {
      const grows = [S.farm, ...S.patches].some(
          (q) => q && (seedOf(q) === "cseeds" || q.plots.some((n, i) => n && grown(q, i) === "cotton")),
        ),
        cotton = have("cotton"),
        cloth = have("cloth");
      if (!grows && !have("cseeds") && !S.coming.cseeds)
        side(
          "Grow some cotton",
          S.mails.length
            ? `The trader sells cotton seeds for ${CFG.buy.cseeds} copper. They come in the mail every morning.`
            : "The trader can get cotton seeds from the city, once there's a mailbox.",
        );
      else if (!grows && have("cseeds"))
        side(
          "Plant the cotton",
          S.farming
            ? "Walk up to a plot, press Space, and switch it to cotton. Press C if you need another plot."
            : "You need a farmer to show you how to plant things first.",
        );
      const { level } = CFG.city,
        skill = boy().craft,
        dressed = S.people.some((p) => p.shirt);
      if (!S.looms.length && !building("loom"))
        side(
          "Build a loom",
          `Cloth and clothes get made at one. Press C to pick a spot, on either side of the river. You have ${needs("loom")}.`,
        );
      else if (skill < level.shirt && (cotton || cloth))
        side(
          "Weave at home",
          `Make cloth at your loom. You're at ${fmt(skill)} crafting, and at ${level.shirt} you can make human clothes. You have ${cotton} cotton.`,
        );
      else if (skill >= level.shirt && !dressed && !have("shirt"))
        side(
          "Make human clothes",
          `Turn cotton into cloth, and cloth into clothes. You have ${cotton} cotton, and cloth ${Math.min(cloth, RECIPES.shirt.needs.cloth)} of ${RECIPES.shirt.needs.cloth}.`,
        );
      else if (skill >= level.shirt && !dressed && !S.vestKnown)
        side(
          "Dress somebody for the city",
          "Click on somebody in the village who's next to you, then on their empty Clothes slot.",
        );
      if (!S.vestKnown && skill >= level.vest)
        side(
          "Show the wolves a shirt",
          have("shirt")
            ? "Carry human clothes home, and talk to the pup."
            : "Make human clothes, and carry them home to the pup.",
        );
      if (S.vestKnown && !wolves().some((w) => w.vest))
        side(
          "Dress a wolf up",
          pocket("vest")
            ? "Click on a wolf who's next to you, then on its empty Clothes slot."
            : `Make little wolf clothes at a loom. You have ${needs("vest")}.`,
        );
    }
    if (S.mailSeen && !S.ordered && !flooded() && [...haulers("village"), ...haulers("forest")].length)
      side(
        "Set up a standing order",
        `Open the mailbox and turn one on. Whoever hauls will bring things like cooked meat or furs to the city every day, without you.`,
      );
    if (S.mails.length && !S.mailSeen && !flooded())
      side("Check the mailbox", "See what the city wants to buy.");
    if (goalsOn() && !S.worn && ["pelt", "shirt", "necklace", "beads", "collar"].some(pocket))
      side(
        "Try something on",
        "You can wear clothes too, and something around your neck. Click on one you're carrying and pick Wear, or use the You page of the menu. What you have on changes your wildness every night.",
      );
    if (S.whistle && !S.tooth)
      side(
        "Something for your neck",
        `You could make a necklace at a crafting spot. You have ${needs("necklace")}.`,
      );
    // Somebody could learn from somebody else, and nobody has done that yet
    const lesson =
      !S.passed &&
      ["cook", "craft", "farm", "scav", "haul", "fish"]
        .flatMap(sitesFor)
        .find((w) =>
          Object.entries(w.jobs).some(
            ([job, n]) =>
              n > 1 &&
              crewOf(w.id, job).length === 1 &&
              hands().some((b) => !b.work && !able(b, job) && !unfit(b, w, job)),
          ),
        );
    if (lesson && S.payKnown)
      side(
        "Let them teach each other",
        `Once a wolf or a person can do something, they can teach the rest of their side. Have somebody who can't do it yet follow you to ${workName(lesson)}, and put them to work there. They learn twice as fast as somebody working alone, and it's free until they know how.`,
      );
    const hungry = S.guardKnown && gardens().filter((q) => !S.posts.some((o) => covers(o, q))).length;
    if (hungry)
      side(
        "Protect your plots",
        `${hungry > 1 ? `${hungry} of your plots aren't` : "Your plot isn't"} close to a guard post, so the deer will find ${hungry > 1 ? "them" : "it"}. One post can cover a few plots if they're close together.`,
      );
    if (!story.length && !also.length) add("You did it all", "That's everything built so far.");
    return done();
  }

  // Everything the React side needs to draw. It only hears about it when something changed.
  let lastUi = "";
  const IN_HUT = "Inside a hut",
    IN_DEN = "Inside the den",
    // Things that fit where he is come first
    shelfOf = (id) =>
      id === "fire" && hutIn
        ? IN_HUT
        : (id === "fire" && down) || (id === "bed" && S.den)
          ? IN_DEN
          : SHELF[id] || "Work",
    shelfRank = (id) => {
      const name = shelfOf(id);
      if (name === (hutIn ? IN_HUT : down ? IN_DEN : "")) return 0;
      return name === IN_HUT ? 3 : name === IN_DEN ? 2 : 1;
    };
  const SHELF = Object.fromEntries(
    Object.entries({
      "Homes and beds": "den bed hut chair fire lamp".split(" "),
      [IN_HUT]: "furbed woodbed tree table sculpture".split(" "),
      [IN_DEN]: ["floor", "bunk"],
      Growing: ["patch", "post"],
      Work: ["spot", "loom", "ground", "dock", "stand", "bench", "stock", "shed", "stall", "mailbox", "bell"],
      Tools: ["whistle", "pole", ...Object.keys(TOOLS)],
      "Clothes and bags": "bag necklace fang beads pelt cloth shirt vest clothbag toolbag".split(" "),
    }).flatMap(([name, ids]) => ids.map((id) => [id, name])),
  );
  const materials = () =>
    Object.entries({
      ...(S.furKnown ? { fur: "Furs" } : {}),
      ...NAMES,
      ...(S.axe ? WOOD : {}),
      ...(S.farming ? { seeds: "Carrot seeds" } : {}),
      ...(S.boneKnown ? { bones: "Bones" } : {}),
      ...(S.clothKnown ? { cotton: "Cotton", cloth: "Cloth" } : {}),
    }).map(([id, name]) => ({ id, name, n: have(id) }));
  const recipeRow = (id) => ({
    id,
    name: RECIPES[id].name,
    about:
      id === "board"
        ? `One log makes ${boards(boy())}.`
        : id === "fire" && hutIn
          ? inRoom("fire")
          : id === "bed" && S.den
            ? wildAbout(id).replace("in the pile", "in the den")
            : wildAbout(id),
    needs: Object.entries(RECIPES[id].needs).map(([m, n]) => ({
      id: m,
      name: THINGS[m],
      have: have(m) + (RECIPES[id].gives ? atIt(m) : 0),
      need: n,
    })),
    verb: { cooked: "Cook", board: "Saw" }[id] || "Make",
    // He usually wants to cook or saw everything he brought
    start: ["cooked", "board"].includes(id) ? Math.max(1, pocket(Object.keys(RECIPES[id].needs)[0])) : 1,
    cannot: cannot(id),
    group: shelfOf(id),
    gives: !!RECIPES[id].gives,
    // The first bag is a lesson, so there's only one of those
    most: RECIPES[id].gives && !cannot(id) ? (firstOne(id) ? 1 : canMake(id)) : 0,
    time: RECIPES[id].gives ? timeFor(id) : 0,
  });
  const craftMenu = () => ({
    kind: "craft",
    title: "Building",
    hotkey: "C",
    note: S.furKnown
      ? "Things you can carry get made at a station, like a crafting spot. Walk up to one and press Space."
      : "",
    have: materials(),
    sites: S.sites.map((q) => ({
      id: q.id,
      name: RECIPES[q.k].name,
      up: q.up ? q.name : "",
      where: q.at?.h
        ? "in a hut"
        : q.at || q.k === "floor"
          ? "in the den"
          : inForest(q)
            ? "in the forest"
            : "in the village",
      needs: list(lacking(q)),
    })),
    place: hutIn ? "hut" : down ? "den" : "world",
    built: builtRows(),
    sum: hutSum(),
    builtNote: hutIn ? "in this hut" : down ? "on this floor" : `in the ${here()}`,
    recipes: known()
      .filter((k) => !RECIPES[k].gives)
      .sort((p, q) => shelfRank(p) - shelfRank(q))
      .map(recipeRow),
  });
  // Everything he can make at the one he walked up to, by himself or by asking whoever works there. It's the same for every
  // kind of station.
  const stationMenu = () => {
    const kind = stationKind(station),
      fire = kind === "fire",
      id = crewId(),
      crew = id ? crewOf(id).length : 0,
      here1 = known().filter((k) => MADE_AT[k] === kind),
      // Who he can ask, if there's anybody yet
      asks = !id
        ? false
        : fire
          ? crew > 0 && (station !== S.hearth || S.taught)
          : kind === "bench"
            ? S.payKnown && (crew > 0 || wantOf(station) >= 0)
            : S.bag && (crew > 0 || here1.some((k) => orderOf(station, k))),
      // What it takes, and boards or cooked meat
      uses = new Set([
        ...here1.flatMap((k) => Object.keys(RECIPES[k].needs)),
        ...(here1.length === 1 ? Object.keys(RECIPES[here1[0]].gives) : []),
      ]);
    return {
      kind: "station",
      title: fire ? (station === S.hearth ? "The town fire" : "Your fire") : RECIPES[kind].name,
      hotkey: "E",
      have: KINDS.filter((k) => uses.has(k)).map((k) => ({ id: k, name: THINGS[k], n: have(k) })),
      sites: [],
      made: Object.entries(station.out || {}).map(([k, n]) => [k, list({ [k]: n }), n]),
      there: list(station.has || {}),
      trade: tradeMenu(),
      acts: stationActs(station),
      crew: id ? crewMenu(id) : null,
      asking: asks,
      asks: fire ? "the cook" : "a crafter",
      note: !id
        ? fire && S.haulKnown
          ? "Only you use this one. Cooks and haulers use the first one you built in the forest."
          : ""
        : S.payKnown && (kind !== "spot" || S.bag)
          ? `Whoever works here makes what you ask for, a stack at a time. Haulers bring what it takes and put away what's done. If nobody hauls, they do that too, but it's slower.${
              kind === "bench" ? " They also chop down trees." : ""
            }${fire ? "" : " When something you picked a spot for has all its materials, they stop and build that first."}`
          : "",
      recipes: here1.map((k) => ({ ...recipeRow(k), order: firstOne(k) ? null : orderOf(station, k) })),
    };
  };
  const shopMenu = () => ({
    kind: "shop",
    copper: S.copper % CFG.silver,
    silver: Math.floor(S.copper / CFG.silver),
    purse: S.purse,
    // How he could have more to sell
    hint: [
      `He carries what fits in his pockets${person("trader")?.bag ? " and his bag" : ""}.`,
      S.mails.length
        ? "The mailbox fills him up again every morning."
        : S.mailKnown
          ? "With a mailbox, the city could send him more, and something new."
          : "He only finds a few new things every day.",
      !person("trader")?.bag && S.bag ? "A bag would give him a lot more room." : "",
    ]
      .filter(Boolean)
      .join(" "),
    wild: boy().wild,
    sell: Object.entries(CFG.sell)
      .filter(([k]) => pocket(k) > 0)
      .map(([id, price]) => ({
        id,
        name: THINGS[id],
        n: pocket(id),
        price,
        lot: CFG.lot[id] || 1,
        poor: S.purse < price,
        most: Math.min(Math.floor(pocket(id) / (CFG.lot[id] || 1)), Math.floor(S.purse / price)),
      })),
    buy: [
      [
        "seeds",
        "Carrot seeds",
        S.farming
          ? `One bag plants one plot of ${CFG.patch}, once. Workers take them out of storage.`
          : "A bag of tiny things. You have no idea what they're for.",
      ],
      [
        "treat",
        "Dog treat",
        `+${CFG.wolfComfort.treat} comfort and −${CFG.wolfComfort.treat} wildness for one wolf tonight.`,
      ],
      [
        "collar",
        "Sparkly collar",
        `+${CFG.wolfComfort.collar} comfort and −${CFG.wolfComfort.collar} wildness every night for the wolf who wears it. People aren't scared of a wolf who wears one.`,
      ],
      ["lantern", "Lantern", "A fire that nobody is scared of. Hang it near the pile."],
      ...(S.mails.length || S.wares.cseeds
        ? [
            [
              "cseeds",
              "Cotton seeds",
              S.clothKnown
                ? S.farming
                  ? `They grow into the white stuff that thread is made of. One bag plants one plot of ${CFG.patch}, once.`
                  : "They grow into the white stuff that thread is made of. You don't know how to plant anything yet, but a farmer would."
                : "There's something white and fluffy stuck to the bag. You have no idea what it's for.",
            ],
          ]
        : []),
    ].map(([id, name, about]) => ({
      id,
      name,
      about,
      price: CFG.buy[id],
      own: pocket(id),
      left: S.wares[id] || 0,
      can: S.copper >= CFG.buy[id] && fits(id) > 0 && S.wares[id] > 0,
      // Seeds run out, so they come five at a time too
      many: CROPS[id] && S.copper >= CFG.buy[id] * 5 && fits(id) >= 5 && S.wares[id] >= 5 ? 5 : 0,
      full: S.copper >= CFG.buy[id] && !fits(id),
    })),
  });
  const guarding = (b) => `Guarding ${watches(postOf(b)) || "nothing"}`;
  // What a hauler is up to. What it's carrying shows up in its inventory, so this only says where it's going.
  function carrying(b) {
    const l = b.load,
      side = mySide(b),
      place = (id) =>
        id.startsWith("fire|")
          ? "the fire"
          : id.startsWith("site|")
            ? "what you're building"
            : id.startsWith("mail|")
              ? "the mailbox"
              : stationOf({ st: id })
                ? `a ${low(RECIPES[stationKind(stationOf({ st: id }))].name)}`
                : "a station";
    if (l.act === "drop")
      return `Bringing ${low(THINGS[b.drops.find((d) => d.id === l.id)?.k] || "things")} to ${place(l.id)}`;
    if (l.act === "stock") {
      const to = [...new Set(b.drops.map((d) => place(d.id)))];
      return l.sort
        ? "Sorting the storage"
        : `Getting things for ${to.slice(0, 2).join(" and ") || "a station"}`;
    }
    if (l.act === "stow") return `Going to the ${side} storage`;
    if (l.back) return "Clearing off a station";
    return (
      {
        body: "Getting what was caught",
        log: "Getting logs",
      }[l.from] || `Getting ${low(THINGS[l.k])} from ${place(madeAt(l))}`
    );
  }
  // It still has things in its bag, and they don't fit anywhere on its side
  const blocked = (b) =>
    Object.keys(spareIn(b)).length && !b.with && !b.load && !stowable(b).length
      ? `No room in the ${mySide(b)} storage`
      : "";
  // Why somebody who hauls is standing around while there are things on the ground
  function idle(b) {
    const side = mySide(b),
      on = S.bodies.filter((q) => !q.whole && (b.human ? q.man || q.day < S.day : true));
    const stuck = strays(side)[0];
    if (!on.length)
      return stuck
        ? `There's no room to move the ${low(THINGS[stuck.k])}`
        : S.bodies.some((q) => q.whole && (b.human ? q.man : !q.man))
          ? "Waiting for somebody to harvest what was caught"
          : "Nothing to haul right now";
    const fits = on.filter((q) => Object.keys(onIt(q)).some((k) => room(side, k) > 0));
    if (!fits.length)
      return `No room for ${on.some((q) => q.n > 0) ? "meat" : on.some((q) => q.f > 0) ? "furs" : "bones"} in the ${side} storage`;
    if (!b.human && !night() && fits.every((q) => q.man))
      return "Waiting for dark to get what the hunter left";
    if (b.human && fits.every((q) => dist(q, DEN) <= manFar(1) + 15))
      return "What's left is too close to the wolves";
    if (!b.human && fits.every((q) => safe(b, q) !== q)) return "Too scared to get what's left";
    return "Nothing to haul right now";
  }
  // What someone is doing right now
  const day = () => sky() === "light";
  function doing(b) {
    if (called1(b)) return "Heard your whistle";
    if (stranded(b) && !b.with && !(b.job === "follow" && !b.human && !waiting(b)))
      return `Stuck here until the water goes down. Too ${sideOf(b) === "village" ? "wild" : "tame"} to work on this side`;
    if (saving(b))
      return b.id === "man" ? "Waiting for you by his chair" : "Waiting for you outside his house";
    if (b.id === "man" && showsAt(b)) return "Trying to fit one more board into the stockpile";
    if (cutOff(b) && !b.with && day())
      return task(b) === "scav"
        ? "Looking for berries until the water goes down"
        : task(b) === "hunt"
          ? "Hunting until the water goes down"
          : "Waiting for the water to go down";
    if (b.shopping) return "Going shopping";
    if (novice(b) && !b.flee && !tooHungry(b)) return learning(b);
    if (b.job === "trade" && !merchant(b) && !b.with)
      return !shopOf(tradeSide(b))
        ? "No shop to work in"
        : !mayTrade(b)
          ? `Has to be between ${CFG.deaf} and ${CFG.feral} wild to run a shop`
          : !day()
            ? "The shop is closed until morning"
            : tooHungry(b)
              ? "Too hungry to run the shop"
              : extra(b) && !isPaid(b) && !wage(b, "trade")
                ? cantPay(b)
                : seller(tradeSide(b)) === b
                  ? `Running the ${tradeSide(b) === "village" ? "shop" : "trading hut"}. ${soldAt(tradeSide(b))} of ${mostAt(b)} customers today`
                  : "On the way to the shop";
    if (retired(b))
      return seated(b)
        ? "Rocking in his chair"
        : !day()
          ? "Going home"
          : [
              "",
              "Showing you how to chop down a tree",
              "Waiting for you to try it",
              "Waiting for his workbench",
              S.benches.some((q) => inIt(q, "log") && inVillage(q))
                ? "Making boards out of your logs"
                : "Waiting for logs",
              "Watching you saw",
              "Helping you build a hut",
              "Waiting for you",
            ][S.woodQ];
    if (seated(b) && ["rest", "craft"].includes(b.job) && !(day() && b.job === "craft" && workplace(b)))
      return "Rocking in his chair";
    if (merchant(b))
      return !S.stall
        ? "Complaining"
        : sky() !== "light"
          ? "At home"
          : S.awake === S.day
            ? "Working. Sort of"
            : "Asleep at his shop";
    if (blocked(b)) return blocked(b);
    if (b.carry && !b.with && !(b.load && b.job === "haul")) return `Going to the ${mySide(b)} storage`;
    if (b.human) {
      if (b.wait) return "Waiting for you on the bridge";
      if (b.with) return "Following you";
      const job = task(b),
        broke = tooHungry(b)
          ? "Too hungry for extra work. "
          : extra(b) && !isPaid(b) && !wage(b, b.job)
            ? `${cantPay(b)}. `
            : "",
        away = {
          hunt: pal(b) ? `Hunting with ${low(pal(b).name)}` : "Hunting in the forest",
          scav: `Scavenging in the ${inForest(b) ? "forest" : "village"}`,
        }[job],
        mine = mySide(b),
        rest = abedAt(b);
      // Hunting could be the job he gave them, or what they'd do instead of the one they aren't getting paid for
      if (job === "hunt" && !mayRoam(b))
        return broke
          ? `${broke}${He(b)}'s too tame to hunt instead`
          : `Too tame to hunt. ${He(b)} has to be ${CFG.deaf} wild`;
      if (b.id === "hunter" && !S.taught && job === "scav") return day() ? "Picking berries" : "At home";
      if (b.id === "cook" && showing())
        return S.shed ? "Holding the storehouse door open" : "Holding a big leaf";
      if (b.out && b.cut) return "Harvesting";
      if (b.out)
        return broke + (inForest(b) || (away && job === "scav") ? away : `On ${his(b)} way to the forest`);
      const none = day() && !(job === "hunt" ? room(mine, "meat") > 0 : canStore(mine));
      if (away) return broke + (none ? "There's no room for anything" : rest);
      if (b.id === "hauler" && S.haulOff === S.day) return "Taking the day off";
      if (job === "haul") return broke + (day() ? (b.load ? carrying(b) : idle(b)) : rest);
      if (job === "cook") return broke + (day() ? cookNote(b) : rest);
      if (b.job === "guard")
        return (
          broke +
          (day()
            ? "Home until dark"
            : !isPaid(b)
              ? "At home"
              : !awake(b)
                ? "Asleep. The deer have noticed"
                : chases[b.id]
                  ? "Chasing a deer"
                  : guarding(b))
        );
      if (job === "craft") return broke + (sky() === "light" ? craftNote(b) : rest);
      if (job === "farm") return broke + (sky() === "light" ? farmNote(b) : rest);
      if (job === "fish") return broke + (sky() === "light" ? fishNote(b) : rest);
      return b.job === "follow"
        ? `Waiting for you to come and get ${him(b)}`
        : sky() !== "light"
          ? rest
          : outdoors(b)
            ? "Lying in the grass"
            : "At home";
    }
    if (S.nap && napping(b)) return S.nap.up ? "Asleep on the stockpile" : "Asleep on your foot";
    if (b.flee) return "Running home";
    if (b.bite) return b.cut ? "Harvesting" : "Getting some meat";
    if (b.job === "rest") return towny(b) ? "Lying on a doorstep" : "Resting at the pile";
    if (b.job === "hunt" && tooTame(b)) return `Too tame to hunt. It has to be ${CFG.deaf} wild`;
    if (b.job === "follow") return waiting(b) ? "Waiting for you at the bridge" : "Following you";
    if (b.job === "guard" && S.farm && mayGuard(b)) {
      if (sky() === "light") return b.x > riverX(b.y) ? "On the way home" : "Asleep until dusk";
      if (postOf(b) && !tooHungry(b) && (isPaid(b) || wage(b, "guard")))
        return chases[b.id] ? "Chasing a deer" : guarding(b);
    }
    const job = task(b),
      light = sky() === "light",
      // Why it isn't doing the extra job you gave it
      stuck = tooHungry(b)
        ? "Too hungry for extra work"
        : b.job === "guard"
          ? !postOf(b)
            ? "Nowhere to guard. Build a guard post"
            : mayGuard(b)
              ? forHens(b)
                ? "No chickens left to pay it"
                : cantPay(b)
              : "The farmer won't let it in without a collar"
          : b.job === "scav" && !mySides(b).some(canStore)
            ? tooTame(b) || S.stores.some((q) => sideOf(q) === "forest")
              ? "There's no room for anything"
              : "Nowhere to put anything. Build a stockpile"
            : b.job === "haul" && !mySides(b).some((q) => places(q).length)
              ? "Nowhere to put anything. Build a stockpile"
              : b.job === "fish" && (!dockOf(b) || room(workOf(b).side, "meat") < 1)
                ? fishNote(b)
                : b.job === "craft" && !workplace(b)
                  ? "Needs a station to work at"
                  : b.job === "farm" && !mySides(b).some((q) => crops().some((c) => cropSide(c) === q))
                    ? `Nothing growing over here. Plant something in the ${mySide(b)}`
                    : b.job === "cook" && !fireOf(mySide(b))
                      ? "No fire to cook on"
                      : light && extra(b) && !isPaid(b) && !wage(b, b.job)
                        ? cantPay(b)
                        : b.job === "cook" && light && job !== "cook"
                          ? cookNote(b)
                          : "";
    if (job === "cook") return cookNote(b);
    if (job === "farm") return farmNote(b);
    if (job === "fish") return fishNote(b);
    if (job === "craft") return craftNote(b);
    if (job === "scav") return b.goal ? "Scavenging" : "Nothing left to find today";
    if (job === "haul") return b.load ? carrying(b) : idle(b);
    const now =
      job !== "hunt"
        ? ""
        : pal(b)
          ? `Hunting with ${pal(b).human ? low1(pal(b)) : low(pal(b).name)}`
          : prizes(b).length
            ? chasers(b)[0] === b
              ? "Leading the chase"
              : "Chasing something"
            : tracker(b) !== b
              ? `Hunting with ${low(tracker(b).name)}, who's tracking`
              : b.tr
                ? `Following tracks${teamNow(b)[1] ? `, and ${low(teamNow(b)[1].name)} is ready to hunt` : ""}`
                : tracksFor(b).length
                  ? "Looking for tracks"
                  : "There aren't enough tracks for everybody, so it's helping";
    if (stuck) return stuck + (now ? ". " + now : "");
    if (b.full) return "Bringing home what it caught";
    if (now) return now;
    if (WORK.includes(b.job) && packFull()) return "Too full to hunt";
    if (towny(b)) return "Lying on a doorstep";
    if (b.job === "hunt" && b.meat > 1 && mySide(b) === "village" && room("village", "meat") > 0)
      return "Bringing meat to the village";
    if (light && strangers(b))
      return Math.max(lv(b, "track"), lv(b, "kill")) >= CFG.nightNose
        ? "Waiting for dark. There are people in the forest"
        : `There are people in the forest. It needs ${CFG.nightNose} in tracking or hunting to go at night`;
    return "Done for the day";
  }
  const parts = (from, worth, names, kind) =>
    Object.keys(names).map((k) => [names[k], from[k], worth[k], CFG.ways[kind][k] || 0]);
  // A skill, and the bonus a friend gives
  const plus = (b, k) => fmt(b[k]) + (lv(b, k) > b[k] ? ` + ${CFG.swap.bonus}` : "");
  // Who they live with, or who they'd like to
  const friendly = (b) => {
    if (retired(b) || merchant(b) || !S.payKnown) return [];
    if (S.kin.includes(b))
      return [["Best friend", b.human ? low(by(b.mate)?.name || "a wolf") : low1(person(b.mate))]];
    const k = kinOf(b);
    if (k) return [[k.human ? "Has a wildling" : "Has a dog", k.human ? low1(k) : low(k.name)]];
    const f = favorite(b);
    // Only once they've started to change
    if (!f || (b.human ? !mayGoWild(b) || b.wild < CFG.deaf : b.wild > CFG.feral)) return [];
    return [[b.human ? "Favorite wolf" : "Favorite person", b.human ? low(f.name) : low1(f)]];
  };
  // What doesn't show up anymore, because they forgot it
  const LOST_NAMES = { wild: ["Cooking", "Farming", "Crafting"], dog: ["Tracking", "Hunting"] };
  // The job somebody has, even while they follow him or take a break
  const jobOf = (b) => (workOf(b) ? b.work.job : WORK.includes(b.job) ? b.job : ownJob(b)),
    workLine = (b) => {
      const job = jobOf(b),
        w = workOf(b);
      return WORK.includes(job)
        ? `${w && !able(b, job) ? "Learning" : WORKING[job]}${w ? ` at ${workName(w)}` : ""}`
        : "Nothing yet";
    },
    costOf = (b) => {
      const job = jobOf(b);
      if (!WORK.includes(job)) return "";
      if (!extra(b, job)) return "free";
      if (job === "guard" && forHens(b)) return "1 chicken a night";
      return perDay(b, job);
    };
  // Every skill somebody has at least started on: [the skill, its number, learned or not, is it their job right now]
  const emblems = (b) =>
    ["track", "kill", "scav", "cook", "haul", "guard", "farm", "craft", "trade", "fish"]
      .filter((k) => b[k] > 0 && !b.forgot?.[k])
      .map((k) => [
        k,
        fmt(lv(b, k)),
        b[k] >= 1,
        WORK.includes(b.job) && (k === b.job || (b.job === "hunt" && ["track", "kill"].includes(k))),
      ]);
  const card = (b) => ({
    emblems: retired(b) || merchant(b) ? [] : emblems(b),
    id: b.id,
    name: b.name,
    pelt: faceFor(b),
    does: retired(b) ? "rest" : b.job, // for putting everybody in order
    // How wild they are, and how much of that came from last night
    wild: (b.human ? S.wildTown : S.wildWolf)
      ? [Math.round(b.wild), isKin(b) || !b.last ? null : Math.round(b.drift ?? allPull(b))]
      : null,
    job: b.job === "hunt" && !b.pair ? "solo" : WORK.includes(b.job) ? "work" : b.job,
    doing: doing(b),
    hungry: b.hungry,
    // The cook can come along once the hunter can, but nobody points it out
    jobs:
      retired(b) ||
      merchant(b) ||
      cantHear(b) ||
      (!b.human && !S.payKnown) ||
      (b.human && (!S.helping || (b.id === "cook" && !S.taught)))
        ? []
        : [
            // Without a station, a hunter's work is the button right next to it
            ...(canDo(b).includes("hunt") && !workOf(b) && jobOf(b) === "hunt"
              ? []
              : [
                  [
                    "work",
                    "Work",
                    costOf(b),
                    // What pressing it sends them to do
                    workLine(b),
                  ],
                ]),
            ...(canDo(b).includes("hunt")
              ? [
                  [
                    "solo",
                    "Hunt",
                    extra(b, "hunt") ? perDay(b, "hunt") : "free",
                    (b.human ? mayRoam(b) : !tooTame(b))
                      ? flooded() && sideOf(b) === "village"
                        ? "Once the water goes down"
                        : "Anywhere in the forest"
                      : `Too tame. Has to be ${CFG.deaf} wild`,
                  ],
                ]
              : []),
            ["follow", "Follow"],
            ["rest", b.human ? "Home" : "Rest"],
          ],
    skills:
      retired(b) || merchant(b)
        ? []
        : [
            ["Tracking", plus(b, "track"), "track"],
            ["Hunting", plus(b, "kill"), "kill"],
            ["Scavenging", plus(b, "scav"), "scav"],
            ...(b.human || b.cook ? [["Cooking", plus(b, "cook"), "cook"]] : []),
            ...(S.haulKnown || b.haul ? [["Hauling", plus(b, "haul"), "haul"]] : []),
            ...(S.farm?.seen || b.guard ? [["Guarding", plus(b, "guard"), "guard"]] : []),
            ...(S.farming || b.farm ? [["Farming", plus(b, "farm"), "farm"]] : []),
            ...(S.furKnown || b.craft ? [["Crafting", plus(b, "craft"), "craft"]] : []),
            ...(S.tradeKnown || b.trade ? [["Trading", plus(b, "trade"), "trade"]] : []),
            ...(S.pole || b.fish ? [["Fishing", plus(b, "fish"), "fish"]] : []),
          ].filter(([name]) => !b.forgot || !LOST_NAMES[b.human ? "wild" : "dog"].includes(name)),
    place: workOf(b) ? workName(workOf(b)) : "",
    facts: S.kin.includes(b)
      ? [
          ["Food", b.hungry ? "Didn't get any breakfast" : "Had breakfast"],
          ...friendly(b),
          [
            "Works",
            b.human ? "Only in the forest. Gets paid in raw meat, like a wolf" : "Only in the village",
          ],
          [
            "Forgot",
            `How to ${b.human ? "cook, farm and craft" : "track and hunt"}, until ${b.human ? low(He(b)) : "it"} starts coming home`,
          ],
          ...(Object.keys(onThemNow(b)).length ? [["Carrying", list(onThemNow(b))]] : []),
        ]
      : b.human
        ? [
            ...friendly(b),
            [
              "Food",
              b.hungry
                ? `No breakfast, so ${low(He(b))}'s half as quick, and only does ${his(b)} own job`
                : { berries: "Had berries", carrot: "Had carrots" }[b.ate] || "Had cooked meat",
            ],
            [
              "Wolves",
              b.wild >= CFG.deaf ? "Gets along with all of them" : `Scared of any over ${CFG.feral} wild`,
            ],
            ...(Object.keys(onThemNow(b)).length ? [["Carrying", list(onThemNow(b))]] : []),
            [
              "Home",
              isKin(b)
                ? S.den
                  ? "The den, with the wolves"
                  : "The pile, with the wolves"
                : outdoors(b)
                  ? "The grass next to the pack"
                  : hutOf(b)
                    ? `A hut in the ${woodsy(b) ? "forest" : "village"}`
                    : b.tent !== null
                      ? "A tent, until you give " + him(b) + " a hut"
                      : "A house",
            ],
            ...((S.peltKnown || S.clothKnown || b.neck) && !retired(b)
              ? [
                  [
                    "Wearing",
                    [b.pelt ? "Fur clothes" : b.shirt ? "Human clothes" : "What they always wear"]
                      .concat(b.neck ? `a ${low(NECK[b.neck])}` : [])
                      .join(" and "),
                  ],
                ]
              : []),
          ]
        : [
            ...friendly(b),
            ["Food", b.hungry ? "No breakfast, so it's half as quick, and only hunts" : "Had breakfast"],
            [
              "People",
              b.wild <= CFG.feral
                ? "Gets along with all of them"
                : b.collar
                  ? "They like its collar"
                  : `Scared of any under ${CFG.deaf} wild`,
            ],
            ...(S.fireKnown ? [["Fire", likesFire(b) ? "Not scared of it" : "Scared of it"]] : []),
            ...(S.furKnown ? [["Furs", b.furs ? "Knows how to get them" : "Leaves them behind"]] : []),
            ...(S.boneKnown ? [["Bones", b.boned ? "Knows how to get them" : "Leaves them behind"]] : []),
            ...(S.bedKnown ? [["Bed", bedOf(b) ? "Its own" : "None yet"]] : []),
            [
              "Carrying",
              `${list(b.meat ? onThemNow(b) : { meat: 0, ...onThemNow(b) })}, room for ${b.bag ? `${slotsOf(b)} stacks` : loadOf(b)}`,
            ],
          ],
    bars: b.human ? [["Wild", b.wild]] : [["Wild", b.wild]],
    comfort: S.kin.includes(b)
      ? null
      : !b.human && S.wildWolf && b.last
        ? {
            have: sum(b.last),
            calm: b.calm ? [calmWord(b.calm), b.calm] : null,
            parts: parts(
              b.last,
              CFG.wolfComfort,
              {
                meal: "Ate",
                pile: S.den ? "Slept with the pack" : "Slept in the pile",
                ...(b.last.den ? { den: "Slept in the den" } : {}),
                howl: "Howled",
                ...(b.last.forest ? { forest: "Spent the day in the forest" } : {}),
                ...(b.last.growl ? { growl: "You growled at it" } : { pet: "You petted it" }),
                ...(forestLit() ? { fire: "Fire" } : {}),
                ...(b.last.treat ? { treat: "Had a treat" } : {}),
                ...(b.last.collar ? { collar: "Wore a sparkly collar" } : {}),
                ...(b.last.fang ? { fang: "Wore a bone collar" } : {}),
                ...(b.last.vest ? { vest: "Wore little clothes" } : {}),
                ...(b.last.bed ? { bed: "Slept in its own bed" } : {}),
                ...(b.last.town ? { town: "Spent the day in the village" } : {}),
                ...(S.dinnerKnown ? { dinner: "Had dinner" } : {}),
                ...(b.last.bell ? { bell: "Heard the bell" } : {}),
                ...(b.last.tamegoods ? { tamegoods: "Bought something from the village" } : {}),
                ...(b.last.wildwork ? { wildwork: "Worked with a person" } : {}),
                ...(b.last.tamework ? { tamework: "Worked with a person" } : {}),
              },
              "wolf",
            ),
          }
        : b.human && S.wildTown && b.last
          ? {
              have: personTotal(b),
              calm: b.calm ? [calmWord(b.calm), b.calm] : null,
              parts: parts(
                b.last,
                CFG.villageComfort,
                {
                  meal: "Ate",
                  home: "Has a home",
                  store: storeLabel(b.lastSide || livesBy(b)),
                  ...(S.townHowl ? { howl: "Howled" } : {}),
                  ...(S.farming ? { carrot: "Had a carrot" } : {}),
                  ...(b.last.forest ? { forest: "Spent the day in the forest" } : {}),
                  ...(b.last.village ? { village: "Spent the day in the village" } : {}),
                  ...(b.last.guard ? { guard: "A wolf guarded the carrots" } : {}),
                  ...(S.dinnerKnown ? { dinner: "Had dinner" } : {}),
                  ...(S.chatted && !merchant(b) ? { talk: "Talked with you" } : {}),
                  ...(b.last.bell ? { bell: "Heard the bell" } : {}),
                  ...(b.last.pelt ? { pelt: "Wore fur clothes" } : {}),
                  ...(b.last.shirt ? { shirt: "Wore human clothes" } : {}),
                  ...(b.last.necklace ? { necklace: "Wore a bone necklace" } : {}),
                  ...(b.last.beads ? { beads: "Wore a village necklace" } : {}),
                  ...(b.last.wildgoods ? { wildgoods: "Bought something from the forest" } : {}),
                  ...(b.last.tamegoods ? { tamegoods: "Bought something from the village" } : {}),
                  ...(b.last.wildwork ? { wildwork: "Worked with a wolf" } : {}),
                  ...(b.last.tamework ? { tamework: "Worked with a wolf" } : {}),
                  ...(b.last.wildroom ? { wildroom: "Forest things at home" } : {}),
                  ...(b.last.tameroom ? { tameroom: "Village things at home" } : {}),
                },
                "person",
              ),
            }
          : null,
  });
  // How one side did last night
  const sideComfort = (side) => {
      const forest = side === "forest",
        best = forest ? forestBest() : villageBest();
      return {
        name: forest ? "Forest" : "Village",
        have: forest ? forestTotal() : villageTotal(),
        best,
        need: goodAt(best),
        nights: S.good[side],
        of: (forest ? moreWolves() : morePeople()) ? CFG.goodRow : 0,
      };
    },
    supplies = (side) =>
      KINDS.filter((k) => held(side, k) > 0 || (k === "carrot" && side === "village" && S.farming)).map(
        (k) => [k, THINGS[k], held(side, k)],
      );
  // [slots used, how many there are]
  const howFull = (side) => {
    const all = layout(side);
    return [sum(all.map((q) => q.used)), sum(all.map((q) => q.size))];
  };
  function panel() {
    const me = boy(),
      levels = {
        track:
          me.track < 1
            ? "At 1, you can tell rabbit tracks apart."
            : me.track < 2
              ? "At 2, you can tell deer tracks apart."
              : me.track < CFG.nightEyes
                ? `At ${CFG.nightEyes}, you can see tracks in the dark.`
                : "The higher it gets, the more deer you find.",
        kill:
          "With every level, you pounce harder and harvest faster, and get more off every animal." +
          (me.kill < CFG.nightEyes
            ? ` At ${CFG.nightEyes}, you can see animals in the dark, even far away from a fire.`
            : ""),
        scav:
          me.scav < CFG.flintLevel
            ? `At ${CFG.flintLevel}, you can spot flint.`
            : "You can find everything there is so far.",
        cook: "Meat cooks a lot faster with every level.",
        guard:
          me.guard < 1
            ? "One whole night at a guard post gets you to 1."
            : "Deer get scared of you from farther away with every level.",
        farm: `Whoever follows you while you pick or plant learns it. Somebody with the Farm job picks ${CFG.farmEach} carrots a day for every level.`,
        craft:
          (S.clothKnown && me.craft < CFG.city.level.shirt
            ? `At ${CFG.city.level.shirt}, you can make human clothes. `
            : me.craft < CFG.city.level.vest && S.clothKnown && !S.vestKnown
              ? `At ${CFG.city.level.vest}, you can make clothes for anybody. `
              : "") +
          (knowsWood() ? `One log makes ${boards(me)} boards. ` : "") +
          "You build and make everything faster with every level, and whoever follows you learns it.",
        trade:
          me.trade < 1
            ? "Sell things behind the trader's counter until you're at 1."
            : `Whoever runs a shop serves ${CFG.trade.each} customers a day for every level. Anybody who follows you while you sell learns it.`,
        fish: "Every level makes the line stronger, and bigger fish start to bite.",
        haul: `Whoever follows you learns it when you put something new in storage, or bring things over from the other side of the river. Haulers walk faster with every level. At ${CFG.smartHaul}, they also bring ingredients along when they pick up what's done.`,
        teach:
          teaching() < 1.01
            ? "The higher it gets, the faster everyone learns from you."
            : `Everyone learns from you ${Math.round((teaching() - 1) * 100)}% faster.`,
      };
    return {
      kind: "panel",
      tab: tab === "people" && !S.village ? "goals" : tab,
      tabs: [
        ["goals", "Goals"],
        ["wolves", S.village ? "Forest" : "Wolves"],
        ...(S.village ? [["people", "Village"]] : []),
        ["you", "You"],
      ],
      you: {
        comfort: goalsOn() ? { ...myNight(), parts: myParts() } : null,
        wild: goalsOn()
          ? {
              n: me.wild,
              text: deaf()
                ? "The wolves can't understand you."
                : feral()
                  ? "The village can't understand you."
                  : me.wild < CFG.fading
                    ? "The wolves sound far away."
                    : S.tamed && me.wild > CFG.blurry
                      ? "The people sound far away."
                      : S.tamed
                        ? "Right in the middle. Everybody understands you."
                        : "The wolves understand every word.",
            }
          : null,
        energy: `${Math.ceil(S.energy)} of ${CFG.energy}`,
        slow: S.energy > 0 ? "" : `Worn out. You're at ${Math.round(strength() * 100)}% speed.`,
        ate: Object.entries(S.eaten)
          .map(([k, n]) => some(k, n))
          .join(", "),
        skills: [
          ["Tracking", "track"],
          ["Hunting", "kill"],
          ["Scavenging", "scav"],
          ...(me.cook ? [["Cooking", "cook"]] : []),
          ...(me.haul ? [["Hauling", "haul"]] : []),
          ...(me.guard ? [["Guarding", "guard"]] : []),
          ...(S.farming ? [["Farming", "farm"]] : []),
          ...(me.craft ? [["Crafting", "craft"]] : []),
          ...(me.trade ? [["Trading", "trade"]] : []),
          ...(S.fishKnown ? [["Fishing", "fish"]] : []),
          ...(me.teach ? [["Teaching", "teach"]] : []),
        ].map(([n, k]) => [n, fmt(me[k]), levels[k]]),
        // One slot for each kind of tool: [what it's for, its picture, what's in it]
        gear: [
          ...(S.village ? [myTool("Chopping", "axe", S.axe)] : []),
          ...(S.fishKnown ? [myTool("Fishing", "pole", S.pole)] : []),
          ...(S.toolsKnown
            ? [
                ...(S.farming ? [myTool("Farming", "hoe", true)] : []),
                myTool("Hunting", "spear", true),
                myTool("Digging", "pick", true),
              ]
            : []),
          ...(S.furKnown
            ? [
                [
                  "Carrying",
                  bagKind(S) || "bags",
                  GEAR[bagKind(S)] || "",
                  ...(S.packKnown || pocket("clothbag")
                    ? [
                        {
                          ...slotView(
                            me,
                            { id: "sack", use: "Bag", on: bagKind(S), kinds: ["bags", "clothbag"] },
                            (k) => k,
                          ),
                          off: null,
                        },
                      ]
                    : []),
                ],
              ]
            : []),
          ...(S.boneKnown ? [["Calling", "bones", S.whistle ? "Bone whistle" : ""]] : []),
          ...(S.peltKnown || S.clothKnown || me.pelt || me.shirt || pocket("pelt") || pocket("shirt")
            ? [
                [
                  "Clothes",
                  me.shirt ? "shirt" : "pelt",
                  me.pelt ? "Fur clothes" : me.shirt ? "Human clothes" : "",
                  slotView(
                    me,
                    {
                      id: "body",
                      use: "Clothes",
                      on: me.pelt ? "pelt" : me.shirt ? "shirt" : null,
                      kinds: ["pelt", "shirt"],
                    },
                    (k) => (k === "off" ? "bare" : k),
                  ),
                ],
              ]
            : []),
          ...(S.tooth || me.neck || Object.keys(NECK).some(pocket) || (S.boneKnown && S.whistle)
            ? [
                [
                  "Neck",
                  me.neck || "necklace",
                  NECK[me.neck] || "",
                  slotView(me, { id: "neck", use: "Neck", on: me.neck, kinds: Object.keys(NECK) }, (k) =>
                    k === "off" ? "none" : k,
                  ),
                ],
              ]
            : []),
        ],
        fish: Object.entries(CFG.fishing.kinds)
          .filter(([k]) => S.fishLog[k])
          .map(([k, q]) => [q.name[0].toUpperCase() + q.name.slice(1), ...S.fishLog[k]]),
        carry: [
          ...KINDS.filter((k) => pocket(k)).map((k) => [k, THINGS[k], pocket(k)]),
          ...["copper"].filter((k) => S[k] > 0).map((k) => [k, THINGS[k], S[k]]),
        ],
        slots: `${filled()} of ${slots()} slots full. ${CFG.stack} of one thing fit in each, or ${CFG.tiny.berries} berries${S.farming ? `, or ${CFG.tiny.seeds} bags of seeds` : ""}.${S.axe ? ` A log takes up ${CFG.huge.log}.` : ""}`,
        lang: S.phrases.length ? Math.round(S.lang) : null,
        phrases: S.phrases.map((id) => [PHRASES[id].la, PHRASES[id].en]),
      },
      wolves: livesIn("forest").map((p) => ({ ...card(p), name: nameOf(p) })),
      forest: S.wildWolf ? { ...sideComfort("forest"), mine: goalsOn() ? wolfHalf() : 0 } : null,
      full: { forest: howFull("forest"), village: howFull("village") },
      // Everything in the forest, and what the wolves have in their mouths
      woods: [
        ...(S.home && packMeat() ? [["meat", "Raw meat on the wolves", packMeat()]] : []),
        ...supplies("forest"),
      ],
      people: S.village
        ? livesIn("village")
            .filter((p) => p.id !== "man" || S.tasted)
            .map((p) => ({ ...card(p), name: nameOf(p) }))
        : [],
      stock: S.seenMeat
        ? {
            comfort: S.wildTown ? { ...sideComfort("village"), mine: goalsOn() ? humanHalf() : 0 } : null,
            eats: mouths("village"),
            things: supplies("village"),
            farm: S.farming ? S.farm.hens : null,
          }
        : null,
      // Who doesn't understand him, for the top of the Forest and Village tabs
      lost: !deaf()
        ? ""
        : wolves().every(cantHear)
          ? "The wolves don't understand you anymore, so they've all gone back to what they do best. They'll pick up the jobs you gave them once they understand you again."
          : `Only the wolves who are under ${CFG.deaf} wild still understand you. The rest have gone back to what they do best. They'll pick up the jobs you gave them once they understand you again.`,
      noise: !feral()
        ? ""
        : workers().every(cantHear)
          ? "The village doesn't understand you anymore, so they've all gone back to what they do best. They'll pick up the jobs you gave them once they understand you again."
          : `Only the people who are over ${CFG.feral} wild still understand you. The rest have gone back to what they do best. They'll pick up the jobs you gave them once they understand you again.`,
    };
  }
  // On a touch screen there are no keys, so the words name the buttons instead
  const say = (text) =>
    touch && text
      ? [
          ["Walk with WASD", "Drag your thumb to walk"],
          ["ress Space", "ap the orange button", "t"],
          ["ress E", "ap the yellow button", "t"],
          ["ress C", "ap Build", "t"],
          ["ress F", "ap Menu", "t"],
          ["lick on", "ap", "t"],
        ].reduce(
          (all, [from, to, t]) =>
            t
              ? all.replace(new RegExp(`([A-Za-z])${from}\\b`, "g"), (_, c) => (c < "a" ? "T" : "t") + to)
              : all.replace(from, to),
          text,
        )
      : text;
  // Which goal something on the list is for
  const whoseGoal = (title) =>
    /live in the forest|turning into a wildling|tame to hunt/.test(title)
      ? "village"
      : /can't understand you|Make a bag|Be at work|Work tomorrow|in the city|to the city|the mailbox|standing order|cotton|Weave at home|Build a loom|Two ideas at once|crafting spot|Make a whistle|Try out your hut|place of your own|Make yourself at home|Grow your own|Make your own plot|You did it all|Finish your (bag|bed|rocking)/.test(
            title,
          )
        ? "you"
        : /\b(wolf|wolves|pup|pack|forest|lantern)\b|stockpile home|Bring it home|your fire|fire is too far|home for everybody|sleeping outside|turning into a dog|wants to move in/i.test(
              title,
            ) || S.sites.some((q) => inForest(q) && title === "Finish your " + low(RECIPES[q.k].name))
          ? "forest"
          : "village";
  // The three goals: where everybody is on the bar, what that means, and how to move them
  function sides() {
    const me = Math.round(boy().wild),
      v = CFG.villageComfort,
      side = (id, name, how) => {
        const all = livesIn(id).map((o) => ({ name: nameOf(o), n: Math.round(o.wild) })),
          wild = all.filter(({ n }) => n > CFG.feral).length,
          tame = all.filter(({ n }) => n < CFG.deaf).length;
        return {
          id,
          name,
          all,
          n: `${all.length - wild - tame}/${all.length}`,
          state: [
            all.length - wild - tame &&
              `${all.length - wild - tame} ${flooded() ? "in the middle" : "sharing"}`,
            wild && `${wild} too wild`,
            tame && `${tame} too tame`,
          ]
            .filter(Boolean)
            .join(", "),
          note: goalsOn()
            ? `Food for ${Math.floor(daysOf(id))} ${Math.floor(daysOf(id)) === 1 ? "day" : "days"}`
            : "",
          how,
        };
      },
      // What today's list has added up to so far
      soFar = today()
        .mine.filter((x) => x.done)
        .reduce((n, x) => n + (x.human ? -x.worth : x.worth), 0);
    return [
      {
        id: "you",
        name: "You",
        all: [{ name: "You", n: me }],
        n: me,
        state: deaf()
          ? "The wolves can't understand you."
          : feral()
            ? "The village can't understand you."
            : me > CFG.feral
              ? "Too wild"
              : me < CFG.fading
                ? "The wolves sound far away."
                : me > CFG.blurry
                  ? "The people sound far away."
                  : "",
        note: soFar ? `Today so far: ${turn(soFar)}` : "",
        how: listQuest(
          "you",
          `The wolf half of the list adds wildness, and the human half takes it away. Staying up all night is +${CFG.awake} wildness, and where you spend your day is up to +${CFG.lean.most} in the forest or −${CFG.lean.most} in the village. It all adds up in the morning.`,
        ),
      },
      side(
        "forest",
        "Forest",
        listQuest(
          "forest",
          `Wolves between ${CFG.deaf} and ${CFG.feral} wild take extra food to the village when it has less. A day in the forest is +${CFG.wolfComfort.forest} wildness, and a day in the village is −${CFG.wolfComfort.town}. Every night, everybody gets ${CFG.calm} closer to the middle on their own. At 0, a wolf turns into a dog.`,
        ),
      ),
      side(
        "village",
        "Village",
        listQuest(
          "village",
          `People between ${CFG.deaf} and ${CFG.feral} wild take extra food to the forest when it has less. A day in the forest is +${v.forest} wildness, and a day in the village is −${v.village}. Every night, everybody gets ${CFG.calm} closer to the middle on their own. At 100, they want to live in the forest.`,
        ),
      ),
    ];
  }
  // What matters most comes first: trouble, then the story, then anything that teaches him something new,
  // then what he already started, then teaching, and then growing.
  const TROUBLE =
      /running out of food|can't understand you|too tame to hunt|sleeping outside|waiting for orders|Keep the deer|Protect your|Buy more seeds|too far away|^Be at work/,
    SOON = /^Work tomorrow|turning into|wants to (move|live)/,
    NEWS =
      /has something for you|dinner bell|Show somebody a fur|Look inside|Try out your hut|wolves about furs|looking at the meat|quiet over there|something to say|to the city|^Check the mailbox|job in the city|cotton|^Weave|^Build a loom|^Make a crafting spot|wolves a shirt|^Something for|home for everybody|wolf can't get|^Make your own plot|place of your own|^Pay somebody in|standing order/,
    // Work that has to get done, but doesn't teach him anything. The trader's hut does: he pays for it with an idea.
    CHORE =
      /^Build a hut$|^Finish your (hut|stockpile)$|getting crowded|^Save the (storehouse|stockpile)|^Make the .* comfortable$/,
    chore = (title) =>
      CHORE.test(title) && !(/hut$/.test(title) && person("trader") && !hutOf(person("trader"))),
    rank = ([title], story) =>
      TROUBLE.test(title)
        ? 0
        : SOON.test(title)
          ? 1
          : story.includes(title) && !chore(title)
            ? 2
            : NEWS.test(title)
              ? 3
              : /^Make the .* comfortable$|is full$|^Room to grow|sign in the forest|People learn by watching|^A wolf for every job/.test(
                    title,
                  )
                ? 7
                : /^Teach /.test(title)
                  ? 6
                  : /^Finish your/.test(title)
                    ? 4
                    : 5,
    // How close somebody is to learning it
    nearly = ([, text]) => +(text.match(/ is at ([\d.]+)(?: of 1)?/)?.[1] || 0);
  function shortList(list, story = []) {
    const lessons = list.filter(([t]) => /^Teach /.test(t)).sort((a, b) => nearly(b) - nearly(a)),
      rest = list.filter((q) => !lessons.includes(q));
    // One lesson at a time: whichever is the closest to done
    return [...rest, ...lessons.slice(0, 1)]
      .map((q, i) => ({ q, i }))
      .sort((a, b) => rank(a.q, story) - rank(b.q, story) || a.i - b.i)
      .map((o) => o.q);
  }
  const quests = () => {
    const { main, also: every, story } = goals(),
      checks = every.filter((q) => q[2]),
      also = every.filter(
        ([t, , rows], i) => !rows && t !== main?.[0] && every.findIndex((q) => q[0] === t) === i,
      ),
      tell = ([title, text, rows]) => [
        title,
        say(text),
        rows?.map(([ok, job, more]) => [ok, job, say(more)]),
      ];
    if (!goalsOn())
      return {
        main: main && tell(main),
        also: [...shortList(also).slice(0, 2), ...checks].map(tell),
        bars: sides().filter((g) => (g.id === "forest" && S.wildWolf) || (g.id === "village" && S.wildTown)),
      };
    // Once he knows what comfort is, everything on the list belongs to one of the three goals
    const all = [main, ...also].filter(Boolean),
      three = sides().map((g) => {
        const mine = ([title]) => whoseGoal(title) === g.id,
          [step, ...more] = [...shortList(all.filter(mine), story).slice(0, 3), ...checks.filter(mine)];
        return {
          ...g,
          first: step ? rank(step, story) : 9,
          step: step ? tell(step) : null,
          more: [...more, g.how].filter(Boolean).map(tell),
        };
      }),
      // The goal with the biggest next step goes on top, and that step starts out open
      top = [...three].sort((a, b) => a.first - b.first)[0];
    return {
      main: null,
      also: [],
      three: [top, ...three.filter((g) => g !== top)],
      first: top.step?.[0] || null,
    };
  };
  // Whether he's standing behind the buttons at the bottom, and which ones
  const behind = () => {
    const x = (boy().x - cam.x) * sc,
      up = cv.height * sc - (boy().y - cam.y) * sc,
      wide = cv.width * sc;
    if (cv.height * sc - up < (wide < 640 ? 190 : cv.height * sc < 460 ? 100 : 160)) return "top";
    if (cv.height * sc < 460) return wide > 540 && Math.abs(x - wide / 2) < 130 && up < 56 ? "mid" : null;
    if (wide < 640) return null;
    if (Math.abs(x - wide / 2) < 40 + slots() * 27 && up < 125) return "mid";
    return x > wide - 370 && up < 75 ? "keys" : null;
  };
  function emit() {
    const o = option();
    const ui = {
      day: S.day,
      moon: (S.day - 1) % CFG.moon,
      sky: S.stage !== "play" ? "light" : S.t >= CFG.firstLight ? "dawn" : sky(),
      // The top bar shows whichever side he's on
      side: here(),
      copper: S.coin ? S.copper % CFG.silver : null,
      silver: S.coin ? Math.floor(S.copper / CFG.silver) : 0,
      pocket:
        S.stage === "wake" || shop
          ? null
          : {
              max: slots(),
              // [what, its name, how many, how many slots wide]
              slots: KINDS.flatMap((k) =>
                Array.from({ length: CFG.huge[k] ? pocket(k) : slotsFor(k, pocket(k)) }, (_, i) => [
                  k,
                  THINGS[k],
                  CFG.huge[k] ? 1 : Math.min(stackOf(k), pocket(k) - i * stackOf(k)),
                  CFG.huge[k] || 1,
                ]),
              ),
              filled: filled(),
              open: menu === "slot" ? slotMenu() : null,
            },
      energy: S.stage === "wake" ? null : { have: Math.ceil(S.energy), max: CFG.energy },
      comfort: goalsOn() ? myNight() : null,
      hut: hutSum(),
      lean:
        goalsOn() && S.stage === "play"
          ? {
              n: S.lean,
              at: Math.round((S.lean + S.leanT / CFG.lean.every) * 10) / 10,
              most: CFG.lean.most,
              city: !!shop,
            }
          : null,
      land: (here() === "forest" ? S.wildWolf : S.wildTown) ? sideComfort(here()) : null,
      langs: !S.phrases.length
        ? []
        : [...(here() === "village" ? [{ name: "Latin", n: Math.round(S.lang), low: false }] : [])],
      goals: talking || placing || shop ? null : quests(),
      today:
        !talking && !placing && !shop && todayOn() ? { ...today(), soFar: goalsOn() ? soFar() : null } : null,
      talk: talking
        ? {
            title: talking.h,
            text: say(talking.p),
            choices: talking.c.map((c) => c[0]),
            slider: talking.slider || null,
            needs: howMuch(),
            // What it sounds like depends on how wild whoever says it is
            line: talking.voice
              ? [talking.voice]
              : (talking.line || []).map((id, i) => {
                  const p = talking.who && person(talking.who);
                  return p ? growly(read(id, S), soundOf(p), i + p.id.length + S.day) : read(id, S);
                }),
            crew: talking.crew ? crewMenu(talking.crew) : null,
            canAsk: canAsk(),
            asked: !!talking.who && S.village && !canAsk(),
            learned: talking.learned || null,
          }
        : null,
      toasts: toasts.map((t) => ({ id: t.id, text: say(t.m) })),
      action: o ? o.l : null,
      fishing: !!fishing,
      gather: reach()?.l || null,
      behind: S.stage === "wake" ? null : behind(),
      touch,
      canCraft: canMenu(),
      placing: placing && { name: RECIPES[placing.k].name, problem: problem(placing) },
      canHowl: howlOk(),
      sound: soundOn(),
      canMenu: canMenu(),
      canLog: S.stage === "play" || S.history.length > 0,
      fading: fading || !!doze,
      menu:
        menu === "slot"
          ? { kind: "slot" }
          : menu === "craft"
            ? craftMenu()
            : menu === "station"
              ? stationMenu()
              : menu === "who"
                ? whoMenu()
                : menu === "store"
                  ? storeMenu()
                  : menu === "mail"
                    ? mailMenu()
                    : menu === "shop"
                      ? shopMenu()
                      : menu === "panel"
                        ? panel()
                        : menu === "report"
                          ? { kind: "report", ...report }
                          : menu === "log"
                            ? { kind: "log", log: S.history }
                            : null,
    };
    const k = JSON.stringify(ui);
    if (k !== lastUi) {
      lastUi = k;
      onUi(ui);
    }
  }

  const cv = canvas,
    g = cv.getContext("2d"),
    top = document.createElement("canvas");
  top.style.pointerEvents = "none";
  cv.after(top);
  let cam = { x: 0, y: 0 },
    sc = 3;
  function size() {
    const r = cv.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    sc = Math.max(2, Math.round(Math.min(r.width / 310, r.height / 185)));
    cv.width = Math.ceil(r.width / sc);
    cv.height = Math.ceil(r.height / sc);
    cv.style.width = cv.width * sc + "px";
    cv.style.height = cv.height * sc + "px";
    const px = Math.min(2, window.devicePixelRatio || 1);
    top.width = cv.width * sc * px;
    top.height = cv.height * sc * px;
    top.style.width = cv.style.width;
    top.style.height = cv.style.height;
    g.imageSmoothingEnabled = false;
  }
  // ---------- Making it move ----------
  // Somebody who told their computer that they don't like moving things gets a calmer world
  const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const between = (n, low, high) => Math.max(low, Math.min(high, n));
  // Soft and round, and darker in the middle
  const SHADOWS = new Map();
  function shadow(x, y, wide, tall = between(Math.round(wide * 0.34), 3, 11)) {
    wide |= 0;
    const id = wide * 100 + tall;
    if (!SHADOWS.has(id)) {
      const c = document.createElement("canvas"),
        q = c.getContext("2d");
      c.width = wide;
      c.height = tall;
      q.fillStyle = "rgba(8,28,28,0.17)";
      for (const inner of [0, 1])
        for (let i = inner; i < tall - inner; i++) {
          const half =
            (wide / 2 - inner * (1 + wide * 0.07)) *
            Math.sqrt(Math.max(0, 1 - ((i + 0.5 - tall / 2) / (tall / 2 - inner * 0.6)) ** 2));
          q.fillRect(Math.round(wide / 2 - half), i, Math.round(half * 2), 1);
        }
      SHADOWS.set(id, c);
    }
    g.drawImage(SHADOWS.get(id), Math.round(x - wide / 2), Math.round(y - tall / 2));
  }
  // lift is how high it is above its own shadow
  const spr = (im, x, y, f = 1, lift = 0, wide = im.width * 0.74) => {
    x = Math.round(x - cam.x);
    y = Math.round(y - cam.y);
    if (wide) shadow(x, y, wide);
    if (f >= 0) return void g.drawImage(im, x - (im.width >> 1), y - lift - im.height + 2);
    g.save();
    g.translate(x, y - lift);
    g.scale(f < 0 ? -1 : 1, 1);
    g.drawImage(im, -(im.width >> 1), -im.height + 2);
    g.restore();
  };
  // How everybody has been moving: how far they've walked, which way, and when they last took a step. Their feet go by
  // how far they get, so nobody slides over the ground.
  const strides = new Map(),
    loners = new WeakMap(); // animals don't have names
  function strideOf(b, id = b.id) {
    const list = id ? strides : loners,
      at = id || b;
    let q = list.get(at);
    if (!q) {
      let n = 7;
      for (const k of String(id || Math.random())) n = (n * 31 + k.charCodeAt(0)) % 997;
      // own: something different for each one, so they don't all blink together
      q = { x: b.x, y: b.y, t: clock, far: 0, vx: 0, vy: 0, moved: -9, way: "s", own: n / 100, dust: 0 };
      list.set(at, q);
    }
    if (q.t === clock) return q;
    const dx = b.x - q.x,
      dy = b.y - q.y,
      d = Math.hypot(dx, dy),
      dt = Math.max(0.001, clock - q.t);
    if (d < 40 && dt < 0.5) {
      q.vx += (dx / dt - q.vx) * 0.25;
      q.vy += (dy / dt - q.vy) * 0.25;
      if (d > 0.04) {
        q.far += d;
        q.dust += d;
        q.moved = clock;
        if (Math.hypot(q.vx, q.vy) > 8)
          q.way = Math.abs(q.vy) > Math.abs(q.vx) * 1.25 ? (q.vy < 0 ? "u" : "d") : "s";
      }
    }
    Object.assign(q, { x: b.x, y: b.y, t: clock });
    return q;
  }
  const going = (q) => clock - q.moved < 0.09,
    stepOf = (q, n, each) => Math.floor(q.far / each) % n,
    // Standing around: breathing, and blinking now and then
    atEase = (q) => {
      const t = clock + q.own;
      return t % 4.3 < 0.14 ? POSE.blink : Math.sin(t * 2.1) > 0.45 ? POSE.breath : POSE.stand;
    };
  // Swinging something: slowly up, then down fast. hit runs every time it lands.
  function swing(q, every, hit) {
    const t = (clock + q.own) / every,
      n = Math.floor(t),
      part = t - n;
    if (part > 0.64 && q.hits !== n) {
      if (q.hits === n - 1) hit?.();
      q.hits = n;
    }
    const up = part > 0.64 ? 0 : part < 0.34 ? (part / 0.34) ** 0.7 : 1;
    return { n: up > 0.45 ? POSE.up : POSE.down, turn: 1.6 - up * 2, up };
  }
  // Whatever he's swinging, in both hands
  function drawHeld(b, im, { turn, up }) {
    const old = im === AXE;
    g.save();
    g.translate(Math.round(b.x - cam.x + b.f * 4), Math.round(b.y - cam.y - 4 - up * 5));
    g.scale(b.f < 0 ? -1 : 1, 1);
    if (im === STONE) {
      g.drawImage(im, -3, -5);
      return g.restore();
    }
    g.rotate(turn);
    g.scale(-1, 1); // the sharp side goes first
    if (!old) g.rotate(-Math.PI / 4);
    g.drawImage(im, old ? -5 : -3, old ? -13 : -13);
    g.restore();
  }
  // ---------- Little bits in the air ----------
  let motes = [],
    motesAt = 0;
  const seenHere = (x, y) =>
    x > cam.x - 20 && x < cam.x + cv.width + 20 && y > cam.y - 30 && y < cam.y + cv.height + 20;
  function mote(k, x, y, more = {}) {
    if (calm || motes.length > 170 || !seenHere(x, y)) return;
    motes.push({ k, x, y, vx: 0, vy: 0, left: 1, of: 1, floor: y, turn: Math.random() * 6, ...more });
  }
  const dust = (x, y, n = 1, col = "#d8c193") => {
    for (let i = 0; i < n; i++)
      mote("dust", x + rnd(-3, 3), y + rnd(-1, 1), {
        vx: rnd(-7, 7),
        vy: rnd(-9, -3),
        left: 0.5,
        of: 0.5,
        col,
      });
  };
  const chips = (x, y, n, cols = ["#e0b98a", "#b98a5a", "#8a5f39"]) => {
    for (let i = 0; i < n; i++)
      mote("chip", x, y, {
        vx: rnd(-46, 46),
        vy: rnd(-70, -25),
        left: 0.8,
        of: 0.8,
        floor: y + rnd(8, 14),
        col: cols[i % cols.length],
      });
  };
  const leaves = (x, y, n, col) => {
    for (let i = 0; i < n; i++)
      mote("leaf", x + rnd(-12, 12), y - rnd(14, 36), {
        vx: rnd(-4, 12),
        vy: rnd(9, 16),
        left: 3.4,
        of: 3.4,
        floor: y + rnd(-3, 8),
        col,
      });
  };
  function moveMotes() {
    const dt = between(clock - motesAt, 0, 0.06);
    motesAt = clock;
    for (const q of motes) {
      q.left -= dt;
      if (q.k === "chip") q.vy += 230 * dt;
      if (q.k === "leaf" && q.y < q.floor) q.x += Math.sin(clock * 3 + q.turn) * 14 * dt;
      if (q.k === "spark") q.x += Math.sin(clock * 6 + q.turn) * 9 * dt;
      if (q.y >= q.floor && q.vy > 0) q.vx = q.vy = 0;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    motes = motes.filter((q) => q.left > 0);
  }
  // Dust is under everybody, sparks are on top of the night, and everything else is in between
  function drawMotes(kinds) {
    for (const q of motes) {
      if (!kinds.includes(q.k)) continue;
      const x = Math.round(q.x - cam.x),
        y = Math.round(q.y - cam.y),
        part = q.left / q.of;
      if (q.k === "dust") {
        const r = 1 + Math.round((1 - part) * 2);
        g.globalAlpha = part * 0.55;
        g.drawImage(puff(r, q.col), x - r, y - r);
      } else if (q.k === "spark") {
        g.globalAlpha = Math.min(1, part * 2);
        g.fillStyle = part > 0.6 ? "#ffe48a" : part > 0.3 ? "#ff9d3c" : "#d9482a";
        g.fillRect(x, y, 1, 1);
      } else {
        const flat = q.k === "leaf" && Math.sin(clock * 5 + q.turn) > 0;
        g.globalAlpha = Math.min(1, part * 3);
        g.fillStyle = q.col;
        g.fillRect(x, y, flat ? 3 : 2, flat ? 1 : 2);
      }
    }
    g.globalAlpha = 1;
  }
  // Smoke goes up in puffs that get bigger and thinner
  function smoke(x, y, n = 5, a = 0.5, col = "#dfe3df", high = 44) {
    x -= cam.x;
    y -= cam.y;
    if (x < -40 || x > cv.width + 20 || y < -4 || y - high > cv.height) return;
    for (let i = 0; i < n; i++) {
      const t = (clock * 0.2 + i / n + (x + cam.x) * 0.013) % 1,
        r = 1 + Math.round(t * 3.4);
      g.globalAlpha = a * Math.min(1, t * 7) * (1 - t) ** 1.2;
      g.drawImage(
        puff(r, col),
        Math.round(x + Math.sin(t * 5 + i * 2) * (1 + t * 3) + t * t * 15) - r,
        Math.round(y - t * high) - r,
      );
    }
    g.globalAlpha = 1;
  }
  // ---------- The wind ----------
  // It comes in waves from the left, so you can see it go through the forest. 0 is hardly any.
  const gust = (x, y) =>
      calm
        ? 0
        : Math.sin(clock * 1.25 - x * 0.019 - y * 0.006) * 0.8 +
          Math.sin(clock * 0.43 - x * 0.0051 + 2) * 0.7 +
          (raining() ? 0.6 : 0),
    // Which of the four pictures of a plant to use
    leaned = (x, y) => between(Math.round(1.35 + gust(x, y)), 0, 3);
  // Nothing grows under a building
  let meadow = { id: "", list: [], at: -9 };
  function grassNow() {
    if (Math.abs(clock - meadow.at) < 0.5 && meadow.from === tufts) return meadow.list;
    meadow.at = clock;
    meadow.from = tufts;
    const flat = [
        ...S.patches.map((q) => [q, 27, 20]),
        ...S.spots.map((q) => [q, 25, 16]),
        ...S.huts.map((q) => [q, 24, 12]),
        ...[...S.stores, S.stall, S.stand, S.den && { x: DEN.x, y: DEN.y }]
          .filter((q) => q && !q.up)
          .map((q) => [q, q.x === DEN.x ? 58 : 25, 18]),
        ...[
          ...S.benches,
          ...S.looms,
          ...S.grounds,
          ...S.beds,
          ...S.sites.filter((q) => !q.at),
          ...ownFires(),
        ].map((q) => [q, 18, 11]),
        ...[...S.posts, ...S.mails, ...S.bells, ...S.lamps].map((q) => [q, 7, 6]),
      ],
      id = tufts.length + "|" + flat.map(([q]) => (q.x | 0) + "," + (q.y | 0)).join();
    if (meadow.id !== id)
      Object.assign(meadow, {
        id,
        list: tufts.filter(
          (t) => !flat.some(([q, w, h]) => Math.abs(t.x - q.x) < w && t.y > q.y - h && t.y < q.y + h * 0.7),
        ),
      });
    return meadow.list;
  }
  // ---------- Light ----------
  // The whole screen gets the colour of the sky, and every light takes some of the dark away again
  const sheet = document.createElement("canvas");
  function drawLight(vw, vh, air, spots) {
    if (sheet.width !== vw || sheet.height !== vh) Object.assign(sheet, { width: vw, height: vh });
    const q = sheet.getContext("2d");
    q.globalCompositeOperation = "source-over";
    q.fillStyle = `rgb(${air.map(Math.round).join(",")})`;
    q.fillRect(0, 0, vw, vh);
    q.globalCompositeOperation = "lighter";
    for (const o of spots) glowOn(q, o.x - cam.x, o.y - cam.y, o.r, o.a, o.col);
    g.globalCompositeOperation = "multiply";
    g.drawImage(sheet, 0, 0);
    g.globalCompositeOperation = "source-over";
  }
  const GLOWS = new Map();
  // A light that fades out towards the edge, and flickers a bit
  function glowOn(q, x, y, r, a, col = "250,164,92") {
    const size = r * (1 + 0.025 * Math.sin(clock * 9 + r + x) + 0.018 * Math.sin(clock * 23 + x));
    if (x < -size || y < -size || x > cv.width + size || y > cv.height + size) return;
    if (!GLOWS.has(col)) {
      const c = document.createElement("canvas"),
        p = c.getContext("2d"),
        ray = p.createRadialGradient(64, 64, 0, 64, 64, 64);
      c.width = c.height = 128;
      for (const [at, part] of [
        [0, 1],
        [0.22, 0.86],
        [0.5, 0.45],
        [0.75, 0.16],
        [1, 0],
      ])
        ray.addColorStop(at, `rgba(${col},${part})`);
      p.fillStyle = ray;
      p.fillRect(0, 0, 128, 128);
      GLOWS.set(col, c);
    }
    q.save();
    q.imageSmoothingEnabled = true;
    q.globalAlpha = Math.min(1, a);
    q.drawImage(GLOWS.get(col), x - size, y - size, size * 2, size * 2);
    q.restore();
  }
  // Big soft clouds go by, and this is the shade they make
  const CLOUD = (() => {
    const c = document.createElement("canvas"),
      q = c.getContext("2d");
    c.width = 300;
    c.height = 190;
    q.fillStyle = "#0c2a3a";
    for (let y = 0; y < 190; y++)
      for (let x = 0; x < 300; x++) {
        // Thick in the middle, and nothing at all at the edge of the picture
        const mid = Math.max(0, 1 - ((x - 150) / 148) ** 2 - ((y - 95) / 93) ** 2),
          n = mid * (0.55 + hills(x, y, 44, 301) + (hills(x, y, 16, 302) - 0.5) * 0.5);
        if (n < 0.34) continue;
        q.globalAlpha = n < 0.42 ? 0.045 : n < 0.52 ? 0.08 : 0.115;
        q.fillRect(x, y, 1, 1);
      }
    return c;
  })();
  function drawClouds(a) {
    if (a <= 0.02 || calm) return;
    g.globalAlpha = a;
    const wide = 540,
      tall = 400,
      at = clock * 7;
    for (let j = Math.floor((cam.y - 190) / tall); j * tall < cam.y + cv.height; j++)
      for (let i = Math.floor((cam.x - at - 440) / wide); i * wide + at < cam.x + cv.width; i++) {
        const x = i * wide + at + hash(i, j, 303) * 130,
          y = j * tall + hash(i, j, 304) * 200;
        g.drawImage(CLOUD, Math.round(x - cam.x), Math.round(y - cam.y));
      }
    g.globalAlpha = 1;
  }
  // ---------- Small lives ----------
  function drawButterflies(list, a) {
    if (a <= 0 || calm) return;
    list.forEach((t, i) => {
      if (
        !["sun", "daisy", "rose", "bell"].includes(t.k) ||
        (t.x * 7 + t.y * 3) % 9 > 1 ||
        !seenHere(t.x, t.y)
      )
        return;
      const s = clock * 0.55 + i,
        x = Math.round(t.x + Math.sin(s) * 17 + Math.sin(s * 3.1) * 5 - cam.x),
        y = Math.round(t.y - 13 + Math.cos(s * 1.3) * 7 + Math.sin(s * 5.3) * 3 - cam.y),
        open = Math.sin(clock * 17 + i) > -0.1;
      g.globalAlpha = a * 0.3;
      g.fillStyle = "#08201c";
      g.fillRect(x - 1, y + 13, 3, 1);
      g.globalAlpha = a;
      g.fillStyle = ["#ffffff", "#ffd257", "#ffa04d", "#9db4ff"][(t.x + t.y) % 4];
      if (open) {
        g.fillRect(x - 2, y - 1, 2, 2);
        g.fillRect(x + 1, y - 1, 2, 2);
        g.fillRect(x - 1, y + 1, 1, 1);
        g.fillRect(x + 1, y + 1, 1, 1);
      } else {
        g.fillRect(x - 1, y - 2, 1, 3);
        g.fillRect(x + 1, y - 2, 1, 3);
      }
      g.fillStyle = "#2b2233";
      g.fillRect(x, y - 1, 1, 3);
    });
    g.globalAlpha = 1;
  }
  // Fireflies, in the long grass on the forest's side
  function drawFireflies(list, a) {
    if (a <= 0 || calm) return;
    list.forEach((t, i) => {
      if ((!["long", "fern", "reed"].includes(t.k) || (t.x + t.y) % 3) && (t.x * 5 + t.y) % 11) return;
      if (!seenHere(t.x, t.y)) return;
      const s = clock * 0.5 + i * 2.3,
        on = Math.sin(s * 2.4) * a;
      if (on < 0.05) return;
      const x = Math.round(t.x + Math.sin(s) * 12 + Math.sin(s * 2.7) * 4 - cam.x),
        y = Math.round(t.y - 9 + Math.cos(s * 1.4) * 8 - cam.y);
      g.globalAlpha = on * 0.2;
      g.drawImage(puff(3, "#d9ff7a"), x - 3, y - 3);
      g.globalAlpha = on * 0.45;
      g.drawImage(puff(1, "#d9ff7a"), x - 1, y - 1);
      g.globalAlpha = on;
      g.fillStyle = "#fbffd0";
      g.fillRect(x, y, 1, 1);
    });
    g.globalAlpha = 1;
  }
  // A few birds cross the sky now and then, a long way up
  function drawBirds(a) {
    if (a <= 0 || calm) return;
    for (let k = 0; k < 2; k++) {
      const turn = clock / 34 + k * 0.5,
        n = Math.floor(turn),
        part = turn - n,
        way = hash(n, k, 311) > 0.5 ? 1 : -1,
        x0 = cam.x * 0.3 + X0 + (way > 0 ? -60 : X1 - X0 + 60) + way * part * (X1 - X0 + 160),
        y0 = 40 + hash(n, k, 312) * (HH - 120) + Math.sin(part * 9) * 14;
      for (let i = 0; i < 3 + ((hash(n, k, 313) * 3) | 0); i++) {
        const x = Math.round(x0 - way * ((i + 1) >> 1) * 12 - cam.x),
          y = Math.round(y0 + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 9 - cam.y),
          im = BIRD[[0, 1, 2, 1][Math.floor(clock * 8 + i * 1.3) % 4]];
        g.globalAlpha = a * 0.16;
        g.fillStyle = "#08201c";
        g.fillRect(x - 3, y + 34, 7, 1);
        g.fillRect(x - 1, y + 32, 2, 5);
        g.globalAlpha = a;
        g.save();
        g.translate(x, y);
        g.scale(way, 1);
        g.drawImage(im, -4, -3);
        g.restore();
      }
    }
    g.globalAlpha = 1;
  }
  // ---------- The river ----------
  // Light sliding along the water. Every row goes where the river bends.
  function slide(tile, pad, speed, off, skip) {
    const { width: w, height: h } = tile,
      wide = Math.min(w, RW + pad * 2),
      from = Math.max(0, cam.y),
      to = Math.min(HH, cam.y + cv.height);
    let y = from;
    while (y < to) {
      if (skip && Math.abs(y - BR) < 15) {
        y++;
        continue;
      }
      const x = riverX(y),
        sy = (((y - Math.floor(clock * speed)) % h) + h) % h;
      let n = 1;
      while (y + n < to && riverX(y + n) === x && sy + n < h && !(skip && Math.abs(y + n - BR) < 15)) n++;
      g.drawImage(tile, off, sy, wide, n, x - pad - cam.x, y - cam.y, wide, n);
      y += n;
    }
  }
  function drawRiver() {
    const left = riverX(cam.y + cv.height / 2) - cam.x;
    if (left > cv.width + 30 || left < -RW - 50) return;
    const over = flooded(),
      [light, dark] = over ? RIPPLES.flood : RIPPLES.calm,
      pad = over ? 9 : -3;
    slide(dark, pad, over ? 44 : 7, 12, !over);
    slide(light, pad, over ? 62 : 11, 0, !over);
    if (calm) return;
    // Foam along both banks, and a glint here and there
    if (!over) {
      g.fillStyle = "#dff3fa";
      for (let y = Math.max(0, cam.y); y < Math.min(HH, cam.y + cv.height); y++) {
        if (Math.abs(y - BR) < 16) continue;
        const a = Math.sin(y * 0.31 + clock * 1.7) + Math.sin(y * 0.087 - clock * 1.1);
        if (a > 0.75) g.fillRect(riverX(y) + (a > 1.4 ? 1 : 0) - cam.x, y - cam.y, 1, 1);
        if (a < -0.75) g.fillRect(riverX(y) + RW - 1 - (a < -1.4 ? 1 : 0) - cam.x, y - cam.y, 1, 1);
      }
    }
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) {
      const t = clock * 0.55 + i * 0.37,
        n = Math.floor(t),
        on = Math.sin((t - n) * 3.14),
        y = Math.floor(hash(i, n, 321) * HH),
        x = Math.round(riverX(y) + 7 + hash(i, n, 322) * (RW - 14) - cam.x);
      if (!over && Math.abs(y - BR) < 18) continue;
      const Y = y - cam.y;
      g.globalAlpha = on * 0.9;
      g.fillRect(x, Y, 1, 1);
      if (on > 0.6) {
        g.globalAlpha = (on - 0.6) * 1.6;
        g.fillRect(x - 1, Y, 3, 1);
        g.fillRect(x, Y - 1, 1, 3);
      }
    }
    g.globalAlpha = 1;
  }
  // A fire, and how far along it is. at: where it goes in the picture, which is somewhere else inside the den
  const drawPot = (f, at = f) => {
    const his = sewing?.at === f && !sewing.wait;
    drawFire(
      at.x,
      at.y,
      his ? sewing.t / sewing.of : f.left > 0 ? 1 - f.left / f.of : 0,
      his || inIt(f, "meat") > 0,
      doneIn(f, "cooked"),
    );
  };
  // A fire, with whatever is cooking or waiting on it
  function drawFire(wx, wy, done, cooking, ready = 0) {
    const x = (wx - cam.x) | 0,
      y = (wy - cam.y) | 0,
      box = (col, a, b, w, h) => {
        g.fillStyle = col;
        g.fillRect((x + a) | 0, (y + b) | 0, w, h);
      },
      stone = (a, b) => {
        box("#2e3634", a - 3, b - 2, 6, 5);
        box("#7b7f7c", a - 2, b - 1, 4, 3);
        box("#a9ada8", a - 2, b - 1, 3, 1);
        // The side by the fire glows
        box("#d98a55", a < 0 ? a + 1 : a - 2, b, 1, 1);
      };
    if (x < -60 || y < -60 || x > cv.width + 60 || y > cv.height + 60) return;
    g.globalAlpha = 0.5;
    box("#3a2c22", -9, -3, 19, 8);
    box("#3a2c22", -7, -4, 15, 10);
    g.globalAlpha = 1;
    for (const [a, b] of [
      [-6, -3],
      [0, -4],
      [6, -3],
      [-9, 0],
      [9, 0],
    ])
      stone(a, b);
    // Two logs, and the coals between them
    box("#2b1a12", -7, -1, 15, 4);
    box("#6b4630", -6, 0, 13, 2);
    box("#8a5f3c", -6, 0, 6, 1);
    box(Math.sin(clock * 5 + wx) > 0 ? "#ff8f35" : "#e2572b", -4, 0, 9, 1);
    const n = Math.floor(clock * 11 + wx) % FLAMES.length;
    g.drawImage(FLAMES[n], x - 8, y - 20);
    for (const [a, b] of [
      [-6, 3],
      [0, 4],
      [6, 3],
    ])
      stone(a, b);
    if (Math.random() < 0.05)
      mote("spark", wx + rnd(-4, 4), wy - 12, {
        vx: rnd(-3, 6),
        vy: rnd(-30, -16),
        left: 1.3,
        of: 1.3,
        floor: 1e6,
      });
    smoke(wx, wy - 17, 6, 0.42);
    if (!cooking && !ready) return;
    for (const a of [-11, 10]) {
      box("#22160f", a - 1, -16, 4, 18);
      box("#6b4630", a, -15, 2, 16);
      box("#8a5f3c", a, -15, 1, 16);
    }
    box("#22160f", -12, -15, 25, 4);
    box("#8a5f3c", -11, -14, 23, 2);
    g.drawImage(cooking && done < 0.6 ? MEAT : COOKED, x - 5, y - 17 + (Math.sin(clock * 2.3) > 0.6 ? 1 : 0));
    if (cooking) {
      box("#0a1613", -12, -25, 25, 5);
      box("#3a2c22", -11, -24, 23, 3);
      box("#ffcf8a", -11, -24, 23 * Math.max(0, Math.min(1, done)), 3);
      box("#fff0cf", -11, -24, 23 * Math.max(0, Math.min(1, done)), 1);
    }
  }
  // Something half built: the stones go down one at a time, then the branches
  // A little picture of what somebody is carrying
  const CARROT = new Image();
  CARROT.src = ICONS.carrot;
  const BITS = {
    branch: BRANCH,
    stone: STONE,
    flint: FLINT,
    berries: BERRIES,
    meat: MEAT,
    cooked: COOKED,
    log: LOG,
    board: BOARD,
    fur: FUR,
    bags: BAG,
    treat: TREAT,
    collar: COLLAR,
    pelt: PELT,
    bones: LITTLE_BONE,
    necklace: TOOTH,
    fang: FANG,
    beads: BEADS,
    cotton: COTTON,
    cloth: CLOTH,
    cseeds: COTTONSEEDS,
    shirt: SHIRT,
    vest: VEST,
    lantern: LAMP,
    carrot: CARROT,
    seeds: SEEDS,
  };
  Object.assign(BITS, TOOLPICS);
  // Something that's been caught, lying on its back. Once it's harvested, it's meat and fur.
  function drawBody(k, whole, n, f, wx, wy, bones = 0) {
    const x = Math.round(wx - cam.x),
      y = Math.round(wy - cam.y);
    if (!whole) {
      for (let i = 0; i < Math.min(2, f); i++) g.drawImage(FUR, x - 9 + i * 7, y - 9 + i * 2);
      for (let i = 0; i < Math.min(4, n); i++)
        g.drawImage(MEAT, x - 8 + [0, 6, 3, 9][i], y - 5 - [0, 1, 5, 4][i]);
      for (let i = 0; i < Math.min(2, bones); i++) g.drawImage(LITTLE_BONE, x - 2 + i * 6, y + 1 - i * 2);
      return;
    }
    const im = PREY[k][0];
    g.save();
    g.translate(x, y);
    g.scale(1, -1);
    g.drawImage(im, -(im.width >> 1), -1);
    g.restore();
  }
  // What he dropped: a few of each thing, next to each other
  function drawPile(q) {
    const bits = Object.entries(q.has).flatMap(([k, n]) =>
        Array.from({ length: Math.min(3, Math.ceil(n / 3)) }, () => BITS[k]),
      ),
      wide = Math.min(4, bits.length);
    g.fillStyle = "#0c201a55";
    g.beginPath();
    g.ellipse(q.x - cam.x, q.y - cam.y, 5 + wide * 3, 4, 0, 0, 6.3);
    g.fill();
    bits.slice(0, 8).forEach((im, i) => {
      const row = (i / 4) | 0;
      g.drawImage(
        im,
        Math.round(q.x - cam.x + ((i % 4) - (wide - 1) / 2) * 6 + row * 3 - im.width / 2),
        Math.round(q.y - cam.y - 3 - row * 5 - im.height / 2),
      );
    });
  }
  function drawCarry(b, dx, dy) {
    if (b.log)
      return g.drawImage(
        LOG,
        Math.round(b.x - cam.x + dx - LOG.width / 2),
        Math.round(b.y - cam.y + dy - LOG.height / 2),
      );
    if (!b.carry) return;
    // It goes in the bag, if there is one. Logs don't fit in there.
    if (b.bag && !b.carry.log) return;
    if (Object.keys(b.carry).filter((k) => PART[k]).length > 1)
      return drawBody(
        "rabbit",
        false,
        b.carry.meat ? 2 : 0,
        b.carry.fur ? 1 : 0,
        b.x + dx,
        b.y + dy + 4,
        b.carry.bones ? 1 : 0,
      );
    const im = BITS[b.carry.log ? "log" : Object.keys(b.carry)[0]];
    if (!im) return;
    g.drawImage(
      im,
      Math.round(b.x - cam.x + dx - im.width / 2),
      Math.round(b.y - cam.y + dy - im.height / 2),
    );
  }
  function drawCollar(b, small, hop = 0) {
    const x = Math.round(b.x - cam.x + b.f * (small ? 1 : b.lie ? 3 : 4)),
      y = Math.round(b.y - cam.y - (small ? 7 : b.lie ? 6 : 10) - hop);
    g.fillStyle = b.collar ? "#e24d8f" : b.fang ? "#5d3a20" : "#c2542f";
    g.fillRect(x - 1, y, 3, small ? 4 : 5);
    g.fillStyle = b.collar ? "#ff86b9" : b.fang ? "#a9794b" : "#e07a4f";
    g.fillRect(x - 1, y, 3, 1);
    if (b.fang) {
      // Three little bones, and the one in front hangs down
      const front = b.f > 0 ? x + 1 : x - 1;
      g.fillStyle = "#f7f4e6";
      g.fillRect(x, y + 1, 1, 2);
      g.fillRect(front, y + 2, 1, small ? 3 : 4);
      g.fillStyle = "#c9c4b0";
      g.fillRect(x, y + 3, 1, 1);
    }
    if (!b.collar) return;
    g.fillStyle = "#fff6c9";
    if (((clock * 5) | 0) % 3) g.fillRect(x, y + (((clock * 5) | 0) % 4), 1, 1);
    if (((clock * 2 + b.x) | 0) % 4 === 0) {
      g.fillRect(x + 3, y - 2, 1, 3);
      g.fillRect(x + 2, y - 1, 3, 1);
    }
  }
  function drawSnore(wx, wy) {
    for (let i = 0; i < 2; i++) {
      const t = (clock * 0.6 + i * 0.5) % 1,
        x = Math.round(wx - cam.x + 6 + t * 7),
        y = Math.round(wy - cam.y - 24 - t * 12);
      g.globalAlpha = 1 - t;
      g.fillStyle = "#fff";
      g.fillRect(x, y, 4, 1);
      g.fillRect(x + 2, y + 1, 1, 1);
      g.fillRect(x + 1, y + 2, 1, 1);
      g.fillRect(x, y + 3, 4, 1);
    }
    g.globalAlpha = 1;
  }
  // One carrot, from a dark bit of dirt to something you can pull out
  const blowing = (q) => Math.round(between(gust(q.x * 3, q.y), -1, 1.4));
  function clod(x, y) {
    g.fillStyle = "#54381f";
    g.fillRect(x - 4, y - 3, 9, 4);
    g.fillStyle = "#7d5836";
    g.fillRect(x - 3, y - 4, 7, 3);
    g.fillStyle = "#94693f";
    g.fillRect(x - 2, y - 4, 3, 1);
  }
  function drawCarrot(q, n) {
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y),
      w = blowing(q);
    clod(x, y);
    if (!n) return;
    const green = (list) =>
      list.forEach(([a, b, h, c]) => {
        g.fillStyle = ["#3f8f44", "#5fbf5a", "#8bdc73"][c];
        g.fillRect(x + a + (b < -6 ? w : 0), y + b, 1, h);
      });
    if (n === 1)
      return green([
        [0, -6, 3, 1],
        [-1, -7, 1, 2],
        [1, -7, 1, 2],
      ]);
    if (n === 2)
      return green([
        [0, -8, 5, 1],
        [-1, -7, 3, 0],
        [1, -7, 3, 0],
        [-2, -8, 2, 2],
        [2, -8, 2, 1],
      ]);
    green([
      [-1, -9, 6, 0],
      [1, -9, 6, 0],
      [0, -10, 7, 1],
      [-2, -10, 3, 1],
      [2, -10, 3, 1],
      [-3, -9, 2, 2],
      [3, -9, 2, 1],
      [0, -11, 1, 2],
      [-1, -11, 1, 2],
    ]);
    g.fillStyle = "#c96a22";
    g.fillRect(x - 2, y - 4, 5, 3);
    g.fillStyle = "#f28c3a";
    g.fillRect(x - 1, y - 4, 3, 3);
    g.fillStyle = "#ffb56b";
    g.fillRect(x - 1, y - 4, 1, 2);
  }
  function drawCotton(q, n) {
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y),
      w = blowing(q);
    clod(x, y);
    if (!n) return;
    g.fillStyle = "#4f8f4a";
    g.fillRect(x, y - 3 - n * 2, 1, n * 2);
    if (n > 1) {
      g.fillRect(x - 2, y - 5, 5, 1);
      g.fillStyle = "#7cb86a";
      g.fillRect(x - 3, y - 6, 2, 1);
      g.fillRect(x + 2, y - 6, 2, 1);
    }
    if (n < 3) return;
    for (const [a, b] of [
      [-3, -11],
      [1, -11],
      [-1, -9],
    ]) {
      g.fillStyle = "#c9c6ba";
      g.fillRect(x + a + w, y + b + 1, 4, 3);
      g.fillStyle = "#ffffff";
      g.fillRect(x + a + w, y + b, 3, 3);
    }
  }
  // Rows of dark dirt, with a light edge on top of each one
  function soil(x, y, w, h) {
    g.fillStyle = "#4f351f";
    g.fillRect(x - 1, y, w + 2, h);
    g.fillRect(x, y - 1, w, h + 2);
    g.fillStyle = "#74502f";
    g.fillRect(x, y, w, h);
    for (let b = 0; b < h; b += 9) {
      g.fillStyle = "#8a6239";
      g.fillRect(x, y + b, w, 1);
      g.fillStyle = "#614226";
      g.fillRect(x, y + Math.min(h - 2, b + 7), w, 2);
    }
    g.fillStyle = "#8a6239";
    for (let i = 0; i < w / 5; i++) g.fillRect(x + ((i * 37) % (w - 2)), y + 2 + ((i * 23) % (h - 4)), 2, 1);
  }
  // A little sign that says what goes in: orange for carrots, white for cotton, and nothing until he picks
  function drawSeedSign(x, y, at) {
    const k = seedOf(at);
    g.fillStyle = "#2b1c12";
    g.fillRect(x - 4, y - 9, 9, 8);
    g.fillRect(x - 1, y - 1, 3, 5);
    g.fillStyle = "#c08c55";
    g.fillRect(x - 3, y - 8, 7, 6);
    if (!k) return;
    g.fillStyle = k === "seeds" ? "#f0762e" : "#ffffff";
    g.fillRect(x - 1, y - 6, 3, 3);
    g.fillStyle = "#3f8f3c";
    g.fillRect(x, y - 7, 1, 1);
  }
  // His own, on a smaller bit of dirt
  function drawPatch(q, list = q.plots) {
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y);
    soil(x - 20, y - 9, 41, 25);
    list.forEach((n, i) => (grown(q, i) === "cotton" ? drawCotton : drawCarrot)(inPatch(q, i), n));
    if (S.patches.includes(q)) drawSeedSign(x - 19, y - 5, q);
  }
  // How far a guard post reaches
  function drawReach(q, col = "#ffe27a") {
    g.lineWidth = 1;
    g.setLineDash([5, 4]);
    g.strokeStyle = col;
    g.beginPath();
    g.arc(q.x - cam.x, q.y - cam.y, CFG.guard.reach, 0, 6.3);
    g.stroke();
    g.setLineDash([]);
  }
  // The field covers up the carrots that are painted on the map
  function drawFarm(L) {
    const F = S.farm,
      X = (x) => Math.round(x - cam.x),
      Y = (y) => Math.round(y - cam.y);
    soil(X(FIELD.x - 32), Y(FIELD.y - 18), 62, 34);
    plots.forEach((q, i) => (grown(F, i) === "cotton" ? drawCotton : drawCarrot)(q, F.plots[i]));
    if (S.farming) drawSeedSign(X(FIELD.x - 31), Y(FIELD.y - 13), F);
    // Chickens wander around next to it, and stay put at night
    for (let i = 0; i < F.hens; i++) {
      const t = sky() === "light" ? clock * 0.25 + i * 1.7 : i * 1.7,
        x = FIELD.x + 44 + Math.sin(t * 1.3 + i) * 13,
        y = FIELD.y + 8 + Math.cos(t + i * 2) * 11,
        up = sky() === "light",
        peck = Math.sin(clock * 0.9 + i * 2) > 0.3,
        n = !up ? 0 : peck ? (Math.sin(clock * 9 + i) > 0 ? 1 : 0) : Math.floor(clock * 6 + i) % 2 ? 2 : 3;
      L.push([y, () => spr(HEN[n], x, y, Math.cos(t * 1.3 + i) > 0 ? 1 : -1, 0, 8)]);
    }
  }
  // The stockpile: a square of branches with a stone on each corner, and everything that's inside
  // What's in storage, one picture for each slot it takes up. When there's more than fits on the shelves, whatever there's
  // the most of gives up its extra pictures first, so every kind of thing always shows.
  function stacksIn(has, most) {
    const kinds = KINDS.filter((k) => has[k] > 0),
      need = Object.fromEntries(kinds.map((k) => [k, slotsFor(k, has[k])])),
      show = Object.fromEntries(kinds.map((k) => [k, 1]));
    for (let n = kinds.length; n < most; n++) {
      const k = kinds
        .filter((q) => show[q] < need[q])
        .sort((a, b) => need[b] / show[b] - need[a] / show[a])[0];
      if (!k) break;
      show[k]++;
    }
    return kinds.flatMap((k) => Array(show[k]).fill(k));
  }
  // x, y: the top left corner. They fill up from the bottom shelf, like anybody would do it.
  function drawStacks(has, x, y, wide, tall, rows = 3) {
    const list = stacksIn(has, rows * 4),
      cols = Math.max(4, Math.ceil(list.length / rows)),
      each = wide / cols,
      high = tall / rows;
    g.imageSmoothingEnabled = false;
    list.forEach((k, i) => {
      const im = BITS[k],
        fit = Math.min(1, 10 / im.width, high / im.height),
        w = Math.max(1, Math.round(im.width * fit)),
        h = Math.max(1, Math.round(im.height * fit));
      g.drawImage(
        im,
        Math.round(x + ((i % cols) + 0.5) * each - w / 2),
        Math.round(y + tall - Math.floor(i / cols) * high - h),
        w,
        h,
      );
    });
  }
  // A storehouse, with three shelves
  function drawShed(q, has = {}) {
    spr(SHED, q.x, q.y);
    const x = Math.round(q.x - cam.x - SHED.width / 2) + 7,
      y = Math.round(q.y - cam.y - SHED.height) + 16;
    g.fillStyle = "#4a3120";
    g.fillRect(x, y, 34, 23);
    g.fillStyle = "#6b4a30";
    g.fillRect(x, y + 23, 34, 1);
    for (const n of [7, 15, 22]) {
      g.fillStyle = "#a67d4f";
      g.fillRect(x, y + n, 34, 1);
      g.fillStyle = "#33211a";
      if (n < 22) g.fillRect(x, y + n + 1, 34, 1);
    }
    drawStacks(has, x, y - 1, 34, 23);
  }
  function drawStore(wx, wy, done, has = {}) {
    const x = Math.round(wx - cam.x),
      y = Math.round(wy - cam.y),
      box = (c, a, b, w, h) => {
        g.fillStyle = c;
        g.fillRect(x + a, y + b, w, h);
      };
    box("#94743f", -20, -19, 41, 25);
    box("#a5854f", -19, -18, 39, 23);
    const log = (a, b, w, h) => {
      box("#22302d", a - 1, b - 1, w + 2, h + 2);
      box("#9a6b42", a, b, w, h);
      if (w > h) box("#6b4629", a, b + h - 1, w, 1);
      else box("#6b4629", a + w - 1, b, 1, h);
    };
    // The back and sides first, then what's inside, then the front
    if (done > 0.2) log(-17, -18, 35, 3);
    if (done > 0.4) log(-19, -16, 3, 19);
    if (done > 0.6) log(17, -16, 3, 19);
    if (done >= 1) {
      drawStacks(has, x - 16, y - 16, 33, 17);
    }
    if (done > 0.8) log(-17, 2, 35, 3);
    [
      [-18, -17],
      [18, -17],
      [-18, 3],
      [18, 3],
    ].forEach(([a, b], i) => {
      if (done * 5 <= i + 0.5) return;
      box("#22302d", a - 4, b - 4, 8, 7);
      box("#98a2a3", a - 3, b - 3, 6, 5);
      box("#c4cbcc", a - 3, b - 3, 4, 2);
    });
  }
  // A clearing with a flat log to sit on, and whatever he's working on in front of it
  const ragged = (b, wide) => hash(b, wide | 0, 411);
  function drawSpot(q, busy) {
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y),
      box = (c, a, b, w, h) => {
        g.fillStyle = c;
        g.fillRect(x + a, y + b, w, h);
      };
    for (let b = -11; b <= 12; b++)
      for (const [col, wide, tall] of [
        ["#8f7140", 22, 12],
        ["#b4925c", 20.5, 10.6],
        ["#c6a86f", 15, 7.5],
      ]) {
        const w = Math.round(
          wide * Math.sqrt(Math.max(0, 1 - (b / tall) ** 2)) + (ragged(b, wide) - 0.5) * 3,
        );
        if (Math.abs(b) < tall) box(col, -w, b + 1, w * 2 + 1, 1);
      }
    for (const [a, b] of [
      [-12, 6],
      [8, 8],
      [15, -3],
      [-15, -2],
      [3, 9],
    ])
      box("#94743f", a, b, 2, 1);
    // The seat
    box("#22302d", -9, -7, 19, 8);
    box("#9a6b42", -8, -6, 17, 6);
    box("#b98a5a", -8, -6, 17, 3);
    box("#6b4629", -8, -1, 17, 1);
    // Bits and pieces
    box("#8a9594", 13, 1, 4, 3);
    box("#b4bcbb", 13, 1, 3, 1);
    box("#8a5f39", -17, 1, 6, 1);
    box("#8a5f39", -15, 3, 5, 1);
    if (busy) {
      box("#a3713f", -6, 4, 12, 4);
      box("#c98a4f", -5, 4, 9, 2);
    }
  }
  const drawLoom = (q) =>
    g.drawImage(LOOM, Math.round(q.x - cam.x - LOOM.width / 2), Math.round(q.y - cam.y - LOOM.height + 2));
  // What's waiting at a station is on its left, and what's done is on its right
  function drawStock(q) {
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y) + 7,
      row = (o, at, way) =>
        Object.entries(o || {})
          .slice(0, 3)
          .forEach(([k, n], i) => {
            const im = BITS[k],
              size = Math.min(1, 11 / im.width, 9 / im.height),
              w = Math.round(im.width * size),
              h = Math.round(im.height * size);
            for (let j = 0; j < Math.min(3, Math.ceil(n / 2)); j++)
              g.drawImage(im, x + at + way * i * 11 - (w >> 1), y - h - j * 3, w, h);
          });
    g.imageSmoothingEnabled = false;
    row(q.has, -20, -1);
    row(q.out, 20, 1);
  }
  // One on the bottom for every two, like a little pyramid
  function drawLogs(q) {
    const n = Math.min(3, q.n),
      x = Math.round(q.x - cam.x - LOG.width / 2),
      y = Math.round(q.y - cam.y - LOG.height);
    for (let i = 0; i < n; i++) g.drawImage(LOG, x + [0, 5, 2][i] - (n > 1 ? 2 : 0), y + [0, 2, -4][i]);
  }
  function drawBench(q) {
    spr(BENCH, q.x, q.y);
    const x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y) - BENCH.height;
    const logs = inIt(q, "log"),
      busy =
        (sewing?.at === q && !sewing.wait) ||
        hands().some((b) => b.log && b.sn > 0 && busyNow(b) && benchFor(b) === q);
    if (logs || busy) g.drawImage(LOG, x - 9 + (busy ? Math.round(Math.sin(clock * 14)) : 0), y + 1);
    // More of them on the ground next to it
    for (let i = 0; i < Math.min(3, logs - 1); i++) g.drawImage(LOG, x - 27 + (i % 2) * 3, y + 15 - i * 4);
    for (let i = 0; i < Math.min(3, Math.ceil(doneIn(q, "board") / 4)); i++)
      g.drawImage(BOARD, x + 2, y + 2 - i * 2);
  }
  function drawBar(wx, wy, up, done) {
    const x = (wx - cam.x) | 0,
      y = (wy - cam.y - up) | 0;
    g.fillStyle = "#0a1613";
    g.fillRect(x - 13, y, 27, 5);
    g.fillRect(x - 14, y + 1, 29, 3);
    g.fillStyle = "#2a3a33";
    g.fillRect(x - 13, y + 1, 27, 3);
    const w = Math.round(27 * between(done, 0, 1));
    g.fillStyle = "#6fbf5f";
    g.fillRect(x - 13, y + 1, w, 3);
    g.fillStyle = "#b6ec9a";
    g.fillRect(x - 13, y + 1, w, 1);
  }
  function drawSite(wx, wy, done, kind) {
    if (kind === "spot") {
      g.globalAlpha = 0.35 + 0.6 * Math.min(1, done);
      drawSpot({ x: wx, y: wy });
      g.globalAlpha = 1;
      return drawBar(wx, wy, 18, done);
    }
    if (kind === "stock") {
      drawStore(wx, wy, Math.min(0.99, done));
      return drawBar(wx, wy, 32, done);
    }
    const im = {
      hut: HUT,
      stall: STALL,
      shed: SHED,
      lamp: LAMP,
      bed: BED,
      bench: BENCH,
      chair: ROCKER,
      post: POST,
      ground: GROUND,
      dock: DOCK,
      stand: STAND,
      loom: LOOM,
      den: MOUND,
      bunk: BUNK,
      bell: BELL,
      mailbox: MAILBOX,
      woodbed: WOODBED,
      furbed: BED,
      tree: TREE,
      table: TABLE,
      sculpture: SCULPTURE,
    }[kind];
    if (kind === "patch") {
      drawPatch(
        { x: wx, y: wy },
        Array.from({ length: Math.ceil(done * CFG.patch) }, () => 0),
      );
      return drawBar(wx, wy, 18, done);
    }
    if (kind === "bed") wy += 4;
    if (im) {
      // Goes up from the ground
      const h = Math.max(3, Math.round(im.height * Math.min(1, done))),
        x = Math.round(wx - cam.x - im.width / 2),
        y = Math.round(wy - cam.y);
      g.globalAlpha = 0.25;
      g.drawImage(im, x, y - im.height + 1);
      g.globalAlpha = 1;
      g.drawImage(im, 0, im.height - h, im.width, h, x, y - h + 1, im.width, h);
      return drawBar(wx, wy, im.height + 5, done);
    }
    const x = (wx - cam.x) | 0,
      y = (wy - cam.y) | 0,
      ring = [
        [-9, 0],
        [-6, 3],
        [0, 4],
        [6, 3],
        [8, 0],
        [6, -3],
        [-6, -3],
      ];
    // Cleared ground, so you can see it from far away
    g.fillStyle = "#94743f";
    g.fillRect(x - 13, y - 5, 27, 11);
    g.fillStyle = "#a5854f";
    g.fillRect(x - 12, y - 6, 25, 11);
    ring.forEach(([a, b], i) => {
      const down = done * 10 > i;
      g.fillStyle = down ? "#22302d" : "#7d6234";
      g.fillRect(x + a - 3, y + b - 2, 6, 5);
      if (!down) return;
      g.fillStyle = "#c4cbcc";
      g.fillRect(x + a - 2, y + b - 1, 4, 3);
    });
    if (done > 0.7) spr(BRANCH, wx, wy + 1);
    drawBar(wx, wy, 18, done);
  }
  // Choosing a spot: how far you can reach, and where it would go
  function drawPlacing() {
    const me = boy(),
      ok = !problem(placing),
      x = placing.x - cam.x,
      y = placing.y - cam.y;
    g.lineWidth = 1;
    g.setLineDash([4, 4]);
    g.strokeStyle = "#f1f7e8aa";
    g.beginPath();
    g.arc(me.x - cam.x, me.y - cam.y, CFG.placeRange, 0, 6.3);
    g.stroke();
    g.setLineDash([]);
    if (placing.k === "post") drawReach(placing);
    // Planting: show which posts would cover it
    if (placing.k === "patch") for (const q of S.posts) drawReach(q);
    g.fillStyle = ok ? "#8fd07a77" : "#e2512f88";
    g.beginPath();
    const im = {
        hut: HUT,
        stall: STALL,
        shed: SHED,
        lamp: LAMP,
        bed: BED,
        bench: BENCH,
        chair: ROCKER,
        post: POST,
        ground: GROUND,
        dock: DOCK,
        stand: STAND,
        den: MOUND,
        bunk: BUNK,
        bell: BELL,
        mailbox: MAILBOX,
        woodbed: WOODBED,
        furbed: BED,
        tree: TREE,
        table: TABLE,
        sculpture: SCULPTURE,
      }[placing.k],
      wide =
        {
          stock: 27,
          hut: 30,
          stall: 27,
          lamp: 9,
          bed: 17,
          patch: 24,
          post: 11,
          ground: 21,
          dock: 14,
          stand: 27,
          shed: 30,
          spot: 22,
          loom: 22,
        }[placing.k] || 15;
    g.ellipse(x, y + (placing.k === "patch" ? 4 : wide > 20 ? -6 : 0), wide, wide * 0.65, 0, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.75;
    if (im) spr(im, placing.x, placing.y);
    else if (placing.k === "stock") drawStore(placing.x, placing.y, 0.99);
    else if (placing.k === "spot") drawSpot(placing);
    else if (placing.k === "loom") drawLoom(placing);
    else if (placing.k === "patch") drawPatch(placing, Array(CFG.patch).fill(0));
    else drawFire(placing.x, placing.y, 0, false);
    g.globalAlpha = 1;
  }
  // The hill in the forest, with light in the door at night if there's a fire on
  function drawMound() {
    spr(MOUND, DEN.x, DEN.y + 17, 1, 0, 104);
    const x = Math.round(DEN.x - cam.x),
      y = Math.round(DEN.y + 17 - cam.y);
    if (!denFires().length) return;
    g.fillStyle = `rgba(255,150,60,${0.35 + 0.1 * Math.sin(clock * 9)})`;
    g.fillRect(x - 11, y - 23, 22, 22);
    // Smoke, out of a hole in the roof
    smoke(DEN.x + 19, DEN.y + 17 - 53, 6, 0.5);
  }
  // What somebody with two legs is doing, when it isn't walking
  const sawWork = new WeakMap(); // how far each building was the last time somebody looked
  function handwork(p, q) {
    if (going(q) || p.carry) return null;
    if (p.cut > 0 && busyNow(p)) return "low";
    if (p.sn > 0 && busyNow(p))
      return p.log ? "saw" : p.mat ? "make" : p.crop ? "hoe" : p.tree != null ? "chop" : "low";
    if (p.job !== "craft") return null;
    for (const site of S.sites) {
      if (site.at || dist(site, p) > 30) continue;
      const was = sawWork.get(site);
      if (!was || was.work !== site.work) sawWork.set(site, { work: site.work, at: was ? clock : -9 });
      if (clock - sawWork.get(site).at < 0.4) return "make";
    }
    return null;
  }
  // One of their pictures, and where their feet and hands go
  function posture(p, q, what, look) {
    const way = p.f || 1;
    if (what === "low") return [look.s[POSE.low[Math.floor((clock + q.own) * 3) % 2]]];
    if (what === "saw") {
      const n = Math.floor((clock + q.own) * 7) % 2;
      if (n && Math.random() < 0.2) chips(p.x + way * 12, p.y - 9, 1, ["#e8c48e", "#cfa066"]);
      return [look.s[POSE.down], null, n * way];
    }
    const every = what === "make" ? 0.62 : 0.85,
      s = swing(q, every, () => {
        if (what === "chop") chips(p.x + way * 14, p.y - 8, 5);
        else if (what === "hoe") chips(p.x + way * 10, p.y - 1, 3, ["#8a6239", "#6b4a2e"]);
        else dust(p.x + way * 11, p.y - 3, 1);
      }),
      tool = what === "make" ? STONE : TOOLPICS[p.tool] || (what === "chop" ? AXE : null);
    return [look.s[s.n], tool && (() => drawHeld(p, tool, s)), 0];
  }
  const kickUp = (b, q, each = 15) => {
    if (q.dust < each) return;
    q.dust = 0;
    if (!raining() && dusty(b.x, b.y)) dust(b.x - Math.sign(q.vx) * 4, b.y, 1);
  };
  // Everybody in the village, and anybody else on two legs
  // The shop somebody is standing behind, if they're the one selling. They get drawn right at the counter.
  function atCounter(b) {
    const q =
      !b.mv &&
      shopOf(
        SIDES.find((side) => shopOf(side) && (b.id === "boy" ? vend?.side === side : clerkAt(side) === b)),
      );
    return q && Math.abs(b.x - q.x) < 16 && b.y < q.y && b.y > q.y - 26 ? q : null;
  }
  function drawPerson(p) {
    const q = strideOf(p),
      look = lookOf(p),
      tired =
        (p.id === "hauler" && S.haulOff === S.day && !p.mv && !p.mate) || !awake(p) || (p.mate && p.lie);
    if (onGround(p)) return drawAsleep(p);
    if (tired) {
      // Flat on his back, on top of everything he owns
      const im = look.s[POSE.blink];
      shadow(p.x - cam.x, p.y - cam.y + 2, 20, 7);
      g.save();
      g.translate((p.x - cam.x) | 0, (p.y - cam.y) | 0);
      g.rotate(-Math.PI / 2);
      g.drawImage(im, -8, -(im.width >> 1));
      g.restore();
      return drawSnore(p.x - 10, p.y + 6);
    }
    const walks = going(q),
      what = handwork(p, q);
    let way = "s",
      im,
      extra = null,
      nudge = 0;
    if (what) [im, extra, nudge = 0] = posture(p, q, what, look);
    else if (walks) {
      way = q.way;
      im = look[way][POSE.walk[stepOf(q, 4, 6)]];
      kickUp(p, q);
    } else {
      // They turn around after standing there for a bit, so you can see their face
      const since = clock - q.moved;
      way = p.carry || p.mate || since < 1.4 ? (q.way === "u" && since > 1.4 ? "d" : q.way) : "d";
      if ((clock * 0.11 + q.own) % 1 < 0.3 && way === "d") way = "s";
      im = look[way][atEase(q)];
    }
    if (p.tool && !extra) drawTool(p, -p.f * 6, -im.height + 13);
    spr(im, p.x + nudge, p.y, way === "s" ? p.f : 1, 0, 11);
    extra?.();
    if (p.neck && way !== "u") drawNeck(p, im);
    drawAngler(p);
    if (merchant(p) && !S.running && S.stall && !walks && sky() === "light" && S.awake !== S.day)
      drawSnore(p.x, p.y);
    drawCarry(p, p.f * 7, -9);
    if (p.cut > 0 && busyNow(p)) drawBar(p.x, p.y, 30, p.cut / p.cutOf);
  }
  function drawBoy(b) {
    const q = strideOf(b, "boy"),
      me = lookOf({ ...b, id: "boy" }, !!S.bag);
    if (rocking || (lying && inside && !down && !hutIn)) return;
    if (lying) {
      const im = lookOf({ ...b, id: "boy" }, false).s[POSE.blink];
      shadow(b.x - cam.x, b.y - cam.y + 2, 20, 7);
      g.save();
      g.translate((b.x - cam.x) | 0, (b.y - cam.y) | 0);
      g.rotate(-Math.PI / 2);
      g.drawImage(im, -7, -9);
      g.restore();
      return;
    }
    if (sitting) {
      // The same picture with his legs tucked away
      const look = lookOf({ ...b, id: "boy" }, false);
      if (!look.sit) {
        look.sit = document.createElement("canvas");
        Object.assign(look.sit, { width: SIT.width, height: SIT.height });
        look.sit.getContext("2d").drawImage(look.s[0], 0, 0);
      }
      return spr(look.sit, b.x, b.y, b.f, 0, 13);
    }
    const at = carving
        ? S.bodies.find((o) => o.id === carving.id) || b
        : working || grab || usingA("bench") || (chop && trees[chop.i]),
      f = at ? (at.x < b.x ? -1 : 1) : b.f,
      him = { ...b, f };
    let im,
      way = "s",
      extra = null,
      nudge = 0;
    const stands = usingA("bench") || usingA("fire");
    if (grab || carving || (sewing && !stands))
      im = me.s[POSE.low[Math.floor(clock * (sewing ? 2.4 : 4)) % 2]];
    else if (usingA("bench") && !sewing.wait) {
      nudge = (Math.floor(clock * 7) % 2) * f;
      im = me.s[POSE.down];
      if (nudge && Math.random() < 0.2) chips(b.x + f * 12, b.y - 9, 1, ["#e8c48e", "#cfa066"]);
    } else if (working || wreck || chop) {
      const s = swing(q, chop ? 0.62 : 0.5, () => {
        if (!chop) return dust(b.x + f * 11, b.y - 3, 2);
        const t = trees[chop.i];
        chips(t.x - f * 3, t.y - 7, 6);
        leaves(t.x, t.y, 2, leafTone(t));
        hitAt = clock;
      });
      im = me.s[s.n];
      extra = () => drawHeld(him, chop || wreck ? TOOLPICS[S.tools?.axe] || AXE : STONE, s);
    } else if (b.mv || going(q)) {
      way = faceY;
      im = me[way][b.mv || going(q) ? POSE.walk[stepOf(q, 4, 6)] : 0];
      kickUp(b, q);
    } else {
      way = faceY;
      im = me[way][atEase(q)];
    }
    spr(im, b.x + nudge, b.y, at || way === "s" ? f : 1, 0, 12);
    extra?.();
    if (b.neck && way !== "u") drawNeck(b, im);
    if (wreck) drawBar(b.x, b.y, 38, wreck.t / CFG.wreck);
  }
  let hitAt = -9; // the last time his axe hit
  const leafTone = (t) => (isOak(t) ? (t.k > 1 ? "#9ecb66" : "#5cab53") : "#37855c"),
    // The forest is pines. On the village's side, most trees are round.
    isOak = (t) => t.k > 0 && t.x > riverX(t.y) + RW / 2;
  function drawWolf(b) {
    const a = ART[b.id],
      q = strideOf(b),
      small = a.a.height < 16,
      up = napping(b) ? S.nap.up : 0,
      t = clock + q.own,
      walks = going(q) && !b.lie;
    let im = a.a;
    if (howlT > 0) im = a.howls[Math.floor(t * 1.6) % 3 ? 1 : 0];
    else if (b.lie) {
      const out = napping(b) || sky() === "dark",
        breath = Math.sin(t * (out ? 1.3 : 1.9)) > 0.25 ? 1 : 0;
      im = a.lies[out ? 2 + breath : t % 5 < 0.25 ? 4 : t % 3.7 < 0.13 ? 2 : breath];
    } else if (walks) {
      im = a.walk[stepOf(q, a.walk.length, small ? 4 : 5.5)];
      if (Math.hypot(q.vx, q.vy) > 45) kickUp(b, q, 18);
    } else if (dist(b, boy()) < 42 && !b.flee)
      // Happy to see him
      im = [a.a, a.wag[0], a.wag[1], a.wag[0]][Math.floor(t * 8) % 4];
    else im = a.idle[t % 4.1 < 0.14 ? 2 : t % 6.3 > 6.1 ? 3 : Math.sin(t * 2) > 0.4 ? 1 : 0];
    const hop = im.hop || 0;
    spr(im, b.x, b.y - up, b.f, 0, small ? 13 : 21);
    if (up) drawSnore(b.x, b.y - up);
    const x = (b.x - cam.x) | 0,
      y = (b.y - cam.y - a.a.height - 4) | 0;
    drawCarry(b, b.f * (small ? 8 : 12), (small ? -5 : -7) - hop);
    if (b.vest) drawVest(b, small, up + hop);
    if (b.collar || b.fang || b.dog) drawCollar(b, small, hop);
    if (b.bag) {
      const bx = Math.round(b.x - cam.x - b.f * 2),
        by2 = Math.round(b.y - cam.y - (small ? 9 : 12) - hop + (b.lie ? 3 : 0));
      const [dark, light] = {
        bags: ["#8a4b2c", "#c98a4f"],
        clothbag: ["#c9b98f", "#f7f2e4"],
        toolbag: ["#5f7f4c", "#93b67c"],
      }[bagKind(b)];
      if (toolOf(b)) drawTool(b, -b.f * 3, (small ? -14 : -17) - hop + (b.lie ? 3 : 0));
      g.fillStyle = "#22302d";
      g.fillRect(bx - 4, by2 - 1, 8, 7);
      g.fillStyle = dark;
      g.fillRect(bx - 3, by2, 6, 5);
      g.fillStyle = light;
      g.fillRect(bx - 3, by2, 6, 2);
      g.fillStyle = "#ffd97a";
      g.fillRect(bx - 1, by2 + 2, 2, 1);
    }
    if (lesson?.includes(b.id) && !likesFire(b)) drawBar(b.x, b.y, a.a.height + 6, b.fire);
    if (b.cut > 0 && busyNow(b)) drawBar(b.x, b.y, a.a.height + 6, b.cut / b.cutOf);
    else if (b.sn > 0 && busyNow(b) && !b.mv && (b.tr || b.goal)) {
      g.fillStyle = "#0a1613";
      g.fillRect(x - 9, y, 18, 3);
      g.fillStyle = "#8fd07a";
      g.fillRect(x - 8, y + 1, ((16 * b.sn) / (b.goal ? CFG.gather : CFG.sniff)) | 0, 1);
    }
  }
  // A wolf who runs a shop stands on its back legs, with its front paws up on the counter
  const clerkTime = (b) => clock + strideOf(b).own,
    // It leans in a little when somebody is standing there
    buyer = (q) => [boy(), ...S.people].some((o) => o.y > q.y && o.y < q.y + 34 && Math.abs(o.x - q.x) < 26);
  function drawClerk(b, q) {
    const { look } = ART[b.id].counter,
      t = clerkTime(b),
      busy = buyer(q),
      im = look[t % 3.9 < 0.14 ? 1 : howlT > 0 || (busy && t % 5 < 3) ? 2 : t % 6.3 > 6.05 ? 3 : 0],
      small = im.height < 16,
      x = Math.round(q.x - cam.x) - (im.width >> 1),
      // Breathing, and everybody's paws stay where they are
      y =
        Math.round(q.y - cam.y) - 11 - im.height + (small ? 2 : 3) - (busy || Math.sin(t * 2) > 0.3 ? 1 : 0);
    g.drawImage(im, x, y);
    const mid = Math.round(q.x - cam.x),
      neck = y + (small ? 10 : 13);
    if (b.vest) {
      g.fillStyle = "#f1ead9";
      g.fillRect(mid - 5, neck + 1, 10, 6);
      g.fillStyle = "#d8455f";
      for (let i = -4; i < 5; i += 4) g.fillRect(mid + i, neck + 1, 1, 6);
    }
    if (b.collar || b.fang || b.dog) {
      g.fillStyle = b.collar ? "#e24d8f" : b.fang ? "#5d3a20" : "#c2542f";
      g.fillRect(mid - 4, neck, 8, 2);
      g.fillStyle = b.collar ? "#ff86b9" : b.fang ? "#a9794b" : "#e07a4f";
      g.fillRect(mid - 4, neck, 8, 1);
      if (b.fang) {
        g.fillStyle = "#f7f4e6";
        for (const [dx, h] of [
          [-3, 2],
          [-1, 3],
          [1, 2],
        ])
          g.fillRect(mid + dx, neck + 1, 1, h);
      }
      if (b.collar && ((clock * 5) | 0) % 3) {
        g.fillStyle = "#fff6c9";
        g.fillRect(mid - 4 + (((clock * 5) | 0) % 8), neck, 1, 1);
      }
    }
  }
  function drawPaws(b, q) {
    const { paw, look } = ART[b.id].counter,
      t = clerkTime(b),
      wide = look[0].height < 16 ? 6 : 8,
      // Two quick taps now and then, if somebody is taking too long
      tap = buyer(q) && t % 4 < 0.5 && ((t * 8) | 0) % 2 ? 1 : 0,
      x = Math.round(q.x - cam.x),
      y = Math.round(q.y - cam.y) - 14;
    g.drawImage(paw, x - wide - 2, y);
    g.drawImage(paw, x + wide - 5, y - tap);
  }
  // A deer or a rabbit: running, eating, or listening
  function drawPrey(k, p, afraid) {
    const q = strideOf(p),
      t = clock + q.own,
      list = PREY[k];
    let im = list[0],
      lift = 0;
    if (going(q)) {
      if (k === "rabbit") {
        const part = (q.far / 21) % 1;
        im = list[part < 0.3 ? 1 : part < 0.72 ? 2 : 3];
        lift = Math.round(Math.sin(part * Math.PI) * 5);
      } else im = list[1 + stepOf(q, 6, 7)];
      kickUp(p, q, 16);
    } else if (k === "rabbit") im = list[t % 3.1 < 0.35 ? 4 : 0];
    else if (!afraid && t % 9 < 5.5) im = list[Math.sin(t * 7) > 0 ? 7 : 8];
    else im = list[t % 2.3 < 0.2 ? 9 : 0];
    spr(im, p.x, p.y, p.f, lift, k === "rabbit" ? 9 : 19);
  }
  // Over somebody's shoulder, or sticking out of a backpack
  function drawTool(b, dx, dy) {
    const im = TOOLPICS[b.tool],
      x = Math.round(b.x - cam.x + dx),
      y = Math.round(b.y - cam.y + dy);
    g.save();
    g.translate(x, y);
    g.scale(-b.f, 1);
    g.drawImage(im, -8, -8);
    g.restore();
  }
  // Human clothes: a linen shirt, a belt and trousers, on top of whatever they look like. Every pose gets its own, so the
  // sleeves go where the arms are.
  const LINEN = { c: "#f6eedd", d: "#d8caab", t: "#4a7fc1", b: "#6b4629", y: "#ffd97a" },
    TROUSERS = [
      ["#4b6a9b", "#3a5580"],
      ["#5f7d4c", "#4a643b"],
      ["#8a4f45", "#6d3c35"],
      ["#6c5687", "#54426b"],
    ],
    tailored = new Map();
  function tailor(im, plain, pose, legs) {
    const c = document.createElement("canvas"),
      q = c.getContext("2d"),
      // A bag makes the picture bigger, and covers some of the shirt
      dx = (im.width - plain.width) >> 1,
      dy = im.height - plain.height,
      read = (o) => o.getContext("2d").getImageData(0, 0, o.width, o.height),
      was = read(plain),
      now = read(im),
      at = (o, x, y) => o.data.slice((y * o.width + x) * 4, (y * o.width + x) * 4 + 4).join();
    c.width = im.width;
    c.height = im.height;
    q.drawImage(im, 0, 0);
    const ink = at(was, 0, 0) && ["22,34,32,255", "0,0,0,0"],
      skin = "220,160,122,255",
      shoes = ["93,64,48,255", "69,46,34,255"],
      raised = "220,160,123,255",
      far = "181,125,88,255";
    for (let y = 7; y < was.height; y++)
      for (let x = 0; x < was.width; x++) {
        const px = at(was, x, y);
        if (px.endsWith(",0") || ink.includes(px) || shoes.includes(px) || at(now, x + dx, y + dy) !== px)
          continue;
        let col = null;
        if (px === raised) col = LINEN.c;
        else if (y < 8) continue;
        else if (y > 12) col = legs[(pose === "s" ? px === far : x > 7) ? 1 : 0];
        else if (px === skin)
          // Sleeves, down to the wrist
          col = y < 11 ? LINEN.d : null;
        else if (y === 12) col = LINEN.b;
        else if (pose === "s") col = x < 5 || (y === 11 && x < 9) ? LINEN.d : LINEN.c;
        else col = x < 4 || x > 9 || y === 11 ? LINEN.d : LINEN.c;
        if (pose === "d") {
          if (y === 8 && (x === 6 || x === 7)) col = "#dca07a";
          if ((y === 8 && (x === 5 || x === 8)) || (y === 9 && (x === 6 || x === 7))) col = LINEN.t;
          if (y === 10 && x === 6) col = LINEN.d;
          if (y === 12 && (x === 6 || x === 7)) col = LINEN.y;
        } else if (pose === "s" && y === 8 && x > 7) col = LINEN.t;
        else if (pose === "s" && y === 12 && x > 7) col = LINEN.y;
        else if (pose === "u" && y === 8 && x > 4 && x < 9) col = LINEN.t;
        if (!col) continue;
        q.fillStyle = col;
        q.fillRect(x + dx, y + dy, 1, 1);
      }
    return c;
  }
  // For the little pictures in the menus: one of its own in human clothes, or whether they're wearing fur ones
  function faceFor(b) {
    if (!b.human || !b.shirt) return !!b.pelt;
    const look = lookOf(b, false);
    return (look.face ||= look.d[0].toDataURL());
  }
  // What somebody looks like in whatever they're wearing
  function lookOf(p, bag = !!p.bag) {
    const set = sprites(p.id, bag, p.pelt);
    if (!p.shirt) return set;
    const id = p.id + bag,
      old = tailored.get(id);
    if (old?.set === set) return old.now;
    const plain = sprites(p.id, false),
      legs = p.id === "boy" ? TROUSERS[0] : TROUSERS[[...p.id].reduce((a, k) => a + k.charCodeAt(0), 0) % 4],
      now = Object.fromEntries(
        ["d", "u", "s"].map((pose) => [
          pose,
          set[pose].map((im, n) => tailor(im, plain[pose][n], pose, legs)),
        ]),
      );
    tailored.set(id, { set, now });
    return now;
  }
  // Right under the chin
  function drawNeck(b, im) {
    const x = Math.round(b.x - cam.x),
      y = Math.round(b.y - cam.y) - im.height + 9;
    g.fillStyle = b.neck === "collar" ? "#e24d8f" : "#f1f7e8";
    if (b.neck === "collar") {
      g.fillRect(x - 3, y, 6, 2);
      g.fillStyle = "#ffe27a";
      g.fillRect(x - 1, y + 1, 2, 2);
    } else if (b.neck === "beads")
      for (const [i, c] of [
        [-3, "#e8b04a"],
        [-1, "#d9594c"],
        [1, "#5aa3c9"],
      ]) {
        g.fillStyle = c;
        g.fillRect(x + i, y + (i === -1 ? 1 : 0), 2, 2);
      }
    else {
      // On a dark string, so it shows up on white clothes
      g.fillStyle = "#3a2a20";
      g.fillRect(x - 4, y, 7, 2);
      g.fillRect(x - 2, y + 2, 3, 1);
      g.fillStyle = "#f1f7e8";
      for (const i of [-3, -1, 1]) g.fillRect(x + i, y + (i === -1 ? 1 : 0), 1, 2);
    }
  }
  // Around the middle of a wolf, with two little sleeves
  function drawVest(b, small, up) {
    const w = small ? 7 : 10,
      h = small ? 4 : 6,
      x = Math.round(b.x - cam.x - w / 2 - b.f * 2),
      y = Math.round(b.y - cam.y - up - (small ? 7 : b.lie ? 7 : 10));
    g.fillStyle = "#22302d";
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = "#f1ead9";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#d8455f";
    for (let i = 2; i < w; i += 4) g.fillRect(x + i, y, 1, h);
    g.fillStyle = "#cfc3a4";
    g.fillRect(x, y + h - 1, w, 1);
    if (b.lie) return;
    const leg = b.f > 0 ? x + w - 3 : x;
    g.fillStyle = "#22302d";
    g.fillRect(leg - 1, y + h, 5, 4);
    g.fillStyle = "#f1ead9";
    g.fillRect(leg, y + h, 3, 3);
  }
  // Curled up, whether that's in the pile or in bed
  function drawAsleep(p) {
    const im = lookOf(p, false).s[POSE.blink];
    shadow(p.x - cam.x, p.y - cam.y + 2, 20, 7);
    g.save();
    g.translate(Math.round(p.x - cam.x), Math.round(p.y - cam.y));
    g.rotate(-Math.PI / 2);
    g.drawImage(im, -8, -(im.width >> 1));
    g.restore();
    drawSnore(p.x - 10, p.y + 6);
  }
  // ---------- The weaving shop ----------
  // A towel, a blanket or a shirt, in its own colors
  function drawGood(k, steps, x, y) {
    const box = (c, ...b) => {
        g.fillStyle = c;
        g.fillRect(x + b[0], y + b[1], b[2], b[3]);
      },
      col = (i) => DYE[steps[i]] || DYE.red;
    if (k === "towel") {
      box("#22302d", 0, 0, 12, 14);
      box(col(0)[0], 1, 1, 10, 12);
      box(col(0)[1], 1, 10, 10, 1);
    } else if (k === "blanket") {
      box("#22302d", 0, 0, 16, 14);
      for (let i = 0; i < 4; i++) box(col(i % 2)[0], 1, 1 + i * 3, 14, 3);
    } else {
      box("#22302d", 3, 0, 12, 15);
      box("#22302d", 0, 1, 18, 7);
      box(col(0)[0], 4, 1, 10, 13);
      box(col(1)[0], 1, 2, 3, 5);
      box(col(1)[0], 14, 2, 3, 5);
      for (let i = 0; i < 3; i++) box(col(2)[0], 8, 4 + i * 3, 2, 2);
    }
  }
  function drawThread(c, x, y) {
    g.fillStyle = "#22302d";
    g.fillRect(x - 5, y - 5, 10, 10);
    g.fillStyle = DYE[c][0];
    g.fillRect(x - 4, y - 4, 8, 8);
    g.fillStyle = DYE[c][1];
    g.fillRect(x - 4, y - 1, 8, 1);
    g.fillRect(x - 4, y + 2, 8, 1);
  }
  function drawShop() {
    const vw = cv.width,
      vh = cv.height,
      me = boy(),
      R = SHOP,
      rx = Math.round((R.w - vw) / 2),
      ry = cv.width * sc < 640 ? -Math.min(Math.max(8, vh - R.h - 100), 40) : Math.round((R.h - vh) / 2),
      L = [];
    cam.x = AWAY + rx;
    cam.y = ry;
    const X = (x) => Math.round(x - rx),
      Y = (y) => Math.round(y - ry),
      bar = (x, y, w, part, c = "#8fd07a") => {
        g.fillStyle = "#0a1613";
        g.fillRect(X(x), Y(y), w, 4);
        g.fillStyle = part < 0.3 ? "#e2512f" : c;
        g.fillRect(X(x) + 1, Y(y) + 1, Math.round((w - 2) * Math.max(0, Math.min(1, part))), 2);
      };
    g.fillStyle = "#0b1110";
    g.fillRect(0, 0, vw, vh);
    g.drawImage(SHOPPIC, X(0), Y(0));
    // How long until dusk
    bar(3, 0, R.w - 6, (CFG.evening - S.t) / (CFG.evening - shop.from), "#ffe27a");
    R.seats.forEach((q, i) => {
      const his = shop.own && i === 1,
        seat = shop.seats[i],
        m = his ? shop.loom : null;
      L.push([
        q.y - 8,
        () => {
          g.drawImage(LOOM, X(q.x - 19), Y(q.y - 40));
          // What's on the loom so far
          const rows = his
            ? [...(m?.done || []), ...(m?.c ? [m.c] : [])]
            : [COLORS[(i + ((clock / 9) | 0)) % 3]];
          rows.forEach((c, n) => {
            const full = his && n === rows.length - 1 && m?.c ? m.work / CFG.city.weave : his ? 1 : 0.7;
            g.fillStyle = DYE[c][0];
            g.fillRect(X(q.x - 13), Y(q.y - 34 + n * 6), Math.round(26 * full), 6);
          });
        },
      ]);
      if (!his)
        L.push([
          q.y,
          () => {
            const p = inShop(q);
            // Turned around when she wants something, and busy at the loom when she doesn't
            spr(
              seat.c
                ? sprites("weaver" + i, false).d[clock % 3 < 0.14 ? POSE.blink : 0]
                : sprites("weaver" + i, false).u[[1, 3][((clock * 3 + i) | 0) % 2]],
              p.x,
              p.y,
              1,
              0,
              12,
            );
          },
        ]);
      if (!shop.own && seat.c)
        L.push([
          999,
          () => {
            const x = X(q.x),
              y = Y(q.y - 50);
            g.fillStyle = "#22302d";
            g.fillRect(x - 10, y - 9, 20, 18);
            g.fillRect(x - 2, y + 9, 4, 3);
            g.fillStyle = "#fffdf6";
            g.fillRect(x - 9, y - 8, 18, 16);
            drawThread(seat.c, x, y - 1);
            bar(q.x - 10, q.y - 66, 20, seat.left / CFG.city.call);
          },
        ]);
    });
    for (const q of R.baskets) L.push([q.y, () => g.drawImage(BASKETS[q.c], X(q.x - 12), Y(q.y - 10))]);
    // The orders on the wall
    if (shop.own)
      shop.orders.forEach((o, i) => {
        const x = 6 + i * 60,
          m = shop.loom?.id === o.id ? shop.loom : null;
        L.push([
          998,
          () => {
            g.globalAlpha = o.other ? 0.45 : 1;
            g.fillStyle = m ? "#ffe27a" : "#22302d";
            g.fillRect(X(x), Y(5), 56, 34);
            g.fillStyle = "#fffdf6";
            g.fillRect(X(x + 1), Y(6), 54, 32);
            drawGood(o.k, o.steps, X(x + 5), Y(10));
            o.steps.forEach((c, n) => {
              drawThread(c, X(x + 31 + (n % 3) * 9), Y(17));
              if (m && n < m.done.length) {
                g.fillStyle = "#22302d";
                g.fillRect(X(x + 28 + n * 9), Y(24), 7, 2);
              }
            });
            if (!o.made) bar(x + 3, 32, 50, o.left / o.of);
            g.globalAlpha = 1;
          },
        ]);
      });
    const at = inShop(shop);
    L.push([
      shop.y,
      () => {
        drawBoy({ ...me, ...at });
        const h = shop.hand;
        if (h?.c) drawThread(h.c, X(shop.x + me.f * 9), Y(shop.y - 12));
        else if (h) drawGood(h.k, h.steps, X(shop.x - 8), Y(shop.y - 44));
        if (shop.loom?.c && !me.mv && byShop(R.seats[1], 34))
          drawBar(at.x, at.y, 40, shop.loom.work / CFG.city.weave);
      },
    ]);
    for (const [, paint] of L.sort((a, b) => a[0] - b[0]))
      try {
        paint();
      } catch (e) {
        g.globalAlpha = 1;
        oops(e);
      }
    if (touch && !talking && !menu && !fading) drawStick(vh);
    drawFloats();
  }
  // ---------- Inside a hut ----------
  // Whoever lives here, as a place on the map
  const hostAt = () => ({
    x: boy().x + HUTROOM.home.x - hutIn.x,
    y: boy().y + HUTROOM.home.y - hutIn.y,
  });
  function drawHut() {
    const vw = cv.width,
      vh = cv.height,
      me = boy(),
      R = HUTROOM,
      q = abode(hutIn.h),
      p = host(),
      rx = R.w <= vw ? Math.round((R.w - vw) / 2) : 0,
      ry = cv.width * sc < 640 ? -Math.min(vh - 60, Math.round(60 / sc)) : Math.round((R.h - vh) / 2),
      L = [];
    cam.x = Math.round(me.x - hutIn.x) + rx;
    cam.y = Math.round(me.y - hutIn.y) + ry;
    const at = (o) => ({ x: cam.x - rx + o.x, y: cam.y - ry + o.y }),
      art = { woodbed: WOODBED, oldbed: WOODBED, tree: TREE, table: TABLE, sculpture: SCULPTURE },
      night = gloom();
    g.fillStyle = "#0b1110";
    g.fillRect(0, 0, vw, vh);
    g.drawImage(HUTPIC, -rx, -ry);
    // Dark outside the window, too
    g.fillStyle = `rgba(10,16,62,${0.75 * night})`;
    g.fillRect(62 - rx, 12 - ry, 20, 12);
    for (const s of ["bed", "fire", "left", "right"]) {
      const k = q.has[s],
        o = at(R[s]);
      const site = S.sites.find((c) => c.at?.h === hutIn.h && c.at.s === s);
      if (site) {
        L.push([o.y - 1, () => drawSite(o.x, o.y + 8, site.work / RECIPES[site.k].work, site.k)]);
        continue;
      }
      if (k === "furbed")
        g.drawImage(BED, Math.round(R[s].x - rx - BED.width / 2), Math.round(R[s].y - ry - 4));
      else if (k === "fire") L.push([o.y, () => drawFire(o.x, o.y, 0, false)]);
      // A bed is always under whoever is standing on it
      else if (k) L.push([["woodbed", "oldbed"].includes(k) ? -1e4 : o.y, () => spr(art[k], o.x, o.y + 8)]);
      else {
        g.fillStyle = "#96703f88";
        g.beginPath();
        g.ellipse(R[s].x - rx, R[s].y + 2 - ry, 13, 7, 0, 0, 6.3);
        g.fill();
      }
    }
    const bed = at(R.bed);
    if (p)
      L.push(
        sky() !== "light"
          ? [bed.y + 2, () => drawAsleep({ ...p, x: bed.x + 9, y: bed.y + 3 })]
          : [
              at(R.home).y,
              () => {
                const o = at(R.home),
                  q = strideOf({ ...o, id: p.id + "|home" }),
                  im = lookOf(p).s[atEase(q)];
                spr(im, o.x, o.y, hutIn.x < R.home.x ? -1 : 1, 0, 11);
                if (p.neck) drawNeck({ ...p, ...o }, im);
                if (taleOf(p) && !talking) drawBubble(o.x, o.y - 26 + Math.sin(clock * 3) * 1.2);
              },
            ],
      );
    L.push(
      lying ? [bed.y + 3, () => drawBoy({ ...me, x: bed.x + 6, y: bed.y + 3 })] : [me.y, () => drawBoy(me)],
    );
    for (const [, paint] of L.sort((a, b) => a[0] - b[0]))
      try {
        paint();
      } catch (e) {
        g.globalAlpha = 1;
        oops(e);
      }
    const warmth = q.has.fire === "fire",
      spots = [{ ...at({ x: 72, y: 52 }), r: 66, a: 0.35 * (1 - night), col: "255,246,220" }];
    if (warmth) spots.push({ ...at({ x: R.fire.x, y: R.fire.y - 6 }), r: 116, a: 0.35 + 0.55 * night });
    drawLight(
      vw,
      vh,
      [232, 224, 214].map((v, i) => v + ([88, 92, 138][i] - v) * night),
      spots,
    );
    if (warmth) {
      g.globalCompositeOperation = "lighter";
      glowOn(g, R.fire.x - rx, R.fire.y - 8 - ry, 54, 0.1 + 0.12 * night, "255,120,40");
      g.globalCompositeOperation = "source-over";
    }
    if (sewing) drawBar(me.x, me.y, 38, sewing.t / sewing.of);
    if (touch && !talking && !menu && !placing && !fading) drawStick(vh);
    drawFloats();
  }
  // ---------- Inside the den ----------
  function drawDen() {
    const vw = cv.width,
      vh = cv.height,
      fit = (size, view, at) =>
        size <= view
          ? Math.round((size - view) / 2)
          : Math.max(0, Math.min(size - view, Math.round(at - view / 2))),
      // The part of the room you can see
      rx = fit(ROOM.w, vw, down.x),
      // On a phone, the buttons need the bottom half of the screen
      ry = vw < ROOM.w ? -Math.min(vh - 60, Math.round(48 / sc)) : fit(ROOM.h, vh, down.y),
      { f } = down,
      { fire, bunk } = floor(),
      deeper = S.sites.find((q) => q.k === "floor"),
      all = denSpots(),
      last = f === S.den.floors.length - 1,
      L = [];
    // Everything else is drawn from the map's point of view, so the camera goes where the room would be
    cam.x = Math.round(DOOR.x - down.x) + rx;
    cam.y = Math.round(DOOR.y - down.y) + ry;
    const at = (p) => ({ x: cam.x - rx + p.x, y: cam.y - ry + p.y }),
      flat = (im, p) =>
        g.drawImage(im, Math.round(p.x - rx - im.width / 2), Math.round(p.y - ry - im.height / 2));
    g.fillStyle = "#0b1110";
    g.fillRect(0, 0, vw, vh);
    g.drawImage(ROOMS[f ? 1 : 0], -rx, -ry);
    if (f) flat(LADDER, { x: ROOM.up.x, y: ROOM.up.y - 18 });
    if (!last) flat(HOLE, ROOM.down);
    else if (deeper) {
      g.globalAlpha = 0.35 + 0.65 * Math.min(1, deeper.work / RECIPES.floor.work);
      flat(HOLE, ROOM.down);
      g.globalAlpha = 1;
      const q = at(ROOM.down);
      drawBar(q.x, q.y, 16, deeper.work / RECIPES.floor.work);
    }
    // Where the fire goes
    if (!fire) {
      const { x, y } = ROOM.fire;
      g.fillStyle = "#6f4e30";
      g.beginPath();
      g.ellipse(x - rx, y - ry, 13, 7, 0, 0, 6.3);
      g.fill();
    }
    for (const q of S.beds) if (q.f === f) flat(BED, ROOM.spots[q.s]);
    if (placing)
      for (const i of openSpots()) {
        const p = ROOM.spots[i];
        g.fillStyle = i === placing.s ? "#8fd07a99" : "#f1f7e833";
        g.beginPath();
        g.ellipse(p.x - rx, p.y - ry, 16, 8, 0, 0, 6.3);
        g.fill();
        g.globalAlpha = 0.75;
        if (i === placing.s) flat(BED, p);
        g.globalAlpha = 1;
      }
    for (const site of S.sites) {
      if (site.at?.f !== f) continue;
      const p = at(sitePlace(site.at));
      L.push([
        p.y - 4,
        () => drawSite(p.x, p.y + (site.k === "bunk" ? 14 : 0), site.work / RECIPES[site.k].work, site.k),
      ]);
    }
    const bed = at(ROOM.bunk);
    if (bunk) L.push([-1e4, () => spr(BUNK, bed.x, bed.y + 14)]);
    if (fire) L.push([at(ROOM.fire).y, () => drawPot(fire, at(ROOM.fire))]);
    for (const w of roomies()) {
      const p = at(ROOM.spots[all[w.id].s]);
      L.push([p.y + 3, () => (w.human ? drawAsleep : drawWolf)({ ...w, x: p.x, y: p.y + 4 })]);
      if (taleOf(w) && !talking) L.push([1e4, () => drawBubble(p.x, p.y - 14 + Math.sin(clock * 3) * 1.2)]);
    }
    // In bed, only his head sticks out
    const abed = lying && bunk;
    if (abed)
      L.push([
        bed.y + 1,
        () => {
          const im = BOY.d[0];
          g.drawImage(
            im,
            0,
            0,
            im.width,
            13,
            Math.round(bed.x - cam.x - im.width / 2),
            Math.round(bed.y - cam.y - 17),
            im.width,
            13,
          );
        },
      ]);
    else L.push([DOOR.y, () => drawBoy(boy())]);
    for (const [, paint] of L.sort((a, b) => a[0] - b[0]))
      try {
        paint();
      } catch (e) {
        g.globalAlpha = 1;
        oops(e);
      }
    // It's never very bright in there. A fire helps a lot.
    const night = Math.max(gloom(), f ? 0.7 : 0);
    const spots = [];
    if (fire) spots.push({ ...at({ x: ROOM.fire.x, y: ROOM.fire.y - 6 }), r: 128, a: 0.62 + 0.3 * night });
    if (!f && gloom() < 0.9)
      spots.push({ ...at(ROOM.door), r: 84, a: 0.6 * (1 - gloom()), col: "255,240,200" });
    drawLight(
      vw,
      vh,
      [196, 184, 178].map((v, i) => v + ([92, 92, 128][i] - v) * night),
      spots,
    );
    if (fire) {
      g.globalCompositeOperation = "lighter";
      const p = at(ROOM.fire);
      glowOn(g, p.x - cam.x, p.y - 8 - cam.y, 58, 0.12 + 0.1 * night, "255,120,40");
      g.globalCompositeOperation = "source-over";
    }
    if (sewing && !usingA("fire")) drawBar(DOOR.x, DOOR.y, 38, sewing.t / sewing.of);
    if (touch && !talking && !menu && !placing && !fading) drawStick(vh);
    drawFloats();
  }
  // How high the river is: 0 is normal, and 1 is over the bridge. It creeps up in the days before.
  let tideAt = 0;
  function tideNow() {
    const F = S.flood,
      n = F && !F.up ? floodIn() : 9,
      goal = F?.up ? 1 : n <= 4 ? 0.55 - n * 0.1 : 0;
    tideAt += (goal - tideAt) * 0.02;
    if (Math.abs(goal - tideAt) < 0.01 || Math.abs(goal - tideAt) > 0.9) tideAt = goal;
    return tideAt;
  }
  function drawHigh() {
    const n = tideNow();
    if (n <= 0) return;
    const over = flooded(),
      wide = n * 11;
    for (let y = Math.max(0, cam.y); y < Math.min(HH, cam.y + cv.height); y++) {
      if (!over && Math.abs(y - BR) < 11) continue;
      const lap = Math.sin(y / 11 + clock * 1.3) * 1.6 + Math.sin(y / 4.3 - clock * 2.1),
        x = Math.round(riverX(y) - wide - lap - cam.x),
        w = Math.round(RW + 2 * wide + 2 * lap);
      // Foam, then shallow, then deep and brown from everything it took along
      g.fillStyle = "#d8eaf0";
      g.fillRect(x - 1, y - cam.y, w + 2, 1);
      g.fillStyle = "#86a9b6";
      g.fillRect(x + 1, y - cam.y, w - 2, 1);
      g.fillStyle = "#5b8699";
      g.fillRect(x + 4, y - cam.y, w - 8, 1);
      g.fillStyle = "#4a7489";
      g.fillRect(x + 11, y - cam.y, w - 22, 1);
    }
    if (!over) return;
    // The tops of the posts are all that's left of the bridge
    const bx = riverX(BR) - cam.x;
    for (const [x, y] of [
      [-9, -9],
      [RW + 5, -9],
      [-9, 11],
      [RW + 5, 11],
    ]) {
      g.fillStyle = "#cfe3ea";
      g.fillRect(bx + x - 1, BR + y - cam.y, 7, 1);
      g.fillStyle = "#5d3d2a";
      g.fillRect(bx + x, BR + y - 5 - cam.y, 5, 5);
      g.fillStyle = "#a9794b";
      g.fillRect(bx + x + 1, BR + y - 5 - cam.y, 3, 4);
    }
    // Things float by
    for (let i = 0; i < 4; i++) {
      const y = ((i * 173 + clock * 40) % (HH + 40)) - 20,
        x = riverX(y) + 12 + ((i * 29) % (RW - 26)) + Math.sin(clock + i) * 3;
      g.fillStyle = "#6b4a2c";
      g.fillRect(Math.round(x - cam.x), Math.round(y - cam.y), 9 + i * 2, 2);
      g.fillStyle = "#8a6238";
      g.fillRect(Math.round(x - cam.x) + 1, Math.round(y - cam.y), 6 + i * 2, 1);
    }
  }
  // It rains while the water is up, and the day before
  function drawRain() {
    if (!raining()) return;
    const w = cv.width,
      h = cv.height;
    // Near drops are long and bright, far ones are short and pale
    for (const [n, long, fast, col] of [
      [(w * h) / 620, 4, 230, "rgba(190,214,232,0.3)"],
      [(w * h) / 1300, 9, 340, "rgba(220,236,247,0.5)"],
    ]) {
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const v = fast + ((i * 37) % 70),
          y = (i * 71 + clock * v) % (h + 14),
          x = (i * 113 - clock * v * 0.2 - cam.x) % w,
          at = x < 0 ? x + w : x;
        for (let k = 0; k < long; k += 2) g.fillRect(Math.round(at - k * 0.2), (y - 8 + k) | 0, 1, 2);
      }
    }
    // Little crowns where they land
    for (let cy = Math.floor(cam.y / 26); cy * 26 < cam.y + h; cy++)
      for (let cx = Math.floor(cam.x / 26); cx * 26 < cam.x + w; cx++) {
        const t = clock * 2.1 + hash(cx, cy, 331) * 7,
          n = Math.floor(t),
          part = t - n;
        if (part > 0.5) continue;
        const x = Math.round(cx * 26 + hash(cx, n, 332 + cy) * 26 - cam.x),
          y = Math.round(cy * 26 + hash(cy, n, 333 + cx) * 26 - cam.y),
          out = part < 0.2 ? 1 : 2;
        g.globalAlpha = 1 - part * 1.7;
        g.fillStyle = "#e6f3f8";
        g.fillRect(x - out, y - (part < 0.3 ? 1 : 2), 1, 1);
        g.fillRect(x + out, y - (part < 0.3 ? 1 : 2), 1, 1);
        if (part < 0.25) g.fillRect(x, y, 1, 1);
      }
    g.globalAlpha = 1;
  }
  const gaze = { x: 0, y: 0, at: 0 };
  const faded = new Map(); // how see-through each tree and building is right now
  function draw() {
    if (down) return drawDen();
    if (hutIn) return drawHut();
    if (shop) return drawShop();
    const me = boy(),
      vw = cv.width,
      vh = cv.height;
    // The camera looks a little ahead of him, and takes its time to get there
    const his = strideOf(me, "boy"),
      dt = between(clock - gaze.at, 0, 0.1),
      ease = 1 - Math.exp(-dt * 1.9),
      ahead = !calm && going(his) && !placing;
    gaze.at = clock;
    gaze.x += ((ahead ? between(his.vx * 0.3, -18, 18) : 0) - gaze.x) * ease;
    gaze.y += ((ahead ? between(his.vy * 0.22, -11, 11) : 0) - gaze.y) * ease;
    cam.x = between(Math.round(me.x - vw / 2) + Math.round(gaze.x), X0, X1 - vw);
    // On a phone, the buttons take up the bottom, so he stands a little above the middle
    const lift = vw * sc < 640 ? Math.round(48 / sc) : 0;
    cam.y = between(Math.round(me.y - 8 + lift - vh / 2) + Math.round(gaze.y), 0, HH - vh);
    if (vw > X1 - X0) cam.x = (X0 + X1 - vw) >> 1;
    if (vh > HH) cam.y = (HH - vh) >> 1;
    g.fillStyle = "#1c4a3c";
    g.fillRect(0, 0, vw, vh);
    g.drawImage(ground, -cam.x, -cam.y);
    for (const s of strips)
      if (s.x < cam.x + vw && s.x + STRIP > cam.x) g.drawImage(s.c, s.x - cam.x, -cam.y);
    // The stream at the top. It runs into the river, so it starts there.
    if (cam.y < BROOK.h) {
      const from = Math.max(riverX(8) + RW - 5, cam.x),
        to2 = Math.min(cam.x + vw, X1);
      if (to2 > from)
        for (const [a, b, tall] of [
          [from, Math.min(to2, riverX(20) + RW + 2), 21],
          [Math.max(from, riverX(20) + RW + 2), to2, BROOK.h],
        ])
          if (b > a) g.drawImage(BROOKPIC, a - BROOK.x, 0, b - a, tall, a - cam.x, -cam.y, b - a, tall);
      // This one runs to the left
      if (to2 > from && cam.y < 24)
        for (const [tile, speed] of [
          [RIPPLES.calm[1], 7],
          [RIPPLES.calm[0], 11],
        ])
          for (
            let x = Math.floor((from + clock * speed) / 96) * 96 - Math.floor(clock * speed);
            x < to2;
            x += 96
          ) {
            const a = Math.max(x, from),
              b = Math.min(x + 96, to2);
            for (const [u, v] of [
              [a, Math.min(b, NORTH - 13)],
              [Math.max(a, NORTH + 13), b],
            ])
              if (v > u) g.drawImage(tile, u - x, 0, v - u, 21, u - cam.x, -cam.y, v - u, 21);
          }
    }
    drawHigh();
    drawRiver();
    moveMotes();
    for (const q of drift) if (!q.held) drawDrift(q, driftX(q), q.y);
    for (const q of S.patches) if (Math.abs(q.x - me.x) < vw) drawPatch(q);
    for (const q of S.spots)
      if (Math.abs(q.x - me.x) < vw)
        drawSpot(q, sewing?.at === q || hands().some((b) => b.mat && dist(b, q) < 9));
    // Standing next to a guard post shows what it protects
    for (const q of S.posts) if (dist(q, me) < 40) drawReach(q);
    // The little beds, under everybody
    for (const p of S.den ? [] : S.beds)
      g.drawImage(BED, Math.round(p.x - cam.x - BED.width / 2), Math.round(p.y - cam.y - BED.height + 5));
    g.globalAlpha = clear("track");
    for (const t of g.globalAlpha ? trails : [])
      t.marks.forEach((m, i) => {
        if (i > t.i || dist(m, me) > 105 + me.track * 25) return;
        const x = (m.x - cam.x) | 0,
          y = (m.y - cam.y) | 0,
          n = t.marks[i + 1] || m,
          now = i === t.i,
          a = Math.atan2(n.y - m.y, n.x - m.x),
          dot = (along, across, w, h) =>
            g.fillRect(
              (x + Math.cos(a) * along - Math.sin(a) * across) | 0,
              (y + Math.sin(a) * along * 0.8 + Math.cos(a) * across) | 0,
              w,
              h,
            );
        g.fillStyle = now ? "#3b2a18" : "#3b2a1866";
        for (let k = -1; k < 2; k++) {
          const at = k * 12;
          if (!canTell(t.k)) {
            // Just marks in the dirt, until you're good enough to read them
            dot(at - 3, 2, 2, 2);
            dot(at + 3, -2, 2, 2);
          } else if (t.k === "deer") {
            // Split hooves, one in front of the other
            for (const [along, across] of [
              [-3, 3],
              [3, -3],
            ]) {
              dot(at + along, across - 1.5, 2, 3);
              dot(at + along, across + 1.5, 2, 3);
            }
          } else {
            // Two long back feet, then two little front ones
            dot(at + 2, 2.5, 4, 2);
            dot(at + 2, -2.5, 4, 2);
            dot(at - 4, 1, 1, 1);
            dot(at - 6, -1, 1, 1);
          }
        }
        if (now && ((clock * 2) | 0) % 2) {
          g.fillStyle = "#ffe27a";
          g.fillRect(x - 1, y - 13, 2, 5);
          g.fillRect(x - 1, y - 7, 2, 2);
        }
      });
    g.globalAlpha = 1;
    const part = (from, to) => Math.max(0, Math.min(1, (S.t - from) / (to - from))),
      dawn = part(CFG.firstLight, CFG.dayLength),
      dark = gloom();
    const L = [],
      full = [...layout("forest"), ...layout("village")],
      inPlace = (id) => full.find((q) => q.id === id)?.has || {};
    const on = (x, y) => x > cam.x - 40 && x < cam.x + vw + 40 && y > cam.y - 30 && y < cam.y + vh + 60;
    const folk2 = [...S.beings, ...S.people, ...S.kin, ...S.bodies].filter(
      (o) => !(o.human && seated(o)) && on(o.x, o.y),
    );
    drawMotes(["dust"]);
    // Something goes see-through when anybody is behind it. It takes a moment.
    const see = (id, hides, low) => {
      const was = faded.get(id) ?? 1,
        now = was + ((hides ? low : 1) - was) * Math.min(1, dt * 9);
      if (now > 0.995) faded.delete(id);
      else faded.set(id, now);
      return now > 0.995 ? 1 : now;
    };
    // Grass bends out of the way of everybody's feet
    const grass = grassNow(),
      feet = [...folk2, ...inSight().filter((p) => on(p.x, p.y))];
    for (const t of grass) {
      if (!on(t.x, t.y)) continue;
      const by = feet.find((o) => Math.abs(o.x - t.x) < 8 && Math.abs(o.y - t.y) < 5);
      L.push([
        t.y,
        () =>
          g.drawImage(
            TUFTS[t.k][by ? (by.x < t.x ? 3 : 0) : leaned(t.x, t.y)],
            t.x - 7 - cam.x,
            t.y - 12 - cam.y,
          ),
      ]);
    }
    trees.forEach((t, i) => {
      if (t.gone || !on(t.x, t.y)) return;
      const cut = S.cut[i] === S.day;
      if (!cut) shadow(t.x + 4 - cam.x, t.y + 3 - cam.y, 30, 11);
      L.push([
        t.y + 3,
        () => {
          if (cut) return spr(STUMP, t.x, t.y + 3, 1, 0, 11);
          const hides = folk2.some((o) => o.y < t.y && o.y > t.y - 36 && Math.abs(o.x - t.x) < 13),
            since = clock - hitAt,
            hit = chop?.i === i && since < 0.3,
            wind = gust(t.x, t.y);
          g.globalAlpha = see(t, hides, 0.45);
          spr(
            (isOak(t) ? OAKS[t.k - 1] : PINES[t.k])[
              hit ? (Math.sin(since * 60) > 0 ? 3 : 0) : leaned(t.x, t.y)
            ],
            t.x,
            t.y + 3,
            1,
            0,
            0,
          );
          g.globalAlpha = 1;
          if (wind > 1.25 && Math.random() < 0.004) leaves(t.x, t.y, 1, leafTone(t));
          if (chop?.i === i) drawBar(t.x, t.y, 50, chop.t / CFG.chop);
        },
      ]);
    });
    if (S.farm) drawFarm(L);
    if (S.bone) L.push([S.bone.y, () => spr(BONE, S.bone.x, S.bone.y)]);
    for (const d of raid)
      L.push([
        d.y,
        () => {
          g.globalAlpha = Math.max(0, seen(d));
          drawPrey("deer", d, false);
          g.globalAlpha = 1;
        },
      ]);
    // A building goes see-through when somebody is behind it, the same as a tree
    const building = (im, q, panes = [], warm = false) => {
      const hides = folk2.some(
        (o) => o.y < q.y - 5 && o.y > q.y - im.height - 2 && Math.abs(o.x - q.x) < im.width / 2 + 3,
      );
      if (im.width > 40) shadow(q.x + 2 - cam.x, q.y - cam.y, im.width * 0.98, 11);
      g.globalAlpha = see(q, hides, 0.45);
      spr(im, q.x, q.y, 1, 0, im.width > 40 ? 0 : im.width);
      // Somebody's home, so the windows are warm
      if (warm && dark > 0.15)
        for (const [x, y, w, h] of panes) {
          const X = Math.round(q.x - cam.x) + x,
            Y = Math.round(q.y - cam.y) + y;
          g.globalAlpha = Math.min(1, dark * 1.6) * (hides ? 0.5 : 1);
          g.fillStyle = "#ffca6a";
          g.fillRect(X, Y, w, h);
          g.fillStyle = "#fff0b8";
          g.fillRect(X, Y, w, h >> 1);
          g.fillStyle = "#7a4a2a";
          g.fillRect(X + (w >> 1), Y, 1, h);
        }
      g.globalAlpha = 1;
    };
    for (const h of S.huts) L.push([h.y, () => building(HUT, h, PANES.hut, !!h.who || h.mine)]);
    for (const p of S.people)
      if (p.tent !== null && !hutOf(p)) L.push([tents[p.tent].y, () => building(TENT, tents[p.tent])]);
    // The back wall, whoever is selling, and then the counter. Anybody else back there can be seen through all of it.
    for (const side of SIDES) {
      const q = shopOf(side);
      if (!q || !on(q.x, q.y)) continue;
      const hides = folk2.some(
          (o) => !atCounter(o) && o.y < q.y - 1 && o.y > q.y - 36 && Math.abs(o.x - q.x) < 17,
        ),
        thin = (paint) => () => {
          g.globalAlpha = see(q, hides, 0.45);
          paint();
          g.globalAlpha = 1;
        };
      L.push([q.y - 26, thin(() => spr(STALLBACK, q.x, q.y, 1, 0, 42))]);
      L.push([q.y, thin(() => spr(side === "village" ? STALL : STAND, q.x, q.y, 1, 0, 0))]);
    }
    for (const l of S.lamps) L.push([l.y, () => spr(LAMP, l.x, l.y)]);
    for (const h of homes)
      L.push([
        h.y,
        () => {
          building(HOUSES[h.i], h, PANES.house, true);
          // Somebody's cooking, in the morning and in the evening
          if (S.t < 14 || S.t > CFG.evening - 12)
            smoke(h.x + CHIMNEY.house.x, h.y + CHIMNEY.house.y, 5, 0.4, "#e6e8e4", 34);
        },
      ]);
    for (const f of [S.hearth, ...ownFires()]) L.push([f.y, () => drawPot(f)]);
    rocks.forEach(
      (k, i) =>
        on(k.x, k.y) && L.push([k.y + 3, () => spr(ROCK[leftIn(i).length ? 0 : 1], k.x, k.y + 4, 1, 0, 20)]),
    );
    bushes.forEach(
      (k, i) =>
        !k.gone &&
        on(k.x, k.y) &&
        L.push([
          k.y + 3,
          () =>
            spr(
              young(i)
                ? SPROUT
                : BUSH[bare(i) ? 1 : 0][
                    grab && dist(grab, k) < 9 ? [0, 1, 2, 1][Math.floor(clock * 9) % 4] : leaned(k.x, k.y)
                  ],
              k.x,
              k.y + 4,
              1,
              0,
              20,
            ),
        ]),
    );
    if (S.den) L.push([DEN.y + 8, drawMound]);
    for (const q of S.bells) L.push([q.y, () => spr(BELL, q.x, q.y)]);
    for (const q of S.mails) L.push([q.y, () => spr(MAILBOX, q.x, q.y)]);
    for (const q of S.sites)
      if (!q.at && q.k !== "floor") L.push([q.y, () => drawSite(q.x, q.y, q.work / RECIPES[q.k].work, q.k)]);
    for (const q of S.bodies)
      if (on(q.x, q.y)) L.push([q.y - 6, () => drawBody(q.k, q.whole, q.n, q.f, q.x, q.y, q.b)]);
    for (const q of S.piles) if (on(q.x, q.y)) L.push([q.y - 6, () => drawPile(q)]);
    for (const q of S.logs) if (on(q.x, q.y)) L.push([q.y, () => drawLogs(q)]);
    for (const q of sticks) if (on(q.x, q.y)) L.push([q.y - 6, () => spr(BRANCH, q.x, q.y, q.f)]);
    [...S.people, ...S.kin.filter((k) => k.human)]
      .filter((p) => !seated(p) && !inBed(p) && !denned(p))
      .forEach((p) => {
        const q = atCounter(p);
        L.push(q ? [q.y - 1, () => drawPerson({ ...p, y: q.y - 10 })] : [p.y, () => drawPerson(p)]);
      });
    for (const q of S.stores.filter((o) => !o.up))
      L.push([q.y + 2, () => (q.shed ? drawShed(q, inPlace(q.id)) : drawStore(q.x, q.y, 1, inPlace(q.id)))]);
    for (const [side, q] of Object.entries(S.signs))
      if (q && on(q.x, q.y)) L.push([q.y, () => spr(SIGNS[side], q.x, q.y)]);
    for (const q of S.benches) L.push([q.y, () => drawBench(q)]);
    for (const q of S.looms) L.push([q.y, () => drawLoom(q)]);
    for (const q of [...S.looms, ...S.spots]) if (q.has || q.out) L.push([q.y + 1, () => drawStock(q)]);
    for (const b of hands())
      if (b.mat && b.sn > 0 && busyNow(b))
        L.push([
          b.y + 30,
          () => drawBar(b.x, b.y, b.human ? 38 : 26, b.sn / (CFG.makeTime[b.mat] ?? CFG.makeTime.tool)),
        ]);
    for (const q of S.posts) L.push([q.y, () => spr(POST, q.x, q.y)]);
    for (const q of S.grounds) L.push([q.y, () => spr(GROUND, q.x, q.y)]);
    // Flat on the ground, so whoever sits there is always in front of it
    for (const q of S.docks) if (on(q.x, q.y)) L.push([q.y - 40, () => spr(DOCK, q.x, q.y + 17)]);
    // The one he made himself
    for (const q of ownChairs())
      L.push([
        q.y,
        () => {
          const im = rocking === q ? ROCKING : ROCKER;
          g.save();
          g.translate((q.x - cam.x) | 0, (q.y - cam.y) | 0);
          if (rocking === q) g.rotate(Math.sin(clock * 1.8 + 1) * 0.09);
          g.drawImage(im, -(im.width >> 1), -im.height);
          g.restore();
        },
      ]);
    // His chair, next to the old man's
    L.push([
      CHAIR.y,
      () => {
        const im = rocking === CHAIR ? ROCKING : ROCKER;
        g.save();
        g.translate((CHAIR.x - cam.x) | 0, (CHAIR.y - cam.y) | 0);
        g.scale(-1, 1); // facing the old man
        if (rocking === CHAIR) g.rotate(Math.sin(clock * 1.8 + 1) * 0.09);
        g.drawImage(im, -(im.width >> 1), -im.height);
        g.restore();
      },
    ]);
    L.push([
      MAN.y,
      () => {
        // The axe by his door, and the old man rocking
        if (!S.axe && !S.woodQ)
          g.drawImage(AXE, (homes[0].x - 32 - cam.x) | 0, (homes[0].y - 11 - cam.y) | 0);
        g.save();
        g.translate((MAN.x - cam.x) | 0, (MAN.y - cam.y) | 0);
        // It keeps rocking for a while after he gets up
        const him = S.people.find((p) => p.id === "man"),
          gone = !him || !seated(him),
          im = gone ? ROCKER : OLDMAN;
        if (!gone) g.rotate(Math.sin(clock * 1.8) * 0.09);
        g.drawImage(im, -(im.width >> 1), -im.height);
        g.restore();
      },
    ]);
    L.push([
      STORE.y,
      () => {
        if (S.houseUp) return;
        if (!S.shed) return drawStore(STORE.x, STORE.y - 3, 1, inPlace("house"));
        drawShed(STORE, inPlace("house"));
      },
    ]);
    for (const p of inSight())
      L.push([
        p.y,
        () => {
          g.globalAlpha = seen(p);
          drawPrey(p.k, p, p.left !== null);
          if (p.left !== null) {
            const x = (p.x - cam.x - 12) | 0,
              y = (p.y - cam.y - PREY[p.k][0].height - 3) | 0;
            g.fillStyle = "#0a1613";
            g.fillRect(x - 1, y - 1, 26, 6);
            g.fillStyle = "#ff9466";
            g.fillRect(x, y, (24 * Math.min(1, p.got / CFG.animals[p.k].hp)) | 0, 2);
            if (!p.script) {
              g.fillStyle = "#fff";
              g.fillRect(x, y + 3, (24 * Math.max(0, p.left / CFG.animals[p.k].time)) | 0, 1);
            }
          }
          g.globalAlpha = 1;
        },
      ]);
    for (const b of [...S.beings, ...S.kin.filter((k) => !k.human)])
      if (denned(b) && b.id !== "boy") continue;
      else {
        const q = atCounter(b);
        if (b.id === "boy")
          L.push(q ? [q.y - 1, () => drawBoy({ ...b, y: q.y - 10 })] : [b.y, () => drawBoy(b)]);
        else if (!q) L.push([b.y, () => drawWolf(b)]);
        else L.push([q.y - 1, () => drawClerk(b, q)], [q.y + 0.5, () => drawPaws(b, q)]);
      }
    // One thing that can't be drawn shouldn't take the rest of the map with it
    for (const [, paint] of L.sort((a, b) => a[0] - b[0]))
      try {
        paint();
      } catch (e) {
        g.globalAlpha = 1;
        oops(e);
      }
    drawMotes(["chip", "leaf"]);
    drawButterflies(grass, (1 - dark) * (raining() ? 0 : 1));
    drawBirds((1 - dark) * (raining() ? 0 : 1));
    drawClouds((1 - dark) * (raining() ? 0 : 1));
    // Warm before sunset, blue at night, and pink when the sun comes up
    const warm = part(CFG.evening - 9, CFG.evening + 3) * (1 - dawn) * (1 - dark),
      pours = raining() ? 1 : 0,
      toward = (a, b, n) => a.map((v, i) => v + (b[i] - v) * n),
      fullMoon = (S.day - 1) % CFG.moon === 0,
      tone = toward(
        toward(toward([255, 255, 255], [186, 200, 214], pours), [255, 186, 138], warm * 0.85),
        fullMoon ? [98, 116, 188] : [78, 94, 164],
        dark,
      );
    if (tone.some((v) => v < 254)) {
      const spots = [];
      if (dark > 0.02 || warm > 0.3) {
        const a = Math.max(dark, warm * 0.4);
        for (const f of lights())
          spots.push({ x: f.x, y: f.y - 6, r: CFG.firelight * (S.lamps.includes(f) ? 1.05 : 1.35), a });
        for (const h of homes)
          for (const [x, y, w, t] of PANES.house)
            spots.push({ x: h.x + x + w / 2, y: h.y + y + t + 3, r: 21, a: a * 0.75 });
        for (const h of S.huts)
          if (h.who || h.mine) spots.push({ x: h.x + 10, y: h.y - 9, r: 20, a: a * 0.75 });
        // He can always be seen
        spots.push({ x: me.x, y: me.y - 8, r: 44, a: dark * 0.24, col: "170,184,214" });
        if (S.den && denFires().length) spots.push({ x: DEN.x, y: DEN.y + 12, r: 46, a: a * 0.85 });
      }
      drawLight(vw, vh, tone, spots);
      // A bit of glow in the air around the fires
      if (dark > 0.1) {
        g.globalCompositeOperation = "lighter";
        for (const f of lights()) glowOn(g, f.x - cam.x, f.y - 8 - cam.y, 64, 0.24 * dark, "255,120,40");
        g.globalCompositeOperation = "source-over";
      }
    }
    drawMotes(["spark"]);
    drawFireflies(grass, between((dark - 0.35) * 1.8, 0, 1) * (raining() ? 0 : 1));
    if (carving) {
      const q = S.bodies.find((o) => o.id === carving.id);
      if (q) drawBar(q.x, q.y, 24, carving.t / carving.of);
    }
    if (sewing && !usingA("fire")) drawBar(boy().x, boy().y, 38, sewing.t / sewing.of);
    if (grab) drawBar(grab.x, grab.y, 24, grab.t / grab.of);
    if (placing) drawPlacing();
    // What the hunter left behind, while that's the boy's job
    if (S.haulJob === 1)
      for (const q of S.bodies)
        if (q.man && q.n > 0) {
          const x = Math.round(q.x - cam.x),
            y = Math.round(q.y - cam.y - 18 + Math.sin(clock * 4) * 1.5);
          g.fillStyle = "#0a1613";
          g.fillRect(x - 4, y - 5, 9, 6);
          g.fillRect(x - 2, y + 1, 5, 3);
          g.fillStyle = "#ffe27a";
          g.fillRect(x - 3, y - 4, 7, 3);
          g.fillRect(x - 1, y - 1, 3, 3);
        }
    // Speech bubbles over anyone who has something for you
    if (!talking)
      for (const { b } of allTales().values()) {
        if (denned(b) || inBed(b)) continue;
        const at = whereIs(b),
          up = b.human ? (seated(b) ? 27 : 30) : b.id === "pup" ? 15 : 20;
        drawBubble(at.x, at.y - up + Math.sin(clock * 3) * 1.2);
      }
    if (!talking)
      for (const side of SIDES)
        if (wantHut(side).length)
          for (const h of freeHuts(side)) drawBubble(h.x, h.y - 43 + Math.sin(clock * 3) * 1.2);
    drawFishing();
    drawVend();
    drawRain();
    if (touch && S.stage !== "wake" && !talking && !menu && !placing && !fading) drawStick(vh);
    drawFloats();
  }
  const TIMES = ["#.#", ".#.", "#.#"],
    DIGITS = {
      2: ["####.", "...##", "...##", ".###.", "##...", "##...", "#####"],
      3: ["####.", "...##", "...##", ".###.", "...##", "...##", "####."],
      4: ["#..##", "#..##", "#..##", "#####", "...##", "...##", "...##"],
      5: ["#####", "##...", "####.", "...##", "...##", "...##", "####."],
    };
  // Who wants what, and how long they'll wait for it. The one he has to serve first stands out.
  function drawVend() {
    if (!vend) return;
    const box = (col, x, y, w, h) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
      },
      me = boy();
    // The other way around: it's full when he starts waiting, and somebody is there before it's empty
    if (vend.next) {
      const x = Math.round(me.x - cam.x),
        y = Math.round(me.y - cam.y - 40),
        part = Math.max(0, 1 - vend.t / vend.of);
      box("#0a1613", x - 13, y, 26, 4);
      box("#ffd97a", x - 12, y + 1, Math.round(24 * part), 2);
    }
    vend.line.forEach((e, i) => {
      const b = someone(e.id);
      if (!b) return;
      const im = e.k === "carrot" ? CARROT : BITS[e.k],
        part = Math.max(0, e.left / CFG.trade.rush.wait),
        w = e.n > 1 ? 29 : 19,
        x = Math.round(b.x - cam.x - w / 2),
        y = Math.round(b.y - cam.y - (b.human ? 47 : 38) - (i ? 0 : 3)),
        has = e.free || pocket(e.k) >= e.n;
      g.globalAlpha = i ? 0.72 : 1;
      box("#22302d", x - 2, y - 2, w + 4, 21);
      box(i ? "#dfe6d8" : "#ffffff", x - 1, y - 1, w + 2, 19);
      box("#22302d", x + w / 2 - 2, y + 19, 4, 2);
      if (im?.width) {
        const size = Math.min(1, 13 / Math.max(im.width, im.height)),
          iw = Math.round(im.width * size),
          ih = Math.round(im.height * size);
        g.drawImage(im, x + (e.n > 1 ? 1 : Math.round((w - iw) / 2)), y + Math.round((13 - ih) / 2), iw, ih);
      }
      // Little numbers made of pixels, because real ones get blurry this small
      if (e.n > 1)
        for (const [rows, dx, dy] of [
          [TIMES, w - 12, 6],
          [DIGITS[Math.min(5, e.n)], w - 7, 3],
        ])
          rows.forEach((row, v) =>
            [...row].forEach((c, u) => c === "#" && box("#22302d", x + dx + u, y + dy + v, 1, 1)),
          );
      box("#22302d", x, y + 14, w, 3);
      box(part > 0.5 ? "#4f9a55" : part > 0.25 ? "#e0a020" : "#d8453a", x, y + 14, Math.round(w * part), 3);
      if (!i && has) box("#8fd07a", x - 2, y - 4, w + 4, 2);
      g.globalAlpha = 1;
    });
  }
  // The joystick. It rests in the corner, and jumps to wherever the thumb lands.
  function drawStick(vh) {
    const big = STICK / sc,
      on = stick?.moved,
      at = on ? { x: stick.x0, y: stick.y0 } : { x: big + 16 / sc, y: vh - big - 16 / sc },
      knob = on ? stick : at;
    for (const [x, y, rad, col, a] of [
      [at.x, at.y, big, "#0a1613", on ? 0.45 : 0.35],
      [at.x, at.y, big - 2, "#f1f7e8", on ? 0.22 : 0.14],
      [knob.x, knob.y, big * 0.45, "#0a1613", 0.6],
      [knob.x, knob.y, big * 0.45 - 1.5, "#f1f7e8", on ? 0.95 : 0.6],
    ]) {
      g.globalAlpha = a;
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, rad, 0, 6.3);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  function drawBubble(wx, wy) {
    const x = Math.round(wx - cam.x),
      y = Math.round(wy - cam.y);
    g.fillStyle = "#0a1613";
    g.fillRect(x - 8, y - 11, 17, 11);
    g.fillRect(x - 2, y, 5, 2);
    g.fillRect(x - 1, y + 2, 3, 1);
    g.fillStyle = "#fff";
    g.fillRect(x - 7, y - 10, 15, 9);
    g.fillRect(x - 1, y - 1, 3, 2);
    g.fillStyle = "#c2542f";
    const lit = ((clock * 3) | 0) % 4;
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = i <= lit ? 1 : 0.3;
      g.fillRect(x - 5 + i * 4, y - 7, 3, 3);
    }
    g.globalAlpha = 1;
  }
  // Words over people's heads go on their own sharp canvas, so they're easy to read
  function drawFloats() {
    const t = top.getContext("2d"),
      k = top.width / (cv.width * sc);
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, top.width, top.height);
    // The name of whoever the mouse is over
    const on = hover && !talking && !menu && !placing && (by(hover) || person(hover)),
      words = on
        ? [
            ...floats,
            {
              x: seated(on) ? MAN.x : seenAt(on).x,
              y: (seated(on) ? MAN.y : seenAt(on).y) - (on.human ? 27 : 20),
              t: nameOf(on),
              c: "#fff",
              a: 1,
            },
          ]
        : floats;
    if (!words.length) return;
    t.setTransform(k, 0, 0, k, 0, 0);
    t.textAlign = "center";
    t.lineJoin = "round";
    t.lineWidth = 4;
    t.strokeStyle = "#0a1613";
    for (const f of words) {
      // Whatever happens outside stays outside
      if ((down && dist(f, DOOR) > 160) || (hutIn && dist(f, boy()) > 90) || !!shop !== f.x > AWAY / 2)
        continue;
      const x = (f.x - cam.x) * sc,
        y = (f.y - cam.y) * sc;
      t.font = `700 ${f.big ? 20 : 15}px 'Atkinson Hyperlegible',system-ui,sans-serif`;
      t.globalAlpha = Math.max(0, Math.min(1, f.a));
      t.strokeText(f.t, x, y);
      t.fillStyle = f.c;
      t.fillText(f.t, x, y);
    }
    t.globalAlpha = 1;
  }

  // ---------- Controls and saving ----------
  const KM = {
    ArrowLeft: "l",
    a: "l",
    A: "l",
    ArrowRight: "r",
    d: "r",
    D: "r",
    ArrowUp: "u",
    w: "u",
    W: "u",
    ArrowDown: "d",
    s: "d",
    S: "d",
  };
  const act = () => {
    const o = option();
    if (o) {
      o.f();
      emit();
    }
  };
  const gatherUp = () => {
    const o = reach();
    if (o) {
      o.f();
      emit();
    }
  };
  // The game's own sliders don't count as typing
  const typing = (e) =>
    (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "range") ||
    e.target.isContentEditable;
  const tooSoon = () => performance.now() - openedAt < (talking?.guard || 350);
  function onKeyDown(e) {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (frozen) return;
    const k = e.key.toLowerCase(),
      go = k === " " || k === "enter",
      onButton = e.target.closest?.("button");
    // Walking away closes the little menu over his slots
    if (menu === "slot" && /^([wasd]|arrow\w+)$/.test(k)) closeMenu();
    if (menu) {
      if (
        k === "escape" ||
        k === { craft: "c", panel: "f", log: "l" }[menu] ||
        (k === "e" && ["mail", "shop", "who", "store", "slot", "station"].includes(menu))
      ) {
        e.preventDefault();
        closeMenu();
      } else if (go && (e.repeat || tooSoon())) e.preventDefault();
      return;
    }
    if (talking) {
      if (!go) return;
      // Mashing Space during a hunt shouldn't skip the scene that follows
      if (e.repeat || tooSoon()) e.preventDefault();
      else if (!onButton && talking.c.length === 1) {
        e.preventDefault();
        choose(0);
      }
      return;
    }
    if (placing && (k === "escape" || k === "c" || go)) {
      e.preventDefault();
      if (!e.repeat) place(go);
      return;
    }
    if (KM[e.key]) {
      keys[KM[e.key]] = 1;
      stick = null;
      e.preventDefault();
    } else if (go) {
      e.preventDefault();
      heldSpace = k === " ";
      if (!e.repeat) {
        act();
        reelIn(true);
      }
    } else if (e.repeat) return;
    else if (k === "e") gatherUp();
    else if (k === "f") openMenu("panel");
    else if (k === "l") openMenu("log");
    else if (k === "j" || k === "t") openGoals();
    else if (k === "c") openMenu("craft");
    else if (k === "h") howl();
    else if (k === "m") switchSound();
  }
  const switchSound = () => {
    toggleSound();
    emit();
  };
  const onKeyUp = (e) => {
      if (e.key === " " || e.key === "Enter") reelIn(false);
      if (KM[e.key]) keys[KM[e.key]] = 0;
      // The press that opened a conversation shouldn't also answer it
      if (e.key === " " && heldSpace) {
        heldSpace = false;
        if (talking) e.preventDefault();
      }
    },
    onBlur = () => {
      holding = false;
      keys = {};
      stick = null;
    };
  const pt = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
  };
  // Whoever is under the mouse or the thumb
  function pick(p, room = 0) {
    if (S.stage !== "play") return null;
    const x = p.x + cam.x,
      y = p.y + cam.y,
      hit = (b, wide, tall) =>
        Math.abs(b.x - x) < wide + room &&
        y < b.y + 5 + room &&
        y > b.y - tall - room && { b, d: dist(b, { x, y: y + tall / 2 }) };
    return (
      [
        ...(hutIn || shop ? [] : down ? roomies() : wolves().filter((b) => !denned(b))).map((b) => {
          const q = hit({ ...b, ...seenAt(b) }, 13, 17);
          return q && { b, d: q.d };
        }),
        ...(down || hutIn || shop ? [] : S.kin.filter((k) => !denned(k))).map((b) =>
          b.human ? hit(b, 9, 24) : hit(b, 13, 17),
        ),
        ...(hutIn && host() ? [hit({ ...host(), ...hostAt() }, 9, 24)] : [])
          .filter(Boolean)
          .map((q) => ({ b: host(), d: q.d })),
        ...(S.village && !down && !hutIn && !shop
          ? S.people.map((b) => hit(seated(b) ? { ...b, ...MAN } : b, 9, 24))
          : []),
      ]
        .filter(Boolean)
        .sort((a, b) => a.d - b.d)[0]?.b || null
    );
  }
  const onDown = (e) => {
      if (e.button) return;
      const p = pt(e);
      touch = e.pointerType !== "mouse";
      // Anywhere outside somebody's menu closes it
      if (menu === "who" || menu === "slot") closeMenu();
      if (talking || menu || fading) return;
      if (fishing && ["bite", "reel"].includes(fishing.phase)) return reelIn(true);
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {
        /* fine without it */
      }
      if (placing) {
        stick = { id: e.pointerId, place: true };
        moveSpot(p.x + cam.x, p.y + cam.y);
      } else if (!touch || stick) openWho(pick(p, touch ? 5 : 1));
      else stick = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false };
    },
    onMove = (e) => {
      const p = pt(e);
      if (e.pointerType === "mouse") hover = talking || menu || placing ? null : pick(p, 1)?.id || null;
      cv.style.cursor = hover ? "pointer" : "";
      if (stick?.id !== e.pointerId) return;
      if (stick.place) {
        if (placing) moveSpot(p.x + cam.x, p.y + cam.y);
        return;
      }
      Object.assign(stick, p);
      const dx = p.x - stick.x0,
        dy = p.y - stick.y0,
        d = Math.hypot(dx, dy),
        most = STICK / sc;
      if (d * sc > 9) stick.moved = true;
      // The base follows a thumb that slides too far
      if (d > most) {
        stick.x0 = p.x - (dx / d) * most;
        stick.y0 = p.y - (dy / d) * most;
      }
    },
    onUp = (e) => {
      if (stick?.id !== e.pointerId) return;
      const tap = e.type === "pointerup" && !stick.moved && !stick.place && { x: stick.x, y: stick.y };
      stick = null;
      if (tap && !talking && !menu) openWho(pick(tap, 5));
    },
    onLeave = () => (hover = null);
  const snap = () =>
    JSON.parse(
      JSON.stringify(S, (k, v) =>
        // cut is how far along somebody's harvest is, but also which trees are down today, and those stay
        (k !== "cut" || typeof v === "number") &&
        ["tr", "goal", "skip", "near", "nearAt", "bite", "cut", "wait", "held", "crop"].includes(k)
          ? undefined
          : v,
      ),
    );
  function save() {
    if (S.open)
      try {
        localStorage.setItem(keyOf(saveNo), JSON.stringify(snap()));
      } catch {
        /* storage is off, so just play without saving */
      }
  }
  // Nobody keeps their furs from another save
  function townClothes() {
    for (const id of ["cook", "hunter", "hauler"]) undress(id);
  }
  function restart() {
    wipeSave(saveNo);
    S = fresh();
    townClothes();
    trails = [];
    prey = [];
    floats = [];
    toasts = [];
    sticks = [];
    lying = sitting = working = false;
    doze = vend = null;
    rocking = null;
    checked = -9;
    rally = station = null;
    wreck = lesson = shoo = sewing = carving = grab = null;
    told = placing = report = scene = chop = inside = down = hutIn = shop = lessonAt = null;
    setLand([]);
    townStones();
    seeTrees();
    raid = [];
    raidDay = 0;
    chases = {};
    naps = {};
    tab = "goals";
    menu = null;
    wake();
  }

  /* ---------- Start and stop ---------- */
  let newSeeds = false; // an older save that just got its first bags
  const saved = readSave(saveNo);
  townClothes();
  size();
  const ro = new ResizeObserver(size);
  ro.observe(cv.parentElement);
  const listen = [
    [window, "keydown", onKeyDown],
    [window, "keyup", onKeyUp],
    [window, "blur", onBlur],
    [window, "pagehide", save],
    // Browsers only allow sound after the first click or key
    [window, "pointerdown", wakeSound],
    [window, "pointerup", () => reelIn(false)],
    [window, "pointercancel", () => reelIn(false)],
    [window, "keydown", wakeSound],
    [document, "visibilitychange", () => hushSound(document.hidden)],
    [cv, "pointerdown", onDown],
    [cv, "pointermove", onMove],
    [cv, "pointerup", onUp],
    [cv, "pointercancel", onUp],
    [cv, "pointerleave", onLeave],
    // Without this, the tap that opens a menu also presses whatever button lands under the thumb
    [cv, "touchend", (e) => e.cancelable && e.preventDefault()],
  ];
  listen.forEach(([t, n, f]) => t.addEventListener(n, f));
  if (saved) {
    S = { ...fresh(), ...saved };
    // Woodworking and weaving used to be two skills
    for (const b of [...(S.beings || []), ...(S.people || []), ...(S.kin || [])]) {
      b.craft ??= Math.max(b.wood || 0, b.weave || 0);
      delete b.wood;
      if (b.job === "wood") b.job = "craft";
      if (b.own === "wood") b.own = "craft";
      if (b.forgot && "wood" in b.forgot) {
        b.forgot.craft = b.forgot.wood;
        delete b.forgot.wood;
      }
    }
    // Older saves worked differently. Bring them up to date.
    if (saved.comfort === undefined) {
      const had = !!saved.done || !!saved.village;
      Object.assign(S, {
        tasted: !!saved.village,
        townFire: !!saved.village,
        helping: !!saved.helping,
        comfort: had,
        home: had,
        mine: { ...S.mine, ...(had ? CFG.wolfHalf : {}) },
        people: folk().map((p) => ({ ...p, ...saved.people?.find((o) => o.id === p.id) })),
        pot: null,
      });
      for (const b of S.beings) {
        const old = typeof b.trust === "object" ? (b.trust.fire || 0) / 100 : (b.trust || 0) / 40;
        Object.assign(b, { fire: Math.min(1, old) });
        b.last = { meal: 3, pile: 3, howl: 0, hunt: 0, fire: 0, pet: 0 };
      }
      const me = boy();
      me.scav ??= S.fireKnown ? CFG.flintLevel : 1;
      me.cook ??= had ? 1 : 0;
      if (S.taught)
        Object.assign(hunter(), {
          job: "hunt",
          track: Math.max(1, hunter().track),
          kill: Math.max(1, hunter().kill),
        });
    }
    // Before the cook came first: whoever was already helping the hunter keeps going from there
    if (saved.four === undefined) {
      const on = !!S.helping;
      Object.assign(S, {
        seenMeat: on,
        four: on ? 3 : 0,
        put: S.fill && !S.full ? (S.town || 0) + (S.townCooked || 0) : 0,
        haulJob: S.haulKnown ? 4 : S.haulJob === 2 ? 3 : S.haulJob || 0,
        firstTrust: S.firstTrust || S.beings.some((b) => b.id !== "boy" && b.fire >= 1),
        // Nobody over there had touched a berry yet
        townBerries: on ? S.townBerries || 0 : CFG.berryStart,
        townCooked: on ? S.townCooked || 0 : 0,
      });
      const h = S.people.find((p) => p.id === "hunter");
      if (h && !S.taught)
        Object.assign(h, {
          name: "The scavenger",
          own: "scav",
          job: on ? h.job : "scav",
          scav: Math.max(1.5, h.scav || 0),
        });
      if (h && S.taught) Object.assign(h, { name: "The hunter", own: "hunt" });
      for (const p of S.people) p.ate = "cooked";
    }
    // Before comfort came one piece at a time. Whoever had only just brought it home starts at the wolves' first
    // wish. Everybody who's past that knows all of it already.
    if (saved.wildWolf === undefined && S.comfort) {
      const early =
        !S.home || (!S.beds?.length && !S.dinnerKnown && !S.full && !S.people.some((p) => p.id === "trader"));
      if (early) {
        S.goalsTold = S.tamed = false;
        Object.assign(boy(), { wild: 100 });
        S.good = fresh().good;
      } else S.wildWolf = S.cozyTown = S.wildTown = S.goalsTold = true;
    }
    // Fires in huts used to have a recipe of their own
    S.houses[0] ||= { bed: "oldbed" };
    for (const q of [...S.huts, ...Object.values(S.houses)]) {
      const has = q.has || q;
      if (has.fire === "hearth") has.fire = "fire";
    }
    // His own hut in the forest was just the first one. Now it has to say so, because he can give it away.
    const firstHut = S.huts.find(inForest);
    if (firstHut && !firstHut.who && !S.huts.some((h) => h.mine && inForest(h))) firstHut.mine = true;
    for (const p of S.people) if (hutOf(p)) p.tent = null; // nobody needs both
    // There used to be only one thing half built at a time
    if (saved.site) S.sites = [{ id: "c0", ...saved.site }];
    delete S.site;
    for (const q of S.sites) if (q.k === "hearth") q.k = "fire";
    // Fires and workbenches used to count what was on them in their own way, and a cook's meat was separate from his
    Object.assign(S.hearth, { x: FIRE.x, y: FIRE.y });
    const sameWay = (q, raw, done) => {
      if (!q) return;
      addTo(q, "has", raw, q.n || 0);
      addTo(q, "out", done, q.ready || 0);
      for (const k of ["n", "ready"]) delete q[k];
    };
    for (const q of S.benches) {
      sameWay(q, "log", "board");
      for (const k of ["left", "of"]) delete q[k];
    }
    for (const f of [S.hearth, ...ownFires(), ...denFires()]) {
      sameWay(f, "meat", "cooked");
      delete f.want;
      f.of ||= 1;
    }
    for (const side of ["forest", "village"]) {
      const f = fireOf(side),
        st = saved.stove?.[side];
      if (!f || !st) continue;
      addTo(f, "has", "meat", st.n);
      addTo(f, "out", "cooked", st.ready);
    }
    delete S.stove;
    // Fill in anything newer than the save
    S.mine = { ...fresh().mine, ...S.mine };
    // The whole pack used to get something for a catch, so whoever hunts today still does
    for (const w of wolves()) w.hunted ??= S.caught && w.job === "hunt";
    // Wildlings used to get the huts in the forest. Now they sleep with the wolves, and the huts are for whoever is on the way.
    for (const k of wildlings()) {
      k.woods = true;
      for (const h of S.huts) if (h.who === k.id) h.who = null;
    }
    // He used to have as much of everything as anybody wanted
    if (!saved.wares) S.wares = fullWares();
    // It didn't use to matter which side things came from
    if (!S.took.forest)
      S.took = { forest: {}, village: {}, [inVillage(boy()) ? "village" : "forest"]: S.took };
    S.beings = S.beings.map((b) => ({ ...being(b.id, b.name, 0, 0, "rest"), ...b }));
    S.kin = S.kin.map((k) => ({ ...being(k.id, k.name, 0, 0, "rest"), ...k }));
    // They used to only follow their friend around
    if (!saved.kinWork) for (const k of S.kin) if (k.human && k.own) k.job = k.own;
    // Then they worked, but didn't forget anything
    for (const k of S.kin)
      if (!k.forgot) {
        changeOver(k);
        if (["cook", "craft", "farm", "hunt"].includes(k.job) && !canDo(k).includes(k.job)) k.job = ownJob(k);
      }
    S.kinWork = true;
    S.people = folk()
      .filter((p) => !S.kin.some((k) => k.id === p.id))
      .map((p) => {
        const was = S.people.find((o) => o.id === p.id);
        return was?.cook === undefined ? { ...p, ...was, ...HOMES[p.id] } : { ...p, ...was };
      });
    // Everyone who moved here since
    for (const p of saved.people || [])
      if (p.look) S.people.push({ ...being(p.id, p.name, 0, 0, "rest"), ...p });
    for (const p of S.people) if (p.look) dress(p.id, p.look);
    for (const w of [...wolves(), ...S.kin]) if (w.look && !w.human) dressWolf(w.id, w.look);
    for (const k of S.kin) if (k.human) dressWild(k);
    // People from before pay existed: their own job is whatever they're best at
    for (const p of S.people)
      p.own ||= p.look
        ? p.id === "trader"
          ? "trade"
          : [
              ["hunt", p.kill],
              ["cook", p.cook],
              ["scav", p.scav],
            ].sort((a, b) => b[1] - a[1])[0][0]
        : { cook: "cook", hunter: "hunt" }[p.id] || null;
    // Before being too wild cost him anything
    if (saved.tamed === undefined) S.tamed = S.comfort && boy().wild <= CFG.feral;
    // He used to find out about his number while it was still 100
    // Before how wild somebody is decided where they work. Whoever hunts already is wild enough for it
    if (S.wildTown && saved.zones === undefined) {
      for (const p of S.people) if (p.track >= 1 && p.kill >= 1) p.wild = Math.max(p.wild, CFG.hunts);
      scene = zoneTalk;
    }
    // He used to learn to build a storehouse just from getting better at crafting
    if (saved.shedIdea === undefined) S.shedEarly = S.stockKnown && knowsWood() && boy().craft >= 2;
    if (saved.holeSeen === undefined) S.holeSeen = (S.den?.floors.length || 0) > 1;
    if (S.goalsTold && !S.tamed) {
      lookAtSelf();
      note(`You've been losing your wildness this whole time. You're ${CFG.found} wild now.`);
    }
    // The village used to start with a storehouse, and it keeps it
    S.shed = saved.shed ?? true;
    // Planting used to be free after the first time. Whoever was farming already gets enough seeds to start with.
    if (!saved.seedRule) {
      for (const q of S.sites) {
        const kind = q.k === "cotton" ? "cseeds" : "seeds";
        if (!["patch", "cotton"].includes(q.k)) continue;
        S[key(sideOf(q), kind)] += q.has?.[kind] || 0;
        Object.assign(q, { k: "patch", has: {}, seed: kind });
      }
      const old = [...(S.farm && S.farming ? [S.farm] : []), ...S.patches];
      for (const q of old)
        S[key(q === S.farm ? "village" : sideOf(q), seedOf(q))] += 2 * Math.ceil(q.plots.length / CFG.patch);
      newSeeds = old.length > 0;
    }
    // The farmer brings a lot more than she used to
    if (saved.seedRule !== 2 && S.farm)
      S.townSeeds += CFG.bringSeeds - (S.farming ? 6 : saved.seedRule ? 5 : 0);
    S.seedRule = 2;
    // Berries and carrots used to be one thing
    for (const q of [S.houseKeep, ...S.stores.map((o) => o.keep)]) {
      q.carrot ??= q.food;
      // and seeds and cotton used to be part of everything else
      q.seeds ??= q.gear ?? true;
      q.cotton ??= q.gear ?? true;
    }
    boy().teach ||= 1; // saves from before teaching was a skill
    // Before pockets: everything he had is in the forest now, and there was one stockpile with no size
    if (!saved.pocket) {
      const had = !!S.taught;
      Object.assign(S, {
        bag: had,
        shopAsk: !!saved.coin,
        stores: saved.store ? [{ id: "s0", x: saved.store.x, y: saved.store.y, keep: { ...ALL } }] : [],
      });
      delete S.store;
      for (const q of S.sites) q.has = { ...RECIPES[q.k].needs };
      for (const f of [S.fire, S.hearth]) if (f) Object.assign(f, { left: 0, of: 1 });
    }
    // Before beds were built, wolves were given them. Before that, bags and gifts didn't take up room.
    if (!Array.isArray(saved.beds)) {
      const n = wolves().filter((w) => w.bed).length + (saved.beds || 0);
      S.beds = SPOTS.slice(1, 1 + Math.min(n, CFG.maxPack - 1)).map((p) => ({ ...p }));
      S.bedSeen = n > 0;
      for (const w of wolves()) delete w.bed;
      for (const q of [S.houseKeep, ...S.stores.map((o) => o.keep)]) q.gear ??= true;
      // They're in the forest's storage now. He picks up as many as he can hold.
      for (const k of ["bags", "treat", "collar", "lantern"]) {
        const n = Math.min(S[k] || 0, fits(k));
        if (n) S.pocket[k] = pocket(k) + n;
        S[k] = (S[k] || 0) - n;
      }
    }
    // Before a necklace was something he could make more than one of
    if (saved.necklace === undefined && saved.tooth) {
      if (boy().neck === "tooth") boy().neck = "necklace";
      else if (fits("necklace")) S.pocket.necklace = 1;
      else S.necklace = 1;
      if (S.mine.tooth) S.mine.necklace = S.mine.tooth;
      delete S.mine.tooth;
    }
    delete S.mine.city; // a day there moves the same bar as everywhere else now
    // Before tools were something he could make
    if (!saved.tools) {
      if (S.axe) S.tools.axe = "flintaxe";
      if (S.pole) S.tools.pole = "bonepole";
    }
    // Getting paid used to be a comfort
    for (const w of S.beings) if (w.last) delete w.last.job;
    // Before every workbench had its own list
    for (const side of ["forest", "village"]) {
      if (S.toMake[side].board === 0) for (const q of S.benches) if (sideOf(q) === side) q.want ??= 0;
      delete S.toMake[side].board;
    }
    // Before the city bought bones
    // and before each side could have its own mailbox
    if (!S.standing.forest) S.standing = { forest: { ...S.standing }, village: { ...S.standing } };
    for (const side of SIDES) {
      const was = S.standing[side];
      S.standing[side] = Object.fromEntries(
        Object.entries(fresh().standing[side]).map(([k, o]) => [k, { ...o, ...was[k] }]),
      );
    }
    if (!saved.owedLot) S.owedLot = { fur: saved.owedFur || 0 };
    delete S.owedFur;
    // Nobody carries nothing
    for (const b of [...S.beings, ...S.people])
      if (b.carry && !Object.values(b.carry).some((n) => n > 0)) b.carry = b.load = null;
    // Before haulers packed their bags full. They keep what they have, and think again about where it goes.
    for (const b of [...S.beings, ...S.people]) {
      if (!b.load?.act) b.load = null;
      b.drops ||= [];
      b.noStock = 0;
    }
    // Before guarding was a skill. Whoever was already doing it knows how
    if (saved.beings?.some((b) => b.guard === undefined)) {
      const pros = wolves().filter((w) => w.job === "guard" || w.hen);
      for (const w of pros) w.guard = 1;
      if (pros.length) boy().guard = 1;
    }
    // Before wolves had one Hunt job, and harvesting was a skill of its own
    if (saved.piles === undefined) {
      for (const b of [...S.beings, ...S.people]) {
        if (b.job === "track") b.job = "hunt";
        b.furs ||= b.harv >= 1;
        delete b.harv;
      }
      if (S.furKnown) boy().furs = true;
      S.bedKnown = Array.isArray(saved.beds) && saved.beds.length > 0;
      if (building("bed")) S.bedKnown = true;
    }
    for (const q of S.bodies) q.b ??= 0; // before anybody got bones out of them
    // Before furs. Bags used to come from the hauler.
    if (saved.bags === undefined) {
      Object.assign(S, { bags: saved.wolfBag || 0, fur: saved.fur || 0, forestTold: !!S.taught });
      delete S.wolfBag;
      for (const q of [S.houseKeep, ...S.stores.map((o) => o.keep)]) q.fur ??= true;
      for (const p of S.people) if (p.look && p.own === "hunt") p.furs = true;
      for (const q of S.bodies) q.f ??= 0;
      if (saved.bodies) for (const x of [...S.beings, ...S.people]) x.load = x.carry = null;
    }
    // Before things stayed where they fell: the pack kept its meat in a heap by the pile
    if (!saved.bodies) {
      S.bag ||= !!saved.bagKnown;
      for (const w of wolves()) {
        const n = Math.min(CFG.stack, S.meat);
        w.meat = n;
        S.meat -= n;
      }
      const forest = S.stores.filter((q) => inForest(q)).length;
      if (S.taught || S.meat + S.cooked > 0) {
        Object.assign(S, { stockKnown: true, haulKnown: true, heaped: true });
        boy().haul = Math.max(1, boy().haul);
        if (!forest) S.stores.push({ id: "heap", x: HEAP.x, y: HEAP.y, keep: { ...ALL } });
      } else if (S.stockKnown || S.haulKnown)
        Object.assign(S, { stockKnown: true, haulKnown: true, heaped: !!forest });
      // A wolf who already had a bag keeps it
      const hauls = saved.wolfHaul && wolves().find((w) => w.haul >= 1);
      if (hauls) hauls.bag = true;
      for (const x of [...S.beings, ...S.people]) x.load = x.carry = null;
      delete S.bagKnown;
    }
    delete S.view; // the lists used to be on the screen all the time
    if (Array.isArray(saved.log)) Object.assign(S, { history: saved.log, log: 0 });
    setLand(S.land);
    townStones();
    seeTrees();
    clearSigns();
    for (const q of S.planted) bushes.push({ ...q, r: 6 });
    // Before there was anything to do with it at home
    if (boy().weave >= 1) S.clothKnown = true;
    // Before woodworking was a skill
    if (knowsWood()) boy().craft = Math.max(1, boy().craft);
    // He used to get up after a few good nights
    delete S.lively;
    if (S.manUp) S.woodQ = 7;
    // Before farming was a skill. The farmer already knows how.
    const she = person("farmer");
    if (she) she.farm = Math.max(CFG.farmer, she.farm);
    // Before there was only comfort and wildness, there was trust. Whoever got along keeps getting along.
    for (const b of [...S.beings, ...S.people, ...S.kin]) {
      if (b.human && b.trust > 0 && !S.kin.includes(b))
        b.wild = Math.max(b.wild, Math.min(CFG.deaf + 5, Math.round(b.trust * 0.6)));
      if (!b.human && b.knows && Object.values(b.knows).some((n) => n >= 50))
        b.wild = Math.min(b.wild, CFG.feral);
      delete b.trust;
      delete b.knows;
      delete b.seen;
    }
    for (const k of ["chats", "coins", "moved"]) delete S[k];
    // There used to be a pile in the village that took everybody 30 wild or more out of their own huts. What it was made
    // of is on the ground where it was.
    const wasPile = [
      ...(saved.heaps || []).map((q) => ({ ...q, has: { fur: 9, branch: 10 } })),
      ...S.sites.filter((q) => q.k === "heap"),
    ];
    S.sites = S.sites.filter((q) => q.k !== "heap");
    wasPile.forEach((q, i) => {
      const has = Object.fromEntries(Object.entries(q.has || {}).filter(([, n]) => n > 0));
      if (Object.keys(has).length) S.piles.push({ id: `heap-${S.day}-${i}`, x: q.x, y: q.y, has });
    });
    if (saved.heaps?.length)
      S.history.push([
        S.day,
        "The village pile is gone. Its fur and branches are on the ground where it was.",
      ]);
    for (const k of ["heaps", "heapKnown"]) delete S[k];
    for (const p of S.people) if (p.last) delete p.last.heap;
    if (S.mine) delete S.mine.heap;
    // Before guard posts. Whoever was guarding gets one where they stood, so nobody's carrots are suddenly alone.
    if (!saved.posts)
      for (const b of [...S.beings, ...S.people]) {
        const at =
          b.post === "bridge" ? { x: riverX(BR) + RW + 34, y: BR - 30 } : { x: FIELD.x, y: FIELD.y + 34 };
        b.post = null;
        if (b.job !== "guard") continue;
        let spot = null;
        for (let d = 0; d < 90 && !spot; d += 6)
          for (let a = 0; a < 6.28 && !spot; a += 0.4) {
            const p = { k: "post", x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d };
            if (inVillage(p) && !problem(p)) spot = p;
          }
        if (!spot) {
          b.job = ownJob(b) || "rest";
          continue;
        }
        b.post = "g" + S.posts.length;
        S.posts.push({ id: b.post, x: spot.x, y: spot.y });
      }
    // Everybody used to belong to one stockpile. Now there's a team for each side.
    for (const b of [...S.beings, ...S.people, ...S.kin]) {
      const [kind, k] = (b.work?.id || "").split("|");
      if (kind !== "store" || SIDES.includes(k)) continue;
      const q = k === "house" ? STORE : S.stores.find((o) => o.id === k);
      b.work = q ? { ...b.work, id: `store|${sideOf(q)}` } : null;
    }
    setWater(flooded() ? CFG.flood.high : 0);
    S.start ||= snapshot();
    fillSticks();
    for (let i = 0; i < trailMax(); i++) addTrail();
    const welcome = () =>
      talk(
        "Welcome back",
        `It's day ${S.day}. The pack never left.${newSeeds ? "\n\nEvery plant takes a new seed now. There are a few bags in storage to start with, and the trader sells more. Press Space at a plot to pick what grows there." : ""}`,
        [
          ["Keep going", null],
          [
            "Start over",
            () =>
              talk("Start over", `Day ${S.day} of save ${saveNo} will be gone for good.`, [
                ["Never mind", welcome],
                ["Start over", restart],
              ]),
          ],
        ],
      );
    welcome();
  } else {
    // Clear away whatever the last save did to the map
    setWater(0);
    setLand([]);
    townStones();
    seeTrees();
    wake();
  }
  let frozen = false; // while the list of saves is open
  let t0 = performance.now(),
    since = 0,
    frame = 0;
  const loop = (t) => {
    const dt = Math.max(0, Math.min(0.05, (t - t0) / 1000));
    t0 = t;
    if (!debug.stop && !frozen)
      try {
        if (doze) snooze();
        else play(dt);
      } catch (e) {
        oops(e);
      }
    frame = requestAnimationFrame(loop);
  };
  // As much of the night as fits in one frame. The screen stays dark until it's over.
  function snooze() {
    const { on, done } = doze,
      end = performance.now() + 40;
    fading = false;
    try {
      while (on() && performance.now() < end) step(0.05);
      if (on()) return void (fading = true);
    } catch (e) {
      oops(e); // whatever it was, he still wakes up
    }
    doze = null;
    done();
  }
  // Something went wrong. Say so in the console once, and keep the game going.
  const failed = new Set();
  function oops(e) {
    if (failed.has(e.message)) return;
    failed.add(e.message);
    console.error("Chasing Utopia:", e);
  }
  function play(dt) {
    step(dt);
    for (const q of splashes) {
      q.vy += 190 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.a -= dt;
    }
    floats = floats.filter((f) => ((f.a -= dt), (f.y -= dt * 12), f.a > 0));
    toasts = toasts.filter((t) => t.until > clock);
    draw();
    runSound();
    if ((since += dt) > 0.12) {
      since = 0;
      emit();
    }
  }
  const debug = {
    stop: false,
    tales: () => (
      (talesAt = NaN),
      [...allTales().values()].map((q) => [q.b.id, q.is?.name || "word", !!q.hint])
    ),
    taleOf: (id) => ((talesAt = NaN), allTales().get(id)),
    teller,
    leaveWord,
    unfit: (b, id, job) => unfit(b, findWork(id), job),
    practice,
    novice: (b) => novice(b),
    workedWith: (b) => workedWith(b),
    crewSpot: (b) => crewSpot(b),
    gestures: (b) => gestures(b),
    get drift() {
      return drift;
    },
    set drift(v) {
      drift = v;
    },
    driftX,
    reelIn,
    problemAt: (k, x, y) => problem({ k, x, y }),
    dockTalk,
    fishStep,
    wear,
    newCoat: (id) => dressWolf(id, COATS[0]),
    get S() {
      return S;
    },
    get placing() {
      return placing;
    },
    clearFloats: () => (floats = []),
    get floats() {
      return floats;
    },
    get cooking() {
      return usingA("fire");
    },
    settle,
    sides,
    quests,
    whoseGoal,
    livesIn,
    pull,
    friends,
    favorite,
    sendBack,
    kinOf,
    dawn,
    lv,
    openLand,
    land: () => [X0, X1],
    get strips() {
      return strips;
    },
    get sewing() {
      return sewing;
    },
    get sawing() {
      return usingA("bench");
    },
    dropAt,
    dropLogs,
    looseLogs,
    haulers,
    madeErrand,
    needsOn,
    wantsAt,
    useFire,
    cookStep,
    craftStep,
    stationsOn,
    tradeMenu,
    stationMenu,
    huntTeams,
    tracksFor,
    prizes,
    routes,
    bothMails,
    mailMenu,
    standing,
    get menu() {
      return menu;
    },
    nextCraft,
    tracker,
    chasers,
    improve,
    get fishing() {
      return fishing;
    },
    hold: reelIn,
    castLine,
    byWater,
    fishTalk,
    manTalk,
    get rocking() {
      return rocking;
    },
    layout,
    room,
    fits,
    have,
    pocket,
    pocketIn,
    stash,
    plan,
    onThem,
    haulStep,
    builtRows,
    fell,
    get carving() {
      return carving;
    },
    spare,
    nextBody,
    bite,
    packMeat,
    slotsOf,
    handle,
    TOOLS,
    TOOLPICS,
    handTool,
    packUp,
    bagKind,
    toolTalk,
    packTalk,
    slots,
    handyFish,
    withTool,
    digs,
    boneTalk,
    feed,
    goals,
    listOf,
    tooWild,
    mySide,
    grass,
    outdoors,
    wet,
    BR,
    riverX,
    note,
    startShift,
    sleep,
    orderFor,
    openShop,
    openMail,
    manFar,
    places,
    held,
    learnGuard,
    payFor,
    canMake,
    abode,
    shareFood,
    freeHuts,
    openStore,
    villageTotal,
    villageBest,
    forestTotal,
    forestBest,
    CHAIR,
    HEAP,
    get chases() {
      return chases;
    },
    get naps() {
      return naps;
    },
    get raid() {
      return raid;
    },
    plots,
    benchFor,
    openStation,
    workOf,
    crewOf,
    crewMenu,
    followers,
    putTo,
    flooded,
    planFlood,
    turnTide,
    cutOff,
    task,
    floodIn,
    waterTalk,
    riverTalk,
    wolfTalk,
    neighbourTalk,
    wildTalk,
    get rally() {
      return rally;
    },
    known,
    lacking,
    plansOn,
    readyPlan,
    toMake,
    boards,
    canCut,
    doing,
    crops,
    nextCrop,
    farmNote,
    canPick,
    postTalk,
    groundTalk,
    lateTalk,
    shopTalk,
    seller,
    clerkAt,
    sayingOf,
    smallTalk,
    farmerTalk,
    cookTalk,
    hunterTalk,
    haulerTalk,
    understood: (line) => [...grasp(line, S), got(line)],
    mayTrade,
    markBench,
    useBench,
    pal,
    postOf,
    guardAt,
    setJob,
    assign,
    letGo,
    blow,
    brave,
    howl,
    pick,
    openWho,
    get sc() {
      return sc;
    },
    get cam() {
      return { ...cam, sc };
    },
    get down() {
      return down;
    },
    get keys() {
      return keys;
    },
    daysOf,
    sharers,
    get shop() {
      return shop;
    },
    SHOP,
    wanted: (c) => wanted(c),
    get hutIn() {
      return hutIn;
    },
    abodes,
    onGround,
    HUTROOM,
    DOOR,
    ROOM,
    denSpots,
    denned,
    scared,
    enterDen,
    get lesson() {
      return lesson;
    },
    get stick() {
      return stick;
    },
    trees,
    tents,
    giveHut,
    hutList,
    freeHuts,
    wantHut,
    homeOf,
    shift,
    blocks,
    bushes,
    eat,
    problem,
    leftIn,
    get trails() {
      return trails;
    },
    get prey() {
      return prey;
    },
    get sticks() {
      return sticks;
    },
    rocks,
    person,
    STORE,
    HUNTER,
    keepOff,
    MAN,
    FIRE,
    get menu() {
      return menu;
    },
    get talking() {
      return talking;
    },
    set keys(k) {
      keys = k;
    },
    step,
    draw,
    emit,
    option,
    today,
    cantHear,
    startVend,
    stopVend,
    serveNext,
    restock,
    fullWares,
    paidFor,
    get vend() {
      return vend;
    },
    lookOf,
    woodsy,
    towny,
    askHome,
    hutOf,
    reach,
    whose,
    get grab() {
      return grab;
    },
  };
  frame = requestAnimationFrame(loop);
  return {
    act,
    gather: gatherUp,
    stationDo,
    gesture,
    slotDo,
    moveAll,
    askFor,
    takeMade,
    moveSlot,
    swapStacks,
    move: moveThing,
    keep: setKeep,
    lookIn,
    unbuild,
    wreck: startWreck,
    upgrade,
    slot: openSlot,
    craft: () => openMenu("craft"),
    make,
    sell,
    buy,
    send,
    standing,
    takeJob,
    takeApart,
    place: () => place(true),
    cancel: () => place(false),
    howl,
    reel: reelIn,
    switchSound,
    choose,
    askAbout,
    panel: () => openMenu("panel"),
    goals: openGoals,
    log: () => openMenu("log"),
    setTab,
    wear,
    closeMenu,
    setJob,
    assign,
    letGo,
    blow,
    debug,
    // Stop everything while he looks at his saves
    hold(on) {
      frozen = on;
      keys = {};
      stick = null;
      save();
    },
    // This save was just wiped, so don't write it back on the way out
    forget: () => (S.open = false),
    destroy() {
      save();
      setPlace({});
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      ro.disconnect();
      top.remove();
      listen.forEach(([t, n, f]) => t.removeEventListener(n, f));
    },
  };
}