// src/Pages/Arcade/games/creature-farm/skirmish/SkirmishRun.jsx
//
// Fights at the Sparring Yard that you play yourselves: lobby (pick a team) →
// battle (the Story's battle screen, creatures on both sides) → result.
//   versus  farmer vs farmer          rival  the rival who's visiting the Yard
// Rules in skirmishRoom.js, battles in story/storySim.js. Everything drawn in code.
import { battleLine } from "../BattleCard";
import ReadyBadge from "../ReadyBadge";
import React, { useRef } from "react";
import { C } from "../../../ui";
import { Shell, btn, bigBtn, Pic, Section, P_COLORS } from "../minis/MiniShell";
import { useMini } from "../minis/useMini";
import TeamPicker from "../minis/TeamPicker";
import { canManage } from "../ranch";
import { favPick, favsOf } from "../favorites";
import { bestFighters } from "../expeditions/expeditionSim";
import { duelBoost } from "../story/storySim";
import Loadout from "../story/Loadout";
import { Battle, afterBox } from "../story/StoryRun";
import { yardOf, rivalName, purseOf, goEasyOf, SESSION_SECS } from "../yard/yard";
import { makeRoom, roomAct, roomTick, pickLimit, canOrder, cantStart, rivalHere, viewFor, sideOf, TEAM_SIZE } from "./skirmishRoom";

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const free = (c, myId) => canManage(c, myId) && !c.away && !c.nest && c.grow == null;

export default function SkirmishRun({ net, host = true, mode = "versus", world, W, myId, partnerId, partnerHere = false, nameOf = (x) => x, onExit, onAgain }) {
  const worldRef = useRef(world); worldRef.current = world;
  const partnerRef = useRef(partnerHere); partnerRef.current = partnerHere;
  const ctxOf = () => ({ world: worldRef.current, users: [String(myId), String(partnerId)], partnerHere: partnerRef.current, save: (a) => W.dispatch(a) });
  const m = useMini({
    net, host, prefix: "sk", partnerHere,
    make: () => makeRoom(mode, (yardOf(worldRef.current).team || []).filter(id => worldRef.current.creatures?.[id] && free(worldRef.current.creatures[id], myId))),   // your Yard team, to start with
    onAct: (st, slot, i) => roomAct(st, slot, i, ctxOf()),
    onTick: (st, dt) => roomTick(st, dt, ctxOf()),
  });
  const { st: room, mySlot, act } = m;
  const pName = cap(nameOf(partnerId));
  if (typeof window !== "undefined" && window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.skirmish = { room, act };
  // leaving a rival fight before it's over: the rival goes home and comes back in a couple of minutes
  const leave = () => { if (host && room?.mode === "rival" && room.phase !== "after" && yardOf(worldRef.current).manual) W.dispatch({ type: "yard_leave" }); onExit?.(); };

  if (!room) return <Shell title="Sparring Yard" onLeave={leave} bg="#171320"><div style={{ padding: 30, color: C.dim }}>Joining {pName} at the Sparring Yard…</div></Shell>;
  const rv = room.mode === "rival" ? rivalHere(world) : null;
  const heading = room.mode === "versus" ? `You vs ${pName}` : `vs ${rv ? rivalName(rv) : "the rival"}`;
  const view = viewFor(room, mySlot);
  const real = (u) => room.battle && [...room.battle.A, ...room.battle.B].find(x => x.id === u.id);
  const boost = room.battle?.boost;
  const boostSide = boost ? Object.keys(boost)[0] : null;
  const tip = boost ? `${boostSide === sideOf(room, mySlot) ? "Your team" : "Their team"} gets +${Math.round((boost[boostSide] - 1) * 100)}% health and attack${room.mode === "versus" ? " (help for the weaker team)" : boostSide === "A" ? " (the rival is going easy on you)" : " (a Champion is tougher)"}.` : null;
  return (
    <Shell title={`Sparring Yard · ${heading}`} onLeave={leave} bg="#171320">
      {room.phase === "lobby" && <Lobby room={room} rv={rv} world={world} W={W} myId={myId} partnerId={partnerId} mySlot={mySlot} host={host} act={act} pName={pName} partnerHere={partnerHere} />}
      {(room.phase === "battle" || room.phase === "after") && (
        <Battle room={view} world={world} mySlot={mySlot} host={host} act={act} partnerHere={partnerHere} pName={pName}
          opts={{
            heading, tip, foeWord: "team",
            canOrder: (u) => canOrder(room, mySlot, real(u), partnerHere || !host),
            after: <After room={room} rv={rv} mySlot={mySlot} act={act} host={host} pName={pName} onExit={onExit} onAgain={onAgain} />,
          }} />
      )}
    </Shell>
  );
}

function Lobby({ room, rv, world, W, myId, partnerId, mySlot, host, act, pName, partnerHere }) {
  const me = room.players[mySlot] || { picks: [] }, other = room.players[1 - mySlot];
  const limit = pickLimit(room);
  const versus = room.mode === "versus";
  const list = Object.values(world.creatures || {}).filter(c => free(c, myId)).sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const allPicks = room.players.flatMap(p => (p ? p.picks : []));
  const why = cantStart(room, world, partnerHere);
  const cs = (ids) => ids.map(id => world.creatures?.[id]).filter(Boolean);
  // versus: the help the weaker team would get right now
  const preview = versus && room.help && room.players[0]?.picks.length && room.players[1]?.picks.length ? duelBoost(cs(room.players[0].picks), cs(room.players[1].picks)) : null;
  const previewText = !versus ? "" : preview ? (() => {
    const side = Object.keys(preview)[0], k = Math.round((preview[side] - 1) * 100);
    return `${(side === "A") === (mySlot === 0) ? "Your team" : `${pName}'s team`} would get +${k}% health and attack.`;
  })() : room.help ? "The teams look even: no help needed." : "";
  const score = yardOf(world).pvp || {};
  const easy = goEasyOf(world);
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
      {versus ? (
        <Section title={`Farmer vs farmer · you ${score[String(myId)] || 0} – ${score[String(partnerId)] || 0} ${pName}`}>
          <div style={{ fontSize: 13, color: C.dim }}>
            4 creatures each. You can't see each other's plans until they happen. Tap a creature's plan to change it, then press <b style={{ color: C.text }}>Go</b>.
            Winners get {SESSION_SECS / 60} minutes of Fight practice, losers half.
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 800 }}>
            <input type="checkbox" data-help checked={room.help} disabled={!host} onChange={e => act({ k: "help", on: e.target.checked })} />
            Help the weaker team <span style={{ fontWeight: 600, color: C.dim, fontSize: 12 }}>{previewText}</span>
          </label>
        </Section>
      ) : (
        <Section title="The rival">
          {rv ? (
            <div data-rival style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <b style={{ fontSize: 16 }}>{rivalName(rv)}</b>
              <ReadyBadge team={allPicks.map(id => world.creatures?.[id])} forFight={rv.lvl} />{rv.champ && <span style={{ color: "#ffd65a", fontWeight: 900 }}>Champion round {rv.round}</span>}
              <span style={{ display: "flex", gap: 2 }}>{rv.team.map((sp, i) => <Pic key={i} c={{ species: sp, traits: { hue: rv.hues?.[i] || 0 } }} size={30} />)}</span>
              <span style={{ fontSize: 12, color: C.dim }}>Win: {purseOf(rv)} coins and Fight practice.{easy > 1 ? ` They'll go easy on you (+${Math.round((easy - 1) * 100)}%).` : ""}</span>
            </div>
          ) : <div style={{ fontSize: 13, color: C.dim }}>The rival has gone home.</div>}
          <div style={{ fontSize: 12, color: C.dim }}>You pick the moves this time: tap a creature's plan to change it, then press <b style={{ color: C.text }}>Go</b> (or turn on Auto).</div>
        </Section>
      )}

      <Section title={versus ? "Your team (4)" : room.players[1] ? `Your team (2 each, with ${pName})` : "Your team (4)"}>
        {!list.length && <div style={{ fontSize: 13, color: C.dim }}>None of your grown-ups are free right now.</div>}
        {list.length > 0 && (
          <TeamPicker n={limit} picks={me.picks} list={list} taken={allPicks.filter(id => !me.picks.includes(id))}
            onSet={(ids) => act({ k: "setpicks", ids })} world={world} W={W} myId={myId}
            best={() => favPick(list.filter(c => !allPicks.includes(c.id) || me.picks.includes(c.id)), limit, favsOf(world, myId), (l, k) => bestFighters(l, k).map(c => c.id))}
            sub={(c) => battleLine(c)} />
        )}
        <Loadout ids={me.picks} world={world} W={W} myId={myId} />
        {room.players[1] && (
          <div style={{ fontSize: 12, color: other?.picks.length ? C.good : C.dim, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {pName} {other?.picks.length ? (versus ? `picked ${other.picks.length} (secret until the fight)` : "is bringing:") : "is picking…"}
            {!versus && (other?.picks || []).map(id => world.creatures[id]).filter(Boolean).map(c => <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800, color: P_COLORS[1 - mySlot] }}><Pic c={c} size={26} />{c.name}</span>)}
          </div>
        )}
        {versus && !room.players[1] && <div style={{ fontSize: 12, color: C.dim }}>Waiting for {pName} to join…</div>}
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

