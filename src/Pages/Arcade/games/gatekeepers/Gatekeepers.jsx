// Gatekeepers: the game. Bash & Dad's own Heroes-style adventure.
//
// Pick a side, then explore the map with your hero: grab chests, win mines and camps from their
// guards, build up your town and recruit a bigger army. Every level ends at a gate guarded by
// the Gatekeeper; beat it to reach the next, tougher level (and a new town to win).
// In this version each player has their own world (saved on their account). Co-op comes next.
//
// Files:
//   gkData.js        all the numbers (creatures, spells, buildings, mines, costs)
//   maps.js          HAND-MADE MAPS (type them with letters!)
//   mapGen.js        makes each level's map
//   world.js         the overworld rules (walking, days, towns, fights)
//   battleSim.js     the battle rules        drawBattle.js / drawWorld.js   the drawing
//   WorldScreen.jsx, TownScreen.jsx, BattleScreen.jsx, gkUi.jsx           the screens
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeSave } from "../../net/useArcadeSave";
import { C } from "../../ui";
import { unlockSfx } from "../walk-3d/sfx";
import { FACTIONS, MINES, DENS, ids, spellsFor } from "./gkData";
import { newWorld, cloneWorld, upgradeSave, afterBattle, guardOf, hasMageTower, WORLD_V } from "./world";
import WorldScreen, { battleName } from "./WorldScreen";
import TownScreen from "./TownScreen";
import Battle from "./BattleScreen";
import { Pic, btn, ghostBtn, panel, FONT } from "./gkUi";

const DEFAULTS = { faction: null, world: null };

export default function Gatekeepers({ onLeave }) {
  const { data: save, update, loaded } = useArcadeSave("gatekeepers", DEFAULTS);
  const [screen, setScreen] = useState({ k: "world" });   // world | town (tid) | battle (obj)
  const [toasts, setToasts] = useState([]);
  const worldRef = useRef(save.world);
  worldRef.current = save.world;
  if (typeof window !== "undefined") window.__gkWorld = worldRef;     // handy for poking at from the browser console

  useEffect(() => {
    const unlock = () => unlockSfx();
    window.addEventListener("pointerdown", unlock); window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);

  // a save from the first test (the battle camp) gets turned into a world, keeping its army and gold
  const needsUpgrade = loaded && save.faction && save.world?.v !== WORLD_V;
  useEffect(() => { if (needsUpgrade) { const up = upgradeSave(save); if (up) update(up); } }, [needsUpgrade]);   // eslint-disable-line react-hooks/exhaustive-deps

  // change the world: copy it, let fn change the copy, save it. Returns what fn returned.
  const act = useCallback((fn) => {
    const w = cloneWorld(worldRef.current);
    const r = fn(w);
    worldRef.current = w;
    update({ world: w });
    return r;
  }, [update]);
  const toast = useCallback((text, tone = "info") => {
    if (!text) return;
    const id = Math.random();
    setToasts(ts => [...ts.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 5000);
  }, []);

  if (!loaded && !save.faction) return <Loading />;
  if (!save.faction) {
    return <FactionPick onLeave={onLeave} onPick={(f) => update({ faction: f, world: newWorld(f, FACTIONS[f].start) })} />;
  }
  const w = save.world;
  if (!w || w.v !== WORLD_V) return <Loading />;

  let body;
  if (screen.k === "battle") {
    const o = screen.obj, guard = guardOf(w, w.hero.lv, o);
    body = (
      <Battle key={screen.key} foe={{ name: battleName(o, guard), army: guard }} army={w.hero.army} faction={w.faction}
        spells={spellsFor(w.faction, hasMageTower(w))} prize={prizeText(o)}
        onDone={(result) => {
          const r = act(wr => afterBattle(wr, o, result));
          toast(r.text, result.winner === 0 ? "good" : "warn");
          setScreen({ k: "world" });
        }} />
    );
  } else if (screen.k === "town") {
    body = <TownScreen w={w} act={act} tid={screen.tid} onClose={() => setScreen({ k: "world" })} onSwitch={(tid) => setScreen({ k: "town", tid })} />;
  } else {
    body = (
      <WorldScreen w={w} wref={worldRef} act={act} toast={toast} onLeave={onLeave}
        onTown={(tid) => setScreen({ k: "town", tid })}
        onFight={(obj) => setScreen({ k: "battle", obj, key: Date.now() })}
        onNewGame={() => { if (window.confirm("Start a brand new world? Your hero, towns and army start over.")) { update({ faction: null, world: null }); setScreen({ k: "world" }); } }} />
    );
  }
  return (
    <>
      {body}
      <Toasts toasts={toasts} />
    </>
  );
}

function prizeText(o) {
  if (o.kind === "mine") return `The ${MINES[o.mine].name} is yours!`;
  if (o.kind === "den") return `The ${DENS[o.den].name} is yours!`;
  if (o.kind === "camp") return `+${o.gold} gold`;
  if (o.kind === "townsite") return "A new town is yours!";
  if (o.kind === "gate") return "The gate is open!";
  return "";
}

function Toasts({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div style={{ position: "fixed", left: 0, right: 0, top: 120, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, zIndex: 60, pointerEvents: "none", fontFamily: FONT }}>
      {toasts.map(t => (
        <div key={t.id} style={{ maxWidth: 560, margin: "0 12px", padding: "8px 14px", borderRadius: 12, fontWeight: 800, fontSize: 14, background: "rgba(26,22,48,0.95)", color: C.text,
          border: `2px solid ${t.tone === "good" ? "#7ee081" : t.tone === "warn" ? "#ffa04a" : C.border}` }}>{t.text}</div>
      ))}
    </div>
  );
}

function Loading() {
  return <div style={{ minHeight: "100svh", background: C.bg, color: C.dim, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif" }}>loading your world…</div>;
}

// ── Pick a side (first time) ─────────────────────────────────────────────────
function FactionPick({ onPick, onLeave }) {
  return (
    <div style={{ minHeight: "100svh", background: C.bg, color: C.text, fontFamily: FONT, padding: "56px 16px 24px", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{ fontSize: 30, fontWeight: 900 }}>Gatekeepers</div>
      <div style={{ color: C.dim, textAlign: "center", maxWidth: 560 }}>Pick your side. Your hero starts with a small army and a town to build up.</div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {Object.entries(FACTIONS).map(([id, F]) => (
          <div key={id} style={{ ...panel, width: 320, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: F.color }}>{F.name}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>{ids(id).map(t => <Pic key={t} type={t} size={48} />)}</div>
            <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.45, flex: 1 }}>{F.blurb}</div>
            <button data-faction={id} onClick={() => onPick(id)} style={btn(true)}>Play as {F.name}</button>
          </div>
        ))}
      </div>
      <button onClick={onLeave} style={ghostBtn()}>← back to rooms</button>
    </div>
  );
}