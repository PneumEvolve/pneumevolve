// The Gauntlet screen (v1 test slice: a fixed team, 3 fights). Rules in gauntletSim.js.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic } from "../minis/MiniShell";
import { SPECIES } from "../species";
import {
  newRun, FIGHTS, CREATURES, GOOP, REWARDS, DIRS, clone, reach, attackTarget, canMove, moveTo, attack, endTurn, goopStep,
  finishFight, takeReward, nextFight, bonusProgress, unitAt,
} from "./gauntletSim";
import { drawBoard, tileAt } from "./drawGauntlet";

const STEP_MS = 650;
const picOf = (kind) => ({ species: kind, traits: { hue: SPECIES[kind]?.hue ?? 0, size: 1 } });

export default function Gauntlet({ onExit }) {
  const runRef = useRef(null);
  if (!runRef.current) runRef.current = newRun();
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick(n => (n + 1) % 1e9), []);
  const [sel, setSel] = useState(null);                 // selected creature id
  const [look, setLook] = useState(null);               // goop being looked at
  const [previewDir, setPreviewDir] = useState(null);
  const [rewardFor, setRewardFor] = useState(null);     // reward waiting for a creature pick
  const undo = useRef([]);                              // states since the start of this turn
  const canvasRef = useRef(null), layoutRef = useRef(null);
  const anim = useRef({ pos: {}, flash: {}, fading: {}, fx: [], seen: 0, busy: false });

  const run = runRef.current, st = run.st;
  if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.gauntlet = { run: runRef, layout: layoutRef };
  const selU = sel ? st.units.find(u => u.id === sel && u.hp > 0) : null;
  const reachable = selU && canMove(st, selU) ? reach(st, selU) : null;
  // Attack squares. One that wouldn't hit anything is left out when you could walk there instead,
  // so tapping an empty square next to your creature always means "move there".
  const targets = selU && !selU.acted && st.phase === "player"
    ? [0, 1, 2, 3].map(d => attackTarget(st, selU, d)).filter(Boolean)
        .filter(g => unitAt(st, g.x, g.y) || !(reachable || []).some(p => p.x === g.x && p.y === g.y))
    : null;
  const preview = selU && previewDir != null ? (() => { const s = clone(st); attack(s, selU.id, previewDir); return s; })() : null;

  // ── animation: positions glide, hits flash, numbers float ───────────────────
  useEffect(() => {
    let raf = 0, last = performance.now();
    const loop = (ms) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      const A = anim.current, s = runRef.current.st;
      // read new events from the sim
      for (; A.seen < s.events.length; A.seen++) {
        const e = s.events[A.seen];
        if (e.k === "hit") { A.flash[e.id] = 0.35; A.fx.push({ k: "num", text: `-${e.n}`, color: e.why === "bump" ? "#ffe066" : "#ff465a", x: e.x, y: e.y, age: 0, life: 1 }); }
        if (e.k === "down") A.fading[e.id] = 1;
        if (e.k === "ringout") { A.fading[e.id] = 1; A.fx.push({ k: e.how === "water" ? "splash" : "num", text: "bye!", color: "#9fd8ff", x: e.x, y: e.y, age: 0, life: 1 }); }
        if (e.k === "bump") A.fx.push({ k: "bonk", x: e.x, y: e.y, age: 0, life: 0.5 });
        if (e.k === "attack") { const u = s.units.find(v => v.id === e.id); if (u && (u.kind === "fluffwing" || u.kind === "spitter")) A.fx.push({ k: "gust", x0: A.pos[u.id]?.x ?? u.x, y0: A.pos[u.id]?.y ?? u.y, x: e.x, y: e.y, age: 0, life: 0.5 }); }
        if (e.k === "spawn") A.fx.push({ k: "splash", x: e.x, y: e.y, age: 0, life: 0.6 });
      }
      for (const u of s.units) {
        const p = A.pos[u.id] || (A.pos[u.id] = { x: u.x, y: u.y });
        const k = 1 - Math.exp(-dt * 14);
        p.x += (u.x - p.x) * k; p.y += (u.y - p.y) * k;
      }
      for (const id in A.flash) A.flash[id] -= dt;
      for (const id in A.fading) A.fading[id] = Math.max(0, A.fading[id] - dt * 1.5);
      for (const f of A.fx) f.age += dt;
      A.fx = A.fx.filter(f => f.age < f.life);
      layoutRef.current = drawBoard(canvasRef.current, { ...viewRef.current, st: s, pos: A.pos, flash: A.flash, fading: A.fading, fx: A.fx, t: ms / 1000 });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const viewRef = useRef({});
  viewRef.current = { sel, reachable, targets, preview, previewDir };

  // ── actions ─────────────────────────────────────────────────────────────────
  const snapshot = () => { undo.current.push({ st: clone(run.st), seen: run.st.events.length }); };
  const doUndo = () => {
    const last = undo.current.pop();
    if (!last) return;
    last.st.events = run.st.events.slice(0, last.seen);    // keep the event log in step so nothing replays
    run.st = last.st; anim.current.seen = run.st.events.length;
    for (const u of run.st.units) anim.current.fading[u.id] = 0;
    setPreviewDir(null); redraw();
  };
  const resetTurn = () => { while (undo.current.length) doUndo(); };

  const onTap = (e) => {
    if (anim.current.busy || st.phase !== "player" || !layoutRef.current) return;
    const r = canvasRef.current.getBoundingClientRect();
    const { x, y } = tileAt(layoutRef.current, e.clientX - r.left, e.clientY - r.top);
    // confirm an attack preview
    if (selU && targets) {
      const tg = targets.find(g => g.x === x && g.y === y);
      if (tg) {
        if (previewDir === tg.dir) { snapshot(); attack(run.st, selU.id, tg.dir); setPreviewDir(null); setSel(null); redraw(); return; }
        setPreviewDir(tg.dir); return;
      }
    }
    setPreviewDir(null);
    if (reachable && reachable.some(p => p.x === x && p.y === y)) { snapshot(); moveTo(run.st, selU.id, x, y); redraw(); return; }
    const u = unitAt(st, x, y);
    if (u && u.side === "me") { setSel(u.id === sel ? null : u.id); setLook(null); return; }
    if (u && u.side === "goop") { setLook(u.id); setSel(null); return; }
    setSel(null); setLook(null);
  };

  const doEndTurn = async () => {
    if (anim.current.busy || st.phase !== "player") return;
    setSel(null); setPreviewDir(null); setLook(null);
    undo.current = [];
    endTurn(run.st); anim.current.busy = true; redraw();
    const step = () => {
      const more = goopStep(run.st);
      redraw();
      if (more) setTimeout(step, STEP_MS);
      else { anim.current.busy = false; redraw(); }
    };
    setTimeout(step, 350);
  };

  useEffect(() => { window.addEventListener("resize", redraw); return () => window.removeEventListener("resize", redraw); }, [redraw]);
  useEffect(() => {
    const k = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); doEndTurn(); }
      else if (e.key === "z" || e.key === "Z" || e.key === "Backspace") doUndo();
      else if (e.key === "Escape") { setSel(null); setPreviewDir(null); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  // ── between fights ──────────────────────────────────────────────────────────
  const afterFight = () => { finishFight(run); undo.current = []; anim.current = { pos: {}, flash: {}, fading: {}, fx: [], seen: 0, busy: false }; redraw(); };
  const goNext = () => { nextFight(run); anim.current = { pos: {}, flash: {}, fading: {}, fx: [], seen: 0, busy: false }; setSel(null); redraw(); };
  const again = () => { runRef.current = newRun(); anim.current = { pos: {}, flash: {}, fading: {}, fx: [], seen: 0, busy: false }; undo.current = []; setSel(null); redraw(); };

  const F = FIGHTS[run.fight];

  if (run.phase === "reward") {
    const alive = run.team.filter(m => !m.down);
    return (
      <Shell title="The Gauntlet · pick a reward" onLeave={onExit} bg="#16141f">
        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 22, fontWeight: 900, color: "#ffd65a" }}>Fight {run.fight + 1} won!{run.st.result?.bonus ? " Bonus goal too: pick 2." : ""}</div>
          <Team team={run.team} />
          <div style={{ fontWeight: 800 }}>{run.rewardsLeft} pick{run.rewardsLeft === 1 ? "" : "s"} left</div>
          {rewardFor ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div style={{ fontWeight: 800 }}>{REWARDS[rewardFor].name}: which creature?</div>
              <div style={{ display: "flex", gap: 8 }}>{alive.map(m => (
                <button key={m.id} onClick={() => { takeReward(run, rewardFor, m.id); setRewardFor(null); redraw(); }} style={btn(false, { padding: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 })}>
                  <Pic c={picOf(m.kind)} size={56} />{CREATURES[m.kind].name}
                </button>))}</div>
              <button onClick={() => setRewardFor(null)} style={btn(false)}>back</button>
            </div>
          ) : run.rewardsLeft > 0 ? (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              {Object.entries(REWARDS).map(([k, r]) => (
                <button key={k} data-reward={k} onClick={() => { if (r.pick) setRewardFor(k); else { takeReward(run, k); redraw(); } }} style={btn(false, { width: 190, padding: 14, textAlign: "left" })}>
                  <div style={{ fontWeight: 900, fontSize: 17 }}>{r.name}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8, marginTop: 4 }}>{r.desc}</div>
                </button>
              ))}
            </div>
          ) : (
            <button data-next onClick={goNext} style={bigBtn(true)}>On to fight {run.fight + 2}: {FIGHTS[run.fight + 1].name}</button>
          )}
        </div>
      </Shell>
    );
  }

  if (run.phase === "won" || run.phase === "lost") {
    const won = run.phase === "won";
    return (
      <Shell title="The Gauntlet" onLeave={onExit} bg="#16141f">
        <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center" }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: won ? "#ffd65a" : C.text }}>{won ? "You beat the Gauntlet!" : `Out in fight ${run.fight + 1}`}</div>
          <div style={{ color: C.dim }}>{won ? `${run.bonuses}/${FIGHTS.length} bonus goals.` : run.st.result?.why} This is a test slice: no farm rewards yet.</div>
          <Team team={run.team} />
          <div style={{ display: "flex", gap: 10 }}>
            <button data-again onClick={again} style={bigBtn(true)}>Play again</button>
            <button onClick={onExit} style={bigBtn(false)}>Back to the farm</button>
          </div>
        </div>
      </Shell>
    );
  }

  // ── the fight ───────────────────────────────────────────────────────────────
  const res = st.result;
  const wide = typeof window === "undefined" || window.innerWidth >= window.innerHeight;
  const lookU = look ? st.units.find(u => u.id === look && u.hp > 0) : null;
  const busy = anim.current.busy;
  return (
    <Shell title={`The Gauntlet · ${run.fight + 1}/${FIGHTS.length} ${F.name}`} onLeave={onExit} bg="#16141f"
      right={<span style={{ fontWeight: 900, color: st.turn === st.turns ? "#ff9a8a" : C.text }}>Turn {Math.min(st.turn, st.turns)}/{st.turns}</span>}>
      <div style={{ display: "flex", flex: 1, minHeight: 0, flexDirection: wide ? "row" : "column" }}>
        <div style={{ position: "relative", flex: wide ? "1 1 0" : "0 0 auto", height: wide ? "auto" : "min(100vw, 58vh)", minHeight: 0, minWidth: 0 }}>
          <canvas data-board ref={canvasRef} onPointerDown={onTap} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "pointer" }} />
          {busy && <div style={{ position: "absolute", top: 8, left: 0, right: 0, textAlign: "center", fontWeight: 900, color: "#ff8a9a", pointerEvents: "none" }}>Goop turn…</div>}
          {res && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(10,8,20,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, textAlign: "center", padding: 16 }}>
              <div style={{ fontSize: 34, fontWeight: 900, color: res.won ? "#ffd65a" : "#ff8a9a" }}>{res.won ? "Fight won!" : "Fight lost"}</div>
              <div style={{ fontWeight: 700 }}>{res.why}</div>
              {res.won && <div style={{ color: res.bonus ? "#7fdc8a" : C.dim, fontWeight: 800 }}>{res.bonus ? `Bonus: ${F.bonus}` : `Bonus missed: ${F.bonus}`}</div>}
              <button data-continue onClick={afterFight} style={bigBtn(true)}>{res.won ? "Continue" : "See the run"}</button>
            </div>
          )}
        </div>
        <div style={{ flex: wide ? "0 0 min(300px, 42vw)" : "1 1 0", minHeight: 0, padding: wide ? 12 : 10, display: "flex", flexDirection: "column", gap: 10, borderLeft: wide ? "1px solid rgba(255,255,255,0.08)" : "none", borderTop: wide ? "none" : "1px solid rgba(255,255,255,0.08)", overflowY: "auto" }}>
          <div style={{ fontSize: 13 }}><b>Goal:</b> {F.goal}<br /><span style={{ color: "#7fdc8a" }}><b>Bonus:</b> {F.bonus}</span> <span style={{ color: C.dim }}>({bonusProgress(st)})</span></div>
          {selU ? <UnitCard u={selU} st={st} previewing={previewDir != null} /> : lookU ? <GoopCard u={lookU} /> : (
            <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.5 }}>
              Tap one of your creatures. <span style={{ color: "#6fd3ff" }}>Blue</span> squares: walk there. <span style={{ color: "#ff9a3c" }}>Orange</span> squares: its attack. Tap an orange square once to see what would happen, again to do it.<br />
              <span style={{ color: "#ff8a9a" }}>Red arrows</span> are what the goop will do at the end of your turn, in the numbered order. Push a goop and its attack moves with it!
            </div>
          )}
          <Team team={run.team} st={st} onPick={(id) => { if (!busy) { setSel(id); setLook(null); setPreviewDir(null); } }} sel={sel} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button data-undo disabled={!undo.current.length || busy} onClick={doUndo} style={btn(false, { opacity: undo.current.length && !busy ? 1 : 0.4 })}>Undo (Z)</button>
            <button disabled={!undo.current.length || busy} onClick={resetTurn} style={btn(false, { opacity: undo.current.length && !busy ? 1 : 0.4 })}>Reset turn</button>
          </div>
          <button data-end disabled={busy || st.phase !== "player"} onClick={doEndTurn} style={bigBtn(!busy && st.phase === "player")}>End turn</button>
        </div>
      </div>
    </Shell>
  );
}

