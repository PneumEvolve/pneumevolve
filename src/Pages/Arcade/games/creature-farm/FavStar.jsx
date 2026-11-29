// src/Pages/Arcade/games/creature-farm/FavStar.jsx
// The favorite star (drawn as SVG, no emoji). See favorites.js.
import React from "react";

// A little star you can tap to make a creature a favorite (works inside other buttons).
export default function FavStar({ on, onToggle, size = 16, title }) {
  const tap = (e) => { e.stopPropagation(); e.preventDefault(); onToggle?.(); };
  return (
    <span role="button" aria-label={on ? "Unfavorite" : "Favorite"} title={title || (on ? "Favorite (tap to remove)" : "Tap to make a favorite")} data-fav={on ? "on" : "off"}
      onClick={tap} onPointerDown={(e) => e.stopPropagation()} style={{ display: "inline-flex", cursor: onToggle ? "pointer" : "default", padding: 2, flex: "none", lineHeight: 0 }}>
      <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2l2.9 6.5 7.1.7-5.3 4.8 1.5 7-6.2-3.6L5.8 21l1.5-7L2 9.2l7.1-.7z" fill={on ? "#ff9f1a" : "none"} stroke={on ? "#9a6a06" : "rgba(255,255,255,0.45)"} strokeWidth="2" strokeLinejoin="round" /></svg>
    </span>
  );
}