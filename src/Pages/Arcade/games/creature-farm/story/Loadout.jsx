// src/Pages/Arcade/games/creature-farm/story/Loadout.jsx
//
// "Moves to bring": for each creature on your team, pick 2 of its first 3 moves
// (the 3rd opens at Fight 5). Its 4th move is its super (Fight 8): it charges up
// during a battle and can be used once. Saved on the creature (farm action
// set_loadout), so Story, Skirmish and the Sparring League all use it.
import React from "react";
import { C } from "../../../ui";
import { btn, Pic } from "../minis/MiniShell";
import { SMOVES, loadoutOf } from "./storySim";

export default function Loadout({ ids, world, W, myId }) {
  const team = ids.map(id => world.creatures?.[id]).filter(c => c && c.owner === String(myId));
  if (!team.length) return null;
  return (
    <div data-loadout style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontSize: 12, fontWeight: 900 }}>Moves to bring <span style={{ fontWeight: 600, color: C.dim }}>· pick 2 (the 3rd move opens at Fight 5). The 4th is a super: it charges up in battle and works once.</span></div>
      {team.map(c => {
        const L = loadoutOf(c);
        const toggle = (k) => {
          let next = L.picks.includes(k) ? L.picks.filter(x => x !== k) : [...L.picks, k];
          if (next.length > 2) next = [L.picks[0], k];                    // a 3rd pick swaps out the second
          W.dispatch({ type: "set_loadout", cid: c.id, moves: next });
        };
        return (
          <div key={c.id} data-loadout-for={c.id} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, width: 120, fontWeight: 800, fontSize: 12 }}><Pic c={c} size={24} />{c.name}</span>
            {L.choices.map(m => {
              const M = SMOVES[m.k], on = L.picks.includes(m.k);
              if (!M) return null;
              return (
                <button key={m.k} data-pick-move={m.k} disabled={!m.open || !W.canAct} title={`${M.desc}${m.open ? "" : ` (opens at Fight ${m.unlock})`}`} onClick={() => toggle(m.k)}
                  style={btn(on, { padding: "4px 9px", fontSize: 11, opacity: m.open ? 1 : 0.4 })}>
                  {M.name}{m.open ? "" : ` · Fight ${m.unlock}`}
                </button>
              );
            })}
            {L.supInfo && SMOVES[L.supInfo.k] && (
              <span title={SMOVES[L.supInfo.k].desc} style={{ fontSize: 11, fontWeight: 900, padding: "4px 9px", borderRadius: 10, border: `1px dashed ${L.sup ? "#ffd65a" : "rgba(255,255,255,0.2)"}`, color: L.sup ? "#ffd65a" : C.faint }}>
                Super: {SMOVES[L.supInfo.k].name}{L.sup ? "" : ` · Fight ${L.supInfo.unlock}`}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}