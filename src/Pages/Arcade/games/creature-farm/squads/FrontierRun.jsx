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
import { newBattle, tileRules, squadCost, GOOP_CARDS } from "./battleSim";
import { BattleScreen, DeckScreen, GoopPic, Tag } from "./SquadBattle";
import * as FR from "./frontier";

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

  const startFight = (k, squads) => {
    const deck = deckOf(world, myId).filter(s => squads.includes(s.id));
    stRef.current = newBattle(world, myId, "normal", Math.floor(Math.random() * 1e9), deck, m.tiles[k].lv);
    fightRef.current = { key: k, squads };
    sentRef.current = false;
    setScreen("fight");
  };
  const sendFight = useCallback(() => {
    if (sentRef.current || !fightRef.current) return;
    sentRef.current = true;
    const r = stRef.current?.b?.result;
    W.dispatch({ type: "frontier_fight", key: fightRef.current.key, squads: fightRef.current.squads, won: !!r?.won, secs: r?.secs || Math.round(stRef.current?.t || 0), cids: r?.cids || stRef.current?.b?.deployed || [], r: Math.random() });
  }, [W]);

  if (screen === "deck") return <DeckScreen world={world} W={W} myId={myId} frontier onStart={() => setScreen("map")} onExit={() => setScreen("map")} />;
  if (screen === "fight") return <BattleScreen stRef={stRef} rerender={rerender} onDone={() => { sendFight(); setScreen("map"); }} onExit={() => { sendFight(); setScreen("map"); }} />;
  if (!m) return <Intro world={world} W={W} myId={myId} onExit={onExit} onDeck={() => setScreen("deck")} />;
  return <MapScreen world={world} W={W} myId={myId} m={m} sel={sel} setSel={setSel} onExit={onExit} onDeck={() => setScreen("deck")} onFight={startFight} />;
}

