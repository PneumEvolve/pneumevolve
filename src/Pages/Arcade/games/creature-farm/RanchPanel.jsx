// src/Pages/Arcade/games/creature-farm/RanchPanel.jsx
//
// The Ranch panel — managing the farm with menus instead of walking around.
//   Overview   coins, storage, what needs attention, "while you were away"
//   Creatures  needs, skills, job, friends for every creature
//   Workshops  build/upgrade, recipes, crafters, progress
//   Market     contracts board, prices (they move), sell/buy, Hauler rules
//   Buildings  trough, shed, warehouse, beds, market stall
//   Storage    everything you've got, how full each store is, the trough
//
// Used two ways (see CreatureFarm.jsx):
//   layout="manager"  Manager mode: big panel, the farm keeps running beside it
//   layout="drawer"   Walk mode: the "Ranch" button opens it as a drawer
// No emojis: icons are drawn in code.

import GiveTo from "./GiveTo";
import BattleCard from "./BattleCard";
import FavStar from "./FavStar";
import { searchTest, searchSummary } from "./creatureSearch";
import JobsBoard, { fieldCover } from "./JobsBoard";
import { MEDAL_SHOP } from "./gauntlet/gauntletSim";
import { favsOf, favFirst } from "./favorites";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { C } from "../../ui";
import { SPECIES, CROPS } from "./species";
import { drawDummy, drawHatMaker, drawStation, drawSanctuary } from "./drawFarm";
import { Ribbon } from "./minis/MiniShell";
import { RIBBON_NAMES } from "./minis/fairSim";
import { drawCreature, drawBowl, drawSun, drawItemIcon, drawSprout, drawEgg } from "./drawFarm";
import { movesFor, isPure, ABILITIES as MOVES } from "./wilds/wildsSim";
import { goodsRates, talentBoost, TALENTS } from "./eggs";
import { RARITY_INFO, HATCHERY_MAX, hatcheryCost, eggPreview, typeLabel, typeDetail, typeCounts, typesOf, GROW_SECS, growRate, canAfford, hatcherySpeed, hatcheryUpgrade, roomForBaby } from "./eggs";
import { plotCost, PLOT_COUNT } from "./farmWorld";
import ExpeditionsTab from "./expeditions/ExpeditionsTab";
import { yardNow, yardOf, rivalName, clock as yclock } from "./yard/yard";
import YardTab from "./yard/YardTab";
import Loadout from "./story/Loadout";
import { LooksTab, TrainerRow, TownTab } from "./ShopParts";
import HatsTab, { HatRow } from "./HatsTab";
import ProjectsTab from "./ProjectsTab";
import { LEVELS, friendsOf, growing, friendBonus, bestFriendOf } from "./friends";
import { claimable, suggestInfo, SUGGEST_WHY, newStickerChance, isNewSticker } from "./stickers";
import {
  DUMMY_SPOTS, STATION_SPOTS, DUMMY_SPEED, jobCap, jobCount, CAPPED_JOBS, JOBS, SKILLS, SKILL_NAMES, BUILDINGS, STORE_ITEMS, stateOf, STATE_TEXT, canManage, chemistry,
  nextUpgrade, troughCap, storageCap, warehouseCap, capFor, xpForNext, plotsPerFarmhand,
  ITEMS, ITEM_KEYS, ITEM_GROUPS, PRODUCT_OF, WORKSHOPS, nextWorkshop, wsSpeed, skillFactor, hasGoods,
  priceOf, buyPriceOf, canBuy, fmtCoins, makesGoods, PRODUCE_SECS, CONTRACT_MAX, missingInputs, workshopWait, waitText, overflowOf, holdFor, stockOf, STOCK_CRAFTS, jobSkill, usable, FOOD_RESERVE,
  forecast, jobRate, farmhandShare, PRODUCE_HAPPY, STOP_HAPPY, STOP_HUNGER,
  inMeadow, housedCount, penSlots, penCost, penPrice, canBuyPen, penPriceText, rehomePrice, homeSpots, hotelRooms,
} from "./ranch";

// Manager mode panel width (the farm view uses the rest of the screen).
export const MANAGER_PANEL_W = "min(100%, max(58%, 560px))";

// 10 tabs (Forecast lives at the bottom of Overview, Storage at the top of Market,
// and the Sticker Book has its own button on the farm screen).
const TABS = [["overview", "Overview"], ["creatures", "Creatures"], ["jobs", "Jobs"], ["hatchery", "Hatchery"], ["projects", "Projects"], ["workshops", "Workshops"], ["hats", "Hats"], ["expeditions", "Expeditions"], ["yard", "Sparring Yard"], ["town", "Town"], ["market", "Market & Storage"], ["buildings", "Buildings"]];
const TAB_MOVED = { forecast: "overview", storage: "market", league: "yard" };

export default function RanchPanel({ world, W, myId, nameOf, colorOf, layout = "drawer", tab: tab0 = "overview", onClose, onSwitchMode, onFollow, reportKey, onWatchExpedition, onOpenBook }) {
  const [tab, setTab0] = useState(TAB_MOVED[tab0] || tab0);
  const setTab = (t) => (t === "stickers" ? onOpenBook?.() : setTab0(TAB_MOVED[t] || t));
  useEffect(() => setTab0(TAB_MOVED[tab0] || tab0), [tab0]);
  const coins = Math.floor(world.coins || 0);
  const isManager = layout === "manager";
  const now = W.now ? W.now() : Date.now();
  const alerts = alertsFor(world, now);

  const shell = isManager
    ? { position: "absolute", top: 48, right: 0, bottom: 0, width: MANAGER_PANEL_W, zIndex: 40, borderTopLeftRadius: 16 }
    : { position: "absolute", top: 48, right: 0, bottom: 0, width: "min(100%, 460px)", zIndex: 45, borderTopLeftRadius: 16 };

  return (
    <div style={{ ...shell, background: "rgba(18,14,34,0.97)", borderLeft: "1px solid rgba(255,255,255,0.12)", color: C.text, display: "flex", flexDirection: "column", fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif", boxShadow: "-8px 0 24px rgba(0,0,0,0.35)" }}>
      {/* header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontWeight: 900, fontSize: 18, flex: 1 }}>{isManager ? "Ranch Manager" : "Ranch"}</div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 900, color: "#ffd65a", fontSize: 16 }}><CoinIcon /> {coins}</span>
        {onSwitchMode && <button onClick={onSwitchMode} style={btn()}>{isManager ? "Walk around" : "Manager mode"}</button>}
        {!isManager && <button onClick={onClose} style={btn()}>close</button>}
      </div>
      {/* tabs */}
      <div style={{ display: "flex", gap: 4, padding: "8px 10px", borderBottom: "1px solid rgba(255,255,255,0.08)", overflowX: "auto" }}>
        {TABS.map(([id, label]) => {
          const n = id === "overview" ? alerts.filter(a => a.level !== "good").length : id === "market" ? (world.contracts || []).length : 0;
          return (
            <button key={id} onClick={() => setTab(id)} style={btn(tab === id, { padding: "7px 12px", whiteSpace: "nowrap" })}>
              {label}{n ? ` (${n})` : ""}
            </button>
          );
        })}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
        {tab === "overview" && <>
          <Overview world={world} now={now} alerts={alerts} setTab={setTab} reportKey={reportKey} />
          <div style={{ fontSize: 13, fontWeight: 900, color: C.dim, letterSpacing: "0.08em", textTransform: "uppercase", marginTop: 4 }}>Forecast</div>
          <Forecast world={world} now={now} setTab={setTab} />
        </>}
        {tab === "creatures" && <Creatures world={world} W={W} myId={myId} nameOf={nameOf} colorOf={colorOf} onFollow={onFollow} />}
        {tab === "projects" && <ProjectsTab world={world} W={W} ui={{ Card, ItemIcon, EggIcon }} />}
        {tab === "hats" && <HatsTab world={world} W={W} myId={myId} ui={{ Card, Portrait, ItemIcon }} />}
        {tab === "jobs" && <JobsBoard world={world} W={W} myId={myId} ui={{ Card, Portrait, ItemIcon }} />}
        {tab === "expeditions" && <ExpeditionsTab world={world} W={W} myId={myId} now={now} nameOf={nameOf} onWatch={onWatchExpedition} ui={{ Card, Portrait, ItemIcon, EggIcon, clock }} />}
        {tab === "town" && <TownTab world={world} W={W} ui={{ Card }} />}
        {tab === "yard" && <YardTab world={world} W={W} myId={myId} now={now} nameOf={nameOf} ui={{ Card, Portrait }} />}
        {tab === "workshops" && <Workshops world={world} W={W} myId={myId} />}
        {tab === "hatchery" && <Hatchery world={world} W={W} myId={myId} now={now} nameOf={nameOf} />}
        {tab === "market" && <>
          <MedalShop world={world} W={W} />
          <Storage world={world} W={W} />
          <Market world={world} W={W} now={now} />
        </>}
        {tab === "buildings" && <Buildings world={world} W={W} />}
      </div>
    </div>
  );
}

// ── What needs attention ──────────────────────────────────────────────────────
export function alertsFor(w, now = Date.now()) {
  const out = [];
  const cs = Object.values(w.creatures || {});
  const by = (s) => cs.filter(c => stateOf(c) === s);
  const starving = by("starving"), sad = by("sad"), idle = by("idle");
  const inTrough = STORE_ITEMS.reduce((n, k) => n + (w.trough?.[k] || 0), 0);
  const feeders = cs.filter(c => c.job === "feeder" && stateOf(c) === "working").length;
  // the Sparring Yard: a rival's on the way (go watch), or the team can't fight
  if (w.buildings?.yard) {
    const ys = yardNow(w, now);
    if (ys.phase === "coming") out.push({ level: "warn", text: `${rivalName(ys.rv)} is at the Sparring Yard! Fight in ${yclock(ys.in)}: go watch (the ring above the hatcheries)`, tab: "yard" });
    else if (ys.phase === "fight") out.push({ level: "info", text: `Your Yard team is fighting ${ys.rv.name} right now: go watch!`, tab: "yard" });
    else if (ys.phase === "idle" && ys.why && !yardOf(w).paused && /pick|gone|Sanctuary|baby/.test(ys.why)) out.push({ level: "info", text: `Sparring Yard: ${ys.why}`, tab: "yard" });
  }
  if (starving.length) out.push({ level: "bad", text: `${names(starving)} ${starving.length > 1 ? "are" : "is"} too hungry to work`, tab: "storage" });
  if (sad.length) out.push({ level: "bad", text: `${names(sad)} ${sad.length > 1 ? "are" : "is"} too sad to work — a Groomer or some petting would help`, tab: "creatures" });
  if (inTrough === 0 && cs.length) out.push({ level: feeders ? "warn" : "bad", text: feeders ? "The trough is empty — your Feeder needs food in storage" : "The trough is empty — fill it or make someone a Feeder", tab: "storage" });

  for (const [key, st] of Object.entries(w.workshops || {})) {
    if (!st?.level || st.on === false) continue;
    const ws = WORKSHOPS[key];
    const crafters = cs.filter(c => c.job === "crafter" && c.station === key);
    const ww = workshopWait(w, key);
    if (crafters.length && ww) out.push({ level: ww.why === "hauler" ? "bad" : "warn", text: `The ${ws.name} is ${waitText(ww, ws.name)}`, tab: ww.why === "hauler" ? "jobs" : "workshops" });
    else if (!crafters.length) out.push({ level: "info", text: `Nobody works at the ${ws.name}`, tab: "workshops" });
  }
  // the field right now: plots with no Farmhand, Farmhands resting, or room for more land
  {
    const fc = fieldCover(w);
    if (fc.plots && fc.short > 0) out.push({ level: fc.short >= 3 ? "bad" : "warn", text: `${fc.short} of your ${fc.plots} plots ${fc.short === 1 ? "has" : "have"} no Farmhand: add one, or swap in one with more Farm skill`, tab: "jobs" });
    if (fc.hands && fc.spare >= 2) out.push({ level: "info", text: `Your Farmhands could look after ${fc.spare} more plots: buy more land (walk to the plot for sale)`, tab: "jobs" });
  }
  // storage: anything over the limit waits for a Hauler (to the stall); past 2× it's lost
  const over = ITEM_KEYS.filter(k => overflowOf(w, k) > 0), losing = over.filter(k => (w.food?.[k] || 0) >= holdFor(w, k) - 0.5);
  const list = (ks) => `${ks.map(k => ITEMS[k].name).slice(0, 3).join(", ")}${ks.length > 3 ? ` and ${ks.length - 3} more` : ""}`;
  if (losing.length) out.push({ level: "bad", text: `Losing ${list(losing).toLowerCase()}: storage is overflowing. ${!w.buildings?.stall ? "Build the Market Stall so Haulers can sell the extra" : "Add a Hauler (or a better one) to sell the extra"}`, tab: !w.buildings?.stall ? "buildings" : "jobs" });
  else if (over.length) out.push({ level: "warn", text: `${list(over)} ${over.length > 1 ? "are" : "is"} over the storage limit, waiting for a Hauler to sell ${over.length > 1 ? "them" : "it"}${!w.buildings?.stall ? " (needs the Market Stall)" : ""}. Past 2× it gets lost`, tab: !w.buildings?.stall ? "buildings" : "jobs" });
  for (const ct of w.contracts || []) if (ct.until - now < 2 * 3600e3) out.push({ level: "warn", text: `Contract for ${ct.n} ${ITEMS[ct.item].name.toLowerCase()} ends in ${timeLeft(ct.until - now)} (${ct.got}/${ct.n})`, tab: "market" });
  const meadow = by("meadow"), hungryOut = meadow.filter(c => c.hunger < 30);
  const freeSpots = homeSpots(w) - housedCount(w);
  if (hungryOut.length) out.push({ level: "bad", text: `${names(hungryOut)} ${hungryOut.length > 1 ? "are" : "is"} going hungry in the meadow — feed by hand, give a pen spot, or find a new home`, tab: "creatures" });
  if (meadow.length && freeSpots > 0) out.push({ level: "warn", text: `You have ${freeSpots} free pen spot${freeSpots > 1 ? "s" : ""} and ${meadow.length} waiting in the meadow`, tab: "creatures" });
  else if (meadow.length) out.push({ level: "info", text: `${meadow.length} waiting in the meadow for a pen spot (spots ${housedCount(w)}/${homeSpots(w)})`, tab: "buildings" });
  if (idle.length) out.push({ level: "info", text: `${names(idle)} ${idle.length > 1 ? "have" : "has"} no job`, tab: "creatures" });
  const napping = cs.filter(c => stateOf(c) === "resting").length, workersN = cs.filter(c => c.job).length;
  if (workersN >= 4 && napping / workersN >= 0.3 && (w.buildings.beds || 0) < 3) out.push({ level: "info", text: `${napping} of your workers are napping. Comfy Beds help them recharge faster`, tab: "buildings" });
  if (w.peace && now < w.peace.until) out.push({ level: "good", text: `Peaceful Night: everyone works and makes goods ${Math.round((w.peace.boost - 1) * 100)}% faster for ${Math.ceil((w.peace.until - now) / 60000)} more minutes`, tab: "creatures" });
  if (claimable(w).length) out.push({ level: "info", text: `Sticker Book: ${claimable(w).length} prize${claimable(w).length > 1 ? "s" : ""} to claim!`, tab: "stickers" });
  for (const [i, h] of (w.hatcheries || []).entries()) {
    if (h.egg?.stage === "hatching" && !cs.some(c => c.job === "carer" && c.station === h.id)) out.push({ level: "warn", text: `The egg in Hatchery ${i + 1} needs a Carer to keep it warm`, tab: "hatchery" });
  }
  if ((w.eggs || []).length && (w.hatcheries || []).some(h => !h.egg)) out.push({ level: "info", text: `You have ${w.eggs.length} wild egg${w.eggs.length > 1 ? "s" : ""} waiting for a Hatchery`, tab: "hatchery" });
  const babiesOut = cs.filter(c => c.grow != null && stateOf(c) === "meadow");
  if (babiesOut.length) out.push({ level: "warn", text: `${names(babiesOut)} can't grow up in the meadow: babies need a pen spot`, tab: "buildings" });
  return out;
}
function names(list) {
  const n = list.map(c => c.name);
  return n.length <= 2 ? n.join(" and ") : `${n.slice(0, 2).join(", ")} and ${n.length - 2} more`;
}
function timeLeft(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 120 ? `${Math.round(m / 60)}h` : m >= 60 ? `1h ${m - 60}m` : `${m}m`;
}

function Overview({ world, now, alerts, setTab, reportKey }) {
  const cs = Object.values(world.creatures || {});
  const count = (s) => cs.filter(c => stateOf(c) === s).length;
  const inTrough = STORE_ITEMS.reduce((n, k) => n + (world.trough?.[k] || 0), 0);
  const makers = cs.filter(makesGoods).length;
  // "while you were away" — each player sees it once
  const rep = world.report;
  const [seenTo, setSeenTo] = useState(() => { try { return Number(localStorage.getItem(reportKey)) || 0; } catch { return 0; } });
  const showReport = rep && rep.to > seenTo;
  const dismiss = () => { try { localStorage.setItem(reportKey, String(rep.to)); } catch { /* storage blocked */ } setSeenTo(rep.to); };
  const goods = ITEM_KEYS.filter(k => ITEMS[k].group !== "food" && (world.food?.[k] || 0) >= 1);

  return (
    <>
      {showReport && <AwayReport rep={rep} onDismiss={dismiss} />}
      <Card title="The farm" fold="ov-farm" summary={`${cs.length} creatures · ${count("working")} working${count("starving") + count("sad") ? ` · ${count("starving") + count("sad")} need help` : ""}`}
        summaryColor={count("starving") + count("sad") ? C.bad : C.dim}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <Stat label="creatures" value={cs.length} />
          <Stat label={hotelRooms(world) ? "spots used (pen + hotel)" : "pen spots used"} value={`${housedCount(world)}/${homeSpots(world)}`} color={housedCount(world) >= homeSpots(world) ? "#ffcf8a" : C.text} />
          <Stat label="working" value={count("working")} color={C.good} />
          <Stat label="resting" value={count("resting")} />
          <Stat label="making goods" value={makers} color={makers ? "#ffc4e6" : C.dim} />
          <Stat label="need help" value={count("starving") + count("sad")} color={count("starving") + count("sad") ? C.bad : C.dim} />
        </div>
        <Bar label="Trough" value={inTrough} max={troughCap(world)} color="#ffb347" noWarn />
        {STORE_ITEMS.map(k => <Bar key={k} label={ITEMS[k].name} value={Math.floor(world.food?.[k] || 0)} max={storageCap(world)} color={ITEMS[k].color} icon={<ItemIcon kind={k} />} />)}
        {goods.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 12 }}>
            {goods.map(k => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><ItemIcon kind={k} size={16} /> {Math.floor(world.food[k])}</span>)}
          </div>
        )}
      </Card>
      <Card title="Needs attention" fold="ov-alerts"
        summary={alerts.length ? `${alerts.length} thing${alerts.length === 1 ? "" : "s"}${alerts.some(a => a.level === "bad") ? `, ${alerts.filter(a => a.level === "bad").length} urgent` : ""}` : "all good"}
        summaryColor={alerts.some(a => a.level === "bad") ? "#ff9aa8" : alerts.some(a => a.level === "warn") ? "#ffcf8a" : C.good}>
        {alerts.length === 0
          ? <div style={{ color: C.good, fontSize: 14 }}>Everything is running smoothly.</div>
          : alerts.map((a, i) => (
            <button key={i} onClick={() => setTab(a.tab)} style={{ textAlign: "left", padding: "8px 10px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700,
              background: a.level === "bad" ? "rgba(255,93,115,0.15)" : a.level === "warn" ? "rgba(255,179,71,0.15)" : a.level === "good" ? "rgba(120,170,255,0.12)" : "rgba(255,255,255,0.05)",
              color: a.level === "bad" ? "#ff9aa8" : a.level === "warn" ? "#ffcf8a" : a.level === "good" ? "#9cc3ff" : C.dim }}>{a.text}</button>
          ))}
      </Card>
      <Tips world={world} />
    </>
  );
}

