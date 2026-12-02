// src/Pages/Arcade/games/creature-farm/squads/SquadBattle.jsx
//
// Squad Battle (prototype). Three screens:
//   squads  – build your squads (Auto-build, or tap a creature to swap it), pick a level
//   battle  – the field on top, your hand of squad cards below. Drag a card onto your
//             half of the field (or tap a card, then tap the field) to drop that squad in.
//   end     – how it went
// The rules are in battleSim.js; squads in squads.js.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Section, Pic } from "../minis/MiniShell";
import { ARENA, ROLES } from "../wilds/wildsSim";
import { drawFight } from "../wilds/drawWilds";
import { fightPower, isTank, isHealer } from "../expeditions/expeditionSim";
import { autoSquads, squadsOf, squadPool, squadPower, squadRoles, squadName, SQUAD_SIZE, SQUAD_SLOTS } from "./squads";
import { newBattle, tickBattle, deploy, squadCost, teamFight, LEVELS, ENERGY_MAX, DROP_X } from "./battleSim";

const fitArena = (w, h) => { const scale = Math.min(w / ARENA.W, h / ARENA.H); return { scale, ox: (w - ARENA.W * scale) / 2, oy: (h - ARENA.H * scale) / 2 }; };

export default function SquadBattle({ world, W, myId, onExit }) {
  const [phase, setPhase] = useState("squads");
  const [level, setLevel] = useState(() => { try { return localStorage.getItem("sb_level") || "normal"; } catch { return "normal"; } });
  const stRef = useRef(null);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick(n => n + 1), []);
  const sentRef = useRef(false);

  const start = () => {
    try { localStorage.setItem("sb_level", level); } catch { /* storage blocked */ }
    stRef.current = newBattle(world, myId, level);
    sentRef.current = false;
    setPhase("battle");
  };
  const send = useCallback(() => {
    const r = stRef.current?.b?.result;
    if (r && !sentRef.current) { sentRef.current = true; W.dispatch({ type: "squadbattle_end", won: r.won, secs: r.secs, cids: r.cids, level: r.level }); }
  }, [W]);
  const finish = useCallback(() => { send(); setPhase("end"); }, [send]);

  if (phase === "squads") return <SquadsScreen world={world} W={W} myId={myId} level={level} setLevel={setLevel} onStart={start} onExit={onExit} />;
  if (phase === "end") return <EndScreen st={stRef.current} onAgain={() => setPhase("squads")} onExit={onExit} />;
  return <BattleScreen stRef={stRef} rerender={rerender} onDone={finish} onExit={() => { send(); onExit(); }} />;
}

