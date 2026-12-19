// src/Pages/Arcade/games/creature-crashers/CreatureCrashers.jsx
//
// Creature Crashers: a side-scrolling brawler for one or two players (like Castle
// Crashers). Smash through barbarians as a knight, fill your creature meter, and turn
// into a wolf, a bear, a lion, a crocodile, a hippo, a black rhino, a giant raven or a
// land shark. Levelling up your knight unlocks more creatures.
//
// Netcode (host = p1, or you when solo):
//   • Each device moves its OWN knight (instant controls) and sends where it is
//     ~20/s ("cp"), plus each attack the moment it lands ("ca").
//   • The host runs everything else: enemies, waves, damage, health, the creature
//     meter, transforming. It sends a snapshot ~15/s ("cs"); the guest smooths
//     enemies toward it. Knockbacks on the guest arrive as "ck".
//   • Menu picks go both ways ("csel"); the host starts a level ("cstart") and ends
//     it ("cend"). XP is shared out with "cxp" and saved on each player's own account.
//
// Controls: arrows / WASD move · J or Z attack · X your colour's power (a creature's
// special) · L bow · Space dash · C become your creature · Q switch creature · Esc menu.
// Touch: joystick on the left, buttons on the right. No emojis: all drawn in code.

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeEvent } from "../../net/useArcadeRoom";
import { useArcadeSave } from "../../net/useArcadeSave";
import { C } from "../../ui";
import { sfx, unlockSfx, isMuted, setMuted } from "../walk-3d/sfx";
import { CREATURES, CREATURE_IDS, LEVELS, KNIGHT, BOW, CLEAR_XP, TRANSFORM_SECS, POWERS, powerOf, levelOf, unlockedCreatures, knightHp, creatureLevelOf, evolvedList, formDef, EVOLVE_AT } from "./ccData";
import { newPlayer, newGame, stepPlayer, stepWorld, playerEvent, transform, applyKnock, boundsFor, VIEW_W, VIEW_H, DT } from "./ccSim";
import { drawScene, drawCreatureCard, drawCreatureForm, drawKnight, P_COLORS, P_NAMES, HATS, HAT_IDS } from "./drawCrashers";
import { canvasDpr, frameGate } from "../creature-farm/perf";

const SEND_MS = 50, SNAP_MS = 66;
const isTouch = () => typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
const KEYMAP = {
  ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right",
  ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down",
  j: "atk", J: "atk", z: "atk", Z: "atk", x: "hvy", X: "hvy",
  " ": "dash", l: "bow", L: "bow", i: "bow", I: "bow", c: "beast", C: "beast", q: "swap", Q: "swap",
};
const r1 = (v) => Math.round(v * 10) / 10;

// rebuild a knight's current move from [slot, index, t] (sent over the network)
function actFrom(p, a) {
  if (!a) return null;
  const [slot, idx, t] = a;
  const F = p.form ? formDef(p.form, p.evos) : null;
  const def = slot === "light" ? (F ? F.light : KNIGHT.light)[idx] : slot === "heavy" ? KNIGHT.heavy
    : slot === "power" ? powerOf(p.color) : slot === "bow" ? BOW : F?.special;
  return def ? { slot, def, t, done: 99, every: 0 } : null;
}
const actTo = (p) => (p.act ? [p.act.slot, p.act.slot === "light" ? Math.max(0, p.combo) : 0, r1(p.act.t)] : null);

