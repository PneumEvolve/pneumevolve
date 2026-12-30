// Chasing Utopia: the villagers' Latin.
// read() turns a phrase into Latin, English, or a mix, depending on what the boy knows.

// Single words: [English, the language meter at which the boy understands it by himself]
// Latin words change their endings. Keep important words in ONE form (always "carnem", never "carnis")
// or the player won't recognise them.
export const WORDS = {
  salve: ["hello", 20],
  puer: ["boy", 20],
  carnem: ["meat", 20],
  lupos: ["wolves", 20],
  ignem: ["fire", 20],
  mane: ["wait", 20],
  bene: ["good", 20],
  ecce: ["here", 20],
  ede: ["eat", 20],
  gratias: ["thank you", 20],
  cave: ["beware of", 50],
  habes: ["you have", 50],
  fac: ["make", 50],
  disce: ["learn", 50],
  iterum: ["again", 50],
  nondum: ["not yet", 50],
  vicus: ["the village", 50],
  video: ["I see", 50],
  vidi: ["I saw", 80],
  te: ["you", 80],
  me: ["me", 80],
  inter: ["among", 80],
  desiderat: ["needs", 80],
  adiuvare: ["help", 80],
  semper: ["always", 100],
  ego: ["I", 100],
  coquo: ["cook", 100],
  sede: ["sit", 20],
  solacium: ["comfort", 50],
  crescet: ["will grow", 80],
  horreum: ["the storage", 50],
  imple: ["fill", 50],
  casam: ["a hut", 50],
  volo: ["I want", 50],
  tabernam: ["a shop", 50],
  pecunia: ["money", 50],
  terram: ["the ground", 50],
  porta: ["carry", 50],
  serva: ["save", 50],
  pone: ["put", 50],
};

