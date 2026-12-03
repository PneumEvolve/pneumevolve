// src/Pages/Arcade/games/creature-farm/squads/FrontierRun.jsx
//
// The Frontier: the hex map around your farm. Tap a tile to see what you can do there:
//   your tile     who's holding it, its defense vs the goop attack next turn, add or remove holders
//   free tile     (level 0, next to your land) send someone to hold it
//   goop tile     pick that many squads and fight (a Squad Battle at that level)
// Top bar: turn, nests left, squads ready, "Cover threats", "End turn".
// Rules: frontier.js · fights: battleSim.js (tileRules)
import React, { useCallback, useMemo, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic } from "../minis/MiniShell";
import { speciesName, deckOf } from "./squads";
import { newBattle, tileRules, GOOP_CARDS, TERRAIN } from "./battleSim";
import { BattleScreen, DeckScreen, GoopPic, Tag } from "./SquadBattle";
import * as FR from "./frontier";
import { ITEMS } from "../ranch";
import { ItemIcon } from "../RanchPanel";

const SQ3 = Math.sqrt(3), S = 34;
const center = (k) => { const [q, r] = FR.parse(k); return { x: S * SQ3 * (q + r / 2), y: S * 1.5 * r }; };
const hexPath = (x, y, s = S - 1.5) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`; }).join(" ");
const goopFill = (lv) => `hsl(275, ${30 + lv * 6}%, ${42 - lv * 3.2}%)`;

export default function FrontierRun({ world, W, myId, onExit }) {
  const m = world.frontier?.[String(myId)] || null;
  const [screen, setScreen] = useState("map");
  const [sel, setSel] = useState(null);
  const stRef = useRef(null), fightRef = useRef(null);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick(n => n + 1), []);
  const sentRef = useRef(false);

  const startFight = (k) => {
    const rested = new Set(FR.restedSquads(world, m, myId).map(s => s.id));
    const deck = deckOf(world, myId).filter(s => rested.has(s.id));
    stRef.current = newBattle(world, myId, "normal", Math.floor(Math.random() * 1e9), deck, m.tiles[k].lv, m.tiles[k].ter || "plain");
    stRef.current.b.shrine = FR.shrinesHeld(m);
    fightRef.current = { key: k };
    sentRef.current = false;
    setScreen("fight");
  };
  const sendFight = useCallback(() => {
    if (sentRef.current || !fightRef.current) return;
    sentRef.current = true;
    const r = stRef.current?.b?.result;
    W.dispatch({ type: "frontier_fight", key: fightRef.current.key, squads: r ? (r.won ? r.downed : r.squads) : (stRef.current?.b?.played || []), won: !!r?.won, secs: r?.secs || Math.round(stRef.current?.t || 0), cids: r?.cids || stRef.current?.b?.deployed || [], r: Math.random() });
  }, [W]);

  if (screen === "deck") return <DeckScreen world={world} W={W} myId={myId} frontier onStart={() => setScreen("map")} onExit={() => setScreen("map")} />;
  if (screen === "fight") return <BattleScreen stRef={stRef} rerender={rerender} onDone={() => { sendFight(); setScreen("map"); }} onExit={() => { sendFight(); setScreen("map"); }} retreat />;
  if (!m) return <Intro world={world} W={W} myId={myId} onExit={onExit} onDeck={() => setScreen("deck")} />;
  return <MapScreen world={world} W={W} myId={myId} m={m} sel={sel} setSel={setSel} onExit={onExit} onDeck={() => setScreen("deck")} onFight={startFight} />;
}

// ── picking a map level ──────────────────────────────────────────────────────
function LevelPicker({ world, W, myId, onPick }) {
  const best = world.frontierBest?.[String(myId)] || {};
  return (
    <div data-levels style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {Object.entries(FR.MAP_LEVELS).map(([lv, L]) => {
        const u = FR.unlockOf(world, myId, Number(lv));
        return (
          <div key={lv} data-level-row={lv} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 12, background: u.ok ? "rgba(176,122,232,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${u.ok ? "rgba(176,122,232,0.45)" : "rgba(255,255,255,0.08)"}`, flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column", minWidth: 150 }}>
              <b style={{ fontSize: 14 }}>{L.name}</b>
              <span style={{ fontSize: 11, color: C.dim }}>For farms of {L.need}+ · {L.nests} nests{L.bump ? `, tougher tiles` : ""} · win: {L.coins} coins + {/^[aeiou]/.test(L.egg) ? "an" : "a"} {L.egg} egg</span>
              {best[lv] && <span style={{ fontSize: 11, color: "#ffd65a", fontWeight: 800 }}>Best: cleared in {best[lv]} turns</span>}
            </div>
            <span style={{ flex: 1, fontSize: 12, color: u.ok ? "#9ee6a8" : "#ffcf8a", fontWeight: 800, minWidth: 180 }}>
              {u.ok ? "Ready!" : <>Needs 3 of every kind and {L.need} creatures.{" "}
                <span style={{ fontWeight: 600 }}>You have {u.size}{u.short.length ? `; still need ${u.short.map(k => `${3 - k.have} more ${k.name}${3 - k.have === 1 ? "" : "s"}`).join(", ")}` : ""}.</span></>}
            </span>
            <button data-start-level={lv} disabled={!u.ok || !W.canAct} onClick={() => onPick(Number(lv))} style={bigBtn(u.ok)}>Play</button>
          </div>
        );
      })}
    </div>
  );
}

