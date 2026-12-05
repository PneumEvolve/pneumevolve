// src/Pages/Arcade/games/creature-farm/story/storySim.js
//
// The Story's battles: fast, turn-based, and never more than 3 moves per creature.
//
//   Each round: every creature already has a plan (its own smart "auto" choice),
//   shown above its head. Change any plan you like (or none) and press Go, or
//   switch on Auto and the rounds play themselves. Your team acts first, in
//   order, then the goop do what they said they'd do (their intents are shown).
//
//   Moves: a basic Attack, plus the creature's first 2 type moves (the 2nd opens
//   at Fight 3), the same ones it has in the Wilds. Moves have cooldowns in rounds.
//   Each move can be set to Auto (it uses it by itself) or off (only when you say).
//
//   Learn-able tricks:
//     · stun a goop that's Winding Up and its big hit never lands
//     · Puddlet attacks Soak; a Zapling zap on a soaked goop does double
//     · stunned goop take +30% from everything
//     · some goop are weak to a type (moss goop: Emberpup, ember goop: Puddlet / Snowpuff)
//
// Pure functions on plain objects (the co-op room keeps the state on the host).

import { movePool, pickedMoves, superOf, isPure, PURE_POWER } from "../wilds/wildsSim";
import { battleBonus } from "../battleBonus";
import { ROLES } from "../wilds/wildsSim";
import { SPECIES } from "../species";

export const MAX_ROUNDS = 40;
export const COMBO_ZAP = 2;          // zap on a soaked goop
export const STUN_BONUS = 1.3;       // hits on a stunned goop
export const TUNE = { foeHp: 1.9, foeDmg: 2.5, lvl: 0.12, spread: 0.12 };   // balance knobs (see the balance sim in the tests)

// ── moves ─────────────────────────────────────────────────────────────────────
// target: foe (pick a goop) · self · ally (auto-picks the most hurt) · team · foes (all)
export const SMOVES = {
  attack:   { name: "Attack",        cd: 0, target: "foe",  desc: "A normal hit." },
  shell:    { name: "Shell Up",      cd: 3, target: "self", desc: "Pulls the goop's attacks onto itself and takes 60% less damage for 2 rounds." },
  rock:     { name: "Rock Toss",     cd: 3, target: "foe",  desc: "A big hit (×1.8) that stuns: the goop skips its turn." },
  snare:    { name: "Root Snare",    cd: 4, target: "foe",  desc: "Tangles up to 2 goop (the one you pick first): they skip their turn." },
  thorns:   { name: "Thorn Coat",    cd: 3, target: "self", desc: "Pulls the goop's attacks onto itself for a round; anything that hits it takes half the damage back (2 rounds)." },
  burst:    { name: "Flame Burst",   cd: 3, target: "foes", desc: "Hits every goop (×0.8) and sets them burning for 2 rounds." },
  dash:     { name: "Blaze Dash",    cd: 3, target: "foe",  desc: "A huge hit (×2.2) that leaves it burning." },
  splash:   { name: "Splash Heal",   cd: 4, target: "team", desc: "Heals the whole team by 22%." },
  bubble:   { name: "Bubble Shield", cd: 2, target: "ally", desc: "The most hurt friend takes 60% less damage for 2 rounds." },
  gust:     { name: "Gust",          cd: 3, target: "foes", desc: "Blows every goop back: a little damage, and their next hit is 40% weaker." },
  volley:   { name: "Feather Volley",cd: 2, target: "foes", desc: "Feathers hit every goop (×0.7)." },
  glow:     { name: "Glow Up",       cd: 4, target: "team", desc: "The whole team hits 40% harder for 2 rounds." },
  dazzle:   { name: "Dazzle",        cd: 3, target: "foes", desc: "Every goop's hits are 40% weaker for 2 rounds." },
  chain:    { name: "Chain Zap",     cd: 2, target: "foes", desc: "Zaps up to 3 goop (double on soaked ones)." },
  static:   { name: "Static Field",  cd: 3, target: "foe",  desc: "A zap that leaves the goop Shocked: it takes 50% more from everyone for 2 rounds." },
  iceshell: { name: "Ice Shell",     cd: 3, target: "self", desc: "Pulls the goop's attacks onto itself, takes 60% less for 2 rounds, and heals itself 15%." },
  snowmelt: { name: "Snowmelt",      cd: 4, target: "team", desc: "Heals the whole team by 18% and puts out burns." },
  // 3rd moves (open at Fight 5)
  stone:    { name: "Stone Skin",    cd: 4, target: "team", desc: "The whole team takes 35% less damage for 2 rounds." },
  bloom:    { name: "Overgrowth",    cd: 4, target: "team", desc: "Heals itself 35%, and the whole team heals 8% a round for 3 rounds." },
  kindle:   { name: "Kindle",        cd: 4, target: "self", desc: "For 2 rounds it hits 40% harder and its hits set the goop burning." },
  rain:     { name: "Gentle Rain",   cd: 4, target: "team", desc: "Heals the whole team 20%, puts out burns, and soaks every goop (Zaplings love that)." },
  tailwind: { name: "Tailwind",      cd: 4, target: "team", desc: "The whole team hits 25% harder for 2 rounds, and everyone's moves are ready 1 round sooner." },
  moon:     { name: "Moonbeam",      cd: 3, target: "ally", desc: "Heals the most hurt friend by half." },
  overcharge:{ name: "Overcharge",   cd: 4, target: "self", desc: "Hits 80% harder for 2 rounds." },
  chill:    { name: "Frost Breath",  cd: 3, target: "foe",  desc: "Freezes a goop: it skips its turn, and its hits are 40% weaker for 2 rounds." },
  // supers: the 4th move (opens at Fight 8). Charges up during the fight, once per battle.
  avalanche:{ name: "Avalanche",     cd: 0, target: "foes", super: true, desc: "SUPER: a huge rockslide hits every goop (×2) and stuns them all." },
  grove:    { name: "Ancient Grove", cd: 0, target: "foes", super: true, desc: "SUPER: roots every goop (they skip their turn) and hurts them all (×1.4)." },
  inferno:  { name: "Inferno",       cd: 0, target: "foes", super: true, desc: "SUPER: a wall of fire hits every goop (×2.4) and leaves them burning for 3 rounds." },
  tide:     { name: "Tidal Wave",    cd: 0, target: "team", super: true, desc: "SUPER: knocked-out friends get back up at 40%, and everyone heals 35%." },
  cyclone:  { name: "Cyclone",       cd: 0, target: "foes", super: true, desc: "SUPER: a whirlwind stuns every goop, hurts them (×1.2) and makes their hits 40% weaker for 2 rounds." },
  starfall: { name: "Starfall",      cd: 0, target: "foes", super: true, desc: "SUPER: stars hit every goop (×2.6), right through shields." },
  storm:    { name: "Thunderstorm",  cd: 0, target: "foes", super: true, desc: "SUPER: 6 lightning bolts (×0.9) hit random goop and stun them (double on soaked ones)." },
  blizzard: { name: "Blizzard",      cd: 0, target: "foes", super: true, desc: "SUPER: freezes every goop (they skip their turn), hurts them (×1.3) and makes their hits 40% weaker for 3 rounds." },
};
// a super charges this much each round, and a bit more each time its creature is hit
export const SUPER_ROUND = 30, SUPER_HIT = 8;
// The moves a creature brings: Attack + the 2 you picked from what its genes allow
// (wildsSim.movePool; the same picks in every battle) + its super once it's open.
export function loadoutOf(c) {
  const sup = superOf(c);
  return { picks: pickedMoves(c).map(m => m.k).filter(k => SMOVES[k]), sup: sup.open && SMOVES[sup.k] ? sup.k : null, choices: movePool(c), supInfo: sup };
}
const ZAPS = new Set(["chain", "static"]);