// la: what they say, en: what it means, level: the meter at which the whole phrase is understood,
// teaches: words the boy keeps from it, show: how they act it out when he asks
export const PHRASES = {
  who: { la: "Quis es?", en: "Who are you?", level: 50, teaches: [], show: "He points at you and shrugs." },
  whence: {
    la: "Unde venis?",
    en: "Where do you come from?",
    level: 50,
    teaches: [],
    show: "He points at you, then all around him.",
  },
  here: { la: "Ecce.", en: "Here.", level: 20, teaches: ["ecce"], show: "He holds something out to you." },
  eat: { la: "Ede!", en: "Eat!", level: 20, teaches: ["ede"], show: "He pretends to chew." },
  youHaveMeat: {
    la: "Carnem habes!",
    en: "You have meat!",
    level: 50,
    teaches: ["carnem"],
    show: "He points at the meat in your hand.",
  },
  hello: {
    la: "Salve, puer.",
    en: "Hello, boy.",
    level: 50,
    teaches: ["salve", "puer"],
    show: "He lifts one open hand. Then he points at you.",
  },
  haveMeat: {
    la: "Carnem habes?",
    en: "Do you have meat?",
    level: 50,
    teaches: ["carnem"],
    show: "He points at your hands, pretends to chew, and tilts his head.",
  },
  bewareWolves: {
    la: "Cave lupos!",
    en: "Beware of the wolves!",
    level: 50,
    teaches: ["lupos"],
    show: "He holds two fingers up like ears and howls. It's a terrible howl.",
  },
  wait: {
    la: "Mane.",
    en: "Wait.",
    level: 20,
    teaches: ["mane"],
    show: "He holds up a flat hand and leaves it there.",
  },
  notYet: {
    la: "Nondum.",
    en: "Not yet.",
    level: 50,
    teaches: ["nondum"],
    show: "He pokes the meat and shakes his head.",
  },
  again: {
    la: "Iterum?",
    en: "Again?",
    level: 50,
    teaches: ["iterum"],
    show: "He draws a circle in the air with one finger, then does it again.",
  },
  alwaysCook: {
    la: "Semper ego coquo!",
    en: "I'm always the one cooking!",
    level: 100,
    teaches: ["coquo"],
    show: "He points at himself, the fire, himself, the fire, himself.",
  },
  learn: {
    la: "Disce, puer.",
    en: "Learn, boy.",
    level: 50,
    teaches: ["puer"],
    show: "He taps his head, then yours.",
  },
  makeFire: {
    la: "Ignem fac.",
    en: "Make fire.",
    level: 50,
    teaches: ["ignem"],
    show: "He knocks two stones together until one sparks.",
  },
  haveFire: {
    la: "Ignem habes?",
    en: "Do you have fire?",
    level: 50,
    teaches: ["ignem"],
    show: "He points at his own fire, then across the river.",
  },
  good: { la: "Bene!", en: "Good!", level: 20, teaches: ["bene"], show: "He nods, a lot." },
  sawYou: {
    la: "Vidi te inter lupos.",
    en: "I saw you among the wolves.",
    level: 80,
    teaches: ["lupos"],
    show: "He points at his eyes, at you, and at the forest. Then he shows you his teeth.",
  },
  villageNeeds: {
    la: "Vicus carnem desiderat.",
    en: "The village needs meat.",
    level: 80,
    teaches: ["vicus", "carnem"],
    show: "He waves an arm at all the houses, then holds his stomach.",
  },
  helpMe: {
    la: "Potesne me adiuvare?",
    en: "Can you help me?",
    level: 80,
    teaches: ["adiuvare"],
    show: "He points at you, then at himself. He holds out both hands and waits.",
  },
  thanks: {
    la: "Gratias.",
    en: "Thank you.",
    level: 20,
    teaches: ["gratias"],
    show: "He puts a hand on his chest.",
  },
  letsGo: {
    la: "Eamus.",
    en: "Let's go.",
    level: 50,
    teaches: [],
    show: "He points at the bridge and walks on the spot.",
  },
  seeWolves: {
    la: "Lupos video.",
    en: "I see wolves.",
    level: 50,
    teaches: ["lupos"],
    show: "He points at his eyes, then past you, and takes a step back.",
  },
  waited: {
    la: "Te exspectavi.",
    en: "I've been waiting for you.",
    level: 80,
    teaches: ["te"],
    show: "He points at you, then at the sun. He drags his finger all the way across the sky.",
  },
  sit: {
    la: "Sede, puer.",
    en: "Sit, boy.",
    level: 20,
    teaches: ["sede", "puer"],
    show: "He pats the step again.",
  },
  comfort: {
    la: "Solacium.",
    en: "Comfort.",
    level: 50,
    teaches: ["solacium"],
    show: "He leans back and closes his eyes.",
  },
  grows: {
    la: "Vicus crescet.",
    en: "The village will grow.",
    level: 80,
    teaches: ["vicus", "crescet"],
    show: "He points at the houses, then lifts his hand higher and higher. Then he points at you.",
  },
  fillIt: {
    la: "Horreum imple.",
    en: "Fill the storage.",
    level: 80,
    teaches: ["horreum", "imple"],
    show: "He points at where the meat goes, and pretends to carry something very heavy into it.",
  },
  makeHut: {
    la: "Casam fac.",
    en: "Make a hut.",
    level: 80,
    teaches: ["casam", "fac"],
    show: "He leans his fingertips together like a roof.",
  },
  wantHut: {
    la: "Casam volo.",
    en: "I want a hut.",
    level: 80,
    teaches: ["casam", "volo"],
    show: "He leans his fingertips together like a roof, and stands under them.",
  },
  money: {
    la: "Pecunia.",
    en: "Money.",
    level: 50,
    teaches: ["pecunia"],
    show: "He rubs his thumb and fingers together, and his eyes go shiny.",
  },
  wantShop: {
    la: "Tabernam volo.",
    en: "I want a shop.",
    level: 80,
    teaches: ["tabernam", "volo"],
    show: "He stands behind nothing and leans on it, like there's a counter there.",
  },
  plantIt: {
    la: "In terram pone.",
    en: "Put it in the ground.",
    level: 80,
    teaches: ["terram", "pone"],
    show: "She pushes her thumb into the dirt and drops nothing into the hole, very carefully.",
  },
  heavy: {
    la: "Grave est!",
    en: "It's heavy!",
    level: 50,
    teaches: [],
    show: "He pretends to pick up something enormous, and falls over.",
  },
  helpCarry: {
    la: "Porta mecum.",
    en: "Carry with me.",
    level: 80,
    teaches: ["porta"],
    show: "He picks up one end of something that isn't there, and waits for you to get the other end.",
  },
  saveIt: {
    la: "Carnem serva.",
    en: "Save the meat.",
    level: 80,
    teaches: ["carnem", "serva"],
    show: "He puts away something that isn't there, closes a door that isn't there, and gives it a pat.",
  },
  notComing: {
    la: "Non venio.",
    en: "I'm not coming.",
    level: 50,
    teaches: [],
    show: "He folds his arms and plants his feet.",
  },
};

const knowsWord = (w, S) => S.words.includes(w) || S.lang >= WORDS[w][1];
// He has learned the whole phrase
const solved = (id, S) => S.phrases.includes(id) || S.lang >= PHRASES[id].level;
// or he knows every word in it, so he can work it out even if they're in a funny order
const clear = (id, S) =>
  PHRASES[id].la
    .toLowerCase()
    .match(/[a-z]+/g)
    .every((w) => WORDS[w] && knowsWord(w, S));
export const knows = (id, S) => solved(id, S) || clear(id, S);

