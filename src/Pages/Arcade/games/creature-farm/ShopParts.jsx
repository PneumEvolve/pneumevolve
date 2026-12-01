// src/Pages/Arcade/games/creature-farm/ShopParts.jsx
//
// The late-game coin sinks' screens (rules in shop.js):
//   LooksTab    a creature's "Looks" tab: colour, pattern, aura, with a live preview
//   TrainerRow  "Hire a trainer" (an hour of Fight practice) in a creature's Moves tab
//   TownTab     the Ranch's Town tab: a little street that grows, and its upgrades
// Card / Portrait come in through `ui` so this file doesn't import RanchPanel.
import React, { useEffect, useRef, useState } from "react";
import { C } from "../../ui";
import { PATTERNS, AURAS, LOOK_COST, lookChange, TOWN, TOWN_GROW, townLevel, townCost, townBonus, townLevels, trainerCost, trainedToday, TRAIN_SKILLS, canTrainSkill, planTrainAll } from "./shop";
import { DAY_LEN, trainSkillFor } from "./farmWorld";
import { SKILL_NAMES } from "./ranch";
import { Portrait } from "./RanchPanel";

function btn(active = false, extra = {}) {
  return {
    padding: "7px 11px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}
const fmt = (n) => Math.round(n).toLocaleString();
const RAINBOW = "linear-gradient(90deg, hsl(0,80%,60%), hsl(60,80%,60%), hsl(120,80%,55%), hsl(180,80%,55%), hsl(240,80%,65%), hsl(300,80%,60%), hsl(359,80%,60%))";

function HueSlider({ value, onChange, disabled, label }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800, opacity: disabled ? 0.4 : 1 }}>
      <span style={{ width: 92 }}>{label}</span>
      <input type="range" min={0} max={359} value={value} disabled={disabled} onChange={e => onChange(Number(e.target.value))}
        style={{ flex: 1, minWidth: 120, height: 14, borderRadius: 7, appearance: "none", WebkitAppearance: "none", background: RAINBOW, cursor: disabled ? "default" : "pointer" }} />
      <span style={{ width: 18, height: 18, borderRadius: 9, background: `hsl(${value}, 75%, 60%)`, border: "2px solid rgba(255,255,255,0.4)" }} />
    </label>
  );
}