function Tips({ world }) {
  const cs = Object.values(world.creatures || {});
  const jobs = new Set(cs.map(c => c.job).filter(Boolean));
  const built = Object.keys(world.workshops || {}).filter(k => world.workshops[k].level);
  let tip;
  if (!cs.length) tip = "Pick your first creature to get started.";
  else if ((world.plots?.length || 1) < 4) tip = "You start with a single plot. More land is cheap at first: buy plots in the Buildings tab, or walk to the FOR SALE plot next to your field.";
  else if (!jobs.size) tip = "Give a creature a job in the Creatures tab. A Farmhand harvests and replants food crops for you.";
  else if (!jobs.has("feeder")) tip = "Make someone a Feeder so the trough fills itself from storage.";
  else if (!world.buildings?.stall) tip = `Save up ${BUILDINGS.stall.cost(0)} coins for the Market Stall: your Haulers sell everything over the storage limit there.`;
  else if (!built.length) tip = "Build a workshop (Workshops tab): the Jam Kitchen turns 4 berries into jam, the Juice Press turns 4 carrots into juice. Both sell for much more.";
  else if (!jobs.has("crafter")) tip = "Make someone a Crafter at your workshop. Creatures with high Craft work faster.";
  else if (!jobs.has("hauler")) tip = "A Hauler carries materials to your workshops, then takes extra goods to the stall to sell (anything over the storage limit, then above your keep amounts).";
  else if (!world.workshops?.kiln?.level) tip = "Happy creatures make goods: Pebblets make pebbles, Emberpups make embers. The Kiln turns them into bricks, and bricks unlock bigger upgrades.";
  else if (!jobs.has("groomer")) tip = "Only happy creatures (50+) make goods. A Groomer keeps everyone's spirits up.";
  else tip = "Workshop goods are worth far more than what goes into them: a brick sells for 20, a lantern for 40. Contracts pay about double.";
  return <Card title="Tip" fold="ov-tip" summary={tip.length > 60 ? `${tip.slice(0, 58)}…` : tip}><div style={{ fontSize: 13, color: C.dim }}>{tip}</div></Card>;
}

function AwayReport({ rep, onDismiss }) {
  const mins = Math.round((rep.to - rep.from) / 60000);
  const span = mins >= 120 ? `${Math.round(mins / 60)} hours` : `${mins} minutes`;
  const list = (obj) => Object.entries(obj || {}).filter(([, n]) => n >= 1).map(([k, n]) => `${Math.floor(n)} ${ITEMS[k]?.name.toLowerCase() || k}`).join(", ");
  const gathered = list(Object.fromEntries(Object.entries(rep.gained || {}).filter(([k]) => ITEMS[k]?.group !== "made")));
  const made = list(rep.made);
  const wasted = list(rep.wasted);
  return (
    <Card title={`While you were away (${span})`} accent="#ffd65a">
      <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
        {gathered ? <div>Gathered and made by creatures: {gathered}</div> : <div style={{ color: C.dim }}>Nothing was gathered.</div>}
        {made && <div>Workshops made: {made}</div>}
        {rep.harvests > 0 && <div>{rep.harvests} harvests by your Farmhands</div>}
        <div>{rep.meals} meals eaten</div>
        {rep.hauled > 0 && <div style={{ color: "#ffd65a" }}>Haulers sold goods for {Math.floor(rep.hauled)} coins</div>}
        {rep.contracts > 0 && <div style={{ color: "#ffd65a" }}>{rep.contracts} contract{rep.contracts > 1 ? "s" : ""} finished for {Math.floor(rep.contractCoins)} coins</div>}
        {rep.autoSold > 0 && <div style={{ color: "#ffd65a" }}>The stall sold extra goods for {Math.floor(rep.autoSold)} coins</div>}
        {wasted && <div style={{ color: "#ffcf8a" }}>Storage was full: {wasted} went to waste</div>}
        {rep.laid > 0 && <div style={{ color: "#ff9ac6" }}>{rep.laid} egg{rep.laid > 1 ? "s were" : " was"} laid</div>}
        {rep.hatched?.length > 0 && <div style={{ color: "#ffd65a" }}>Hatched: {rep.hatched.join(", ")}!</div>}
        {rep.grownUp?.length > 0 && <div style={{ color: C.good }}>All grown up: {rep.grownUp.join(", ")}</div>}
        {rep.levelUps?.length > 0 && <div style={{ color: C.good }}>Skills up: {rep.levelUps.slice(0, 6).join(", ")}{rep.levelUps.length > 6 ? ` +${rep.levelUps.length - 6} more` : ""}</div>}
      </div>
      <button onClick={onDismiss} style={btn(true, { alignSelf: "flex-start" })}>Got it</button>
    </Card>
  );
}

// ── Creatures ─────────────────────────────────────────────────────────────────
const FILTERS = [["all", "All"], ["mine", "Mine"], ["favs", "Favorites"], ["golden", "Golden"], ["help", "Need help"], ["idle", "No job"], ["meadow", "Meadow"]];
// Sorting: by a skill (best first), or by how they're doing.
const SORTS = [["type", "By type"], ["jobs", "By job"], ["", "Everyone"], ...SKILLS.map(s => [s, SKILL_NAMES[s]]), ["happy", "Happiest"], ["hungry", "Hungriest"]];
// Which "Jobs" group a creature goes in. Babies, creatures out on a trip and nesting parents get their own groups.
const JOB_GROUPS = [...Object.keys(JOBS), "nesting", "away", "baby", "none"];
function jobGroup(c) {
  if (c.grow != null) return "baby";
  if (c.away) return "away";
  if (c.nest) return "nesting";
  return JOBS[c.job] ? c.job : "none";
}
function jobGroupName(k) {
  if (JOBS[k]) return `${JOBS[k].name}s`;
  return { nesting: "Nesting", away: "Out on a trip", baby: "Babies", none: "No job" }[k] || k;
}

function Creatures({ world, W, myId, nameOf, colorOf, onFollow }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState(() => { try { return localStorage.getItem("ranch_sort") ?? "type"; } catch { return "type"; } });
  const [open, setOpen] = useState(null);
  const [groups, setGroups] = useState({});            // which type / job groups are open (they start folded up)
  const grouped = sortBy === "type" || sortBy === "jobs";
  const groupOf = (c) => (sortBy === "type" ? c.species : jobGroup(c));
  const searching = query.trim() !== "";
  const isOpen = (k) => !!groups[k] || searching || filter !== "all" && filter !== "mine";   // filtered lists are short: show them open
  const toggleGroup = (k) => setGroups(g => ({ ...g, [k]: !g[k] }));
  const chooseSort = (v) => { setSortBy(v); try { localStorage.setItem("ranch_sort", v); } catch { /* storage blocked */ } };
  const all = Object.values(world.creatures || {});
  const owners = Object.fromEntries([...new Set(all.map(c => c.owner).filter(Boolean))].map(id => [id, nameOf?.(id) || ""]));
  const searchCtx = { myId, favs: favsOf(world, myId), owners };
  const matches = searchTest(query, searchCtx) || (() => true);
  const fits = (c) => matches(c) && fitsFilter(c);
  const fitsFilter = (c) =>
    filter === "mine" ? c.owner === myId :
    filter === "golden" ? !!c.traits?.rare :
    filter === "favs" ? favsOf(world, myId).has(c.id) :
    filter === "help" ? ["starving", "sad"].includes(stateOf(c)) :
    filter === "idle" ? stateOf(c) === "idle" :
    filter === "meadow" ? stateOf(c) === "meadow" : true;
  // Someone you just fixed (gave a job, fed…) stays in the list until you pick another
  // filter, so you can keep setting them up (a Farmhand's crop, a Crafter's workshop).
  const stayKey = `${filter}|${query.trim().toLowerCase()}`;
  const stay = useRef({ key: stayKey, ids: new Set() });
  if (stay.current.key !== stayKey) stay.current = { key: stayKey, ids: new Set() };
  const list = all.filter(c => fits(c) || stay.current.ids.has(c.id));
  for (const c of list) stay.current.ids.add(c.id);
  const settled = (c) => (filter !== "all" || searching) && !fits(c);                 // still shown, but doesn't fit the filter any more
  // Type: group by main species, biggest group first; purebreds lead each group.
  const typeTally = {};
  for (const c of list) typeTally[c.species] = (typeTally[c.species] || 0) + 1;
  // Jobs: one group per job (in the job list's order), best at that job first; then nesting, away, babies, no job.
  const jobTally = {};
  for (const c of list) { const k = jobGroup(c); jobTally[k] = (jobTally[k] || 0) + 1; }
  const jobRank = (k) => { const i = JOB_GROUPS.indexOf(k); return i < 0 ? 99 : i; };
  const jobSkill = (c) => { const sk = JOBS[c.job]?.skill; return sk ? (c.skills?.[sk] || 1) * 1e6 + (c.xp?.[sk] || 0) : 0; };
  if (sortBy === "jobs") list.sort((a, b) => jobRank(jobGroup(a)) - jobRank(jobGroup(b)) || jobSkill(b) - jobSkill(a) || (a.name || "").localeCompare(b.name || ""));
  else if (sortBy === "type") list.sort((a, b) => typeTally[b.species] - typeTally[a.species] || a.species.localeCompare(b.species) || typeCounts(a).length - typeCounts(b).length || (a.name || "").localeCompare(b.name || ""));
  else if (sortBy === "happy") list.sort((a, b) => b.happy - a.happy);
  else if (sortBy === "hungry") list.sort((a, b) => a.hunger - b.hunger);
  else if (sortBy) list.sort((a, b) => (b.skills?.[sortBy] || 1) - (a.skills?.[sortBy] || 1) || (b.xp?.[sortBy] || 0) - (a.xp?.[sortBy] || 0));
  const myRules = (world.rules || {})[myId] || {};
  return (
    <>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", padding: "6px 8px", borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: C.dim }}>Ranch Rules (your creatures):</span>
        <button data-rule="autoJob" disabled={!W.canAct} onClick={() => W.dispatch({ type: "set_rule", rule: "autoJob", on: !myRules.autoJob })} title="Creatures of yours with no job get whatever the farm needs most: Feeder if the trough runs low, Groomer if spirits are low, Farmhands for untended plots, a Crafter for any workshop nobody runs, a Hauler once there's a stall, otherwise Forager. Best skill gets picked."
          style={btn(!!myRules.autoJob, { padding: "4px 9px", fontSize: 11 })}>{myRules.autoJob ? "Auto jobs: on" : "Auto jobs: off"}</button>
        <button data-rule="autoHouse" disabled={!W.canAct} onClick={() => W.dispatch({ type: "set_rule", rule: "autoHouse", on: !myRules.autoHouse })} title="Your creatures waiting in the meadow move into free pen spots by themselves (babies first). Turn it off if you want to keep someone in the meadow."
          style={btn(!!myRules.autoHouse, { padding: "4px 9px", fontSize: 11 })}>{myRules.autoHouse ? "Auto pen spots: on" : "Auto pen spots: off"}</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <svg width="16" height="16" viewBox="0 0 16 16" style={{ position: "absolute", left: 10, pointerEvents: "none" }}><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke={C.dim} strokeWidth="2" /><path d="M10 10 L14 14" stroke={C.dim} strokeWidth="2" strokeLinecap="round" /></svg>
          <input data-creature-search value={query} onChange={e => setQuery(e.target.value)} placeholder="Search: mossling, golden, hauler, a name…"
            style={{ flex: 1, padding: "8px 32px 8px 32px", borderRadius: 10, border: `1px solid ${searching ? "#8fd3ff" : "rgba(255,255,255,0.15)"}`, background: "rgba(0,0,0,0.25)", color: C.text, fontSize: 13, fontWeight: 700, outline: "none" }} />
          {searching && <button data-search-clear onClick={() => setQuery("")} title="Clear search"
            style={{ position: "absolute", right: 6, width: 22, height: 22, borderRadius: 999, border: "none", background: "rgba(255,255,255,0.12)", color: C.text, fontWeight: 900, cursor: "pointer", lineHeight: "22px", padding: 0 }}>×</button>}
        </div>
        {searching && <span data-search-read style={{ fontSize: 11, color: C.dim }}>Looking for: {searchSummary(query, searchCtx)}</span>}
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {FILTERS.map(([id, label]) => <button key={id} onClick={() => setFilter(id)} style={btn(filter === id, { padding: "5px 10px", fontSize: 12 })}>{label}</button>)}
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 11, color: C.dim, marginRight: 2 }}>Sort:</span>
        {SORTS.map(([id, label]) => <button key={id || "def"} onClick={() => chooseSort(id)} style={btn(sortBy === id, { padding: "4px 8px", fontSize: 11 })}>{label}</button>)}
      </div>
      {list.length === 0 && <div style={{ color: C.dim, fontSize: 13 }}>{searching ? "Nobody matches that search." : "Nobody here."}</div>}
      {grouped && list.length > 0 && (
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setGroups(Object.fromEntries(list.map(c => [groupOf(c), true])))} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Open all</button>
          <button onClick={() => setGroups({})} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Fold all</button>
        </div>
      )}
      {list.map((c, i) => {
        const g = grouped ? groupOf(c) : null, first = grouped && (i === 0 || groupOf(list[i - 1]) !== g);
        const members = first ? list.filter(o => groupOf(o) === g) : null;
        return (
        <React.Fragment key={c.id}>
        {first && (
          <button data-type-head={sortBy === "type" ? g : undefined} data-job-head={sortBy === "jobs" ? g : undefined} data-group={g} onClick={() => toggleGroup(g)}
            style={{ display: "flex", alignItems: "center", gap: 8, marginTop: i ? 4 : 0, padding: "8px 10px", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: C.text,
              background: isOpen(g) ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <svg width="12" height="12" viewBox="0 0 12 12" style={{ transform: isOpen(g) ? "rotate(90deg)" : "none", transition: "transform 0.15s", flex: "none" }}><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <span style={{ fontWeight: 900, fontSize: 14, color: sortBy === "type" ? "#c9a7ff" : "#8fd3ff" }}>{sortBy === "type" ? `${SPECIES[g]?.name || g}s` : jobGroupName(g)}</span>
            <span style={{ fontSize: 12, color: C.dim, fontWeight: 800 }}>×{members.length}</span>
            <span style={{ flex: 1, display: "flex", gap: 2, justifyContent: "flex-end", overflow: "hidden" }}>
              {members.slice(0, 8).map(m => <Portrait key={m.id} species={m.species} traits={m.traits} size={24} />)}
              {members.length > 8 && <span style={{ fontSize: 11, color: C.dim, alignSelf: "center" }}>+{members.length - 8}</span>}
            </span>
          </button>
        )}
        {(!grouped || isOpen(g)) && (
          <div data-settled={settled(c) ? 1 : undefined} style={{ position: "relative", opacity: settled(c) ? 0.7 : 1 }}>
            {settled(c) && <span style={{ position: "absolute", top: -6, right: 8, zIndex: 1, fontSize: 10, fontWeight: 900, padding: "1px 7px", borderRadius: 6, background: "#8ee69a", color: "#1d4a22" }}>all set! (stays until you change the filter or search)</span>}
            <CreatureCard key={c.id} c={c} world={world} W={W} myId={myId} nameOf={nameOf} colorOf={colorOf} onFollow={onFollow}
              open={open === c.id} onToggle={() => setOpen(o => (o === c.id ? null : c.id))} />
          </div>
        )}
        </React.Fragment>
        );
      })}
      <SanctuaryList world={world} W={W} myId={myId} nameOf={nameOf} />
    </>
  );
}

