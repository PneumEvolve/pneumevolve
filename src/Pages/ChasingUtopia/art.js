// Chasing Utopia: pixel art and the map.
// Every sprite is drawn from the letters below, so there are no image files to load.
// To change a sprite, edit its rows: each letter is one pixel, and the palette says what colour it is.

export const T = 16; // tile size in pixels
const WW = 58 * T; // how wide the map is at first
export const HH = 36 * T; // and how tall
export const STRIP = 12 * T; // how wide one new piece of land is
// The left and right edge of the map right now. New land moves them apart.
export let X0 = 0,
  X1 = WW;
export const DEN = { x: 13 * T, y: 18 * T }; // the wolf pile
export const BR = 18 * T; // the y position of the path and bridge
export const FIRE = { x: 49 * T, y: 18 * T }; // the village fire
let seed = 7;
const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same "random" map every time

const mk = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
function outline(c, col = [22, 34, 32]) {
  const o = mk(c.width + 2, c.height + 2),
    g = o.getContext("2d");
  g.drawImage(c, 1, 1);
  const d = g.getImageData(0, 0, o.width, o.height),
    s = d.data.slice(),
    w = o.width;
  for (let y = 0; y < o.height; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (s[i + 3]) continue;
      const n = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < o.height && s[(Y * w + X) * 4 + 3] > 0;
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) {
        d.data[i] = col[0];
        d.data[i + 1] = col[1];
        d.data[i + 2] = col[2];
        d.data[i + 3] = 255;
      }
    }
  g.putImageData(d, 0, 0);
  return o;
}
function bake(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length)),
    c = mk(w, rows.length),
    g = c.getContext("2d");
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
  return outline(c);
}
const WOLF = [
  "................b.b.....",
  "................bbbb....",
  "dd..............bbebb...",
  "bbd.............bbbbbbe.",
  "bbbd..ddddddddddbbbllll.",
  ".bbbddbbbbbbbbbbbbbll...",
  "..bbbbbbbbbbbbbbbll.....",
  "....bbbbbbbbbbbbbl......",
  "....bbbllllllllbb.......",
];
const LEGS = {
  a: [
    "....bbb......bbb........",
    "....b.b......b.b........",
    "....b.b......b.b........",
    "....d.d......d.d........",
  ],
  b: ["...bbbb......bbbb.......", "..bb..bb....bb..bb......", "..d....d....d....d......"],
};
const LIE = [
  "..............b.b.",
  "..ddddddddd..bbbb.",
  ".bbbbbbbbbbddbbebb",
  "bbbbbbbbbbbbbbbbbe",
  "bbbbbbbbbbbbbblll.",
  "lbbbbbbbbbbbbbb...",
  ".ddddddddddddd....",
];
const HOWL = [
  "....................be.",
  "...................bbl.",
  "................b.bbb..",
  "................bbebb..",
  "dd..............bbbb...",
  "bbd...ddddddddddbbbl...",
  ".bbbddbbbbbbbbbbbbbl...",
  "..bbbbbbbbbbbbbbbll....",
  "....bbbbbbbbbbbbbl.....",
  "....bbbllllllllbb......",
  ...LEGS.a,
];
const PUP = [
    "..........b.b..",
    "..........bbb..",
    "d.........bebe.",
    "bd..ddddddbbll.",
    ".bbbbbbbbbbb...",
    "...bbbbbbbb....",
    "...bllllllb....",
  ],
  PL = { a: ["...b.b..b.b....", "...d.d..d.d...."], b: ["..bb.b..b.bb...", "..d..d..d..d..."] };
const PLIE = [".........b.b.", "..dddddd.bbb.", ".bbbbbbbbbebe", "bbbbbbbbbbll.", ".dddddddddd.."];
const wolfSet = (b, d, l, pup) => {
  const p = { b, d, l, e: "#0d1513" };
  return pup
    ? {
        a: bake([...PUP, ...PL.a], p),
        b: bake([...PUP, ...PL.b], p),
        lie: bake(PLIE, p),
        howl: bake([...PUP, ...PL.a], p),
      }
    : {
        a: bake([...WOLF, ...LEGS.a], p),
        b: bake([...WOLF, ...LEGS.b], p),
        lie: bake(LIE, p),
        howl: bake(HOWL, p),
      };
};
const HEAD = ["...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh.."],
  TOP = ["..tttttttt..", ".sttttttuts.", ".sttttttuts.", ".suuuuuuuus.", "..ttttttut.."];
const F = {
  d: ["..hhsssshh..", "..hsessesh..", "..hssssssh..", "...ssssss..."],
  u: ["..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh..."],
};
const SIDE = [
  "...hhhhhh...",
  "..hhhhhhhh..",
  "..hhhhhhhh..",
  "..hhhhssss..",
  "..hhhssses..",
  "...hhsssss..",
  "....ssss....",
  "...tttttt...",
  "...ttsstu...",
  "...ttsstu...",
  "...uussuu...",
  "...tttttu...",
];
const L0 = ["...ss..ss...", "...ss..ss...", "...ff..ff..."],
  L1 = ["...ss..ss...", "...ff..ss...", ".......ff..."],
  L2 = ["...ss..ss...", "...ss..ff...", "...ff......."],
  S0 = ["....ssss....", "....ss.s....", "....ff.f...."],
  S1 = ["...ss.ss....", "..ss...ss...", "..ff...ff..."];
const human = (h, t, u) => {
  const p = { h, t, u, s: "#dca07a", e: "#1a1210", f: "#5d4030" };
  return {
    d: [L0, L1, L2].map((l) => bake([...HEAD, ...F.d, ...TOP, ...l], p)),
    u: [L0, L1, L2].map((l) => bake([...HEAD, ...F.u, ...TOP, ...l], p)),
    s: [S0, S1, S0].map((l) => bake([...SIDE, ...l], p)),
  };
};
const DEER = [
  "................a..a..a",
  "................aa.a.aa",
  ".................aaaa..",
  "..................aa...",
  "................bbbbb..",
  "...............bbbbebb.",
  "................bbbbbbe",
  "................bbblll.",
  "...............bbb.....",
  "..dddddddddddddbbb.....",
  ".lbbbwbbwbbbbbbbbb.....",
  ".lbbbbbbbwbbbbbbb......",
  "..bbbwbbbbbwbbbbb......",
  "..bbbbllllllbbbb.......",
];
const DP = { b: "#b8743f", d: "#8d5430", l: "#f0dcc0", w: "#e9c79b", a: "#e6d3ac", e: "#0d1513" },
  RAB = ["......b.b.", "......b.b.", "......bbb.", "..bbbbbebb", ".bbbbbbbbb", "wbbbbbbbb.", ".bbbbllb.."],
  RP = { b: "#cbb9a0", l: "#efe5d6", w: "#fff", d: "#8d7a63", e: "#0d1513" };
