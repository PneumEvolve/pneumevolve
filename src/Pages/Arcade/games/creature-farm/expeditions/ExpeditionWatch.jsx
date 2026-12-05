// src/Pages/Arcade/games/creature-farm/expeditions/ExpeditionWatch.jsx
//
// Watching an expedition. The owner's fights play live here (same set-up as the
// background fights) and they can fire abilities themselves; an ability left
// ready for a few seconds fires by itself, so watching is never worse than not.
// The result is sent to the farm when the fight ends. While this screen is open
// it tells the farm every few seconds "I'm watching", so the background waits.
// Anyone else (the partner) sees the team between fights and the latest news.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { C } from "../../../ui";
import { ITEMS } from "../ranch";
import { Shell, btn, bigBtn } from "../minis/MiniShell";
import { ARENA, ABILITIES, stepTrip, cast } from "../wilds/wildsSim";
import { drawFight, drawBossBar } from "../wilds/drawWilds";
import { ZONES, buildFight, fightResult, haulTrip, fightType } from "./expeditionSim";
import { LootRow, haulerText } from "./ExpeditionsTab";
import { canvasDpr } from "../perf";

const SELF_CAST = 4;          // seconds an ability sits ready before it fires by itself

function fitArena(w, h) {
  const scale = Math.min(w / ARENA.W, h / ARENA.H);
  return { scale, ox: (w - ARENA.W * scale) / 2, oy: (h - ARENA.H * scale) / 2 };
}
function paint(cv, view, t) {
  if (!cv) return;
  const dpr = canvasDpr(2);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#14261a"; ctx.fillRect(0, 0, cv.width, cv.height);
  const { scale, ox, oy } = fitArena(w, h);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
  drawFight(ctx, view, t, { selected: null, drag: null, canControl: () => true });
  drawBossBar(ctx, (view.enemies || []).find(e => e.kind === "boss" && e.hp > 0));
}