// The Medal Shop (Medals come from every run: about 1 per 10 minutes of play).
function MedalShop({ world, W }) {
  const medals = world.medals || 0;
  return (
    <Card title={`Medal Shop · ${medals} Medal${medals === 1 ? "" : "s"}`}>
      <div style={{ fontSize: 12, color: C.dim }}>Every run gives Medals (about 1 for every 10 minutes you play) and wild crystals. The Gauntlet gives extra Medals for its bonus goals. Shared by the farm.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {Object.entries(MEDAL_SHOP).map(([k, it]) => (
          <button key={k} data-shop={k} disabled={!W.canAct || medals < it.cost} onClick={() => W.dispatch({ type: "medal_buy", item: k, r: Math.random() })}
            style={btn(false, { width: 170, padding: 10, textAlign: "left", opacity: medals >= it.cost ? 1 : 0.45 })}>
            <div style={{ fontWeight: 900, display: "flex", alignItems: "center", gap: 6 }}>{it.name}<span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 3, color: "#ffd65a" }}><MedalIcon size={13} />{it.cost}</span></div>
            <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.8 }}>{it.desc}</div>
          </button>
        ))}
      </div>
    </Card>
  );
}
export function MedalIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none" }}>
      <path d="M7 2h4l1 6H8zM13 2h4l-1 6h-4z" fill="#6fa8ff" />
      <circle cx="12" cy="15" r="7" fill="#ffd65a" stroke="#c8962a" strokeWidth="1.6" />
      <path d="M12 11l1.2 2.5 2.7.3-2 1.8.6 2.7L12 17l-2.5 1.3.6-2.7-2-1.8 2.7-.3z" fill="#fff3c4" />
    </svg>
  );
}

// The Creature Sanctuary's guests (folded up): bring yours back any time.
function SanctuaryList({ world, W, myId, nameOf }) {
  const [show, setShow] = useState(false);
  const rest = Object.values(world.sanctuary || {}).sort((a, b) => a.species.localeCompare(b.species) || (a.name || "").localeCompare(b.name || ""));
  if (!world.buildings?.sanctuary) return null;
  const room = housedCount(world) < homeSpots(world);
  return (
    <Card>
      <button data-sanctuary onClick={() => setShow(v => !v)} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", color: C.text, cursor: "pointer", fontFamily: "inherit", padding: 0, textAlign: "left" }}>
        <Canvas size={30} draw={(ctx) => { ctx.save(); ctx.translate(15, 26); ctx.scale(0.27, 0.27); drawSanctuary(ctx, 0, 0, 0, 0); ctx.restore(); }} />
        <span style={{ fontWeight: 900 }}>Sanctuary</span>
        <span style={{ fontSize: 12, color: C.dim }}>{rest.length ? `${rest.length} retired · ${show ? "hide" : "show"}` : "nobody's retired yet: use \"Retire to the Sanctuary\" on a creature card"}</span>
      </button>
      {show && rest.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11, color: C.dim }}>No pen spot and no job, but they still eat from the trough and make their goods at the normal rate. They stay calm (happy) as long as they're fed.{room ? "" : " (Your pen's full: anyone you bring back waits in the meadow.)"}</span>
          {rest.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", borderRadius: 8, background: "rgba(255,255,255,0.03)" }}>
              <Portrait species={c.species} traits={c.traits} size={30} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontWeight: 800, fontSize: 13 }}>{c.name}</span>
                <span style={{ display: "block", fontSize: 11, color: "#c9a7ff" }}>{typeLabel(c)}{c.owner !== myId ? ` · ${nameOf(c.owner)}'s` : ""}</span>
                <span style={{ display: "block", fontSize: 11, color: (c.hunger ?? 80) < 25 ? "#ff9a9a" : C.dim }}>{(c.hunger ?? 80) < 25 ? "Hungry: fill the trough!" : `Fed · ${PRODUCT_OF[c.species] ? `making ${ITEMS[PRODUCT_OF[c.species]].name.toLowerCase()}` : "resting"}`}</span>
              </span>
              {c.owner === myId && <button data-unretire={c.id} disabled={!W.canAct} onClick={() => W.dispatch({ type: "unretire", cid: c.id })} style={btn(false, { padding: "4px 9px", fontSize: 11 })}>Bring back</button>}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// Tiny skill chips on every card: "Fo 3  Ca 1  Fa 4 …". The skill its job uses is highlighted.
const SKILL_SHORT = { forage: "Fo", care: "Ca", farm: "Fa", craft: "Cr", haul: "Ha", fight: "Fi" };
const SKILL_JOBS = { forage: "Forager", care: "Feeder, Groomer", farm: "Farmhand", craft: "Crafter", haul: "Hauler", fight: "Defender, the Wilds" };
function SkillChips({ c }) {
  const used = c.job ? JOBS[c.job]?.skill : null;
  return (
    <div style={{ display: "flex", gap: 3, marginTop: 5, flexWrap: "wrap" }}>
      {SKILLS.map(s => {
        const lvl = c.skills?.[s] || 1, on = s === used;
        const hue = lvl >= 8 ? "#ffd65a" : lvl >= 5 ? "#c9a7ff" : lvl >= 3 ? "#9fd0ff" : "rgba(243,236,255,0.55)";
        return (
          <span key={s} title={`${SKILL_NAMES[s]} ${lvl} (used by ${SKILL_JOBS[s]})`}
            style={{ fontSize: 10, fontWeight: 800, padding: "1px 5px", borderRadius: 6, background: on ? "rgba(255,204,77,0.22)" : "rgba(255,255,255,0.06)", border: `1px solid ${on ? "rgba(255,204,77,0.6)" : "transparent"}`, color: C.dim, whiteSpace: "nowrap" }}>
            {SKILL_SHORT[s]} <span style={{ color: hue }}>{lvl}</span>
          </span>
        );
      })}
    </div>
  );
}

function jobLabel(c) {
  if (!c.job) return null;
  if (c.job === "carer") return `Carer at Hatchery ${String(c.station || "").replace(/\D/g, "") || 1}`;
  return c.job === "crafter" && WORKSHOPS[c.station] ? `Crafter at the ${WORKSHOPS[c.station].name}` : JOBS[c.job].name;
}

function CreatureCard({ c, world, W, myId, nameOf, colorOf, onFollow, open, onToggle }) {
  const sp = SPECIES[c.species];
  const st = stateOf(c);
  const mine = canManage(c, myId);
  const bestF = bestFriendOf(c) ? world.creatures[bestFriendOf(c)] : null;
  const nFriends = Object.keys(c.friends || {}).length;
  const stColor = st === "working" ? C.good : st === "starving" || st === "sad" ? C.bad : C.dim;
  const [tab, setTab] = useState("about");
  const product = PRODUCT_OF[c.species];
  const built = Object.keys(WORKSHOPS).filter(k => world.workshops?.[k]?.level);
  const can = mine && W.canAct;
  const owned = c.owner === String(myId);                        // only the owner can rename
  const [naming, setNaming] = useState(null);
  const saveName = () => { const n = (naming || "").trim(); if (n && n !== c.name) W.dispatch({ type: "rename", cid: c.id, name: n }); setNaming(null); };
  return (
    <Card>
      <div onClick={onToggle} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
        <Portrait species={c.species} traits={c.traits} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 900, fontSize: 15, display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <FavStar size={17} on={favsOf(world, myId).has(c.id)} onToggle={W.canAct ? () => W.dispatch({ type: "fav", cid: c.id }) : null} />
            {naming != null ? (
              <span onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                <input data-rename autoFocus value={naming} maxLength={14} onChange={(e) => setNaming(e.target.value)}
                  onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") saveName(); if (e.key === "Escape") setNaming(null); }}
                  style={{ width: 120, padding: "3px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(0,0,0,0.25)", color: C.text, fontFamily: "inherit", fontWeight: 800, fontSize: 14 }} />
                <button onClick={saveName} disabled={!naming.trim()} style={btn(true, { padding: "3px 8px", fontSize: 11 })}>Save</button>
                <button onClick={() => setNaming(null)} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Cancel</button>
              </span>
            ) : <>
              {c.name}
              {owned && W.canAct && <button data-renamebtn title="Rename" onClick={(e) => { e.stopPropagation(); setNaming(c.name); }} style={{ background: "none", border: "none", padding: 2, cursor: "pointer", lineHeight: 0 }}>
                <svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinejoin="round" /><path d="M13 7l4 4" stroke="rgba(255,255,255,0.55)" strokeWidth="2" /></svg>
              </button>}
              <span style={{ color: C.dim, fontWeight: 700, fontSize: 12 }}>{c.traits.rare ? "golden " : ""}{sp.name} · {c.traits.personality}</span>
            </>}
          </div>
          {<div title={typeDetail(c)} style={{ fontSize: 11, color: "#c9a7ff", fontWeight: 700 }}>{typeLabel(c)}{c.grow != null ? ` · baby, ${Math.round(c.grow * 100)}% grown` : ""}</div>}
          {c.ribbons && Object.keys(c.ribbons).length > 0 && (
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              {["gold", "silver", "bronze", "blue", "purple", "pink", "green"].filter(r => c.ribbons[r]).map(r => (
                <span key={r} title={RIBBON_NAMES[r]} style={{ display: "inline-flex", alignItems: "center", gap: 1, fontSize: 11, fontWeight: 800, color: C.dim }}><Ribbon color={r} size={14} />{c.ribbons[r] > 1 ? `×${c.ribbons[r]}` : ""}</span>
              ))}
            </div>
          )}
          <div style={{ fontSize: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ color: stColor, fontWeight: 800 }}>{c.job && st === "working" ? jobLabel(c) : STATE_TEXT[st]}</span>
            {c.job && st !== "working" && <span style={{ color: C.dim }}>({jobLabel(c)})</span>}
            <span style={{ color: colorOf(c.owner) }}>{nameOf(c.owner)}</span>
            {nFriends > 0 && <span style={{ color: "#ff8fc4", fontWeight: 700 }}>{bestF ? `Best friend: ${bestF.name}` : `${nFriends} friend${nFriends === 1 ? "" : "s"}`}</span>}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
            <MiniBar value={c.hunger} color="#ffb347" title="hunger" />
            <MiniBar value={c.happy} color="#ff7aa8" title="happiness" />
            <MiniBar value={c.energy ?? 100} color="#6fd3ff" title="energy" />
            {product && <span title={makesGoods(c) ? `making ${ITEMS[product].name.toLowerCase()}` : c.away ? "away on a trip" : c.grow != null ? "a baby: makes goods once it's grown" : inMeadow(c) ? "no pen spot" : c.hunger < 10 ? "too hungry to make anything" : "too unhappy to make anything"} style={{ opacity: makesGoods(c) ? 1 : 0.3, display: "inline-flex" }}><ItemIcon kind={product} size={15} /></span>}
          </div>
          <SkillChips c={c} />
        </div>
        <span style={{ color: C.faint, fontSize: 12 }}>{open ? "less" : "more"}</span>
      </div>
      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {[["about", "About"], ["job", "Job & home"], ["friends", `Friends${nFriends ? ` · ${nFriends}` : ""}`], ["moves", "Moves"], ["looks", "Looks"]].map(([k, label]) => (
              <button key={k} data-ctab={k} onClick={() => setTab(k)} style={btn(tab === k, { padding: "5px 10px", fontSize: 12 })}>{label}</button>
            ))}
          </div>
          {tab === "about" && <>
            <HatRow c={c} world={world} W={W} myId={myId} />
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 10px", alignItems: "center", fontSize: 12 }}>
            <span>Hunger</span><Bar value={c.hunger} max={100} color="#ffb347" compact />
            <span>Happy</span><Bar value={c.happy} max={100} color="#ff7aa8" compact />
            <span>Energy</span><Bar value={c.energy ?? 100} max={100} color="#6fd3ff" compact />
          </div>
          {product && <MakingCard c={c} product={product} />}
          {c.job === "crafter" && WORKSHOPS[c.station] && world.workshops?.[c.station]?.level && <CraftingCard c={c} world={world} />}
          <div>
            <div style={sub}>Skills (grow by doing the job)</div>
            {SKILLS.map(s => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, marginTop: 3 }}>
                <span style={{ width: 52 }}>{SKILL_NAMES[s]}</span>
                <span style={{ display: "inline-flex", gap: 2 }}>
                  {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ width: 9, height: 9, borderRadius: 2, background: i < (c.skills[s] || 1) ? "#c9a7ff" : "rgba(255,255,255,0.1)" }} />)}
                </span>
                <span style={{ color: C.dim }}>{c.skills[s] || 1}{(c.skills[s] || 1) < 10 ? ` · ${Math.floor(((c.xp?.[s] || 0) / xpForNext(c.skills[s] || 1)) * 100)}% to next` : " · max"}</span>
              </div>
            ))}
          </div>
          </>}
          {tab === "looks" && <LooksTab c={c} world={world} W={W} myId={myId} ui={{ Portrait }} />}
          {tab === "moves" && <>
            <TrainerRow c={c} world={world} W={W} can={can} />
            <div style={{ fontSize: 12, color: C.dim }}>Talents: {typeCounts(c).map(({ type, n }) => TALENTS[type] && `${TALENTS[type].text} (+${Math.round(TALENTS[type].boost * n / 4 * 100)}%)`).filter(Boolean).join(" · ") || "none"}</div>
          <div>
            <div style={sub}>Moves <span style={{ color: C.faint, textTransform: "none", letterSpacing: 0 }}>(it brings 2 to every battle, picked from what its genes give it: 1 gene of a type = its 1st move, 2 = its 2nd too, 3 or 4 = its 3rd too. Its super is always its main type's{isPure(c) ? "; purebred, so it has Pure Power: its super hits 50% harder" : "; purebreds' supers hit 50% harder"})</span></div>
            <div style={{ marginTop: 6 }}><BattleCard c={c} world={world} /></div>
            {c.owner === String(myId) ? <div style={{ marginTop: 4 }}><Loadout ids={[c.id]} world={world} W={W} myId={myId} /></div> : null}
            <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 6 }}>
              {movesFor(c).map((m, k) => (
                <div key={k} style={{ fontSize: 12, opacity: m.open ? 1 : 0.45 }} title={MOVES[m.k].desc}>
                  <b>{MOVES[m.k].name}</b>{m.super && <b style={{ color: "#ffd65a" }}> · super{isPure(c) ? " · Pure Power" : ""}</b>} <span style={{ color: C.dim }}>{SPECIES[m.type]?.name}{m.open ? "" : ` · opens at Fight ${m.unlock}`}</span>
                  <span style={{ display: "block", fontSize: 11, color: C.faint }}>{MOVES[m.k].desc}</span>
                </div>
              ))}
            </div>
          </div>
          </>}
          {tab === "job" && <>
          <div>
            <div style={sub}>Job {!mine && <span style={{ color: C.faint }}>(only {nameOf(c.owner)} or someone it trusts can change this)</span>}</div>
            {c.grow != null && <div style={{ fontSize: 12, color: "#ffcf8a", marginTop: 4 }}>Too young to work. Grows up in about {clock(((1 - c.grow) * GROW_SECS) / growRate(c))}{stateOf(c) === "meadow" ? " once it has a pen spot (babies don't grow in the meadow)" : ", faster when it's fed and happy"}.</div>}
            {c.nest && <div style={{ fontSize: 12, color: "#ff9ac6", marginTop: 4 }}>Nesting in Hatchery {String(c.nest).replace(/\D/g, "")}. Back to work once the egg is laid.</div>}
            {c.grow == null && !c.nest && <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
              <button disabled={!can} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: null })} style={btn(!c.job, { padding: "6px 10px", fontSize: 12, opacity: mine ? 1 : 0.5 })}>None</button>
              {Object.entries(JOBS).filter(([id, j]) => !j.hidden || c.job === id).map(([id, j]) => {
                const blocked = (id === "crafter" && !built.length) || (id === "defender" && !world.buildings?.dummy) || (id === "maker" && !world.buildings?.station) || j.hidden;
                // jobs with limited spots show how many are free (and can't be picked when full)
                const cap = !blocked ? jobCap(world, id) : null, used = cap != null ? jobCount(world, id) : 0;
                const full = cap != null && used >= cap && c.job !== id, free = cap != null ? Math.max(0, cap - used) : 0;
                const where = CAPPED_JOBS[id]?.building;
                return (
                  <button key={id} data-job={id} disabled={!can || blocked || full}
                    title={j.hidden ? "Set from the Hatchery tab" : blocked ? (id === "defender" ? "Build the Training Dummy first (Buildings tab)" : id === "maker" ? "Build the Crafting Station first (Buildings tab)" : "Build a workshop first") : full ? `The ${where} is full (${used}/${cap}). Upgrade it in the Buildings tab for more spots.` : cap != null ? `${j.desc} (${used}/${cap} spots at the ${where} taken)` : j.desc}
                    onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: id })}
                    style={btn(c.job === id, { padding: "6px 10px", fontSize: 12, opacity: mine && !blocked && !full ? 1 : 0.45, display: "inline-flex", alignItems: "center", gap: 5 })}>
                    {j.name} <span style={{ color: c.job === id ? "rgba(26,19,0,0.6)" : C.faint }}>{c.skills[j.skill] || 1}</span>
                    {cap != null && (
                      <span data-spots style={{ fontSize: 10, fontWeight: 900, padding: "1px 6px", borderRadius: 999, lineHeight: 1.5,
                        background: c.job === id ? "rgba(26,19,0,0.18)" : full ? "rgba(255,120,120,0.16)" : "rgba(126,224,129,0.16)",
                        color: c.job === id ? "#1a1300" : full ? "#ff9a9a" : "#8ee69a" }}>
                        {c.job === id ? `${used}/${cap}` : full ? "full" : `${free} free`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>}
            {c.job === "crafter" && built.length > 1 && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11, color: C.dim }}>Works at:</span>
                {built.map(k => (
                  <button key={k} disabled={!can} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: "crafter", station: k })} style={btn(c.station === k, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 })}>
                    <ItemIcon kind={WORKSHOPS[k].makes} size={14} /> {WORKSHOPS[k].name}
                  </button>
                ))}
              </div>
            )}
            {c.job === "farmhand" && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11, color: C.dim }}>Plants:</span>
                {[["auto", "Auto (what you have less of)"], ["berry", "Berries"], ["carrot", "Carrots"]].map(([k, label]) => (
                  <button key={k} data-plant={k} disabled={!can} onClick={() => W.dispatch({ type: "set_plant", cid: c.id, plant: k })}
                    title={k === "auto" ? "Plants berries or carrots, whichever you have fewer of in storage" : `Always plants ${label.toLowerCase()}`}
                    style={btn((c.plant || "auto") === k, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 })}>
                    {k !== "auto" && <ItemIcon kind={k} size={14} />} {label}
                  </button>
                ))}
              </div>
            )}
            {c.job && <div style={{ fontSize: 11, color: C.dim, marginTop: 4 }}>{JOBS[c.job].desc}{c.job === "hauler" && !world.buildings?.stall ? " Needs the Market Stall." : ""}</div>}
            {c.job && (() => {
              const r = jobRate(world, c);
              if (!r) return null;
              return (
                <div style={{ fontSize: 12, marginTop: 4, color: "#c9a7ff", fontWeight: 700 }}>
                  {r.text ? `Right now it ${r.text}.` : `Right now it ${r.what} every ${clock(r.every)} (about ${Math.round(r.perHour)} an hour${r.coins ? `, ${Math.round(r.coins)} coins` : ""}) while working.`}
                  {stateOf(c) !== "working" && <span style={{ color: "#ffcf8a" }}> Not working at the moment: {STATE_TEXT[stateOf(c)]}.</span>}
                </div>
              );
            })()}
            {!built.length && <div style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>Crafter unlocks once you build a workshop.</div>}
          </div>
          <Housing c={c} world={world} W={W} mine={mine} myId={myId} nameOf={nameOf} />
          {onFollow && mine && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button disabled={!W.canAct} onClick={() => onFollow(c.id)} style={btn(c.follow === myId, { padding: "6px 10px", fontSize: 12 })}>
                {c.follow === myId ? "Stop following me" : "Follow me"}
              </button>
              <span style={{ fontSize: 11, color: C.dim }}>{c.follow ? "Followers take a break from their job." : "Your follower joins you on runs."}</span>
            </div>
          )}
          </>}
          {tab === "friends" && <FriendsTab c={c} world={world} W={W} can={can} />}
        </div>
      )}
    </Card>
  );
}

