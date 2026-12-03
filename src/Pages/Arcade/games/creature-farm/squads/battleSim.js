// src/Pages/Arcade/games/creature-farm/squads/battleSim.js
//
// Squad Battle: like Clash Royale, with your creatures against the goop.
//   Field     two lanes (top, bottom) with a river in the middle. Each side has a tower in
//             each lane and a big building at the back: your Barn, their Goop Nest. Towers
//             and the big buildings shoot anything of the other side in range.
//   Cards     yours are squads of 3 same-species creatures (squads.js); theirs are goop
//             cards (Swarm, Brute, Spitters…). Same energy for both, same 4-card hands.
//             You drop on your half; the lane is whichever half (top/bottom) you drop in.
//   Units     walk up their lane to the next enemy building, stopping to fight anything that
//             comes close. Creatures use their picked moves (the Wilds fight engine).
//   Winning   wreck the Nest = win on the spot. Otherwise after 3 minutes, whoever wrecked
//             more towers wins; still even: 1 minute of overtime, next tower wins; still even:
//             whoever has more building health left. Energy fills twice as fast in the last minute.
//   Your squads are real creatures: a squad can't be out twice. They stay on the field until
//   they're knocked out; the card comes back once the whole squad is down. Goop cards just cycle.
//   The goop think: they answer your pushes with the card that counters what you sent,
//   save up for pushes of their own and hit your weaker lane. Easy plays slow and sloppy,
//   Hard plays fast and sharp. Goop and towers scale with your deck's Fight level.
import { makeUnit, spawnFoe, rand, cast, wantsToCast, tickUnits, damage, heal, fx, living, nearest, dist, dmgMul, spdMul, ROLES, TIERS } from "../wilds/wildsSim";
import { friendBonus } from "../friends";
import { hasPerk } from "../farmer";
import { deckOf, SQUAD_SIZE } from "./squads";

export const FIELD = { W: 960, H: 540, MID: 480, LANES: [150, 390] };
export const HAND = 4;
export const ENERGY_MAX = 10, ENERGY_START = 5, ENERGY_PER_SEC = 1 / 2.8;
export const MATCH = 180, OVERTIME = 60, DOUBLE_AT = 120;
export const DROP_MAX = FIELD.MID - 40;            // you drop left of this; the goop right of MID + 40
export const LEVELS = {
  easy:   { name: "Easy",   mul: 0.9,  react: 1.6, sloppy: 0.45, pushAt: 9, coins: 70 },
  normal: { name: "Normal", mul: 1,    react: 0.9, sloppy: 0.15, pushAt: 8, coins: 120 },
  hard:   { name: "Hard",   mul: 1.1,  react: 0.45, sloppy: 0,   pushAt: 7, coins: 200 },
};
export const TUNE = { towerHp: 1700, kingHp: 2800, towerDmg: 40, kingDmg: 55, towerCd: 1.0, towerRange: 210, kingRange: 190, aggro: 170, unitMul: 1.75, goopDmg: 6.2 };