// ── your creatures ───────────────────────────────────────────────────────────
// Health and punch come from its type (Wilds role) and Fight level.
// ctx: { mates: other creature ids on its team, world | battlecry } for friends and perks (battleBonus.js)
export function storyUnit(c, slot, i, autoOff = [], ctx = {}) {
  const R = ROLES[c.species] || ROLES.pebblet, f = c.skills?.fight || 1, lvl = 1 + TUNE.lvl * (f - 1);
  const L = loadoutOf(c), specials = L.picks;
  const B = battleBonus(c, ctx.mates || [], { world: ctx.world, battlecry: ctx.battlecry ?? c.bc });   // hats, golden, personality, friends: the same in every battle
  const hp = Math.round((R.hp / 3.5) * lvl * B.hp);
  return {
    id: `u${i}`, cid: c.id, side: "me", slot, name: c.name, species: c.species, traits: c.traits || {}, weak: [],
    // atk: +5 so tanks and healers still chip in
    hp, maxHp: hp, atk: Math.round((R.dmg * 1.2 + 5) * lvl * B.atk), armor: R.armor || 0, fight: f,
    healMul: B.heal, cdCut: B.cdCut, supRate: B.supRate, regen: B.regen,
    moves: ["attack", ...specials].map(k => ({ k, t: 0, auto: !autoOff.includes(k) })),
    sup: L.sup ? { k: L.sup, charge: B.champion ? 50 : 0, used: false, auto: !autoOff.includes(L.sup) } : null,   // a Champion's super starts half charged
    st: {}, plan: null, manual: false, down: false, pure: isPure(c),
  };
}