// ── before the first map ─────────────────────────────────────────────────────
function Intro({ world, W, myId, onExit, onDeck }) {
  const deck = deckOf(world, myId), pool = FR.garrisonPool(world, myId);
  return (
    <Shell title="The Frontier" onLeave={onExit}>
      <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10, maxWidth: 820 }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>The goop have taken the land around your farm.</div>
        <div style={{ fontSize: 14, lineHeight: 1.5 }}>
          Take it back one tile at a time and wreck every goop nest.
          <ul style={{ margin: "6px 0", paddingLeft: 20 }}>
            <li><b>Numbers on goop tiles</b> are how tough the goop there are, up to 8 for a nest. Level 0 is free: just send someone to hold it.</li>
            <li><b>Your 8 deck squads fight.</b> Every fight starts with all your rested squads. A squad that gets knocked out rests until next turn; squads still standing when you win are ready to go again. Lose or retreat and everyone you played rests. Play clean and you can take several tiles in one turn.</li>
            <li><b>Everyone else holds tiles.</b> A tile's defense is the total Fight of the creatures on it. You can only reach goop next to a tile someone is holding.</li>
            <li><b>The goop's turn:</b> every tile you hold is attacked by the goop touching it, plus a wave from each nest (you'll see where it's headed). If their attack is bigger than your defense, the tile falls. Lose the farm and the map is over.</li>
          </ul>
        </div>
        <div style={{ fontSize: 13, color: C.dim }}>You have {deck.length} squad{deck.length === 1 ? "" : "s"} ready to fight and {pool.length} creature{pool.length === 1 ? "" : "s"} to hold tiles.{pool.length < 20 ? " Not many holders: you can empty a squad or two (Edit my squads) to free up more." : ""}</div>
        <LevelPicker world={world} W={W} myId={myId} onPick={(level) => W.dispatch({ type: "frontier_new", seed: Math.floor(Math.random() * 1e9), level })} />
        <div><button onClick={onDeck} style={btn(false, { padding: "10px 16px" })}>Edit my squads</button></div>
      </div>
    </Shell>
  );
}

