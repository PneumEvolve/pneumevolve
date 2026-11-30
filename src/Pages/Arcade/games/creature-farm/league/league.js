// ── The Sparring League ──────────────────────────────────────────────────────
// Save teams of 4. While the league is on, two ready teams spar every 20–30
// minutes (in the background, like expeditions), using the Story battle rules
// with both sides on auto. Every team has a rating (starts at 1000, Elo).
// Fight practice depends on the ratings:
//   • even match: winner ~1 session, loser ~half
//   • the favourite wins: winner gets a little (it was easy)
//   • an upset: the underdog gets almost 2 sessions
// Sparring costs energy, so tired creatures sit a match out and rest.
// Everything here is seeded from the match number: replays give the same result.

import { newDuel, autoDuel } from "../story/storySim";
import { addSkillXp } from "../ranch";

export const TEAM_SIZE = 4;
export const MAX_TEAMS = 8;
export const START_RATING = 1000;
export const ELO_K = 32;
export const GAP_MIN = 20, GAP_MAX = 30;           // minutes between matches
export const SESSION_SECS = 15 * 60;               // one "session" of Fight practice
export const ENERGY_COST = 20;                     // per creature, per match
export const READY_ENERGY = 35;                    // needs this much to play
export const CATCHUP_MATCHES = 6;                  // most matches played in one go after being away
export const LOG_KEEP = 12;

export const leagueOf = (w) => w.league || { on: false, teams: [], log: [], nextId: 1, played: 0, nextAt: 0 };
export const expected = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / 400));

// Fight practice (seconds) for one creature, from the winner's chance before the match.
// eWin: the chance the team that won had of winning.
export function matchXp(eWin) {
  const win = SESSION_SECS * 2 * (1 - eWin);                  // 1 session when even, ~0.2 for a sure thing, ~1.8 for a big upset
  const lose = SESSION_SECS * 0.5 * (0.4 + 0.6 * (1 - Math.abs(2 * eWin - 1)));   // half a session when even, less when it was lopsided
  return { win: Math.round(win), lose: Math.round(lose) };
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0 || 1; };
const gapMs = (n) => (GAP_MIN + (hash(`gap${n}`) % 1000) / 1000 * (GAP_MAX - GAP_MIN)) * 60000;

// Why a team can't play right now ("" = ready).
export function whyNot(w, t) {
  if (t.cids.length !== TEAM_SIZE) return "needs 4 creatures";
  for (const id of t.cids) {
    const c = w.creatures?.[id];
    if (!c) return w.sanctuary?.[id] ? "someone is at the Sanctuary" : "someone is missing";
    if (c.away) return `${c.name} is away`;
    if (c.grow != null) return `${c.name} is still a baby`;
    if (c.hurt > 0) return `${c.name} is hurt`;
    if ((c.energy ?? 100) < READY_ENERGY) return `${c.name} is resting`;
  }
  return "";
}
export const readyTeams = (w) => leagueOf(w).teams.filter(t => !whyNot(w, t));

// Who plays next: the ready team that waited longest, against the ready team
// closest in rating (not the same opponent as last time, if there's a choice).
export function pickMatch(w) {
  const ready = readyTeams(w);
  if (ready.length < 2) return null;
  const a = [...ready].sort((x, y) => (x.lastAt || 0) - (y.lastAt || 0) || x.id - y.id)[0];
  const others = ready.filter(t => t.id !== a.id);
  const fresh = others.length > 1 ? others.filter(t => t.id !== a.lastVs) : others;
  const b = [...fresh].sort((x, y) => Math.abs(x.rating - a.rating) - Math.abs(y.rating - a.rating) || x.id - y.id)[0];
  return [a, b];
}

// Play one match between teams a and b. Returns the new world (no mutation of w).
export function playMatch(w, a, b, tMs, seedStr) {
  const L = leagueOf(w);
  const n = (L.played || 0) + 1;
  const d = newDuel(a.cids.map(id => w.creatures[id]), b.cids.map(id => w.creatures[id]), hash(`${seedStr}:${n}:${a.id}:${b.id}`));
  const res = autoDuel(d);
  const aWins = res.aWins;
  const eA = expected(a.rating, b.rating);
  const eWin = aWins ? eA : 1 - eA;
  const xp = matchXp(eWin);
  const delta = Math.round(ELO_K * ((aWins ? 1 : 0) - eA));
  const creatures = { ...w.creatures };
  const ups = [];
  for (const [team, won] of [[a, aWins], [b, !aWins]]) for (const id of team.cids) {
    const c = { ...creatures[id] };
    ups.push(...addSkillXp(c, "fight", won ? xp.win : xp.lose));
    c.energy = Math.max(0, (c.energy ?? 100) - ENERGY_COST);
    creatures[id] = c;
  }
  const upset = eWin < 0.35;
  const teams = L.teams.map(t => {
    if (t.id === a.id) return { ...t, rating: t.rating + delta, w: (t.w || 0) + (aWins ? 1 : 0), l: (t.l || 0) + (aWins ? 0 : 1), lastAt: tMs, lastVs: b.id };
    if (t.id === b.id) return { ...t, rating: t.rating - delta, w: (t.w || 0) + (aWins ? 0 : 1), l: (t.l || 0) + (aWins ? 1 : 0), lastAt: tMs, lastVs: a.id };
    return t;
  });
  const entry = { t: tMs, a: a.id, b: b.id, an: a.name, bn: b.name, aWins, delta: Math.abs(delta), xpWin: xp.win, xpLose: xp.lose, upset, rounds: res.rounds };
  return { w: { ...w, creatures, league: { ...L, teams, played: n, log: [entry, ...(L.log || [])].slice(0, LOG_KEEP) } }, entry, ups };
}

// Background: play every match that's due (at most CATCHUP_MATCHES at once).
// Returns { w, played: [entries], ups }.
export function tickLeague(w, tMs) {
  let L = leagueOf(w);
  if (!L.on) return { w, played: [], ups: [] };
  if (!L.nextAt) return { w: { ...w, league: { ...L, nextAt: tMs + gapMs(L.played || 0) } }, played: [], ups: [] };
  const played = [], ups = [];
  let at = L.nextAt;
  while (at <= tMs && played.length < CATCHUP_MATCHES) {
    const m = pickMatch(w);
    if (m) {
      const out = playMatch(w, m[0], m[1], at, `bg${at}`);
      w = out.w; played.push(out.entry); ups.push(...out.ups);
    }
    L = leagueOf(w);
    at += gapMs(L.played || 0) * (m ? 1 : 0.25);          // nobody ready: check again sooner
  }
  if (at <= tMs) at = tMs + gapMs(L.played || 0);         // came back after a long time: start fresh
  return { w: { ...w, league: { ...leagueOf(w), nextAt: at } }, played, ups };
}

// Words for a result line.
export function resultText(e) {
  const win = e.aWins ? e.an : e.bn, lose = e.aWins ? e.bn : e.an;
  return `${win} beat ${lose}${e.upset ? " (upset!)" : ""}`;
}
export const xpText = (secs) => { const n = (secs / SESSION_SECS).toFixed(1); return `${n} session${n === "1.0" ? "" : "s"}`; };