// ── before the first map ─────────────────────────────────────────────────────
function Intro({ world, W, myId, onExit, onDeck }) {
  const deck = deckOf(world, myId), pool = FR.garrisonPool(world, myId);
  return (
    <Shell title="The Frontier" onLeave={onExit}>
      <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10, maxWidth: 760 }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>The goop have taken the land around your farm.</div>
        <div style={{ fontSize: 14, lineHeight: 1.5 }}>
          Take it back one tile at a time and wreck both goop nests.
          <ul style={{ margin: "6px 0", paddingLeft: 20 }}>
            <li><b>Numbers on goop tiles</b> are how tough they are. A level 3 tile is a fight with 3 of your squads. Level 0 is free: just send someone to hold it.</li>
            <li><b>Your 8 deck squads fight.</b> Each squad can fight once a turn, then you end the turn.</li>
            <li><b>Everyone else holds tiles.</b> A tile's defense is the total Fight of the creatures on it. You can only reach goop next to a tile someone is holding.</li>
            <li><b>The goop's turn:</b> every tile you hold is attacked by the goop touching it. If their attack is bigger than your defense, the tile falls. Lose the farm and the map is over.</li>
          </ul>
        </div>
        <div style={{ fontSize: 13, color: C.dim }}>You have {deck.length} squad{deck.length === 1 ? "" : "s"} ready to fight and {pool.length} creature{pool.length === 1 ? "" : "s"} to hold tiles.{pool.length < 20 ? " Not many holders: you can empty a squad or two (Edit my squads) to free up more." : ""}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button data-new-map disabled={!deck.length || !W.canAct} onClick={() => W.dispatch({ type: "frontier_new", seed: Math.floor(Math.random() * 1e9) })} style={bigBtn(deck.length > 0)}>Start a map</button>
          <button onClick={onDeck} style={btn(false, { padding: "10px 16px" })}>Edit my squads</button>
        </div>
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
  const danger = keys.filter(k => m.tiles[k].mine && FR.threatOn(m, k) > FR.defenseOf(world, m, k, myId));
  const cover = () => { const plan = FR.coverThreats(world, m, myId); for (const [k, cids] of Object.entries(plan)) W.dispatch({ type: "frontier_gar", key: k, cids }); };
  const pts = keys.map(center), pad = S + 4;
  const minX = Math.min(...pts.map(p => p.x)) - pad, maxX = Math.max(...pts.map(p => p.x)) + pad, minY = Math.min(...pts.map(p => p.y)) - pad, maxY = Math.max(...pts.map(p => p.y)) + pad;
  return (
    <Shell title="The Frontier" onLeave={onExit}
      right={<span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, fontWeight: 900, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <span>Turn {m.turn}</span>
        <span style={{ color: "#c49bff" }}>Nests {FR.NESTS - FR.nestsLeft(m)}/{FR.NESTS}</span>
        <span data-ready style={{ color: ready.length ? "#9ee6a8" : C.dim }}>Squads ready {ready.length}/{deck.length}</span>
      </span>}>
      <div style={{ flex: 1, minHeight: 0, display: "flex", overflow: "hidden" }}>
        <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0, position: "relative" }}>
          <svg data-map viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} style={{ width: "100%", height: "100%", display: "block", touchAction: "manipulation" }}>
            {keys.map(k => <Tile key={k} k={k} m={m} world={world} myId={myId} sel={sel === k} danger={danger.includes(k)} onTap={() => setSel(k === sel ? null : k)} />)}
          </svg>
          {m.report && !m.over && (
            <div data-report style={{ position: "absolute", top: 8, left: 8, right: 8, padding: "6px 10px", borderRadius: 10, background: "rgba(20,12,36,0.85)", fontSize: 12, fontWeight: 800, pointerEvents: "none" }}>
              Goop turn {m.report.turn}: {m.report.lost.length ? <span style={{ color: "#ff8a8a" }}>you lost {m.report.lost.length} tile{m.report.lost.length === 1 ? "" : "s"}</span> : <span style={{ color: "#9ee6a8" }}>every tile held!</span>}{m.report.grew ? ` · the goop next to the nests got tougher` : ""}
            </div>
          )}
        </div>
        <div style={{ flex: "0 0 auto", width: "min(440px, 42%)", minWidth: 240, minHeight: 0, borderLeft: "1px solid rgba(255,255,255,0.08)", overflowY: "auto", padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          {m.over ? <Over world={world} W={W} m={m} onExit={onExit} />
            : sel ? <TilePanel k={sel} m={m} world={world} W={W} myId={myId} free={free} ready={ready} onFight={onFight} />
            : <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5 }}>
                <b style={{ color: C.text }}>Tap a tile.</b> Yellow outlines are goop you can go for. Red ones are your tiles that will fall on the goop's turn unless you put more creatures on them.
                <div style={{ marginTop: 6 }}>{free.length} creature{free.length === 1 ? "" : "s"} free to hold tiles.</div>
              </div>}
        </div>
      </div>
      {!m.over && (
        <div style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid rgba(255,255,255,0.08)", alignItems: "center", flexWrap: "wrap" }}>
          <button onClick={onDeck} style={btn(false, { padding: "8px 12px" })}>Squads</button>
          <button data-cover disabled={!danger.length || !free.length || !W.canAct} onClick={cover} title="Puts free creatures on every tile that would fall, strongest needs first" style={btn(danger.length > 0, { padding: "8px 12px" })}>Cover threats{danger.length ? ` (${danger.length})` : ""}</button>
          <span style={{ flex: 1, fontSize: 12, color: danger.length ? "#ff8a8a" : C.dim, fontWeight: 800 }}>{danger.length ? `${danger.length} tile${danger.length === 1 ? "" : "s"} will fall${danger.includes(FR.FARM) ? ", including your FARM" : ""}` : "All your tiles will hold"}</span>
          <button data-end-turn disabled={!W.canAct} onClick={() => { setSel(null); W.dispatch({ type: "frontier_end" }); }} style={bigBtn(true)}>End turn</button>
        </div>
      )}
    </Shell>
  );
}

