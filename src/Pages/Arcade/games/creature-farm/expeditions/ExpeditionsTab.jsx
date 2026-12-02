// src/Pages/Arcade/games/creature-farm/expeditions/ExpeditionsTab.jsx
//
// The Expeditions tab in the Ranch panel (plan a team, see who's out), and the
// postcard that pops up on the farm when a team gets home. Rules live in
// expeditionSim.js; the live fight screen is ExpeditionWatch.jsx.
// RanchPanel passes its little UI pieces in `ui` (Card, ItemIcon, EggIcon,
// Portrait, clock) so this file doesn't import RanchPanel back.
// No emojis: every picture is drawn in code.

import ReadyBadge from "../ReadyBadge";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { C } from "../../../ui";
import { canManage, ITEMS, healBoostOf, stateOf } from "../ranch";
import { RARITY_INFO } from "../eggs";
import { favsOf, favFirst } from "../favorites";
import FavStar from "../FavStar";
import MoveFilter, { withMove } from "../minis/MoveFilter";
import { yardOf } from "../yard/yard";
import {
  ZONES, ZONE_KEYS, FIGHTERS, FOODS, PACK_MAX, zoneFight, fightPower, roleOf, bestTeam, bestFighters, rankFor, plan, healthTrend,
} from "./expeditionSim";

function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

// ── little canvases ───────────────────────────────────────────────────────────
export function Cnv({ w, h, draw, deps, style }) {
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

// A little picture of each zone (zone cards, the watch screen, postcards).
export function drawZone(ctx, zone, w, h) {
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
  }
  ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(0, ground, w, 2);
}
export function ZonePic({ zone, w = 120, h = 64, style }) {
  return <Cnv w={w} h={h} deps={[zone, w, h]} draw={(ctx) => drawZone(ctx, zone, w, h)} style={{ borderRadius: 8, ...style }} />;
}

export function LootRow({ loot, ui, dark = false }) {
  const { ItemIcon, EggIcon } = ui;
  const eggs = loot.eggs || [];
  const counts = {};
  for (const e of eggs) counts[e] = (counts[e] || 0) + 1;
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", fontWeight: 900, fontSize: 14 }}>
      {loot.coins > 0 && <span style={{ color: dark ? "#b07a00" : "#ffd65a" }}>{Math.round(loot.coins)} coins</span>}
      {Object.entries(loot.goods || {}).map(([k, n]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><ItemIcon kind={k} size={20} />{n}<span style={{ fontWeight: 700, fontSize: 11, opacity: 0.75 }}>{ITEMS[k]?.name.toLowerCase()}</span></span>)}
      {Object.entries(counts).map(([r, n]) => <span key={r} style={{ display: "inline-flex", alignItems: "center", gap: 3, color: RARITY_INFO[r]?.color, textShadow: dark ? "0 1px 0 rgba(0,0,0,0.4)" : "none" }}><EggIcon rarity={r} size={22} />{n > 1 ? `${n} ` : ""}{RARITY_INFO[r]?.name.toLowerCase()} egg{n > 1 ? "s" : ""}</span>)}
      {!loot.coins && !Object.keys(loot.goods || {}).length && !eggs.length && <span style={{ fontWeight: 700, opacity: 0.6 }}>nothing yet</span>}
    </div>
  );
}

