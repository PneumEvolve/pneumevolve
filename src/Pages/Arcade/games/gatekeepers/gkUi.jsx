// Gatekeepers: little screen pieces shared by every screen (buttons, creature pictures, money).
import React, { useEffect, useRef } from "react";
import { C } from "../../ui";
import { CREATURES, RES } from "./gkData";
import { drawCreatureFit } from "./drawBattle";

export const FONT = "ui-rounded, 'Nunito', system-ui, sans-serif";

// a creature, drawn to fit a size x size box
export function Pic({ type, size = 48, f = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    if (CREATURES[type]) drawCreatureFit(ctx, type, size, size, f);
  }, [type, size, f]);
  return <canvas ref={ref} style={{ width: size, height: size, flexShrink: 0 }} />;
}

export const btn = (on = true, extra = {}) => ({
  padding: "10px 14px", borderRadius: 12, fontWeight: 800, fontSize: 14, fontFamily: "inherit", cursor: on ? "pointer" : "default",
  background: on ? C.accent : "rgba(255,255,255,0.06)", color: on ? "#1a1300" : C.dim, border: on ? "none" : `1px solid ${C.border}`, ...extra,
});
export const ghostBtn = (extra = {}) => ({ padding: "8px 12px", borderRadius: 10, fontWeight: 700, fontSize: 13, fontFamily: "inherit", cursor: "pointer", background: "transparent", color: C.dim, border: `1px solid ${C.border}`, ...extra });
export const panel = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 14 };

// a resource: a little drawn coin / log / rock, then the amount
export function ResIcon({ r, size = 12 }) {
  if (r === "wood") return <span style={{ width: size + 2, height: size * 0.7, borderRadius: size, background: RES.wood.color, boxShadow: "inset 3px 0 0 #e0b070", display: "inline-block" }} />;
  if (r === "stone") return <span style={{ width: size, height: size * 0.8, borderRadius: "40% 50% 35% 45%", background: RES.stone.color, boxShadow: "inset -2px -2px 0 #7a7e88", display: "inline-block" }} />;
  return <span style={{ width: size, height: size, borderRadius: "50%", background: "#ffcc4d", boxShadow: "inset -2px -2px 0 #c8962a", display: "inline-block" }} />;
}
export function Res({ r = "gold", n, bad = false }) {
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 900, color: bad ? "#ff8a95" : r === "gold" ? "#ffd65a" : r === "wood" ? "#e0b070" : "#d0d4dc" }}><ResIcon r={r} />{n}</span>;
}
export const Gold = ({ n }) => <Res r="gold" n={n} />;
export function Cost({ cost, have }) {
  return <span style={{ display: "inline-flex", gap: 10, flexWrap: "wrap" }}>{Object.entries(cost).filter(([, n]) => n > 0).map(([r, n]) => <Res key={r} r={r} n={n} bad={have && (have[r] || 0) < n} />)}{!Object.values(cost).some(n => n > 0) && <span style={{ color: C.dim }}>free</span>}</span>;
}

// an army as a row of little pictures with counts
export function ArmyRow({ army, size = 36, f = 1, empty = "nobody" }) {
  const types = Object.keys(army || {}).filter(t => army[t] > 0).sort((a, b) => CREATURES[a].power - CREATURES[b].power);
  if (!types.length) return <span style={{ color: C.dim, fontSize: 13 }}>{empty}</span>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {types.map(t => (
        <div key={t} title={CREATURES[t].name} style={{ display: "flex", alignItems: "center", gap: 2, padding: "2px 8px 2px 2px", borderRadius: 10, background: "rgba(255,255,255,0.05)" }}>
          <Pic type={t} size={size} f={f} /><span style={{ fontWeight: 800, fontSize: 13 }}>{army[t]}</span>
        </div>
      ))}
    </div>
  );
}

// a box in the middle of the screen
export function Modal({ children, onClose, width = 460 }) {
  return (
    <div onPointerDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      style={{ position: "fixed", inset: 0, background: "rgba(10,8,20,0.66)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 40, fontFamily: FONT }}>
      <div style={{ ...panel, background: "#1a1630", maxWidth: width, width: "100%", maxHeight: "86svh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, color: C.text }}>
        {children}
      </div>
    </div>
  );
}