function UnitCard({ u, st, previewing }) {
  const C2 = CREATURES[u.kind];
  return (
    <div style={{ padding: 10, borderRadius: 12, background: "rgba(255,214,90,0.08)", border: "1px solid rgba(255,214,90,0.3)", display: "flex", gap: 10 }}>
      <Pic c={picOf(u.kind)} size={52} />
      <div style={{ fontSize: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 15 }}>{C2.name} <span style={{ color: "#7fdc8a" }}>{u.hp}/{u.maxHp}</span></div>
        <div><b>{C2.move}{u.bonusDmg ? ` (+${u.bonusDmg})` : ""}:</b> {C2.desc}</div>
        <div style={{ color: C.dim, marginTop: 4 }}>{u.acted ? "Done this turn." : previewing ? "Tap the white square again to do it." : u.moved ? "Moved. It can still attack." : "Can move, then attack."}</div>
      </div>
    </div>
  );
}
function GoopCard({ u }) {
  const g = GOOP[u.kind];
  return (
    <div style={{ padding: 10, borderRadius: 12, background: "rgba(255,70,90,0.08)", border: "1px solid rgba(255,70,90,0.3)", fontSize: 12 }}>
      <div style={{ fontWeight: 900, fontSize: 15 }}>{g.name} <span style={{ color: "#ff8a9a" }}>{u.hp}/{u.maxHp}</span></div>
      <div>{g.desc}</div>
      <div style={{ color: C.dim, marginTop: 4 }}>{u.intent != null ? `Will attack ${["up", "right", "down", "left"][u.intent]} at the end of your turn.` : "Nothing to hit right now."}</div>
    </div>
  );
}
function Team({ team, st, onPick, sel }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
      {team.map(m => {
        const u = st?.units.find(v => v.id === m.id);
        const hp = u ? u.hp : m.hp, down = m.down || (u && u.hp <= 0);
        return (
          <button key={m.id} disabled={!onPick || down} onClick={() => onPick?.(m.id)} style={btn(sel === m.id, { padding: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, opacity: down ? 0.35 : 1, minWidth: 74 })}>
            <Pic c={picOf(m.kind)} size={40} />
            <span style={{ fontSize: 11 }}>{CREATURES[m.kind].name}</span>
            <span style={{ fontSize: 11, color: down ? C.bad : "#7fdc8a" }}>{down ? "out" : `${hp}/${m.maxHp}`}{m.bonusDmg ? ` · +${m.bonusDmg} dmg` : ""}{u?.acted ? " · done" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}