// ── goop ─────────────────────────────────────────────────────────────────────
// pattern: what it does, round after round (looping). bonk: hit one · slam: hit all
// spit: hit one (hurts more) · charge → smash: winds up, then a huge hit next round
// heal: heals the most hurt goop · split: (boss, once, at half health) spawns gooplings
export const FOE_KINDS = {
  goop:      { name: "Goop",         hp: 60,  dmg: 9,  look: "goop",    pattern: ["bonk"] },
  goopling:  { name: "Goopling",     hp: 24,  dmg: 5,  look: "mini",    pattern: ["bonk"] },
  spitter:   { name: "Spitter",      hp: 48,  dmg: 13, look: "spitter", pattern: ["spit", "bonk"] },
  brute:     { name: "Brute",        hp: 165, dmg: 10, look: "big",     pattern: ["bonk", "charge", "smash"], smash: 3.2, armor: 2 },
  mossgoop:  { name: "Moss Goop",    hp: 64,  dmg: 9,  look: "goop",    pattern: ["bonk"], body: "#3f8a3c", weak: ["emberpup"] },
  bulb:      { name: "Goop Bulb",    hp: 52,  dmg: 0,  look: "splitter",pattern: ["heal"], heal: 0.22 },
  embergoop: { name: "Ember Goop",   hp: 70,  dmg: 11, look: "goop",    pattern: ["bonk", "bonk", "slam"], body: "#c8562a", weak: ["puddlet", "snowpuff"] },
  barnaby:   { name: "Big Barnaby",  hp: 400, dmg: 14, look: "boss",    pattern: ["bonk", "slam", "charge", "smash"], smash: 2.9, armor: 2, split: 2, boss: true, scale: 0.55 },
  // Chapter 2: the Soggy Swamp
  swampgoop: { name: "Swamp Goop",   hp: 66,  dmg: 10, look: "goop",    pattern: ["bonk"], body: "#2f8a7a", weak: ["zapling"] },
  mudspitter:{ name: "Mud Spitter",  hp: 52,  dmg: 14, look: "spitter", pattern: ["spit", "bonk"], body: "#7a5230", weak: ["mossling"] },
  lilypad:   { name: "Lady Lilypad", hp: 480, dmg: 14, look: "boss",    pattern: ["bonk", "heal", "slam", "charge", "smash"], heal: 0.1, smash: 2.8, armor: 2, split: 2, boss: true, scale: 0.55, body: "#3f9a5a", hat: "lily" },
  // Chapter 3: Frosty Mountain
  frostgoop: { name: "Frost Goop",   hp: 72,  dmg: 11, look: "goop",    pattern: ["bonk", "bonk", "slam"], body: "#7fb8e0", weak: ["emberpup"] },
  icebrute:  { name: "Ice Brute",    hp: 185, dmg: 11, look: "big",     pattern: ["bonk", "charge", "smash"], smash: 3.2, armor: 3, body: "#5a8ab8", weak: ["emberpup"] },
  snowgoop:  { name: "The Abominable Snowgoop", hp: 520, dmg: 15, look: "boss", pattern: ["slam", "bonk", "charge", "smash"], smash: 3, armor: 3, split: 2, boss: true, scale: 0.58, body: "#e4eefa", hat: "ice" },
  // Chapter 4: the Whispering Woods
  shadowgoop:{ name: "Shadow Goop",  hp: 70,  dmg: 12, look: "goop",    pattern: ["bonk", "spit"], body: "#2e1d40", weak: ["glowmoth"] },
  batgoop:   { name: "Bat Goop",     hp: 32,  dmg: 8,  look: "mini",    pattern: ["bonk"], body: "#4a2a5a", weak: ["fluffwing"] },
  goopula:   { name: "Count Goopula", hp: 540, dmg: 15, look: "boss",   pattern: ["bonk", "heal", "slam", "charge", "smash"], heal: 0.1, smash: 2.9, armor: 2, split: 3, boss: true, scale: 0.55, body: "#3a1a4a", hat: "cape" },
  // Chapter 5: Thunder Peaks
  stormgoop: { name: "Storm Goop",   hp: 74,  dmg: 12, look: "goop",    pattern: ["bonk", "slam"], body: "#5a6a8a", weak: ["pebblet"] },
  cloudspitter:{ name: "Cloud Spitter", hp: 56, dmg: 15, look: "spitter", pattern: ["spit", "spit", "bonk"], body: "#a9b6cc", weak: ["fluffwing"] },
  thunder:   { name: "Thunderbelly", hp: 560, dmg: 16, look: "boss",    pattern: ["slam", "bonk", "slam", "charge", "smash"], smash: 3, armor: 2, split: 2, boss: true, scale: 0.6, body: "#47577f", hat: "storm" },
  // Chapter 6: the Goop King's Castle
  guard:     { name: "Royal Guard",  hp: 200, dmg: 12, look: "big",     pattern: ["bonk", "charge", "smash"], smash: 3, armor: 3, body: "#6a2a8a" },
  archer:    { name: "Royal Archer", hp: 58,  dmg: 15, look: "spitter", pattern: ["spit", "bonk"], body: "#8a3aa0" },
  royalbulb: { name: "Royal Bulb",   hp: 70,  dmg: 0,  look: "splitter",pattern: ["heal"], heal: 0.25, body: "#c99a2e" },
  goopking:  { name: "The Goop King", hp: 620, dmg: 17, look: "boss",   pattern: ["bonk", "slam", "heal", "charge", "smash"], heal: 0.08, smash: 3, armor: 3, split: 3, boss: true, scale: 0.64, hat: "king" },
};
export function foeUnit(kind, i, mult = 1) {
  const K = FOE_KINDS[kind], hp = Math.round(K.hp * mult * TUNE.foeHp);
  return { id: `g${i}`, side: "foe", kind, name: K.name, look: K.look, body: K.body, hat: K.hat, scale: K.scale, boss: !!K.boss,
    hp, maxHp: hp, dmg: Math.round(K.dmg * (1 + (mult - 1) * 0.7) * TUNE.foeDmg), armor: K.armor || 0, weak: K.weak || [],
    step: 0, st: {}, intent: null, down: false, split: K.split || 0 };
}

