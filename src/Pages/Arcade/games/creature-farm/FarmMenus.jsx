// src/Pages/Arcade/games/creature-farm/FarmMenus.jsx
//
// The on-farm menus: walk up to something and press F (or tap MENU) to manage it
// right there. Made to be easy for a 10-year-old: big buttons, few words, and a
// "fix it" button whenever something's stuck. The Ranch panel still has all the
// detailed controls.
//   creature   all its info + feed, pet, follow, job (best one starred), train
//   workshop   what's stopping it and a button that fixes it, crafters, help, upgrade
//   building   Training Dummy, Crafting Station, Market Stall, Hat Maker, Sanctuary, Sparring Yard
//   trough · storage · hatchery · plot
//   patch      an empty spot: what it would be, and Build
import GiveTo from "./GiveTo";
import BattleCard from "./BattleCard";
import ReadyBadge from "./ReadyBadge";
import React from "react";
import { C } from "../../ui";
import {
  JOBS, WORKSHOPS, ITEMS, FOOD_RESERVE, BUILDINGS, SKILL_NAMES, STORE_ITEMS, nextUpgrade, nextWorkshop, hasGoods, jobCap, jobCount, jobSkill, stateOf,
  workshopWait, waitText, shortTips, stockOf, STOCK_CRAFTS, troughCap, capFor, overflowOf, holdFor, canManage, wsSpeed, skillFactor, dummySpots, stationSpots,
  homeSpots, housedCount, xpForNext, ITEM_KEYS, CAPPED_JOBS,
} from "./ranch";
import { hatcheryCost, HATCHERY_MAX, RARITY_INFO } from "./eggs";
import { growth } from "./farmWorld";
import { SPECIES, CROPS } from "./species";
import { favsOf } from "./favorites";
import { TrainerRow } from "./ShopParts";
import { HaulNote, FeedNote } from "./JobsBoard";
import { trainerCost, trainedToday } from "./shop";
import { Portrait, ItemIcon } from "./RanchPanel";
import { yardOf, yardNow, rivalFor, rivalName, purseOf, goEasyOf, whyNot as yardWhyNot, bestTeam, clock, minsText, timeline, RIVALS } from "./yard/yard";

