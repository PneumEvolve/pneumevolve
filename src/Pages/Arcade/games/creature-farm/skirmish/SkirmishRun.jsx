// src/Pages/Arcade/games/creature-farm/skirmish/SkirmishRun.jsx
//
// Skirmishes: lobby (pick a way to play and a team) → battle (the Story's
// battle screen, with creatures on both sides) → result. Rules in
// skirmishRoom.js, battles in story/storySim.js. Everything drawn in code.
import React, { useRef } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic, Section, P_COLORS } from "../minis/MiniShell";
import { useMini } from "../minis/useMini";
import TeamPicker from "../minis/TeamPicker";
import { canManage } from "../ranch";
import { favPick, favsOf } from "../favorites";
import { bestFighters, roleOf } from "../expeditions/expeditionSim";
import { movesFor } from "../wilds/wildsSim";
import { SMOVES, duelBoost } from "../story/storySim";
import { Battle } from "../story/StoryRun";
import { leagueOf, SESSION_SECS } from "../league/league";
import { makeRoom, roomAct, roomTick, pickLimit, canOrder, cantStart, vsTeam, viewFor, sideOf, TEAM_SIZE } from "./skirmishRoom";

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const movesText = (c) => movesFor(c).slice(0, 2).filter(x => x.open && SMOVES[x.k]).map(x => SMOVES[x.k].name).join(" + ") || "just Attack";

export default function SkirmishRun({ net, host = true, world, W, myId, partnerId, partnerHere = false, nameOf = (x) => x, onExit }) {
  const worldRef = useRef(world); worldRef.current = world;
  const partnerRef = useRef(partnerHere); partnerRef.current = partnerHere;
  const ctxOf = () => ({ world: worldRef.current, users: [String(myId), String(partnerId)], partnerHere: partnerRef.current, save: (a) => W.dispatch(a) });
  const m = useMini({
    net, host, prefix: "sk", partnerHere,
    make: () => makeRoom(),
    onAct: (st, slot, i) => roomAct(st, slot, i, ctxOf()),
    onTick: (st, dt) => roomTick(st, dt, ctxOf()),
  });
  const { st: room, mySlot, act } = m;
  const pName = cap(nameOf(partnerId));
  if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.skirmish = { room, act };

  if (!room) return <Shell title="Skirmish" onLeave={onExit} bg="#171320"><div style={{ padding: 30, color: C.dim }}>Joining {pName} in the Skirmish…</div></Shell>;
  const vs = room.mode === "challenge" ? vsTeam(world, room.vs) : null;
  const heading = room.mode === "versus" ? `You vs ${pName}` : `Challenge: ${vs?.team.name || "a league team"}`;
  const view = viewFor(room, mySlot);
  const real = (u) => room.battle && [...room.battle.A, ...room.battle.B].find(x => x.id === u.id);
  const boost = room.battle?.boost;
  const boostSide = boost ? Object.keys(boost)[0] : null;
  const tip = boost ? `${boostSide === sideOf(room, mySlot) ? "Your team" : "Their team"} gets +${Math.round((boost[boostSide] - 1) * 100)}% health and attack (help for the weaker team).` : null;
  return (
    <Shell title={room.phase === "lobby" ? "Skirmish" : `Skirmish · ${heading}`} onLeave={onExit} bg="#171320">
      {room.phase === "lobby" && <Lobby room={room} world={world} W={W} myId={myId} mySlot={mySlot} host={host} act={act} pName={pName} partnerHere={partnerHere} />}
      {(room.phase === "battle" || room.phase === "after") && (
        <Battle room={view} world={world} mySlot={mySlot} host={host} act={act} partnerHere={partnerHere} pName={pName}
          opts={{
            heading, tip, foeWord: "team",
            canOrder: (u) => canOrder(room, mySlot, real(u), partnerHere || !host),
            after: <After room={room} mySlot={mySlot} act={act} host={host} pName={pName} vsName={vs?.team.name} />,
          }} />
      )}
    </Shell>
  );
}

