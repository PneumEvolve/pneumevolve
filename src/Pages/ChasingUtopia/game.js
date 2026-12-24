// Chasing Utopia: the rules, the world and the drawing.
// This file knows nothing about React. createGame(canvas, onUi) runs the game on a canvas
// and calls onUi(ui) with a plain object whenever the menus need to change.
import {
  ART,
  AXE,
  BONE,
  FIELD,
  HEN,
  SPROUT,
  plots,
  HUT,
  LAMP,
  STALL,
  STUMP,
  TENT,
  dress,
  sprites,
  tents,
  BOY,
  BR,
  BRANCH,
  BERRIES,
  BUSH,
  COOKED,
  DEN,
  FIRE,
  FLINT,
  HH,
  HOUSES,
  MEAT,
  PINES,
  PREY,
  ROCK,
  MAN,
  OLDMAN,
  RW,
  SHED,
  SIT,
  STONE,
  STORE,
  WW,
  bushes,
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
    // level: the tracking skill where it starts to show up. One level higher, you can tell its tracks apart
    rabbit: { hp: 8, time: 12, meat: 1, level: 0 },
    deer: { hp: 30, time: 16, meat: 3, level: 1 },
  },
  deerChance: [0.05, 0.15, 0.65], // up to tracking 1, added for each level after that, and the most it gets
  reach: 32, // how close hunters must be
  pounceWait: 0.7, // seconds between pounces

  // Tracking
  marks: 3, // sets of prints in each trail
  trails: 4, // trails in the forest at once
  trailRegrow: 12, // seconds before a used trail is replaced
  sniff: 13, // seconds a wolf spends on each set of prints, divided by its tracking skill
  roam: 360, // how far a wolf goes from home to follow tracks

  // Comfort is counted every morning, one wolf at a time. The forest's comfort is everyone's added up.
  wolfComfort: { meal: 3, pile: 3, howl: 2, hunt: 2, fire: 3, pet: 1, treat: 3, collar: 2 },
  arrivals: [42, 56, 72], // forest comfort that brings each new wolf
  maxPack: 7, // including the boy
  // The boy's comfort has two halves, worth 10 each. The wolf half counts toward the forest.
  wolfHalf: { meal: 3, pile: 3, howl: 2, hunt: 2 },
  humanHalf: { cooked: 4, fire: 6 },
  berryMeal: 3, // berries that count as a meal

  // Energy. Everything the boy does costs a little.
  energy: 50,
  cost: { track: 1, pounce: 1, pick: 1, stones: 2, build: 1 }, // build is per second
  eat: { berries: 6, meat: 15, cooked: 30 },
  nap: 25, // energy from sleeping until dark
  worn: [0.75, 0.15, 0.4], // speed with no energy, how much worse each day without food makes it, and the slowest it gets

  // Scavenging
  perBush: 3, // berries
  perRock: { stone: 2, flint: 1 },
  pay: 3, // extra meat a day for a job that isn't your own
  nightNose: 2, // tracking or hunting a wolf needs to do it in the dark
  nightEyes: 4, // tracking needed to see tracks in the dark, and hunting needed to see animals
  flintLevel: 2, // scavenging needed to spot flint
  gather: 4, // seconds to pick something up, divided by scavenging
  placeRange: 72, // how far from the boy he can place something

  // Cooking and fire
  teachFireAfter: 5, // meat you cook on the town fire before the cook shows you how to make one
  townCook: 6, // seconds the cook spends on each raw meat in the town stockpile
  fireRange: [62, 260], // how far from the pile a fire can be built
  nearPile: 135, // a fire this close lights up the pile: it keeps you warm, and the wolves see it all night
  cookTime: 8, // seconds for a batch on your own fire
  branches: 20, // branches lying under the trees each morning

  // Teaching is a skill too. It starts at 1, and goes up whenever somebody learns something from the boy.
  teachBonus: 0.25, // how much faster everyone learns with each level of it
  teachGain: 0.03, // each time someone learns by watching
  teachFire: 0.25, // each wolf who learns that fire is safe
  fireLesson: 8, // seconds to teach an ordinary wolf about fire, with teaching at 1
  townFar: 62, // how close a wolf who's scared of fire will go to the town fire
  yellFrom: 62, // how close somebody has to be to scare a wolf off
  seenTrust: 3, // trust each person gains, once a day, from a good look at a wolf with a collar
  fireFar: 125, // how far a wolf stays from its first fire

  // Trust, from 0 to 100. Wolves trust people one at a time. People fear every wolf the same.
  manFar: 150, // how far a wolf stays from a hunter it doesn't know
  together: 50, // a wolf and a person both need this much before they'll follow you together
  safeDay: 2, // what both sides gain from a day when somebody was in the forest and nothing went wrong

  // How wild everyone is, from 0 (tame) to 100 (wild). Wolves and the boy start at 100, people near 0.
  wild: {
    boy: { pile: 5, howl: 3, hunt: 2, inside: -4, phrase: -2, chat: -1 }, // a chat counts once a day for each person
    wolf: { hunt: 2, howl: 1, treat: -8, collar: -6 },
    person: { forest: 2, village: -1, howl: 2 },
  },
  copperPerWild: 5, // every 5 copper that goes through the boy's hands costs him 1
  fading: 50, // the wolves start to sound far away
  deaf: 30, // below this they don't understand him anymore

  // Growing the village
  storeGoal: 50, // meat in the storehouse, raw or cooked, to get the word out
  storeNight: 25, // how much of it has to be left after dinner for people to sleep better
  peopleMax: 10,
  villageComfort: { meal: 4, home: 4, store: 2, howl: 2, carrot: 2 }, // each night, for each person
  villageNeed: 10, // somebody new comes when the village has this much for every person in it
  chop: 2.5, // seconds to chop down a tree
  // The farm. The farmer moves in once somebody in the village trusts wolves this much.
  farmTrust: 20,
  hens: 4, // how many she brings. One more hatches every day
  hensMax: 12,
  tend: 1.1, // seconds for the farmer to pick or plant one plot
  deer: 3, // how many come for the carrots every night
  deerEat: 2, // plots each one eats before it's full
  guardTrust: 3, // trust everyone in the village gains when a wolf keeps the carrots safe
  bushDays: 2, // days for a raspberry bush to grow
  bushMax: 6,
  // The trader. He only has so much copper a day, and he falls asleep unless somebody pays him.
  purse: 60,
  wake: 2,
  sell: { meat: 1, cooked: 3, berries: 1, branch: 1, stone: 1, flint: 3, board: 2 },
  buy: { treat: 6, collar: 40, lantern: 60 },

  // Language and the village
  phraseWorth: 5, // how much each learned phrase adds to the language meter (out of 100)
  townStart: 15, // cooked meat in the town stockpile at the start. Everyone there eats one a day
  // What somebody learns each time they watch you. Wolves: a fixed amount. People: this much of the gap between you.
  watch: {
    track: { wolf: 0.24, person: 0.06 }, // each set of prints
    kill: { wolf: 0.3, person: 0.22 }, // each catch
    scav: { wolf: 0.2, person: 0.12 }, // each thing you pick up
    cook: { wolf: 0.3, person: 0.25 }, // each meat you put on a fire
  },
  manPile: [105, 170], // how far the hunter stays from the pile: with you, and alone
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
    about:
      "A square of branches and stones. Wolves who can scavenge fill it, and you can use everything in it.",
    needs: { branch: 6, stone: 4 },
    work: 6,
  },
};
// where: "pile" is near the wolves, "village" is across the river, "any" is either side.
// town: what the village has scavenged counts too. big: how much more room it needs than a fire.
Object.assign(RECIPES, {
  boards: { name: "Boards", about: "One log makes four boards.", needs: { log: 1 }, gives: { board: 4 } },
  hut: {
    name: "Hut",
    about:
      "In the village, somebody moves in. In the forest, it's yours to sleep in. Branches and stones from the village count too.",
    needs: { board: 12, branch: 10, stone: 6 },
    work: 14,
    where: "any",
    town: true,
    big: 13,
  },
  stall: {
    name: "Shop",
    about: "A little market shop for the trader. Branches from the village count too.",
    needs: { board: 8, branch: 4 },
    work: 10,
    where: "village",
    town: true,
    big: 10,
  },
  lamp: {
    name: "Lantern",
    about: "A fire that nobody is scared of. Hang it close to the pile and every wolf gets the comfort.",
    needs: { lantern: 1 },
    work: 1,
    where: "pile",
    big: -5,
  },
});
RECIPES.stock.big = 9;
RECIPES.bush = {
  name: "Raspberry bush",
  about: `Takes ${CFG.bushDays} days to grow. After that it has berries every morning.`,
  needs: { berries: 12 },
  work: 2,
  where: "pile",
  big: -3,
};
const NAMES = { branch: "Branches", flint: "Flint", stone: "Stones" };
const WOOD = { log: "Logs", board: "Boards" };
// Where people put what they find
const FARMER_LOOK = ["#d9b04a", "#6b8f4e", "#4a6b38"];
const TOWN = { berries: "townBerries", branch: "townBranch", stone: "townStone" };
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
  townCarrot: "Carrots",
  ...WOOD,
  copper: "Copper",
  treat: "Dog treats",
  collar: "Sparkly collars",
  lantern: "Lanterns",
};

export const JOBS = {
  track: "Track",
  hunt: "Hunt",
  cook: "Cook",
  scav: "Scavenge",
  farm: "Farm",
  guard: "Guard",
  follow: "Follow",
  rest: "Rest",
};
// Wolves who join later: [name, tracking, hunting]
const NEW = [
  ["The grey wolf", 1.4, 0.8],
  ["The loud wolf", 0.6, 1.6],
  ["The quiet wolf", 1.6, 0.6],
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
];
const TRADES = [
  { track: 1.2, kill: 1.3, job: "hunt" },
  { scav: 1.5, job: "scav" },
  { cook: 1.5, job: "cook" },
];

