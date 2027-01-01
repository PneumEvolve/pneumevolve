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
// ---------- Colours and noise ----------
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
// Some of a, and t of b
export const mix = (a, b, t) => {
  const p = rgb(a),
    q = rgb(b);
  return (
    "#" +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
// A random number for every spot on the map. The same spot always gets the same one, so new land fits what's next to it.
export const hash = (x, y, s) => {
  let h = Math.imul(x + s * 7919, 668265263) ^ Math.imul(y + s * 104729, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// The same, but smooth: size is how big the hills are. It remembers the four corners it's in between, because the next
// spot somebody asks about is almost always right next to the last one.
const corners = [];
export const hills = (x, y, size, s) => {
  const X = x / size,
    Y = y / size,
    i = Math.floor(X),
    j = Math.floor(Y),
    q = (corners[s] ||= { i: NaN, j: NaN, size: 0, a: 0, b: 0, c: 0, d: 0 });
  if (q.i !== i || q.j !== j || q.size !== size) {
    q.i = i;
    q.j = j;
    q.size = size;
    q.a = hash(i, j, s);
    q.b = hash(i + 1, j, s);
    q.c = hash(i, j + 1, s);
    q.d = hash(i + 1, j + 1, s);
  }
  const a = X - i,
    b = Y - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b),
    up = q.a * (1 - u) + q.b * u,
    low = q.c * (1 - u) + q.d * u;
  return up * (1 - v) + low * v;
};

// ---------- Sprites ----------
// A line around the sprite. With soft, it's a dark version of whatever it goes around, instead of black.
function outline(c, col = [22, 34, 32], soft = 0) {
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
      const near = [
        [x, y + 1],
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
      ].filter(([X, Y]) => X >= 0 && Y >= 0 && X < w && Y < o.height && s[(Y * w + X) * 4 + 3] > 0);
      if (!near.length) continue;
      const k = (near[0][1] * w + near[0][0]) * 4;
      for (let n = 0; n < 3; n++) d.data[i + n] = soft ? s[k + n] * soft + col[n] * (1 - soft) : col[n];
      d.data[i + 3] = 255;
    }
  g.putImageData(d, 0, 0);
  return o;
}
function bake(rows, pal, soft = 0) {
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
  return outline(c, undefined, soft);
}
// A sheet of letters to put parts on: put(rows, x, y) lays one part over the others, and dot(x, y, letter) does one pixel
const sheet = (w, h) => {
  const rows = Array.from({ length: h }, () => Array(w).fill(".")),
    dot = (x, y, ch) => {
      x = Math.round(x);
      y = Math.round(y);
      if (rows[y] && x >= 0 && x < w) rows[y][x] = ch;
    };
  return {
    dot,
    put: (part, x, y) =>
      part.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && dot(x + i, y + j, ch))),
    rows: () => rows.map((r) => r.join("")),
  };
};
// One leg in the middle of a step. way is how far in front of the hip the foot is, and lift is how high it is.
const leg = (s, x, y, long, way, lift, [col, foot], thick = 2) => {
  const n = long - lift;
  for (let i = 0; i < n; i++) {
    const at = x + Math.round(way * ((i + 1) / n) ** 1.3);
    for (let k = 0; k < thick; k++) s.dot(at + k, y + i, i === n - 1 ? foot : col);
  }
};

// ---------- Wolves ----------
const WTORSO = [
  "...dddddddddd....",
  ".ddddbbbbbbdddd..",
  "bbbbbbbbbbbbbbbb.",
  "bbbbbbbbbbbbbbbbl",
  "bbbbbmmbbbbbbbbll",
  ".bbmmlllllbbbbll.",
];
const WHEAD = {
  up: [".d...d....", ".bd..bd...", ".bbbbbb...", "dbbbbebb..", "bbbbbbbbbe", "bbbbbllll.", ".bbblll..."],
  howl: [
    ".......be.",
    "......bbl.",
    "..d..bbbl.",
    "..bd.bbb..",
    "..bbbebb..",
    ".bbbbbl...",
    "bbbbbll...",
    "bbbbll....",
  ],
  ooh: [
    "......be..",
    ".....bbb.l",
    "..d..bbkl.",
    "..bd.bbk..",
    "..bbbebb..",
    ".bbbbbl...",
    "bbbbbll...",
    "bbbbll....",
  ],
};
const WTAIL = [
  // Hanging down, level, and up
  ["...bb", "..bbb", ".bbd.", ".bb..", "lbb..", "ll..."],
  ["......", ".bbbbb", "lbbbbd", "ll.dd."],
  ["lb....", "lbb...", ".bbb..", "..bbbb", "...ddb"],
];
// Lying down: looking around, and asleep with its head on its paws
const LIE = [
    "...............d...d......",
    "...............bd..bd.....",
    "...............bbbbbb.....",
    "....ddddddd...dbbbbebb....",
    "..dddbbbbbdddddbbbbbbbbe..",
    ".ddbbbbbbbbbbbbbbbbllll...",
    ".bbbbbbbbbbbbbbbbbbll.....",
    "bbbbbmbbbbbbbbbbbbbl......",
    "lbbbbbmmbbbbbbbbbbbbbb....",
    "lllbddddlllllldbbbbbbbbl..",
  ],
  NAP = [
    "..........................",
    "....ddddddd...............",
    "..dddbbbbbdddd..d...d.....",
    ".ddbbbbbbbbbbdddbd..bd....",
    ".bbbbbbbbbbbbbbbbbbbbb....",
    "bbbbbmbbbbbbbbbbbbbbxbb...",
    "lbbbbbmmbbbbbbbbbbbbbbbbe.",
    "lllbddddlllllldbbbbllll...",
  ];
const PTORSO = ["..ddddddd.", "bbbbbbbbbb", "bbbbbbbbbl", ".bmlllbbl."],
  PHEAD = ["d...d..", "bd.bd..", "bbbbb..", "bbbbeb.", "bbbbbbe", ".bblll."],
  PTAIL = [
    ["..b", ".bb", "lb."],
    ["....", "lbbb"],
    ["lb..", ".bb.", "..bb"],
  ],
  PLIE = [
    "..........d..d...",
    "..........bd.bd..",
    "..........bbbbb..",
    "..ddddd..dbbbeb..",
    ".dbbbbbddbbbbbbe.",
    "bbbbbbbbbbbblll..",
    "lbbmbbbbbbbbbb...",
    "llddddllldbbbbl..",
  ],
  PNAP = [
    ".................",
    "..ddddd..........",
    ".dbbbbbd..d..d...",
    "bbbbbbbbddbd.bd..",
    "bbbbbbbbbbbbbbb..",
    "lbbmbbbbbbbbxbbe.",
    "llddddllldblll...",
  ];
// How a four-legged step goes: a front leg and the back one on the other side move together
const GAIT = 6;
// Up on two legs behind a counter, looking right at you. The front paws are their own picture, because they go on top of it.
const UPRIGHT = [
    "..d.........d..",
    ".dbd.......dbd.",
    ".dmbd.....dbmd.",
    ".dbbbbbbbbbbbd.",
    "bbbbbbdddbbbbbb",
    "bbbbbbbdbbbbbbb",
    "bllebbbbbbbellb",
    "bllllblllbllllb",
    ".llllleeelllll.",
    "..lllllelllll..",
    "...llklllkll...",
    "....llkkkll....",
    "..bbbllllllbb..",
    ".bbbdlllllldbbb",
    ".bbbdlllllldbbb",
    ".bbbd.llll.dbbb",
    ".bbbd.llll.dbbb",
  ],
  PUPRIGHT = [
    ".d.......d.",
    "dbd.....dbd",
    "dmbbbbbbbmd",
    "bbbbbdbbbbb",
    "blebbbbbelb",
    "bllblllbllb",
    ".llleeelll.",
    "..lllelll..",
    "...lkkkl...",
    ".bbdlllldbb",
    ".bbdlllldbb",
    ".bbd.ll.dbb",
  ],
  PAW = [".lll.", "lllll", "ldldl"];
