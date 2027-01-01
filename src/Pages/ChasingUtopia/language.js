// Chasing Utopia: the villagers' Latin.
// read() turns a phrase into Latin, English, or a mix, depending on what the boy knows.

// Single words: [English, the language meter at which the boy understands it by himself]
// Latin words change their endings. Keep important words in ONE form (always "carnem", never "carnis")
// or the player won't recognise them. Every word in PHRASES has to be in here.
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
  quis: ["who", 50],
  es: ["are you", 50],
  unde: ["from where", 50],
  venis: ["are you coming", 50],
  eamus: ["let's go", 50],
  exspectavi: ["I waited for", 80],
  potesne: ["can you", 80],
  mecum: ["with me", 50],
  grave: ["heavy", 50],
  est: ["it's", 50],
  non: ["not", 20],
  venio: ["I'm coming", 50],
  in: ["in", 20],
  flumen: ["the river", 50],
  pluit: ["it's raining", 20],
  carotas: ["carrots", 20],
  amo: ["I love", 50],
  pellem: ["a fur", 50],
  silva: ["the forest", 50],
  vocat: ["is calling", 80],
  audio: ["I hear", 50],
  male: ["bad", 50],
  oles: ["you smell", 50],
  pisces: ["fish", 50],
  dormire: ["to sleep", 50],
};