// ── Squads ───────────────────────────────────────────────────────────────────
function SquadsScreen({ world, W, myId, level, setLevel, onStart, onExit }) {
  const squads = squadsOf(world, myId).filter(s => s.cids.length);
  const pool = squadPool(world, myId);
  const [swap, setSwap] = useState(null);              // { sq, i } the spot being swapped
  const save = (list) => W.dispatch({ type: "squads_set", list });
  const build = () => save(autoSquads(world, myId));
  const canBuild = Math.floor(pool.length / SQUAD_SIZE) > 0;
  const f = teamFight(world, squads);
  const inSquad = {};
  squads.forEach((s, si) => s.cids.forEach((id, i) => { inSquad[id] = { si, i }; }));
  const pick = (cid) => {
    if (!swap) return;
    const list = squads.map(s => ({ ...s, cids: [...s.cids] }));
    const here = list[swap.sq], was = inSquad[cid];
    const old = here.cids[swap.i];
    if (was) list[was.si].cids[was.i] = old;           // swap places (or just move them over)
    if (old) here.cids[swap.i] = cid; else here.cids.push(cid);
    for (const s of list) { s.cids = s.cids.filter(Boolean); if (!s.locked) s.name = squadName(world, s.cids); }
    save(list.filter(s => s.cids.length)); setSwap(null);
  };
  const toggleLock = (si) => save(squads.map((s, i) => (i === si ? { ...s, locked: !s.locked } : s)));
  const remove = (si, i) => save(squads.map((s, k) => (k === si ? { ...s, cids: s.cids.filter((_, j) => j !== i), name: s.locked ? s.name : squadName(world, s.cids.filter((_, j) => j !== i)) } : s)).filter(s => s.cids.length));
  return (
    <Shell title="Squad Battle · your squads" onLeave={onExit}>
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: C.dim, maxWidth: 720 }}>
          <b style={{ color: C.text }}>Wreck the Goop Nest before the goop wreck your Barn.</b> Your squads are your cards. You hold 4 at a time; energy fills up as you fight. Drag a card onto your side of the field to drop that whole squad in, and they fight on their own with their picked moves. When a whole squad is knocked out, its card comes back.
        </div>
        <Section title={`Squads · ${squads.length}/${SQUAD_SLOTS}`}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button data-auto-squads disabled={!canBuild || !W.canAct} onClick={build} style={btn(!squads.length, { padding: "8px 14px" })}>{squads.length ? "Rebuild squads" : "Auto-build my squads"}</button>
            <span style={{ fontSize: 11, color: C.dim, flex: 1, minWidth: 200 }}>Makes up to {SQUAD_SLOTS} even squads of {SQUAD_SIZE} from your best fighters: each gets a tank and a healer if it can, and friends stay together. Locked squads are left alone. Tap anyone to swap them.</span>
          </div>
          {!squads.length && <div style={{ fontSize: 13, color: "#ffcf8a", fontWeight: 800 }}>{canBuild ? "No squads yet. Tap Auto-build to make some!" : `You need at least ${SQUAD_SIZE} grown-up creatures to make a squad.`}</div>}
          {squads.map((s, si) => {
            const r = squadRoles(world, s);
            return (
              <div key={s.id} data-squad={s.id} style={{ padding: 8, borderRadius: 12, background: s.locked ? "rgba(255,214,90,0.07)" : "rgba(255,255,255,0.03)", border: `1px solid ${s.locked ? "rgba(255,214,90,0.35)" : "rgba(255,255,255,0.08)"}`, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <b style={{ fontSize: 14 }}>{s.name}</b>
                  <span style={{ fontSize: 11, color: C.dim, fontWeight: 800 }}>power {squadPower(world, s)} · costs {squadCost(s)} energy</span>
                  {!r.tank && <span style={{ fontSize: 10, fontWeight: 900, padding: "1px 6px", borderRadius: 6, background: "rgba(255,180,90,0.18)", color: "#ffcf8a" }}>no tank</span>}
                  {!r.healer && <span style={{ fontSize: 10, fontWeight: 900, padding: "1px 6px", borderRadius: 6, background: "rgba(255,180,90,0.18)", color: "#ffcf8a" }}>no healer</span>}
                  <span style={{ flex: 1 }} />
                  <button data-lock={s.id} onClick={() => toggleLock(si)} style={btn(!!s.locked, { padding: "3px 9px", fontSize: 11 })}>{s.locked ? "Locked" : "Lock"}</button>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[...s.cids, ...(s.cids.length < SQUAD_SIZE ? [null] : [])].map((id, i) => {
                    const c = id && world.creatures[id], on = swap && swap.sq === si && swap.i === i;
                    return (
                      <button key={id || `add${i}`} data-member={id || "add"} onClick={() => setSwap(on ? null : { sq: si, i })}
                        style={{ ...btn(on, { padding: 6, width: 104, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 11 }), borderStyle: c ? "solid" : "dashed" }}>
                        {c ? <><Pic c={c} size={36} /><span style={{ fontWeight: 900, maxWidth: 92, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
                          <span style={{ fontSize: 10, opacity: 0.8 }}>{ROLES[c.species]?.role} · Fight {c.skills?.fight || 1}</span></> : <span style={{ padding: "18px 0" }}>+ add</span>}
                      </button>
                    );
                  })}
                </div>
                {swap?.sq === si && (
                  <SwapList world={world} pool={pool} inSquad={inSquad} squads={squads} current={s.cids[swap.i]} onPick={pick}
                    onRemove={s.cids[swap.i] ? () => { remove(si, swap.i); setSwap(null); } : null} />
                )}
              </div>
            );
          })}
        </Section>
        <Section title="How tough">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(LEVELS).map(([k, L]) => (
              <button key={k} data-level={k} onClick={() => setLevel(k)} style={btn(level === k, { padding: "8px 14px" })}>{L.name}<span style={{ display: "block", fontSize: 10, fontWeight: 700, opacity: 0.8 }}>win: {L.coins} coins</span></button>
            ))}
          </div>
          <div style={{ fontSize: 11, color: C.dim }}>The goop grow with your squads (average Fight {f.toFixed(1)}), so it's always a real fight. Everyone you drop in gets Fight practice, win or lose.</div>
        </Section>
      </div>
      <div style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid rgba(255,255,255,0.08)", justifyContent: "flex-end" }}>
        <button data-go disabled={!squads.length} onClick={onStart} style={bigBtn(squads.length > 0)}>Start the battle</button>
      </div>
    </Shell>
  );
}

