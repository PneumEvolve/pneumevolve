// Gatekeepers: HAND-MADE MAPS. Draw a map by typing letters!
//
// Every letter is one square on the map:
//
//   .   grass (you can walk here)            =   road (you can walk here too)
//   #   forest (blocks)                      ^   mountain (blocks)
//   ~   water (blocks)
//
//   T   your town (on level 1)  /  a town you have to win (on later levels)
//   G   the boss gate to the next level (every map needs one)
//   B   the gate back to the level before (every map after level 1 needs one)
//   $   gold mine        W   sawmill (wood)       Q   quarry (stone)
//   R   recruit camp (free tier-1 creatures every week)
//   X   training ground (free tier-3 creatures every week)
//   c   treasure chest   w   pile of wood         s   pile of stone
//   m   a wild monster camp
//
// The game works out how strong each guard is: the further from the start, the tougher.
// Rows don't all have to be the same length (short rows are filled with forest).
//
// To PLAY your map, put its name in LEVEL_MAPS at the bottom, next to the level it should be.
// Levels without a hand-made map get one made by the computer.
// If a map has a mistake (like a letter the game doesn't know), the game makes a computer
// map instead and says what was wrong in the browser console.

export const HANDMADE = {
  "example-valley": {
    name: "Example Valley",
    rows: `
######################################
#....c.....#####......^^^^......s....#
#..........##.....m...^^^.......=....#
#...W====..........=........$===....#
#....#..=====..====.====..........=..#
#.T=====....=..=........=.....~~~..=.#
#....#......====...R....=....~~~~~.=.#
#..w.#......#.......=...=.....~~~..=.#
#....###....#...c...=...======....m=.#
#...........#.......=........=......=#
#.....Q======........====....=..X...=#
#....................#..=....=..=...G#
#...s....c...........#..===========..#
######################################
`,
  },
};

// Which level uses which hand-made map. For example:  2: "example-valley"
export const LEVEL_MAPS = {
};