export const PREY = {
  deer: [
    bake([...DEER, "..bbb......bbbb", "..b.b......b..b", "..b.b......b..b", "..d.d......d..d"], DP),
    bake([...DEER, "..bbbb.....bbbbb", ".bb..b....bb...b", ".d...d....d....d"], DP),
  ],
  rabbit: [bake([...RAB, "..dd..dd.."], RP), bake([...RAB, ".dd....dd."], RP)],
};
export const COOKED = bake(["..bbbb...", ".bdbbdb..", ".bbdbbdb.", "..bbdbbww", "....bb.w."], {
  b: "#8a4a26",
  d: "#5a2d17",
  w: "#fff3e0",
});
export const BRANCH = bake(
  ["........bb.", "..b....bd..", "...bbbbd...", "..bdddd....", "bbd..b.....", ".d....b...."],
  {
    b: "#9a6b42",
    d: "#6b4629",
  },
);
export const FLINT = bake(["...ll...", "..lgggg.", ".lggddg.", "lggdddd.", ".gddd..."], {
  l: "#c9d2d6",
  g: "#7d8a92",
  d: "#4f5a62",
});
export const STONE = bake(["..lll..", ".lgggd.", "lggggdd", "gggdddd", ".ddddd."], {
  l: "#c4cbcc",
  g: "#98a2a3",
  d: "#6c777a",
});
const ROCKROWS = [
  "......llll......",
  "....llggggll....",
  "...lggggggggd...",
  "..lgggflgggggd..",
  ".lgggggggffggdd.",
  ".lggflgggggggdd.",
  "lgggggggggggddd.",
  "gggggggfggggdddd",
  ".dgggggggggdddd.",
];
const RP2 = { l: "#b7bfc0", g: "#8b9596", d: "#626d70" };
// [with flint left in it, picked clean]
export const ROCK = [bake(ROCKROWS, { ...RP2, f: "#2f3a42" }), bake(ROCKROWS, { ...RP2, f: "#8b9596" })];
const BUSHROWS = [
  ".....llll.......",
  "...llggrgll.....",
  "..lgrgggggglll..",
  ".lgggggrgggggll.",
  ".ggrggggggrgggd.",
  "lgggggrgggggggdd",
  "ggrgggggggrggrdd",
  "dggggrggrggggddd",
  ".ddgggggggggddd.",
  "..ddddddddddd...",
];
const BP = { l: "#5aa35a", g: "#3c8249", d: "#2a5f3b" };
// [with raspberries, picked]
export const BUSH = [bake(BUSHROWS, { ...BP, r: "#e2466b" }), bake(BUSHROWS, { ...BP, r: "#3c8249" })];
export const BERRIES = bake(["...gg...", "..rrgrr.", ".rprrrpr", ".rrrrrrr", "..rprrr.", "...rrr.."], {
  g: "#5aa35a",
  r: "#e2466b",
  p: "#ff9db0",
});
export const MEAT = bake(["..rrrr...", ".rrrrrr..", ".rrwrrrw.", "..rrrrrww", "....rr.w."], {
  r: "#c4463a",
  w: "#fff3e0",
});
export const BOY = human("#2d1c14", "#8a5b3a", "#5f3d27");
// The boy sitting down: the same sprite with his legs tucked away
export const SIT = mk(BOY.s[0].width, BOY.s[0].height - 4);
SIT.getContext("2d").drawImage(BOY.s[0], 0, 0);
const FOLK = [
  human("#b98a3a", "#3f6fa8", "#2c5080"),
  human("#5a2f1c", "#a8483f", "#7a322c"),
  human("#ecebe4", "#6f8159", "#4e5b40"),
];
// Somebody in a rocking chair, or an empty one
const rocker = (him, legs) => {
  const lap = FOLK[2].s[0].height - 5, // where his legs would start
    c = mk(28, lap + 13),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    },
    [dark, wood, light] = ["#22302d", "#7a3f2c", "#a35a3d"];
  // The back of the chair, then him from the waist up
  f(dark, 1, 6, 5, lap);
  f(light, 2, 7, 3, lap - 2);
  if (him) {
    g.drawImage(him, 0, 0, him.width, lap, 5, 0, him.width, lap);
    // His lap, shins and boots
    f(dark, 7, lap - 1, 15, 5);
    f(legs, 8, lap, 13, 3);
    f(dark, 17, lap + 2, 6, 8);
    f(legs, 18, lap + 2, 4, 5);
    f("#5d4030", 18, lap + 7, 5, 2);
  } else {
    // The arm rest
    f(dark, 4, lap - 3, 13, 3);
    f(light, 5, lap - 2, 11, 1);
  }
  // The seat, its legs and the rockers
  f(dark, 1, lap + 3, 16, 4);
  f(light, 2, lap + 4, 14, 2);
  f(dark, 3, lap + 7, 3, 3);
  f(dark, 13, lap + 7, 3, 3);
  f(dark, 0, lap + 9, 20, 4);
  f(wood, 1, lap + 10, 18, 2);
  return c;
};
export const OLDMAN = rocker(FOLK[2].s[0], "#4e5b40");
export const ROCKER = rocker(null);
export const ROCKING = rocker(BOY.s[0], "#5f3d27");
export const AXE = bake(
  [
    ".gggb..",
    "wgggbb.",
    "wwggbb.",
    "wgggbb.",
    ".gg.b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
    "....b..",
  ],
  { w: "#e8eef0", g: "#98a5aa", b: "#7a5534" },
);
function pine(k) {
  const w = 28 + k * 2,
    h = 40 + k * 3,
    c = mk(w, h),
    g = c.getContext("2d"),
    m = w / 2;
  g.fillStyle = "#5d3d2a";
  g.fillRect(m - 2, h - 7, 5, 7);
  g.fillStyle = "#452c1f";
  g.fillRect(m + 1, h - 7, 2, 7);
  [
    [0, 15, 0.5],
    [9, 17, 0.75],
    [20, h - 26, 1],
  ].forEach(([y0, th, ws]) => {
    for (let y = 0; y < th; y++) {
      const hw = Math.max(1, Math.round(((y + 1) / th) * (m - 1) * ws) - (y % 4 === 3 ? 0 : 1));
      for (let x = -hw; x <= hw; x++) {
        const r = x / hw;
        g.fillStyle =
          y > th - 3
            ? "#1c4a3c"
            : r < -0.25
              ? y % 5 === 1 && x % 3 === 0
                ? "#63b06f"
                : "#3f8f62"
              : r < 0.4
                ? "#2f7554"
                : "#235c47";
        g.fillRect(m + x, y0 + y, 1, 1);
      }
    }
  });
  return outline(c, [16, 42, 36]);
}
export const PINES = [0, 1, 2].map(pine);
function house(r, r2) {
  const c = mk(56, 50),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  f("#c49a68", 5, 24, 46, 25);
  for (let i = 0; i < 5; i++) f("#a67d4f", 5, 28 + i * 5, 46, 1);
  f("#7f5b38", 5, 24, 2, 25);
  f("#7f5b38", 49, 24, 2, 25);
  for (let y = 0; y < 26; y++) {
    const i = y < 4 ? 4 - y : 0;
    f(y % 5 === 4 ? r2 : r, i, y, 56 - 2 * i, 1);
  }
  f(r2, 0, 24, 56, 2);
  f("#5d3d2a", 23, 33, 11, 16);
  f("#7a5238", 24, 34, 9, 15);
  f("#ffd97a", 31, 41, 1, 2);
  f("#5d3d2a", 9, 31, 9, 9);
  f("#ffe59a", 10, 32, 7, 7);
  f("#5d3d2a", 13, 32, 1, 7);
  f("#5d3d2a", 38, 31, 9, 9);
  f("#ffe59a", 39, 32, 7, 7);
  f("#5d3d2a", 42, 32, 1, 7);
  return outline(c);
}
export const HOUSES = [house("#a34b3e", "#7d352d"), house("#54719c", "#3d5479")];

