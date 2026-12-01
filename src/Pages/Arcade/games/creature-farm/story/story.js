// src/Pages/Arcade/games/creature-farm/story/story.js
//
// The Story: "Goop Happens". The words and the battles, as plain data, so it's
// easy to write more. A chapter is a list of steps: a scene (lines of talk) or a
// battle. The farm remembers how far you've got (w.story), shared by both farmers.
//
//   scene line: { who, text }   who: narrator | dot | gooey | barnaby | team
//   battle:     { id, fight, name, foes: [kinds], mult, tip, reward: { coins, goods } }
//               fight: the Fight level it's meant for (a team at that level wins ~80% on Auto; see the tests)

export const CAST = {
  narrator: { name: "",            color: "#c9c3d9" },
  dot:      { name: "Farmer Dot",  color: "#ffb36b" },
  gooey:    { name: "Gooey",       color: "#c9a7ff" },
  barnaby:  { name: "Big Barnaby", color: "#b98aff" },
  team:     { name: "Your team",   color: "#8ee69a" },
};

export const CHAPTERS = [
  {
    n: 1, title: "The Neighbours' Barn",
    blurb: "Goop has taken over Farmer Dot's barn. Somebody has to do something. That somebody is you.",
    steps: [
      { scene: [
        { who: "narrator", text: "A quiet morning on the farm. Too quiet." },
        { who: "dot", text: "HELP! HELLO! NEIGHBOUR! Goop! In my barn! EVERYWHERE!" },
        { who: "dot", text: "They ate my scarecrow. His name was Gerald. He was my best friend." },
        { who: "team", text: "(Your creatures look at each other.)" },
        { who: "dot", text: "Bring your toughest critters. Or your fluffiest. Honestly, I'll take anything." },
      ] },
      { battle: { id: "1-1", fight: 1, name: "Three Goops in a Trenchcoat", foes: ["goop", "goop", "goop"], mult: 1,
        tip: "Your creatures already know what to do: their plan is over their heads. Press Go, or turn on Auto and watch. Tap a creature to change its plan.",
        reward: { coins: 40, goods: { berry: 6 } } } },
      { scene: [
        { who: "dot", text: "You did it! Oh no. There's more. There's always more." },
        { who: "dot", text: "That one's spitting. Don't let it spit on you. It's very rude." },
      ] },
      { battle: { id: "1-2", fight: 1, name: "Spit Happens", foes: ["goop", "spitter", "goop"], mult: 1.05,
        tip: "Goop show what they'll do next, and how hard (the red number). Spitters hit hard: knock them out first.",
        reward: { coins: 50, goods: { carrot: 6 } } } },
      { scene: [
        { who: "gooey", text: "Hi! I'm Gooey! Please don't squish me, I'm only a little guy." },
        { who: "dot", text: "Squish him." },
        { who: "gooey", text: "Wait! I know why they're here! The Goop King lost something, and we're ALL looking for it!" },
        { who: "dot", text: "Lost what?" },
        { who: "gooey", text: "...I forgot. I'm a goop. My brain is also goop." },
        { who: "gooey", text: "Oh! That's my cousin Brian. He's winding up a big one. You might want to stop him." },
      ] },
      { battle: { id: "1-3", fight: 1, name: "Brute Force", foes: ["goop", "brute"], mult: 1.1,
        tip: "The Brute winds up, then SMASHES next round. Stun it first (Rock Toss, Root Snare) and the smash never happens, or shield whoever it's aiming at.",
        reward: { coins: 60, goods: { pebble: 8 } } } },
      { scene: [
        { who: "gooey", text: "Brian's fine. Goop bounces." },
        { who: "dot", text: "My veggie patch! It's all... mossy goop now." },
        { who: "gooey", text: "Ooh, that's my auntie. She hates fire. Just saying." },
      ] },
      { battle: { id: "1-4", fight: 1, name: "The Mossy Patch", foes: ["mossgoop", "bulb", "mossgoop"], mult: 1.15,
        tip: "Moss goop are weak to Emberpups (they take extra). The Goop Bulb heals the others: pop it first!",
        reward: { coins: 70, goods: { moss: 10 } } } },
      { scene: [
        { who: "dot", text: "Why is the hay on fire? Why is the GOOP on fire?" },
        { who: "gooey", text: "Ember goop! They hate water. And a wet goop REALLY hates getting zapped." },
      ] },
      { battle: { id: "1-5", fight: 3, name: "Hot Goop Summer", foes: ["embergoop", "embergoop", "embergoop"], mult: 1.2,
        tip: "Ember goop are weak to Puddlets and Snowpuffs. A Puddlet's attack soaks a goop, then any Zapling zap on it does double. Zap combo!",
        reward: { coins: 80, goods: { ember: 10 } } } },
      { scene: [
        { who: "narrator", text: "The barn doors creak open..." },
        { who: "barnaby", text: "WHO DARES DISTURB BARNABY? I AM BARNABY. OF THE BARN." },
        { who: "gooey", text: "He's very proud of the barn thing." },
        { who: "barnaby", text: "HAVE YOU SEEN A... SMALL... YELLOW... SQUEAKY..." },
        { who: "barnaby", text: "NEVER MIND. FIGHT ME." },
      ] },
      { battle: { id: "1-boss", fight: 3, name: "Big Barnaby", foes: ["barnaby"], mult: 1, boss: true,
        tip: "Barnaby winds up big smashes (stun him or shield up), slams everyone now and then, and sneezes out gooplings at half health. Keep your healer going!",
        reward: { coins: 200, goods: { brick: 4 }, egg: "rare" } } },
      { scene: [
        { who: "barnaby", text: "Ow. Okay. OKAY. You win. Barnaby will leave the barn." },
        { who: "barnaby", text: "Barnaby was only looking for... the Squeaky One." },
        { who: "gooey", text: "THE DUCK! That's it! The Goop King lost his RUBBER DUCK!" },
        { who: "dot", text: "...All of this. For a duck." },
        { who: "gooey", text: "Not A duck. THE duck." },
        { who: "narrator", text: "And so the great Duck Hunt begins. To be continued in Chapter 2!" },
      ] },
    ],
  },
];