// ── Cards ────────────────────────────────────────────────────────────────────
// What each species is for, in one line, and what it beats (shown on the card). The
// "beats" lists are checked by the tests (squad vs goop card, one on one).
export const ROLE_COST = { Striker: 4, Caster: 4, Bruiser: 3, Guardian: 4, Skirmisher: 3, Tank: 3, Support: 2, Healer: 2 };
// Squad Battle tuning per species (on top of their usual stats), so every card has a job
// and a couple of real counters instead of one or two species winning everything.
export const SPECIES_MUL = {
  emberpup: { dmg: 0.62 }, zapling: { dmg: 0.8 }, fluffwing: { dmg: 1.4, hp: 1.1 }, mossling: { dmg: 1.1, hp: 1.2 },
  pebblet: { hp: 1.4 }, snowpuff: { hp: 1.1 }, glowmoth: { dmg: 1.3, hp: 1.2 }, puddlet: {},
};
export const SPECIES_CARD = {
  pebblet:   { job: "Tank: soaks hits, pulls goop onto itself", beats: ["gang"] },
  snowpuff:  { job: "Guardian: tough, slows goop down", beats: ["rush", "gang"] },
  mossling:  { job: "Bruiser: roots goop, heals itself", beats: ["gang"] },
  emberpup:  { job: "Striker: burns big targets down fast", beats: ["brute"] },
  puddlet:   { job: "Healer: keeps the squads next to it alive", beats: [] },
  fluffwing: { job: "Skirmisher: fast, hits from range", beats: ["spit"] },
  glowmoth:  { job: "Support: dazzles goop, powers up friends", beats: ["bulb"] },
  zapling:   { job: "Caster: chain zaps hit whole crowds", beats: ["swarm", "rush"] },
};
export const GOOP_CARDS = {
  swarm: { name: "Goopling Swarm", cost: 2, units: [["swarm", 5]], job: "Lots of tiny fast goop" },
  gang:  { name: "Goop Gang",      cost: 3, units: [["goop", 3]], job: "Three goop" },
  spit:  { name: "Spitters",       cost: 3, units: [["spitter", 2]], job: "Hit from range, run from melee" },
  brute: { name: "Brute",          cost: 5, units: [["brute", 1]], job: "One huge goop that smashes", hp: 0.34, dmg: 0.65 },
  bulb:  { name: "Bulb Crew",      cost: 4, units: [["bulb", 1], ["goop", 2]], job: "A healer bulb and two goop", hp: 0.65 },
  rush:  { name: "Goop Rush",      cost: 4, units: [["goop", 2], ["swarm", 3]], job: "Goop with gooplings" },
};
export const GOOP_DECK = ["swarm", "gang", "spit", "brute", "bulb", "rush", "gang", "spit"];
// What the goop play against your species (bigger = better answer). The mirror of SPECIES_CARD.
const GOOP_VS = {
  swarm: { pebblet: 2, puddlet: 2, snowpuff: 1, emberpup: -1, zapling: -2 },
  gang:  { fluffwing: 2, glowmoth: 2, puddlet: 1, pebblet: -2, mossling: -2, snowpuff: -2 },
  spit:  { pebblet: 2, snowpuff: 2, mossling: 2, fluffwing: -2 },
  brute: { zapling: 2, puddlet: 2, glowmoth: 2, emberpup: -2 },
  bulb:  { pebblet: 2, snowpuff: 1, mossling: 1, glowmoth: -2 },
  rush:  { fluffwing: 2, emberpup: 2, zapling: -2, snowpuff: -2 },
};

// Counters are real: hitting something you beat does COUNTER_MUL damage (both ways).
export const COUNTER_MUL = 1.5;
export const goopBeats = (card, sp) => (GOOP_VS[card]?.[sp] || 0) >= 2;
function counterHook(src, target, a) {
  if (src.side === 0 && target.side === 1 && target.card && cardBeats(src.species).includes(target.card)) return a * COUNTER_MUL;
  if (src.side === 1 && target.side === 0 && src.card && target.species && goopBeats(src.card, target.species)) return a * COUNTER_MUL;
  return a;
}

export const squadCost = (sq) => {
  const role = ROLES[sq.species]?.role;
  return Math.max(1, (ROLE_COST[role] || 3) - (SQUAD_SIZE - sq.cids.length));
};
export const cardBeats = (sp) => SPECIES_CARD[sp]?.beats || [];

// ── Scaling ──────────────────────────────────────────────────────────────────
export function teamFight(world, squads) {
  const cs = squads.flatMap(s => s.cids).map(id => world.creatures?.[id]).filter(Boolean);
  return cs.length ? cs.reduce((n, c) => n + (c.skills?.fight || 1), 0) / cs.length : 1;
}
// Goop cards grow with your deck's Fight: creatures get +12% health and damage a level, and
// on top of that more moves, supers, hats and Pure Power, so the goop need a lot more
// (balanced with the bots in the tests). Towers grow with plain creature damage, so they
// always take about as long to knock down.
export const statScale = (f) => (1 + 0.12 * (f - 1)) * (1 + 0.27 * (f - 1)) * (1 + 0.02 * (f - 1) ** 2);
export const towerScale = (f) => (1 + 0.12 * (f - 1)) * (1 + 0.05 * (f - 1));
// (the Wilds route curve, for reference)
export function goopScale(f) {
  const pts = TIERS.map(T => [T.fight, T.hp, T.dmg]);
  if (f >= pts[pts.length - 1][0]) { const [x, h, d] = pts[pts.length - 1]; return { hp: h * (1 + 0.15 * (f - x)), dmg: d * (1 + 0.1 * (f - x)) }; }
  for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) {
    const [x0, h0, d0] = pts[i - 1], [x1, h1, d1] = pts[i], k = Math.max(0, (f - x0) / (x1 - x0));
    return { hp: h0 + (h1 - h0) * k, dmg: d0 + (d1 - d0) * k };
  }
  return { hp: 1, dmg: 1 };
}