// The stockpile: an open shed with crates and a barrel
export const SHED = (() => {
  const c = mk(46, 40),
    f = (col, x, y, w, h) => {
      const g = c.getContext("2d");
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  f("#6b4a30", 4, 14, 38, 25);
  f("#4a3120", 6, 16, 34, 21);
  f("#a67d4f", 3, 12, 3, 27);
  f("#a67d4f", 40, 12, 3, 27);
  for (let y = 0; y < 13; y++)
    f(y % 4 === 3 ? "#8a6a2c" : "#c9a04a", 3 - Math.min(3, y >> 1), y, 40 + 2 * Math.min(3, y >> 1), 1);
  f("#b98a5a", 8, 26, 12, 11);
  f("#8f653c", 8, 30, 12, 1);
  f("#8f653c", 13, 26, 1, 11);
  f("#9a6b42", 29, 24, 9, 13);
  f("#5d6a70", 29, 27, 9, 1);
  f("#5d6a70", 29, 33, 9, 1);
  return outline(c);
})();

// A one-room hut, with the same roof as the storehouse
export const HUT = (() => {
  const c = mk(42, 38),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  f("#b98a5a", 5, 18, 32, 20);
  for (let i = 0; i < 4; i++) f("#976b41", 5, 22 + i * 5, 32, 1);
  f("#7f5b38", 5, 18, 2, 20);
  f("#7f5b38", 35, 18, 2, 20);
  for (let y = 0; y < 20; y++) {
    const w = 10 + Math.round(y * 1.7);
    f(
      y % 5 === 4 ? "#8a6a2c" : y % 5 === 0 ? "#dbb55f" : "#c9a04a",
      21 - Math.min(21, w / 2),
      y,
      Math.min(42, w),
      1,
    );
  }
  f("#5d3d2a", 16, 24, 10, 14);
  f("#3a261a", 17, 25, 8, 13);
  f("#5d3d2a", 28, 24, 6, 6);
  f("#ffe59a", 29, 25, 4, 4);
  return outline(c);
})();
// The trader's shop: a counter under a striped roof
export const STALL = (() => {
  const c = mk(38, 32),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  f("#7f5b38", 2, 8, 2, 24);
  f("#7f5b38", 34, 8, 2, 24);
  for (let i = 0; i < 6; i++) {
    const col = i % 2 ? "#f3ead8" : "#7a4f9a";
    f(col, 1 + i * 6, 0, 6, 9);
    f(col, 2 + i * 6, 9, 4, 2);
  }
  f("#a9794b", 1, 20, 36, 3);
  f("#8a5f39", 2, 23, 34, 9);
  f("#6f4a2b", 13, 23, 1, 9);
  f("#6f4a2b", 24, 23, 1, 9);
  f("#c4463a", 6, 17, 4, 3);
  f("#ffd97a", 28, 17, 3, 3);
  return outline(c);
})();
export const BENCH = (() => {
  const c = mk(26, 15),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  // One log with a flat top, on four legs
  f("#6f4a2b", 3, 7, 3, 8);
  f("#6f4a2b", 20, 7, 3, 8);
  f("#54371f", 8, 7, 2, 6);
  f("#54371f", 16, 7, 2, 6);
  f("#b98a5a", 1, 3, 24, 3);
  f("#8a5f39", 1, 6, 24, 3);
  f("#d9b98c", 1, 3, 24, 1);
  // The saw
  f("#c4cbcc", 15, 1, 7, 2);
  f("#7a4b2c", 22, 0, 3, 3);
  return outline(c);
})();
export const TENT = bake(
  [
    "............p.............",
    "...........wwd............",
    "..........wwwwd...........",
    ".........wwwwwdd..........",
    "........wwwwkwwdd.........",
    ".......wwwwkkwwwdd........",
    "......wwwwwkkkwwwdd.......",
    ".....wwwwwkkkkwwwwdd......",
    "....wwwwwwkkkkkwwwwdd.....",
    "...wwwwwwkkkkkkwwwwwdd....",
    "..wwwwwwwkkkkkkkwwwwwdd...",
    ".wwwwwwwkkkkkkkkwwwwwwdd..",
    "wwwwwwwwkkkkkkkkkwwwwwwdd.",
  ],
  { w: "#d8c9a4", d: "#a8956c", k: "#3b2f26", p: "#7a5534" },
);
export const FUR = bake(
  ["..f..f...", ".ffffff..", "ffwwwwff.", "ffwwwwfff", ".fwwwwff.", ".ffffff..", ".ff..ff.."],
  { f: "#a3713f", w: "#d9b98c" },
);
// A little bed made of furs, seen from the front
export const BED = bake(
  [
    "......ffffffffffffffff......",
    "....ffwwwwwwwwwwwwwwwwff....",
    "..ffwwwwwdwwwwwwwwdwwwwwff..",
    ".fwwwwwwwwwwwwwwwwwwwwwwwwf.",
    ".fwwdwwwwwwwwdwwwwwwwwdwwwf.",
    "ffwwwwwwwwwwwwwwwwwwwwwwwwff",
    "fffwwwwwwdwwwwwwwwdwwwwwwfff",
    ".ffffwwwwwwwwwwwwwwwwwwffff.",
    ".ddfffffffffffffffffffffdd..",
    "...dddffffffffffffffffddd...",
    "......dddddddddddddddd......",
  ],
  { f: "#a3713f", w: "#e3c79c", d: "#7c5229" },
);
export const BAG = bake(
  ["...bb...", "..b..b..", ".bbbbbb.", ".bllllb.", "bblyylbb", "bllllllb", "bllllllb", ".bbbbbb."],
  { b: "#7a5534", l: "#b98a5a", y: "#ffd97a" },
);
// The signs at the edge of the map: a coin on the village's, and a piece of meat on the forest's
const signpost = (mark, col) => {
  const c = mk(20, 21),
    g = c.getContext("2d"),
    f = (k, x, y, w, h) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    };
  f("#6f4a2b", 9, 11, 3, 10);
  f("#8a5f39", 0, 0, 20, 12);
  f("#b98a5a", 1, 1, 18, 10);
  f("#d9b98c", 1, 1, 18, 1);
  mark.forEach((row, y) => [...row].forEach((k, x) => k !== "." && f(col[k], 6 + x, 3 + y, 1, 1)));
  return outline(c);
};
export const SIGNS = {
  e: signpost(["..ccc...", ".clccd..", ".cccdd..", ".ccddd..", "..ddd..."], {
    c: "#b9c3cc",
    l: "#ffffff",
    d: "#7b8894",
  }),
  w: signpost(["..rrr...", ".rprrr..", ".rrrrrw.", "..rrrdww", "...dd.w."], {
    r: "#c8413c",
    p: "#f09a8e",
    d: "#8f2a2c",
    w: "#f3ead8",
  }),
};
export const STUMP = bake(
  ["..llllll..", ".lwwwwwwl.", ".lwllllwl.", ".dlwwwwld.", ".dddddddd.", "dd.dddd.dd"],
  {
    l: "#a9794b",
    w: "#e0b98a",
    d: "#5d3d2a",
  },
);
export const LAMP = bake(
  [
    "..kkkk....",
    ".k...k....",
    ".k..kkk...",
    ".k..kykk..",
    ".k..yoyk..",
    ".k..yoyk..",
    ".k..kkkk..",
    ".k........",
    ".k........",
    ".k........",
    "kkk.......",
  ],
  { k: "#4a3a30", y: "#ffe59a", o: "#ff9d4a" },
);
export const LOG = bake([".bbbbbbb..", "bbdbbbdwl.", "bdbbdbwlwl", "bbbdbbwwlw", ".ddddddww."], {
  b: "#8a5f39",
  d: "#5d3d2a",
  w: "#e0b98a",
  l: "#b98a5a",
});
export const BOARD = bake(
  ["....llllll", "...lbbbbbd", "..lbbbbbd.", ".lbbbbbd..", "lbbbbbd...", "dddddd...."],
  {
    l: "#e8c48e",
    b: "#cfa066",
    d: "#8a5f39",
  },
);
export const SILVER = bake(
  ["..cccc..", ".clllcd.", "clcccccd", "clccdccd", "clccdccd", "cccccccd", ".cccccd.", "..dddd.."],
  {
    c: "#b9c3cc",
    l: "#f4f8fb",
    d: "#6f7c88",
  },
);
const COPPER = bake(
  ["..cccc..", ".clllcd.", "clcccccd", "clccdccd", "clccdccd", "cccccccd", ".cccccd.", "..dddd.."],
  {
    c: "#d07a3e",
    l: "#ffc08a",
    d: "#8d4a22",
  },
);
const CARROT = bake(
  ["......g..", ".....g.g.", "....oog..", "...oooog.", "..oooo...", ".oodo....", ".oo......", "o........"],
  {
    o: "#f28c3a",
    d: "#c96a22",
    g: "#5fbf5a",
  },
);
export const TREAT = bake(["bb.....bb", "bbb...bbb", ".bbbbbbb.", ".ddddddd.", "bbd...bbd", "bd.....bd"], {
  b: "#e0b070",
  d: "#a87539",
});
export const COLLAR = bake(
  ["..pppp...", ".p....p..", "p......p.", "p......p.", ".pwppwp..", "..pypp...", "...yy....", "...yy...."],
  {
    p: "#e24d8f",
    w: "#ffffff",
    y: "#ffe27a",
  },
);

