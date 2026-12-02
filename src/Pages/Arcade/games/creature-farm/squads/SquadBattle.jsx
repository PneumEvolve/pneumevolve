// src/Pages/Arcade/games/creature-farm/squads/SquadBattle.jsx
//
// Squad Battle. Three screens:
//   deck    – your squads (3 of one species each). Auto-build, tap a creature to swap in
//             another of the same species, and pick the 8 that make your deck. Below: the
//             goop's cards and what beats them.
//   battle  – the field (two lanes, towers, Barn vs Goop Nest) with your hand below. Drag
//             a card onto your half (or tap a card, then the field). Top or bottom half picks
//             the lane.
//   end     – crowns and coins
// Rules: battleSim.js · squads: squads.js
import React, { useCallback, useEffect, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Section, Pic } from "../minis/MiniShell";
import { ROLES } from "../wilds/wildsSim";
import { drawFight, drawNest, drawBarn } from "../wilds/drawWilds";
import { drawGoop } from "../stampede/drawStampede";
import { fightPower } from "../expeditions/expeditionSim";
import { autoSquads, squadsOf, squadPool, squadPower, speciesName, DECK, SQUAD_SIZE } from "./squads";
import { newBattle, stepBattle, deploy, squadCost, teamFight, cardBeats, goopBeats, LEVELS, ENERGY_MAX, DROP_MAX, FIELD, MATCH, OVERTIME, DOUBLE_AT, GOOP_CARDS, SPECIES_CARD } from "./battleSim";

const fit = (w, h) => { const scale = Math.min(w / FIELD.W, h / FIELD.H); return { scale, ox: (w - FIELD.W * scale) / 2, oy: (h - FIELD.H * scale) / 2 }; };
const GOOP_LOOK = { swarm: "mini", gang: "goop", spit: "spitter", brute: "big", bulb: "bulb", rush: "goop" };
const beatenBy = (card) => Object.keys(SPECIES_CARD).filter(sp => cardBeats(sp).includes(card));
const goodAgainst = (card) => Object.keys(SPECIES_CARD).filter(sp => goopBeats(card, sp));

export default function SquadBattle({ world, W, myId, onExit }) {
  const [phase, setPhase] = useState("deck");
  const [level, setLevel] = useState(() => { try { return localStorage.getItem("sb_level") || "normal"; } catch { return "normal"; } });
  const stRef = useRef(null);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick(n => n + 1), []);
  const sentRef = useRef(false);
  const start = () => {
    try { localStorage.setItem("sb_level", level); } catch { /* storage blocked */ }
    stRef.current = newBattle(world, myId, level);
    sentRef.current = false;
    setPhase("battle");
  };
  const send = useCallback(() => {
    const r = stRef.current?.b?.result;
    if (r && !sentRef.current) { sentRef.current = true; W.dispatch({ type: "squadbattle_end", won: r.won, secs: r.secs, cids: r.cids, level: r.level }); }
  }, [W]);
  const finish = useCallback(() => { send(); setPhase("end"); }, [send]);
  if (phase === "deck") return <DeckScreen world={world} W={W} myId={myId} level={level} setLevel={setLevel} onStart={start} onExit={onExit} />;
  if (phase === "end") return <EndScreen st={stRef.current} onAgain={() => setPhase("deck")} onExit={onExit} />;
  return <BattleScreen stRef={stRef} rerender={rerender} onDone={finish} onExit={() => { send(); onExit(); }} />;
}

// ── little pictures ──────────────────────────────────────────────────────────
function GoopPic({ card, size = 30 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    const look = GOOP_LOOK[card] || "goop", s = size / (look === "big" ? 70 : 46);
    ctx.save(); ctx.translate(size / 2, size * 0.86); ctx.scale(s, s);
    if (look === "bulb") {
      ctx.fillStyle = "#3d7a3a"; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-15, -18, 0, -20); ctx.quadraticCurveTo(15, -18, 13, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c8ff9a"; ctx.beginPath(); ctx.arc(2, -32, 6, 0, Math.PI * 2); ctx.fill();
    } else drawGoop(ctx, { kind: look, x: 0, y: 0, id: 3, flash: false, hpFrac: 1 }, 0);
    ctx.restore();
  }, [card, size]);
  return <canvas ref={ref} style={{ width: size, height: size, flexShrink: 0 }} />;
}
function Tag({ children, col = "#9ee6a8", bg = "rgba(126,224,129,0.14)" }) {
  return <span style={{ fontSize: 10, fontWeight: 900, padding: "1px 6px", borderRadius: 6, background: bg, color: col, whiteSpace: "nowrap" }}>{children}</span>;
}

