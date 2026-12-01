// src/Pages/Arcade/games/creature-farm/BattleCard.jsx
//
// A creature's Battle Card: the same everywhere (its farm menu, its Ranch page).
//   big Fight number · the Fight ladder (1, 3, 5, 8, 10 Champion) with where it is ·
//   the 2 moves it brings + its super · everything helping it in battle right now.
// battleLine(c) is the one-line version every team picker uses.
import React from "react";
import { C } from "../../ui";
import { SMOVES, loadoutOf } from "./story/storySim";
import { superOf } from "./wilds/wildsSim";
import { roleOf } from "./expeditions/expeditionSim";
import { battleBonus, FIGHT_LADDER, CHAMPION_FIGHT, isChampion } from "./battleBonus";

const fightOf = (c) => c?.skills?.fight || 1;
// "Tank · Fight 6 · Shell Up + Rock Toss · super at Fight 8"
export function battleLine(c, extra = "") {
  const L = loadoutOf(c), sup = superOf(c);
  const moves = L.picks.map(k => SMOVES[k]?.name).filter(Boolean).join(" + ") || "just Attack";
  const s = L.sup ? ` + super ${SMOVES[L.sup].name}` : SMOVES[sup.k] ? ` · super at Fight ${sup.unlock}` : "";
  return `${roleOf(c)} · Fight ${fightOf(c)}${isChampion(c) ? " Champion" : ""}${extra ? ` · ${extra}` : ""} · ${moves}${s}`;
}

const Star = ({ size = 12 }) => <svg width={size} height={size} viewBox="0 0 10 10" style={{ flex: "none" }}><path d="M5 0.6l1.3 2.9 3.1 0.3-2.4 2.1 0.7 3.1L5 7.4 2.3 9l0.7-3.1L0.6 3.8l3.1-0.3z" fill="#ffd65a" /></svg>;

// mates: ids of its teammates (for friend bonuses), if it's on a team
export default function BattleCard({ c, world, mates = [], compact = false }) {
  if (!c) return null;
  const f = fightOf(c), L = loadoutOf(c), sup = superOf(c), B = battleBonus(c, mates, { world });
  const next = FIGHT_LADDER.find(s => s.lvl > f);
  return (
    <div data-battlecard style={{ display: "flex", gap: 12, alignItems: "stretch", padding: 10, borderRadius: 14, background: "rgba(255,255,255,0.05)", border: `1px solid ${isChampion(c) ? "#ffd65a" : "rgba(255,255,255,0.12)"}` }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minWidth: 62, borderRadius: 12, background: isChampion(c) ? "rgba(255,214,90,0.18)" : "rgba(255,255,255,0.05)", padding: "4px 6px" }}>
        <span style={{ fontSize: 10, fontWeight: 900, color: C.dim, letterSpacing: "0.08em" }}>FIGHT</span>
        <span style={{ fontSize: 30, fontWeight: 900, lineHeight: 1, color: isChampion(c) ? "#ffd65a" : C.text }}>{f}</span>
        {isChampion(c) ? <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: 900, color: "#ffd65a" }}><Star size={10} />CHAMPION</span>
          : <span style={{ fontSize: 10, color: C.dim, fontWeight: 700 }}>{roleOf(c)}</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {/* the ladder */}
        <div style={{ display: "flex", alignItems: "center", gap: 3 }} title={FIGHT_LADDER.map(s => `Fight ${s.lvl}: ${s.text}`).join("\n")}>
          {FIGHT_LADDER.map((s, k) => {
            const on = f >= s.lvl;
            return (
              <React.Fragment key={s.lvl}>
                {k > 0 && <span style={{ flex: 1, height: 3, borderRadius: 2, background: on ? "#8ee69a" : "rgba(255,255,255,0.1)" }} />}
                <span style={{ width: 22, height: 22, borderRadius: 11, display: "grid", placeItems: "center", fontSize: 10, fontWeight: 900,
                  background: on ? (s.lvl >= CHAMPION_FIGHT ? "#ffd65a" : "#8ee69a") : "rgba(255,255,255,0.08)", color: on ? "#1a2a10" : C.faint }}>{s.lvl}</span>
              </React.Fragment>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: C.dim }}>{next ? `Next: Fight ${next.lvl} · ${next.text}` : "Every move open. A true Champion!"}</div>
        {/* what it brings */}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {L.picks.map(k => <span key={k} title={SMOVES[k]?.desc} style={{ fontSize: 11, fontWeight: 900, padding: "3px 8px", borderRadius: 9, background: "rgba(126,224,129,0.16)", color: "#9ee6a8" }}>{SMOVES[k]?.name}</span>)}
          {SMOVES[sup.k] && <span title={SMOVES[sup.k].desc} style={{ fontSize: 11, fontWeight: 900, padding: "3px 8px", borderRadius: 9, border: `1px dashed ${sup.open ? "#ffd65a" : "rgba(255,255,255,0.2)"}`, color: sup.open ? "#ffd65a" : C.faint }}>
            Super: {SMOVES[sup.k].name}{sup.pure ? " · Pure Power" : ""}{sup.open ? "" : ` · Fight ${sup.unlock}`}</span>}
        </div>
        {!compact && (B.parts.length
          ? <div data-boosts style={{ fontSize: 11, color: "#9ee6a8" }}>Helping in battle: {B.parts.join(" · ")}</div>
          : <div style={{ fontSize: 11, color: C.faint }}>Nothing extra helping yet. Hats, a best friend on the team, or being golden all help in every battle.</div>)}
      </div>
    </div>
  );
}