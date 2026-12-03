// src/Pages/Arcade/games/creature-farm/squads/squads.js
//
// Your Squad Battle deck: 8 squads, each 3 creatures of ONE species, so a card always means
// one thing (three Puddlets heal, three Zaplings zap crowds). Picked moves still come along.
// Stored per player: w.squads[uid] = [{ id, species, cids }] × 8.
//
// Each slot has a species. By default that's one of each kind you have (your most common kinds
// fill any spare slots). "Fill best" puts your best 3 of each slot's species in it (two slots of
// the same kind: the best 3, then the next 3). Change a slot's kind and it fills itself the same way.
import { fightPower } from "../expeditions/expeditionSim";
import { canManage } from "../ranch";
import { SPECIES } from "../species";

export const SQUAD_SIZE = 3;
export const DECK = 8;
export const SQUAD_SPECIES = ["pebblet", "snowpuff", "mossling", "emberpup", "fluffwing", "zapling", "glowmoth", "puddlet"];

export const speciesName = (sp) => SPECIES[sp]?.name || sp;
// creatures that can join a squad: yours, grown up, a species that has a card
export const squadPool = (w, uid) => Object.values(w.creatures || {}).filter(c => canManage(c, uid) && c.grow == null && SQUAD_SPECIES.includes(c.species));
const byPower = (a, b) => fightPower(b) - fightPower(a) || (a.id < b.id ? -1 : 1);
export const squadPower = (w, s) => s.cids.reduce((n, id) => n + (w.creatures?.[id] ? fightPower(w.creatures[id]) : 0), 0);

// how many of each species you have (for the kind picker)
export function speciesCounts(w, uid) {
  const n = {};
  for (const c of squadPool(w, uid)) n[c.species] = (n[c.species] || 0) + 1;
  return n;
}
// the default kinds: one of each you have (most first), spare slots go to your most common kinds
export function defaultSpecies(w, uid) {
  const n = speciesCounts(w, uid);
  const have = SQUAD_SPECIES.filter(sp => n[sp]).sort((a, b) => n[b] - n[a]);
  const out = [...have];
  const most = Math.max(0, ...have.map(sp => n[sp]));
  for (let k = 1; out.length < DECK && k * SQUAD_SIZE < most; k++) for (const sp of have) if (out.length < DECK && n[sp] > k * SQUAD_SIZE) out.push(sp);
  while (out.length < DECK) out.push(SQUAD_SPECIES[out.length % SQUAD_SPECIES.length]);
  return out.slice(0, DECK);
}

// Fill 8 slots of the given species with your best creatures (keep: { slot: [cids] } to leave alone).
export function fillDeck(w, uid, species, keep = {}) {
  const used = new Set(Object.values(keep).flat());
  const pool = squadPool(w, uid).sort(byPower);
  return species.slice(0, DECK).map((sp, i) => {
    if (keep[i]) return { id: `s${i + 1}`, species: sp, cids: keep[i] };
    const cids = pool.filter(c => c.species === sp && !used.has(c.id)).slice(0, SQUAD_SIZE).map(c => c.id);
    cids.forEach(id => used.add(id));
    return { id: `s${i + 1}`, species: sp, cids };
  });
}

// your 8 slots as saved (gone creatures taken out), or a fresh best deck if you've never made one
export function deckSlots(w, uid) {
  const saved = w.squads?.[String(uid)];
  if (!Array.isArray(saved) || !saved.length) return fillDeck(w, uid, defaultSpecies(w, uid));
  const cs = w.creatures || {};
  const src = saved.some(s => "deck" in s) ? saved.filter(s => s.deck) : saved;    // (the first version kept extra squads: use its deck)
  const slots = src.slice(0, DECK).map((s, i) => ({ id: s.id || `s${i + 1}`, species: s.species, cids: (s.cids || []).filter(id => cs[id] && cs[id].grow == null && cs[id].species === s.species && canManage(cs[id], uid)) }));
  while (slots.length < DECK) slots.push({ id: `s${slots.length + 1}`, species: defaultSpecies(w, uid)[slots.length], cids: [] });
  return slots;
}
// the squads that actually go into battle (a slot with nobody in it is skipped)
export const deckOf = (w, uid) => deckSlots(w, uid).filter(s => s.cids.length).map(s => ({ ...s, name: `${speciesName(s.species)}s` }));
export const autoSquads = (w, uid) => fillDeck(w, uid, deckSlots(w, uid).map(s => s.species));

// The reducer's check on the 8 slots a player sends: a real kind per slot, their own grown
// creatures of that kind, each creature once, 3 max.
export function cleanSquads(w, uid, list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).slice(0, DECK).map((s, i) => {
    const species = SQUAD_SPECIES.includes(s?.species) ? s.species : SQUAD_SPECIES[i % SQUAD_SPECIES.length];
    const cids = [];
    for (const id of (s?.cids || []).slice(0, 12)) {
      if (cids.length >= SQUAD_SIZE) break;
      const c = w.creatures?.[id];
      if (!c || seen.has(id) || !canManage(c, uid) || c.grow != null || c.species !== species) continue;
      seen.add(id); cids.push(id);
    }
    return { id: `s${i + 1}`, species, cids };
  });
}