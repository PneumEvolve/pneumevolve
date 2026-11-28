// src/Pages/Arcade/games/creature-farm/expeditions/ExpeditionsTab.jsx
//
// The Expeditions tab in the Ranch panel, and the postcard that pops up on the
// farm when a team gets back. Rules live in expeditionSim.js.
// RanchPanel passes its own little UI pieces in `ui` (Card, ItemIcon, EggIcon,
// Portrait, clock) so this file doesn't import RanchPanel back.
// No emojis: every picture is drawn in code.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { C } from "../../../ui";
import { canManage, SKILL_NAMES, ITEMS, healBoostOf, stateOf } from "../ranch";
import { SPECIES } from "../species";
import { RARITY_INFO } from "../eggs";
import { MOVES as G_MOVES, MOVE_OF } from "../gauntlet/gauntletSim";
import {
  ZONES, ZONE_KEYS, DURATIONS, DUR_KEYS, RISKS, RISK_KEYS, MATS, MAT_KEYS, TEACH, BALM, EXP_MAX, TEAM_MAX,
  memberScore, preview, buddiesOn,
} from "./expeditionSim";

function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}
const pct = (x) => `${Math.round(x * 100)}%`;
const at = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// ── little canvases ───────────────────────────────────────────────────────────
function Cnv({ w, h, draw, deps, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
  }, deps);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} style={{ width: w, height: h, display: "block", flex: "0 0 auto", ...style }} />;
}