// ── the map ──────────────────────────────────────────────────────────────────
function MapScreen({ world, W, myId, m, sel, setSel, onExit, onDeck, onFight }) {
  const keys = useMemo(() => Object.keys(m.tiles), [m.tiles]);
  const deck = deckOf(world, myId);
  const ready = deck.filter(s => !m.tired.includes(s.id));
  const used = new Set(Object.values(m.gar).flat());
  const free = FR.garrisonPool(world, myId).filter(c => !used.has(c.id));
  const danger = keys.filter(k => m.tiles[k].mine && FR.incoming(m, k) > FR.defenseOf(world, m, k, myId));
  const [ask, setAsk] = useState(false);                 // "are you sure?" before ending a turn with tiles about to fall
  const endTurn = () => { setAsk(false); setSel(null); W.dispatch({ type: "frontier_end" }); };
  const waves = (m.waves || []).filter(v => m.tiles[v.from] && !m.tiles[v.from].mine && m.tiles[v.to]);
  const cover = () => { const plan = FR.coverThreats(world, m, myId); for (const [k, cids] of Object.entries(plan)) W.dispatch({ type: "frontier_gar", key: k, cids }); };
  const pts = keys.map(center), pad = S + 4;
  const minX = Math.min(...pts.map(p => p.x)) - pad, maxX = Math.max(...pts.map(p => p.x)) + pad, minY = Math.min(...pts.map(p => p.y)) - pad, maxY = Math.max(...pts.map(p => p.y)) + pad;
  return (
    <Shell title="The Frontier" onLeave={onExit}
      right={<span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, fontWeight: 900, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <span>Turn {m.turn}</span>
        <span>{FR.mapLevel(m).name}</span>
        <span data-goop-power style={{ color: "#ffb0b0" }} title="Every goop level hits this hard on this map (it's set by how strong your holders are)">Goop power ×{m.A}</span>
        <span style={{ color: "#c49bff" }}>Nests {FR.nestsTotal(m) - FR.nestsLeft(m)}/{FR.nestsTotal(m)}</span>
        <span data-surge style={{ color: FR.turnsToSurge(m) === 1 ? "#ff8a8a" : C.dim }} title={`Every ${FR.SURGE_EVERY} turns, every goop tile grows by 1`}>{FR.turnsToSurge(m) === 1 ? "Surge this turn!" : `Surge in ${FR.turnsToSurge(m)}`}</span>
        <span data-ready style={{ color: ready.length ? "#9ee6a8" : C.dim }}>Squads ready {ready.length}/{deck.length}</span>
      </span>}>
      <div style={{ flex: 1, minHeight: 0, display: "flex", overflow: "hidden" }}>
        <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0, position: "relative" }}>
          <svg data-map viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} style={{ width: "100%", height: "100%", display: "block", touchAction: "manipulation" }}>
            <defs><marker id="wave-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#ff6b6b" /></marker></defs>
            {keys.map(k => <Tile key={k} k={k} m={m} world={world} myId={myId} sel={sel === k} danger={danger.includes(k)} onTap={() => setSel(k === sel ? null : k)} />)}
            {waves.map((v, i) => { const a = center(v.from), b = center(v.to), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ex = b.x - dx / d * 31, ey = b.y - dy / d * 31;
              return <g key={i} data-wave={v.to} style={{ pointerEvents: "none" }}><line x1={a.x + dx / d * 18} y1={a.y + dy / d * 18} x2={ex} y2={ey} stroke="#ff6b6b" strokeWidth="3.5" strokeDasharray="7 5" markerEnd="url(#wave-head)" opacity="0.9" /><text x={(a.x + ex) / 2} y={(a.y + ey) / 2 - 6} textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffd0d0" stroke="#3a1020" strokeWidth="3" paintOrder="stroke">wave {v.power}</text></g>; })}
          </svg>
          {m.report && !m.over && (
            <div data-report style={{ position: "absolute", bottom: 8, left: 8, right: 8, padding: "6px 10px", borderRadius: 10, background: "rgba(20,12,36,0.85)", fontSize: 12, fontWeight: 800, pointerEvents: "none" }}>
              Goop turn {m.report.turn}: {m.report.lost.length ? <span style={{ color: "#ff8a8a" }}>you lost {m.report.lost.length} tile{m.report.lost.length === 1 ? "" : "s"}</span> : <span style={{ color: "#9ee6a8" }}>every tile held{m.report.waves ? `, ${m.report.waves} wave${m.report.waves === 1 ? "" : "s"} stopped` : ""}!</span>}
              {m.report.surge ? <span style={{ color: "#ff8a8a" }}> · SURGE: every goop tile grew</span> : m.report.grew ? " · the goop next to the nests got tougher" : ""}
              {m.report.home ? ` · ${m.report.home} came home from safe tiles` : ""}
              {Object.keys(m.report.income || {}).length ? <span style={{ color: "#ffe39a" }}> · sent home {Object.entries(m.report.income).map(([it, n]) => `${n} ${ITEMS[it]?.name.toLowerCase()}`).join(", ")}</span> : ""}
            </div>
          )}
        </div>
        <div style={{ flex: "0 0 auto", width: "min(440px, 42%)", minWidth: 240, minHeight: 0, borderLeft: "1px solid rgba(255,255,255,0.08)", overflowY: "auto", padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          {m.over ? <Over world={world} W={W} myId={myId} m={m} onExit={onExit} />
            : sel ? <TilePanel k={sel} m={m} world={world} W={W} myId={myId} free={free} ready={ready} onFight={onFight} />
            : <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5 }}>
                <b style={{ color: C.text }}>Tap a tile.</b> Yellow outlines are goop you can go for. Red ones are your tiles that will fall on the goop's turn unless you put more creatures on them. Red arrows are goop waves: where each nest attacks next.
                <div style={{ marginTop: 6 }}>Taking a tile stops the goop next to it from growing next turn. Every {FR.SURGE_EVERY} turns there's a surge and all goop grow.</div>
                <div style={{ marginTop: 6 }}>{free.length} creature{free.length === 1 ? "" : "s"} free to hold tiles.</div>
                <MapPerks m={m} />
              </div>}
        </div>
      </div>
      {!m.over && (
        <div style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid rgba(255,255,255,0.08)", alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={onDeck} style={btn(false, { padding: "8px 12px" })}>Squads</button>
          <button data-cover disabled={!danger.length || !free.length || !W.canAct} onClick={cover} title="Puts free creatures on every tile that would fall, strongest needs first" style={btn(danger.length > 0, { padding: "8px 12px" })}>Cover threats{danger.length ? ` (${danger.length})` : ""}</button>
          <span style={{ flex: 1, fontSize: 12, color: danger.length ? "#ff8a8a" : C.dim, fontWeight: 800 }}>{danger.length ? `${danger.length} tile${danger.length === 1 ? "" : "s"} will fall${danger.includes(FR.FARM) ? ", including your FARM" : ""}` : "All your tiles will hold"}</span>
          <button data-end-turn disabled={!W.canAct} onClick={() => (danger.length ? setAsk(true) : endTurn())} style={bigBtn(true)}>End turn</button>
        </div>
      )}
      {ask && !m.over && (
        <div data-end-ask style={{ display: "flex", gap: 8, padding: "8px 10px", alignItems: "center", flexWrap: "wrap", background: "rgba(255,90,90,0.12)", borderTop: "1px solid rgba(255,90,90,0.4)" }}>
          <span style={{ flex: 1, fontSize: 13, fontWeight: 800, color: "#ffb0b0", minWidth: 220 }}>
            {danger.length} tile{danger.length === 1 ? "" : "s"} will fall{danger.includes(FR.FARM) ? ", including your FARM" : ""}{danger.some(k => FR.waveOn(m, k)) ? " (a wave is coming)" : ""}. Cover them first?
          </span>
          {free.length > 0 && <button data-ask-cover onClick={() => { cover(); setAsk(false); }} style={btn(true, { padding: "6px 12px" })}>Cover threats</button>}
          <button data-ask-end onClick={endTurn} style={btn(false, { padding: "6px 12px" })}>End turn anyway</button>
          <button onClick={() => setAsk(false)} style={btn(false, { padding: "6px 12px" })}>Cancel</button>
        </div>
      )}
    </Shell>
  );
}

function Tile({ k, m, world, myId, sel, danger, onTap }) {
  const t = m.tiles[k], { x, y } = center(k), reach = FR.reachable(m, k);
  const farm = k === FR.FARM;
  const n = FR.holders(m, k).length, def = t.mine ? FR.defenseOf(world, m, k, myId) : 0, atk = t.mine ? FR.incoming(m, k) : 0;
  return (
    <g data-tile={k} onClick={onTap} style={{ cursor: "pointer" }}>
      <polygon points={hexPath(x, y)} fill={t.mine ? (farm ? "#4f8f43" : "#3f7d3a") : goopFill(t.lv)} stroke={sel ? "#fff" : danger ? "#ff5a5a" : reach ? "#ffd65a" : "rgba(0,0,0,0.35)"} strokeWidth={sel ? 3.5 : danger || reach ? 2.5 : 1} strokeDasharray={reach && !sel ? "5 3" : undefined} />
      {t.ter && !t.mine && <TerrainMark ter={t.ter} x={x} y={y + 22} />}
      {t.f && <FeatureMark f={t.f} x={x} y={y - (t.nest ? 0 : 19)} />}
      {t.mine ? (
        <>
          {farm && <g transform={`translate(${x},${y - 6})`}><path d="M-11,6 L-11,-4 L0,-12 L11,-4 L11,6 Z" fill="#b8453a" stroke="#5a1e18" strokeWidth="1.2" /><rect x="-4" y="-1" width="8" height="7" fill="#f2e2c4" /></g>}
          {!farm && n > 0 && <text x={x} y={y - 4} textAnchor="middle" fontSize="11" fontWeight="900" fill="#e6ffe0">{n} here</text>}
          <text x={x} y={y + (farm ? 16 : 11)} textAnchor="middle" fontSize="10" fontWeight="900" fill={danger ? "#ffb0b0" : "#c8f0c0"}>{atk ? `${atk} vs ${def}` : def ? `def ${def}` : ""}</text>
        </>
      ) : t.nest ? (
        <g transform={`translate(${x},${y})`}><ellipse rx="15" ry="10" fill="#fff6c0" /><circle r="6" cx="-2" fill="#e0262f" /><text y="24" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff">NEST</text></g>
      ) : (
        <text x={x} y={y + 7} textAnchor="middle" fontSize="20" fontWeight="900" fill={t.lv ? "#f3e6ff" : "#ffe08a"}>{t.lv}</text>
      )}
    </g>
  );
}

function MapPerks({ m }) {
  const inc = Object.entries(FR.income(m)), sh = FR.shrinesHeld(m);
  return (
    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 800, color: C.text }}>Every turn you get:</span>
      <span style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>{inc.length ? inc.map(([it, n]) => <span key={it} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, color: C.text }}><ItemIcon kind={it} size={18} />+{n}</span>) : <span>nothing yet: take resource spots (the coloured dots)</span>}</span>
      {sh > 0 && <span style={{ color: "#ffd65a", fontWeight: 800 }}>Shrine{sh === 1 ? "" : "s"}: your squads hit {sh * 10}% harder</span>}
      <span style={{ fontSize: 11 }}>Goop power ×{m.A}: every goop level hits your tiles that hard (a level 3 tile next to yours attacks it for {Math.ceil(3 * m.A)}). It's set by how strong your holders are.</span>
      <span style={{ fontSize: 11 }}>Map marks: coloured dot = resource, egg = lost egg, gold star = shrine, green spikes = goop spawner. The little sketch under a number is its terrain (mud, rocks, fire, wind, a narrow pass): tap the tile to see what it does.</span>
    </div>
  );
}