function Lobby({ room, world, W, myId, mySlot, host, act, pName, partnerHere }) {
  const me = room.players[mySlot] || { picks: [] }, other = room.players[1 - mySlot];
  const limit = pickLimit(room);
  const vs = vsTeam(world, room.vs);
  const theirs = vs?.team.cids || [];
  const list = Object.values(world.creatures || {})
    .filter(c => canManage(c, myId) && !c.away && !c.nest && c.grow == null && !theirs.includes(c.id))
    .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const allPicks = room.players.flatMap(p => (p ? p.picks : []));
  const why = cantStart(room, world, partnerHere);
  const teams = leagueOf(world).teams;
  // the boost that would apply right now
  const mineTeam = room.mode === "versus" ? (room.players[0]?.picks || []) : allPicks;
  const otherTeam = room.mode === "versus" ? (room.players[1]?.picks || []) : theirs;
  const cs = (ids) => ids.map(id => world.creatures?.[id]).filter(Boolean);
  const preview = room.help && mineTeam.length && otherTeam.length ? duelBoost(cs(mineTeam), cs(otherTeam)) : null;
  const previewText = preview ? (() => {
    const side = Object.keys(preview)[0], k = Math.round((preview[side] - 1) * 100);
    const who = room.mode === "versus" ? ((side === "A") === (mySlot === 0) ? "Your team" : `${pName}'s team`) : (side === "A" ? "Your team" : `${vs?.team.name}`);
    return `${who} would get +${k}% health and attack.`;
  })() : room.help ? "The teams look even: no help needed." : "";
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
      <Section title="How to play">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button data-mode="challenge" disabled={!host} onClick={() => act({ k: "mode", mode: "challenge" })} style={btn(room.mode === "challenge", { textAlign: "left", width: 260, padding: 10 })}>
            <div style={{ fontWeight: 900 }}>Challenge a league team</div>
            <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.85 }}>Your team {room.players[1] ? `(2 each, with ${pName})` : "(4)"} against a saved Sparring team, which plays on auto.</div>
          </button>
          <button data-mode="versus" disabled={!host} onClick={() => act({ k: "mode", mode: "versus" })} style={btn(room.mode === "versus", { textAlign: "left", width: 260, padding: 10 })}>
            <div style={{ fontWeight: 900 }}>Versus {room.players[1] ? pName : "your partner"}</div>
            <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.85 }}>4 creatures each. You can't see each other's plans until they happen.</div>
          </button>
        </div>
        <div style={{ fontSize: 12, color: C.dim }}>
          Same battles as The Story: every creature has a plan over its head, tap one to change it, press <b style={{ color: C.text }}>Go</b> (or turn on Auto). Turns take it in order: your first creature, their first, your second… Shell Up, Ice Shell and Thorn Coat make the other team aim at that creature.
          Winners get {SESSION_SECS / 60} minutes of Fight practice (1.5× if the team that got help wins), losers half. Plus Medals and wild crystals, like every run.
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 800 }}>
          <input type="checkbox" data-help checked={room.help} disabled={!host} onChange={e => act({ k: "help", on: e.target.checked })} />
          Help the weaker team <span style={{ fontWeight: 600, color: C.dim, fontSize: 12 }}>(the team with the lower average Fight level gets extra health and attack, so the stronger team wins most fights but not every one) {previewText}</span>
        </label>
      </Section>

      {room.mode === "challenge" && (
        <Section title="Who do you want to fight?">
          {!teams.length && <div style={{ fontSize: 13, color: C.dim }}>There are no Sparring League teams yet. Make some in the Ranch's Sparring tab.</div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[...teams].sort((a, b) => b.rating - a.rating).map(t => {
              const ok = !!vsTeam(world, t.id);
              return (
                <button key={t.id} data-vs={t.id} disabled={!host || !ok} onClick={() => act({ k: "vs", id: t.id })} style={btn(room.vs === t.id, { padding: 8, textAlign: "left", opacity: ok ? 1 : 0.45 })}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b>{t.name}</b><span style={{ color: room.vs === t.id ? "#1a1300" : "#ffd65a", fontWeight: 900 }}>{t.rating}</span></div>
                  <div style={{ display: "flex", gap: 2, marginTop: 4 }}>{t.cids.map(id => world.creatures?.[id]).filter(Boolean).map(c => <Pic key={c.id} c={c} size={26} />)}</div>
                  {!ok && <div style={{ fontSize: 10 }}>someone isn't on the farm</div>}
                </button>
              );
            })}
          </div>
        </Section>
      )}

      <Section title={room.mode === "versus" ? "Your team (4)" : room.players[1] ? `Your team (2 each, with ${pName})` : "Your team (4)"}>
        {!list.length && <div style={{ fontSize: 13, color: C.dim }}>None of your grown-ups are free right now.</div>}
        {list.length > 0 && (
          <TeamPicker n={limit} picks={me.picks} list={list} taken={allPicks.filter(id => !me.picks.includes(id))}
            onSet={(ids) => act({ k: "setpicks", ids })} world={world} W={W} myId={myId}
            best={() => favPick(list.filter(c => !allPicks.includes(c.id) || me.picks.includes(c.id)), limit, favsOf(world, myId), (l, k) => bestFighters(l, k).map(c => c.id))}
            sub={(c) => `${roleOf(c)} · Fight ${c.skills?.fight || 1} · ${movesText(c)}`} />
        )}
        {room.players[1] && (
          <div style={{ fontSize: 12, color: other?.picks.length ? C.good : C.dim, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {pName} {other?.picks.length ? (room.mode === "versus" ? "is fighting with:" : "is bringing:") : "is picking…"}
            {(other?.picks || []).map(id => world.creatures[id]).filter(Boolean).map(c => <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800, color: P_COLORS[1 - mySlot] }}><Pic c={c} size={26} />{c.name}</span>)}
          </div>
        )}
      </Section>

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        {host
          ? <button data-sk-go disabled={!!why} onClick={() => act({ k: "start" })} style={bigBtn(!why)}>Fight!</button>
          : <span style={{ fontSize: 12, color: C.dim }}>{pName} starts the fight.</span>}
        <span style={{ fontSize: 12, color: room.note ? "#ffcf8a" : C.dim, fontWeight: room.note ? 800 : 600 }}>
          {room.note === "left" ? `${pName} left, so the fight was called off.` : room.note || why}
        </span>
      </div>
    </div>
  );
}