// la: what they say, en: what it means, level: the meter at which the whole phrase is understood,
// show: how they act it out when he asks. Asking teaches him the phrase, and every word in it.
export const PHRASES = {
  who: { la: "Quis es?", en: "Who are you?", level: 50, show: "He points at you and shrugs." },
  whence: {
    la: "Unde venis?",
    en: "Where do you come from?",
    level: 50,
    show: "He points at you, then all around him.",
  },
  here: { la: "Ecce.", en: "Here.", level: 20, show: "He holds something out to you." },
  eat: { la: "Ede!", en: "Eat!", level: 20, show: "He pretends to chew." },
  youHaveMeat: {
    la: "Carnem habes!",
    en: "You have meat!",
    level: 50,
    show: "He points at the meat in your hand.",
  },
  hello: {
    la: "Salve, puer.",
    en: "Hello, boy.",
    level: 50,
    show: "He lifts one open hand. Then he points at you.",
  },
  haveMeat: {
    la: "Carnem habes?",
    en: "Do you have meat?",
    level: 50,
    show: "He points at your hands, pretends to chew, and tilts his head.",
  },
  bewareWolves: {
    la: "Cave lupos!",
    en: "Beware of the wolves!",
    level: 50,
    show: "He holds two fingers up like ears and howls. It's a terrible howl.",
  },
  wait: { la: "Mane.", en: "Wait.", level: 20, show: "He holds up a flat hand and leaves it there." },
  notYet: { la: "Nondum.", en: "Not yet.", level: 50, show: "He pokes the meat and shakes his head." },
  again: {
    la: "Iterum?",
    en: "Again?",
    level: 50,
    show: "He draws a circle in the air with one finger, then does it again.",
  },
  alwaysCook: {
    la: "Semper ego coquo!",
    en: "I'm always the one cooking!",
    level: 100,
    show: "He points at himself, the fire, himself, the fire, himself.",
  },
  learn: { la: "Disce, puer.", en: "Learn, boy.", level: 50, show: "He taps his head, then yours." },
  makeFire: {
    la: "Ignem fac.",
    en: "Make fire.",
    level: 50,
    show: "He knocks two stones together until one sparks.",
  },
  haveFire: {
    la: "Ignem habes?",
    en: "Do you have fire?",
    level: 50,
    show: "He points at his own fire, then across the river.",
  },
  good: { la: "Bene!", en: "Good!", level: 20, show: "He nods, a lot." },
  sawYou: {
    la: "Vidi te inter lupos.",
    en: "I saw you among the wolves.",
    level: 80,
    show: "He points at his eyes, at you, and at the forest. Then he shows you his teeth.",
  },
  villageNeeds: {
    la: "Vicus carnem desiderat.",
    en: "The village needs meat.",
    level: 80,
    show: "He waves an arm at all the houses, then holds his stomach.",
  },
  helpMe: {
    la: "Potesne me adiuvare?",
    en: "Can you help me?",
    level: 80,
    show: "He points at you, then at himself. He holds out both hands and waits.",
  },
  thanks: { la: "Gratias.", en: "Thank you.", level: 20, show: "He puts a hand on his chest." },
  letsGo: {
    la: "Eamus.",
    en: "Let's go.",
    level: 50,
    show: "He points at the bridge and walks on the spot.",
  },
  seeWolves: {
    la: "Lupos video.",
    en: "I see wolves.",
    level: 50,
    show: "He points at his eyes, then past you, and takes a step back.",
  },
  waited: {
    la: "Te exspectavi.",
    en: "I've been waiting for you.",
    level: 80,
    show: "He points at you, then at the sun. He drags his finger all the way across the sky.",
  },
  sit: { la: "Sede, puer.", en: "Sit, boy.", level: 20, show: "He pats the step again." },
  comfort: { la: "Solacium.", en: "Comfort.", level: 50, show: "He leans back and closes his eyes." },
  grows: {
    la: "Vicus crescet.",
    en: "The village will grow.",
    level: 80,
    show: "He points at the houses, then lifts his hand higher and higher. Then he points at you.",
  },
  fillIt: {
    la: "Horreum imple.",
    en: "Fill the storage.",
    level: 80,
    show: "He points at where the meat goes, and pretends to carry something very heavy into it.",
  },
  makeHut: {
    la: "Casam fac.",
    en: "Make a hut.",
    level: 80,
    show: "He leans his fingertips together like a roof.",
  },
  wantHut: {
    la: "Casam volo.",
    en: "I want a hut.",
    level: 80,
    show: "He leans his fingertips together like a roof, and stands under them.",
  },
  money: {
    la: "Pecunia.",
    en: "Money.",
    level: 50,
    show: "He rubs his thumb and fingers together, and his eyes go shiny.",
  },
  wantShop: {
    la: "Tabernam volo.",
    en: "I want a shop.",
    level: 80,
    show: "He stands behind nothing and leans on it, like there's a counter there.",
  },
  plantIt: {
    la: "In terram pone.",
    en: "Put it in the ground.",
    level: 80,
    show: "She pushes her thumb into the dirt and drops nothing into the hole, very carefully.",
  },
  heavy: {
    la: "Grave est!",
    en: "It's heavy!",
    level: 50,
    show: "He pretends to pick up something enormous, and falls over.",
  },
  helpCarry: {
    la: "Porta mecum.",
    en: "Carry with me.",
    level: 80,
    show: "He picks up one end of something that isn't there, and waits for you to get the other end.",
  },
  saveIt: {
    la: "Carnem serva.",
    en: "Save the meat.",
    level: 80,
    show: "He puts away something that isn't there, closes a door that isn't there, and gives it a pat.",
  },
  notComing: {
    la: "Non venio.",
    en: "I'm not coming.",
    level: 50,
    show: "He folds his arms and plants his feet.",
  },
  riverRises: {
    la: "Flumen crescet.",
    en: "The river will rise.",
    level: 80,
    show: "He points at the river. Then he lifts his hand, a little higher than his knee.",
  },
  itRains: {
    la: "Pluit!",
    en: "It's raining!",
    level: 20,
    show: "He points at the sky, and wiggles his fingers all the way down.",
  },
  lovesCarrots: {
    la: "Carotas amo.",
    en: "I love carrots.",
    level: 50,
    show: "He pulls something out of the ground that isn't there, and hugs it.",
  },
  wantFur: { la: "Pellem volo.", en: "I want a fur.", level: 80, show: "He pets his own arm, and shivers." },
  lovesWolves: {
    la: "Lupos amo.",
    en: "I love the wolves.",
    level: 50,
    show: "He holds two fingers up like ears, and puts his other hand on his heart.",
  },
  forestCalls: {
    la: "Silva me vocat.",
    en: "The forest is calling me.",
    level: 80,
    show: "He points across the river, cups a hand behind his ear, and points at himself.",
  },
  hearWolves: {
    la: "Lupos audio.",
    en: "I hear the wolves.",
    level: 50,
    show: "He holds two fingers up like ears. Then he pulls on his own.",
  },
  smellBad: {
    la: "Male oles.",
    en: "You smell bad.",
    level: 50,
    show: "He holds his nose, and points at you.",
  },
  seeFish: {
    la: "Pisces video.",
    en: "I see fish.",
    level: 50,
    show: "He points at his eyes, and then wiggles his hand through the air.",
  },
  wantSleep: {
    la: "Dormire volo.",
    en: "I want to sleep.",
    level: 50,
    show: "He puts his hands together, and lays his head on them.",
  },
};