// a tiny sketch of the terrain under the number
function TerrainMark({ ter, x, y }) {
  const c = "rgba(255,255,255,0.75)";
  if (ter === "marsh") return <path data-ter="marsh" d={`M${x - 10},${y} q2.5,-3 5,0 t5,0 t5,0 t5,0`} fill="none" stroke="#7fd4ff" strokeWidth="1.8" />;
  if (ter === "rocky") return <g data-ter="rocky"><path d={`M${x - 9},${y + 2} l4,-6 l4,6 z M${x + 1},${y + 2} l4,-8 l5,8 z`} fill="#b8aa98" stroke="#3a3028" strokeWidth="0.8" /></g>;
  if (ter === "burnt") return <path data-ter="burnt" d={`M${x},${y + 3} c-5,-2 -4,-6 -1,-9 c0,3 2,3 2,1 c2,2 4,5 -1,8 z`} fill="#ff8a3a" stroke="#5a2008" strokeWidth="0.8" />;
  if (ter === "windy") return <path data-ter="windy" d={`M${x - 10},${y - 2} h12 a3,3 0 1,0 -3,-3 M${x - 8},${y + 2} h15 a3,3 0 1,1 -3,3`} fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" />;
  if (ter === "pass") return <g data-ter="pass" stroke="#d8c8b0" strokeWidth="2"><line x1={x - 9} y1={y - 3} x2={x + 9} y2={y - 3} /><line x1={x - 9} y1={y + 3} x2={x + 9} y2={y + 3} /></g>;
  return null;
}
function TerrainLine({ t }) {
  const T = TERRAIN[t.ter];
  if (!t.ter || !T) return null;
  return <div data-terrain-line style={{ fontSize: 12, padding: "5px 8px", borderRadius: 9, background: "rgba(127,212,255,0.08)" }}><b>{T.name}:</b> {T.desc}</div>;
}

