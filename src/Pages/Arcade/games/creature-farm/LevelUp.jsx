// src/Pages/Arcade/games/creature-farm/LevelUp.jsx
//
// The big "Level up!" moment: when a creature's Fight goes up from a run (or a
// fight at the Sparring Yard), this pops up over everything with the creature,
// its new level, and what it just unlocked (a new move to pick, its super,
// Champion). CreatureFarm spots the level-ups and passes them in.
//   ups: [{ cid, from, to }]
import React, { useEffect } from "react";
import { C } from "../../ui";
import { Portrait } from "./RanchPanel";
import { movePool, superOf } from "./wilds/wildsSim";
import { SMOVES } from "./story/storySim";
import { CHAMPION_FIGHT } from "./battleBonus";

// What opens between two Fight levels, in plain words.
export function unlocksBetween(c, from, to) {
  const out = [];
  for (let l = from + 1; l <= to; l++) {
    const fresh = movePool(c).filter(m => m.unlock === l).map(m => SMOVES[m.k]?.name).filter(Boolean);
    if (fresh.length) out.push(`New move${fresh.length > 1 ? "s" : ""} to pick: ${fresh.join(", ")}`);
    const sup = superOf(c);
    if (l === sup.unlock) out.push(`Super unlocked: ${SMOVES[sup.k]?.name || sup.k}${sup.pure ? " (Pure Power!)" : ""}`);
    if (l === CHAMPION_FIGHT) out.push("Champion! Its super starts every fight half charged");
  }
  return out;
}

const CSS = `
@keyframes cfLvlPop { 0% { transform: scale(0.6); opacity: 0 } 60% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1) } }
@keyframes cfLvlRay { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
@keyframes cfLvlBob { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
`;

export default function LevelUp({ ups, world, nameOf, myId, onClose }) {
  useEffect(() => { const id = setTimeout(onClose, 9000); return () => clearTimeout(id); }, [ups, onClose]);
  const list = ups.map(u => ({ ...u, c: world.creatures?.[u.cid] })).filter(u => u.c).slice(0, 4);
  if (!list.length) return null;
  return (
    <div data-levelup onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 95, display: "flex", alignItems: "center", justifyContent: "center", padding: 14, background: "rgba(8,6,20,0.55)" }}>
      <style>{CSS}</style>
      <div onClick={e => e.stopPropagation()} style={{ position: "relative", width: "min(520px, 100%)", borderRadius: 22, padding: "18px 16px 14px", overflow: "hidden",
        background: "linear-gradient(180deg, #3a2a10 0%, #1e1630 70%)", border: "2px solid #ffd65a", boxShadow: "0 0 40px rgba(255,214,90,0.45)", color: C.text, animation: "cfLvlPop 0.45s ease-out", textAlign: "center" }}>
        {/* light rays behind the title */}
        <svg width="420" height="420" viewBox="-210 -210 420 420" style={{ position: "absolute", left: "50%", top: -150, marginLeft: -210, opacity: 0.18, animation: "cfLvlRay 14s linear infinite", pointerEvents: "none" }}>
          {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0 L-18 -210 L18 -210 Z" fill="#ffd65a" transform={`rotate(${i * 30})`} />)}
        </svg>
        <div style={{ position: "relative", fontSize: 30, fontWeight: 900, color: "#ffd65a", letterSpacing: "0.02em", textShadow: "0 2px 0 #6a4a00" }}>Level up!</div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
          {list.map(u => {
            const lines = unlocksBetween(u.c, u.from, u.to);
            const theirs = u.c.owner && String(u.c.owner) !== String(myId);
            return (
              <div key={u.cid} data-levelup-for={u.cid} style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, borderRadius: 16, background: "rgba(255,255,255,0.06)", textAlign: "left" }}>
                <div style={{ animation: "cfLvlBob 1.2s ease-in-out infinite", flex: "none" }}><Portrait species={u.c.species} traits={u.c.traits} size={64} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 900 }}>{u.c.name}{theirs ? <span style={{ fontSize: 12, color: C.dim, fontWeight: 700 }}> ({nameOf ? nameOf(u.c.owner) : "partner"}'s)</span> : null}</div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: "#ffd65a" }}>Fight {u.from} <span style={{ color: C.dim }}>to</span> {u.to}</div>
                  {lines.map((l, k) => <div key={k} style={{ fontSize: 13, fontWeight: 800, color: "#9ee6a8" }}>{l}</div>)}
                  {!lines.length && <div style={{ fontSize: 12, color: C.dim }}>Stronger in every battle: more health and harder hits.</div>}
                </div>
              </div>
            );
          })}
          {ups.length > list.length && <div style={{ fontSize: 12, color: C.dim }}>…and {ups.length - list.length} more!</div>}
        </div>
        <button data-levelup-ok onClick={onClose} style={{ position: "relative", marginTop: 12, padding: "10px 26px", borderRadius: 14, border: "none", background: "#ffd65a", color: "#2a1d00", fontWeight: 900, fontSize: 16, cursor: "pointer", fontFamily: "inherit" }}>Awesome!</button>
      </div>
    </div>
  );
}