// ---------- Understanding ----------
export const wordsIn = (id) => PHRASES[id].la.toLowerCase().match(/[a-z]+/g);
const knowsWord = (w, S) => S.words.includes(w) || S.lang >= WORDS[w][1];
// He has learned the whole phrase
const solved = (id, S) => S.phrases.includes(id) || S.lang >= PHRASES[id].level;
// or he knows every word in it, so he can work it out even if they're in a funny order
const clear = (id, S) => wordsIn(id).every((w) => knowsWord(w, S));
export const knows = (id, S) => solved(id, S) || clear(id, S);
// How many of the words he understands: [how many, out of how many]
export const grasp = (line, S) =>
  line.reduce(
    ([got, all], id) => {
      const words = wordsIn(id);
      return [
        got + (solved(id, S) ? words.length : words.filter((w) => knowsWord(w, S)).length),
        all + words.length,
      ];
    },
    [0, 0],
  );
// 2 out of 3 words is enough to answer, everywhere. So is 2 out of 3 phrases.
export const understands = (line, S) => {
  const [got, all] = grasp(line, S);
  return got * 3 >= all * 2 || line.filter((id) => knows(id, S)).length * 3 >= line.length * 2;
};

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
// What the villagers who don't have a story of their own do while they talk. {He}, {his} and {him} fit whoever it is.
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
// One thing each person wants to say every day. game.js decides when each of them makes sense.
// line: what they say, see: what it looks like before he understands it,
// yes: the answer that fits and what happens then, no: the one that doesn't, give: a better one if he has it on him
export const SAYINGS = {
  hungry: {
    line: ["haveMeat"],
    see: "{He} looks at your hands, and then behind your back.",
    give: ["Give {him} 1 cooked meat", "{He} eats it so fast that {he} has to sit down."],
    yes: ["Show {him} your empty hands", "{He} nods, and shows you {his} own. They're empty too."],
    no: [
      "Pat your stomach",
      "{He} looks at your stomach. {He} looks at {his} own. That isn't what {he} meant.",
    ],
  },
  tent: {
    line: ["wantHut"],
    see: "{He}'s standing next to {his} tent with {his} arms crossed.",
    yes: [
      "Pretend to chop down a tree",
      "{He} gets it right away, and helps you carry the tree that isn't there.",
    ],
    no: ["Crawl into {his} tent", "{He} waits outside until you come back out. It takes a while."],
  },
  wolves: {
    line: ["seeWolves"],
    see: "{He} stopped moving. {He}'s looking at something behind you.",
    yes: ["Scratch the wolf behind its ear", "It closes its eyes. {He} takes one step closer. Just one."],
    no: ["Run", "{He} runs too. It takes you both a while to notice that nobody is chasing you."],
  },
  river: {
    line: ["riverRises"],
    see: "{He} keeps looking at the bridge.",
    yes: [
      "Point at the storage",
      "{He} counts something on {his} fingers. Then {he} goes to check on the meat.",
    ],
    no: ["Jump up and down", "Now you're both worried, but not about the same thing."],
  },
  rain: {
    line: ["itRains", "again"],
    see: "{He}'s holding both hands over {his} head.",
    yes: ["Hold yours over {his} head, too", "It doesn't work at all. You both stay like that anyway."],
    no: ["Wave at {him}", "{He} waves back with one hand, and gets wet."],
  },
  sleepy: {
    line: ["wantSleep"],
    see: "{His} eyes keep closing while {he} looks at you.",
    yes: [
      "Walk {him} home",
      "{He}'s asleep before you get to the end of the path. {He} keeps walking anyway.",
    ],
    no: ["Howl, to wake {him} up", "It works. {He} isn't happy about it."],
  },
  cook: {
    line: ["again", "alwaysCook"],
    see: "{He}'s pointing at things, faster and faster.",
    yes: [
      "Stir it for a while",
      "{He} sits down for the first time today. {He} tells you you're doing it wrong, and {he} looks very happy about it.",
    ],
    no: [
      "Hold out your hands for some",
      "{He} looks at your hands for a long time. Then {he} starts over, louder.",
    ],
  },
  heavy: {
    line: ["heavy", "helpCarry"],
    see: "{He}'s bent over, and {he} won't let go of something.",
    yes: [
      "Take the other end",
      "You carry it together for a few steps. Then {he} remembers which way {he} was going.",
    ],
    no: ["Clap", "{He} would clap too, but then {he}'d drop it."],
  },
  wild: {
    line: ["hello", "lovesWolves"],
    see: "{He}'s lying in the grass, looking at the forest.",
    yes: ["Show {him} where they like to be scratched", "{He} practices on your head."],
    no: ["Throw {him} a stick", "{He} looks at it. {He} almost goes to get it."],
  },
  calling: {
    line: ["wait", "forestCalls"],
    see: "{He}'s standing very still, with one ear toward the river.",
    yes: ["Listen with {him}", "It's mostly wind. {He} hears something in it, though, and so do you."],
    no: ["Shout back at it", "Everybody comes out to see what's wrong. The forest doesn't answer."],
  },
  howls: {
    line: ["wait", "hearWolves"],
    see: "{He} holds one finger up, and doesn't move.",
    yes: ["Howl, very quietly", "{He} howls back, even quieter. You both check if anybody heard."],
    no: ["Cover {his} ears", "{He} waits politely until you're done."],
  },
  fur: {
    line: ["good", "wantFur"],
    see: "{He} keeps petting your bag.",
    yes: ["Measure {his} shoulders with your hands", "{He} stands up very straight, and holds {his} breath."],
    no: ["Take a step back", "{He} pretends {he} was looking at something else."],
  },
  carrot: {
    line: ["good", "lovesCarrots"],
    see: "{He}'s staring at the field.",
    give: ["Give {him} 1 carrot", "{He} breaks it in two, and gives you the smaller half."],
    yes: ["Show {him} where they grow", "{He} knows where they grow. {He} lets you show {him} anyway."],
    no: ["Look for a rabbit", "There isn't one. {He} helps you look for a while."],
  },
  fish: {
    line: ["here", "seeFish"],
    see: "{He}'s looking at the river with both hands on {his} knees.",
    yes: ["Look where {he}'s pointing", "There it is. You both watch it leave."],
    no: ["Wave at the river", "Whatever {he} was looking at is gone now."],
  },
  money: {
    line: ["here", "money"],
    see: "{He}'s hiding something in {his} hand, and {he} really wants you to know it.",
    yes: [
      "Show {him} what's in your cheek",
      "{He} takes a step back. Then {he} puts {his} own in {his} cheek, just to try it.",
    ],
    no: ["Try to eat it", "{He} closes {his} hand just in time."],
  },
  fire: {
    line: ["haveFire"],
    see: "{He}'s rubbing {his} hands together.",
    yes: [
      "Point across the river, and nod",
      "{He} looks over there for a long time. {He} didn't know wolves could have one.",
    ],
    no: ["Blow on {his} hands", "It helps a little. It isn't what {he} asked."],
  },
  needs: {
    line: ["villageNeeds", "helpMe"],
    see: "{He} looks into the storage, and then at you.",
    yes: ["Pretend to pounce", "{He} jumps. Then {he} laughs, and points you at the bridge."],
    no: ["Look into the storage, too", "Now you both know what's in there."],
  },
  thanks: {
    line: ["good", "thanks"],
    see: "{He}'s holding an empty bowl.",
    yes: [
      "Put a hand on your chest, too",
      "You both stand there like that. Somebody walks by, and does it too.",
    ],
    no: ["Look into the bowl", "It's empty. You could see that from over there."],
  },
  beware: {
    line: ["wait", "bewareWolves"],
    see: "{He} leans in close, and whispers.",
    yes: ["Nod, very seriously", "{He} pats you on the shoulder. {He} has no idea."],
    no: ["Growl", "{He} says it again, a lot louder, and points at you."],
  },
  smell: {
    line: ["hello", "smellBad"],
    see: "{He} wrinkles {his} nose at you.",
    yes: [
      "Go and stand on the other side of {him}",
      "The wind is better over here. {He} gives you a very big nod.",
    ],
    no: ["Say thank you", "{He} doesn't know what to do with that."],
  },
  sit: {
    line: ["hello", "sit"],
    see: "{He} moves over a little.",
    yes: ["Sit down next to {him}", "You both look at the river until one of you has something to do."],
    no: ["Sniff where {he} was sitting", "{He} sits back down on it, quickly."],
  },
  grows: {
    line: ["hello", "grows"],
    see: "{He}'s looking at the roofs, one at a time.",
    yes: ["Count them with {him}", "You get to the last one, and {he} holds up one more finger."],
    no: ["Measure how tall {he} is", "{He}'s the same as yesterday."],
  },
  hello: {
    line: ["hello"],
    see: "{He} stops what {he}'s doing when {he} sees you.",
    yes: ["Lift one hand", "{He} looks so happy that you lift the other one, too."],
    no: ["Sniff {his} hand", "{He} lets you. Then {he} wipes it on {his} shirt."],
  },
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