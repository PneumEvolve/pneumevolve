// src/Pages/Arcade/games/creature-farm/runLoot.js
//
// The loot every run shares, so you can play whichever run you like best:
//   · Medals:        about 1 for every 10 minutes of play
//   · wild crystals: about 1 for every 5 minutes of play
// (a win pays in full, a loss or a run you leave early pays 60%). On top of
// that each run still has its own thing (coins, ribbons, goods, eggs …).
// Fractions carry over between runs (w.lootDust), so short games add up.

export const MEDAL_MIN = 10;
export const CRYSTAL_MIN = 5;
export const LOSS_SHARE = 0.6;

// How long a run's ending action counts for (minutes) and whether it was a win.
// Returns null for actions that aren't the end of a run.
export function runMinutes(w, a) {
  const secs = Number(a.secs);
  switch (a.type) {
    case "market_end": return { min: 2, won: true };
    case "fair_end":   return { min: 2, won: true };
    case "race_end":   return { min: 1.5, won: true };
    case "hill_end":   return { min: 1.5, won: true };
    case "story_done": return { min: 1.5, won: !!a.won };
    case "yard_done":     return { min: Math.max(1, Math.min(4, (Number(a.rounds) || 4) * 0.25)), won: !!a.won };
    case "skirmish_done": return { min: Math.max(1, Math.min(4, (Number(a.rounds) || 4) * 0.25)), won: true };   // (versus: someone always wins, so full share)
    case "squadbattle_end": return { min: Math.max(0.5, Math.min(5, (Number(a.secs) || 0) / 60)), won: !!a.won };
    case "frontier_fight": return { min: Math.max(0.5, Math.min(4, (Number(a.secs) || 0) / 60)), won: !!a.won };
    case "gauntlet_end": { const played = Math.min(3, (Number(a.fightsWon) || 0) + (a.won ? 0 : 1)); return { min: (10 * played) / 3, won: !!a.won }; }
    case "wilds_end":  return { min: w.wilds?.mode === "defend" ? 5 : 12, won: !!a.won };
    case "run_loot":   return { min: Number.isFinite(secs) && secs > 0 ? Math.min(12, secs / 60) : ({ easy: 3, medium: 7, hard: 10 }[a.level] || 3), won: !!a.won || (a.coins > 0) };
    default: return null;
  }
}

// Add the shared loot for a finished run (returns { w, medals, crystals }). Pure.
export function addRunLoot(w, min, won) {
  const share = won ? 1 : LOSS_SHARE;
  const dust = { medals: (w.lootDust?.medals || 0) + (min / MEDAL_MIN) * share, crystals: (w.lootDust?.crystals || 0) + (min / CRYSTAL_MIN) * share };
  const medals = Math.floor(dust.medals + 1e-9), crystals = Math.floor(dust.crystals + 1e-9);
  dust.medals = Math.round((dust.medals - medals) * 1000) / 1000;
  dust.crystals = Math.round((dust.crystals - crystals) * 1000) / 1000;
  const x = { ...w, lootDust: dust };
  if (medals) x.medals = (w.medals || 0) + medals;
  if (crystals) x.food = { ...w.food, crystal: (w.food?.crystal || 0) + crystals };
  return { w: x, medals, crystals };
}

// Expeditions run on their own: 1 Medal for every 8 fights won, handed over with the loot.
export const EXP_FIGHTS_PER_MEDAL = 8;