const wolfSet = (b, d, l, pup) => {
  const pal = {
      b,
      d,
      l,
      m: mix(b, d, 0.55),
      x: mix(d, "#0d1513", 0.25),
      k: "#3a1518",
      e: "#0d1513",
      t: "#ee8296",
    },
    near = ["b", "d"],
    far = ["x", "x"];
  const make = ({ tail = 0, head = "up", dip = 0, hop = 0, step = null, shut = false, flick = false }) => {
    const s = pup ? sheet(18, 13) : sheet(28, 17),
      ground = pup ? 12 : 16,
      long = pup ? 3 : 5,
      top = ground - long - hop - (pup ? 3 : 5),
      hips = pup ? [5, 11, 7, 13] : [6, 16, 9, 19],
      reach = pup ? 2 : 3.4;
    // The two legs on the other side first, so this side covers them
    for (const n of [3, 2, 1, 0]) {
      const front = n % 2 === 1,
        other = n > 1,
        turn = step === null ? 0 : ((step + (front === other ? GAIT / 2 : 0)) / GAIT) * 6.283,
        way = step === null ? 0 : Math.cos(turn) * reach,
        lift = step === null ? 0 : Math.max(0, Math.round(Math.sin(turn) * (pup ? 1.3 : 2.2)));
      leg(
        s,
        hips[n],
        ground - long + 1 - hop,
        long + hop,
        way,
        lift,
        other ? ["x", "x"] : ["b", "d"],
        pup ? 1 : 2,
      );
    }
    s.put(
      (pup ? PTAIL : WTAIL)[tail],
      pup ? [1, 0, 1][tail] : 0,
      top + (pup ? [0, 0, -2] : [1, 0, -3])[tail],
    );
    s.put(pup ? PTORSO : WTORSO, pup ? 3 : 4, top);
    // The eye is the e that isn't at the end of a row. That one is the nose.
    const face = (pup ? PHEAD : WHEAD[head]).map((r) => (shut ? r.replace(/e(?=.*[bl])/, "d") : r));
    if (flick && !pup) face[0] = "d....d....";
    s.put(face, pup ? 10 : 17, top + dip - (pup ? 3 : head === "up" ? 4 : 7));
    const im = bake(s.rows(), pal, 0.28);
    im.hop = hop;
    return im;
  };
  const rest = (asleep, breath, wag) => {
    const rows = [...(asleep ? (pup ? PNAP : NAP) : pup ? PLIE : LIE)],
      back = rows.findIndex((r) => r.includes("dddd"));
    if (wag) rows[rows.length - 1] = "." + rows[rows.length - 1].slice(1);
    // Its back goes up a little when it breathes in
    if (breath && back > 0) {
      const wide = rows[back].match(/d+/)[0].length,
        at = rows[back].indexOf("d");
      rows[back - 1] = rows[back - 1].slice(0, at) + "d".repeat(wide) + rows[back - 1].slice(at + wide);
      rows[back] = rows[back].slice(0, at) + "b".repeat(wide) + rows[back].slice(at + wide);
    }
    return bake(rows, pal, 0.28);
  };
  const a = make({}),
    upright = ({ shut, tongue, flick }) => {
      const rows = [...(pup ? PUPRIGHT : UPRIGHT)],
        eyes = pup ? 4 : 6,
        mouth = pup ? 7 : 10;
      if (shut) rows[eyes] = rows[eyes].replace(/e/g, "d");
      if (tongue)
        rows.splice(
          mouth,
          2,
          ...(pup ? ["..llkkkll..", "...ltttl..."] : ["...lllkkklll...", "....lltttll...."]),
        );
      // One ear goes down
      if (flick) {
        rows[0] = rows[0].replace("d", ".");
        rows[1] = (pup ? "..." : "....") + rows[1].slice(pup ? 3 : 4);
      }
      return bake(rows, pal, 0.28);
    };
  return {
    a,
    counter: {
      look: [{}, { shut: true }, { tongue: true }, { flick: true }].map(upright),
      paw: bake(PAW, pal, 0.28),
    },
    b: make({ step: 1, tail: 1 }),
    walk: Array.from({ length: GAIT }, (_, i) => make({ step: i, tail: 1, hop: i % 3 === 1 ? 1 : 0 })),
    idle: [a, make({ dip: 1 }), make({ shut: true }), make({ flick: true })],
    wag: [make({ tail: 1 }), make({ tail: 2 })],
    lie: rest(false, false),
    lies: [
      rest(false, false),
      rest(false, true),
      rest(true, false),
      rest(true, true),
      rest(false, false, true),
    ],
    howl: pup ? make({ dip: -1, tail: 1 }) : make({ head: "howl", tail: 1 }),
    howls: pup
      ? [make({ dip: -1, tail: 1 }), make({ tail: 1 })]
      : [make({ head: "howl", tail: 1 }), make({ head: "ooh", tail: 1 })],
  };
};

// ---------- People ----------
// Everybody has the same frames in the same order, so clothes and bags fit all of them. Their shirt is always in rows 7
// to 11, even when they stand a pixel taller in the middle of a step.
export const POSE = { stand: 0, walk: [1, 2, 3, 4], blink: 5, breath: 6, up: 7, down: 8, low: [9, 10] };
const FRONT = [
    "...hhhhhh...",
    "..hHHhhhhh..",
    "..hHhhhhhh..",
    "..hhsssshh..",
    "..hsessesh..",
    "..hcssssch..",
    "...SssssS...",
  ],
  BACK = [
    "...hhhhhh...",
    "..hHHhhhhh..",
    "..hHhhhhhh..",
    "..hhhhhhhh..",
    "..hhhhhhhh..",
    "..jhhhhhhj..",
    "...jjjjjj...",
  ],
  SIDE = [
    "...hhhhhh...",
    "..hHHhhhhh..",
    "..hHhhhhhh..",
    "..hhhhssss..",
    "..hhhssses..",
    "..jhhssscs..",
    "...jSsss....",
  ],
  BODY = ["..tttttttt..", "..TTtttttu..", "..Ttttttuu..", "..uuuuuuuu..", "..ttttttuu.."],
  SLIM = ["...tttttt...", "...TTttuu...", "...Ttttuu...", "...uuuuuu...", "...tttttu..."];
const LEGS = {
  stand: ["...ss..ss...", "...ss..ss...", "...ff..ff..."],
  left: ["...ss..ss...", "...ff..ss...", ".......ff..."],
  tall: ["...ss..ss...", "...ss..ss...", "...ss..ss...", "...ff..ff..."],
  right: ["...ss..ss...", "...ss..ff...", "...ff......."],
  sink: ["...ss..ss...", "...ff..ff..."],
};
// From the side, with the far leg in the shade
const STEPS = {
  stand: ["....szzs....", "....ss.z....", "....ff.g...."],
  a: ["....ssss....", "..zzz.sss...", "..gg....ff.."],
  b: ["....zsss....", "....zzss....", "...g.zss....", "......ff...."],
  c: ["....ssss....", "..sss.zzz...", "..ff....gg.."],
  d: ["....sszz....", "....sszz....", "...f.szz....", "......gg...."],
  sink: ["....szzs....", "....ff.g...."],
  brace: ["....ssss....", "...ss.zzz...", "...ff...gg.."],
  kneel: ["....sssss...", "...fffssf..."],
};
const human = (h, t, u) => {
  const p = {
      h,
      t,
      u,
      H: mix(h, "#ffe9c4", 0.2),
      j: mix(h, "#0a0a14", 0.3),
      T: mix(t, "#fff3d6", 0.2),
      s: "#dca07a",
      a: "#dca07b", // an arm that's up. It's a tiny bit different, so a sleeve knows where to go
      S: "#bf8460",
      c: "#dd8f70",
      z: "#b57d58",
      e: "#1a1210",
      f: "#5d4030",
      g: "#452e22",
    },
    // head, body, legs, then the arms on top: [x, y, letter] for each pixel
    fit = (head, body, legs, arms = [], lean = 0) => {
      const s = sheet(12, 12 + legs.length);
      s.put(legs, 0, 12);
      s.put(body, 0, 7);
      s.put(head, lean, 0);
      for (const [x, y, ch] of arms) s.dot(x, y, ch);
      return bake(s.rows(), p);
    },
    // Two arms hanging down. They swing in turns.
    arms = (l, r) =>
      [0, 1, 2].flatMap((i) => [
        [1, 8 + l + i, "s"],
        [10, 8 + r + i, "s"],
      ]),
    arm = (way) =>
      [0, 1, 2].flatMap((i) => {
        const x = 5 + Math.round(way * i * 0.9);
        return [
          [x, 8 + i, "s"],
          [x + 1, 8 + i, "s"],
        ];
      }),
    shut = (rows) => rows.map((r) => r.replaceAll("e", "S")),
    flat = (head, closed) =>
      [
        [head, LEGS.stand, [0, 0]],
        [head, LEGS.left, [1, -1]],
        [head, LEGS.tall, [0, 0]],
        [head, LEGS.right, [-1, 1]],
        [head, LEGS.tall, [0, 0]],
        [closed, LEGS.stand, [0, 0]],
        [head, LEGS.sink, [0, 0]],
      ].map(([top, legs, [l, r]]) => fit(top, BODY, legs, arms(l, r)));
  return {
    d: flat(FRONT, shut(FRONT)),
    u: flat(BACK, BACK),
    s: [
      fit(SIDE, SLIM, STEPS.stand, arm(0)),
      fit(SIDE, SLIM, STEPS.a, arm(-1)),
      fit(SIDE, SLIM, STEPS.b, arm(0)),
      fit(SIDE, SLIM, STEPS.c, arm(1)),
      fit(SIDE, SLIM, STEPS.d, arm(0)),
      fit(shut(SIDE), SLIM, STEPS.stand, arm(0)),
      fit(SIDE, SLIM, STEPS.sink, arm(0)),
      // Both hands over his shoulder, then all the way down
      fit(SIDE, SLIM, STEPS.brace, [
        [6, 8, "a"],
        [7, 8, "a"],
        [8, 8, "a"],
        [8, 7, "a"],
        [9, 7, "a"],
        [10, 6, "s"],
        [10, 5, "s"],
      ]),
      fit(
        SIDE,
        SLIM,
        STEPS.brace,
        [
          [6, 8, "s"],
          [7, 8, "s"],
          [7, 9, "s"],
          [8, 9, "s"],
          [9, 10, "s"],
          [10, 10, "s"],
        ],
        1,
      ),
      // On one knee, with something on the ground
      fit(
        SIDE,
        SLIM,
        STEPS.kneel,
        [
          [6, 8, "s"],
          [7, 9, "s"],
          [7, 8, "s"],
          [8, 10, "s"],
          [8, 9, "s"],
          [9, 11, "s"],
          [10, 12, "s"],
        ],
        1,
      ),
      fit(
        SIDE,
        SLIM,
        STEPS.kneel,
        [
          [6, 8, "s"],
          [7, 8, "s"],
          [7, 9, "s"],
          [8, 9, "s"],
          [9, 9, "s"],
          [10, 10, "s"],
          [11, 10, "s"],
        ],
        1,
      ),
    ],
  };
};

