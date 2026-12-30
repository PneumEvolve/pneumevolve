// Gatekeepers: the battle screen. Opens when your hero walks into a guard on the map.
//   <Battle foe={{ name, army }} army={heroArmy} faction spells prize="what you win" onDone={(result) => ...} />
// result is battleSim's st.result (who won, who survived, who fell).
import React, { useEffect, useRef, useState } from "react";
import { C } from "../../ui";
import { sfx } from "../walk-3d/sfx";
import { CREATURES, SPELLS, MANA_MAX } from "./gkData";
import {
  BW, BH, ZONE, newBattle, placeSquad, autoDeploy, startFight, stepBattle, command, chargeAll, retreat, castSpell,
  canSend, fieldPower, reserveLeft, removeSquad, clearField, squadAt, squadSize,
} from "./battleSim";
import { drawBattle } from "./drawBattle";
import { Pic, btn, ghostBtn, panel, FONT } from "./gkUi";

const isTouch = () => typeof window !== "undefined" && (("ontouchstart" in window) || navigator.maxTouchPoints > 0);

// ── The battle screen ────────────────────────────────────────────────────────
export default function Battle({ foe, army, faction, spells, prize, onDone }) {
  const stRef = useRef(null);
  if (!stRef.current) stRef.current = newBattle({ mine: army, theirs: foe.army, faction });
  const st = stRef.current;
  if (typeof window !== "undefined") window.__gkBattle = st;   // handy for poking at from the browser console
  const canvasRef = useRef(null), boxRef = useRef(null);
  const [, setTick] = useState(0);
  const [pick, setPick] = useState(null);                  // creature type being placed
  const [spell, setSpell] = useState(null);                // spell being aimed
  const [sel, setSel] = useState(null);                    // selected squad (to command)
  const [speed, setSpeed] = useState(1);
  const ui = useRef({}); ui.current = { pick, spell, sel, speed };
  const pointer = useRef(null);

  // the loop: fixed 30 steps a second for the rules, draw every frame (30 fps on tablets)
  useEffect(() => {
    let raf = 0, last = performance.now(), acc = 0, lastDraw = 0, lastKo = 0;
    const cv = canvasRef.current, ctx = cv.getContext("2d");
    const touch = isTouch(), minFrame = touch ? 1000 / 31 : 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      acc += dt * ui.current.speed;
      let steps = 0;
      while (acc >= 1 / 30 && steps < 8) { stepBattle(st, 1 / 30); acc -= 1 / 30; steps++; }
      for (const ev of st.events) {
        if (ev.type !== "sfx") { if (ev.type === "reinforce") sfx.beep(false); continue; }
        if (ev.s === "ko") { if (now - lastKo > 90) { sfx.crack(); lastKo = now; } }
        else if (ev.s === "boom") sfx.boom();
        else if (ev.s === "shoot") sfx.tick();
        else if (ev.s === "spell") sfx.pop();
        else if (ev.s === "start") sfx.beep(true);
        else if (ev.s === "win") sfx.fanfare();
        else if (ev.s === "lose") sfx.whistle();
      }
      st.events.length = 0;
      if (now - lastDraw < minFrame) return;
      lastDraw = now;
      const dpr = Math.min(touch ? 1.5 : 2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(cv.width / BW, 0, 0, cv.height / BH, 0, 0);
      const U = ui.current;
      const zone = st.phase === "deploy" || (st.phase === "fight" && !!U.pick);
      drawBattle(ctx, st, now / 1000, { sel: U.sel, spell: U.spell, pointer: pointer.current, showZone: zone });
    };
    raf = requestAnimationFrame(frame);
    const hud = setInterval(() => setTick(n => (n + 1) % 1e9), 150);
    return () => { cancelAnimationFrame(raf); clearInterval(hud); };
  }, [st]);

  // keep the battlefield 16:9 and as big as fits
  const [fit, setFit] = useState({ w: 960, h: 540 });
  useEffect(() => {
    const el = boxRef.current;
    const measure = () => { const r = el.getBoundingClientRect(); const s = Math.min(r.width / BW, r.height / BH); setFit({ w: Math.floor(BW * s), h: Math.floor(BH * s) }); };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toBattle = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * BW, y: ((e.clientY - r.top) / r.height) * BH };
  };
  const onDown = (e) => {
    if (st.phase === "over") return;
    const p = toBattle(e);
    if (spell) { if (castSpell(st, 0, spell, p.x, p.y)) setSpell(null); return; }
    const mine = squadAt(st, 0, p.x, p.y);
    if (st.phase === "deploy") {
      if (mine != null && !pick) { removeSquad(st, 0, mine); return; }
      if (pick) { if (!placeSquad(st, 0, pick, p.x, p.y)) setPick(null); else if (!(st.sides[0].reserve[pick] > 0)) setPick(null); }
      return;
    }
    if (pick) {                                             // reinforcements
      if (p.x <= ZONE[0][1] + 40 && placeSquad(st, 0, pick, p.x, p.y)) { if (!(st.sides[0].reserve[pick] > 0) || canSend(st, 0) < CREATURES[pick].power) setPick(null); }
      return;
    }
    if (mine != null) { setSel(sel === mine ? null : mine); return; }
    if (sel != null) { command(st, 0, sel, p.x, p.y); sfx.tick(); }
  };
  const onMove = (e) => { pointer.current = toBattle(e); };

  const S = st.sides[0];
  const send = canSend(st, 0), myField = fieldPower(st, 0), reserve = reserveLeft(st, 0);
  const enemyLeft = st.units.filter(u => u.side === 1).length + reserveLeft(st, 1);
  const step = Math.max(1, S.cap / 2);
  const deploying = st.phase === "deploy";
  const reinforcing = st.phase === "fight" && send > 0 && reserve > 0;
  const types = Object.keys(S.reserve).filter(t => S.reserve[t] > 0).sort((a, b) => CREATURES[a].power - CREATURES[b].power);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0d0b1a", color: C.text, fontFamily: FONT, display: "flex", flexDirection: "column", userSelect: "none", WebkitUserSelect: "none" }}>
      {/* top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "44px 10px 6px", flexWrap: "wrap", fontSize: 13 }}>
        <div style={{ fontWeight: 900 }}>{foe.name}</div>
        <Meter label="Your field" v={myField} max={S.cap} col="#4aa8ff" />
        <span style={{ color: C.dim }}>held back: {reserve}</span>
        <span style={{ flex: 1 }} />
        <span style={{ color: "#ff8a95", fontWeight: 800 }}>Enemies left: {enemyLeft}</span>
        {st.phase === "fight" && <>
          <button onClick={() => setSpeed(speed === 1 ? 2 : 1)} style={ghostBtn()}>{speed === 1 ? "Speed x2" : "Speed x1"}</button>
          <button data-charge onClick={() => { chargeAll(st, 0); setSel(null); sfx.honk(); }} style={btn(true, { background: "#ff9a4a" })}>Charge!</button>
          <button data-retreat onClick={() => retreat(st, 0)} style={ghostBtn()}>Retreat</button>
        </>}
      </div>
      {/* spells */}
      {st.phase === "fight" && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 10px 6px", flexWrap: "wrap" }}>
          <Meter label="Mana" v={Math.floor(S.mana)} max={MANA_MAX} col="#8a7aff" />
          {spells.map(id => {
            const P = SPELLS[id], ready = S.mana >= P.cost && !(S.spellCd[id] > 0);
            return <button key={id} data-spell={id} title={P.desc} onClick={() => { setSpell(spell === id ? null : id); setPick(null); setSel(null); }}
              style={btn(ready, { padding: "6px 10px", fontSize: 12, ...(spell === id ? { background: "#ffe066", color: "#140f2a" } : ready ? { background: "#8a7aff", color: "#140f2a" } : {}) })}>
              {P.name} ({P.cost}){S.spellCd[id] > 0 ? ` ${Math.ceil(S.spellCd[id])}s` : ""}</button>;
          })}
          {spell && <span style={{ fontSize: 12, color: "#ffe066" }}>Tap the battlefield to cast {SPELLS[spell].name}.</span>}
          {sel != null && !spell && <span style={{ fontSize: 12, color: "#ffe066" }}>Tap a spot to send that group there.</span>}
        </div>
      )}
      {/* the battlefield */}
      <div ref={boxRef} style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <canvas data-field ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove}
          style={{ width: fit.w, height: fit.h, touchAction: "none", borderRadius: 8, cursor: pick || spell ? "crosshair" : "pointer" }} />
        {st.phase === "over" && <Result st={st} foe={foe} prize={prize} onDone={() => onDone(st.result)} />}
      </div>
      {/* bottom tray: place your army / send reinforcements */}
      <div style={{ padding: "6px 10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
        {deploying && (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
            <span style={{ color: C.dim, flex: 1, minWidth: 200 }}>Place your army: tap a card, then tap the blue area. Tap a group to take it back. Up to {S.cap} power on the field; the rest wait as reinforcements.</span>
            <button data-auto onClick={() => { clearField(st, 0); autoDeploy(st, 0); setPick(null); }} style={ghostBtn()}>Auto-place</button>
            <button onClick={() => { clearField(st, 0); setPick(null); }} style={ghostBtn()}>Clear</button>
            <button data-fight-go onClick={() => { startFight(st); setPick(null); }} style={btn(true, { fontSize: 16, padding: "10px 22px" })}>FIGHT!</button>
          </div>
        )}
        {st.phase === "fight" && !reinforcing && (
          <div style={{ fontSize: 12, color: C.dim }}>{reserve > 0 ? `Reinforcements: lose ${Math.ceil(step - S.lostAcc)} more power to send in ${step} more.` : "Everyone's on the field."}</div>
        )}
        {st.phase === "fight" && reinforcing && (
          <div style={{ fontSize: 13, color: "#7ee0ff", fontWeight: 800 }}>Send reinforcements: up to {send} power. Tap a card, then tap the blue area.</div>
        )}
        {(deploying || reinforcing) && (
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
            {types.map(t => {
              const D = CREATURES[t], room = (deploying ? S.cap - myField : send) >= D.power || (myField === 0);
              return (
                <button key={t} data-card={t} onClick={() => { setPick(pick === t ? null : t); setSpell(null); setSel(null); }}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px 4px 4px", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", flexShrink: 0,
                    background: pick === t ? "rgba(255,224,102,0.18)" : "rgba(255,255,255,0.05)", border: `2px solid ${pick === t ? "#ffe066" : C.border}`, color: C.text, opacity: room ? 1 : 0.4 }}>
                  <Pic type={t} size={38} />
                  <div style={{ textAlign: "left", lineHeight: 1.2 }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{D.name} x{S.reserve[t]}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>{D.power} power · {Math.min(squadSize(t), S.reserve[t])} a group</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Meter({ label, v, max, col }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{ color: C.dim }}>{label}</span>
      <span style={{ width: 90, height: 9, borderRadius: 5, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${Math.min(100, (100 * v) / Math.max(1, max))}%`, background: col }} /></span>
      <span style={{ fontWeight: 800 }}>{v}/{max}</span>
    </span>
  );
}

function Result({ st, foe, prize, onDone }) {
  const r = st.result, won = r.winner === 0, me = r.sides[0];
  const lost = Object.entries(me.lost).filter(([, n]) => n > 0);
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(10,8,20,0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ ...panel, background: "#1a1630", maxWidth: 440, width: "100%", display: "flex", flexDirection: "column", gap: 10, textAlign: "center" }}>
        <div style={{ fontSize: 32, fontWeight: 900, color: won ? "#ffd65a" : "#ff8a95" }}>{won ? "Victory!" : r.retreated ? "You retreated" : "Defeat"}</div>
        <div style={{ color: C.dim }}>{won ? `You beat the ${foe.name}!` : r.retreated ? "You got away with your survivors." : "Your army was beaten. Your hero runs back to town."} The battle took {r.time} seconds.</div>
        {won && prize && <div style={{ color: "#ffd65a", fontWeight: 800 }}>{prize}</div>}
        {me.raised > 0 && <div style={{ color: "#9fe07a" }}>{me.raised} raised skeletons fought for you; the ones still standing joined your army.</div>}
        <div style={{ fontSize: 13 }}>{lost.length ? <>Fallen: {lost.map(([t, n]) => `${n} ${CREATURES[t].name}`).join(", ")}</> : "You didn't lose anyone!"}</div>
        <button data-done onClick={onDone} style={btn(true, { fontSize: 16 })}>Back to the map</button>
      </div>
    </div>
  );
}