// ── rng (seeded, so host and partner always agree) ───────────────────────────
function rnd(b) { b.seed = (b.seed + 0x6D2B79F5) >>> 0; let t = b.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ── a battle ─────────────────────────────────────────────────────────────────
// team: [{ c, slot }] · foes: [kind, …] · mult: goop toughness
export function newBattle(team, foes, { seed = 1, mult = 1, autoOff = {}, world = null } = {}) {
  const b = {
    seed: seed >>> 0 || 1, round: 1, phase: "plan", result: null, events: [], log: [],
    me: team.map((m, i) => storyUnit(m.c, m.slot, i, autoOff[m.c.id] || [], { mates: team.map(x => x.c.id).filter(id => id !== m.c.id), world })),
    foes: foes.map((k, i) => foeUnit(k, i, mult)), nextFoe: foes.length, mult,
  };
  planRound(b);
  return b;
}
export const alive = (list) => list.filter(u => !u.down);
export const unitById = (b, id) => b.me.find(u => u.id === id) || b.foes.find(u => u.id === id);
// a move that can be used now (a super: charged up and not used yet)
const ready = (u, k) => u.moves.find(m => m.k === k && m.t <= 0) || (u.sup && u.sup.k === k && !u.sup.used && u.sup.charge >= 100 ? u.sup : null);
export const superReady = (u) => !!(u.sup && !u.sup.used && u.sup.charge >= 100);

// The goop say what they'll do, and every creature without a manual plan gets its auto plan.
export function planRound(b) {
  for (const g of alive(b.foes)) {
    const K = FOE_KINDS[g.kind];
    let k = K.pattern[g.step % K.pattern.length];
    if (k === "smash" && !g.st.charged) k = "bonk";                   // its wind-up got interrupted
    if (k === "heal" && !alive(b.foes).some(o => o.hp < o.maxHp && o.id !== g.id)) k = "wait";
    let target = null;
    if (k === "bonk" || k === "spit" || k === "charge" || k === "smash") {
      const kept = k === "smash" && b.me.find(u => u.id === g.chargeTarget && !u.down);   // it smashes whoever it wound up at
      const t = taunter(b) || kept || pick(b, alive(b.me));
      target = t?.id || null;
    }
    g.intent = { k, target, n: intentDamage(b, g, k) };
  }
  for (const u of alive(b.me)) if (!u.manual) u.plan = autoPlan(b, u);
}
const pick = (b, list) => list[Math.floor(rnd(b) * list.length) % Math.max(1, list.length)];
const taunter = (b) => alive(b.me).find(u => (u.st.taunt || 0) > 0);
function intentDamage(b, g, k) {
  const smash = g.dmg * (FOE_KINDS[g.kind].smash || 3);
  const base = k === "spit" ? g.dmg * 1.2 : k === "slam" ? g.dmg * 0.65 : k === "smash" || k === "charge" ? smash : k === "bonk" ? g.dmg : 0;   // (charge shows next round's smash)
  return Math.round(base * ((g.st.weak || 0) > 0 ? 0.6 : 1));
}

// ── the smart default: what a creature does on its own ───────────────────────
export function autoPlan(b, u) {
  const foes = alive(b.foes), team = alive(b.me);
  if (!foes.length) return { k: "attack", target: null };
  const can = (k) => { const m = ready(u, k); return m && m.auto ? m : null; };
  const hurt = team.filter(a => a.hp / a.maxHp < 0.5);
  const avg = team.reduce((s, a) => s + a.hp / a.maxHp, 0) / team.length;
  const charger = foes.find(g => g.intent?.k === "charge" || g.intent?.k === "smash");
  const aimed = (id) => foes.some(g => g.intent?.target === id && (g.intent.k === "smash" || g.intent.n >= 12));
  const many = foes.length >= 2 || foes.some(g => g.boss);
  // the super, once it's charged
  if (superReady(u) && u.sup.auto) {
    const sk = u.sup.k;
    if (sk === "tide") { if (b.me.some(a => a.down) || avg < 0.5) return { k: sk }; }
    else if (SMOVES[sk].target === "foe") return { k: sk, target: bestTarget(b, u).id };
    else if (SMOVES[sk].target === "foes" || SMOVES[sk].super) return { k: sk };
    else return { k: sk };
  }
  if (can("moon") && team.some(a => a.hp / a.maxHp < 0.5)) return { k: "moon" };
  for (const k of ["splash", "rain", "snowmelt"]) if (can(k) && (hurt.length >= 1 || avg < 0.7)) return { k };
  if (can("bloom") && (u.hp / u.maxHp < 0.6 || avg < 0.75)) return { k: "bloom" };
  if (can("bubble") && team.some(a => a.hp / a.maxHp < 0.55 || aimed(a.id))) return { k: "bubble" };
  const smasher = foes.find(g => g.intent?.k === "smash" || g.intent?.k === "charge");
  if (smasher && can("rock")) return { k: "rock", target: smasher.id };
  if (smasher && can("snare")) return { k: "snare", target: smasher.id };
  for (const k of ["iceshell", "shell", "thorns"]) if (can(k) && u.hp / u.maxHp > 0.35 && (many || team.some(a => a.id !== u.id && aimed(a.id)))) return { k };
  if (can("stone") && team.length >= 2 && (many || team.some(a => aimed(a.id)))) return { k: "stone" };
  if (can("glow") && many && team.length >= 2) return { k: "glow" };
  if (can("tailwind") && team.length >= 2) return { k: "tailwind" };
  if (smasher && can("chill")) return { k: "chill", target: smasher.id };
  if (can("dazzle") && (many || charger)) return { k: "dazzle" };
  if (can("gust") && (many || charger)) return { k: "gust" };
  if (can("chain") && (foes.length >= 2 || foes.some(g => g.st.soak))) return { k: "chain" };
  if (can("burst") && foes.length >= 2) return { k: "burst" };
  if (can("volley") && foes.length >= 2) return { k: "volley" };
  const big = [...foes].sort((a, c) => c.hp - a.hp)[0];
  if (can("static") && big.hp > u.atk * 3) return { k: "static", target: big.id };
  for (const k of ["overcharge", "kindle"]) if (can(k) && foes.reduce((n, g) => n + g.hp, 0) > u.atk * 4) return { k };
  if (can("chill") && many) return { k: "chill", target: [...foes].sort((a, c) => c.dmg - a.dmg || c.atk - a.atk)[0].id };
  const low = bestTarget(b, u);
  if (can("dash")) return { k: "dash", target: low.id };
  if (can("rock")) return { k: "rock", target: low.id };
  if (can("snare") && charger) return { k: "snare", target: charger.id };
  return { k: "attack", target: low.id };
}
// who to hit: a soaked goop for a Zapling, a goop weak to you, the one about to smash, a bulb, else the weakest
function bestTarget(b, u) {
  const foes = alive(b.foes);
  const score = (g) => (u.species === "zapling" && g.st.soak ? 50 : 0) + (g.weak.includes(u.species) ? 30 : 0)
    + (g.intent?.k === "charge" ? 25 : 0) + (g.kind === "bulb" ? 22 : 0) + (1 - g.hp / g.maxHp) * 10 - g.hp / 40;
  return [...foes].sort((a, c) => score(c) - score(a))[0];
}

// Change a creature's plan (the player). Returns false if it isn't allowed.
export function setPlan(b, uid, k, target) {
  const u = b.me.find(x => x.id === uid);
  if (!u || u.down || b.phase !== "plan") return false;
  if (k == null) { u.manual = false; u.plan = autoPlan(b, u); return true; }            // back to auto
  if (!ready(u, k)) return false;
  const M = SMOVES[k];
  if (M.target === "foe" && !alive(b.foes).some(g => g.id === target)) target = bestTarget(b, u)?.id;
  u.plan = { k, target: M.target === "foe" ? target : null }; u.manual = true;
  return true;
}
export function setAuto(b, uid, k, on) {
  const u = b.me.find(x => x.id === uid), m = u?.moves.find(x => x.k === k) || (u?.sup?.k === k ? u.sup : null);
  if (!m || k === "attack") return false;
  m.auto = !!on;
  if (!u.manual && b.phase === "plan") u.plan = autoPlan(b, u);
  return true;
}

// ── resolving a round ────────────────────────────────────────────────────────
function hurt(b, src, g, amount, tags = []) {
  if (g.down || amount <= 0) return 0;
  let n = amount * (1 - Math.min(0.5, (g.armor || 0) * 0.06)) * (1 + (rnd(b) * 2 - 1) * TUNE.spread);   // a little luck either way
  // (works the same whichever side is hit, so creature-vs-creature Sparring uses it too)
  if ((g.st.stun || 0) > 0) { n *= STUN_BONUS; tags.push("open"); }
  if ((g.st.shocked || 0) > 0) n *= 1.5;
  if (src && (g.weak || []).includes(src.species)) { n *= 1.6; tags.push("weak"); }
  if ((g.st.shield || 0) > 0 && !tags.includes("pierce")) n *= 0.4;
  if ((g.st.stone || 0) > 0) n *= 0.65;
  if (g.sup && !g.sup.used) g.sup.charge = Math.min(100, g.sup.charge + SUPER_HIT * (g.supRate || 1));
  n = Math.max(1, Math.round(n));
  g.hp = Math.max(0, g.hp - n);
  b.events.push({ k: "hit", id: g.id, n, tags, by: src?.id, hp: g.hp });
  if ((g.st.thorns || 0) > 0 && src && !src.down) {
    const back = Math.max(1, Math.round(n * 0.5));
    src.hp = Math.max(0, src.hp - back); b.events.push({ k: "hit", id: src.id, n: back, tags: ["thorns"], by: g.id, hp: src.hp });
    if (src.hp <= 0) knockOut(b, src);
  }
  if (g.hp <= 0) knockOut(b, g);
  return n;
}
function knockOut(b, g) {
  if (g.down) return;
  g.down = true; g.hp = 0; b.events.push({ k: "down", id: g.id });
}
function heal(b, u, amount) {
  if (u.down) return;
  const n = Math.min(u.maxHp - u.hp, Math.round(amount * (b._healMul || 1)));   // a Rain Hat heals more
  if (n <= 0) return;
  u.hp += n; b.events.push({ k: "heal", id: u.id, n, hp: u.hp });
}
const power = (u) => u.atk * ((u.st.glow || 0) > 0 ? 1.4 : 1) * ((u.st.weak || 0) > 0 ? 0.6 : 1)
  * ((u.st.over || 0) > 0 ? 1.8 : 1) * ((u.st.kindle || 0) > 0 ? 1.4 : 1) * ((u.st.haste || 0) > 0 ? 1.25 : 1);   // (weak: only creatures in Sparring get it)

function useMove(b, u) {
  const plan = u.plan || { k: "attack" };
  let k = plan.k;
  if (!ready(u, k)) k = "attack";
  const foes = alive(b.foes);
  if (!foes.length) return;
  let target = unitById(b, plan.target);
  if (!target || target.down || !b.foes.includes(target)) target = bestTarget(b, u);
  const m = u.moves.find(x => x.k === k); if (m && SMOVES[k].cd) m.t = Math.max(1, SMOVES[k].cd - (u.cdCut || 0));   // some hats: back a round sooner
  b._healMul = u.healMul || 1;
  const isSuper = !m && u.sup && u.sup.k === k;
  if (isSuper) u.sup.used = true;
  b.events.push({ k: "act", id: u.id, move: k, target: SMOVES[k].target === "foe" ? target?.id : null, super: isSuper || undefined });
  if (isSuper) b.events.push({ k: "combo", id: u.id, text: `${SMOVES[k].name}!` });
  // a 4th move that isn't a real super (some mixes) hits twice as hard when used as one
  const pp = isSuper && u.pure ? PURE_POWER : 1;                         // Pure Power: a purebred's super hits harder
  const P = power(u) * (isSuper && !SMOVES[k].super ? 2 : 1) * pp;
  const zap = (g, mult) => {
    const tags = [];
    let x = mult;
    if (g.st.soak) { x *= COMBO_ZAP; g.st.soak = 0; tags.push("combo"); b.events.push({ k: "combo", id: g.id, text: "Zap combo!" }); }
    hurt(b, u, g, P * x, tags);
  };
  switch (k) {
    case "attack":
      if (u.species === "zapling") zap(target, 1);
      else {
        hurt(b, u, target, P);
        if (u.species === "puddlet" && !target.down) { target.st.soak = 2; b.events.push({ k: "status", id: target.id, s: "soak" }); }
      }
      if ((u.st.kindle || 0) > 0 && !target.down) target.st.burn = 2;
      break;
    case "rock": hurt(b, u, target, P * 1.8); if (!target.down) stun(b, target); break;
    case "snare": {
      const two = [target, ...foes.filter(g => g.id !== target.id).sort((a, c) => (c.intent?.n || 0) - (a.intent?.n || 0))].slice(0, 2);
      for (const g of two) { hurt(b, u, g, P * 0.5); if (!g.down) stun(b, g); }
      break;
    }
    case "dash": hurt(b, u, target, P * 2.2); if (!target.down) target.st.burn = 2; break;
    case "burst": for (const g of foes) { hurt(b, u, g, P * 0.8); if (!g.down) g.st.burn = 2; } break;
    case "volley": for (const g of foes) hurt(b, u, g, P * 0.7); break;
    case "gust": for (const g of foes) { hurt(b, u, g, P * 0.4); if (!g.down) { g.st.weak = Math.max(g.st.weak || 0, 1); refreshIntent(b, g); } } break;
    case "dazzle": for (const g of foes) { g.st.weak = 2; refreshIntent(b, g); b.events.push({ k: "status", id: g.id, s: "weak" }); } break;
    case "chain": for (const g of [...foes].sort((a, c) => (c.st.soak ? 1 : 0) - (a.st.soak ? 1 : 0)).slice(0, 3)) zap(g, 1); break;
    case "static": zap(target, 0.6); if (!target.down) { target.st.shocked = 2; b.events.push({ k: "status", id: target.id, s: "shocked" }); } break;
    case "shell": case "iceshell": case "thorns":
      u.st.taunt = k === "thorns" ? 1 : 2;
      if (k !== "thorns") u.st.shield = 2; else u.st.thorns = 2;
      if (k === "iceshell") heal(b, u, u.maxHp * 0.15);
      retarget(b);
      b.events.push({ k: "status", id: u.id, s: k === "thorns" ? "thorns" : "shield" });
      break;
    case "splash": for (const a of alive(b.me)) heal(b, a, a.maxHp * 0.22); break;
    case "snowmelt": for (const a of alive(b.me)) { heal(b, a, a.maxHp * 0.18); a.st.burn = 0; } break;
    case "bubble": {
      const a = [...alive(b.me)].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      a.st.shield = 2; b.events.push({ k: "status", id: a.id, s: "shield" });
      break;
    }
    case "glow": for (const a of alive(b.me)) a.st.glow = 2; b.events.push({ k: "status", id: u.id, s: "glow" }); break;
    // 3rd moves
    case "stone": for (const a of alive(b.me)) a.st.stone = 2; b.events.push({ k: "status", id: u.id, s: "stone" }); break;
    case "bloom": heal(b, u, u.maxHp * 0.35); for (const a of alive(b.me)) a.st.regen = 3; b.events.push({ k: "status", id: u.id, s: "regen" }); break;
    case "kindle": u.st.kindle = 2; b.events.push({ k: "status", id: u.id, s: "kindle" }); break;
    case "overcharge": u.st.over = 2; b.events.push({ k: "status", id: u.id, s: "over" }); break;
    case "rain":
      for (const a of alive(b.me)) { heal(b, a, a.maxHp * 0.2); a.st.burn = 0; }
      for (const g of foes) { g.st.soak = 2; b.events.push({ k: "status", id: g.id, s: "soak" }); }
      break;
    case "tailwind":
      for (const a of alive(b.me)) { a.st.haste = 2; for (const mv of a.moves) if (mv.t > 0) mv.t--; }
      b.events.push({ k: "status", id: u.id, s: "haste" });
      break;
    case "moon": { const a = [...alive(b.me)].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]; heal(b, a, a.maxHp * 0.5); break; }
    case "chill": hurt(b, u, target, P * 0.5); if (!target.down) { stun(b, target); target.st.weak = 2; refreshIntent(b, target); } break;
    // supers
    case "avalanche": for (const g of foes) { hurt(b, u, g, P * 2); if (!g.down) stun(b, g); } break;
    case "grove": for (const g of foes) { hurt(b, u, g, P * 1.4); if (!g.down) stun(b, g); } break;
    case "inferno": for (const g of foes) { hurt(b, u, g, P * 2.4); if (!g.down) g.st.burn = 3; } break;
    case "cyclone": for (const g of foes) { hurt(b, u, g, P * 1.2); if (!g.down) { stun(b, g); g.st.weak = 2; refreshIntent(b, g); } } break;
    case "starfall": for (const g of foes) hurt(b, u, g, P * 2.6, ["pierce"]); break;
    case "blizzard": for (const g of foes) { hurt(b, u, g, P * 1.3); if (!g.down) { stun(b, g); g.st.weak = 3; refreshIntent(b, g); } } break;
    case "storm": for (let i = 0; i < 6; i++) { const live = alive(b.foes); if (!live.length) break; const g = live[Math.floor(rnd(b) * live.length) % live.length]; zap(g, 0.9); if (!g.down) stun(b, g); } break;
    case "tide":
      for (const a of b.me) if (a.down) { a.down = false; a.hp = Math.round(a.maxHp * Math.min(1, 0.4 * pp)); a.st = {}; b.events.push({ k: "revive", id: a.id, hp: a.hp }); }
      for (const a of alive(b.me)) heal(b, a, a.maxHp * 0.35 * pp);
      break;
    default: break;
  }
  b._healMul = 1;
}
function stun(b, g) { g.st.stun = 1; if (g.st.charged) { g.st.charged = false; b.events.push({ k: "combo", id: g.id, text: "Wind-up stopped!" }); } else b.events.push({ k: "status", id: g.id, s: "stun" }); }
const refreshIntent = (b, g) => { if (g.intent) g.intent.n = intentDamage(b, g, g.intent.k); };
// a creature started taunting: single-target goop swing round to it
function retarget(b) { const t = taunter(b); if (!t) return; for (const g of alive(b.foes)) if (g.intent && ["bonk", "spit", "charge", "smash"].includes(g.intent.k)) g.intent.target = t.id; }

