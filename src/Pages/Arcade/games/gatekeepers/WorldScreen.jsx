// Gatekeepers: the overworld screen. Tap a square to see what's there and the path to it,
// tap it again (or press Go) to walk. Green dots = you get there today, orange = a later day.
// Drag to look around. Arrow keys / WASD walk one square.
import React, { useEffect, useRef, useState } from "react";
import { C } from "../../ui";
import { sfx } from "../walk-3d/sfx";
import { CREATURES, MINES, DENS, RES, STEPS_PER_DAY, armyPower, danger } from "./gkData";
import { T, passableTile } from "./mapGen";
import {
  levelMap, findPath, step, objHere, guardOf, isMine, seen, claim, passGate, endDay, townAtHero, townId, weekOf, dayOfWeek, dailyIncome,
} from "./world";
import { drawWorld, TS } from "./drawWorld";
import { Pic, btn, ghostBtn, Res, ArmyRow, Modal, FONT } from "./gkUi";

const isTouch = () => typeof window !== "undefined" && (("ontouchstart" in window) || navigator.maxTouchPoints > 0);
const WALK_SPEED = 7;                                    // squares a second

export default function WorldScreen({ w, wref, act, onTown, onFight, onLeave, onNewGame, toast }) {
  const canvasRef = useRef(null), wrapRef = useRef(null);
  const wRef = wref;                                     // always the newest world (even between redraws)
  const [sel, setSel] = useState(null);                  // the square you tapped
  const [path, setPath] = useState(null);                // the walk to it
  const [modal, setModal] = useState(null);              // { k: "fight" | "gate" | "army" | "towns", obj }
  const [, setTick] = useState(0);
  const V = useRef({ cam: { x: 0, y: 0 }, follow: true, anim: null, queue: [], walking: false, drag: null, zoom: 1, base: 1, userZoom: 1, pan: null, pointers: new Map(), pinch: null, vw: 0, vh: 0, lv: w.hero.lv });
  const pathRef = useRef(null); pathRef.current = path;
  if (typeof window !== "undefined") window.__gkView = V.current;          // (for testing: the camera)
  const heroP = armyPower(w.hero.army);

  // ── walking, one square at a time ──
  const stopWalking = () => { V.current.queue = []; V.current.walking = false; };
  const takeStep = () => {
    const v = V.current, next = v.queue[0];
    if (!next) { v.walking = false; setTick(n => n + 1); return; }
    const before = { x: wRef.current.hero.x, y: wRef.current.hero.y };
    const r = act(wr => step(wr, next.x, next.y));
    const last = v.queue.length === 1;
    if (r.k === "tired") { stopWalking(); setPath(v.queue.length ? [...v.queue] : null); toast("Out of steps for today. Press End day to rest.", "warn"); return; }
    if (r.k === "visit") {
      stopWalking(); setPath(null); setSel(null);
      const o = r.obj, guard = guardOf(wRef.current, wRef.current.hero.lv, o);
      if (guard) setModal({ k: "fight", obj: o });
      else { const text = act(wr => claim(wr, o)); if (text) { toast(text, "good"); sfx.fanfare(); } }
      return;
    }
    v.queue.shift();
    v.anim = { from: before, to: { x: next.x, y: next.y }, t: 0 };
    if (r.k === "picked") { toast(r.text, "good"); sfx.pop(); }
    if (r.k === "town" && r.picked) toast(`${r.picked} creatures from the town joined your army.`, "good");
    if (r.k === "town" && last) { v.after = () => onTown(townId(wRef.current.hero.lv, r.obj.id)); }
    if (r.k === "gate") { v.queue = []; v.after = () => setModal({ k: "gate", obj: r.obj }); }
    setPath(v.queue.length ? [...v.queue] : null);
    if (!v.queue.length) setSel(null);
  };
  const go = (p) => {
    if (!p?.length) return;
    if (wRef.current.steps < 1) { toast("Out of steps for today. Press End day to rest.", "warn"); sfx.beep(false); return; }
    const v = V.current; v.queue = [...p]; v.walking = true; v.follow = true;
    if (!v.anim) takeStep();
  };

  // ── the loop: animate the hero, move the camera, draw ──
  useEffect(() => {
    let raf = 0, last = performance.now(), lastDraw = 0;
    const cv = canvasRef.current, ctx = cv.getContext("2d");
    const touch = isTouch(), minFrame = touch ? 1000 / 31 : 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const v = V.current, wr = wRef.current, m = levelMap(wr, wr.hero.lv);
      v.map = m;
      if (v.lv !== wr.hero.lv) { v.lv = wr.hero.lv; v.anim = null; v.follow = true; v.snap = true; }
      if (v.anim) {
        v.anim.t += dt * WALK_SPEED;
        if (v.anim.t >= 1) {
          v.anim = null;
          const after = v.after; v.after = null;
          if (after) after();
          else if (v.walking) takeStep();
        }
      }
      const hp = v.anim ? { x: v.anim.from.x + (v.anim.to.x - v.anim.from.x) * v.anim.t, y: v.anim.from.y + (v.anim.to.y - v.anim.from.y) * v.anim.t } : { x: wr.hero.x, y: wr.hero.y };
      // the screen
      const vw = cv.clientWidth, vh = cv.clientHeight, dpr = Math.min(touch ? 1.5 : 2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) { cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
      v.base = Math.max(0.7, Math.min(1.45, vw / (14 * TS)));          // normal zoom: about 14 squares across
      const zoom = zoomFor(v, v.userZoom);
      v.zoom = zoom; v.vw = vw; v.vh = vh;
      // hold an arrow button to look around
      if (v.pan) { v.follow = false; v.cam.x += v.pan[0] * 700 * dt / zoom; v.cam.y += v.pan[1] * 700 * dt / zoom; }
      // camera: follow the hero unless you're looking around
      if (v.follow) {
        const tx = (hp.x + 0.5) * TS - vw / zoom / 2, ty = (hp.y + 0.5) * TS - vh / zoom / 2;
        const k = v.snap ? 1 : Math.min(1, dt * 6);
        v.cam.x += (tx - v.cam.x) * k; v.cam.y += (ty - v.cam.y) * k; v.snap = false;
      }
      clampCam(v, m);
      if (now - lastDraw < minFrame) return;
      lastDraw = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const myP = armyPower(wr.hero.army);
      drawWorld(ctx, wr, { map: m, cam: v.cam, zoom, vw, vh, t: now / 1000, path: pathRef.current, steps: wr.steps, sel: selRef.current, hero: hp, walking: !!v.anim,
        dangerOf: (g) => danger(armyPower(g), myP).color });
    };
    V.current.snap = true;
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);                                                // eslint-disable-line react-hooks/exhaustive-deps
  const selRef = useRef(null); selRef.current = sel;

  // zoom in/out, keeping the point at (fx, fy) on the screen in the same place
  const zoomTo = (mul, fx = V.current.vw / 2, fy = V.current.vh / 2) => {
    const v = V.current, old = v.zoom;
    v.userZoom = Math.max(0.3, Math.min(2.2, mul));
    const z = zoomFor(v, v.userZoom);
    v.cam.x += fx / old - fx / z; v.cam.y += fy / old - fy / z;
    v.zoom = z; v.follow = false;
    if (v.map) clampCam(v, v.map);
    setTick(n => n + 1);
  };
  const wholeMap = () => {                                   // zoom out until the whole level fits
    const v = V.current, m = v.map; if (!m) return;
    const fit = Math.min(v.vw / (m.w * TS), (v.vh - 140) / (m.h * TS));
    v.userZoom = Math.max(0.3, fit / v.base); v.zoom = zoomFor(v, v.userZoom); v.follow = false;
    v.cam.x = (m.w * TS - v.vw / v.zoom) / 2; v.cam.y = (m.h * TS - v.vh / v.zoom) / 2;
    setTick(n => n + 1);
  };
  // mouse wheel zooms (needs a real listener so the page itself doesn't scroll)
  useEffect(() => {
    const cv = canvasRef.current;
    const onWheel = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomTo(V.current.userZoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => cv.removeEventListener("wheel", onWheel);
  }, []);                                                // eslint-disable-line react-hooks/exhaustive-deps

  // ── tapping and dragging ──
  const toTile = (e) => {
    const r = canvasRef.current.getBoundingClientRect(), v = V.current;
    return { x: Math.floor(((e.clientX - r.left) / v.zoom + v.cam.x) / TS), y: Math.floor(((e.clientY - r.top) / v.zoom + v.cam.y) / TS) };
  };
  // one finger (or the mouse) drags the map; two fingers pinch to zoom
  const pinchInfo = () => {
    const [a, b] = [...V.current.pointers.values()], r = canvasRef.current.getBoundingClientRect();
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  };
  const onDown = (e) => {
    const v = V.current;
    v.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ }
    if (v.pointers.size === 1) v.drag = { x: e.clientX, y: e.clientY, cx: v.cam.x, cy: v.cam.y, moved: false };
    if (v.pointers.size === 2) { v.pinch = pinchInfo(); if (v.drag) v.drag.moved = true; v.follow = false; }
  };
  const onMove = (e) => {
    const v = V.current;
    if (!v.pointers.has(e.pointerId)) return;
    v.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (v.pinch && v.pointers.size >= 2) {
      const p = pinchInfo();
      v.cam.x -= (p.x - v.pinch.x) / v.zoom; v.cam.y -= (p.y - v.pinch.y) / v.zoom;
      if (v.pinch.d > 0) zoomTo(v.userZoom * (p.d / v.pinch.d), p.x, p.y);
      v.pinch = p;
      return;
    }
    const d = v.drag; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 10) { d.moved = true; v.follow = false; }
    if (d.moved) { v.cam.x = d.cx - dx / v.zoom; v.cam.y = d.cy - dy / v.zoom; }
  };
  const onUp = (e) => {
    const vv = V.current;
    vv.pointers.delete(e.pointerId);
    if (vv.pointers.size < 2) vv.pinch = null;
    if (vv.pointers.size > 0) return;
    const d = vv.drag; vv.drag = null;
    if (!d || d.moved) return;
    const v = V.current;
    if (v.walking) { stopWalking(); setPath(null); return; }      // tap while walking = stop
    const tile = toTile(e), wr = wRef.current, m = levelMap(wr, wr.hero.lv);
    if (tile.x < 0 || tile.y < 0 || tile.x >= m.w || tile.y >= m.h) return;
    if (tile.x === wr.hero.x && tile.y === wr.hero.y) {           // tapped yourself
      const t = townAtHero(wr);
      if (t) onTown(townId(t.lv, t.obj)); else setModal({ k: "army" });
      setSel(null); setPath(null); return;
    }
    if (sel && sel.x === tile.x && sel.y === tile.y && path) { go(path); return; }
    setSel(tile);
    setPath(findPath(wr, tile.x, tile.y));                           // you can head into the fog too
    v.follow = false;
  };

  // arrow keys walk one square
  useEffect(() => {
    const onKey = (e) => {
      if (modal || e.target?.tagName === "INPUT") return;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key];
      if (!d || V.current.walking) return;
      e.preventDefault();
      const wr = wRef.current, p = findPath(wr, wr.hero.x + d[0], wr.hero.y + d[1]);
      if (p && p.length === 1) { setSel(null); setPath(null); go(p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });                                                    // eslint-disable-line react-hooks/exhaustive-deps

  const endTheDay = () => {
    stopWalking();
    const news = act(wr => endDay(wr));
    sfx.whoosh();
    for (const n of news) toast(n, "info");
  };
  const info = sel ? describe(w, sel, heroP) : null;
  const town = townAtHero(w);
  const towns = Object.entries(w.towns);
  const inc = dailyIncome(w);

  return (
    <div ref={wrapRef} style={{ position: "fixed", inset: 0, background: "#0d0b1a", color: C.text, fontFamily: FONT, userSelect: "none", WebkitUserSelect: "none" }}>
      <canvas ref={canvasRef} data-map onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={(e) => { const v = V.current; v.pointers.delete(e.pointerId); v.pinch = null; v.drag = null; }}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none", cursor: "pointer" }} />
      {/* top bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "44px 10px 8px", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", background: "linear-gradient(rgba(13,11,26,0.92), rgba(13,11,26,0.75) 75%, transparent)", pointerEvents: "none" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", pointerEvents: "auto" }}>
          <button onClick={onLeave} style={ghostBtn({ background: "rgba(13,11,26,0.6)" })}>← rooms</button>
          <span style={{ fontWeight: 900 }}>Level {w.hero.lv}</span>
          <span style={{ color: C.dim, fontSize: 13 }}>Week {weekOf(w.day)}, day {dayOfWeek(w.day)}</span>
          <span title={`+${inc.gold} gold a day`}><Res r="gold" n={w.res.gold} /></span>
          <span title={`+${inc.wood} wood a day`}><Res r="wood" n={w.res.wood} /></span>
          <span title={`+${inc.stone} stone a day`}><Res r="stone" n={w.res.stone} /></span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <span style={{ color: C.dim }}>steps</span>
            <span style={{ width: 70, height: 9, borderRadius: 5, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${(100 * w.steps) / STEPS_PER_DAY}%`, background: "#7ee081" }} /></span>
            <b>{w.steps}</b>
          </span>
        </div>
        <span style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: 6, pointerEvents: "auto" }}>
          <button data-army onClick={() => setModal({ k: "army" })} style={ghostBtn({ background: "rgba(13,11,26,0.6)", color: C.text })}>Army ({heroP})</button>
          <button data-town onClick={() => (town ? onTown(townId(town.lv, town.obj)) : towns.length === 1 ? onTown(towns[0][0]) : setModal({ k: "towns" }))} style={ghostBtn({ background: "rgba(13,11,26,0.6)", color: C.text })}>{town ? "Enter town" : "Towns"}</button>
          <button data-endday onClick={endTheDay} style={btn(true, w.steps === 0 ? { boxShadow: "0 0 0 3px rgba(255,204,77,0.45)" } : {})}>End day</button>
        </div>
      </div>
      {/* map controls: look around and zoom */}
      <MapControls pan={(d) => { V.current.pan = d; }} zoomIn={() => zoomTo(V.current.userZoom * 1.3)} zoomOut={() => zoomTo(V.current.userZoom / 1.3)}
        whole={wholeMap} findHero={() => { const v = V.current; v.userZoom = 1; v.follow = true; setTick(n => n + 1); }} />
      {/* what you tapped */}
      {info && (
        <div data-info style={{ position: "absolute", left: 10, right: 10, bottom: 10, margin: "0 auto", maxWidth: 640, background: "rgba(26,22,48,0.94)", border: `1px solid ${C.border}`, borderRadius: 16, padding: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <div style={{ fontWeight: 900 }}>{info.title}</div>
            {info.text && <div style={{ fontSize: 13, color: C.dim }}>{info.text}</div>}
            {info.guard && <div style={{ marginTop: 6, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <ArmyRow army={info.guard} size={30} f={-1} />
              <span style={{ fontSize: 12, fontWeight: 800, color: info.danger.color }}>{armyPower(info.guard)} power · {info.danger.label}</span>
            </div>}
            <div style={{ fontSize: 12, marginTop: 4, color: path ? (path.length <= w.steps ? "#7ee081" : "#ffa04a") : C.dim }}>
              {path ? (path.length <= w.steps ? `${path.length} steps: you can get there today.` : `${path.length} steps: about ${Math.ceil((path.length - w.steps) / STEPS_PER_DAY) + 1} days.`) : info.unseen ? "You can't find a way there (yet)." : info.blocked ? "You can't walk there." : "You can't find a way there."}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => { setSel(null); setPath(null); }} style={ghostBtn()}>Close</button>
            {path && <button data-go onClick={() => go(path)} style={btn(true, { fontSize: 16, padding: "10px 22px" })}>Go</button>}
          </div>
        </div>
      )}
      {!info && (
        <div style={{ position: "absolute", bottom: 12, left: 0, right: 0, textAlign: "center", fontSize: 12, color: C.dim, pointerEvents: "none" }}>
          Tap a square to see what's there, tap it again to walk. Drag, pinch, or use the buttons on the right to look around.
        </div>
      )}
      {/* boxes */}
      {modal?.k === "fight" && (() => {
        const o = modal.obj, guard = guardOf(w, w.hero.lv, o), dg = danger(armyPower(guard), heroP), d = describe(w, o, heroP);
        return (
          <Modal onClose={() => setModal(null)}>
            <div style={{ fontSize: 22, fontWeight: 900 }}>{d.title}</div>
            <div style={{ color: C.dim, fontSize: 14 }}>{d.fightText}</div>
            <ArmyRow army={guard} size={40} f={-1} />
            <div style={{ fontWeight: 800, color: dg.color }}>{armyPower(guard)} power against your {heroP}: {dg.label}</div>
            {!heroP && <div style={{ color: "#ff8a95" }}>You don't have an army! Recruit some creatures in town first.</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => setModal(null)} style={ghostBtn()}>Not now</button>
              <button data-fight-yes disabled={!heroP} onClick={() => { setModal(null); onFight(o); }} style={btn(!!heroP, { fontSize: 16 })}>Fight!</button>
            </div>
          </Modal>
        );
      })()}
      {modal?.k === "gate" && (
        <Modal onClose={() => setModal(null)}>
          <div style={{ fontSize: 22, fontWeight: 900 }}>{modal.obj.kind === "gate" ? `The gate to level ${w.hero.lv + 1}` : `The gate back to level ${w.hero.lv - 1}`}</div>
          <div style={{ color: C.dim }}>{modal.obj.kind === "gate"
            ? (w.maxLevel > w.hero.lv ? "You've been through before." : "Through here the wild creatures are tougher. You'll find a town there you can win.")
            : "Your towns and mines back there are still yours."}</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button onClick={() => setModal(null)} style={ghostBtn()}>Stay here</button>
            <button data-gate-go onClick={() => { act(wr => passGate(wr, modal.obj)); setModal(null); setSel(null); setPath(null); sfx.whoosh(); }} style={btn(true, { fontSize: 16 })}>Go through</button>
          </div>
        </Modal>
      )}
      {modal?.k === "army" && (
        <Modal onClose={() => setModal(null)}>
          <div style={{ fontSize: 22, fontWeight: 900 }}>Your army <span style={{ fontSize: 14, color: C.dim }}>{heroP} power</span></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {Object.keys(w.hero.army).sort((a, b) => CREATURES[a].power - CREATURES[b].power).map(t => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Pic type={t} size={42} />
                <div style={{ flex: 1 }}><b>{CREATURES[t].name}</b> <span style={{ color: C.accent }}>x{w.hero.army[t]}</span></div>
                <span style={{ color: C.dim, fontSize: 12 }}>{CREATURES[t].power * w.hero.army[t]} power</span>
              </div>
            ))}
            {!heroP && <div style={{ color: C.dim }}>Nobody yet. Recruit creatures in a town.</div>}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
            <button onClick={() => { setModal(null); onNewGame(); }} style={ghostBtn({ fontSize: 12 })}>Start a new world</button>
            <button onClick={() => setModal(null)} style={btn(true)}>Close</button>
          </div>
        </Modal>
      )}
      {modal?.k === "towns" && (
        <Modal onClose={() => setModal(null)}>
          <div style={{ fontSize: 22, fontWeight: 900 }}>Your towns</div>
          <div style={{ fontSize: 13, color: C.dim }}>You can build and recruit from anywhere. Creatures you recruit wait in town until your hero visits.</div>
          {towns.map(([id, t], i) => <button key={id} onClick={() => { setModal(null); onTown(id); }} style={ghostBtn({ color: C.text, textAlign: "left" })}>{i === 0 ? "Home town" : `Town ${i + 1}`} · level {t.lv}</button>)}
        </Modal>
      )}
    </div>
  );
}

// What's on a square, in words.
export function describe(w, sq, heroP) {
  const lv = w.hero.lv, map = levelMap(w, lv);
  if (!seen(w, lv, sq.x, sq.y)) return { title: "Unexplored", text: "Who knows what's out there?", unseen: true };
  const o = objHere(w, lv, sq.x, sq.y), guard = o ? guardOf(w, lv, o) : null;
  const dg = guard ? danger(armyPower(guard), heroP) : null;
  const base = { guard, danger: dg };
  if (!o) {
    const t = map.tiles[sq.y * map.w + sq.x];
    return { title: t === T.ROAD ? "Road" : t === T.GRASS ? "Grass" : t === T.FOREST ? "Forest" : t === T.MOUNTAIN ? "Mountains" : "Water", blocked: !passableTile(t) };
  }
  const mine = isMine(w, lv, o);
  if (o.kind === "town") return { title: "Your town", text: "Build, recruit, and pick up creatures waiting here." };
  if (o.kind === "townsite") return mine ? { title: "Your town", text: "Build, recruit, and pick up creatures waiting here." } : { ...base, title: "A ruined town", text: "Win it and it becomes your town.", fightText: "Wild creatures took over this town. Beat them and it's yours!" };
  if (o.kind === "mine") {
    const M = MINES[o.mine], inc = Object.entries(M.income).map(([r, n]) => `+${n} ${RES[r].name.toLowerCase()}`).join(", ");
    return mine ? { title: `${M.name} (yours)`, text: `${inc} a day.` } : { ...base, title: M.name, text: `${inc} a day once it's yours.`, fightText: `Beat the guards and the ${M.name} is yours: ${inc} every day.` };
  }
  if (o.kind === "den") { const D = DENS[o.den]; return mine ? { title: `${D.name} (yours)`, text: `${D.desc}.` } : { ...base, title: D.name, text: `${D.desc} once it's yours.`, fightText: `Beat the guards to win the ${D.name}: ${D.desc}.` }; }
  if (o.kind === "chest") return { title: "Treasure chest", text: "Walk over it to grab the gold." };
  if (o.kind === "pile") return { title: `Pile of ${o.res}`, text: `Walk over it to pick up ${o.n} ${o.res}.` };
  if (o.kind === "camp") return { ...base, title: campName(guard), text: `Beat them for ${o.gold} gold.`, fightText: `They have ${o.gold} gold. Beat them to take it!` };
  if (o.kind === "gate") return guard ? { ...base, title: `Gate to level ${lv + 1}`, text: "The Gatekeeper guards it.", fightText: "The Gatekeeper and its army guard the way to the next level. Beat them to open the gate!" } : { title: `Gate to level ${lv + 1}`, text: "Open! Walk into it to go through." };
  if (o.kind === "backgate") return { title: `Gate back to level ${lv - 1}`, text: "Walk into it to go back." };
  return { title: o.kind };
}

// a wild camp is named after its strongest creature
const CAMP_NAMES = { wolf: "Wolf Pack", slinger: "Goblin Camp", spider: "Spider Nest", troll: "Troll Camp", stonegiant: "Giant's Camp" };
function campName(guard) {
  const top = Object.keys(guard || {}).sort((a, b) => CREATURES[b].power - CREATURES[a].power)[0];
  return CAMP_NAMES[top] || "Wild creatures";
}
// what to call a guard in the battle ("You beat the Gold Mine guards!")
export function battleName(o, guard) {
  if (o.kind === "camp") return campName(guard);
  if (o.kind === "gate") return "Gatekeeper";
  if (o.kind === "mine") return `${MINES[o.mine].name} guards`;
  if (o.kind === "den") return `${DENS[o.den].name} guards`;
  if (o.kind === "townsite") return "Ruined Town guards";
  return "wild creatures";
}

// ── camera helpers ──
const zoomFor = (v, mul) => Math.max(0.25, Math.min(2.4, v.base * mul));
// keep the camera on the map (a little room at the top for the bar, and at the bottom for the info box)
function clampCam(v, m) {
  const z = v.zoom, viewW = v.vw / z, viewH = v.vh / z, mw = m.w * TS, mh = m.h * TS;
  const top = 96 / z, bottom = 90 / z, side = 24 / z;
  if (mw + 2 * side <= viewW) v.cam.x = (mw - viewW) / 2;
  else v.cam.x = Math.max(-side, Math.min(mw - viewW + side, v.cam.x));
  if (mh + top + bottom <= viewH) v.cam.y = (mh - viewH) / 2 - (top - bottom) / 2;
  else v.cam.y = Math.max(-top, Math.min(mh - viewH + bottom, v.cam.y));
}

// The buttons on the right: hold an arrow to slide the map, + and - to zoom.
function MapControls({ pan, zoomIn, zoomOut, whole, findHero }) {
  const round = { width: 46, height: 46, borderRadius: 14, border: `1px solid ${C.border}`, background: "rgba(26,22,48,0.9)", color: C.text, fontFamily: FONT,
    fontWeight: 900, fontSize: 24, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "none", padding: 0 };
  const tri = (dir) => {
    const s = 9, c = C.text;
    const b = { up: { borderLeft: `${s}px solid transparent`, borderRight: `${s}px solid transparent`, borderBottom: `${s * 1.4}px solid ${c}` },
      down: { borderLeft: `${s}px solid transparent`, borderRight: `${s}px solid transparent`, borderTop: `${s * 1.4}px solid ${c}` },
      left: { borderTop: `${s}px solid transparent`, borderBottom: `${s}px solid transparent`, borderRight: `${s * 1.4}px solid ${c}` },
      right: { borderTop: `${s}px solid transparent`, borderBottom: `${s}px solid transparent`, borderLeft: `${s * 1.4}px solid ${c}` } }[dir];
    return <span style={{ width: 0, height: 0, ...b }} />;
  };
  const hold = (d) => ({
    onPointerDown: (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } pan(d); },
    onPointerUp: () => pan(null), onPointerCancel: () => pan(null), onLostPointerCapture: () => pan(null),
  });
  const small = { ...round, width: "auto", height: 34, fontSize: 12, padding: "0 10px", borderRadius: 10 };
  return (
    <div data-mapcontrols style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, userSelect: "none" }}>
      <button data-zoom-in onClick={zoomIn} style={round} title="Zoom in">+</button>
      <button data-zoom-out onClick={zoomOut} style={round} title="Zoom out">&minus;</button>
      <div style={{ display: "grid", gridTemplateColumns: "46px 46px 46px", gap: 4, marginTop: 6 }}>
        <span /><button data-pan="up" {...hold([0, -1])} style={round} title="Look up">{tri("up")}</button><span />
        <button data-pan="left" {...hold([-1, 0])} style={round} title="Look left">{tri("left")}</button>
        <span />
        <button data-pan="right" {...hold([1, 0])} style={round} title="Look right">{tri("right")}</button>
        <span /><button data-pan="down" {...hold([0, 1])} style={round} title="Look down">{tri("down")}</button><span />
      </div>
      <button data-whole onClick={whole} style={{ ...small, marginTop: 6 }}>Whole map</button>
      <button data-findhero onClick={findHero} style={small}>Find hero</button>
    </div>
  );
}