// Gatekeepers: first playable version = the BATTLE CAMP.
// Pick a faction, buy an army with gold, and fight wild camps in real-time battles:
//   1. place your army (tap a creature card, then tap the blue area),
//   2. FIGHT! Tap one of your groups, then tap a spot to send it there. "Charge!" lets everyone
//      fight on their own again. Tap a spell, then tap the battlefield to cast it.
//   3. As you lose creatures you earn reinforcements: tap a card and tap the blue area to send more in.
// Winning pays gold. Survivors come home; the fallen are gone (the Hospital comes later).
// The overworld, towns, heroes and co-op come next (see claude/GATEKEEPERS_PLAN.md).
// In this version each player has their own camp and army (saved on their account).
//
// Rules: battleSim.js. Numbers: gkData.js. Drawing: drawBattle.js.
import React, { useEffect, useRef, useState } from "react";
import { useArcadeSave } from "../../net/useArcadeSave";
import { C } from "../../ui";
import { sfx, unlockSfx } from "../walk-3d/sfx";
import { CREATURES, FACTIONS, CAMPS, SPELLS, START_GOLD, HP_MUL, MANA_MAX, ids, armyPower, danger, spellsFor } from "./gkData";
import {
  BW, BH, ZONE, newBattle, placeSquad, autoDeploy, startFight, stepBattle, command, chargeAll, retreat, castSpell,
  canSend, fieldPower, reserveLeft, removeSquad, clearField, squadAt, squadSize,
} from "./battleSim";
import { drawBattle, drawCreatureFit } from "./drawBattle";

const isTouch = () => typeof window !== "undefined" && (("ontouchstart" in window) || navigator.maxTouchPoints > 0);
const DEFAULTS = { faction: null, gold: START_GOLD, army: {}, wins: {}, battles: 0 };

export default function Gatekeepers({ onLeave }) {
  const { data: save, update, loaded } = useArcadeSave("gatekeepers", DEFAULTS);
  const [fight, setFight] = useState(null);                 // { camp } while a battle is on

  useEffect(() => {
    const unlock = () => unlockSfx();
    window.addEventListener("pointerdown", unlock); window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);

  if (!save.faction && !loaded) {
    return <div style={{ minHeight: "100svh", background: C.bg, color: C.dim, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif" }}>loading your camp…</div>;
  }
  if (!save.faction) {
    return <FactionPick onLeave={onLeave} onPick={(f) => update({ faction: f, army: { ...FACTIONS[f].start }, gold: START_GOLD })} />;
  }
  if (fight) {
    return (
      <Battle key={fight.key} camp={fight.camp} army={save.army} faction={save.faction}
        onDone={(res) => {
          if (res) {
            const won = res.winner === 0;
            update(prev => ({
              army: res.sides[0].survivors,
              gold: prev.gold + (won ? fight.camp.gold : 0),
              wins: won ? { ...prev.wins, [fight.camp.id]: (prev.wins?.[fight.camp.id] || 0) + 1 } : prev.wins,
              battles: (prev.battles || 0) + 1,
            }));
          }
          setFight(null);
        }} />
    );
  }
  return <Camp save={save} update={update} onLeave={onLeave} onFight={(camp) => setFight({ camp, key: Date.now() })} />;
}

// ── Little shared bits ───────────────────────────────────────────────────────
function Pic({ type, size = 48, f = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    drawCreatureFit(ctx, type, size, size, f);
  }, [type, size, f]);
  return <canvas ref={ref} style={{ width: size, height: size, flexShrink: 0 }} />;
}
const btn = (on = true, extra = {}) => ({
  padding: "10px 14px", borderRadius: 12, fontWeight: 800, fontSize: 14, fontFamily: "inherit", cursor: on ? "pointer" : "default",
  background: on ? C.accent : "rgba(255,255,255,0.06)", color: on ? "#1a1300" : C.dim, border: on ? "none" : `1px solid ${C.border}`, ...extra,
});
const ghostBtn = (extra = {}) => ({ padding: "8px 12px", borderRadius: 10, fontWeight: 700, fontSize: 13, fontFamily: "inherit", cursor: "pointer", background: "transparent", color: C.dim, border: `1px solid ${C.border}`, ...extra });
const panel = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 14 };
const Gold = ({ n }) => <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 900, color: "#ffd65a" }}><span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ffcc4d", boxShadow: "inset -2px -2px 0 #c8962a" }} />{n}</span>;

