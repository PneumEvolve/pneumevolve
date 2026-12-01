// src/Pages/Arcade/games/creature-farm/skirmish/skirmishRoom.js
//
// Fights at the Sparring Yard that you play yourselves. Same battle rules as
// The Story (storySim.js duels), same controls: every creature has a plan, press Go.
// Two ways in, both from the Yard on the farm:
//   • versus  farmer vs farmer, 4 creatures each, plans kept secret. "Help the
//             weaker team" (on by default) gives the side with the lower average
//             Fight level extra health and attack. The Yard keeps score.
//   • rival   the rival who's visiting the Yard (yard/yard.js), fought yourself
//             instead of on auto: your team (4 solo, or 2 + 2 together)
// The host keeps the real state (minis/useMini.js) and saves the result with
// the farm action skirmish_done (versus) or yard_done (rival).
import { canManage } from "../ranch";
import { newDuel, duelRound, duelSetPlan, duelSetAuto, duelBoost, alive } from "../story/storySim";
import { yardOf, rivalFor, rivalTeam, boostFor, rivalName, RIVALS } from "../yard/yard";
import { actsIn, ACT_SECS, AUTO_GAP } from "../story/storyRoom";

export const TEAM_SIZE = 4;
const blank = () => ({ picks: [], ready: false });

export function makeRoom(mode = "versus", picks = [], seed = Math.floor(Math.random() * 1e9)) {
  return { v: 2, phase: "lobby", mode: mode === "rival" ? "rival" : "versus", help: true, seed, players: [{ ...blank(), picks: picks.slice(0, TEAM_SIZE) }, null], battle: null, auto: false, speed: 1, wait: 0, outcome: null, note: null };
}
export const pickLimit = (st) => (st.mode === "rival" && st.players[1] ? 2 : TEAM_SIZE);
// which side of the duel a player commands
export const sideOf = (st, slot) => (st.mode === "versus" && slot === 1 ? "B" : "A");
// can this player give orders to unit u (a unit of the duel, not a view copy)
export function canOrder(st, slot, u, partnerHere = true) {
  if (!u || !st.battle) return false;
  const side = st.battle.A.includes(u) ? "A" : "B";
  if (side !== sideOf(st, slot)) return false;
  if (st.mode === "versus") return true;
  return u.slot === slot || !partnerHere;                       // challenge together: your own 2
}
const okPick = (c, uid) => c && canManage(c, uid) && !c.away && !c.nest && c.grow == null;
// the rival you're fighting (the one who's at the Yard), or null if they've gone
export function rivalHere(world) {
  const m = yardOf(world).manual;
  if (!m) return null;
  const cur = rivalFor(world);
  return cur.idx === m.rival && !!cur.rematch === !!m.rematch ? cur : { ...RIVALS[m.rival], idx: m.rival, champ: false, rematch: !!m.rematch, power: RIVALS[m.rival].pow || 1 };
}

// ctx: { world, users: [hostId, partnerId], partnerHere, save(action) }
export function roomAct(st, slot, i, ctx) {
  const P = st.players[slot];
  if (i.k === "join") { if (st.players[1] || st.phase !== "lobby") return false; st.players[1] = blank(); trim(st); return true; }
  if (!P) return false;
  const W = ctx.world;

  if (st.phase === "lobby") {
    if (i.k === "setpicks") {
      const ids = [...new Set(i.ids || [])].filter(id => okPick(W.creatures?.[id], ctx.users[slot])
        && !st.players.some((p, s2) => p && s2 !== slot && p.picks.includes(id))).slice(0, pickLimit(st));
      P.picks = ids; st.note = null; return true;
    }
    if (i.k === "help" && slot === 0) { st.help = !!i.on; return true; }
    if (i.k === "start" && slot === 0) return start(st, ctx);
    return false;
  }

  if (st.phase === "battle") {
    const d = st.battle;
    if (!d) return false;
    const side = sideOf(st, slot);
    const own = (uid) => canOrder(st, slot, [...d.A, ...d.B].find(u => u.id === uid), ctx.partnerHere);
    if (i.k === "plan") { if (!own(i.u)) return false; const ok = duelSetPlan(d, side, i.u, i.move ?? null, i.target); if (ok) clearReady(st); return ok; }
    if (i.k === "autoMove") { if (!own(i.u)) return false; return duelSetAuto(d, side, i.u, i.move, i.on); }
    if (i.k === "auto") { st.auto = !!i.on; clearReady(st); st.wait = Math.max(st.wait, 0.4); return true; }
    if (i.k === "speed") { st.speed = i.speed === 2 ? 2 : 1; return true; }
    if (i.k === "go") {
      if (d.phase !== "plan" || st.wait > 0) return false;
      P.ready = true;
      const need = st.players.filter((p, s) => p && (s === 0 || ctx.partnerHere));
      if (need.every(p => p.ready)) return playRound(st);
      return true;
    }
    if (i.k === "giveup") {                                       // either of you can give up (your side loses)
      finish(st, ctx, sideOf(st, slot) === "B");
      return true;
    }
    return false;
  }

  if (st.phase === "after" && slot === 0) {
    if (i.k === "rematch" && st.mode === "versus") return start(st, ctx);
    if (i.k === "lobby") { st.phase = "lobby"; st.battle = null; st.outcome = null; return true; }
  }
  return false;
}

