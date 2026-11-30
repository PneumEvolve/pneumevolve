// src/Pages/Arcade/games/creature-farm/minis/TeamPicker.jsx
//
// The team picker used by the Wilds and the Gauntlet lobbies:
//   [Pick best team]  fills every slot with the best line-up
//   slot cards        tap one to open a list (best first) and tap a creature to
//                     put it there (if it's already in the team, they swap places)
// So: tap "Pick best team", then swap out just the one you want to change.
// The caller decides what "best" means and how to describe each creature.

import React, { useState } from "react";
import { C } from "../../../ui";
import { btn, Pic, FavStar, starFor } from "./MiniShell";
import { favFirst } from "../favorites";
import MoveFilter, { withMove } from "./MoveFilter";
import { ABILITIES } from "../wilds/wildsSim";
import { leagueOf } from "../league/league";

// n: slots · picks: chosen ids · list: creatures you can choose (sorted best first)
// taken: ids the other player has · onSet(ids): new picks · best(): the best ids
// sub(c): a short line under the name · busy: can't change right now
// world / W / myId (optional): show favorite stars and put favorites first.
export default function TeamPicker({ n, picks, list: list0, taken = [], onSet, best, sub = () => "", busy = false, label = "Team", world, W, myId }) {
  const [open, setOpen] = useState(null);
  const [move, setMove] = useState(null);             // "Find by move": only creatures with this move
  const { favs, star } = starFor(world, W, myId);
  const list = favFirst(list0, favs);
  const slots = Array.from({ length: n }, (_, i) => picks[i] || null);
  const byId = (id) => list.find(c => c.id === id);
  const put = (slot, id) => {
    const next = slots.slice();
    const was = next.indexOf(id);
    if (was >= 0) next[was] = next[slot];               // already in the team: swap places
    next[slot] = id;
    onSet(next.filter(Boolean));
    setOpen(null);
  };
  const clear = (slot) => { const next = slots.slice(); next[slot] = null; onSet(next.filter(Boolean)); setOpen(null); };
  const fill = () => { onSet(best().slice(0, n)); setOpen(null); };
  // your Sparring League teams fit any 4-creature team: one tap picks the whole team
  const teams = n === 4 && world && myId != null
    ? leagueOf(world).teams.filter(t => t.by === String(myId) && t.cids.length === 4 && t.cids.every(id => list0.some(c => c.id === id) && !taken.includes(id)))
    : [];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <b style={{ fontSize: 13 }}>{label} · {picks.length}/{n}</b>
        <button data-best disabled={busy || !list.length} onClick={fill} style={btn(true, { padding: "6px 12px", fontSize: 12 })}>Pick best team</button>
        <span style={{ fontSize: 11, color: C.dim }}>{favs.size ? "Picks from your favorites first. " : ""}Tap a spot to swap someone in. Tap a star to make a favorite.</span>
      </div>
      {teams.length > 0 && (
        <div data-use-teams style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: C.dim }}>Your sparring teams:</span>
          {teams.map(t => {
            const on = t.cids.every(id => picks.includes(id)) && picks.length === 4;
            return <button key={t.id} data-use-team={t.id} disabled={busy} onClick={() => { onSet(t.cids.slice()); setOpen(null); }} style={btn(on, { padding: "4px 10px", fontSize: 11 })}>{t.name}</button>;
          })}
        </div>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {slots.map((id, i) => {
          const c = id && byId(id);
          return (
            <button key={i} data-slot={i} disabled={busy} onClick={() => setOpen(open === i ? null : i)}
              style={btn(open === i, { padding: 6, width: 140, minHeight: 78, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, fontSize: 11, borderStyle: c ? "solid" : "dashed" })}>
              {c ? <>
                <Pic c={c} size={34} />
                <span style={{ fontWeight: 900, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 2 }}>{c.name}<FavStar size={13} {...star(c.id)} /></span>
                <span style={{ fontWeight: 700, opacity: 0.8, textAlign: "center" }}>{sub(c)}</span>
              </> : <span style={{ opacity: 0.7 }}>Empty: tap to add</span>}
            </button>
          );
        })}
      </div>
      <MoveFilter list={list} move={move} onChange={(k) => {
        setMove(k);
        if (k && open == null) { const empty = slots.indexOf(null); setOpen(empty >= 0 ? empty : 0); }   // picking a move opens a spot to fill
      }} />
      {open != null && (
        <div data-swaplist style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 8, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 12, fontWeight: 800 }}>Who goes here? ({favs.size ? "favorites first, then best" : "best first"}){move ? <span style={{ color: "#c9a7ff" }}> · only ones with {ABILITIES[move].name}</span> : null}</div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", maxHeight: 240, overflowY: "auto" }}>
            {withMove(list, move).map(c => {
              const here = slots[open] === c.id, inTeam = slots.includes(c.id), theirs = taken.includes(c.id);
              return (
                <button key={c.id} data-swap={c.id} disabled={theirs} onClick={() => put(open, c.id)}
                  style={btn(here, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5, opacity: theirs ? 0.35 : inTeam && !here ? 0.6 : 1 })}>
                  <Pic c={c} size={24} />
                  <span style={{ textAlign: "left" }}>
                    <span style={{ display: "block", fontWeight: 900 }}>{c.name}{c.traits?.rare ? " (gold)" : ""}{theirs ? " · theirs" : inTeam && !here ? " · in team" : ""}</span>
                    <span style={{ display: "block", fontWeight: 700, opacity: 0.8 }}>{sub(c)}</span>
                  </span>
                  <FavStar size={14} {...star(c.id)} />
                </button>
              );
            })}
          </div>
          {slots[open] && <button onClick={() => clear(open)} style={btn(false, { alignSelf: "flex-start", padding: "4px 10px", fontSize: 11 })}>Leave this spot empty</button>}
        </div>
      )}
    </div>
  );
}