export function drawMat(ctx, kind, x, y, s) {
  const M = MATS[kind]; if (!M) return;
  ctx.save(); ctx.translate(x, y);
  if (kind === "leaf") {
    ctx.fillStyle = M.color; ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.quadraticCurveTo(s * 0.42, -s * 0.1, 0, s * 0.42); ctx.quadraticCurveTo(-s * 0.42, -s * 0.1, 0, -s * 0.42); ctx.fill();
    ctx.strokeStyle = "#3f8a32"; ctx.lineWidth = Math.max(1, s * 0.06); ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(0, s * 0.42); ctx.stroke();
  } else if (kind === "shard") {
    ctx.fillStyle = M.color; ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(s * 0.22, -s * 0.05); ctx.lineTo(s * 0.1, s * 0.42); ctx.lineTo(-s * 0.14, s * 0.42); ctx.lineTo(-s * 0.24, -s * 0.05); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.moveTo(0, -s * 0.38); ctx.lineTo(s * 0.08, -s * 0.05); ctx.lineTo(-s * 0.04, s * 0.3); ctx.closePath(); ctx.fill();
  } else if (kind === "gel") {
    ctx.fillStyle = M.color; ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.32); ctx.quadraticCurveTo(-s * 0.4, -s * 0.12, 0, -s * 0.38); ctx.quadraticCurveTo(s * 0.4, -s * 0.12, s * 0.36, s * 0.32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.1, s * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "cog") {
    ctx.fillStyle = M.color; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? s * 0.32 : s * 0.44, a = (i / 16) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6a4a26"; ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function MatIcon({ kind, size = 18 }) {
  return <Cnv w={size} h={size} deps={[kind, size]} draw={(ctx, w) => drawMat(ctx, kind, w / 2, w / 2, w)} />;
}

// A little picture of each zone (zone card + postcard).
export function drawZone(ctx, zone, w, h) {
  const Z = ZONES[zone];
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  const g = (a, b) => { sky.addColorStop(0, a); sky.addColorStop(1, b); };
  if (zone === "caves") g("#1d2a3a", "#2c3e52"); else if (zone === "marsh") g("#9d8fc9", "#c9c0e0"); else if (zone === "ruins") g("#f4c27a", "#f8e2b0"); else g("#9fd8ff", "#dff2ff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const ground = h * 0.72;
  if (zone === "woods") {
    ctx.fillStyle = "#6cc35a"; ctx.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * (w / 6), th = h * (0.42 + ((i * 37) % 10) / 50);
      ctx.fillStyle = "#7a5230"; ctx.fillRect(x - w * 0.012, ground - th * 0.35, w * 0.024, th * 0.35);
      ctx.fillStyle = i % 2 ? "#3f9a45" : "#4fb04f"; ctx.beginPath(); ctx.arc(x, ground - th * 0.5, th * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5b6ff0"; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x - th * 0.12 + k * th * 0.12, ground - th * 0.45 + (k % 2) * th * 0.08, Math.max(1.5, h * 0.025), 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (zone === "caves") {
    ctx.fillStyle = "#3c4a5c"; ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i <= 8; i++) ctx.lineTo((i / 8) * w, h * (0.12 + (i % 2) * 0.14)); ctx.lineTo(w, 0); ctx.fill();
    ctx.fillStyle = "#4a3f4a"; ctx.fillRect(0, ground, w, h - ground);
    const cols = ["#7ff0e0", "#c49bff", "#6fb4ff"];
    for (let i = 0; i < 7; i++) {
      const x = w * (0.08 + i * 0.14), s = h * (0.12 + ((i * 13) % 7) / 40);
      ctx.fillStyle = cols[i % 3]; ctx.beginPath(); ctx.moveTo(x, ground - s); ctx.lineTo(x + s * 0.3, ground); ctx.lineTo(x - s * 0.3, ground); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(127,240,224,0.12)"; ctx.beginPath(); ctx.arc(x, ground - s * 0.5, s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (zone === "marsh") {
    ctx.fillStyle = "#5f7a5a"; ctx.fillRect(0, ground, w, h - ground);
    ctx.fillStyle = "#7d6fb8"; ctx.beginPath(); ctx.ellipse(w * 0.5, ground + (h - ground) * 0.5, w * 0.38, (h - ground) * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#4a6a3a"; ctx.lineWidth = Math.max(1.5, w * 0.008);
    for (let i = 0; i < 9; i++) { const x = w * (0.05 + i * 0.11); ctx.beginPath(); ctx.moveTo(x, ground + 2); ctx.quadraticCurveTo(x + 4, ground - h * 0.15, x + (i % 2 ? 6 : -4), ground - h * 0.24); ctx.stroke(); }
    ctx.fillStyle = "#b88aff"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(w * (0.3 + i * 0.13), ground + (h - ground) * 0.45 - (i % 2) * 4, Math.max(2, h * 0.03), 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.fillStyle = "#d8b878"; ctx.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.1 + i * 0.2), ph = h * (0.25 + ((i * 29) % 9) / 30);
      ctx.fillStyle = "#c9b593"; ctx.fillRect(x - w * 0.035, ground - ph, w * 0.07, ph);
      ctx.fillStyle = "#b3a07e"; ctx.fillRect(x - w * 0.05, ground - ph - h * 0.04, w * 0.1, h * 0.04);
      ctx.strokeStyle = "rgba(90,70,40,0.35)"; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - w * 0.035, ground - ph * k / 4); ctx.lineTo(x + w * 0.035, ground - ph * k / 4); ctx.stroke(); }
    }
    drawMat(ctx, "cog", w * 0.84, ground + (h - ground) * 0.45, h * 0.16);
  }
  ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(0, ground, w, 2);
  void Z;
}
function ZonePic({ zone, w = 120, h = 64, style }) {
  return <Cnv w={w} h={h} deps={[zone, w, h]} draw={(ctx) => drawZone(ctx, zone, w, h)} style={{ borderRadius: 8, ...style }} />;
}

function LootRow({ pc, ui }) {
  const { ItemIcon, EggIcon } = ui;
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", fontWeight: 900, fontSize: 14 }}>
      {Object.entries(pc.loot || {}).map(([k, n]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><ItemIcon kind={k} size={20} />{n}<span style={{ fontWeight: 700, fontSize: 11, opacity: 0.75 }}>{ITEMS[k]?.name.toLowerCase()}</span></span>)}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#5a3fa0" }}><MatIcon kind={ZONES[pc.zone].mat} size={20} />{pc.mats}<span style={{ fontWeight: 700, fontSize: 11, opacity: 0.75 }}>{MATS[ZONES[pc.zone].mat].name.toLowerCase()}</span></span>
      {pc.coins > 0 && <span style={{ color: "#b07a00" }}>+{pc.coins} coins</span>}
      {pc.egg && <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: RARITY_INFO[pc.egg].color, textShadow: "0 1px 0 rgba(0,0,0,0.4)" }}><EggIcon rarity={pc.egg} size={24} />{RARITY_INFO[pc.egg].name} egg!</span>}
    </div>
  );
}