export default function ExpeditionWatch({ world, W, myId, expId, ui, nameOf = (x) => x, onExit }) {
  const { ItemIcon, clock } = ui;
  const exp = (world.expeditions || []).find(e => e.id === expId);
  const mine = exp && exp.by === String(myId);
  const live = useRef({});
  live.current = { exp, world, W, mine };
  const fightRef = useRef(null);         // { st, n, sent, doneAt, ready: {} }
  const canvasRef = useRef(null);
  const [, setTick] = useState(0);

  // "I'm watching" every 5 seconds (owner only), and "not any more" when leaving
  useEffect(() => {
    if (!mine) return undefined;
    const ping = () => live.current.W.dispatch({ type: "exp_watch", id: expId });
    ping();
    const iv = setInterval(ping, 5000);
    return () => { clearInterval(iv); live.current.W.dispatch({ type: "exp_watch", id: expId, off: true }); };
  }, [mine, expId]);

  // the calm scene between fights: the team standing about
  const idle = useMemo(() => {
    if (!exp) return null;
    const st = buildFight(exp, world.creatures);
    st.enemies = []; st.fx = [];
    st.squad.forEach((u, i) => { u.x = 300 + i * 110; u.y = 250 + (i % 2) * 70; });
    return st;
  }, [exp?.id, exp?.fights]);   // eslint-disable-line react-hooks/exhaustive-deps

  // the loop: start the fight when it's due, step it, send the result
  useEffect(() => {
    let raf = 0, last = performance.now(), lastHud = 0;
    const loop = (ms) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      const { exp: e, world: w, W: WW, mine: m } = live.current;
      if (!e) return;
      const now = WW.now();
      let F = fightRef.current;
      if (F && ((e.fights > F.n && (!F.doneAt || ms - F.doneAt > 1200)) || (F.sent && ms - F.doneAt > 6000))) { fightRef.current = F = null; }   // the farm has it (or didn't take it): back to walking
      if (!F && m && !e.ended && now >= e.nextAt && e.watch?.by === String(myId)) {
        const st = buildFight(e, w.creatures, w);
        for (const u of st.squad) for (const a of u.abs) a.auto = false;            // yours to fire (they still fire by themselves after a bit)
        fightRef.current = F = { st, n: e.fights, sent: false, doneAt: 0, ready: {} };
      }
      if (F && !F.sent) {
        const st = F.st;
        if (!st.paused) {
          stepTrip(st, dt);
          // abilities you leave ready fire by themselves after a few seconds
          for (const u of st.squad) u.abs.forEach((a, n) => {
            const key = u.id + n;
            if (a.auto || a.t > 0 || u.ko) { F.ready[key] = 0; return; }
            F.ready[key] = (F.ready[key] || 0) + dt;
            if (F.ready[key] > SELF_CAST && cast(st, u, n)) F.ready[key] = 0;
          });
        }
        if (st.phase !== "fight") {
          F.sent = true; F.doneAt = ms;
          const r = fightResult(st);
          WW.dispatch({ type: "exp_fight", id: e.id, n: F.n, won: r.won, hp: r.hp, secs: r.secs });
        }
      }
      paint(canvasRef.current, F ? F.st : idle || { squad: [], enemies: [], fx: [] }, ms / 1000);
      if (ms - lastHud > 150) { lastHud = ms; setTick(n => (n + 1) % 1e9); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [idle, myId]);

  if (!exp) {
    return (
      <Shell title="Expedition" onLeave={onExit} bg="#14261a">
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 20, textAlign: "center" }}>
          <div style={{ fontSize: 24, fontWeight: 900 }}>The team is home!</div>
          <div style={{ color: C.dim }}>Their postcard is waiting on the farm.</div>
          <button onClick={onExit} style={bigBtn(true)}>Back to the farm</button>
        </div>
      </Shell>
    );
  }
  const now = W.now();
  const Z = ZONES[exp.zone];
  const F = fightRef.current;
  const st = F?.st;
  const fighting = st && !F.sent;
  const nextIn = Math.max(0, Math.ceil((exp.nextAt - now) / 1000));
  const wide = typeof window === "undefined" || window.innerWidth >= window.innerHeight;
  const h = exp.haul;
  const haulFrac = h && h.where !== "team" && h.leftAt ? Math.min(1, Math.max(0, (now - h.leftAt) / Math.max(1, h.at - h.leftAt))) : 0;
  const act = (a) => W.dispatch({ ...a, id: exp.id });
  const squad = fighting ? st.squad : idle?.squad || [];

  return (
    <Shell title={`${Z.name} · level ${exp.depth + 1}`} onLeave={onExit} bg="#14261a"
      right={<span style={{ fontWeight: 900, display: "inline-flex", alignItems: "center", gap: 4, color: exp.supplies < 6 ? C.bad : C.text }}><ItemIcon kind={exp.food} size={18} />{exp.supplies}</span>}>
      <div style={{ display: "flex", flex: 1, minHeight: 0, flexDirection: wide ? "row" : "column" }}>
        <div style={{ flex: wide ? "1 1 0" : "0 0 auto", display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}>
          <div style={{ position: "relative", flex: wide ? "1 1 0" : "0 0 auto", height: wide ? "auto" : "min(56vw, 34vh)", minHeight: 0 }}>
            <canvas data-arena ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
            {!fighting && (
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 10, display: "flex", justifyContent: "center", gap: 8, alignItems: "center", pointerEvents: "none" }}>
                <span style={{ background: "rgba(10,20,14,0.8)", padding: "6px 12px", borderRadius: 10, fontWeight: 800, fontSize: 13 }}>
                  {F?.sent ? (st?.event?.won ? "Won!" : "Beaten…") : nextIn > 0 ? `Walking to the next goop… ${clock(nextIn)}${fightType(exp) === "elite" ? " (something big ahead)" : ""}` : mine ? "Here they come!" : "Fighting…"}
                </span>
                {mine && nextIn > 3 && !F && <button data-fightnow onClick={() => act({ type: "exp_skip" })} style={btn(true, { pointerEvents: "auto", padding: "6px 12px" })}>Fight now</button>}
              </div>
            )}
            {fighting && <button onClick={() => { st.paused = !st.paused; }} style={btn(st.paused, { position: "absolute", top: 8, right: 8, padding: "5px 10px", fontSize: 12 })}>{st.paused ? "Paused" : "Pause"}</button>}
          </div>
          {/* the team: health and abilities (tap to fire) */}
          <div style={{ display: "flex", gap: 6, padding: 6, overflowX: "auto", borderTop: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.25)", flexShrink: 0 }}>
            {squad.map(u => (
              <div key={u.id} style={{ flex: "1 0 150px", maxWidth: 300, padding: 6, borderRadius: 10, background: "rgba(255,255,255,0.04)", opacity: u.ko ? 0.55 : 1, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 900 }}><span>{u.name}</span><span style={{ color: C.dim, fontWeight: 700 }}>{u.role}</span></div>
                <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><div style={{ height: "100%", width: `${Math.max(0, (fighting ? u.hp / u.maxHp : exp.hp[u.cid] ?? 1) * 100)}%`, background: (fighting ? u.hp / u.maxHp : exp.hp[u.cid] ?? 1) < 0.3 ? C.bad : C.good }} /></div>
                {fighting && mine && (
                  <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                    {u.abs.map((a, n) => {
                      const ab = ABILITIES[a.k], ready = a.t <= 0;
                      return (
                        <button key={n} data-ab={`${u.cid}:${n}`} title={ab.desc} disabled={!ready || u.ko} onClick={() => cast(st, u, n)}
                          style={btn(ready && !u.ko, { padding: "4px 6px", fontSize: 10, flex: "1 1 60px", position: "relative", overflow: "hidden", whiteSpace: "nowrap" })}>
                          {!ready && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(1 - a.t / ab.cd) * 100}%`, background: "rgba(255,255,255,0.12)" }} />}
                          <span style={{ position: "relative" }}>{ab.name}{ready ? "" : ` ${Math.ceil(a.t)}`}</span>
                        </button>
                      );
                    })}
                    <button title="Let it use its moves by itself" onClick={() => { const on = !u.abs.every(a => a.auto); for (const a of u.abs) a.auto = on; }} style={btn(u.abs.every(a => a.auto), { padding: "4px 6px", fontSize: 10 })}>auto</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        {/* the side panel */}
        <div style={{ flex: wide ? "0 0 min(320px, 40vw)" : "1 1 0", minHeight: 0, overflowY: "auto", padding: 10, display: "flex", flexDirection: "column", gap: 10, borderLeft: wide ? "1px solid rgba(255,255,255,0.08)" : "none", borderTop: wide ? "none" : "1px solid rgba(255,255,255,0.08)", fontSize: 13 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {mine ? <>
              <button data-mode="hold" onClick={() => act({ type: "exp_mode", mode: "hold" })} style={btn(exp.mode === "hold", { padding: "5px 10px", fontSize: 12 })}>Hold here</button>
              <button data-mode="push" onClick={() => act({ type: "exp_mode", mode: "push" })} style={btn(exp.mode === "push", { padding: "5px 10px", fontSize: 12 })}>Go deeper</button>
              {exp.depth > 0 && <button data-back onClick={() => act({ type: "exp_back" })} style={btn(false, { padding: "5px 10px", fontSize: 12 })}>Back up a level</button>}
            </> : <span style={{ color: C.dim }}>{cap(nameOf(exp.by))}'s expedition · {exp.mode === "push" ? "pushing deeper" : "holding"}</span>}
          </div>
          <div style={{ color: C.dim, fontSize: 12 }}>{exp.wins} won of {exp.fights} · deepest level {exp.maxDepth + 1}{exp.mode === "push" ? ` · deeper in ${3 - (exp.wins % 3)} more win${3 - (exp.wins % 3) === 1 ? "" : "s"}` : ""}</div>
          <div>
            <div style={{ fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}>Food <ItemIcon kind={exp.food} size={16} /> {exp.supplies} {ITEMS[exp.food].name.toLowerCase()}</div>
            {exp.supplies < 6 && <div style={{ color: C.bad, fontSize: 12 }}>Running low!{exp.hauler ? " Fill up storage so the hauler can bring more." : ""}</div>}
          </div>
          <div>
            <div style={{ fontWeight: 900 }}>Hauler</div>
            <div style={{ fontSize: 12, color: C.dim }}>{haulerText(exp, world, now)}</div>
            {h && h.where !== "team" && (
              <div style={{ position: "relative", height: 8, borderRadius: 4, background: "rgba(255,255,255,0.1)", marginTop: 4 }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: h.where === "toFarm" ? 0 : "auto", right: h.where === "toTeam" ? 0 : "auto", width: `${haulFrac * 100}%`, background: "#ffd65a", borderRadius: 4 }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.dim, marginTop: 10 }}><span>team</span><span>farm</span></div>
              </div>
            )}
            {exp.hauler && <div style={{ fontSize: 11, color: C.dim, marginTop: h && h.where !== "team" ? 14 : 2 }}>{Math.round(haulTrip(exp.depth, world.creatures[exp.hauler]?.skills?.haul))}s each way at this depth · {exp.trips} trip{exp.trips === 1 ? "" : "s"} so far</div>}
          </div>
          <div>
            <div style={{ fontWeight: 900 }}>With the team</div>
            <LootRow loot={exp.carried} ui={ui} />
            <div style={{ fontSize: 11, color: C.dim }}>{exp.hauler ? "Not home yet: half of it's lost if the team gets beaten." : "Comes home with the team (half lost if they're beaten)."}</div>
          </div>
          <div>
            <div style={{ fontWeight: 900 }}>Safe at home</div>
            <LootRow loot={exp.home} ui={ui} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {(exp.log || []).map((l, i) => <div key={i} style={{ fontSize: 12, color: i ? C.dim : C.text }}>{l}</div>)}
          </div>
          {mine && <button data-recall onClick={() => { act({ type: "exp_recall" }); }} style={btn(false, { alignSelf: "flex-start" })}>Call them home</button>}
        </div>
      </div>
    </Shell>
  );
}
const cap = (s) => (s ? String(s)[0].toUpperCase() + String(s).slice(1) : s);