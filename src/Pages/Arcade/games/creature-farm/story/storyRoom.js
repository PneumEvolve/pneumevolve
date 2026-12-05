// src/Pages/Arcade/games/creature-farm/story/storyRoom.js
//
// The Story "room", shared by both farmers (or one). The host keeps the real
// state and applies everyone's actions; the partner sends actions and draws the
// snapshots (minis/useMini.js). Flow:
//   lobby (pick your team, Continue or replay a beaten battle)
//   → scene (talk; either of you taps Next) → battle (rounds) → after (won / lost)
//   → the next step … → back to the lobby when the chapter's done.
// Farm progress (how far you've got, what's beaten, rewards) is saved by the host
// through farm actions: story_at and story_done (farmWorld.js).
import { canManage } from "../ranch";
import { newBattle, resolveRound, setPlan, setAuto, alive } from "./storySim";
import { chapterOf, findBattle, replayScale, storyPos, hasChapter, nextBattleId } from "./story";

export const PICKS_SOLO = 4, PICKS_COOP = 2;
export const AUTO_GAP = 0.6;            // seconds of pause after a round's events have played, on Auto
export const ACT_SECS = 0.42;           // how long each move takes to show (its hits play along with it), at 1×
export const actsIn = (events) => events.filter(e => e.k === "act").length + events.filter(e => e.k === "combo").length * 0.5;
const blank = () => ({ picks: [], ready: false });

export function makeRoom(seed = Math.floor(Math.random() * 1e9)) {
  return { v: 1, phase: "lobby", seed, players: [blank(), null], ch: 1, at: 0, line: 0, battle: null, bid: null, replay: false, auto: false, speed: 1, wait: 0, outcome: null, note: null };
}
export const pickLimit = (st) => (st.players[1] ? PICKS_COOP : PICKS_SOLO);
export const stepOf = (st) => chapterOf(st.ch).steps[st.at] || null;
// who can give orders to a creature: its owner's slot (or anyone if the partner has gone)
export const canOrder = (st, slot, u, partnerHere = true) => !!u && (u.slot === slot || (!partnerHere && slot === 0));

const okPick = (c, uid) => c && canManage(c, uid) && !c.away && !c.nest && c.grow == null;

// ctx: { world, users: [hostId, partnerId], partnerHere, save(action) }  save → a farm action (host only)
export function roomAct(st, slot, i, ctx) {
  const P = st.players[slot];
  if (i.k === "join") { if (st.players[1] || st.phase !== "lobby") return false; st.players[1] = blank(); trim(st); return true; }
  if (!P) return false;
  const W = ctx.world;

  if (i.k === "setpicks" && st.phase === "lobby") {
    const ids = [...new Set(i.ids || [])].filter(id => okPick(W.creatures?.[id], ctx.users[slot]) && !st.players.some((p, s2) => p && s2 !== slot && p.picks.includes(id))).slice(0, pickLimit(st));
    P.picks = ids; return true;
  }
  // Continue the story from where the farm is up to (host)
  if (i.k === "continue" && slot === 0 && st.phase === "lobby") {
    const prog = storyPos(W);                                         // (a finished chapter rolls on to the next)
    st.ch = prog.ch; st.at = prog.at; st.replay = false; st.note = null;
    if (!stepOf(st)) return false;                                    // chapter's done
    return enterStep(st, ctx);
  }
  // Replay a beaten battle (host)
  if (i.k === "replay" && slot === 0 && st.phase === "lobby") {
    const f = findBattle(i.bid);
    if (!f || !W.story?.cleared?.[i.bid]) return false;
    st.ch = f.ch.n; st.at = f.ch.steps.findIndex(s => s.battle?.id === i.bid); st.replay = true;
    return startBattle(st, ctx);
  }
  if (i.k === "lobby" && slot === 0 && (st.phase === "after" || st.phase === "scene")) { st.phase = "lobby"; st.battle = null; st.outcome = null; return true; }

  // ── scenes ──
  if (st.phase === "scene") {
    const sc = stepOf(st)?.scene || [];
    if (i.k === "next") { st.line++; if (st.line >= sc.length) return nextStep(st, ctx); return true; }
    if (i.k === "skip") return nextStep(st, ctx);
    return false;
  }

  // ── battles ──
  if (st.phase === "battle") {
    const b = st.battle;
    if (!b) return false;
    if (i.k === "plan") { const u = b.me.find(x => x.id === i.u); if (!canOrder(st, slot, u, ctx.partnerHere)) return false; const ok = setPlan(b, i.u, i.move ?? null, i.target); if (ok) clearReady(st); return ok; }
    if (i.k === "autoMove") { const u = b.me.find(x => x.id === i.u); if (!canOrder(st, slot, u, ctx.partnerHere)) return false; return setAuto(b, i.u, i.move, i.on); }
    if (i.k === "auto") { st.auto = !!i.on; for (const p of st.players) if (p) p.ready = false; st.wait = Math.max(st.wait, 0.4); return true; }
    if (i.k === "speed") { st.speed = i.speed === 2 ? 2 : 1; return true; }
    if (i.k === "go") {
      if (b.phase !== "plan" || st.wait > 0) return false;
      P.ready = true;
      const need = st.players.filter((p, s) => p && (s === 0 || ctx.partnerHere));
      if (need.every(p => p.ready)) return playRound(st, ctx);
      return true;
    }
    if (i.k === "giveup" && slot === 0) { finishBattle(st, ctx, false); return true; }
    return false;
  }

  // ── after a battle ──
  if (st.phase === "after") {
    if (i.k === "next" && slot === 0) {
      if (!st.outcome?.won) return startBattle(st, ctx);              // try again
      if (st.replay) { st.phase = "lobby"; st.battle = null; st.outcome = null; return true; }
      return nextStep(st, ctx);
    }
    // replays: play the same battle again, or move on to the next one
    if (i.k === "again" && slot === 0) return startBattle(st, ctx);
    if (i.k === "replayNext" && slot === 0 && st.replay) {
      const nx = afterReplay(st, ctx.world);
      if (!nx) return false;
      if (nx.story) {                                                  // the next battle hasn't been beaten yet: carry on with the story itself
        const prog = storyPos(ctx.world);
        st.ch = prog.ch; st.at = prog.at; st.replay = false; st.battle = null; st.outcome = null;
        if (!stepOf(st)) { st.phase = "lobby"; return true; }
        return enterStep(st, ctx);
      }
      const f = findBattle(nx.bid);
      st.ch = f.ch.n; st.at = f.ch.steps.findIndex(x => x.battle?.id === nx.bid);
      return startBattle(st, ctx);
    }
    return false;
  }
  return false;
}

