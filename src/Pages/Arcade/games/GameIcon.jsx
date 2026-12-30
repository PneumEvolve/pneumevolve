// src/Pages/Arcade/games/GameIcon.jsx
// A game's icon in the menus. `icon` in the registry can be a plain string
// (old emoji icons) or a component that draws itself — prefer drawn icons,
// emojis don't render the same on every computer.
import React, { useEffect, useRef } from "react";
import { drawCreature } from "./creature-farm/drawFarm";
import { drawSignpost } from "./creature-farm/drawFarm";
import { drawKnight, drawCreatureForm } from "./creature-crashers/drawCrashers";
import { drawCreatureIcon } from "./gatekeepers/drawBattle";

export default function GameIcon({ icon, size = 34 }) {
  if (!icon) return null;
  if (typeof icon === "string") return <span style={{ fontSize: size, lineHeight: 1 }}>{icon}</span>;
  const Comp = icon;
  return <Comp size={size} />;
}

function CanvasIcon({ size, draw }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    ctx.save(); ctx.scale(size / 64, size / 64); draw(ctx); ctx.restore();
  }, [size, draw]);
  return <canvas ref={ref} style={{ width: size, height: size, display: "inline-block", verticalAlign: "middle", flexShrink: 0 }} />;
}

// Creature Farm: two starters by the RUNS signpost.
const drawFarmIcon = (ctx) => {
  ctx.save(); ctx.translate(50, 40); ctx.scale(0.55, 0.55); drawSignpost(ctx, 0, 30, 0); ctx.restore();
  drawCreature(ctx, 20, 58, "mossling", { hue: 105, size: 0.75, personality: "bold" }, { face: 1, t: 1 });
  drawCreature(ctx, 40, 60, "emberpup", { hue: 18, size: 0.6, personality: "bold" }, { face: -1, t: 2 });
};
export function CreatureFarmIcon({ size = 34 }) { return <CanvasIcon size={size} draw={drawFarmIcon} />; }

// 3D Tester: a little shaded cube (top, left and right faces) with a blob on top.
const drawWalk3DIcon = (ctx) => {
  const cx = 32, cy = 34, w = 24, h = 13, d = 15;
  const face = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); };
  face([[cx, cy - h], [cx + w, cy], [cx, cy + h], [cx - w, cy]], "#7ee081");                    // top (grass)
  face([[cx - w, cy], [cx, cy + h], [cx, cy + h + d], [cx - w, cy + d]], "#8a5a34");             // left side
  face([[cx + w, cy], [cx, cy + h], [cx, cy + h + d], [cx + w, cy + d]], "#6b4426");             // right side
  // blob on top
  ctx.fillStyle = "#6fd3ff"; ctx.beginPath(); ctx.ellipse(cx, cy - 9, 10, 9.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e04848"; ctx.beginPath(); ctx.ellipse(cx, cy - 16, 8, 4.5, 0, Math.PI, 0); ctx.fill();   // cap
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx - 3.5, cy - 10, 2.5, 0, Math.PI * 2); ctx.arc(cx + 3.5, cy - 10, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1b1530"; ctx.beginPath(); ctx.arc(cx - 3.5, cy - 9.6, 1.3, 0, Math.PI * 2); ctx.arc(cx + 3.5, cy - 9.6, 1.3, 0, Math.PI * 2); ctx.fill();
};
export function Walk3DIcon({ size = 34 }) { return <CanvasIcon size={size} draw={drawWalk3DIcon} />; }

// Creature Crashers: a red knight with a wolf at its side.
const drawCrashersIcon = (ctx) => {
  ctx.save(); ctx.translate(44, 60); ctx.scale(0.42, 0.42); drawCreatureForm(ctx, "wolf", { f: -1, walk: 0, act: null }, 0, 0, 0.5, "#3d7be0"); ctx.restore();
  ctx.save(); ctx.translate(22, 62); ctx.scale(0.62, 0.62); drawKnight(ctx, { f: 1, walk: 0 }, 0, 0, 0, "#e2453c", { noStars: true }); ctx.restore();
};
export function CreatureCrashersIcon({ size = 34 }) { return <CanvasIcon size={size} draw={drawCrashersIcon} />; }

// Gatekeepers: a stone gate with a skeleton and a knight facing off in front of it.
const drawGatekeepersIcon = (ctx) => {
  ctx.fillStyle = "#6aaa4a"; ctx.beginPath(); ctx.ellipse(32, 58, 30, 6, 0, 0, Math.PI * 2); ctx.fill();          // grass
  ctx.fillStyle = "#8a8f9e"; ctx.fillRect(14, 14, 10, 44); ctx.fillRect(40, 14, 10, 44);                          // gate posts
  ctx.beginPath(); ctx.moveTo(14, 22); ctx.quadraticCurveTo(32, 2, 50, 22); ctx.lineTo(50, 14); ctx.quadraticCurveTo(32, -6, 14, 14); ctx.fill();   // arch
  ctx.fillStyle = "#2a2340"; ctx.beginPath(); ctx.moveTo(24, 58); ctx.lineTo(24, 26); ctx.quadraticCurveTo(32, 14, 40, 26); ctx.lineTo(40, 58); ctx.fill();   // dark doorway
  ctx.fillStyle = "#5f6472"; for (let y = 20; y < 58; y += 9) { ctx.fillRect(14, y, 10, 1.5); ctx.fillRect(40, y, 10, 1.5); }   // stone lines
  drawCreatureIcon(ctx, "skeleton", 15, 60, 0.95, 1);
  drawCreatureIcon(ctx, "knight", 47, 61, 0.5, -1);
};
export function GatekeepersIcon({ size = 34 }) { return <CanvasIcon size={size} draw={drawGatekeepersIcon} />; }