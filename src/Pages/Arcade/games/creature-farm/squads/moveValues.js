// src/Pages/Arcade/games/creature-farm/squads/moveValues.js
//
// How much each move helps each species in Squad Battle, from simulations (farmtest/mv.mjs):
// a squad of 3 (Fight 6) with ONE move, next to a squad of Emberpups with none, against each
// goop card plus a Goop Gang, scaled so the squad with no moves comes out about even. The number is
// (your health left) minus (goop health left), averaged: higher is better. Used to suggest
// the best 2 moves a creature can bring (bestMoves).
import { movePool, pickedMoves } from "../wilds/wildsSim";

export const MOVE_VALUE = {
  pebblet: { shell: 0.28, rock: 0.4, stone: 0.07, snare: 0.83, thorns: 0.3, bloom: 0.48, burst: 0.49, dash: 0.96, kindle: 0.22, splash: 0.82, bubble: 0.19, rain: 0.6, gust: 0.28, volley: 0.86, tailwind: 0.23, glow: 0.35, dazzle: 0.2, moon: 0.68, chain: 0.9, static: 0.38, overcharge: 0.17, iceshell: 0.51, snowmelt: 0.8, chill: 0.62 },
  mossling: { shell: 0.29, rock: 0.32, stone: 0.13, snare: 0.91, thorns: 0.21, bloom: 0.44, burst: 0.46, dash: 0.97, kindle: 0.17, splash: 0.9, bubble: 0.18, rain: 0.55, gust: 0.29, volley: 0.86, tailwind: 0.2, glow: 0.35, dazzle: 0.16, moon: 0.76, chain: 0.9, static: 0.36, overcharge: 0.24, iceshell: 0.52, snowmelt: 0.9, chill: 0.77 },
  emberpup: { shell: 0.36, rock: 0.22, stone: 0.15, snare: 0.49, thorns: 0.23, bloom: 0.32, burst: 0.24, dash: 0.78, kindle: 0.19, splash: 0.56, bubble: 0.16, rain: 0.33, gust: 0.2, volley: 0.6, tailwind: 0.23, glow: 0.42, dazzle: 0.18, moon: 0.55, chain: 0.71, static: 0.27, overcharge: 0.22, iceshell: 0.52, snowmelt: 0.48, chill: 0.39 },
  puddlet: { shell: 0.46, rock: 0.63, stone: 0.12, snare: 0.9, thorns: 0.22, bloom: 0.3, burst: 0.61, dash: 0.95, kindle: 0.19, splash: 0.71, bubble: 0.31, rain: 0.51, gust: 0.41, volley: 0.91, tailwind: 0.5, glow: 0.56, dazzle: 0.38, moon: 0.58, chain: 0.91, static: 0.72, overcharge: 0.2, iceshell: 0.59, snowmelt: 0.69, chill: 0.86 },
  fluffwing: { shell: 0.36, rock: 0.48, stone: 0.07, snare: 0.94, thorns: 0.21, bloom: 0.2, burst: 0.31, dash: 1, kindle: 0.3, splash: 0.61, bubble: 0.15, rain: 0.35, gust: 0.15, volley: 0.86, tailwind: 0.54, glow: 0.58, dazzle: 0.38, moon: 0.4, chain: 0.96, static: 0.59, overcharge: 0.43, iceshell: 0.44, snowmelt: 0.45, chill: 0.88 },
  glowmoth: { shell: 0.38, rock: 0.54, stone: 0.09, snare: 0.95, thorns: 0.29, bloom: 0.25, burst: 0.41, dash: 0.99, kindle: 0.24, splash: 0.76, bubble: 0.16, rain: 0.45, gust: 0.37, volley: 0.86, tailwind: 0.52, glow: 0.54, dazzle: 0.35, moon: 0.64, chain: 0.98, static: 0.62, overcharge: 0.35, iceshell: 0.48, snowmelt: 0.68, chill: 0.89 },
  zapling: { shell: 0.31, rock: 0.34, stone: 0.17, snare: 0.73, thorns: 0.21, bloom: 0.3, burst: 0.39, dash: 0.91, kindle: 0.2, splash: 0.69, bubble: 0.24, rain: 0.4, gust: 0.25, volley: 0.76, tailwind: 0.18, glow: 0.38, dazzle: 0.22, moon: 0.58, chain: 0.84, static: 0.43, overcharge: 0.28, iceshell: 0.48, snowmelt: 0.59, chill: 0.6 },
  snowpuff: { shell: 0.29, rock: 0.36, stone: 0.06, snare: 0.76, thorns: 0.2, bloom: 0.39, burst: 0.39, dash: 0.95, kindle: 0.21, splash: 0.74, bubble: 0.17, rain: 0.48, gust: 0.26, volley: 0.83, tailwind: 0.23, glow: 0.35, dazzle: 0.19, moon: 0.54, chain: 0.9, static: 0.31, overcharge: 0.28, iceshell: 0.53, snowmelt: 0.63, chill: 0.71 },
};

const valueOf = (c, k) => MOVE_VALUE[c.species]?.[k] ?? 0;
// the 2 best moves this creature can pick right now (open ones, from its genes)
export function bestMoves(c) {
  return movePool(c).filter(m => m.open).sort((a, b) => valueOf(c, b.k) - valueOf(c, a.k)).slice(0, 2).map(m => m.k);
}
// is it already bringing its best 2?
export function hasBestMoves(c) {
  const now = pickedMoves(c).map(m => m.k).sort().join(), best = bestMoves(c).sort().join();
  return now === best;
}
// 1-3 stars, compared with the best move this creature could pick
export const moveStars = (c, k) => {
  const top = Math.max(0.01, ...movePool(c).map(m => valueOf(c, m.k))), v = valueOf(c, k) / top;
  return v >= 0.85 ? 3 : v >= 0.55 ? 2 : 1;
};