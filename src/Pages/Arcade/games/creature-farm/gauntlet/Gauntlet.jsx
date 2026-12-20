// The Gauntlet screen. Rules in gauntletSim.js, drawing in drawGauntlet.js.
// Pick 3 of your farm creatures → they're away from the farm for the run → 3 fights → they come
// home with Fight practice, plus coins, Medals and (if you beat it) an egg.
import { favPick, favsOf } from "../favorites";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic, Section, P_COLORS } from "../minis/MiniShell";
import { useMini } from "../minis/useMini";
import TeamPicker from "../minis/TeamPicker";
import { typeCounts } from "../eggs";
import { makeRoom, roomAct, roomTick, pickLimit, canControl, PICKS_SOLO, PICKS_COOP } from "./gauntletRoom";
import { SPECIES } from "../species";
import { canManage } from "../ranch";
import { RARITY_INFO } from "../eggs";
import {
  FIGHTS, GOOP, REWARDS, MOVES, clone, reach, attackTarget, canMove, attack,
  bonusProgress, unitAt, memberFromCreature, moveOf,
  GAUNTLET_COINS, BONUS_COINS, MEDALS_FOR_WIN, MEDAL_SHOP, gauntletEgg,
} from "./gauntletSim";
import { drawBoard, tileAt } from "./drawGauntlet";

