// src/Pages/Arcade/games/creature-farm/story/StoryRun.jsx
//
// The Story screen: lobby → talking scenes → battles. Rules in storySim.js, the
// words in story.js, co-op plumbing in storyRoom.js. Everything drawn in code.
import { battleLine } from "../BattleCard";
import ReadyBadge from "../ReadyBadge";
import React, { useEffect, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic, Section, P_COLORS } from "../minis/MiniShell";
import { useMini } from "../minis/useMini";
import TeamPicker from "../minis/TeamPicker";
import { canManage } from "../ranch";
import { favPick, favsOf } from "../favorites";
import { bestFighters } from "../expeditions/expeditionSim";
import { drawCreature, drawFarmer } from "../drawFarm";
import { drawGoop } from "../stampede/drawStampede";
import { makeRoom, roomAct, roomTick, pickLimit, stepOf, canOrder, afterReplay, ACT_SECS, PICKS_SOLO, PICKS_COOP } from "./storyRoom";
import { SMOVES, INTENT_TEXT, alive, unitById, loadoutOf, superReady } from "./storySim";
import Loadout from "./Loadout";
import { CAST, CHAPTERS, chapterOf, replayScale, replayPay, storyPos, hasChapter } from "./story";
import { canvasDpr } from "../perf";

const TAU = Math.PI * 2;
const VW = 760, VH = 330;                      // battle canvas, in its own units
// the canvas fits the screen's height, so the buttons under it never need a scroll
const FIT_W = `min(900px, calc((100vh - 200px) * ${VW / VH}))`;
const GOOP_SIZE = 1.5;                         // goop drawn bigger than on the farm, to match the creatures
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const STATUS = { shield: ["Shield", "#9fd8ff"], taunt: ["Taunt", "#ffd65a"], thorns: ["Thorns", "#8ee69a"], burn: ["Burning", "#ff8a4a"], soak: ["Soaked", "#6fb8ff"],
  stun: ["Stunned", "#ffe066"], weak: ["Weak", "#c9a7ff"], shocked: ["Shocked", "#fff36a"], glow: ["Glowing", "#ffe9a0"], charged: ["Winding up", "#ff6a6a"],
  stone: ["Stone Skin", "#c9b8a0"], regen: ["Regrowing", "#8ee69a"], kindle: ["Kindled", "#ffa04a"], over: ["Overcharged", "#fff36a"], haste: ["Tailwind", "#bfe8ff"] };

export default function StoryRun({ net, host = true, world, W, myId, partnerId, partnerHere = false, nameOf = (x) => x, onExit }) {
  const worldRef = useRef(world); worldRef.current = world;
  const partnerRef = useRef(partnerHere); partnerRef.current = partnerHere;
  const ctxOf = () => ({ world: worldRef.current, users: [String(myId), String(partnerId)], partnerHere: partnerRef.current, save: (a) => W.dispatch(a) });
  const m = useMini({
    net, host, prefix: "sy", partnerHere,
    make: () => makeRoom(),
    onAct: (st, slot, i) => roomAct(st, slot, i, ctxOf()),
    onTick: (st, dt) => roomTick(st, dt, ctxOf()),
  });
  const { st: room, mySlot, act } = m;
  const pName = cap(nameOf(partnerId));
  if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.story = { room, act };

  if (!room) return <Shell title="The Story" onLeave={onExit} bg="#171320"><div style={{ padding: 30, color: C.dim }}>Joining {pName} in the Story…</div></Shell>;
  const title = `The Story · Chapter ${room.ch}: ${chapterOf(room.ch).title}`;
  return (
    <Shell title={room.phase === "lobby" ? "The Story: Goop Happens" : title} onLeave={onExit} bg="#171320">
      {room.phase === "lobby" && <Lobby room={room} world={world} W={W} myId={myId} mySlot={mySlot} host={host} act={act} pName={pName} />}
      {room.phase === "scene" && <Scene room={room} world={world} act={act} host={host} />}
      {(room.phase === "battle" || room.phase === "after") && <Battle room={room} world={world} mySlot={mySlot} host={host} act={act} partnerHere={partnerHere} pName={pName} onExit={onExit} />}
    </Shell>
  );
}