// ── Setup ────────────────────────────────────────────────────────────────────
const building = (st, side, kind, lane, x, y) => {
  const king = kind === "king", hp = Math.round((king ? TUNE.kingHp : TUNE.towerHp) * st.bScale.hp);
  return { id: `b${st.nextId++}`, side, kind, lane, x, y, hp, maxHp: hp, armor: 3, isBase: true, st: {}, flash: 0,
    dmg: (king ? TUNE.kingDmg : TUNE.towerDmg) * st.bScale.dmg, range: king ? TUNE.kingRange : TUNE.towerRange, cd: TUNE.towerCd, atkT: 1 };
};
function shuffle(st, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(st) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ── Frontier tiles: a tile's level (1-8) sets how tough the GOOP are ─────────
// You always bring your whole rested deck (hand of 4). The level sets the goop: which cards
// they have, how strong they are, how many cards they get to play (a nest never runs out),
// towers from level 4, and how big their nest is. Little fights are short on their own:
// beat the cards they have and push the nest down.
export const GOOP_UNLOCK = ["swarm", "gang", "spit", "rush", "bulb", "brute"];
export const TILE_TUNE = { base: 0.5, per: 0.065, supply0: 2, supply: 2 };
export function tileRules(lv) {
  const L = Math.max(1, Math.min(8, Math.round(lv)));
  const cards = GOOP_UNLOCK.slice(0, Math.min(6, L + 1));
  return {
    level: L, cards, ghand: Math.min(HAND, cards.length),
    towers: L >= 4, nest: L <= 3 ? 0.06 + 0.05 * L : 0.2 + 0.8 * (L / 8), towerHp: 0.6 + 0.4 * (L / 8),
    brain: L <= 3 ? "easy" : "normal", mul: TILE_TUNE.base + TILE_TUNE.per * L,
    match: L <= 3 ? 90 : 180, nest8: L >= 8,
    supply: L >= 8 ? Infinity : TILE_TUNE.supply0 + TILE_TUNE.supply * L,      // goop cards they can play (a nest never runs out)
  };
}

export function newBattle(world, uid, level = "normal", seed = Math.floor(Math.random() * 1e9), deck = null, tile = null, terrain = "plain") {
  const squads = (deck || deckOf(world, uid)).filter(s => s.cids.length);
  const R = tile ? tileRules(tile) : null;
  const L = R ? R.brain : LEVELS[level] ? level : "normal";
  const st = {
    v: 2, mode: "battle", phase: "fight", rng: (seed >>> 0) || 1, nextId: 1, t: 0, wait: 1.5, paused: false,
    tier: 0, depth: 0, bless: { claws: 0, fur: 0, paws: 0, luck: 0 }, squad: [], enemies: [], fx: [], log: [], level: L,
  };
  st.dmgHook = counterHook;
  const T = TERRAIN[terrain] || TERRAIN.plain;
  st.terrain = TERRAIN[terrain] ? terrain : "plain"; st.spdX = T.spd || 1; st.healX = T.heal || 1; st.oneLane = !!T.oneLane;
  const f = teamFight(world, squads), k = statScale(f), kb = towerScale(f);
  // (goop health grows like creature damage does, with all its moves; goop damage grows like creature health)
  const mul = R ? R.mul : LEVELS[L].mul;
  st.gScale = { hp: k * mul * TUNE.unitMul, dmg: kb * mul * TUNE.goopDmg };
  st.bScale = { hp: kb, dmg: kb };                                  // towers: the same on both sides
  st.tile = R ? R.level : null; st.match = R ? R.match : MATCH; st.handSize = HAND;
  const [top, bot] = FIELD.LANES;
  st.bld = (!R || R.towers)
    ? [building(st, 0, "king", null, 70, 270), building(st, 0, "tower", 0, 175, top), building(st, 0, "tower", 1, 175, bot),
       building(st, 1, "king", null, 890, 270), building(st, 1, "tower", 0, 785, top), building(st, 1, "tower", 1, 785, bot)]
    : [building(st, 0, "king", null, 70, 270), building(st, 1, "king", null, 890, 270)];
  if (st.oneLane) st.bld = st.bld.filter(b => b.lane !== 1);   // narrow pass: no bottom lane
  if (R) for (const b of st.bld) { const m = b.side === 1 && b.kind === "king" ? R.nest : R.towerHp; b.maxHp = b.hp = Math.round(b.maxHp * m); }
  const cr = {};
  for (const s of squads) for (const id of s.cids) cr[id] = world.creatures[id];
  const order = shuffle(st, squads.map(s => s.id));
  const gDeck = R ? Array.from({ length: 8 }, (_, i) => R.cards[i % R.cards.length]) : GOOP_DECK;
  const gOrder = shuffle(st, gDeck);
  st.b = {
    uid: String(uid), squads: Object.fromEntries(squads.map(s => [s.id, { id: s.id, name: s.name, species: s.species, cids: s.cids }])), cr,
    battlecry: hasPerk(world, uid, "battlecry"),
    hand: order.slice(0, st.handSize), queue: order.slice(st.handSize), out: {},
    energy: ENERGY_START, crowns: [0, 0], deployed: [], played: [], downed: [], drops: 0, result: null, overtime: false,
  };
  const gh = R ? R.ghand : HAND;
  st.g = { hand: gOrder.slice(0, gh), queue: gOrder.slice(gh), energy: ENERGY_START, think: 2, plays: 0, supply: R ? R.supply : Infinity };
  return st;
}

// ── Playing cards ────────────────────────────────────────────────────────────
export const laneOf = (y, st) => (st?.oneLane ? 0 : y < FIELD.H / 2 ? 0 : 1);
const snapY = (y, st) => { const l = FIELD.LANES[laneOf(y, st)]; return Math.max(l - 70, Math.min(l + 70, y)); };

// ── Terrain (Frontier tiles) ─────────────────────────────────────────────────
// One kind gets +25% health and damage there, and each terrain has one twist.
export const TERRAIN = {
  plain: { name: "Open field", boost: null, desc: "Nothing special." },
  marsh: { name: "Marsh", boost: "puddlet", desc: "Puddlets +25%. Everyone moves slower in the mud.", spd: 0.75 },
  rocky: { name: "Rocky ground", boost: "pebblet", desc: "Pebblets +25%. Tiny gooplings trip on the rocks (Swarms are weaker).", swarm: 0.7 },
  burnt: { name: "Burnt forest", boost: "emberpup", desc: "Emberpups +25%. Dry ground: all healing is 40% weaker.", heal: 0.6 },
  windy: { name: "Windy hills", boost: "fluffwing", desc: "Fluffwings +25%. The wind pushes everyone along faster.", spd: 1.25 },
  pass:  { name: "Narrow pass", boost: "snowpuff", desc: "Snowpuffs +25%. Only one lane: everything goes up the top.", oneLane: true },
};
export const TERRAIN_BOOST = 0.25;

export function deploy(st, sqId, x, y) {
  const b = st.b;
  if (b.result || !b.hand.includes(sqId)) return false;
  const sq = b.squads[sqId], cost = squadCost(sq);
  if (b.energy < cost - 1e-9) return false;
  x = Math.max(110, Math.min(DROP_MAX, x)); y = snapY(Math.max(40, Math.min(FIELD.H - 30, y)), st);
  b.energy -= cost;
  const lane = laneOf(y, st), n = sq.cids.length;
  const units = sq.cids.map((id, i) => {
    const u = makeUnit(st, b.cr[id], 0);
    u.x = x + (u.role === "Tank" || u.role === "Guardian" ? 18 : u.range > 100 ? -18 : 0); u.y = y + (i - (n - 1) / 2) * 30;
    u.sq = sqId; u.lane = lane;
    const fb = friendBonus(b.cr[id], sq.cids.filter(o => o !== id));
    if (fb) { u.dmg *= 1 + fb; u.friendB = fb; }
    if (b.battlecry) u.dmg *= 1.1;
    if (b.shrine) u.dmg *= 1 + 0.1 * b.shrine;                       // Frontier shrines you hold
    if (TERRAIN[st.terrain]?.boost === u.species) { u.dmg *= 1 + TERRAIN_BOOST; u.maxHp = Math.round(u.maxHp * (1 + TERRAIN_BOOST)); u.hp = u.maxHp; }
    const M = SPECIES_MUL[u.species] || {};
    if (M.hp) { u.maxHp = Math.round(u.maxHp * M.hp); u.hp = u.maxHp; }
    if (M.dmg) u.dmg *= M.dmg;
    return u;
  });
  st.squad.push(...units);
  b.out[sqId] = true;
  b.hand = b.hand.filter(id => id !== sqId);
  if (b.queue.length) b.hand.push(b.queue.shift());
  for (const id of sq.cids) if (!b.deployed.includes(id)) b.deployed.push(id);
  if (!b.played.includes(sqId)) b.played.push(sqId);
  b.drops++;
  say(st, `${sq.name} into the ${lane ? "bottom" : "top"} lane!`);
  return true;
}

export function goopDeploy(st, card, x, y) {
  const g = st.g, C = GOOP_CARDS[card];
  if (st.b.result || !g.hand.includes(card) || g.energy < C.cost - 1e-9 || !(g.supply > 0)) return false;
  g.supply--;
  x = Math.max(FIELD.MID + 40, Math.min(850, x)); y = snapY(y, st);
  g.energy -= C.cost;
  const lane = laneOf(y, st);
  let i = 0;
  for (const [kind, m] of C.units) for (let k = 0; k < m; k++, i++) {
    const e = spawnFoe(st, kind, x + (kind === "bulb" || kind === "spitter" ? 22 : 0) + (rand(st) - 0.5) * 16, y + ((i % 5) - 2) * 18);
    e.maxHp = Math.round(e.maxHp * st.gScale.hp * (C.hp || 1) * (kind === "swarm" && TERRAIN[st.terrain]?.swarm || 1)); e.hp = e.maxHp; e.dmg *= st.gScale.dmg * (C.dmg || 1); e.heals *= st.gScale.dmg;
    e.lane = lane; e.card = card;
  }
  g.hand = g.hand.filter((c, j) => j !== g.hand.indexOf(card));
  g.queue.push(card);
  g.hand.push(g.queue.shift());
  g.plays++;
  return true;
}

function say(st, text) { st.log = [text, ...st.log].slice(0, 6); }

// ── The goop's brain ─────────────────────────────────────────────────────────
// Every so often (faster on Hard):
//   1. defend: any lane your creatures have pushed into, if their goop there can't hold it,
//      with the card that best answers what you sent (never one your creatures beat, unless
//      the tower's about to go), dropped by their tower so it helps
//   2. punish: you just spent your energy? push the lane you're not in
//   3. push: with enough saved up, a Brute (or their toughest card) in front, then the card
//      that's best against whatever's waiting in that lane behind it
// Otherwise they save up. Easy is slow and sometimes picks at random.
const cardVs = (c, units) => units.reduce((n, u) => n + (GOOP_VS[c]?.[u.species] || 0) - (cardBeats(u.species).includes(c) ? 2 : 0), 0);
function goopThink(st) {
  const g = st.g, L = LEVELS[st.level], lanes = FIELD.LANES;
  const can = g.hand.filter(c => GOOP_CARDS[c].cost <= g.energy && g.supply > 0);
  if (!can.length) return;
  const sloppy = () => rand(st) < L.sloppy;
  const myTower = (lane) => st.bld.find(b => b.side === 1 && b.kind === "tower" && b.lane === lane && b.hp > 0);
  const king = st.bld.find(b => b.side === 1 && b.kind === "king");
  const hp = (list) => list.reduce((n, u) => n + u.hp, 0);
  // 1. defend
  const threat = [0, 1].map(l => living(st.squad).filter(u => u.lane === l && u.x > FIELD.MID - 40));
  const guard = [0, 1].map(l => hp(living(st.enemies).filter(e => e.lane === l && e.x > FIELD.MID - 60)));
  const danger = (l) => hp(threat[l]) * (threat[l].some(u => u.x > (myTower(l) || king).x - 160) ? 1.6 : 1);
  for (const l of [0, 1].sort((a, b) => danger(b) - danger(a))) {
    const tHp = hp(threat[l]);
    if (!tHp || guard[l] >= tHp * 0.7) continue;
    const near = threat[l].some(u => u.x > (myTower(l) || king).x - 160);
    let options = can.filter(c => cardVs(c, threat[l]) >= 0);
    if (!options.length && near) options = can;                    // the tower's going: anything will do
    if (!options.length) continue;
    const score = (c) => cardVs(c, threat[l]) * 2 + GOOP_CARDS[c].cost * 0.2;
    const pick = sloppy() ? can[Math.floor(rand(st) * can.length)] : [...options].sort((a, b) => score(b) - score(a))[0];
    const tw = myTower(l);
    goopDeploy(st, pick, tw ? tw.x - 55 : king.x - 90, lanes[l]);
    return;
  }
  const theirs = (l) => st.bld.find(b => b.side === 0 && b.kind === "tower" && b.lane === l && b.hp > 0);
  const mineIn = (l) => living(st.squad).filter(u => u.lane === l);
  const push = (l) => {
    const pushing = living(st.enemies).filter(e => e.lane === l && e.x < FIELD.MID + 200);
    const waiting = mineIn(l);
    const tank = ["brute", "bulb", "gang"].find(c => can.includes(c));
    const pick = !pushing.length ? (tank || can[0]) : [...can].sort((a, b) => cardVs(b, waiting) - cardVs(a, waiting) || GOOP_CARDS[b].cost - GOOP_CARDS[a].cost)[0];
    return goopDeploy(st, pick, pushing.length ? 845 : 830, lanes[l]);
  };
  // 2. punish
  if (!sloppy() && st.b.energy < 3 && g.energy >= 6) {
    const l = [0, 1].sort((a, b) => mineIn(a).length - mineIn(b).length || (theirs(a)?.hp ?? 0) - (theirs(b)?.hp ?? 0))[0];
    if (push(l)) return;
  }
  // 3. push
  const late = st.t >= st.match - (MATCH - DOUBLE_AT);
  if (g.energy >= L.pushAt - (late ? 1 : 0) || g.energy >= ENERGY_MAX - 0.3) {
    const l = sloppy() ? Math.floor(rand(st) * 2) : [0, 1].sort((a, b) => (theirs(a)?.hp ?? 1e9) - (theirs(b)?.hp ?? 1e9) || mineIn(a).length - mineIn(b).length)[0];
    push(l);
  }
}

// ── One step ─────────────────────────────────────────────────────────────────
const alive = (b) => b.hp > 0;
function laneTarget(st, u) {
  const side = u.side === 0 ? 1 : 0;
  return st.bld.find(b => b.side === side && b.kind === "tower" && b.lane === u.lane && alive(b)) || st.bld.find(b => b.side === side && b.kind === "king" && alive(b));
}
function stepTo(u, to, spd, dt) {
  const dx = to.x - u.x, dy = to.y - u.y, d = Math.hypot(dx, dy);
  if (d < 1) return;
  const m = Math.min(d, spd * dt);
  u.x += (dx / d) * m; u.y += (dy / d) * m;
}
// walk up the lane to a building (cross at the lane's bridge), straight at units
const waypoint = (u, t) => (t.isBase && Math.abs(u.x - t.x) > 110 ? { x: t.x, y: FIELD.LANES[u.lane] } : t);

function act(st, u, dt) {
  const mine = u.side === 0;
  const foes = mine ? living(st.enemies) : living(st.squad);
  const allies = mine ? living(st.squad) : living(st.enemies);
  const s = u.st, stuck = s.root > 0 || s.stun > 0;
  const aggro = Math.max(TUNE.aggro, u.range + 40);
  // moves (creatures): only goop near this creature count, so a move never flies across the map
  if (mine && u.abs?.length) {
    const near = foes.filter(e => dist(e, u) < 300);
    if (near.length) {
      const all = st.enemies; st.enemies = near;
      u.abs.forEach((a, n) => { if (a.auto && a.t <= 0 && wantsToCast(st, u, a.k, near)) cast(st, u, n); });
      st.enemies = all;
    }
  }
  // who to go for
  let target = null, healing = false;
  if (!mine && s.taunt > 0) target = st.squad.find(x => x.id === s.tauntBy && !x.ko && dist(x, u) < 260) || null;
  if (!target && (mine ? u.healer : u.kind === "bulb")) {
    const hurt = allies.filter(a => a !== u && a.hp < a.maxHp * (mine ? 0.8 : 0.9) && dist(a, u) < 260).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) { target = hurt; healing = true; }
  }
  if (!target) {
    const keep = u.tgt && (foes.find(e => e.id === u.tgt) || st.bld.find(b => b.id === u.tgt && alive(b)));
    const close = nearest(u, foes.filter(e => dist(e, u) < aggro));
    target = close || (keep && keep.isBase ? keep : null) || laneTarget(st, u);
    if (u.kind === "bulb" && !healing) target = null;             // bulbs don't fight: they follow their goop
    u.tgt = target?.id || null;
  }
  if (u.kind === "bulb" && !target) { const pal = nearest(u, allies.filter(a => a !== u)); if (pal && dist(pal, u) > 60 && !stuck) stepTo(u, pal, u.spd, dt); return; }
  if (!target) return;
  const d = dist(u, target), reach = u.range + (target.isBase ? 40 : 10);
  if (!stuck && d > reach) stepTo(u, waypoint(u, target), u.spd * (mine ? spdMul(st, u) : 1) * (s.wind > 0 ? 1.3 : 1) * (st.spdX || 1), dt);
  else if (!stuck && u.kind === "spitter" && d < u.range * 0.5 && !target.isBase) stepTo(u, { x: u.x + (u.x - target.x), y: u.y + (u.y - target.y) }, u.spd * 0.6, dt);
  u.face = target.x >= u.x ? 1 : -1;
  if (d <= reach + 6 && !s.stun && u.atkT <= 0) {
    if (healing) {
      if (mine) { u.atkT = u.cd / spdMul(st, u); heal(st, target, u.dmg * 4 * dmgMul(st, u)); fx(st, { k: "shot", x: u.x, y: u.y - 18, x2: target.x, y2: target.y - 14, col: "#7fd4ff" }); }
      else { u.atkT = u.cd; heal(st, target, u.heals); fx(st, { k: "shot", x: u.x, y: u.y - 18, x2: target.x, y2: target.y - 14, col: "#9cff7a" }); }
    } else {
      u.atkT = mine ? u.cd / spdMul(st, u) : u.cd;
      damage(st, target, mine ? u.dmg * dmgMul(st, u) : u.dmg, u);
      if (u.range > 100) fx(st, { k: "shot", x: u.x, y: u.y - 18, x2: target.x, y2: target.y - 14, col: mine ? (u.species === "zapling" ? "#c49bff" : u.species === "puddlet" ? "#7fd4ff" : "#ffe36b") : "#ff9a4a" });
      else fx(st, { k: "hit", x: target.x, y: target.y - 14 });
    }
  }
}