// ── little pieces ──
const big = (on = true, extra = {}) => ({
  padding: "10px 14px", borderRadius: 12, cursor: on ? "pointer" : "default", fontFamily: "inherit", fontSize: 14, fontWeight: 900,
  background: on ? C.accent : "rgba(255,255,255,0.06)", color: on ? "#1a1300" : C.dim,
  border: on ? "none" : "1px solid rgba(255,255,255,0.12)", opacity: on ? 1 : 0.6, ...extra,
});
const small = (on = false, extra = {}) => ({
  padding: "6px 10px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 800,
  background: on ? C.accent : "rgba(255,255,255,0.07)", color: on ? "#1a1300" : C.text, border: on ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
});
const fmt = (n) => Math.round(n).toLocaleString();
function Bar({ label, value, max = 100, color, right }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
      {label && <span style={{ width: 70, color: C.dim, fontWeight: 800 }}>{label}</span>}
      <span style={{ flex: 1, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${pct}%`, background: color }} /></span>
      {right != null && <span style={{ minWidth: 44, textAlign: "right", color: C.dim, fontWeight: 800 }}>{right}</span>}
    </div>
  );
}
function Status({ ok, children, fix }) {
  return (
    <div data-menu-status style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 12, background: ok ? "rgba(126,224,129,0.12)" : "rgba(255,180,90,0.14)", color: ok ? "#8ee69a" : "#ffcf8a", fontWeight: 900, fontSize: 14 }}>
      <span style={{ flex: 1 }}>{children}</span>{fix}
    </div>
  );
}
function Section({ title, children }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{title && <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: "0.08em", color: C.faint, textTransform: "uppercase" }}>{title}</div>}{children}</div>;
}
const Cost = ({ world, cost, goods }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
    <span style={{ color: (world.coins || 0) >= cost ? "inherit" : C.bad }}>{fmt(cost)} coins</span>
    {Object.entries(goods || {}).map(([k, n]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 2, color: (world.food?.[k] || 0) >= n ? "inherit" : C.bad }}><ItemIcon kind={k} size={14} />{n}</span>)}
  </span>
);

// your free grown-ups (no job, not away/nesting), best at a job first
const freeFor = (world, myId, job) => Object.values(world.creatures || {})
  .filter(c => !c.job && canManage(c, myId) && c.grow == null && !c.nest && !c.away && c.housed)
  .sort((a, b) => jobSkill(b, job) - jobSkill(a, job));
function AddBest({ world, W, myId, job, station, label }) {
  const best = freeFor(world, myId, job)[0];
  const cap = jobCap(world, job), full = cap != null && jobCount(world, job) >= cap;
  const ok = W.canAct && best && !full;
  return (
    <button data-menu-addbest={job} disabled={!ok} onClick={() => W.dispatch({ type: "set_job", cid: best.id, job, ...(station ? { station } : {}) })} style={small(ok, { opacity: ok ? 1 : 0.5 })}
      title={full ? `Full: upgrade the ${CAPPED_JOBS[job]?.building}` : !best ? "Nobody's free: take someone off another job first" : ""}>
      + {label || `Add a ${JOBS[job].name}`}{best && !full ? <span style={{ fontWeight: 700, opacity: 0.75 }}> ({best.name} · {Math.round(jobSkill(best, job) * 10) / 10})</span> : full ? " (full)" : " (nobody free)"}
    </button>
  );
}
function Crew({ world, W, myId, list, job }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {!list.length && <span style={{ fontSize: 12, color: C.faint }}>Nobody yet.</span>}
      {list.map(c => (
        <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 8px 3px 4px", borderRadius: 999, background: "rgba(255,255,255,0.07)", fontSize: 12, fontWeight: 800 }}>
          <Portrait species={c.species} traits={c.traits} size={22} />{c.name}
          <span style={{ color: "#ffd65a" }}>{Math.round(jobSkill(c, job) * 10) / 10}</span>
          {stateOf(c) !== "working" && <span style={{ color: C.faint, fontWeight: 700 }}>({STATE_WORD[stateOf(c)] || stateOf(c)})</span>}
          {canManage(c, myId) && <button aria-label="Take off this job" disabled={!W.canAct} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: null })} style={{ background: "none", border: "none", color: C.dim, cursor: "pointer", fontWeight: 900, padding: "0 2px" }}>×</button>}
        </span>
      ))}
    </div>
  );
}
const STATE_WORD = { working: "working", resting: "resting", idle: "no job", starving: "hungry!", sad: "sad", hurt: "hurt", meadow: "no pen spot", nesting: "nesting", baby: "a baby", following: "following you", away: "away" };

// ── the menu shell ──
export default function FarmMenu({ target, world, W, myId, nameOf, colorOf, onClose, openRanch, openEggPick, openFarmer, seed, partnerId, partnerHere, startRun }) {
  if (!target) return null;
  const body = (() => {
    switch (target.kind) {
      case "creature": return <CreatureMenu c={world.creatures[target.id]} world={world} W={W} myId={myId} nameOf={nameOf} colorOf={colorOf} openRanch={openRanch} />;
      case "workshop": return <WorkshopMenu k={target.id} world={world} W={W} myId={myId} openRanch={openRanch} />;
      case "building": return target.id === "yard" && world.buildings?.yard
        ? <YardMenu world={world} W={W} myId={myId} nameOf={nameOf} partnerId={partnerId} partnerHere={partnerHere} startRun={startRun} openRanch={openRanch} />
        : <BuildingMenu k={target.id} world={world} W={W} myId={myId} openRanch={openRanch} />;
      case "patch": return <PatchMenu id={target.id} world={world} W={W} />;
      case "trough": return <TroughMenu world={world} W={W} myId={myId} />;
      case "storage": return <StorageMenu world={world} W={W} myId={myId} openRanch={openRanch} />;
      case "hatchery": return <HatcheryMenu hid={target.id} world={world} W={W} myId={myId} nameOf={nameOf} openEggPick={openEggPick} openRanch={openRanch} />;
      case "plot": return <PlotMenu i={target.i} world={world} W={W} seed={seed} />;
      default: return null;
    }
  })();
  if (!body) return null;
  return (
    <div data-farm-menu onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 45, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "0 10px 12px", background: "rgba(10,8,20,0.25)" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(560px, 100%)", maxHeight: "min(78svh, 680px)", overflowY: "auto", borderRadius: 18, background: "rgba(22,18,36,0.97)", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0 12px 40px rgba(0,0,0,0.5)", padding: 14, display: "flex", flexDirection: "column", gap: 12, color: C.text }}>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: -6 }}>
          <button data-menu-close onClick={onClose} style={small(false, { padding: "4px 10px" })}>close (F)</button>
        </div>
        {body}
      </div>
    </div>
  );
}

// ── Creature ──
function CreatureMenu({ c, world, W, myId, nameOf, colorOf, openRanch }) {
  if (!c) return <div style={{ color: C.dim }}>It wandered off.</div>;
  const mine = canManage(c, myId), can = mine && W.canAct, st = stateOf(c), sp = SPECIES[c.species];
  const fav = favsOf(world, myId).has(c.id);
  const following = c.follow === String(myId);
  const jobsList = Object.entries(JOBS).filter(([, j]) => !j.hidden);
  const bestJob = jobsList.map(([id]) => id).filter(id => !(id === "defender" && !world.buildings?.dummy) && !(id === "maker" && !world.buildings?.station) && !(id === "crafter" && !Object.values(world.workshops || {}).some(x => x?.level)))
    .sort((a, b) => jobSkill(c, b) - jobSkill(c, a))[0];
  const loved = sp?.food;
  const canFeed = (world.food?.[loved] || 0) >= 1 || STORE_ITEMS.some(k => (world.food?.[k] || 0) >= 1);
  const skills = ["forage", "care", "farm", "craft", "haul", "fight"];
  return (
    <>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 14, padding: 4 }}><Portrait species={c.species} traits={c.traits} size={72} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <b style={{ fontSize: 20 }}>{c.name}</b>
            <button data-menu-fav onClick={() => W.dispatch({ type: "fav", cid: c.id, on: !fav })} disabled={!W.canAct} title={fav ? "A favorite (shows first everywhere)" : "Make it a favorite"} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 0, padding: 0 }}>
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill={fav ? "#ffd65a" : "none"} stroke="#ffd65a" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <div style={{ fontSize: 12, color: C.dim }}>{c.traits?.rare ? "Golden " : ""}{sp?.name} · {c.traits?.personality} · <span style={{ color: colorOf?.(c.owner) }}>{nameOf?.(c.owner)}</span></div>
          <div style={{ fontSize: 13, fontWeight: 900, color: st === "starving" || st === "sad" || st === "hurt" ? C.bad : st === "working" ? C.good : C.text, marginTop: 2 }}>
            {st === "working" ? `Working as a ${JOBS[c.job]?.name}` : c.grow != null ? `A baby (${Math.round(c.grow * 100)}% grown)` : STATE_WORD[st] ? `${STATE_WORD[st][0].toUpperCase()}${STATE_WORD[st].slice(1)}` : st}
            {c.job && st !== "working" ? <span style={{ color: C.dim, fontWeight: 700 }}> (job: {JOBS[c.job]?.name})</span> : null}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <Bar label="Hunger" value={c.hunger} color="#ffb347" right={`${Math.round(c.hunger)}%`} />
        <Bar label="Happy" value={c.happy} color="#ff7aa8" right={`${Math.round(c.happy)}%`} />
        <Bar label="Energy" value={c.energy ?? 100} color="#6fd3ff" right={`${Math.round(c.energy ?? 100)}%`} />
      </div>
      {c.grow == null && <BattleCard c={c} world={world} />}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-menu-feed disabled={!W.canAct || !canFeed} onClick={() => W.dispatch({ type: "feed", cid: c.id })} style={big(W.canAct && canFeed, { display: "inline-flex", alignItems: "center", gap: 6 })}>
          <ItemIcon kind={loved} size={18} /> Feed
        </button>
        <button data-menu-pet disabled={!W.canAct} onClick={() => W.dispatch({ type: "pet", cid: c.id })} style={big(W.canAct)}>Pet</button>
        <button data-menu-follow disabled={!W.canAct} onClick={() => W.dispatch({ type: "follow", cid: c.id })} style={big(W.canAct, { background: following ? "rgba(255,255,255,0.12)" : C.accent2, color: following ? C.text : "#06202a" })}>{following ? "Stop following" : "Follow me"}</button>
        {!c.housed && mine && homeSpots(world) > housedCount(world) && <button data-menu-house onClick={() => W.dispatch({ type: "house", cid: c.id, on: true })} style={big(W.canAct)}>Give it a pen spot</button>}
      </div>
      {c.grow == null && !c.nest && (
        <Section title={`Job${mine ? "" : ` (only ${nameOf?.(c.owner)} can change it)`}`}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button disabled={!can} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: null })} style={small(!c.job, { opacity: can ? 1 : 0.5 })}>No job</button>
            {jobsList.map(([id, j]) => {
              const blocked = (id === "crafter" && !Object.values(world.workshops || {}).some(x => x?.level)) || (id === "defender" && !world.buildings?.dummy) || (id === "maker" && !world.buildings?.station);
              const cap = jobCap(world, id), full = !blocked && cap != null && jobCount(world, id) >= cap && c.job !== id;
              const lv = Math.round(jobSkill(c, id) * 10) / 10;
              return (
                <button key={id} data-menu-job={id} disabled={!can || blocked || full} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: id })}
                  title={blocked ? "Needs its building first" : full ? "Full" : j.desc}
                  style={small(c.job === id, { opacity: can && !blocked && !full ? 1 : 0.4, display: "inline-flex", alignItems: "center", gap: 4 })}>
                  {id === bestJob && <svg width="11" height="11" viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill="#ffd65a" /></svg>}
                  {j.name} <span style={{ opacity: 0.7 }}>{lv}</span>{blocked ? " · build it first" : full ? " · full" : ""}
                </button>
              );
            })}
          </div>
          {bestJob && c.job !== bestJob && mine && <div style={{ fontSize: 12, color: C.dim }}>It's best at being a <b style={{ color: C.text }}>{JOBS[bestJob].name}</b> (the star).</div>}
        </Section>
      )}
      <Section title="Skills">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
          {skills.map(k => {
            const lv = c.skills?.[k] || 1, pct = lv >= 10 ? 100 : ((c.xp?.[k] || 0) / xpForNext(lv)) * 100;
            return (
              <div key={k} style={{ padding: "5px 8px", borderRadius: 10, background: "rgba(255,255,255,0.05)", fontSize: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}><span>{SKILL_NAMES[k]}</span><span style={{ color: "#ffd65a" }}>{lv}</span></div>
                <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)", marginTop: 3 }}><div style={{ height: "100%", width: `${pct}%`, borderRadius: 2, background: "#8ee69a" }} /></div>
              </div>
            );
          })}
        </div>
      </Section>
      {mine && <TrainerRow c={c} world={world} W={W} can={can} />}
      {c.owner === String(myId) && !c.away && !Object.values(world.starters || {}).includes(c.id) && (
        <Section title="Give it away">
          <GiveTo what="creature" c={c} world={world} W={W} myId={myId} nameOf={nameOf} style={small} />
        </Section>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => openRanch?.("creatures")} style={small(false)}>More (moves, friends, looks) in the Ranch</button>
      </div>
    </>
  );
}

// ── Workshop ──
function WorkshopMenu({ k, world, W, myId, openRanch }) {
  const ws = WORKSHOPS[k], st = world.workshops?.[k];
  if (!st?.level) return <PatchMenu id={`ws:${k}`} world={world} W={W} />;
  const cs = Object.values(world.creatures || {});
  const crew = cs.filter(c => c.job === "crafter" && c.station === k), working = crew.filter(c => stateOf(c) === "working");
  const speed = working.reduce((n, c) => n + skillFactor(c.skills?.craft || 1), 0) * wsSpeed(st.level);
  const ww = workshopWait(world, k), up = nextWorkshop(world, k);
  const recipe = Object.entries(ws.needs);
  const handOk = W.canAct && recipe.every(([it, n]) => (world.food?.[it] || 0) + (stockOf(st)[it] || 0) >= n);
  const left = speed > 0 ? Math.round(((1 - Math.min(1, st.progress || 0)) * ws.secs) / speed) : null;
  const fix = !ww ? null
    : ww.why === "crafter" ? <AddBest world={world} W={W} myId={myId} job="crafter" station={k} label="Add a Crafter" />
    : ww.why === "hauler" ? <AddBest world={world} W={W} myId={myId} job="hauler" label="Add a Hauler" />
    : ww.why === "off" ? <button onClick={() => W.dispatch({ type: "ws_toggle", key: k })} style={small(true)}>Turn it on</button> : null;
  return (
    <>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <ItemIcon kind={ws.makes} size={48} />
        <div style={{ flex: 1 }}>
          <b style={{ fontSize: 20 }}>{ws.name}</b> <span style={{ color: "#ffd65a", fontWeight: 900 }}>level {st.level}</span>
          <div style={{ fontSize: 13, color: C.dim, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            Makes {ITEMS[ws.makes].name.toLowerCase()} from {recipe.map(([it, n]) => <span key={it} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>{n}<ItemIcon kind={it} size={14} /></span>)}
          </div>
        </div>
      </div>
      <Status ok={!ww} fix={fix}>{!ww ? (left != null ? `Making ${ITEMS[ws.makes].name.toLowerCase()}: next one in ${left >= 60 ? `${Math.round(left / 60)} min` : `${left}s`}` : "Ready to make more") : ww.why === "crafter" ? "Nobody works here" : waitText(ww, ws.name).replace(/^w/, "W")}</Status>
      {shortTips(world, k).length > 0 && (
        <div data-short-tips style={{ display: "flex", flexDirection: "column", gap: 3, padding: "8px 10px", borderRadius: 10, background: "rgba(255,214,90,0.08)", border: "1px solid rgba(255,214,90,0.25)", fontSize: 12, fontWeight: 700, color: "#ffe39a" }}>
          {shortTips(world, k).map((t, i) => <span key={i}>{t}</span>)}
        </div>
      )}
      <Bar label="Next one" value={(st.progress || 0) * 100} color={ww ? "#ff9a5d" : "#8ee06a"} right={`${Math.floor((st.progress || 0) * 100)}%`} />
      <Section title={`Materials here (Haulers bring up to ${STOCK_CRAFTS} crafts' worth)`}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {recipe.map(([it, n]) => (
            <span key={it} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 900, fontSize: 14, color: (stockOf(st)[it] || 0) >= n ? C.text : "#ffcf8a" }}>
              <ItemIcon kind={it} size={20} />{Math.floor(stockOf(st)[it] || 0)}/{n * STOCK_CRAFTS}
              <span style={{ fontSize: 11, color: C.faint, fontWeight: 700 }}>({Math.floor(world.food?.[it] || 0)} in storage{ITEMS[it]?.group === "food" ? `, the last ${FOOD_RESERVE} kept for eating` : ""})</span>
            </span>
          ))}
        </div>
      </Section>
      <Section title="Crafters">
        <Crew world={world} W={W} myId={myId} list={crew} job="crafter" />
        <div><AddBest world={world} W={W} myId={myId} job="crafter" station={k} label="Add a Crafter" /></div>
      </Section>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-menu-help disabled={!handOk || (st.progress || 0) >= 1} onClick={() => W.dispatch({ type: "hand_craft", key: k })} style={big(handOk && (st.progress || 0) < 1)}>Help make one (E)</button>
        <button onClick={() => W.dispatch({ type: "ws_toggle", key: k })} disabled={!W.canAct} style={big(false, { opacity: 1, color: C.text })}>{st.on === false ? "Turn on" : "Pause"}</button>
        {up
          ? <button data-menu-upgrade disabled={!W.canAct || (world.coins || 0) < up.cost || !hasGoods(world, up.goods)} onClick={() => W.dispatch({ type: "ws_build", key: k })}
              style={big(W.canAct && (world.coins || 0) >= up.cost && hasGoods(world, up.goods), { display: "inline-flex", gap: 6, alignItems: "center" })}>Upgrade · <Cost world={world} cost={up.cost} goods={up.goods} /></button>
          : <span style={{ color: C.good, fontWeight: 900, alignSelf: "center" }}>Top level</span>}
      </div>
      {up && <div style={{ fontSize: 11, color: C.faint }}>Level {up.level} works {Math.round((wsSpeed(up.level) / wsSpeed(st.level) - 1) * 100)}% faster.</div>}
    </>
  );
}