function foeTurn(b, g) {
  if (g.down) return;
  const I = g.intent || { k: "wait" };
  if ((g.st.stun || 0) > 0) { b.events.push({ k: "act", id: g.id, move: "stunned" }); return; }
  const K = FOE_KINDS[g.kind];
  b.events.push({ k: "act", id: g.id, move: I.k, target: I.target });
  const tgt = () => { let t = unitById(b, I.target); if (!t || t.down) t = taunter(b) || alive(b.me)[0]; return t; };
  const n = intentDamage(b, g, I.k);
  if (I.k === "bonk" || I.k === "spit") { const t = tgt(); if (t) hurt(b, g, t, n); }
  else if (I.k === "slam") for (const t of alive(b.me)) hurt(b, g, t, n);
  else if (I.k === "charge") { g.st.charged = true; g.chargeTarget = I.target; b.events.push({ k: "status", id: g.id, s: "charged" }); }
  else if (I.k === "smash") { const t = tgt(); if (t) hurt(b, g, t, n); g.st.charged = false; }
  else if (I.k === "heal") { const o = [...alive(b.foes)].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]; if (o) heal(b, o, o.maxHp * (K.heal || 0.2)); }
}

// statuses that count down each round
const TIMED = ["shield", "taunt", "thorns", "burn", "soak", "stun", "weak", "shocked", "glow", "stone", "regen", "kindle", "over", "haste"];
// end of a round: Overgrowth heals, supers charge
function endOfRound(b, units) {
  for (const u of units) {
    if (u.down) continue;
    b._healMul = 1;
    if ((u.st.regen || 0) > 0) heal(b, u, u.maxHp * 0.08);
    if (u.regen) heal(b, u, u.maxHp * u.regen);                       // Flower Pot
    if (u.sup && !u.sup.used) u.sup.charge = Math.min(100, u.sup.charge + SUPER_ROUND * (u.supRate || 1));
  }
}