function SwapList({ world, pool, inSquad, squads, current, onPick, onRemove }) {
  const [role, setRole] = useState("all");
  const ROLE_F = { all: () => true, tank: isTank, healer: isHealer, free: (c) => !inSquad[c.id] };
  const list = pool.filter(c => c.id !== current && ROLE_F[role](c)).sort((a, b) => fightPower(b) - fightPower(a)).slice(0, 40);
  return (
    <div data-swap-list style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, borderRadius: 10, background: "rgba(0,0,0,0.25)" }}>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 11, color: C.dim, fontWeight: 800 }}>Swap in:</span>
        {[["all", "Best"], ["tank", "Tanks"], ["healer", "Healers"], ["free", "Not in a squad"]].map(([k, l]) => <button key={k} onClick={() => setRole(k)} style={btn(role === k, { padding: "3px 8px", fontSize: 11 })}>{l}</button>)}
        <span style={{ flex: 1 }} />
        {onRemove && <button data-remove onClick={onRemove} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Take out</button>}
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
        {list.map(c => {
          const where = inSquad[c.id];
          return (
            <button key={c.id} data-swap={c.id} onClick={() => onPick(c.id)} style={btn(false, { padding: 5, minWidth: 92, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, fontSize: 10 })}>
              <Pic c={c} size={30} />
              <span style={{ fontWeight: 900, fontSize: 11, maxWidth: 84, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
              <span style={{ opacity: 0.8 }}>{ROLES[c.species]?.role} · F{c.skills?.fight || 1}</span>
              <span style={{ opacity: 0.6 }}>{where ? `in ${squads[where.si].name.replace("'s crew", "'s")}` : "free"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Battle ───────────────────────────────────────────────────────────────────
function BattleScreen({ stRef, rerender, onDone, onExit }) {
  const canvasRef = useRef(null);
  const [armed, setArmed] = useState(null);            // tapped card, waiting for a tap on the field
  const drag = useRef(null);                            // { sq, x, y, over } while dragging a card
  const [, setDragTick] = useState(0);
  const armedRef = useRef(null); armedRef.current = armed;
  const doneRef = useRef(false);

  useEffect(() => {
    let raf = 0, last = performance.now(), lastHud = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const st = stRef.current;
      if (!st) return;
      tickBattle(st, dt);
      draw(canvasRef.current, st, now / 1000, drag.current?.over ? drag.current : armedRef.current ? { sq: armedRef.current } : null);
      if (now - lastHud > 150) { lastHud = now; rerender(); }
      if (st.b.result && !doneRef.current) { doneRef.current = true; setTimeout(onDone, 1800); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stRef, rerender, onDone]);

  const toArena = (cx, cy) => {
    const cv = canvasRef.current; if (!cv) return null;
    const r = cv.getBoundingClientRect(), { scale, ox, oy } = fitArena(r.width, r.height);
    const x = (cx - r.left - ox) / scale, y = (cy - r.top - oy) / scale;
    return { x, y, inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom };
  };
  const tryDeploy = (sq, cx, cy) => {
    const p = toArena(cx, cy), st = stRef.current;
    if (!p?.inside || !st) return false;
    const ok = deploy(st, sq, p.x, p.y);
    if (ok) { setArmed(null); rerender(); }
    return ok;
  };
  // card drag (pointer events on the window while dragging)
  const onCardDown = (e, sq, can) => {
    if (!can) return;
    drag.current = { sq, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: false };
    const move = (ev) => {
      const d = drag.current; if (!d) return;
      d.x = ev.clientX; d.y = ev.clientY;
      if (Math.hypot(d.x - d.sx, d.y - d.sy) > 8) d.moved = true;
      const p = toArena(d.x, d.y); d.over = !!p?.inside; d.ax = p?.x; d.ay = p?.y;
      setDragTick(n => n + 1);
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      const d = drag.current; drag.current = null;
      if (!d) return;
      if (d.moved) tryDeploy(d.sq, ev.clientX, ev.clientY);
      else setArmed(a => (a === d.sq ? null : d.sq));          // a tap: arm it, then tap the field
      setDragTick(n => n + 1);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };
  const onFieldTap = (e) => { if (armed) tryDeploy(armed, e.clientX, e.clientY); };

  const st = stRef.current;
  if (!st) return null;
  const b = st.b;
  const nest = st.enemies.find(e => e.kind === "nest");
  const d = drag.current;
  return (
    <Shell title="Squad Battle" onLeave={onExit}
      right={<span style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12, fontWeight: 900 }}>
        <span style={{ color: "#c49bff" }}>Nest {nest ? Math.round(nest.hp / nest.maxHp * 100) : 0}%</span>
        <span style={{ color: "#7ee081" }}>Barn {Math.round(Math.max(0, st.base.hp) / st.base.maxHp * 100)}%</span>
        <button data-pause onClick={() => { st.paused = !st.paused; rerender(); }} style={btn(st.paused, { padding: "4px 10px", fontSize: 12 })}>{st.paused ? "Go" : "Pause"}</button>
      </span>}>
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        <canvas data-field ref={canvasRef} onPointerUp={onFieldTap} style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }} />
        {st.wait > 0 && <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 28, fontWeight: 900, color: "#ffe08a", textShadow: "0 3px 0 rgba(0,0,0,0.5)", pointerEvents: "none" }}>Get ready…</div>}
        {st.paused && <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 28, fontWeight: 900, color: "#ffe08a", pointerEvents: "none" }}>PAUSED<div style={{ fontSize: 12, color: C.dim, textAlign: "center" }}>you can still drop squads</div></div>}
        {st.log[0] && <div style={{ position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)", fontSize: 12, fontWeight: 800, color: "#fff", background: "rgba(15,10,30,0.6)", padding: "4px 10px", borderRadius: 10, pointerEvents: "none", whiteSpace: "nowrap" }}>{st.log[0]}</div>}
        {armed && <div style={{ position: "absolute", bottom: 8, left: 8, fontSize: 12, fontWeight: 900, color: "#1a1300", background: "#ffd65a", padding: "4px 10px", borderRadius: 10, pointerEvents: "none" }}>Tap your side of the field to drop {b.squads[armed].name}</div>}
        {b.result && <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 40, fontWeight: 900, color: b.result.won ? "#ffd65a" : "#ff8a8a", textShadow: "0 4px 0 rgba(0,0,0,0.5)", pointerEvents: "none" }}>{b.result.won ? "NEST WRECKED!" : "THE BARN FELL"}</div>}
      </div>
      <Hand st={st} armed={armed} dragging={d?.moved ? d.sq : null} onCardDown={onCardDown} />
      {d?.moved && (
        <div style={{ position: "fixed", left: d.x, top: d.y, transform: "translate(-50%,-110%)", pointerEvents: "none", zIndex: 99, display: "flex", gap: 2, padding: 4, borderRadius: 10, background: d.over && d.ax <= DROP_X ? "rgba(126,224,129,0.85)" : "rgba(255,120,120,0.85)" }}>
          {b.squads[d.sq].cids.map(id => <Pic key={id} c={b.cr[id]} size={28} />)}
        </div>
      )}
    </Shell>
  );
}

function Hand({ st, armed, dragging, onCardDown }) {
  const b = st.b;
  const next = b.queue[0];
  return (
    <div style={{ display: "flex", gap: 8, padding: "8px 10px", borderTop: "1px solid rgba(255,255,255,0.08)", alignItems: "stretch", background: "#13201a" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 4, minWidth: 70 }}>
        <span style={{ fontSize: 10, fontWeight: 900, color: "#c9a7ff", letterSpacing: "0.06em" }}>ENERGY</span>
        <span data-energy style={{ fontSize: 22, fontWeight: 900, color: "#e2c8ff" }}>{Math.floor(b.energy)}<span style={{ fontSize: 12, color: C.dim }}>/{ENERGY_MAX}</span></span>
        <div style={{ display: "flex", gap: 2 }}>{Array.from({ length: ENERGY_MAX }, (_, i) => <span key={i} style={{ width: 5, height: 10, borderRadius: 2, background: i < Math.floor(b.energy) ? "#b07ae8" : i < b.energy ? "rgba(176,122,232,0.45)" : "rgba(255,255,255,0.1)" }} />)}</div>
      </div>
      <div style={{ display: "flex", gap: 8, flex: 1, overflowX: "auto" }}>
        {b.hand.map(id => {
          const sq = b.squads[id], cost = squadCost(sq), can = b.energy >= cost && !b.result;
          const on = armed === id || dragging === id;
          return (
            <div key={id} data-card={id} onPointerDown={(e) => onCardDown(e, id, can)}
              style={{ flex: "1 1 0", minWidth: 120, maxWidth: 190, padding: 6, borderRadius: 12, cursor: can ? "grab" : "default", touchAction: "none",
                background: on ? "rgba(255,214,90,0.2)" : "rgba(255,255,255,0.05)", border: `2px solid ${on ? "#ffd65a" : can ? "rgba(176,122,232,0.6)" : "rgba(255,255,255,0.1)"}`, opacity: can ? 1 : 0.5, display: "flex", flexDirection: "column", gap: 3 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 20, height: 20, borderRadius: 10, background: "#7a4fc0", color: "#fff", fontWeight: 900, fontSize: 12, display: "grid", placeItems: "center", flex: "none" }}>{cost}</span>
                <span style={{ fontSize: 11, fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sq.name}</span>
              </div>
              <div style={{ display: "flex", gap: 1, justifyContent: "center" }}>{sq.cids.map(cid => <Pic key={cid} c={b.cr[cid]} size={28} />)}</div>
            </div>
          );
        })}
        {!b.hand.length && <span style={{ fontSize: 12, color: C.dim, alignSelf: "center" }}>All your squads are out fighting!</span>}
      </div>
      {next && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, minWidth: 54, opacity: 0.7 }}>
          <span style={{ fontSize: 9, fontWeight: 900, color: C.dim }}>NEXT</span>
          <div style={{ display: "flex", flexWrap: "wrap", width: 44, gap: 0, justifyContent: "center" }}>{b.squads[next].cids.slice(0, 4).map(cid => <Pic key={cid} c={b.cr[cid]} size={20} />)}</div>
        </div>
      )}
    </div>
  );
}