// ── The postcard (pops up on the farm for whoever sent the team) ─────────────
const WHY = { beaten: "The goop got the better of them in the end.", food: "They came home when the food ran out.", home: "You called them home." };
export function Postcard({ pc, world, ui, onClose }) {
  const { Portrait } = ui;
  const Z = ZONES[pc.zone];
  const team = pc.cids.map(id => world.creatures[id]).filter(Boolean);
  const wide = typeof window === "undefined" || window.innerWidth > 560;
  return (
    <div data-postcard style={{ position: "absolute", inset: 0, zIndex: 80, background: "rgba(10,8,20,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div style={{ width: "min(660px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#fbf3df", color: "#3a2a1a", borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", padding: 14, display: "flex", flexDirection: wide ? "row" : "column", gap: 14, transform: "rotate(-1deg)", fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif" }}>
        <div style={{ flex: wide ? "0 0 44%" : "0 0 auto", display: "flex", flexDirection: "column", gap: 8 }}>
          <ZonePic zone={pc.zone} w={wide ? 270 : 300} h={wide ? 170 : 140} style={{ border: "6px solid #fff", boxShadow: "0 2px 6px rgba(0,0,0,0.25)", maxWidth: "100%" }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {team.map(c => (
              <div key={c.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", fontSize: 11, fontWeight: 800 }}>
                <Portrait species={c.species} traits={c.traits} size={42} />{c.name}
                {c.id === pc.hauler ? <span style={{ color: "#7a6040" }}>hauler</span> : pc.hurt?.[c.id] ? <span style={{ color: "#c0392b" }}>hurt</span> : null}
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 9, borderLeft: wide ? "2px dashed #d8c6a0" : "none", paddingLeft: wide ? 14 : 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: Z.color, textShadow: "0 1px 0 rgba(0,0,0,0.15)" }}>Greetings from {Z.name}!</div>
            <Cnv w={44} h={52} deps={[pc.zone]} draw={(ctx) => {      // the stamp
              ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 44, 52);
              ctx.save(); ctx.beginPath(); ctx.rect(4, 4, 36, 44); ctx.clip(); drawZone(ctx, pc.zone, 44, 52); ctx.restore();
              ctx.fillStyle = "#fbf3df"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(i * 8 + 2, 0, 2.4, 0, 7); ctx.arc(i * 8 + 2, 52, 2.4, 0, 7); ctx.fill(); }
            }} />
          </div>
          <div style={{ fontSize: 15, fontStyle: "italic", lineHeight: 1.4 }}>"{pc.line}"</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#7a6040", lineHeight: 1.5 }}>
            {plural(pc.wins, "fight")} won, as deep as level {pc.maxDepth + 1}. Ate {pc.eaten} food{pc.trips ? `; the hauler made ${plural(pc.trips, "trip")}` : ""}. {WHY[pc.why] || ""}
          </div>
          <div style={{ fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: "#7a6040" }}>Brought home</div>
          <LootRow loot={pc.home} ui={ui} dark />
          {Object.keys(pc.hurt || {}).length > 0 && <div style={{ fontSize: 12, color: "#a0402b", fontWeight: 700 }}>Hurt ones rest in the pen until they're better (a Groomer on duty helps).</div>}
          {(pc.home.eggs || []).length > 0 && <div style={{ fontSize: 12, fontWeight: 700 }}>The egg{pc.home.eggs.length > 1 ? "s are" : " is"} waiting for a Hatchery.</div>}
          <button data-postcard-ok onClick={onClose} style={{ ...btn(true), alignSelf: "flex-end", padding: "10px 22px", fontSize: 15 }}>Nice!</button>
        </div>
      </div>
    </div>
  );
}

// One line about what the hauler's up to.
export function haulerText(exp, world, now) {
  const h = exp.haul;
  if (!h) return "No hauler: the loot comes home with the team.";
  const name = world.creatures[exp.hauler]?.name || "The hauler";
  if (h.where === "team") return `${name} is with the team, waiting for loot to carry.`;
  const left = Math.max(0, Math.ceil((h.at - now) / 1000));
  return h.where === "toFarm" ? `${name} is carrying loot home (${left}s).` : `${name} is bringing ${h.load?.food || 0} food back (${left}s).`;
}

// ── A team slot card (tap to swap) ────────────────────────────────────────────
const hpColor = (hp) => (hp >= 65 ? "#7fdc8a" : hp >= 40 ? "#ffd65a" : "#ff7a7a");
// Team health after each recent fight (a little chart) and how it's going, in words.
function HealthLine({ e }) {
  const { now, trend, change } = healthTrend(e);
  const h = e.hpHist || [];
  const W2 = 84, H2 = 18;
  const pts = h.map((v, i) => `${h.length < 2 ? W2 : (i / (h.length - 1)) * W2},${H2 - (v / 100) * H2}`).join(" ");
  const words = trend === "new" ? "just getting started"
    : trend === "dropping" ? `going down (${change} over the last 3 fights)${e.mode === "push" ? ": try Hold" : e.depth > 0 ? ": try Back up" : ": they may need more food"}`
    : trend === "rising" ? `getting better (+${change})` : "steady";
  return (
    <div data-exp-health style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: trend === "dropping" ? "#ffb35c" : C.dim }}>
      {h.length >= 2 && (
        <svg width={W2} height={H2} style={{ flex: "none", background: "rgba(255,255,255,0.04)", borderRadius: 4 }}>
          <polyline points={pts} fill="none" stroke={hpColor(now)} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )}
      <span><b style={{ color: hpColor(now) }}>Team health {now}%</b> · {words}</span>
    </div>
  );
}

function SlotCard({ c, label, on, onClick, ui, hauler }) {
  const { Portrait } = ui;
  return (
    <button data-slot={label} onClick={onClick} style={btn(on, { padding: 6, width: 132, minHeight: 74, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontSize: 11, borderStyle: c ? "solid" : "dashed" })}>
      {c ? <>
        <Portrait species={c.species} traits={c.traits} size={34} />
        <span style={{ fontWeight: 900, fontSize: 12 }}>{c.name}</span>
        <span style={{ fontWeight: 700, opacity: 0.8 }}>{hauler ? `Haul ${c.skills?.haul || 1}` : `${roleOf(c)} · Fight ${c.skills?.fight || 1}`}</span>
      </> : <span style={{ opacity: 0.7 }}>{hauler ? "Add a hauler" : "Add a fighter"}</span>}
    </button>
  );
}

// ── The tab ───────────────────────────────────────────────────────────────────
export default function ExpeditionsTab({ world, W, myId, now, ui, nameOf = (x) => x, onWatch }) {
  const { Card, Portrait, ItemIcon, clock } = ui;
  const me = String(myId);
  const exps = world.expeditions || [];
  const cs = Object.values(world.creatures || {});
  const free = useMemo(() => cs.filter(c => canManage(c, myId) && !c.away && !c.nest && c.grow == null && !c.hurt), [world.creatures, myId]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [zone, setZone] = useState("woods");
  const [slots, setSlots] = useState(null);          // [f1, f2, f3, f4, hauler] creature ids (null = empty)
  const [swap, setSwap] = useState(null);            // which slot is open for swapping
  const [move, setMove] = useState(null);            // "Find by move" in the swap list
  const stock = (k) => Math.floor(world.food?.[k] || 0);
  const [food, setFood] = useState(() => [...FOODS].sort((a, b) => stock(b) - stock(a))[0]);
  const [packed, setPacked] = useState(null);
  const [mode, setMode] = useState("hold");
  // Just sent one: scroll up to it and light it up, and fold the send form away
  // (so it doesn't look like nothing happened with a fresh team ready to go again).
  const [sent, setSent] = useState(null);            // { at, known: ids of expeditions before sending }
  const [fresh, setFresh] = useState(null);          // the new expedition's id, lit up for a few seconds
  const favs = favsOf(world, myId);
  const fillBest = () => {
    // favorites first: the best team you can make from them, then fill the gaps from everyone else
    const fv = free.filter(c => favs.has(c.id)), b1 = bestTeam(fv);
    const rest = free.filter(c => !b1.fighters.includes(c.id) && c.id !== b1.hauler);
    const more = bestFighters(rest, FIGHTERS - b1.fighters.length).map(c => c.id);
    const fighters = [...b1.fighters, ...more].slice(0, FIGHTERS);
    const left = free.filter(c => !fighters.includes(c.id)), pool = left.some(c => favs.has(c.id)) ? left.filter(c => favs.has(c.id)) : left;
    const hauler = [...pool].sort((x, y) => (y.skills?.haul || 1) - (x.skills?.haul || 1) || fightPower(x) - fightPower(y))[0]?.id || null;
    setSlots([...fighters, ...Array(FIGHTERS - fighters.length).fill(null), hauler]); setSwap(null);
  };
  // first time here: start with the best team already picked (swap from there)
  useEffect(() => { if (!slots && free.length && !sent) fillBest(); }, [free.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const S = (slots || Array(FIGHTERS + 1).fill(null)).map(id => (id && free.find(c => c.id === id)) || null);
  const fighters = S.slice(0, FIGHTERS).filter(Boolean), hauler = S[FIGHTERS];
  const maxPack = Math.min(PACK_MAX, stock(food));
  const pack = Math.max(0, Math.min(maxPack, packed ?? Math.min(maxPack, 40)));
  const pl = plan(fighters, hauler, food, pack);
  const Z = ZONES[zone];
  const put = (slot, id) => {
    const next = [...(slots || Array(FIGHTERS + 1).fill(null))];
    const was = next.indexOf(id);
    if (was >= 0) next[was] = next[slot];                // already in the team: swap places
    next[slot] = id;
    setSlots(next); setSwap(null);
  };
  const send = () => {
    W.dispatch({ type: "exp_go", zone, fighters: fighters.map(c => c.id), hauler: hauler?.id || null, food, packed: pack, mode, r: Math.random() });
    setSlots(null); setPacked(null); setSwap(null);
    setSent({ at: Date.now(), known: exps.map(e => e.id) });
  };
  useEffect(() => {
    if (!sent) return;
    const e = exps.find(x => x.by === me && !sent.known.includes(x.id));
    if (!e) return;
    setFresh(e.id);
    requestAnimationFrame(() => document.querySelector(`[data-out="${e.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    const t = setTimeout(() => setFresh(f => (f === e.id ? null : f)), 4000);
    return () => clearTimeout(t);
  }, [exps.length, sent]);   // eslint-disable-line react-hooks/exhaustive-deps
  const sendAnother = () => { setSent(null); setFresh(null); fillBest(); };
  const hurt = cs.filter(c => c.hurt > 0);
  const boost = useMemo(() => healBoostOf(world), [world]);

  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>
        Send up to {FIGHTERS} fighters and a hauler into the wilds. They fight goop on their own, one fight every few minutes, for as long as the food lasts.
        The hauler walks loot home and brings more food back from storage, so a well-fed team can keep going. Watch any time to play the fights yourself.
      </div>

      {exps.length > 0 && (
        <Card title={`Out exploring · ${exps.length}`}>
          {exps.map(e => {
            const mine = e.by === me;
            const names = e.fighters.map(id => world.creatures[id]?.name).filter(Boolean);
            const nextIn = Math.max(0, (e.nextAt - now) / 1000);
            return (
              <div key={e.id} data-out={e.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", position: "relative", borderRadius: 12, transition: "box-shadow 0.4s, background 0.4s",
                ...(fresh === e.id ? { boxShadow: "0 0 0 2px #8ee69a, 0 0 18px rgba(142,230,154,0.5)", background: "rgba(142,230,154,0.08)" } : {}) }}>
                {fresh === e.id && <span data-sent-tag style={{ position: "absolute", top: -9, right: 8, fontSize: 11, fontWeight: 900, padding: "1px 8px", borderRadius: 6, background: "#8ee69a", color: "#1d4a22" }}>Sent! They're on their way</span>}
                <ZonePic zone={e.zone} w={72} h={44} />
                <div style={{ flex: "1 1 200px", minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                  <div style={{ fontSize: 13, fontWeight: 900 }}>{ZONES[e.zone].name} · level {e.depth + 1} <span style={{ fontWeight: 700, color: C.dim, fontSize: 11 }}>{e.mode === "push" ? "going deeper" : "holding"}{mine ? "" : ` · ${nameOf(e.by)}'s team`}</span></div>
                  <div style={{ display: "flex", gap: 4, alignItems: "flex-end", flexWrap: "wrap" }}>
                    {e.fighters.map(id => world.creatures[id]).filter(Boolean).map(c => {
                      const hp = Math.round((e.hp?.[c.id] ?? 1) * 100);
                      return (
                        <span key={c.id} data-exp-hp={c.id} title={`${c.name}: ${hp}% health`} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                          <Portrait species={c.species} traits={c.traits} size={22} />
                          <span style={{ width: 26, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${hp}%`, background: hpColor(hp) }} /></span>
                        </span>
                      );
                    })}
                    <span style={{ fontSize: 11, color: C.dim, marginLeft: 4, alignSelf: "center" }}>{names.join(", ")}</span>
                  </div>
                  <HealthLine e={e} />
                  <div style={{ fontSize: 11, color: C.dim, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: e.supplies < 6 ? C.bad : C.dim, fontWeight: 800 }}><ItemIcon kind={e.food} size={14} />{e.supplies} left</span>
                    <span>{plural(e.wins, "win")}</span>
                    <span>{e.watch && e.watch.until > now ? "being watched" : nextIn > 0 ? `next fight in ${clock(nextIn)}` : "fighting…"}</span>
                    <span>{haulerText(e, world, now)}</span>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5, alignItems: "flex-end" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button data-watch={e.id} onClick={() => onWatch?.(e.id)} style={btn(true, { padding: "6px 12px" })}>Watch</button>
                    {mine && <button onClick={() => W.dispatch({ type: "exp_recall", id: e.id })} disabled={!W.canAct} style={btn(false, { padding: "6px 10px", fontSize: 11 })}>Call home</button>}
                  </div>
                  {mine && (
                    <div style={{ display: "flex", gap: 4 }}>
                      <button data-exp-mode="push" disabled={!W.canAct} onClick={() => W.dispatch({ type: "exp_mode", id: e.id, mode: "push" })} title="Go one level deeper every few wins: tougher goop, better loot" style={btn(e.mode === "push", { padding: "4px 9px", fontSize: 11 })}>Go deeper</button>
                      <button data-exp-mode="hold" disabled={!W.canAct} onClick={() => W.dispatch({ type: "exp_mode", id: e.id, mode: "hold" })} title="Stay on this level" style={btn(e.mode === "hold", { padding: "4px 9px", fontSize: 11 })}>Hold</button>
                      {e.depth > 0 && <button data-exp-back disabled={!W.canAct} onClick={() => W.dispatch({ type: "exp_back", id: e.id })} title="Back up to an easier level (and hold there)" style={btn(false, { padding: "4px 9px", fontSize: 11 })}>Back up</button>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {sent ? (
        <Card title="Send an expedition">
          <div data-sent style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: "#8ee69a", flex: 1, minWidth: 200 }}>Your team is off exploring! You can see how they're doing up top.</span>
            {free.length > 0 && <button data-send-another onClick={sendAnother} style={btn(false, { padding: "8px 14px", fontSize: 13 })}>Send another team</button>}
          </div>
        </Card>
      ) : (
      <Card title="Send an expedition">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {ZONE_KEYS.map(k => (
            <button key={k} data-zone={k} onClick={() => setZone(k)} style={btn(zone === k, { padding: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 11, width: 112 })}>
              <ZonePic zone={k} w={100} h={44} />{ZONES[k].name}
              <span data-zone-loot style={{ display: "flex", gap: 2, alignItems: "center" }}>{Object.keys(ZONES[k].goods).map(g => <ItemIcon key={g} kind={g} size={15} />)}</span>
              <ReadyBadge compact team={fighters} forFight={zoneFight(k)} />
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: C.dim }}><b style={{ color: Z.color }}>{Z.name}:</b> {Z.desc}</div>
        <div data-zone-finds style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 12, fontWeight: 800 }}>
          <span style={{ color: C.dim }}>Finds:</span>
          {Object.entries(Z.goods).sort((a, b) => b[1] - a[1]).map(([g]) => <span key={g} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><ItemIcon kind={g} size={18} />{ITEMS[g]?.name.toLowerCase()}</span>)}
          <span style={{ color: C.dim }}>+ coins, and {Z.crystal >= 0.1 ? "wild crystals sometimes" : "a wild crystal now and then"}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <b style={{ fontSize: 13 }}>Team</b>
          <button data-best onClick={fillBest} disabled={!free.length} style={btn(true, { padding: "6px 12px", fontSize: 12 })}>Pick best team</button>
          {[{ id: "yard", name: "Yard team", cids: yardOf(world).team || [] }].filter(t => t.cids.length === FIGHTERS && t.cids.every(id => free.some(c => c.id === id))).map(t => (
            <button key={t.id} data-use-team={t.id} onClick={() => {
              const left = free.filter(c => !t.cids.includes(c.id));
              const hauler = [...left].sort((x, y) => (y.skills?.haul || 1) - (x.skills?.haul || 1))[0]?.id || null;   // the best free hauler comes along
              setSlots([...t.cids, hauler]); setSwap(null);
            }} title="Use the Sparring Yard team as the fighters" style={btn(false, { padding: "5px 10px", fontSize: 11 })}>{t.name}</button>
          ))}
          <span style={{ fontSize: 11, color: C.dim }}>Tap anyone to swap them out.</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "stretch" }}>
          {S.slice(0, FIGHTERS).map((c, i) => <SlotCard key={i} c={c} label={`f${i}`} on={swap === i} ui={ui} onClick={() => setSwap(swap === i ? null : i)} />)}
          <div style={{ width: 1, background: "rgba(255,255,255,0.12)", margin: "0 2px" }} />
          <SlotCard c={hauler} label="hauler" hauler on={swap === FIGHTERS} ui={ui} onClick={() => setSwap(swap === FIGHTERS ? null : FIGHTERS)} />
        </div>
        <MoveFilter list={free} move={move} onChange={(k) => { setMove(k); if (k && swap == null) setSwap(Math.max(0, (slots || []).slice(0, FIGHTERS).indexOf(null))); }} />
        {swap != null && (
          <div data-swaplist style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 8, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 800 }}>{swap === FIGHTERS ? "Who hauls?" : "Who fights here?"} ({favs.size ? "favorites first, then " : ""}{swap === FIGHTERS ? "best Haul" : "strongest"} first)</div>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", maxHeight: 220, overflowY: "auto" }}>
              {withMove(favFirst(rankFor(swap === FIGHTERS ? "hauler" : "fighter", free), favs), move).map(c => {
                const inTeam = (slots || []).includes(c.id), here = slots?.[swap] === c.id;
                return (
                  <button key={c.id} data-swap={c.id} onClick={() => put(swap, c.id)} style={btn(here, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5, opacity: inTeam && !here ? 0.6 : 1 })}>
                    <Portrait species={c.species} traits={c.traits} size={24} />
                    <span style={{ textAlign: "left" }}>
                      <span style={{ display: "block", fontWeight: 900 }}>{c.name}{c.traits?.rare ? " (gold)" : ""}{inTeam && !here ? " · in team" : ""}</span>
                      <span style={{ display: "block", fontWeight: 700, opacity: 0.8 }}>{swap === FIGHTERS ? `Haul ${c.skills?.haul || 1}` : `${roleOf(c)} · Fight ${c.skills?.fight || 1} · power ${fightPower(c)}`}</span>
                    </span>
                    <FavStar size={14} on={favs.has(c.id)} onToggle={() => W.dispatch({ type: "fav", cid: c.id })} />
                  </button>
                );
              })}
            </div>
            {slots?.[swap] && <button onClick={() => { const n = [...slots]; n[swap] = null; setSlots(n); setSwap(null); }} style={btn(false, { alignSelf: "flex-start", padding: "4px 10px", fontSize: 11 })}>Leave this spot empty</button>}
          </div>
        )}

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <b style={{ fontSize: 13, width: 50 }}>Food</b>
          {FOODS.map(k => (
            <button key={k} data-food={k} onClick={() => { setFood(k); setPacked(null); }} disabled={!stock(k)} style={btn(food === k, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4, opacity: stock(k) ? 1 : 0.4 })}>
              <ItemIcon kind={k} size={16} />{ITEMS[k].name} <span style={{ opacity: 0.75 }}>{stock(k)}</span>
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <b style={{ fontSize: 13, width: 50 }}>Pack</b>
          <input data-pack type="range" min={0} max={maxPack} value={pack} onChange={(e) => setPacked(Number(e.target.value))} disabled={!maxPack} style={{ flex: "1 1 160px", accentColor: C.accent }} />
          <span style={{ fontWeight: 900, display: "inline-flex", alignItems: "center", gap: 3, minWidth: 54 }}><ItemIcon kind={food} size={16} />{pack}</span>
          <span style={{ fontSize: 11, color: C.dim }}>Better food heals more per bite.</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <b style={{ fontSize: 13, width: 50 }}>Then</b>
          <button data-mode="hold" onClick={() => setMode("hold")} style={btn(mode === "hold", { padding: "5px 10px", fontSize: 12 })}>Hold here</button>
          <button data-mode="push" onClick={() => setMode("push")} style={btn(mode === "push", { padding: "5px 10px", fontSize: 12 })}>Push deeper</button>
          <span style={{ fontSize: 11, color: C.dim, flex: "1 1 180px" }}>{mode === "hold" ? "Stays at level 1. Steady, safe, can go on and on." : "One level deeper every 3 wins: better loot, tougher goop. Sooner or later it's too much."} You can change this while they're out.</span>
        </div>

        {fighters.length > 0 && (
          <div data-preview style={{ fontSize: 12, background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 10, display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>Team power <b>{pl.power}</b><ReadyBadge team={fighters} forFight={zoneFight(zone)} /></div>
            <div>The team eats about <b>{pl.perFight}</b> {ITEMS[food].name.toLowerCase()} a fight: <b>{pack}</b> lasts about <b>{pl.fights}</b> fights (around {clock(pl.fights * pl.cycle)}){hauler ? ", plus whatever the hauler brings" : ""}.</div>
            <div style={{ color: C.dim }}>{hauler ? `${hauler.name} hauls ${pl.cap} at a time, ${pl.trip}s each way at level 1 (longer deeper in). Keep some ${ITEMS[food].name.toLowerCase()} in storage for it to bring.` : "No hauler: loot stays with the team until it comes home, and if they're beaten they lose half of it."}</div>
          </div>
        )}
        <button data-send disabled={!W.canAct || !fighters.length || pack < fighters.length} onClick={send} style={btn(fighters.length > 0 && pack >= fighters.length, { alignSelf: "flex-start", padding: "10px 18px", fontSize: 14 })}>
          {!fighters.length ? "Pick a team" : pack < fighters.length ? `Pack at least ${fighters.length} food` : `Send them to ${Z.name}`}
        </button>
      </Card>
      )}

      {hurt.length > 0 && (
        <Card title={`Hurt · ${hurt.length}`} accent="#ff9a8a">
          <div style={{ fontSize: 12, color: C.dim }}>Hurt creatures don't work or go anywhere until they're better. They heal in the pen (half speed in the meadow){boost > 1 ? `, ${boost.toFixed(2)}× faster with your best Groomer on duty` : "; a Groomer on duty speeds it up (better Care, faster)"}.</div>
          {hurt.map(c => {
            const meadow = stateOf(c) === "meadow";
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <Portrait species={c.species} traits={c.traits} size={26} />
                <span style={{ flex: 1 }}><b>{c.name}</b> · better in about {clock(c.hurt / (meadow ? 0.5 : boost))}{meadow ? " (no pen spot: slow)" : ""}</span>
              </div>
            );
          })}
        </Card>
      )}
    </>
  );
}