// Friends: who it's close to, who it's getting close to. Friendship happens on its own.
function FriendsTab({ c, world, W, can }) {
  const list = friendsOf(world, c);
  const grow = growing(world, c, 4);
  const [confirm, setConfirm] = useState(null);
  const lvlColor = ["", "#9fd8ff", "#c9a7ff", "#ff8fc4"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.5 }}>
        Friends happen on their own: creatures working the same job, or on the same team in the Wilds, an Expedition or the Gauntlet, grow closer.
        <b style={{ color: C.text }}> Friends do better together.</b> Its closest friend nearby gives it a boost (Pal +5%, Friend +10%, Best friend +20%):
        <span style={{ display: "block", marginTop: 4 }}>• <b style={{ color: C.text }}>Same job:</b> it works that much faster (more goods, more carrying, faster crafting).</span>
        <span style={{ display: "block" }}>• <b style={{ color: C.text }}>Same team in a fight:</b> it hits that much harder.</span>
        <span style={{ display: "block" }}>• <b style={{ color: C.text }}>Best friend at home:</b> it stays happier.</span>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12 }}>
        {[3, 2, 1].map(l => {
          const n = list.filter(x => x.lvl === l).length;
          return <span key={l} style={{ color: lvlColor[l], fontWeight: 800 }}>{LEVELS[l].name}s {n}/{LEVELS[l].max}</span>;
        })}
      </div>
      {list.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {list.map(({ c: o, lvl }) => (
            <div key={o.id} data-friend={o.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
              <Portrait species={o.species} traits={o.traits} size={30} />
              <span style={{ flex: 1 }}><b>{o.name}</b> <span style={{ color: lvlColor[lvl], fontWeight: 800 }}>{LEVELS[lvl].name}</span> <span style={{ color: C.faint }}>+{Math.round(LEVELS[lvl].bonus * 100)}% together</span></span>
              {can && (confirm === o.id
                ? <><button onClick={() => { W.dispatch({ type: "part_ways", cid: c.id, other: o.id }); setConfirm(null); }} style={btn(false, { padding: "3px 8px", fontSize: 11, color: C.bad })}>Yes, part ways</button>
                    <button onClick={() => setConfirm(null)} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Keep</button></>
                : <button onClick={() => setConfirm(o.id)} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Part ways</button>)}
            </div>
          ))}
        </div>
      ) : <div style={{ fontSize: 12, color: C.faint }}>No friends yet. Give it the same job as someone, or take them on a trip together.</div>}
      {grow.length > 0 && (
        <div>
          <div style={sub}>Getting closer</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
            {grow.map(({ c: o, next, frac, blocked }) => (
              <div key={o.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <Portrait species={o.species} traits={o.traits} size={24} />
                <span style={{ width: 90, fontWeight: 800 }}>{o.name}</span>
                <span style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${frac * 100}%`, background: "#ff8fc4" }} /></span>
                <span style={{ color: C.dim, width: 130, textAlign: "right" }}>{blocked ? `${next.name}, but ${blocked}` : `${Math.round(frac * 100)}% to ${next.name}`}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Pen spot + "Find a new home" for one creature.
function Housing({ c, world, W, mine, myId, nameOf }) {
  const [confirm, setConfirm] = useState(false);
  const full = housedCount(world) >= homeSpots(world);
  const starter = Object.values(world.starters || {}).includes(c.id);
  const price = rehomePrice(c);
  return (
    <div>
      <div style={sub}>Pen spot <span style={{ color: C.faint }}>({housedCount(world)}/{homeSpots(world)} used{hotelRooms(world) ? `, ${hotelRooms(world)} at the Hotel` : ""})</span></div>
      {c.housed ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: C.good, flex: 1 }}>Has a spot: eats from the trough, rests, works and makes goods.</span>
          <button disabled={!mine || !W.canAct} onClick={() => W.dispatch({ type: "house", cid: c.id, on: false })} style={btn(false, { padding: "5px 10px", fontSize: 12, opacity: mine ? 1 : 0.5 })}>Move to the meadow</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
          <span style={{ fontSize: 12, color: c.follow ? C.dim : "#ffcf8a" }}>
            {c.follow ? "No spot, but it's following someone, so it eats and tags along fine." : "Waiting in the meadow: still gets hungry and sad, can't reach the trough, doesn't work or make goods. Feed it by hand, give it a spot, or find it a new home."}
          </span>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <button disabled={!mine || !W.canAct || full} onClick={() => W.dispatch({ type: "house", cid: c.id })} style={btn(!full && mine, { padding: "5px 10px", fontSize: 12, opacity: mine && !full ? 1 : 0.5 })}>Give a pen spot</button>
            {full && <span style={{ fontSize: 11, color: C.dim }}>Pen full: build a spot (Buildings tab, {penPriceText(world)}) or move someone out.</span>}
          </div>
        </div>
      )}
      {c.owner === myId && !starter && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
          {!confirm && world.buildings?.sanctuary && c.grow == null && !c.away && !c.nest && (
            <button data-retire disabled={!W.canAct} onClick={() => W.dispatch({ type: "retire", cid: c.id })} title="Retire to the Sanctuary: frees its spot and leaves your lists. Bring it back any time from the Creatures tab."
              style={btn(false, { padding: "5px 10px", fontSize: 12, borderColor: "rgba(201,167,255,0.6)" })}>Retire to the Sanctuary</button>
          )}
          {!confirm
            ? <button disabled={!W.canAct} onClick={() => setConfirm(true)} style={btn(false, { padding: "5px 10px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 })}>Find a new home <CoinIcon size={12} /> +{price}</button>
            : <>
                <span style={{ fontSize: 12 }}>Say goodbye to {c.name} for {price} coins? It goes to a happy new home.</span>
                <button disabled={!W.canAct} onClick={() => { W.dispatch({ type: "rehome", cid: c.id }); setConfirm(false); }} style={btn(true, { padding: "5px 10px", fontSize: 12 })}>Yes, goodbye {c.name}</button>
                <button onClick={() => setConfirm(false)} style={btn(false, { padding: "5px 10px", fontSize: 12 })}>Keep</button>
              </>}
        </div>
      )}
      {c.owner === myId && !starter && !confirm && !c.away && (
        <div style={{ marginTop: 8 }}><GiveTo what="creature" c={c} world={world} W={W} myId={myId} nameOf={nameOf} style={(on, extra) => btn(on, { padding: "5px 10px", fontSize: 12, ...extra })} /></div>
      )}
      {starter && c.owner === myId && <div style={{ fontSize: 11, color: C.faint, marginTop: 6 }}>Starters stay on the farm forever.</div>}
    </div>
  );
}

// "Making pebbles · next one in 12 min" with a progress bar (species goods).
function MakingCard({ c, product }) {
  const on = makesGoods(c);
  const frac = Math.max(0, Math.min(1, c.made || 0));
  const rates = goodsRates(c);
  const mainRate = rates.find(r => r.type === c.species)?.rate || 1;
  const extra = rates.filter(r => r.type !== c.species);
  const rate = (c.happy / 100) * (c.traits.rare ? 2 : 1) * mainRate;   // items per PRODUCE_SECS
  const secsLeft = on && rate > 0 ? ((1 - frac) * PRODUCE_SECS) / rate : null;
  const name = ITEMS[product].name.toLowerCase();
  const why = c.away ? "away on a trip" : c.grow != null ? "still a baby" : inMeadow(c) ? "no pen spot" : c.hunger < 10 ? "too hungry" : `needs happiness 50+ (now ${Math.floor(c.happy)})`;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
      <ItemIcon kind={product} size={30} />
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontSize: 13, fontWeight: 800 }}>
          Making {name}
          <span style={{ fontWeight: 700, color: on ? C.good : "#ffcf8a", marginLeft: 6 }}>
            {on ? `next one in ${clock(secsLeft)}` : `paused: ${why}`}
          </span>
        </div>
        <Bar value={frac * 100} max={100} color={on ? ITEMS[product].color : "rgba(255,255,255,0.25)"} compact noWarn />
        <div style={{ fontSize: 11, color: C.dim }}>
          {on ? `About 1 every ${clock(PRODUCE_SECS / rate)} at this happiness${c.traits.rare ? " (golden: double speed)" : ""}${rates.length === 1 ? " (purebred: 50% faster)" : ""}. Happier = faster.` : inMeadow(c) ? "Creatures only make goods with a pen spot. Progress is kept." : "Progress is kept; it picks up again once it's happy and fed."}
        </div>
        {extra.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 11, color: C.dim }}>
            Also makes (half speed):
            {extra.map(r => PRODUCT_OF[r.type] && <span key={r.type} style={{ display: "inline-flex", alignItems: "center", gap: 3, color: C.text, fontWeight: 700 }}><ItemIcon kind={PRODUCT_OF[r.type]} size={14} />{ITEMS[PRODUCT_OF[r.type]].name.toLowerCase()} {Math.round(Math.min(1, (c.madeX || {})[r.type] || 0) * 100)}%</span>)}
          </div>
        )}
      </div>
    </div>
  );
}

// For Crafters: what their workshop is making and when the next one is done.
function CraftingCard({ c, world }) {
  const key = c.station, ws = WORKSHOPS[key], st = world.workshops[key];
  const cs = Object.values(world.creatures).filter(o => o.job === "crafter" && o.station === key && stateOf(o) === "working");
  const speed = cs.reduce((n, o) => n + skillFactor(o.skills.craft || 1) * (1 + friendBonus(o, cs.map(x => x.id))), 0) * wsSpeed(st.level);
  const ww = workshopWait(world, key), miss = ww && ww.why !== "off" ? ww.items : [];
  const frac = Math.max(0, Math.min(1, st.progress || 0));
  const status = st.on === false ? "workshop paused" : miss.length ? waitText(ww, ws.name) : stateOf(c) !== "working" ? STATE_TEXT[stateOf(c)] : speed > 0 ? `next one in ${clock(((1 - frac) * ws.secs) / speed)}` : "";
  const ok = st.on !== false && !miss.length && stateOf(c) === "working";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
      <ItemIcon kind={ws.makes} size={30} />
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontSize: 13, fontWeight: 800 }}>
          Crafting {ITEMS[ws.makes].name.toLowerCase()} at the {ws.name}
          <span style={{ fontWeight: 700, color: ok ? C.good : "#ffcf8a", marginLeft: 6 }}>{status}</span>
        </div>
        <Bar value={frac * 100} max={100} color={ok ? "#8ee06a" : "#ff9a5d"} compact noWarn />
        {cs.length > 1 && <div style={{ fontSize: 11, color: C.dim }}>Working with {cs.filter(o => o.id !== c.id).map(o => o.name).join(", ")}.</div>}
      </div>
    </div>
  );
}
export function clock(secs) {
  if (secs == null || !isFinite(secs)) return "—";
  const s = Math.max(0, Math.ceil(secs));
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  if (s >= 60) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  return `${s}s`;
}

// ── Forecast ──────────────────────────────────────────────────────────────────
// Runs the farm forward on a copy (same rules as the real thing) and shows
// where it ends up if nobody changes anything.
const HORIZONS = [[1800, "30 min"], [7200, "2 hours"], [8 * 3600, "8 hours"], [24 * 3600, "24 hours"]];
function Forecast({ world, now, setTab }) {
  const [secs, setSecs] = useState(1800);
  const bucket = Math.floor(now / 10000);                // refresh every 10 seconds
  const fc = useMemo(() => forecast(world, secs, now), [secs, bucket]); // eslint-disable-line react-hooks/exhaustive-deps
  const { sim, rep } = fc;
  const label = HORIZONS.find(h => h[0] === secs)[1];
  const cs0 = Object.values(world.creatures || {}), cs1 = cs0.map(c => sim.creatures[c.id]);
  const avg = (list, f) => list.length ? list.reduce((n, c) => n + f(c), 0) / list.length : 0;
  const happy0 = avg(cs0, c => c.happy), happy1 = avg(cs1, c => c.happy);
  const fed0 = avg(cs0, c => c.hunger), fed1 = avg(cs1, c => c.hunger);
  // only ones that should be making goods: not away on a trip, not babies (they don't make any yet), not in the meadow
  const noGoods = cs1.filter(c => c && !c.away && c.grow == null && !inMeadow(c) && !makesGoods(c));
  const sad = cs1.filter(c => c.happy < STOP_HAPPY && !inMeadow(c)), starving = cs1.filter(c => c.hunger < STOP_HUNGER && !inMeadow(c));   // meadow ones get their own warning
  const groomers = cs0.filter(c => c.job === "groomer");
  const trough0 = STORE_ITEMS.reduce((n, k) => n + (world.trough?.[k] || 0), 0), trough1 = STORE_ITEMS.reduce((n, k) => n + (sim.trough?.[k] || 0), 0);
  const coinsIn = rep.hauled + rep.autoSold + rep.contractCoins;
  // every item that moved or that you hold
  const keys = ITEM_KEYS.filter(k => (world.food?.[k] || 0) >= 1 || (sim.food?.[k] || 0) >= 1 || rep.produced[k] || rep.used[k] || rep.made[k]);
  const n = (v) => Math.round(v || 0);
  const flow = (k) => [
    ["gathered", n(rep.produced[k]) - n(rep.made[k])], ["made", n(rep.made[k])], ["used by workshops", -n(rep.used[k])],
    ["to the trough", -n(rep.toTrough[k])], ["eaten", -n(rep.eaten[k])], ["sold", -n(rep.sold[k])], ["contracts", -n(rep.delivered[k])], ["wasted (full)", -n(rep.wasted[k])],
  ].filter(([, v]) => v);
  const built = Object.keys(WORKSHOPS).filter(k => world.workshops?.[k]?.level);
  const verdict = [];
  const outHungry = cs1.filter(c => inMeadow(c) && c.hunger < STOP_HUNGER);
  if (outHungry.length) verdict.push({ bad: true, text: `${names(outHungry)} ${outHungry.length > 1 ? "are" : "is"} in the meadow with no pen spot and will be starving. Feed by hand, give a spot, or find a new home.`, tab: "creatures" });
  if (starving.length) verdict.push({ bad: true, text: `${names(starving)} will be too hungry to work. ${cs0.some(c => c.job === "feeder") ? "Your Feeder can't keep up, or storage runs out of food" : "Nobody is filling the trough: make someone a Feeder"}.`, tab: "creatures" });
  if (sad.length) verdict.push({ bad: true, text: `${names(sad)} will be too sad to work${groomers.length ? " (more Groomers, or better Care, would help)" : " (a Groomer would help)"}.`, tab: "creatures" });
  else if (noGoods.length) verdict.push({ text: `${names(noGoods)} will drop under ${PRODUCE_HAPPY} happiness or get hungry and stop making goods.`, tab: "creatures" });
  for (const k of built) {
    const b = rep.busy[k] || 0, wt = rep.waiting[k] || 0;
    if (wt > 0 && wt >= 0.25 * (b + wt)) {
      const miss = Object.keys(WORKSHOPS[k].needs).filter(x => (sim.food?.[x] || 0) < WORKSHOPS[k].needs[x] + (ITEMS[x].group === "food" ? FOOD_RESERVE : 0)).map(x => ITEMS[x].name.toLowerCase());
      verdict.push({ text: `The ${WORKSHOPS[k].name} will sit waiting ${Math.round((wt / (b + wt)) * 100)}% of the time${miss.length ? ` for ${miss.join(" and ")}` : ""}: supply can't keep up with your Crafters.`, tab: "workshops" });
    }
  }
  // the field, counting every Farmhand as if they're all working (resting ones still count)
  if (rep.fieldSecs > 0 && rep.foodPlots > 0) {
    const short = rep.untendedShort / rep.fieldSecs;
    if (short >= 0.5) verdict.push({ bad: true, text: `${Math.round(short)} of your ${rep.foodPlots} plots will have no Farmhand: add one, or swap in one with more Farm skill.`, tab: "jobs" });
    else if (rep.handRoom >= 2) verdict.push({ text: `Your Farmhands could look after ${rep.handRoom} more plots: there's room to buy more land.`, tab: "jobs" });
  }
  const wastedAny = Object.values(rep.wasted).some(v => v >= 1);
  if (wastedAny) verdict.push({ text: `Some goods will pile up past 2× the storage limit and be lost: ${world.buildings?.stall ? "your Haulers can't sell them fast enough (add a Hauler)" : "build the Market Stall so Haulers can sell the extra"}.`, tab: world.buildings?.stall ? "jobs" : "buildings" });
  if (!verdict.length) verdict.push({ good: true, text: "Everything keeps running smoothly for this long." });

  return (
    <>
      <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.dim, marginRight: 4 }}>If nothing changes, in</span>
        {HORIZONS.map(([v, l]) => <button key={v} onClick={() => setSecs(v)} style={btn(secs === v, { padding: "5px 10px", fontSize: 12 })}>{l}</button>)}
      </div>
      <Card title={`In ${label}`} fold="fc-verdict" summary={verdict[0]?.good ? "everything keeps running" : `${verdict.length} thing${verdict.length === 1 ? "" : "s"} to watch`}
        summaryColor={verdict[0]?.good ? C.good : verdict.some(v => v.bad) ? "#ff9aa8" : "#ffcf8a"}>
        {verdict.map((v, i) => (
          <button key={i} onClick={() => v.tab && setTab(v.tab)} style={{ textAlign: "left", padding: "8px 10px", borderRadius: 10, border: "none", cursor: v.tab ? "pointer" : "default", fontFamily: "inherit", fontSize: 13, fontWeight: 700,
            background: v.good ? "rgba(126,224,129,0.12)" : v.bad ? "rgba(255,93,115,0.15)" : "rgba(255,179,71,0.15)", color: v.good ? C.good : v.bad ? "#ff9aa8" : "#ffcf8a" }}>{v.text}</button>
        ))}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 4 }}>
          <Change label="coins earned" from={null} to={coinsIn} plus />
          <Change label="average happiness" from={happy0} to={happy1} />
          <Change label="average fullness" from={fed0} to={fed1} />
          <Change label="in the trough" from={trough0} to={trough1} />
        </div>
        {coinsIn > 0 && <div style={{ fontSize: 11, color: C.dim }}>Coins: {[rep.hauled && `${n(rep.hauled)} from your Hauler`, rep.autoSold && `${n(rep.autoSold)} from the stall selling extra`, rep.contractCoins && `${n(rep.contractCoins)} from contracts`].filter(Boolean).join(", ")}.</div>}
      </Card>
      <Card title="Creatures" fold="fc-creatures" summary={`${cs0.length} · happiness ${Math.round(happy0)}→${Math.round(happy1)}, fullness ${Math.round(fed0)}→${Math.round(fed1)}`}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {cs0.map(c => {
            const e = sim.creatures[c.id];
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <Portrait species={c.species} traits={c.traits} size={22} />
                <span style={{ width: 70, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
                <span style={{ width: 92, color: C.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.job ? jobLabel(c).replace("Crafter at the ", "") : "no job"}</span>
                <MoodArrow label="happy" a={c.happy} b={e.happy} color="#ff7aa8" />
                <MoodArrow label="fed" a={c.hunger} b={e.hunger} color="#ffb347" />
                <span style={{ color: stateOf(e) === "working" ? C.good : ["sad", "starving"].includes(stateOf(e)) ? C.bad : C.dim, whiteSpace: "nowrap" }}>{STATE_TEXT[stateOf(e)]}</span>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: C.dim }}>Happy 50+ makes goods; under 20 stops working. Hungry under 10 stops working.</div>
      </Card>
      <FarmForecast world={world} rep={rep} label={label} setTab={setTab} />
      {built.length > 0 && (
        <Card title="Workshops" fold="fc-workshops" summary={built.map(k => `${n(rep.made[WORKSHOPS[k].makes])} ${ITEMS[WORKSHOPS[k].makes].name.toLowerCase()}`).join(", ")}>
          {built.map(k => {
            const ws = WORKSHOPS[k], b = rep.busy[k] || 0, wt = rep.waiting[k] || 0, crew = cs0.some(c => c.job === "crafter" && c.station === k);
            return (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <ItemIcon kind={ws.makes} size={22} />
                <span style={{ flex: 1 }}><b>{ws.name}</b>: makes {n(rep.made[ws.makes])} {ITEMS[ws.makes].name.toLowerCase()}</span>
                {!crew ? <span style={{ color: C.faint }}>no Crafter</span>
                  : <span style={{ color: wt > b * 0.33 ? "#ffcf8a" : C.good }}>busy {Math.round((b / Math.max(1, b + wt)) * 100)}%{wt > 0 ? `, waiting ${Math.round((wt / Math.max(1, b + wt)) * 100)}%` : ""}</span>}
              </div>
            );
          })}
        </Card>
      )}
      <Card title="Storage" fold="fc-storage" summary={keys.length ? `${keys.length} thing${keys.length === 1 ? "" : "s"} change` : "nothing moves"}>
        {keys.length === 0 && <div style={{ fontSize: 12, color: C.faint }}>Nothing moves.</div>}
        {keys.map(k => {
          const a = Math.floor(world.food?.[k] || 0), b = Math.floor(sim.food?.[k] || 0), d = b - a, cap = capFor(world, k);
          return (
            <div key={k} style={{ display: "flex", flexDirection: "column", gap: 2, padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                <ItemIcon kind={k} size={20} />
                <span style={{ flex: 1, fontWeight: 800 }}>{ITEMS[k].name}</span>
                <span style={{ color: C.dim }}>{a} → <b style={{ color: C.text }}>{b}</b>/{cap}</span>
                <span style={{ minWidth: 48, textAlign: "right", fontWeight: 900, color: d > 0 ? C.good : d < 0 ? C.bad : C.faint }}>{d > 0 ? "+" : ""}{d}</span>
              </div>
              <div style={{ fontSize: 11, color: C.dim, paddingLeft: 28 }}>
                {flow(k).map(([l, v]) => `${v > 0 ? "+" : ""}${v} ${l}`).join(" · ") || "no change"}
              </div>
            </div>
          );
        })}
      </Card>
      <div style={{ fontSize: 11, color: C.faint }}>This runs the same rules the farm uses, on a copy, assuming nobody changes anything and no new creatures arrive. It updates every 10 seconds.</div>
    </>
  );
}
// Where the food and goods come from, and how the field is covered.
function FarmForecast({ world, rep, label, setTab }) {
  const src = rep.src || {};
  const list = (o) => Object.entries(o || {}).filter(([, n]) => n >= 1).map(([k, n]) => `${Math.round(n)} ${ITEMS[k].name.toLowerCase()}`).join(", ");
  const coinsOf = (o) => Object.entries(o || {}).reduce((a, [k, n]) => a + n * (ITEMS[k]?.price || 0), 0);
  const cs = Object.values(world.creatures || {});
  const foragers = cs.filter(c => c.job === "forager"), hands = cs.filter(c => c.job === "farmhand");
  const owned = world.plots?.length || 0, lures = (world.plots || []).filter(p => p && CROPS[p.kind]?.type !== "food").length;
  const covered = Math.min(owned - lures, hands.reduce((n, c) => n + farmhandShare(world, c).plots, 0));
  const untended = Math.max(0, owned - lures - covered);
  const rows = [
    ["Farmhands", hands.length, `${rep.harvests} harvests: ${list(src.farm) || "nothing"}`, coinsOf(src.farm)],
    ["Foragers", foragers.length, list(src.forage) || "nothing", coinsOf(src.forage)],
    ["Creature goods", null, list(src.goods) || "nothing", coinsOf(src.goods)],
    ["Workshops", null, list(src.craft) || "nothing", coinsOf(src.craft)],
  ];
  return (
    <Card title="Farm and gathering" fold="fc-farm" summary={`next ${label}`}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {rows.map(([name, n, what, coins]) => (
          <div key={name} style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 12 }}>
            <span style={{ width: 112, fontWeight: 800 }}>{name}{n != null ? <span style={{ color: C.dim, fontWeight: 700 }}> ({n})</span> : null}</span>
            <span style={{ flex: 1, color: C.dim }}>{what}</span>
            <span style={{ color: "#ffd65a", fontWeight: 800, whiteSpace: "nowrap" }}>{coins >= 1 ? `≈ ${Math.round(coins)} coins` : ""}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12, color: untended ? "#ffcf8a" : C.dim, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span>Field: {owned} plot{owned === 1 ? "" : "s"}{lures ? ` (${lures} with lure crops)` : ""}, Farmhands cover {covered}.</span>
        {untended > 0 && <span>{untended} food plot{untended > 1 ? "s" : ""} nobody looks after (ripe crops wait for you). A Farmhand or more Farm levels would help.</span>}
        {untended === 0 && hands.length > 0 && hands.some(c => farmhandShare(world, c).plots < plotsPerFarmhand(c)) && <button onClick={() => setTab("buildings")} style={btn(false, { padding: "3px 8px", fontSize: 11 })}>Farmhands have spare time: buy more land</button>}
      </div>
      <div style={{ fontSize: 11, color: C.faint }}>Coin values are what everything would sell for. Food also feeds your creatures and workshops.</div>
    </Card>
  );
}

function Change({ label, from, to, plus }) {
  const d = from == null ? to : to - from;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: 18, fontWeight: 900, color: plus ? "#ffd65a" : d > 0.5 ? C.good : d < -0.5 ? C.bad : C.text }}>
        {from == null ? `+${Math.round(to)}` : `${Math.round(from)} → ${Math.round(to)}`}
      </span>
      <span style={{ fontSize: 11, color: C.dim }}>{label}</span>
    </div>
  );
}
function MoodArrow({ label, a, b, color }) {
  return (
    <span title={label} style={{ display: "inline-flex", alignItems: "center", gap: 3, width: 96 }}>
      <span style={{ width: 34, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden", display: "inline-block" }}>
        <span style={{ display: "block", height: "100%", width: `${Math.max(0, Math.min(100, b))}%`, background: b < 20 ? C.bad : color }} />
      </span>
      <span style={{ color: b < a - 2 ? C.bad : b > a + 2 ? C.good : C.dim, fontWeight: 700 }}>{Math.round(a)}→{Math.round(b)}</span>
    </span>
  );
}

// ── Hatchery ──────────────────────────────────────────────────────────────────
// Make an egg from two creatures (both nest until it's laid, then the better
// carer keeps it warm), or hatch a wild egg from the Wilds.
export function EggIcon({ rarity = "common", size = 18 }) {
  return <Canvas size={size} deps={[rarity, size]} draw={(ctx, s) => drawEgg(ctx, s / 2, s * 0.94, s * 0.4, rarity, 0, 0)} />;
}
// What an egg costs: you pay for the egg you actually get, so with several possible
// rarities it lists each one with its chance (and you need enough for the priciest).
export function EggCostList({ preview, world, big = false }) {
  const order = Object.keys(RARITY_INFO);
  const by = {};
  for (const o of preview || []) by[o.rarity] = (by[o.rarity] || 0) + o.chance;
  const rs = Object.keys(by).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (!rs.length) return null;
  const worst = rs[rs.length - 1], fs = big ? 13 : 12;
  const row = (r) => (
    <div key={r} data-egg-cost={r} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: fs }}>
      {rs.length > 1 && <span style={{ minWidth: 34, textAlign: "right", fontWeight: 900 }}>{Math.max(1, Math.round(by[r] * 100))}%</span>}
      <b style={{ color: RARITY_INFO[r].color }}>{RARITY_INFO[r].name} egg</b>
      <span style={{ color: C.dim }}>costs</span>
      {RARITY_INFO[r].coins > 0 && <span style={{ color: (world.coins || 0) >= RARITY_INFO[r].coins ? "#ffd65a" : C.bad, fontWeight: 800 }}>{RARITY_INFO[r].coins} coins</span>}
      <CostChips cost={RARITY_INFO[r].cost} world={world} />
    </div>
  );
  return (
    <div data-egg-costs style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: big ? "center" : "flex-start" }}>
      {rs.length > 1 && <div style={{ fontSize: fs, fontWeight: 800 }}>You only pay for the egg you get:</div>}
      {rs.map(row)}
      {rs.length > 1 && <div style={{ fontSize: 11, color: C.dim }}>You need enough for the {RARITY_INFO[worst].name.toLowerCase()} one, just in case it's that.</div>}
    </div>
  );
}
function CostChips({ cost, world }) {
  return (
    <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {Object.entries(cost).map(([k, n]) => {
        const ok = (world.food?.[k] || 0) >= n;
        return <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 2, color: ok ? C.text : C.bad, fontWeight: 800, fontSize: 12 }}><ItemIcon kind={k} size={14} />{n}</span>;
      })}
    </span>
  );
}
function Hatchery({ world, W, myId, now, nameOf }) {
  const hs = world.hatcheries || [];
  const cs = Object.values(world.creatures || {});
  const n = hs.length, next = n < HATCHERY_MAX ? hatcheryCost(n) : null;
  const canBuild = next && W.canAct && (world.coins || 0) >= next.coins && (!next.brick || (world.food?.brick || 0) >= next.brick);
  const dex = Object.keys(world.dex || {});
  // "Suggest a pair" looks at every pair on the farm, so work it out once for all the
  // hatcheries, and only again when something it depends on changes (not every frame).
  const sugKey = hs.some(h => !h.egg)
    ? `${cs.map(c => `${c.id}${c.housed ? 1 : 0}${c.nest ? 1 : 0}${c.grow != null ? 1 : 0}${c.away ? 1 : 0}${c.owner}`).join()}|${hs.map(h => h.egg?.id || "").join()}|${Object.keys(world.stickers || {}).length}|${Math.floor((world.coins || 0) / 25)}|${Math.floor(now / 15000)}`
    : "";
  const sugInfo = useMemo(() => (sugKey ? suggestInfo(world, myId) : null), [sugKey, myId]);   // eslint-disable-line react-hooks/exhaustive-deps
  const sug = sugInfo?.best ? sugInfo.best : sugInfo ? { why: sugInfo.why } : null;
  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>
        Pick two creatures to make an egg. They nest together (no work) until it's laid, then the one with the better Care keeps it warm as its Carer.
        Babies get 2 of each parent's 4 genes: two purebreds always make a half-and-half baby, and the type with the most genes decides how it looks and what it does.
        Babies need a pen spot to grow up, and grow faster when fed and happy.
      </div>
      {hs.map((h, i) => <HatcheryCard key={h.id} h={h} i={i} world={world} W={W} myId={myId} cs={cs} sug={sug} />)}
      {(world.eggs || []).length > 0 && (
        <Card title={`Wild eggs · ${world.eggs.length}`}>
          {world.eggs.map(e => {
            const free = hs.find(h => !h.egg);
            return (
              <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <EggIcon rarity={e.rarity} size={28} />
                <span style={{ flex: 1 }}><b style={{ color: RARITY_INFO[e.rarity].color }}>{RARITY_INFO[e.rarity].name}</b> wild egg · hatches in about {clock(RARITY_INFO[e.rarity].hatch)} with a Care 1 Carer</span>
                {e.by && <span style={{ fontSize: 11, color: C.dim }}>{e.by === myId ? "yours" : `${nameOf?.(e.by) || "partner"}'s`}</span>}
                {(e.by || myId) === myId && <GiveTo what="egg" eid={e.id} world={world} W={W} myId={myId} nameOf={nameOf} style={(on, extra) => btn(on, { padding: "4px 8px", fontSize: 11, ...extra })} label={(n) => `Give to ${n}`} />}
                <button disabled={!free || !W.canAct || !roomForBaby(world)} onClick={() => W.dispatch({ type: "place_egg", hid: free.id, eid: e.id })} style={btn(!!free && roomForBaby(world), { padding: "4px 10px", fontSize: 12 })}>{!free ? "All Hatcheries busy" : !roomForBaby(world) ? "Needs a free pen spot" : "Put in a Hatchery"}</button>
              </div>
            );
          })}
        </Card>
      )}
      <Card title={n ? "More Hatcheries" : "Build a Hatchery"}>
        {next ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 12 }}>
            <span style={{ flex: 1 }}>Each Hatchery holds one egg at a time ({n}/{HATCHERY_MAX} built).</span>
            <span style={{ color: (world.coins || 0) >= next.coins ? "#ffd65a" : C.bad, fontWeight: 800 }}>{next.coins} coins</span>
            {next.brick && <CostChips cost={{ brick: next.brick }} world={world} />}
            <button disabled={!canBuild} onClick={() => W.dispatch({ type: "build_hatchery" })} style={btn(!!canBuild, { padding: "6px 12px" })}>Build</button>
          </div>
        ) : <div style={{ fontSize: 12, color: C.dim }}>You've built every Hatchery ({HATCHERY_MAX}).</div>}
      </Card>
      {dex.length > 0 && (
        <Card title={`Creaturedex · ${dex.length} mix${dex.length > 1 ? "es" : ""} hatched`}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {dex.map(k => <span key={k} style={{ fontSize: 11, padding: "3px 8px", borderRadius: 8, background: "rgba(255,255,255,0.06)" }}>{k.split("+").map(t => SPECIES[t]?.name || t).join(" + ")} <span style={{ color: C.dim }}>×{world.dex[k]}</span></span>)}
          </div>
        </Card>
      )}
    </>
  );
}
function HatcheryCard({ h, i, world, W, myId, cs, sug }) {
  const [pick, setPick] = useState([]);           // chosen parents (ids)
  const [lead, setLead] = useState(null);         // Nursery Garden: which type leads the baby
  const [carerPick, setCarerPick] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [listOpen, setListOpen] = useState(false);   // the full creature list stays tucked away until you ask for it
  const e = h.egg;
  const grown = cs.filter(c => canManage(c, myId) && c.grow == null && !c.away);
  // parents: any housed grown-up on the farm, as long as one of the two is yours
  const parents = cs.filter(c => c.grow == null && !c.away && c.housed && !c.nest);
  const A = world.creatures[pick[0]], B = world.creatures[pick[1]];
  const toggle = (id) => setPick(p => {
    const next = p.includes(id) ? p.filter(x => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id];
    if (next.length === 2 && !p.includes(id)) setListOpen(false);              // two picked: tuck the list away again
    return next;
  });
  const chip = (c, on, onClick, extra) => (
    <button key={c.id} onClick={onClick} disabled={!W.canAct} style={btn(on, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5 })}>
      <Portrait species={c.species} traits={c.traits} size={20} /> {c.name}{extra ? <span style={{ color: on ? "#3a2a00" : C.dim }}>{extra}</span> : null}
    </button>
  );
  let body;
  if (!e) {
    const leadTypes = A && B && world.buildings?.nursery ? [...new Set([...typesOf(A), ...typesOf(B)])] : [];
    const myLead = leadTypes.includes(lead) ? lead : null;
    const preview = A && B ? eggPreview(A, B, myLead) : null;
    const rarities = preview ? [...new Set(preview.map(o => o.rarity))] : [];
    const oneMine = A && B && (canManage(A, myId) || canManage(B, myId));
    const room = roomForBaby(world);
    const afford = preview && oneMine && room && preview.every(o => canAfford(world, o.rarity));
    body = (
      <>
        {sug && world.creatures[sug.a] && world.creatures[sug.b] && !world.creatures[sug.a].nest && !world.creatures[sug.b].nest && ((
          <button onClick={() => { setPick([sug.a, sug.b]); setListOpen(false); }} style={btn(false, { alignSelf: "flex-start", padding: "5px 10px", fontSize: 12, background: "rgba(255,138,184,0.18)", border: "1px solid #ff8ab8" })}>
            Suggest a pair for a new sticker ({Math.round(sug.chance * 100)}%)
          </button>
        ))}
        {sug?.why && <div data-sug-why style={{ fontSize: 11, color: C.dim, padding: "4px 8px", borderRadius: 8, border: "1px dashed rgba(255,138,184,0.4)" }}>No sticker suggestion right now. {SUGGEST_WHY[sug.why]}</div>}
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <button data-pickparents onClick={() => setListOpen(v => !v)} disabled={!parents.length} style={btn(listOpen, { padding: "5px 10px", fontSize: 12 })}>
            {listOpen ? "Hide the list" : `Pick parents yourself (${parents.length})`}
          </button>
          {pick.length > 0 && <span style={{ fontSize: 12, color: C.dim }}>Picked:</span>}
          {pick.map(id => world.creatures[id]).filter(Boolean).map(c => chip(c, true, () => toggle(c.id), " ×"))}
          {pick.length > 0 && <button onClick={() => setPick([])} style={btn(false, { padding: "4px 8px", fontSize: 11 })}>Clear</button>}
        </div>
        {!pick.length && !listOpen && <div style={{ fontSize: 12, color: C.dim }}>Empty. Use a suggestion, or pick two parents yourself. At least one has to be yours (or trust you).</div>}
        {listOpen && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
            <div style={{ fontSize: 11, color: C.dim }}>Tap two (favorites first). Any housed grown-up on the farm can be a parent, as long as one of the two is yours.</div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxHeight: 220, overflowY: "auto" }}>
              {favFirst([...parents].sort((a, b) => a.species.localeCompare(b.species) || (a.name || "").localeCompare(b.name || "")), favsOf(world, myId))
                .map(c => chip(c, pick.includes(c.id), () => toggle(c.id), ` ${typeCounts(c).length > 1 ? typeCounts(c).length + " types" : ""}`))}
            </div>
          </div>
        )}
        {!parents.length && <span style={{ fontSize: 12, color: C.faint }}>Nobody free to be a parent right now.</span>}
        {preview && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
            {leadTypes.length > 1 && (
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                <span style={{ fontWeight: 800 }}>Nursery Garden · lead type:</span>
                <button onClick={() => setLead(null)} style={btn(!myLead, { padding: "3px 8px", fontSize: 11 })}>Leave it to chance</button>
                {leadTypes.map(t => <button key={t} data-lead={t} onClick={() => setLead(t)} style={btn(myLead === t, { padding: "3px 8px", fontSize: 11 })}>{SPECIES[t].name}</button>)}
              </div>
            )}
            <div style={{ fontSize: 12, fontWeight: 800 }}>{A.name} + {B.name} could make:{myLead ? <span style={{ color: "#c9a7ff" }}> (led by {SPECIES[myLead].name}: it'll look, work and fight like one)</span> : ""}</div>
            {preview.slice(0, 6).map((o, k) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <span style={{ width: 38, textAlign: "right", fontWeight: 900 }}>{Math.round(o.chance * 100)}%</span>
                <span style={{ flex: 1 }}>{o.types.length === 1 ? `purebred ${SPECIES[o.types[0]].name}` : o.types.map(t => `${SPECIES[t].name} ×${o.counts[t]}`).join(" · ")}</span>
                {isNewSticker(world, o.types) && <span style={{ fontSize: 10, fontWeight: 900, padding: "1px 6px", borderRadius: 6, background: "#ff8ab8", color: "#3a0020" }}>NEW STICKER</span>}
                <span style={{ color: RARITY_INFO[o.rarity].color, fontWeight: 800 }}>{RARITY_INFO[o.rarity].name}</span>
              </div>
            ))}
            {preview.length > 6 && <div style={{ fontSize: 11, color: C.dim }}>…and {preview.length - 6} rarer mixes</div>}
            <div style={{ fontSize: 11, color: C.dim }}>Skills: about the average of the parents, with a small chance of +1 (a good Carer helps). Gold parents raise the chance of a golden baby.</div>
            <EggCostList preview={preview} world={world} />
            <div style={{ fontSize: 11, color: C.dim }}>Laying takes {rarities.map(r => clock(RARITY_INFO[r].lay)).join(" to ")}, hatching {rarities.map(r => clock(RARITY_INFO[r].hatch)).join(" to ")} (faster with a high-Care Carer).</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button disabled={!afford || !W.canAct} onClick={() => { W.dispatch({ type: "make_egg", hid: h.id, a: A.id, b: B.id, repeat, lead: myLead, r: Math.random() }); setPick([]); setLead(null); }} style={btn(!!afford, { padding: "6px 14px" })}>{afford ? "Make an egg" : !oneMine ? "One parent has to be yours" : !room ? "Build a pen spot for the baby first" : "Not enough coins, food or goods"}</button>
              <button onClick={() => setRepeat(v => !v)} title="When the egg hatches, these two start the next one by themselves (if they're free and you can pay)" style={btn(repeat, { padding: "4px 9px", fontSize: 11 })}>{repeat ? "Repeat this pairing: on" : "Repeat this pairing: off"}</button>
            </div>
          </div>
        )}
      </>
    );
  } else if (e.stage === "laying") {
    const pa = world.creatures[e.a], pb = world.creatures[e.b];
    const both = pa && pb && stateOf(pa) === "nesting" && stateOf(pb) === "nesting";
    const waitOn = [pa, pb].filter(c => c && stateOf(c) !== "nesting");
    body = (
      <>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
          {pa && <Portrait species={pa.species} traits={pa.traits} size={30} />}{pb && <Portrait species={pb.species} traits={pb.traits} size={30} />}
          <span style={{ flex: 1 }}><b>{pa?.name}</b> and <b>{pb?.name}</b> are nesting. <span style={{ color: RARITY_INFO[e.rarity].color, fontWeight: 800 }}>{RARITY_INFO[e.rarity].name}</span> egg on the way.</span>
        </div>
        <Bar value={(e.progress || 0) * 100} max={100} color="#ff8ab8" compact />
        <div style={{ fontSize: 12, color: both ? C.dim : "#ffcf8a" }}>{both ? `Laid in about ${clock((1 - (e.progress || 0)) * RARITY_INFO[e.rarity].lay)}.` : `Paused: ${waitOn.map(c => `${c.name} is ${STATE_TEXT[stateOf(c)]}`).join(", ")}.`}</div>
        <button disabled={!W.canAct} onClick={() => W.dispatch({ type: "cancel_egg", hid: h.id })} style={btn(false, { alignSelf: "flex-start", padding: "4px 10px", fontSize: 11 })}>Call it off (you get everything back)</button>
      </>
    );
  } else {
    const carers = cs.filter(c => c.job === "carer" && c.station === h.id);
    const working = carers.filter(c => stateOf(c) === "working");
    const care = working.length ? Math.max(...working.map(c => c.skills?.care || 1)) : 0;
    body = (
      <>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
          <EggIcon rarity={e.rarity} size={40} />
          <span style={{ flex: 1 }}>
            <b style={{ color: RARITY_INFO[e.rarity].color }}>{RARITY_INFO[e.rarity].name}</b> {e.wild ? "wild egg" : "egg"}
            <span style={{ display: "block", color: C.dim }}>{working.length ? `Hatches in about ${clock(((1 - (e.progress || 0)) * RARITY_INFO[e.rarity].hatch) / skillFactor(care) / hatcherySpeed(h.level))}` : carers.length ? `Paused: ${carers[0].name} is ${STATE_TEXT[stateOf(carers[0])]}` : "Needs a Carer to keep it warm"}</span>
          </span>
        </div>
        <Bar value={(e.progress || 0) * 100} max={100} color={RARITY_INFO[e.rarity].color} compact />
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 12 }}>
          <span>Carer:</span>
          {carers.length ? carers.map(c => <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 800 }}><Portrait species={c.species} traits={c.traits} size={22} />{c.name} <span style={{ color: C.dim }}>Care {c.skills?.care || 1}</span></span>) : <span style={{ color: "#ffcf8a" }}>nobody</span>}
          <button onClick={() => setCarerPick(v => !v)} style={btn(carerPick, { padding: "3px 8px", fontSize: 11 })}>{carers.length ? "Change" : "Choose a Carer"}</button>
        </div>
        {carerPick && (
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {grown.filter(c => !c.nest && !(c.job === "carer" && c.station === h.id)).sort((x, y) => (y.skills?.care || 1) - (x.skills?.care || 1))
              .map(c => chip(c, false, () => { W.dispatch({ type: "set_carer", hid: h.id, cid: c.id }); setCarerPick(false); }, ` Care ${c.skills?.care || 1}`))}
          </div>
        )}
      </>
    );
  }
  const lvl = h.level || 1, up = hatcheryUpgrade(lvl);
  const canUp = up && W.canAct && (world.coins || 0) >= up.coins && Object.entries(up.goods).every(([k, n]) => (world.food?.[k] || 0) >= n);
  return (
    <Card title={`Hatchery ${i + 1} · level ${lvl}${lvl > 1 ? ` (hatches ${Math.round((hatcherySpeed(lvl) - 1) * 100)}% faster)` : ""}`}>
      {body}
      {e && e.a && (
        <button onClick={() => W.dispatch({ type: "egg_repeat", hid: h.id, on: !h.repeat })} disabled={!W.canAct} title="When this egg hatches, the same two parents start the next one by themselves (if they're free and you can pay)"
          style={btn(!!h.repeat, { alignSelf: "flex-start", padding: "3px 8px", fontSize: 11 })}>{h.repeat ? "Repeat this pairing: on" : "Repeat this pairing: off"}</button>
      )}
      {up && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 11, color: C.dim, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 6 }}>
          <span>Level {lvl + 1}: hatches {Math.round((hatcherySpeed(lvl + 1) - 1) * 100)}% faster</span>
          <span style={{ color: (world.coins || 0) >= up.coins ? "#ffd65a" : C.bad, fontWeight: 800 }}>{up.coins} coins</span>
          <CostChips cost={up.goods} world={world} />
          <button disabled={!canUp} onClick={() => W.dispatch({ type: "upgrade_hatchery", hid: h.id })} style={btn(!!canUp, { padding: "3px 10px", fontSize: 11 })}>Upgrade</button>
        </div>
      )}
    </Card>
  );
}