// ---------- Animals ----------
const DEERBODY = [
    "...ddddddddddd..",
    ".lddbwbbwbbbbbbb",
    "llbbbbbbbbwbbbbb",
    ".lbbwbbbbbbbbbbb",
    ".bbbbbmmmmmbbbb.",
    ".bbbmlllllllbb..",
  ],
  DEERHEAD = [
    ".a....a...",
    ".a.a..a.a.",
    ".aa...aa..",
    "..aa.aa...",
    "...bab....",
    ".dbbbbb...",
    "...bbbeb..",
    "...bbbbbbe",
    "..bbbblll.",
    "..bbbl....",
    ".bbbbl....",
  ],
  // Eating grass
  DEERLOW = [
    "bb..........",
    "bbbb........",
    ".bbbb..a.a..",
    "..bbbd.aaa..",
    "...bbbbba...",
    "....bbbbb.a.",
    ".....bbebbaa",
    "......bbbb..",
    "......blle..",
  ];
const DP = {
    b: "#b8743f",
    d: "#8d5430",
    m: "#a1643a",
    l: "#f0dcc0",
    w: "#e9c79b",
    a: "#e6d3ac",
    e: "#0d1513",
    x: "#6f4228",
  },
  RP = { b: "#cbb9a0", l: "#efe5d6", w: "#ffffff", d: "#9c8870", p: "#d99c8c", e: "#0d1513" };
const deer = ({ step = null, hop = 0, graze = false, ear = false, chew = false }) => {
  const s = sheet(30, 24),
    ground = 23,
    long = 7,
    top = ground - long - 4 - hop,
    hips = [5, 15, 7, 17];
  for (const n of [3, 2, 1, 0]) {
    const front = n % 2,
      other = n > 1,
      turn = step === null ? 0 : ((step + (front ? GAIT * 0.42 : 0) + (other ? 1 : 0)) / GAIT) * 6.283,
      way = step === null ? 0 : Math.cos(turn) * 4.6,
      lift = step === null ? 0 : Math.max(0, Math.round(Math.sin(turn) * 3));
    leg(s, hips[n], ground - long + 1 - hop, long + hop, way, lift, other ? ["x", "x"] : ["b", "d"], 1);
    if (!lift) s.dot(hips[n] + 1, ground - long + 1 - hop, other ? "x" : "b");
  }
  s.put(DEERBODY, 3, top);
  if (graze) s.put(DEERLOW, 16, top + 1 + (chew ? 1 : 0));
  else {
    const head = [...DEERHEAD];
    if (ear) head[5] = "..bbbbb...";
    s.put(head, 15, top - 8 + (step === null ? 0 : hop ? 0 : 1));
  }
  const im = bake(s.rows(), DP, 0.28);
  im.hop = hop;
  return im;
};
const rabbit = (rows) => bake(rows, RP, 0.28);
export const PREY = {
  // Standing, then running, then eating
  deer: [
    deer({}),
    ...Array.from({ length: GAIT }, (_, i) => deer({ step: i, hop: [0, 1, 2, 2, 1, 0][i] })),
    deer({ graze: true }),
    deer({ graze: true, chew: true }),
    deer({ ear: true }),
  ],
  rabbit: [
    rabbit([
      ".......b.b..",
      ".......bpbp.",
      ".......bpbp.",
      ".......bbbb.",
      "..bbbbbbbbeb",
      ".bbbbbbbbbbb",
      "wbbbbbbbbll.",
      "wbbdbbbbbl..",
      ".ddddd.ddd..",
    ]),
    // Jumping: pushing off, in the air, and landing
    rabbit([
      "............",
      "......bb....",
      ".....bpbb...",
      "......bbbbb.",
      "...bbbbbbbeb",
      ".bbbbbbbbbbb",
      "wbbbbbbbbll.",
      ".bbbbbbb.dd.",
      "ddd.........",
    ]),
    rabbit([
      "............",
      ".....bb.....",
      "....bpbbbb..",
      "..bbbbbbbbeb",
      "wbbbbbbbbbbb",
      "bbbbbbbbbll.",
      "dd.bbbb...dd",
      "d...........",
      "............",
    ]),
    rabbit([
      ".......b.b..",
      "......bpbp..",
      "......bpbbb.",
      "..bbbbbbbbeb",
      ".bbbbbbbbbbb",
      "wbbbbbbbbll.",
      "wbbbbbbbbdd.",
      ".ddd....d.d.",
      "............",
    ]),
    // One ear down
    rabbit([
      "........b...",
      ".......bp...",
      ".......bpbb.",
      ".......bbbbp",
      "..bbbbbbbbeb",
      ".bbbbbbbbbbb",
      "wbbbbbbbbll.",
      "wbbdbbbbbl..",
      ".ddddd.ddd..",
    ]),
  ],
};