export function stepBattle(st, dt) {
  for (const f of st.fx) f.t += dt;
  st.fx = st.fx.filter(f => f.t < (f.k === "num" || f.k === "heal" ? 0.9 : f.k === "label" ? 1.2 : 0.5));
  const b = st.b, g = st.g;
  if (b.result || st.paused) return;
  if (st.wait > 0) { st.wait = Math.max(0, st.wait - dt); return; }
  st.t += dt;
  const dbl = st.match - (MATCH - DOUBLE_AT);
  const rate = ENERGY_PER_SEC * (st.t >= dbl ? 2 : 1);
  b.energy = Math.min(ENERGY_MAX, b.energy + rate * dt);
  g.energy = Math.min(ENERGY_MAX, g.energy + rate * dt);
  if (st.t - dt < dbl && st.t >= dbl) say(st, "Last minute: double energy!");
  // the goop's turn to think
  g.think -= dt;
  if (g.think <= 0) { g.think = LEVELS[st.level].react * (0.75 + rand(st) * 0.5); goopThink(st); }

  const units = [...living(st.squad), ...living(st.enemies)];
  tickUnits(st, units, dt);
  for (const u of living(st.squad)) act(st, u, dt);
  for (const e of living(st.enemies)) act(st, e, dt);
  // buildings shoot the nearest enemy unit in range
  for (const bd of st.bld) {
    if (!alive(bd)) continue;
    bd.atkT -= dt; if (bd.flash) bd.flash = Math.max(0, bd.flash - dt);
    if (bd.atkT > 0) continue;
    const foes = (bd.side === 0 ? living(st.enemies) : living(st.squad)).filter(u => dist(u, bd) <= bd.range);
    const t = nearest(bd, foes);
    if (!t) { bd.atkT = 0.2; continue; }
    bd.atkT = bd.cd;
    damage(st, t, bd.dmg, bd);
    fx(st, { k: "shot", x: bd.x, y: bd.y - 50, x2: t.x, y2: t.y - 14, col: bd.side === 0 ? "#ffe36b" : "#c49bff" });
  }
  // keep units apart, keep them on the field
  for (const list of [living(st.squad), living(st.enemies)]) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], c = list[j], d = dist(a, c), min = a.kind === "brute" || c.kind === "brute" ? 40 : 26;
    if (d > 0 && d < min) { const p = (min - d) / 2 / d; a.x -= (c.x - a.x) * p; a.y -= (c.y - a.y) * p; c.x += (c.x - a.x) * p; c.y += (c.y - a.y) * p; }
  }
  for (const u of [...st.squad, ...st.enemies]) { u.x = Math.max(20, Math.min(FIELD.W - 20, u.x)); u.y = Math.max(50, Math.min(FIELD.H - 14, u.y)); }
  // the fallen leave
  st.enemies = st.enemies.filter(e => e.hp > 0);
  for (const u of st.squad) if (u.ko) u.koT = (u.koT || 0) + dt;
  st.squad = st.squad.filter(u => !(u.ko && u.koT > 1.2));
  for (const id of Object.keys(b.out)) if (!st.squad.some(u => u.sq === id)) {
    delete b.out[id];
    if (!b.downed.includes(id)) b.downed.push(id);
    if (b.hand.length < st.handSize) b.hand.push(id); else b.queue.push(id);
  }
  // buildings falling
  for (const bd of st.bld) if (bd.hp <= 0 && !bd.down) {
    bd.down = true; bd.hp = 0;
    b.crowns[bd.side === 1 ? 0 : 1]++;
    fx(st, { k: "boom", x: bd.x, y: bd.y - 20, r: 70, col: bd.side === 1 ? "#c49bff" : "#ff8a5a" });
    say(st, bd.side === 1 ? (bd.kind === "king" ? "The Goop Nest is wrecked!" : "A goop tower falls!") : (bd.kind === "king" ? "The Barn is down…" : "They wrecked one of your towers!"));
    if (bd.kind === "king") return end(st, bd.side === 1);
    if (b.overtime) return end(st, bd.side === 1);           // overtime: next tower wins
  }
  // the clock
  if (!b.overtime && st.t >= st.match) {
    if (b.crowns[0] !== b.crowns[1]) return end(st, b.crowns[0] > b.crowns[1]);
    b.overtime = true; say(st, "Overtime! Next tower wins.");
  }
  if (b.overtime && st.t >= st.match + OVERTIME) {
    const share = (side) => st.bld.filter(x => x.side === side).reduce((n, x) => n + x.hp / x.maxHp, 0);
    return end(st, share(0) >= share(1));
  }
}