// ── Workshops ─────────────────────────────────────────────────────────────────
function Workshops({ world, W, myId }) {
  const [adding, setAdding] = useState(null);           // which workshop's crafter picker is open
  const coins = world.coins || 0;
  const cs = Object.values(world.creatures || {});
  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>Workshops turn goods into better goods. A Crafter works there all day; you can also help by hand in Walk mode. Higher Craft skill and workshop level = faster.</div>
      {Object.entries(WORKSHOPS).map(([key, ws]) => {
        const st = world.workshops?.[key];
        const lvl = st?.level || 0;
        const up = nextWorkshop(world, key);
        const crafters = cs.filter(c => c.job === "crafter" && c.station === key);
        const working = crafters.filter(c => stateOf(c) === "working");
        const speed = working.reduce((n, c) => n + skillFactor(c.skills.craft || 1) * (1 + friendBonus(c, working.map(x => x.id))), 0) * wsSpeed(lvl);
        const perItem = speed > 0 ? ws.secs / speed : null;
        const ww = workshopWait(world, key), miss = ww && (ww.why === "storage" || ww.why === "hauler") ? ww.items : [];
        const affordable = up && coins >= up.cost && hasGoods(world, up.goods);
        const candidates = cs.filter(c => canManage(c, myId) && !(c.job === "crafter" && c.station === key));
        return (
          <Card key={key} accent={lvl ? undefined : "rgba(255,255,255,0.06)"} data={key}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: "rgba(255,255,255,0.06)", display: "grid", placeItems: "center", opacity: lvl ? 1 : 0.5 }}><ItemIcon kind={ws.makes} size={32} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 900 }}>{ws.name} <span style={{ color: C.dim, fontSize: 12 }}>{lvl ? `level ${lvl}/5` : "not built"}</span></div>
                <Recipe world={world} ws={ws} />
              </div>
              {up
                ? <button disabled={!W.canAct || !affordable} onClick={() => W.dispatch({ type: "ws_build", key })} style={btn(affordable, { opacity: affordable ? 1 : 0.5, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap" })}>
                    {lvl ? "Upgrade" : "Build"} <Cost world={world} cost={up.cost} goods={up.goods} />
                  </button>
                : <span style={{ color: C.good, fontWeight: 800, fontSize: 12 }}>MAX</span>}
            </div>
            {lvl > 0 && (
              <>
                <Bar value={(st.progress || 0) * 100} max={100} color={st.stalled ? "#ff9a5d" : "#8ee06a"} compact noWarn />
                <div style={{ fontSize: 12, color: st.on === false ? C.dim : miss.length ? "#ffcf8a" : C.dim }}>
                  {st.on === false ? "Paused." :
                    miss.length ? `${waitText(ww, ws.name).replace(/^w/, "W")}.` :
                    perItem ? `One ${ITEMS[ws.makes].name.toLowerCase().replace(/s$/, "")} every ${perItem >= 60 ? `${Math.round(perItem / 60)} min` : `${Math.round(perItem)}s`}${up ? ` · level ${up.level} makes it ${Math.round((wsSpeed(up.level) / wsSpeed(lvl) - 1) * 100)}% faster` : ""}.` :
                    crafters.length ? "Your Crafter is taking a break." : "No Crafter — nothing gets made unless you help by hand."}
                </div>
                <div data-ws-stock style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 11, color: C.dim }}>
                  <span>Materials here (Haulers bring them, up to {STOCK_CRAFTS} crafts' worth):</span>
                  {Object.entries(ws.needs).map(([k, n]) => (
                    <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, color: (stockOf(st)[k] || 0) >= n ? C.text : "#ffcf8a" }}>
                      <ItemIcon kind={k} size={13} />{Math.floor(stockOf(st)[k] || 0)}/{n * STOCK_CRAFTS}
                    </span>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
                  <span style={{ color: C.dim }}>Crafters:</span>
                  {crafters.length === 0 && <span style={{ color: C.faint }}>none</span>}
                  {crafters.map(c => (
                    <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 8, background: "rgba(255,255,255,0.06)" }}>
                      {c.name} <span style={{ color: C.faint }}>Craft {c.skills.craft || 1}</span>
                      {stateOf(c) !== "working" && <span style={{ color: "#ffcf8a" }}>({STATE_TEXT[stateOf(c)]})</span>}
                      {canManage(c, myId) && <button disabled={!W.canAct} onClick={() => W.dispatch({ type: "set_job", cid: c.id, job: null })} style={{ ...btn(false, { padding: "0 6px", fontSize: 11 }) }}>x</button>}
                    </span>
                  ))}
                  {candidates.length > 0 && <button disabled={!W.canAct} onClick={() => setAdding(a => (a === key ? null : key))} style={btn(adding === key, { padding: "4px 10px", fontSize: 12 })}>+ add a crafter</button>}
                  <span style={{ flex: 1 }} />
                  <button disabled={!W.canAct} onClick={() => W.dispatch({ type: "ws_toggle", key })} style={btn(false, { padding: "4px 10px", fontSize: 12 })}>{st.on === false ? "Start" : "Pause"}</button>
                </div>
                {adding === key && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.03)" }}>
                    <span style={{ fontSize: 11, color: C.dim, width: "100%" }}>Pick a crafter (best Craft first):</span>
                    {candidates.slice().sort((a, b) => (b.skills.craft || 1) - (a.skills.craft || 1)).map(c => (
                      <button key={c.id} disabled={!W.canAct} onClick={() => { W.dispatch({ type: "set_job", cid: c.id, job: "crafter", station: key }); setAdding(null); }}
                        style={btn(false, { padding: "3px 10px 3px 4px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 })}>
                        <Portrait species={c.species} traits={c.traits} size={22} />
                        {c.name} <span style={{ color: "#c9a7ff" }}>Craft {c.skills.craft || 1}</span>
                        {c.job && <span style={{ color: C.faint, fontWeight: 700 }}>· {jobLabel(c)}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </Card>
        );
      })}
    </>
  );
}
function Recipe({ world, ws }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", fontSize: 12, marginTop: 2 }}>
      {Object.entries(ws.needs).map(([k, n], i) => {
        const have = Math.floor(world.food?.[k] || 0), food = ITEMS[k].group === "food";
        return (
          <React.Fragment key={k}>
            {i > 0 && <span style={{ color: C.faint }}>+</span>}
            <span title={`${ITEMS[k].name}: you have ${have}${food ? ` (the last ${FOOD_RESERVE} are saved for your creatures)` : ""}`} style={{ display: "inline-flex", alignItems: "center", gap: 2, color: usable(world, k) >= n ? C.text : "#ff9aa8" }}>{n}<ItemIcon kind={k} size={16} /></span>
          </React.Fragment>
        );
      })}
      <span style={{ color: C.faint, margin: "0 2px" }}>makes</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>1<ItemIcon kind={ws.makes} size={16} /> {ITEMS[ws.makes].name}</span>
      <span style={{ color: C.faint }}>· {Math.round(ws.secs / 60)} min at Craft 1{Object.keys(ws.needs).some(k => ITEMS[k].group === "food") ? ` · leaves ${FOOD_RESERVE} for your creatures` : ""}</span>
    </div>
  );
}

// ── Market ────────────────────────────────────────────────────────────────────
function Market({ world, W, now }) {
  const contracts = world.contracts || [];
  const built = new Set(Object.keys(WORKSHOPS).filter(k => world.workshops?.[k]?.level).map(k => WORKSHOPS[k].makes));
  const show = (k) => ITEMS[k].group !== "made" || built.has(k) || (world.food?.[k] || 0) >= 1;
  const hauler = Object.values(world.creatures || {}).some(c => c.job === "hauler");
  return (
    <>
      <Card title="Contracts board">
        {contracts.length === 0 && <div style={{ fontSize: 13, color: C.dim }}>No contracts right now. A new one gets posted every 20 minutes or so (up to {CONTRACT_MAX}).</div>}
        {contracts.map(ct => {
          const have = Math.floor(world.food?.[ct.item] || 0);
          const need = ct.n - ct.got;
          const value = Math.round(ct.n * priceOf(world, ct.item));
          return (
            <div key={ct.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
              <ItemIcon kind={ct.item} size={30} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 900, fontSize: 14 }}>{ct.n} {ITEMS[ct.item].name.toLowerCase()} <span style={{ color: "#ffd65a" }}>· pays {ct.reward}</span></div>
                <div style={{ fontSize: 11, color: C.dim }}>{ct.got}/{ct.n} delivered · ends in {timeLeft(ct.until - now)} · selling them would get about {value}</div>
                <Bar value={ct.got} max={ct.n} color="#ffd65a" compact noWarn />
              </div>
              <button disabled={!W.canAct || have < 1} onClick={() => W.dispatch({ type: "deliver", id: ct.id })} style={btn(have >= need, { opacity: have ? 1 : 0.5, whiteSpace: "nowrap" })}>
                Deliver {Math.min(have, need)}
              </button>
            </div>
          );
        })}
        <div style={{ fontSize: 11, color: C.dim }}>Haulers fill contracts automatically, using only what is above your keep amount (never "hands off" items). Partial deliveries count.</div>
      </Card>
      <Card title="Prices">
        <div style={{ fontSize: 11, color: C.dim }}>
          Prices are fixed. Buying costs double the selling price (workshop goods and wild crystals can't be bought).
          {" "}{hauler ? "Your Hauler sells anything above its keep amount and leaves \"hands off\" items alone." : "A Hauler can do the selling for you, using the keep amounts below."}
        </div>
        {ITEM_GROUPS.map(([g, label]) => {
          const keys = ITEM_KEYS.filter(k => ITEMS[k].group === g && show(k));
          if (!keys.length) return null;
          return (
            <div key={g} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={sub}>{label}</div>
              {keys.map(k => <PriceRow key={k} k={k} world={world} W={W} now={now} />)}
            </div>
          );
        })}
      </Card>
    </>
  );
}
function PriceRow({ k, world, W, now }) {
  const have = Math.floor(world.food?.[k] || 0);
  const price = priceOf(world, k);
  const keep = world.keep?.[k];
  const buyP = buyPriceOf(world, k);
  const room = Math.floor(capFor(world, k) - have);
  const step = ITEMS[k].group === "made" ? 5 : 10;
  const setKeep = (v) => W.dispatch({ type: "set_keep", kind: k, keep: v });
  return (
    <div data-item={k} style={{ padding: 8, borderRadius: 10, background: "rgba(255,255,255,0.03)", display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ItemIcon kind={k} size={24} />
        <span style={{ fontWeight: 800, flex: 1 }}>{ITEMS[k].name} <span style={{ color: C.dim, fontWeight: 700, fontSize: 12 }}>· have {have}</span></span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 900 }}>
          <CoinIcon size={13} /> {fmtCoins(price)}
        </span>
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <button disabled={!W.canAct || have < 1} onClick={() => W.dispatch({ type: "sell", kind: k, n: step })} style={btn(false, { padding: "4px 8px", fontSize: 12, opacity: have ? 1 : 0.4 })}>Sell {step}</button>
        <button disabled={!W.canAct || have < 1} onClick={() => W.dispatch({ type: "sell", kind: k, n: -1 })} style={btn(false, { padding: "4px 8px", fontSize: 12, opacity: have ? 1 : 0.4 })}>Sell all</button>
        {canBuy(k) && <button disabled={!W.canAct || room < 1 || world.coins < buyP} onClick={() => W.dispatch({ type: "buy", kind: k, n: step })} style={btn(false, { padding: "4px 8px", fontSize: 12, opacity: room >= 1 && world.coins >= buyP ? 1 : 0.4, display: "inline-flex", alignItems: "center", gap: 3 })}>Buy {step} <CoinIcon size={11} /> {fmtCoins(buyP * step)}</button>}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: C.dim }}>Hauler:</span>
        <button disabled={!W.canAct} onClick={() => setKeep(keep == null ? (ITEMS[k].group === "food" ? 40 : 0) : null)} style={btn(keep == null, { padding: "4px 8px", fontSize: 11 })}>{keep == null ? "hands off" : "sells extra"}</button>
        {keep != null && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12 }}>
            keep
            <button disabled={!W.canAct} onClick={() => setKeep(Math.max(0, keep - step))} style={btn(false, { padding: "2px 7px", fontSize: 12 })}>-</button>
            <span style={{ minWidth: 26, textAlign: "center", fontWeight: 800 }}>{keep}</span>
            <button disabled={!W.canAct} onClick={() => setKeep(keep + step)} style={btn(false, { padding: "2px 7px", fontSize: 12 })}>+</button>
          </span>
        )}
      </div>
    </div>
  );
}