function FeatureMark({ f, x, y }) {
  if (f.k === "res") return <g data-feature="res"><circle cx={x} cy={y} r="6.5" fill={ITEMS[f.item]?.color || "#ccc"} stroke="#1b1230" strokeWidth="1.5" /><circle cx={x - 2} cy={y - 2} r="1.8" fill="rgba(255,255,255,0.6)" /></g>;
  if (f.k === "egg") return <g data-feature="egg"><ellipse cx={x} cy={y} rx="5.5" ry="7" fill="#fff4dc" stroke="#6b4a2a" strokeWidth="1.2" /><circle cx={x - 1.5} cy={y - 1} r="1.2" fill="#e0a040" /><circle cx={x + 2} cy={y + 2} r="1" fill="#e0a040" /></g>;
  if (f.k === "shrine") { const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.2 : 7.5; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" "); return <polygon data-feature="shrine" points={pts} fill="#ffd65a" stroke="#6b4a10" strokeWidth="1" />; }
  if (f.k === "spawn") { const pts = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 4 : 7.5; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" "); return <polygon data-feature="spawn" points={pts} fill="#8fe05a" stroke="#1e3a10" strokeWidth="1.2" />; }
  return null;
}
function FeatureLine({ t }) {
  if (!t.f) return null;
  const F = FR.FEATURES[t.f.k];
  return (
    <div data-feature-line style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", borderRadius: 9, background: t.f.k === "spawn" ? "rgba(143,224,90,0.12)" : "rgba(255,214,90,0.1)", fontSize: 12 }}>
      {t.f.k === "res" && <ItemIcon kind={t.f.item} size={20} />}
      <span><b>{t.f.k === "res" ? `${ITEMS[t.f.item]?.name} spot` : F.name}:</b> {t.f.k === "res" ? `${t.mine ? "sends" : "would send"} ${t.f.n} ${ITEMS[t.f.item]?.name.toLowerCase()} home every turn you hold it.` : F.desc}</span>
    </div>
  );
}