// ── The postcard (pops up on the farm for whoever sent the team) ─────────────
export function Postcard({ pc, world, ui, onClose }) {
  const { Portrait } = ui;
  const Z = ZONES[pc.zone];
  const team = pc.cids.map(id => world.creatures[id]).filter(Boolean);
  const wide = typeof window === "undefined" || window.innerWidth > 560;
  return (
    <div data-postcard style={{ position: "absolute", inset: 0, zIndex: 80, background: "rgba(10,8,20,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div style={{ width: "min(640px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#fbf3df", color: "#3a2a1a", borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", padding: 14, display: "flex", flexDirection: wide ? "row" : "column", gap: 14, transform: "rotate(-1deg)", fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif" }}>
        <div style={{ flex: wide ? "0 0 46%" : "0 0 auto", display: "flex", flexDirection: "column", gap: 8 }}>
          <ZonePic zone={pc.zone} w={wide ? 270 : 300} h={wide ? 170 : 140} style={{ border: "6px solid #fff", boxShadow: "0 2px 6px rgba(0,0,0,0.25)", maxWidth: "100%" }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {team.map(c => (
              <div key={c.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", fontSize: 11, fontWeight: 800 }}>
                <Portrait species={c.species} traits={c.traits} size={44} />{c.name}
                {pc.hurt?.[c.id] ? <span style={{ color: "#c0392b" }}>a bit hurt</span> : null}
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, borderLeft: wide ? "2px dashed #d8c6a0" : "none", paddingLeft: wide ? 14 : 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: Z.color, textShadow: "0 1px 0 rgba(0,0,0,0.15)" }}>Greetings from {Z.name}!</div>
            <Cnv w={44} h={52} deps={[pc.zone]} draw={(ctx) => {      // the stamp
              ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 44, 52);
              ctx.save(); ctx.beginPath(); ctx.rect(4, 4, 36, 44); ctx.clip(); drawZone(ctx, pc.zone, 44, 52); ctx.restore();
              ctx.fillStyle = "#fbf3df"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(i * 8 + 2, 0, 2.4, 0, 7); ctx.arc(i * 8 + 2, 52, 2.4, 0, 7); ctx.fill(); }
            }} />
          </div>
          <div style={{ fontSize: 15, fontStyle: "italic", lineHeight: 1.4 }}>"{pc.line}"</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#7a6040" }}>{DURATIONS[pc.dur].name} · {RISKS[pc.risk].name.toLowerCase()} trip. Everyone got {SKILL_NAMES[Z.skills[0]]} and {SKILL_NAMES[Z.skills[1]]} practice.</div>
          <div style={{ fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: "#7a6040" }}>Brought home</div>
          <LootRow pc={pc} ui={ui} />
          {Object.keys(pc.hurt || {}).length > 0 && <div style={{ fontSize: 12, color: "#a0402b", fontWeight: 700 }}>Hurt ones rest in the pen until they're better (a Groomer on duty helps, or use goop balm).</div>}
          {pc.egg && <div style={{ fontSize: 12, fontWeight: 700 }}>The egg is waiting for a Hatchery.</div>}
          <button data-postcard-ok onClick={onClose} style={{ ...btn(true), alignSelf: "flex-end", padding: "10px 22px", fontSize: 15 }}>Nice!</button>
        </div>
      </div>
    </div>
  );
}

// ── The tab ───────────────────────────────────────────────────────────────────
export default function ExpeditionsTab({ world, W, myId, now, ui, nameOf = (x) => x }) {
  const { Card, Portrait, clock } = ui;
  const [zone, setZone] = useState("woods");
  const [dur, setDur] = useState("short");
  const [risk, setRisk] = useState("safe");
  const [picks, setPicks] = useState([]);
  const [teachFor, setTeachFor] = useState(null);
  const exps = world.expeditions || [];
  const cs = Object.values(world.creatures || {});
  const mats = world.mats || {};
  const mine = cs.filter(c => canManage(c, myId) && c.grow == null);
  const free = mine.filter(c => !c.away && !c.nest && !c.hurt)
    .sort((a, b) => memberScore(zone, b) - memberScore(zone, a) || (a.name || "").localeCompare(b.name || ""));
  const team = picks.map(id => world.creatures[id]).filter(c => c && free.includes(c));
  const pv = team.length ? preview(zone, dur, risk, team) : null;
  const full = exps.length >= EXP_MAX;
  const Z = ZONES[zone];
  const hurt = cs.filter(c => c.hurt > 0);
  const boost = useMemo(() => healBoostOf(world), [world]);
  const toggle = (id) => setPicks(p => (p.includes(id) ? p.filter(x => x !== id) : p.length >= TEAM_MAX ? p : [...p, id]));
  const send = () => { if (!team.length) return; W.dispatch({ type: "exp_go", zone, dur, risk, cids: team.map(c => c.id), r: Math.random() }); setPicks([]); };
  const chip = (on, onClick, children, data) => <button data-exp={data} onClick={onClick} disabled={!W.canAct} style={btn(on, { padding: "6px 10px", fontSize: 12 })}>{children}</button>;

  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>
        Send up to {TEAM_MAX} creatures off to explore while you do other things. Each zone wants certain skills and likes certain types; buddies on the same team do better.
        Deeper trips bring more back (and better eggs) but they come home worn out, and some come home hurt. What they find is decided when they leave. {EXP_MAX} teams can be out at once.
      </div>

      {exps.length > 0 && (
        <Card title={`Out exploring · ${exps.length}/${EXP_MAX}`}>
          {exps.map(e => {
            const left = Math.max(0, (e.until - now) / 1000), total = (e.until - e.at) / 1000;
            const tm = e.cids.map(id => world.creatures[id]).filter(Boolean);
            const yours = e.by === String(myId);
            return (
              <div key={e.id} data-out={e.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <ZonePic zone={e.zone} w={72} h={44} />
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ fontSize: 13, fontWeight: 900 }}>{ZONES[e.zone].name} <span style={{ fontWeight: 700, color: C.dim, fontSize: 11 }}>{RISKS[e.risk].name} · {DURATIONS[e.dur].short}{yours ? "" : ` · ${nameOf(e.by)}'s team`}</span></div>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>{tm.map(c => <Portrait key={c.id} species={c.species} traits={c.traits} size={24} />)}<span style={{ fontSize: 11, color: C.dim, marginLeft: 4 }}>{tm.map(c => c.name).join(", ")}</span></div>
                  <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><div style={{ height: "100%", width: pct(1 - left / total), background: ZONES[e.zone].color }} /></div>
                </div>
                <div style={{ textAlign: "right", fontSize: 12, fontWeight: 800 }}>
                  {left > 0 ? <>back in {clock(left)}<div style={{ fontSize: 10, color: C.dim, fontWeight: 700 }}>about {at(e.until)}</div></> : "on the way home…"}
                  {yours && left > 0 && <button onClick={() => W.dispatch({ type: "exp_recall", id: e.id })} disabled={!W.canAct} style={btn(false, { padding: "2px 6px", fontSize: 10, marginTop: 4 })}>call home (no loot)</button>}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <Card title={full ? "Every team is out" : "Send a team"}>
        {full ? <div style={{ fontSize: 12, color: C.dim }}>{EXP_MAX} teams are already exploring. Send another when one gets back.</div> : (
          <>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {ZONE_KEYS.map(k => (
                <button key={k} data-zone={k} onClick={() => setZone(k)} style={btn(zone === k, { padding: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, fontSize: 11, width: 112 })}>
                  <ZonePic zone={k} w={100} h={46} />{ZONES[k].name}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.5 }}>
              <b style={{ color: Z.color }}>{Z.name}:</b> {Z.desc} Wants <b style={{ color: C.text }}>{SKILL_NAMES[Z.skills[0]]}</b> (and some {SKILL_NAMES[Z.skills[1]]}); likes <b style={{ color: C.text }}>{Z.types.map(t => SPECIES[t]?.name).join(" and ")}</b>. Finds <span style={{ display: "inline-flex", alignItems: "center", gap: 3, verticalAlign: "middle" }}><MatIcon kind={Z.mat} size={14} />{MATS[Z.mat].name}</span>{Z.coins ? " and old coins" : ""}.
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 800, width: 52 }}>How long</span>
              {DUR_KEYS.map(k => chip(dur === k, () => setDur(k), DURATIONS[k].short, "dur-" + k))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 800, width: 52 }}>How deep</span>
              {RISK_KEYS.map(k => chip(risk === k, () => setRisk(k), RISKS[k].name, "risk-" + k))}
              <span style={{ fontSize: 11, color: C.dim, flex: "1 1 160px" }}>{RISKS[risk].desc}</span>
            </div>
            <div style={{ fontSize: 12, fontWeight: 800 }}>Team · {team.length}/{TEAM_MAX} <span style={{ fontWeight: 600, color: C.dim }}>(best for {Z.name} first)</span></div>
            {!free.length && <div style={{ fontSize: 12, color: C.dim }}>None of your grown-ups are free right now.</div>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {free.map(c => {
                const on = picks.includes(c.id), likes = Z.types.includes(c.species);
                const sc = memberScore(zone, c);
                return (
                  <button key={c.id} data-epick={c.id} onClick={() => toggle(c.id)} disabled={!W.canAct} style={btn(on, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5, opacity: !on && picks.length >= TEAM_MAX ? 0.45 : 1 })}>
                    <Portrait species={c.species} traits={c.traits} size={24} />
                    <span style={{ textAlign: "left" }}>
                      <span style={{ display: "block", fontWeight: 900 }}>{c.name}{c.traits?.rare ? " (gold)" : ""}</span>
                      <span style={{ display: "block", fontWeight: 700, opacity: 0.8 }}>{SKILL_NAMES[Z.skills[0]]} {c.skills?.[Z.skills[0]] || 1} · {SKILL_NAMES[Z.skills[1]]} {c.skills?.[Z.skills[1]] || 1}{likes ? " · likes it here" : ""} · {sc.toFixed(1)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {pv && (
              <div data-preview style={{ fontSize: 12, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <b>Team strength</b>
                  <span style={{ display: "inline-flex", gap: 2 }}>{[1, 2, 3, 4, 5].map(i => <Cnv key={i} w={14} h={14} deps={[i <= pv.stars]} draw={(ctx) => { ctx.fillStyle = i <= pv.stars ? "#ffd65a" : "rgba(255,255,255,0.18)"; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.8 : 6.5, a = -Math.PI / 2 + (k / 10) * Math.PI * 2; ctx.lineTo(7 + Math.cos(a) * r, 7 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }} />)}</span>
                  {buddiesOn(team).length >= 2 && <span style={{ color: "#ff8fc4", fontWeight: 800 }}>buddies +15%</span>}
                  {team.length < TEAM_MAX && <span style={{ color: C.dim }}>(a full team of {TEAM_MAX} finds more)</span>}
                </div>
                <div>About <b>{pv.finds[0]}–{pv.finds[1]}</b> finds and <b>{pv.mats[0]}–{pv.mats[1]}</b> {MATS[Z.mat].name.toLowerCase()}{Z.coins ? ", plus old coins" : ""} · egg chance <b>{pct(pv.egg)}</b></div>
                {pv.hurt.some(h => h.chance > 0) && <div style={{ color: "#ff9a8a" }}>Chance of getting hurt: {pv.hurt.map(h => `${world.creatures[h.id].name} ${pct(h.chance)}`).join(", ")}</div>}
                <div style={{ color: C.dim }}>Back in {clock(pv.secs)}, about {at(now + pv.secs * 1000)}. Each comes back with {SKILL_NAMES[Z.skills[0]]} and {SKILL_NAMES[Z.skills[1]]} practice{risk === "deep" ? " and worn out" : ""}.</div>
              </div>
            )}
            <button data-send disabled={!W.canAct || !team.length} onClick={send} style={btn(!!team.length, { alignSelf: "flex-start", padding: "10px 18px", fontSize: 14 })}>{team.length ? `Send them to ${Z.name}` : "Pick a team"}</button>
          </>
        )}
      </Card>

      <Card title="Materials">
        <div style={{ fontSize: 12, color: C.dim }}>Found on expeditions, one kind per zone. They can't be sold: use them to teach Gauntlet moves{(mats.gel || 0) >= BALM.n || hurt.length ? ", or Goop gel as balm for hurt creatures" : ""}.</div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {MAT_KEYS.map(k => <span key={k} data-mat={k} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 900 }}><MatIcon kind={k} size={22} />{mats[k] || 0}<span style={{ fontWeight: 700, fontSize: 11, color: C.dim }}>{MATS[k].name} ({ZONES[MATS[k].zone].name})</span></span>)}
        </div>
      </Card>

      {hurt.length > 0 && (
        <Card title={`Hurt · ${hurt.length}`} accent="#ff9a8a">
          <div style={{ fontSize: 12, color: C.dim }}>Hurt creatures don't work or go anywhere until they're better. They heal in the pen (half speed in the meadow){boost > 1 ? `, ${boost.toFixed(2)}× faster with your best Groomer on duty` : "; a Groomer on duty speeds it up (better Care, faster)"}.</div>
          {hurt.map(c => {
            const meadow = stateOf(c) === "meadow";
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <Portrait species={c.species} traits={c.traits} size={26} />
                <span style={{ flex: 1 }}><b>{c.name}</b> · better in about {clock(c.hurt / (meadow ? 0.5 : boost))}{meadow ? " (no pen spot: slow)" : ""}</span>
                <button data-balm={c.id} disabled={!W.canAct || (mats[BALM.mat] || 0) < BALM.n} onClick={() => W.dispatch({ type: "balm", cid: c.id })} style={btn(false, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 })}>Goop balm <MatIcon kind={BALM.mat} size={14} />{BALM.n}</button>
              </div>
            );
          })}
        </Card>
      )}

      <Card title="Teach a Gauntlet move">
        <div style={{ fontSize: 12, color: C.dim }}>Every creature knows its type's move (hybrids know two). Teach one more with materials; teaching again swaps it.</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {mine.map(c => (
            <button key={c.id} data-teach={c.id} onClick={() => setTeachFor(teachFor === c.id ? null : c.id)} disabled={!W.canAct} style={btn(teachFor === c.id, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5 })}>
              <Portrait species={c.species} traits={c.traits} size={22} />{c.name}{c.learned ? <span style={{ opacity: 0.75 }}> · {G_MOVES[c.learned]?.name}</span> : null}
            </button>
          ))}
        </div>
        {teachFor && world.creatures[teachFor] && (() => {
          const c = world.creatures[teachFor];
          return (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {Object.entries(TEACH).map(([mv, T]) => {
                const own = MOVE_OF[c.species] === mv, has = c.learned === mv, afford = (mats[T.mat] || 0) >= T.n;
                return (
                  <button key={mv} data-move-teach={mv} disabled={!W.canAct || own || has || !afford} onClick={() => W.dispatch({ type: "teach_move", cid: c.id, move: mv })}
                    style={btn(has, { width: 200, padding: 8, textAlign: "left", opacity: own || (!afford && !has) ? 0.45 : 1 })}>
                    <div style={{ fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}>{G_MOVES[mv].name}<span style={{ flex: 1 }} />{own ? <span style={{ fontSize: 10 }}>its own move</span> : has ? <span style={{ fontSize: 10 }}>knows it</span> : <><MatIcon kind={T.mat} size={14} />{T.n}</>}</div>
                    <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.8 }}>{G_MOVES[mv].desc}</div>
                  </button>
                );
              })}
            </div>
          );
        })()}
      </Card>
    </>
  );
}