// Chasing Utopia: the rules, the world and the drawing.
// This file knows nothing about React. createGame(canvas, onUi) runs the game on a canvas
// and calls onUi(ui) with a plain object whenever the menus need to change.
import {
  ART,
  BOY,
  BR,
  BRANCH,
  COOKED,
  DEN,
  FIRE,
  FOLK,
  HH,
  HOUSES,
  MEAT,
  PINES,
  PREY,
  ROCK,
  RW,
  SHED,
  SIT,
  STORE,
  WW,
  ground,
  homes,
  push,
  riverX,
  rocks,
  trees,
  wet,
} from "./art.js";
import { PHRASES, knows, read } from "./language.js";

// ---------- The numbers. Change these to tune the game. ----------
export const CFG = {
  // Time, in seconds
  evening: 80, // when it starts getting dark and you can howl
  nightfall: 95, // when it's fully dark. Sleeping during the day skips to here
  firstLight: 142, // when the dark starts to lift
  dayLength: 150, // morning. Everyone eats and everything grows back

  // Hunting
  speed: { boy: 80, man: 88, wolf: 94, rabbit: 74, deer: 82 },
  animals: {
    // hp: how much hunting it takes, time: seconds until it gets away
    rabbit: { hp: 8, time: 12, meat: 1 },
    deer: { hp: 30, time: 16, meat: 3 },
  },
  reach: 32, // how close hunters must be
  pounceWait: 0.7, // seconds between pounces

  // Tracking
  marks: 3, // sets of prints in each trail
  trails: 4, // trails in the forest at once
  trailRegrow: 12, // seconds before a used trail is replaced
  sniff: 13, // seconds a wolf spends on each set of prints, divided by its tracking skill
  nearHome: 175, // how far a wolf who wants comfort will go

  // Comfort
  // What each thing is worth per night. Cooked meat replaces raw meat for the boy.
  comfort: { meat: 3, pile: 3, howl: 2, hunt: 2, cooked: 6, fire: 7 },
  comfortLesson: 9, // seconds in the pile to teach it
  wolfNeed: 10,
  villageNeed: 20, // what the boy needs after seeing the village

  // Cooking and fire
  villagerCook: 2.5, // seconds the villager takes, plus half a second for each extra piece
  teachFireAfter: 10, // pieces of meat he cooks before he gets tired of it
  fireNeeds: { branch: 5, flint: 2, stone: 4 },
  perRock: { flint: 1, stone: 2 }, // what one stone deposit gives each day
  fireRange: [62, 260], // how far from the pile a fire can be built
  nearPile: 135, // a fire this close lights up the pile: it keeps you warm, and the wolves see it all night
  cookTime: 8, // seconds for a batch on your own fire
  branches: 20, // branches lying under the trees each morning

  // Trust runs from 0 (terrified) to 100 (it comforts them), and it's always trust IN something.
  // Low trust means keeping your distance. Right now it's only wolves and fire.
  trustFar: 125, // how far a wolf with no trust stays from a fire
  trustVisit: 6, // trust gained each time a wolf runs up to check on you while you rest
  visitEvery: [4, 7], // seconds between those visits
  trustNear: 0.35, // trust gained each second just from following you near a fire
  trustNight: 18, // trust gained from seeing you sleep safely in the firelight

  // Language and the village
  phraseWorth: 5, // how much each learned phrase adds to the language meter (out of 100)
  townStart: 3, // meat in the town stockpile when the hunter first asks for help
  teachTrack: 0.1, // the hunter learns this much of the gap between you, for each set of prints
  teachHunt: 0.16, // and this much for each catch
  manFear: 150, // wolves keep this far from the hunter, and he keeps away from the pile

  // The pack
  firstArrival: 20, // forest comfort that brings the first new wolf
  nextArrival: 15, // how much more each one after that takes
  maxPack: 7, // including the boy
};

export const TOWN_JOBS = [
  ["follow", "Follow"],
  ["rest", "Stay home"],
];
export const JOBS = [
  ["track", "Track"],
  ["hunt", "Hunt"],
  ["follow", "Follow"],
  ["rest", "Rest"],
];
// Wolves who join later: [name, tracking, hunting]
const NEW = [
  ["The grey wolf", 1.4, 0.8],
  ["The loud wolf", 0.6, 1.6],
  ["The quiet wolf", 1.6, 0.6],
];