// ── the side panel for one tile ──────────────────────────────────────────────
function TilePanel({ k, m, world, W, myId, free, ready, onFight }) {
  const t = m.tiles[k], reach = FR.reachable(m, k);
  if (t.mine) return <Garrison k={k} m={m} world={world} W={W} myId={myId} free={free} />;
  if (!reach) return <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}><b>{t.nest ? "Goop nest" : `Level ${t.lv} goop`}</b><FeatureLine t={t} /><div style={{ color: C.dim }}>Too far away. Take a tile next to it and put someone on it first.</div></div>;
  if (t.lv === 0) return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <b>Free tile</b>
      <span style={{ fontSize: 12, color: C.dim }}>No fight here. Send someone to hold it and it's yours. Next goop turn it gets attacked by the goop touching it ({FR.threatOn({ ...m, tiles: { ...m.tiles, [k]: { lv: 0, mine: true } } }, k)} attack), so send enough.</span>
      <Picker list={free} onPick={(c) => W.dispatch({ type: "frontier_gar", key: k, cids: [c.id] })} label="Send" />
    </div>
  );
  const R = tileRules(t.lv);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <b style={{ fontSize: 15 }}>{t.nest ? "Goop nest: the big one" : `Level ${t.lv} goop`}</b>
      <TerrainLine t={t} />
      <FeatureLine t={t} />
      <span style={{ fontSize: 12, color: C.dim }}>{R.towers ? "Towers and a nest." : "No towers: just knock out their nest."}{Number.isFinite(R.supply) ? ` The goop have ${R.supply} cards to play, then they're out.` : " A nest never runs out of goop."}</span>
      <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}><Tag col="#e2c8ff" bg="rgba(176,122,232,0.18)">Their cards</Tag>{R.cards.map(c => <span key={c} title={GOOP_CARDS[c].name}><GoopPic card={c} size={22} /></span>)}</div>
      <span style={{ fontSize: 12, fontWeight: 800 }}>You bring your {ready.length} rested squad{ready.length === 1 ? "" : "s"}:</span>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {ready.map(s => <span key={s.id} style={{ fontSize: 11, fontWeight: 800, padding: "2px 7px", borderRadius: 8, background: "rgba(176,122,232,0.14)" }}>{speciesName(s.species)}s</span>)}
      </div>
      <button data-fight disabled={!ready.length} onClick={() => onFight(k)} style={bigBtn(ready.length > 0)}>{ready.length ? "Fight!" : "Everyone's tired: end the turn"}</button>
      <span style={{ fontSize: 11, color: C.dim }}>Squads that get knocked out rest until next turn; ones still standing when you win are ready again. Going badly? Retreat: everyone you played rests and the tile stays goop. Win and the tile is yours, but empty: put someone on it before you end the turn.</span>
    </div>
  );
}