// ── Looks ─────────────────────────────────────────────────────────────────────
export function LooksTab({ c, world, W, myId, ui }) {
  const { Portrait } = ui;
  const owned = c.owner === String(myId);
  const t0 = c.traits || {};
  const [d, setD] = useState({ hue: t0.hue ?? 0, pattern: t0.pattern || null, pHue: t0.pHue ?? 200, aura: t0.aura || null, aHue: t0.aHue ?? 50 });
  useEffect(() => { setD({ hue: t0.hue ?? 0, pattern: t0.pattern || null, pHue: t0.pHue ?? 200, aura: t0.aura || null, aHue: t0.aHue ?? 50 }); }, [c.id, t0.hue, t0.pattern, t0.pHue, t0.aura, t0.aHue]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ask = { hue: d.hue, pattern: d.pattern, pHue: d.pattern ? d.pHue : undefined, aura: d.aura, aHue: d.aura ? d.aHue : undefined };
  const ch = lookChange(t0, ask);
  const preview = { ...t0, ...(t0.rare ? {} : { hue: d.hue }), pattern: d.pattern || undefined, pHue: d.pattern ? d.pHue : undefined, aura: d.aura || undefined, aHue: d.aura ? d.aHue : undefined };
  const coins = world.coins || 0;
  const can = owned && W.canAct && ch.changed && coins >= ch.cost;
  return (
    <div data-looks style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 14, padding: 6 }}><Portrait species={c.species} traits={preview} size={110} /></div>
        <span style={{ fontSize: 10, color: C.faint }}>preview{d.aura ? " (the aura floats around it on the farm)" : ""}</span>
      </div>
      <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 8 }}>
        {!owned && <div style={{ fontSize: 12, color: C.faint }}>Only its owner can change how it looks.</div>}
        <HueSlider label={`Colour · ${LOOK_COST.hue}`} value={d.hue} disabled={!owned || t0.rare} onChange={(v) => setD({ ...d, hue: v })} />
        {t0.rare && <div style={{ fontSize: 11, color: "#ffd65a" }}>Golden creatures stay golden (patterns and auras still work).</div>}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 12, fontWeight: 800, width: 92 }}>Pattern · {LOOK_COST.pattern}</span>
          {[[null, "None"], ...Object.entries(PATTERNS)].map(([k, name]) => (
            <button key={k || "none"} data-pattern={k || "none"} disabled={!owned} onClick={() => setD({ ...d, pattern: k })} style={btn(d.pattern === k, { padding: "4px 9px", fontSize: 11 })}>{name}</button>
          ))}
        </div>
        {d.pattern && <HueSlider label={`Pattern colour${t0.pattern && d.pattern === t0.pattern ? ` · ${LOOK_COST.pHue}` : ""}`} value={d.pHue} disabled={!owned} onChange={(v) => setD({ ...d, pHue: v })} />}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 12, fontWeight: 800, width: 92 }}>Aura · {fmt(LOOK_COST.aura)}</span>
          {[[null, "None"], ...Object.entries(AURAS)].map(([k, name]) => (
            <button key={k || "none"} data-aura={k || "none"} disabled={!owned} onClick={() => setD({ ...d, aura: k })} style={btn(d.aura === k, { padding: "4px 9px", fontSize: 11 })}>{name}</button>
          ))}
        </div>
        {d.aura && <HueSlider label={`Aura colour${t0.aura && d.aura === t0.aura ? ` · ${LOOK_COST.aHue}` : ""}`} value={d.aHue} disabled={!owned} onChange={(v) => setD({ ...d, aHue: v })} />}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button data-buy-look disabled={!can} onClick={() => W.dispatch({ type: "dye", cid: c.id, ...ask })} style={btn(can, { padding: "8px 14px", opacity: can ? 1 : 0.5 })}>
            {!ch.changed ? "Nothing changed" : ch.cost ? `Buy this look · ${fmt(ch.cost)} coins` : "Save (free)"}
          </button>
          {ch.changed && <button onClick={() => setD({ hue: t0.hue ?? 0, pattern: t0.pattern || null, pHue: t0.pHue ?? 200, aura: t0.aura || null, aHue: t0.aHue ?? 50 })} style={btn(false, { padding: "6px 10px", fontSize: 11 })}>Undo</button>}
          {ch.changed && ch.cost > coins && <span style={{ fontSize: 12, color: C.bad }}>You have {fmt(coins)} coins.</span>}
        </div>
        <div style={{ fontSize: 11, color: C.faint }}>Just for looks: it doesn't change what the creature can do. Taking a pattern or aura off is free.</div>
      </div>
    </div>
  );
}