function After({ room, mySlot, act, host, pName, onExit, onAgain }) {
  const o = room.outcome || {};
  const mineWon = (sideOf(room, mySlot) === "A") === !!o.aWins;
  const versus = room.mode === "versus";
  const head = versus ? (mineWon ? "You won!" : `${pName} won this one.`) : (mineWon ? `You beat ${room.vsName || "the rival"}!` : `${room.vsName || "The rival"} won this time.`);
  return (
    <div data-after style={afterBox(mineWon)}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{head}{o.upset ? " What an upset!" : ""}</div>
        <div style={{ fontSize: 12, color: C.dim }}>
          {o.rounds} rounds. {versus ? `Winners get ${o.upset ? "1.5 sessions" : "a session"} of Fight practice, losers half a session.` : mineWon ? "Coins and Fight practice for your team." : "Half a session of Fight practice. Lose twice in a row and they'll go easy on you."} Plus Medals and wild crystals.
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {versus && host && <>
          <button data-rematch onClick={() => act({ k: "rematch" })} style={bigBtn(true)}>Rematch</button>
          <button data-sk-lobby onClick={() => act({ k: "lobby" })} style={btn(false)}>Change teams</button>
        </>}
        {versus && !host && <span style={{ fontSize: 12, color: C.dim }}>{pName} picks what's next.</span>}
        {!versus && onAgain && <button data-again onClick={onAgain} style={bigBtn(true)}>Run again</button>}
        {!versus && <button data-sk-home onClick={onExit} style={btn(false)}>Back to the farm</button>}
      </div>
    </div>
  );
}