function Garrison({ k, m, world, W, myId, free }) {
  const farm = k === FR.FARM;
  const here = FR.holders(m, k).map(id => world.creatures[id]).filter(Boolean);
  const def = FR.defenseOf(world, m, k, myId), near = FR.threatOn(m, k), wave = FR.waveOn(m, k), atk = near + wave, short = atk > def;
  const set = (cids) => W.dispatch({ type: "frontier_gar", key: k, cids });
  const addEnough = () => {
    let need = atk - def; const add = [];
    const list = [...free].sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
    while (need > 0 && list.length) { const fit = [...list].reverse().find(c => (c.skills?.fight || 1) >= need) || list[0]; list.splice(list.indexOf(fit), 1); add.push(fit.id); need -= fit.skills?.fight || 1; }
    if (add.length) set([...here.map(c => c.id), ...add]);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <b style={{ fontSize: 15 }}>{farm ? "Your farm" : "Your tile"}</b>
      <FeatureLine t={m.tiles[k]} />
      <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 900 }}>
        <span style={{ padding: "4px 10px", borderRadius: 10, background: short ? "rgba(255,90,90,0.2)" : "rgba(126,224,129,0.15)", color: short ? "#ffb0b0" : "#9ee6a8" }}>{atk ? `Goop attack ${atk} vs your defense ${def}` : `Defense ${def}: nothing touching it`}</span>
      </div>
      {atk > 0 && (
        <div data-attack-math style={{ fontSize: 11, color: C.dim, lineHeight: 1.5 }}>
          <b style={{ color: C.text }}>Where the {atk} comes from</b> (goop power ×{m.A} on this map):<br />
          {FR.neighbors(k).filter(n => FR.isGoop(m, n)).map(n => `level ${m.tiles[n].lv}${m.tiles[n].nest ? " nest" : ""} × ${m.A} = ${FR.tileAttack(m, n)}`).join(" · ") || "no goop touching it"}
          {wave ? <><br />+ a wave of {wave} from a nest</> : null}
        </div>
      )}
      <span style={{ fontSize: 12, color: short ? "#ffb0b0" : C.dim }}>{short ? `It falls on the goop's turn unless you add ${atk - def} more Fight here.` : atk ? "It holds (a tie holds too)." : "Safe for now."}{farm ? ` The farmhouse adds ${FR.FARM_DEF}.` : ""}</span>
      {short && free.length > 0 && <button data-add-enough onClick={addEnough} style={btn(true, { alignSelf: "flex-start", padding: "6px 12px" })}>Add enough</button>}
      <span style={{ fontSize: 12, fontWeight: 800 }}>Holding it ({here.length}):</span>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {here.map(c => (
          <button key={c.id} data-holder={c.id} onClick={() => set(here.filter(x => x.id !== c.id).map(x => x.id))} title="Take off this tile" style={btn(false, { padding: 4, display: "flex", alignItems: "center", gap: 4, fontSize: 11 })}>
            <Pic c={c} size={24} />{c.name} <b>{c.skills?.fight || 1}</b> <span style={{ opacity: 0.6 }}>×</span>
          </button>
        ))}
        {!here.length && <span style={{ fontSize: 12, color: C.dim }}>Nobody. {farm ? "" : "Without someone here you can't reach past this tile."}</span>}
      </div>
      <Picker list={free} onPick={(c) => set([...here.map(x => x.id), c.id])} label="Add" />
    </div>
  );
}

