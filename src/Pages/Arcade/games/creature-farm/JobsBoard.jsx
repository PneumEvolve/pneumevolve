// src/Pages/Arcade/games/creature-farm/JobsBoard.jsx
//
// The Jobs board (a Ranch tab): every job in one place, one row each, with
// who's doing it, how many spots it has, and buttons to fill it.
//   + Add best   the free creature (no job) with the highest skill for that job
//   ×            on a creature: back to no job
// Crafters get a row per workshop. Rows for jobs that need a building say so.
// UI pieces (Card, Portrait, ItemIcon) come in as props so this file doesn't
// import RanchPanel back.
import React, { useState } from "react";
import { C } from "../../ui";
import { JOBS, WORKSHOPS, SKILL_NAMES, canManage, stateOf, jobCap, jobCount, CAPPED_JOBS, plotsPerFarmhand, haulNeeds, feedNeeds, groomNeeds, jobSkill, ITEMS, workshopWait, waitText, PRODUCE_HAPPY, STOP_HAPPY } from "./ranch";
import { CROPS } from "./species";
import { TrainAllCard } from "./ShopParts";

// Field vs Farmhands: plots that need looking after (lure crops are left alone)
// and how many your Farmhands can handle (1 plot per Farm level, more for Mosslings).
export function fieldCover(world) {
  const plots = (world.plots || []).filter(p => !p || CROPS[p.kind]?.type === "food").length;
  const hands = Object.values(world.creatures || {}).filter(c => c.job === "farmhand");
  const can = hands.reduce((n, c) => n + plotsPerFarmhand(c), 0);
  const resting = hands.filter(c => stateOf(c) !== "working").length;
  const canNow = hands.filter(c => stateOf(c) === "working").reduce((n, c) => n + plotsPerFarmhand(c), 0);
  // short: not enough even when everyone works · waiting: plots with nobody tending them right now
  return { plots, can, hands: hands.length, resting, short: Math.max(0, plots - can), spare: Math.max(0, can - plots), waiting: Math.max(0, plots - canNow) };
}

const btn = (on, extra = {}) => ({
  padding: "6px 10px", borderRadius: 10, fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit",
  border: on ? "none" : "1px solid rgba(255,255,255,0.18)", background: on ? C.accent : "rgba(255,255,255,0.06)",
  color: on ? "#1a1300" : C.text, ...extra,
});
const ORDER = ["farmhand", "forager", "feeder", "groomer", "hauler", "crafter", "maker", "defender"];
const STATE_WORD = { resting: "resting", hungry: "hungry", sad: "too sad to work", meadow: "no pen spot", idle: "idle" };
const skillOf = (c, job) => Math.round(jobSkill(c, job) * 10) / 10;   // (a Feeder: the average of Haul and Care)

// who can be put to work: yours (or trusts you), grown, at home, not nesting
const workable = (c, myId) => canManage(c, myId) && c.grow == null && !c.nest && !c.away && c.housed;

