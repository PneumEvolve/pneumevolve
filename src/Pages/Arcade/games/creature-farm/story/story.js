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
  lily:     { name: "Lady Lilypad", color: "#7fd18a" },
  snowgoop: { name: "The Abominable Snowgoop", color: "#cfe6ff" },
  count:    { name: "Count Goopula", color: "#e06a8a" },
  thunder:  { name: "Thunderbelly", color: "#a9c4ff" },
  king:     { name: "The Goop King", color: "#ffd65a" },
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
  {
    n: 2, title: "The Soggy Swamp",
    blurb: "The Goop King's rubber duck floats. So where would a floating duck go? Down the creek, into the Soggy Swamp.",
    steps: [
      { scene: [
        { who: "narrator", text: "The next morning. Gooey is sitting on your porch, wearing a tiny backpack." },
        { who: "gooey", text: "I've been thinking. Which I don't do a lot. Ducks FLOAT, right?" },
        { who: "dot", text: "Rubber ones do." },
        { who: "gooey", text: "So it floated down the creek! To the Soggy Swamp! Where my cousins live. My VERY grumpy cousins." },
        { who: "dot", text: "I'm coming too. I've got wellies." },
      ] },
      { battle: { id: "2-1", fight: 3, name: "Swamp Welcome Party", foes: ["swampgoop", "swampgoop", "goop"], mult: 1.6,
        tip: "Swamp goop are weak to Zaplings: water and zapping don't mix (for them).",
        reward: { coins: 80, goods: { bubble: 8 } } } },
      { scene: [
        { who: "gooey", text: "That was the welcome party. They're not very welcoming." },
        { who: "dot", text: "Something just spat mud on my wellies. On PURPOSE." },
      ] },
      { battle: { id: "2-2", fight: 3, name: "Mud in Your Eye", foes: ["mudspitter", "swampgoop", "mudspitter"], mult: 1.45,
        tip: "Mud Spitters hit hard, and Mosslings soak them right up. Knock the spitters out first.",
        reward: { coins: 90, goods: { moss: 10 } } } },
      { scene: [
        { who: "gooey", text: "Uh oh. Bulbs. They grow in the mud and heal everybody." },
        { who: "dot", text: "Can we pull them up like weeds?" },
        { who: "gooey", text: "That's... actually yes. Pop the bulbs!" },
      ] },
      { battle: { id: "2-3", fight: 4, name: "Bulb Garden", foes: ["bulb", "swampgoop", "bulb", "swampgoop"], mult: 1.35,
        tip: "Two Goop Bulbs heal the others every round. Pop the bulbs first, then mop up.",
        reward: { coins: 100, goods: { berry: 10 } } } },
      { scene: [
        { who: "narrator", text: "SPLOOSH. Something big climbs out of the mud." },
        { who: "gooey", text: "That's Kevin. Kevin's a brute. Kevin LOVES mud." },
        { who: "dot", text: "Everybody loves mud, Kevin. Get out of the way." },
      ] },
      { battle: { id: "2-4", fight: 4, name: "Brute in the Mud", foes: ["brute", "mudspitter", "swampgoop"], mult: 1.45,
        tip: "The Brute winds up, then smashes. Stun it or shield up, and keep the spitter from chipping away at you.",
        reward: { coins: 110, goods: { pebble: 10 } } } },
      { scene: [
        { who: "gooey", text: "There! On the big lily pad! Lady Lilypad's palace!" },
        { who: "dot", text: "It's a log." },
        { who: "gooey", text: "Don't say that to her. Her guards are right there." },
      ] },
      { battle: { id: "2-5", fight: 4, name: "The Lily Guards", foes: ["swampgoop", "brute", "mudspitter"], mult: 1.35,
        tip: "A Brute and a spitter together: stun the Brute's wind-up and the rest is easy.",
        reward: { coins: 120, goods: { bubble: 10 } } } },
      { scene: [
        { who: "lily", text: "Who splashes in MY swamp? I am Lady Lilypad, Queen of Everything Soggy!" },
        { who: "gooey", text: "Your Soggyness! Have you seen a yellow rubber duck?" },
        { who: "lily", text: "Seen it? Every floaty thing in this swamp is MINE. Including your feet if you stay here long enough." },
        { who: "dot", text: "That's not how feet work." },
        { who: "lily", text: "FIGHT ME, FEET-HAVERS!" },
      ] },
      { battle: { id: "2-boss", fight: 4, name: "Lady Lilypad", foes: ["lilypad"], mult: 1.1, boss: true,
        tip: "Lady Lilypad heals her gooplings and slams everyone. Stun her big smash, and keep your healer busy.",
        reward: { coins: 300, goods: { brick: 6 }, egg: "rare" } } },
      { scene: [
        { who: "lily", text: "Oof. Okay. You splash very hard." },
        { who: "lily", text: "Fine. You can have my floaty things. But there's no duck. Only this rubber frog. His name is Steve." },
        { who: "gooey", text: "That's not a duck, that's a frog." },
        { who: "lily", text: "A big snowy goop rolled through here last week. He had something yellow on his head. A hat, maybe?" },
        { who: "dot", text: "Or a DUCK, maybe." },
        { who: "narrator", text: "Up the mountain they go. To be continued in Chapter 3!" },
      ] },
    ],
  },
  {
    n: 3, title: "Frosty Mountain",
    blurb: "A big snowy goop wearing something yellow went up the mountain. Bring a scarf. Bring an Emberpup.",
    steps: [
      { scene: [
        { who: "narrator", text: "Halfway up Frosty Mountain. It is very, very cold." },
        { who: "dot", text: "I can't feel my nose. Is my nose still there?" },
        { who: "gooey", text: "I'm frozen solid. Look, I'm a goop-sicle." },
        { who: "team", text: "(Your Emberpup sits a bit closer to everyone. Everyone appreciates it.)" },
        { who: "gooey", text: "Oh no. Snowball fight. Goop LOVE snowball fights. And they cheat." },
      ] },
      { battle: { id: "3-1", fight: 5, name: "Snowball Fight", foes: ["frostgoop", "frostgoop", "goop"], mult: 1.45,
        tip: "Frost goop are weak to Emberpups, and every third round they slam the whole team.",
        reward: { coins: 130, goods: { snow: 12 } } } },
      { scene: [
        { who: "dot", text: "Was that one spitting ice? That's just mean." },
        { who: "gooey", text: "Ice spitters. My uncle invented them. Nobody likes my uncle." },
      ] },
      { battle: { id: "3-2", fight: 5, name: "Icy Spit", foes: ["frostgoop", "spitter", "frostgoop"], mult: 1.5,
        tip: "The spitter hits hardest: knock it out first. The frost goop slam every third round, so heal before it.",
        reward: { coins: 140, goods: { crystal: 6 } } } },
      { scene: [
        { who: "narrator", text: "A rumble. Then a bigger rumble." },
        { who: "gooey", text: "AVALANCHE!" },
        { who: "dot", text: "Of snow?" },
        { who: "gooey", text: "Of GOOP!" },
      ] },
      { battle: { id: "3-3", fight: 5, name: "Avalanche!", foes: ["frostgoop", "frostgoop", "frostgoop", "frostgoop"], mult: 1.05,
        tip: "Four frost goop, all slamming together. Shields and heals for the big rounds, fire for everything else.",
        reward: { coins: 150, goods: { snow: 14 } } } },
      { scene: [
        { who: "gooey", text: "That's the Ice Brute. He guards the top of the mountain. He's also really bad at hide and seek." },
        { who: "dot", text: "Why?" },
        { who: "gooey", text: "He's huge. And blue. In the snow. Okay, he's actually good at it." },
      ] },
      { battle: { id: "3-4", fight: 6, name: "The Ice Brute", foes: ["icebrute", "frostgoop", "frostgoop"], mult: 1.35,
        tip: "The Ice Brute has thick armor and a huge smash. Emberpups melt it. Stun the wind-up!",
        reward: { coins: 160, goods: { pebble: 14 } } } },
      { scene: [
        { who: "dot", text: "Who plants a garden on top of a mountain?" },
        { who: "gooey", text: "Goop. Goop plants gardens of goop." },
      ] },
      { battle: { id: "3-5", fight: 6, name: "Frozen Garden", foes: ["bulb", "icebrute", "frostgoop"], mult: 1.4,
        tip: "The Bulb keeps healing the Ice Brute. Pop the Bulb, then melt the Brute.",
        reward: { coins: 170, goods: { crystal: 8 } } } },
      { scene: [
        { who: "narrator", text: "At the very top, a giant snowy goop sits on a throne of snow. Something yellow is on his head." },
        { who: "dot", text: "THE DUCK!" },
        { who: "snowgoop", text: "DUCK? This is my HAT. I knitted it myself. It took nine years." },
        { who: "gooey", text: "...It's a beanie. A yellow beanie." },
        { who: "dot", text: "We climbed a whole mountain for a beanie?" },
        { who: "snowgoop", text: "You don't like my beanie? NOBODY INSULTS THE BEANIE!" },
      ] },
      { battle: { id: "3-boss", fight: 6, name: "The Abominable Snowgoop", foes: ["snowgoop"], mult: 1.05, boss: true,
        tip: "Heavy armor and a smash that freezes the bravest critter. Emberpups help, stuns help more, and keep everyone healed.",
        reward: { coins: 400, goods: { crystal: 10 }, egg: "epic" } } },
      { scene: [
        { who: "snowgoop", text: "Okay. Okay! You win. It is a very nice beanie though, right?" },
        { who: "dot", text: "It's a lovely beanie." },
        { who: "snowgoop", text: "Thank you. About your duck... A spooky bat flew over the mountain with something yellow and squeaky. It went into the Whispering Woods." },
        { who: "gooey", text: "The Whispering Woods? Nobody goes in there. It's too... whispery." },
        { who: "narrator", text: "Into the woods! To be continued in Chapter 4!" },
      ] },
    ],
  },
  {
    n: 4, title: "The Whispering Woods",
    blurb: "A spooky bat took the duck into the Whispering Woods. It's dark in there. Bring a Glowmoth.",
    steps: [
      { scene: [
        { who: "narrator", text: "The Whispering Woods. The trees are whispering. Mostly about you." },
        { who: "dot", text: "I'm not scared. Are you scared?" },
        { who: "gooey", text: "I'm extremely scared. My goop is wobbling." },
        { who: "team", text: "(Your Glowmoth lights up the path. Everyone feels a little braver.)" },
        { who: "gooey", text: "Shadow goop! They hate light. Get them, Glowmoth!" },
      ] },
      { battle: { id: "4-1", fight: 6, name: "Things That Go Goop", foes: ["shadowgoop", "shadowgoop", "batgoop", "batgoop"], mult: 1.8,
        tip: "Shadow goop are weak to Glowmoths and Bat goop to Fluffwings. Bats are small: clear them fast.",
        reward: { coins: 180, goods: { glow: 12 } } } },
      { scene: [
        { who: "dot", text: "Bats. Why is it always bats?" },
        { who: "gooey", text: "Because it's spooky. Spooky things need bats. It's the rules." },
      ] },
      { battle: { id: "4-2", fight: 7, name: "Batty", foes: ["batgoop", "batgoop", "batgoop", "batgoop", "shadowgoop"], mult: 1.95,
        tip: "Lots of little bats. Hit-everyone moves are great here, and Fluffwings knock them right out of the air.",
        reward: { coins: 190, goods: { fluff: 12 } } } },
      { scene: [
        { who: "gooey", text: "Ew. Spitters. In the dark. You can't even see where it's coming from." },
        { who: "dot", text: "Glowmoth, a bit brighter please." },
      ] },
      { battle: { id: "4-3", fight: 7, name: "Spooky Spitters", foes: ["shadowgoop", "spitter", "spitter"], mult: 1.95,
        tip: "Two spitters hit very hard. Shield up or knock them out before they get going.",
        reward: { coins: 200, goods: { spark: 10 } } } },
      { scene: [
        { who: "narrator", text: "A shadow moves. A very, very big shadow." },
        { who: "gooey", text: "Oh. That's Gerald." },
        { who: "dot", text: "GERALD? My scarecrow Gerald?" },
        { who: "gooey", text: "No, a different Gerald. Gerald the Brute. Lots of Geralds around here." },
      ] },
      { battle: { id: "4-4", fight: 7, name: "Gerald (Not That One)", foes: ["brute", "shadowgoop", "batgoop"], mult: 2,
        tip: "A Brute with friends. Stun the smash, light up the shadow goop, and swat the bat.",
        reward: { coins: 210, goods: { pebble: 14 } } } },
      { scene: [
        { who: "narrator", text: "A creepy castle appears between the trees. Bulbs grow all along the path to it." },
        { who: "gooey", text: "The Count's garden. He waters it every night. Even though it's goop." },
        { who: "dot", text: "Pop the bulbs! You know the drill." },
      ] },
      { battle: { id: "4-5", fight: 7, name: "The Count's Garden", foes: ["bulb", "shadowgoop", "bulb", "shadowgoop"], mult: 1.5,
        tip: "Two Bulbs healing two shadow goop. Pop the Bulbs first, or you'll be here all night.",
        reward: { coins: 220, goods: { glow: 14 } } } },
      { scene: [
        { who: "count", text: "Good EEEVENING. Who comes to my castle? I am Count Goopula!" },
        { who: "gooey", text: "Count, did your bat steal a rubber duck?" },
        { who: "count", text: "Steal? I do not STEAL. I... borrowed it. For my bath. Then I traded it." },
        { who: "dot", text: "Traded it for WHAT?" },
        { who: "count", text: "A nightlight. I am... a little bit afraid of the dark." },
        { who: "dot", text: "You're a vampire goop who lives in a dark castle in a dark forest." },
        { who: "count", text: "AND I AM VERY BRAVE ABOUT IT. Now leave or FIGHT!" },
      ] },
      { battle: { id: "4-boss", fight: 7, name: "Count Goopula", foes: ["goopula"], mult: 1.3, boss: true,
        tip: "The Count heals his little bat gooplings and slams everyone. Glowmoths help, stuns help more. Keep your team healed!",
        reward: { coins: 500, goods: { lantern: 2 }, egg: "epic" } } },
      { scene: [
        { who: "count", text: "You win, you win. Please don't turn off my nightlight." },
        { who: "dot", text: "We won't. Who did you trade the duck to?" },
        { who: "count", text: "Thunderbelly. The storm goop who lives on the floating mountains. He wanted it to float in his clouds." },
        { who: "gooey", text: "Floating mountains. Of course. Why not." },
        { who: "narrator", text: "Up to the sky! To be continued in Chapter 5!" },
      ] },
    ],
  },
  {
    n: 5, title: "Thunder Peaks",
    blurb: "The duck went up to the floating mountains, where Thunderbelly keeps the storms. It's windy. Hold on to your hat.",
    steps: [
      { scene: [
        { who: "narrator", text: "A rope bridge goes up into the clouds. It is very wobbly." },
        { who: "dot", text: "I do not like this bridge." },
        { who: "gooey", text: "The bridge doesn't like you either. It told me." },
        { who: "narrator", text: "The clouds rumble. Then the clouds GROWL." },
        { who: "gooey", text: "Storm goop! Pebblets are too heavy for their lightning. Stay grounded!" },
      ] },
      { battle: { id: "5-1", fight: 8, name: "Cloudy with a Chance of Goop", foes: ["stormgoop", "cloudspitter", "stormgoop"], mult: 2.3,
        tip: "Storm goop are weak to Pebblets and Cloud Spitters to Fluffwings. Spitters spit twice in a row!",
        reward: { coins: 240, goods: { spark: 14 } } } },
      { scene: [
        { who: "dot", text: "Did that cloud just zap me?" },
        { who: "gooey", text: "It's a lightning round! Four at once!" },
      ] },
      { battle: { id: "5-2", fight: 8, name: "Lightning Round", foes: ["stormgoop", "stormgoop", "stormgoop", "stormgoop"], mult: 1.6,
        tip: "Four storm goop slamming every other round. Shields and heals keep you standing; Pebblets hit them hardest.",
        reward: { coins: 250, goods: { crystal: 10 } } } },
      { scene: [
        { who: "narrator", text: "It starts to rain. The rain is goop." },
        { who: "dot", text: "My hair. MY HAIR." },
        { who: "gooey", text: "Cloud spitters. Three of them. Grab an umbrella. Or a Fluffwing." },
      ] },
      { battle: { id: "5-3", fight: 8, name: "Spit Storm", foes: ["cloudspitter", "cloudspitter", "cloudspitter"], mult: 2.35,
        tip: "Three spitters that spit twice in a row. Take them down fast, one at a time, and shield whoever they're aiming at.",
        reward: { coins: 260, goods: { fluff: 14 } } } },
      { scene: [
        { who: "gooey", text: "That's a sky brute. He's a brute. But in the sky." },
        { who: "dot", text: "How does a brute even get up here?" },
        { who: "gooey", text: "Very slowly. Took him ages." },
      ] },
      { battle: { id: "5-4", fight: 9, name: "The Sky Brute", foes: ["brute", "stormgoop", "cloudspitter"], mult: 2.55,
        tip: "A Brute, a storm goop and a spitter. Stun the smash, then pick them off.",
        reward: { coins: 270, goods: { pebble: 16 } } } },
      { scene: [
        { who: "narrator", text: "A garden floats on a cloud. Of course it does." },
        { who: "dot", text: "Bulbs again? Really?" },
        { who: "gooey", text: "They get everywhere. Like glitter." },
      ] },
      { battle: { id: "5-5", fight: 9, name: "Storm Garden", foes: ["bulb", "stormgoop", "bulb", "cloudspitter"], mult: 2.6,
        tip: "Two Bulbs heal everything. Pop them first while the spitter's busy.",
        reward: { coins: 280, goods: { spark: 16 } } } },
      { scene: [
        { who: "narrator", text: "On the highest peak, a huge storm goop sits in a bubble bath of clouds. A yellow duck floats next to him." },
        { who: "dot", text: "THE DUCK! The actual duck!" },
        { who: "thunder", text: "MINE. It floats in my clouds. It squeaks when I squeeze it. SQUEAK." },
        { who: "gooey", text: "It's the Goop King's duck! He's very sad without it!" },
        { who: "thunder", text: "Then the Goop King can come and get it. Through my LIGHTNING!" },
      ] },
      { battle: { id: "5-boss", fight: 9, name: "Thunderbelly", foes: ["thunder"], mult: 1.35, boss: true,
        tip: "Thunderbelly slams everyone again and again. Shields and heals every few rounds, Pebblets to hit hard, and stun his big smash.",
        reward: { coins: 600, goods: { crystal: 14 }, egg: "epic" } } },
      { scene: [
        { who: "thunder", text: "Okay. OKAY. Take the duck. It was a very good duck." },
        { who: "narrator", text: "You pick up the duck. It squeaks. Everyone cheers." },
        { who: "gooey", text: "We did it! We got the duck! Let's take it to the Goop King!" },
        { who: "thunder", text: "Good luck with that. His guards think YOU stole it. They're coming to get you." },
        { who: "dot", text: "...Of course they are." },
        { who: "narrator", text: "To the Goop King's Castle! To be continued in Chapter 6!" },
      ] },
    ],
  },
  {
    n: 6, title: "The Goop King's Castle",
    blurb: "You have the duck! Now give it back to the Goop King. His guards think you stole it, so it won't be easy.",
    steps: [
      { scene: [
        { who: "narrator", text: "A huge purple castle made of goop. It wobbles a little in the wind." },
        { who: "gooey", text: "Home sweet home! Well. The King's home. I live in a puddle out back." },
        { who: "dot", text: "We just knock and say here's your duck, right?" },
        { who: "narrator", text: "A guard spots the duck in your hands." },
        { who: "gooey", text: "...They think we stole it. GUARDS! WE'RE THE GOOD GUYS!" },
      ] },
      { battle: { id: "6-1", fight: 9, name: "The Drawbridge", foes: ["guard", "goop", "goop"], mult: 2.6,
        tip: "Royal Guards have heavy armor and big smashes. Stun the wind-up and take out the little goop first.",
        reward: { coins: 320, goods: { brick: 8 } } } },
      { scene: [
        { who: "dot", text: "They're shooting goop at us from the walls!" },
        { who: "gooey", text: "Royal Archers! They're a very good shot. Mostly at me." },
      ] },
      { battle: { id: "6-2", fight: 9, name: "Archers on the Wall", foes: ["archer", "archer", "guard"], mult: 2.25,
        tip: "Two archers hit hard every round. Take them out quickly, and shield up when the Guard winds up.",
        reward: { coins: 340, goods: { crystal: 12 } } } },
      { scene: [
        { who: "narrator", text: "Inside the walls, a golden garden. Golden bulbs. Golden goop." },
        { who: "gooey", text: "The Royal Garden. Those bulbs heal more than any other bulb. They're show-offs." },
      ] },
      { battle: { id: "6-3", fight: 10, name: "The Royal Garden", foes: ["royalbulb", "guard", "royalbulb", "archer"], mult: 2.15,
        tip: "Royal Bulbs heal a LOT. Pop them first, then deal with the Guard and the archer.",
        reward: { coins: 360, goods: { cake: 4 } } } },
      { scene: [
        { who: "dot", text: "Two guards. Two very big guards." },
        { who: "gooey", text: "Those are the King's best guards. Brenda and also Brenda." },
        { who: "dot", text: "They're both called Brenda?" },
        { who: "gooey", text: "It makes roll call very easy." },
      ] },
      { battle: { id: "6-4", fight: 10, name: "Guards! Guards!", foes: ["guard", "guard", "goop"], mult: 2.45,
        tip: "Two Royal Guards with huge smashes. Stun one, shield against the other, and don't let both smash together.",
        reward: { coins: 380, goods: { brick: 10 } } } },
      { scene: [
        { who: "narrator", text: "The throne room doors. Guards, archers and a golden bulb stand in front of them." },
        { who: "gooey", text: "Last ones. Then we see the King." },
        { who: "dot", text: "Hold on tight to that duck, everybody." },
      ] },
      { battle: { id: "6-5", fight: 10, name: "The Throne Room Door", foes: ["guard", "archer", "archer", "royalbulb"], mult: 2.35,
        tip: "Everything at once! Pop the bulb, drop the archers, stun the Guard. You've got this.",
        reward: { coins: 400, goods: { crystal: 14 } } } },
      { scene: [
        { who: "narrator", text: "The doors open. The Goop King sits on an enormous throne. He looks very, very grumpy." },
        { who: "king", text: "WHO DARES MARCH INTO MY THRONE ROOM? WITH MY... MY..." },
        { who: "king", text: "MY DUCK! THIEVES! DUCK THIEVES!" },
        { who: "gooey", text: "Your Majesty, no! We FOUND it! We're bringing it BACK!" },
        { who: "king", text: "A LIKELY STORY! FACE THE WRATH OF THE GOOP KING!" },
        { who: "dot", text: "Oh, come ON." },
      ] },
      { battle: { id: "6-boss", fight: 10, name: "The Goop King", foes: ["goopking"], mult: 1.6, boss: true,
        tip: "The final battle! The King slams, smashes, heals his gooplings and has the thickest armor of all. Use everything you've learned!",
        reward: { coins: 1000, goods: { cake: 6, crystal: 16 }, egg: "legendary" } } },
      { scene: [
        { who: "king", text: "Wait. Wait! Stop! You... you really were bringing it back?" },
        { who: "narrator", text: "You hold out the duck. The Goop King squeezes it. SQUEAK." },
        { who: "king", text: "Squeaky... My mum gave me this duck. When I was a tiny goopling. I've had it for three hundred years." },
        { who: "king", text: "I'm so sorry. I sent goop everywhere looking for it. Into barns. Into swamps. Into scarecrows." },
        { who: "dot", text: "You owe me a scarecrow." },
        { who: "king", text: "I shall build you the finest scarecrow in all the land! Out of goop!" },
        { who: "dot", text: "Not out of goop." },
        { who: "king", text: "Out of not-goop! And from this day on, you are all ROYAL DUCK KNIGHTS!" },
        { who: "gooey", text: "Can I be one too? I helped. Mostly by forgetting things." },
        { who: "king", text: "Gooey, you are a Royal Duck Knight AND Royal Remembering Advisor." },
        { who: "gooey", text: "I'm going to forget that." },
        { who: "narrator", text: "And so the goop went home, the farms were safe, and the duck was never lost again. Probably." },
        { who: "narrator", text: "THE END. (For now...)" },
      ] },
    ],
  },
];

