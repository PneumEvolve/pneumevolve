// src/Pages/Arcade/games/creature-farm/league/LeagueTab.jsx
//
// The Ranch's Sparring League tab: save teams of 4, turn the league on, and
// the teams spar in the background every 20–30 minutes (league.js). Shows each
// team's rating and record, who's ready, and the latest results.
// Card / Portrait come in through `ui` so this file doesn't import RanchPanel.

import React, { useMemo, useState } from "react";
import { C } from "../../../ui";
import TeamPicker from "../minis/TeamPicker";
import { favPick, favsOf } from "../favorites";
import { bestFighters, roleOf } from "../expeditions/expeditionSim";
import { SMOVES, loadoutOf } from "../story/storySim";
import Loadout from "../story/Loadout";
import {
  leagueOf, whyNot, pickMatch, expected, matchXp, resultText, xpText,
  TEAM_SIZE, MAX_TEAMS, ENERGY_COST, READY_ENERGY, GAP_MIN, GAP_MAX, SESSION_SECS, FOCUS_GAP_MIN, FOCUS_GAP_MAX,
} from "./league";

function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}
const movesText = (c) => { const L = loadoutOf(c); return (L.picks.map(k => SMOVES[k].name).join(" + ") || "just Attack") + (L.sup ? ` + super ${SMOVES[L.sup].name}` : ""); };
const mins = (ms) => Math.max(0, Math.ceil(ms / 60000));