// The farm
export const HEN = [
  bake(
    ["....r....", "...www...", "...wkoo..", "w..www...", "wwwwwww..", ".wwwwww..", "..wwww...", "...o.o..."],
    {
      w: "#f3ead8",
      k: "#1a1420",
      r: "#d8413a",
      o: "#f2a13a",
    },
  ),
  bake(
    [".........", ".........", "w........", "wwwww....", ".wwwwwwr.", ".wwwwwkw.", "..wwww.oo", "..o.o...."],
    {
      w: "#f3ead8",
      k: "#1a1420",
      r: "#d8413a",
      o: "#f2a13a",
    },
  ),
];
export const SPROUT = bake(["...g...", ".g.g.g.", "..ggg..", "...g...", ".ddddd.", "ddddddd"], {
  g: "#5fbf5a",
  d: "#7a5534",
});
// The pup's bone
export const BONE = bake(["..w.w...", "..www...", "...w....", "...w....", ".ddwdd..", "ddddddd."], {
  w: "#f3ead8",
  d: "#7a5534",
});

// ---------- The map ----------
export const RW = 58; // river width
export const riverX = (y) => 38 * T + Math.round(Math.sin(y / 70) * 9 + Math.sin(y / 23) * 3); // left bank at a given y
export const homes = [
  { x: 45 * T, y: 12 * T, i: 0 },
  { x: 53 * T, y: 11 * T + 6, i: 1 },
  { x: 53.5 * T, y: 25 * T, i: 0 },
  { x: 45 * T, y: 27 * T, i: 1 },
];
// Where the old man sits: on the porch of the first house
export const MAN = { x: homes[0].x - 13, y: homes[0].y + 12 };
export const CHAIR = { x: homes[0].x + 20, y: homes[0].y + 12 }; // the empty one next to him
export const HEAP = { x: DEN.x + 56, y: DEN.y - 34 }; // where the pack keeps its meat
export const trees = [];
for (let i = 0; i < 2600 && trees.length < 210; i++) {
  const x = sr() * WW,
    y = 20 + sr() * (HH - 24),
    v = x > riverX(y) + RW;
  if (x > riverX(y) - 20 && x < riverX(y) + RW + 16) continue;
  if (Math.hypot(x - DEN.x, y - DEN.y) < 78 || (Math.abs(y - BR) < 22 && x > DEN.x)) continue;
  if (v && Math.hypot((x - FIRE.x) * 0.8, y - FIRE.y) < 130) continue;
  const edge = Math.min(x, y, WW - x, HH - y) < 34;
  if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < (edge ? 15 : 30))) continue;
  trees.push({ x: x | 0, y: y | 0, k: (sr() * 3) | 0, r: 5 });
}
export const ground = mk(WW, HH);
{
  const g = ground.getContext("2d");
  g.fillStyle = "#5fa653";
  g.fillRect(0, 0, WW, HH);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = sr() < 0.5 ? "#68b05a" : "#569b4d";
    const x = (sr() * WW) | 0,
      y = (sr() * HH) | 0,
      w = (6 + sr() * 26) | 0;
    g.fillRect(x, y, w, (3 + sr() * 5) | 0);
    g.fillRect(x + 3, y - 2, w - 5, 9);
  }
  const blob = (cx, cy, rx, ry, col) => {
    g.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.sqrt(1 - (y * y) / ry / ry) * rx + Math.sin(y * 0.9) * 2;
      g.fillRect((cx - w) | 0, (cy + y) | 0, (w * 2) | 0, 1);
    }
  };
  blob(DEN.x, DEN.y, 52, 34, "#a5854f");
  blob(DEN.x, DEN.y - 1, 47, 30, "#b89660");
  blob(FIRE.x, FIRE.y, 74, 48, "#a5854f");
  blob(FIRE.x, FIRE.y - 1, 69, 44, "#c2a06a");
  for (let x = DEN.x + 40; x < FIRE.x - 50; x++) {
    const y = BR + Math.sin(x / 28) * 3;
    g.fillStyle = "#b89660";
    g.fillRect(x, (y - 5) | 0, 1, 11);
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = ["#c9ad7a", "#94743f"][i % 2];
    const a = sr() * 6.3,
      r = sr();
    g.fillRect((DEN.x + Math.cos(a) * r * 44) | 0, (DEN.y + Math.sin(a) * r * 27) | 0, 2, 1);
  }
  for (let i = 0; i < 1500; i++) {
    const x = (sr() * WW) | 0,
      y = (sr() * HH) | 0;
    if (Math.hypot(x - DEN.x, (y - DEN.y) * 1.5) < 56 || Math.hypot(x - FIRE.x, (y - FIRE.y) * 1.5) < 78)
      continue;
    g.fillStyle = "#437f42";
    g.fillRect(x, y, 1, 3);
    g.fillRect(x + 2, y + 1, 1, 2);
    if (i % 13 === 0) {
      g.fillStyle = ["#ffe27a", "#f6f3ff", "#5b63d6"][i % 3];
      g.fillRect(x + 1, y - 1, 2, 2);
    }
  }
  for (let y = 0; y < HH; y++) {
    const x = riverX(y);
    g.fillStyle = "#c2a06a";
    g.fillRect(x - 4, y, RW + 8, 1);
    g.fillStyle = "#2f6fa3";
    g.fillRect(x, y, RW, 1);
    g.fillStyle = "#3f88bd";
    g.fillRect(x + 4, y, RW - 8, 1);
  }
  const bx = riverX(BR) - 10;
  for (let i = 0; i < RW + 20; i += 5) {
    g.fillStyle = "#5d3d2a";
    g.fillRect(bx + i, BR - 10, 5, 21);
    g.fillStyle = i % 2 ? "#a9794b" : "#bb8a58";
    g.fillRect(bx + i, BR - 9, 4, 19);
  }
  // The porch
  const [porch] = homes;
  g.fillStyle = "#4a3120";
  g.fillRect(porch.x - 31, porch.y - 2, 62, 19);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? "#a9794b" : "#bb8a58";
    g.fillRect(porch.x - 30, porch.y - 1 + i * 4, 60, 3);
  }
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 5; c++) {
      const x = 46 * T + c * 11,
        y = 22 * T + r * 9 + 6;
      g.fillStyle = "#7a5534";
      g.fillRect(x - 2, y, 10, 6);
      g.fillStyle = "#5fbf5a";
      g.fillRect(x + 1, y - 3, 4, 5);
      g.fillStyle = "#f28c3a";
      g.fillRect(x + 2, y, 2, 2);
    }
}

