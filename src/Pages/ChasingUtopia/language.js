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
  horreum: ["the storehouse", 50],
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
    en: "Fill the storehouse.",
    level: 80,
    teaches: ["horreum", "imple"],
    show: "He points at the storehouse and pretends to carry something very heavy into it.",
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