// ── Deck ─────────────────────────────────────────────────────────────────────
function DeckScreen({ world, W, myId, level, setLevel, onStart, onExit }) {
  const squads = squadsOf(world, myId);
  const deck = squads.filter(s => s.deck);
  const pool = squadPool(world, myId);
  const [swap, setSwap] = useState(null);              // { si, i }
  const save = (list) => W.dispatch({ type: "squads_set", list });
  const build = () => save(autoSquads(world, myId));
  const toggleDeck = (si) => {
    const on = !squads[si].deck;
    if (on && deck.length >= DECK) return;
    save(squads.map((s, i) => (i === si ? { ...s, deck: on } : s)));
  };
  const pick = (cid) => {
    const list = squads.map(s => ({ ...s, cids: [...s.cids] }));
    const here = list[swap.si], old = here.cids[swap.i];
    const was = list.findIndex(s => s.cids.includes(cid));
    if (was >= 0) list[was].cids[list[was].cids.indexOf(cid)] = old;
    if (old) here.cids[swap.i] = cid; else here.cids.push(cid);
    for (const s of list) s.cids = s.cids.filter(Boolean);
    save(list.filter(s => s.cids.length)); setSwap(null);
  };
  const f = teamFight(world, deck);
  const shown = [...squads.map((s, si) => ({ s, si }))].sort((a, b) => (b.s.deck - a.s.deck) || squadPower(world, b.s) - squadPower(world, a.s));
  return (
    <Shell title="Squad Battle · your deck" onLeave={onExit}>
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: C.dim, maxWidth: 760 }}>
          <b style={{ color: C.text }}>Knock down the goop towers and wreck their Nest.</b> Every squad is 3 of one kind, so a card always means one thing. The goop play cards too, with the same energy, so the trick is answering their cards with the squad that beats them. Creatures fight for about 30 seconds, then head home tired and the card comes back.
        </div>
        <Section title={`Your deck · ${deck.length}/${DECK}`}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button data-auto-squads disabled={pool.length < 2 || !W.canAct} onClick={build} style={btn(!deck.length, { padding: "8px 14px" })}>{squads.length ? "Rebuild squads and deck" : "Build my squads"}</button>
            <span style={{ fontSize: 11, color: C.dim, flex: 1, minWidth: 220 }}>Your best 3 of each kind make a squad, the next best 3 another. The deck takes your best squad of each kind, then the strongest of the rest. Tap a squad's "In deck" to swap it in or out; tap a creature to trade it for another of the same kind.</span>
          </div>
          {!squads.length && <div style={{ fontSize: 13, color: "#ffcf8a", fontWeight: 800 }}>No squads yet. Tap Build my squads!</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {shown.map(({ s, si }) => {
              const C2 = SPECIES_CARD[s.species] || {}, beats = cardBeats(s.species), weak = Object.keys(GOOP_CARDS).filter(c => goopBeats(c, s.species));
              return (
                <div key={s.id} data-squad={s.id} style={{ padding: 8, borderRadius: 12, background: s.deck ? "rgba(176,122,232,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${s.deck ? "rgba(176,122,232,0.5)" : "rgba(255,255,255,0.08)"}`, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ width: 22, height: 22, borderRadius: 11, background: "#7a4fc0", color: "#fff", fontWeight: 900, fontSize: 12, display: "grid", placeItems: "center" }}>{squadCost(s)}</span>
                    <b style={{ fontSize: 14 }}>{s.name}</b>
                    <span style={{ fontSize: 11, color: C.dim }}>{C2.job}</span>
                    <span style={{ flex: 1 }} />
                    <button data-in-deck={s.id} onClick={() => toggleDeck(si)} disabled={!s.deck && deck.length >= DECK} style={btn(!!s.deck, { padding: "3px 10px", fontSize: 11 })}>{s.deck ? "In deck" : deck.length >= DECK ? "Deck full" : "Add to deck"}</button>
                  </div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
                    {beats.length > 0 && <><Tag>Beats</Tag>{beats.map(c => <span key={c} title={GOOP_CARDS[c].name} style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 11, fontWeight: 800 }}><GoopPic card={c} size={20} />{GOOP_CARDS[c].name}</span>)}</>}
                    {weak.length > 0 && <><span style={{ width: 6 }} /><Tag col="#ffb3a0" bg="rgba(255,120,100,0.14)">Watch out for</Tag>{weak.map(c => <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 11, fontWeight: 800, color: "#ffcfbf" }}><GoopPic card={c} size={20} />{GOOP_CARDS[c].name}</span>)}</>}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {[...s.cids, ...(s.cids.length < SQUAD_SIZE ? [null] : [])].map((id, i) => {
                      const c = id && world.creatures[id], on = swap && swap.si === si && swap.i === i;
                      return (
                        <button key={id || `add${i}`} data-member={id || "add"} onClick={() => setSwap(on ? null : { si, i })}
                          style={{ ...btn(on, { padding: 6, width: 100, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 11 }), borderStyle: c ? "solid" : "dashed" }}>
                          {c ? <><Pic c={c} size={34} /><span style={{ fontWeight: 900, maxWidth: 88, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span><span style={{ fontSize: 10, opacity: 0.8 }}>Fight {c.skills?.fight || 1}</span></>
                            : <span style={{ padding: "16px 0" }}>+ add</span>}
                        </button>
                      );
                    })}
                  </div>
                  {swap?.si === si && <SwapList world={world} pool={pool.filter(c => c.species === s.species)} squads={squads} current={s.cids[swap.i]} onPick={pick} />}
                </div>
              );
            })}
          </div>
        </Section>
        <Section title="The goop's cards">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(GOOP_CARDS).map(([k, G]) => (
              <div key={k} data-goop-card={k} style={{ width: 200, padding: 8, borderRadius: 10, background: "rgba(176,122,232,0.06)", border: "1px solid rgba(176,122,232,0.25)", display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}><GoopPic card={k} size={30} /><b style={{ fontSize: 13 }}>{G.name}</b><span style={{ marginLeft: "auto", fontSize: 11, color: "#c9a7ff", fontWeight: 900 }}>{G.cost}</span></div>
                <span style={{ fontSize: 11, color: C.dim }}>{G.job}</span>
                <span style={{ fontSize: 11 }}><Tag>Beat it with</Tag> {beatenBy(k).map(speciesName).join(", ") || "anything big"}</span>
                {goodAgainst(k).length > 0 && <span style={{ fontSize: 11, color: "#ffcfbf" }}>Strong vs {goodAgainst(k).map(speciesName).join(", ")}</span>}
              </div>
            ))}
          </div>
        </Section>
        <Section title="How tough">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(LEVELS).map(([k, L]) => (
              <button key={k} data-level={k} onClick={() => setLevel(k)} style={btn(level === k, { padding: "8px 14px" })}>{L.name}<span style={{ display: "block", fontSize: 10, fontWeight: 700, opacity: 0.8 }}>win: {L.coins} coins</span></button>
            ))}
          </div>
          <div style={{ fontSize: 11, color: C.dim }}>Harder goop think faster and pick better answers. They grow with your deck (average Fight {f.toFixed(1)}). Everyone you play gets Fight practice, win or lose.</div>
        </Section>
      </div>
      <div style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid rgba(255,255,255,0.08)", justifyContent: "flex-end", alignItems: "center" }}>
        {deck.length < 4 && squads.length > 0 && <span style={{ fontSize: 12, color: "#ffcf8a", fontWeight: 800 }}>Put at least 4 squads in your deck</span>}
        <button data-go disabled={deck.length < Math.min(4, squads.length) || !deck.length} onClick={onStart} style={bigBtn(deck.length >= Math.min(4, squads.length) && deck.length > 0)}>Battle!</button>
      </div>
    </Shell>
  );
}