// Stone deposits in the forest, where flint comes from
export const rocks = [];
for (let i = 0; i < 4000 && rocks.length < 7; i++) {
  const x = (30 + sr() * (riverX(BR) - 70)) | 0,
    y = (40 + sr() * (HH - 70)) | 0;
  if (Math.hypot(x - DEN.x, y - DEN.y) < 110 || Math.abs(y - BR) < 24) continue;
  if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 22)) continue;
  if (rocks.some((k) => Math.hypot(k.x - x, k.y - y) < 105)) continue;
  rocks.push({ x, y, r: 7 });
}
// Raspberry bushes, close to the pile
export const bushes = [];
for (let i = 0; i < 6000 && bushes.length < 6; i++) {
  const a = sr() * 6.283,
    d = 74 + sr() * 100,
    x = (DEN.x + Math.cos(a) * d) | 0,
    y = (DEN.y + Math.sin(a) * d * 0.85) | 0;
  if (Math.abs(y - BR) < 20 && x > DEN.x) continue;
  if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 18)) continue;
  if (trees.some((t) => Math.abs(t.x - x) < 24 && t.y > y && t.y - y < 50)) continue;
  if ([...rocks, ...bushes].some((k) => Math.hypot(k.x - x, k.y - y) < 44)) continue;
  bushes.push({ x, y, r: 6 });
}
// The village has its own, on its side of the river
for (const [x, y] of [
  [706, 316],
  [908, 240],
  [906, 278],
  [902, 318],
])
  bushes.push({ x, y, r: 6, town: true });
