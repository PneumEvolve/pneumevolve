// src/Pages/Arcade/games/creature-farm/friends.js
//
// Friends: creatures who spend time together grow closer, all on their own.
//   Time together   working the same job at the same time (slow), being on the
//                   same team in the Wilds, an Expedition or the Gauntlet (fast).
//                   Personalities that click get closer faster; clashing ones slower.
//   Levels          Pal → Friend → Best friend. Each creature has room for
//                   3 Pals, 2 Friends and 1 Best friend. When a pair gets close
//                   enough to move up and BOTH have room at that level, they do
//                   (first come, first served). Otherwise they wait for room.
//   What it does    one rule: friends do better together. Doing the same thing as
//                   a friend (same job at the same time, same team) gives a bonus
//                   from the closest friend there: Pal +5%, Friend +10%,
//                   Best friend +20%. A Best friend on the farm also keeps it happier.
//
// Stored as c.friends = { otherId: 1 | 2 | 3 } on both creatures, and
// w.bonds = { "idA|idB": seconds of time together } for every pair growing closer.

import { chemistry } from "./ranch";

export const LEVELS = [
  null,
  { name: "Pal",         max: 3, need: 30 * 60,      bonus: 0.05 },
  { name: "Friend",      max: 2, need: 3 * 60 * 60,  bonus: 0.10 },
  { name: "Best friend", max: 1, need: 10 * 60 * 60, bonus: 0.20 },
];
export const MAX_POINTS = LEVELS[3].need;
export const TEAM_SECS = { wilds: 10 * 60, gauntlet: 15 * 60, expedition: 4 * 60 };   // per fight together

export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const levelOf = (c, otherId) => c?.friends?.[otherId] || 0;
const countAt = (c, lvl) => Object.values(c.friends || {}).filter(l => l === lvl).length;
export const roomAt = (c, lvl) => countAt(c, lvl) < LEVELS[lvl].max;

// The bonus a creature gets from its closest friend among `ids` (people doing the same thing).
export function friendBonus(c, ids) {
  let best = 0;
  for (const id of ids) { const l = levelOf(c, id); if (l && LEVELS[l].bonus > best) best = LEVELS[l].bonus; }
  return best;
}
export const bestFriendOf = (c) => Object.keys(c?.friends || {}).find(id => c.friends[id] === 3) || null;

// Which level does this many points reach?
const levelFor = (pts) => (pts >= LEVELS[3].need ? 3 : pts >= LEVELS[2].need ? 2 : pts >= LEVELS[1].need ? 1 : 0);

// ── Growing closer (changes w in place: w.bonds and the creatures' friends must already be copies) ──
// ids: creatures together right now. secs: how long. news(text): called when a pair moves up.
export function together(w, ids, secs, news) {
  if (ids.length < 2 || secs <= 0) return;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = w.creatures[ids[i]], b = w.creatures[ids[j]];
    if (!a || !b) continue;
    const key = pairKey(a.id, b.id);
    const ch = chemistry(a, b);
    const was = w.bonds[key] || 0;
    if (was >= MAX_POINTS && levelOf(a, b.id) === 3) continue;
    const pts = Math.min(MAX_POINTS, was + secs * (ch > 0 ? 1.5 : ch < 0 ? 0.5 : 1));
    w.bonds[key] = Math.round(pts * 10) / 10;
    climb(w, a, b, pts, news);
  }
}
// Move a pair up as far as their points and free room allow.
function climb(w, a, b, pts, news) {
  let lvl = levelOf(a, b.id);
  const target = levelFor(pts);
  let moved = false;
  while (lvl < target && roomAt(a, lvl + 1) && roomAt(b, lvl + 1)) { lvl++; moved = true; }
  if (!moved) return;
  a.friends = { ...(a.friends || {}), [b.id]: lvl };
  b.friends = { ...(b.friends || {}), [a.id]: lvl };
  news?.(lvl === 3 ? `${a.name} and ${b.name} are Best friends now!` : `${a.name} and ${b.name} are ${LEVELS[lvl].name}s now.`);
}
// After someone parts ways (room opened up), let waiting pairs move up.
export function recheck(w, cid, news) {
  for (const [key, pts] of Object.entries(w.bonds || {})) {
    const [x, y] = key.split("|");
    if (x !== cid && y !== cid) continue;
    const a = w.creatures[x], b = w.creatures[y];
    if (a && b) climb(w, a, b, pts, news);
  }
}