function After({ room, mySlot, act, host, pName, vsName }) {
  const o = room.outcome || {};
  const mineWon = (sideOf(room, mySlot) === "A") === !!o.aWins;
  const head = room.mode === "versus"
    ? (mineWon ? "You won!" : `${pName} won this one.`)
    : (mineWon ? `You beat ${vsName || "them"}!` : `${vsName || "They"} won this time.`);
  return (
    <div data-after style={{ width: "100%", maxWidth: 900, padding: 14, borderRadius: 16, background: mineWon ? "rgba(126,224,129,0.1)" : "rgba(255,120,120,0.1)", border: `1px solid ${mineWon ? "rgba(126,224,129,0.4)" : "rgba(255,120,120,0.4)"}`, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 20, fontWeight: 900 }}>{head}{o.upset ? " What an upset!" : ""}</div>
      <div style={{ fontSize: 13, color: C.dim }}>
        {o.rounds} rounds. Winners get {o.upset ? "1.5 sessions" : "a session"} of Fight practice, losers half a session. Plus Medals and wild crystals.
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {host
          ? <>
              <button data-rematch onClick={() => act({ k: "rematch" })} style={bigBtn(true)}>Rematch</button>
              <button data-sk-lobby onClick={() => act({ k: "lobby" })} style={btn(false)}>Change teams</button>
            </>
          : <span style={{ fontSize: 12, color: C.dim }}>{pName} picks what's next.</span>}
      </div>
    </div>
  );
}