// ── Buildings ─────────────────────────────────────────────────────────────────
function Land({ world, W }) {
  const owned = world.plots?.length || 1, coins = world.coins || 0;
  const next = plotCost(owned + 1);
  const planted = (world.plots || []).filter(Boolean).length;
  const hands = Object.values(world.creatures || {}).filter(c => c.job === "farmhand");
  const tended = hands.reduce((n, c) => n + plotsPerFarmhand(c), 0);
  return (
    <Card data="land">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Canvas size={40} draw={(ctx, s) => { ctx.fillStyle = "#6b4a32"; ctx.beginPath(); ctx.roundRect(4, 8, s - 8, s - 12, 5); ctx.fill(); drawSprout(ctx, s / 2, s / 2 + 2, 18); }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 900 }}>Land <span style={{ color: C.dim, fontSize: 12 }}>{owned} plot{owned > 1 ? "s" : ""}{owned < PLOT_COUNT ? ` · home field ${owned}/${PLOT_COUNT}` : " · home field full, new land runs east"}</span></div>
          <div style={{ fontSize: 12, color: C.dim }}>{owned < PLOT_COUNT ? "The home field is cheap to fill. After 16 plots the farm keeps growing to the east, forever (each plot costs a bit more)." : "Every new plot extends the farm east. Walk east to see it."}</div>
          <div style={{ fontSize: 12, marginTop: 2 }}>
            {planted}/{owned} planted · Farmhands look after {Math.min(tended, owned)} of them{tended < owned ? <span style={{ color: "#ffcf8a" }}> ({owned - tended} need you or another Farmhand)</span> : ""}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
          <button disabled={!W.canAct || coins < next} onClick={() => W.dispatch({ type: "buy_plot" })} style={btn(coins >= next, { opacity: coins >= next ? 1 : 0.5, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap" })}>
            Buy plot {owned + 1} <CoinIcon size={14} /> {next}
          </button>
        </div>
      </div>
    </Card>
  );
}

function Pen({ world, W }) {
  const slots = penSlots(world), used = housedCount(world), price = penPrice(slots + 1), can = canBuyPen(world);
  const waiting = Object.values(world.creatures || {}).filter(inMeadow).length;
  return (
    <Card data="pen">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Canvas size={40} draw={(ctx, s) => {
          ctx.fillStyle = "#b07a46"; ctx.fillRect(9, 18, 22, 16);
          ctx.fillStyle = "#8a3f2f"; ctx.beginPath(); ctx.moveTo(5, 19); ctx.lineTo(20, 7); ctx.lineTo(35, 19); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#3a2516"; ctx.beginPath(); ctx.arc(20, 28, 6, Math.PI, Math.PI * 2); ctx.lineTo(26, 34); ctx.lineTo(14, 34); ctx.closePath(); ctx.fill();
        }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 900 }}>Pen spots <span style={{ color: C.dim, fontSize: 12 }}>{used}/{slots + hotelRooms(world)} used{hotelRooms(world) ? ` (${slots} hutches + ${hotelRooms(world)} Hotel rooms)` : ""}{waiting ? ` · ${waiting} waiting in the meadow` : ""}</span></div>
          <div style={{ fontSize: 12, color: C.dim }}>Only creatures with a spot eat from the trough, rest, work, get groomed and make goods. Shared by both players.</div>
        </div>
        <button data-buypen disabled={!W.canAct || !can} onClick={() => W.dispatch({ type: "buy_pen" })} style={btn(can, { opacity: can ? 1 : 0.5, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", flexWrap: "wrap" })}>
          Build spot {slots + 1} <CoinIcon size={14} /> {price.coins}
          {Object.entries(price.goods).map(([k, n]) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3, color: (world.food?.[k] || 0) >= n ? undefined : "#ff9a9a" }}><ItemIcon kind={k} size={14} /> {n}</span>)}
        </button>
      </div>
    </Card>
  );
}

function Buildings({ world, W }) {
  const coins = world.coins || 0;
  const effect = (key, lvl) => {
    if (key === "trough") return lvl ? `holds ${BUILDINGS.trough.caps[lvl - 1]} food` : "—";
    if (key === "shed") return lvl ? `${BUILDINGS.shed.caps[lvl - 1]} of each item` : "—";
    if (key === "warehouse") return lvl ? `${BUILDINGS.warehouse.caps[lvl - 1]} of each workshop good` : "—";
    if (key === "beds") return `${Math.round((1 + 0.5 * lvl) * 100)}% rest speed`;
    if (key === "stall") return lvl ? "open for business" : "not built";
    if (key === "dummy") { const n = Object.values(world.creatures || {}).filter(c => c.job === "defender").length; return lvl ? `${n}/${DUMMY_SPOTS[lvl]} Defenders training at ${DUMMY_SPEED[lvl]}× speed${lvl < 3 ? ` (next level: ${DUMMY_SPOTS[lvl + 1]} at ${DUMMY_SPEED[lvl + 1]}×)` : ""}` : `not built (fits ${DUMMY_SPOTS[1]} Defenders)`; }
    if (key === "sanctuary") { const n = Object.keys(world.sanctuary || {}).length; return lvl ? `${n} retired (retire or bring back from any creature card, or the Creatures tab)` : "not built"; }
    if (key === "nursery") return lvl ? "pick the lead type when you make an egg" : "not built";
    if (key === "station") { const n = Object.values(world.creatures || {}).filter(c => c.job === "maker").length; return lvl ? `${n}/${STATION_SPOTS[lvl]} Makers working (2× goods at Craft 1, up to 4.7× at Craft 10)${lvl < 3 ? ` · next level: ${STATION_SPOTS[lvl + 1]} spots` : ""}` : `not built (fits ${STATION_SPOTS[1]} Makers)`; }
    return "";
  };
  return [<Pen key="pen" world={world} W={W} />, <Land key="land" world={world} W={W} />, ...Object.entries(BUILDINGS).map(([key, b]) => {
    const lvl = world.buildings?.[key] || 0;
    const up = nextUpgrade(world, key);
    const affordable = up && coins >= up.cost && hasGoods(world, up.goods);
    return (
      <Card key={key}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BuildingIcon kind={key} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 900 }}>{b.name} <span style={{ color: C.dim, fontSize: 12 }}>{b.max > 1 ? `level ${lvl}/${b.max}` : lvl ? "built" : ""}</span></div>
            <div style={{ fontSize: 12, color: C.dim }}>{b.desc}</div>
            <div style={{ fontSize: 12, marginTop: 2 }}>Now: {effect(key, lvl)}{up ? <span style={{ color: C.good }}> → {effect(key, up.level)}</span> : ""}</div>
          </div>
          {up
            ? <button disabled={!W.canAct || !affordable} onClick={() => W.dispatch({ type: "upgrade", key })} style={btn(affordable, { opacity: affordable ? 1 : 0.5, display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap" })}>
                {lvl ? "Upgrade" : "Build"} <Cost world={world} cost={up.cost} goods={up.goods} />
              </button>
            : <span style={{ color: C.good, fontWeight: 800, fontSize: 12 }}>MAX</span>}
        </div>
      </Card>
    );
  })];
}
// "coin 340 + brick 6" — goods you don't have enough of show in red.
function Cost({ world, cost, goods }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <CoinIcon size={14} /> {cost}
      {goods && Object.entries(goods).map(([k, n]) => (
        <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 2, color: (world.food?.[k] || 0) >= n ? "inherit" : "#c0392b" }}>+ <ItemIcon kind={k} size={14} />{n}</span>
      ))}
    </span>
  );
}

