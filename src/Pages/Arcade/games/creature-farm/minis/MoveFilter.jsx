// src/Pages/Arcade/games/creature-farm/minis/MoveFilter.jsx
//
// "Find by move" for team pickers: a fold-out row of the moves your creatures
// know (each type's first move first: Shell Up, Splash Heal, Flame Burst …).
// Tap one and the list only shows creatures that have it unlocked; tap again to
// clear. Use with withMove(list, move).
import React, { useState } from "react";
import { C } from "../../../ui";
import { movesFor, ABILITIES, TYPE_MOVES } from "../wilds/wildsSim";

export const hasMove = (c, k) => movesFor(c).some(m => m.k === k && m.open);
export const withMove = (list, k) => (k ? list.filter(c => hasMove(c, k)) : list);
const RANK = Object.fromEntries(Object.values(TYPE_MOVES).flatMap(ms => ms.map((k, i) => [k, i])));

export default function MoveFilter({ list, move, onChange, compact = false }) {
  const [open, setOpen] = useState(!!move);
  const counts = {};
  for (const c of list) for (const m of movesFor(c)) if (m.open) counts[m.k] = (counts[m.k] || 0) + 1;
  const keys = Object.keys(counts).filter(k => ABILITIES[k]).sort((a, b) => (RANK[a] ?? 9) - (RANK[b] ?? 9) || (ABILITIES[a].name).localeCompare(ABILITIES[b].name));
  if (!keys.length) return null;
  const chip = (on) => ({
    padding: "3px 8px", borderRadius: 999, fontSize: 11, fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
    border: on ? "none" : "1px solid rgba(255,255,255,0.16)", background: on ? "#c9a7ff" : "rgba(255,255,255,0.05)", color: on ? "#1e0f33" : C.text,
    display: "inline-flex", alignItems: "center", gap: 4,
  });
  return (
    <div data-movefilter style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <button data-movefilter-toggle onClick={() => setOpen(v => !v)} style={{ ...chip(false), padding: "4px 10px" }}>
          <svg width="10" height="10" viewBox="0 0 12 12" style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          Find by move
        </button>
        {move && <button onClick={() => onChange(null)} style={chip(true)}>{ABILITIES[move]?.name} ×</button>}
        {move && !compact && <span style={{ fontSize: 11, color: C.dim }}>{withMove(list, move).length} with it</span>}
      </div>
      {open && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {keys.map(k => (
            <button key={k} data-move={k} title={ABILITIES[k].desc} onClick={() => onChange(move === k ? null : k)} style={chip(move === k)}>
              {ABILITIES[k].name}<span style={{ opacity: 0.6 }}>{counts[k]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}