// The town stockpile, where the player manages the villagers
export const STORE = { x: 742, y: 252 };
// The carrot patch: 15 plots, in 3 rows of 5
export const FIELD = { x: 762, y: 370 };
export const plots = Array.from({ length: 15 }, (_, i) => ({
  x: 46 * T + 3 + (i % 5) * 11,
  y: 22 * T + 12 + ((i / 5) | 0) * 9,
}));
// Where newcomers put up their tents
export const tents = [
  { x: 846, y: 272 },
  { x: 852, y: 318 },
  { x: 800, y: 352 },
  { x: 700, y: 346 },
  { x: 820, y: 236 },
  { x: 880, y: 294 },
  { x: 884, y: 250 },
  { x: 838, y: 350 },
];
// ---------- New land ----------
// Every piece is as tall as the map. The same list of pieces always makes the same land, so a save only has to
// remember which side each one was on: "e" for the village, "w" for the forest.
const first = { trees: trees.length, rocks: rocks.length, bushes: bushes.length };
export let strips = []; // { x, c }: the ground for each one
function stripGround(random) {
  const c = mk(STRIP, HH),
    g = c.getContext("2d");
  g.fillStyle = "#5fa653";
  g.fillRect(0, 0, STRIP, HH);
  for (let i = 0; i < 190; i++) {
    g.fillStyle = random() < 0.5 ? "#68b05a" : "#569b4d";
    const x = (random() * STRIP) | 0,
      y = (random() * HH) | 0,
      w = (6 + random() * 26) | 0;
    g.fillRect(x, y, w, (3 + random() * 5) | 0);
    g.fillRect(x + 3, y - 2, w - 5, 9);
  }
  for (let i = 0; i < 310; i++) {
    const x = (random() * STRIP) | 0,
      y = (random() * HH) | 0;
    g.fillStyle = "#437f42";
    g.fillRect(x, y, 1, 3);
    g.fillRect(x + 2, y + 1, 1, 2);
    if (i % 13 === 0) {
      g.fillStyle = ["#ffe27a", "#f6f3ff", "#5b63d6"][i % 3];
      g.fillRect(x + 1, y - 1, 2, 2);
    }
  }
  return c;
}
function addStrip(side, n) {
  let s = (side === "w" ? 4001 : 9001) + n * 733;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647,
    west = side === "w",
    from = west ? X0 - STRIP : X1,
    edge = west ? X0 : X1;
  random();
  // The thick row of trees that used to be the edge thins out
  const kept = [];
  for (const t of trees)
    if (Math.abs(t.x - edge) < 36 && t.y > 34 && t.y < HH - 34) {
      if (kept.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < 46)) t.thin = true;
      else kept.push(t);
    }
  if (west) X0 -= STRIP;
  else X1 += STRIP;
  strips.push({ x: from, c: stripGround(random) });
  const near = (list, x, y, d) => list.some((t) => !t.thin && Math.hypot(t.x - x, t.y - y) < d);
  // Fewer trees on the village's side, so there's room for huts
  for (let i = 0, got = 0; i < 900 && got < (west ? 46 : 34); i++) {
    const x = from + random() * STRIP,
      y = 20 + random() * (HH - 24),
      wall = Math.min(west ? x - X0 : X1 - x, y, HH - y) < 34;
    if (near(trees, x, y, wall ? 15 : west ? 32 : 52)) continue;
    if (near(bushes, x, y, 18)) continue;
    trees.push({ x: x | 0, y: y | 0, k: (random() * 3) | 0, r: 5 });
    got++;
  }
  const spot = (list, d) => {
    for (let i = 0; i < 500; i++) {
      const x = (from + 40 + random() * (STRIP - 80)) | 0,
        y = (50 + random() * (HH - 100)) | 0;
      if (near(trees, x, y, 22) || near([...rocks, ...bushes], x, y, d)) continue;
      if (trees.some((t) => !t.thin && Math.abs(t.x - x) < 24 && t.y > y && t.y - y < 50)) continue;
      return list({ x, y });
    }
  };
  spot((p) => rocks.push({ ...p, r: 7 }), 60);
  for (let i = 0; i < 2; i++) spot((p) => bushes.push({ ...p, r: 6, ...(west ? {} : { town: true }) }), 60);
}
let solids = [];
export function setLand(list) {
  trees.length = first.trees;
  rocks.length = first.rocks;
  bushes.length = first.bushes;
  for (const t of trees) t.thin = false;
  strips = [];
  X0 = 0;
  X1 = WW;
  const count = { e: 0, w: 0 };
  for (const side of list) addStrip(side, count[side]++);
  solids = [...trees, ...rocks, ...bushes, ...FIXED];
}
const FIXED = [
  { ...FIRE, r: 6 },
  { x: MAN.x, y: MAN.y - 3, r: 6 },
  { x: CHAIR.x, y: CHAIR.y - 3, r: 6 },
  { x: STORE.x, y: STORE.y - 6, r: 13 },
];

setLand([]);

// During a flood the river is wider, and the bridge is under it
let high = 0;
export const setWater = (n) => (high = n);
export const wet = (x, y) => {
  const r = riverX(y),
    m = 3 + high;
  return x > r - m && x < r + RW + m && (high > 0 || !(y > BR - 9 && y < BR + 10));
};
// Keeps someone from walking through trees, rocks and fires
export function push(o, extra = []) {
  for (const t of [...solids, ...extra]) {
    if (t.gone) continue; // a tree that was cleared for good
    const dx = o.x - t.x,
      dy = o.y - t.y;
    if (dx > 24 || dx < -24 || dy > 24 || dy < -24) continue;
    const d = Math.hypot(dx, dy);
    if (d < t.r + 5 && d > 0) {
      o.x = t.x + (dx / d) * (t.r + 5);
      o.y = t.y + (dy / d) * (t.r + 5);
    }
  }
  o.x = Math.max(X0 + 12, Math.min(X1 - 12, o.x));
  o.y = Math.max(20, Math.min(HH - 8, o.y));
}