// ---------- Things you can pick up ----------
export const COOKED = bake(["..bbbb...", ".bdbbdb..", ".bbdbbdb.", "..bbdbbww", "....bb.w."], {
  b: "#8a4a26",
  d: "#5a2d17",
  w: "#fff3e0",
});
export const BRANCH = bake(
  ["..........l", "..b.....lb.", "..b...lbbd.", "...blbbd...", "..lbbd.....", "lbbd.......", "dd........."],
  {
    l: "#c79662",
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
  "....llLLgggd....",
  "...lLLLggggdd...",
  "..lLLgflggggdd..",
  ".lLggggggffgddx.",
  ".lggflggggggddx.",
  "lgggggggdgggdddx",
  "ggmgggfgddggdddx",
  ".mmdgggdddddddx.",
  "..mmddddddddxx..",
];
const RP2 = { L: "#a5afb0", l: "#c6cdcd", g: "#8b9596", d: "#687477", x: "#4d585c", m: "#5d8f55" };
// [with flint left in it, picked clean]
export const ROCK = [
  bake(ROCKROWS, { ...RP2, f: "#2f3a42" }, 0.25),
  bake(ROCKROWS, { ...RP2, f: "#8b9596" }, 0.25),
];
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
  f("#bd7350", 2, 7, 1, lap - 2);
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
  f("#bd7350", 2, lap + 4, 14, 1);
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

// ---------- Trees and plants ----------
// The same picture, leaning in the wind: from a little to the left to quite a bit to the right. The bottom stays put.
export const LEAN = [-1, 0, 1, 2];
const leaning = (c, most = 1) =>
  LEAN.map((way) => {
    if (!way) return c;
    const o = mk(c.width, c.height),
      g = o.getContext("2d");
    for (let y = 0; y < c.height; y++) {
      const by = Math.round(way * most * ((c.height - y) / c.height) ** 1.7);
      g.drawImage(c, 0, y, c.width, 1, by, y, c.width, 1);
    }
    return o;
  });
const PINE = ["#163f36", "#1e5546", "#2a6d52", "#37855c", "#4c9f68", "#74bd78"];
function pine(k) {
  const w = 30 + k * 2,
    h = 42 + k * 3,
    c = mk(w, h),
    g = c.getContext("2d"),
    m = w >> 1,
    dot = (col, x, y) => {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    };
  for (let y = h - 8; y < h; y++)
    for (let x = -2; x < 3; x++) dot(x < -1 ? "#8a5f3c" : x < 1 ? "#6b4630" : "#452c1f", m + x, y);
  dot("#6b4630", m - 3, h - 1);
  dot("#452c1f", m + 3, h - 1);
  // Four rows of branches. The lowest one goes first, so every row hangs over the one below it.
  const rows = 4,
    foot = h - 5;
  for (let r = rows - 1; r >= 0; r--) {
    const top = Math.round((foot * r * 0.8) / rows) - (r ? 2 : 0),
      low = Math.round(((foot * (r + 1)) / rows) * (0.94 + 0.02 * r)) + (r === rows - 1 ? 1 : 0),
      wide = ((r + 1.15) / (rows + 0.15)) * (m - 1);
    for (let x = -Math.ceil(wide); x <= wide; x++) {
      const u = x / wide,
        // The tips hang down in little points
        hang = [0, 1, 2, 1][(((x + k + r * 2) % 4) + 4) % 4],
        end = low - Math.round(Math.abs(u) * 2.4) + hang - 1,
        from = top + Math.floor(Math.abs(u) ** 1.15 * (low - top - 2));
      for (let y = from; y <= end; y++) {
        const down = (y - top) / (low - top),
          n = hash(x, y >> 1, 40 + k * 9 + r);
        let tone = 2.75 - u * 1.7 - (down - 0.5) * 0.7 + (n - 0.5) * 1.5;
        if (y === end) tone = u < 0.3 ? tone + 0.9 : tone - 0.4;
        else if (y > end - 2) tone -= 0.3;
        // In the shade of the row above
        if (r && y < from + 3 && Math.abs(u) < 0.72) tone = Math.min(tone - 1.5, 1);
        dot(PINE[Math.max(0, Math.min(5, Math.round(tone)))], m + x, y);
      }
    }
  }
  return outline(c, [10, 30, 30], 0.2);
}
export const PINES = [0, 1, 2].map((k) => leaning(pine(k), 1.3));
// Something round and leafy, made of balls: [x, y, how big]
const leafy = (g, balls, tones, s, each) => {
  for (const [bx, by, r] of balls)
    for (let y = Math.floor(by - r); y <= by + r; y++)
      for (let x = Math.floor(bx - r); x <= bx + r; x++) {
        const u = (x - bx) / r,
          v = (y - by) / (r * 0.92),
          edge = u * u + v * v;
        if (edge > 1 - hash(x, y, s) * 0.16) continue;
        const light =
            -u * 0.55 - v * 0.85 + (hash(x >> 1, y, s + 1) - 0.5) * 0.75 - (edge > 0.72 && v > 0 ? 0.35 : 0),
          tone = Math.max(0, Math.min(tones.length - 1, Math.round((light + 1) * 0.5 * (tones.length - 1))));
        g.fillStyle = tones[tone];
        g.fillRect(x, y, 1, 1);
        each?.(x, y, u, v);
      }
};
const LEAVES = [
  ["#245c38", "#31763f", "#43914a", "#5cab53", "#80c562", "#a8da78"],
  ["#2f6236", "#42803f", "#5b9c48", "#7ab556", "#9ecb66", "#c4de83"],
];
const oak = (k) => {
  const c = mk(38, 46),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  f("#6b4630", 16, 28, 6, 18);
  f("#8a5f3c", 16, 28, 2, 18);
  f("#452c1f", 20, 28, 2, 18);
  f("#6b4630", 14, 44, 10, 2);
  f("#452c1f", 21, 44, 3, 2);
  f("#452c1f", 18, 34, 1, 5);
  leafy(
    g,
    k
      ? [
          [19, 24, 11],
          [9, 23, 8],
          [29, 23, 8],
          [13, 13, 9],
          [25, 13, 9],
          [19, 9, 8],
          [19, 19, 9],
        ]
      : [
          [10, 25, 8],
          [28, 26, 8],
          [19, 27, 8],
          [9, 15, 8],
          [29, 16, 8],
          [19, 10, 10],
          [20, 20, 9],
        ],
    LEAVES[k],
    70 + k,
  );
  return outline(c, [14, 34, 28], 0.22);
};
export const OAKS = [0, 1].map((k) => leaning(oak(k), 1));
const bush = (berries) => {
  const c = mk(20, 14),
    g = c.getContext("2d");
  leafy(
    g,
    [
      [5, 8, 5],
      [15, 8, 5],
      [10, 5.5, 5.5],
      [10, 9.5, 4.5],
    ],
    ["#1f5335", "#2f6f40", "#3f8849", "#57a354", "#7cbf62"],
    91,
  );
  if (berries)
    for (const [x, y] of [
      [4, 7],
      [8, 3],
      [12, 5],
      [7, 8],
      [15, 7],
      [11, 10],
      [3, 10],
      [16, 10],
    ]) {
      g.fillStyle = "#a82a4e";
      g.fillRect(x, y, 2, 2);
      g.fillStyle = "#ef5a7e";
      g.fillRect(x, y, 1, 1);
      g.fillRect(x + 1, y, 1, 1);
    }
  return outline(c, [14, 34, 28], 0.22);
};
// [with raspberries, picked]
export const BUSH = [leaning(bush(true), 0.8), leaning(bush(false), 0.8)];
// Little plants that move in the wind. Each blade is [where it starts, how tall, which way it leans].
const blades = (list, [dark, mid, light], top) => {
  const c = mk(13, 13),
    g = c.getContext("2d");
  for (const [x0, tall, way] of list)
    for (let i = 0; i < tall; i++) {
      g.fillStyle = i < tall * 0.35 ? dark : i < tall - 1 ? mid : light;
      g.fillRect(x0 + Math.round(way * (i / tall) ** 1.6), 12 - i, 1, 1);
    }
  top?.(g);
  return leaning(c, 1.4);
};
const flower = (petal, heart) => (g) => {
  g.fillStyle = petal;
  g.fillRect(5, 4, 3, 1);
  g.fillRect(6, 3, 1, 3);
  g.fillStyle = heart;
  g.fillRect(6, 4, 1, 1);
};
const WILD = ["#2c6637", "#3f8346", "#69ae5c"],
  TOWN = ["#3d8242", "#57a04e", "#98d072"];
export const TUFTS = {
  // Forest grass, village grass, long grass, a fern, reeds, and flowers
  wild: blades(
    [
      [4, 4, -2],
      [6, 6, 0],
      [8, 5, 2],
      [7, 3, 1],
    ],
    WILD,
  ),
  town: blades(
    [
      [4, 4, -2],
      [6, 5, 1],
      [8, 4, 2],
    ],
    TOWN,
  ),
  long: blades(
    [
      [3, 6, -2],
      [5, 8, -1],
      [6, 9, 1],
      [8, 7, 2],
      [9, 5, 3],
    ],
    WILD,
  ),
  fern: blades(
    [
      [6, 5, -5],
      [6, 7, -3],
      [6, 8, 0],
      [6, 7, 3],
      [6, 5, 5],
    ],
    ["#23573a", "#2f7449", "#56a062"],
  ),
  reed: blades(
    [
      [3, 8, -1],
      [5, 11, 0],
      [7, 9, 1],
      [9, 7, 2],
    ],
    ["#4b6b34", "#6f8f41", "#a8b862"],
    (g) => {
      g.fillStyle = "#7a4f2c";
      g.fillRect(5, 1, 1, 4);
    },
  ),
  sun: blades(
    [
      [6, 7, 0],
      [4, 3, -1],
      [8, 3, 1],
    ],
    TOWN,
    flower("#ffe27a", "#e59a2e"),
  ),
  daisy: blades(
    [
      [6, 7, 0],
      [4, 3, -1],
      [8, 3, 1],
    ],
    TOWN,
    flower("#ffffff", "#ffd257"),
  ),
  rose: blades(
    [
      [6, 7, 0],
      [4, 3, -1],
      [8, 3, 1],
    ],
    TOWN,
    flower("#ff9db8", "#d9486f"),
  ),
  bell: blades(
    [
      [6, 7, 0],
      [4, 4, -1],
      [8, 3, 1],
    ],
    WILD,
    flower("#8f9bff", "#5b63d6"),
  ),
};
// Round puffs for smoke, dust and spray: puff(how big, colour)
const PUFFS = new Map();
export const puff = (r, col) => {
  const id = r + col;
  if (!PUFFS.has(id)) {
    const c = mk(r * 2 + 1, r * 2 + 1),
      g = c.getContext("2d");
    g.fillStyle = col;
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt((r + 0.35) ** 2 - y * y) - 0.5);
      g.fillRect(r - w, r + y, w * 2 + 1, 1);
    }
    PUFFS.set(id, c);
  }
  return PUFFS.get(id);
};
// Seen from above, flying to the right: gliding, and two for flapping
export const BIRD = [
  ["..w......", "...bw....", "....bb...", "tbbbbbbbo", "....bb...", "...bw....", "..w......"],
  [".........", "...ww....", "....bb...", "tbbbbbbbo", "....bb...", "...ww....", "........."],
  [".........", ".........", "....wb...", "tbbbbbbbo", "....wb...", ".........", "........."],
].map((rows) => {
  const c = mk(9, 7),
    g = c.getContext("2d"),
    col = { b: "#33404d", w: "#66778a", t: "#1f2932", o: "#e9a23b" };
  rows.forEach((r, y) =>
    [...r].forEach((k, x) => {
      if (!col[k]) return;
      g.fillStyle = col[k];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c;
});
// A fire, 16 pictures of it that go around: one flame inside another, each with its own way of moving
export const FLAMES = Array.from({ length: 16 }, (_, n) => {
  const c = mk(17, 21),
    g = c.getContext("2d"),
    turn = (n / 16) * 6.283;
  for (const [col, wide, tall, s] of [
    ["#b5381f", 6, 18, 0],
    ["#e2572b", 5.4, 16, 0.5],
    ["#ff8f35", 4.5, 13, 1.1],
    ["#ffc552", 3.3, 9, 1.9],
    ["#fff0b0", 2, 5.5, 2.6],
  ]) {
    const high = tall * (0.84 + 0.12 * Math.sin(turn * 2 + s) + 0.06 * Math.sin(turn * 5 + s * 3));
    g.fillStyle = col;
    for (let y = 0; y < high; y++) {
      const up = y / high,
        body = Math.sin(Math.min(1, up * 2.6 + 0.42) * 1.571) * (1 - up) ** 0.72,
        w = wide * body * (1 + 0.2 * Math.sin(up * 9 - turn * 3 + s * 2)),
        x = 8 + Math.sin(up * 5.2 - turn * 2 + s) * up * 2.2;
      if (w < 0.35) continue;
      g.fillRect(Math.round(x - w), 20 - y, Math.max(1, Math.round(w * 2)), 1);
    }
    // A bit that comes loose at the top
    if (s < 1 && (n + (s ? 8 : 0)) % 16 < 5) {
      const up = ((n + (s ? 8 : 0)) % 16) / 5;
      g.fillRect(
        Math.round(8 + Math.sin(turn + s) * 2.5),
        Math.round(20 - high - up * 3),
        up < 0.6 ? 2 : 1,
        1,
      );
    }
  }
  return c;
});

// ---------- Buildings ----------
// A box of planks with the grain showing, lit from the top left
const planks = (f, [light, wood, dark], x, y, w, h, each = 5, s = 1) => {
  f(wood, x, y, w, h);
  for (let j = 0; j < h; j += each) {
    const tone = hash(j, x, s);
    if (tone > 0.6) f(mix(wood, light, 0.35), x, y + j, w, Math.min(each, h - j));
    f(mix(wood, light, 0.6), x, y + j, w, 1);
    f(dark, x, y + Math.min(h - 1, j + each - 1), w, 1);
    for (let i = 0; i < w / 9; i++)
      f(
        mix(wood, dark, 0.55),
        x + ((hash(i, j, s + 1) * (w - 4)) | 0),
        y + Math.min(h - 1, j + 2),
        (2 + hash(i, j, s + 2) * 4) | 0,
        1,
      );
  }
};
const roofOf = (f, [light, r, dark], w, h, from, slope) => {
  for (let y = 0; y < h; y++) {
    const i = slope(y),
      row = (y / 4) | 0,
      wide = w - 2 * i;
    f(y % 4 === 3 ? dark : y % 4 === 0 ? mix(r, light, 0.55) : r, i, from + y, wide, 1);
    for (let x = i; x < w - i; x++) {
      const at = x + (row % 2) * 3;
      if (at % 6 === 0 && y % 4 < 3) f(mix(r, dark, y % 4 ? 0.62 : 0.35), x, from + y, 1, 1);
      else if (y % 4 === 3 && at % 6 > 1 && at % 6 < 5) f(mix(r, dark, 0.45), x, from + y, 1, 1);
      else if (y % 4 < 3 && hash((at / 6) | 0, row, 7) > 0.72) f(mix(r, light, 0.3), x, from + y, 1, 1);
      else if (y % 4 < 3 && hash((at / 6) | 0, row, 7) < 0.2) f(mix(r, dark, 0.35), x, from + y, 1, 1);
    }
  }
};
const glass = (f, x, y, w, h, frame = "#5d3d2a") => {
  f(frame, x - 1, y - 1, w + 2, h + 2);
  f("#7fb7c9", x, y, w, h);
  f("#b7dfe6", x, y, w, 2);
  f("#d9f2f2", x + 1, y + 1, 1, h - 3);
  f(frame, x + (w >> 1), y, 1, h);
  f(mix(frame, "#d9a86c", 0.45), x - 2, y + h + 1, w + 4, 1);
};
// Where the windows are, so they can light up at night: [x from the middle, y from the ground, width, height]
export const PANES = {
  house: [
    [-18, -18, 7, 7],
    [11, -18, 7, 7],
  ],
  hut: [[8, -12, 4, 4]],
};
export const CHIMNEY = { house: { x: 15, y: -57 } };
function house(r, r2) {
  const c = mk(58, 58),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x | 0, y | 0, w | 0, h | 0);
    },
    wall = ["#dcb482", "#c49a68", "#94693f"];
  // The chimney, behind the roof
  f("#8b8f8c", 40, 0, 8, 14);
  f("#a9adaa", 40, 0, 3, 14);
  f("#6c706e", 40, 4, 8, 1);
  f("#6c706e", 44, 1, 1, 3);
  f("#6c706e", 42, 5, 1, 4);
  f("#5a5e5d", 39, 0, 10, 1);
  planks(f, wall, 6, 32, 46, 25, 5, 3);
  // Shade under the roof, posts in the corners, and stones along the bottom
  f("#8a6039", 6, 32, 46, 3);
  for (const x of [6, 50]) {
    f("#7f5b38", x - (x > 9 ? 1 : 0), 32, 3, 25);
    f("#a67d4f", x - (x > 9 ? 1 : 0), 32, 1, 25);
  }
  for (let x = 6; x < 52; x += 5) {
    const wide = Math.min(5, 52 - x);
    f("#6c706e", x, 54, wide, 3);
    f(hash(x, 1, 5) > 0.5 ? "#9a9e9b" : "#868a88", x, 54, wide - 1, 2);
  }
  roofOf(f, [mix(r, "#ffd9a8", 0.45), r, r2], 58, 27, 7, (y) => (y < 4 ? 4 - y : 0));
  f(mix(r, "#ffd9a8", 0.55), 4, 7, 50, 1);
  f(mix(r2, "#120c14", 0.35), 0, 33, 58, 1);
  // The door, with a step
  f("#5d3d2a", 23, 40, 13, 17);
  f("#3f281b", 24, 40, 11, 1);
  planks(f, ["#a8764c", "#7d5337", "#5d3d2a"], 24, 41, 11, 16, 20, 9);
  f("#5d3d2a", 27, 41, 1, 16);
  f("#5d3d2a", 31, 41, 1, 16);
  f("#4a4d4c", 24, 44, 3, 1);
  f("#4a4d4c", 24, 52, 3, 1);
  f("#ffd97a", 32, 49, 2, 2);
  f("#a9adaa", 22, 56, 15, 1);
  for (const x of [11, 40]) {
    glass(f, x, 39, 7, 7);
    // Flowers under the window
    f("#7a4f34", x - 2, 48, 11, 3);
    f("#a06c45", x - 2, 48, 11, 1);
    for (let i = 0; i < 10; i++)
      f(i % 2 ? "#4f9a4a" : "#6fb65b", x - 2 + i, 47 - (i % 3 === 1 ? 1 : 0), 1, 1 + (i % 2));
    for (const i of [0, 3, 6, 9]) f(i % 2 ? "#ffe27a" : "#f26d85", x - 2 + i, 46, 1, 1);
  }
  return outline(c, undefined, 0.12);
}
export const HOUSES = [house("#a8503f", "#7a3329"), house("#57769f", "#3b5276")];

// The stockpile: an open shed with crates and a barrel
export const SHED = (() => {
  const c = mk(46, 40),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x | 0, y | 0, w | 0, h | 0);
    };
  f("#6b4a30", 4, 14, 38, 25);
  f("#4a3120", 6, 16, 34, 21);
  for (const x of [3, 40]) {
    f("#a67d4f", x, 12, 3, 27);
    f("#c69a68", x, 12, 1, 27);
    f("#7f5b38", x + 2, 12, 1, 27);
  }
  thatch(f, 46, 14, 0, (y) => 3 - Math.min(3, y >> 1));
  f("#b98a5a", 8, 26, 12, 11);
  f("#8f653c", 8, 30, 12, 1);
  f("#8f653c", 13, 26, 1, 11);
  f("#9a6b42", 29, 24, 9, 13);
  f("#5d6a70", 29, 27, 9, 1);
  f("#5d6a70", 29, 33, 9, 1);
  return outline(c, undefined, 0.12);
})();
// Straw, in bundles that hang over each other
function thatch(f, w, h, from, slope) {
  for (let y = 0; y < h; y++) {
    const i = slope(y);
    for (let x = i; x < w - i; x++) {
      const row = y % 5,
        straw = hash(x, (y / 5) | 0, 21),
        tone = row === 4 ? 0 : row === 0 ? 3 : straw > 0.7 ? 3 : straw > 0.3 ? 2 : 1;
      f(["#8a6a2c", "#b48c3c", "#cda550", "#e6c46e"][tone], x, from + y, 1, 1);
    }
  }
  // The ends stick out at the bottom
  const i = slope(h - 1);
  for (let x = i; x < w - i; x++) if (hash(x, 3, 22) > 0.45) f("#a67f35", x, from + h, 1, 1);
}