// Play one whole round: your team (in order), then the goop, then burns and timers.
export function resolveRound(b) {
  if (b.phase !== "plan") return false;
  b.events = []; b.phase = "resolve";
  for (const u of b.me) { if (!u.down && alive(b.foes).length) useMove(b, u); }
  // the boss splits once it's at half health
  for (const g of alive(b.foes)) if (g.split && g.hp <= g.maxHp / 2) {
    const n = g.split; g.split = 0;
    for (let i = 0; i < n; i++) b.foes.push(foeUnit("goopling", b.nextFoe++, b.mult));
    b.events.push({ k: "combo", id: g.id, text: `${g.name} sneezes out gooplings!` });
    for (const s of b.foes.slice(-n)) { s.intent = { k: "bonk", target: (taunter(b) || pick(b, alive(b.me)))?.id, n: s.dmg }; s.fresh = true; }
  }
  for (const g of alive(b.foes)) if (!g.fresh) foeTurn(b, g); else g.fresh = false;
  // burns, then timers count down
  for (const g of alive(b.foes)) if ((g.st.burn || 0) > 0) hurt(b, null, g, g.maxHp * 0.07, ["burn"]);
  endOfRound(b, [...b.me, ...b.foes]);
  for (const u of [...b.me, ...b.foes]) {
    for (const s of TIMED) if (u.st[s] > 0) u.st[s]--;
    if (u.moves) for (const m of u.moves) if (m.t > 0) m.t--;
    if (u.side === "foe") u.step++;
    u.manual = false;
  }
  if (!alive(b.foes).length) { b.result = { won: true, rounds: b.round }; b.phase = "end"; return true; }
  if (!alive(b.me).length || b.round >= MAX_ROUNDS) { b.result = { won: false, rounds: b.round }; b.phase = "end"; return true; }
  b.round++; b.phase = "plan";
  planRound(b);
  return true;
}

