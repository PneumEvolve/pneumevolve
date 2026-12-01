// src/Pages/Arcade/games/creature-farm/yard/YardTab.jsx
//
// The Ranch's Sparring Yard tab: the Yard team, the next rival and the ladder,
// pause/ring the bell, and the record. (The quick version is the Yard's menu on
// the farm, FarmMenus.jsx.) Card / Portrait come in through `ui`.
import React from "react";
import { C } from "../../../ui";
import TeamPicker from "../minis/TeamPicker";
import { favPick, favsOf } from "../favorites";
import { roleOf, bestFighters } from "../expeditions/expeditionSim";
import { SMOVES, loadoutOf } from "../story/storySim";
import Loadout from "../story/Loadout";
import {
  yardOf, yardNow, yardBuilt, rivalFor, rivalName, purseOf, medalsOf, goEasyOf, whyNot, okForTeam, minsText, clock,
  RIVALS, YARD_TEAM, ENERGY_COST, READY_ENERGY, VISIT_GAP_MIN, VISIT_GAP_MAX, SESSION_SECS,
} from "./yard";

const btn = (active = false, extra = {}) => ({
  padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
  background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
  border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
});
const movesText = (c) => { const L = loadoutOf(c); return (L.picks.map(k => SMOVES[k].name).join(" + ") || "just Attack") + (L.sup ? ` + super ${SMOVES[L.sup].name}` : ""); };