// A one-room hut, with the same roof as the storehouse
export const HUT = (() => {
  const c = mk(44, 40),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x | 0, y | 0, w | 0, h | 0);
    };
  planks(f, ["#d6ab78", "#b98a5a", "#8a5f3a"], 6, 19, 32, 21, 5, 13);
  f("#7d5735", 6, 20, 32, 4);
  for (const x of [6, 36]) {
    f("#7f5b38", x, 19, 2, 21);
    f("#a67d4f", x, 19, 1, 21);
  }
  thatch(f, 44, 21, 0, (y) => Math.max(0, Math.round(17 - y * 0.95)));
  f("#f0d68c", 17, 0, 10, 1);
  // The door and the window
  f("#5d3d2a", 16, 25, 11, 15);
  f("#33211a", 17, 26, 9, 14);
  f("#4a3120", 17, 26, 2, 14);
  f("#a9adaa", 15, 39, 13, 1);
  glass(f, 30, 27, 4, 4);
  return outline(c, undefined, 0.12);
})();
// The trader's shop: a counter under a striped roof. It's open in the middle, so you can see who's working.
// The back wall is its own picture, because they stand between the two.
const shopParts = (paint) => {
  const c = mk(38, 38),
    g = c.getContext("2d");
  paint((col, x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
  });
  return c;
};
export const STALLBACK = (() => {
  const c = mk(40, 40);
  c.getContext("2d").drawImage(
    shopParts((f) => {
      f("#4d3a2c", 3, 8, 32, 19);
      f("#5a4436", 3, 15, 32, 1);
      f("#5a4436", 3, 21, 32, 1);
      f("#3f2f24", 3, 8, 32, 5);
    }),
    1,
    1,
  );
  return c;
})();
export const STALL = outline(
  shopParts((f) => {
    for (const x of [2, 34]) {
      f("#7f5b38", x, 8, 2, 30);
      f("#a67d4f", x, 8, 1, 30);
    }
    for (let i = 0; i < 6; i++) {
      const col = i % 2 ? "#f3ead8" : "#7a4f9a";
      f(col, 1 + i * 6, 0, 6, 8);
      f(mix(col, "#ffffff", 0.28), 1 + i * 6, 0, 6, 2);
      f(mix(col, "#2b1c3a", 0.22), 1 + i * 6, 6, 6, 2);
      f(mix(col, "#2b1c3a", 0.22), 2 + i * 6, 8, 4, 2);
    }
    f("#a9794b", 1, 26, 36, 3);
    f("#d3a06a", 1, 26, 36, 1);
    planks(f, ["#a9794b", "#8a5f39", "#6f4a2b"], 2, 29, 34, 9, 4, 17);
    f("#5f3e24", 2, 29, 34, 1);
    f("#6f4a2b", 13, 29, 1, 9);
    f("#6f4a2b", 24, 29, 1, 9);
    f("#c4463a", 5, 23, 4, 3);
    f("#e88374", 5, 23, 2, 1);
    f("#ffd97a", 30, 23, 3, 3);
    f("#fff3c4", 30, 23, 1, 1);
  }),
  undefined,
  0.12,
);
export const BENCH = (() => {
  const c = mk(26, 15),
    g = c.getContext("2d"),
    f = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  // One log with a flat top, on four legs
  f("#6f4a2b", 3, 7, 3, 8);
  f("#8a5f39", 3, 7, 1, 8);
  f("#6f4a2b", 20, 7, 3, 8);
  f("#8a5f39", 20, 7, 1, 8);
  f("#54371f", 8, 7, 2, 6);
  f("#54371f", 16, 7, 2, 6);
  f("#b98a5a", 1, 3, 24, 3);
  f("#8a5f39", 1, 6, 24, 3);
  f("#d9b98c", 1, 3, 24, 1);
  f("#a3774a", 4, 5, 7, 1);
  f("#6f4a2b", 1, 8, 24, 1);
  // The saw
  f("#c4cbcc", 15, 1, 7, 2);
  f("#e8eef0", 15, 1, 7, 1);
  f("#7a4b2c", 22, 0, 3, 3);
  return outline(c, undefined, 0.12);
})();
export const TENT = bake(
  [
    "............p.............",
    "...........wwd............",
    "..........wlwwd...........",
    ".........wlwwwdd..........",
    "........wlwwkmwdd.........",
    ".......wlwwkkmwwdd........",
    "......wlwwwkkkmwwdd.......",
    ".....wlwwwkkkkmwwwdd......",
    "....sssswwkkkkkmwsssd.....",
    "...wlwwwwkkkkkkmwwwwdd....",
    "..wlwwwwwkkkkkkkmwwwwdd...",
    ".wlwwwwwkkkkkkkkmwwwwwdd..",
    "wwwwwwwwkkkkkkkkkmwwwwwdd.",
    "dddddddd.........ddddddddd",
  ],
  { w: "#d8c9a4", l: "#f1e6c8", m: "#bfae85", d: "#a08c62", s: "#b2563f", k: "#3b2f26", p: "#7a5534" },
  0.12,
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
  f("#8a5f39", 9, 11, 1, 10);
  f("#8a5f39", 0, 0, 20, 12);
  f("#b98a5a", 1, 1, 18, 10);
  f("#d9b98c", 1, 1, 18, 1);
  f("#a3774a", 2, 9, 5, 1);
  f("#a3774a", 14, 3, 4, 1);
  mark.forEach((row, y) => [...row].forEach((k, x) => k !== "." && f(col[k], 6 + x, 3 + y, 1, 1)));
  return outline(c, undefined, 0.12);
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
  ["..llllll..", ".lwwwwwwl.", ".lwllllwl.", ".dlwwwwld.", ".ddbbbddd.", ".dbbdbddd.", "dd.dddd.dd"],
  {
    l: "#a9794b",
    w: "#e0b98a",
    b: "#7a5236",
    d: "#5d3d2a",
  },
  0.2,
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
const HP = { w: "#f3ead8", m: "#cfc2a8", k: "#1a1420", r: "#d8413a", o: "#f2a13a" };
export const HEN = [
  // Standing, pecking, and two for walking
  ["....rr...", "...www...", "...wkoo..", "w..wwr...", "wwwwwww..", ".wwmmww..", "..wwww...", "...o.o..."],
  [".........", ".........", "w........", "wwwww....", ".wwwwwwr.", ".wmmwwkw.", "..wwww.oo", "..o.o...."],
  ["....rr...", "...www...", "w..wkoo..", "ww.wwr...", "wwwwwww..", ".wwmmww..", "..wwww...", "..o...o.."],
  ["....rr...", "...www...", "...wkoo..", "w..wwr...", "wwwwwww..", ".wwmmww..", "..wwww...", "....oo..."],
].map((rows) => bake(rows, HP, 0.2));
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
// The rocks and bushes below come from the same list of random numbers. The ground used to take 7,640 of them, and
// still has to, or everything that grows on a saved map would move somewhere else.
for (let i = 0; i < 7640; i++) sr();

// ---------- Painting the ground ----------
const ink = (c) => {
    const [r, g, b] = rgb(c);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  },
  inks = (...list) => list.map(ink),
  // From dark to light. The forest is deep green, and the village is warm.
  GRASS = {
    wild: inks("#3a7c41", "#438848", "#4d954e", "#5aa456"),
    town: inks("#549f4c", "#60ab52", "#6db85a", "#7ec564"),
    wildShade: inks("#2f6a3a", "#357440", "#3c7e44", "#438848"),
    townShade: inks("#438b43", "#4b9547", "#549f4c", "#60ab52"),
  },
  DIRT = inks("#86693c", "#a5834f", "#b4925c", "#c1a069", "#cdae77"),
  SAND = inks("#7f6c48", "#a98c5a", "#c6a86f", "#d6bb84"),
  RIVER = inks("#347bb0", "#3882b6", "#408dc1", "#519fcd", "#78bfe0");
// The worn ground: two clearings, the path between them, and a little path to every door
const WAYS = [
  [DEN.x, BR, FIRE.x, BR, 5.5],
  [FIRE.x, 30, FIRE.x, BR, 5.5],
  [FIRE.x - 58, FIRE.y - 20, homes[0].x - 1, homes[0].y + 20, 4],
  [FIRE.x + 40, FIRE.y - 30, homes[1].x, homes[1].y + 2, 4],
  // Around the side of the two houses in the south, because their doors face away
  [FIRE.x + 34, FIRE.y + 30, 818, 372, 4],
  [818, 372, 818, 404, 4],
  [818, 407, homes[2].x + 4, 407, 4],
  [FIRE.x - 58, FIRE.y + 20, 714, 344, 4],
  [714, 344, 683, 374, 4],
  [683, 374, 683, 434, 4],
  [683, 438, homes[3].x + 4, 438, 4],
];
const bare = (x, y) => {
  let far = Math.max(
    (1 - Math.hypot((x - DEN.x) / 50, (y - DEN.y) / 33)) * 40,
    (1 - Math.hypot((x - FIRE.x) / 72, (y - FIRE.y) / 46)) * 56,
  );
  for (const [ax, ay, bx, by, half] of WAYS) {
    const dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))),
      sway = ay === by ? Math.sin(x / 28) * 3 : Math.sin(y / 19) * 1.6,
      d =
        half - Math.hypot(x - ax - dx * t - (ay === by ? 0 : sway), y - ay - dy * t - (ay === by ? sway : 0));
    if (d > far) far = d;
  }
  return far;
};
// Most of the map is nowhere near any dirt, so those squares don't have to be looked at again
const NEARDIRT = new Uint8Array((WW / 16) * (HH / 16));
for (let j = 0; j < HH / 16; j++)
  for (let i = 0; i < WW / 16; i++) NEARDIRT[(j * WW) / 16 + i] = bare(i * 16 + 8, j * 16 + 8) > -20 ? 1 : 0;
