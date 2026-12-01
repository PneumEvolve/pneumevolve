// src/Pages/Arcade/games/creature-farm/ReadyBadge.jsx
//
// "Is my team ready for this?" The same coloured badge on every battle:
//   green   your team's average Fight is at least what it's meant for
//   yellow  1–2 levels short: a tough fight, but you might win
//   red     3+ levels short: train first
// team: creatures (or nothing yet) · forFight: the Fight level it's meant for.
import React from "react";

export const teamFight = (team) => {
  const cs = (team || []).filter(Boolean);
  return cs.length ? cs.reduce((n, c) => n + (c.skills?.fight || c.lvl || 1), 0) / cs.length : 0;
};
export function readiness(team, forFight) {
  const cs = (team || []).filter(Boolean);
  if (!cs.length) return { level: "none", color: "#9a93b0", bg: "rgba(255,255,255,0.08)", text: `for Fight ${forFight}`, short: `Fight ${forFight}` };
  const avg = teamFight(cs), gap = forFight - avg;
  const t = Math.round(avg * 10) / 10;
  if (gap <= 0.25) return { level: "go", color: "#1d4a22", bg: "#8ee69a", text: `Ready! Your team: Fight ${t} · this is for Fight ${forFight}`, short: "Ready!" };
  if (gap <= 2.25) return { level: "close", color: "#4a3200", bg: "#ffcf5a", text: `A bit tough. Your team: Fight ${t} · this is for Fight ${forFight}`, short: "A bit tough" };
  return { level: "hard", color: "#4a0e14", bg: "#ff8a8a", text: `Too tough: train first. Your team: Fight ${t} · this is for Fight ${forFight}`, short: "Too tough" };
}

export default function ReadyBadge({ team, forFight, compact = false, style }) {
  const r = readiness(team, forFight);
  return (
    <span data-ready={r.level} title={r.text} style={{
      display: "inline-flex", alignItems: "center", gap: 5, padding: compact ? "1px 7px" : "4px 10px", borderRadius: 999,
      fontSize: compact ? 10 : 12, fontWeight: 900, background: r.bg, color: r.color, whiteSpace: compact ? "nowrap" : "normal", ...style,
    }}>
      <svg width={compact ? 8 : 10} height={compact ? 8 : 10} viewBox="0 0 10 10" style={{ flex: "none" }}>
        {r.level === "go" ? <path d="M1.5 5.2l2.3 2.3L8.5 2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          : r.level === "hard" ? <path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            : <circle cx="5" cy="5" r="3.2" fill="currentColor" />}
      </svg>
      {compact ? (r.level === "none" ? r.short : `${r.short} · Fight ${forFight}`) : r.text}
    </span>
  );
}