// ── Trainer ───────────────────────────────────────────────────────────────────
// One creature: an hour of practice in a skill (its job's skill is picked to start).
export function TrainerRow({ c, world, W, can }) {
  const [pick, setPick] = useState(null);
  if (c.grow != null) return null;
  const skill = pick || trainSkillFor(c, world) || "fight";
  const cost = trainerCost(c, skill), done = trainedToday(world, c), needsDummy = !canTrainSkill(world, skill);
  const ok = can && cost != null && !done && !needsDummy && !c.away && (world.coins || 0) >= cost;
  const minsLeft = Math.ceil(Math.max(0, DAY_LEN - (world.dayTime || 0)) / 60);
  return (
    <div data-trainer style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
      <div style={{ fontSize: 12 }}><b>Hire a trainer</b> <span style={{ color: C.dim }}>· an hour of practice in one skill, once a farm day. Pricier at higher levels.</span></div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {TRAIN_SKILLS.map(k => {
          const lv = c.skills?.[k] || 1, cc = trainerCost(c, k);
          return (
            <button key={k} data-train-skill={k} onClick={() => setPick(k)} disabled={cc == null} title={cc == null ? "Level 10: nothing left to teach" : `${SKILL_NAMES[k]} ${lv} → practice toward ${lv + 1}: ${cc} coins`}
              style={btn(skill === k, { padding: "3px 8px", fontSize: 11, opacity: cc == null ? 0.4 : 1 })}>
              {SKILL_NAMES[k]} {lv}{cc != null ? <span style={{ opacity: 0.7 }}> · {fmt(cc)}</span> : null}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, color: C.faint, flex: 1 }}>
          {done ? `Trained today. Again in about ${minsLeft} min (a new farm day).` : needsDummy ? "Fight training needs the Training Dummy (Buildings tab)." : cost == null ? "That skill is maxed." : skill === trainSkillFor(c) && c.job ? "Picked: the skill its job uses." : ""}
        </span>
        {cost != null && (
          <button data-hire-trainer disabled={!ok} onClick={() => W.dispatch({ type: "trainer", cid: c.id, skill })} style={btn(ok, { opacity: ok ? 1 : 0.5 })}>
            {done ? "Trained today" : `Train ${SKILL_NAMES[skill]} · ${fmt(cost)} coins`}
          </button>
        )}
      </div>
    </div>
  );
}

// Everyone at once: each of your creatures trains the skill its job uses.
export function TrainAllCard({ world, W, myId, ui }) {
  const { Card } = ui;
  const [order, setOrder] = useState("cheap");
  // the popup: shows the result of the Train button you just pressed
  const [askedAt, setAskedAt] = useState(0), [seenT, setSeenT] = useState(null);
  const res = world.trainResult;
  const showRes = res && String(res.by) === String(myId) && askedAt && res.t >= askedAt - 60000 && res.t !== seenT ? res : null;
  const [share, setShare] = useState(0.5);
  const coins = world.coins || 0, budget = Math.floor(coins * share);
  const { plan, total, possible } = planTrainAll(world, myId, order, budget, trainSkillFor);
  const ok = W.canAct && plan.length > 0;
  return (
    <Card title="Train everyone" data="train-all">
      <div style={{ fontSize: 12, color: C.dim }}>Hires a trainer for each of your creatures: an hour of practice in the skill its job uses (once a farm day each). Once that skill is maxed at 10, it trains their next highest skill, until every skill is maxed.</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <button data-train-order="cheap" onClick={() => setOrder("cheap")} style={btn(order === "cheap", { fontSize: 11, padding: "5px 9px" })} title="Low levels first: rounds out your weaker creatures">Cheapest first</button>
        <button data-train-order="pricey" onClick={() => setOrder("pricey")} style={btn(order === "pricey", { fontSize: 11, padding: "5px 9px" })} title="High levels first: makes your best creatures even better">Priciest first</button>
        <span style={{ fontSize: 11, color: C.dim, marginLeft: 6 }}>Spend up to</span>
        {[[0.25, "a quarter"], [0.5, "half"], [1, "all"]].map(([v, label]) => (
          <button key={v} data-train-share={v} onClick={() => setShare(v)} style={btn(share === v, { fontSize: 11, padding: "5px 9px" })}>{label}</button>
        ))}
        <span style={{ fontSize: 11, color: C.faint }}>of your coins ({fmt(budget)})</span>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button data-train-all disabled={!ok} onClick={() => { setAskedAt(W.now?.() ?? Date.now()); W.dispatch({ type: "train_all", order, budget }); }} style={btn(ok, { opacity: ok ? 1 : 0.5 })}>
          {plan.length ? `Train ${plan.length} creature${plan.length === 1 ? "" : "s"} · ${fmt(total)} coins` : possible ? "Not enough coins for anyone" : "Everyone's trained today"}
        </button>
        {plan.length > 0 && plan.length < possible && <span style={{ fontSize: 11, color: C.dim }}>{possible - plan.length} more could train with a bigger budget.</span>}
      </div>
      {showRes && <TrainResult res={showRes} world={world} onClose={() => setSeenT(showRes.t)} />}
    </Card>
  );
}

// "Training done!": everyone who leveled up (and how many trained)
function TrainResult({ res, world, onClose }) {
  const ups = res.ups.map(u => ({ ...u, c: world.creatures?.[u.cid] })).filter(u => u.c);
  return (
    <div data-train-result onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 90, display: "flex", alignItems: "center", justifyContent: "center", padding: 14, background: "rgba(8,6,20,0.5)" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(460px, 100%)", maxHeight: "86svh", borderRadius: 18, padding: 16, display: "flex", flexDirection: "column", gap: 10,
        background: "linear-gradient(180deg, #2c2410 0%, #1e1630 60%)", border: `2px solid ${ups.length ? "#ffd65a" : "rgba(255,255,255,0.2)"}`, boxShadow: ups.length ? "0 0 30px rgba(255,214,90,0.35)" : "0 10px 30px rgba(0,0,0,0.5)", color: C.text }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: ups.length ? "#ffd65a" : C.text, textAlign: "center" }}>{ups.length ? `${ups.length} level up${ups.length === 1 ? "" : "s"}!` : "Training done"}</div>
        <div style={{ fontSize: 12, color: C.dim, textAlign: "center" }}>{res.n} creature{res.n === 1 ? "" : "s"} trained for {fmt(res.cost)} coins.{ups.length ? "" : " Nobody leveled up this time, but everyone got closer."}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", maxHeight: "58svh", minHeight: 0 }}>
        {ups.map(u => (
          <div key={u.cid} data-train-up={u.cid} style={{ display: "flex", alignItems: "center", gap: 10, padding: "5px 8px", borderRadius: 12, background: "rgba(255,255,255,0.06)", flex: "none" }}>
            <Portrait species={u.c.species} traits={u.c.traits} size={32} />
            <b style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.c.name}</b>
            <span style={{ fontSize: 13, fontWeight: 900 }}>{SKILL_NAMES[u.skill]} <span style={{ color: C.dim }}>{u.from} to</span> <span style={{ color: u.to >= 10 ? "#ffd65a" : "#9ee6a8" }}>{u.to}{u.to >= 10 ? " (maxed!)" : ""}</span></span>
          </div>
        ))}
        </div>
        <button data-train-result-ok onClick={onClose} style={{ alignSelf: "center", padding: "9px 24px", borderRadius: 12, border: "none", background: "#ffd65a", color: "#2a1d00", fontWeight: 900, fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>Nice!</button>
      </div>
    </div>
  );
}