export function roomTick(st, dt, ctx) {
  if (st.phase !== "battle" || !st.battle) return false;
  if (st.mode === "versus" && !ctx.partnerHere) { st.phase = "lobby"; st.battle = null; st.note = "left"; return true; }   // nobody to fight
  if (st.wait > 0) { st.wait = Math.max(0, st.wait - dt); if (st.wait > 0) return false; }
  const d = st.battle;
  if (d.phase === "end") { finish(st, ctx, !!d.result?.aWins); return true; }
  if (st.auto && d.phase === "plan") return playRound(st);
  return false;
}

function playRound(st) {
  const d = st.battle;
  if (!duelRound(d)) return false;
  clearReady(st);
  st.wait = (actsIn(d.events) * ACT_SECS) / (st.speed || 1) + (st.auto ? AUTO_GAP / (st.speed || 1) : 0.2);
  return true;
}
function clearReady(st) { for (const p of st.players) if (p) p.ready = false; }

// Why the host can't start yet ("" = good to go).
export function cantStart(st, world, partnerHere) {
  if (st.mode === "versus") {
    if (!st.players[1] || !partnerHere) return "Versus needs your partner in the room.";
    if (st.players.some(p => p.picks.length !== TEAM_SIZE)) return "You each need 4 creatures.";
    return "";
  }
  if (!rivalHere(world)) return "The rival has gone home.";
  if (st.players.some(p => p && !p.picks.length)) return "Pick your team first.";
  return "";
}

function start(st, ctx) {
  const W = ctx.world;
  const why = cantStart(st, W, ctx.partnerHere);
  if (why) { st.note = why; st.phase = "lobby"; return true; }
  let A = [], B = [], aSlots = [], boost = null;
  if (st.mode === "versus") {
    A = st.players[0].picks.map(id => W.creatures[id]).filter(Boolean);
    B = st.players[1].picks.map(id => W.creatures[id]).filter(Boolean);
    aSlots = A.map(() => 0);
    boost = st.help ? duelBoost(A, B) : null;
  } else {
    st.players.forEach((p, slot) => { if (p) for (const id of p.picks) { const c = W.creatures[id]; if (c) { A.push(c); aSlots.push(slot); } } });
    const rv = rivalHere(W);
    B = rivalTeam(rv);
    st.vsName = rivalName(rv);
    boost = boostFor(W, rv);                                    // a Champion is tougher; a rival you keep losing to goes easy
  }
  if (!A.length || !B.length) { st.note = "Someone on a team isn't around any more."; st.phase = "lobby"; return true; }
  st.seed = (st.seed * 1103515245 + 12345) >>> 0;
  const d = newDuel(A, B, st.seed, { boost, world: W });
  d.A.forEach((u, k) => { u.slot = aSlots[k]; });
  st.battle = d; st.phase = "battle"; st.outcome = null; st.wait = 0.5; st.auto = false; st.note = null;
  clearReady(st);
  return true;
}

function finish(st, ctx, aWins) {
  const d = st.battle;
  const boosted = d.boost ? Object.keys(d.boost)[0] : null;
  const upset = !!boosted && (boosted === "A") === aWins;           // the team that got help won
  const win = aWins ? d.A : d.B, lose = aWins ? d.B : d.A;
  st.outcome = { aWins, upset: st.mode === "versus" && upset, rounds: d.result?.rounds || d.round };
  st.phase = "after"; st.auto = false;
  if (st.mode === "rival") ctx.save?.({ type: "yard_done", won: aWins, rounds: st.outcome.rounds, cids: d.A.map(u => u.cid), r: Math.random() });
  else ctx.save?.({
    type: "skirmish_done", mode: "versus", won: aWins, upset, rounds: st.outcome.rounds, winner: ctx.users[aWins ? 0 : 1],
    cidsWin: win.map(u => u.cid), cidsLose: lose.map(u => u.cid), r: Math.random(),
  });
}
function trim(st) { const n = pickLimit(st); for (const p of st.players) if (p && p.picks.length > n) p.picks = p.picks.slice(0, n); }
export const battleOver = (st) => st.battle && (st.battle.phase === "end" || !alive(st.battle.A).length || !alive(st.battle.B).length);

// What one player sees: their own side as "me" (left), the other side as "foe" (right).
export function viewFor(st, slot) {
  const d = st.battle;
  if (!d) return st;
  const mine = sideOf(st, slot) === "A" ? d.A : d.B, theirs = mine === d.A ? d.B : d.A;
  const me = mine.map(u => ({ ...u, side: "me" })), foes = theirs.map(u => ({ ...u, side: "foe", plan: st.mode === "versus" ? null : u.plan }));
  return { ...st, battle: { ...d, me, foes } };
}