// Host, every frame: on Auto, play the next round once the last one has finished showing.
export function roomTick(st, dt, ctx) {
  if (st.phase !== "battle" || !st.battle) return false;
  if (st.wait > 0) { st.wait = Math.max(0, st.wait - dt); if (st.wait > 0) return false; }
  const b = st.battle;
  if (b.phase === "end") { finishBattle(st, ctx, !!b.result?.won); return true; }
  if (st.auto && b.phase === "plan") return playRound(st, ctx);
  return false;
}

function playRound(st, ctx) {
  const b = st.battle;
  if (!resolveRound(b)) return false;
  clearReady(st);
  st.wait = (actsIn(b.events) * ACT_SECS) / (st.speed || 1) + (st.auto ? AUTO_GAP / (st.speed || 1) : 0.2);   // let it play out before the next round
  return true;
}
function clearReady(st) { for (const p of st.players) if (p) p.ready = false; }

function enterStep(st, ctx) {
  const s = stepOf(st);
  if (!s) { st.phase = "lobby"; st.battle = null; return true; }
  if (s.scene) { st.phase = "scene"; st.line = 0; st.battle = null; return true; }
  return startBattle(st, ctx);
}
function nextStep(st, ctx) {
  st.at++;
  if (!st.replay) ctx.save?.({ type: "story_at", ch: st.ch, at: st.at });
  if (!stepOf(st)) {
    st.phase = "lobby"; st.battle = null; st.outcome = null; st.note = "chapter"; st.done = st.ch;
    if (!st.replay && hasChapter(st.ch + 1)) ctx.save?.({ type: "story_at", ch: st.ch + 1, at: 0 });   // the next chapter opens
    return true;
  }
  return enterStep(st, ctx);
}
function startBattle(st, ctx) {
  const s = stepOf(st);
  if (!s?.battle) return false;
  const team = [];
  st.players.forEach((p, slot) => { if (p) for (const id of p.picks) { const c = ctx.world.creatures?.[id]; if (c) team.push({ c, slot }); } });
  if (!team.length) { st.phase = "lobby"; st.note = "team"; return true; }
  st.seed = (st.seed * 1103515245 + 12345) >>> 0;
  st.scale = st.replay ? replayScale(team.map(m => m.c), s.battle) : 1;   // a replay keeps up with your team
  st.battle = newBattle(team, s.battle.foes, { seed: st.seed, mult: (s.battle.mult || 1) * st.scale, world: ctx.world });
  st.bid = s.battle.id; st.phase = "battle"; st.outcome = null; st.wait = 0.5;
  clearReady(st);
  return true;
}
function finishBattle(st, ctx, won) {
  const b = st.battle;
  st.outcome = { won, rounds: b?.result?.rounds || b?.round || 0, first: won && !st.replay && !ctx.world.story?.cleared?.[st.bid], scale: st.scale || 1 };
  st.phase = "after"; st.auto = false;
  ctx.save?.({ type: "story_done", bid: st.bid, won, replay: st.replay, cids: (b?.me || []).map(u => u.cid), r: Math.random() });
}
function trim(st) { const p = st.players[0]; if (p && p.picks.length > PICKS_COOP) p.picks = p.picks.slice(0, PICKS_COOP); }
// After a replay, what "Next battle" does: replay the next beaten battle, or (if the next
// one isn't beaten yet) carry on with the story. null after the very last battle.
export function afterReplay(st, world) {
  const nx = nextBattleId(st.bid);
  if (!nx) return null;
  if (world?.story?.cleared?.[nx]) return { bid: nx, story: false, name: findBattle(nx).b.name };
  const prog = storyPos(world);
  return { bid: nx, story: true, name: findBattle(nx).b.name, ch: prog.ch };
}
export const battleOver = (st) => st.battle && (st.battle.phase === "end" || !alive(st.battle.foes).length);