export default function YardTab({ world, W, myId, now, nameOf = (id) => `Player ${id}`, ui }) {
  const { Card, Portrait } = ui;
  if (!yardBuilt(world)) {
    return (
      <Card title="Sparring Yard" data="yard">
        <div style={{ fontSize: 13, color: C.dim }}>
          Build the Sparring Yard (the empty spot above the hatcheries, or the Buildings tab). Rival trainers will drop by every {VISIT_GAP_MIN} to {VISIT_GAP_MAX} minutes
          to fight your Yard team right there on the farm. Watch, or step into the ring and fight them yourself. You can fight each other there too.
        </div>
      </Card>
    );
  }
  const Y = yardOf(world), st = yardNow(world, now), rv = rivalFor(world), why = whyNot(world);
  const list = Object.values(world.creatures || {}).filter(okForTeam).sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const team = Y.team || [];
  const fighting = st.phase === "fight";
  const easy = goEasyOf(world);
  const players = Object.keys(world.starters || {});
  const statusText = st.phase === "coming" ? `${rivalName(st.rv)} is here: the fight starts in ${clock(st.in)}. Go watch!`
    : st.phase === "fight" ? `Fighting ${st.rv.name} right now. Go watch at the Yard!`
    : st.phase === "manual" ? `${nameOf(st.by)} is fighting ${st.rv.name}.`
    : st.phase === "result" ? (st.last.won ? `Beat ${st.rv.name}! +${st.last.coins} coins` : `${st.rv.name} won that one.`)
    : Y.paused ? "Visits are paused." : why ? `Not ready: ${why}.` : `${rivalName(rv)} comes by in ${minsText(st.in ?? 0)}.`;
  return (
    <>
      <Card title="Sparring Yard" data="yard">
        <div style={{ fontSize: 13, color: C.dim }}>
          A rival drops by every {VISIT_GAP_MIN} to {VISIT_GAP_MAX} minutes to fight your Yard team in the ring above the hatcheries (the same battles as The Story).
          It plays on its own while you watch, or walk up to the ring and fight them yourself. Your team keeps its jobs; each fight costs {ENERGY_COST} energy and needs {READY_ENERGY}.
          Win: coins and {SESSION_SECS / 60} minutes of Fight practice (half for a loss).
        </div>
        <div style={{ fontSize: 14, fontWeight: 900, color: why && !st.phase.match(/coming|fight|manual|result/) ? "#ffcf8a" : C.good }}>{statusText}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button data-yard-bell disabled={!W.canAct || !!why || ["coming", "fight", "manual"].includes(st.phase)} onClick={() => W.dispatch({ type: "yard_call" })} style={btn(W.canAct && !why && !["coming", "fight", "manual"].includes(st.phase))}>Ring the bell (call them now)</button>
          <button data-yard-pause disabled={!W.canAct} onClick={() => W.dispatch({ type: "yard_pause", on: !Y.paused })} style={btn(false)}>{Y.paused ? "Let rivals visit again" : "Pause visits"}</button>
        </div>
      </Card>

      <Card title="Who fights">
        <TeamPicker n={YARD_TEAM} picks={team} list={list} busy={!W.canAct || fighting} label="Yard team"
          onSet={(ids) => W.dispatch({ type: "yard_team", cids: ids })} world={world} W={W} myId={myId}
          best={() => favPick(list, YARD_TEAM, favsOf(world, myId), (l, k) => bestFighters(l, k).map(c => c.id))}
          sub={(c) => `${roleOf(c)} · Fight ${c.skills?.fight || 1} · ${Math.floor(c.energy ?? 100)}% energy · ${movesText(c)}`} />
        <Loadout ids={team} world={world} W={W} myId={myId} />
      </Card>

      <Card title="The rivals">
        <div style={{ fontSize: 12, color: C.dim }}>
          Beat a rival for the first time: Medals, and the next one starts visiting. After all ten, they come back as Champions (tougher every round, Medals every win).
          {easy > 1 ? ` You've lost twice in a row, so ${rv.name} will go easy on you (+${Math.round((easy - 1) * 100)}% health and attack) until you win.` : ""}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {RIVALS.map((r, i) => {
            const beat = i < (Y.rank || 0), cur = i === (Y.rank || 0);
            return (
              <div key={r.key} data-rival-row={r.key} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", borderRadius: 10, opacity: beat || cur || rv.champ ? 1 : 0.45,
                background: cur ? "rgba(255,214,90,0.12)" : "rgba(255,255,255,0.03)", border: cur ? "1px solid rgba(255,214,90,0.5)" : "1px solid transparent" }}>
                <span style={{ width: 18, fontWeight: 900, color: beat ? "#ffd65a" : C.dim }}>{i + 1}</span>
                <span style={{ display: "flex" }}>{r.team.map((sp, j) => <Portrait key={j} species={sp} traits={{ hue: r.hues?.[j] || 0 }} size={22} />)}</span>
                <b style={{ fontSize: 13, flex: 1 }}>{rivalName(r)}</b>
                <span style={{ fontSize: 12, color: "#ffd65a", fontWeight: 800 }}>Fight {r.lvl}</span>
                <span style={{ fontSize: 11, color: C.dim, minWidth: 110, textAlign: "right" }}>{beat ? "beaten" : cur ? `next · ${purseOf({ ...r, idx: i })} coins, ${medalsOf({ ...r, idx: i })} Medals` : "later"}</span>
              </div>
            );
          })}
          {rv.rematch && <div data-rematch style={{ fontSize: 13, fontWeight: 900, color: "#7ec8ff" }}>You lost 3 in a row, so {rivalName(rv)} (Fight {rv.lvl}) is coming instead. Win it and the real rival comes back. ({purseOf(rv)} coins)</div>}
          {rv.champ && <div style={{ fontSize: 13, fontWeight: 900, color: "#ffd65a" }}>Champion round {rv.round}: {rivalName(rv)} (tougher every round) · {purseOf(rv)} coins</div>}
        </div>
      </Card>

      <Card title="Record">
        <div style={{ fontSize: 13 }}>Against rivals: <b>{Y.wins || 0}</b> won, <b>{Y.losses || 0}</b> lost.</div>
        {players.length > 1 && <div style={{ fontSize: 13 }}>Farmer vs farmer: {players.map(p => `${nameOf(p)} ${Y.pvp?.[p] || 0}`).join(" · ")}</div>}
      </Card>
    </>
  );
}