function Tile({ k, m, world, myId, sel, danger, onTap }) {
  const t = m.tiles[k], { x, y } = center(k), reach = FR.reachable(m, k);
  const farm = k === FR.FARM;
  const n = FR.holders(m, k).length, def = t.mine ? FR.defenseOf(world, m, k, myId) : 0, atk = t.mine ? FR.threatOn(m, k) : 0;
  return (
    <g data-tile={k} onClick={onTap} style={{ cursor: "pointer" }}>
      <polygon points={hexPath(x, y)} fill={t.mine ? (farm ? "#4f8f43" : "#3f7d3a") : goopFill(t.lv)} stroke={sel ? "#fff" : danger ? "#ff5a5a" : reach ? "#ffd65a" : "rgba(0,0,0,0.35)"} strokeWidth={sel ? 3.5 : danger || reach ? 2.5 : 1} strokeDasharray={reach && !sel ? "5 3" : undefined} />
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

// ── the side panel for one tile ──────────────────────────────────────────────
function TilePanel({ k, m, world, W, myId, free, ready, onFight }) {
  const t = m.tiles[k], farm = k === FR.FARM, reach = FR.reachable(m, k);
  const deckSize = deckOf(world, myId).length;
  if (t.mine) return <Garrison k={k} m={m} world={world} W={W} myId={myId} free={free} />;
  if (!reach) return <div style={{ fontSize: 13 }}><b>{t.nest ? "Goop nest" : `Level ${t.lv} goop`}</b><div style={{ color: C.dim, marginTop: 4 }}>Too far away. Take a tile next to it and put someone on it first.</div></div>;
  if (t.lv === 0) return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <b>Free tile</b>
      <span style={{ fontSize: 12, color: C.dim }}>No fight here. Send someone to hold it and it's yours. Next goop turn it gets attacked by the goop touching it ({FR.threatOn({ ...m, tiles: { ...m.tiles, [k]: { lv: 0, mine: true } } }, k)} attack), so send enough.</span>
      <Picker list={free} onPick={(c) => W.dispatch({ type: "frontier_gar", key: k, cids: [c.id] })} label="Send" />
    </div>
  );
  const need = FR.squadsNeeded(m, k, deckSize), R = tileRules(t.lv);
  return <FightPanel k={k} t={t} need={need} R={R} ready={ready} onFight={onFight} deckSize={deckSize} />;
}

function FightPanel({ k, t, need, R, ready, onFight, deckSize }) {
  const [pick, setPick] = useState(() => ready.slice(0, need).map(s => s.id));
  const chosen = pick.filter(id => ready.some(s => s.id === id)).slice(0, need);
  const toggle = (id) => setPick(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id].slice(-need)));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <b style={{ fontSize: 15 }}>{t.nest ? "Goop nest: the big one" : `Level ${t.lv} goop`}</b>
      <span style={{ fontSize: 12, color: C.dim }}>A Squad Battle with {need} of your squads{need < t.lv ? ` (you only have ${deckSize})` : ""}. {R.towers ? "Towers and a nest." : "No towers: just knock out their nest."}{Number.isFinite(R.supply) ? ` The goop have ${R.supply} cards to play.` : " A nest never runs out of goop."}</span>
      <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}><Tag col="#e2c8ff" bg="rgba(176,122,232,0.18)">Goop cards</Tag>{R.cards.map(c => <span key={c} title={GOOP_CARDS[c].name}><GoopPic card={c} size={22} /></span>)}</div>
      <span style={{ fontSize: 12, fontWeight: 800 }}>Pick {need} squad{need === 1 ? "" : "s"} ({chosen.length}/{need}):</span>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {ready.map(s => (
          <button key={s.id} data-fight-squad={s.id} onClick={() => toggle(s.id)} style={btn(chosen.includes(s.id), { padding: "4px 8px", fontSize: 11, display: "flex", alignItems: "center", gap: 4 })}>
            <span style={{ width: 16, height: 16, borderRadius: 8, background: "#7a4fc0", color: "#fff", fontSize: 10, display: "grid", placeItems: "center" }}>{squadCost(s)}</span>{speciesName(s.species)}s
          </button>
        ))}
        {!ready.length && <span style={{ fontSize: 12, color: C.dim }}>Everyone's fought this turn. End the turn to rest them.</span>}
      </div>
      <button data-fight disabled={chosen.length < need} onClick={() => onFight(k, chosen)} style={bigBtn(chosen.length >= need)}>{chosen.length < need ? `Need ${need - chosen.length} more squad${need - chosen.length === 1 ? "" : "s"}` : "Fight!"}</button>
      <span style={{ fontSize: 11, color: C.dim }}>Win and the tile is yours, but empty: put someone on it before you end the turn or it falls right back.</span>
    </div>
  );
}

function Garrison({ k, m, world, W, myId, free }) {
  const farm = k === FR.FARM;
  const here = FR.holders(m, k).map(id => world.creatures[id]).filter(Boolean);
  const def = FR.defenseOf(world, m, k, myId), atk = FR.threatOn(m, k), short = atk > def;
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
      <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 900 }}>
        <span style={{ padding: "4px 10px", borderRadius: 10, background: short ? "rgba(255,90,90,0.2)" : "rgba(126,224,129,0.15)", color: short ? "#ffb0b0" : "#9ee6a8" }}>{atk ? `Goop attack ${atk} vs your defense ${def}` : `Defense ${def}: nothing touching it`}</span>
      </div>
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

function Over({ world, W, m, onExit }) {
  const won = m.over === "won";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
      <div style={{ fontSize: 24, fontWeight: 900, color: won ? "#ffd65a" : "#ff8a8a" }}>{won ? "The Frontier is clear!" : "The goop took the farm"}</div>
      <span style={{ fontSize: 13 }}>{won ? `Both nests wrecked in ${m.turn} turns. You got 500 coins and a rare egg.` : `You held out ${m.turn} turns and took ${m.captured} tiles.`}</span>
      <div style={{ display: "flex", gap: 8 }}>
        <button data-new-map onClick={() => { W.dispatch({ type: "frontier_quit" }); W.dispatch({ type: "frontier_new", seed: Math.floor(Math.random() * 1e9) }); }} style={bigBtn(true)}>New map</button>
        <button onClick={onExit} style={btn(false, { padding: "10px 14px" })}>Back to the farm</button>
      </div>
    </div>
  );
}