export function read(id, S) {
  const p = PHRASES[id];
  if (solved(id, S)) return { id, known: true, parts: [{ text: p.en, known: true }] };
  const parts = p.la.split(/([A-Za-z]+)/).filter(Boolean);
  return {
    id,
    known: clear(id, S), // nothing left to ask about
    parts: parts.map((text, i) => {
      const w = text.toLowerCase();
      if (!WORDS[w] || !knowsWord(w, S)) return { text, known: false };
      const en = WORDS[w][0];
      return { text: i === 0 ? en[0].toUpperCase() + en.slice(1) : en, known: true };
    }),
  };
}

// ---------- How they talk ----------
// Everybody sounds like how wild they are. Wolves start out with nothing but wolf, and pick up the village's words as
// they get tamer. People start out with words, and lose them to growls and howls as they get wilder.
// Any word below that's also in WORDS turns into English once the boy knows it, just like when a villager says it.
//
// say: what you hear, text: what it means or what they do. A tame wolf says whole phrases instead (line).
export const WOLF_TALK = {
  wild: {
    any: [
      { say: "Hrrm. Wuf.", text: `"The ground smells like rabbit. Go quiet."` },
      { say: "Awoo-oo.", text: `"Good wind tonight. Good for running."` },
      { say: "Grrf.", text: `"You smell like smoke again."` },
      {
        say: "Hff. Hff.",
        text: `{He} sniffs your whole head before {he} says anything.\n\n"Still you," {he} says. "Good."`,
      },
    ],
    old: [
      { say: "Hrrrrm.", text: `"My left leg says rain. My left leg is never wrong."` },
      {
        say: "Hrrm. Wuf.",
        text: `"I was faster than you once. I was faster than everybody. Then I sat down for a minute."`,
      },
      { say: "Awoo.", text: `"Listen first. Then smell. Then run. You always start with run."` },
    ],
    mid: [
      { say: "Grrf. Wuf.", text: `"I caught a deer by myself last night. Nobody saw it. It was a big one."` },
      { say: "Hrrr.", text: `"If the pup bites my ear one more time, we'll have a smaller pack."` },
      { say: "Wuf. Wuf.", text: `"You run like something that wants to be caught."` },
    ],
    pup: [
      { say: "Yip! Yip yip!", text: `"I found a bug! It was crunchy!"` },
      { say: "Arf! Awoo? Arf!", text: `"Did you hear the howl last night? That one was me! Was it scary?"` },
      { say: "Yip. Grrrr.", text: `"That was my growl," says the pup. "I'm still working on it."` },
    ],
    hungry: [{ say: "Hrrr.", text: `"Empty. All the way down."` }],
    soon: [{ say: "Hrrrm. Awoo.", text: `"The river's awake. Don't sleep close to it."` }],
    up: [
      { say: "Awooo.", text: `"I can smell them over there. I can't get to them, but I can smell them."` },
    ],
  },
  middle: {
    any: [
      {
        say: "Hrrm. Bene. Carnem bene.",
        text: "{He} looks very proud. {He} learned that from somebody in the village.",
      },
      {
        say: "Wuf. Ignem. Hrrm. Ignem.",
        text: "{He} looks at the fire every time {he} says it, so you know which one it means.",
      },
      {
        say: "Grrf. Salve.",
        text: `"That's what they say over there," {he} tells you. "Then they just stand there."`,
      },
    ],
    old: [
      {
        say: "Hrrrm. Sede, puer. Hrrm.",
        text: "It pats the ground next to it with one paw, exactly the way the old man does.",
      },
      {
        say: "Wuf. Solacium.",
        text: `"We never had a word for that," says the old wolf. "We just had the pile."`,
      },
    ],
    mid: [
      {
        say: "Grrf. Iterum? Iterum?",
        text: `"They say that when I catch something," says the middle wolf. "I think it means I'm amazing."`,
      },
      { say: "Hrrr. Nondum.", text: "You ask if it's ready to go. Now it can say no in two languages." },
    ],
    pup: [
      { say: "Yip! Salve! Yip! Salve!", text: "He's been saying it to everybody. He said it to a tree." },
      { say: "Arf! Ede! Ede!", text: "He learned one word, so he could eat twice." },
    ],
    hungry: [{ say: "Grrf. Carnem. Carnem?", text: "{His} stomach says it too." }],
    soon: [{ say: "Hrrm. Cave. Cave.", text: "{He} won't stop looking at the river." }],
    up: [{ say: "Hrrr. Mane. Mane.", text: "Somebody taught it that word yesterday. {He} hates it." }],
  },
  tame: {
    any: [
      {
        line: ["hello", "thanks"],
        text: "{He} sits up very straight while {he} talks. {He} wipes {his} feet before {he} leaves.",
      },
      {
        line: ["hello", "good"],
        text: "{He} asks how you slept. Then {he} tells you how {he} slept. {He} takes a while.",
      },
      {
        line: ["villageNeeds"],
        text: "{He}'s worried. {He} wants to know if anybody has counted the storage today.",
      },
    ],
    old: [
      { line: ["sit", "comfort"], text: "It wants to know what a chair costs." },
      { line: ["waited"], text: "It says you're late. You didn't know you were supposed to be anywhere." },
    ],
    mid: [
      { line: ["alwaysCook"], text: "It has never cooked anything. It just likes how it sounds." },
      { line: ["hello", "money"], text: "It heard about money. It thinks it should be getting some." },
    ],
    pup: [
      { line: ["hello"], text: "He shakes your hand. He doesn't give it back." },
      { line: ["thanks"], text: "You didn't do anything. He's just practicing." },
    ],
    hungry: [{ line: ["haveMeat"], text: "{He} asks very politely. {His} stomach doesn't." }],
    soon: [{ line: ["fillIt"], text: "{He}'s been telling everybody about the river, one house at a time." }],
    up: [
      {
        line: ["wait"],
        text: "{He}'s standing at the edge of the water with {his} arms crossed. {He} doesn't have arms.",
      },
    ],
  },
  dog: {
    any: [
      {
        say: "Woof! Salve! Salve! Salve!",
        text: "{He} saw you an hour ago. {He} can't believe you're back.",
      },
      {
        say: "Woof! Ecce! Ecce!",
        text: "{He} brought you a stick. {He}'s the best stick. You can look at it, but you can't have it.",
      },
      {
        say: "Woof? Mane?",
        text: "You tell it you'll be right back. {He} sits down to wait, right there, right now.",
      },
    ],
    hungry: [
      { say: "Woof. Carnem? Carnem? Carnem?", text: "{He} hasn't eaten in {his} whole life. {He} says so." },
    ],
  },
};
// What the villagers who don't have a story of their own do while they talk. {He} and {his} fit whoever it is.
export const PEOPLE_TALK = {
  tame: [
    "{He} looks settled in.",
    "{He} tells you all about {his} back. You don't know the word for back, but {he} keeps pointing at it.",
    "{He}'s folding something. {He} unfolds it, and folds it better.",
  ],
  middle: [
    "{He} sniffs your sleeve before {he} says anything.",
    "{He} isn't wearing any shoes. You don't think {he} noticed.",
    "{He} stops in the middle of a word to listen to something in the trees.",
  ],
  wild: [
    "{He} shows you {his} teeth. You're pretty sure it's a smile.",
    "{He} turns around three times before {he} sits down.",
    "{He} says something long and low. It's better wolf than yours.",
  ],
  // They live with the wolves for good
  wildling: [
    { say: "Hrrm.", text: `"I used to have a door," says {name}. "Why?"` },
    { say: "Awoo. Grrf.", text: `"Cold water. Warm pile. Good day."` },
    { say: "Hff.", text: "{He} smells your hair, and sneezes. Then {he} offers you half a rabbit." },
  ],
  hungry: "{He} keeps looking at the storage. {He} hasn't eaten today.",
};
const GROWLS = ["Hrrm.", "Grrf.", "Awoo.", "Rrrf.", "Hff."];
// Wolf sounds with some of the village's words in them
export const readMixed = (text, S) => ({
  id: "mixed",
  known: true, // nothing to ask about
  parts: text
    .split(/([A-Za-z]+)/)
    .filter(Boolean)
    .map((t) => {
      const w = t.toLowerCase();
      if (!WORDS[w] || !knowsWord(w, S)) return { text: t, known: false };
      const en = WORDS[w][0];
      return { text: t[0] === w[0] ? en : en[0].toUpperCase() + en.slice(1), known: true };
    }),
});
// How a phrase sounds from somebody who's getting wilder: a growl after it, and later one in the middle too
export function growly(p, how, n = 0) {
  const g = GROWLS[n % GROWLS.length];
  if (how === "tame") return p;
  if (how === "middle") return { ...p, parts: [...p.parts, { text: " " + g, known: false }] };
  // Split it after the first word that has something behind it
  const all = p.parts.flatMap((q) =>
      q.text
        .split(/(\s+)/)
        .filter(Boolean)
        .map((text) => ({ ...q, text })),
    ),
    at = all.findIndex((q) => /^\s+$/.test(q.text));
  if (at > 0) all[at - 1] = { ...all[at - 1], text: all[at - 1].text.replace(/,$/, "") };
  const cut =
    at < 0 ? all : [...all.slice(0, at), { text: "... grrr... ", known: false }, ...all.slice(at + 1)];
  return { ...p, parts: [{ text: g + " ", known: false }, ...cut] };
}