const picOf = (m) => ({ species: m.kind || m.species, traits: m.traits && m.traits.hue != null ? m.traits : { hue: SPECIES[m.kind || m.species]?.hue ?? 0, size: 1 } });
const freshAnim = () => ({ pos: {}, flash: {}, fading: {}, fx: [], seen: 0, busy: false });
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export default function Gauntlet({ net, host = true, world, W, myId, partnerId, partnerHere = false, nameOf = (x) => x, onExit, onAgain }) {
  const worldRef = useRef(world); worldRef.current = world;
  const partnerRef = useRef(partnerHere); partnerRef.current = partnerHere;
  const undoRef = useRef([]);                           // host only: states before each move this turn
  const m = useMini({
    net, host, prefix: "ga", partnerHere,
    make: () => makeRoom(),
    onAct: (st, slot, i) => {
      const ok = roomAct(st, slot, i, { world: worldRef.current, users: [String(myId), String(partnerId)], undo: undoRef.current, partnerHere: partnerRef.current });
      if (ok && i.k === "start") W.dispatch({ type: "gauntlet_go", cids: st.players[0].picks });     // the host's creatures leave the farm
      return ok;
    },
    onTick: roomTick,
    onEnd: (st) => {
      const r = st.run;
      if (!r) return;
      W.dispatch({ type: "gauntlet_end", r: Math.random(), quit: !!st.quit, fightsWon: r.fightsWon, bonuses: r.bonuses, won: r.phase === "won", team: r.team.map(x => ({ cid: x.id, hp: x.hp, down: x.down })) });
    },
  });
  const { st: room, mySlot, act } = m;
  // host: is my partner actually in the Gauntlet right now (not just online, maybe back on the farm)?
  const partnerIn = host ? m.partnerIn : partnerHere;
  partnerRef.current = partnerIn;
  const wasIn = useRef(partnerIn);
  useEffect(() => {                                     // they just left: a Ready that was waiting for them goes ahead
    if (host && wasIn.current && !partnerIn) act({ k: "checkready" });
    wasIn.current = partnerIn;
  }, [host, partnerIn, act]);
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick(n => (n + 1) % 1e9), []);
  const [sel, setSel] = useState(null);                 // selected creature id
  const [mi, setMi] = useState(0);                      // which of its attacks
  const [look, setLook] = useState(null);               // goop being looked at
  const [previewDir, setPreviewDir] = useState(null);
  const [rewardFor, setRewardFor] = useState(null);     // reward waiting for a creature pick
  const canvasRef = useRef(null), layoutRef = useRef(null);
  const anim = useRef(freshAnim());
  const viewRef = useRef({});
  const fightKey = useRef(null);
  const roomRef = useRef(room); roomRef.current = room;
  const pName = cap(nameOf(partnerId));

  const run = room?.run, st = run?.st;
  // new fight → fresh animation state
  const key = run ? `${run.seed}:${run.fight}:${run.phase}` : null;
  if (key !== fightKey.current) { fightKey.current = key; anim.current = freshAnim(); }
  if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.gauntlet = { room: roomRef, layout: layoutRef, act };

  // partner: send my own creatures off to the Gauntlet once the run starts (retry until the farm has them)
  const goTries = useRef(0), goAt = useRef(0), goneIn = useRef(null);
  useEffect(() => {
    if (host || !room || room.phase !== "run" || !room.run) return;
    if (goneIn.current === room.run.seed) return;                      // already on the farm for this run
    const mine = room.players[1]?.picks || [];
    if (!mine.length) return;
    if (mine.every(id => world.gauntlet?.cids?.includes(id))) { goneIn.current = room.run.seed; return; }
    if (goTries.current >= 6 || Date.now() - goAt.current < 1500) return;
    goTries.current++; goAt.current = Date.now();
    W.dispatch({ type: "gauntlet_go", cids: mine, coop: true });
  });
  const leave = () => { if (host && room?.phase === "run") act({ k: "quit" }); onExit(); };

  // ── animation: positions glide, hits flash, numbers float ───────────────────
  useEffect(() => {
    let raf = 0, last = performance.now();
    const loop = (ms) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      const s = roomRef.current?.run?.st;
      if (!s || !canvasRef.current) return;
      const A = anim.current;
      if (A.seen > s.events.length) A.seen = s.events.length;             // someone pressed undo
      for (; A.seen < s.events.length; A.seen++) {
        const e = s.events[A.seen];
        if (e.k === "hit") { A.flash[e.id] = 0.35; A.fx.push({ k: "num", text: `-${e.n}`, color: e.why === "bump" ? "#ffe066" : "#ff465a", x: e.x, y: e.y, age: 0, life: 1 }); }
        if (e.k === "heal") A.fx.push({ k: "num", text: `+${e.n}`, color: "#7fdc8a", x: e.x, y: e.y, age: 0, life: 1 });
        if (e.k === "down") A.fading[e.id] = 1;
        if (e.k === "ringout") { A.fading[e.id] = 1; A.fx.push({ k: e.how === "water" ? "splash" : "num", text: "bye!", color: "#9fd8ff", x: e.x, y: e.y, age: 0, life: 1 }); }
        if (e.k === "bump") A.fx.push({ k: "bonk", x: e.x, y: e.y, age: 0, life: 0.5 });
        if (e.k === "zap") A.fx.push({ k: "bonk", x: e.x, y: e.y, age: 0, life: 0.45 });
        if (e.k === "root") A.fx.push({ k: "num", text: "tangled!", color: "#7fdc8a", x: e.x, y: e.y, age: 0, life: 1 });
        if (e.k === "freeze") A.fx.push({ k: "num", text: "frozen!", color: "#bfefff", x: e.x, y: e.y, age: 0, life: 1 });
        if (e.k === "dazzle") A.fx.push({ k: "num", text: "spun round!", color: "#ffd65a", x: e.x, y: e.y, age: 0, life: 1 });
        if (e.k === "attack") {
          const u = s.units.find(v => v.id === e.id), M = MOVES[e.move];
          if (u && M && M.shape === "line") A.fx.push({ k: "gust", x0: A.pos[u.id]?.x ?? u.x, y0: A.pos[u.id]?.y ?? u.y, x: e.x, y: e.y, age: 0, life: 0.5 });
        }
        if (e.k === "spawn") A.fx.push({ k: "splash", x: e.x, y: e.y, age: 0, life: 0.6 });
      }
      for (const u of s.units) {
        const p = A.pos[u.id] || (A.pos[u.id] = { x: u.x, y: u.y });
        const k = 1 - Math.exp(-dt * 14);
        p.x += (u.x - p.x) * k; p.y += (u.y - p.y) * k;
      }
      for (const id in A.flash) A.flash[id] -= dt;
      for (const id in A.fading) A.fading[id] = Math.max(0, A.fading[id] - dt * 1.5);
      for (const f of A.fx) f.age += dt;
      A.fx = A.fx.filter(f => f.age < f.life);
      layoutRef.current = drawBoard(canvasRef.current, { ...viewRef.current, st: s, pos: A.pos, flash: A.flash, fading: A.fading, fx: A.fx, t: ms / 1000 });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => { window.addEventListener("resize", redraw); return () => window.removeEventListener("resize", redraw); }, [redraw]);

  // ── selection state for the board ───────────────────────────────────────────
  const mineToMove = (u) => !!u && canControl(room, mySlot, u.id, partnerIn || !host);
  const selU = st && sel ? st.units.find(u => u.id === sel && u.hp > 0) : null;
  const curMi = selU && (selU.moves || []).length > 1 ? Math.min(mi, selU.moves.length - 1) : 0;
  const myTurn = st && st.phase === "player";
  const reachable = selU && myTurn && mineToMove(selU) && canMove(st, selU) ? reach(st, selU) : null;
  // Attack squares. One that wouldn't hit anything is left out when you could walk there instead,
  // so tapping an empty square next to your creature always means "move there".
  const targets = selU && !selU.acted && myTurn && mineToMove(selU)
    ? [0, 1, 2, 3].map(d => attackTarget(st, selU, d, curMi)).filter(Boolean)
        .filter(g => unitAt(st, g.x, g.y) || !(reachable || []).some(p => p.x === g.x && p.y === g.y))
    : null;
  const preview = selU && previewDir != null ? (() => { const s = clone(st); attack(s, selU.id, previewDir, curMi); return s; })() : null;
  viewRef.current = { sel, reachable, targets, preview, previewDir, coop: !!room?.players?.[1] };

  const selectUnit = (id) => { setSel(id); setMi(0); setLook(null); setPreviewDir(null); };
  const onTap = (e) => {
    if (!st || !myTurn || !layoutRef.current) return;
    const r = canvasRef.current.getBoundingClientRect();
    const { x, y } = tileAt(layoutRef.current, e.clientX - r.left, e.clientY - r.top);
    if (selU && targets) {
      const tg = targets.find(g => g.x === x && g.y === y);
      if (tg) {
        if (previewDir === tg.dir) { act({ k: "attack", id: selU.id, dir: tg.dir, mi: curMi }); setPreviewDir(null); setSel(null); return; }
        setPreviewDir(tg.dir); return;
      }
    }
    setPreviewDir(null);
    if (reachable && reachable.some(p => p.x === x && p.y === y)) { act({ k: "move", id: selU.id, x, y }); return; }
    const u = unitAt(st, x, y);
    if (u && u.side === "me") { if (u.id === sel) setSel(null); else selectUnit(u.id); return; }
    if (u && u.side === "goop") { setLook(u.id); setSel(null); return; }
    setSel(null); setLook(null);
  };
  const ready = () => { if (myTurn) { setSel(null); setPreviewDir(null); act({ k: "ready" }); } };
  const undo = () => { setPreviewDir(null); act({ k: "undo" }); };

  useEffect(() => {
    const k = (e) => {
      if (!roomRef.current?.run || roomRef.current.run.phase !== "fight") return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ready(); }
      else if (e.key === "z" || e.key === "Z" || e.key === "Backspace") undo();
      else if (e.key === "Escape") { setSel(null); setPreviewDir(null); }
      else if (["1", "2", "3"].includes(e.key) && selU && Number(e.key) <= (selU.moves || []).length) { setMi(Number(e.key) - 1); setPreviewDir(null); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  if (!room) return <Shell title="The Gauntlet" onLeave={onExit} bg="#16141f"><div style={{ padding: 30, color: C.dim }}>Joining {pName} at the Gauntlet…</div></Shell>;

  // ── Lobby ───────────────────────────────────────────────────────────────────
  if (room.phase === "lobby") {
    const busy = world.gauntlet;
    const mineBusy = busy && busy.by === String(myId);
    const me = room.players[mySlot] || { picks: [] }, other = room.players[1 - mySlot];
    const limit = pickLimit(room);
    const list = Object.values(world.creatures || {})
      .filter(c => canManage(c, myId) && !c.away && !c.nest && c.grow == null && !c.hurt)
      .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1) || (a.name || "").localeCompare(b.name || ""));
    const allPicks = room.players.flatMap(p => (p ? p.picks : []));
    const team = allPicks.map(id => world.creatures[id]).filter(Boolean);
    const preview = team.map(c => memberFromCreature(c, team.map(t => t.id)));
    const medals = world.medals || 0;
    const canStart = host && !busy && room.players.every(p => !p || p.picks.length);
    return (
      <Shell title="The Gauntlet" onLeave={onExit} bg="#16141f">
        <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 14, color: C.dim, maxWidth: 700 }}>
            Puzzle fights on a small board, one turn at a time. The goop show you what they'll do next; block it, dodge it, or push them into each other. Each run is 3 fights picked from {FIGHTS.length}: an easy one, a medium one, then a hard one.
            <b style={{ color: C.text }}> {room.players[1] ? `Playing together: you each bring ${PICKS_COOP} and move your own.` : `Pick ${PICKS_SOLO} of your creatures.`}</b> Type decides the attack (hybrids get two), Fight adds health, friends side by side push further. They're away from the farm while you play.
          </div>
          {busy ? (
            <Section title={mineBusy ? "Your team is still out" : "Someone's already in the Gauntlet"}>
              <div style={{ fontSize: 13, color: C.dim }}>{mineBusy ? "Looks like a run got cut off (maybe the page reloaded). Bring them home to start a new one." : `${cap(nameOf(busy.by))} has a team in there right now. One run at a time per farm (join them from the signpost!).`}</div>
              {mineBusy && <button data-bringhome onClick={() => W.dispatch({ type: "gauntlet_end", quit: true, fightsWon: 0, bonuses: 0, won: false, team: [] })} style={btn(true, { alignSelf: "flex-start" })}>Bring them home</button>}
            </Section>
          ) : (
            <Section title="Your creatures">
              {!list.length && <div style={{ fontSize: 13, color: C.dim }}>None of your grown-ups are free right now.</div>}
              {list.length > 0 && (
                <TeamPicker n={limit} picks={me.picks} list={list} taken={allPicks.filter(id => !me.picks.includes(id))}
                  onSet={(ids) => act({ k: "setpicks", ids })} world={world} W={W} myId={myId}
                  best={() => favPick(list.filter(c => !allPicks.includes(c.id) || me.picks.includes(c.id)), limit, favsOf(world, myId), gauntletBest)}
                  sub={(c) => { const mm = memberFromCreature(c, [...allPicks, c.id]); return `Fight ${mm.fight} · ${mm.maxHp} health · ${mm.moves.map(id => MOVES[id].name).join(" + ")}`; }} />
              )}
              {room.players[1] && (
                <div style={{ fontSize: 12, color: other?.picks.length ? C.good : C.dim, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {pName} {other?.picks.length ? "is bringing:" : "is picking…"}
                  {(other?.picks || []).map(id => world.creatures[id]).filter(Boolean).map(c => <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800, color: P_COLORS[1 - mySlot] }}><Pic c={c} size={26} />{c.name}</span>)}
                </div>
              )}
              {preview.some(x => x.friends.length) && <div style={{ fontSize: 12, color: "#ff8fc4", fontWeight: 700 }}>Friends on the team: {preview.filter(x => x.friends.length).map(x => x.name).join(" & ")}. Side by side, their pushes go 1 further.</div>}
            </Section>
          )}
          <Section title="What you can win">
            <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>
              Coins for each fight won ({GAUNTLET_COINS.slice(1).join(" / ")}) + {BONUS_COINS} per bonus goal · a Medal per bonus goal, +{MEDALS_FOR_WIN} for beating all 3 fights · beat it and get an egg (uncommon; rare with a bonus goal; epic with all 3) · Fight practice for everyone who goes.
            </div>
          </Section>
          <Section title={`Medal Shop · ${medals} Medal${medals === 1 ? "" : "s"} (shared by the farm)`}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {Object.entries(MEDAL_SHOP).map(([k, it]) => (
                <button key={k} data-shop={k} disabled={medals < it.cost} onClick={() => W.dispatch({ type: "medal_buy", item: k, r: Math.random() })} style={btn(false, { width: 170, padding: 10, textAlign: "left", opacity: medals >= it.cost ? 1 : 0.45 })}>
                  <div style={{ fontWeight: 900 }}>{it.name}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.8 }}>{it.cost} Medals · {it.desc}</div>
                </button>
              ))}
            </div>
          </Section>
        </div>
        <div style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid rgba(255,255,255,0.08)", justifyContent: "flex-end", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: C.dim, flex: 1 }}>{!room.players[1] && partnerHere ? `${pName} can join from the signpost.` : ""} {world.gauntletWins ? `Beaten ${world.gauntletWins} time${world.gauntletWins === 1 ? "" : "s"}.` : "Not beaten yet."}</span>
          {host ? <button data-go disabled={!canStart} onClick={() => act({ k: "start" })} style={bigBtn(canStart)}>Enter the Gauntlet</button>
            : <span style={{ fontSize: 13, color: C.dim }}>{me.picks.length ? `Waiting for ${pName} to start…` : "Pick your creatures!"}</span>}
        </div>
      </Shell>
    );
  }

  const F = run ? FIGHTS[run.fights[run.fight]] : null;

  if (room.phase === "run" && run.phase === "reward") {
    const alive = run.team.filter(x => !x.down);
    return (
      <Shell title="The Gauntlet · pick a reward" onLeave={leave} bg="#16141f">
        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#ffd65a" }}>Fight {run.fight + 1} won!{run.st.result?.bonus ? " Bonus goal too: pick 2." : ""}</div>
          <Team team={run.team} mySlot={mySlot} />
          {run.team.some(x => !x.down && x.careHeal) && <div style={{ fontSize: 12, color: "#7fdc8a" }}>Good carers patched themselves up a little.</div>}
          <div style={{ fontWeight: 800 }}>{run.rewardsLeft} pick{run.rewardsLeft === 1 ? "" : "s"} left{room.players[1] ? " (either of you can pick)" : ""}</div>
          {rewardFor ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div style={{ fontWeight: 800 }}>{REWARDS[rewardFor].name}: which creature?</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>{alive.map(x => (
                <button key={x.id} onClick={() => { act({ k: "reward", key: rewardFor, member: x.id }); setRewardFor(null); }} style={btn(false, { padding: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 })}>
                  <Pic c={picOf(x)} size={56} />{x.name}
                </button>))}</div>
              <button onClick={() => setRewardFor(null)} style={btn(false)}>back</button>
            </div>
          ) : run.rewardsLeft > 0 ? (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              {Object.entries(REWARDS).map(([k, r]) => (
                <button key={k} data-reward={k} onClick={() => { if (r.pick) setRewardFor(k); else act({ k: "reward", key: k }); }} style={btn(false, { width: 190, padding: 14, textAlign: "left" })}>
                  <div style={{ fontWeight: 900, fontSize: 17 }}>{r.name}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8, marginTop: 4 }}>{r.desc}</div>
                </button>
              ))}
            </div>
          ) : (
            <button data-next onClick={() => { act({ k: "next" }); setSel(null); }} style={bigBtn(true)}>On to fight {run.fight + 2}: {FIGHTS[run.fights[run.fight + 1]].name}</button>
          )}
        </div>
      </Shell>
    );
  }

  if (room.phase === "end") {
    const won = run?.phase === "won";
    const coins = run ? GAUNTLET_COINS[run.fightsWon] + BONUS_COINS * run.bonuses : 0;
    const medals = run ? run.bonuses + (won ? MEDALS_FOR_WIN : 0) : 0;
    const egg = won ? gauntletEgg(run.bonuses, !!run.firstWin) : null;
    return (
      <Shell title="The Gauntlet" onLeave={onExit} bg="#16141f">
        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: won ? "#ffd65a" : C.text }}>{won ? "You beat the Gauntlet!" : room.quit ? "Left the Gauntlet" : `Out in fight ${run.fight + 1}`}</div>
          {!won && !room.quit && <div style={{ color: C.dim }}>{run.st?.result?.why}</div>}
          {run && <Team team={run.team} mySlot={mySlot} />}
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", fontWeight: 900, fontSize: 16 }}>
            {coins > 0 && <span style={{ color: "#ffd65a" }}>+{coins} coins</span>}
            {medals > 0 && <span style={{ color: "#c9a0ff" }}>+{medals} Medal{medals === 1 ? "" : "s"}</span>}
            {egg && <span style={{ color: RARITY_INFO[egg]?.color || "#fff" }}>a {RARITY_INFO[egg]?.name.toLowerCase()} egg!</span>}
          </div>
          <div style={{ fontSize: 12, color: C.dim }}>Everyone's home with some Fight practice{run?.team.some(x => x.down) ? "; the ones who went down are worn out and need a rest" : ""}.{egg ? " The egg is waiting for a Hatchery." : ""}</div>
          {onAgain && <button data-again onClick={onAgain} style={bigBtn(true)}>Run again</button>}
          <button onClick={onExit} style={btn(false, { padding: "12px 18px" })}>Back to the farm</button>
        </div>
      </Shell>
    );
  }

  // ── the fight ───────────────────────────────────────────────────────────────
  const res = st.result;
  const wide = typeof window === "undefined" || window.innerWidth >= window.innerHeight;
  const lookU = look ? st.units.find(u => u.id === look && u.hp > 0) : null;
  const busy = st.phase === "goop";
  const meReady = room.players[mySlot]?.ready, otherReady = room.players[1 - mySlot]?.ready;
  const coop = !!room.players[1];
  const together = coop && (partnerIn || !host);          // (host) waiting for my partner's Ready only if they're actually here
  return (
    <Shell title={`The Gauntlet · ${run.fight + 1}/3 ${F.name}`} onLeave={leave} bg="#16141f"
      right={<span style={{ fontWeight: 900, color: st.turn === st.turns ? "#ff9a8a" : C.text }}>Turn {Math.min(st.turn, st.turns)}/{st.turns}</span>}>
      <div style={{ display: "flex", flex: 1, minHeight: 0, flexDirection: wide ? "row" : "column" }}>
        <div style={{ position: "relative", flex: wide ? "1 1 0" : "0 0 auto", height: wide ? "auto" : "min(100vw, 58vh)", minHeight: 0, minWidth: 0 }}>
          <canvas data-board ref={canvasRef} onPointerDown={onTap} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "pointer" }} />
          {busy && <div style={{ position: "absolute", top: 8, left: 0, right: 0, textAlign: "center", fontWeight: 900, color: "#ff8a9a", pointerEvents: "none" }}>Goop turn…</div>}
          {res && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(10,8,20,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, textAlign: "center", padding: 16 }}>
              <div style={{ fontSize: 34, fontWeight: 900, color: res.won ? "#ffd65a" : "#ff8a9a" }}>{res.won ? "Fight won!" : "Fight lost"}</div>
              <div style={{ fontWeight: 700 }}>{res.why}</div>
              {res.won && <div style={{ color: res.bonus ? "#7fdc8a" : C.dim, fontWeight: 800 }}>{res.bonus ? `Bonus: ${F.bonus}` : `Bonus missed: ${F.bonus}`}</div>}
              <button data-continue onClick={() => act({ k: "continue" })} style={bigBtn(true)}>{res.won ? "Continue" : "See the run"}</button>
            </div>
          )}
        </div>
        <div style={{ flex: wide ? "0 0 min(300px, 42vw)" : "1 1 0", minHeight: 0, padding: wide ? 12 : 10, display: "flex", flexDirection: "column", gap: 10, borderLeft: wide ? "1px solid rgba(255,255,255,0.08)" : "none", borderTop: wide ? "none" : "1px solid rgba(255,255,255,0.08)", overflowY: "auto" }}>
          <div style={{ fontSize: 13 }}><b>Goal:</b> {F.goal}<br /><span style={{ color: "#7fdc8a" }}><b>Bonus:</b> {F.bonus}</span> <span style={{ color: C.dim }}>({bonusProgress(st)})</span>
            {(st.goopHp > 0 || st.goopDmg > 0) && <><br /><span style={{ color: "#ff9a9a", fontSize: 12 }}>Tough goop (they match your team): +{st.goopHp} health{st.goopDmg ? `, +${st.goopDmg} damage` : ""}</span></>}</div>
          {selU ? <UnitCard u={selU} mi={curMi} setMi={(i) => { setMi(i); setPreviewDir(null); }} previewing={previewDir != null} yours={mineToMove(selU)} owner={pName} /> : lookU ? <GoopCard u={lookU} /> : (
            <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.5 }}>
              Tap one of your creatures{coop ? " (your colour)" : ""}. <span style={{ color: "#6fd3ff" }}>Blue</span> squares: walk there. <span style={{ color: "#ff9a3c" }}>Orange</span> squares: its attack. Tap an orange square once to see what would happen, again to do it.<br />
              <span style={{ color: "#ff8a9a" }}>Red arrows</span> are what the goop will do at the end of the turn, in the numbered order. Push a goop and its attack moves with it!
            </div>
          )}
          <Team team={run.team} st={st} mySlot={mySlot} onPick={(id) => { if (!busy) selectUnit(id); }} sel={sel} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button data-undo disabled={busy} onClick={undo} style={btn(false, { opacity: busy ? 0.4 : 1 })}>Undo (Z)</button>
          </div>
          <button data-end disabled={busy || !myTurn} onClick={ready} style={bigBtn(!busy && myTurn)}>
            {!together ? "End turn" : meReady ? `Ready! Waiting for ${pName}…` : `Ready${otherReady ? ` (${pName} is ready)` : ""}`}
          </button>
          {together && <div style={{ fontSize: 11, color: C.dim }}>The goop go when you're both ready. Undo takes back the last move, whoever made it.</div>}
          {coop && host && !partnerIn && <div data-partnerout style={{ fontSize: 12, color: "#ffd65a", lineHeight: 1.4 }}>{pName} isn't in the Gauntlet right now. You can move their creatures too, and End turn won't wait for them. They can join back from the signpost.</div>}
        </div>
      </div>
    </Shell>
  );
}

