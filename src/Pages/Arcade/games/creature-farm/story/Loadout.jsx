// src/Pages/Arcade/games/creature-farm/story/Loadout.jsx
//
// "Moves to bring": for each creature on your team, pick 2 of the moves its genes
// give it (each of its types: 1 gene = that type's 1st move, 2 genes = 1st + 2nd,
// 3+ genes = the first 3; a type's 2nd move opens at Fight 3, 3rd at Fight 5). Its
// super (its main type's, Fight 8) comes along on its own. Saved on the creature
// (farm action set_loadout): every battle uses the same picks.
import { battleBonus, isChampion } from "../battleBonus";
import React from "react";
import { C } from "../../../ui";
import { btn, Pic } from "../minis/MiniShell";
import { SMOVES, loadoutOf } from "./storySim";
import { isPure } from "../wilds/wildsSim";
import { SPECIES } from "../species";

export default function Loadout({ ids, world, W, myId }) {
  const team = ids.map(id => world.creatures?.[id]).filter(c => c && c.owner === String(myId));
  if (!team.length) return null;
  return (
    <div data-loadout style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontSize: 12, fontWeight: 900 }}>Moves to bring <span style={{ fontWeight: 600, color: C.dim }}>· pick 2 from the moves its genes give it (a type's 2nd move opens at Fight 3, its 3rd at Fight 5). Its super comes along on its own (it charges up in battle and works once; purebreds' hit 50% harder). Picks are used in every battle.</span></div>
      {team.map(c => {
        const L = loadoutOf(c);
        const toggle = (k) => {
          let next = L.picks.includes(k) ? L.picks.filter(x => x !== k) : [...L.picks, k];
          if (next.length > 2) next = [L.picks[0], k];                    // a 3rd pick swaps out the second
          W.dispatch({ type: "set_loadout", cid: c.id, moves: next });
        };
        return (
          <div key={c.id} data-loadout-for={c.id} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, width: 120, fontWeight: 800, fontSize: 12 }}><Pic c={c} size={24} />{c.name}{isChampion(c) && <svg width="12" height="12" viewBox="0 0 10 10" style={{ flex: "none" }}><title>Champion (Fight 10): its super starts half charged</title><path d="M5 0.6l1.3 2.9 3.1 0.3-2.4 2.1 0.7 3.1L5 7.4 2.3 9l0.7-3.1L0.6 3.8l3.1-0.3z" fill="#ffd65a" /></svg>}</span>
            {L.choices.map((m, i) => {
              const M = SMOVES[m.k], on = L.picks.includes(m.k);
              if (!M) return null;
              const newType = i === 0 || L.choices[i - 1].type !== m.type;
              return (
                <React.Fragment key={m.k}>
                {newType && L.choices.some(x => x.type !== m.type) && <span title={m.type} style={{ display: "inline-flex", marginLeft: i ? 6 : 0 }}><Pic c={{ species: m.type, traits: { hue: SPECIES[m.type]?.hue ?? 0 } }} size={18} /></span>}
                <button key={m.k} data-pick-move={m.k} disabled={!m.open || !W.canAct} title={`${M.desc}${m.open ? "" : ` (opens at Fight ${m.unlock})`}`} onClick={() => toggle(m.k)}
                  style={btn(on, { padding: "4px 9px", fontSize: 11, opacity: m.open ? 1 : 0.4 })}>
                  {M.name}{m.open ? "" : ` · Fight ${m.unlock}`}
                </button>
                </React.Fragment>
              );
            })}
            {L.supInfo && SMOVES[L.supInfo.k] && (
              <span title={SMOVES[L.supInfo.k].desc} style={{ fontSize: 11, fontWeight: 900, padding: "4px 9px", borderRadius: 10, border: `1px dashed ${L.sup ? "#ffd65a" : "rgba(255,255,255,0.2)"}`, color: L.sup ? "#ffd65a" : C.faint }}>
                Super: {SMOVES[L.supInfo.k].name}{isPure(c) ? " · Pure Power" : ""}{L.sup ? "" : ` · Fight ${L.supInfo.unlock}`}
              </span>
            )}
            {(() => { const B = battleBonus(c, ids.filter(id => id !== c.id), { world }); return B.parts.length ? <span data-boosts style={{ flexBasis: "100%", fontSize: 11, color: "#9ee6a8", paddingLeft: 124 }}>Helping in battle: {B.parts.join(" · ")}</span> : null; })()}
          </div>
        );
      })}
    </div>
  );
}