export default function LeagueTab({ world, W, myId, now, nameOf = (id) => `Player ${id}`, ui }) {
  const { Card, Portrait } = ui;
  const L = leagueOf(world);
  const me = myId != null ? String(myId) : null;
  const [edit, setEdit] = useState(null);              // null · "new" · a team id
  const [picks, setPicks] = useState([]);
  const [name, setName] = useState("");
  const next = pickMatch(world);
  const mine = L.teams.filter(t => t.by === me);
  const teamById = (id) => L.teams.find(t => t.id === id);

  const open = (t) => { setEdit(t ? t.id : "new"); setPicks(t ? t.cids.slice() : []); setName(t ? t.name : ""); };
  const save = () => {
    W.dispatch({ type: "league_save", id: edit === "new" ? undefined : edit, name, cids: picks });
    setEdit(null);
  };

  // creatures you can put on a team: your grown-ups that aren't on another team
  const onOther = useMemo(() => new Set(L.teams.filter(t => t.id !== edit).flatMap(t => t.cids)), [L.teams, edit]);
  const list = useMemo(() => Object.values(world.creatures || {})
    .filter(c => c.owner === me && c.grow == null && !onOther.has(c.id))
    .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1)), [world.creatures, me, onOther]);

  const even = matchXp(0.5);
  return (
    <>
      <Card title="Sparring League" data="league">
        <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>
          Save teams of {TEAM_SIZE}. While the league is on, two ready teams spar every {GAP_MIN} to {GAP_MAX} minutes, all by themselves (the same battles as The Story, both sides on auto).
          Each team has a rating that starts at 1000. Fight practice depends on the ratings: an even match gives the winners {xpText(even.win)} and the losers {xpText(even.lose)} (a session is {SESSION_SECS / 60} minutes of practice).
          Beating a weaker team gives a little; beating a stronger one gives almost double. Each match uses {ENERGY_COST} energy, and a creature needs {READY_ENERGY} to play, so teams rest in between.
          Creatures keep doing their jobs too, so they're often too tired to play. Press <b style={{ color: C.text }}>Focus on sparring</b> on a team to take its creatures off their jobs: they rest up to full, play a run of matches (4 from full), then rest again. Focused teams are picked first, and while one is ready, matches come every {FOCUS_GAP_MIN} to {FOCUS_GAP_MAX} minutes.
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button data-league-on disabled={!W.canAct} onClick={() => W.dispatch({ type: "league_on", on: !L.on })} style={btn(L.on)}>{L.on ? "League is on" : "League is off"}</button>
          <button data-league-now disabled={!W.canAct || !next} onClick={() => W.dispatch({ type: "league_now", r: Math.random() })} style={btn(false)}>Play a match now</button>
          <span style={{ fontSize: 12, color: C.dim }}>
            {L.teams.length < 2 ? "Make at least 2 teams to start sparring."
              : !next ? "Not enough teams are ready (see below)."
              : `Next up: ${next[0].name} vs ${next[1].name} (${Math.round(expected(next[0].rating, next[1].rating) * 100)}% for ${next[0].name})${L.on && L.nextAt ? ` in about ${mins(L.nextAt - now)} min` : ""}.`}
          </span>
        </div>
      </Card>

      <Card title={`Teams · ${L.teams.length}/${MAX_TEAMS}`}>
        {!L.teams.length && <div style={{ fontSize: 13, color: C.dim }}>No teams yet.</div>}
        {[...L.teams].sort((a, b) => b.rating - a.rating).map((t, rank) => {
          const why = whyNot(world, t), own = t.by === me;
          return (
            <div key={t.id} data-team={t.id} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: `1px solid ${edit === t.id ? C.accent : "rgba(255,255,255,0.06)"}` }}>
              <div style={{ width: 26, textAlign: "center", fontWeight: 900, color: rank === 0 ? "#ffd65a" : C.dim }}>#{rank + 1}</div>
              <div style={{ minWidth: 130 }}>
                <div style={{ fontWeight: 900 }}>{t.name}</div>
                <div style={{ fontSize: 11, color: C.dim }}>{own ? "yours" : nameOf(t.by)} · {t.w || 0} won, {t.l || 0} lost{t.focus ? <span style={{ color: "#c9a7ff", fontWeight: 800 }}> · sparring only</span> : ""}</div>
              </div>
              <div style={{ fontWeight: 900, fontSize: 18, color: "#ffd65a", minWidth: 50 }} title="Rating">{t.rating}</div>
              <div style={{ display: "flex", gap: 4 }}>
                {t.cids.map(id => {
                  const c = world.creatures?.[id];
                  return (
                    <div key={id} title={c ? `${c.name} · Fight ${c.skills?.fight || 1} · energy ${Math.round(c.energy ?? 100)}` : "not on the farm"} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 46, opacity: c ? 1 : 0.35 }}>
                      {c ? <Portrait species={c.species} traits={c.traits || {}} size={34} /> : <div style={{ width: 34, height: 34 }} />}
                      <div style={{ width: 36, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.1)", marginTop: 2 }}>
                        <div style={{ width: `${Math.min(100, c?.energy ?? 0)}%`, height: "100%", borderRadius: 2, background: (c?.energy ?? 0) >= READY_ENERGY ? "#8ee69a" : "#ffb35c" }} />
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 800, maxWidth: 46, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c?.name || "?"}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, color: why ? "#ffcf8a" : C.good, flex: 1, minWidth: 110 }}>{why ? `Waiting: ${why}` : "Ready"}</div>
              {own && <div style={{ display: "flex", gap: 6 }}>
                <button data-team-focus={t.id} disabled={!W.canAct} onClick={() => W.dispatch({ type: "league_focus", id: t.id, on: !t.focus })}
                  title="Sparring only: these 4 leave their jobs and just rest and spar. They rest up to full, play a run of matches (4 from full), then rest again. Focused teams get picked first, and matches come faster while one is ready."
                  style={btn(!!t.focus, { padding: "5px 10px", fontSize: 12 })}>{t.focus ? "Sparring only" : "Focus on sparring"}</button>
                <button data-team-edit={t.id} disabled={!W.canAct} onClick={() => (edit === t.id ? setEdit(null) : open(t))} style={btn(edit === t.id, { padding: "5px 10px", fontSize: 12 })}>Change</button>
                <button data-team-del={t.id} disabled={!W.canAct} onClick={() => { W.dispatch({ type: "league_del", id: t.id }); if (edit === t.id) setEdit(null); }} style={btn(false, { padding: "5px 10px", fontSize: 12 })}>Break up</button>
              </div>}
            </div>
          );
        })}
        {edit == null && mine.length < MAX_TEAMS && L.teams.length < MAX_TEAMS && (
          <div><button data-team-new disabled={!W.canAct} onClick={() => open(null)} style={btn(true)}>Make a team</button></div>
        )}
        {edit != null && (
          <div data-team-editor style={{ display: "flex", flexDirection: "column", gap: 8, padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <b style={{ fontSize: 13 }}>{edit === "new" ? "New team" : `Changing ${teamById(edit)?.name || "team"}`}</b>
              <input data-team-name value={name} maxLength={24} placeholder={edit === "new" ? `Team ${L.nextId || 1}` : "Team name"} onChange={e => setName(e.target.value)}
                style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.25)", color: C.text, fontFamily: "inherit", fontSize: 13, width: 180 }} />
            </div>
            {!list.length ? <div style={{ fontSize: 13, color: C.dim }}>All your grown-ups are already on teams.</div> : (
              <TeamPicker n={TEAM_SIZE} picks={picks} list={list} onSet={setPicks} world={world} W={W} myId={myId}
                best={() => favPick(list, TEAM_SIZE, favsOf(world, myId), (l, k) => bestFighters(l, k).map(c => c.id))}
                sub={(c) => `${roleOf(c)} · Fight ${c.skills?.fight || 1} · ${movesText(c)}`} />
            )}
            <Loadout ids={picks} world={world} W={W} myId={myId} />
            <div style={{ fontSize: 11, color: C.dim }}>A creature can only be on one team. Teams start at 1000 (changing who's on a team keeps its rating).</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button data-team-save disabled={!W.canAct || picks.length !== TEAM_SIZE} onClick={save} style={btn(true)}>{edit === "new" ? "Save team" : "Save changes"}</button>
              <button onClick={() => setEdit(null)} style={btn(false)}>Cancel</button>
            </div>
          </div>
        )}
      </Card>

      <Card title="Latest matches">
        {!(L.log || []).length && <div style={{ fontSize: 13, color: C.dim }}>No matches yet.</div>}
        {(L.log || []).map((e, i) => (
          <div key={`${e.t}-${i}`} data-match style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 12, flexWrap: "wrap" }}>
            <span style={{ color: C.dim, minWidth: 64 }}>{mins(now - e.t) < 1 ? "just now" : mins(now - e.t) < 120 ? `${mins(now - e.t)} min ago` : `${Math.round((now - e.t) / 3600000)} h ago`}</span>
            <span style={{ fontWeight: 900, color: e.upset ? "#ffd65a" : C.text }}>{resultText(e)}</span>
            <span style={{ color: C.dim }}>{e.rounds} rounds · rating ±{e.delta} · winners {xpText(e.xpWin)}, losers {xpText(e.xpLose)} of Fight practice</span>
          </div>
        ))}
      </Card>
    </>
  );
}