// ── Immutable helpers for the reducer ────────────────────────────────────────
// Returns a new world with these creatures having spent `secs` together.
export function withTogether(w, ids, secs, log) {
  const live = ids.filter(id => w.creatures[id]);
  if (live.length < 2) return { w, news: [] };
  const creatures = { ...w.creatures };
  for (const id of live) creatures[id] = { ...creatures[id] };
  const x = { ...w, creatures, bonds: { ...(w.bonds || {}) } };
  const news = [];
  together(x, live, secs, (s) => news.push(s));
  void log;
  return { w: x, news };
}
// Two creatures part ways: they're not friends any more and start from nothing.
export function partWays(w, aId, bId) {
  const a = w.creatures[aId], b = w.creatures[bId];
  if (!a || !b) return w;
  const creatures = { ...w.creatures };
  const drop = (c, o) => { const f = { ...(c.friends || {}) }; delete f[o]; return { ...c, friends: f }; };
  creatures[aId] = drop(a, bId); creatures[bId] = drop(b, aId);
  const bonds = { ...(w.bonds || {}) }; delete bonds[pairKey(aId, bId)];
  const x = { ...w, creatures, bonds };
  recheck(x, aId); recheck(x, bId);
  return x;
}
// A creature leaves the farm: tidy its friendships away.
export function forget(w, cid) {
  const creatures = { ...w.creatures };
  for (const o of Object.values(creatures)) if (o.friends?.[cid]) { const f = { ...o.friends }; delete f[cid]; creatures[o.id] = { ...o, friends: f }; }
  const bonds = {};
  for (const [k, v] of Object.entries(w.bonds || {})) { const [x, y] = k.split("|"); if (x !== cid && y !== cid) bonds[k] = v; }
  return { ...w, creatures, bonds };
}
// Old saves: buddy pairs become Best friends.
export function migrateBuddies(w) {
  if (!Object.values(w.creatures || {}).some(c => c.buddy !== undefined)) return w;
  const creatures = {};
  for (const c of Object.values(w.creatures)) { const { buddy, ...rest } = c; creatures[c.id] = rest; }
  const bonds = { ...(w.bonds || {}) };
  for (const c of Object.values(w.creatures)) {
    const o = c.buddy && w.creatures[c.buddy];
    if (!o || o.buddy !== c.id || c.id > o.id) continue;
    creatures[c.id] = { ...creatures[c.id], friends: { ...(creatures[c.id].friends || {}), [o.id]: 3 } };
    creatures[o.id] = { ...creatures[o.id], friends: { ...(creatures[o.id].friends || {}), [c.id]: 3 } };
    bonds[pairKey(c.id, o.id)] = MAX_POINTS;
  }
  return { ...w, creatures, bonds };
}

// For the creature card: friends by level, and the pairs getting closest.
export function friendsOf(w, c) {
  return Object.entries(c.friends || {}).map(([id, lvl]) => ({ c: w.creatures[id], lvl, pts: w.bonds?.[pairKey(c.id, id)] || 0 }))
    .filter(x => x.c).sort((a, b) => b.lvl - a.lvl || b.pts - a.pts);
}
export function growing(w, c, n = 3) {
  const out = [];
  for (const [key, pts] of Object.entries(w.bonds || {})) {
    const [x, y] = key.split("|");
    if (x !== c.id && y !== c.id) continue;
    const oid = x === c.id ? y : x, o = w.creatures[oid];
    if (!o) continue;
    const lvl = levelOf(c, oid);
    if (lvl === 3) continue;
    const next = LEVELS[lvl + 1];
    if (pts >= next.need && !roomAt(c, lvl + 1)) continue;          // its own spots at that level are full: nothing to show
    const blocked = !roomAt(c, lvl + 1) ? "no room" : !roomAt(o, lvl + 1) ? "they're full" : null;
    out.push({ c: o, lvl, pts, next, frac: Math.min(1, pts / next.need), blocked: pts >= next.need ? blocked : null });
  }
  return out.sort((a, b) => b.frac - a.frac).slice(0, n);
}