// Run a whole battle on auto (tests and balance sims).
export function autoBattle(b) { let n = 0; while (b.phase === "plan" && n++ < MAX_ROUNDS + 2) resolveRound(b); return b.result; }

// Short text for a plan / intent (shown above heads).
export const planText = (b, u) => { const p = u.plan; if (!p) return ""; const t = p.target && unitById(b, p.target); return `${SMOVES[p.k]?.name || p.k}${t ? ` → ${t.name}` : ""}`; };
export const INTENT_TEXT = { bonk: "Bonk", spit: "Spit", slam: "Slam everyone", charge: "Winding up!", smash: "SMASH", heal: "Heal a goop", wait: "Wobble", stunned: "Stunned" };
export const typeName = (s) => SPECIES[s]?.name || s;


// ── Sparring: creature team vs creature team (the Sparring Yard) ─────────────
// Both sides use the same smart auto plans and the same moves. Turns alternate
// (one side's first creature, the other's first, the second …), and which side
// goes first swaps every round. Single-target moves respect the
// other side's Shell Up / Ice Shell / Thorn Coat (taunt). Seeded, so it can be
// replayed exactly.
// opts.boost: { A: 1.2 } gives that side 20% more health and attack (help for the weaker team)
export function newDuel(teamA, teamB, seed = 1, opts = {}) {
  const mates = (team, c) => team.map(x => x.id).filter(id => id !== c.id);
  const a = teamA.map((c, i) => storyUnit(c, 0, i, [], { mates: mates(teamA, c), world: opts.world })), b = teamB.map((c, i) => ({ ...storyUnit(c, 1, i, [], { mates: mates(teamB, c), world: opts.world }), id: `v${i}` }));
  for (const u of b) u.side = "foe";
  for (const [side, L] of [["A", a], ["B", b]]) {
    const k = opts.boost?.[side];
    if (k && k !== 1) for (const u of L) { u.maxHp = u.hp = Math.round(u.hp * k); u.atk = Math.round(u.atk * k); }
  }
  const d = { seed: seed >>> 0 || 1, seed0: (seed >>> 0) % 7919, round: 1, phase: "plan", result: null, events: [], A: a, B: b, me: a, foes: b, nextFoe: 0, mult: 1, duel: true, boost: opts.boost || null };
  duelPlans(d);
  return d;
}
// How strong a team looks (for the weaker-team boost): average Fight level.
export const teamPower = (team) => team.reduce((s, c) => s + (c.skills?.fight || 1), 0) / Math.max(1, team.length);
// The boost for the weaker side. Battles are lopsided (one Fight level more
// usually wins every time), so the help makes up most of the gap in health and
// attack, plus a bit for creatures whose 2nd move isn't open yet (Fight 3).
// The stronger team still wins most of the time (about 70% in sims of random teams).
export function duelBoost(teamA, teamB) {
  if (Math.abs(teamPower(teamA) - teamPower(teamB)) < 0.5) return null;
  const lvl = (t) => t.reduce((s2, c) => s2 + 1 + TUNE.lvl * ((c.skills?.fight || 1) - 1), 0) / Math.max(1, t.length);
  const two = (t) => t.filter(c => (c.skills?.fight || 1) >= 3).length / Math.max(1, t.length);
  const aStrong = lvl(teamA) >= lvl(teamB), hi = aStrong ? teamA : teamB, lo = aStrong ? teamB : teamA;
  const k = Math.round(Math.min(1.8, 0.9 * (lvl(hi) / lvl(lo)) + 0.2 * Math.max(0, two(hi) - two(lo))) * 100) / 100;
  if (k <= 1.02) return null;
  return aStrong ? { B: k } : { A: k };
}
// which side a unit is on, and that side's team/other team
const sides = (d, side) => (side === "A" ? [d.A, d.B] : [d.B, d.A]);
const asSide = (d, side, fn) => { const [m, f] = sides(d, side); d.me = m; d.foes = f; try { return fn(); } finally { d.me = d.A; d.foes = d.B; } };
// Fill in the auto plans (shown over heads) for everyone without a player's plan.
export function duelPlans(d) {
  for (const side of ["A", "B"]) asSide(d, side, () => { for (const u of alive(d.me)) if (!u.manual) u.plan = autoPlan(d, u); });
}
// A player changes one of their creatures' plans (k = null: back to auto).
export function duelSetPlan(d, side, uid, k, target) {
  if (d.phase !== "plan") return false;
  return asSide(d, side, () => setPlan(d, uid, k, target));
}
export function duelSetAuto(d, side, uid, k, on) {
  if (d.phase !== "plan") return false;
  return asSide(d, side, () => setAuto(d, uid, k, on));
}
// act for one unit, with its own team as "me" and the other as "foes"
function duelAct(d, u) {
  const mine = d.A.includes(u) ? d.A : d.B, theirs = mine === d.A ? d.B : d.A;
  d.me = mine; d.foes = theirs;
  if ((u.st.stun || 0) > 0) { d.events.push({ k: "act", id: u.id, move: "stunned" }); return; }
  if (!u.manual || !u.plan || !ready(u, u.plan.k)) u.plan = autoPlan(d, u);          // a player's plan stands; otherwise think again now
  const t = alive(theirs).find(x => (x.st.taunt || 0) > 0);
  if (t && u.plan && SMOVES[u.plan.k]?.target === "foe") u.plan.target = t.id;
  useMove(d, u);
}
export function duelRound(d) {
  if (d.phase !== "plan") return false;
  d.events = [];
  const n = Math.max(d.A.length, d.B.length);
  // who goes first swaps every round (a coin flip from the seed decides round 1), so neither side always strikes first
  const order = (d.round + ((d.seed0 ?? 0) & 1)) % 2 === 1 ? [d.A, d.B] : [d.B, d.A];
  for (let i = 0; i < n; i++) for (const side of order) {
    const u = side[i];
    if (u && !u.down && alive(d.A).length && alive(d.B).length) duelAct(d, u);
  }
  for (const u of [...d.A, ...d.B]) if (!u.down && (u.st.burn || 0) > 0) hurt(d, null, u, u.maxHp * 0.07, ["burn"]);
  endOfRound(d, [...d.A, ...d.B]);
  for (const u of [...d.A, ...d.B]) {
    for (const s2 of TIMED) if (u.st[s2] > 0) u.st[s2]--;
    for (const m of u.moves) if (m.t > 0) m.t--;
    u.manual = false;
  }
  d.me = d.A; d.foes = d.B;
  const aUp = alive(d.A).length, bUp = alive(d.B).length;
  if (!aUp || !bUp || d.round >= MAX_ROUNDS) {
    // out of time: whoever has more health left (as a share) wins
    const share = (L) => L.reduce((s3, u) => s3 + u.hp / u.maxHp, 0);
    const aWins = !bUp ? true : !aUp ? false : share(d.A) >= share(d.B);
    d.result = { aWins, rounds: d.round }; d.phase = "end"; return true;
  }
  d.round++;
  duelPlans(d);
  return true;
}
export function autoDuel(d) { let n = 0; while (d.phase === "plan" && n++ < MAX_ROUNDS + 2) duelRound(d); return d.result; }