const KEY = "chasing-utopia-2d-v1"; // where the save lives in localStorage
const rnd = (a, b) => a + Math.random() * (b - a),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(canvas, onUi) {
  const timers = [],
    later = (f, ms) => timers.push(setTimeout(f, ms));

  // ---------- State ----------
  const BOLD = { pup: 1.5, mid: 1, old: 0.7 }; // how quickly each wolf learns to trust, and how often it visits
  const HUNTER = { x: FIRE.x - 18, y: FIRE.y + 36 }; // where he stands in the village
  const being = (id, name, track, kill, job) => ({
    id,
    name,
    track,
    kill,
    job,
    have: 0,
    need: 0,
    hungry: false,
    worked: false,
    lesson: 0,
    trust: { fire: 0 },
    x: DEN.x,
    y: DEN.y,
    f: 1,
    mv: false,
  });
  const fresh = () => ({
    v: 1,
    stage: "wake",
    t: 0,
    day: 1,
    meat: 3,
    howled: false,
    nextAt: CFG.firstArrival,
    came: 0,
    open: false,
    pup: false,
    arrived: false,
    village: false,
    done: false,
    cooked: 0,
    given: 0, // how much meat the villager has cooked
    pot: null, // what he's cooking right now: { n, left }
    fireKnown: false,
    phrases: [], // phrases the boy has learned
    words: [], // words he picked up from them
    lang: 0, // the language meter
    asked: {}, // which day he last asked each villager about a phrase
    helping: false, // he agreed to help the hunter
    taught: false, // the hunter can hunt
    town: 0, // meat in the town stockpile
    people: [
      { ...being("cook", "The cook", 0, 0, "cook"), human: true },
      { ...being("hunter", "The hunter", 0.2, 0.3, "rest"), human: true, x: HUNTER.x, y: HUNTER.y, f: -1 },
    ],
    branch: 0,
    flint: 0,
    stone: 0,
    firstTrust: false, // a wolf has come to trust fire
    mined: {}, // which day each stone deposit was last picked
    fire: null, // your fire: { x, y, n: raw meat on it, left: seconds, ready: cooked and waiting }
    beings: [
      being("boy", "You", 0, 0, "none"),
      being("old", "The old wolf", 3, 2, "rest"),
      being("mid", "The middle wolf", 1.5, 3.2, "rest"),
      being("pup", "The pup", 0.2, 0.2, "rest"),
    ],
  });
  let S = fresh(),
    trails = [],
    prey = [],
    floats = [],
    talking = null,
    keys = {},
    hold = null,
    lying = false, // asleep in the pile
    told = null, // the last part of the day you were told about
    sitting = false, // resting by your fire
    sticks = [],
    visitT = 3,
    pounce = 0,
    faceY = "d",
    clock = 0,
    howlT = 0,
    fading = false,
    gateT = 0,
    menu = null, // "wolves", "town" or null
    regrow = CFG.trailRegrow,
    toasts = [],
    toastId = 0;
  const boy = () => S.beings[0],
    by = (i) => S.beings.find((b) => b.id === i),
    wolves = () => S.beings.slice(1),
    eff = (b, k) => b[k] * (b.hungry ? 0.5 : 1);
  const trusts = (b) => b.trust.fire >= 100;
  const nearFire = () => S.fire && dist(S.fire, DEN) < CFG.nearPile;
  // How far a wolf keeps from a fire: less trust, more distance
  const keepOff = (w) => (trusts(w) ? 0 : 18 + (CFG.trustFar - 18) * (1 - w.trust.fire / 100));
  // The nearest place to p that this wolf will go
  const safe = (w, p) => {
    const f = S.fire,
      far = f ? keepOff(w) : 0,
      d = f ? dist(p, f) : 0;
    if (!f || d >= far) return p;
    const a = d > 1 ? Math.atan2(p.y - f.y, p.x - f.x) : Math.atan2(w.y - f.y, w.x - f.x);
    return { x: f.x + Math.cos(a) * (far + 2), y: f.y + Math.sin(a) * (far + 2) };
  };
  function gainTrust(w, n) {
    if (trusts(w)) return;
    w.trust.fire = Math.min(100, w.trust.fire + n * (BOLD[w.id] || 1));
    if (!trusts(w)) return;
    pop(w.x, w.y - 20, "trusts fire", "#ffcf8a");
    if (S.firstTrust) return toast(w.name + " trusts fire now.");
    S.firstTrust = true;
    talk(
      "You taught a wolf to trust",
      `This time ${low(w.name)} doesn't run back.\n\nFire comforts a wolf who trusts it, the same as it comforts you.`,
      [["Make room", save]],
    );
  }
  const hunter = () => S.people[1];
  const wolfFollowing = () => wolves().find((w) => w.job === "follow");
  // Wolves leave prey and trails alone when the hunter is close to them
  const nearMan = (o) => hunter().with && dist(o, hunter()) < CFG.manFear;
  const slot = (i) => ({
    x: DEN.x + [0, -26, 20, -4, 30, -30, 4][i % 7],
    y: DEN.y + [8, -8, -13, 18, 6, 12, -18][i % 7],
  });
  const home = () =>
    S.beings.forEach((b, i) =>
      Object.assign(b, i ? safe(b, slot(i)) : slot(i), { mv: false, lie: i > 0, visit: null }),
    );
  const low = (t) => t[0].toLowerCase() + t.slice(1);
  const toast = (m) => {
    toasts.push({ id: ++toastId, m, until: clock + 5.5 });
    if (toasts.length > 4) toasts.shift();
  };
  const pop = (x, y, t, c = "#fff") => floats.push({ x, y, t, c, a: 1.4 });
  const resting = () => lying || sitting;
  // Light, getting dark, or dark. The boy has no clock, only the sky.
  const sky = () => (S.t < CFG.evening ? "light" : S.t < CFG.nightfall ? "dusk" : "dark");
  const isNight = () => S.stage === "play" && sky() === "dark";
  const fires = () => (S.fire ? [{ x: S.fire.x, y: S.fire.y, r: 5 }] : []);
  const total = () => S.beings.reduce((a, b) => a + (b.need ? b.have : 0), 0);

  // ---------- Talking ----------
  // talk(title, text, [[button label, what it does], ...], options) pauses the game until a button is pressed.
  // options.line: phrases being said. options.who: whose they are, so the boy can ask about one.
  // options.again: reopens this conversation afterwards. options.learned: a phrase to show off.
  function talk(h, p, c, o = {}) {
    talking = { h, p, c, ...o };
    keys = {};
    hold = null;
    menu = null;
    emit();
  }
  const canAsk = () => !!talking?.who && S.village && S.asked[talking.who] !== S.day;
  const speak = (...ids) =>
    ids
      .map((id) =>
        read(id, S)
          .parts.map((x) => x.text)
          .join(""),
      )
      .join(" ");
  // Ask about one phrase: he says it again, acts it out, and you keep it
  function askAbout(id) {
    if (!canAsk() || !talking.line.includes(id) || knows(id, S)) return;
    const { who, again, h } = talking,
      p = PHRASES[id],
      first = !S.phrases.length;
    S.asked[who] = S.day;
    S.phrases.push(id);
    S.words = [...new Set([...S.words, ...p.teaches])];
    S.lang = Math.min(100, S.lang + CFG.phraseWorth);
    const back = () =>
      first
        ? talk(
            "You learned what language is",
            "They aren't just noises. They mean something, and they mean the same thing every time.",
            [["Listen again", again]],
          )
        : again();
    talk(h, `You say it back to him. He says it again, slower.\n\n${p.show}`, [["Oh.", back]], {
      learned: { la: p.la, en: p.en },
    });
  }
  function choose(i) {
    const c = talking && talking.c[i];
    if (!c) return;
    talking = null;
    if (c[1]) c[1]();
    emit();
  }
  function wake() {
    home();
    talk(
      "Morning",
      'You wake up at the bottom of a pile of wolves. Somebody\'s tail is in your mouth.\n\nThe old wolf is already up. "Come on, small one. Today you learn to find things."',
      [
        [
          "Follow the old wolf",
          () => {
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
          },
        ],
      ],
    );
  }
  function comfortTalk() {
    talk(
      "Comfort",
      "\"I've had my turn up front. I'm old. I'm more comfortable at the back.\"\n\nComfortable. You think about the pile you woke up in, the meat, the howling, the hunt. You've had it all along. You just never had a word for it.",
      [
        [
          "Head home",
          () => {
            const b = boy();
            b.have = b.need = 10;
            S.open = true;
            S.stage = "play";
            by("old").job = "track";
            by("mid").job = "hunt";
            by("pup").job = "follow";
            for (let i = 0; i < CFG.trails; i++) addTrail();
            toast("The pup is following you.");
            save();
          },
        ],
      ],
    );
  }
  function askOld() {
    talk("The old wolf", "He stayed behind the whole hunt. He knows more about hunting than anyone here.", [
      ["Ask why he isn't in the lead", comfortTalk],
      [
        "Say nothing",
        () =>
          talk("The old wolf", 'You look back at him three times. He sighs. "Go on, ask."', [
            ["Why aren't you in the lead?", comfortTalk],
          ]),
      ],
    ]);
  }
  function order(b) {
    const w = { track: "tracking", hunt: "hunting", rest: "resting", follow: "following you" }[b.job];
    talk(
      b.name,
      `Tracking ${b.track.toFixed(1)}, hunting ${b.kill.toFixed(1)}. ${b.need ? `Comfort ${b.have} of ${b.need}, so it stays near home.` : "Roams far."}\nRight now: ${w}.${b.hungry ? " Hungry, so half as quick today." : ""}`,
      [
        ["Track", () => (b.job = "track")],
        ["Hunt", () => (b.job = "hunt")],
        ["Follow me", () => (b.job = "follow")],
        ["Rest at home", () => (b.job = "rest")],
      ],
    );
  }
  // Buttons for "how many": 1, 5 or everything
  const amounts = (n, verb, f) =>
    [...new Set([1, 5, n])]
      .filter((k) => k <= n)
      .map((k) => [k === n && n > 1 ? `${verb} all ${n}` : `${verb} ${k}`, () => f(k)]);

  // The villager who cooks. He walks over to the fire while he has something on it.
  const cook = { x: FIRE.x + 26, y: FIRE.y - 10 };
  function give(n) {
    S.meat -= n;
    S.pot = { n, left: CFG.villagerCook + (n - 1) * 0.5 };
    pop(cook.x, cook.y - 24, "-" + n + " meat", "#ffd0b8");
  }
  function cookTalk() {
    const me = "The cook",
      o = (line) => ({ line, who: "cook", again: cookTalk });
    if (S.pot)
      return talk(me, "", [["Wait", null]], S.village ? o(["wait", "notYet"]) : { line: ["wait", "notYet"] });
    if (!S.village)
      return talk(
        "The stranger",
        "He's shaped like you. You don't understand a single word.",
        S.meat
          ? [
              [
                "Hold out a piece of meat",
                () => {
                  give(1);
                  toast(speak("youHaveMeat", "wait"));
                },
              ],
            ]
          : [["Back away", () => toast("He kept looking at your empty hands.")]],
        { line: ["who", "whence"] },
      );
    if (S.fireKnown)
      return talk(
        me,
        "",
        [["Nod", null]],
        o(S.fire ? ["haveFire", "good", "bewareWolves"] : ["makeFire", "bewareWolves"]),
      );
    talk(
      me,
      S.meat ? "" : "You have nothing to give him.",
      [...amounts(S.meat, "Give", give), ["Leave", null]],
      o(["hello", "haveMeat", "bewareWolves"]),
    );
  }

  // The hunter. He trusts the boy because he's human, but not the wolves.
  function hunterTalk() {
    const o = (line) => ({ line, who: "hunter", again: hunterTalk }),
      h = hunter(),
      asks = ["sawYou", "villageNeeds", "helpMe"];
    if (!S.village)
      return talk(
        "The other one",
        "He sounds angry. You don't understand a single word.",
        [["Back away", null]],
        { line: asks },
      );
    if (!S.helping) {
      const clear = knows("villageNeeds", S) && knows("helpMe", S);
      return talk(
        "The angry one",
        clear ? "He isn't angry. He's hungry." : "He sounds angry, and you don't know why.",
        [...(clear ? [["Nod", agree]] : []), ["Leave", null]],
        o(asks),
      );
    }
    const w = wolfFollowing();
    if (w)
      return talk(
        "The hunter",
        `${w.name} is following you, and he knows it.`,
        [["Leave", null]],
        o(["seeWolves", "notComing"]),
      );
    talk(
      "The hunter",
      "",
      [
        h.job === "follow"
          ? ["Stay here for now", () => setJob("hunter", "rest")]
          : ["Come hunting", () => setJob("hunter", "follow")],
        ["Leave", null],
      ],
      o(h.job === "follow" ? ["letsGo"] : ["hello", "thanks"]),
    );
  }
  function agree() {
    S.helping = true;
    S.town = CFG.townStart;
    hunter().job = "follow";
    talk(
      "The hunter",
      "He points at you, at the forest, and then at himself. He wants you to show him how.",
      [
        [
          "Show him",
          () =>
            talk(
              "You learned about people",
              "They have jobs, the same as the wolves do.\n\nThe town stockpile holds everything the village eats. Press F there to see who does what.",
              [["Keep going", save]],
            ),
        ],
      ],
      { line: ["thanks", "letsGo"] },
    );
  }
  function takeBack() {
    const n = S.pot.n;
    S.pot = null;
    S.given += n;
    if (!S.village) {
      S.village = true;
      return talk(
        "The stranger",
        "He puts it in your hands. It's hot and soft, and it falls apart in your mouth.",
        [
          [
            "Eat all of it",
            () =>
              talk(
                "You learned to cook",
                "Meat, a fire, and waiting. That's all it was.\n\nRaw meat won't comfort you anymore. He'll cook whatever you bring him.",
                [["Keep going", null]],
              ),
          ],
        ],
        { line: ["here", "eat"] },
      );
    }
    S.cooked += n;
    pop(boy().x, boy().y - 24, "+" + n + " cooked", "#ffcf8a");
    if (S.given >= CFG.teachFireAfter && !S.fireKnown) {
      S.fireKnown = true;
      fillSticks();
      talk(
        "The cook",
        "He sounds tired of you. He drops a branch in your hand, then a grey stone. He knocks another stone against it and a spark jumps out. Then he taps the ring of stones around his fire, twice, so you won't forget it.",
        [
          [
            "Nod like you understood",
            () =>
              talk(
                "You learned to make fire",
                `You need ${CFG.fireNeeds.branch} branches, ${CFG.fireNeeds.flint} flint, and ${CFG.fireNeeds.stone} stones to put around it.\n\nBranches fall under the trees. Flint and stones come from the stone deposits in the forest.`,
                [["Go and look", null]],
              ),
          ],
        ],
        { line: ["again", "alwaysCook", "learn", "makeFire"] },
      );
    }
  }
  function homeTalk() {
    boy().need = CFG.villageNeed;
    S.done = true;
    talk(
      "Home",
      `The pile is still warm. The meat is still there. Nothing here has changed.\n\nIt isn't enough anymore.\n\nYour comfort is ${boy().have} out of ${boy().need}. Not long ago, 10 was everything you could want.`,
      [["Keep going", save]],
    );
  }

  // ---------- Your own fire ----------
  function buildSpot() {
    if (!S.fireKnown || S.fire || Object.entries(CFG.fireNeeds).some(([k, n]) => S[k] < n)) return null;
    const me = boy(),
      p = { x: me.x + me.f * 17, y: me.y + 2 },
      d = dist(p, DEN),
      [near, far] = CFG.fireRange;
    if (d < near || d > far || Math.abs(p.y - BR) < 15) return null;
    // Not inside anything, and not hidden behind a tree
    const hidden = trees.some((t) => Math.abs(t.x - p.x) < 20 && t.y > p.y && t.y - p.y < 42);
    return hidden || [...trees, ...rocks].some((t) => dist(t, p) < 17) ? null : p;
  }
  function buildFire(p) {
    for (const k in CFG.fireNeeds) S[k] -= CFG.fireNeeds[k];
    S.fire = { x: p.x, y: p.y, n: 0, left: 0, ready: 0 };
    toast("You built a fire. The wolves run from it.");
    if (nearFire()) toast("Its light reaches the pile. They won't sleep near it yet.");
    save();
  }
  function fireTalk() {
    const f = S.fire,
      busy = f.n > 0;
    talk(
      "Your fire",
      busy
        ? `${f.n} meat cooking.`
        : S.meat
          ? `You have ${S.meat} raw meat.`
          : "You have no raw meat to cook.",
      [
        ...(busy
          ? []
          : amounts(S.meat, "Cook", (n) => {
              S.meat -= n;
              f.n = n;
              f.left = CFG.cookTime;
            })),
        [
          "Rest here",
          () => {
            sitting = true;
            boy().f = f.x < boy().x ? -1 : 1;
            faceY = "s";
          },
        ],
        ...(busy
          ? []
          : [
              [
                "Put it out",
                () => {
                  // The branches are gone, but you keep everything else
                  if (f.ready) takeCooked();
                  S.flint += CFG.fireNeeds.flint;
                  S.stone += CFG.fireNeeds.stone;
                  S.fire = null;
                  toast("You put out the fire and kept the stones and flint.");
                  save();
                },
              ],
            ]),
        ["Leave", null],
      ],
    );
  }
  function takeCooked() {
    const f = S.fire;
    S.cooked += f.ready;
    pop(f.x, f.y - 22, "+" + f.ready + " cooked", "#ffcf8a");
    f.ready = 0;
  }
  function learnFire() {
    boy().trust.fire = 100;
    talk(
      "You learned to trust fire",
      "It's dark, and you're not cold.\n\nYou never noticed you were cold before.",
      [["Lean in closer", save]],
    );
  }
  function fillSticks() {
    for (let n = 0; n < 400 && sticks.length < CFG.branches; n++) addStick();
  }
  function addStick() {
    const t = trees[(Math.random() * trees.length) | 0],
      p = { x: t.x + rnd(-15, 15), y: t.y + rnd(5, 14), f: Math.random() < 0.5 ? -1 : 1 };
    if (land(p) && dist(p, DEN) > 60 && !sticks.some((q) => dist(p, q) < 40)) sticks.push(p);
  }

  // ---------- Trails, prey and learning ----------
  const land = (o) =>
    o.x > 26 &&
    o.y > 34 &&
    o.y < HH - 20 &&
    o.x < riverX(o.y) - 18 &&
    !trees.some((t) => dist(t, o) < 13) &&
    ![...rocks, ...fires()].some((t) => dist(t, o) < 18);
  function addTrail() {
    for (let n = 0; n < 80; n++) {
      const far = Math.random() < 0.5,
        a = rnd(0, 6.28),
        r = far ? rnd(200, 330) : rnd(85, 150),
        m = [{ x: DEN.x + Math.cos(a) * r, y: DEN.y + Math.sin(a) * r }];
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
      trails.push({ k: Math.random() < (far ? 0.75 : 0.15) ? "deer" : "rabbit", i: 0, marks: m });
      return true;
    }
    return false;
  }
  const grow = (b, k, g, cap = 6) => {
    if (b[k] < cap) b[k] = Math.min(cap, b[k] + g / (1 + b[k] * 0.4));
  };
  function advance(tr, who) {
    who.worked = true;
    const at = tr.marks[tr.i];
    if (who.id === "boy") {
      const better = wolves().some((w) => w.track > who.track && dist(w, who) < 90);
      grow(who, "track", better ? 0.22 : 0.15);
      for (const w of wolves())
        if (w.job === "follow" && dist(w, who) < 95) {
          w.worked = true;
          if (w.track >= who.track) continue;
          grow(w, "track", 0.24, who.track);
          pop(w.x, w.y - 18, "+track", "#8fd07a");
        }
    } else grow(who, "track", 0.05);
    const h = hunter();
    if (who.id === "boy" && h.with && dist(h, who) < 110 && h.track < who.track) {
      h.track += (who.track - h.track) * CFG.teachTrack;
      pop(h.x, h.y - 26, "+track", "#8fd07a");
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
          'A deer, right where he said it would be.\n\nThe middle wolf pushes past you, low to the ground. "Finding it was the easy part. Stay close to it, and jump when you can."',
          [["Run", null]],
        );
      } else toast((who.id === "boy" ? "You" : who.name) + " found a " + tr.k + ".");
    } else if (tr.script) toast(["Split hoofprints. A deer.", "Scat, and it's still warm."][tr.i - 1]);
  }
  function caught(p) {
    prey.splice(prey.indexOf(p), 1);
    const a = CFG.animals[p.k];
    // Anything the hunter helps catch belongs to the village
    const forTown = [...p.by].some((b) => b.human);
    if (forTown) S.town += a.meat;
    else S.meat += a.meat;
    pop(p.x, p.y - 12, "+" + a.meat + (forTown ? " for the village" : " meat"), "#ffd0b8");
    const me = boy(),
      mine = p.by.has(me);
    if (mine) grow(me, "kill", p.script ? 0.5 : 0.32);
    for (const b of p.by) {
      b.worked = true;
      if (b === me) continue;
      if (b.human) {
        if (!mine || b.kill >= me.kill) continue;
        b.kill += (me.kill - b.kill) * CFG.teachHunt; // the bigger the gap, the faster he learns
        pop(b.x, b.y - 26, "+hunt", "#8fd07a");
        continue;
      }
      if (b.job === "follow" && mine && b.kill < me.kill) {
        grow(b, "kill", 0.3, me.kill);
        pop(b.x, b.y - 18, "+hunt", "#8fd07a");
      } else if (b.job === "hunt") grow(b, "kill", 0.08);
    }
    if (p.script) {
      S.stage = "ask";
      boy().track = Math.max(0.5, boy().track);
      toast("Your first hunt. Now talk to the old wolf.");
    } else
      toast(
        (forTown ? "You and the hunter caught" : mine ? "You helped catch" : "The pack caught") +
          " a " +
          p.k +
          ".",
      );
  }

  // ---------- Movement and wolf behaviour ----------
  function to(b, p, sp, dt, stop = 3) {
    const dx = p.x - b.x,
      dy = p.y - b.y,
      d = Math.hypot(dx, dy);
    b.mv = d > stop;
    if (!b.mv) return true;
    const s = Math.min(sp * dt, d);
    b.x += (dx / d) * s;
    b.y += (dy / d) * s;
    if (Math.abs(dx) > 2) b.f = Math.sign(dx);
    if (b.id !== "boy") b.x = Math.min(b.x, riverX(b.y) - 10);
    const ox = b.x,
      oy = b.y;
    push(b, fires());
    if (ox !== b.x || oy !== b.y) {
      b.x += (-dy / d) * s * 0.6;
      b.y += (dx / d) * s * 0.6;
    }
    return false;
  }
  function brain(b, i, dt) {
    const me = boy(),
      sp = CFG.speed.wolf * (b.hungry ? 0.7 : 1),
      roam = (o) => (!b.need || dist(o, DEN) < CFG.nearHome) && safe(b, o) === o;
    b.lie = false;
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
    if (b.visit) return visiting(b, dt);
    if (b.job === "follow") {
      const n = wolves()
          .filter((w) => w.job === "follow")
          .indexOf(b),
        p = prey.find((p) => p.left !== null && dist(p, me) < 70);
      if (p && !resting()) return to(b, p, sp, dt, 12);
      const beside = {
          x: me.x - me.f * (20 + n * 4) + (n % 2 ? 10 : -4),
          y: me.y + (n % 2 ? 12 : -6) + n * 5,
        },
        spot = safe(b, beside),
        ok = to(b, spot, sp, dt, 8);
      // Too scared to come closer: it stands and watches you
      if (ok && spot !== beside) b.f = me.x < b.x ? -1 : 1;
      b.lie = ok && resting() && (spot === beside || b.trust.fire > 60);
      return;
    }
    if (b.job === "hunt") {
      const p = prey.filter((o) => roam(o) && !nearMan(o)).sort((a, c) => dist(a, b) - dist(c, b))[0];
      if (p) return to(b, p, sp, dt, 11);
    }
    if (b.job === "track") {
      if (!b.tr || !trails.includes(b.tr) || !roam(b.tr.marks[b.tr.i]) || nearMan(b.tr.marks[b.tr.i])) {
        b.tr =
          prey.length > 3
            ? null
            : trails
                .filter(
                  (t) =>
                    t !== me.tr &&
                    roam(t.marks[t.i]) &&
                    !nearMan(t.marks[t.i]) &&
                    !wolves().some((w) => w !== b && w.job === "track" && w.tr === t),
                )
                .sort((a, c) => dist(a.marks[a.i], b) - dist(c.marks[c.i], b))[0] || null;
        b.sn = 0;
      }
      if (b.tr) {
        if (to(b, b.tr.marks[b.tr.i], sp * 0.75, dt, 6)) {
          b.sn = (b.sn || 0) + dt * eff(b, "track");
          if (b.sn >= CFG.sniff) {
            b.sn = 0;
            advance(b.tr, b);
          }
        }
        return;
      }
    }
    b.lie = to(b, safe(b, slot(i)), 58, dt);
  }
  // A scared wolf runs up to check on you, then runs back
  function visiting(b, dt) {
    const v = b.visit,
      me = boy();
    if (!sitting || !S.fire) {
      b.visit = null;
      return;
    }
    if (v.phase === "in") {
      if (to(b, { x: me.x + v.side * 15, y: me.y + 5 }, 150, dt, 7))
        Object.assign(v, { phase: "sniff", t: 0.9 });
    } else if (v.phase === "sniff") {
      b.mv = false;
      b.f = me.x < b.x ? -1 : 1;
      if ((v.t -= dt) <= 0) {
        v.phase = "out";
        pop(b.x, b.y - 18, "+trust", "#ffcf8a");
        gainTrust(b, CFG.trustVisit);
      }
    } else if (trusts(b) || to(b, safe(b, { x: me.x + v.side * 20, y: me.y + 5 }), 140, dt, 6))
      b.visit = null;
  }
  // The hunter walks by himself, and uses the bridge to cross the river
  function hunterBrain(dt) {
    const h = hunter(),
      me = boy(),
      w = wolfFollowing(),
      side = (o) => (o.x < riverX(o.y) - 2 ? 0 : o.x > riverX(o.y) + RW + 2 ? 2 : 1);
    if (S.helping && h.job === "follow" && !w && !h.with && dist(h, me) < 70) {
      h.with = true;
      toast("The hunter is coming with you.");
    }
    if (h.with && (w || h.job !== "follow")) {
      h.with = false;
      if (w) toast("A wolf is following you, so the hunter went home.");
    }
    const chase = h.with && !resting() && prey.find((p) => p.left !== null && dist(p, me) < 95);
    let t = h.with ? chase || { x: me.x - me.f * 22, y: me.y + 9 } : HUNTER,
      stop = chase ? 12 : h.with ? 9 : 2;
    if (side(h) !== side(t)) {
      const bank = riverX(BR);
      t =
        side(h) !== 1 && Math.abs(h.y - BR) > 6
          ? { x: side(h) ? bank + RW + 16 : bank - 16, y: BR }
          : { x: t.x > h.x ? h.x + 30 : h.x - 30, y: BR };
      stop = 1;
    }
    const dx = t.x - h.x,
      dy = t.y - h.y,
      d = Math.hypot(dx, dy);
    h.mv = d > stop;
    if (!h.mv) {
      if (!h.with) h.f = -1;
      return;
    }
    const s = Math.min(d, CFG.speed.man * (h.hungry ? 0.7 : 1) * dt),
      nx = h.x + (dx / d) * s,
      ny = h.y + (dy / d) * s;
    if (!wet(nx, h.y)) h.x = nx;
    if (!wet(h.x, ny)) h.y = ny;
    if (Math.abs(dx) > 2) h.f = Math.sign(dx);
    const ox = h.x,
      oy = h.y;
    push(h, fires());
    if (h.x !== ox || h.y !== oy) {
      const sx = h.x - (dy / d) * s * 0.6,
        sy = h.y + (dx / d) * s * 0.6;
      if (!wet(sx, sy)) {
        h.x = sx;
        h.y = sy;
      }
    }
    // He won't go near the pile
    const pile = dist(h, DEN);
    if (pile < 105) {
      h.x = DEN.x + ((h.x - DEN.x) / pile) * 105;
      h.y = DEN.y + ((h.y - DEN.y) / pile) * 105;
    }
  }
  function runPrey(p, dt) {
    const hunters = [...S.beings, ...(hunter().with ? [hunter()] : [])].filter((b) =>
      b.human
        ? true
        : b.id === "boy"
          ? !resting()
          : (b.job === "hunt" || b.job === "follow" || (S.stage === "hunt" && b.id === "mid")) &&
            (S.stage !== "hunt" || b.id === "mid"),
    );
    const near = hunters.filter((b) => dist(b, p) < CFG.reach),
      scare = hunters.filter((b) => dist(b, p) < 78).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (near.length && p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
    near.slice(0, 4).forEach((b) => {
      p.by.add(b);
      p.got += eff(b, "kill") * dt;
    });
    p.mv = !!scare;
    if (scare) {
      let a = Math.atan2(p.y - scare.y, p.x - scare.x);
      const pull = Math.atan2(DEN.y - 30 - p.y, DEN.x + 90 - p.x),
        e = Math.min(p.x - 20, p.y - 30, HH - 24 - p.y, riverX(p.y) - 22 - p.x) < 34;
      if (e) a = pull + Math.sin(p.a) * 0.9;
      p.a += dt * 2;
      a += Math.sin(p.a * 1.7) * 0.5;
      const s = CFG.speed[p.k] * (p.script ? 0.8 : 1) * dt;
      p.x += Math.cos(a) * s;
      p.y += Math.sin(a) * s;
      p.f = Math.cos(a) < 0 ? -1 : 1;
      push(p, fires());
      p.x = Math.min(p.x, riverX(p.y) - 14);
    }
    if (p.got >= CFG.animals[p.k].hp) return caught(p);
    if (p.left !== null && (p.left -= dt) <= 0) {
      prey.splice(prey.indexOf(p), 1);
      pop(p.x, p.y - 12, "got away");
      toast("A " + p.k + " got away.");
    }
  }

  // ---------- What the action button does ----------
  function option() {
    const me = boy();
    if (talking || menu || fading) return null;
    const p = prey.filter((p) => dist(p, me) < CFG.reach + 4).sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (p && !resting())
      return {
        l: "Pounce",
        f: () => {
          if (pounce > 0) return;
          pounce = CFG.pounceWait;
          p.by.add(me);
          if (p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
          p.got += 1.4 + me.kill * 1.6;
          me.x += (p.x - me.x) * 0.5;
          me.y += (p.y - me.y) * 0.5;
          pop(p.x, p.y - 14, "!", "#ffd97a");
        },
      };
    if (sitting) return { l: "Get up", f: () => (sitting = false) };
    // Whichever villager is closer
    const toCook = dist(me, cook),
      h = hunter(),
      toHunter = h.mv || dist(h, HUNTER) > 60 ? 999 : dist(me, h);
    if (S.arrived && Math.min(toCook, toHunter) < 30)
      return toCook <= toHunter
        ? { l: S.village ? "Talk to the cook" : "Talk to the stranger", f: cookTalk }
        : {
            l: S.helping
              ? "Talk to the hunter"
              : S.village
                ? "Talk to the angry one"
                : "Talk to the other one",
            f: hunterTalk,
          };
    const t = trails.find((t) => dist(t.marks[t.i], me) < 20);
    if (t) return { l: "Look at the tracks", f: () => advance(t, me) };
    if (S.stage === "ask" && dist(by("old"), me) < 30) return { l: "Talk to the old wolf", f: askOld };
    if (S.stage !== "play") return null;
    if (S.fireKnown) {
      const b = sticks.find((q) => dist(q, me) < 18);
      if (b)
        return {
          l: "Pick up the branch",
          f: () => {
            sticks.splice(sticks.indexOf(b), 1);
            S.branch++;
            pop(b.x, b.y - 8, "+1 branch", "#e0b98a");
          },
        };
      const k = rocks.findIndex((q, i) => S.mined[i] !== S.day && dist(q, me) < 26);
      if (k >= 0)
        return {
          l: "Break up the stones",
          f: () => {
            S.mined[k] = S.day;
            S.flint += CFG.perRock.flint;
            S.stone += CFG.perRock.stone;
            pop(
              rocks[k].x,
              rocks[k].y - 14,
              `+${CFG.perRock.flint} flint, +${CFG.perRock.stone} stone`,
              "#d5dee2",
            );
          },
        };
    }
    if (S.fire && dist(S.fire, me) < 28)
      return S.fire.ready
        ? { l: `Take ${S.fire.ready} cooked meat`, f: takeCooked }
        : { l: "Use the fire", f: fireTalk };
    if (atPile())
      return {
        l: sky() === "light" ? "Sleep until dark" : "Sleep until morning",
        f: sleep,
      };
    const w = wolves()
      .filter((w) => dist(w, me) < 26)
      .sort((a, b) => dist(a, me) - dist(b, me))[0];
    // Comes before talking, or a wolf following you would always hide it
    const spot = buildSpot();
    if (spot) return { l: "Build a fire here", f: () => buildFire(spot) };
    return w ? { l: "Talk to " + w.name.toLowerCase(), f: () => order(w) } : null;
  }
  const atPile = () => Math.hypot(boy().x - DEN.x, (boy().y - DEN.y) * 1.4) < 52;

  // Two menus, both on F: wolves at the pile, villagers at the town stockpile. They pause the game.
  const canMenu = () => {
    if (S.stage !== "play" || talking || fading) return null;
    if (atPile()) return "wolves";
    return S.helping && dist(boy(), STORE) < 38 ? "town" : null;
  };
  function openMenu() {
    const m = canMenu();
    if (!m) return;
    menu = m;
    keys = {};
    hold = null;
    emit();
  }
  function closeMenu() {
    if (!menu) return;
    menu = null;
    save();
    emit();
  }
  function setJob(id, job) {
    const b = by(id) || S.people.find((p) => p.id === id);
    if (b && id !== "boy") {
      b.job = job;
      b.tr = null;
      b.sn = 0;
      emit();
    }
  }

  const howlOk = () => S.open && !talking && !menu && !S.howled && S.t >= CFG.evening;
  function howl() {
    if (!howlOk()) return;
    S.howled = true;
    howlT = 3;
    wolves().forEach((w) => pop(w.x, w.y - 20, "awoo", "#cdd5ff"));
    toast("You howled together. Something far off howled back.");
    emit();
  }

  // ---------- Days ----------
  // Sleeping in daylight skips to nightfall. Sleeping any later skips to morning.
  // The time really passes, so the wolves keep working while you sleep.
  function sleep() {
    const nap = sky() === "light",
      day = S.day,
      meat = S.meat;
    fading = lying = true;
    sitting = false;
    keys = {};
    hold = null;
    emit();
    later(() => {
      fading = false;
      while (!talking && S.day === day && !(nap && S.t >= CFG.nightfall)) step(0.05);
      lying = false;
      floats = [];
      if (nap && !talking) {
        const got = S.meat - meat;
        toasts = [];
        told = "dark";
        toast("You slept until dark." + (got > 0 ? ` The pack brought home ${got} meat.` : ""));
        save();
      }
      emit();
    }, 750);
  }
  // Tell the player when the light changes
  function watchSky() {
    const now = sky();
    if (now === told) return;
    if (told && now === "dusk") toast("It's getting dark.");
    if (told && now === "dark") toast("It's dark. You can sleep in the pile until morning.");
    told = now;
  }
  // Morning comes whether or not you slept. The pile only comforts you if you were in it.
  function dawn(slept) {
    let miss = 0;
    const c = CFG.comfort;
    S.beings.forEach((b, i) => {
      // The boy goes for cooked meat once he's tasted it. Wolves go for raw.
      const fussy = b.id === "boy" && S.village;
      const ate = (fussy ? ["cooked", "meat"] : ["meat", "cooked"]).find((k) => S[k] >= 1);
      if (ate) S[ate]--;
      else miss++;
      b.hungry = !ate;
      if (!b.need) return;
      const food = !ate ? 0 : !fussy ? c.meat : ate === "cooked" ? c.cooked : 0;
      // Too scared of the fire to sleep in the pile
      const outside = i ? safe(b, slot(i)).x !== slot(i).x : !slept;
      const warm = i || slept ? nearFire() : sitting;
      const other =
        (outside ? 0 : c.pile) +
        (S.howled ? c.howl : 0) +
        (b.worked ? c.hunt : 0) +
        (trusts(b) && warm ? c.fire : 0);
      b.have = Math.min(b.need, food + other);
    });
    const out = wolves().filter((w, i) => safe(w, slot(i + 1)).x !== slot(i + 1).x).length;
    if (S.fire?.n) S.fire.left = 0;
    // The village eats from its own stockpile
    let hungry = 0;
    if (S.helping)
      for (const p of S.people) {
        p.hungry = S.town < 1;
        if (p.hungry) hungry++;
        else S.town--;
      }
    if (slept) Object.assign(hunter(), HUNTER, { with: false, mv: false, f: -1 });
    S.day++;
    S.t = 0;
    S.howled = false;
    S.beings.forEach((b) => {
      b.worked = false;
    });
    // Everything grows back
    sticks = [];
    if (S.fireKnown) fillSticks();
    while (trails.length < CFG.trails && addTrail());
    told = "light";
    toast(
      miss
        ? "Not enough meat. " + miss + " went to sleep hungry."
        : out
          ? "Everyone ate."
          : slept
            ? "Everyone ate and slept in the pile."
            : "It's light again. Everyone ate, but you never slept.",
    );
    if (out)
      toast(out === 1 ? "One wolf slept away from the fire." : out + " wolves slept away from the fire.");
    // They all watched you sleep in the firelight, and nothing bad happened
    if (slept && nearFire())
      for (const w of wolves()) {
        if (trusts(w)) continue;
        w.trust.fire = Math.min(100, w.trust.fire + CFG.trustNight * (BOLD[w.id] || 1));
        if (!trusts(w)) continue;
        S.firstTrust = true;
        toast(w.name + " trusts fire now.");
      }
    if (slept) {
      for (const b of S.beings) b.tr = null;
      prey = [];
      home();
    }
    if (hungry) toast("The town stockpile is empty. The village went to bed hungry.");
    let first = false;
    if (slept && total() >= S.nextAt && S.beings.length < CFG.maxPack && S.came < NEW.length) {
      const n = NEW[S.came++],
        b = being("new" + S.came, n[0], n[1], n[2], "rest");
      S.beings.push(b);
      home();
      S.nextAt += CFG.nextArrival;
      toast(n[0] + " joined the pack.");
      if (!S.arrived) first = S.arrived = true;
    }
    save();
    if (first)
      talk(
        "Somebody new",
        'A wolf you\'ve never seen is lying at the edge of the clearing.\n\n"You all looked comfortable," says the grey wolf. "Is there room?"\n\nYou start to wonder who else is out there. There\'s smoke across the river.',
        [["Make room in the pile", null]],
      );
    emit();
  }

  // ---------- Every frame ----------
  function step(dt) {
    clock += dt;
    if (talking || menu || fading) return;
    const me = boy();
    pounce -= dt;
    howlT -= dt;
    gateT -= dt;
    let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0),
      vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (hold) {
      const dx = hold.x + cam.x - me.x,
        dy = hold.y + cam.y - me.y;
      if (Math.hypot(dx, dy) > 7) {
        vx = dx;
        vy = dy;
      }
    }
    me.mv = !!(vx || vy);
    if (me.mv) {
      lying = sitting = false;
      const d = Math.hypot(vx, vy),
        s = CFG.speed.boy * (me.hungry ? 0.8 : 1) * dt,
        nx = me.x + (vx / d) * s,
        ny = me.y + (vy / d) * s;
      if (!wet(nx, me.y)) me.x = nx;
      if (!wet(me.x, ny)) me.y = ny;
      if (Math.abs(vx) > 0.01) me.f = Math.sign(vx);
      faceY = Math.abs(vx) >= Math.abs(vy) * 0.9 ? "s" : vy < 0 ? "u" : "d";
      const bx = me.x,
        by0 = me.y;
      push(me, fires());
      if (me.x !== bx || me.y !== by0) {
        // Slide around tree trunks instead of stopping dead
        const side = vx * (me.y - by0) - vy * (me.x - bx) >= 0 ? 1 : -1;
        const sx = me.x - (vy / d) * s * 0.7 * side,
          sy = me.y + (vx / d) * s * 0.7 * side;
        if (!wet(sx, sy)) {
          me.x = sx;
          me.y = sy;
        }
      }
      for (const h of homes)
        if (Math.abs(me.x - h.x) < 31 && me.y > h.y - 24 && me.y < h.y + 4) {
          if (me.y > h.y - 10) me.y = h.y + 4;
          else me.y = h.y - 24;
        }
      if (!S.arrived && me.x > riverX(me.y) - 9) {
        me.x = riverX(me.y) - 9;
        if (gateT < 0) {
          gateT = 6;
          toast("There's nothing over there you need.");
        }
      }
    }
    if (S.stage === "play") {
      S.t += dt;
      // Keep the forest stocked with fresh trails
      if (trails.length < CFG.trails && (regrow -= dt) <= 0) {
        regrow = CFG.trailRegrow;
        addTrail();
      }
      if (S.t >= CFG.dayLength) return dawn(lying);
      watchSky();
    }
    // The villager cooking, then handing it back when you're close enough
    const spot = S.pot ? { x: FIRE.x + 17, y: FIRE.y + 3 } : { x: FIRE.x + 26, y: FIRE.y - 10 };
    cook.x += (spot.x - cook.x) * Math.min(1, dt * 5);
    cook.y += (spot.y - cook.y) * Math.min(1, dt * 5);
    if (S.pot && (S.pot.left -= dt) <= 0 && dist(me, cook) < 62) return takeBack();
    // Your fire
    const fire = S.fire;
    if (fire && fire.n && (fire.left -= dt) <= 0) {
      fire.ready += fire.n;
      fire.n = 0;
      toast("The meat on your fire is cooked.");
    }
    if (!trusts(me) && isNight() && (sitting || (S.arrived && dist(me, FIRE) < 95))) return learnFire();
    wolves().forEach((b, i) => brain(b, i + 1, dt));
    for (const a of wolves())
      for (const b of S.beings)
        if (a !== b && !a.lie) {
          const d = dist(a, b);
          if (d < 11 && d > 0) {
            a.x += ((a.x - b.x) / d) * 0.5;
            a.y += ((a.y - b.y) / d) * 0.5;
          }
        }
    // Wolves back away from a fire they don't trust
    if (fire)
      for (const w of wolves()) {
        const d = dist(w, fire),
          far = keepOff(w);
        if (w.visit || d >= far || d === 0) continue;
        const go = Math.min(far - d, 130 * dt);
        w.x += ((w.x - fire.x) / d) * go;
        w.y += ((w.y - fire.y) / d) * go;
        w.x = Math.min(w.x, riverX(w.y) - 10);
        w.mv = true;
        w.lie = false;
      }
    hunterBrain(dt);
    [...prey].forEach((p) => runPrey(p, dt));
    // Trust in fire: a little from being near it with you, a lot from running up to you while you rest
    if (fire && dist(me, fire) < 75) {
      const watching = wolves().filter(
        (w) => w.job === "follow" && !trusts(w) && dist(w, fire) < CFG.trustFar + 60,
      );
      for (const w of watching) gainTrust(w, CFG.trustNear * dt);
      if (sitting && watching.length && !watching.some((w) => w.visit) && (visitT -= dt) <= 0) {
        const pick = watching[(Math.random() * watching.length) | 0];
        pick.visit = { phase: "in", side: pick.x < me.x ? -1 : 1 };
        visitT = rnd(...CFG.visitEvery) / (BOLD[pick.id] || 1);
      }
      if (talking) return;
    }
    if (resting())
      for (const w of wolves())
        if (w.job === "follow" && !w.need && dist(w, me) < 140) {
          w.lesson += dt / CFG.comfortLesson;
          if (w.lesson >= 1) {
            w.need = CFG.wolfNeed;
            w.have = 0;
            toast(w.name + " learned comfort, and now wants some.");
          }
        }
    const p = by("pup");
    if (S.stage === "play" && !S.pup && p.track >= 1 && p.kill >= 1) {
      S.pup = true;
      S.meat++;
      talk(
        "The pup's first catch",
        "The pup is dragging a rabbit home and tripping over it the whole way.\n\nHe drops it at your feet. Not the middle wolf's. Yours.",
        [["Tell him he did well", null]],
      );
    }
    const h = hunter();
    if (S.helping && !S.taught && h.track >= 1 && h.kill >= 1) {
      S.taught = true;
      talk(
        "The hunter",
        "He carries this one himself. He doesn't look back to check if you're watching.",
        [["Watch him anyway", save]],
        { line: ["thanks"] },
      );
    }
    if (S.village && !S.done && dist(me, DEN) < 48) homeTalk();
  }
  function goal() {
    const p = by("pup"),
      l = S.stage;
    if (l === "wake") return ["", ""];
    if (l === "lead")
      return ["Follow the old wolf", "He'll wait by the tracks. Look at each set to find the next."];
    if (l === "hunt") return ["Help catch the deer", "Stay close to it and pounce."];
    if (l === "ask") return ["Talk to the old wolf", "He never came near the deer."];
    if (!S.pup)
      return [
        "Teach the pup",
        `He learns what you do while he follows you. Tracking ${Math.min(1, p.track).toFixed(1)} of 1, hunting ${Math.min(1, p.kill).toFixed(1)} of 1.`,
      ];
    if (!S.arrived) {
      return [
        "Make the forest comfortable",
        `Sleep in the pile with a wolf following you to teach comfort. At ${S.nextAt}, somebody new comes.`,
      ];
    }
    const me = boy(),
      need = CFG.fireNeeds,
      ask = `${S.given} of ${CFG.teachFireAfter} so far. He cooks whatever you give him.`;
    if (!S.village)
      return [
        "Smoke across the river",
        "Follow the path east and cross the bridge. Bring at least one meat.",
      ];
    if (!S.done) return ["Head home when you're ready", "Or bring him more meat to cook. " + ask];
    if (!S.fireKnown) return ["Bring the cook meat", ask];
    if (!S.fire)
      return Object.entries(need).every(([k, n]) => S[k] >= n)
        ? [
            "Build your fire",
            "Find a clear spot in the grass. Close to the pile means warm nights, but the wolves will hate it at first.",
          ]
        : [
            "Gather for a fire",
            `Branches ${S.branch} of ${need.branch}, under the trees. Flint ${S.flint} of ${need.flint} and stones ${S.stone} of ${need.stone}, from the stone deposits.`,
          ];
    if (!trusts(me)) return ["Rest by your fire at night", "You can cook on it any time."];
    if (!wolves().some(trusts)) {
      const w = wolves()
        .filter((w) => w.job === "follow")
        .sort((a, b) => b.trust.fire - a.trust.fire)[0];
      return [
        "Help a wolf trust fire",
        !w
          ? "They keep their distance from it. Have one follow you, then rest by the fire."
          : sitting
            ? `Stay there. ${w.name} will keep running up to check on you. Trust ${Math.floor(w.trust.fire)} of 100.`
            : `Rest by the fire while ${low(w.name)} is following you. Trust ${Math.floor(w.trust.fire)} of 100.`,
      ];
    }
    if (me.have < me.need && !nearFire())
      return [
        "Your fire is too far away",
        "It can't keep you warm in the pile. Put it out and build one closer.",
      ];
    if (me.have < me.need)
      return [
        "Fill your comfort",
        "In one day: hunt, howl, have cooked meat to eat, and sleep in the pile by your fire.",
      ];
    return [
      "20 out of 20",
      S.taught ? "That's everything built so far." : "But somebody in the village still wants something.",
    ];
  }
  // The hunter's story runs beside the main one
  function sideGoal() {
    if (!S.done || S.taught) return null;
    const h = hunter(),
      so = `Tracking ${Math.min(1, h.track).toFixed(1)} of 1, hunting ${Math.min(1, h.kill).toFixed(1)} of 1.`;
    if (!S.helping) return ["The angry one in the village", "Work out what he's saying, one phrase a day."];
    if (wolfFollowing())
      return ["Teach the hunter", "He won't come while a wolf is following you. Give it another job first."];
    return [
      "Teach the hunter",
      h.with ? so : "Go and get him from the village, then track and hunt together. " + so,
    ];
  }

  // Everything the React side needs to draw. It only hears about it when something changed.
  let lastUi = "";
  function emit() {
    const me = boy(),
      o = option(),
      full = S.came >= NEW.length || S.beings.length >= CFG.maxPack;
    const ui = {
      day: S.day,
      sky: S.stage !== "play" ? "light" : S.t >= CFG.firstLight ? "dawn" : sky(),
      items: [
        ["meat", "Raw meat", S.meat],
        ...(S.village ? [["cooked", "Cooked meat", S.cooked]] : []),
        ...(S.fireKnown && !S.fire
          ? [
              ["branch", "Branches", S.branch],
              ["flint", "Flint", S.flint],
              ["stone", "Stones", S.stone],
            ]
          : []),
      ],
      comfort: me.need ? { have: me.have, need: me.need } : null,
      forest: me.need ? { have: total(), next: full ? null : S.nextAt } : null,
      lang: S.phrases.length ? S.lang : null,
      goals: talking ? [] : [goal(), S.stage === "play" && sideGoal()].filter((x) => x && x[0]),
      talk: talking
        ? {
            title: talking.h,
            text: talking.p,
            choices: talking.c.map((c) => c[0]),
            line: (talking.line || []).map((id) => read(id, S)),
            canAsk: canAsk(),
            asked: !!talking.who && S.village && !canAsk(),
            learned: talking.learned || null,
          }
        : null,
      toasts: toasts.map((t) => ({ id: t.id, text: t.m })),
      action: o ? o.l : null,
      canHowl: howlOk(),
      canMenu: menu ? null : canMenu(),
      fading,
      menu: menu && {
        title: menu === "wolves" ? "Your wolves" : "The village",
        note: menu === "wolves" ? "" : `${S.town} meat in the stockpile. Everyone eats one a day.`,
        rows: (menu === "wolves" ? wolves() : S.people).map((b) => ({
          id: b.id,
          name: b.name,
          job: b.job,
          jobs: menu === "wolves" ? JOBS : b.id === "hunter" ? TOWN_JOBS : [],
          track: b.track,
          kill: b.kill,
          about: b.human
            ? b.id === "cook"
              ? "Cooks by the fire"
              : "Scared of wolves"
            : b.need
              ? `Comfort ${b.have}/${b.need}, stays near home`
              : "Roams far",
          trust: S.fire && !b.human ? Math.floor(b.trust.fire) : null,
          hungry: b.hungry,
        })),
      },
    };
    const k = JSON.stringify(ui);
    if (k !== lastUi) {
      lastUi = k;
      onUi(ui);
    }
  }

  const cv = canvas,
    g = cv.getContext("2d");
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
    g.imageSmoothingEnabled = false;
  }
  const spr = (im, x, y, f = 1) => {
    x = Math.round(x - cam.x);
    y = Math.round(y - cam.y);
    g.fillStyle = "#0c201a55";
    g.fillRect(x - ((im.width * 0.36) | 0), y - 1, (im.width * 0.72) | 0, 3);
    g.save();
    g.translate(x, y);
    g.scale(f < 0 ? -1 : 1, 1);
    g.drawImage(im, -(im.width >> 1), -im.height + 2);
    g.restore();
  };
  // A fire, with whatever is cooking or waiting on it
  function drawFire(wx, wy, done, cooking, ready = 0) {
    const x = (wx - cam.x) | 0,
      y = (wy - cam.y) | 0,
      f = ((clock * 7) | 0) % 3,
      box = (col, a, b, w, h) => {
        g.fillStyle = col;
        g.fillRect((x + a) | 0, (y + b) | 0, w, h);
      };
    for (const [a, b] of [
      [-9, 0],
      [-6, 3],
      [0, 4],
      [6, 3],
      [8, 0],
      [-6, -3],
      [6, -3],
    ])
      box("#6f6a66", a - 2, b - 1, 4, 3);
    box("#5d3d2a", -6, -1, 12, 3);
    box("#e2512f", -5, -9 - f, 10, 9 + f);
    box("#ff9d3c", -3, -12 + f, 7, 11 - f);
    box("#ffe48a", -1, -6 - f, 3, 5 + f);
    for (let i = 0; i < 4; i++) {
      const q = (clock * 12 + i * 13) % 52;
      box("#d9d4cc66", Math.sin(q / 7 + i) * 4, -16 - q, 3, 3);
    }
    if (!cooking && !ready) return;
    box("#3f2a1c", -11, -15, 2, 16);
    box("#3f2a1c", 10, -15, 2, 16);
    box("#3f2a1c", -11, -14, 23, 2);
    g.drawImage(cooking && done < 0.6 ? MEAT : COOKED, x - 5, y - 17);
    if (cooking) {
      box("#0a1613", -11, -24, 23, 4);
      box("#ffcf8a", -10, -23, 21 * Math.max(0, Math.min(1, done)), 2);
    }
  }
  function draw() {
    const me = boy(),
      vw = cv.width,
      vh = cv.height;
    cam.x = Math.round(Math.max(0, Math.min(WW - vw, me.x - vw / 2)));
    cam.y = Math.round(Math.max(0, Math.min(HH - vh, me.y - 8 - vh / 2)));
    if (vw > WW) cam.x = (WW - vw) >> 1;
    if (vh > HH) cam.y = (HH - vh) >> 1;
    g.fillStyle = "#1c4a3c";
    g.fillRect(0, 0, vw, vh);
    g.drawImage(ground, -cam.x, -cam.y);
    g.fillStyle = "#7fc0e6";
    for (let i = 0; i < 60; i++) {
      const y = ((i * 37 + clock * 9) % HH) | 0;
      if (Math.abs(y - BR) < 12) continue;
      g.fillRect((riverX(y) + 8 + ((i * 23) % (RW - 22)) - cam.x) | 0, y - cam.y, 6 + (i % 5), 1);
    }
    for (const t of trails)
      t.marks.forEach((m, i) => {
        if (i > t.i || dist(m, me) > 105 + me.track * 25) return;
        const x = (m.x - cam.x) | 0,
          y = (m.y - cam.y) | 0,
          n = t.marks[i + 1] || m,
          now = i === t.i;
        g.fillStyle = now ? "#3b2a18" : "#3b2a1866";
        const a = Math.atan2(n.y - m.y, n.x - m.x);
        for (let k = -2; k < 3; k++) {
          const px = x + Math.cos(a) * k * 5 + (k % 2 ? 2 : -2) * Math.sin(a),
            py = y + Math.sin(a) * k * 4 - (k % 2 ? 2 : -2) * Math.cos(a);
          g.fillRect(px | 0, py | 0, 2, t.k === "deer" ? 3 : 2);
        }
        if (now && ((clock * 2) | 0) % 2) {
          g.fillStyle = "#ffe27a";
          g.fillRect(x - 1, y - 13, 2, 5);
          g.fillRect(x - 1, y - 7, 2, 2);
        }
      });
    const L = [];
    const on = (x, y) => x > cam.x - 40 && x < cam.x + vw + 40 && y > cam.y - 30 && y < cam.y + vh + 60;
    for (const t of trees)
      if (on(t.x, t.y))
        L.push([
          t.y + 3,
          () => {
            g.globalAlpha = me.y < t.y && me.y > t.y - 36 && Math.abs(me.x - t.x) < 13 ? 0.55 : 1;
            spr(PINES[t.k], t.x, t.y + 3);
            g.globalAlpha = 1;
          },
        ]);
    for (const h of homes) L.push([h.y, () => spr(HOUSES[h.i], h.x, h.y)]);
    const drawVillageFire = () =>
      drawFire(
        FIRE.x,
        FIRE.y,
        S.pot ? 1 - S.pot.left / (CFG.villagerCook + (S.pot.n - 1) * 0.5) : 0,
        !!S.pot,
      );
    const drawOwnFire = () =>
      S.fire && drawFire(S.fire.x, S.fire.y, 1 - S.fire.left / CFG.cookTime, S.fire.n > 0, S.fire.ready);
    L.push([FIRE.y, drawVillageFire]);
    if (S.fire) L.push([S.fire.y, drawOwnFire]);
    rocks.forEach(
      (k, i) =>
        on(k.x, k.y) && L.push([k.y + 3, () => spr(ROCK[S.mined[i] === S.day ? 1 : 0], k.x, k.y + 4)]),
    );
    if (S.fireKnown)
      for (const q of sticks) if (on(q.x, q.y)) L.push([q.y - 6, () => spr(BRANCH, q.x, q.y, q.f)]);
    L.push([
      cook.y,
      () =>
        spr(
          FOLK[0].s[Math.abs(cook.x - FIRE.x - (S.pot ? 17 : 26)) > 1 ? ((clock * 8) | 0) % 2 : 0],
          cook.x,
          cook.y,
          -1,
        ),
    ]);
    const h = hunter();
    L.push([h.y, () => spr(FOLK[1].s[h.mv ? ((clock * 8) | 0) % 2 : 0], h.x, h.y, h.f)]);
    L.push([
      STORE.y,
      () => {
        spr(SHED, STORE.x, STORE.y);
        for (let i = 0; i < Math.min(6, S.helping ? S.town : 0); i++)
          g.drawImage(
            MEAT,
            (STORE.x - cam.x - 15 + (i % 3) * 5) | 0,
            (STORE.y - cam.y - 20 - ((i / 3) | 0) * 4) | 0,
          );
      },
    ]);
    for (const p of prey)
      L.push([
        p.y,
        () => {
          spr(PREY[p.k][p.mv ? ((clock * 9) | 0) % 2 : 0], p.x, p.y, p.f);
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
        },
      ]);
    for (const b of S.beings) {
      if (b.id === "boy")
        L.push([
          b.y,
          () => {
            const n = b.mv ? 1 + (((clock * 8) | 0) % 2) : 0;
            if (lying) {
              const im = BOY.s[0];
              g.save();
              g.translate((b.x - cam.x) | 0, (b.y - cam.y) | 0);
              g.rotate(-Math.PI / 2);
              g.drawImage(im, -7, -9);
              g.restore();
            } else if (sitting) spr(SIT, b.x, b.y, b.f);
            else
              spr(
                BOY[faceY][faceY === "s" ? (b.mv ? ((clock * 8) | 0) % 2 : 0) : n],
                b.x,
                b.y,
                faceY === "s" ? b.f : 1,
              );
          },
        ]);
      else
        L.push([
          b.y,
          () => {
            const a = ART[b.id];
            spr(
              howlT > 0 ? a.howl : b.lie ? a.lie : b.mv && ((clock * 8) | 0) % 2 ? a.b : a.a,
              b.x,
              b.y,
              b.f,
            );
            const x = (b.x - cam.x) | 0,
              y = (b.y - cam.y - a.a.height - 4) | 0;
            if (S.stage === "ask" && b.id === "old") {
              g.fillStyle = "#0a1613";
              g.fillRect(x - 3, y - 8, 6, 11);
              g.fillStyle = "#ffe27a";
              g.fillRect(x - 1, y - 7, 2, 5);
              g.fillRect(x - 1, y, 2, 2);
            }
            if (b.sn > 0 && !b.mv && b.job === "track") {
              g.fillStyle = "#0a1613";
              g.fillRect(x - 9, y, 18, 3);
              g.fillStyle = "#8fd07a";
              g.fillRect(x - 8, y + 1, ((16 * b.sn) / CFG.sniff) | 0, 1);
            }
          },
        ]);
    }
    L.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]());
    // Sunset, then dark, then first light
    const part = (from, to) => Math.max(0, Math.min(1, (S.t - from) / (to - from))),
      up = part(CFG.firstLight, CFG.dayLength),
      d = part(CFG.evening - 6, CFG.evening + 4) * (1 - up),
      n = part(CFG.evening, CFG.nightfall) * (1 - up);
    if (d) {
      g.fillStyle = `rgba(255,120,60,${0.2 * d * (1 - n)})`;
      g.fillRect(0, 0, vw, vh);
    }
    if (n) {
      g.fillStyle = `rgba(10,16,62,${0.62 * n})`;
      g.fillRect(0, 0, vw, vh);
    }
    // Firelight: brighten the ground around each fire, then draw the fire again so the night doesn't dull it
    if (n) {
      g.globalCompositeOperation = "lighter";
      for (const f of [FIRE, ...fires()])
        for (const rad of [70, 52, 34, 18]) {
          g.fillStyle = `rgba(255,150,60,${0.09 * n})`;
          g.beginPath();
          g.arc(f.x - cam.x, f.y - 5 - cam.y, rad + Math.sin(clock * 9 + rad) * 1.5, 0, 6.3);
          g.fill();
        }
      g.globalCompositeOperation = "source-over";
      drawVillageFire();
      drawOwnFire();
    }
    g.font = "8px 'Pixelify Sans',monospace";
    g.textAlign = "center";
    for (const f of floats) {
      g.globalAlpha = Math.min(1, f.a);
      g.fillStyle = "#0a1613";
      g.fillText(f.t, (f.x - cam.x + 1) | 0, (f.y - cam.y + 1) | 0);
      g.fillStyle = f.c;
      g.fillText(f.t, (f.x - cam.x) | 0, (f.y - cam.y) | 0);
    }
    g.globalAlpha = 1;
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
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  function onKeyDown(e) {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (menu) {
      if (k === "f" || k === "escape") {
        e.preventDefault();
        closeMenu();
      }
      return;
    }
    if (talking) {
      if (k === "e" && !e.repeat && talking.c.length === 1) choose(0);
      return;
    }
    if (KM[e.key]) {
      keys[KM[e.key]] = 1;
      hold = null;
      e.preventDefault();
    } else if (k === "e" || k === " " || k === "enter") {
      e.preventDefault();
      if (!e.repeat) act();
    } else if (k === "f" && !e.repeat) openMenu();
    else if (k === "h") howl();
  }
  const onKeyUp = (e) => {
      if (KM[e.key]) keys[KM[e.key]] = 0;
    },
    onBlur = () => {
      keys = {};
      hold = null;
    };
  const pt = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
  };
  const onDown = (e) => {
      if (!talking && !menu) {
        hold = pt(e);
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          /* fine without it */
        }
      }
    },
    onMove = (e) => {
      if (hold) hold = pt(e);
    },
    onUp = () => (hold = null);
  const snap = () => JSON.parse(JSON.stringify(S, (k, v) => (k === "tr" ? undefined : v)));
  function save() {
    if (S.open)
      try {
        localStorage.setItem(KEY, JSON.stringify(snap()));
      } catch {
        /* storage is off, so just play without saving */
      }
  }
  function restart() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* storage is off, so just play without saving */
    }
    S = fresh();
    trails = [];
    prey = [];
    floats = [];
    toasts = [];
    sticks = [];
    lying = sitting = false;
    told = null;
    menu = null;
    wake();
  }

  /* ---------- Start and stop ---------- */
  let saved = null;
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.v === 1 && j.open) saved = j;
  } catch {
    /* no save */
  }
  size();
  const ro = new ResizeObserver(size);
  ro.observe(cv.parentElement);
  const listen = [
    [window, "keydown", onKeyDown],
    [window, "keyup", onKeyUp],
    [window, "blur", onBlur],
    [window, "pagehide", save],
    [cv, "pointerdown", onDown],
    [cv, "pointermove", onMove],
    [cv, "pointerup", onUp],
    [cv, "pointercancel", onUp],
  ];
  listen.forEach(([t, n, f]) => t.addEventListener(n, f));
  if (saved) {
    S = { ...fresh(), ...saved };
    // Trust used to be a yes or no
    for (const b of [...S.beings, ...S.people]) b.trust ??= { fire: b.warm ? 100 : 0 };
    S.firstTrust ||= wolves().some(trusts); // older saves are missing the newer things
    if (S.fireKnown) fillSticks();
    for (let i = 0; i < CFG.trails; i++) addTrail();
    talk("Day " + S.day, "You're back with the pack.", [
      ["Keep going", null],
      ["Start over", restart],
    ]);
  } else wake();
  let t0 = performance.now(),
    since = 0,
    frame = 0;
  const loop = (t) => {
    const dt = Math.max(0, Math.min(0.05, (t - t0) / 1000));
    t0 = t;
    if (!debug.stop) {
      step(dt);
      floats = floats.filter((f) => ((f.a -= dt), (f.y -= dt * 12), f.a > 0));
      toasts = toasts.filter((t) => t.until > clock);
      draw();
      if ((since += dt) > 0.12) {
        since = 0;
        emit();
      }
    }
    frame = requestAnimationFrame(loop);
  };
  const debug = {
    stop: false,
    get S() {
      return S;
    },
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
    cook,
    STORE,
    HUNTER,
    keepOff,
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
  };
  frame = requestAnimationFrame(loop);
  return {
    act,
    howl,
    choose,
    askAbout,
    openMenu,
    closeMenu,
    setJob,
    debug,
    destroy() {
      save();
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      ro.disconnect();
      listen.forEach(([t, n, f]) => t.removeEventListener(n, f));
    },
  };
}