export const chapterOf = (n) => CHAPTERS.find(c => c.n === n) || CHAPTERS[0];
export const battleSteps = (ch) => ch.steps.map((s, i) => [s, i]).filter(([s]) => s.battle);
export const findBattle = (id) => { for (const ch of CHAPTERS) for (const s of ch.steps) if (s.battle?.id === id) return { ch, b: s.battle }; return null; };
// How far the farm has got: { ch, at } (step index in that chapter). Finished chapters: at === steps.length.
export const progressOf = (w) => ({ ch: w?.story?.ch || 1, at: w?.story?.at || 0, cleared: w?.story?.cleared || {} });
export const hasChapter = (n) => CHAPTERS.some(c => c.n === n);
// Where the story is now: a finished chapter rolls on to the next one (if there is one yet).
export function storyPos(w) {
  const p = progressOf(w);
  if (p.at >= chapterOf(p.ch).steps.length && hasChapter(p.ch + 1)) return { ...p, ch: p.ch + 1, at: 0 };
  return p;
}
// Every battle in story order, and the one after a given battle (null after the very last).
export const ALL_BATTLES = CHAPTERS.flatMap(c => c.steps.filter(s => s.battle).map(s => s.battle.id));
export const nextBattleId = (bid) => { const i = ALL_BATTLES.indexOf(bid); return i >= 0 && i < ALL_BATTLES.length - 1 ? ALL_BATTLES[i + 1] : null; };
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