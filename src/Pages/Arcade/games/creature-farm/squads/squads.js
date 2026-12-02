// src/Pages/Arcade/games/creature-farm/squads/squads.js
//
// Squads: your creatures in groups of 4, ready to drop into a Squad Battle (and, later,
// onto the Frontier map). Each player has their own: w.squads[uid] = [{ id, name, cids, locked }].
//
// Auto-build makes them EVEN, not one super squad and a pile of leftovers, because every
// squad has to be able to win a fight on its own:
//   1. take your strongest creatures and hand them out snake-draft style (1 2 3 4 4 3 2 1…)
//   2. then swap creatures around (between squads, or with the bench) while it helps:
//      every squad wants a tank and a healer, squads should be about as strong as each
//      other, friends like being together, and stronger is better
//   Locked squads are left alone.
import { fightPower, isTank, isHealer } from "../expeditions/expeditionSim";
import { canManage } from "../ranch";
import { levelOf } from "../friends";

export const SQUAD_SIZE = 4;
export const SQUAD_SLOTS = 8;

// creatures that can join a squad: yours, grown up
export const squadPool = (w, uid) => Object.values(w.creatures || {}).filter(c => canManage(c, uid) && c.grow == null);

// this player's squads, with anyone who's gone (rehomed, retired) taken out
export function squadsOf(w, uid) {
  const cs = w.creatures || {};
  return (w.squads?.[String(uid)] || []).map(s => ({ ...s, cids: (s.cids || []).filter(id => cs[id] && cs[id].grow == null) }));
}
export const squadPower = (w, s) => s.cids.reduce((n, id) => n + (w.creatures?.[id] ? fightPower(w.creatures[id]) : 0), 0);
export function squadRoles(w, s) {
  const cs = s.cids.map(id => w.creatures?.[id]).filter(Boolean);
  return { tank: cs.some(isTank), healer: cs.some(isHealer) };
}
export const squadName = (w, cids) => {
  const lead = cids.map(id => w.creatures?.[id]).filter(Boolean).sort((a, b) => fightPower(b) - fightPower(a))[0];
  return lead ? `${lead.name}'s crew` : "Empty squad";
};

// ── auto-build ───────────────────────────────────────────────────────────────
function score(groups, P, F, T, H, meanSquad) {
  let s = 0;
  const sums = groups.map(g => g.reduce((n, id) => n + P[id], 0));
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    s += sums[i] / meanSquad * 10;                                // stronger is better
    if (!g.some(id => T[id])) s -= 25;                            // a tank up front
    if (!g.some(id => H[id])) s -= 20;                            // someone to heal
    for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) s += 2 * (F[g[a]]?.[g[b]] || 0);   // friends together
  }
  const avg = sums.reduce((a, b) => a + b, 0) / Math.max(1, sums.length);
  const spread = Math.sqrt(sums.reduce((n, x) => n + (x - avg) ** 2, 0) / Math.max(1, sums.length));
  return s - 12 * spread / meanSquad;                              // squads about as strong as each other
}

// Build `slots` squads (minus the locked ones). Returns the full new list of squads.
export function autoSquads(w, uid, { slots = SQUAD_SLOTS, size = SQUAD_SIZE } = {}) {
  const old = squadsOf(w, uid);
  const locked = old.filter(s => s.locked && s.cids.length);
  const taken = new Set(locked.flatMap(s => s.cids));
  const pool = squadPool(w, uid).filter(c => !taken.has(c.id)).sort((a, b) => fightPower(b) - fightPower(a) || (a.id < b.id ? -1 : 1));
  const n = Math.max(0, Math.min(slots - locked.length, Math.floor(pool.length / size)));
  if (!n) return locked;
  const P = {}, T = {}, H = {}, F = {};
  for (const c of pool) { P[c.id] = fightPower(c); T[c.id] = isTank(c); H[c.id] = isHealer(c); }
  for (const a of pool) for (const b of pool) if (a.id !== b.id) { const l = levelOf(a, b.id); if (l) (F[a.id] ||= {})[b.id] = l; }
  // 1. snake draft the strongest n*size
  const groups = Array.from({ length: n }, () => []);
  pool.slice(0, n * size).forEach((c, i) => { const r = Math.floor(i / n), k = i % n; groups[r % 2 ? n - 1 - k : k].push(c.id); });
  const bench = pool.slice(n * size).map(c => c.id);
  const meanSquad = Math.max(1, groups.reduce((t, g) => t + g.reduce((s, id) => s + P[id], 0), 0) / n);
  // 2. swap while it helps (best swap each pass)
  let cur = score(groups, P, F, T, H, meanSquad);
  for (let pass = 0; pass < 80; pass++) {
    let best = null;
    for (let gi = 0; gi < n; gi++) for (let a = 0; a < size; a++) {
      const ida = groups[gi][a];
      // with another squad
      for (let gj = gi + 1; gj < n; gj++) for (let b = 0; b < size; b++) {
        const idb = groups[gj][b];
        groups[gi][a] = idb; groups[gj][b] = ida;
        const s = score(groups, P, F, T, H, meanSquad);
        groups[gi][a] = ida; groups[gj][b] = idb;
        if (s > cur + 0.01 && (!best || s > best.s)) best = { s, gi, a, gj, b };
      }
      // with someone on the bench
      for (let b = 0; b < bench.length; b++) {
        const idb = bench[b];
        groups[gi][a] = idb;
        const s = score(groups, P, F, T, H, meanSquad);
        groups[gi][a] = ida;
        if (s > cur + 0.01 && (!best || s > best.s)) best = { s, gi, a, bench: b };
      }
    }
    if (!best) break;
    const ida = groups[best.gi][best.a];
    if (best.bench != null) { groups[best.gi][best.a] = bench[best.bench]; bench[best.bench] = ida; }
    else { groups[best.gi][best.a] = groups[best.gj][best.b]; groups[best.gj][best.b] = ida; }
    cur = best.s;
  }
  // strongest squad first; tank first, healer last inside a squad (it's how they line up)
  const order = (id) => (T[id] ? 0 : H[id] ? 2 : 1);
  const built = groups.map(g => [...g].sort((x, y) => order(x) - order(y) || P[y] - P[x]))
    .sort((x, y) => y.reduce((s, id) => s + P[id], 0) - x.reduce((s, id) => s + P[id], 0));
  let next = 1;
  const usedIds = new Set(locked.map(s => s.id));
  const freshId = () => { while (usedIds.has(`s${next}`)) next++; usedIds.add(`s${next}`); return `s${next}`; };
  return [...locked, ...built.map(cids => ({ id: freshId(), name: squadName(w, cids), cids, locked: false }))];
}

// The reducer's check on a squad list sent by a player: their own creatures, each in one squad.
export function cleanSquads(w, uid, list) {
  const seen = new Set(), out = [];
  for (const s of (Array.isArray(list) ? list : []).slice(0, SQUAD_SLOTS)) {
    const cids = [];
    for (const id of (s?.cids || []).slice(0, 12)) {
      if (cids.length >= SQUAD_SIZE) break;
      const c = w.creatures?.[id];
      if (!c || seen.has(id) || !canManage(c, uid) || c.grow != null) continue;
      seen.add(id); cids.push(id);
    }
    if (!cids.length) continue;
    out.push({ id: String(s.id || `s${out.length + 1}`).slice(0, 12), name: String(s.name || squadName(w, cids)).slice(0, 30), cids, locked: !!s.locked });
  }
  return out;
}