export default function JobsBoard({ world, W, myId, ui }) {
  const { Card, Portrait, ItemIcon } = ui;
  const cs = Object.values(world.creatures || {});
  const free = cs.filter(c => !c.job && workable(c, myId));
  const shops = Object.keys(WORKSHOPS).filter(k => world.workshops?.[k]?.level);
  const set = (c, job, station) => W.dispatch({ type: "set_job", cid: c.id, job, ...(station ? { station } : {}) });
  const addBest = (job, station) => {
    const best = [...free].sort((a, b) => skillOf(b, job) - skillOf(a, job) || (a.name || "").localeCompare(b.name || ""))[0];
    if (best) set(best, job, station);
  };

  // one row per job (and per workshop for Crafters)
  const rows = [];
  for (const job of ORDER) {
    if (!JOBS[job]) continue;
    if (job === "crafter") {
      if (!shops.length) rows.push({ job, key: "crafter", blocked: "Build a workshop first (Workshops tab)", members: [] });
      for (const k of shops) rows.push({ job, key: `crafter:${k}`, station: k, label: WORKSHOPS[k].name, icon: WORKSHOPS[k].makes, members: cs.filter(c => c.job === "crafter" && c.station === k) });
      continue;
    }
    const need = CAPPED_JOBS[job];
    const blocked = need && !world.buildings?.[need.key] ? `Build the ${need.building} first (Buildings tab)` : null;
    rows.push({ job, key: job, blocked, members: cs.filter(c => c.job === job) });
  }

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.dim, flex: 1, minWidth: 220 }}>Every job in one place. <b style={{ color: C.text }}>+ Add best</b> gives the job to your free creature with the most skill for it; tap the <b style={{ color: C.text }}>×</b> on anyone to take them off a job.</span>
        {(() => {
          const f = fieldCover(world);
          if (!f.plots) return null;
          return (
            <span data-field-cover title={`Your ${f.hands} Farmhand${f.hands === 1 ? "" : "s"} can look after ${f.can} plot${f.can === 1 ? "" : "s"} (1 per Farm level). You have ${f.plots} to look after.`}
              style={{ fontSize: 12, fontWeight: 900, padding: "4px 10px", borderRadius: 999, background: f.short ? "rgba(255,180,90,0.16)" : "rgba(126,224,129,0.16)", color: f.short ? "#ffcf8a" : "#8ee69a" }}>
              Field: {Math.min(f.can, f.plots)}/{f.plots} plots covered
            </span>
          );
        })()}
        <span data-free-count style={{ fontSize: 12, fontWeight: 900, padding: "4px 10px", borderRadius: 999, background: free.length ? "rgba(126,224,129,0.16)" : "rgba(255,255,255,0.06)", color: free.length ? "#8ee69a" : C.dim }}>
          {free.length} free to work
        </span>
      </div>
      <TrainAllCard world={world} W={W} myId={myId} ui={{ Card }} />
      {rows.map(r => <JobRow key={r.key} r={r} world={world} W={W} myId={myId} free={free} set={set} addBest={addBest} Card={Card} Portrait={Portrait} ItemIcon={ItemIcon} />)}
      <FreeRow free={free} cs={cs} myId={myId} Card={Card} Portrait={Portrait} />
    </>
  );
}

// The little note under a job: one plain sentence a kid can act on (green = fine,
// orange = do something). The numbers behind it are in the tooltip (hover).
const note = (bad, text, title) => (
  <div data-job-note title={title} style={{ fontSize: 12, fontWeight: 700, padding: "6px 10px", borderRadius: 10, background: bad ? "rgba(255,180,90,0.1)" : "rgba(126,224,129,0.08)", color: bad ? "#ffcf8a" : "#8ee69a" }}>{text}</div>
);
const things = (ks) => ks.map(k => ITEMS[k].name.toLowerCase()).join(", ");
// Haulers: carry materials to the workshops, and extra stuff to the stall to sell.
export function HaulNote({ world }) {
  const h = haulNeeds(world);
  if (!h.workshops && !h.overflow && !h.haulers) return null;
  const title = `Haulers can carry about ${h.canCarry} things an hour. Workshops need about ${h.workshops} an hour. ${h.overflow} extra things waiting to be sold.`;
  if (h.losing.length) return note(true, `Storage is too full! Extra stuff is getting thrown away (${things(h.losing)}). ${h.stall ? "Add a Hauler so more gets sold at the stall." : "Build the Market Stall so your Haulers can sell the extra."}`, title);
  if (!h.haulers) return note(h.workshops > 0, h.workshops ? "Nobody is carrying things! Your workshops are waiting for materials. Add a Hauler." : "Haulers carry things around the farm: materials to workshops, extra stuff to the Market Stall.", title);
  if (h.canCarry < h.workshops) return note(true, "Your Haulers are too busy! The workshops need more carrying than they can do. Add another Hauler.", title);
  if (h.overflow) return note(false, `Your Haulers are keeping up. ${h.overflow} extra thing${h.overflow === 1 ? " is" : "s are"} piled up past the storage limit, waiting to be ${h.stall ? "sold at the stall" : "sold (build the Market Stall)"}.`, title);
  return note(false, "Your Haulers are keeping up! The workshops get what they need, and extra stuff gets sold at the stall.", title);
}
// Feeders: can they keep the trough full for everyone?
export function FeedNote({ world }) {
  const f = feedNeeds(world);
  if (!f.eaters) return null;
  const title = `Feeders move about ${f.canMove} meals an hour; your ${f.eaters} creatures eat about ${f.eat}. A Feeder uses the average of its Haul and Care.`;
  if (!f.feeders) return note(true, `Nobody is filling the trough! Your ${f.eaters} creatures will get hungry. Add a Feeder (or fill it yourself).`, title);
  if (f.canMove < f.eat) return note(true, `Your creatures eat faster than your Feeders can fill the trough. Add a Feeder, or one with more Haul and Care.`, title);
  return note(false, `Your Feeders are keeping the trough full for all ${f.eaters} creatures!`, title);
}
// Groomers: cheer up the saddest creatures, a few at a time.
export function GroomNote({ world }) {
  const g = groomNeeds(world);
  if (!g.creatures) return null;
  const title = `Average happiness ${g.avg}. ${g.unhappy} under ${PRODUCE_HAPPY} (they stop making goods), ${g.sad} under ${STOP_HAPPY} (they stop working). Your Groomers cheer up ${g.atOnce} at a time.`;
  if (!g.groomers) return g.unhappy
    ? note(true, `${g.unhappy} creature${g.unhappy === 1 ? " is" : "s are"} sad and not making goods. A Groomer would cheer them up.`, title)
    : note(false, "Everyone's happy! Add a Groomer if creatures start getting sad.", title);
  if (g.unhappy > g.atOnce) return note(true, `${g.unhappy} creatures are sad, but your Groomers can only cheer up ${g.atOnce} at a time. Add a Groomer, or one with more Care.`, title);
  if (g.unhappy) return note(false, `Your Groomers are cheering up the ${g.unhappy} sad creature${g.unhappy === 1 ? "" : "s"}.`, title);
  return note(false, `Everyone's happy! Your Groomers can cheer up ${g.atOnce} creature${g.atOnce === 1 ? "" : "s"} at a time if anyone gets sad.`, title);
}
// A workshop's Crafters: only says something when it's stuck.
function WorkshopNote({ world, k }) {
  const ww = workshopWait(world, k);
  if (!ww || ww.why === "crafter") return null;
  return note(true, `${waitText(ww, WORKSHOPS[k].name).replace(/^w/, "W")}.`);
}