function end(st, won) {
  const b = st.b;
  b.result = { won, crowns: [...b.crowns], secs: Math.round(st.t), drops: b.drops, cids: b.deployed.slice(0, 40), squads: [...b.played], downed: [...b.downed], level: st.level, tile: st.tile, overtime: b.overtime };
  say(st, won ? "You win!" : "The goop win this one.");
}

// ── Bots (tests and balancing) ───────────────────────────────────────────────
// "spam": plays whatever it can afford as soon as it can, in a random lane.
// "smart": answers goop on its side with a squad that beats them; otherwise saves up and
// pushes with a tank in front and the rest behind.
export function botTurn(st, kind) {
  const b = st.b;
  const can = b.hand.filter(id => squadCost(b.squads[id]) <= b.energy);
  if (!can.length) return;
  if (kind === "spam") { deploy(st, can[Math.floor(rand(st) * can.length)], 380, FIELD.LANES[Math.floor(rand(st) * 2)]); return; }
  // "tight": like smart, but only plays when it has to (goop on its side) or when nobody's out
  if (kind === "tight" && !living(st.enemies).some(e => e.x < FIELD.MID + 40) && living(st.squad).length) return;
  const sp = (id) => b.squads[id].species;
  const beatsScore = (id, cards) => cards.reduce((n, c) => n + (cardBeats(sp(id)).includes(c) ? 2 : 0) - (goopBeats(c, sp(id)) ? 2 : 0), 0);
  // 1. defend: goop over the river, and not enough of us there to stop them
  const threat = [0, 1].map(l => living(st.enemies).filter(e => e.lane === l && e.x < FIELD.MID + 40));
  const lane = [0, 1].sort((a, c) => threat[c].reduce((n, e) => n + e.hp, 0) - threat[a].reduce((n, e) => n + e.hp, 0))[0];
  const tHp = threat[lane].reduce((n, e) => n + e.hp, 0);
  const guard = living(st.squad).filter(u => u.lane === lane && u.x < FIELD.MID + 60).reduce((n, u) => n + u.hp, 0);
  if (tHp > 0 && guard < tHp * 0.8) {
    const cards = threat[lane].map(e => e.card);
    const pick = [...can].sort((x, y) => beatsScore(y, cards) - beatsScore(x, cards) || squadCost(b.squads[x]) - squadCost(b.squads[y]))[0];
    deploy(st, pick, Math.max(200, Math.min(DROP_MAX, Math.min(...threat[lane].map(e => e.x)) - 60)), FIELD.LANES[lane]);
    return;
  }
  // 2. push (never sit on full energy): the lane whose goop tower is weaker, tank first,
  //    then whatever beats the goop standing in that lane
  if (b.energy >= 7) {
    const goopT = (l) => st.bld.find(x => x.side === 1 && x.kind === "tower" && x.lane === l);
    const pl = [0, 1].sort((x, y) => (goopT(x)?.hp ?? 0) - (goopT(y)?.hp ?? 0) || living(st.squad).filter(u => u.lane === y).length - living(st.squad).filter(u => u.lane === x).length)[0];
    const pushing = living(st.squad).filter(u => u.lane === pl);
    const there = living(st.enemies).filter(e => e.lane === pl).map(e => e.card);
    const tank = can.find(id => ["Tank", "Guardian"].includes(ROLES[sp(id)]?.role));
    const pick = !pushing.length && tank ? tank : [...can].sort((x, y) => beatsScore(y, there) - beatsScore(x, there) || squadCost(b.squads[y]) - squadCost(b.squads[x]))[0];
    deploy(st, pick, pushing.length ? Math.max(150, Math.min(DROP_MAX, Math.max(...pushing.map(u => u.x)) - 40)) : DROP_MAX, FIELD.LANES[pl]);
  }
}
export function autoPlay(st, kind = "smart", maxSecs = 400, dt = 0.1) {
  let think = 0;
  for (let t = 0; t < maxSecs && !st.b.result; t += dt) {
    think -= dt;
    if (think <= 0) { think = 0.5; botTurn(st, kind); }
    stepBattle(st, dt);
  }
  return st.b.result;
}