// ---------- Wolf colours: [body, dark, light] ----------
const COL = {
  old: ["#aab5b3", "#7f8c8b", "#dfe6e2"],
  mid: ["#5b6a68", "#3d4947", "#9aa8a4"],
  pup: ["#cf9a62", "#a3713f", "#f3dcb8"],
  new1: ["#8a97a8", "#626e80", "#ccd5de"],
  new2: ["#86634c", "#5d4232", "#c7a78d"],
  new3: ["#d5d8cf", "#a7aba2", "#ffffff"],
};
export const ART = {};
for (const k in COL) ART[k] = wolfSet(...COL[k], k === "pup");
export const dressWolf = (id, look) => (ART[id] = wolfSet(...look));
// Somebody with a bag on their back. The hauler's is huge, and it has another one on top.
const wearing = (who, huge) => {
  const pack = (im, k) => {
    const c = mk(im.width + 16, im.height + 2),
      g = c.getContext("2d"),
      box = (x, y, w, h, col = "#cbb684", dark = "#94804f") => {
        g.fillStyle = "#22302d";
        g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
        g.fillStyle = dark;
        g.fillRect(x, y + h - 2, w, 2);
        g.fillRect(x, y + ((h / 3) | 0), w, 1);
      },
      mid = c.width >> 1,
      him = () => g.drawImage(im, 8, 2);
    if (k === "s") {
      // On his back, behind him
      if (huge) {
        box(mid - 14, 7, 9, 10);
        box(mid - 12, 2, 6, 4, "#a8763f", "#7c5229");
      } else box(mid - 9, 11, 4, 6);
      him();
    } else if (k === "u") {
      him();
      if (huge) {
        box(mid - 6, 8, 12, 11);
        box(mid - 3, 4, 6, 3, "#a8763f", "#7c5229");
      } else box(mid - 3, 11, 6, 6);
    } else {
      if (huge) {
        box(mid - 9, 7, 18, 10);
        box(mid - 4, 1, 8, 4, "#a8763f", "#7c5229");
      }
      him();
      g.fillStyle = "#7c5229";
      for (const x of [mid - 3, mid + 2]) g.fillRect(x, 10, 1, 4);
    }
    return c;
  };
  return Object.fromEntries(["d", "u", "s"].map((k) => [k, who[k].map((im) => pack(im, k))]));
};
export const BOYBAG = wearing(BOY);
const HAULER = human("#1f1f28", "#8d8a52", "#64613a");
// What each person looks like. Newcomers get dressed as they arrive: [hair, shirt, shirt in the shade]
const LOOKS = { boy: BOY, cook: FOLK[0], hunter: FOLK[1], man: FOLK[2], hauler: HAULER };
const FURRED = {}, // and in fur clothes
  FURBAG = {};
const BAGGED = {}; // the same people, once somebody has given them a bag
export const dress = (id, look) => {
  LOOKS[id] = human(...look);
  delete BAGGED[id];
  delete FURRED[id];
  delete FURBAG[id];
};
// Wild people wear furs. Taking them off again brings back whatever they used to wear.
const TOWN_LOOKS = { ...LOOKS };
export const undress = (id, look) => {
  if (look) return dress(id, look);
  LOOKS[id] = TOWN_LOOKS[id];
  delete BAGGED[id];
  delete FURRED[id];
  delete FURBAG[id];
};
// Fur clothes go on instead of the shirt, so they never cover anybody's face
const furry = (im, pose) => {
  const c = mk(im.width, im.height),
    g = c.getContext("2d"),
    px = im.getContext("2d").getImageData(0, 0, im.width, im.height).data,
    put = (x, y, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    };
  g.drawImage(im, 0, 0);
  const plain = ["34,34,32", "22,34,32", "34,48,45", "220,160,122"];
  for (let y = 8; y < 13; y++)
    for (let x = 0; x < im.width; x++) {
      const i = (y * im.width + x) * 4;
      if (px[i + 3] < 9 || plain.includes([px[i], px[i + 1], px[i + 2]].join())) continue;
      put(
        x,
        y,
        y === 8
          ? "#f0dfbd"
          : y === 12
            ? x % 2
              ? "#e3c79c"
              : "#7c5229"
            : (x + y * 2) % 4
              ? "#a3713f"
              : "#7c5229",
      );
    }
  // A fluffy collar
  if (pose === "s") {
    for (const [x, y] of [
      [4, 9],
      [8, 9],
    ])
      put(x, y, "#f0dfbd");
  } else {
    for (const [x, y] of [
      [4, 9],
      [9, 9],
      [6, 9],
      [7, 9],
    ])
      put(x, y, "#f0dfbd");
  }
  return c;
};
const furs = (id) =>
  (FURRED[id] ||= Object.fromEntries(
    Object.entries(LOOKS[id] || FOLK[0]).map(([pose, list]) => [pose, list.map((im) => furry(im, pose))]),
  ));
export const sprites = (id, bag, pelt) =>
  pelt
    ? bag
      ? (FURBAG[id] ||= wearing(furs(id), id === "hauler"))
      : furs(id)
    : bag
      ? (BAGGED[id] ||= wearing(sprites(id), id === "hauler"))
      : LOOKS[id] || FOLK[0];
export const portrait = (id, pelt) =>
  ((pelt && furs(id).d[0]) || LOOKS[id]?.d[0] || ART[id]?.a || BOY.d[0]).toDataURL();

// What the sky is doing
const SUN = [
  "....s....",
  ".s.....s.",
  "...sss...",
  "..sssss..",
  "s.sssss.s",
  "..sssss..",
  "...sss...",
  ".s.....s.",
  "....s....",
];
const SETTING = ["....s....", ".s.....s.", "...sss...", "..sssss..", "s.sssss.s", "ggggggggg"];
const MOON = [
  "...mmm...",
  "..mmm....",
  ".mmm.....",
  ".mmm.....",
  ".mmm.....",
  ".mmmm...m",
  "..mmmmmm.",
  "...mmmm..",
];

const FULL = ["..mmmm..", ".mmcmmm.", "mmmmmmmm", "mcmmmccm", "mmmmmccm", "mmmcmmmm", ".mmmmmm.", "..mmmm.."];
// The moon on each of the 6 days: full, shrinking, new, growing. lit says how much of each row is bright.
const phase = (from, to) =>
  bake(
    FULL.map((row, y) => {
      const w = Math.sqrt(Math.max(0, 16 - (y - 3.5) ** 2)); // half as wide as the moon is here
      return [...row]
        .map((c, x) => (c === "." || (x + 0.5 - 4 >= from * w && x + 0.5 - 4 <= to * w) ? c : "d"))
        .join("");
    }),
    { m: "#eef0ff", c: "#c3cbf0", d: "#3a4a66" },
  );