// ── Buildings: Dummy, Station, Stall, Hat Maker, Sanctuary ──
const BUILDING_INFO = {
  dummy: { job: "defender", what: "Defenders practise Fight here. Every Defender also helps when you Defend the Farm." },
  station: { job: "maker", what: "Makers make their own goods here, much faster than usual." },
  stall: { job: "hauler", what: "Haulers sell your extra goods here." },
  hatmaker: { what: "Make hats for your creatures. Each hat helps with one job." },
  sanctuary: { what: "Retired creatures live here, still eating and making goods." },
  yard: { what: "Rival trainers drop by to fight your Yard team (4 creatures) right here. Watch, or step in and fight them yourself. Beat one and a tougher one starts visiting. You can fight each other here too." },
};
function BuildingMenu({ k, world, W, myId, openRanch }) {
  const B = BUILDINGS[k], lvl = world.buildings?.[k] || 0;
  if (!lvl) return <PatchMenu id={`b:${k}`} world={world} W={W} />;
  const info = BUILDING_INFO[k] || {}, up = nextUpgrade(world, k);
  const cs = Object.values(world.creatures || {});
  const crew = info.job ? cs.filter(c => c.job === info.job) : [];
  const cap = info.job ? jobCap(world, info.job) : null;
  // train every Defender at once (Fight)
  const toTrain = k === "dummy" ? crew.filter(c => canManage(c, myId) && !trainedToday(world, c) && trainerCost(c, "fight") != null) : [];
  const trainCost = toTrain.reduce((n, c) => n + trainerCost(c, "fight"), 0);
  return (
    <>
      <div>
        <b style={{ fontSize: 20 }}>{B.name}</b> {B.max > 1 && <span style={{ color: "#ffd65a", fontWeight: 900 }}>level {lvl}</span>}
        <div style={{ fontSize: 13, color: C.dim }}>{info.what || B.desc}</div>
      </div>
      {info.job && (
        <Section title={`${JOBS[info.job].name}s${cap != null ? ` · ${jobCount(world, info.job)}/${cap} spots` : ""}`}>
          <Crew world={world} W={W} myId={myId} list={crew} job={info.job} />
          <div><AddBest world={world} W={W} myId={myId} job={info.job} /></div>
        </Section>
      )}
      {k === "stall" && <HaulNote world={world} />}
      {k === "dummy" && toTrain.length > 0 && (
        <button data-menu-train-defenders disabled={!W.canAct || (world.coins || 0) < trainCost}
          onClick={() => { for (const c of toTrain) W.dispatch({ type: "trainer", cid: c.id, skill: "fight" }); }}
          style={big(W.canAct && (world.coins || 0) >= trainCost)}>Train all {toTrain.length} Defenders · {fmt(trainCost)} coins</button>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {up && <button data-menu-upgrade disabled={!W.canAct || (world.coins || 0) < up.cost || !hasGoods(world, up.goods)} onClick={() => W.dispatch({ type: "upgrade", key: k })}
          style={big(W.canAct && (world.coins || 0) >= up.cost && hasGoods(world, up.goods), { display: "inline-flex", gap: 6, alignItems: "center" })}>Upgrade · <Cost world={world} cost={up.cost} goods={up.goods} /></button>}
        {k === "dummy" && up && <span style={{ fontSize: 12, color: C.dim, alignSelf: "center" }}>Next level: {[0, 3, 6, 10][up.level]} spots</span>}
        {k === "station" && up && <span style={{ fontSize: 12, color: C.dim, alignSelf: "center" }}>Next level: {[0, 3, 6, 10][up.level]} spots</span>}
        {k === "hatmaker" && <button onClick={() => openRanch?.("hats")} style={big(true)}>Make hats</button>}
        {k === "sanctuary" && <button onClick={() => openRanch?.("creatures")} style={big(true)}>See the guests</button>}
        {k === "stall" && <button onClick={() => openRanch?.("market")} style={small(false)}>Keep amounts & contracts</button>}
      </div>
    </>
  );
}

// ── Sparring Yard ──
function YardMenu({ world, W, myId, nameOf, partnerId, partnerHere, startRun, openRanch }) {
  const now = W.now?.() ?? Date.now();
  const Y = yardOf(world), st = yardNow(world, now), rv = rivalFor(world);
  const why = yardWhyNot(world), team = (Y.team || []).map(id => world.creatures?.[id]).filter(Boolean);
  const pName = nameOf ? String(nameOf(partnerId) || "your partner") : "your partner";
  const P = pName[0]?.toUpperCase() + pName.slice(1);
  const easy = goEasyOf(world);
  const busy = st.phase === "fight" || st.phase === "manual";
  const status = (() => {
    if (st.phase === "coming") return { ok: true, text: `${rivalName(st.rv)} is here! The fight starts in ${clock(st.in)}.` };
    if (st.phase === "fight") {
      const tl = timeline(st.fight), step = tl.steps.find(x => st.since < x.t1), down = step ? step.down : tl.steps[tl.steps.length - 1]?.down || {};
      const n = (side) => tl.units.filter(u => u.side === side && !down[u.id]).length;
      return { ok: true, text: `Fighting ${st.rv.name} now: your team ${n("A")} – ${n("B")} theirs. Watch!` };
    }
    if (st.phase === "manual") return { ok: true, text: `${String(st.by) === String(myId) ? "You're" : `${P} is`} fighting ${st.rv.name}.` };
    if (st.phase === "result") return { ok: st.last.won, text: st.last.won ? `You beat ${st.rv.name}! +${st.last.coins} coins${st.last.medals ? `, +${st.last.medals} Medals` : ""}` : `${st.rv.name} won this time.` };
    if (Y.paused) return { ok: false, text: "Rival visits are paused." };
    if (why) return { ok: false, text: `Not ready: ${why}.` };
    return { ok: true, text: `${rivalName(rv)} comes by in ${minsText(st.in ?? 0)}.` };
  })();
  const canCall = W.canAct && !busy && st.phase !== "coming" && !why;
  const fixTeam = why && (why.startsWith("pick") || why.includes("gone") || why.includes("Sanctuary") || why.includes("baby") || why.includes("away") || why.includes("hurt"));
  const fightSelf = () => { W.dispatch({ type: "yard_take" }); startRun?.("skirmish", "rival"); };
  const score = Y.pvp || {};
  return (
    <>
      <div>
        <b style={{ fontSize: 20 }}>Sparring Yard</b>
        <div style={{ fontSize: 13, color: C.dim }}>{BUILDING_INFO.yard.what}</div>
      </div>
      <Status ok={status.ok} fix={fixTeam && W.canAct ? <button data-menu-yard-best onClick={() => W.dispatch({ type: "yard_team", cids: bestTeam(world) })} style={small(true)}>Pick best 4</button> : null}>{status.text}</Status>

      <Section title={rv.rematch ? "Rematch: you lost 3 in a row, so an easier rival is coming" : rv.champ ? `Champion round ${rv.round}` : `Rival ${rv.idx + 1} of ${RIVALS.length}`}>
        <div data-menu-rival style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <b style={{ fontSize: 15 }}>{rivalName(rv)}</b> <ReadyBadge compact team={team} forFight={rv.lvl} />
            <div style={{ fontSize: 12, color: C.dim }}>Beat them: {purseOf(rv)} coins{rv.rematch ? ", and the real rival comes back" : (Y.rank || 0) === rv.idx && !rv.champ ? ", Medals, and the next rival starts visiting" : ""}.{easy > 1 ? ` They'll go easy on you (+${Math.round((easy - 1) * 100)}%).` : ""}</div>
          </div>
          <span style={{ display: "flex", gap: 2 }}>{rv.team.map((sp, i) => <Portrait key={i} species={sp} traits={{ hue: rv.hues?.[i] || 0 }} size={34} />)}</span>
        </div>
        <div style={{ display: "flex", gap: 4 }} title="the rivals: gold ones are beaten">
          {RIVALS.map((r, i) => <span key={r.key} style={{ width: 14, height: 14, borderRadius: 7, background: i < (Y.rank || 0) ? "#ffd65a" : "rgba(255,255,255,0.08)", border: i === (Y.rank || 0) ? "2px solid #ffd65a" : "1px solid rgba(255,255,255,0.2)" }} />)}
        </div>
      </Section>

      <Section title="Your Yard team">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {team.map(c => (
            <div key={c.id} data-yard-member={c.id} style={{ width: 92, padding: 6, borderRadius: 12, background: "rgba(255,255,255,0.05)", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <Portrait species={c.species} traits={c.traits} size={40} />
              <b style={{ fontSize: 12, maxWidth: 84, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</b>
              <span style={{ fontSize: 11, color: "#ffd65a", fontWeight: 800 }}>Fight {c.skills?.fight || 1}</span>
            </div>
          ))}
          {!team.length && <div style={{ fontSize: 13, color: C.dim }}>Nobody yet.</div>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button data-menu-yard-best disabled={!W.canAct || st.phase === "fight"} onClick={() => W.dispatch({ type: "yard_team", cids: bestTeam(world) })} style={small(false)}>Pick the best 4</button>
          <button onClick={() => openRanch?.("yard")} style={small(false)}>Choose the team</button>
          <span style={{ fontSize: 11, color: C.dim, alignSelf: "center" }}>They keep their jobs, and fighting doesn't tire them out.</span>
        </div>
      </Section>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-menu-yard-bell disabled={!canCall} onClick={() => W.dispatch({ type: "yard_call" })} style={big(canCall)}>Ring the bell</button>
        <button data-menu-yard-self disabled={!W.canAct || st.phase === "manual"} onClick={fightSelf} style={big(W.canAct && st.phase !== "manual", { background: W.canAct && st.phase !== "manual" ? "#ff8a6b" : undefined })}>Fight {(st.phase === "fight" || st.phase === "coming" ? st.rv : rv).name} yourself</button>
        {partnerHere && <button data-menu-yard-pvp disabled={!W.canAct} onClick={() => startRun?.("skirmish", "versus")} style={big(W.canAct, { background: "#7ec8ff" })}>Challenge {P}</button>}
      </div>
      <div style={{ fontSize: 12, color: C.dim }}>
        Ring the bell to call the rival now. Or fight them yourself: you pick every move (any 4 creatures, or 2 each with {P}).
        {(score[String(myId)] || score[String(partnerId)]) ? ` Farmer vs farmer: you ${score[String(myId)] || 0} – ${score[String(partnerId)] || 0} ${P}.` : ""}
      </div>
    </>
  );
}

// ── Empty patches: build something here ──
export function patchInfo(world, id) {
  const [type, k] = id.split(":");
  if (type === "ws") { const up = nextWorkshop(world, k); return up && !world.workshops?.[k]?.level ? { name: WORKSHOPS[k].name, what: `Makes ${ITEMS[WORKSHOPS[k].makes].name.toLowerCase()} from ${Object.entries(WORKSHOPS[k].needs).map(([it, n]) => `${n} ${ITEMS[it].name.toLowerCase()}`).join(" + ")}. Needs a Crafter, and a Hauler to bring materials.`, cost: up.cost, goods: up.goods, action: { type: "ws_build", key: k } } : null; }
  if (type === "b") { const up = nextUpgrade(world, k); return up && !(world.buildings?.[k]) ? { name: BUILDINGS[k].name, what: BUILDING_INFO[k]?.what || BUILDINGS[k].desc, cost: up.cost, goods: up.goods, action: { type: "upgrade", key: k } } : null; }
  if (type === "hatchery") { const n = (world.hatcheries || []).length; if (n >= HATCHERY_MAX) return null; const hc = hatcheryCost(n); return { name: `Hatchery ${n + 1}`, what: "Put two creatures in it to make an egg.", cost: hc.coins, goods: hc.brick ? { brick: hc.brick } : null, action: { type: "build_hatchery" } }; }
  return null;
}
function PatchMenu({ id, world, W }) {
  const p = patchInfo(world, id);
  if (!p) return <div style={{ color: C.dim }}>Already built.</div>;
  const ok = W.canAct && (world.coins || 0) >= p.cost && hasGoods(world, p.goods);
  return (
    <>
      <div><b style={{ fontSize: 20 }}>{p.name}</b><div style={{ fontSize: 11, color: C.faint, fontWeight: 800 }}>AN EMPTY SPOT</div></div>
      <div style={{ fontSize: 14, color: C.dim }}>{p.what}</div>
      <button data-menu-build disabled={!ok} onClick={() => W.dispatch(p.action)} style={big(ok, { display: "inline-flex", gap: 6, alignItems: "center", alignSelf: "flex-start" })}>Build it · <Cost world={world} cost={p.cost} goods={p.goods} /></button>
      {!ok && W.canAct && <div style={{ fontSize: 12, color: C.dim }}>You have {fmt(world.coins || 0)} coins.</div>}
    </>
  );
}

// ── Trough ──
function TroughMenu({ world, W, myId }) {
  const inT = STORE_ITEMS.reduce((n, k) => n + (world.trough?.[k] || 0), 0), cap = troughCap(world);
  const feeders = Object.values(world.creatures || {}).filter(c => c.job === "feeder");
  return (
    <>
      <div><b style={{ fontSize: 20 }}>Feeding Trough</b><div style={{ fontSize: 13, color: C.dim }}>Creatures eat from it on their own.</div></div>
      <Bar label="Food in it" value={inT} max={cap} color="#ffb347" right={`${Math.floor(inT)}/${cap}`} />
      <button data-menu-fill disabled={!W.canAct} onClick={() => W.dispatch({ type: "fill_trough" })} style={big(W.canAct, { alignSelf: "flex-start" })}>Fill it from storage (E)</button>
      <Section title="Feeders (use Haul + Care)">
        <Crew world={world} W={W} myId={myId} list={feeders} job="feeder" />
        <div><AddBest world={world} W={W} myId={myId} job="feeder" /></div>
      </Section>
      <FeedNote world={world} />
    </>
  );
}

// ── Storage crate ──
function StorageMenu({ world, W, myId, openRanch }) {
  const have = ITEM_KEYS.filter(k => (world.food?.[k] || 0) >= 1);
  const haulers = Object.values(world.creatures || {}).filter(c => c.job === "hauler");
  return (
    <>
      <div><b style={{ fontSize: 20 }}>Storage</b><div style={{ fontSize: 13, color: C.dim }}>Everything the farm has. Over the limit (orange) waits for a Hauler to sell it; at 2× the rest is lost.</div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {have.map(k => {
          const v = Math.floor(world.food[k]), cap = capFor(world, k), over = overflowOf(world, k), lost = v >= holdFor(world, k) - 0.5;
          return <Bar key={k} label={<span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><ItemIcon kind={k} size={14} />{ITEMS[k].name}</span>} value={v} max={cap} color={lost ? C.bad : over ? "#ff9a5d" : ITEMS[k].color} right={`${v}/${cap}`} />;
        })}
        {!have.length && <span style={{ color: C.faint }}>Empty.</span>}
      </div>
      <Section title="Haulers">
        <Crew world={world} W={W} myId={myId} list={haulers} job="hauler" />
        <div><AddBest world={world} W={W} myId={myId} job="hauler" /></div>
      </Section>
      <button onClick={() => openRanch?.("market")} style={small(false, { alignSelf: "flex-start" })}>Market & Storage in the Ranch</button>
    </>
  );
}

// ── Hatchery ──
function HatcheryMenu({ hid, world, W, myId, nameOf, openEggPick, openRanch }) {
  const i = (world.hatcheries || []).findIndex(h => h.id === hid), h = world.hatcheries?.[i];
  if (!h) return null;
  const e = h.egg;
  const parents = e ? [world.creatures[e.a], world.creatures[e.b]].filter(Boolean) : [];
  return (
    <>
      <div><b style={{ fontSize: 20 }}>Hatchery {i + 1}</b>{h.level > 1 && <span style={{ color: "#ffd65a", fontWeight: 900 }}> level {h.level}</span>}</div>
      {e ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 900, color: RARITY_INFO[e.rarity]?.color }}>{RARITY_INFO[e.rarity]?.name} egg · {e.stage === "laying" ? "being laid" : "keeping warm"}</div>
          <Bar label={e.stage === "laying" ? "Laying" : "Hatching"} value={(e.progress || 0) * 100} color="#ffd65a" right={`${Math.floor((e.progress || 0) * 100)}%`} />
          {parents.length > 0 && <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, color: C.dim }}>Parents: {parents.map(p => <span key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, color: C.text }}><Portrait species={p.species} traits={p.traits} size={22} />{p.name}</span>)}</div>}
          <button data-menu-warm disabled={!W.canAct} onClick={() => W.dispatch({ type: "warm_egg", hid })} style={big(W.canAct, { alignSelf: "flex-start" })}>Keep it warm (E)</button>
          <div style={{ fontSize: 11, color: C.faint }}>Every warm-up speeds it along, and gives you a little farmer XP. When it hatches, both farmers get XP.</div>
          {e.by && <div style={{ fontSize: 13 }}>The baby will be <b>{e.by === String(myId) ? "yours" : `${nameOf?.(e.by) || "your partner"}'s`}</b>.</div>}
          {(e.by || String(myId)) === String(myId) && <GiveTo what="egg" hid={hid} world={world} W={W} myId={myId} nameOf={nameOf} style={small} label={(n) => `Make it ${n}'s baby`} />}
        </>
      ) : (
        <>
          <div style={{ fontSize: 14, color: C.dim }}>Empty. Put two creatures in to make an egg.</div>
          <button data-menu-egg onClick={() => openEggPick?.(hid)} style={big(W.canAct, { alignSelf: "flex-start" })}>Start an egg (E)</button>
        </>
      )}
      <button onClick={() => openRanch?.("hatchery")} style={small(false, { alignSelf: "flex-start" })}>Hatchery tab in the Ranch</button>
    </>
  );
}