function SwapList({ world, pool, squads, current, onPick }) {
  const where = (id) => squads.find(s => s.cids.includes(id));
  const list = pool.filter(c => c.id !== current).sort((a, b) => fightPower(b) - fightPower(a)).slice(0, 30);
  return (
    <div data-swap-list style={{ display: "flex", gap: 6, overflowX: "auto", padding: 8, borderRadius: 10, background: "rgba(0,0,0,0.25)" }}>
      {!list.length && <span style={{ fontSize: 12, color: C.dim }}>No other {speciesName(pool[0]?.species || "")}s to swap in.</span>}
      {list.map(c => (
        <button key={c.id} data-swap={c.id} onClick={() => onPick(c.id)} style={btn(false, { padding: 5, minWidth: 88, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, fontSize: 10 })}>
          <Pic c={c} size={30} />
          <span style={{ fontWeight: 900, fontSize: 11, maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
          <span style={{ opacity: 0.8 }}>Fight {c.skills?.fight || 1}</span>
          <span style={{ opacity: 0.6 }}>{where(c.id)?.name || "free"}</span>
        </button>
      ))}
    </div>
  );
}

// ── Battle ───────────────────────────────────────────────────────────────────
function BattleScreen({ stRef, rerender, onDone, onExit }) {
  const canvasRef = useRef(null);
  const [armed, setArmed] = useState(null);
  const drag = useRef(null);
  const [, setDragTick] = useState(0);
  const armedRef = useRef(null); armedRef.current = armed;
  const doneRef = useRef(false);

  useEffect(() => {
    let raf = 0, last = performance.now(), lastHud = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const st = stRef.current; if (!st) return;
      stepBattle(st, dt);
      draw(canvasRef.current, st, now / 1000, drag.current?.over ? drag.current : armedRef.current ? {} : null);
      if (now - lastHud > 150) { lastHud = now; rerender(); }
      if (st.b.result && !doneRef.current) { doneRef.current = true; setTimeout(onDone, 2200); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stRef, rerender, onDone]);

  const toField = (cx, cy) => {
    const cv = canvasRef.current; if (!cv) return null;
    const r = cv.getBoundingClientRect(), { scale, ox, oy } = fit(r.width, r.height);
    return { x: (cx - r.left - ox) / scale, y: (cy - r.top - oy) / scale, inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom };
  };
  const tryDeploy = (sq, cx, cy) => {
    const p = toField(cx, cy), st = stRef.current;
    if (!p?.inside || !st) return false;
    const ok = deploy(st, sq, p.x, p.y);
    if (ok) { setArmed(null); rerender(); }
    return ok;
  };
  const onCardDown = (e, sq, can) => {
    if (!can) return;
    drag.current = { sq, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: false };
    const move = (ev) => {
      const d = drag.current; if (!d) return;
      d.x = ev.clientX; d.y = ev.clientY;
      if (Math.hypot(d.x - d.sx, d.y - d.sy) > 8) d.moved = true;
      const p = toField(d.x, d.y); d.over = !!p?.inside; d.ax = p?.x; d.ay = p?.y;
      setDragTick(n => n + 1);
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      const d = drag.current; drag.current = null;
      if (!d) return;
      if (d.moved) tryDeploy(d.sq, ev.clientX, ev.clientY);
      else setArmed(a => (a === d.sq ? null : d.sq));
      setDragTick(n => n + 1);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };
  const onFieldTap = (e) => { if (armed) tryDeploy(armed, e.clientX, e.clientY); };

  const st = stRef.current;
  if (!st) return null;
  const b = st.b, d = drag.current;
  const left = b.overtime ? MATCH + OVERTIME - st.t : MATCH - st.t;
  const clock = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left) % 60)).padStart(2, "0")}`;
  const double = st.t >= DOUBLE_AT;
  return (
    <Shell title="Squad Battle" onLeave={onExit}
      right={<span style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 13, fontWeight: 900 }}>
        <span data-crowns style={{ color: "#ffd65a" }}>You {b.crowns[0]} · {b.crowns[1]} Goop</span>
        <span data-clock style={{ color: b.overtime ? "#ff8a8a" : double ? "#e2c8ff" : C.text }}>{b.overtime ? "OT " : ""}{clock}</span>
        <button data-pause onClick={() => { st.paused = !st.paused; rerender(); }} style={btn(st.paused, { padding: "4px 10px", fontSize: 12 })}>{st.paused ? "Go" : "Pause"}</button>
      </span>}>
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        <canvas data-field ref={canvasRef} onPointerUp={onFieldTap} style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }} />
        {st.wait > 0 && <Banner>Get ready…</Banner>}
        {st.paused && <Banner>PAUSED<div style={{ fontSize: 12, color: C.dim }}>you can still play cards</div></Banner>}
        {st.log[0] && <div style={{ position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)", fontSize: 12, fontWeight: 800, color: "#fff", background: "rgba(15,10,30,0.6)", padding: "4px 10px", borderRadius: 10, pointerEvents: "none", whiteSpace: "nowrap" }}>{st.log[0]}</div>}
        {armed && <div style={{ position: "absolute", bottom: 8, left: 8, fontSize: 12, fontWeight: 900, color: "#1a1300", background: "#ffd65a", padding: "4px 10px", borderRadius: 10, pointerEvents: "none" }}>Tap your side of the field: top or bottom lane</div>}
        {b.result && <Banner big col={b.result.won ? "#ffd65a" : "#ff8a8a"}>{b.result.won ? "YOU WIN!" : "THE GOOP WIN"}<div style={{ fontSize: 18 }}>{b.result.crowns[0]} – {b.result.crowns[1]}</div></Banner>}
      </div>
      <Hand st={st} armed={armed} dragging={d?.moved ? d.sq : null} onCardDown={onCardDown} double={double} />
      {d?.moved && (
        <div style={{ position: "fixed", left: d.x, top: d.y, transform: "translate(-50%,-110%)", pointerEvents: "none", zIndex: 99, display: "flex", gap: 2, padding: 4, borderRadius: 10, background: d.over && d.ax <= DROP_MAX ? "rgba(126,224,129,0.85)" : "rgba(255,120,120,0.85)" }}>
          {b.squads[d.sq].cids.map(id => <Pic key={id} c={b.cr[id]} size={28} />)}
        </div>
      )}
    </Shell>
  );
}
function Banner({ children, big, col = "#ffe08a" }) {
  return <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%,-50%)", fontSize: big ? 40 : 28, fontWeight: 900, color: col, textShadow: "0 3px 0 rgba(0,0,0,0.5)", pointerEvents: "none", textAlign: "center" }}>{children}</div>;
}

function Hand({ st, armed, dragging, onCardDown, double }) {
  const b = st.b, next = b.queue[0];
  return (
    <div style={{ display: "flex", gap: 8, padding: "6px 10px", borderTop: "1px solid rgba(255,255,255,0.08)", alignItems: "stretch", background: "#13201a" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, minWidth: 66 }}>
        <span style={{ fontSize: 10, fontWeight: 900, color: "#c9a7ff", letterSpacing: "0.06em" }}>{double ? "ENERGY ×2" : "ENERGY"}</span>
        <span data-energy style={{ fontSize: 20, fontWeight: 900, color: "#e2c8ff" }}>{Math.floor(b.energy)}<span style={{ fontSize: 12, color: C.dim }}>/{ENERGY_MAX}</span></span>
        <div style={{ display: "flex", gap: 2 }}>{Array.from({ length: ENERGY_MAX }, (_, i) => <span key={i} style={{ width: 5, height: 9, borderRadius: 2, background: i < Math.floor(b.energy) ? "#b07ae8" : i < b.energy ? "rgba(176,122,232,0.45)" : "rgba(255,255,255,0.1)" }} />)}</div>
      </div>
      <div style={{ display: "flex", gap: 6, flex: 1, overflowX: "auto" }}>
        {b.hand.map(id => {
          const sq = b.squads[id], cost = squadCost(sq), can = b.energy >= cost && !b.result, on = armed === id || dragging === id;
          const beats = cardBeats(sq.species);
          return (
            <div key={id} data-card={id} onPointerDown={(e) => onCardDown(e, id, can)}
              style={{ flex: "1 1 0", minWidth: 112, maxWidth: 180, padding: "5px 6px", borderRadius: 12, cursor: can ? "grab" : "default", touchAction: "none",
                background: on ? "rgba(255,214,90,0.2)" : "rgba(255,255,255,0.05)", border: `2px solid ${on ? "#ffd65a" : can ? "rgba(176,122,232,0.6)" : "rgba(255,255,255,0.1)"}`, opacity: can ? 1 : 0.5, display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 19, height: 19, borderRadius: 10, background: "#7a4fc0", color: "#fff", fontWeight: 900, fontSize: 11, display: "grid", placeItems: "center", flex: "none" }}>{cost}</span>
                <span style={{ fontSize: 11, fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sq.name}</span>
              </div>
              <div style={{ display: "flex", gap: 1, justifyContent: "center" }}>{sq.cids.map(cid => <Pic key={cid} c={b.cr[cid]} size={26} />)}</div>
              <div style={{ display: "flex", gap: 2, alignItems: "center", justifyContent: "center", minHeight: 18 }}>
                {beats.length ? <><span style={{ fontSize: 9, fontWeight: 900, color: "#9ee6a8" }}>BEATS</span>{beats.map(c => <GoopPic key={c} card={c} size={18} />)}</> : <span style={{ fontSize: 9, fontWeight: 800, color: C.dim }}>{ROLES[sq.species]?.role}</span>}
              </div>
            </div>
          );
        })}
        {!b.hand.length && <span style={{ fontSize: 12, color: C.dim, alignSelf: "center" }}>All your squads are out fighting!</span>}
      </div>
      {next && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, minWidth: 50, opacity: 0.7 }}>
          <span style={{ fontSize: 9, fontWeight: 900, color: C.dim }}>NEXT</span>
          <div style={{ display: "flex", flexWrap: "wrap", width: 42, justifyContent: "center" }}>{b.squads[next].cids.map(cid => <Pic key={cid} c={b.cr[cid]} size={20} />)}</div>
        </div>
      )}
    </div>
  );
}

// ── Drawing the field ────────────────────────────────────────────────────────
function drawField(ctx, st, t, aim) {
  const [top, bot] = FIELD.LANES, M = FIELD.MID;
  // lanes (dirt paths)
  ctx.save();
  ctx.strokeStyle = "rgba(150,110,60,0.45)"; ctx.lineWidth = 46; ctx.lineCap = "round";
  for (const y of [top, bot]) { ctx.beginPath(); ctx.moveTo(120, y); ctx.lineTo(840, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(70, 270); ctx.lineTo(175, top); ctx.moveTo(70, 270); ctx.lineTo(175, bot); ctx.moveTo(890, 270); ctx.lineTo(785, top); ctx.moveTo(890, 270); ctx.lineTo(785, bot); ctx.stroke();
  // the river and two bridges
  ctx.fillStyle = "#4aa3d8"; ctx.fillRect(M - 22, 40, 44, FIELD.H - 40);
  ctx.fillStyle = "rgba(255,255,255,0.25)"; for (let y = 50; y < FIELD.H; y += 34) ctx.fillRect(M - 14 + Math.sin(t * 2 + y) * 4, y, 10, 3);
  for (const y of [top, bot]) {
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(M - 30, y - 26, 60, 52);
    ctx.strokeStyle = "#5e3b1a"; ctx.lineWidth = 2; for (let x = M - 26; x < M + 30; x += 10) { ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x, y + 26); ctx.stroke(); }
  }
  // your side, bright while you aim a card
  if (aim) {
    ctx.fillStyle = "rgba(255,214,90,0.10)"; ctx.fillRect(110, 40, DROP_MAX - 110, FIELD.H - 40);
    ctx.strokeStyle = "rgba(255,214,90,0.9)"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 16;
    ctx.beginPath(); ctx.moveTo(DROP_MAX, 40); ctx.lineTo(DROP_MAX, FIELD.H); ctx.moveTo(110, FIELD.H / 2); ctx.lineTo(DROP_MAX, FIELD.H / 2); ctx.stroke(); ctx.setLineDash([]);
    if (aim.ax != null && aim.ax <= DROP_MAX + 40) {
      const lane = aim.ay < FIELD.H / 2 ? top : bot, x = Math.max(110, Math.min(DROP_MAX, aim.ax)), y = Math.max(lane - 70, Math.min(lane + 70, aim.ay));
      ctx.strokeStyle = "#ffd65a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 34, 46, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // buildings
  for (const bd of st.bld) {
    if (bd.kind === "king") {
      if (bd.side === 0) drawBarn(ctx, { x: bd.x, y: bd.y - 10, hp: bd.hp, maxHp: bd.maxHp, flash: bd.flash }, t);
      else if (bd.hp > 0) drawNest(ctx, { x: bd.x, y: bd.y + 30, hp: bd.hp, maxHp: bd.maxHp, flash: bd.flash, st: {} }, t);
      else rubble(ctx, bd.x, bd.y + 20, "#4a2a70");
      continue;
    }
    if (bd.hp <= 0) { rubble(ctx, bd.x, bd.y, bd.side === 0 ? "#6b4a2a" : "#4a2a70"); continue; }
    tower(ctx, bd, t);
  }
  ctx.restore();
}
function rubble(ctx, x, y, col) {
  ctx.fillStyle = col; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 24 + i * 9, y + 8 + (i % 2) * 5, 7 + (i % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
}
function tower(ctx, bd, t) {
  const { x, y } = bd, mine = bd.side === 0, f = bd.hp / bd.maxHp, hurt = bd.flash > 0;
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, y + 22, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (mine) {
    ctx.fillStyle = hurt ? "#e8c890" : "#a9773f"; ctx.strokeStyle = "#5e3b1a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x - 22, y + 22); ctx.lineTo(x - 17, y - 40); ctx.lineTo(x + 17, y - 40); ctx.lineTo(x + 22, y + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7a5228"; ctx.fillRect(x - 24, y - 48, 48, 10);
    ctx.strokeStyle = "#3d2a14"; ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x, y - 70); ctx.stroke();
    ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x + 18 + Math.sin(t * 4) * 2, y - 64); ctx.lineTo(x, y - 58); ctx.closePath(); ctx.fill();
  } else {
    const g = ctx.createLinearGradient(x, y - 60, x, y + 20); g.addColorStop(0, hurt ? "#ffffff" : "#a876e0"); g.addColorStop(1, "#4a2a80");
    ctx.fillStyle = g; ctx.strokeStyle = "#2a1450"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x - 24, y + 22); ctx.quadraticCurveTo(x - 20, y - 30, x, y - 62); ctx.quadraticCurveTo(x + 20, y - 30, x + 24, y + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.ellipse(x, y - 26, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e0262f"; ctx.beginPath(); ctx.arc(x - 2, y - 26, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x - 28, y - 86, 56, 8);
  ctx.fillStyle = f < 0.3 ? "#ff6b6b" : mine ? "#7ee081" : "#c49bff"; ctx.fillRect(x - 27, y - 85, 54 * f, 6);
}
function draw(cv, st, t, aim) {
  if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#14261a"; ctx.fillRect(0, 0, cv.width, cv.height);
  const { scale, ox, oy } = fit(w, h);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
  drawFight(ctx, { squad: st.squad, enemies: st.enemies, fx: st.fx, drawUnder: (c, tt) => drawField(c, st, tt, aim) }, t, { selected: null, drag: null, canControl: () => true });
  // a thin stamina bar under each creature: when it runs out they head home
  for (const u of st.squad) if (!u.ko && u.maxLife) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(u.x - 14, u.y + 9, 28, 3); ctx.fillStyle = "#e2c8ff"; ctx.fillRect(u.x - 14, u.y + 9, 28 * Math.max(0, u.life / u.maxLife), 3); }
}

// ── End ──────────────────────────────────────────────────────────────────────
function EndScreen({ st, onAgain, onExit }) {
  const r = st?.b?.result, L = LEVELS[r?.level] || LEVELS.normal;
  const coins = r ? (r.secs >= 20 ? Math.round(L.coins * (r.won ? 1 : 0.25)) : 0) : 0;
  return (
    <Shell title="Squad Battle" onLeave={onExit}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 16, textAlign: "center" }}>
        <div style={{ fontSize: 34, fontWeight: 900, color: r?.won ? "#ffd65a" : C.text }}>{r ? (r.won ? "You win!" : "The goop win this one") : "Battle over"}</div>
        {r && <div style={{ fontSize: 26, fontWeight: 900 }}><span style={{ color: "#ffd65a" }}>{r.crowns[0]}</span> <span style={{ color: C.dim, fontSize: 16 }}>crowns</span> <span style={{ color: "#c49bff" }}>{r.crowns[1]}</span></div>}
        {r && <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", fontSize: 14, fontWeight: 800 }}>
          <span style={{ color: "#ffd65a" }}>+{coins} coins</span><span>{L.name}</span><span>{r.drops} squads played</span>{r.overtime && <span style={{ color: "#ff8a8a" }}>went to overtime</span>}<span style={{ color: C.dim }}>{Math.floor(r.secs / 60)}:{String(r.secs % 60).padStart(2, "0")}</span>
        </div>}
        {r && <div style={{ fontSize: 12, color: C.dim }}>{r.cids.length} creature{r.cids.length === 1 ? "" : "s"} got Fight practice.</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button data-again onClick={onAgain} style={bigBtn(true)}>Again</button>
          <button onClick={onExit} style={btn(false, { padding: "12px 18px" })}>Back to the farm</button>
        </div>
      </div>
    </Shell>
  );
}