// ── Pick a faction (first time) ──────────────────────────────────────────────
function FactionPick({ onPick, onLeave }) {
  return (
    <div style={{ minHeight: "100svh", background: C.bg, color: C.text, fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif", padding: "56px 16px 24px", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{ fontSize: 30, fontWeight: 900 }}>Gatekeepers</div>
      <div style={{ color: C.dim, textAlign: "center", maxWidth: 560 }}>Pick your side. You can switch later from the camp (it starts your army over).</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {Object.entries(FACTIONS).map(([id, F]) => (
          <div key={id} style={{ ...panel, width: 320, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: F.color }}>{F.name}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>{ids(id).map(t => <Pic key={t} type={t} size={48} />)}</div>
            <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.45, flex: 1 }}>{F.blurb}</div>
            <button data-faction={id} onClick={() => onPick(id)} style={btn(true)}>Play as {F.name}</button>
          </div>
        ))}
      </div>
      <button onClick={onLeave} style={ghostBtn()}>← back to rooms</button>
    </div>
  );
}

// ── The camp: your army, the shop, and the fights ────────────────────────────
function Camp({ save, update, onFight, onLeave }) {
  const F = FACTIONS[save.faction], army = save.army || {}, power = armyPower(army);
  const [help, setHelp] = useState(!save.battles);
  const buy = (t, n) => {
    const D = CREATURES[t];
    n = Math.min(n, Math.floor(save.gold / D.cost));
    if (n < 1) return;
    update(prev => ({ gold: prev.gold - n * D.cost, army: { ...prev.army, [t]: (prev.army?.[t] || 0) + n } }));
    sfx.pop();
  };
  const switchFaction = () => { if (window.confirm("Switch sides? Your army and gold start over.")) update({ faction: null, army: {}, gold: START_GOLD, wins: {} }); };
  return (
    <div style={{ minHeight: "100svh", background: C.bg, color: C.text, fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif", padding: "56px 14px 24px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button onClick={onLeave} style={ghostBtn()}>← rooms</button>
          <div style={{ fontSize: 24, fontWeight: 900, flex: 1 }}>Gatekeepers <span style={{ fontSize: 14, color: F.color }}>· {F.name} battle camp</span></div>
          <Gold n={save.gold} />
        </div>
        {help && (
          <div style={{ ...panel, fontSize: 13, lineHeight: 1.55 }}>
            <b>How battles work.</b> Pick a fight below. First place your army: tap a creature card, then tap the blue area (tap a group again to take it back, or press Auto-place). Then press <b>FIGHT!</b><br />
            Everyone fights on their own. Tap one of your groups, then tap a spot to send it there and hold. <b>Charge!</b> lets them all loose again. Tap a spell, then tap the battlefield to cast it.<br />
            Each side can only have <b>200 power</b> on the field at once (less if the enemy is smaller). Lose half of that and you can <b>send reinforcements</b> from the creatures you held back.<br />
            Win to earn gold and buy more creatures. Survivors come home; the fallen are gone.
            <div><button onClick={() => setHelp(false)} style={ghostBtn({ marginTop: 8 })}>Got it</button></div>
          </div>
        )}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
          <div style={{ ...panel, flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>Your army</div>
              <div style={{ color: C.dim, fontSize: 13 }}>{power} power</div>
            </div>
            {!power && <div style={{ color: "#ffb0a0", fontSize: 13 }}>No creatures left! Buy some below.</div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {ids(save.faction).concat(Object.keys(army).filter(t => CREATURES[t]?.faction !== save.faction)).map(t => {
                const D = CREATURES[t], n = army[t] || 0, own = D.faction === save.faction;
                if (!own && !n) return null;
                return (
                  <div key={t} data-shop={t} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 6px", borderRadius: 12, background: n ? "rgba(255,255,255,0.04)" : "transparent" }}>
                    <Pic type={t} size={46} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800 }}>{D.name} <span style={{ color: C.accent }}>x{n}</span></div>
                      <div style={{ fontSize: 11, color: C.dim }}>power {D.power} · health {Math.round(D.hp * HP_MUL)} · {D.range ? "shoots" : "melee"}{D.fly ? " · flies" : ""}{D.special ? ` · ${D.special}` : ""}</div>
                    </div>
                    {own && <>
                      <span style={{ fontSize: 12, color: C.dim }}><Gold n={D.cost} /></span>
                      <button data-buy={t} onClick={() => buy(t, 1)} disabled={save.gold < D.cost} style={btn(save.gold >= D.cost, { padding: "6px 10px" })}>+1</button>
                      <button onClick={() => buy(t, 5)} disabled={save.gold < D.cost * 5} style={btn(save.gold >= D.cost * 5, { padding: "6px 10px" })}>+5</button>
                    </>}
                  </div>
                );
              })}
            </div>
            <button onClick={switchFaction} style={ghostBtn({ alignSelf: "flex-start", fontSize: 12 })}>Switch sides</button>
          </div>
          <div style={{ ...panel, flex: "1 1 320px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>Wild camps</div>
            {CAMPS.map(c => {
              const p = armyPower(c.army), dg = danger(p, power), w = save.wins?.[c.id] || 0;
              return (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: 12, background: "rgba(255,255,255,0.04)" }}>
                  <div style={{ display: "flex" }}>{Object.keys(c.army).slice(0, 3).map(t => <Pic key={t} type={t} size={34} f={-1} />)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800 }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>{p} power{p > 200 ? " (fights in waves)" : ""} · <span style={{ color: dg.color, fontWeight: 800 }}>{dg.label}</span>{w ? ` · beaten ${w}x` : ""}</div>
                  </div>
                  <Gold n={c.gold} />
                  <button data-fight={c.id} onClick={() => onFight(c)} disabled={!power} style={btn(!!power)}>Fight</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── The battle screen ────────────────────────────────────────────────────────
function Battle({ camp, army, faction, onDone }) {
  const stRef = useRef(null);
  if (!stRef.current) stRef.current = newBattle({ mine: army, theirs: camp.army, faction });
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
  const spells = spellsFor(faction);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0d0b1a", color: C.text, fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif", display: "flex", flexDirection: "column", userSelect: "none", WebkitUserSelect: "none" }}>
      {/* top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "44px 10px 6px", flexWrap: "wrap", fontSize: 13 }}>
        <div style={{ fontWeight: 900 }}>{camp.name}</div>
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
        {st.phase === "over" && <Result st={st} camp={camp} onDone={() => onDone(st.result)} />}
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

function Result({ st, camp, onDone }) {
  const r = st.result, won = r.winner === 0, me = r.sides[0];
  const lost = Object.entries(me.lost).filter(([, n]) => n > 0);
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(10,8,20,0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ ...panel, background: "#1a1630", maxWidth: 440, width: "100%", display: "flex", flexDirection: "column", gap: 10, textAlign: "center" }}>
        <div style={{ fontSize: 32, fontWeight: 900, color: won ? "#ffd65a" : "#ff8a95" }}>{won ? "Victory!" : r.retreated ? "You retreated" : "Defeat"}</div>
        <div style={{ color: C.dim }}>{won ? `${camp.name} is beaten.` : r.retreated ? "Your survivors made it home." : "Your army was wiped out."} The battle took {r.time} seconds.</div>
        {won && <div>You earned <Gold n={camp.gold} /></div>}
        {me.raised > 0 && <div style={{ color: "#9fe07a" }}>{me.raised} raised skeletons fought for you; the ones still standing joined your army.</div>}
        <div style={{ fontSize: 13 }}>{lost.length ? <>Fallen: {lost.map(([t, n]) => `${n} ${CREATURES[t].name}`).join(", ")}</> : "You didn't lose anyone!"}</div>
        <button data-done onClick={onDone} style={btn(true, { fontSize: 16 })}>Back to camp</button>
      </div>
    </div>
  );
}