// ── Crop plot ──
function PlotMenu({ i, world, W, seed }) {
  const crop = world.plots?.[i];
  const now = W.now();
  if (!crop) {
    return (
      <>
        <b style={{ fontSize: 20 }}>Empty plot</b>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {Object.keys(CROPS).map(k => (
            <button key={k} data-menu-plant={k} disabled={!W.canAct} onClick={() => W.dispatch({ type: "plant", i, kind: k })} style={small(seed === k, { display: "inline-flex", alignItems: "center", gap: 4 })}>Plant {CROPS[k].name.toLowerCase()}</button>
          ))}
        </div>
      </>
    );
  }
  const g = growth(crop, now), C2 = CROPS[crop.kind];
  return (
    <>
      <b style={{ fontSize: 20 }}>{C2.name}</b>
      <Bar label="Growing" value={g * 100} color={C2.color || "#8ee06a"} right={g >= 1 ? "ready!" : `${Math.ceil(((1 - g) * C2.grow) / 60000)} min`} />
      <div style={{ fontSize: 12, color: C.dim }}>{C2.type === "lure" ? "A lure crop: when it's ready it brings a visitor to the farm." : "Farmhands harvest and replant food crops by themselves."}</div>
      {C2.type === "food" && g >= 1 && <button disabled={!W.canAct} onClick={() => W.dispatch({ type: "harvest", i })} style={big(W.canAct, { alignSelf: "flex-start" })}>Harvest (E)</button>}
    </>
  );
}