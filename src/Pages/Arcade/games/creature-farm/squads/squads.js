// src/Pages/Arcade/games/creature-farm/squads/squads.js
//
// Squads: 3 creatures of the SAME main species, so a card always means one thing:
// three Puddlets heal, three Zaplings hit from range, three Pebblets hold the line.
// Their picked moves still come along, so two Puddlet squads can play differently.
// Each player has their own: w.squads[uid] = [{ id, name, species, cids, deck }].
// Up to DECK of them are your battle deck (deck: true).
//
// Auto-build: your best 3 of each species make a squad, the next best 3 another, and so on
// (2 left over still make a small, cheaper squad). The deck takes your best squad of each
// species first, then the strongest of the rest.
import { fightPower } from "../expeditions/expeditionSim";
import { canManage } from "../ranch";
import { SPECIES } from "../species";

export const SQUAD_SIZE = 3;
export const DECK = 8;
export const MAX_SQUADS = 30;
const ROMAN = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];

// creatures that can join a squad: yours, grown up
export const squadPool = (w, uid) => Object.values(w.creatures || {}).filter(c => canManage(c, uid) && c.grow == null);

// this player's squads, with anyone who's gone (rehomed, retired, changed hands) taken out
export function squadsOf(w, uid) {
  const cs = w.creatures || {};
  return (w.squads?.[String(uid)] || []).map(s => ({ ...s, cids: (s.cids || []).filter(id => cs[id] && cs[id].grow == null && cs[id].species === s.species) })).filter(s => s.cids.length);
}
export const deckOf = (w, uid) => squadsOf(w, uid).filter(s => s.deck).slice(0, DECK);
export const squadPower = (w, s) => s.cids.reduce((n, id) => n + (w.creatures?.[id] ? fightPower(w.creatures[id]) : 0), 0);
export const speciesName = (sp) => SPECIES[sp]?.name || sp;

export function autoSquads(w, uid) {
  const by = {};
  for (const c of squadPool(w, uid)) (by[c.species] ||= []).push(c);
  const squads = [];
  for (const [sp, list] of Object.entries(by)) {
    list.sort((a, b) => fightPower(b) - fightPower(a) || (a.id < b.id ? -1 : 1));
    for (let i = 0, k = 0; i < list.length; i += SQUAD_SIZE, k++) {
      const cids = list.slice(i, i + SQUAD_SIZE).map(c => c.id);
      if (cids.length < 2 && k > 0) break;                 // a lone leftover: stays on the farm
      squads.push({ species: sp, cids, rank: k });
    }
  }
  const pw = (s) => s.cids.reduce((n, id) => n + fightPower(w.creatures[id]), 0);
  squads.sort((a, b) => pw(b) - pw(a));
  // deck: the best squad of each species first, then the strongest of the rest
  const firsts = squads.filter(s => s.rank === 0).slice(0, DECK);
  const rest = squads.filter(s => !firsts.includes(s)).slice(0, DECK - firsts.length);
  const deck = new Set([...firsts, ...rest]);
  return squads.slice(0, MAX_SQUADS).map((s, i) => ({ id: `s${i + 1}`, name: `${speciesName(s.species)}s${ROMAN[s.rank] ?? ` ${s.rank + 1}`}`, species: s.species, cids: s.cids, deck: deck.has(s) }));
}

// The reducer's check on a list sent by a player: their own grown creatures, one species per
// squad, each creature once, 3 max, 8 in the deck at most.
export function cleanSquads(w, uid, list) {
  const seen = new Set(), out = [];
  let decked = 0;
  for (const s of (Array.isArray(list) ? list : []).slice(0, MAX_SQUADS)) {
    const cids = [];
    let sp = null;
    for (const id of (s?.cids || []).slice(0, 12)) {
      if (cids.length >= SQUAD_SIZE) break;
      const c = w.creatures?.[id];
      if (!c || seen.has(id) || !canManage(c, uid) || c.grow != null) continue;
      if (sp && c.species !== sp) continue;
      sp = c.species; seen.add(id); cids.push(id);
    }
    if (!cids.length) continue;
    const deck = !!s.deck && decked < DECK;
    if (deck) decked++;
    out.push({ id: String(s.id || `s${out.length + 1}`).slice(0, 12), name: String(s.name || `${speciesName(sp)}s`).slice(0, 30), species: sp, cids, deck });
  }
  return out;
}