// "Pick best team" for the Gauntlet: highest Fight first, but try not to double up on the same
// attack (a mix of pushes, pulls and roots solves more boards), and keep Best friends together.
function gauntletBest(list, n) {
  const by = [...list].sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1) || (typeCounts(b).length - typeCounts(a).length));
  const out = [], moves = new Set();
  for (const c of by) { if (out.length >= n) break; const mv = memberFromCreature(c).moves; if (!mv.some(m => moves.has(m))) { out.push(c); mv.forEach(m => moves.add(m)); } }
  for (const c of by) if (out.length < n && !out.includes(c)) out.push(c);
  const bf = (c) => Object.keys(c.friends || {}).find(id => c.friends[id] === 3);
  const bud = out.find(c => bf(c) && !out.some(o => o.id === bf(c)) && list.some(l => l.id === bf(c)));
  if (bud && out.length === n && n > 1) { const mate = list.find(l => l.id === bf(bud)); const weakest = out.filter(c => c !== bud).at(-1); out[out.indexOf(weakest)] = mate; }
  return out.map(c => c.id);
}

function UnitCard({ u, mi, setMi, previewing, yours = true, owner }) {
  const M = moveOf(u, mi);
  return (
    <div style={{ padding: 10, borderRadius: 12, background: "rgba(255,214,90,0.08)", border: "1px solid rgba(255,214,90,0.3)", display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", gap: 10 }}>
        <Pic c={picOf(u)} size={52} />
        <div style={{ fontSize: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 15 }}>{u.name} <span style={{ color: "#7fdc8a" }}>{u.hp}/{u.maxHp}</span></div>
          <div><b>{M.name}{mi === 0 && u.power ? " (purebred)" : ""}{u.bonusDmg ? ` (+${u.bonusDmg})` : ""}:</b> {M.desc}{mi === 0 && u.power ? ` Purebred: ${M.power}.` : ""}</div>
        </div>
      </div>
      {(u.moves || []).length > 1 && !u.acted && (
        <div style={{ display: "flex", gap: 6 }}>
          {u.moves.map((id, i) => <button key={id} data-move={i} onClick={() => setMi(i)} style={btn(i === mi, { padding: "5px 10px", fontSize: 12 })}>{i + 1}. {MOVES[id].name}</button>)}
        </div>
      )}
      <div style={{ color: C.dim, fontSize: 12 }}>{!yours ? `${owner}'s creature: they move it.` : u.acted ? "Done this turn." : previewing ? "Tap the white square again to do it." : u.moved ? "Moved. It can still attack." : "Can move, then attack."}</div>
    </div>
  );
}
function GoopCard({ u }) {
  const g = GOOP[u.kind];
  return (
    <div style={{ padding: 10, borderRadius: 12, background: "rgba(255,70,90,0.08)", border: "1px solid rgba(255,70,90,0.3)", fontSize: 12 }}>
      <div style={{ fontWeight: 900, fontSize: 15 }}>{g.name} <span style={{ color: "#ff8a9a" }}>{u.hp}/{u.maxHp}</span></div>
      <div>{g.desc}</div>
      <div style={{ color: C.dim, marginTop: 4 }}>{u.intent != null ? `Will attack ${["up", "right", "down", "left"][u.intent]} at the end of your turn.` : "Nothing to hit right now."}{u.rooted ? " Tangled: it can't move next turn." : ""}</div>
    </div>
  );
}
function Team({ team, st, onPick, sel, mySlot = 0 }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
      {team.map(m => {
        const u = st?.units.find(v => v.id === m.id);
        const hp = u ? u.hp : m.hp, down = m.down || (u && u.hp <= 0);
        return (
          <button key={m.id} disabled={!onPick || down} onClick={() => onPick?.(m.id)} style={btn(sel === m.id, { padding: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, opacity: down ? 0.35 : 1, minWidth: 74, borderBottom: `3px solid ${P_COLORS[m.slot || 0]}` })}>
            <Pic c={picOf(m)} size={40} />
            <span style={{ fontSize: 11 }}>{m.name}</span>
            <span style={{ fontSize: 11, color: down ? C.bad : "#7fdc8a" }}>{down ? "out" : `${hp}/${m.maxHp}`}{m.bonusDmg ? ` · +${m.bonusDmg}` : ""}{u?.acted ? " · done" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}