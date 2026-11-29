// src/Pages/Arcade/games/creature-farm/FarmerUI.jsx
//
// The farmer's level badge (top bar) and the perk picker. Rules: farmer.js.
// No emojis: the perk badges are drawn in code.

import React, { useEffect, useRef } from "react";
import { C } from "../../ui";
import { PERKS, PERK_EVERY, farmerOf, xpForLevel } from "./farmer";

const PERK_COLORS = {
  greenthumb: "#5fd35a", bigpockets: "#c9934a", bargain: "#ffd65a", haggler: "#ffb347", coach: "#c9a7ff", kindheart: "#ff8fc4",
  battlecry: "#ff5a5a", lucky: "#7fdc8a", boots: "#6fd3ff", tailor: "#8a5ad0", rations: "#f0b060",
};

// A round badge with a little picture for each perk.
export function PerkBadge({ perk, size = 40 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr * size / 40, 0, 0, dpr * size / 40, 0, 0);
    ctx.clearRect(0, 0, 40, 40);
    const col = PERK_COLORS[perk] || "#ffd65a";
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(20, 20, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const P = () => ctx.beginPath();
    switch (perk) {
      case "greenthumb": P(); ctx.moveTo(20, 30); ctx.lineTo(20, 16); ctx.stroke(); P(); ctx.ellipse(14, 15, 6, 3.5, -0.5, 0, 7); ctx.fill(); P(); ctx.ellipse(26, 13, 6, 3.5, 0.5, 0, 7); ctx.fill(); break;
      case "bigpockets": P(); ctx.rect(11, 15, 18, 15); ctx.stroke(); P(); ctx.moveTo(11, 19); ctx.lineTo(29, 19); ctx.stroke(); P(); ctx.arc(20, 11, 3, 0, 7); ctx.fill(); break;
      case "bargain": P(); ctx.moveTo(10, 12); ctx.lineTo(22, 12); ctx.lineTo(30, 20); ctx.lineTo(22, 28); ctx.lineTo(10, 28); ctx.closePath(); ctx.stroke(); P(); ctx.arc(15, 20, 2, 0, 7); ctx.fill(); break;
      case "haggler": P(); ctx.arc(20, 20, 8, 0, 7); ctx.stroke(); P(); ctx.moveTo(20, 15); ctx.lineTo(20, 25); ctx.stroke(); break;
      case "coach": P(); ctx.moveTo(12, 28); ctx.lineTo(12, 20); ctx.moveTo(20, 28); ctx.lineTo(20, 14); ctx.moveTo(28, 28); ctx.lineTo(28, 10); ctx.stroke(); break;
      case "kindheart": P(); ctx.moveTo(20, 29); ctx.bezierCurveTo(8, 21, 10, 11, 20, 16); ctx.bezierCurveTo(30, 11, 32, 21, 20, 29); ctx.fill(); break;
      case "battlecry": P(); ctx.moveTo(12, 28); ctx.lineTo(27, 13); ctx.stroke(); P(); ctx.moveTo(23, 11); ctx.lineTo(29, 17); ctx.stroke(); break;
      case "lucky": for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; P(); ctx.arc(20 + Math.cos(a) * 5, 19 + Math.sin(a) * 5, 4.5, 0, 7); ctx.fill(); } P(); ctx.moveTo(20, 22); ctx.lineTo(23, 30); ctx.stroke(); break;
      case "boots": P(); ctx.moveTo(14, 11); ctx.lineTo(14, 26); ctx.lineTo(27, 26); ctx.lineTo(27, 22); ctx.lineTo(20, 20); ctx.lineTo(20, 11); ctx.closePath(); ctx.fill(); break;
      case "tailor": P(); ctx.ellipse(20, 24, 11, 3, 0, 0, 7); ctx.fill(); P(); ctx.rect(14, 12, 12, 12); ctx.fill(); break;
      case "rations": P(); ctx.arc(20, 22, 8, 0, Math.PI); ctx.closePath(); ctx.fill(); P(); ctx.moveTo(14, 15); ctx.lineTo(14, 11); ctx.moveTo(20, 14); ctx.lineTo(20, 10); ctx.moveTo(26, 15); ctx.lineTo(26, 11); ctx.stroke(); break;
      default: break;
    }
  }, [perk, size]);
  return <canvas ref={ref} style={{ width: size, height: size, display: "block", flex: "0 0 auto" }} />;
}