// ── Storage ───────────────────────────────────────────────────────────────────
function Storage({ world, W, setTab }) {
  const inTrough = STORE_ITEMS.reduce((n, k) => n + (world.trough?.[k] || 0), 0);
  return (
    <>
      <Card title="Feeding Trough">
        <Bar label="In the trough" value={inTrough} max={troughCap(world)} color="#ffb347" noWarn />
        <div style={{ fontSize: 12, color: C.dim }}>Creatures eat from the trough on their own. A Feeder keeps it topped up; you can also fill it by hand.</div>
        <button disabled={!W.canAct || inTrough >= troughCap(world)} onClick={() => W.dispatch({ type: "fill_trough" })} style={btn(true, { alignSelf: "flex-start", opacity: inTrough >= troughCap(world) ? 0.5 : 1 })}>Fill the trough</button>
      </Card>
      {ITEM_GROUPS.map(([g, label]) => {
        const keys = ITEM_KEYS.filter(k => ITEMS[k].group === g && (g === "food" || (world.food?.[k] || 0) >= 1));
        const cap = g === "made" ? warehouseCap(world) : storageCap(world);
        return (
          <Card key={g} title={`${label} · ${g === "made" ? "Warehouse" : "Storage Shed"} holds ${cap} of each`}>
            {keys.length === 0 && <div style={{ fontSize: 12, color: C.faint }}>{g === "goods" ? "Happy creatures make these over time." : "Workshops make these."}</div>}
            {keys.map(k => <StoreBar key={k} k={k} world={world} cap={cap} />)}
          </Card>
        );
      })}
      {setTab && <button onClick={() => setTab("market")} style={btn(false, { alignSelf: "flex-start" })}>Sell or buy in the Market</button>}
    </>
  );
}

