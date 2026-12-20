// The Gauntlet "room": lobby → run → end, shared between two players (or one).
// The host keeps the real state and applies everyone's actions (roomAct); the partner just sends
// actions and draws the snapshots. Each player controls their own creatures; the turn ends when
// everyone still in the game has pressed Ready. If the partner isn't in the game (they left, or
// their screen went back to the farm), the host can move theirs and doesn't wait for them; they
// can join back from the signpost and carry on.
import { canManage } from "../ranch";
import {
  newRun, memberFromCreature, moveTo, attack, endTurn, goopStep, finishFight, takeReward, nextFight, clone,
} from "./gauntletSim";

export const PICKS_SOLO = 3, PICKS_COOP = 2;
export const GOOP_STEP = 0.65;          // seconds between goop attacks
const blankPlayer = () => ({ picks: [], ready: false, round: 0 });

export function makeRoom(seed = Math.floor(Math.random() * 1e9)) {
  return { v: 1, phase: "lobby", seed, players: [blankPlayer(), null], run: null, goopT: 0, quit: false };
}
export const pickLimit = (st) => (st.players[1] ? PICKS_COOP : PICKS_SOLO);
// Who controls a creature in the run: its owner's slot; the host too if the partner isn't in the game.
export function canControl(st, slot, memberId, partnerHere = true) {
  const m = st.run?.team.find(x => x.id === memberId);
  if (!m) return false;
  return m.slot === slot || (!partnerHere && slot === 0);
}

// ctx: { world, users: [hostUserId, partnerUserId], undo: [] (host-only stack), partnerHere }
export function roomAct(st, slot, i, ctx) {
  const P = st.players[slot];
  if (i.k === "join") { if (st.players[1] || st.phase !== "lobby") return false; st.players[1] = blankPlayer(); trimPicks(st); return true; }
  if (!P) return false;

  // ── lobby ──
  if (st.phase === "lobby") {
    if (i.k === "setpicks") {           // "Pick best team" / swapping: the whole line-up at once
      const ids = [...new Set(i.ids || [])].filter(id => {
        const c = ctx.world.creatures?.[id];
        return c && canManage(c, ctx.users[slot]) && !c.away && !c.nest && c.grow == null && !c.hurt && !st.players.some((p, s2) => p && s2 !== slot && p.picks.includes(id));
      }).slice(0, pickLimit(st));
      P.picks = ids; return true;
    }
    if (i.k === "pick") {
      const c = ctx.world.creatures?.[i.cid];
      if (!c) return false;
      if (P.picks.includes(i.cid)) { P.picks = P.picks.filter(x => x !== i.cid); return true; }
      if (!canManage(c, ctx.users[slot]) || c.away || c.nest || c.grow != null) return false;
      if (st.players.some(p => p && p.picks.includes(i.cid))) return false;
      if (P.picks.length >= pickLimit(st)) return false;
      P.picks = [...P.picks, i.cid]; return true;
    }
    if (i.k === "start" && slot === 0) {
      const players = st.players.filter(Boolean);
      if (players.some(p => !p.picks.length)) return false;
      const all = st.players.flatMap((p, s) => (p ? p.picks.map(cid => ({ cid, s })) : []));
      const ids = all.map(a => a.cid);
      const team = all.map(({ cid, s }) => ({ ...memberFromCreature(ctx.world.creatures[cid], ids), slot: s })).filter(m => m.kind);
      if (!team.length) return false;
      st.run = newRun(team, st.seed);
      st.run.firstWin = !ctx.world.gauntletWins;
      st.phase = "run";
      for (const p of st.players) if (p) p.ready = false;
      return true;
    }
    return false;
  }

  // ── run ──
  const run = st.run;
  if (st.phase !== "run" || !run) return false;
  if (i.k === "quit" && slot === 0) { st.quit = true; st.phase = "end"; return true; }
  if (run.phase === "fight") {
    const fs = run.st;
    if (i.k === "move" || i.k === "attack") {
      if (fs.phase !== "player" || !canControl(st, slot, i.id, ctx.partnerHere)) return false;
      const before = { st: clone(fs), seen: fs.events.length };
      const okDone = i.k === "move" ? moveTo(fs, i.id, i.x, i.y) : attack(fs, i.id, i.dir, i.mi || 0);
      if (okDone) { ctx.undo.push(before); for (const p of st.players) if (p) p.ready = false; }
      return okDone;
    }
    if (i.k === "undo") {
      const last = ctx.undo.pop();
      if (!last || fs.phase !== "player") return false;
      last.st.events = fs.events.slice(0, last.seen);
      run.st = last.st;
      for (const p of st.players) if (p) p.ready = false;
      return true;
    }
    if (i.k === "ready" || i.k === "checkready") {
      // (checkready: the host's game asks again when the partner leaves, so a Ready that was
      //  waiting for them goes ahead without them)
      if (fs.phase !== "player") return false;
      if (i.k === "ready") P.ready = !P.ready;
      else if (slot !== 0 || !st.players[0]?.ready) return false;
      const waiting = st.players.filter((p, s) => p && (s === 0 || ctx.partnerHere));
      if (waiting.every(p => p.ready)) {
        ctx.undo.length = 0;
        endTurn(fs); st.goopT = 0.35;
        for (const p of st.players) if (p) p.ready = false;
      }
      return true;
    }
    if (i.k === "continue" && fs.result) {
      finishFight(run); ctx.undo.length = 0;
      if (run.phase === "won" || run.phase === "lost") st.phase = "end";
      return true;
    }
    return false;
  }
  if (run.phase === "reward") {
    if (i.k === "reward") return takeReward(run, i.key, i.member);
    if (i.k === "next" && run.rewardsLeft <= 0) { nextFight(run); return true; }
    return false;
  }
  return false;
}

// Host, every frame: play the goop turn one attack at a time. Returns true when something changed.
export function roomTick(st, dt) {
  const fs = st.run?.st;
  if (st.phase !== "run" || !fs || fs.phase !== "goop") return false;
  st.goopT -= dt;
  if (st.goopT > 0) return false;
  const more = goopStep(fs);
  st.goopT = more ? GOOP_STEP : 0;
  return true;
}

// The partner joined after the host picked 3: keep it fair (2 each).
function trimPicks(st) { const p = st.players[0]; if (p && p.picks.length > PICKS_COOP) p.picks = p.picks.slice(0, PICKS_COOP); }