export const chapterOf = (n) => CHAPTERS.find(c => c.n === n) || CHAPTERS[0];
export const battleSteps = (ch) => ch.steps.map((s, i) => [s, i]).filter(([s]) => s.battle);
export const findBattle = (id) => { for (const ch of CHAPTERS) for (const s of ch.steps) if (s.battle?.id === id) return { ch, b: s.battle }; return null; };
// How far the farm has got: { ch, at } (step index in that chapter). Finished chapters: at === steps.length.
export const progressOf = (w) => ({ ch: w?.story?.ch || 1, at: w?.story?.at || 0, cleared: w?.story?.cleared || {} });
// Replays keep up with your team: the goop get as much tougher as your team's
// average Fight has grown past what the battle is for (TOUGH: how tough a goop
// team a Fight-N team beats about 3 times in 4, from the balance sims in the
// tests), and pay half the coins and goods, more for the tougher goop (up to
// 1.5×). No egg.
export const REPLAY_SHARE = 0.5;
export const TOUGH = [1, 1, 1.4, 1.75, 1.9, 2.05, 2.55, 3.1, 3.7, 4.25, 4.8];   // by Fight level (index 1–10)
export function replayScale(team, battle) {
  const cs = (team || []).filter(Boolean);
  if (!cs.length) return 1;
  const avg = Math.floor(cs.reduce((n, c) => n + (c.skills?.fight || 1), 0) / cs.length);
  const t = TOUGH[Math.max(1, Math.min(10, avg))] / TOUGH[Math.max(1, Math.min(10, battle?.fight || 1))];
  return Math.round(Math.max(1, t) * 100) / 100;
}
export const replayPay = (scale = 1) => REPLAY_SHARE * Math.min(3, Math.max(1, scale));