// ── Small pieces ──────────────────────────────────────────────────────────────
// fold="key": the card starts closed and opens when you tap its title (summary shows next to it).
// What you open is remembered while the game is open.
const OPEN_CARDS = new Set();
function Card({ title, children, accent, data, fold, summary, summaryColor }) {
  const [open, setOpen] = useState(() => !fold || OPEN_CARDS.has(fold));
  const toggle = () => { if (!fold) return; const v = !open; setOpen(v); if (v) OPEN_CARDS.add(fold); else OPEN_CARDS.delete(fold); };
  const titleColor = accent && accent.startsWith("#") ? accent : C.text;
  return (
    <div data-card={data} data-fold={fold} data-open={open ? 1 : 0} style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${accent || "rgba(255,255,255,0.1)"}`, borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
      {title && (fold
        ? <button onClick={toggle} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: titleColor }}>
            <svg width="10" height="10" viewBox="0 0 10 10" style={{ flex: "none", transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}><path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span style={{ fontWeight: 900, fontSize: 14 }}>{title}</span>
            {summary != null && <span style={{ fontSize: 12, fontWeight: 800, color: summaryColor || C.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{summary}</span>}
          </button>
        : <div style={{ fontWeight: 900, fontSize: 14, color: titleColor }}>{title}</div>)}
      {open && children}
    </div>
  );
}
function Stat({ label, value, color = C.text }) {
  return <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 22, fontWeight: 900, color }}>{value}</span><span style={{ fontSize: 11, color: C.dim }}>{label}</span></div>;
}
function Bar({ label, value, max, color, icon, compact, noWarn }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
      {icon}{label && <span style={{ width: 86 }}>{label}</span>}
      <span style={{ flex: 1, height: compact ? 7 : 9, borderRadius: 5, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", width: `${pct}%`, background: pct >= 100 && !noWarn && !compact ? "#ff9a5d" : color }} />
      </span>
      {!compact && <span style={{ color: C.dim, minWidth: 56, textAlign: "right" }}>{Math.floor(value)}/{max}</span>}
    </div>
  );
}
// A storage bar with its overflow: over the limit (orange) waits for a Hauler to sell it; at 2× it's full and the rest is lost (red).
function StoreBar({ k, world, cap }) {
  const v = Math.floor(world.food?.[k] || 0), over = Math.max(0, v - cap), lost = v >= cap * 2 - 0.5;
  return (
    <div data-store={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
      <ItemIcon kind={k} /><span style={{ width: 86 }}>{ITEMS[k].name}</span>
      <span style={{ flex: 1, height: 9, borderRadius: 5, background: "rgba(255,255,255,0.08)", overflow: "hidden", display: "flex" }}>
        <span style={{ height: "100%", width: `${Math.min(100, (Math.min(v, cap) / cap) * 100)}%`, background: ITEMS[k].color }} />
      </span>
      {over > 0 && (
        <span title="Over the storage limit: waiting for a Hauler to sell it at the stall. At 2× there's no room left and the rest is lost." style={{ width: 54, height: 9, borderRadius: 5, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${Math.min(100, (over / cap) * 100)}%`, background: lost ? C.bad : "#ff9a5d" }} />
        </span>
      )}
      <span style={{ color: lost ? C.bad : over ? "#ffb35c" : C.dim, minWidth: 86, textAlign: "right", fontWeight: over ? 800 : 400 }}>{v}/{cap}{over ? (lost ? " · losing!" : ` · +${over} over`) : ""}</span>
    </div>
  );
}
function MiniBar({ value, color, title }) {
  return (
    <span title={`${title} ${Math.round(value)}`} style={{ width: 46, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.1)", overflow: "hidden", display: "inline-block" }}>
      <span style={{ display: "block", height: "100%", width: `${Math.max(0, Math.min(100, value))}%`, background: value < 20 ? C.bad : color }} />
    </span>
  );
}
function Canvas({ size, draw, deps = [] }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    draw(ctx, size);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} style={{ width: size, height: size, flexShrink: 0, display: "inline-block", verticalAlign: "middle" }} />;
}
export function Portrait({ species, traits, size }) {
  return <Canvas size={size} deps={[species, traits.hue, traits.rare, traits.size, JSON.stringify(traits.look || null), traits.pattern, traits.pHue, traits.aura, traits.aHue]} draw={(ctx, s) => {
    ctx.save(); ctx.translate(s / 2, s * 0.86); ctx.scale(s / 64, s / 64);
    drawCreature(ctx, 0, 0, species, traits, { face: 1, t: 1 });
    ctx.restore();
  }} />;
}
export function ItemIcon({ kind, size = 18 }) {
  return <Canvas size={size} deps={[kind, size]} draw={(ctx, s) => drawItemIcon(ctx, kind, s / 2, s / 2, s, 0.3)} />;
}
function CoinIcon({ size = 18 }) {
  return <Canvas size={size} deps={[size]} draw={(ctx, s) => {
    ctx.fillStyle = "#e0a82e"; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd65a"; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e0a82e"; ctx.fillRect(s * 0.44, s * 0.28, s * 0.12, s * 0.44);
  }} />;
}
function BuildingIcon({ kind }) {
  return <Canvas size={40} deps={[kind]} draw={(ctx, s) => {
    if (kind === "trough") { ctx.save(); ctx.translate(s / 2, s / 2 + 4); drawBowl(ctx, 0, 0, 30); ctx.restore(); }
    else if (kind === "shed" || kind === "warehouse") {
      ctx.fillStyle = kind === "shed" ? "#a0703f" : "#8a8f9a"; ctx.fillRect(8, 16, 24, 18);
      ctx.fillStyle = kind === "shed" ? "#7a4a2a" : "#4f5a6b"; ctx.beginPath(); ctx.moveTo(5, 17); ctx.lineTo(20, 6); ctx.lineTo(35, 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5a3418"; ctx.fillRect(kind === "shed" ? 17 : 13, 23, kind === "shed" ? 7 : 14, 11);
    } else if (kind === "beds") {
      ctx.fillStyle = "#6fd3ff"; ctx.fillRect(6, 20, 28, 10);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(7, 16, 9, 6);
      ctx.fillStyle = "#8a5a34"; ctx.fillRect(5, 28, 3, 6); ctx.fillRect(32, 28, 3, 6);
    } else if (kind === "dummy") { ctx.save(); ctx.scale(0.62, 0.62); drawDummy(ctx, 32, 42, 0, false, 0); ctx.restore(); }
    else if (kind === "sanctuary") { ctx.save(); ctx.translate(20, 34); ctx.scale(0.36, 0.36); drawSanctuary(ctx, 0, 0, 0, 2); ctx.restore(); }
    else if (kind === "nursery") {
      ctx.fillStyle = "#7a4f2e"; ctx.fillRect(6, 26, 28, 8);
      ctx.fillStyle = "#5a3a22"; ctx.fillRect(6, 26, 28, 2);
      for (const [x, c] of [[11, "#ff9ad0"], [20, "#ffd65a"], [29, "#9ad0ff"]]) { ctx.strokeStyle = "#4f9a5e"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x, 17); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 15, 3.5, 0, Math.PI * 2); ctx.fill(); }
      drawEgg(ctx, 20, 25, 9, "rare", 0, 0);
    }
    else if (kind === "station") { ctx.save(); ctx.translate(20, 34); ctx.scale(0.38, 0.38); drawStation(ctx, 0, 0, 0); ctx.restore(); }
    else if (kind === "hatmaker") { ctx.save(); ctx.translate(20, 36); ctx.scale(0.42, 0.42); drawHatMaker(ctx, 0, 0, 0); ctx.restore(); }
    else if (kind === "stall") {
      ctx.fillStyle = "#8a5a34"; ctx.fillRect(8, 18, 24, 16);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#ffffff" : "#e04848"; ctx.fillRect(6 + i * 7, 10, 7, 8); }
      drawSun(ctx, 20, 26, 6);
    }
  }} />;
}

const sub = { fontSize: 12, fontWeight: 800, color: C.dim, textTransform: "uppercase", letterSpacing: "0.06em" };
function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}