function FieldNote({ world }) {
  const f = fieldCover(world);
  if (!f.plots) return null;
  const text = f.short
    ? `${f.short} of your ${f.plots} plots ${f.short === 1 ? "has" : "have"} no Farmhand. Your Farmhands can look after ${f.can} (1 plot per Farm level): add another, or swap in one with more Farm skill.`
    : `All ${f.plots} plots are looked after${f.spare ? `, with room for ${f.spare} more (buy land, or move a Farmhand to another job)` : ""}.`;
  return (
    <div data-field-note style={{ fontSize: 12, fontWeight: 700, padding: "6px 10px", borderRadius: 10, background: f.short ? "rgba(255,180,90,0.1)" : "rgba(126,224,129,0.08)", color: f.short ? "#ffcf8a" : "#8ee69a" }}>
      {text}
    </div>
  );
}

function JobRow({ r, world, W, myId, free, set, addBest, Card, Portrait, ItemIcon }) {
  const [open, setOpen] = useState(true);
  const J = JOBS[r.job];
  const cap = !r.blocked ? jobCap(world, r.job) : null, used = cap != null ? jobCount(world, r.job) : r.members.length;
  const full = cap != null && used >= cap;
  const bestFree = [...free].sort((a, b) => skillOf(b, r.job) - skillOf(a, r.job))[0];
  const members = [...r.members].sort((a, b) => skillOf(b, r.job) - skillOf(a, r.job));
  const canAdd = W.canAct && !r.blocked && !full && !!bestFree;
  return (
    <Card>
      <div data-jobrow={r.key} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => setOpen(v => !v)} aria-label={open ? "Fold" : "Open"} style={{ background: "none", border: "none", color: C.text, cursor: "pointer", padding: 0, lineHeight: 0 }}>
          <svg width="12" height="12" viewBox="0 0 12 12" style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        {r.icon && <ItemIcon kind={r.icon} size={18} />}
        <span style={{ fontWeight: 900, fontSize: 15 }}>{J.name}{r.label ? <span style={{ color: C.dim, fontWeight: 800 }}> · {r.label}</span> : null}</span>
        <span style={{ fontSize: 11, fontWeight: 900, padding: "2px 8px", borderRadius: 999,
          background: cap == null ? "rgba(255,255,255,0.08)" : full ? "rgba(255,120,120,0.16)" : "rgba(126,224,129,0.16)",
          color: cap == null ? C.dim : full ? "#ff9a9a" : "#8ee69a" }}>
          {cap == null ? `${r.members.length}` : full ? `${used}/${cap} full` : `${used}/${cap} · ${cap - used} free`}
        </span>
        <span style={{ fontSize: 11, color: C.faint }}>uses {r.job === "feeder" ? "Haul + Care" : SKILL_NAMES[J.skill]}</span>
        <span style={{ flex: 1 }} />
        {r.blocked
          ? <span style={{ fontSize: 12, color: C.faint }}>{r.blocked}</span>
          : <button data-addbest={r.key} disabled={!canAdd} onClick={() => addBest(r.job, r.station)}
              title={full ? `Full: upgrade the ${CAPPED_JOBS[r.job]?.building} for more spots` : !bestFree ? "Nobody's free: take someone off another job first" : `Adds ${bestFree.name} (${SKILL_NAMES[J.skill]} ${skillOf(bestFree, r.job)})`}
              style={btn(canAdd, { opacity: canAdd ? 1 : 0.45, display: "inline-flex", alignItems: "center", gap: 6 })}>
              + Add best{canAdd ? <span style={{ fontWeight: 700, opacity: 0.75 }}>({bestFree.name} · {skillOf(bestFree, r.job)})</span> : null}
            </button>}
      </div>
      {r.job === "farmhand" && <FieldNote world={world} />}
      {r.job === "hauler" && <HaulNote world={world} />}
      {r.job === "feeder" && <FeedNote world={world} />}
      {r.job === "groomer" && <GroomNote world={world} />}
      {r.job === "crafter" && r.station && <WorkshopNote world={world} k={r.station} />}
      {open && !r.blocked && (
        members.length
          ? <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {members.map(c => {
                const st = stateOf(c), off = st !== "working";
                const mine = canManage(c, myId);
                return (
                  <span key={c.id} data-member={c.id} title={off ? `${c.name} isn't working right now: ${STATE_WORD[st] || st}` : `${c.name}: ${SKILL_NAMES[J.skill]} ${skillOf(c, r.job)}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 4px 3px 3px", borderRadius: 999, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", opacity: off ? 0.6 : 1 }}>
                    <Portrait species={c.species} traits={c.traits} size={24} />
                    <span style={{ fontSize: 12, fontWeight: 800 }}>{c.name}</span>
                    <span style={{ fontSize: 11, fontWeight: 900, color: "#ffd65a" }}>{skillOf(c, r.job)}</span>
                    {off && <span style={{ fontSize: 10, color: "#ffcf8a" }}>{STATE_WORD[st] || st}</span>}
                    {mine && W.canAct
                      ? <button data-remove={c.id} onClick={() => set(c, null)} aria-label={`Take ${c.name} off this job`}
                          style={{ width: 20, height: 20, borderRadius: 10, border: "none", background: "rgba(255,255,255,0.1)", color: C.text, cursor: "pointer", lineHeight: 0, padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                          <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                        </button>
                      : <span style={{ width: 4 }} />}
                  </span>
                );
              })}
            </div>
          : <span style={{ fontSize: 12, color: C.faint }}>Nobody yet. {J.desc}</span>
      )}
    </Card>
  );
}

// Who's free (yours, no job) and who can't work right now (babies, nesting, away).
function FreeRow({ free, cs, myId, Card, Portrait }) {
  const busy = cs.filter(c => canManage(c, myId) && !c.job && !workable(c, myId));
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontWeight: 900, fontSize: 15 }}>No job</span>
        <span style={{ fontSize: 11, fontWeight: 900, padding: "2px 8px", borderRadius: 999, background: "rgba(255,255,255,0.08)", color: C.dim }}>{free.length} free</span>
      </div>
      {free.length
        ? <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {free.map(c => (
              <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 8px 3px 3px", borderRadius: 999, background: "rgba(255,255,255,0.06)" }}>
                <Portrait species={c.species} traits={c.traits} size={22} /><span style={{ fontSize: 12, fontWeight: 800 }}>{c.name}</span>
              </span>
            ))}
          </div>
        : <span style={{ fontSize: 12, color: C.faint }}>Everyone who can work has a job.</span>}
      {busy.length > 0 && <span style={{ fontSize: 11, color: C.faint }}>Can't work right now: {busy.length} (babies, nesting parents, or away on a run).</span>}
    </Card>
  );
}