const BUSHES = bushes.length; // the ones that grow wild. The boy's own come after them
const STICK = 46; // how far the thumb can push, in screen pixels
const KEY = "chasing-utopia-2d-v1"; // where the save lives in localStorage
const rnd = (a, b) => a + Math.random() * (b - a),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(canvas, onUi) {
  const timers = [],
    later = (f, ms) => timers.push(setTimeout(f, ms));

  // ---------- State ----------
  const BOLD = { pup: 1.5, mid: 1, old: 0.7 }; // how quickly each wolf learns to trust
  const HUNTER = { x: FIRE.x - 18, y: FIRE.y + 36 }; // where he stands in the village
  const HOMES = { cook: { x: FIRE.x + 26, y: FIRE.y - 10 }, hunter: HUNTER, man: MAN };
  const being = (id, name, track, kill, job, more) => ({
    id,
    name,
    track,
    kill,
    scav: 0,
    cook: 0,
    teach: 0, // only the boy, so far
    job,
    own: null, // people: the job they do for free. Wolves have two: tracking and hunting
    paid: 0, // the last day they got paid for any other job
    seen: 0, // people: the last day they got a good look at a wolf with a collar
    hen: 0, // wolves: the last night they got a chicken for guarding
    waited: 0, // wolves: the last day they stayed out of the forest because people were in it
    carry: null, // what they're bringing home: { branch: 1 }
    hungry: false,
    worked: false,
    fire: 0, // how used to fire it is, from 0 to 1
    knows: {}, // wolves: how much they trust each person
    trust: 0, // people: how much they trust wolves
    wild: 100,
    dog: false,
    collar: false,
    treated: false, // had a treat today
    tent: null, // people: which tent they sleep in
    petted: false,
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
    being("hunter", "The hunter", 0.2, 0.3, "rest", { human: true, own: "hunt", wild: 10, ...HUNTER, f: -1 }),
    being("man", "The old man", 0, 0, "sit", { human: true, wild: 0, ...MAN }),
  ];
  const fresh = () => ({
    v: 1,
    stage: "wake",
    t: 0,
    day: 1,
    meat: 3,
    howled: false,
    came: 0, // how many wolves have joined
    mine: { meal: 0, pile: 0, howl: 0, hunt: 0, cooked: 0, fire: 0 }, // the boy's comfort last night
    caught: false, // the pack caught something today
    energy: 25,
    eaten: {}, // what the boy ate today
    missed: 0, // days in a row he didn't eat
    berries: 0,
    picked: {}, // which day each bush was last picked
    flinted: {}, // which day each stone deposit last gave flint
    site: null, // something half built: { k, x, y, work }
    fireWarm: false, // the boy takes comfort from fire
    open: false,
    pup: false,
    arrived: false,
    village: false, // he has met somebody
    townFire: false, // the cook lets him use the fire
    tasted: false, // he has eaten cooked meat
    comfort: false, // the old man taught him what comfort is
    home: false, // he brought the idea back to the wolves
    cooked: 0,
    given: 0, // how much he has cooked on the town fire
    hearth: { n: 0, left: 0, ready: 0 }, // what the boy has on the town fire
    fireKnown: false,
    phrases: [], // phrases the boy has learned
    words: [], // words he picked up from them
    lang: 0, // the language meter
    asked: {}, // which day he last asked each villager about a phrase
    helping: false, // he agreed to help the hunter
    taught: false, // the hunter can hunt
    askedCook: false, // the cook has come along before
    town: 0, // raw meat in the town stockpile
    townCooked: CFG.townStart,
    townBerries: 0,
    townBranch: 0,
    townStone: 0,
    townCarrot: 0,
    townHowl: false, // the village howls too
    farming: false, // he knows how to grow things
    farm: null, // { plots: how grown each one is (0 to 3), hens, seen: he saw what the deer did, came: the last night they came, eaten, first }
    chased: false, // he's seen somebody chase a wolf out of the village
    collarSeen: false, // and somebody who didn't, because of the collar
    guardKnown: false, // the pack knows about guarding
    collarAsk: false, // the farmer said which wolves she'll let in
    planted: [], // raspberry bushes he planted: { x, y, day }
    bone: null, // the pup planted one of his own
    nightTold: false, // he knows why the tracks disappear at night
    chats: {}, // the last day he talked to each person
    fill: false, // the old man asked for a full storehouse
    full: false, // and got one
    axe: false, // he gave the boy his axe
    log: 0,
    board: 0,
    cut: {}, // which day each tree was chopped
    gone: [], // trees that were cleared for good
    huts: [], // { x, y, who }: nobody means it's the boy's
    traderMet: false,
    coin: false, // the boy knows what money is
    copper: 0,
    coins: 0, // copper handled since his wildness last dropped
    stall: null,
    awake: 0, // the last day the trader was paid to wake up
    purse: CFG.purse, // copper he has left today
    sold: false,
    bought: false,
    treat: 0,
    lantern: 0,
    lamps: [],
    forgot: false, // the wolves have stopped listening before
    dogs: false, // a wolf has become a dog before
    stockKnown: false, // he worked out how to make a stockpile
    store: null, // where it is
    brought: {}, // what everyone carried home today
    people: folk(),
    branch: 0,
    flint: 0,
    stone: 0,
    firstTrust: false, // a wolf has got used to fire
    history: [], // everything that happened: [day, message]
    collar: 0, // sparkly collars nobody is wearing
    news: [], // the important parts, for the morning
    wolfCook: false, // a wolf has learned to cook
    payKnown: false, // he told the wolves about jobs, and they told him what it costs
    pay: { pack: 0, town: 0 }, // meat spent on that today
    got: {}, // what came in today
    start: null, // what there was this morning
    view: { quests: true, today: window.innerWidth > 700 && "wolf" }, // which side panels are open
    mined: {}, // which day each stone deposit last gave stone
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
    stick = null, // the thumb on a touch screen: where it landed, and where it is now
    touch = window.matchMedia?.("(pointer: coarse)").matches || false,
    hover = null, // whoever the mouse is over
    whoId = null, // whose menu is open
    lying = false, // asleep in the pile
    told = null, // the last part of the day you were told about
    sitting = false, // resting by your fire
    sticks = [],
    stickId = 0,
    gather = 0, // how long he's been waiting for the pack to come and listen
    raid = [], // the deer in the field
    shoo = null, // somebody chasing a wolf out of the village: { p, w, t }
    lesson = null, // the wolves he's teaching about fire
    pounce = 0,
    faceY = "d",
    clock = 0,
    howlT = 0,
    fading = false,
    gateT = 0,
    menu = null, // "panel", "who", "craft", "shop", "log", "report" or null
    tab = "you", // which part of the panel is open
    report = null, // what the morning screen shows
    afterReport = null,
    scene = null, // something to say as soon as nothing else is open
    chop = null, // the tree being chopped: { i, t }
    inside = null, // the hut the boy is asleep in
    // something that happens once it closes
    placing = null, // what you're choosing a spot for: { k, x, y }
    working = false, // building something
    openedAt = 0, // when the last conversation opened
    heldSpace = false,
    regrow = CFG.trailRegrow,
    toasts = [],
    toastId = 0;
  const boy = () => S.beings[0],
    by = (i) => S.beings.find((b) => b.id === i),
    wolves = () => S.beings.slice(1),
    eff = (b, k) => b[k] * (b.id === "boy" ? strength() : b.hungry ? 0.5 : 1);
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
  const nearFire = () => S.fire && dist(S.fire, DEN) < CFG.nearPile;
  const nearLamp = () => S.lamps.some((l) => dist(l, DEN) < CFG.nearPile);
  const inForest = (o) => o.x < riverX(o.y);
  // Things wolves keep away from, how far, and how used to each one a wolf is (1 is completely)
  const scares = () => [
    ...(S.fire ? [{ x: S.fire.x, y: S.fire.y, far: CFG.fireFar, used: (w) => w.fire }] : []),
    ...workers()
      .filter((p) => (p.with || p.out) && inForest(p))
      .map((p) => ({
        x: p.x,
        y: p.y,
        far: CFG.manFar,
        used: (w) => (w.dog ? 1 : (w.knows[p.id] || 0) / 100),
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
  const scared = (w, i) => safe(w, slot(i)).x !== slot(i).x; // too scared to sleep in the pile
  // Wolves who aren't out working, and still think the fire will bite
  const students = () =>
    deaf() ? [] : wolves().filter((w) => !likesFire(w) && (["follow", "rest"].includes(w.job) || !task(w)));
  // A few more seconds of showing a wolf that the fire is safe
  function warmUp(w, secs) {
    w.fire = Math.min(1, w.fire + (secs * teaching() * (BOLD[w.id] || 1)) / CFG.fireLesson);
    if (w.fire < 1) return;
    grow(boy(), "teach", CFG.teachFire);
    pop(boy().x, boy().y - 28, "+teach", "#8fd07a");
    note(`${w.name} isn't scared of fire anymore.`);
    if (S.firstTrust) return;
    S.firstTrust = true;
    talk("A warm wolf", `${w.name} flops down so close to the fire that you can smell the fur.`, [
      ["Make room", save],
    ]);
  }
  const person = (id) => S.people.find((p) => p.id === id);
  const hunter = () => person("hunter");
  // Everyone in the village who can get up and do something
  const workers = () => S.people.filter((p) => p.id !== "man" && p.id !== "trader");
  const low1 = (p) => (p.look && p.id !== "trader" && p.id !== "farmer" ? p.name : low(p.name)); // names keep their capital
  const He = (p) => (p.she ? "She" : "He"),
    his = (p) => (p.she ? "her" : "his"),
    him = (p) => (p.she ? "her" : "him");
  const inVillage = (o) => o.x > riverX(o.y);
  const hutOf = (p) => S.huts.find((h) => h.who === p.id);
  const homeOf = (p) => {
    const hut = hutOf(p),
      tent = p.tent !== null && tents[p.tent];
    return hut ? { x: hut.x, y: hut.y + 14 } : tent ? { x: tent.x, y: tent.y + 13 } : HOMES[p.id] || HUNTER;
  };
  const housed = (p) => !!hutOf(p) || p.tent === null;
  // Whoever has been in a tent the longest moves into an empty hut in the village
  function moveIn() {
    for (const hut of S.huts) {
      if (hut.who || !inVillage(hut)) continue;
      const p = S.people.find((o) => o.tent !== null);
      if (!p) return;
      hut.who = p.id;
      p.tent = null;
      note(`${p.name} moved into the hut.`);
    }
  }
  function arrive(p) {
    const taken = S.people.map((o) => o.tent),
      tent = tents.findIndex((_, i) => !taken.includes(i));
    if (tent < 0) return null;
    p.tent = tent;
    dress(p.id, p.look);
    Object.assign(p, homeOf(p));
    S.people.push(p);
    return p;
  }
  // Somebody nobody has met before: a name, a look, and one thing they're good at
  function stranger() {
    const any = (list) => list[(Math.random() * list.length) | 0],
      free = ROMANS.filter(([n]) => !S.people.some((p) => p.name === n)),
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
  // The village's comfort: everyone in it added up
  const personTotal = (p) => (p.last ? sum(p.last) : 0),
    villageTotal = () => S.people.reduce((a, p) => a + personTotal(p), 0),
    stored = () => S.town + S.townCooked,
    leftover = () => stored() - Math.min(S.people.length, S.townCooked); // after everyone eats

  // The most the village could have, with everything they know so far, and how much brings somebody new
  const villageBest = () => {
      const { howl, carrot, ...always } = CFG.villageComfort;
      return S.people.length * (sum(always) + (S.townHowl ? howl : 0) + (S.farming ? carrot : 0));
    },
    villageNeed = () => S.people.length * CFG.villageNeed;
  // Move somebody toward wild (up) or tame (down)
  const deaf = () => boy().wild < CFG.deaf;
  function shift(b, n) {
    const was = b.wild,
      now = Math.max(0, Math.min(100, was + n));
    b.wild = now;
    if (b.id === "boy") {
      if (was >= CFG.fading && now < CFG.fading)
        note("The wolves sound a little farther away than they used to.");
      if (was < CFG.deaf && now >= CFG.deaf)
        note("You can understand the wolves again. They'll listen to you.");
      if (was >= CFG.deaf && now < CFG.deaf) forget();
    } else if (!b.human) {
      if (now <= 0 && !b.dog) becomeDog(b);
      else if (b.dog && now >= 25) {
        b.dog = false;
        note(b.name + " is a wolf again.");
        b.name = b.name.replace(/dog$/, "wolf");
      }
    }
  }
  // Too much talking and trading: the wolves can't understand him, and go back to what they do best
  function forget() {
    for (const w of wolves()) if (!w.dog) goWild(w);
    note("The wolves don't understand you anymore.");
    if (S.forgot) return;
    S.forgot = true;
    scene = () =>
      talk("The pup", "You call him over. He tilts his head at you, one way and then the other.", [
        [
          "Call him again",
          () =>
            talk(
              "You forgot how to talk to wolves",
              `To him, it's just noise.\n\nThey've all gone back to what they do best. Sleep in the pile, howl and hunt until you're ${CFG.deaf} wild again.`,
              [["Okay", save]],
            ),
        ],
      ]);
  }
  function goWild(w) {
    const own = { old: "track", mid: "hunt", pup: "hunt" }[w.id] || (w.track > w.kill ? "track" : "hunt");
    if (w.carry) putDown(w);
    Object.assign(w, { job: own, tr: null, goal: null, sn: 0 });
  }
  function becomeDog(w) {
    w.dog = true;
    if (w.job === "track" || w.job === "hunt") Object.assign(w, { job: "follow", tr: null });
    note(w.name + " is a dog now.");
    w.name = w.name.replace(/wolf$/, "dog");
    if (S.dogs) return;
    S.dogs = true;
    scene = () =>
      talk(
        w.name,
        "A stick lands at your feet. You bend down to add it to the pile.\n\nThere's a bark. That's not what the stick was for.",
        [
          [
            "Throw it",
            () =>
              talk(
                "A wolf became a dog",
                "Dogs always understand you, and people don't scare them. But a dog won't track, hunt or go wild again on its own.",
                [["Throw it again", save]],
              ),
          ],
        ],
      );
  }
  // Copper changes hands
  function handled(copper) {
    S.coins += copper;
    const n = Math.floor(S.coins / CFG.copperPerWild);
    S.coins -= n * CFG.copperPerWild;
    if (n) shift(boy(), -n);
  }
  // Wolves stay out of the forest while somebody they don't trust is in it. Trust goes both ways.
  // People fear every wolf the same, but it's hard to be scared of one with a sparkly collar.
  const calm = (w, p) => w.dog || w.collar || p.trust >= CFG.together;
  const friends = (w, p) => w.dog || (calm(w, p) && (w.knows[p.id] || 0) >= CFG.together);
  const strangers = (w) =>
    S.taught &&
    sky() === "light" &&
    workers().some((p) => (p.out || (p.with && inForest(p))) && !friends(w, p));
  // A wolf who's following you, if this person and that wolf don't trust each other enough yet
  const clash = (p) => wolves().find((w) => w.job === "follow" && !friends(w, p));
  // The farmer only lets a wolf near her carrots if she isn't scared of it. In the beginning, that takes a collar.
  const farmerCalm = () => (person("farmer")?.trust || 0) >= CFG.together;
  const mayGuard = (w) => farmerCalm() || w.collar || w.dog;
  // Which jobs somebody can do
  const canDo = (b) =>
    b.human
      ? [
          ...(b.id === "farmer" ? ["farm"] : []),
          ...(b.track >= 1 && b.kill >= 1 ? ["hunt"] : []),
          ...(b.cook >= 1 ? ["cook"] : []),
          ...(b.scav >= 1 ? ["scav"] : []),
          "follow",
          "rest",
        ]
      : [
          ...(b.dog ? [] : ["track", "hunt"]),
          ...(b.cook >= 1 && S.payKnown ? ["cook"] : []),
          ...(b.scav >= 1 && S.payKnown ? ["scav"] : []),
          ...(S.guardKnown && (S.collarAsk || farmerCalm()) && likesFire(b) ? ["guard"] : []),
          "follow",
          "rest",
        ];

  // ---------- One job each ----------
  // Everyone works during the day. Wolves are the exception: once people are in the forest all day, the good ones
  // track and hunt at night instead. Anything that isn't somebody's own job costs meat, once a day.
  const WORK = ["track", "hunt", "cook", "scav", "farm", "guard"];
  const ownJob = (b) => (b.human ? b.own : b.dog ? null : b.track > b.kill ? "track" : "hunt");
  const extra = (b, job = b.job) =>
    S.payKnown &&
    WORK.includes(job) &&
    (b.human ? job !== b.own : b.dog || (job !== "track" && job !== "hunt"));
  const isPaid = (b, job = b.job) => (job === "guard" ? b.hen : b.paid) === S.day;
  // Which meat would pay for it: raw if there's enough, or cooked. A cook also needs something left to cook.
  function wage(b, job) {
    if (job === "guard") return S.farm?.hens > 0 ? "hen" : null;
    const [raw, done] = b.human ? ["town", "townCooked"] : ["meat", "cooked"],
      left = job === "cook" ? 1 : 0;
    return S[raw] >= CFG.pay + left ? raw : S[done] >= CFG.pay && S[raw] >= left ? done : null;
  }
  function payFor(b, job) {
    if (!extra(b, job) || isPaid(b, job)) return true;
    const from = wage(b, job);
    if (!from) return false;
    if (from === "hen") {
      S.farm.hens--;
      b.hen = S.day;
      pop(b.x, b.y - 18, "one chicken", "#ffd0b8");
      return true;
    }
    S[from] -= CFG.pay;
    S.pay[b.human ? "town" : "pack"] += CFG.pay;
    b.paid = S.day;
    pop(b.x, b.y - (b.human ? 28 : 18), `-${CFG.pay} meat`, "#ffb08c");
    return true;
  }
  // Can this wolf track or hunt right now?
  const canHunt = (w, job) =>
    sky() === "light"
      ? !strangers(w)
      : w.waited === S.day && w[job === "track" ? "track" : "kill"] >= CFG.nightNose;
  // What somebody is doing right now, which can be nothing. If they can't do an extra job, they go back to their own.
  function task(b) {
    let job = b.job;
    if (!WORK.includes(job)) return job;
    const set =
        b.human ||
        (job === "cook"
          ? S.fire && S.meat > 0
          : job === "scav"
            ? S.store
            : job === "guard"
              ? mayGuard(b)
              : true),
      able = set && (!extra(b, job) || isPaid(b, job) || wage(b, job));
    if (!able) job = ownJob(b);
    if (b.human) return job;
    if (!job) return null;
    // The deer only come after dark
    if (job === "guard") return sky() === "light" ? null : job;
    return job === "track" || job === "hunt"
      ? canHunt(b, job)
        ? job
        : null
      : sky() === "light"
        ? job
        : null;
  }
  const slot = (i) => ({
    x: DEN.x + [0, -26, 20, -4, 30, -30, 4][i % 7],
    y: DEN.y + [8, -8, -13, 18, 6, 12, -18][i % 7],
  });
  const home = () =>
    S.beings.forEach((b, i) =>
      Object.assign(b, i ? safe(b, slot(i)) : slot(i), { mv: false, lie: i > 0, flee: false }),
    );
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
  };
  const snapshot = () => ({
    ...Object.fromEntries(Object.keys(THINGS).map((k) => [k, S[k]])),
    skills: [...S.beings, ...S.people].map((b) => ({ ...b, x: 0 })),
  });
  // Skills are rounded down, so 1.0 always means 1
  const fmt = (n) => (Math.floor(n * 10 + 1e-6) / 10).toFixed(1);
  const ateMeal = () => (S.eaten.meat || 0) + (S.eaten.cooked || 0) > 0 || S.eaten.berries >= CFG.berryMeal,
    ateAny = () => Object.keys(S.eaten).length > 0;
  const pop = (x, y, t, c = "#fff") => floats.push({ x, y, t, c, a: 1.4 });
  const resting = () => lying || sitting;
  // Light, getting dark, or dark. The boy has no clock, only the sky.
  const sky = () => (S.t < CFG.evening ? "light" : S.t < CFG.nightfall ? "dusk" : "dark");
  const blocks = () => [
    ...[S.fire, S.site]
      .filter(Boolean)
      .map((f) =>
        f.k === "stock"
          ? { x: f.x, y: f.y - 4, r: 11 }
          : f.k === "hut" || f.k === "stall"
            ? { x: f.x, y: f.y - 8, r: 13 }
            : { x: f.x, y: f.y, r: 5 },
      ),
    ...S.huts.map((h) => ({ x: h.x, y: h.y - 9, r: 15 })),
    ...(S.stall ? [{ x: S.stall.x, y: S.stall.y - 3, r: 10, shop: true }] : []),
    ...S.people
      .filter((p) => p.tent !== null)
      .map((p) => ({ x: tents[p.tent].x, y: tents[p.tent].y - 5, r: 9 })),
    ...S.lamps.map((l) => ({ x: l.x, y: l.y, r: 1 })),
    ...S.planted.map((q) => ({ x: q.x, y: q.y, r: 5 })),
    ...(S.store ? [{ x: S.store.x, y: S.store.y - 4, r: 11 }] : []),
  ];
  const sum = (o, keys = Object.keys(o)) => keys.reduce((a, k) => a + o[k], 0);
  const wolfHalf = () => sum(S.mine, Object.keys(CFG.wolfHalf)),
    humanHalf = () => sum(S.mine, Object.keys(CFG.humanHalf)),
    forestTotal = () => wolfHalf() + wolves().reduce((a, w) => a + (w.last ? sum(w.last) : 0), 0);

  // ---------- Talking ----------
  // talk(title, text, [[button label, what it does], ...], options) pauses the game until a button is pressed.
  // options.line: phrases being said. options.who: whose they are, so the boy can ask about one.
  // options.again: reopens this conversation afterwards. options.learned: a phrase to show off.
  function talk(h, p, c, o = {}) {
    talking = { h, p, c, ...o };
    // Every person he talks to makes him a little more like them, once a day
    if (o.who && S.chats[o.who] !== S.day) {
      S.chats[o.who] = S.day;
      shift(boy(), CFG.wild.boy.chat);
    }
    keys = {};
    stick = null;
    menu = null;
    openedAt = performance.now();
    emit();
  }
  const canAsk = () => !!talking?.who && S.village && S.asked[talking.who] !== S.day;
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
    shift(boy(), CFG.wild.boy.phrase);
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
      'He waits for you to finish chewing.\n\n"Full moon tonight, small one. It was full the night we found you, too."',
      [
        [
          "Wipe your mouth",
          () =>
            talk(
              "The old wolf",
              `"That was many seasons ago, and we've decided it's time for you to learn more of our ways."\n\nThe whole pack is watching you. The pup can't keep his tail still.\n\n"Come on. Today you learn to find things."`,
              [["Follow the old wolf", lead]],
            ),
        ],
      ],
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
  // The old man shows him what comfort is, without either of them saying much
  function comfortTalk() {
    talk(
      "The old man",
      "The wood is warm from the sun. There's meat in your belly. Nobody needs anything from you.\n\nHe closes his eyes and says one word.",
      [
        [
          "Close your eyes too",
          () => {
            S.comfort = true;
            S.phrases = [...new Set([...S.phrases, "comfort"])];
            S.words = [...new Set([...S.words, "solacium"])];
            S.mine = { ...S.mine, ...CFG.wolfHalf, cooked: 0, fire: 0 };
            talk(
              "You learned comfort",
              "The pile. The meat. The howling. The hunt. You've had half of it your whole life, and you never had a word for it.\n\nThis is the other half.",
              [["Stay a little longer", save]],
            );
          },
        ],
      ],
      { line: ["comfort"] },
    );
  }
  function askOld() {
    const why = () =>
        talk(
          "The old wolf",
          `"I can see everybody. It's others' turn to take the lead."\n\nHe looks at the pup. Then he looks at you, for a long time.`,
          [["Look at the pup", ready]],
        ),
      ready = () => {
        boy().teach = 1;
        talk(
          "You learned to teach",
          "Whoever follows you learns what you do.\n\nTeaching is a skill now. The better you get, the faster they learn.",
          [
            [
              "Take the pup with you",
              () => {
                S.open = true;
                S.stage = "play";
                by("old").job = "track";
                by("mid").job = "hunt";
                by("pup").job = "follow";
                for (let i = 0; i < CFG.trails; i++) addTrail();
                S.start = snapshot();
                toast("The pup is following you.");
                save();
              },
            ],
          ],
        );
      };
    talk("The old wolf", "He stayed behind the whole hunt. He knows more about hunting than anyone here.", [
      ["Ask why he isn't in the lead", why],
      [
        "Say nothing",
        () =>
          talk("The old wolf", 'You look back at him three times. He sighs. "Go on, ask."', [
            ["Why aren't you in the lead?", why],
          ]),
      ],
    ]);
  }
  // What you can do with someone who's right next to you
  const beside = (b) => dist(b.id === "man" ? MAN : b, boy()) < (b.human ? 36 : 40);
  function gestures(b) {
    if (!beside(b) || b.out) return [];
    if (b.human) {
      const say = {
        cook: cookTalk,
        hunter: hunterTalk,
        man: manTalk,
        trader: traderTalk,
        farmer: farmerTalk,
      }[b.id];
      return [["talk", "Talk", say || (() => neighbourTalk(b))]];
    }
    return [
      ...(S.home && !b.petted ? [["pet", "Pet", () => pet(b)]] : []),
      ...(S.treat && !b.treated ? [["treat", `Give a treat (${S.treat})`, () => treat(b)]] : []),
      ...(S.collar && !b.collar
        ? [["collar", `Put on a sparkly collar (${S.collar})`, () => collar(b, true)]]
        : []),
      ...(b.collar ? [["bare", "Take off the collar", () => collar(b, false)]] : []),
    ];
  }
  function openWho(b) {
    if (!b) return;
    whoId = b.id;
    hover = null;
    cv.style.cursor = "";
    openMenu("who");
  }
  const who = () => by(whoId) || person(whoId);
  function gesture(id) {
    const f = menu === "who" && gestures(who()).find((x) => x[0] === id)?.[2];
    if (!f) return;
    if (id === "talk") menu = null;
    f();
    emit();
  }
  function whoMenu() {
    const b = who(),
      lost = !b.human && deaf() && !b.dog,
      near = beside(b);
    return {
      kind: "who",
      who: { ...card(b), name: nameOf(b) },
      text: lost ? "Grrf. Rrrrf. Awoo? You used to know what that meant." : "",
      acts: gestures(b).map(([id, label]) => [id, label]),
      hint: near ? "" : b.human ? "Get closer to talk." : S.home ? "Get closer to pet it." : "",
    };
  }
  // What the boy calls people before he knows them
  const nameOf = (b) =>
    (b.id === "hunter" && !S.helping && "The angry one") ||
    (b.id === "cook" && !S.helping && "The one by the fire") ||
    (b.id === "man" && !S.tasted && "The man in the rocking chair") ||
    b.name;
  function treat(b) {
    S.treat--;
    b.treated = true;
    pop(b.x, b.y - 18, "+3 comfort tonight", "#ffcf8a");
    pop(b.x, b.y - 32, `${CFG.wild.wolf.treat} wild`, "#a9b4ff");
    shift(b, CFG.wild.wolf.treat);
  }
  function collar(b, on) {
    S.collar += on ? -1 : 1;
    b.collar = on;
    if (on) pop(b.x, b.y - 18, "so shiny", "#ffe27a");
  }
  function pet(b) {
    b.petted = true;
    b.f = boy().x < b.x ? -1 : 1;
    pop(b.x, b.y - 18, "♥", "#ff9db0");
    pop(b.x, b.y - 30, "+1 comfort tonight", "#ff9db0");
  }

  // ---------- Eating ----------
  const FOOD = { berries: "Berries", meat: "Raw meat", cooked: "Cooked meat" };
  const some = (k, n) => `${n} ${k === "berries" && n === 1 ? "berry" : low(FOOD[k])}`;
  // It's a berry morning, so the first meal is berries
  const inBag = () => (S.stage === "berries" ? ["berries"] : Object.keys(FOOD)).filter((k) => S[k] > 0);
  const canEat = () => !talking && !menu && !placing && !fading && S.stage !== "wake" && inBag().length > 0;
  function eatMenu() {
    if (!canEat()) return;
    talk(
      "Eat",
      `Energy ${Math.floor(S.energy)} of ${CFG.energy}.${ateMeal() || S.stage === "berries" ? "" : ` One meat or ${CFG.berryMeal} berries makes a meal.`}`,
      [
        ...inBag().map((k) => [`${FOOD[k]} (${S[k]}), +${CFG.eat[k]}`, () => eat(k)]),
        [S.stage === "berries" ? "Not yet" : "Done", null],
      ],
    );
  }
  function eat(k) {
    if (S[k] < 1) return;
    S[k]--;
    S.energy = Math.min(CFG.energy, S.energy + CFG.eat[k]);
    S.missed = 0;
    S.eaten[k] = (S.eaten[k] || 0) + 1;
    pop(boy().x, boy().y - 24, "+energy", "#ffe27a");
    if (S.stage === "berries") return birthday();
    if (S.energy < CFG.energy) eatMenu();
  }
  // Buttons for "how many": 1, 5 or everything
  const amounts = (n, verb, f) =>
    [...new Set([1, 5, n])]
      .filter((k) => k <= n)
      .map((k) => [k === n && n > 1 ? `${verb} all ${n}` : `${verb} ${k}`, () => f(k)]);

  // ---------- The village ----------
  // Who has something worth stopping for. They get a speech bubble over their head.
  const wants = {
    old: () => S.stage === "ask",
    hunter: () => S.arrived && !S.helping && S.asked.hunter !== S.day,
    farmer: () => !S.farming || (S.guardKnown && !S.collarAsk && !farmerCalm()),
    trader: () => !S.traderMet || (!S.coin && !!hutOf(person("trader"))),
    cook: () => S.helping && (!S.townFire || (S.given >= CFG.teachFireAfter && !S.fireKnown)),
    man: () => (S.tasted && !S.comfort) || (S.home && S.taught && !S.fill) || (S.traderMet && !S.axe),
  };
  function cookTalk() {
    const o = (line) => ({ line, who: "cook", again: cookTalk });
    S.village = true;
    if (!S.helping)
      return talk(
        "The one by the fire",
        "Whatever he's making, it smells better than the best hunt of your life. You don't understand a single word he says.",
        [["Back away", null]],
        o(["who", "whence"]),
      );
    if (!S.townFire)
      return talk(
        "The cook",
        S.meat
          ? "It smells so good that your stomach growls. He hears it."
          : "It smells so good that your stomach growls. You wish you'd brought some meat.",
        [
          ...(S.meat
            ? [
                [
                  `Hold out raw meat and say "${PHRASES.helpMe.la}"`,
                  () =>
                    talk(
                      "The cook",
                      "You say it the way the hunter said it to you.\n\nHe laughs so hard he has to sit down. Then he moves over and makes room at the fire.",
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
        o(["hello", "whence"]),
      );
    if (S.given >= CFG.teachFireAfter && !S.fireKnown) return teachFire();
    const c = person("cook");
    talk(
      "The cook",
      c.job === "follow" ? "He has taken off his apron." : "",
      [
        // The game never tells you to do this
        ...(S.taught && c.job !== "follow" ? [[`Say "${PHRASES.letsGo.la}"`, () => askCook(c)]] : []),
        ...(c.job === "follow" ? [["Go back to your fire", () => setJob("cook", "cook")]] : []),
        ["Nod", null],
      ],
      o(
        S.fire
          ? ["haveFire", "good", "bewareWolves"]
          : S.fireKnown
            ? ["makeFire", "bewareWolves"]
            : ["haveMeat", "good", "bewareWolves"],
      ),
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
    S.fireKnown = true;
    talk(
      "The cook",
      "He drops a branch in your hand, then a grey stone. He knocks another stone against it and a spark jumps out. Then he taps the ring of stones around his fire, twice, so you won't forget it.",
      [
        [
          "Nod like you understood",
          () =>
            talk(
              "You learned to make fire",
              `You need ${need.branch} branches, ${need.flint} flint, and ${need.stone} stones to put around it.\n\nBranches fall under the trees. Flint and stones come from the stone deposits in the forest. When you have it all, press C.`,
              [["Go and look", save]],
            ),
        ],
      ],
      { line: ["again", "learn", "makeFire"] },
    );
  }

  // The hunter. He trusts the boy because he's human, but not the wolves.
  function hunterTalk() {
    const o = (line) => ({ line, who: "hunter", again: hunterTalk }),
      h = hunter(),
      first = !S.village;
    S.village = true;
    if (!S.helping) {
      const clear = knows("helpMe", S);
      return talk(
        first ? "Somebody new" : "The angry one",
        clear
          ? "He isn't angry. He needs something."
          : first
            ? "He's shaped like you. He sounds angry, and you don't understand a single word."
            : "He sounds angry, and you don't know why.",
        [...(clear ? [["Nod", agree]] : []), ["Back away", null]],
        o(["sawYou", "villageNeeds", "helpMe"]),
      );
    }
    const w = clash(h);
    if (!S.taught && w)
      return talk(
        "The hunter",
        `${w.name} is following you, and he knows it.`,
        [["Leave", null]],
        o(["seeWolves", "notComing"]),
      );
    const ask = {
      follow: "Come with me",
      hunt: "Hunt for the village",
      cook: "Cook for the village",
      scav: "Scavenge for the village",
      rest: "Stay here for now",
    };
    talk(
      "The hunter",
      S.taught && sky() !== "light" ? "After dark, he won't go any farther than the bridge." : "",
      [
        ...canDo(h)
          .filter((j) => j !== h.job)
          .map((j) => [ask[j], () => setJob("hunter", j)]),
        ["Leave", null],
      ],
      o(h.job === "follow" ? ["letsGo"] : ["hello", "thanks"]),
    );
  }
  function agree() {
    S.helping = true;
    S.townCooked = CFG.townStart;
    hunter().job = "follow";
    talk(
      "The hunter",
      "He points at you, at the forest, and then at himself. He wants you to show him how to hunt.",
      [
        [
          "Show him",
          () =>
            talk(
              "You learned about jobs",
              "In the village, everybody has one thing they do. The cook cooks. The hunter hunts. Nobody has to do everything.\n\nThe wolves have never heard of this.",
              [["Keep going", save]],
            ),
        ],
      ],
      { line: ["thanks", "letsGo"] },
    );
  }

  // The old man in the rocking chair
  function manTalk() {
    const o = (line) => ({ line, who: "man", again: manTalk });
    S.village = true;
    if (!S.tasted)
      return talk(
        "The man in the rocking chair",
        "He's been watching you since the bridge. The chair never stops moving.",
        [["Back away", null]],
        o(["waited"]),
      );
    if (!S.comfort)
      return talk(
        "The old man",
        "He pats the step beside him.",
        [
          ["Sit with him", comfortTalk],
          ["Not now", null],
        ],
        o(["sit"]),
      );
    if (S.home && S.taught && !S.fill)
      return talk(
        "The old man",
        "He points at the storehouse, then holds his hand flat above his head. All the way up.",
        [
          [
            "Hold your hand up too",
            () => {
              S.fill = true;
              talk(
                "You learned what a village needs",
                `Nobody sleeps well next to an empty storehouse.\n\nGet ${CFG.storeGoal} meat in there, raw or cooked. You can put your own in, too.`,
                [["Keep going", save]],
              );
            },
          ],
        ],
        o(["fillIt", "grows"]),
      );
    if (S.traderMet && !S.axe) {
      const learn = () => {
        const need = RECIPES.hut.needs;
        S.axe = true;
        talk(
          "You learned woodworking",
          `Stand still next to a tree and press Space to chop it down. Press C to saw a log into four boards.\n\nA hut takes ${need.board} boards, ${need.branch} branches and ${need.stone} stones. You can build as many as you want, on either side of the river.`,
          [["Keep going", save]],
        );
      };
      return talk(
        "The old man",
        "You point at the tents. He looks at his axe. He looks at his hands. Then he shakes his head and goes back to rocking.",
        [
          [
            "Tell him what the old wolf told you",
            () =>
              talk(
                "The old man",
                "\"I can see everybody. It's others' turn to take the lead.\" You don't have half the words, so you use your hands for the rest.\n\nThe chair stops. He gets up for the first time, takes the axe from beside the door, and holds it for a long time.\n\nThen he gives it to you.",
                [["Take it with both hands", learn]],
              ),
          ],
          ["Leave him alone", null],
        ],
        o(["makeHut"]),
      );
    }
    talk(
      "The old man",
      S.axe
        ? "The wall by his door is a different color where the axe used to lean."
        : S.townBranch
          ? "He counts the branches in the stockpile, twice. Then he looks at his old axe."
          : "An old axe leans against his door. The handle is worn to the shape of his hands.",
      [["Nod", null]],
      o(["hello", "grows"]),
    );
  }

  // Putting your own meat in the storehouse
  function storehouseTalk() {
    const put = (k, n) => {
      S[k] -= n;
      gain(k === "meat" ? "town" : "townCooked", n);
      pop(STORE.x, STORE.y - 40, `+${n} ${low(THINGS[k])}`, "#ffd0b8");
    };
    const some = ["meat", "cooked"].flatMap((k) =>
      [...new Set([Math.min(5, S[k]), S[k]])]
        .filter((n) => n > 0)
        .map((n) => [`Put in ${n} ${low(THINGS[k])}`, () => put(k, n)]),
    );
    talk(
      "The storehouse",
      `${stored()} meat${S.full ? "" : ` of ${CFG.storeGoal}`}. The village eats ${S.people.length} a day.${S.full ? ` People sleep better when there's ${CFG.storeNight} left after dinner.` : ""}${some.length ? "" : " You have no meat to put in."}`,
      [...some, ["Leave", null]],
    );
  }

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
        [["Nod", null]],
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
                `It isn't food, and it isn't warm. But if you give enough of them away, somebody gives you something else.\n\nHe wants a shop. ${RECIPES.stall.needs.board} boards and ${RECIPES.stall.needs.branch} branches would do it.`,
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
        [["Nod", null]],
        o(["wantShop"]),
      );
    if (sky() !== "light")
      return talk("The trader", "He only works during the day. Barely.", [["Leave", null]], o(["money"]));
    if (S.awake === S.day) return openShop();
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
                  handled(CFG.wake);
                  openShop();
                },
              ],
            ]
          : []),
        ...(S.cooked
          ? [
              [
                "Wave a cooked meat under his nose",
                () => {
                  S.cooked--;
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
    openMenu("shop");
  }
  function sell(k, n) {
    const price = CFG.sell[k];
    n = Math.min(n, S[k], Math.floor(S.purse / price));
    if (menu !== "shop" || n < 1) return;
    S[k] -= n;
    S.purse -= n * price;
    S.sold = true;
    gain("copper", n * price);
    handled(n * price);
    emit();
  }
  function buy(k) {
    const price = CFG.buy[k];
    if (menu !== "shop" || S.copper < price) return;
    S.copper -= price;
    S[k]++;
    S.bought = true;
    handled(price);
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
        "You eat most of it, and put a tiny bit back in the ground. Then you wait, and there's more.\n\nShe'll grow carrots for the village now. Anyone who gets one with dinner is more comfortable.\n\nRaspberries have tiny bits in them too.",
        [["Check your teeth", save]],
      );
    };
    talk(
      "The farmer",
      "She's kneeling next to the carrots, tasting the dirt.\n\nShe holds out a carrot in one hand, and something tiny in the other. She looks from one to the other until you get it.",
      [["Oh", ready]],
      o(["plantIt", "hello"]),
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
                      `She'll let a wolf guard the field if it's wearing a sparkly collar. The trader sells them for ${CFG.buy.collar} copper.\n\nOnce she trusts wolves at ${CFG.together}, they can come as they are.`,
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
  // How much somebody in the village trusts wolves, at the most
  const brave = () => [...workers()].sort((a, b) => b.trust - a.trust)[0];

  // Anybody else who moved here
  function neighbourTalk(p) {
    const ask = {
      follow: "Come with me",
      hunt: "Hunt for the village",
      cook: "Cook for the village",
      scav: "Scavenge for the village",
      farm: "Work in the field",
      rest: "Take a break",
    };
    talk(
      p.name,
      p.tent !== null
        ? `${He(p)} sleeps in a tent. ${He(p)} wouldn't mind a hut.`
        : `${He(p)} looks settled in.`,
      [
        ...canDo(p)
          .filter((j) => j !== p.job)
          .map((j) => [ask[j], () => setJob(p.id, j)]),
        ["Leave", null],
      ],
      { line: ["hello", "thanks"], who: p.id, again: () => neighbourTalk(p) },
    );
  }

  // Bringing the idea home
  function homeTalk() {
    S.home = true;
    talk(
      "Home",
      "You try to tell the wolves about comfort. The pup falls asleep on your foot halfway through.\n\nThey already know.",
      [
        [
          "Scratch his ears",
          () => {
            pet(by("pup"));
            talk(
              "You learned to pet a wolf",
              "His back leg starts kicking all by itself.\n\nClick on a wolf next to you to pet it. It helps them sleep.",
              [["Keep going", save]],
            );
          },
        ],
      ],
    );
  }

  // ---------- Crafting ----------
  // Pick something from the menu, choose a spot near you, then walk up to it and build it.
  const known = () => [
    ...(S.axe ? ["boards", "hut"] : []),
    ...(S.coin && !S.stall ? ["stall"] : []),
    ...(S.lantern ? ["lamp"] : []),
    ...(S.farming ? ["bush"] : []),
    ...(S.stockKnown ? ["stock"] : []),
    ...(S.fireKnown ? ["fire"] : []),
  ];
  // How much of something you have for this recipe. Some of them can use what the village has scavenged.
  const have = (k, m) => S[m] + (RECIPES[k].town && TOWN[m] ? S[TOWN[m]] : 0);
  const enough = (k) => Object.entries(RECIPES[k].needs).every(([m, n]) => have(k, m) >= n);
  function pay(k) {
    for (const [m, n] of Object.entries(RECIPES[k].needs)) {
      const theirs = RECIPES[k].town && TOWN[m] ? Math.min(n, S[TOWN[m]]) : 0;
      if (theirs) S[TOWN[m]] -= theirs;
      S[m] -= n - theirs;
    }
  }
  const cannot = (k) =>
    S.site && !RECIPES[k].gives
      ? "Finish what you started first."
      : k === "fire" && S.fire
        ? "You already have one. Put it out if you want to move it."
        : k === "stock" && S.store
          ? "You already have one. Take it apart if you want to move it."
          : k === "bush" && S.planted.length >= CFG.bushMax
            ? "There's no more room for bushes."
            : !enough(k)
              ? "You need more materials."
              : null;
  // What's wrong with this spot, or null if it's fine
  function problem(p) {
    const { where = "pile", big = 0 } = RECIPES[p.k],
      [near, far] = CFG.fireRange,
      d = dist(p, DEN),
      across = inVillage(p),
      bank = riverX(p.y),
      standing = trees.filter((t, i) => !t.gone && S.cut[i] !== S.day);
    if (p.x > bank - 22 - big && p.x < bank + RW + 20 + big) return "Too close to the water";
    if (across && where === "pile") return "That belongs in the forest";
    if (!across && where === "village") return "That belongs in the village";
    if (!across && d < near + big) return "Too close to the pile";
    if (!across && where === "pile" && d > far) return "Too far from the pile";
    if (Math.abs(p.y - BR) < 15 + big / 2 && p.x > DEN.x && p.x < FIRE.x) return "That's the path";
    if (dist(p, boy()) < 13 + big / 2) return "You're standing there";
    if (across) {
      if (dist(p, FIRE) < 44 + big) return "Too close to the fire";
      if (homes.some((h) => Math.abs(h.x - p.x) < 34 + big && p.y > h.y - 52 && p.y < h.y + 34 + big))
        return "Something's in the way";
      if (p.x > 728 - big && p.x < 824 + big && p.y > 350 && p.y < 392 + big * 2) return "Not on the carrots";
      if (dist(p, HUNTER) < 26 + big) return "The hunter sits there";
      if (dist(p, STORE) < 34 + big || dist(p, MAN) < 30 + big) return "Something's in the way";
    }
    if (blocks().some((o) => dist(o, p) < o.r + 22 + big)) return "Something's in the way";
    if ([...rocks, ...bushes].some((t) => dist(t, p) < 17 + big)) return "Something's in the way";
    if (standing.some((t) => dist(t, p) < 17 + big))
      return S.axe ? "Chop down the tree that's in the way" : "Something's in the way";
    if (standing.some((t) => Math.abs(t.x - p.x) < 20 + big && t.y > p.y && t.y - p.y < 42 + big / 2))
      return "A tree would hide it";
    return null;
  }
  function make(k, all) {
    if (menu !== "craft" || cannot(k)) return;
    const { gives } = RECIPES[k];
    if (gives) {
      // Made on the spot, as many as you like
      do {
        pay(k);
        for (const [m, n] of Object.entries(gives)) gain(m, n);
      } while (all && enough(k));
      return emit();
    }
    const me = boy();
    menu = null;
    keys = {};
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
      pay(p.k);
      S.site = { k: p.k, x: p.x, y: p.y, work: 0 };
      save();
    }
    emit();
  }
  function takeApart() {
    if (!S.site) return;
    for (const [m, n] of Object.entries(RECIPES[S.site.k].needs)) S[m] += n;
    S.site = null;
    toast("You took it apart and kept everything.");
    save();
    emit();
  }
  function build(dt) {
    const site = S.site;
    if (!site || dist(site, boy()) > 34) return (working = false);
    site.work += dt * strength();
    spend(dt * CFG.cost.build);
    if (site.work < RECIPES[site.k].work) return;
    working = false;
    S.site = null;
    const { big = 0 } = RECIPES[site.k];
    if (site.k === "hut") {
      // Building on a stump clears it for good
      trees.forEach((t, i) => {
        if (t.gone || dist(t, site) >= 17 + big) return;
        t.gone = true;
        S.gone.push(i);
      });
      S.huts.push({ x: site.x, y: site.y, who: null });
      note(
        inVillage(site) ? "You built a hut in the village." : "You built a hut in the forest. It's yours.",
      );
      moveIn();
    } else if (site.k === "stall") {
      S.stall = { x: site.x, y: site.y };
      note("You built the trader a shop.");
    } else if (site.k === "bush") {
      const b = { x: site.x, y: site.y, day: S.day };
      S.planted.push(b);
      bushes.push({ ...b, r: 6 });
      note("You planted a raspberry bush.");
      if (!S.bone) {
        S.bone = { x: site.x + 17, y: site.y + 5, day: S.day };
        scene = () =>
          talk(
            "The pup",
            "He watches you put the berries in the ground and cover them up. He thinks about it for a long time.\n\nThen he comes back with a bone.",
            [["Help him dig", save]],
          );
      }
    } else if (site.k === "lamp") {
      S.lamps.push({ x: site.x, y: site.y });
      note(
        nearLamp()
          ? "The lantern lights up the pile. Nobody is scared of it."
          : "The lantern is lit, but the pile is too far away.",
      );
    } else if (site.k === "stock") {
      S.store = { x: site.x, y: site.y };
      note("You built a stockpile.");
    } else {
      S.fire = { x: site.x, y: site.y, n: 0, left: 0, ready: 0 };
      note("You built a fire. The wolves run from it.");
      if (nearFire()) toast("Its light reaches the pile. Use the fire to teach them it's safe.");
    }
    save();
  }

  // Chopping down a tree takes a moment. It grows back by morning, unless you build on the stump.
  function chopping(dt) {
    chop.t += dt * strength();
    if (chop.t < CFG.chop) return;
    const t = trees[chop.i];
    S.cut[chop.i] = S.day;
    chop = null;
    spend(2);
    gain("log", 1);
    pop(t.x, t.y - 20, "+1 log", "#e0b98a");
  }

  function storeTalk() {
    const have = ["branch", "stone", "flint", "log", "board", "berries", "meat", "cooked"].filter(
      (k) => S[k] > 0,
    );
    talk(
      "Your stockpile",
      have.length ? have.map((k) => `${S[k]} ${low(THINGS[k])}`).join(", ") + "." : "It's empty.",
      [
        ["Leave", null],
        [
          "Take it apart",
          () => {
            for (const [m, n] of Object.entries(RECIPES.stock.needs)) S[m] += n;
            S.store = null;
            toast("You took the stockpile apart and kept everything.");
            save();
          },
        ],
      ],
    );
  }

  // ---------- Using a fire ----------
  // f is S.fire (your own) or S.hearth (the town's)
  const cookTime = () => CFG.cookTime / (1 + 0.15 * boy().cook);
  function useFire(f) {
    if (S.fireWarm) return f.ready ? takeCooked(f) : fireTalk(f);
    S.fireWarm = true;
    talk(
      "You learned to trust fire",
      "You hold out your hands, and nothing bites you.\n\nYou never noticed you were cold before.",
      [["Lean in closer", () => fireTalk(f)]],
    );
  }
  function fireTalk(f) {
    const busy = f.n > 0,
      own = f === S.fire;
    talk(
      own ? "Your fire" : "The town fire",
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
              f.left = f.of = cookTime();
              for (let i = 0; i < Math.min(n, 4); i++) teach("cook");
            })),
        ...(own
          ? [
              [
                students().length ? "Teach the wolves about fire" : "Rest here",
                () => {
                  lesson = students().map((w) => w.id);
                  sitting = true;
                  boy().f = f.x < boy().x ? -1 : 1;
                  faceY = "s";
                },
              ],
            ]
          : []),
        ...(busy || !own
          ? []
          : [
              [
                "Put it out",
                () => {
                  // The branches are gone, but you keep everything else
                  S.flint += RECIPES.fire.needs.flint;
                  S.stone += RECIPES.fire.needs.stone;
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
  function takeCooked(f) {
    const n = f.ready,
      me = boy();
    f.ready = 0;
    gain("cooked", n);
    pop(me.x, me.y - 24, "+" + n + " cooked", "#ffcf8a");
    if (f === S.hearth) S.given += n;
    if (me.cook) for (let i = 0; i < Math.min(n, 5); i++) grow(me, "cook", 0.08);
    if (S.tasted) {
      if (S.given >= CFG.teachFireAfter && !S.fireKnown) toast("The cook is waving at you.");
      return;
    }
    talk("It's done", "It's hot and soft, and it falls apart in your mouth.", [
      [
        "Eat all of it",
        () => {
          S.tasted = true;
          me.cook = 1;
          eat("cooked");
          talk(
            "You learned to cook",
            "Meat, a fire, and waiting. That's all it was.\n\nCooking is a skill now. The better you get, the faster it goes.",
            [["Keep going", save]],
          );
        },
      ],
    ]);
  }
  function fillSticks() {
    for (let n = 0; n < 400 && sticks.length < CFG.branches; n++) addStick();
  }
  function addStick() {
    const standing = trees.filter((o) => !o.gone),
      t = standing[(Math.random() * standing.length) | 0],
      p = { x: t.x + rnd(-15, 15), y: t.y + rnd(5, 14), f: Math.random() < 0.5 ? -1 : 1 };
    if (land(p) && dist(p, DEN) > 60 && !sticks.some((q) => dist(p, q) < 40))
      sticks.push({ ...p, id: ++stickId });
  }

  // ---------- Trails, prey and learning ----------
  const land = (o) =>
    o.x > 26 &&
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
      // The better you track, the more deer you find. They stay farther from the pile.
      const [low, more, most] = CFG.deerChance,
        deer = Math.min(most, low + more * Math.max(0, boy().track - 1)) * (far ? 1.4 : 0.6);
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
    inSight = () => (clear("kill") ? prey : []);
  const canTell = (k) => boy().track >= CFG.animals[k].level + 1;
  const grow = (b, k, g, cap = 6) => {
    if (b[k] < cap) b[k] = Math.min(cap, b[k] + g / (1 + b[k] * 0.4));
  };
  // Whoever is following you watches what you do, and learns it
  function teach(k) {
    const me = boy(),
      how = CFG.watch[k],
      say = { track: "+track", kill: "+hunt", scav: "+scavenge", cook: "+cook" }[k];
    let taught = false;
    for (const b of [...wolves(), ...workers()]) {
      if (b[k] >= me[k] || dist(b, me) > 130) continue;
      if (b.human ? !b.with : b.job !== "follow") continue;
      if (k === "cook" && !b.human && !likesFire(b)) continue; // too scared to look
      const was = b[k];
      if (b.human) b[k] += (me[k] - b[k]) * Math.min(0.8, how.person * teaching());
      else grow(b, k, how.wolf * teaching(), me[k]);
      taught = true;
      pop(b.x, b.y - (b.human ? 28 : 18), say, "#8fd07a");
      learned(b, k, was);
    }
    if (taught && me.teach) grow(me, "teach", CFG.teachGain);
  }
  // How much faster everyone learns from him: 1 is normal
  const teaching = () => 1 + CFG.teachBonus * Math.max(0, boy().teach - 1);
  // Somebody got good enough at something to do it by themselves
  function learned(b, k, was) {
    if (was >= 1 || b[k] < 1) return;
    if (k === "scav" || k === "cook") {
      note(
        `${b.name} can ${k === "cook" ? "cook" : "scavenge"} now.` +
          (b.human || S.payKnown ? ` Click on ${b.human ? him(b) : "it"} to change jobs.` : ""),
      );
      if (k === "cook" && !b.human && !S.wolfCook) {
        S.wolfCook = true;
        talk(
          b.name,
          "It pushes a piece of raw meat into the fire with its nose. Then it lies down and stares at it.\n\nIt doesn't blink.",
          [["Wait with it", save]],
        );
      }
    } else if (b.id === "cook" && b.track >= 1 && b.kill >= 1) {
      note("The cook can hunt now.");
      talk(
        "The cook",
        "He looks at what he just caught. He looks at his hands. Then he starts laughing, and he doesn't stop until the bridge.",
        [["Laugh too", save]],
      );
    }
  }
  // Bringing jobs home. The pack comes to the pile to hear it, and has some notes.
  const topic = () => (!S.payKnown ? S.helping && jobsTalk : S.farm?.seen && !S.guardKnown && deerTalk);
  const meeting = () =>
    S.stage === "play" && !deaf() && inForest(boy()) && dist(boy(), DEN) < 190 && !!topic();
  function deerTalk() {
    S.guardKnown = true;
    talk(
      "The middle wolf",
      '"So every night," he says slowly, "all the deer go to the same place."\n\nYou nod.\n\n"And the people are upset about this."',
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
                          "You taught the pack to guard",
                          `One wolf can cross the river at dusk and keep the deer off the carrots, for one chicken a night. The field is right next to the town fire, so it has to be a wolf who isn't scared of fire.\n\n${farmerCalm() ? "Click on a wolf and give it the Guard job." : "Tell the farmer first. They're her carrots."}`,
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
                      `Click on a wolf to give it a job. Tracking and hunting are free. Anything else costs ${CFG.pay} extra meat a day.\n\nOnce the people hear about this, they'll want the same deal from the storehouse.`,
                      [["Keep going", save]],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
  }
  function stockTalk(w) {
    const { branch, stone } = RECIPES.stock.needs;
    S.stockKnown = true;
    talk(
      w.name,
      "A branch lands at your feet. Then another one. Then a stone, right on top.\n\nYou both look at the little heap for a while.",
      [
        [
          "Add one of yours",
          () =>
            talk(
              "You learned to make a stockpile",
              `Branches for the sides, stones for the corners. Everything the pack finds can go inside.\n\nPress C when you have ${branch} branches and ${stone} stones.`,
              [["Keep going", save]],
            ),
        ],
      ],
    );
  }

  function advance(tr, who) {
    who.worked = true;
    const at = tr.marks[tr.i];
    if (who.id === "boy") {
      spend(CFG.cost.track);
      const better = wolves().some((w) => w.track > who.track && dist(w, who) < 90);
      const was = who.track;
      grow(who, "track", better ? 0.15 : 0.1);
      for (const k of Object.keys(CFG.animals)) {
        const at = CFG.animals[k].level + 1;
        if (was < at && who.track >= at) note(`Tracking ${at}. You can tell ${k} tracks apart now.`);
      }
      if (was < CFG.nightEyes && who.track >= CFG.nightEyes)
        note(`Tracking ${CFG.nightEyes}. You can see tracks in the dark now.`);
      for (const w of wolves()) if (w.job === "follow" && dist(w, who) < 95) w.worked = true;
      teach("track");
    } else grow(who, "track", 0.05);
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
      if (who.human) p.man = who.id;
    } else if (tr.script) toast(["Split hoofprints. A deer.", "Scat, and it's still warm."][tr.i - 1]);
  }
  function caught(p) {
    prey.splice(prey.indexOf(p), 1);
    const a = CFG.animals[p.k],
      me = boy(),
      mine = p.by.has(me);
    // Whoever came along helps, even if you did most of the work
    if (mine) for (const h of workers()) if (h.with && dist(h, p) < 150) p.by.add(h);
    // Anything people help catch belongs to the village, already cooked if one of them can
    const people = [...p.by].filter((b) => b.human),
      forTown = people.length > 0,
      chef = people.find((b) => b.cook >= 1);
    gain(!forTown ? "meat" : chef ? "townCooked" : "town", a.meat);
    if (!forTown) S.caught = true;
    pop(p.x, p.y - 12, "+" + a.meat + (forTown ? " for the village" : " meat"), "#ffd0b8");
    if (mine) {
      const was = me.kill;
      grow(me, "kill", p.script ? 0.5 : 0.32);
      if (was < CFG.nightEyes && me.kill >= CFG.nightEyes)
        note(`Hunting ${CFG.nightEyes}. You can see animals in the dark now.`);
    }
    for (const b of p.by) {
      b.worked = true;
      if (!b.human && b !== me && b.job !== "follow") grow(b, "kill", 0.08);
    }
    if (mine) teach("kill");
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
            : "The pack caught") + ` a ${p.k}${chef ? ", and cooked it for the village" : ""}.`,
      );
  }

  // ---------- Scavenging for others ----------
  // Everything this wolf or person could go and pick up. Each has a key, so two of them don't go for the same one.
  // No berries: picked already today, or still growing
  const bare = (i) => S.picked[i] === S.day || S.day < (bushes[i].day || -9) + CFG.bushDays;
  const young = (i) => S.day < (bushes[i].day || -9) + CFG.bushDays;
  function findable(b) {
    return [
      // stop: how close they need to get
      ...sticks.map((q) => ({ key: "s" + q.id, x: q.x, y: q.y, stop: 7 })),
      ...rocks.flatMap((q, i) => (leftIn(i, b).length ? [{ key: "r" + i, x: q.x, y: q.y, stop: 17 }] : [])),
      ...bushes.flatMap((q, i) => (bare(i) ? [] : [{ key: "b" + i, x: q.x, y: q.y, stop: 16 }])),
    ];
  }
  function nextFind(b, ok) {
    const all = findable(b).filter((q) => ok(q) && b.skip?.[q.key] !== S.day);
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
    const taken = [...wolves(), ...workers()].filter((o) => o !== b).map((o) => o.goal);
    const next = all.filter((q) => !taken.includes(q.key)).sort((p, q) => dist(p, b) - dist(q, b))[0];
    b.goal = next ? next.key : null;
    b.near = 1e4;
    b.nearAt = clock;
    b.sn = 0;
    return next;
  }
  // Standing over it: a few seconds later it's in their mouth or hands
  function pickUp(b, dt) {
    b.sn = (b.sn || 0) + dt * eff(b, "scav");
    if (b.sn < CFG.gather) return;
    const kind = b.goal[0],
      i = +b.goal.slice(1);
    if (kind === "s") {
      sticks = sticks.filter((q) => q.id !== i);
      b.carry = { branch: 1 };
    } else if (kind === "r") {
      const found = leftIn(i, b);
      b.carry = Object.fromEntries(found.map((k) => [k, CFG.perRock[k]]));
      for (const k of found) (k === "flint" ? S.flinted : S.mined)[i] = S.day;
    } else {
      S.picked[i] = S.day;
      b.carry = { berries: CFG.perBush };
    }
    b.goal = null;
    b.sn = 0;
    b.worked = true;
    grow(b, "scav", 0.05);
  }
  function putDown(b) {
    const mine = (S.brought[b.id] ||= {});
    for (const [k, n] of Object.entries(b.carry)) {
      gain(b.human ? TOWN[k] : k, n);
      mine[k] = (mine[k] || 0) + n;
    }
    pop(b.x, b.y - 20, list(b.carry, "+"), "#e0b98a");
    b.carry = null;
  }
  // { branch: 1, stone: 2 } becomes "1 branch, 2 stones"
  const ONE = {
    branch: "branch",
    stone: "stone",
    flint: "flint",
    berries: "berry",
    meat: "raw meat",
    cooked: "cooked meat",
  };
  const MANY = { ...ONE, branch: "branches", stone: "stones", berries: "berries" };
  const list = (o, sign = "") =>
    Object.entries(o)
      .map(([k, n]) => `${sign}${n} ${(n === 1 ? ONE : MANY)[k]}`)
      .join(", ");

  // ---------- Movement and wolf behaviour ----------
  // Something's in the way: slide around it, and try the other side if that isn't working
  function around(b, dt) {
    b.blocked = (b.blocked || 0) + dt;
    if (b.blocked > 1.1) {
      b.blocked = 0;
      b.turn = b.turn === -1 ? 1 : -1;
    }
    return 0.75 * (b.turn || 1);
  }
  // A guard on the way to the village, or anyone over there on the way home, has to use the bridge
  const bank = (o) => (o.x < riverX(o.y) - 2 ? 0 : o.x > riverX(o.y) + RW + 2 ? 2 : 1);
  function viaBridge(b, p) {
    if (bank(b) === bank(p)) return p;
    return bank(b) !== 1 && Math.abs(b.y - BR) > 6
      ? { x: bank(b) ? riverX(BR) + RW + 16 : riverX(BR) - 16, y: BR }
      : { x: b.x + (p.x > b.x ? 30 : -30), y: BR };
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
    if (!over || !wet(nx, b.y)) b.x = nx;
    if (!over || !wet(b.x, ny)) b.y = ny;
    if (Math.abs(dx) > 2) b.f = Math.sign(dx);
    if (!over) b.x = Math.min(b.x, riverX(b.y) - 10);
    const ox = b.x,
      oy = b.y;
    push(b, blocks());
    if (ox !== b.x || oy !== b.y) {
      const way = around(b, dt);
      const sx = b.x - (dy / d) * s * way,
        sy = b.y + (dx / d) * s * way;
      if (!over || !wet(sx, sy)) {
        b.x = sx;
        b.y = sy;
      }
    } else b.blocked = 0;
    return false;
  }
  function brain(b, i, dt) {
    const me = boy(),
      sp = CFG.speed.wolf * (b.hungry ? 0.7 : 1),
      ok = (o) => safe(b, o) === o,
      roam = (o) => dist(o, DEN) < CFG.roam && ok(o);
    b.lie = false;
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
    if (lesson?.includes(b.id) && S.fire) return atLesson(b, dt);
    // Somebody yelled. Straight home, no looking back
    if (b.flee) {
      b.over = false;
      if (to(b, slot(i), 215, dt) || dist(b, DEN) < 60) b.flee = false;
      return;
    }
    if (b.job === "follow") {
      b.over = true; // they'll follow you anywhere, even over the bridge
      const n = wolves()
          .filter((w) => w.job === "follow")
          .indexOf(b),
        p = prey.find((p) => ok(p) && dist(p, me) < 140);
      if (p && !resting()) return to(b, p, sp * 1.1, dt, 12);
      const beside = {
          x: me.x - me.f * (20 + n * 4) + (n % 2 ? 10 : -4),
          y: me.y + (n % 2 ? 12 : -6) + n * 5,
        },
        spot = safe(b, beside),
        there = to(b, spot, sp, dt, 8);
      // Too scared to come closer: it stands and watches you
      if (there && spot !== beside) b.f = me.x < b.x ? -1 : 1;
      b.lie = there && resting() && (spot === beside || b.fire > 0.6);
      return;
    }
    // Everybody comes home to hear the news
    if (meeting()) return void (b.lie = to(b, safe(b, slot(i)), 120, dt));
    if (strangers(b)) b.waited = S.day;
    const job = task(b);
    if (job !== "track") b.tr = null;
    if (job !== "cook") b.pot = null;
    b.over = job === "guard";
    if (job === "guard") return guard(b, dt);
    if (job === "hunt") {
      // A chase that has already started comes first
      const p = prey
        .filter(ok)
        .sort((a, c) => (a.left === null) - (c.left === null) || dist(a, b) - dist(c, b))[0];
      if (p) return to(b, p, sp * 1.1, dt, 11);
      // Nothing to chase yet, so stay close to whoever is doing the finding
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
      payFor(b, job);
      if (!to(b, { x: S.fire.x + [21, -21, 15, -15][n % 4], y: S.fire.y + (n % 4 < 2 ? 3 : 15) }, 70, dt, 5))
        return;
      b.f = S.fire.x < b.x ? -1 : 1;
      if (!b.pot && S.meat > wolves().filter((w) => w.pot).length) {
        const of = (CFG.townCook * 1.75) / (1 + 0.15 * b.cook);
        b.pot = { left: of, of };
      }
      if (b.pot && (b.pot.left -= dt) <= 0) {
        b.pot = null;
        if (S.meat < 1) return;
        S.meat--;
        gain("cooked", 1);
        pop(b.x, b.y - 18, "+1 cooked", "#ffcf8a");
      }
      return;
    }
    if ((job === "scav" || b.carry) && S.store) {
      if (b.carry) {
        const at = { x: S.store.x + (i % 2 ? 6 : -6), y: S.store.y };
        if (to(b, safe(b, at), sp * 0.8, dt, 24)) putDown(b);
        return;
      }
      const q = nextFind(b, (o) => dist(o, DEN) < CFG.roam && ok(o));
      if (q && payFor(b, job)) {
        if (to(b, q, sp * 0.8, dt, q.stop)) pickUp(b, dt);
        return;
      }
    }
    if (job === "track") {
      if (!b.tr || !trails.includes(b.tr) || !roam(b.tr.marks[b.tr.i])) {
        b.tr =
          prey.length > 3
            ? null
            : trails
                .filter(
                  (t) => t !== me.tr && roam(t.marks[t.i]) && !wolves().some((w) => w !== b && w.tr === t),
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
  // Wolves who followed him into the village. Somebody who's scared of them comes running, the hunter first.
  function runShoo(dt) {
    const here = S.stage === "play" ? wolves().filter((w) => w.job === "follow" && bank(w) === 2) : [];
    for (const w of wolves()) w.here = here.includes(w) ? (w.here || 0) + dt : 0;
    const home = workers()
      .filter((p) => bank(p) === 2 && !p.with)
      .sort((a, b) => (b.id === "hunter") - (a.id === "hunter") || dist(a, boy()) - dist(b, boy()));
    // A good look at a collar, once a day
    for (const w of wolves())
      if ((w.collar || w.dog) && bank(w) === 2 && sky() === "light")
        for (const p of S.people)
          if (p.seen !== S.day && dist(p.id === "man" ? MAN : p, w) < 95) {
            p.seen = S.day;
            p.trust = Math.min(100, p.trust + CFG.seenTrust);
            pop(
              p.id === "man" ? MAN.x : p.x,
              (p.id === "man" ? MAN.y : p.y) - 30,
              `+${CFG.seenTrust} trust`,
              "#f2a6cc",
            );
          }
    const shiny = !S.collarSeen && here.find((w) => w.collar && w.here > 1),
      fan = shiny && home.find((p) => p.trust < CFG.together && dist(p, shiny) < 130);
    if (fan) {
      S.collarSeen = true;
      const He2 = He(fan);
      return talk(
        nameOf(fan),
        `${He2} comes running, already screaming. Then ${He2.toLowerCase()} sees the collar.\n\n${He2} stops. ${He2} squints at it. Then ${He2.toLowerCase()} goes to get somebody else to look at it too.`,
        [
          [
            "Stand very still",
            () =>
              talk(
                "The collar works",
                `Nobody is scared of a wolf in a sparkly collar. It can follow you anywhere in the village.\n\nOnce a day, everybody who gets a good look at it trusts wolves ${CFG.seenTrust} more.`,
                [["Keep going", save]],
              ),
          ],
        ],
      );
    }
    if (shoo && (!here.includes(shoo.w) || !home.includes(shoo.p))) shoo = null;
    if (!shoo)
      for (const p of home) {
        const w = here.find((o) => o.here > 1 && !calm(o, p));
        if (!w) continue;
        shoo = { p, w, t: 0 };
        break;
      }
    if (!shoo || dist(shoo.p, shoo.w) > (shoo.t ? 110 : CFG.yellFrom)) return;
    const { p, w } = shoo;
    if (!shoo.t) pop(p.x, p.y - 30, "Cave lupos!", "#ff9b7a");
    shoo.t += dt;
    if (shoo.t < 0.9) return;
    const gone = here.filter((o) => !calm(o, p) && dist(o, p) < 170);
    for (const o of gone) {
      Object.assign(o, { job: "rest", flee: true, lie: false, tr: null });
      pop(o.x, o.y - 18, "!", "#ffe27a");
    }
    shoo = null;
    note(`${nameOf(p)} chased ${gone.length > 1 ? "the wolves" : low(w.name)} out of the village.`);
    if (S.chased) return;
    S.chased = true;
    talk(
      nameOf(p),
      `${He(p)} comes running out of nowhere, waving both arms and screaming.\n\n${gone.length > 1 ? "The wolves are" : w.name + " is"} gone before you can turn around. You can hear something crash through the trees on the other side of the river.`,
      [["Put your hands up", save]],
      { line: ["bewareWolves"] },
    );
  }
  // Guarding the carrots: run at any deer that comes close, and lie next to the field the rest of the night
  function guard(b, dt) {
    const deer = inVillage(b) && raid.filter((d) => !d.off).sort((a, c) => dist(a, b) - dist(c, b))[0];
    if (deer && dist(deer, b) < 190) return to(b, deer, CFG.speed.wolf * 1.1, dt, 10);
    const n = wolves()
        .filter((w) => task(w) === "guard")
        .indexOf(b),
      there = to(b, { x: FIELD.x + 8 - n * 18, y: FIELD.y + 25 }, CFG.speed.wolf * 0.8, dt, 14);
    if (inVillage(b) && dist(b, FIELD) < 60) payFor(b, "guard");
    b.lie = there;
  }
  // The deer walk up from the south after dark, and eat until they're full or something scares them
  function runRaid(dt) {
    const F = S.farm;
    if (!F || !S.farming) return;
    if (F.came !== S.day && S.t > CFG.nightfall + 4) {
      F.came = S.day;
      raid = Array.from({ length: CFG.deer }, (_, i) => ({
        x: FIELD.x - 10 + i * 26,
        y: HH - 8 + i * 14,
        f: 1,
        ate: 0,
        left: 0,
        off: false,
      }));
    }
    for (const d of raid) {
      if ([boy(), ...wolves()].some((o) => dist(o, d) < 46)) d.off = true;
      const at = d.off ? -1 : (d.plot ?? -1);
      if (!d.off && (at < 0 || !F.plots[at])) {
        // The ripest one that nobody else is eating
        const free = plots
          .map((q, i) => ({ i, n: F.plots[i], far: dist(q, d) }))
          .filter((q) => q.n > 0 && !raid.some((o) => o !== d && o.plot === q.i))
          .sort((a, c) => c.n - a.n || a.far - c.far)[0];
        if (!free || d.ate >= CFG.deerEat) d.off = true;
        else d.plot = free.i;
        d.left = 2.5;
      }
      const goal = d.off
          ? { x: FIELD.x + 30, y: HH + 30 }
          : { x: plots[d.plot].x + 6, y: plots[d.plot].y + 3 },
        dx = goal.x - d.x,
        dy = goal.y - d.y,
        far = Math.hypot(dx, dy),
        go = Math.min(far, (d.off ? 125 : 48) * dt);
      d.mv = far > 3;
      if (d.mv) {
        d.x += (dx / far) * go;
        d.y += (dy / far) * go;
        if (Math.abs(dx) > 2) d.f = Math.sign(dx);
        const ox = d.x,
          oy = d.y;
        if (d.y < HH - 12) push(d, blocks());
        if (d.x !== ox || d.y !== oy) {
          const way = around(d, dt);
          d.x -= (dy / far) * go * way;
          d.y += (dx / far) * go * way;
        }
      } else if (!d.off && (d.left -= dt) <= 0) {
        F.plots[d.plot] = 0;
        F.eaten++;
        d.ate++;
      }
    }
    raid = raid.filter((d) => d.y < HH + 20);
  }
  // Learning about fire: they sit across from the boy, and creep closer as they get braver
  function atLesson(b, dt) {
    const me = boy(),
      f = S.fire,
      n = lesson.indexOf(b.id) - (lesson.length - 1) / 2,
      a = Math.atan2(f.y - me.y, f.x - me.x) + n * (lesson.length > 5 ? 0.5 : 0.7),
      far = Math.max(24, keepOff(b, scares()[0]) + 2),
      there = to(b, { x: f.x + Math.cos(a) * far, y: f.y + Math.sin(a) * far }, 110, dt, 6);
    if (there) b.f = f.x < b.x ? -1 : 1;
    b.lie = there && likesFire(b);
  }
  // People walk by themselves, and use the bridge to cross the river
  function personBrain(p, dt) {
    const me = boy(),
      day = sky() === "light",
      at = Math.max(0, workers().indexOf(p)),
      wolf = clash(p),
      job = task(p),
      come = S.helping && p.job === "follow" && !wolf,
      // After dark they'll go anywhere in the village, but no farther than the bridge
      stay = come && !day && !inVillage(me),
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
    p.out = S.helping && day && !p.with && ["hunt", "scav"].includes(job) && canDo(p).includes(job);
    if (p.out) payFor(p, job);
    if ((p.out || p.with) && inForest(p)) p.worked = true;
    // Turning the village's raw meat into meals
    if (job !== "cook" || p.with) p.pot = null;
    else if (!p.pot && day && S.helping && S.town > workers().filter((o) => o.pot).length && payFor(p, job)) {
      const of = (CFG.townCook * 1.75) / (1 + 0.15 * p.cook); // the cook himself takes townCook seconds
      p.pot = { left: of, of };
    }
    const chase = p.with
      ? !p.wait && !resting() && prey.find((o) => o.left !== null && dist(o, me) < 95)
      : p.out && job === "hunt" && prey.find((o) => o.man === p.id && inForest(p));
    const away = (o) => dist(o, DEN) > CFG.manPile[1] + 15;
    let t = homeOf(p),
      stop = 2,
      then = null; // what to do on arriving
    const wolfHere = shoo?.p === p && shoo.w;
    if (wolfHere) {
      t = wolfHere;
      stop = CFG.yellFrom - 14;
      then = () => (p.f = wolfHere.x < p.x ? -1 : 1);
    } else if (p.carry && !p.with) {
      t = { x: STORE.x + 8 - (at % 4) * 8, y: STORE.y + 15 + (at >> 2) * 8 };
      stop = 5;
      then = () => putDown(p);
    } else if (p.pot) {
      t = { x: FIRE.x + [17, -17, 12, -12][at % 4], y: FIRE.y + (at % 4 < 2 ? 3 : 14) };
      then = () => {
        if ((p.pot.left -= dt) > 0) return;
        p.pot = null;
        S.town--;
        gain("townCooked", 1);
      };
    } else if (job === "farm" && day && S.farming && !p.with) {
      // Pick whatever's ripe, and plant whatever's empty
      const i = S.farm.plots.findIndex((n) => n === 3 || n === 0);
      t = i < 0 ? { x: FIELD.x - 36, y: FIELD.y } : { x: plots[i].x + 3, y: plots[i].y + 7 };
      then = () => {
        if (i < 0) return void (p.f = 1);
        p.sn = (p.sn || 0) + dt;
        if (p.sn < CFG.tend) return;
        p.sn = 0;
        if (S.farm.plots[i] === 3) gain("townCarrot", 1);
        S.farm.plots[i] = 1;
      };
    } else if (p.job === "trade") {
      if (S.stall && day) t = { x: S.stall.x, y: S.stall.y - 9 };
    } else if (chase) {
      t = chase;
      stop = 12;
    } else if (p.wait) {
      t = { x: riverX(BR) + RW - 12 - (at % 4) * 9, y: BR + (at % 2 ? 4 : -2) };
      then = () => (p.f = -1);
    } else if (p.with) {
      t = { x: me.x - me.f * (22 + (at % 4) * 14), y: me.y + 9 - (at % 3) * 12 };
      stop = 9;
    } else if (p.out && job === "hunt") {
      // On their own they look for tracks well away from the pile
      if (!trails.includes(p.tr)) {
        const theirs = workers()
          .filter((o) => o !== p)
          .map((o) => o.tr);
        if (p.tr) p.sn = 0;
        p.tr = trails
          .filter((q) => q !== me.tr && !theirs.includes(q) && q.marks.every(away))
          .sort((a, c) => dist(a.marks[a.i], p) - dist(c.marks[c.i], p))[0];
      }
      t = p.tr ? p.tr.marks[p.tr.i] : { x: riverX(BR) - 60 - (at % 5) * 24, y: BR };
      stop = 6;
      then = () => {
        // Nothing out this way? Wait a bit, and something new comes through
        p.sn = (p.sn || 0) + dt * (p.tr ? p.track : 1);
        if (p.sn < (p.tr ? CFG.sniff * 0.6 : 3)) return;
        p.sn = 0;
        if (p.tr) advance(p.tr, p);
        else addTrail(true);
      };
    } else if (p.out) {
      const q = nextFind(p, away);
      t = q || { x: riverX(BR) - 60 - (at % 5) * 24, y: BR };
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
    const dx = t.x - p.x,
      dy = t.y - p.y,
      d = Math.hypot(dx, dy);
    p.mv = d > stop;
    if (!p.mv) {
      if (then) then();
      else if (!p.with && !p.out) p.f = -1;
      return;
    }
    const s = Math.min(
        d,
        CFG.speed.man * (wolfHere ? 1.5 : p.hungry ? 0.7 : 1) * (p.out && job === "scav" ? 0.85 : 1) * dt,
      ),
      nx = p.x + (dx / d) * s,
      ny = p.y + (dy / d) * s;
    if (!wet(nx, p.y)) p.x = nx;
    if (!wet(p.x, ny)) p.y = ny;
    if (Math.abs(dx) > 2) p.f = Math.sign(dx);
    const ox = p.x,
      oy = p.y;
    push(p, p.id === "trader" ? blocks().filter((o) => !o.shop) : blocks()); // he has to get behind his counter
    const bumped = p.x !== ox || p.y !== oy;
    if (bumped) {
      const way = around(p, dt),
        sx = p.x - (dy / d) * s * way,
        sy = p.y + (dx / d) * s * way;
      if (!wet(sx, sy)) {
        p.x = sx;
        p.y = sy;
      }
    }
    // They won't go near the pile
    const pile = dist(p, DEN),
      far = CFG.manPile[p.with ? 0 : 1] + (p.wide || 0);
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
    const hunters = [...S.beings, ...workers().filter((o) => o.with || (o.out && task(o) === "hunt"))].filter(
      (b) =>
        b.human
          ? true
          : b.id === "boy"
            ? !resting()
            : S.stage === "hunt"
              ? b.id === "mid"
              : ["follow", "track", "hunt"].includes(task(b)),
    );
    const near = hunters.filter((b) => dist(b, p) < CFG.reach),
      scare = hunters.filter((b) => dist(b, p) < 78).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (near.length && p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
    near.slice(0, 4).forEach((b) => {
      p.by.add(b);
      p.got += eff(b, "kill") * dt * (b.out ? 2.2 : 1); // people manage by themselves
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
      push(p, blocks());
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
    if (talking || menu || fading || placing) return null;
    const p = inSight()
      .filter((p) => dist(p, me) < CFG.reach + 4)
      .sort((a, b) => dist(a, me) - dist(b, me))[0];
    if (p && !resting())
      return {
        l: "Pounce",
        f: () => {
          if (pounce > 0) return;
          pounce = CFG.pounceWait / strength();
          spend(CFG.cost.pounce);
          p.by.add(me);
          if (p.left === null) p.left = p.script ? 999 : CFG.animals[p.k].time;
          p.got += (1.4 + me.kill * 1.6) * strength();
          me.x += (p.x - me.x) * 0.5;
          me.y += (p.y - me.y) * 0.5;
          pop(p.x, p.y - 14, "!", "#ffd97a");
        },
      };
    if (sitting) return { l: "Get up", f: () => (sitting = false) };
    // Whoever is closest, or the town fire
    const free = (p) => (p.mv || p.out || p.with ? 999 : dist(me, p)),
      near = [
        {
          d: free(person("cook")),
          l: S.helping ? "Talk to the cook" : "Talk to the one by the fire",
          f: cookTalk,
        },
        {
          d: free(hunter()),
          l: "Talk to the " + (S.helping ? "hunter" : S.village ? "angry one" : "stranger"),
          f: hunterTalk,
        },
        ...S.people
          .filter((p) => p.look)
          .map((p) => ({
            // You talk to the trader over the counter
            d: p.id === "trader" && S.stall && dist(p, S.stall) < 14 ? free(p) - 8 : free(p),
            l: "Talk to " + low1(p),
            f: { trader: traderTalk, farmer: farmerTalk }[p.id] || (() => neighbourTalk(p)),
          })),
        ...(S.fill ? [{ d: dist(me, STORE) - 6, l: "Open the storehouse", f: storehouseTalk }] : []),
        {
          d: dist(me, MAN),
          l: "Talk to the " + (S.tasted ? "old man" : "man in the rocking chair"),
          f: manTalk,
        },
        ...(S.townFire
          ? [
              {
                d: dist(me, FIRE) - 4,
                l: S.hearth.ready ? `Take ${S.hearth.ready} cooked meat` : "Use the town fire",
                f: () => useFire(S.hearth),
              },
            ]
          : []),
      ].sort((a, b) => a.d - b.d)[0];
    if (S.arrived && near.d < 30) return near;
    // What you're building comes before any tracks that happen to run past it
    if (working) return { l: "Take a break", f: () => (working = false) };
    if (S.site && dist(S.site, me) < 30)
      return { l: "Build the " + low(RECIPES[S.site.k].name), f: () => (working = true) };
    const t = clear("track") && trails.find((t) => dist(t.marks[t.i], me) < 20);
    if (t)
      return { l: canTell(t.k) ? `Follow the ${t.k} tracks` : "Look at the tracks", f: () => advance(t, me) };
    if (S.stage === "ask" && dist(by("old"), me) < 30) return { l: "Talk to the old wolf", f: askOld };
    const bush = bushes.findIndex((q, i) => !bare(i) && dist(q, me) < 24);
    if (bush >= 0 && (S.stage === "berries" || S.stage === "play"))
      return { l: "Pick berries", f: () => pickBerries(bush) };
    if (S.stage !== "play") return null;
    {
      const b = sticks.find((q) => dist(q, me) < 18);
      if (b)
        return {
          l: "Pick up the branch",
          f: () => {
            sticks.splice(sticks.indexOf(b), 1);
            gain("branch", 1);
            scavenge(CFG.cost.pick);
            pop(b.x, b.y - 8, "+1 branch", "#e0b98a");
          },
        };
      const k = rocks.findIndex((q, i) => leftIn(i).length && dist(q, me) < 26);
      if (k >= 0) return { l: "Search the stones", f: () => searchStones(k) };
    }
    if (S.store && dist(S.store, me) < 32) return { l: "Look at the stockpile", f: storeTalk };
    if (S.fire && dist(S.fire, me) < 28)
      return {
        l: S.fire.ready ? `Take ${S.fire.ready} cooked meat` : "Use the fire",
        f: () => useFire(S.fire),
      };
    const lamp = S.lamps.find((l) => dist(l, me) < 20);
    if (lamp)
      return {
        l: "Pick up the lantern",
        f: () => {
          S.lamps = S.lamps.filter((l) => l !== lamp);
          S.lantern++;
        },
      };
    // Nothing else while you're on the move or chasing something
    if (me.mv || inSight().some((p) => p.left !== null && p.by.has(me))) return null;
    if (chop) return { l: "Stop chopping", f: () => (chop = null) };
    // Never fall asleep with an animal in sight
    if (!inSight().some((p) => dist(p, me) < 170)) {
      const hut = S.huts.find((h) => !h.who && Math.hypot(h.x - me.x, h.y + 8 - me.y) < 24);
      if (hut) return { l: "Sleep inside", f: () => sleepTalk(hut) };
      if (atPile()) return { l: "Sleep", f: () => sleepTalk() };
    }
    if (S.axe) {
      const i = trees.findIndex((t, n) => !t.gone && S.cut[n] !== S.day && dist(t, me) < 19);
      if (i >= 0) return { l: "Chop down the tree", f: () => (chop = { i, t: 0 }) };
    }
    return null;
  }
  // The closest wolf, or anyone walking with you, has its own button too. It opens the same menu as a click.
  const lookAt = () => {
    if (S.stage !== "play" || talking || menu || fading || placing || resting()) return null;
    const near = [...wolves(), ...workers().filter((p) => p.with)].filter((w) => dist(w, boy()) < 26);
    return near.sort((a, b) => dist(a, boy()) - dist(b, boy()))[0] || null;
  };
  function look() {
    openWho(lookAt());
  }

  // ---------- Scavenging ----------
  // Every bush and stone deposit gives each thing once a day
  const leftIn = (i, b = boy()) =>
    Object.keys(CFG.perRock).filter((k) =>
      k === "flint" ? !b.human && b.scav >= CFG.flintLevel && S.flinted[i] !== S.day : S.mined[i] !== S.day,
    );
  function scavenge(cost) {
    const me = boy(),
      was = me.scav;
    spend(cost);
    grow(me, "scav", 0.16);
    teach("scav");
    if (was < CFG.flintLevel && me.scav >= CFG.flintLevel)
      note("Scavenging 2. You can spot flint in the stone deposits now, even ones you already searched.");
  }
  function pickBerries(i) {
    S.picked[i] = S.day;
    gain("berries", CFG.perBush);
    pop(bushes[i].x, bushes[i].y - 14, `+${CFG.perBush} berries`, "#ff9db0");
    if (boy().scav) return scavenge(CFG.cost.pick);
    boy().scav = 1;
    note("You learned to scavenge.");
  }
  function searchStones(i) {
    const found = leftIn(i);
    for (const k of found) {
      gain(k, CFG.perRock[k]);
      (k === "flint" ? S.flinted : S.mined)[i] = S.day;
    }
    pop(
      rocks[i].x,
      rocks[i].y - 14,
      list(Object.fromEntries(found.map((k) => [k, CFG.perRock[k]])), "+"),
      "#d5dee2",
    );
    scavenge(CFG.cost.stones);
  }
  const atPile = () => Math.hypot(boy().x - DEN.x, (boy().y - DEN.y) * 1.4) < 52;

  // The panel (F), crafting (C) and the log (L) open anywhere, and pause the game
  const canMenu = () => S.stage === "play" && !talking && !menu && !fading && !placing;
  function openMenu(which) {
    if (!canMenu()) return;
    menu = which;
    working = false;
    openedAt = performance.now();
    keys = {};
    stick = null;
    emit();
  }
  function closeMenu() {
    if (!menu) return;
    const next = menu === "report" && afterReport;
    menu = null;
    if (next) {
      afterReport = null;
      next();
    }
    save();
    emit();
  }
  const setTab = (id) => {
    tab = id;
    emit();
  };
  // Show or hide a side panel
  const toggle = (id) => {
    // Today goes from the wolf half to the human half, then closes
    S.view[id] = id === "today" ? ({ wolf: "human", human: false }[S.view.today] ?? "wolf") : !S.view[id];
    emit();
  };
  function setJob(id, job) {
    const b = by(id) || S.people.find((p) => p.id === id);
    if (b && !b.human && !b.dog && deaf()) return toast("The wolves don't understand you.");
    if (b && !b.human && !S.payKnown) return; // they've never heard of jobs
    if (b && id !== "boy") {
      if (b.carry && job !== "scav") putDown(b);
      b.job = job;
      b.tr = null;
      b.sn = 0;
      b.goal = b.pot = null;
      if (menu === "who") {
        // Picked from someone's own menu, so go straight back to the game
        pop(b.x, b.y - (b.human ? 28 : 18), b.human && job === "rest" ? "Home" : JOBS[job], "#8fd07a");
        closeMenu();
      }
      emit();
    }
  }

  const howlOk = () => S.open && !talking && !menu && !placing && !S.howled && S.t >= CFG.evening;
  function howl() {
    if (!howlOk()) return;
    S.howled = true;
    howlT = 3;
    wolves().forEach((w) => pop(w.x, w.y - 20, "awoo", "#cdd5ff"));
    const first = S.helping && !S.townHowl && inVillage(boy());
    if (S.townHowl || first) S.people.forEach((p) => pop(p.x, p.y - 28, "awoo", "#ffe0b8"));
    if (first) {
      S.townHowl = true;
      return talk(
        "The village",
        "Everybody stops what they're doing. Across the river, the pack answers you.\n\nThen the old man howls from his chair. It's the worst one you've ever heard.",
        [
          [
            "Howl with him",
            () =>
              talk(
                "You taught the village to howl",
                `From now on, when the pack howls at night, the village howls back. It's +${CFG.villageComfort.howl} comfort for everyone over there, and it makes them a little wilder.`,
                [["One more time", save]],
              ),
          ],
        ],
      );
    }
    toast(
      S.townHowl
        ? "You howled together, and the village howled back."
        : "You howled together. Something far off howled back.",
    );
    emit();
  }

  // ---------- Days ----------
  // Sleeping in daylight skips to nightfall. Sleeping any later skips to morning.
  // The time really passes, so everyone keeps working while you sleep.
  function sleepTalk(hut = null) {
    const nap = sky() === "light",
      left = nap || !S.comfort ? [] : today().mine.filter((x) => !x.done && !x.tonight);
    talk(
      (nap ? "Sleep until dark?" : "Sleep until morning?") + (hut ? " In here?" : ""),
      hut && !nap
        ? "It's warm, and nobody's tail is in your mouth. The wolves will wonder where you are."
        : left.length
          ? "Still on today's list: " + left.map((x) => low(x.label)).join(", ") + "."
          : "",
      [
        ["Sleep", () => sleep(hut)],
        ["Not yet", null],
      ],
      { guard: 700 },
    );
  }
  function sleep(hut = null) {
    const nap = sky() === "light",
      day = S.day,
      meat = S.meat;
    fading = lying = true;
    sitting = working = false;
    chop = null;
    inside = hut;
    // Anyone who's with you goes home, or the wolves wouldn't sleep
    for (const p of workers()) if (p.with) Object.assign(p, homeOf(p), { with: false, mv: false, f: -1 });
    keys = {};
    stick = null;
    emit();
    later(() => {
      fading = false;
      while (!talking && !menu && S.day === day && !(nap && S.t >= CFG.nightfall)) step(0.05);
      lying = false;
      inside = null;
      floats = [];
      if (nap && !talking) {
        const got = S.meat - meat;
        toasts = [];
        told = "dark";
        S.energy = Math.min(CFG.energy, S.energy + CFG.nap);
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
    if (told && now === "dusk")
      toast(ateAny() ? "It's getting dark." : "It's getting dark, and you haven't eaten today.");
    if (told && now === "dark") {
      toast("It's dark. You can sleep in the pile until morning.");
      if (!S.nightTold && !(clear("track") && clear("kill"))) {
        S.nightTold = true;
        note("You can't see tracks or animals in the dark yet. The wolves can still smell them.");
      }
    }
    told = now;
  }
  // The forest comfort that brings the next wolf, if there's one left to come
  const nextWolf = () =>
    S.home && S.beings.length < CFG.maxPack && S.came < NEW.length ? CFG.arrivals[S.came] : null;
  // Today's list: what will count in the morning, and what's done so far
  function today() {
    const pack = wolves(),
      n = pack.length,
      a = CFG.wolfHalf,
      b = CFG.humanHalf,
      c = CFG.wolfComfort,
      food = S.meat + S.cooked,
      used = pack.filter(likesFire).length,
      pets = pack.filter((w) => w.petted).length,
      out = pack.filter((w, i) => scared(w, i + 1)).length,
      berries = S.eaten.berries || 0;
    return {
      mine: [
        {
          label: `Eat 1 meat or ${CFG.berryMeal} berries`,
          more: !ateMeal() && berries ? `${berries} of ${CFG.berryMeal}` : "",
          done: ateMeal(),
          worth: a.meal,
        },
        { label: "Track or hunt", done: boy().worked, worth: a.hunt },
        { label: "Howl after sunset", done: S.howled, worth: a.howl },
        { label: "Sleep in the pile", tonight: true, worth: a.pile },
        { label: "Eat a cooked meal", human: true, done: !!S.eaten.cooked, worth: b.cooked },
        {
          label: "Sleep by a fire (or inside)",
          human: true,
          tonight: true,
          more: S.fire && !nearFire() ? "Your fire is too far from the pile" : "",
          worth: b.fire,
        },
      ],
      pack: S.home
        ? [
            {
              label: "Meat for every wolf",
              more: `${Math.min(food, n)} of ${n}`,
              done: food >= n,
              worth: c.meal * n,
            },
            { label: "The pack catches something", done: S.caught, worth: c.hunt * n },
            { label: "Howl together", done: S.howled, worth: c.howl * n },
            {
              label: "Everyone sleeps in the pile",
              more: out ? `${out} too scared of the fire` : "",
              tonight: true,
              worth: c.pile * n,
            },
            { label: "Pet each wolf", more: `${pets} of ${n}`, done: pets === n, worth: c.pet * n },
            ...(S.fire
              ? [
                  {
                    label: "Used to the fire",
                    more: `${used} of ${n}`,
                    done: used === n && nearFire(),
                    worth: c.fire * n,
                  },
                ]
              : []),
          ]
        : [],
    };
  }
  // Morning comes whether or not you slept. The pile only comforts you if you were in it.
  function dawn(slept) {
    const pack = wolves(),
      lamp = nearLamp(),
      flame = !!nearFire(),
      lit = flame || lamp,
      indoors = slept && !!inside,
      inPile = slept && !indoors,
      c = CFG.wolfComfort,
      a = CFG.wolfHalf,
      b = CFG.humanHalf,
      yes = (ok, worth) => (ok ? worth : 0);
    // Work out who sleeps where before anybody moves
    const out = pack.map((w, i) => scared(w, i + 1));
    // The wolves eat together. The boy feeds himself.
    let fed = 0;
    for (const w of pack) {
      const ate = ["meat", "cooked"].find((k) => S[k] >= 1);
      if (ate) S[ate]--;
      if (ate) fed++;
      w.hungry = !ate;
    }
    pack.forEach((w, i) => {
      w.last = {
        meal: yes(!w.hungry, c.meal),
        pile: yes(!out[i], c.pile),
        howl: yes(S.howled, c.howl),
        hunt: yes(S.caught, c.hunt),
        fire: yes(lamp || (flame && likesFire(w)), c.fire),
        pet: yes(w.petted, c.pet),
        treat: yes(w.treated, c.treat),
        collar: yes(w.collar, c.collar),
      };
    });
    S.mine = {
      meal: yes(ateMeal(), a.meal),
      pile: yes(inPile, a.pile),
      howl: yes(S.howled, a.howl),
      hunt: yes(boy().worked, a.hunt),
      cooked: yes(S.comfort && S.eaten.cooked, b.cooked),
      fire: yes(S.comfort && (indoors || (S.fireWarm && (slept ? lit : sitting))), b.fire),
    };
    const ate = ateAny();
    S.missed = ate ? 0 : S.missed + 1;
    if (slept) S.energy = Math.max(S.energy, ate ? CFG.energy : CFG.energy / 2);
    // The village eats from its own stockpile
    let villageFed = 0;
    if (S.helping)
      for (const p of S.people) {
        p.hungry = S.townCooked < 1 && S.townBerries < CFG.berryMeal;
        if (p.hungry) continue;
        if (S.townCooked >= 1) S.townCooked--;
        else S.townBerries -= CFG.berryMeal;
        villageFed++;
      }
    const carrots = S.people.map((p) => !p.hungry && S.townCarrot > 0 && !!S.townCarrot--);
    // What yesterday did to everyone: a little wilder, or a little tamer
    const w3 = CFG.wild;
    shift(
      boy(),
      yes(inPile, w3.boy.pile) +
        yes(indoors, w3.boy.inside) +
        yes(S.howled, w3.boy.howl) +
        yes(boy().worked, w3.boy.hunt),
    );
    for (const w of pack)
      shift(
        w,
        yes(w.worked && !w.dog, w3.wolf.hunt) + yes(S.howled, w3.wolf.howl) + yes(w.collar, w3.wolf.collar),
      );
    for (const p of S.people)
      shift(
        p,
        (p.worked ? w3.person.forest : w3.person.village) + yes(S.howled && S.townHowl, w3.person.howl),
      );
    // How the carrots did
    const F = S.farm,
      kept = F && !F.eaten && F.came === S.day && pack.some((w) => w.hen === S.day);
    if (F?.eaten) S.news.push(`Something ate ${F.eaten} of the carrots in the night.`);
    if (kept) {
      S.news.push(
        "A wolf kept the deer off the carrots. Everyone in the village trusts wolves a little more.",
      );
      for (const p of S.people) p.trust = Math.min(100, p.trust + CFG.guardTrust);
      for (const w of pack.filter((o) => o.hen === S.day))
        for (const p of workers()) w.knows[p.id] = Math.min(100, (w.knows[p.id] || 0) + CFG.guardTrust);
    }
    if (F && S.farming) {
      F.plots = F.plots.map((n) => (n ? Math.min(3, n + 1) : 0));
      if (F.hens > 1) F.hens = Math.min(CFG.hensMax, F.hens + 1);
    }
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
      S.news.push(n === 1 ? "One wolf slept away from the fire." : `${n} wolves slept away from the fire.`);
    }
    // Nobody got hurt out there, so both sides relax a little
    if (S.taught)
      for (const p of workers().filter((o) => o.worked)) {
        p.trust = Math.min(100, p.trust + CFG.safeDay);
        for (const w of pack) w.knows[p.id] = Math.min(100, (w.knows[p.id] || 0) + CFG.safeDay);
        S.news.push(
          `${p.name} came home safe. ${He(p)} trusts wolves ${p.trust} of 100, and the wolves know ${his(p)} smell a little better.`,
        );
      }
    // Somebody new
    let joined = null;
    if (slept && nextWolf() && forestTotal() >= nextWolf()) {
      const n = NEW[S.came++];
      joined = n[0];
      S.news.push(joined + " joined the pack.");
      S.beings.push(being("new" + S.came, n[0], n[1], n[2], "rest"));
    }
    // The village's comfort, and who hears about it
    const vc = CFG.villageComfort,
      came = [];
    S.people.forEach((p, i) => {
      p.last = {
        meal: yes(!p.hungry, vc.meal),
        home: yes(housed(p), vc.home),
        store: yes(stored() >= CFG.storeNight, vc.store),
        howl: yes(S.howled && S.townHowl, vc.howl),
        carrot: yes(carrots[i], vc.carrot),
      };
    });
    // The farmer won't live next to people who are scared of wolves
    const farmer =
      S.traderMet && !person("farmer") && (brave()?.trust || 0) >= CFG.farmTrust
        ? arrive(
            being("farmer", "The farmer", 0, 0, "farm", {
              human: true,
              own: "farm",
              wild: 0,
              she: true,
              trust: CFG.farmTrust,
              look: FARMER_LOOK,
            }),
          )
        : null;
    if (farmer) {
      S.farm = { plots: plots.map(() => 3), hens: CFG.hens, seen: false, came: 0, eaten: 0, first: false };
      came.push(farmer);
    }
    if (S.full && !person("trader")) {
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
    } else if (
      S.full &&
      !farmer &&
      S.people.length < CFG.peopleMax &&
      villageTotal() >= villageNeed() &&
      S.people.every(housed)
    )
      came.push(arrive(stranger()));
    const strangers = came.filter(Boolean);
    for (const p of strangers) S.news.push(`${p.name} put up a tent in the village.`);
    report = morning({ slept, fed, packSize: pack.length, villageFed, joined });
    // A new day: everything grows back
    S.day++;
    S.t = 0;
    S.howled = S.caught = false;
    S.purse = CFG.purse;
    S.eaten = {};
    S.got = {};
    S.brought = {};
    S.pay = { pack: 0, town: 0 };
    S.news = [];
    raid = [];
    const lost = F?.eaten || 0;
    if (F) F.eaten = 0;
    for (const x of [...S.beings, ...S.people]) {
      x.worked = x.petted = x.treated = false;
      x.goal = null;
    }
    sticks = [];
    fillSticks();
    while (trails.length < CFG.trails && addTrail());
    told = "light";
    toasts = [];
    if (slept) {
      for (const x of S.beings) x.tr = null;
      prey = [];
      const at = inside && { x: inside.x, y: inside.y + 12 };
      home();
      if (at) Object.assign(boy(), at);
    }
    moveIn();
    S.start = snapshot();
    S.history.push([S.day, slept ? "You woke up." : "The sun came up. You never slept."]);
    if (farmer)
      afterReport = () =>
        talk(
          "Somebody from the city",
          "There's a woman kneeling next to the carrots, and she's tasting the dirt.\n\nShe brought four chickens.",
          [["Go and see", save]],
        );
    else if (lost && !F.seen)
      afterReport = () => {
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
                  "You'd know them anywhere. There were at least three, and they weren't in a hurry.\n\nNobody over there is awake at night.",
                  [["Look across the river", save]],
                ),
            ],
          ],
        );
      };
    else if (kept && !F.first)
      afterReport = () => {
        F.first = true;
        talk(
          "The farmer",
          `Every carrot is still there. So is ${low(pack.find((w) => w.hen === S.day - 1)?.name || "the wolf")}, asleep in the middle of them.\n\nShe looks at that for a long time. Then she starts planting around it.`,
          [["Leave them to it", save]],
        );
      };
    else if (strangers.length > 1)
      afterReport = () =>
        talk(
          "Two tents in the village",
          "Word got around. There are two tents near the fire, and somebody is already eating.\n\nOne of them is dressed in purple. He waves at you like you owe him something.",
          [["Go and see", save]],
        );
    else if (joined && S.came === 1)
      afterReport = () =>
        talk(
          "Somebody new",
          `A wolf you've never seen is lying at the edge of the clearing.\n\n"You all looked comfortable," says ${low(joined)}. "Is there room?"`,
          [["Make room in the pile", save]],
        );
    menu = "report";
    keys = {};
    stick = null;
    openedAt = performance.now();
    save();
    emit();
  }
  // Everything the morning screen shows about yesterday
  function morning({ slept, fed, packSize, villageFed, joined }) {
    const start = S.start || {},
      was = start.skills || [],
      lived = S.people.filter((p) => p.last), // not the ones who only just got here
      row = (k) => {
        const from = start[k] ?? S[k],
          got = S.got[k] || 0;
        return { id: k, name: THINGS[k], from, got, used: from + got - S[k], now: S[k] };
      },
      SK = { track: "Tracking", kill: "Hunting", scav: "Scavenging", cook: "Cooking", teach: "Teaching" },
      ate = Object.entries(S.eaten).map(([k, n]) => some(k, n));
    return {
      day: S.day,
      slept,
      things: ["copper", "berries", "meat", "cooked", "branch", "stone", "flint", "log", "board"]
        .map(row)
        .filter((x) => x.from || x.got || x.now),
      ate: [
        ate.length ? `You ate ${ate.join(" and ")}.` : "You didn't eat.",
        fed === packSize
          ? `All ${packSize} wolves ate, one meat each.`
          : `${fed ? `Only ${fed} of ${packSize} wolves ate. The others are` : "None of the wolves ate. They're"} hungry, so they'll be half as quick today.`,
        ...(S.pay.pack ? [`You paid ${S.pay.pack} meat for extra jobs.`] : []),
      ],
      mine: S.comfort ? { wolf: wolfHalf(), human: humanHalf(), parts: myParts() } : null,
      wild: S.comfort ? { from: Math.round(was[0]?.wild ?? 100), to: boy().wild } : null,
      forest: S.home
        ? {
            total: forestTotal(),
            next: joined ? null : nextWolf(),
            who: [
              { name: "You (wolf half)", have: wolfHalf(), why: why({ ...S.mine, fire: 0 }, WOLF_WHY) },
              ...wolves()
                .filter((w) => w.last)
                .map((w) => ({ name: w.name, have: sum(w.last), why: why(w.last, WOLF_WHY) })),
            ],
          }
        : null,
      village: S.helping
        ? {
            things: ["town", "townCooked", "townCarrot", "townBerries", "townBranch", "townStone"]
              .map(row)
              .filter((x, i) => i < 2 || x.from || x.got || x.now),
            text:
              (villageFed === lived.length
                ? "Everyone in the village ate."
                : `Only ${villageFed} of ${lived.length} people ate. The village needs more food.`) +
              (S.pay.town ? ` Extra jobs cost ${S.pay.town} meat.` : ""),
            total: S.fill ? villageTotal() : null,
            who: S.fill
              ? lived.map((p) => ({
                  name: p.name,
                  have: personTotal(p),
                  why: why(p.last, TOWN_WHY),
                }))
              : [],
          }
        : null,
      skills: [...S.beings, ...S.people].flatMap((x) => {
        const old = was.find((o) => o.id === x.id);
        if (!old) return [];
        return Object.keys(SK)
          .filter((k) => (x[k] || 0) - (old[k] || 0) >= 0.05)
          .map((k) => ({ name: x.name, skill: SK[k], from: fmt(old[k] || 0), to: fmt(x[k]) }));
      }),
      brought: [...S.beings, ...S.people]
        .filter((x) => S.brought[x.id])
        .map((x) => [x.name, list(S.brought[x.id])]),
      news: S.news,
    };
  }
  // Where comfort came from, in a few words
  const WOLF_WHY = {
    meal: "ate",
    pile: "pile",
    howl: "howled",
    hunt: "hunt",
    fire: "fire",
    pet: "petted",
    treat: "treat",
    collar: "collar",
  };
  const TOWN_WHY = {
    meal: "ate",
    home: "has a home",
    store: "storehouse half full",
    howl: "howled",
    carrot: "carrot",
  };
  const why = (parts, names) =>
    Object.keys(names)
      .filter((k) => parts[k])
      .map((k) => `${names[k]} +${parts[k]}`)
      .join(", ") || "nothing";
  const myParts = () => [
    ["Ate a meal", S.mine.meal, CFG.wolfHalf.meal],
    ["Slept in the pile", S.mine.pile, CFG.wolfHalf.pile],
    ["Howled", S.mine.howl, CFG.wolfHalf.howl],
    ["Tracked or hunted", S.mine.hunt, CFG.wolfHalf.hunt],
    ["Ate a cooked meal", S.mine.cooked, CFG.humanHalf.cooked, true],
    ["Slept by a fire (or inside)", S.mine.fire, CFG.humanHalf.fire, true],
  ];

  // ---------- Every frame ----------
  function step(dt) {
    clock += dt;
    if (placing) {
      const v = 70 * dt;
      moveSpot(
        placing.x + ((keys.r ? v : 0) - (keys.l ? v : 0)),
        placing.y + ((keys.d ? v : 0) - (keys.u ? v : 0)),
      );
    }
    if (scene && !talking && !menu && !fading && !placing) {
      const next = scene;
      scene = null;
      return next();
    }
    if (talking || menu || fading || placing) return;
    const me = boy();
    // Once everyone's at the pile, tell them the news. Nobody waits forever for one slow wolf.
    if (meeting() && dist(me, DEN) < 48) {
      gather += dt;
      if (gather > 10 || wolves().every((w) => dist(w, me) < 100)) return topic()();
    } else gather = 0;
    // The village has a storehouse. After he's seen that, a wolf gives him the idea for the forest.
    if (S.payKnown && !S.stockKnown && !resting() && inForest(me)) {
      const w = wolves().find((o) => o.scav >= 1 && dist(o, me) < 90);
      if (w) return stockTalk(w);
    }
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
    me.mv = !!(vx || vy);
    if (working && !me.mv) build(dt);
    if (chop && !me.mv) chopping(dt);
    if (me.mv) {
      lying = sitting = working = false;
      chop = null;
      const d = Math.hypot(vx, vy),
        s = CFG.speed.boy * strength() * dt,
        nx = me.x + (vx / d) * s,
        ny = me.y + (vy / d) * s;
      if (!wet(nx, me.y)) me.x = nx;
      if (!wet(me.x, ny)) me.y = ny;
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
        if (!wet(sx, sy)) {
          me.x = sx;
          me.y = sy;
        }
      }
      for (const h of [...homes, ...S.huts])
        if (Math.abs(me.x - h.x) < (h.i === undefined ? 24 : 31) && me.y > h.y - 24 && me.y < h.y + 4) {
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
    // What you're cooking, here or in the village
    const fire = S.fire;
    for (const f of [fire, S.hearth])
      if (f && f.n && (f.left -= dt) <= 0) {
        f.ready += f.n;
        f.n = 0;
        toast(f === fire ? "The meat on your fire is cooked." : "Your meat on the town fire is cooked.");
      }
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
    // Wolves back away from whatever they don't trust yet
    for (const scare of scares())
      for (const w of wolves()) {
        const d = dist(w, scare),
          far = keepOff(w, scare);
        if (d >= far || d === 0) continue;
        const go = Math.min(far - d, 130 * dt);
        w.x += ((w.x - scare.x) / d) * go;
        w.y += ((w.y - scare.y) / d) * go;
        if (!w.over && !inVillage(w)) w.x = Math.min(w.x, riverX(w.y) - 10);
        w.mv = true;
        w.lie = false;
      }
    runShoo(dt);
    if (talking) return;
    [...workers(), ...S.people.filter((p) => p.id === "trader")].forEach((p) => personBrain(p, dt));
    if (talking) return;
    [...prey].forEach((p) => runPrey(p, dt));
    runRaid(dt);
    // Teaching by the fire
    if (!sitting || !fire) lesson = null;
    if (lesson) {
      const scare = scares()[0];
      for (const w of lesson.map(by))
        if (!likesFire(w) && dist(w, fire) < keepOff(w, scare) + 40) warmUp(w, dt);
      if (lesson.map(by).every(likesFire)) lesson = null;
      if (talking) return;
    }
    const p = by("pup");
    if (S.stage === "play" && !S.pup && p.track >= 1 && p.kill >= 1) {
      S.pup = true;
      gain("meat", 1);
      S.news.push("The pup caught his first rabbit.");
      talk(
        "The pup's first catch",
        "The pup is dragging a rabbit home and tripping over it the whole way.\n\nHe drops it at your feet.",
        [
          [
            "Tell him he did well",
            () => {
              S.arrived = true;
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
    const h = hunter();
    if (S.helping && !S.taught && h.track >= 1 && h.kill >= 1) {
      S.taught = true;
      S.news.push("The hunter can hunt by himself.");
      talk(
        "The hunter",
        "He carries this one himself. He doesn't look back to check if you're watching.",
        [
          [
            "Watch him anyway",
            () => {
              h.job = "hunt";
              talk(
                "You changed the forest",
                `The hunter goes out by day now, and he's always home before dark.\n\nThe wolves smell him in the trees, so they'll wait for night. They need ${CFG.nightNose} in tracking or hunting to do it in the dark.`,
                [["Keep going", save]],
              );
            },
          ],
        ],
        { line: ["thanks"] },
      );
    }
    if (S.fill && !S.full && stored() >= CFG.storeGoal) {
      S.full = true;
      note("The storehouse is full.");
      talk(
        "A full storehouse",
        "There's no room left. The cook keeps opening the door just to look at it.\n\nThe old man has stopped rocking. He's smiling at the road.",
        [["Look down the road", save]],
      );
    }
    if (S.comfort && !S.home && !lying && dist(me, DEN) < 48) homeTalk();
  }
  function stockGoals() {
    const out = [],
      add = (title, text) => out.push([title, text]);
    const pile = RECIPES.stock.needs;
    if (S.stockKnown && !S.store && S.site?.k !== "stock")
      add(
        "Build a stockpile",
        S.branch >= pile.branch && S.stone >= pile.stone
          ? "Press C to craft it. Close to the pile is best."
          : `Branches ${S.branch} of ${pile.branch}, stones ${S.stone} of ${pile.stone}.`,
      );
    if (S.store && S.payKnown && !wolves().some((w) => w.job === "scav"))
      add(
        "Fill the stockpile",
        `Click on a wolf and give it the Scavenge job. That costs ${CFG.pay} meat a day.`,
      );
    return out;
  }
  // The quests on the left. There can be a few at once.
  function goals() {
    const p = by("pup"),
      l = S.stage;
    if (l === "wake") return [];
    if (l === "berries")
      return [
        S.berries
          ? ["Eat some berries", "Press Q."]
          : [
              "Find some breakfast",
              "Walk with WASD. Raspberry bushes grow around the clearing. Walk up to one and press Space.",
            ],
      ];
    if (l === "lead")
      return [["Follow the old wolf", "He'll wait by the tracks. Look at each set to find the next."]];
    if (l === "hunt") return [["Help catch the deer", "Stay close to it and pounce."]];
    if (l === "ask") return [["Talk to the old wolf", "He never came near the deer."]];
    if (!S.pup)
      return [
        [
          "Teach the pup",
          `He learns what you do while he follows you. Tracking ${fmt(Math.min(1, p.track))} of 1, hunting ${fmt(Math.min(1, p.kill))} of 1.${clear("track") ? "" : " It's too dark to see any tracks, so wait for morning."}`,
        ],
        ...stockGoals(),
      ];
    if (!S.village)
      return [["Smoke across the river", "Follow the path east and cross the bridge."], ...stockGoals()];
    const out = [],
      add = (title, text) => out.push([title, text]),
      me = boy(),
      h = hunter(),
      need = RECIPES.fire.needs;
    if (!S.helping)
      add(
        "The angry one",
        S.asked.hunter === S.day
          ? "You can ask him about another phrase tomorrow."
          : "Work out what he's asking for, one phrase a day.",
      );
    else if (!S.taught) {
      if (!S.payKnown)
        add("Tell the wolves about jobs", "They do whatever they want. Take the idea home to the pile.");
      add(
        "Teach the hunter",
        (clash(h)
          ? "He won't come while a wolf is following you. " +
            (S.payKnown ? "Give it another job first. " : "The wolves need to hear about jobs first. ")
          : h.with
            ? ""
            : sky() === "light"
              ? "Go and get him from the village, then track and hunt together. "
              : "He only goes out during the day. ") +
          `Tracking ${fmt(Math.min(1, h.track))} of 1, hunting ${fmt(Math.min(1, h.kill))} of 1.`,
      );
    }
    if (S.helping && !S.townFire)
      add("Something smells good", "Bring the cook a raw meat, and say what the hunter taught you to say.");
    else if (S.townFire && !S.tasted) add("Your turn to cook", "Cook a raw meat on the town fire.");
    if (S.tasted && !S.comfort) add("The man in the rocking chair", "He's patting the step beside him.");
    if (S.comfort && !S.home) add("Bring it home", "Tell the pack what the old man showed you.");
    if (S.tasted && !S.fireKnown)
      add(
        S.given >= CFG.teachFireAfter ? "The cook is waving at you" : "Keep cooking",
        S.given >= CFG.teachFireAfter
          ? "Go and see what he wants."
          : `${S.given} of ${CFG.teachFireAfter} cooked on the town fire.`,
      );
    // Teaching everyone else
    const helpers = workers();
    if (S.tasted && !S.stockKnown) {
      const best = [...wolves()].sort((a, b) => b.scav - a.scav)[0];
      add(
        "Teach a wolf to scavenge",
        `Have one follow you while you pick things up.${best.scav ? ` ${best.name} is at ${fmt(best.scav)} of 1.` : ""}`,
      );
    }
    if (S.taught && !helpers.some((o) => (o.id !== "cook" && o.cook >= 1) || o.scav >= 1))
      add("People learn by watching too", "Cook or pick things up while the hunter is following you.");
    out.push(...stockGoals());
    if (S.site) add("Finish your " + low(RECIPES[S.site.k].name), "Walk up to it and press Space.");
    if (S.fireKnown && !S.fire && S.site?.k !== "fire")
      if (Object.entries(need).every(([k, n]) => S[k] >= n))
        add("Build your fire", "Press C to craft it. It keeps you warm at night if it's close to the pile.");
      else
        add(
          "Gather for a fire",
          `Branches ${S.branch} of ${need.branch}, under the trees. Stones ${S.stone} of ${need.stone} and flint ${S.flint} of ${need.flint}, from the stone deposits.` +
            (me.scav < CFG.flintLevel
              ? ` You'll spot flint when scavenging reaches ${CFG.flintLevel}. It's ${fmt(me.scav)} now.`
              : ""),
        );
    if (deaf())
      out.unshift([
        "The wolves can't understand you",
        `Sleep in the pile, howl and hunt until you're ${CFG.deaf} wild. You're at ${me.wild}.`,
      ]);
    // Growing the village
    const list2 = (k) =>
      Object.entries(RECIPES[k].needs)
        .map(([m, n]) => `${low(THINGS[m])} ${Math.min(n, have(k, m))} of ${n}`)
        .join(", ");
    if (S.home && S.taught && !S.fill)
      add("The old man again", "He's looking at the storehouse and sighing.");
    if (S.fill && !S.full)
      add(
        "Fill the storehouse",
        `${stored()} of ${CFG.storeGoal} meat, raw or cooked. The village eats ${S.people.length} a day. You can put your own in.`,
      );
    if (S.full && !person("trader")) add("Word gets around", "Somebody might show up by morning.");
    if (person("trader")) {
      const tents2 = S.people.filter((p) => p.tent !== null),
        waiting =
          tents2.length > 1 ? `${tents2.length} people are` : tents2.length ? `${tents2[0].name} is` : "";
      if (!S.traderMet) add("The man in purple", "He's waiting next to his tent in the village.");
      else if (!S.axe) add("They need huts", "The old man knows something about that.");
      else if (waiting && S.site?.k !== "hut")
        add(
          "Build a hut",
          enough("hut")
            ? `${waiting} sleeping in a tent. Press C and find a spot in the village.`
            : `${waiting} sleeping in a tent. You need ${list2("hut")}. Chop trees, then saw the logs with C.`,
        );
      if (S.axe && hutOf(person("trader")) && !S.coin)
        add("The trader has something for you", "He's at his new hut.");
      if (S.coin && !S.stall && S.site?.k !== "stall")
        add(
          "Build the trader a shop",
          enough("stall") ? "Press C and find a spot in the village." : `You need ${list2("stall")}.`,
        );
      if (S.stall && !S.sold)
        add(
          "Open for business",
          "Wake up the trader and sell him something. He's only there during the day.",
        );
      else if (S.sold && !S.bought)
        add("Something for the forest", "See if the trader has anything the wolves would like.");
      if (S.lantern) add("Hang the lantern", "Press C, close to the pile.");
      if (S.stall && S.people.length < CFG.peopleMax)
        add(
          "Make the village comfortable",
          `It was at ${villageTotal()} last night. At ${villageNeed()}, somebody new comes. ` +
            (leftover() < CFG.storeNight
              ? `The storehouse will be down to ${leftover()} meat after dinner. Keep it at ${CFG.storeNight}.`
              : waiting
                ? "But nobody moves here while somebody's still in a tent."
                : "Press F to see what counts."),
        );
      if (!S.townHowl) add("It's quiet over there", "After sunset, go to the village and howl.");
      if (S.stall && !person("farmer")) {
        const b = brave();
        add(
          "Word from the city",
          `The trader knows a farmer, but she won't live next to people who are scared of wolves. ${b.name} trusts them ${Math.floor(b.trust)} of ${CFG.farmTrust}.`,
        );
      }
    }
    // The farm
    if (person("farmer")) {
      if (!S.farming) add("The farmer", "She's in the village, next to the carrots.");
      else if (!S.planted.length && S.site?.k !== "bush")
        add(
          "Plant something at home",
          S.berries >= RECIPES.bush.needs.berries
            ? "Press C, and find a spot close to the pile."
            : `Save up ${RECIPES.bush.needs.berries} berries. You have ${S.berries}.`,
        );
      if (S.farm.seen && !S.guardKnown)
        add("Tell the wolves about the deer", "Everyone over there sleeps at night. Go home to the pile.");
      if (S.guardKnown && !S.collarAsk && !farmerCalm())
        add("Tell the farmer", "You found somebody to guard her carrots. She should hear about it first.");
      else if (S.guardKnown && !wolves().some((w) => w.job === "guard" && mayGuard(w)))
        add(
          "Guard the carrots",
          !wolves().some(likesFire)
            ? "It has to be a wolf who isn't scared of fire. Teach one first."
            : wolves().some((w) => likesFire(w) && mayGuard(w))
              ? farmerCalm()
                ? "Give a wolf the Guard job. It has to be one who isn't scared of fire."
                : "Give the Guard job to the wolf with the collar."
              : S.collar
                ? "Put the collar on a wolf who isn't scared of fire, then give it the Guard job."
                : !S.stall
                  ? "The wolf needs a sparkly collar. The trader can sell you one once he has a shop."
                  : `The wolf needs a sparkly collar. The trader sells them for ${CFG.buy.collar} copper. You have ${S.copper}.`,
        );
    }
    if (students().length && S.fire)
      add("Teach the wolves about fire", "They won't go near it. Use your fire, and show them it's safe.");
    if (S.fire && S.payKnown && !deaf() && wolves().some(likesFire) && !wolves().some((w) => w.cook >= 1))
      add("Teach a wolf to cook", "Have one that isn't scared of fire follow you, then cook on your fire.");
    if (S.fire && !nearFire())
      add("Your fire is too far away", "It can't reach the pile. Put it out and build one closer.");
    if (nextWolf())
      add(
        "Make the forest comfortable",
        `The forest was at ${forestTotal()} last night. At ${nextWolf()}, somebody new comes. Today's list shows what counts.`,
      );
    if (S.home && S.fire && nearFire() && wolfHalf() + humanHalf() < 20)
      add("Fill your comfort", "Do everything on today's list. It's added up in the morning.");
    return out.length ? out : [["You did it all", "That's everything built so far."]];
  }

  // Everything the React side needs to draw. It only hears about it when something changed.
  let lastUi = "";
  const craftMenu = () => ({
    kind: "craft",
    title: "Crafting",
    have: Object.entries({ ...NAMES, ...(S.axe ? WOOD : {}) }).map(([id, name]) => ({ id, name, n: S[id] })),
    site: S.site && RECIPES[S.site.k].name,
    recipes: known().map((id) => ({
      id,
      name: RECIPES[id].name,
      about: RECIPES[id].about,
      needs: Object.entries(RECIPES[id].needs).map(([m, n]) => ({
        id: m,
        name: THINGS[m],
        have: have(id, m),
        need: n,
      })),
      cannot: cannot(id),
      gives: !!RECIPES[id].gives,
    })),
  });
  const shopMenu = () => ({
    kind: "shop",
    copper: S.copper,
    purse: S.purse,
    wild: boy().wild,
    sell: Object.entries(CFG.sell)
      .filter(([k]) => S[k] > 0)
      .map(([id, price]) => ({
        id,
        name: THINGS[id],
        n: S[id],
        price,
        most: Math.min(S[id], Math.floor(S.purse / price)),
      })),
    buy: [
      [
        "treat",
        "Dog treat",
        `+${CFG.wolfComfort.treat} comfort for one wolf tonight. Makes it ${-CFG.wild.wolf.treat} less wild.`,
      ],
      [
        "collar",
        "Sparkly collar",
        `+${CFG.wolfComfort.collar} comfort every night for the wolf who wears it. Makes it ${-CFG.wild.wolf.collar} less wild every day. People aren't scared of a wolf who wears one.`,
      ],
      ["lantern", "Lantern", "A fire that nobody is scared of. Hang it near the pile."],
    ].map(([id, name, about]) => ({
      id,
      name,
      about,
      price: CFG.buy[id],
      own: S[id],
      can: S.copper >= CFG.buy[id],
    })),
  });
  // What someone is doing right now
  function doing(b) {
    if (b.id === "man") return "Rocking in his chair";
    if (b.id === "trader")
      return !S.stall
        ? "Complaining"
        : sky() !== "light"
          ? "At home"
          : S.awake === S.day
            ? "Working. Sort of"
            : "Asleep at his shop";
    if (b.carry && !b.with) return `Carrying ${list(b.carry)} home`;
    if (b.human) {
      if (b.wait) return "Waiting for you on the bridge";
      if (b.with) return "Following you";
      const job = task(b),
        broke =
          extra(b) && !isPaid(b) && !wage(b, b.job)
            ? `Wants ${CFG.pay} meat from the storehouse first. `
            : "",
        away = { hunt: "Hunting in the forest", scav: "Scavenging in the forest" }[job];
      if (b.out) return broke + (inForest(b) ? away : `On ${his(b)} way to the forest`);
      if (away) return broke + "Home until morning";
      if (job === "cook") return broke + (b.pot ? "Cooking for the village" : "Looking after the town fire");
      if (job === "farm") return broke + (sky() === "light" ? "Working in the field" : "Home until morning");
      return b.job === "follow" ? `Waiting for you to come and get ${him(b)}` : "At home";
    }
    if (b.flee) return "Running home";
    if (b.job === "rest") return "Resting at the pile";
    if (b.job === "follow") return "Following you";
    if (b.job === "guard" && S.farm && mayGuard(b)) {
      if (sky() === "light") return b.x > riverX(b.y) ? "On the way home" : "Asleep until dusk";
      if (isPaid(b) || S.farm.hens)
        return raid.some((d) => d.off) ? "Chasing deer off the carrots" : "Guarding the carrots";
    }
    const job = task(b),
      light = sky() === "light",
      // Why it isn't doing the extra job you gave it
      stuck =
        b.job === "guard"
          ? mayGuard(b)
            ? "No chickens left to pay it"
            : "The farmer won't let it in without a collar"
          : b.job === "scav" && !S.store
            ? "Nowhere to put anything. Build a stockpile"
            : b.job === "cook" && !S.fire
              ? "No fire to cook on"
              : light && extra(b) && !isPaid(b) && !wage(b, b.job)
                ? `Wants ${CFG.pay} meat first`
                : b.job === "cook" && light && !S.meat
                  ? "No raw meat to cook"
                  : "";
    if (job === "cook") return b.pot ? "Cooking on your fire" : "Going to your fire";
    if (job === "scav") return b.goal ? "Scavenging" : "Nothing left to find today";
    const now =
      job === "track"
        ? b.tr
          ? "Following tracks"
          : "Looking for tracks"
        : job === "hunt"
          ? prey.length
            ? "Chasing something"
            : "Staying close to whoever is tracking"
          : "";
    if (stuck) return stuck + (now ? ". " + now : "");
    if (now) return now;
    if (light && strangers(b)) {
      const [k, name] = b.job === "track" ? ["track", "tracking"] : ["kill", "hunting"];
      return b[k] >= CFG.nightNose
        ? "Waiting for dark. There are people in the forest"
        : `There are people in the forest. It needs ${CFG.nightNose} ${name} to go at night`;
    }
    return "Done for the day";
  }
  const parts = (from, worth, names) => Object.keys(names).map((k) => [names[k], from[k], worth[k]]);
  const card = (b) => ({
    id: b.id,
    name: b.name,
    job: b.job,
    doing: doing(b),
    hungry: b.hungry,
    // The cook can come along once the hunter can, but nobody points it out
    jobs:
      b.id === "man" ||
      b.id === "trader" ||
      (!b.human && (!S.payKnown || (!b.dog && deaf()))) ||
      (b.human && (!S.helping || (b.id === "cook" && !S.taught)))
        ? []
        : canDo(b).map((j) => [
            j,
            b.human && j === "rest" ? "Home" : JOBS[j],
            !extra(b, j)
              ? ""
              : j === "guard"
                ? mayGuard(b)
                  ? "1 chicken a night"
                  : "needs a collar"
                : isPaid(b, j)
                  ? "paid today"
                  : `${CFG.pay} meat a day`,
          ]),
    skills:
      b.id === "man" || b.id === "trader"
        ? []
        : [
            ["Tracking", fmt(b.track)],
            ["Hunting", fmt(b.kill)],
            ["Scavenging", fmt(b.scav)],
            ...(b.human || b.cook ? [["Cooking", fmt(b.cook)]] : []),
          ],
    facts: b.human
      ? [
          ["Food", b.hungry ? "Went hungry last night" : "Fed"],
          [
            "Wolves",
            b.trust >= CFG.together
              ? `Will walk with one that knows ${him(b)}`
              : "Scared of any without a collar",
          ],
          ["Home", hutOf(b) ? "A hut you built" : b.tent !== null ? "A tent" : "A house"],
        ]
      : [["Food", b.hungry ? "Went hungry, so half as quick today" : "Fed"]],
    bars: b.human
      ? [
          ["Trusts wolves", Math.floor(b.trust)],
          ["Wild", b.wild],
        ]
      : [
          ["Wild", b.wild],
          ...(S.fireKnown ? [["Used to fire", Math.floor(b.fire * 100)]] : []),
          ...Object.entries(b.knows).map(([id, n]) => [
            "Trusts " + (person(id)?.look ? person(id).name : low(person(id)?.name || "somebody")),
            Math.floor(n),
          ]),
        ],
    comfort:
      !b.human && S.home && b.last
        ? {
            have: sum(b.last),
            parts: parts(b.last, CFG.wolfComfort, {
              meal: "Ate",
              pile: "Slept in the pile",
              howl: "Howled",
              hunt: "The pack caught something",
              pet: "You petted it",
              ...(S.fire || S.lamps.length ? { fire: "Fire" } : {}),
              ...(b.last.treat ? { treat: "Had a treat" } : {}),
              ...(b.last.collar ? { collar: "Wore a sparkly collar" } : {}),
            }),
          }
        : b.human && S.fill && b.last
          ? {
              have: personTotal(b),
              parts: parts(b.last, CFG.villageComfort, {
                meal: "Ate",
                home: "Has a home",
                store: "Storehouse half full",
                ...(S.townHowl ? { howl: "Howled" } : {}),
                ...(S.farming ? { carrot: "Had a carrot" } : {}),
              }),
            }
          : null,
  });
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
          "You pounce harder with every level." +
          (me.kill < CFG.nightEyes ? ` At ${CFG.nightEyes}, you can see animals in the dark.` : ""),
        scav:
          me.scav < CFG.flintLevel ? "At 2, you can spot flint." : "You can find everything there is so far.",
        cook: "Meat cooks faster with every level.",
        teach:
          teaching() < 1.01
            ? "The higher it gets, the faster everyone learns from you."
            : `Everyone learns from you ${Math.round((teaching() - 1) * 100)}% faster.`,
      };
    return {
      kind: "panel",
      tab: tab === "people" && !S.village ? "you" : tab,
      tabs: [["you", "You"], ["wolves", "Wolves"], ...(S.village ? [["people", "People"]] : [])],
      you: {
        comfort: S.comfort ? { wolf: wolfHalf(), human: humanHalf(), parts: myParts() } : null,
        wild: S.comfort
          ? {
              n: me.wild,
              text: deaf()
                ? "The wolves can't understand you."
                : me.wild < CFG.fading
                  ? "The wolves sound far away."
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
          ...(me.teach ? [["Teaching", "teach"]] : []),
        ].map(([n, k]) => [n, fmt(me[k]), levels[k]]),
        carry: [
          "berries",
          "meat",
          "cooked",
          "branch",
          "stone",
          "flint",
          ...(S.axe ? ["log", "board"] : []),
          ...["copper", "treat", "collar", "lantern"].filter((k) => S[k] > 0),
        ].map((k) => [k, THINGS[k], S[k]]),
        lang: S.phrases.length ? S.lang : null,
        phrases: S.phrases.map((id) => [PHRASES[id].la, PHRASES[id].en]),
      },
      wolves: wolves().map(card),
      forest: S.home ? { have: forestTotal(), next: nextWolf(), mine: wolfHalf() } : null,
      people: S.village
        ? S.people.filter((p) => p.id !== "man" || S.tasted).map((p) => ({ ...card(p), name: nameOf(p) }))
        : [],
      stock: S.helping
        ? {
            raw: S.town,
            cooked: S.townCooked,
            eats: S.people.length,
            total: S.fill ? villageTotal() : null,
            best: villageBest(),
            need: S.people.length < CFG.peopleMax ? villageNeed() : null,
            full: S.full,
            more: [
              ...(S.townCarrot ? [`${S.townCarrot} carrot${S.townCarrot > 1 ? "s" : ""}`] : []),
              ...["berries", "branch", "stone"]
                .filter((k) => S[TOWN[k]] > 0)
                .map((k) => list({ [k]: S[TOWN[k]] })),
            ],
            farm: S.farming ? S.farm.hens : null,
          }
        : null,
      shared: !!S.store,
      lost: deaf(),
    };
  }
  // On a touch screen there are no keys, so the words name the buttons instead
  const say = (text) =>
    touch && text
      ? [
          ["Walk with WASD", "Drag your thumb to walk"],
          ["ress Space", "ap the orange button", "t"],
          ["ress C", "ap Craft", "t"],
          ["ress F", "ap Panel", "t"],
          ["ress Q", "ap Eat", "t"],
          ["lick on", "ap", "t"],
          ["saw the logs with C", "saw the logs in Craft"],
        ].reduce(
          (all, [from, to, t]) =>
            t
              ? all.replace(new RegExp(`([A-Za-z])${from}\\b`, "g"), (_, c) => (c < "a" ? "T" : "t") + to)
              : all.replace(from, to),
          text,
        )
      : text;
  function emit() {
    const o = option(),
      one = lookAt();
    const ui = {
      day: S.day,
      sky:
        S.stage !== "play"
          ? "light"
          : S.t >= CFG.firstLight
            ? "dawn"
            : sky() === "dark" && S.day === 1
              ? "full"
              : sky(),
      wild: S.coin || boy().wild < 80 ? boy().wild : null,
      items: [
        ...(S.coin ? [["copper", "Copper", S.copper]] : []),
        ["berries", "Berries", S.berries],
        ["meat", "Raw meat", S.meat],
        ...(S.tasted ? [["cooked", "Cooked meat", S.cooked]] : []),
      ],
      energy: S.stage === "wake" ? null : { have: Math.ceil(S.energy), max: CFG.energy },
      comfort: S.comfort ? { wolf: wolfHalf(), human: humanHalf() } : null,
      forest: S.home ? { have: forestTotal(), next: nextWolf() } : null,
      lang: S.phrases.length ? S.lang : null,
      goals: talking || placing ? [] : goals().map(([title, text]) => [title, say(text)]),
      today: S.comfort && !talking && !placing ? today() : null,
      view: { ...S.view },
      talk: talking
        ? {
            title: talking.h,
            text: say(talking.p),
            choices: talking.c.map((c) => c[0]),
            line: (talking.line || []).map((id) => read(id, S)),
            canAsk: canAsk(),
            asked: !!talking.who && S.village && !canAsk(),
            learned: talking.learned || null,
          }
        : null,
      toasts: toasts.map((t) => ({ id: t.id, text: say(t.m) })),
      action: o ? o.l : null,
      look: one && nameOf(one),
      touch,
      canEat: canEat(),
      hungry: S.energy < CFG.energy * 0.4 || (sky() !== "light" && !ateMeal()),
      canCraft: canMenu(),
      placing: placing && { name: RECIPES[placing.k].name, problem: problem(placing) },
      canHowl: howlOk(),
      canMenu: canMenu(),
      canLog: S.stage === "play" || S.history.length > 0,
      fading,
      menu:
        menu === "craft"
          ? craftMenu()
          : menu === "who"
            ? whoMenu()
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
  // Something half built: the stones go down one at a time, then the branches
  // A little picture of what somebody is carrying
  const BITS = { branch: BRANCH, stone: STONE, flint: FLINT, berries: BERRIES, meat: MEAT, cooked: COOKED };
  function drawCarry(b, dx, dy) {
    if (!b.carry) return;
    const im = BITS[Object.keys(b.carry)[0]];
    g.drawImage(
      im,
      Math.round(b.x - cam.x + dx - im.width / 2),
      Math.round(b.y - cam.y + dy - im.height / 2),
    );
  }
  function drawCollar(b, im) {
    const x = Math.round(b.x - cam.x + b.f * (im.width * 0.2)),
      y = Math.round(b.y - cam.y - im.height * (b.lie ? 0.35 : 0.55));
    g.fillStyle = b.collar ? "#e24d8f" : "#c2542f";
    g.fillRect(x - 1, y, 3, 4);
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
  // The field covers up the carrots that are painted on the map
  function drawFarm(L) {
    const F = S.farm,
      X = (x) => Math.round(x - cam.x),
      Y = (y) => Math.round(y - cam.y);
    g.fillStyle = "#6b4a2e";
    g.fillRect(X(FIELD.x - 32), Y(FIELD.y - 18), 62, 34);
    g.fillStyle = "#8a6239";
    g.fillRect(X(FIELD.x - 31), Y(FIELD.y - 17), 60, 32);
    plots.forEach((q, i) => {
      const x = X(q.x),
        y = Y(q.y),
        n = F.plots[i];
      g.fillStyle = "#6f4a2b";
      g.fillRect(x - 4, y - 4, 9, 5);
      if (!n) return;
      g.fillStyle = "#5fbf5a";
      if (n === 1) g.fillRect(x, y - 4, 1, 2);
      if (n === 2) g.fillRect(x - 1, y - 6, 3, 4);
      if (n < 3) return;
      g.fillRect(x - 2, y - 8, 5, 5);
      g.fillStyle = "#f28c3a";
      g.fillRect(x - 1, y - 4, 3, 3);
    });
    // Chickens wander around next to it, and stay put at night
    for (let i = 0; i < F.hens; i++) {
      const t = sky() === "light" ? clock * 0.25 + i * 1.7 : i * 1.7,
        x = FIELD.x + 44 + Math.sin(t * 1.3 + i) * 13,
        y = FIELD.y + 8 + Math.cos(t + i * 2) * 11,
        peck = Math.sin(clock * 3 + i * 2) > 0.4 && sky() === "light";
      L.push([y, () => spr(HEN[peck ? 1 : 0], x, y, Math.cos(t * 1.3 + i) > 0 ? 1 : -1)]);
    }
  }
  // The stockpile: a square of branches with a stone on each corner, and a heap that grows with what's inside
  function drawStore(wx, wy, done) {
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
      const spots = [
          ["stone", -11, -11, 5],
          ["branch", 1, -13, 5],
          ["berries", 11, -11, 3],
          ["flint", -13, -4, 3],
          ["meat", -2, -4, 5],
          ["cooked", 10, -3, 3],
        ],
        steps = [1, 5, 12, 25, 45];
      for (const [k, a, b, most] of spots)
        for (let i = 0; i < most && S[k] >= steps[i]; i++)
          g.drawImage(
            BITS[k],
            x + a + [0, 4, -3, 2, -1][i] - (BITS[k].width >> 1),
            y + b - [0, 0, 2, 4, 6][i] - (BITS[k].height >> 1),
          );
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
  function drawBar(wx, wy, up, done) {
    const x = (wx - cam.x) | 0,
      y = (wy - cam.y - up) | 0;
    g.fillStyle = "#0a1613";
    g.fillRect(x - 13, y, 26, 4);
    g.fillStyle = "#8fd07a";
    g.fillRect(x - 12, y + 1, (24 * Math.min(1, done)) | 0, 2);
  }
  function drawSite(wx, wy, done, kind) {
    if (kind === "stock") {
      drawStore(wx, wy, Math.min(0.99, done));
      return drawBar(wx, wy, 32, done);
    }
    const im = { hut: HUT, stall: STALL, lamp: LAMP }[kind];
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
    g.fillStyle = ok ? "#8fd07a77" : "#e2512f88";
    g.beginPath();
    const im = { hut: HUT, stall: STALL, lamp: LAMP }[placing.k],
      wide = { stock: 27, hut: 30, stall: 27, lamp: 9 }[placing.k] || 15;
    g.ellipse(x, y - (wide > 20 ? 6 : 0), wide, wide * 0.65, 0, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.75;
    if (im) spr(im, placing.x, placing.y);
    else if (placing.k === "stock") drawStore(placing.x, placing.y, 0.99);
    else drawFire(placing.x, placing.y, 0, false);
    g.globalAlpha = 1;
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
    const L = [];
    const on = (x, y) => x > cam.x - 40 && x < cam.x + vw + 40 && y > cam.y - 30 && y < cam.y + vh + 60;
    trees.forEach((t, i) => {
      if (t.gone || !on(t.x, t.y)) return;
      const cut = S.cut[i] === S.day;
      L.push([
        t.y + 3,
        () => {
          if (cut) return spr(STUMP, t.x, t.y + 3);
          g.globalAlpha = me.y < t.y && me.y > t.y - 36 && Math.abs(me.x - t.x) < 13 ? 0.55 : 1;
          const shake = chop?.i === i ? Math.round(Math.sin(clock * 30)) : 0;
          spr(PINES[t.k], t.x + shake, t.y + 3);
          g.globalAlpha = 1;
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
          g.globalAlpha = clear("kill");
          spr(PREY.deer[d.mv ? ((clock * 9) | 0) % 2 : 0], d.x, d.y, d.f);
          g.globalAlpha = 1;
        },
      ]);
    for (const h of S.huts) L.push([h.y, () => spr(HUT, h.x, h.y)]);
    for (const p of S.people)
      if (p.tent !== null) L.push([tents[p.tent].y, () => spr(TENT, tents[p.tent].x, tents[p.tent].y)]);
    if (S.stall) L.push([S.stall.y, () => spr(STALL, S.stall.x, S.stall.y)]);
    for (const l of S.lamps) L.push([l.y, () => spr(LAMP, l.x, l.y)]);
    for (const h of homes) L.push([h.y, () => spr(HOUSES[h.i], h.x, h.y)]);
    const drawVillageFire = () => {
      const f = S.hearth,
        pot = workers().find((p) => p.pot)?.pot;
      if (f.n || f.ready) drawFire(FIRE.x, FIRE.y, 1 - f.left / (f.of || 1), f.n > 0, f.ready);
      else drawFire(FIRE.x, FIRE.y, pot ? 1 - pot.left / pot.of : 0, !!pot);
    };
    const drawOwnFire = () => {
      const f = S.fire,
        pot = wolves().find((w) => w.pot)?.pot;
      if (!f) return;
      if (f.n || f.ready || !pot) drawFire(f.x, f.y, 1 - f.left / (f.of || 1), f.n > 0, f.ready);
      else drawFire(f.x, f.y, 1 - pot.left / pot.of, true);
    };
    L.push([FIRE.y, drawVillageFire]);
    if (S.fire) L.push([S.fire.y, drawOwnFire]);
    rocks.forEach(
      (k, i) => on(k.x, k.y) && L.push([k.y + 3, () => spr(ROCK[leftIn(i).length ? 0 : 1], k.x, k.y + 4)]),
    );
    bushes.forEach(
      (k, i) =>
        on(k.x, k.y) && L.push([k.y + 3, () => spr(young(i) ? SPROUT : BUSH[bare(i) ? 1 : 0], k.x, k.y + 4)]),
    );
    if (S.site)
      L.push([S.site.y, () => drawSite(S.site.x, S.site.y, S.site.work / RECIPES[S.site.k].work, S.site.k)]);
    for (const q of sticks) if (on(q.x, q.y)) L.push([q.y - 6, () => spr(BRANCH, q.x, q.y, q.f)]);
    S.people
      .filter((p) => p.id !== "man")
      .forEach((p) =>
        L.push([
          p.y,
          () => {
            spr(sprites(p.id).s[p.mv ? ((clock * 8) | 0) % 2 : 0], p.x, p.y, p.f);
            if (p.id === "trader" && S.stall && !p.mv && sky() === "light" && S.awake !== S.day)
              drawSnore(p.x, p.y);
            drawCarry(p, p.f * 7, -9);
          },
        ]),
      );
    if (S.store) L.push([S.store.y + 2, () => drawStore(S.store.x, S.store.y, 1)]);
    L.push([
      MAN.y,
      () => {
        // The axe by his door, and the old man rocking
        if (!S.axe) g.drawImage(AXE, (homes[0].x + 11 - cam.x) | 0, (homes[0].y - 15 - cam.y) | 0);
        g.save();
        g.translate((MAN.x - cam.x) | 0, (MAN.y - cam.y) | 0);
        g.rotate(Math.sin(clock * 1.8) * 0.09);
        g.drawImage(OLDMAN, -(OLDMAN.width >> 1), -OLDMAN.height);
        g.restore();
      },
    ]);
    L.push([
      STORE.y,
      () => {
        spr(SHED, STORE.x, STORE.y);
        // One piece for every few meat, so you can see it fill up
        const each = CFG.storeGoal / 9,
          raw = Math.ceil(S.town / each);
        for (let i = 0; i < Math.min(9, S.helping ? Math.ceil(stored() / each) : 0); i++)
          g.drawImage(
            i < raw ? MEAT : COOKED,
            (STORE.x - cam.x - 15 + (i % 3) * 5) | 0,
            (STORE.y - cam.y - 20 - ((i / 3) | 0) * 4) | 0,
          );
      },
    ]);
    for (const p of inSight())
      L.push([
        p.y,
        () => {
          g.globalAlpha = clear("kill");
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
          g.globalAlpha = 1;
        },
      ]);
    for (const b of S.beings) {
      if (b.id === "boy")
        L.push([
          b.y,
          () => {
            const n = b.mv ? 1 + (((clock * 8) | 0) % 2) : 0;
            if (lying && inside) return;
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
                working || chop
                  ? BOY.s[((clock * 5) | 0) % 2]
                  : BOY[faceY][faceY === "s" ? (b.mv ? ((clock * 8) | 0) % 2 : 0) : n],
                b.x,
                b.y,
                working || chop
                  ? (working ? S.site : trees[chop.i]).x < b.x
                    ? -1
                    : 1
                  : faceY === "s"
                    ? b.f
                    : 1,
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
            drawCarry(b, b.f * (a.a.width / 2), -a.a.height * 0.5);
            if (b.collar || b.dog) drawCollar(b, a.a);
            if (lesson?.includes(b.id) && !likesFire(b)) drawBar(b.x, b.y, a.a.height + 6, b.fire);
            if (b.sn > 0 && !b.mv && (b.tr || b.goal)) {
              g.fillStyle = "#0a1613";
              g.fillRect(x - 9, y, 18, 3);
              g.fillStyle = "#8fd07a";
              g.fillRect(x - 8, y + 1, ((16 * b.sn) / (b.goal ? CFG.gather : CFG.sniff)) | 0, 1);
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
      for (const f of [FIRE, ...(S.fire ? [S.fire] : []), ...S.lamps])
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
    if (placing) drawPlacing();
    // Speech bubbles over anyone who has something for you
    for (const [id, who, up] of [
      ["old", by("old"), 20],
      ["hunter", hunter(), 30],
      ["cook", person("cook"), 30],
      ["man", MAN, 27],
      ["trader", person("trader"), 30],
      ["farmer", person("farmer"), 30],
    ])
      if (!talking && who && !who.with && !who.out && wants[id]())
        drawBubble(who.x, who.y - up + Math.sin(clock * 3) * 1.2);
    if (touch && S.stage !== "wake" && !talking && !menu && !placing && !fading) drawStick(vh);
    drawFloats();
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
              x: on.id === "man" ? MAN.x : on.x,
              y: (on.id === "man" ? MAN.y : on.y) - (on.human ? 27 : 20),
              t: nameOf(on),
              c: "#fff",
              a: 1,
            },
          ]
        : floats;
    if (!words.length) return;
    t.setTransform(k, 0, 0, k, 0, 0);
    t.font = "700 15px 'Atkinson Hyperlegible',system-ui,sans-serif";
    t.textAlign = "center";
    t.lineJoin = "round";
    t.lineWidth = 4;
    t.strokeStyle = "#0a1613";
    for (const f of words) {
      const x = (f.x - cam.x) * sc,
        y = (f.y - cam.y) * sc;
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
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  const tooSoon = () => performance.now() - openedAt < (talking?.guard || 350);
  function onKeyDown(e) {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(),
      go = k === " " || k === "enter",
      onButton = e.target.closest?.("button");
    if (menu) {
      if (k === "escape" || k === { craft: "c", panel: "f", log: "l", shop: "e", who: "e" }[menu]) {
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
      if (!e.repeat) act();
    } else if (e.repeat) return;
    else if (k === "e") look();
    else if (k === "f") openMenu("panel");
    else if (k === "l") openMenu("log");
    else if (k === "t") toggle("today");
    else if (k === "j") toggle("quests");
    else if (k === "c") openMenu("craft");
    else if (k === "q") eatMenu();
    else if (k === "h") howl();
  }
  const onKeyUp = (e) => {
      if (KM[e.key]) keys[KM[e.key]] = 0;
      // The press that opened a conversation shouldn't also answer it
      if (e.key === " " && heldSpace) {
        heldSpace = false;
        if (talking) e.preventDefault();
      }
    },
    onBlur = () => {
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
        ...wolves().map((b) => hit(b, 13, 17)),
        ...(S.village ? S.people.map((b) => hit(b.id === "man" ? { ...b, ...MAN } : b, 9, 24)) : []),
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
      if (menu === "who") closeMenu();
      if (talking || menu || fading) return;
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
  // The panels at the sides scroll, so they catch the mouse. These find whoever is standing behind one.
  const poke = (e) => {
      if (!talking && !menu && !placing && !fading) openWho(pick(pt(e), touch ? 5 : 1));
    },
    peek = (e) => {
      hover = e && !talking && !menu && !placing ? pick(pt(e), 1)?.id || null : null;
      return !!hover;
    };
  const snap = () =>
    JSON.parse(
      JSON.stringify(S, (k, v) => (["tr", "goal", "skip", "near", "nearAt"].includes(k) ? undefined : v)),
    );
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
    lying = sitting = working = false;
    lesson = shoo = null;
    told = placing = report = afterReport = scene = chop = inside = null;
    for (const t of trees) t.gone = false;
    raid = [];
    bushes.length = BUSHES;
    tab = "you";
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
    [cv, "pointerleave", onLeave],
    // Without this, the tap that opens a menu also presses whatever button lands under the thumb
    [cv, "touchend", (e) => e.cancelable && e.preventDefault()],
  ];
  listen.forEach(([t, n, f]) => t.addEventListener(n, f));
  if (saved) {
    S = { ...fresh(), ...saved };
    // Older saves worked differently. Bring them up to date.
    if (saved.comfort === undefined) {
      const had = !!saved.done || !!saved.village;
      Object.assign(S, {
        tasted: !!saved.village,
        townFire: !!saved.village,
        helping: !!saved.helping,
        comfort: had,
        home: had,
        arrived: !!saved.arrived || !!saved.pup,
        given: saved.fireKnown ? CFG.teachFireAfter : Math.min(saved.given || 0, CFG.teachFireAfter),
        mine: { ...S.mine, ...(had ? CFG.wolfHalf : {}) },
        people: folk().map((p) => ({ ...p, ...saved.people?.find((o) => o.id === p.id), trust: 0 })),
        pot: null,
      });
      for (const b of S.beings) {
        const old = typeof b.trust === "object" ? (b.trust.fire || 0) / 100 : (b.trust || 0) / 40;
        Object.assign(b, { fire: Math.min(1, old), knows: {}, trust: 0 });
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
    // Fill in anything newer than the save
    S.beings = S.beings.map((b) => ({ ...being(b.id, b.name, 0, 0, "rest"), ...b }));
    S.people = folk().map((p) => {
      const was = S.people.find((o) => o.id === p.id);
      return was?.cook === undefined ? { ...p, ...was, ...HOMES[p.id] } : { ...p, ...was };
    });
    // Everyone who moved here since
    for (const p of saved.people || [])
      if (p.look) S.people.push({ ...being(p.id, p.name, 0, 0, "rest"), ...p });
    for (const p of S.people) if (p.look) dress(p.id, p.look);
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
    boy().teach ||= 1; // saves from before teaching was a skill
    if (S.view.today === true) S.view = { ...S.view, today: "wolf" };
    if (Array.isArray(saved.log)) Object.assign(S, { history: saved.log, log: 0 });
    trees.forEach((t, i) => (t.gone = S.gone.includes(i)));
    for (const q of S.planted) bushes.push({ ...q, r: 6 });
    S.start ||= snapshot();
    fillSticks();
    for (let i = 0; i < CFG.trails; i++) addTrail();
    talk("Welcome back", `It's day ${S.day}. The pack never left.`, [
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
    get placing() {
      return placing;
    },
    clearFloats: () => (floats = []),
    get raid() {
      return raid;
    },
    plots,
    brave,
    howl,
    lookAt,
    task,
    pick,
    openWho,
    get cam() {
      return { ...cam, sc };
    },
    get lesson() {
      return lesson;
    },
    get stick() {
      return stick;
    },
    trees,
    tents,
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
  };
  frame = requestAnimationFrame(loop);
  return {
    act,
    look,
    poke,
    peek,
    gesture,
    eat: eatMenu,
    craft: () => openMenu("craft"),
    make,
    sell,
    buy,
    takeApart,
    place: () => place(true),
    cancel: () => place(false),
    howl,
    choose,
    askAbout,
    panel: () => openMenu("panel"),
    log: () => openMenu("log"),
    setTab,
    toggle,
    closeMenu,
    setJob,
    debug,
    destroy() {
      save();
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      ro.disconnect();
      top.remove();
      listen.forEach(([t, n, f]) => t.removeEventListener(n, f));
    },
  };
}