// ── Town ──────────────────────────────────────────────────────────────────────
const ORDER = ["market", "library", "fountain", "clock", "arena"];
export function TownTab({ world, W, ui }) {
  const { Card } = ui;
  const coins = world.coins || 0;
  const total = townLevels(world);
  return (
    <>
      <Card title={`The Town · ${total} upgrade${total === 1 ? "" : "s"}`} data="town">
        <TownStreet world={world} />
        <div style={{ fontSize: 12, color: C.dim }}>
          Spend coins on the town down the road. Every level adds a small bonus to the whole farm, forever, and the building grows. There's no top level, but each one costs {TOWN_GROW}× the last. Shared by the farm.
        </div>
      </Card>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
        {ORDER.map(k => {
          const T = TOWN[k], lvl = townLevel(world, k), cost = townCost(k, lvl), now = townBonus(world, k);
          const next = Math.min(T.max ?? Infinity, T.per * (lvl + 1)), capped = T.max != null && now >= T.max;
          const ok = W.canAct && !capped && coins >= cost;
          return (
            <div key={k} data-town={k} style={{ padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: "column", gap: 5 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <b style={{ fontSize: 14 }}>{T.name}</b>
                <span style={{ fontSize: 12, color: "#ffd65a", fontWeight: 900 }}>level {lvl}</span>
              </div>
              <div style={{ fontSize: 12, color: C.dim }}>{T.desc}.</div>
              <div style={{ fontSize: 12 }}>
                Now: <b style={{ color: now ? C.good : C.dim }}>+{Math.round(now * 100)}%</b> {T.unit}
                {!capped && <span style={{ color: C.dim }}> · next: +{Math.round(next * 100)}%</span>}
              </div>
              <button data-town-up={k} disabled={!ok} onClick={() => W.dispatch({ type: "town_up", k })} style={btn(ok, { opacity: ok ? 1 : 0.5 })}>
                {capped ? "As good as it gets" : `Upgrade · ${fmt(cost)} coins`}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

// The town, drawn: one building per upgrade path, taller and fancier with each level.
function TownStreet({ world }) {
  const ref = useRef(null);
  const levels = ORDER.map(k => townLevel(world, k));
  useEffect(() => {
    let raf = 0;
    const draw = (ms) => {
      raf = requestAnimationFrame(draw);
      const cv = ref.current; if (!cv) return;
      const W = cv.clientWidth || 600, H = 170, R = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * R)) { cv.width = Math.round(W * R); cv.height = Math.round(H * R); }
      const ctx = cv.getContext("2d"); ctx.setTransform(R, 0, 0, R, 0, 0);
      paintTown(ctx, W, H, levels, ms / 1000);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [levels.join(",")]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} data-town-street style={{ width: "100%", height: 170, borderRadius: 12, display: "block" }} />;
}

const TAU = Math.PI * 2;
function paintTown(ctx, W, H, levels, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#8fd0f0"); sky.addColorStop(0.62, "#d9f0e0"); sky.addColorStop(0.63, "#7cb95e"); sky.addColorStop(1, "#5b9a45");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // hills and a cobbled street
  ctx.fillStyle = "#9ccc86"; ctx.beginPath(); ctx.ellipse(W * 0.2, H * 0.66, W * 0.35, 30, 0, Math.PI, TAU); ctx.ellipse(W * 0.78, H * 0.66, W * 0.3, 24, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = "#c8b48e"; ctx.fillRect(0, H - 34, W, 22);
  ctx.fillStyle = "rgba(0,0,0,0.08)"; for (let x = 6; x < W; x += 14) ctx.fillRect(x, H - 30 + ((x / 14) % 2) * 8, 8, 5);
  const slot = W / ORDER.length;
  ORDER.forEach((k, i) => {
    const cx = slot * (i + 0.5), base = H - 34, lvl = levels[i];
    if (!lvl) {                                                         // an empty lot with a sign
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.setLineDash([4, 3]); ctx.strokeRect(cx - 26, base - 34, 52, 34); ctx.setLineDash([]);
      ctx.fillStyle = "#a07444"; ctx.fillRect(cx - 1.5, base - 26, 3, 26); ctx.fillStyle = "#f4e3c0"; ctx.fillRect(cx - 18, base - 30, 36, 12);
      ctx.fillStyle = "#5a3e22"; ctx.font = "bold 7px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("FOR SALE", cx, base - 21.5);
    } else drawTownBuilding(ctx, k, cx, base, lvl, t);
    ctx.fillStyle = "rgba(20,14,34,0.72)"; ctx.font = "800 10px system-ui, sans-serif"; ctx.textAlign = "center";
    const label = `${TOWN[k].name}${lvl ? ` ${lvl}` : ""}`, w = ctx.measureText(label).width + 10;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, H - 14, w, 13, 6); ctx.fill();
    ctx.fillStyle = lvl ? "#ffd65a" : "#ddd"; ctx.fillText(label, cx, H - 4.5);
  });
}
function drawTownBuilding(ctx, k, cx, base, lvl, t) {
  const floors = Math.min(5, 1 + Math.floor(lvl / 3));                  // grows a floor every 3 levels
  const fancy = lvl >= 10, w = Math.min(slotW(ctx), 50 + Math.min(lvl, 10) * 2), fh = 20;
  const top = base - floors * fh;
  const wall = { market: "#e8c88a", library: "#b7c6e8", fountain: "#d8d8d0", clock: "#e0b4a0", arena: "#d6a0a0" }[k];
  const roof = { market: "#b8443a", library: "#3c5c9a", fountain: "#6aa0b8", clock: "#7a4a30", arena: "#8a3a3a" }[k];
  if (k === "fountain") {                                               // a fountain grows wider and taller, with more jets
    const r = 18 + Math.min(lvl, 12) * 1.6;
    ctx.fillStyle = "#c8c8c0"; ctx.beginPath(); ctx.ellipse(cx, base - 4, r, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#6fc0e8"; ctx.beginPath(); ctx.ellipse(cx, base - 6, r - 4, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#b8b8b0"; ctx.fillRect(cx - 4, base - 18 - floors * 6, 8, 14 + floors * 6);
    const jets = Math.min(7, 1 + Math.floor(lvl / 2));
    for (let j = 0; j < jets; j++) {
      const a = (j / jets) * Math.PI - Math.PI, hgt = 14 + floors * 5 + Math.sin(t * 3 + j) * 2;
      ctx.strokeStyle = "rgba(170,225,255,0.85)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, base - 18 - floors * 6); ctx.quadraticCurveTo(cx + Math.cos(a) * r * 0.6, base - 18 - floors * 6 - hgt, cx + Math.cos(a) * (r - 6), base - 8); ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.fillRect(cx - w / 2 + 3, top + 3, w, floors * fh);
  ctx.fillStyle = wall; ctx.fillRect(cx - w / 2, top, w, floors * fh);
  for (let f = 0; f < floors; f++) for (let x = -1; x <= 1; x++) {   // windows (lit, a little flicker)
    const lit = (Math.sin(t * 0.7 + f * 3 + x * 5 + lvl) + 1) / 2 > 0.3;
    ctx.fillStyle = lit ? "#ffe9a0" : "#6a7a96"; ctx.fillRect(cx + x * (w / 3.4) - 4, top + f * fh + 5, 8, 9);
  }
  ctx.fillStyle = "#6a4426"; ctx.fillRect(cx - 5, base - 13, 10, 13);   // door
  // roof (the clock tower and arena get their own tops)
  ctx.fillStyle = roof;
  if (k === "clock") {
    ctx.fillRect(cx - 9, top - 26, 18, 26); ctx.beginPath(); ctx.moveTo(cx - 12, top - 26); ctx.lineTo(cx, top - 42); ctx.lineTo(cx + 12, top - 26); ctx.fill();
    ctx.fillStyle = "#fff8e8"; ctx.beginPath(); ctx.arc(cx, top - 14, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#333"; ctx.lineWidth = 1.4; const a1 = t * 0.5, a2 = t * 0.05;
    ctx.beginPath(); ctx.moveTo(cx, top - 14); ctx.lineTo(cx + Math.cos(a1) * 5, top - 14 + Math.sin(a1) * 5); ctx.moveTo(cx, top - 14); ctx.lineTo(cx + Math.cos(a2) * 3.5, top - 14 + Math.sin(a2) * 3.5); ctx.stroke();
  } else if (k === "arena") {
    ctx.fillRect(cx - w / 2 - 3, top - 6, w + 6, 6);
    for (let x = -w / 2; x <= w / 2; x += 10) ctx.fillRect(cx + x - 3, top - 12, 6, 6);   // battlements
    ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.moveTo(cx, top - 30); ctx.lineTo(cx, top - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, top - 30); ctx.lineTo(cx + 12 + Math.sin(t * 4) * 2, top - 26); ctx.lineTo(cx, top - 22); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - w / 2 - 5, top); ctx.lineTo(cx, top - 18 - (k === "library" ? 6 : 0)); ctx.lineTo(cx + w / 2 + 5, top); ctx.closePath(); ctx.fill();
    if (k === "market") { ctx.fillStyle = "#fff"; for (let x = -w / 2; x < w / 2; x += 8) { ctx.fillStyle = (x / 8) % 2 ? "#fff" : "#e84a3a"; ctx.fillRect(cx + x, base - 20, 8, 5); } }   // an awning
  }
  if (fancy) {                                                          // level 10+: bunting and a flag
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - w / 2, top + 4); ctx.quadraticCurveTo(cx, top + 12, cx + w / 2, top + 4); ctx.stroke();
    ["#ff6a6a", "#ffd65a", "#6ad0ff", "#8ee69a"].forEach((col, j) => { const x = cx - w / 2 + (j + 0.5) * (w / 4); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 3, top + 7); ctx.lineTo(x + 3, top + 7); ctx.lineTo(x, top + 12); ctx.fill(); });
  }
}
const slotW = () => 78;