// Top-bar badge: level + XP bar. Glows when there's a perk to pick.
export function FarmerBadge({ world, myId, onOpen }) {
  const f = farmerOf(world, myId);
  const frac = Math.min(1, f.xp / xpForLevel(f.level));
  return (
    <button data-farmer onClick={onOpen} style={{ pointerEvents: "auto", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800, padding: "4px 10px", borderRadius: 999,
      background: f.picks ? "rgba(255,214,90,0.25)" : "rgba(15,12,30,0.7)", border: f.picks ? "1px solid #ffd65a" : "1px solid rgba(255,255,255,0.12)", color: f.picks ? "#ffd65a" : C.text,
      display: "inline-flex", alignItems: "center", gap: 6, animation: f.picks ? "farmerGlow 1.2s ease-in-out infinite" : "none" }}>
      <style>{"@keyframes farmerGlow { 0%,100% { box-shadow: 0 0 0 rgba(255,214,90,0); } 50% { box-shadow: 0 0 12px rgba(255,214,90,0.8); } }"}</style>
      Lv {f.level}
      <span style={{ width: 46, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.15)", overflow: "hidden", display: "inline-block" }}>
        <span style={{ display: "block", height: "100%", width: `${frac * 100}%`, background: "#ffd65a" }} />
      </span>
      {f.picks ? "Pick a perk!" : null}
    </button>
  );
}

// The farmer screen: level, perks you have, and (if you've got one to pick) three to choose from.
export function FarmerPanel({ world, myId, partnerId, nameOf = (x) => x, W, onClose }) {
  const f = farmerOf(world, myId);
  const p = partnerId ? farmerOf(world, partnerId) : null;
  return (
    <div data-farmerpanel style={{ position: "absolute", inset: 0, zIndex: 85, background: "rgba(10,8,20,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(640px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#1d1830", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 12, color: C.text }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ fontSize: 22, fontWeight: 900, flex: 1 }}>Farmer level {f.level}</div>
          <button onClick={onClose} style={{ padding: "6px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.06)", color: C.text, fontFamily: "inherit", fontWeight: 800, cursor: "pointer" }}>close</button>
        </div>
        <div>
          <div style={{ height: 10, borderRadius: 5, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><div style={{ height: "100%", width: `${Math.min(100, (f.xp / xpForLevel(f.level)) * 100)}%`, background: "#ffd65a" }} /></div>
          <div style={{ fontSize: 12, color: C.dim, marginTop: 4 }}>{Math.floor(f.xp)} / {xpForLevel(f.level)} XP to level {f.level + 1}. You get XP for almost everything: planting, harvesting, feeding, befriending, building, every game, expeditions coming home. A perk to pick every {PERK_EVERY} levels.</div>
        </div>
        {f.picks > 0 && f.offer && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#ffd65a" }}>Pick a perk{f.picks > 1 ? ` (${f.picks} to pick)` : ""}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
              {f.offer.map(k => (
                <button key={k} data-perk={k} disabled={!W.canAct} onClick={() => W.dispatch({ type: "perk_pick", perk: k, r: Math.random() })}
                  style={{ padding: 12, borderRadius: 12, cursor: "pointer", fontFamily: "inherit", background: "rgba(255,214,90,0.08)", border: "1px solid rgba(255,214,90,0.4)", color: C.text, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
                  <PerkBadge perk={k} size={48} />
                  <span style={{ fontWeight: 900, fontSize: 15 }}>{PERKS[k].name}</span>
                  <span style={{ fontSize: 12, color: C.dim }}>{PERKS[k].desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <div style={{ fontSize: 13, fontWeight: 900, marginBottom: 6 }}>Your perks{f.perks.length ? ` · ${f.perks.length}` : ""}</div>
          {f.perks.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {f.perks.map(k => (
                <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                  <PerkBadge perk={k} size={30} /><span><b>{PERKS[k].name}</b> <span style={{ color: C.dim }}>{PERKS[k].desc}</span></span>
                </div>
              ))}
            </div>
          ) : <div style={{ fontSize: 12, color: C.dim }}>None yet. Your first one comes at level {PERK_EVERY}.</div>}
        </div>
        {p && (
          <div style={{ fontSize: 12, color: C.dim, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {nameOf(partnerId)} is level {p.level}{p.perks.length ? ":" : "."} {p.perks.map(k => <span key={k} title={PERKS[k].desc} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><PerkBadge perk={k} size={20} />{PERKS[k].name}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}