function draw(cv, st, t, aim) {
  if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#14261a"; ctx.fillRect(0, 0, cv.width, cv.height);
  const { scale, ox, oy } = fitArena(w, h);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
  drawFight(ctx, st, t, { selected: null, drag: null, canControl: () => true });
  // your half of the field (where squads can go): always a faint line, bright while aiming
  ctx.save();
  ctx.strokeStyle = aim ? "rgba(255,214,90,0.9)" : "rgba(255,255,255,0.25)"; ctx.lineWidth = aim ? 3 : 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 16;
  ctx.beginPath(); ctx.moveTo(DROP_X, 40); ctx.lineTo(DROP_X, ARENA.H - 10); ctx.stroke(); ctx.setLineDash([]);
  if (aim) {
    ctx.fillStyle = "rgba(255,214,90,0.08)"; ctx.fillRect(110, 40, DROP_X - 110, ARENA.H - 50);
    if (aim.ax != null) {
      const x = Math.max(110, Math.min(DROP_X, aim.ax)), y = Math.max(80, Math.min(ARENA.H - 40, aim.ay));
      ctx.strokeStyle = "#ffd65a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 40, 60, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

// ── End ──────────────────────────────────────────────────────────────────────
function EndScreen({ st, onAgain, onExit }) {
  const r = st?.b?.result, L = LEVELS[r?.level] || LEVELS.normal;
  const coins = r ? (r.secs >= 20 ? Math.round(L.coins * (r.won ? 1 : 0.25)) : 0) : 0;
  return (
    <Shell title="Squad Battle" onLeave={onExit}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 16, textAlign: "center" }}>
        <div style={{ fontSize: 34, fontWeight: 900, color: r?.won ? "#ffd65a" : C.text }}>{r ? (r.won ? "The Nest is wrecked!" : "The goop got the Barn") : "Battle over"}</div>
        {r && <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", fontSize: 14, fontWeight: 800 }}>
          <span style={{ color: "#ffd65a" }}>+{coins} coins</span><span>{L.name}</span><span>{r.waves} waves</span><span>{r.drops} squads dropped</span><span style={{ color: C.dim }}>{Math.floor(r.secs / 60)}:{String(r.secs % 60).padStart(2, "0")}</span>
        </div>}
        {r && <div style={{ fontSize: 12, color: C.dim }}>{r.cids.length} creature{r.cids.length === 1 ? "" : "s"} got Fight practice.</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button data-again onClick={onAgain} style={bigBtn(true)}>Again</button>
          <button onClick={onExit} style={btn(false, { padding: "12px 18px" })}>Back to the farm</button>
        </div>
      </div>
    </Shell>
  );
}