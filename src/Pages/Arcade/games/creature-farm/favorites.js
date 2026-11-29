// src/Pages/Arcade/games/creature-farm/favorites.js
//
// Favorite creatures: each farmer has their own list (w.favs[uid] = [ids]).
// Favorites always come first in every team picker (Wilds, Gauntlet,
// Expeditions, Races, Fair, Hill Climb), and "Pick best" picks the best of
// your favorites first, then fills any spots left with everyone else.

export const favsOf = (w, uid) => new Set((uid != null && w?.favs?.[String(uid)]) || []);
export const isFav = (w, uid, id) => favsOf(w, uid).has(id);

// The same list with favorites moved to the front (each group keeps its order).
export function favFirst(list, favs) {
  if (!favs?.size) return list;
  return [...list.filter(c => favs.has(c.id)), ...list.filter(c => !favs.has(c.id))];
}

// Best team, favorites first. bestFn(list, n) returns up to n creature ids.
export function favPick(list, n, favs, bestFn) {
  const f = favs?.size ? list.filter(c => favs.has(c.id)) : [];
  const a = f.length ? bestFn(f, Math.min(n, f.length)).slice(0, n) : [];
  if (a.length >= n) return a;
  return [...a, ...bestFn(list.filter(c => !a.includes(c.id)), n - a.length)].slice(0, n);
}

// The farm rule: star or unstar a creature (just for you).
export function toggleFav(w, by, cid, on) {
  if (!by || !w.creatures?.[cid]) return w;
  const cur = (w.favs?.[by] || []).filter(id => w.creatures[id]);      // drop anyone who's left the farm
  const has = cur.includes(cid), want = on == null ? !has : !!on;
  if (has === want) return w;
  return { ...w, favs: { ...(w.favs || {}), [by]: want ? [...cur, cid] : cur.filter(id => id !== cid) } };
}