function Picker({ list, onPick, label }) {
  const sorted = [...list].sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontSize: 11, color: C.dim, fontWeight: 800 }}>{label} (free creatures, strongest first, number = Fight):</span>
      <div data-free-list style={{ display: "flex", gap: 4, flexWrap: "wrap", maxHeight: 160, overflowY: "auto" }}>
        {sorted.map(c => (
          <button key={c.id} data-free={c.id} onClick={() => onPick(c)} style={btn(false, { padding: 3, display: "flex", alignItems: "center", gap: 3, fontSize: 11 })}>
            <Pic c={c} size={22} /><b>{c.skills?.fight || 1}</b>
          </button>
        ))}
        {!sorted.length && <span style={{ fontSize: 12, color: C.dim }}>Nobody free. Take creatures off quieter tiles, or put fewer in your squads.</span>}
      </div>
    </div>
  );
}

function Over({ world, W, myId, m, onExit }) {
  const won = m.over === "won", L = FR.mapLevel(m);
  const best = world.frontierBest?.[String(myId)]?.[m.level || 2];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "stretch" }}>
      <div style={{ fontSize: 24, fontWeight: 900, color: won ? "#ffd65a" : "#ff8a8a" }}>{won ? `${L.name} is clear!` : "The goop took the farm"}</div>
      <span style={{ fontSize: 13 }}>{won ? `Every nest wrecked in ${m.turn} turns. You got ${L.coins} coins and ${/^[aeiou]/.test(L.egg) ? "an" : "a"} ${L.egg} egg.${best === m.turn ? " That's your best yet!" : best ? ` Your best is ${best} turns.` : ""}` : `You held out ${m.turn} turns and took ${m.captured} tiles.`}</span>
      <span style={{ fontSize: 12, fontWeight: 800 }}>Play another map:</span>
      <LevelPicker world={world} W={W} myId={myId} onPick={(level) => { W.dispatch({ type: "frontier_quit" }); W.dispatch({ type: "frontier_new", seed: Math.floor(Math.random() * 1e9), level }); }} />
      <button onClick={onExit} style={btn(false, { padding: "10px 14px", alignSelf: "flex-start" })}>Back to the farm</button>
    </div>
  );
}