// How many pixels from the edge of the dirt a spot is. Less than 0 is grass.
const worn = (x, y) => {
  if (x < 0 || y < 0 || x >= WW || y >= HH || !NEARDIRT[((y >> 4) * WW) / 16 + (x >> 4)]) return -99;
  const far = bare(x, y);
  return far < -4 || far > 9 ? far : far + (hills(x, y, 6, 31) - 0.5) * 6;
};
// Where the water is, without the bridge: 0 at the bank, and more in the middle
const deep = (x, y) => Math.min(x - riverX(y), riverX(y) + RW - 1 - x);
const isLand = (x, y) => x < -8 || x > WW + 8 || (worn(x, y) < -2 && deep(x, y) < -9);
// Bare ground, where feet kick up dust
export const dusty = (x, y) => x > 0 && x < WW && worn(x, y) > 1;
function paintLand(from, wide) {
  const c = mk(wide, HH),
    g = c.getContext("2d"),
    d = g.createImageData(wide, HH),
    px = new Uint32Array(d.data.buffer),
    main = from === 0,
    shade = new Float32Array(wide * HH);
  // It's darker under the trees
  for (const t of trees) {
    if (t.thin || t.x < from - 20 || t.x > from + wide + 20) continue;
    for (let y = Math.max(0, t.y - 7); y < Math.min(HH, t.y + 14); y++)
      for (let x = Math.max(from, t.x - 19); x < Math.min(from + wide, t.x + 20); x++) {
        const n = 1 - Math.hypot((x - t.x) / 19, (y - t.y - 3) / 10),
          i = y * wide + x - from;
        if (n > shade[i]) shade[i] = n;
      }
  }
  for (let y = 0; y < HH; y++) {
    const bank = riverX(y);
    for (let X = 0; X < wide; X++) {
      const x = from + X,
        i = y * wide + X,
        town = x > bank + RW / 2,
        dot = hash(x, y, 3);
      let col;
      const water = main ? Math.min(x - bank, bank + RW - 1 - x) : -99,
        edge = water > -9 && water < 9 ? (hills(x, y, 5, 33) - 0.5) * 3.4 : 0;
      if (water >= 0) {
        const n = water + edge * 1.6 + (hills(x, y / 2.6, 9, 34) - 0.5) * 9;
        col = RIVER[n < 1.2 ? 4 : n < 5 ? 3 : n < 12 ? 2 : n < 21 ? 1 : 0];
      } else if (water + edge > -5) {
        const n = -water;
        col = SAND[n < 1.6 ? 0 : n < 2.8 ? 1 : dot > 0.88 ? 1 : hills(x, y, 4, 35) > 0.55 ? 3 : 2];
      } else {
        const dry = main ? worn(x, y) : -99;
        if (dry > 0) {
          // The grass is a little higher, so it throws a shadow on the dirt below it
          const n = hills(x, y, 17, 36) * 0.6 + hills(x, y, 6, 37) * 0.4 + Math.min(0.12, dry / 90);
          col =
            DIRT[
              worn(x, y - 2) <= 0
                ? 0
                : dry < 1.6
                  ? 1
                  : dot > 0.985
                    ? 0
                    : dot < 0.012
                      ? 4
                      : n < 0.42
                        ? 2
                        : n < 0.66
                          ? 3
                          : 4
            ];
        } else {
          const n = hills(x, y, 38, 38) * 0.6 + hills(x, y, 12, 39) * 0.4 + (dot - 0.5) * 0.035,
            tone = n < 0.37 ? 0 : n < 0.53 ? 1 : n < 0.67 ? 2 : 3,
            dark = shade[i] > 0.1 + hash(x >> 1, y, 4) * 0.34;
          col =
            GRASS[(town ? "town" : "wild") + (dark ? "Shade" : "")][
              dry > -1.5 || (main && water + edge > -6.2) ? 0 : tone
            ];
          // Needles and dead leaves
          if (dark && dot > 0.965) col = DIRT[town ? 1 : 0];
        }
      }
      px[i] = col;
    }
  }
  g.putImageData(d, 0, 0);
  // Blades of grass, in some places more than in others
  const f = (col, x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x - from, y, w, h);
  };
  for (let cy = 0; cy < HH / 8; cy++)
    for (let cx = Math.floor(from / 8); cx < (from + wide) / 8; cx++) {
      const x = cx * 8 + ((hash(cx, cy, 51) * 7) | 0),
        y = cy * 8 + ((hash(cx, cy, 52) * 6) | 0),
        k = hash(cx, cy, 53);
      if (main && (!isLand(x, y) || !isLand(x + 3, y + 3))) continue;
      if (k > 0.1 + hills(x, y, 50, 54) * 0.62) continue;
      const town = x > riverX(y) + RW / 2,
        [dark, light] = town ? ["#4b9647", "#93d06c"] : ["#2f6c3b", "#6bb35f"];
      if (k < 0.14) {
        f(dark, x, y, 1, 3);
        f(dark, x + 2, y + 1, 1, 2);
        f(light, x + 1, y, 1, 1);
      } else if (k < 0.3) {
        f(dark, x, y + 1, 1, 2);
        f(dark, x + 1, y + 2, 1, 1);
        f(dark, x + 2, y, 1, 3);
      } else if (k < 0.42) f(light, x, y, 2, 1);
      else f(light, x, y, 1, 2);
      // Mushrooms, in the forest
      if (!town && k < 0.006) {
        f("#f3ead8", x + 4, y + 2, 2, 2);
        f("#c8413c", x + 3, y, 4, 2);
        f("#f3ead8", x + 4, y, 1, 1);
      }
    }
  if (!main) return c;
  for (let cy = 0; cy < HH / 12; cy++)
    for (let cx = 0; cx < WW / 12; cx++) {
      const x = cx * 12 + ((hash(cx, cy, 61) * 10) | 0),
        y = cy * 12 + ((hash(cx, cy, 62) * 10) | 0),
        k = hash(cx, cy, 63),
        water = deep(x, y),
        dry = worn(x, y);
      // Pebbles on the dirt, and stones at the edge of the water
      if (dry > 4 && k < 0.2) {
        f("#8d8f86", x, y, 2, 1);
        f("#c6c7bb", x, y - 1, 1, 1);
      } else if (dry > 4 && k < 0.34) f("#9a7a48", x, y, 3, 1);
      else if (water > -6 && water < 2 && k < 0.5 && Math.abs(y - BR) > 16) {
        const w = 3 + ((hash(cx, cy, 64) * 3) | 0);
        f("#56615f", x, y + 1, w, 2);
        f("#8b9596", x, y, w, 2);
        f("#bcc5c4", x, y, w - 2, 1);
      } else if (water > 3 && water < 11 && k > 0.9 && Math.abs(y - BR) > 20) {
        // Water lilies
        f("#2b6a4a", x - 2, y + 1, 6, 2);
        f("#4b9a55", x - 2, y, 6, 2);
        f("#7cc06a", x - 1, y, 3, 1);
        f("#3f8cc0", x + 2, y + 1, 1, 1);
        if (k > 0.95) {
          f("#ffb3c6", x, y - 2, 2, 2);
          f("#ffffff", x, y - 2, 1, 1);
        }
      }
    }
  paintBridge(f);
  // The porch
  const [porch] = homes;
  f("#22302d", porch.x - 32, porch.y - 2, 64, 21);
  f("#4a3120", porch.x - 31, porch.y - 2, 62, 20);
  for (let i = 0; i < 4; i++) {
    f(i % 2 ? "#a9794b" : "#b9875a", porch.x - 30, porch.y - 1 + i * 4, 60, 3);
    f("#cf9f6c", porch.x - 30, porch.y - 1 + i * 4, 60, 1);
    for (let n = 0; n < 4; n++)
      f("#8a5f39", porch.x - 28 + ((hash(n, i, 71) * 52) | 0), porch.y + i * 4, 5, 1);
    f("#6f4a2b", porch.x - 12 + ((i * 17) % 30), porch.y - 1 + i * 4, 1, 3);
  }
  for (let r = 0; r < 3; r++)
    for (let n = 0; n < 5; n++) {
      const x = 46 * T + n * 11,
        y = 22 * T + r * 9 + 6;
      f("#5d3f27", x - 3, y, 12, 7);
      f("#7a5534", x - 2, y, 10, 5);
      f("#3f8f44", x + 1, y - 3, 4, 5);
      f("#6fc863", x + 1, y - 4, 1, 3);
      f("#6fc863", x + 3, y - 4, 1, 2);
      f("#f28c3a", x + 2, y, 2, 2);
    }
  return c;
}
function paintBridge(f) {
  const bx = riverX(BR) - 10,
    long = RW + 20;
  // Its shadow on the water
  f("#2a6796", bx + 10, BR + 11, RW, 5);
  f("#327aae", bx + 10, BR + 16, RW, 1);
  for (let i = 0; i < long; i += 5) {
    const tone = hash(i, 1, 81);
    f("#4f3423", bx + i, BR - 10, 5, 21);
    f(tone > 0.6 ? "#b9875a" : tone > 0.25 ? "#a9794b" : "#9b6d43", bx + i, BR - 9, 4, 19);
    f("#cf9f6c", bx + i, BR - 9, 1, 19);
    f("#7d5536", bx + i + 2, BR - 8 + ((hash(i, 2, 81) * 11) | 0), 1, 5);
    f("#5a3c28", bx + i + 1, BR - 7, 1, 1);
    f("#5a3c28", bx + i + 1, BR + 7, 1, 1);
  }
  // A beam along both sides, and a post on every corner
  for (const y of [BR - 12, BR + 9]) {
    f("#2b1d14", bx, y - 1, long, 5);
    f("#8a5f39", bx, y, long, 3);
    f("#c08f5c", bx, y, long, 1);
  }
  for (const x of [0, 38, long - 5])
    for (const y of [BR - 12, BR + 9]) {
      f("#2b1d14", bx + x - 1, y - 5, 7, 10);
      f("#9a6b42", bx + x, y - 4, 5, 8);
      f("#c99a66", bx + x, y - 4, 5, 2);
      f("#6b4629", bx + x + 4, y - 2, 1, 6);
    }
}
export const ground = paintLand(0, WW);
// Light on the water. It repeats in both directions, so it can slide along forever.
const ripple = (s, col, glow) => {
  const w = 96,
    h = 64,
    c = mk(w, h),
    g = c.getContext("2d"),
    at = (x, y) => {
      const X = (x / w) * 6.283,
        Y = (y / h) * 6.283;
      return (
        Math.sin(X * 2 + 1.5 * Math.sin(Y * 2 + s) + Math.sin(X * 3 - Y)) +
        Math.sin(Y * 5 + 1.3 * Math.sin(X * 3 + s * 2) + 0.8 * Math.sin(X + Y * 2))
      );
    };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = (x / w) * 6.283,
        Y = (y / h) * 6.283,
        v = Math.abs(at(x, y)),
        some = Math.sin(X * 4 + Math.sin(Y * 3) * 2 + s) + Math.sin(Y * 3 - X * 2 + s);
      if (some < 0.55) continue;
      if (v < 0.1) g.fillStyle = some > 0.95 ? col : glow;
      else if (v < 0.21 && some > 0.95) g.fillStyle = glow;
      else continue;
      g.fillRect(x, y, 1, 1);
    }
  return c;
};
export const RIPPLES = {
  calm: [ripple(0.4, "#a9ddf3b0", "#7cc2e566"), ripple(2.3, "#24659844", "#24659828")],
  flood: [ripple(1.1, "#c6dbe2aa", "#8fb2c066"), ripple(3.1, "#33566a77", "#33566a44")],
};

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
const painted = new Map(); // the same piece always looks the same, so it only gets painted once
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
  // The ground used to take this many random numbers. The trees below have to start from the same one as before.
  for (let i = 0; i < 1570; i++) random();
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
  if (!painted.has(from)) painted.set(from, paintLand(from, STRIP));
  strips.push({ x: from, c: painted.get(from) });
}
// Grass, ferns, reeds and flowers that move in the wind: { x, y, k: which one }
export let tufts = [];
function plantTufts() {
  tufts = [];
  for (let cy = 2; cy < HH / 16; cy++)
    for (let cx = Math.floor(X0 / 16); cx < X1 / 16; cx++) {
      const x = cx * 16 + ((hash(cx, cy, 91) * 15) | 0),
        y = cy * 16 + ((hash(cx, cy, 92) * 15) | 0),
        n = hash(cx, cy, 93),
        rich = hills(x, y, 60, 94),
        river = deep(x, y),
        town = river < 0 && x > riverX(y);
      if (river > -7 && river < 0) {
        if (n < 0.62 && Math.abs(y - BR) > 22) tufts.push({ x, y: y + 2, k: "reed" });
        continue;
      }
      // Not on the porch or in the carrots
      if (Math.abs(x - homes[0].x) < 38 && y > homes[0].y - 8 && y < homes[0].y + 30) continue;
      if (Math.abs(x - FIELD.x) < 40 && Math.abs(y - FIELD.y) < 30) continue;
      if (river >= 0 || !isLand(x, y) || !isLand(x, y + 4) || (town && y < 40)) continue;
      if (n > 0.2 + rich * 0.55) continue;
      if (trees.some((t) => !t.thin && Math.abs(t.x - x) < 7 && Math.abs(t.y - y) < 7)) continue;
      // Flowers grow next to others of the same kind
      const bloom = hills(x, y, 46, 95),
        kind = hills(x, y, 90, 96);
      tufts.push({
        x,
        y,
        k: town
          ? bloom > 0.56 && n < 0.34
            ? kind < 0.42
              ? "daisy"
              : kind < 0.56
                ? "sun"
                : "rose"
            : "town"
          : bloom > 0.66 && n < 0.24
            ? kind < 0.5
              ? "bell"
              : "daisy"
            : n < 0.13
              ? "fern"
              : n < 0.27
                ? "long"
                : "wild",
      });
    }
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
  plantTufts();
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
        g.fillStyle = mix(col, "#fff6dc", 0.35);
        g.fillRect(x, y, w, 1);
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
const PACKMEAT = mk(29, 12);
{
  const g = PACKMEAT.getContext("2d");
  g.drawImage(ART.mid.a, 16, 2, 14, 10, 0, 0, 14, 10);
  g.drawImage(MEAT, 8, 5);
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