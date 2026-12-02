// src/Pages/Arcade/games/creature-farm/battleBonus.js
//
// One rule: if something helps a creature in battle, it helps in EVERY battle.
// This is the list for the turn-based battles (the Story, the Sparring Yard);
// the Wilds and expeditions use the same numbers in wildsSim.makeUnit, and the
// Gauntlet has its own puzzle-sized versions (+1 health and so on).
//   golden          +15% health and attack
//   hats            Hard Hat / Earmuffs / Crown: more health · Fire Helmet / Crown: hits harder
//                   Rain Hat: heals more · Goggles: faster (hits a bit harder each round)
//                   Wizard Hat / Propeller / Earmuffs / Crown: moves come back a round sooner,
//                   super charges faster · Flower Pot: heals itself a little every round
//   personality     bold hits 10% harder · grumpy +15% health · sleepy +10% health ·
//                   playful's super charges 8% faster
//   friends         a Pal / Friend / Best friend on the team: +5 / 10 / 20% attack
//   Battle Cry      the owner's farmer perk: +10% attack
// And the Fight ladder (every battle): moves open at Fight 1, 3, 5, the super at 8,
// and at Fight 10 a creature is a Champion (its super starts half charged).
import { hatBonus, hatOf, HATS } from "./hats";
import { friendBonus, LEVELS as FRIEND_LEVELS, levelOf } from "./friends";
import { hasPerk } from "./farmer";

export const GOLD_BONUS = 0.15;
export const CHAMPION_FIGHT = 10;
export const PERSONALITY_FX = { bold: { atk: 0.1 }, grumpy: { hp: 0.15 }, sleepy: { hp: 0.1 }, playful: { sup: 0.08 } };
export const FIGHT_LADDER = [
  { lvl: 1, text: "1st moves" },
  { lvl: 3, text: "2nd moves" },
  { lvl: 5, text: "3rd moves" },
  { lvl: 8, text: "Super" },
  { lvl: CHAMPION_FIGHT, text: "Champion: super starts half charged" },
];
export const isChampion = (c) => (c?.skills?.fight || 1) >= CHAMPION_FIGHT;

// mates: the ids of the others on its team · battlecry: true/false (or pass world to look it up)
export function battleBonus(c, mates = [], { world = null, battlecry = null } = {}) {
  const t = c?.traits || {}, P = PERSONALITY_FX[t.personality] || {};
  const hat = hatOf(c), cd = hatBonus(c, "abCd");
  const friend = friendBonus(c, mates);
  const bc = battlecry != null ? !!battlecry : !!(world && hasPerk(world, c?.owner, "battlecry"));
  const out = {
    hp: (1 + hatBonus(c, "hp")) * (1 + (P.hp || 0)) * (t.rare ? 1 + GOLD_BONUS : 1),
    atk: (1 + hatBonus(c, "dmg") + hatBonus(c, "spd") / 2) * (1 + (P.atk || 0)) * (t.rare ? 1 + GOLD_BONUS : 1) * (1 + friend) * (bc ? 1.1 : 1),
    heal: 1 + hatBonus(c, "heal"),
    cdCut: cd > 0 ? 1 : 0,                              // moves come back a round sooner
    supRate: 1 + cd + (P.sup || 0),                     // the super charges faster
    regen: hatBonus(c, "regen") > 0 ? 0.05 : 0,         // Flower Pot: heals 5% a round
    champion: isChampion(c),
  };
  // what's helping, in words (for the team screens)
  const parts = [];
  if (hat) parts.push(HATS[hat].name);
  if (t.rare) parts.push(`golden +${Math.round(GOLD_BONUS * 100)}% attack and health`);
  if (P.atk) parts.push(`${t.personality} +${Math.round(P.atk * 100)}% attack`);
  if (P.hp) parts.push(`${t.personality} +${Math.round(P.hp * 100)}% health`);
  if (P.sup) parts.push(`${t.personality}: super charges faster`);
  if (friend) {
    const best = mates.reduce((m, id) => Math.max(m, levelOf(c, id)), 0);
    parts.push(`${FRIEND_LEVELS[best]?.name || "friend"} on the team +${Math.round(friend * 100)}% attack`);
  }
  if (bc) parts.push("Battle Cry +10% attack");
  if (out.champion) parts.push("Champion");
  out.parts = parts;
  return out;
}