// ── Lobby ────────────────────────────────────────────────────────────────────
function Lobby({ room, world, W, myId, mySlot, host, act, pName }) {
  const prog = storyPos(world);                                      // (a finished chapter rolls on to the next)
  const ch = chapterOf(prog.ch || 1), done = (prog.at || 0) >= ch.steps.length;
  const battles = ch.steps.filter(s => s.battle).map(s => s.battle);
  const beaten = battles.filter(b => prog.cleared?.[b.id]);
  const beatenAll = CHAPTERS.map(c => ({ c, list: c.steps.filter(s => s.battle && prog.cleared?.[s.battle.id]).map(s => s.battle) })).filter(g => g.list.length);
  const next = ch.steps.slice(prog.at || 0).find(s => s.battle)?.battle || null;   // the next battle in the chapter
  const me = room.players[mySlot] || { picks: [] }, other = room.players[1 - mySlot];
  const limit = pickLimit(room);
  const list = Object.values(world.creatures || {})
    .filter(c => canManage(c, myId) && !c.away && !c.nest && c.grow == null)
    .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const allPicks = room.players.flatMap(p => (p ? p.picks : []));
  const canGo = host && room.players.every(p => !p || p.picks.length);
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
      <Section>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <Portrait who="gooey" size={84} />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: "#c9a7ff", letterSpacing: "0.08em" }}>CHAPTER {ch.n}</div>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{ch.title}</div>
            <div style={{ fontSize: 13, color: C.dim }}>{ch.blurb}</div>
            <div style={{ display: "flex", gap: 4, marginTop: 8, alignItems: "center" }}>
              {battles.map(b => <span key={b.id} title={b.name} style={{ width: b.boss ? 30 : 22, height: 8, borderRadius: 4, background: prog.cleared?.[b.id] ? "#8ee69a" : "rgba(255,255,255,0.12)" }} />)}
              <span style={{ fontSize: 11, color: C.dim, marginLeft: 6 }}>{beaten.length}/{battles.length} battles</span>
            </div>
          </div>
        </div>
        {next && (
          <div data-next-battle style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
            <span style={{ color: C.dim, fontWeight: 800 }}>Next battle:</span><b>{next.name}</b>
            <ReadyBadge team={allPicks.map(id => world.creatures?.[id])} forFight={next.fight || 1} />
          </div>
        )}
        {room.note === "chapter" && room.done && <div style={{ fontSize: 13, color: C.good, fontWeight: 800 }}>Chapter {room.done} complete! {hasChapter(room.done + 1) ? `Chapter ${room.done + 1} is open.` : "That's the end of the story... for now!"}</div>}
        {room.note === "team" && <div style={{ fontSize: 13, color: "#ffcf8a", fontWeight: 800 }}>Pick a team first.</div>}
        <div style={{ fontSize: 12, color: C.dim }}>
          How battles work: every creature already has a plan (over its head). Press <b style={{ color: C.text }}>Go</b>, or turn on <b style={{ color: C.text }}>Auto</b> and watch. Tap one of your creatures to change its plan or switch its moves' Auto on and off.
          Each creature brings <b style={{ color: C.text }}>Attack + 2 moves you pick</b> (below your team), and at Fight 8 a <b style={{ color: C.text }}>super</b> that charges up and works once. Your team goes first, then the goop do what they said.
        </div>
      </Section>
      <Section title={room.players[1] ? `Your team (${PICKS_COOP} each, playing with ${pName})` : `Your team (${PICKS_SOLO})`}>
        {!list.length && <div style={{ fontSize: 13, color: C.dim }}>None of your grown-ups are free right now.</div>}
        {list.length > 0 && (
          <TeamPicker n={limit} picks={me.picks} list={list} taken={allPicks.filter(id => !me.picks.includes(id))}
            onSet={(ids) => act({ k: "setpicks", ids })} world={world} W={W} myId={myId}
            best={() => favPick(list.filter(c => !allPicks.includes(c.id) || me.picks.includes(c.id)), limit, favsOf(world, myId), (l, k) => bestFighters(l, k).map(c => c.id))}
            sub={(c) => battleLine(c)} />
        )}
        <Loadout ids={me.picks} world={world} W={W} myId={myId} />
        {room.players[1] && (
          <div style={{ fontSize: 12, color: other?.picks.length ? C.good : C.dim, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {pName} {other?.picks.length ? "is bringing:" : "is picking…"}
            {(other?.picks || []).map(id => world.creatures[id]).filter(Boolean).map(c => <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800, color: P_COLORS[1 - mySlot] }}><Pic c={c} size={26} />{c.name}</span>)}
          </div>
        )}
      </Section>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        {!done
          ? <button data-story-go disabled={!canGo} onClick={() => act({ k: "continue" })} style={bigBtn(canGo)}>{(prog.at || 0) === 0 ? `Start Chapter ${ch.n}` : `Continue Chapter ${ch.n}`}</button>
          : <span style={{ fontSize: 14, fontWeight: 800, color: C.good }}>You finished the whole story! You're Royal Duck Knights now. Replay any battle below.</span>}
        {!host && <span style={{ fontSize: 12, color: C.dim }}>{pName} starts it.</span>}
      </div>
      {beatenAll.length > 0 && (
        <Section title="Replay a battle">
          <div style={{ fontSize: 12, color: C.dim }}>Good for Fight practice. Replays keep up with your team: the goop get tougher as your team gets stronger, and pay half the coins and goods, more for tougher goop (no egg).</div>
          {beatenAll.map(({ c, list }) => (
            <div key={c.n} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 900, color: "#c9a7ff", letterSpacing: "0.06em" }}>CHAPTER {c.n} · {c.title.toUpperCase()}</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {list.map(b => { const sc = replayScale(allPicks.map(id => world.creatures?.[id]), b); return (
                  <button key={b.id} data-replay={b.id} disabled={!canGo} onClick={() => act({ k: "replay", bid: b.id })} style={btn(false, { fontSize: 12, textAlign: "left" })}>
                    {b.name}{sc > 1 && <span style={{ display: "block", fontSize: 10, fontWeight: 700, opacity: 0.8 }}>goop ×{sc} tougher · pays {Math.round(replayPay(sc) * 100)}%</span>}
                  </button>); })}
              </div>
            </div>
          ))}
        </Section>
      )}
    </div>
  );
}