export default function CreatureCrashers({ net, role, isHost, solo, onLeave }) {
  const mySlot = solo ? 0 : role === "p2" ? 1 : 0;
  const host = !!isHost;
  const { data: save, update } = useArcadeSave("creature-crashers", { xp: 0, maxLevel: 1, color: mySlot, creature: "wolf", hat: mySlot ? "top" : "cap" });
  const me = levelOf(save.xp);
  const unlocked = unlockedCreatures(me.lvl);
  const myCreature = unlocked.includes(save.creature) ? save.creature : unlocked[0];

  const [screen, setScreen] = useState("menu");           // menu | play
  const [level, setLevel] = useState(0);
  const [partnerPick, setPartnerPick] = useState(null);
  const [result, setResult] = useState(null);              // { won, xp, before, after, level }
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMutedUi] = useState(isMuted());
  const [toast, setToast] = useState(null);
  const [loopKey, setLoopKey] = useState(0);               // bumped to restart the game loop if it ever stops
  const [trouble, setTrouble] = useState(null);            // a problem to show on screen (so you can tell Claude what it said)
  const [waiting, setWaiting] = useState(false);           // (guest) no word from the host's game for a while
  const lastFrameAt = useRef(0), lastSnapAt = useRef(0), overSince = useRef(0);

  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const pressRef = useRef({});
  const stRef = useRef(null);
  const live = useRef({});
  live.current = { net, host, mySlot, solo, save, myCreature, screen, unlocked, lvl: me.lvl };
  const runRef = useRef({ xp: 0, before: 0 });
  const partnerPickRef = useRef(null);
  partnerPickRef.current = partnerPick;
  const runNo = useRef(0);
  const endedRun = useRef(null);                           // the run that's already ended (see endLevel)
  const endSoon = useRef(null);                            // (the guest's backup: the host's snapshot says the level's over)
  const xpNow = useRef(save.xp || 0);                      // (counts up straight away, before the save catches up)
  if ((save.xp || 0) > xpNow.current) xpNow.current = save.xp || 0;

  // ── menu picks ────────────────────────────────────────────────────────────
  const myHat = HATS[save.hat] ? save.hat : "cap";
  const myEvos = evolvedList(save.cxp);
  const evoKey = myEvos.join(",");
  const myPick = { color: save.color ?? mySlot, creature: myCreature, lvl: me.lvl, hat: myHat, evos: myEvos };
  // My picks go to the other device. A phone can take a few seconds longer to load the
  // game, so a single message could arrive before it's listening: keep sending every
  // couple of seconds (it's tiny). "menu" says whether I'm still on the menu.
  const sendPick = useCallback(() => {
    const L = live.current;
    if (!L.solo) L.net.send("csel", { color: L.save.color ?? L.mySlot, creature: L.myCreature, lvl: L.lvl, hat: L.save.hat || "cap", evos: evolvedList(L.save.cxp), menu: L.screen === "menu" ? 1 : 0 });
  }, []);
  useEffect(() => { sendPick(); }, [save.color, save.hat, myCreature, me.lvl, solo, screen, evoKey, sendPick]);
  useEffect(() => {
    if (solo) return;
    const id = setInterval(sendPick, 2000);
    return () => clearInterval(id);
  }, [solo, sendPick]);
  useArcadeEvent(net, "csel", (m) => {
    setPartnerPick(m);
    const st = stRef.current, L = live.current;
    if (!st || !L.host || L.solo) return;
    const gi = 1 - L.mySlot;
    let p = st.players[gi];
    if (!p) {                                             // they joined after the level started: add their knight
      const host = st.players[L.mySlot];
      p = newPlayer(gi, { lvl: m.lvl, color: m.color, creature: m.creature, hat: m.hat, evos: m.evos || [], x: (host?.x ?? 150) - 40 });
      st.players[gi] = p;
    }
    if (p.gone) { p.gone = false; p.down = false; p.hp = Math.max(p.hp, Math.round(p.maxHp * 0.5)); }
    p.creature = m.creature; p.color = m.color; p.hat = m.hat || p.hat; p.evos = m.evos || p.evos || [];
    if (p.lvl !== m.lvl && st.t < 5) { p.lvl = m.lvl; p.maxHp = knightHp(m.lvl); p.hp = p.maxHp; }   // (a pick that arrived just after the start)
    if (m.menu && st.phase === "play") L.net.send("cstart", { level: st.level, picks: st.players.map(q => q && { lvl: q.lvl, color: q.color, creature: q.creature, hat: q.hat, evos: q.evos }), x: p.x, run: runNo.current });
  });
  useArcadeEvent(net, "hello", () => sendPick());
  useArcadeEvent(net, "hello_back", () => sendPick());
  useArcadeEvent(net, "partner_disconnected", () => {
    setPartnerPick(null);
    const st = stRef.current;
    if (st && live.current.host && st.players[1]) { st.players[1].down = true; st.players[1].gone = true; }
  });

  // ── start / end a level ───────────────────────────────────────────────────
  const begin = useCallback((lv, picks) => {
    const L = live.current;
    const players = picks.map((pk, i) => pk && newPlayer(i, { lvl: pk.lvl, color: pk.color, creature: pk.creature, hat: pk.hat, evos: pk.evos || [] }));
    stRef.current = newGame(lv, players.filter(Boolean));
    stRef.current.netQ = 0;
    runRef.current = { xp: 0, before: L.save.xp || 0, level: lv };
    setLevel(lv); setResult(null); setMenuOpen(false); setScreen("play");
  }, []);
  const startLevel = useCallback((lv) => {
    const L = live.current;
    const mine = { color: L.save.color ?? L.mySlot, creature: L.myCreature, lvl: L.lvl, hat: HATS[L.save.hat] ? L.save.hat : "cap", evos: evolvedList(L.save.cxp) };
    const theirs = partnerPickRef.current || { color: (mine.color + 1) % 4, creature: "wolf", lvl: 1, hat: mine.hat === "cap" ? "top" : "cap" };   // (their real pick follows)
    const picks = L.solo ? [mine] : L.mySlot === 0 ? [mine, theirs] : [theirs, mine];
    runNo.current = Date.now();                          // each start has its own number (so a repeat message isn't a restart)
    if (!L.solo) L.net.send("cstart", { level: lv, picks, run: runNo.current });
    begin(lv, picks);
  }, [begin]);
  useArcadeEvent(net, "cstart", (m) => {
    const L = live.current;
    if (L.host) return;
    if (L.screen === "play" && stRef.current && runNo.current === m.run) return;   // (already in this one)
    runNo.current = m.run;
    clearTimeout(endSoon.current); endSoon.current = null;
    begin(m.level, m.picks);
    // playing a level with your partner opens it for you too (so it's there when you're the one picking)
    update(prev => ((prev.maxLevel || 1) > m.level ? null : { maxLevel: Math.min(LEVELS.length, m.level + 1) }));
    if (m.x != null && stRef.current?.players[L.mySlot]) stRef.current.players[L.mySlot].x = m.x;
  });
  const backToMenu = useCallback((tell) => {
    if (tell && !live.current.solo) live.current.net.send("cmenu", {});
    stRef.current = null; setScreen("menu"); setMenuOpen(false);
  }, []);
  useArcadeEvent(net, "cmenu", () => backToMenu(false));

  const gainXp = useCallback((n) => {
    runRef.current.xp += n;
    const before = levelOf(xpNow.current).lvl;
    xpNow.current += n;
    update(prev => ({ xp: (prev.xp || 0) + n }));
    const after = levelOf(xpNow.current).lvl;
    if (after > before) {
      const fresh = CREATURE_IDS.filter(id => CREATURES[id].unlock === after);
      setToast(`Level up! You're level ${after}${fresh.length ? `: ${CREATURES[fresh[0]].name} unlocked!` : "!"}`);
      safe(() => sfx.fanfare());
    }
  }, [update]);
  useArcadeEvent(net, "cxp", (m) => { if (!live.current.host) gainXp(m.n); });
  // creature XP: my creature levels up as I play as it, and evolves at level 8
  const cxpNow = useRef(save.cxp || {});
  if (save.cxp && save.cxp !== cxpNow.current && Object.keys(save.cxp).some(k => (save.cxp[k] || 0) > (cxpNow.current[k] || 0))) cxpNow.current = { ...cxpNow.current, ...save.cxp };
  const gainFormXp = useCallback((id, n) => {
    if (!CREATURES[id] || !(n > 0)) return;
    const before = creatureLevelOf(cxpNow.current[id] || 0);
    cxpNow.current = { ...cxpNow.current, [id]: (cxpNow.current[id] || 0) + n };
    const after = creatureLevelOf(cxpNow.current[id]);
    update(prev => ({ cxp: { ...(prev.cxp || {}), [id]: Math.max((prev.cxp || {})[id] || 0, cxpNow.current[id]) } }));
    if (after.lvl > before.lvl) {
      if (after.evolved) {
        setToast(`Your ${CREATURES[id].name} EVOLVED into the ${CREATURES[id].evo.name}!`);
        safe(() => sfx.fanfare());
        const st = stRef.current, me = st?.players[live.current.mySlot];
        if (me && !me.evos.includes(id)) me.evos = [...me.evos, id];      // (straight away, even mid-level)
      } else setToast(`${CREATURES[id].name} reached level ${after.lvl}!`);
    }
  }, [update]);
  useArcadeEvent(net, "cfx", (m) => { if (!live.current.host) gainFormXp(m.id, m.n); });
  // The end of a level. It can be asked for more than once (the host's game loop, the
  // host's "cend" message, the host's snapshots), but only happens once per run. The
  // unlock and the results screen come first, so nothing (a sound that won't play, a
  // lost message) can leave you stuck on a frozen screen without the next level.
  const endLevel = useCallback((won, why) => {
    if (endedRun.current === runNo.current) return;
    endedRun.current = runNo.current;
    const lv = runRef.current.level;
    if (won) {
      update(prev => ({ maxLevel: Math.max(prev.maxLevel || 1, Math.min(LEVELS.length, lv + 2)) }));
      safe(() => gainXp(CLEAR_XP));
    }
    setResult({ won, why, xp: runRef.current.xp, before: runRef.current.before, level: lv });
    if (won) safe(() => sfx.fanfare());
  }, [gainXp, update]);
  useArcadeEvent(net, "cend", (m) => { if (!live.current.host && (m.run == null || m.run === runNo.current)) endLevel(m.won, m.why); });
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 3500); return () => clearTimeout(id); }, [toast]);

  // ── network: the guest's knight on the host, the host's snapshot on the guest ──
  useArcadeEvent(net, "cp", (m) => {
    const st = stRef.current, L = live.current;
    if (!st || !L.host) return;
    const p = st.players[1 - L.mySlot]; if (!p || p.gone) return;
    p.x = m.x; p.y = m.y; p.z = m.z; p.f = m.f; p.moving = !!m.m; p.walk = m.w; p.burrow = !!m.b; p.hurtT = m.h || 0; p.flatT = m.fl || 0; p.dashT = m.dt || 0; p.rageT = m.rg || 0; p.invis = !!m.iv;
    p.act = actFrom(p, m.a); if (m.a && p.act?.slot === "light") p.combo = m.a[1];
  });
  useArcadeEvent(net, "ca", (m) => {
    const st = stRef.current, L = live.current;
    if (!st || !L.host || st.phase !== "play") return;
    const p = st.players[1 - L.mySlot]; if (!p) return;
    if (m.tf) { if (transform(p)) st.events.push({ type: "sfx", s: "transform" }); return; }
    if (playerEvent(st, p, m)) st.events.push({ type: "sfx", s: "hit" });
  });
  useArcadeEvent(net, "ck", (m) => {
    const st = stRef.current, L = live.current;
    if (!st || L.host) return;
    applyKnock(st.players[L.mySlot], m.kx, m.kz, m.fl);
  });
  useArcadeEvent(net, "cs", (m) => {
    const st = stRef.current, L = live.current;
    if (!st || L.host) return;
    if (m.rn != null && m.rn !== runNo.current) return;     // (a late snapshot from the level before)
    lastSnapAt.current = performance.now();
    if (m.ph !== "play" && !endSoon.current && endedRun.current !== runNo.current) {
      const won = m.ph === "clear", fw = m.fw;
      endSoon.current = setTimeout(() => { endSoon.current = null; endLevel(won, fw); }, won ? 1400 : 1800);
    }
    st.t = m.t; st.phase = m.ph; st.camX = m.cam; st.lock = m.lock; st.go = m.go; st.exit = !!m.ex; st.lives = m.lv; st.wave = m.wv;
    m.p.forEach((q, i) => {
      const p = st.players[i]; if (!p || !q) return;
      const [x, y, z, f, mv, walk, hp, maxHp, meter, form, formT, down, reviveT, act, inv, lvl, color, creature, hat, flatT, dashing, evos, rage, invis] = q;
      if (form !== p.form) { p.form = form; p.act = null; }
      Object.assign(p, { hp, maxHp, meter, formT, down: !!down, reviveT, lvl, color, creature, hat: hat || p.hat });
      if (i !== L.mySlot && typeof evos === "string") p.evos = evos ? evos.split(",") : [];
      if (i !== L.mySlot) { Object.assign(p, { x, y, z, f, moving: !!mv, walk, inv, flatT: flatT || 0, dashT: dashing ? 0.1 : 0, rageT: rage || 0, invis: !!invis }); p.act = actFrom(p, act); }
    });
    const seen = new Set();
    for (const q of m.e) {
      const [id, type, x, y, z, f, s, hp, maxHp, moving, flash, t, dot] = q;
      seen.add(id);
      let e = st.enemies.find(o => o.id === id);
      if (!e) { e = { id, type, x, y, z, f, s, hp, maxHp, t, hitBy: {}, flash: 0 }; st.enemies.push(e); }
      Object.assign(e, { type, f, s, hp, maxHp, moving: !!moving, t, tx: x, ty: y, tz: z, dot: dot ? { k: dot === 1 ? "burn" : "poison" } : null });
      if (flash) e.flash = 0.12;
    }
    st.enemies = st.enemies.filter(e => seen.has(e.id));
    st.proj = m.b.map(([kind, x, y, z, vx, vz]) => ({ kind, x, y, z, vx, vz: vz || 0 }));
    st.drops = m.d.map(([id, x, y]) => ({ id, x, y }));
    if (m.hu) m.hu.forEach((hp, k) => { if (st.huts[k]) st.huts[k].hp = hp; });
    st.village = m.vg ?? st.village;
    st.haz = (m.hz || []).map(([id, x, y, vx, warn]) => ({ id, x, y, vx, warn }));
    st.banner = m.bn ? { text: m.bn[0], color: m.bn[1], t: m.bn[2] } : null;
    for (const [k, x, y, z, big, f] of m.fx) st.fx.push({ k, x, y, z, big: !!big, f, t: 0 });
    for (const s of m.s || []) playSfx(s);
  });

  // ── keyboard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const down = (e) => {
      unlockSfx();
      if (e.key === "Escape") { if (live.current.screen === "play") setMenuOpen(o => !o); return; }
      const k = KEYMAP[e.key];
      if (!k || live.current.screen !== "play") return;
      e.preventDefault();
      if (!keysRef.current[k]) pressRef.current[k] = true;
      keysRef.current[k] = true;
    };
    const up = (e) => { const k = KEYMAP[e.key]; if (k) delete keysRef.current[k]; };
    const blur = () => { keysRef.current = {}; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);

  // switching creature mid-level (only while a knight)
  const swapCreature = useCallback(() => {
    const L = live.current, list = L.unlocked;
    if (list.length < 2) return;
    const next = list[(list.indexOf(L.myCreature) + 1) % list.length];
    update({ creature: next });
    const st = stRef.current; if (st) { const p = st.players[L.mySlot]; if (p && !p.form) p.creature = next; }
  }, [update]);

  // ── the game loop ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== "play") return;
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf = 0, last = performance.now(), lastSend = 0, lastSnap = 0, acc = 0, ended = false;
    let sfxQ = [];
    if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.cc = { st: stRef, keys: keysRef, press: pressRef };
    const gate = frameGate(60);                            // (120Hz tablets would draw twice as often)
    const resize = () => {
      const dpr = canvasDpr(2);                            // a bit softer on tablets, and much cooler
      canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    resize(); window.addEventListener("resize", resize);

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const L = live.current, st = stRef.current;
      lastFrameAt.current = performance.now();
      if (!st || !gate(now)) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const me = st.players[L.mySlot];
      const input = { ...keysRef.current, atk: !!pressRef.current.atk, hvy: !!pressRef.current.hvy, dash: !!pressRef.current.dash, beast: !!pressRef.current.beast, bow: !!pressRef.current.bow };
      if (pressRef.current.swap) swapCreature();
      pressRef.current = {};
      const paused = st.phase !== "play";
      acc += dt;
      while (acc >= DT) {
        acc -= DT;
        if (me && !paused) {
          try {
            const evs = stepPlayer(me, input, DT, boundsFor(st), st);
            input.atk = input.hvy = input.dash = input.beast = input.bow = false;
            for (const ev of evs) {
              if (L.host) {
                if (ev.tf) { if (transform(me)) st.events.push({ type: "sfx", s: "transform" }); }
                else if (playerEvent(st, me, ev)) st.events.push({ type: "sfx", s: "hit" });
              } else L.net.send("ca", ev);
            }
          } catch (err) { oops(err); }
        }
        if (L.host) {
          // the guest's knight: its timers run here (the host owns health, meter and form)
          const other = st.players[1 - L.mySlot];
          if (other && other !== me) {
            other.inv = Math.max(0, other.inv - DT);
            if (other.form) { other.formT -= DT; if (other.formT <= 0) { other.form = null; other.formT = 0; } }
          }
          try { stepWorld(st, DT); } catch (err) { oops(err); }
          for (const ev of st.events) {
            try {
            if (ev.type === "knock") { if (ev.i === L.mySlot) applyKnock(me, ev.kx, ev.kz, ev.fl); else L.net.send("ck", { kx: ev.kx, kz: ev.kz, fl: ev.fl || 0 }); }
            else if (ev.type === "xp") { gainXp(ev.n); if (!L.solo) L.net.send("cxp", { n: ev.n }); }
            else if (ev.type === "fxp") { if (ev.i === L.mySlot) gainFormXp(ev.id, ev.n); else if (!L.solo) L.net.send("cfx", { id: ev.id, n: ev.n }); }
            else if (ev.type === "sfx") { playSfx(ev.s); sfxQ.push(ev.s); }
            } catch (err) { oops(err); }
          }
          st.events.length = 0;
          // the level's over (checked every frame, not just once, so it can't be missed)
          if (st.phase !== "play" && !ended) {
            ended = true;
            const won = st.phase === "clear", why = st.failWhy || null, run = runNo.current;
            if (!L.solo) L.net.send("cend", { won, why, run });
            setTimeout(() => { if (runNo.current === run) endLevel(won, why); }, won ? 900 : 1400);
          }
        } else {
          // guest: smooth the enemies toward the host's snapshot, age the effects
          for (const e of st.enemies) if (e.tx != null) { const k = Math.min(1, DT * 14); e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.z += (e.tz - e.z) * k; e.flash = Math.max(0, (e.flash || 0) - DT); }
          for (const b of st.proj) { b.x += b.vx * DT; if (b.vz) b.z = Math.max(0, b.z + b.vz * DT); }
          for (const b of st.haz) { if (b.warn > 0) b.warn -= DT; else b.x += b.vx * DT; }
          if (st.banner) { st.banner.t -= DT; if (st.banner.t <= 0) st.banner = null; }
          for (const f of st.fx) f.t += DT;
          st.fx = st.fx.filter(f => f.t < 0.6);
          st.t += DT;
        }
      }
      // network out
      if (!L.solo) {
        if (!L.host && now - lastSend > SEND_MS && me) {
          lastSend = now;
          L.net.send("cp", { x: r1(me.x), y: r1(me.y), z: r1(me.z), f: me.f, m: me.moving ? 1 : 0, w: r1(me.walk), a: actTo(me), b: me.burrow ? 1 : 0, h: me.hurtT > 0 ? r1(me.hurtT) : 0, fl: me.flatT > 0 ? r1(me.flatT) : 0, dt: me.dashT > 0 ? Math.round(me.dashT * 100) / 100 : 0, rg: me.rageT > 0 ? r1(me.rageT) : 0, iv: me.invis ? 1 : 0 }, { volatile: true });
        }
        if (L.host && now - lastSnap > SNAP_MS) {
          lastSnap = now;
          const fxNew = st.fx.filter(f => f.t <= 0.08 && !f.sent);
          fxNew.forEach(f => { f.sent = 1; });
          L.net.send("cs", {
            rn: runNo.current, fw: st.failWhy || null, t: r1(st.t), ph: st.phase, cam: r1(st.camX), lock: st.lock == null ? null : r1(st.lock), go: r1(st.go), ex: st.exit ? 1 : 0, lv: st.lives, wv: st.wave,
            p: st.players.map(p => p && [r1(p.x), r1(p.y), r1(p.z), p.f, p.moving ? 1 : 0, r1(p.walk), Math.ceil(p.hp), p.maxHp, Math.floor(p.meter), p.form, r1(p.formT), p.down ? 1 : 0, r1(p.reviveT), actTo(p), r1(p.inv), p.lvl, p.color, p.creature, p.hat, p.flatT > 0 ? r1(p.flatT) : 0, p.dashT > 0 ? 1 : 0, (p.evos || []).join(","), p.rageT > 0 ? r1(p.rageT) : 0, p.invis ? 1 : 0]),
            e: st.enemies.map(e => [e.id, e.type, r1(e.x), r1(e.y), r1(e.z), e.f, e.s, Math.ceil(e.hp), e.maxHp, e.moving ? 1 : 0, e.flash > 0.08 ? 1 : 0, r1(e.t), e.dot ? (e.dot.k === "burn" ? 1 : 2) : 0]),
            b: st.proj.map(b => [b.kind, r1(b.x), r1(b.y), r1(b.z), b.vx, b.vz || 0]),
            d: st.drops.map(d => [d.id, r1(d.x), r1(d.y)]),
            fx: fxNew.map(f => [f.k, r1(f.x), r1(f.y), r1(f.z), f.big ? 1 : 0, f.f || 0]),
            hu: st.huts.length ? st.huts.map(h => Math.ceil(h.hp)) : undefined, vg: st.villageMax ? Math.ceil(st.village) : undefined,
            hz: st.haz.length ? st.haz.map(b => [b.id, r1(b.x), r1(b.y), b.vx, r1(b.warn)]) : undefined,
            bn: st.banner ? [st.banner.text, st.banner.color, r1(st.banner.t)] : 0,
            s: sfxQ,
          }, { volatile: true });
          sfxQ = [];
        }
      }
      // draw: fit the 960x540 stage into the screen
      const cw = canvas.width, ch = canvas.height, sc = Math.min(cw / VIEW_W, ch / VIEW_H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#0e0b18"; ctx.fillRect(0, 0, cw, ch);
      ctx.setTransform(sc, 0, 0, sc, (cw - VIEW_W * sc) / 2, (ch - VIEW_H * sc) / 2);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW_W, VIEW_H); ctx.clip();
      drawScene(ctx, st, now / 1000, { me: L.mySlot });
      ctx.restore();
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [screen, loopKey, gainXp, gainFormXp, endLevel, swapCreature]);

  // ── the watchdog: a separate timer that doesn't depend on the game loop ──────
  // If the level is over but no results screen has come up, it brings it up.
  // If the game loop has stopped running, it starts it again.
  useEffect(() => {
    if (screen !== "play") return;
    lastFrameAt.current = performance.now(); lastSnapAt.current = performance.now(); overSince.current = 0;
    const id = setInterval(() => {
      const st = stRef.current, L = live.current, now = performance.now();
      if (!st) return;
      if (st.phase !== "play" && endedRun.current !== runNo.current) {
        if (!overSince.current) overSince.current = now;
        else if (now - overSince.current > 2500) endLevel(st.phase === "clear", st.failWhy || null);
      } else overSince.current = 0;
      if (now - lastFrameAt.current > 2500) { setLoopKey(k => k + 1); lastFrameAt.current = now; oops(new Error("the game loop stopped, restarting it")); }
      if (!L.host && !L.solo) setWaiting(now - lastSnapAt.current > 4000);
      if (lastOops) { setTrouble(lastOops); lastOops = null; }
    }, 1000);
    return () => clearInterval(id);
  }, [screen, endLevel]);

  // ── screens ───────────────────────────────────────────────────────────────
  if (screen === "menu") {
    return <Menu save={save} update={update} me={me} unlocked={unlocked} myCreature={myCreature} host={host} solo={solo}
      partnerPick={partnerPick} mySlot={mySlot} level={level} setLevel={setLevel} onStart={startLevel} onLeave={onLeave} myPick={myPick} />;
  }
  const st = stRef.current;
  const meP = st?.players[mySlot];
  return (
    <div style={{ position: "relative", width: "100%", height: "100svh", background: "#0e0b18", overflow: "hidden", touchAction: "none", userSelect: "none" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <button onClick={() => setMenuOpen(true)} style={{ ...chip, position: "absolute", top: 8, left: "calc(50% + 70px)", zIndex: 55 }} aria-label="Menu">Menu</button>
      {isTouch() && !result && <TouchPad keysRef={keysRef} pressRef={pressRef} meterFull={meP && !meP.form && meP.meter >= 100} creature={meP?.form} />}
      {waiting && !result && <div style={{ position: "absolute", top: 150, left: "50%", transform: "translateX(-50%)", zIndex: 40, padding: "8px 14px", borderRadius: 12, background: "rgba(20,16,32,0.9)", color: "#ffd65a", fontWeight: 800, fontFamily: "system-ui, sans-serif", fontSize: 14 }}>Waiting for your partner's game...</div>}
      {trouble && <div onClick={() => setTrouble(null)} style={{ position: "absolute", left: 8, bottom: 8, zIndex: 45, maxWidth: "60%", padding: "6px 10px", borderRadius: 10, background: "rgba(80,10,20,0.85)", color: "#ffd0d6", fontFamily: "system-ui, sans-serif", fontSize: 11 }}>Problem: {trouble} (tap to hide)</div>}
      {toast && <div style={{ position: "absolute", top: 96, left: "50%", transform: "translateX(-50%)", zIndex: 40, padding: "10px 18px", borderRadius: 14, background: "rgba(20,16,32,0.92)", border: "2px solid #ffd65a", color: "#ffd65a", fontWeight: 900, fontFamily: "system-ui, sans-serif", textAlign: "center" }}>{toast}</div>}
      {menuOpen && !result && (
        <Overlay onClose={() => setMenuOpen(false)}>
          <div style={{ fontSize: 20, fontWeight: 900 }}>Paused</div>
          <div style={{ fontSize: 13, color: C.dim, textAlign: "left", lineHeight: 1.6 }}>
            Move: arrows or WASD<br />Attack: J (press again for a combo)<br />Power: X ({powerOf(meP?.color ?? 0).name}; as a creature: its special move)<br />Bow: L<br />Dash: Space (nothing can hurt you mid-dash!)<br />Become your creature: C (when the meter is full)<br />Switch creature: Q
          </div>
          {st && <div style={{ fontSize: 11, color: C.dim }}>Level info: wave {Math.min(st.wave + 1, LEVELS[st.level].waves.length)} of {LEVELS[st.level].waves.length} · enemies left {st.enemies.filter(e => e.s !== "dead").length} · {st.phase}{host ? " · you're the host" : ""}</div>}
          <button onClick={() => setMenuOpen(false)} style={menuBtn(true)}>Keep playing</button>
          {(host || solo) && <button onClick={() => backToMenu(true)} style={menuBtn(false)}>Back to level select</button>}
          <button onClick={() => { const m = !muted; setMuted(m); setMutedUi(m); }} style={menuBtn(false)}>{muted ? "Sound on" : "Sound off"}</button>
          <button onClick={onLeave} style={menuBtn(false)}>Leave the arcade game</button>
        </Overlay>
      )}
      {result && <Result result={result} save={save} host={host || solo} onNext={() => startLevel(Math.min(LEVELS.length - 1, result.level + 1))} onRetry={() => startLevel(result.level)} onMenu={() => backToMenu(true)} />}
    </div>
  );
}

// sounds for the game's events (all made by the shared arcade synth)
// run something that mustn't stop the game if it goes wrong (sounds on some tablets, say)
function safe(fn) { try { fn(); } catch (err) { oops(err); } }
let oopsed = 0, lastOops = null;
function oops(err) { lastOops = String(err?.message || err).slice(0, 120); if (oopsed++ < 5) console.error("[creature-crashers]", err); }
function playSfx(s) {
  try { playSfxRaw(s); } catch (err) { oops(err); }
}
function playSfxRaw(s) {
  switch (s) {
    case "hit": sfx.crack(); break;
    case "ko": sfx.pop(); break;
    case "swing": case "charge": sfx.whoosh(); break;
    case "smash": case "boom": case "transform": sfx.boom(); break;
    case "arrow": case "block": sfx.tick(); break;
    case "ouch": sfx.honk(); break;
    case "down": sfx.slip(); break;
    case "revive": case "heal": sfx.pop(); break;
    case "wave": sfx.beep(); break;
    case "zap": sfx.crack(); sfx.boom(); break;
    case "splash": sfx.whoosh(); break;
    case "go": sfx.beep(true); break;
    case "boss": case "horn": sfx.whistle(); break;
    case "bossdown": sfx.fanfare(); break;
    case "pop": case "squish": sfx.boing(); break;
    case "throw": sfx.whoosh(); break;
    case "rumble": sfx.boom(); break;
    case "howl": sfx.whistle(); break;
    default: break;
  }
}

// ── The menu: level, knight colour, creature ─────────────────────────────────
function Menu({ save, update, me, unlocked, myCreature, host, solo, partnerPick, mySlot, level, setLevel, onStart, onLeave, myPick }) {
  const maxLevel = Math.min(LEVELS.length, save.maxLevel || 1);
  const canStart = host || solo;
  const color = myPick.color;
  return (
    <div style={{ minHeight: "100svh", background: "linear-gradient(#2a1f45, #120d22)", color: "#fff", fontFamily: "system-ui, sans-serif", padding: "56px 16px 32px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <Banner color={P_COLORS[color % 4]} creature={myCreature} hat={myPick.hat} evos={myPick.evos} />
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ fontWeight: 900, fontSize: 18 }}>Knight level {me.lvl}</div>
          <div style={{ flex: "1 1 200px", maxWidth: 360 }}><Bar frac={me.into / me.need} color="#ffd65a" /></div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>{me.need - me.into} XP to level {me.lvl + 1}</div>
        </div>

        <Section title="1. Pick a level">
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {LEVELS.map((L, i) => {
              const open = i < maxLevel, on = level === i;
              return (
                <button key={i} data-level={i} disabled={!open || !canStart} onClick={() => setLevel(i)}
                  style={{ ...card(on), width: 210, opacity: open ? 1 : 0.45, cursor: open && canStart ? "pointer" : "default" }}>
                  <div style={{ fontWeight: 900, fontSize: 15 }}>{i + 1}. {L.name}</div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{open ? L.blurb : `Beat level ${i} to open`}</div>
                </button>
              );
            })}
          </div>
          {!canStart && <div style={{ fontSize: 13, opacity: 0.75 }}>Your partner picks the level and starts the game.</div>}
        </Section>

        <Section title="2. Your hero (each one has its own weapon and power)">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
            {P_COLORS.map((c, i) => (
              <button key={i} data-color={i} onClick={() => update({ color: i })} aria-label={P_NAMES[i]}
                style={{ ...card(color === i), padding: 8, display: "flex", alignItems: "center", gap: 8 }}>
                <KnightPic color={c} idx={i} />
                <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontSize: 14, fontWeight: 900, color: c }}>{P_NAMES[i]} {POWERS[i].race}: {POWERS[i].name}</span>
                  <span style={{ fontSize: 11, opacity: 0.85 }}>{POWERS[i].blurb}</span>
                </span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="3. Your creature">
          <div style={{ fontSize: 13, opacity: 0.8 }}>Hit enemies to fill your creature meter, then press C to turn into it for {TRANSFORM_SECS} seconds. Level up your knight to unlock more. Press Q in a level to switch. The more you fight as a creature, the more it levels up: at level {EVOLVE_AT} it evolves!</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
            {CREATURE_IDS.map(id => {
              const Cr = CREATURES[id], open = unlocked.includes(id), on = myCreature === id;
              const cl = creatureLevelOf((save.cxp || {})[id]), F = cl.evolved ? formDef(id, [id]) : Cr;
              return (
                <button key={id} data-creature={id} disabled={!open} onClick={() => update({ creature: id })}
                  style={{ ...card(on), padding: 8, textAlign: "left", cursor: open ? "pointer" : "default" }}>
                  <CreaturePic id={id} color={P_COLORS[color % 4]} locked={!open} hat={myPick.hat} evolved={cl.evolved} />
                  <div style={{ fontWeight: 900, fontSize: 15, color: cl.evolved ? "#ffd65a" : undefined }}>{open ? F.name : "???"}</div>
                  {open && (cl.evolved
                    ? <div style={{ fontSize: 11, fontWeight: 800, color: "#ffd65a" }}>Evolved! (was a {Cr.name})</div>
                    : <div data-clevel={id} style={{ fontSize: 11, fontWeight: 800 }}>
                        Level {cl.lvl} · evolves at {EVOLVE_AT}
                        <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.15)", marginTop: 3, overflow: "hidden" }}><div style={{ width: `${Math.round(100 * cl.into / cl.need)}%`, height: "100%", background: Cr.color }} /></div>
                      </div>)}
                  <div style={{ fontSize: 11, opacity: 0.8, minHeight: 30 }}>{open ? `${F.blurb} Special: ${F.special.name}.` : `Unlocks at knight level ${Cr.unlock}`}</div>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="4. Your creature's hat">
          <div style={{ fontSize: 13, opacity: 0.8 }}>Your creature wears it in your colour, so everyone can tell whose creature is whose.</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {HAT_IDS.map(h => (
              <button key={h} data-hat={h} onClick={() => update({ hat: h })} style={{ ...card(myPick.hat === h), padding: 8, width: 150, cursor: "pointer" }}>
                <CreaturePic id={myCreature} color={P_COLORS[color % 4]} hat={h} evolved={myPick.evos.includes(myCreature)} />
                <div style={{ fontWeight: 900, fontSize: 14 }}>{HATS[h]}</div>
              </button>
            ))}
          </div>
        </Section>

        {!solo && (
          <div style={{ fontSize: 14, padding: "10px 14px", borderRadius: 12, background: "rgba(255,255,255,0.06)" }}>
            {partnerPick ? <>Your partner is the <b style={{ color: P_COLORS[partnerPick.color % 4] }}>{P_NAMES[partnerPick.color % 4]} {POWERS[partnerPick.color % 4].race}</b> (level {partnerPick.lvl}), with a {formDef(partnerPick.creature, partnerPick.evos)?.name}.</> : "Waiting for your partner to pick..."}
            {partnerPick && partnerPick.color === color && <span style={{ color: "#ffd65a" }}> You're both {P_NAMES[color % 4]}: pick different colours so you can tell who's who!</span>}
          </div>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {canStart
            ? <button data-start onClick={() => onStart(level)} style={{ ...menuBtn(true), fontSize: 18, padding: "14px 28px" }}>Start: {LEVELS[level].name}</button>
            : <div style={{ fontWeight: 800, color: "#ffd65a" }}>Ready! Waiting for your partner to start.</div>}
          <button onClick={onLeave} style={{ ...menuBtn(false), padding: "12px 18px" }}>Back to the arcade</button>
        </div>
        <div style={{ fontSize: 12, opacity: 0.6, lineHeight: 1.6 }}>
          Keys: arrows or WASD move · J attack (press again for a combo) · X your power · L bow · Space dash · C become your creature · Q switch creature · Esc pause.
          {" "}Tips: Shield Knights block your sword and arrows from the front, so use your power, or dash behind them and hit them in the back. When someone has a "!" over their head, they're about to swing: get out of the way!
        </div>
      </div>
    </div>
  );
}
function Section({ title, children }) {
  return <section style={{ display: "flex", flexDirection: "column", gap: 10 }}><div style={{ fontWeight: 900, fontSize: 17, color: "#ffd65a" }}>{title}</div>{children}</section>;
}
const card = (on) => ({
  padding: 12, borderRadius: 14, border: `2px solid ${on ? "#ffd65a" : "rgba(255,255,255,0.15)"}`, background: on ? "rgba(255,214,90,0.14)" : "rgba(255,255,255,0.05)",
  color: "#fff", fontFamily: "inherit", textAlign: "left",
});
function Bar({ frac, color }) {
  return <div style={{ height: 12, borderRadius: 6, background: "rgba(0,0,0,0.45)", overflow: "hidden" }}><div style={{ width: `${Math.max(2, Math.min(100, frac * 100))}%`, height: "100%", background: color }} /></div>;
}

// pictures for the menu, drawn with the game's own art
function useCanvas(draw, deps, w, h, animate = false) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext("2d");
    let raf = 0;
    const go = (now) => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); draw(ctx, now / 1000); if (animate) raf = requestAnimationFrame(go); };
    go(performance.now());
    return () => cancelAnimationFrame(raf);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}
function CreaturePic({ id, color, locked, hat, evolved }) {
  const ref = useCanvas((ctx, t) => drawCreatureCard(ctx, id, 134, 86, t, color, locked, hat, evolved), [id, color, locked, hat, evolved], 134, 86);
  return <canvas ref={ref} style={{ width: 134, height: 86, display: "block" }} />;
}
function KnightPic({ color, idx = 0 }) {
  const ref = useCanvas((ctx, t) => drawKnight(ctx, { f: 1, walk: 0, color: idx }, 34, 92, t, color, { noStars: true }), [color, idx], 96, 96);
  return <canvas ref={ref} style={{ width: 96, height: 96, display: "block", flexShrink: 0 }} />;
}
function Banner({ color, creature, hat, evos = [] }) {
  const ref = useCanvas((ctx, t) => {
    const g = ctx.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, "#7cc4ef"); g.addColorStop(1, "#d6efff");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 150);
    ctx.fillStyle = "#b9b0a2"; ctx.fillRect(0, 70, 900, 50); for (let k = 0; k < 900; k += 30) ctx.fillRect(k + 2, 58, 20, 14);
    ctx.fillStyle = "#6fae4a"; ctx.fillRect(0, 118, 900, 32);
    ctx.font = "900 46px system-ui"; ctx.textAlign = "left"; ctx.lineWidth = 8; ctx.strokeStyle = "#1c1a24"; ctx.strokeText("Creature Crashers", 24, 62); ctx.fillStyle = "#ffd65a"; ctx.fillText("Creature Crashers", 24, 62);
    ctx.font = "800 15px system-ui"; ctx.lineWidth = 4; ctx.strokeText("Smash through castles. Turn into creatures.", 26, 92); ctx.fillStyle = "#fff"; ctx.fillText("Smash through castles. Turn into creatures.", 26, 92);
    drawKnight(ctx, { f: 1, walk: t * 0.6, moving: true, color: P_COLORS.indexOf(color) }, 560, 140, t, color, { noStars: true });
    const ev = evos.includes(creature) && CREATURES[creature]?.evo;
    drawCreatureForm(ctx, creature, { f: 1, walk: t * 0.5, moving: true, act: null, hat, evos }, ev && !ev.tall ? 690 : 700, creature === "raven" ? 104 : 140, t, color, ev ? (ev.tall ? 0.75 : 0.95) : 1.1);
  }, [color, creature, hat, evos.join(",")], 900, 150, true);
  return <canvas ref={ref} style={{ width: "100%", maxWidth: 900, aspectRatio: "900 / 150", display: "block", borderRadius: 16 }} />;
}

function Result({ result, save, host, onNext, onRetry, onMenu }) {
  const before = levelOf(result.before), after = levelOf(save.xp);
  const fresh = CREATURE_IDS.filter(id => CREATURES[id].unlock > before.lvl && CREATURES[id].unlock <= after.lvl);
  const last = result.level >= LEVELS.length - 1, Lv = LEVELS[result.level];
  const lost = result.why === "village" ? `${Lv.foe} wrecked the village!` : `${Lv.foe} won this time`;
  const tip = result.why === "village" ? "Try again: chase the raiders running at the huts. Hit one and it turns to fight you instead!" : `Try again: ${Lv.tip}`;
  return (
    <Overlay>
      <div style={{ fontSize: 26, fontWeight: 900, color: result.won ? "#ffd65a" : "#ff8ab8" }}>{result.won ? (Lv.win || "Level cleared!") : lost}</div>
      <div style={{ fontSize: 15 }}>{result.won ? (last ? "That's every level, for now!" : `${Lv.name}: done!`) : tip}</div>
      <div style={{ fontSize: 15, fontWeight: 800 }}>+{result.xp} XP{after.lvl > before.lvl ? ` · Knight level ${after.lvl}!` : ""}</div>
      {host ? (
        <>
          {result.won && !last && <button data-next onClick={onNext} style={menuBtn(true)}>Next level</button>}
          <button data-retry onClick={onRetry} style={menuBtn(!result.won || last)}>{result.won ? "Play it again" : "Try again"}</button>
          <button onClick={onMenu} style={menuBtn(false)}>Level select</button>
        </>
      ) : <div style={{ fontSize: 13, opacity: 0.8 }}>Your partner picks what's next.</div>}
      {fresh.map(id => <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: "center" }}><CreaturePic id={id} color="#ffd65a" /><b style={{ color: "#ffd65a" }}>New creature: {CREATURES[id].name}!</b></div>)}
    </Overlay>
  );
}

// ── Touch controls: a joystick on the left, buttons on the right ─────────────
function TouchPad({ keysRef, pressRef, meterFull, creature }) {
  const [stick, setStick] = useState(null);
  const base = useRef(null);
  const setDir = (dx, dy) => {
    const k = keysRef.current, dead = 14;
    k.left = dx < -dead; k.right = dx > dead; k.up = dy < -dead; k.down = dy > dead;
  };
  const onDown = (e) => { e.preventDefault(); unlockSfx(); e.currentTarget.setPointerCapture?.(e.pointerId); base.current = { x: e.clientX, y: e.clientY }; setStick({ x: 0, y: 0 }); };
  const onMove = (e) => { if (!base.current) return; const dx = Math.max(-50, Math.min(50, e.clientX - base.current.x)), dy = Math.max(-50, Math.min(50, e.clientY - base.current.y)); setDir(dx, dy); setStick({ x: dx, y: dy }); };
  const onUp = () => { base.current = null; setDir(0, 0); setStick(null); };
  const btn = (key, label, size, tint, glow) => ({
    onPointerDown: (e) => { e.preventDefault(); unlockSfx(); pressRef.current[key] = true; keysRef.current[key] = true; },
    onPointerUp: () => { delete keysRef.current[key]; }, onPointerCancel: () => { delete keysRef.current[key]; },
    onContextMenu: (e) => e.preventDefault(),
    style: { width: size, height: size, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "none",
      background: glow ? "rgba(255,214,90,0.6)" : `rgba(${tint},0.32)`, border: `2px solid rgba(${tint},0.85)`, color: "#fff", fontWeight: 900, fontSize: 13,
      fontFamily: "system-ui, sans-serif", userSelect: "none", WebkitUserSelect: "none", boxShadow: glow ? "0 0 18px #ffd65a" : "none" },
    children: label,
  });
  return (
    <>
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ position: "absolute", left: 0, bottom: 0, width: "45%", height: "55%", zIndex: 20, touchAction: "none" }}>
        <div style={{ position: "absolute", left: 40, bottom: 40, width: 120, height: 120, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.35)", background: "rgba(0,0,0,0.18)" }}>
          <div style={{ position: "absolute", left: 35 + (stick?.x || 0), top: 35 + (stick?.y || 0), width: 50, height: 50, borderRadius: "50%", background: "rgba(255,255,255,0.45)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", right: 16, bottom: 20, zIndex: 21, display: "grid", gridTemplateColumns: "auto auto auto", gap: 12, alignItems: "center", justifyItems: "center" }}>
        <div {...btn("bow", creature ? "" : "BOW", 60, "200,160,110")} />
        <div {...btn("beast", creature ? "" : "BEAST", 64, "255,214,90", meterFull)} />
        <div {...btn("hvy", creature ? "SPECIAL" : "POWER", 72, "200,120,255")} />
        <div style={{ width: 1 }} />
        <div {...btn("dash", "DASH", 72, "120,200,255")} />
        <div {...btn("atk", "ATTACK", 88, "255,110,90")} />
      </div>
    </>
  );
}

function Overlay({ children, onClose }) {
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(10,6,20,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "system-ui, sans-serif" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 380, maxHeight: "calc(100svh - 32px)", overflowY: "auto", boxSizing: "border-box", background: "#1a1630", border: `1px solid ${C.border}`, borderRadius: 18, padding: 20, display: "flex", flexDirection: "column", gap: 12, color: C.text, textAlign: "center" }}>
        {children}
      </div>
    </div>
  );
}
const chip = { padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "system-ui, sans-serif", fontSize: 13, fontWeight: 800, background: "rgba(20,16,32,0.6)", border: "1px solid rgba(255,255,255,0.35)", color: "#fff" };
function menuBtn(primary) {
  return { padding: "13px", borderRadius: 12, fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "system-ui, sans-serif",
    ...(primary ? { background: "#ffd65a", color: "#1a1300", border: "none" } : { background: "transparent", color: "#d8d2ea", border: "1px solid rgba(255,255,255,0.25)" }) };
}