export const MOONS = [
  phase(-2, 2),
  phase(-2, 0),
  phase(-2, -0.45),
  phase(3, 3),
  phase(0.45, 2),
  phase(0, 2),
].map((c) => c.toDataURL());

// Little pictures for the top bar
// Raw meat that's still in somebody's mouth
const PACKMEAT = mk(ART.mid.a.width + 3, 12);
{
  const g = PACKMEAT.getContext("2d"),
    head = ART.mid.a;
  g.drawImage(head, 12, 0, head.width - 12, 10, 0, 0, head.width - 12, 10);
  g.drawImage(MEAT, 6, 5);
}
export const ICONS = {
  light: bake(SUN, { s: "#ffd97a" }).toDataURL(),
  dusk: bake(SETTING, { s: "#ff9466", g: "#5b6f86" }).toDataURL(),
  dawn: bake(SETTING, { s: "#ffd97a", g: "#5b6f86" }).toDataURL(),
  dark: bake(MOON, { m: "#cdd5ff" }).toDataURL(),
  full: bake(FULL, { m: "#eef0ff", c: "#c3cbf0" }).toDataURL(),
  berries: BERRIES.toDataURL(),
  meat: MEAT.toDataURL(),
  cooked: COOKED.toDataURL(),
  branch: BRANCH.toDataURL(),
  flint: FLINT.toDataURL(),
  stone: STONE.toDataURL(),
  log: LOG.toDataURL(),
  board: BOARD.toDataURL(),
  pack: PACKMEAT.toDataURL(),
  fur: FUR.toDataURL(),
  bags: BAG.toDataURL(),
  copper: COPPER.toDataURL(),
  silver: SILVER.toDataURL(),
  townCarrot: CARROT.toDataURL(),
  treat: TREAT.toDataURL(),
  collar: COLLAR.toDataURL(),
  lantern: LAMP.toDataURL(),
};

// ---------- One little emblem for each skill ----------
// They all have the same outline color, so they read as a set.
const EMBLEM_INK = {
  o: "#0a1613",
  w: "#f1f7e8",
  g: "#8fd07a",
  d: "#4f9a55",
  r: "#e5484d",
  y: "#ffd97a",
  f: "#ff9466",
  b: "#a9794b",
  k: "#6b4a2c",
  s: "#b9c4c4",
  p: "#b79bff",
};
const emblem = (rows) => {
  const c = mk(rows[0].length, rows.length),
    g = c.getContext("2d");
  rows.forEach((row, y) =>
    [...row].forEach((k, x) => {
      if (!EMBLEM_INK[k]) return;
      g.fillStyle = EMBLEM_INK[k];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c.toDataURL();
};
export const EMBLEMS = {
  // A paw print
  track: emblem([
    "............",
    "...ww.ww....",
    "...ww.ww....",
    ".ww.....ww..",
    ".ww.....ww..",
    ".....ww.....",
    "...wwwwww...",
    "..wwwwwwww..",
    "..wwwwwwww..",
    "..www..www..",
    "............",
    "............",
  ]),
  // Teeth
  kill: emblem([
    "............",
    ".rrrrrrrrrr.",
    ".rwwrwwrwwr.",
    ".rwwrwwrwwr.",
    "..w..w..w...",
    "............",
    "...w..w..w..",
    ".rwwrwwrwwr.",
    ".rwwrwwrwwr.",
    ".rrrrrrrrrr.",
    "............",
    "............",
  ]),
  // Berries
  scav: emblem([
    "......dd....",
    ".....dggd...",
    "....d.dd....",
    "...d...d....",
    "..rrr..rrr..",
    ".rrwrrrrwrr.",
    ".rrrrrrrrrr.",
    "..rrrrrrrr..",
    "....rwrr....",
    "....rrrr....",
    ".....rr.....",
    "............",
  ]),
  // A flame
  cook: emblem([
    ".....f......",
    ".....ff.....",
    "....fff.....",
    "...ffff.f...",
    "..fffyfff...",
    "..ffyyyff...",
    ".ffyyyyyff..",
    ".ffyywyyff..",
    ".ffyywwyff..",
    "..ffywyff...",
    "...fffff....",
    "............",
  ]),
  // A box with a strap
  haul: emblem([
    "............",
    "....kkkk....",
    "...k....k...",
    ".bbbbbbbbbb.",
    ".bbbbyybbbb.",
    ".kkkkyykkkk.",
    ".bbbbyybbbb.",
    ".bbbbyybbbb.",
    ".bbbbbbbbbb.",
    ".kkkkkkkkkk.",
    "............",
    "............",
  ]),
  // An eye that doesn't close
  guard: emblem([
    "............",
    "............",
    "....yyyy....",
    "..yywwwwyy..",
    ".ywwwppwwwy.",
    "ywwwpoopwwwy",
    "ywwwpoopwwwy",
    ".ywwwppwwwy.",
    "..yywwwwyy..",
    "....yyyy....",
    "............",
    "............",
  ]),
  // A carrot
  farm: emblem([
    ".......g.g..",
    "......ggg.g.",
    ".......dgg..",
    "......ffdg..",
    ".....ffff...",
    "....fffyf...",
    "...ffyff....",
    "...ffff.....",
    "..ffyf......",
    "..fff.......",
    ".ff.........",
    "............",
  ]),
  // A hammer
  craft: emblem([
    "............",
    "..sssssss...",
    ".ssssssssw..",
    ".ssssssssw..",
    "..sssssss...",
    ".....bb.....",
    ".....bk.....",
    ".....bk.....",
    ".....bk.....",
    ".....bk.....",
    ".....bk.....",
    "............",
  ]),
  // A coin
  trade: emblem([
    "............",
    "....ffff....",
    "..ffyyyyff..",
    "..fyywwyyf..",
    ".fyywffyyyf.",
    ".fyyywwyyyf.",
    ".fyyyyffwyf.",
    ".fyyywwyyyf.",
    "..fyyyyyyf..",
    "..ffyyyyff..",
    "....ffff....",
    "............",
  ]),
};