// ── Talking scenes ───────────────────────────────────────────────────────────
function Scene({ room, act, host }) {
  const sc = stepOf(room)?.scene || [];
  const L = sc[Math.min(room.line, sc.length - 1)] || { who: "narrator", text: "" };
  const who = CAST[L.who] || CAST.narrator;
  useEffect(() => {
    const k = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act({ k: "next" }); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [act]);
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div data-scene onClick={() => act({ k: "next" })} style={{ maxWidth: 680, width: "100%", cursor: "pointer", display: "flex", gap: 16, alignItems: "center", padding: 18, borderRadius: 18, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)" }}>
        {L.who !== "narrator" && <Portrait who={L.who} size={120} />}
        <div style={{ flex: 1 }}>
          {who.name && <div style={{ fontWeight: 900, fontSize: 15, color: who.color }}>{who.name}</div>}
          <div style={{ fontSize: L.who === "narrator" ? 18 : 20, fontWeight: L.who === "narrator" ? 700 : 800, fontStyle: L.who === "narrator" ? "italic" : "normal", color: L.who === "narrator" ? C.dim : C.text, lineHeight: 1.35, marginTop: 4 }}>{L.text}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center" }}>
            <button data-next onClick={(e) => { e.stopPropagation(); act({ k: "next" }); }} style={btn(true)}>Next</button>
            <button onClick={(e) => { e.stopPropagation(); act({ k: "skip" }); }} style={btn(false, { fontSize: 12 })}>Skip scene</button>
            <span style={{ fontSize: 11, color: C.faint }}>{room.line + 1}/{sc.length}{host ? "" : " · either of you can tap Next"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Speaker pictures (drawn in code).
const BOSS_LOOK = { lily: { body: "#3f9a5a", hat: "lily" }, snowgoop: { body: "#e4eefa", hat: "ice" }, count: { body: "#3a1a4a", hat: "cape" }, thunder: { body: "#47577f", hat: "storm" }, king: { hat: "king" } };
function Portrait({ who, size = 100 }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf = 0;
    const draw = (ms) => {
      raf = requestAnimationFrame(draw);
      const cv = ref.current; if (!cv) return;
      const R = 2, t = ms / 1000;
      if (cv.width !== size * R) { cv.width = size * R; cv.height = size * R; }
      const ctx = cv.getContext("2d");
      ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, size, size);
      const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
      g.addColorStop(0, (CAST[who]?.color || "#888") + "55"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, TAU); ctx.fill();
      const s = size / 100;
      ctx.save(); ctx.scale(s, s);
      if (who === "dot") { ctx.save(); ctx.translate(50, 94); ctx.scale(1.9, 1.9); drawFarmer(ctx, 0, 0, "#ffb36b", 1, t, false, null); ctx.restore(); }
      else if (who === "gooey") drawGoop(ctx, { kind: "mini", x: 50, y: 70, id: 3, scale: 2.6, body: "#9b6ad8" }, t);
      else if (who === "barnaby") drawGoop(ctx, { kind: "boss", x: 50, y: 82, id: 7, scale: 0.75 }, t);
      else if (BOSS_LOOK[who]) drawGoop(ctx, { kind: "boss", x: 50, y: 84, id: 7, scale: 0.7, ...BOSS_LOOK[who] }, t);
      else if (who === "team") { drawCreature(ctx, 34, 72, "pebblet", { hue: 30, size: 1 }, { t, scale: 1.1 }); drawCreature(ctx, 68, 74, "puddlet", { hue: 200, size: 1 }, { t: t + 1, scale: 1.1 }); }
      ctx.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [who, size]);
  return <canvas ref={ref} style={{ width: size, height: size, flex: "none" }} />;
}

// ── Battle ───────────────────────────────────────────────────────────────────
// each side stands in 2 rows of 2 (the back row a little further back), so labels never overlap
const GRID = [[0, 0], [1, 0], [0, 1], [1, 1]];   // 2 rows of 2: [column, row]
const cell = (k, n, front, back) => {
  if (n <= 2) return { x: k ? back : front, y: 240 };                 // 1 or 2: one row in the middle
  if (n > 4) return { x: [front, back, (front + back) / 2][k % 3], y: 165 + Math.floor(k / 3) * 70 };
  const [c, r] = GRID[k];
  return { x: (c ? back : front) + r * 30 * Math.sign(back - front), y: r ? 290 : 172 };
};
const posOf = (b, u) => {
  if (u.side === "me") return cell(b.me.indexOf(u), b.me.length, 250, 110);
  if (u.boss) return { x: 600, y: 300 };
  const others = b.foes.filter(g => !g.boss), k = others.indexOf(u);
  if (b.foes.some(g => g.boss)) return { x: k % 2 ? 692 : 468, y: 160 + Math.floor(k / 2) * 120 };
  return cell(k, others.length, VW - 250, VW - 110);
};

// opts (Skirmishes use this screen too): heading, tip, foeWord ("goop"), canOrder(u),
// after (element shown when it's over), showGoTeam (label for waiting)
export function Battle({ room, world, mySlot, host, act, partnerHere, pName, opts = {}, onExit }) {
  const b = room.battle;
  const foeWord = opts.foeWord || "goop";
  const canvasRef = useRef(null);
  const [sel, setSel] = useState(null);           // my creature being looked at
  const [aimMove, setAimMove] = useState(null);   // a move waiting for a goop to be tapped
  const A = useRef(null);                         // animation state
  const roomRef = useRef(room); roomRef.current = room;
  const battleKey = room.bid + ":" + (b?.me.map(u => u.cid).join(",") || "") + ":" + room.seed;
  if (!A.current || A.current.key !== battleKey) {
    A.current = { key: battleKey, shown: {}, gone: {}, q: [], cur: null, t: 0, seen: null, lunge: {}, flash: {}, fx: [] };
    if (b) for (const u of [...b.me, ...b.foes]) { A.current.shown[u.id] = u.hp; if (u.down) A.current.gone[u.id] = 0.001; }
  }
  // a new round's events → queue them up to play
  const sig = b ? `${b.round}:${b.phase}:${b.events.length}:${b.result ? 1 : 0}` : null;
  if (b && A.current.seen !== sig) {
    if (A.current.seen != null) A.current.q.push(...b.events);
    A.current.seen = sig;
  }
  const busy = A.current.q.length > 0 || !!A.current.cur;
  const storyBg = !opts.heading;                  // Skirmishes fight at the barn; the Story fights where the chapter is

  useEffect(() => {
    let raf = 0, last = performance.now();
    const loop = (ms) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      const R = roomRef.current, bb = R?.battle, S = A.current, cv = canvasRef.current;
      if (!bb || !cv) return;
      // play the round's moves one at a time (each move's hits, heals and words show along with it)
      S.t += dt * (R.speed || 1);
      if (!S.cur || S.t >= ACT_SECS) {
        S.cur = S.q.length ? S.q[0] : null; S.t = 0;
        const batch = [];
        if (S.q.length) { batch.push(S.q.shift()); while (S.q.length && S.q[0].k !== "act") batch.push(S.q.shift()); }
        for (const e of batch) {
          const u = unitById(bb, e.id), p = u ? posOf(bb, u) : { x: VW / 2, y: VH / 2 };
          if (e.k === "act" && u && e.move !== "stunned") { const tg = e.target && unitById(bb, e.target); S.lunge[e.id] = { dx: tg ? Math.sign(posOf(bb, tg).x - p.x) * 26 : (u.side === "me" ? 18 : -18), t: 0 }; S.fx.push({ text: e.move in SMOVES && e.move !== "attack" ? SMOVES[e.move].name : e.move === "attack" ? "" : (INTENT_TEXT[e.move] || ""), color: u.side === "me" ? "#fff" : "#ffb0b0", x: p.x, y: p.y - 70, age: 0, life: 1.1, big: true }); }
          if (e.k === "act" && e.move === "stunned") S.fx.push({ text: "Stunned!", color: "#ffe066", x: p.x, y: p.y - 70, age: 0, life: 1 });
          if (e.k === "hit") { S.shown[e.id] = e.hp; S.flash[e.id] = 0.3; const tag = e.tags.includes("combo") ? " ZAP!" : e.tags.includes("weak") ? " weak!" : e.tags.includes("open") ? " open!" : ""; S.fx.push({ text: `-${e.n}${tag}`, color: e.tags.includes("burn") ? "#ff8a4a" : e.tags.includes("combo") || e.tags.includes("weak") ? "#ffe066" : "#ff5a6a", x: p.x + (Math.random() - 0.5) * 16, y: p.y - 40, age: 0, life: 1 }); }
          if (e.k === "heal") { S.shown[e.id] = e.hp; S.fx.push({ text: `+${e.n}`, color: "#7fdc8a", x: p.x, y: p.y - 40, age: 0, life: 1 }); }
          if (e.k === "down") S.gone[e.id] = 1;
          if (e.k === "revive") { delete S.gone[e.id]; S.shown[e.id] = e.hp; S.fx.push({ text: "Back up!", color: "#7fdc8a", x: p.x, y: p.y - 70, age: 0, life: 1.3, big: true }); }
          if (e.k === "status" && STATUS[e.s]) S.fx.push({ text: STATUS[e.s][0], color: STATUS[e.s][1], x: p.x, y: p.y - 56, age: 0, life: 1 });
          if (e.k === "combo") S.fx.push({ text: e.text, color: "#ffe066", x: p.x, y: p.y - 84, age: 0, life: 1.4, big: true });
        }
      }
      for (const id in S.lunge) S.lunge[id].t += dt;
      for (const id in S.flash) S.flash[id] -= dt;
      for (const f of S.fx) f.age += dt;
      S.fx = S.fx.filter(f => f.age < f.life);
      drawBattle(cv, bb, S, ms / 1000, { sel, mySlot, aim: !!aimMove, ch: storyBg ? R.ch : 1 });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sel, mySlot, aimMove, storyBg]);

  if (!b) return null;
  const step = opts.heading ? { name: opts.heading, tip: opts.tip } : stepOf(room)?.battle;
  const me = room.players[mySlot];
  const selU = sel && b.me.find(u => u.id === sel && !u.down);
  const mine = (u) => (opts.canOrder ? opts.canOrder(u) : canOrder(room, mySlot, u, partnerHere || !host));
  const planning = b.phase === "plan" && room.phase === "battle" && !busy;

  const tap = (e) => {
    const cv = canvasRef.current; if (!cv) return;
    const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * VW, sy = (e.clientY - r.top) / r.height * VH;
    const hit = [...alive(b.me), ...alive(b.foes)].find(u => { const p = posOf(b, u), rad = u.boss ? 70 : 34; return Math.hypot(p.x - sx, p.y - 20 - sy) < rad; });
    if (!hit) { setSel(null); setAimMove(null); return; }
    if (hit.side === "me") { setSel(hit.id === sel ? null : hit.id); setAimMove(null); return; }
    if (selU && mine(selU) && planning) {                           // tapped a goop (or the other team): aim at it
      const k = aimMove || (selU.plan && SMOVES[selU.plan.k]?.target === "foe" ? selU.plan.k : "attack");
      act({ k: "plan", u: selU.id, move: k, target: hit.id }); setAimMove(null);
    }
  };
  const choose = (k) => {
    if (!selU) return;
    if (SMOVES[k].target === "foe") { setAimMove(k); act({ k: "plan", u: selU.id, move: k, target: selU.plan?.target }); }
    else { act({ k: "plan", u: selU.id, move: k }); setAimMove(null); }
  };
  const waitingFor = room.players[1] && room.players.some((p, s) => p && !p.ready && s !== mySlot) && me?.ready;

  const hint = planning ? "Tap one of your creatures to change its plan, or just press Go." : room.auto ? "On Auto: tap a creature any time to change its next plan." : "";
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "8px 10px", display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: FIT_W, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, minWidth: 0 }}>
          <b style={{ fontSize: 15, whiteSpace: "nowrap" }}>{step?.name}</b>
          <span style={{ fontSize: 12, color: C.dim, whiteSpace: "nowrap" }}>Round {b.round}</span>
          {step?.tip && room.phase === "battle" && b.round <= 3 && <span title={step.tip} style={{ fontSize: 12, color: "#ffe9a0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{step.tip}</span>}
        </div>
        <canvas ref={canvasRef} data-story-canvas onClick={tap} style={{ width: "100%", aspectRatio: `${VW} / ${VH}`, borderRadius: 14, cursor: "pointer", touchAction: "manipulation" }} />
        {room.phase === "battle" && (
          <div data-battlebar style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ flex: 1, fontSize: 12, color: C.dim }}>{hint}</span>
            <button data-speed onClick={() => act({ k: "speed", speed: room.speed === 2 ? 1 : 2 })} title="How fast the rounds play" style={btn(room.speed === 2, { fontSize: 12, padding: "6px 10px" })}>{room.speed === 2 ? "2×" : "1×"}</button>
            <button data-auto onClick={() => act({ k: "auto", on: !room.auto })} style={btn(room.auto, { display: "inline-flex", alignItems: "center", gap: 6 })}>
              <span style={{ width: 26, height: 14, borderRadius: 7, background: room.auto ? "rgba(26,19,0,0.35)" : "rgba(255,255,255,0.15)", position: "relative", display: "inline-block" }}>
                <span style={{ position: "absolute", top: 2, left: room.auto ? 14 : 2, width: 10, height: 10, borderRadius: 5, background: room.auto ? "#1a1300" : "#fff", transition: "left 0.15s" }} />
              </span>Auto
            </button>
            <button data-go disabled={!planning || room.auto || me?.ready} onClick={() => { setSel(null); setAimMove(null); act({ k: "go" }); }} style={{ ...bigBtn(planning && !room.auto && !me?.ready), minWidth: 120, padding: "10px 20px" }}>
              {room.auto ? "Auto…" : busy ? "…" : waitingFor ? `Waiting for ${pName}` : "Go!"}
            </button>
          </div>
        )}
        {room.phase === "after" && (opts.after || <After room={room} world={world} step={step} act={act} host={host} pName={pName} onExit={onExit} />)}
        {room.phase === "battle" && selU && <MovePanel u={selU} b={b} canOrder={mine(selU)} planning={planning} aimMove={aimMove} choose={choose} act={act} foeWord={foeWord} close={() => { setSel(null); setAimMove(null); }} />}
      </div>
    </div>
  );
}

function MovePanel({ u, b, canOrder: can, planning, aimMove, choose, act, close, foeWord = "goop" }) {
  const tgt = u.plan?.target && unitById(b, u.plan.target);
  return (
    <div data-movepanel style={{ width: "100%", maxWidth: 900, padding: 10, borderRadius: 14, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <b>{u.name}</b><span style={{ fontSize: 12, color: C.dim }}>{u.hp}/{u.maxHp} health · plan: <b style={{ color: C.text }}>{SMOVES[u.plan?.k]?.name || "Attack"}{tgt ? ` → ${tgt.name}` : ""}</b>{u.manual ? " (your call)" : " (auto)"}</span>
        <span style={{ flex: 1 }} />
        {u.manual && can && planning && <button onClick={() => act({ k: "plan", u: u.id, move: null })} style={btn(false, { fontSize: 11, padding: "4px 8px" })}>Back to auto</button>}
        <button onClick={close} style={btn(false, { fontSize: 11, padding: "4px 8px" })}>Close</button>
      </div>
      {aimMove && <div style={{ fontSize: 12, color: "#ffe066", fontWeight: 800 }}>Tap {foeWord === "goop" ? "a goop" : "one of theirs"} to aim {SMOVES[aimMove].name} at it.</div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {u.moves.map(mv => {
          const M = SMOVES[mv.k], readyNow = mv.t <= 0, on = u.plan?.k === mv.k;
          return (
            <div key={mv.k} style={{ flex: "1 1 200px", padding: 8, borderRadius: 12, background: on ? "rgba(255,214,90,0.14)" : "rgba(0,0,0,0.2)", border: on ? "1px solid #ffd65a" : "1px solid transparent", display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <b style={{ fontSize: 13 }}>{M.name}</b>
                <span style={{ fontSize: 11, color: readyNow ? C.good : C.faint }}>{readyNow ? "ready" : `ready in ${mv.t}`}</span>
                <span style={{ flex: 1 }} />
                {mv.k !== "attack" && (
                  <button data-moveauto={mv.k} disabled={!can} onClick={() => act({ k: "autoMove", u: u.id, move: mv.k, on: !mv.auto })} title="Auto: it uses this move by itself when it's a good time"
                    style={btn(mv.auto, { fontSize: 10, padding: "2px 7px" })}>Auto {mv.auto ? "on" : "off"}</button>
                )}
              </div>
              <span style={{ fontSize: 11, color: C.dim }}>{foeWord === "goop" ? M.desc : M.desc.replace(/goop's/g, "enemy's").replace(/goop/g, "enemy")}</span>
              <button data-usemove={mv.k} disabled={!can || !planning || !readyNow} onClick={() => choose(mv.k)} style={btn(on, { fontSize: 12, padding: "5px 8px", alignSelf: "flex-start", opacity: can && planning && readyNow ? 1 : 0.45 })}>
                {on ? "Planned" : M.target === "foe" ? `Use (then tap ${foeWord === "goop" ? "a goop" : "a target"})` : "Use this round"}
              </button>
            </div>
          );
        })}
      </div>
      {u.sup && (() => {
        const M = SMOVES[u.sup.k], readyNow = superReady(u), on = u.plan?.k === u.sup.k;
        return (
          <div data-super style={{ padding: 8, borderRadius: 12, background: on ? "rgba(255,214,90,0.18)" : "rgba(255,214,90,0.06)", border: `1px ${readyNow ? "solid" : "dashed"} #ffd65a`, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <b style={{ fontSize: 13, color: "#ffd65a" }}>Super: {M.name}</b>
            <span style={{ fontSize: 11, color: C.dim, flex: 1, minWidth: 180 }}>{foeWord === "goop" ? M.desc : M.desc.replace(/goop's/g, "enemy's").replace(/goop/g, "enemy")}</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: u.sup.used ? C.faint : readyNow ? "#ffd65a" : "#c9a7ff" }}>{u.sup.used ? "used" : readyNow ? "ready!" : `charging ${Math.floor(u.sup.charge)}%`}</span>
            {!u.sup.used && <button data-moveauto={u.sup.k} disabled={!can} onClick={() => act({ k: "autoMove", u: u.id, move: u.sup.k, on: !u.sup.auto })} title="Auto: it uses its super by itself once it's charged" style={btn(u.sup.auto, { fontSize: 10, padding: "2px 7px" })}>Auto {u.sup.auto ? "on" : "off"}</button>}
            {!u.sup.used && <button data-usemove={u.sup.k} disabled={!can || !planning || !readyNow} onClick={() => choose(u.sup.k)} style={btn(on, { fontSize: 12, padding: "5px 8px", opacity: can && planning && readyNow ? 1 : 0.45 })}>{on ? "Planned" : M.target === "foe" ? "Use (then tap a target)" : "Use this round"}</button>}
          </div>
        );
      })()}
      {!can && <span style={{ fontSize: 11, color: C.faint }}>That one's your partner's to command.</span>}
    </div>
  );
}

function After({ room, world, step, act, host, pName, onExit }) {
  const o = room.outcome || {};
  const R = step?.reward || {};
  const share = o.first ? 1 : replayPay(o.scale);
  const nx = room.replay ? afterReplay(room, world) : null;            // replays: what "Next battle" leads to
  return (
    <div data-after style={afterBox(o.won)}>
      <div style={{ flex: 1, minWidth: 220 }}>
      <div style={{ fontSize: 17, fontWeight: 900 }}>{o.won ? "You won!" : "The goop won this time."}</div>
      <div style={{ fontSize: 12, color: C.dim }}>
        {o.won
          ? <>+{Math.round((R.coins || 0) * share)} coins{Object.entries(R.goods || {}).map(([k, n]) => `, ${Math.max(1, Math.round(n * share))} ${k}`).join("")}{o.first && R.egg ? `, and a ${R.egg} egg!` : ""} · Fight practice for the whole team.</>
          : <>Your team still got some Fight practice. Try changing a plan or two: stun the goop that's winding up, heal before it gets bad, or bring a different team.</>}
      </div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        {!host && <span style={{ fontSize: 12, color: C.dim }}>{pName} picks what's next.</span>}
        {host && room.replay && (
          <>
            <button data-replay-again onClick={() => act({ k: "again" })} style={btn(!o.won)}>{o.won ? "Replay this battle" : "Try again"}</button>
            {nx && <button data-replay-next onClick={() => act({ k: "replayNext" })} style={bigBtn(true)}>{nx.story ? `Next: carry on the Story` : `Next battle: ${nx.name}`}</button>}
            {!o.won && <button onClick={() => act({ k: "lobby" })} style={btn(false)}>Change team</button>}
          </>
        )}
        {host && !room.replay && (
          <>
            <button data-after-next onClick={() => act({ k: "next" })} style={bigBtn(true)}>{o.won ? "Continue" : "Try again"}</button>
            {!o.won && <button onClick={() => act({ k: "lobby" })} style={btn(false)}>Change team</button>}
          </>
        )}
        {onExit && <button data-after-farm onClick={onExit} style={btn(false)}>Back to the farm</button>}
      </div>
    </div>
  );
}

// the result box sits where the Go button was, text on the left, buttons on the right
export const afterBox = (won) => ({ padding: "8px 12px", borderRadius: 14, background: won ? "rgba(126,224,129,0.1)" : "rgba(255,120,120,0.1)", border: `1px solid ${won ? "rgba(126,224,129,0.4)" : "rgba(255,120,120,0.4)"}`, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" });

// ── drawing the battle ───────────────────────────────────────────────────────
// Each chapter has its own place to fight in: the barn, the swamp, the mountain,
// the woods, the sky and the castle. Painted once each, then copied.
const BG = {};
function background(ch = 1) {
  const key = THEME[ch] ? ch : 1;
  if (BG[key] || typeof document === "undefined") return BG[key] || null;
  const R = 2, cv = document.createElement("canvas"); cv.width = VW * R; cv.height = VH * R;
  const ctx = cv.getContext("2d"); ctx.scale(R, R);
  let s = 99 + key; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  THEME[key](ctx, r);
  ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.beginPath(); ctx.ellipse(VW / 2, VH - 40, 330, 50, 0, 0, TAU); ctx.fill();
  BG[key] = cv; return cv;
}
const skyGround = (ctx, top, mid, ground, deep, horizon = 0.36) => {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, top); g.addColorStop(horizon - 0.01, mid); g.addColorStop(horizon, ground); g.addColorStop(1, deep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
};
const tufts = (ctx, r, color, n = 500) => { ctx.strokeStyle = color; ctx.lineWidth = 1.2; for (let i = 0; i < n; i++) { const x = r() * VW, y = 130 + r() * (VH - 130); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4); ctx.stroke(); } };
const THEME = {
  1(ctx, r) {                                           // Farmer Dot's barn
    skyGround(ctx, "#7fc6e8", "#bfe6c9", "#78b85a", "#4f8e3e");
    ctx.fillStyle = "#b3443a"; ctx.fillRect(560, 40, 120, 80);
    ctx.fillStyle = "#8e2f29"; ctx.beginPath(); ctx.moveTo(548, 44); ctx.lineTo(620, 6); ctx.lineTo(692, 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4ead8"; ctx.fillRect(600, 74, 40, 46); ctx.strokeStyle = "#f4ead8"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(600, 74); ctx.lineTo(640, 120); ctx.moveTo(640, 74); ctx.lineTo(600, 120); ctx.stroke();
    ctx.fillStyle = "#a7774a"; for (let x = 0; x < 520; x += 26) { ctx.fillRect(x, 104, 5, 22); } ctx.fillRect(0, 110, 520, 4); ctx.fillRect(0, 119, 520, 3);
    tufts(ctx, r, "rgba(40,90,30,0.6)");
  },
  2(ctx, r) {                                           // the Soggy Swamp: murky water, reeds, Lady Lilypad's log palace
    skyGround(ctx, "#8fb59a", "#c9dcb4", "#4a7a4e", "#2f5a3e");
    ctx.fillStyle = "rgba(40,90,80,0.55)"; ctx.beginPath(); ctx.ellipse(380, 128, 400, 18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#6b4a2e"; ctx.beginPath(); ctx.roundRect(540, 70, 150, 46, 20); ctx.fill();
    ctx.fillStyle = "#4e3520"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(560 + i * 28, 92, 7, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "#3f9a4a"; ctx.beginPath(); ctx.ellipse(615, 68, 52, 10, 0, 0.3, TAU - 0.3); ctx.lineTo(615, 68); ctx.fill();
    ctx.fillStyle = "#ff9ad5"; ctx.beginPath(); ctx.arc(615, 58, 7, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) { const x = 20 + i * 58 + r() * 20; ctx.fillStyle = "#3f9a4a"; ctx.beginPath(); ctx.ellipse(x, 128 + r() * 6, 14, 4, 0, 0.3, TAU - 0.3); ctx.lineTo(x, 130); ctx.fill(); }
    ctx.strokeStyle = "#5a7a3a"; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const x = r() * VW, y = 110 + r() * 20; ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x + (r() - 0.5) * 6, y - 8); ctx.stroke(); ctx.fillStyle = "#7a5230"; ctx.fillRect(x - 2 + (r() - 0.5) * 6, y - 14, 4, 9); }
    tufts(ctx, r, "rgba(20,60,40,0.55)", 420);
  },
  3(ctx, r) {                                           // Frosty Mountain: snowy peaks and pines
    skyGround(ctx, "#9cc6ec", "#e6f2ff", "#eef5ff", "#c9dcf0");
    ctx.fillStyle = "#b9cde4"; ctx.beginPath(); ctx.moveTo(0, 122); for (const [x, y] of [[90, 40], [180, 100], [290, 20], [400, 104], [520, 34], [640, 96], [760, 50]]) ctx.lineTo(x, y); ctx.lineTo(VW, 122); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; for (const [x, y] of [[90, 40], [290, 20], [520, 34], [760, 50]]) { ctx.beginPath(); ctx.moveTo(x - 22, y + 24); ctx.lineTo(x, y); ctx.lineTo(x + 22, y + 24); ctx.lineTo(x + 8, y + 18); ctx.lineTo(x, y + 26); ctx.lineTo(x - 8, y + 18); ctx.closePath(); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const x = r() * VW, y = 112 + r() * 12, k = 0.6 + r() * 0.6; ctx.fillStyle = "#3a6a5a"; ctx.beginPath(); ctx.moveTo(x - 10 * k, y); ctx.lineTo(x, y - 30 * k); ctx.lineTo(x + 10 * k, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x - 4 * k, y - 18 * k); ctx.lineTo(x, y - 30 * k); ctx.lineTo(x + 4 * k, y - 18 * k); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(r() * VW, r() * VH, 1 + r() * 1.5, 0, TAU); ctx.fill(); }
    tufts(ctx, r, "rgba(150,180,215,0.5)", 300);
  },
  4(ctx, r) {                                           // the Whispering Woods: a big moon, dark trees, the Count's castle
    skyGround(ctx, "#1c1236", "#3d2a5c", "#2e3a2a", "#1c2418");
    ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(120, 50, 28, 0, TAU); ctx.fill();
    ctx.fillStyle = "#1a1028";
    ctx.fillRect(560, 44, 110, 78); for (const x of [550, 610, 660]) { ctx.fillRect(x, 20, 22, 100); ctx.beginPath(); ctx.moveTo(x - 4, 22); ctx.lineTo(x + 11, 0); ctx.lineTo(x + 26, 22); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "#ffe066"; for (const [x, y] of [[575, 70], [630, 60], [668, 40], [600, 92]]) ctx.fillRect(x, y, 6, 8);
    for (let i = 0; i < 14; i++) { const x = r() * VW, h = 60 + r() * 50; if (x > 530 && x < 700) continue; ctx.fillStyle = "#12091f"; ctx.fillRect(x - 4, 124 - h, 8, h); ctx.beginPath(); ctx.arc(x, 124 - h, 18 + r() * 10, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(200,255,180,0.7)"; for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(r() * VW, 130 + r() * (VH - 140), 1.4, 0, TAU); ctx.fill(); }   // fireflies
    tufts(ctx, r, "rgba(10,20,10,0.6)", 420);
  },
  5(ctx, r) {                                           // Thunder Peaks: up in the clouds, floating islands
    skyGround(ctx, "#6a8ccf", "#c9d9f5", "#f1f5ff", "#cfdcf2");
    for (const [x, y, w] of [[90, 60, 70], [330, 34, 90], [600, 70, 80]]) {
      ctx.fillStyle = "#8a6a4a"; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + 8, y + 34); ctx.lineTo(x - 8, y + 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#6fbf4a"; ctx.fillRect(x - w / 2, y - 5, w, 7);
    }
    ctx.fillStyle = "#fff"; for (let i = 0; i < 9; i++) { const x = r() * VW, y = 100 + r() * 24; for (const [dx, dy, rr] of [[0, 0, 18], [18, -6, 22], [38, 0, 16]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, TAU); ctx.fill(); } }
    ctx.strokeStyle = "#fff36a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(480, 6); ctx.lineTo(470, 30); ctx.lineTo(482, 30); ctx.lineTo(468, 60); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(r() * VW, 140 + r() * (VH - 150), 6 + r() * 10, 0, TAU); ctx.fill(); }
  },
  6(ctx, r) {                                           // the Goop King's Castle: stone floor, purple walls and banners
    skyGround(ctx, "#5a2a7a", "#9a5ab8", "#8a8496", "#5e5a68");
    ctx.fillStyle = "#4a1f66"; ctx.fillRect(0, 40, VW, 84);
    for (let x = 0; x < VW; x += 40) ctx.fillRect(x, 26, 24, 16);                                        // battlements
    ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = 1; for (let y = 52; y < 124; y += 14) for (let x = (y / 14) % 2 ? 0 : 20; x < VW; x += 40) ctx.strokeRect(x, y, 40, 14);
    for (const x of [90, 250, 510, 670]) { ctx.fillStyle = "#ffd65a"; ctx.fillRect(x - 2, 44, 4, 8); ctx.fillStyle = "#c2263a"; ctx.beginPath(); ctx.moveTo(x - 16, 52); ctx.lineTo(x + 16, 52); ctx.lineTo(x + 16, 100); ctx.lineTo(x, 90); ctx.lineTo(x - 16, 100); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.arc(x, 68, 6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "#2a0f3a"; ctx.beginPath(); ctx.moveTo(350, 124); ctx.lineTo(350, 70); ctx.arc(380, 70, 30, Math.PI, 0); ctx.lineTo(410, 124); ctx.closePath(); ctx.fill();   // the throne room door
    ctx.strokeStyle = "rgba(0,0,0,0.15)"; for (let y = 140; y < VH; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke(); }
    ctx.fillStyle = "rgba(194,38,58,0.55)"; ctx.fillRect(330, 124, 100, VH - 124);                       // a red carpet to the throne
  },
};
function chip(ctx, x, y, text, fg, bgc) {
  ctx.font = "800 11px ui-rounded, system-ui, sans-serif";
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = bgc; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y + 0.5);
}
function drawBattle(cv, b, S, t, ui) {
  // (ui.ch: which chapter's place to fight in)
  const dpr = canvasDpr(2), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(cv.width / VW, 0, 0, cv.height / VH, 0, 0);
  const B = background(ui.ch || 1); if (B) ctx.drawImage(B, 0, 0, VW, VH);
  // knocked-out units fade away (S.gone counts 1 → 0), then stay gone
  const units = [...b.foes, ...b.me].filter(u => { const g = S.gone[u.id]; if (g == null) return true; if (g <= 0) return false; S.gone[u.id] = g - 0.03; return true; });
  units.sort((a, c) => posOf(b, a).y - posOf(b, c).y);
  for (const u of units) {
    const p = posOf(b, u), L = S.lunge[u.id], lx = L && L.t < 0.35 ? Math.sin(L.t / 0.35 * Math.PI) * L.dx : 0;
    const fade = S.gone[u.id] ? S.gone[u.id] : 1;
    ctx.save(); ctx.globalAlpha = fade;
    if (u.side === "me") {
      if (ui.sel === u.id) { ctx.strokeStyle = "#ffd65a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 30, 9, 0, 0, TAU); ctx.stroke(); }
      else if (u.slot !== ui.mySlot) { ctx.strokeStyle = P_COLORS[u.slot] + "88"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 26, 8, 0, 0, TAU); ctx.stroke(); }
      if (u.st.shield > 0) { ctx.fillStyle = "rgba(159,216,255,0.25)"; ctx.beginPath(); ctx.arc(p.x + lx, p.y - 18, 34, 0, TAU); ctx.fill(); }
      drawCreature(ctx, p.x + lx, p.y, u.species, u.traits, { t, face: 1, scale: 1.35 });
      if (u.st.stun > 0) { ctx.fillStyle = "#ffe066"; for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 16, p.y - 44 + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); } }
    } else {
      if (u.st.charged) { ctx.fillStyle = `rgba(255,80,80,${0.25 + 0.15 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.arc(p.x, p.y - 16, u.boss ? 80 : 40, 0, TAU); ctx.fill(); }
      if (!u.look) {                                                  // a creature on the other team (Skirmishes)
        if (u.st.shield > 0) { ctx.fillStyle = "rgba(159,216,255,0.25)"; ctx.beginPath(); ctx.arc(p.x + lx, p.y - 18, 34, 0, TAU); ctx.fill(); }
        drawCreature(ctx, p.x + lx, p.y, u.species, u.traits, { t, face: -1, scale: 1.35 });
      } else drawGoop(ctx, { kind: u.look, x: p.x + lx, y: p.y, id: Number(u.id.slice(1)) || 1, body: u.body, hat: u.hat, scale: (u.scale || 1) * (u.boss ? 1.25 : GOOP_SIZE) }, t);
      if (u.st.stun > 0) { ctx.fillStyle = "#ffe066"; for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 16, p.y - (u.boss ? 110 : 44) + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); } }
    }
    if ((S.flash[u.id] || 0) > 0) { ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.arc(p.x + lx, p.y - 18, u.boss ? 60 : 26, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (S.gone[u.id] || (S.shown[u.id] ?? u.hp) <= 0) continue;          // knocked out: no labels
    // health bar + name
    const top = p.y - (u.boss ? 150 : 62), bw = u.boss ? 130 : 64, shown = S.shown[u.id] ?? u.hp;
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.roundRect(p.x - bw / 2, top, bw, 7, 3); ctx.fill();
    ctx.fillStyle = u.side === "me" ? "#7fdc8a" : "#ff6a7a"; ctx.beginPath(); ctx.roundRect(p.x - bw / 2, top, Math.max(0, bw * shown / u.maxHp), 7, 3); ctx.fill();
    ctx.font = "800 10px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.strokeText(`${u.name} ${Math.round(shown)}`, p.x, top - 4);   // (readable on snow and clouds too)
    ctx.fillText(`${u.name} ${Math.round(shown)}`, p.x, top - 4);
    if (u.sup && !u.sup.used) {                                         // the super's charge (gold and glowing when it's ready)
      const full = u.sup.charge >= 100;
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.roundRect(p.x - bw / 2, top + 9, bw, 4, 2); ctx.fill();
      ctx.fillStyle = full ? `rgba(255,214,90,${0.75 + 0.25 * Math.sin(t * 8)})` : "#c9a7ff"; ctx.beginPath(); ctx.roundRect(p.x - bw / 2, top + 9, bw * u.sup.charge / 100, 4, 2); ctx.fill();
    }
    // statuses
    const tags = Object.keys(STATUS).filter(k => (k === "charged" ? u.st.charged : u.st[k] > 0));
    {                                                                    // spaced by their real widths so they never run together
      ctx.font = "800 9px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "left";
      const shown = tags.slice(0, 3), ws = shown.map(k => ctx.measureText(STATUS[k][0]).width), total = ws.reduce((a, c) => a + c, 0) + 6 * Math.max(0, shown.length - 1);
      let x = p.x - total / 2;
      shown.forEach((k, i) => { ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.strokeText(STATUS[k][0], x, p.y + 22); ctx.fillStyle = STATUS[k][1]; ctx.fillText(STATUS[k][0], x, p.y + 22); x += ws[i] + 6; });
      ctx.textAlign = "center";
    }
    // plan / intent
    if (b.phase === "plan" && !S.q.length && !S.cur) {
      if (u.side === "me" && u.plan) {
        const tg = u.plan.target && unitById(b, u.plan.target);
        chip(ctx, p.x, top - 20, `${SMOVES[u.plan.k]?.name || "Attack"}${tg ? " → " + tg.name : ""}`, u.manual ? "#1a1300" : "#fff", u.manual ? "#ffd65a" : "rgba(30,25,45,0.85)");
      } else if (u.side === "foe" && u.intent) {
        const I = u.intent, tg = I.target && unitById(b, I.target);
        const label = `${INTENT_TEXT[I.k] || I.k}${tg ? " → " + tg.name : ""}${I.n ? `  ${I.n}${I.k === "charge" ? " next" : ""}` : ""}`;
        chip(ctx, p.x, top - 20, label, "#fff", I.k === "charge" || I.k === "smash" ? "rgba(200,40,40,0.92)" : "rgba(120,30,40,0.85)");
      }
    }
  }
  // floating words
  for (const f of S.fx) {
    const k = f.age / f.life;
    ctx.globalAlpha = 1 - k * k; ctx.textAlign = "center";
    ctx.font = `900 ${f.big ? 15 : 14}px ui-rounded, system-ui, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.strokeText(f.text, f.x, f.y - k * 22);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * 22);
    ctx.globalAlpha = 1;
  }
  if (ui.aim) { ctx.fillStyle = "rgba(255,230,100,0.08)"; ctx.fillRect(VW / 2, 0, VW / 2, VH); }
}