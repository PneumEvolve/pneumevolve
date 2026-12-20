// src/Pages/Arcade/games/creature-farm/CreatureFarm.jsx
//
// Creature Farm — walk around, grow food + lure crops, befriend the creatures
// your lures attract, keep everyone fed and happy — and walk up to the RUNS
// signpost to head out on a run (Critter Stampede for now).
//
// Files:
//   species.js   ← the creatures + crops (Bash's file — edit freely)
//   farmWorld.js ← map layout + every rule (the saved world)
//   drawFarm.js  ← all the drawing
//   stampede/    ← the Critter Stampede run (started from the signpost)
//   this file    ← screen, controls, syncing player positions, the run board
//
// Controls
//   Move:    joystick (touch) · WASD / arrows
//   Action:  ACTION button · E or Space  (plant, harvest, feed — HOLD to befriend)
//   Pet:     PET button · Q
//   Seeds:   tap the seed bar · 1–4
//   Roster:  paw button · R or Tab
//
// No emojis anywhere: every icon is drawn in drawFarm.js (they don't render
// the same — or at all — on every computer).
//
// Network (besides the shared world): "pos" { x, y, f, m } ~12/s, volatile.
// Runs: "run_go" { kind, level } when someone heads out (partner gets a Join button),
//       "run_end" {} when the run's host leaves (everyone in it comes home).

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeEvent } from "../../net/useArcadeRoom";
import { useArcadeWorld } from "../../net/useArcadeWorld";
import { useArcadeSave } from "../../net/useArcadeSave";
import { C } from "../../ui";
import { SPECIES, CROPS, PERSONALITIES } from "./species";
import {
  WORLD_W, VIEW_W, WORLD_H, MAP, REACH, DAY_LEN, PLOT_COUNT, FOLLOW_BOND, FEED_BELOW,
  initFarm, farmReducer, plotRect, growth, visitorPos, penPos, workerPos, worldWidth, plotCost, hutchSpots, worldHeight, sanctuaryPos, SANCTUARY_SHOWN,
} from "./farmWorld";
import { stateOf, troughCap, STORE_ITEMS, WORKSHOPS, BUILDINGS, ITEMS, missingInputs, penSlots, penCost, canManage, homeSpots, hotelGuests, canBuyPen, penPriceText } from "./ranch";
import RanchPanel, { alertsFor, MANAGER_PANEL_W, MedalIcon } from "./RanchPanel";
import FarmMenu, { patchInfo } from "./FarmMenus";
import {
  drawCreature, drawCreatureFast, drawFarmer, drawMap, drawBar,
  drawCropSprite, drawHeart, drawBowl, drawSun, drawPaw, drawQuestion, drawWorkIcon,
} from "./drawFarm";
import StampedeRun from "./stampede/StampedeRun";
import SquadBattle from "./squads/SquadBattle";
import FrontierRun from "./squads/FrontierRun";
import { RARITY_INFO, eggPreview, canAfford, typeLabel, comboKey, roomForBaby } from "./eggs";
import { ItemIcon, EggIcon, EggCostList, clock as fmtClock } from "./RanchPanel";
import { Postcard } from "./expeditions/ExpeditionsTab";
import ExpeditionWatch from "./expeditions/ExpeditionWatch";
import { hasPerk } from "./farmer";
import { FarmerBadge, FarmerPanel } from "./FarmerUI";
import StickerBook, { StickerBadge } from "./StickerBook";
import { suggestInfo, SUGGEST_WHY, newStickerChance, isNewSticker } from "./stickers";
import WildsRun from "./wilds/WildsRun";
import MarketRush from "./minis/MarketRush";
import CreatureFair from "./minis/CreatureFair";
import CritterRaces from "./minis/CritterRaces";
import HillClimb from "./hillclimb/HillClimb";
import Gauntlet from "./gauntlet/Gauntlet";
import StoryRun from "./story/StoryRun";
import SkirmishRun from "./skirmish/SkirmishRun";
import { yardScene, drawYardTop, yardHeadline } from "./yard/drawYard";
import LevelUp from "./LevelUp";
import QuestBook, { QuestPill } from "./QuestBook";
import { LEVELS, LEVEL_ORDER, CREW_MAX } from "./stampede/stampedeSim";
import { canvasDpr, frameGate, isTouch as touchFirst } from "./perf";

// Critter Stampede levels unlock in order (shared by both players on this farm).
const levelUnlocked = (world, id) => id === "easy" || !!world?.runsBeaten?.[LEVEL_ORDER[LEVEL_ORDER.indexOf(id) - 1]];

// Runs you can pick at the signpost. Add more here as they're built.
// pitch: one line on the card · loot: everything it can pay out · how: the full rules (behind "How it works")
const RUNS = [
  // ── the Story: the long adventure ──
  { id: "story", name: "The Story: Goop Happens", ready: true, mini: true, group: "Story", time: "chapters, stop any time", who: "Solo or co-op", play: "Open the Story",
    pitch: "A long, silly adventure: talk to the neighbours, then fast turn-based battles that get harder and harder.",
    loot: ["Coins and goods for every battle you win (replays pay 30%)", "A rare egg for beating each chapter's boss", "Fight practice for your team, win or lose", "The story of why the goop keep coming (it involves a duck)"],
    how: "Every creature brings Attack + its first 2 moves and already has a smart plan. Press Go each round, or turn on Auto and watch; tap a creature to change its plan or switch a move's Auto off. Your team goes first, then the goop do what they said. Stun a goop that's winding up, soak goop with a Puddlet then zap them with a Zapling, and hit goop where they're weak." },
  // (not on the board: you start these at the Sparring Yard on the farm)
  { id: "skirmish", name: "Sparring Yard", ready: true, mini: true, hidden: true, group: "Story", time: "about 2 min a fight", who: "Solo or co-op", play: "Go to the Yard",
    pitch: "Fight the visiting rival yourself, or fight each other.", loot: [], how: "" },
  // ── farm games: short, hands-on, not about fighting ──
  { id: "market", name: "Market Rush", ready: true, mini: true, group: "Farm games", time: "2 min", who: "Solo or co-op", play: "Open the stall",
    pitch: "Serve customers from your storage before they run out of patience.",
    loot: ["Coins: 1.5× the stall price for everything you sell, plus tips", "+20% bonus coins if you sell out", "Uses goods from your storage (that's what you're selling)"],
    how: "A busy market day. Customers want things from your storage; tap items to hand them over before they run out of patience. VIPs tip big. Your Haulers help at the counter." },
  { id: "fair", name: "Creature Fair", ready: true, mini: true, group: "Farm games", time: "2 min", who: "Solo or co-op", play: "Enter the fair",
    pitch: "Scrub a creature, do a trick, and let the judges score it.",
    loot: ["Coins: 120 / 70 / 40 / 15 for 1st / 2nd / 3rd / the rest", "+25 coins per bonus ribbon: Best Purebred, Most Unusual Mix (3+ types), Shiniest (golden)", "A ribbon for your creature (ribbons count toward the Creature Hotel)"],
    how: "The judges score on happiness, Care, purity or mix, rarity and gold. Play together and you compete with each other too." },
  { id: "races", name: "Critter Races", ready: true, mini: true, group: "Farm games", time: "1 min", who: "Solo or co-op", play: "Line up",
    pitch: "Race down the track: jump logs, dash, grab berries.",
    loot: ["Coins: 80 / 45 / 25 / 10 by place", "×1.6 on County Cup, ×2.4 on Champion's Run", "A ribbon for your racer (counts toward the Creature Hotel)"],
    how: "Every type has its own trick. Race each other or the neighbours' critters." },
  { id: "hill", name: "Hill Climb Rally", ready: true, mini: true, group: "Farm games", time: "1 min", who: "Solo or co-op", play: "Start engines",
    pitch: "Drive a cart over the hills without flipping.",
    loot: ["Coins: 90 / 50 / 30 / 12 by place", "+ every coin you grab on the track (Glowmoths pull them in)", "A ribbon for your driver (counts toward the Creature Hotel)"],
    how: "Hold gas to go. In the air, gas and brake tip the cart so you land on your wheels. Crash and you're put back a little way." },
  // ── adventures: fighting, eggs and the big loot ──
  { id: "gauntlet", name: "The Gauntlet", ready: true, mini: true, group: "Adventures", time: "10 min", who: "Solo or co-op", play: "Pick a team",
    pitch: "3 puzzle fights, one turn at a time. The best place to earn Medals.",
    loot: ["Coins: 40 / 100 / 200 for each fight won, +25 per bonus goal", "Medals: 1 per bonus goal, +2 for beating all 3 fights", "An egg for beating it: uncommon (rare with a bonus goal, epic with all 3)", "Fight practice for the team", "Spend Medals: pen spot (3), rare egg (5), epic egg (12), legendary egg (25)"],
    how: "The goop show what they'll do next: block it, dodge it, or push them into each other. 3 fights picked from 10, getting harder." },
  { id: "expeditions", name: "Expeditions", ready: true, group: "Adventures", time: "runs on its own", who: "Each of you can send teams",
    pitch: "Send 4 fighters and a hauler out. They keep going as long as the food lasts.",
    loot: ["Coins every fight, more the deeper you push", "Goods from the zone (Berry Woods: berries, carrots, moss, fluff · Ruins: embers, glow, pebbles · Marsh: bubbles, sparks · Caves: sparks, glow, pebbles)", "Wild crystals: 2% a fight in Berry Woods up to 16% in Crystal Caves (triple on big fights)", "Eggs now and then, mostly from the big fight every 5th", "Fight and Haul practice"],
    how: "The hauler walks the loot home and brings more food back, so a well-fed team can run for ages. Push deeper for better loot, or hold for a steady run. Watch any time and fire their abilities yourself." },
  { id: "stampede", name: "Critter Stampede", ready: true, group: "Adventures", time: "3 / 7 / 10 min", who: "Solo or co-op", play: "Head out on a stampede",
    pitch: "Run circles around wild critters to tame them into a giant herd.",
    loot: ["Coins for every goop you flatten (×1 Easy, ×1.5 Medium, ×2 Hard)", "Win bonus: 60 / 180 / 400 coins", "Goods your herd makes while you run", "The Goop King's egg: Easy common to rare, Medium uncommon to epic, Hard rare to legendary", "Bring tamed critters home: 2 on Easy, 3 on Medium and Hard (and on Hard every golden critter comes home free)"],
    how: "An endless field. Every species in your herd gives you an ability (keys 1-7), and your herd can be 10 + your pen spots big. Your crew of farm creatures starts in the herd with you." },
  { id: "wilds", name: "The Wilds", ready: true, group: "Adventures", time: "10–15 min", who: "Co-op squad", play: "Plan a trip",
    pitch: "Pick 4 creatures between you, choose a route, and fight in real time.",
    loot: ["Coins every fight (more the deeper you go), 160 from the Goop King", "Goods and wild crystals", "The Goop King always guards an egg (Meadow Trail: uncommon to legendary … The Wild Heart: epic or legendary); big goop sometimes has one", "New friends: wild creatures that want to join your farm", "Fight practice"],
    how: "Mix a Tank, a Healer and some damage, and pack food for the road. Either of you can pause." },
  { id: "frontier", name: "The Frontier", ready: true, mini: true, group: "Adventures", time: "an evening, save any time", who: "Solo", play: "Open the map",
    pitch: "NEW (test version): take back the land around the farm, one hex at a time. Every creature you have helps. Unlocks with 3 of every kind and 30 creatures.",
    loot: ["Coins for every goop tile you take (6 × its level)", "Clear a map: 300 to 1800 coins and an egg (uncommon to epic, by level)", "Resource tiles send goods home every turn you hold them; lost eggs on some tiles", "Fight practice for every creature in your fights"],
    how: "Goop tiles have a level 0-8: how tough the goop there are (level 0 is free, 8 is a nest). Every fight is a Squad Battle with all your rested squads. A squad that gets knocked out rests until next turn; ones still standing when you win can fight again, so clean wins let you take several tiles a turn. Everyone not in a squad holds the tiles you take: a tile's defense is the total Fight of the creatures on it, and you can only reach goop next to a tile someone holds. When you end the turn, every tile you hold is attacked by the goop touching it; if their attack is bigger than your defense, it falls. Lose the farm and the map is over." },
  { id: "squads", name: "Squad Battle", ready: true, mini: true, group: "Adventures", time: "3–4 min", who: "Solo", play: "Build your deck",
    pitch: "NEW (test version): like Clash Royale with your creatures. Two lanes, towers, and goop who play cards back.",
    loot: ["Coins: 70 / 120 / 200 for a win on Easy / Normal / Hard (a quarter for a loss)", "Fight practice for every creature you play, win or lose"],
    how: "Your squads are 3 creatures of one kind, and your deck is 8 of them. You hold 4 cards; energy fills up for you and the goop alike. Drag a card onto the top or bottom of your side to send that squad up that lane. Every card beats some goop cards and is weak to others, and hits on something it beats do 2.5× damage, so answer their cards with the right squad. Knock down the goop towers and their Nest: wreck the Nest to win on the spot, or have more towers down after 3 minutes (then 1 minute of overtime). A squad stays out until it's knocked out, then its card comes back." },
  { id: "defend", name: "Defend the Farm", ready: true, group: "Adventures", time: "5 min", who: "Co-op", play: "Defend!",
    pitch: "5 waves of goop march on the Barn. Keep them off it.",
    loot: ["Bricks, blankets and lanterns every wave (more on harder levels)", "Coins every wave, 60 from the Goop King", "The Goop King drops an egg and wild crystals", "A win: Peaceful Night (everyone works faster for 2 hours)", "First win on each level: a thank-you gift from the neighbours"],
    how: "Same fights as the Wilds, at home. Set out lanterns as zapping towers. Bring a Tank to pull goop off the Barn; your Defenders come along on their own." },
];
const runName = (kind) => RUNS.find(r => r.id === kind)?.name ?? "run";

const WALK = 170, SNEAK = 55, SPOOK_SPEED = 120, SPOOK_RADIUS = 75;
const SEND_MS = 80;
const OFFER_EVERY = 0.4;
const CREATURE_SCALE = 0.9;
const SEEDS = Object.keys(CROPS);
const isTouch = () => typeof window !== "undefined" && "ontouchstart" in window;

const KEYMAP = {
  ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down",
  ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right",
};

export default function CreatureFarm({ net, room, role, solo, onLeave }) {
  const W = useArcadeWorld(net, room.id, { reducer: farmReducer, initWorld: initFarm });
  const myId = net.userId != null ? String(net.userId) : null;
  const p1 = String(room.player1_id), p2 = room.player2_id != null ? String(room.player2_id) : null;
  const colorOf = useCallback((uid) => (uid === p1 ? C.accent : uid === p2 ? C.accent2 : "#ccc"), [p1, p2]);
  const nameOf  = useCallback((uid) => {
    if (uid != null && uid === myId) return "you";
    if (uid === p1) return room.player1_name || "player 1";
    if (uid === p2) return room.player2_name || "player 2";
    return "someone";
  }, [myId, p1, p2, room.player1_name, room.player2_name]);
  const partnerId = myId === p1 ? p2 : p1;

  const [seed,      setSeed]      = useState("berry");
  const [roster,    setRoster]    = useState(false);   // Ranch drawer open (Walk mode)
  const [ranchTab,  setRanchTab]  = useState("overview");
  // Play mode is per player: "walk" (run around, feed/pet by hand) or "manage" (Ranch Manager menus)
  const { data: prefs, update: updatePrefs } = useArcadeSave("creature-farm", { farmMode: "walk" });
  const manager = prefs.farmMode === "manage";
  const setMode = (m) => { updatePrefs({ farmMode: m }); setRoster(false); keysRef.current = {}; };
  const openRanch = (tab = "overview") => { setRanchTab(tab); setRoster(true); };
  const reportKey = `ranch_report_seen_${room.id}_${myId}`;
  const readSeen = () => { try { return Number(localStorage.getItem(reportKey)) || 0; } catch { return 0; } };
  const [reportSeen, setReportSeen] = useState(readSeen);
  const [toasts,    setToasts]    = useState([]);
  const [target,    setTarget]    = useState(null);   // what's in reach (for the buttons)
  const [portrait,  setPortrait]  = useState(false);
  const [board,     setBoard]     = useState(false);   // run board open
  const [book,      setBook]      = useState(false);   // Sticker Book open (walk mode)
  const [eggPick,   setEggPick]   = useState(null);    // hatchery id: the big "who makes an egg?" picker (walk mode)
  const [party,     setParty]     = useState(null);
  const [watchExp,  setWatchExp]  = useState(null);    // expedition being watched (full screen)
  const [menu, setMenu] = useState(null);              // the on-farm menu that's open (FarmMenus.jsx)
  const menuRef = useRef(null); menuRef.current = menu;
  const [farmerOpen, setFarmerOpen] = useState(false); // farmer level + perks    // a baby that just hatched: the big celebration
  const overlayOpen = useRef(false);
  overlayOpen.current = !!(eggPick || party || book || menu);              // the action key does nothing behind these
  const [myRun,     setMyRun]     = useState(null);    // { kind, host } while I'm on a run
  const [partnerRun, setPartnerRun] = useState(null);  // { kind } — partner is out on a run I could join

  // Everything the loop/handlers need, always fresh.
  const live = useRef({});
  live.current = { W, world: W.world, myId, partnerId, seed, solo, net, colorOf, nameOf, role, inRun: !!myRun || !!watchExp, covered: board || !!party, myRun, partnerRun, manager, boots: !!W.world && hasPerk(W.world, myId, "boots") };

  const canvasRef = useRef(null);
  const keysRef   = useRef({});
  const stickRef  = useRef({ x: 0, y: 0, active: false });
  const actionRef = useRef({ held: false, acc: 0 });
  const spookRef  = useRef({});
  const lastTickRef = useRef({ dayTime: -1, at: performance.now() });
  const currentTarget = useRef(null);   // what's in reach right now (read by handlers)

  const meRef = useRef(null);
  if (!meRef.current) {
    const sp = MAP.spawn[role === "p2" ? 1 : 0];
    meRef.current = { x: sp.x, y: sp.y, face: 1, moving: false, speed: 0 };
  }
  const partnerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, face: 1, moving: false, seen: false, at: 0 });
  const followRef  = useRef({});   // userId -> { x, y, face, moving }
  const posCache   = useRef({});   // creature/visitor id -> { x, y }

  // ── Host runs the clock (only while someone is playing) ────────────────────
  useEffect(() => {
    if (!W.isHost || !W.ready) return;
    let last = performance.now();
    const id = setInterval(() => {
      const n = performance.now();
      const dt = Math.min(5, (n - last) / 1000);
      last = n;
      live.current.W.dispatch({ type: "tick", dt: Math.round(dt * 100) / 100, r: Math.random() });
    }, 1000);
    return () => clearInterval(id);
  }, [W.isHost, W.ready]);

  // ── Partner position ───────────────────────────────────────────────────────
  useArcadeEvent(net, "pos", (m) => {
    const p = partnerRef.current;
    if (!p.seen || performance.now() - p.at > 3000) { p.x = m.x; p.y = m.y; }
    p.tx = m.x; p.ty = m.y; p.face = m.f || 1; p.moving = !!m.m; p.seen = true; p.at = performance.now();
  });
  // A dropped connection is often just a blip (Wi-Fi, a tablet screen dimming), so if I'm on my
  // partner's run I wait a while for them to come back before leaving it.
  const dropTimer = useRef(null);
  useArcadeEvent(net, "partner_disconnected", () => {
    partnerRef.current.seen = false;
    setPartnerRun(null);
    if (live.current.myRun && !live.current.myRun.host && !dropTimer.current) {
      toast(`${cap(live.current.nameOf(live.current.partnerId))}'s connection dropped. Waiting for them to come back…`);
      dropTimer.current = setTimeout(() => {
        dropTimer.current = null;
        if (live.current.myRun && !live.current.myRun.host && !live.current.net.partnerOnline) { setMyRun(null); toast("Your partner left the run"); }
      }, 25000);
    }
  });
  useArcadeEvent(net, "partner_connected", () => {
    if (dropTimer.current) { clearTimeout(dropTimer.current); dropTimer.current = null; toast(`${cap(live.current.nameOf(live.current.partnerId))} is back!`); }
  });
  useEffect(() => () => clearTimeout(dropTimer.current), []);

  // ── Runs (signpost) ────────────────────────────────────────────────────────
  useArcadeEvent(net, "run_go", (m) => {
    if (live.current.myRun) return;
    const same = live.current.partnerRun?.kind === m.kind;
    setPartnerRun({ kind: m.kind, level: m.level || "easy" });
    if (!same) toast(`${cap(live.current.nameOf(live.current.partnerId))} headed out on a run`);   // (it's re-sent every few seconds: only say so once)
  });
  useArcadeEvent(net, "run_end", () => {
    setPartnerRun(null);
    if (live.current.myRun && !live.current.myRun.host) { runEndAt.current = Date.now(); setMyRun(null); toast("The run ended"); }
  });
  // If my partner (re)connects while I'm out, let them know they can join.
  const announceRun = useCallback(() => { const r = live.current.myRun; if (r?.host) live.current.net.send("run_go", { kind: r.kind, level: r.level }); }, []);
  useArcadeEvent(net, "hello", announceRun);
  useArcadeEvent(net, "partner_connected", announceRun);
  // ...and keep reminding them while I'm out, so if their screen ever drops back to the farm
  // there's always a "Join" button to get back in.
  useEffect(() => {
    if (!myRun?.host) return;
    const id = setInterval(() => { if (live.current.net.partnerOnline) announceRun(); }, 5000);
    return () => clearInterval(id);
  }, [myRun, announceRun]);

  // ── Level up! A creature's Fight went up from a run or a Sparring Yard fight ─
  const fightSeen = useRef(null), runEndAt = useRef(0);
  const [levelUps, setLevelUps] = useState([]);
  const [questsOpen, setQuestsOpen] = useState(false);
  useEffect(() => {
    const w = W.world;
    if (!w) return;
    const cur = {};
    for (const c of Object.values(w.creatures || {})) cur[c.id] = c.skills?.fight || 1;
    const prev = fightSeen.current;
    fightSeen.current = cur;
    if (!prev) return;
    const now = Date.now();
    const fromRun = !!live.current.myRun || now - runEndAt.current < 20000;
    const yl = w.yard?.last, yardTeam = yl && W.now() - yl.t < 20000 ? new Set(w.yard.team || []) : null;
    const fresh = Object.keys(cur).filter(id => prev[id] && cur[id] > prev[id] && (fromRun || yardTeam?.has(id))).map(id => ({ cid: id, from: prev[id], to: cur[id] }));
    if (fresh.length) setLevelUps(list => {
      const out = [...list];
      for (const f of fresh) { const k = out.findIndex(x => x.cid === f.cid); if (k >= 0) out[k] = { ...out[k], to: f.to }; else out.push(f); }   // two levels at once: one card
      return out;
    });
  }, [W.world]);   // eslint-disable-line react-hooks/exhaustive-deps
  const closeLevelUps = useCallback(() => setLevelUps([]), []);

  const myLeader = () => {
    const L = live.current, w = L.world;
    if (!w || !L.myId) return null;
    return Object.values(w.creatures).find(c => c.follow === L.myId) || w.creatures[w.starters[L.myId]] || null;
  };
  const startRun = (kind, level = "easy") => {
    if (kind === "stampede" && !levelUnlocked(live.current.world, level)) return;    // you head out as yourself now; no leader creature needed
    setBoard(false);
    setMyRun({ kind, host: true, level });
    setPartnerRun(null);
    net.send("run_go", { kind, level });
  };
  const joinRun = () => {
    if (!partnerRun) return;
    setBoard(false);
    setMyRun({ kind: partnerRun.kind, host: false, level: partnerRun.level });
    setPartnerRun(null);
  };
  // "Run again": the same run, fresh (the screen starts over). Only whoever started it
  // can; a partner who was along gets bumped back to the farm with a chance to join the new one.
  const [runKey, setRunKey] = useState(0);
  const againRun = () => {
    const r = live.current.myRun;
    if (!r?.host) return;
    runEndAt.current = Date.now();
    keysRef.current = {};
    net.send("run_end");
    setTimeout(() => net.send("run_go", { kind: r.kind, level: r.level }), 400);   // (after the partner has left the old one)
    setRunKey(k => k + 1);
  };
  const exitRun = () => {
    runEndAt.current = Date.now();                              // level-ups that land right after a run still get celebrated
    if (myRun?.host) net.send("run_end");
    setMyRun(null);
    keysRef.current = {};
  };

  const toast = useCallback((text, kind = "info") => {
    const id = Math.random();
    setToasts(ts => [...ts.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts(ts => ts.filter(x => x.id !== id)), 3500);
  }, []);

  // ── Toasts from the shared log (catches, visitors, new days) ───────────────
  const lastLogKey = useRef(null);
  useEffect(() => {
    if (!W.world) return;
    const top = W.world.log?.[0];
    const key = top ? `${top.t}|${top.text}` : "";
    if (lastLogKey.current === null) { lastLogKey.current = key; return; }   // don't replay old news on load
    if (!top || key === lastLogKey.current) return;
    lastLogKey.current = key;
    if (!["catch", "visit", "day", "flee", "starter"].includes(top.kind)) return;
    const who = top.by && top.kind !== "visit" && top.kind !== "day" && top.kind !== "flee" ? `${live.current.nameOf(top.by)} ` : "";
    const text = who ? `${who[0].toUpperCase()}${who.slice(1)}${top.text}` : top.text;
    const id = Math.random();
    setToasts(ts => [...ts.slice(-2), { id, text, kind: top.kind }]);
    setTimeout(() => setToasts(ts => ts.filter(x => x.id !== id)), top.kind === "catch" ? 4000 : 3000);
  }, [W.world?.log]);

  // ── Hatch party: a big "it hatched!" moment for every new baby ─────────────
  const hatchKey = `hatch_seen_${room.id}_${myId}`;
  useEffect(() => {
    const cs = Object.values(W.world?.creatures || {});
    if (!cs.length || party) return;
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem(hatchKey) || "{}"); } catch { /* storage blocked */ }
    const fresh = cs.find(c => (c.parents || c.wild) && c.born && !seen[c.id] && W.now() - c.born < 10 * 60 * 1000);
    // first time on this device: don't throw a party for old babies
    if (!localStorage.getItem(hatchKey)) { const all = {}; for (const c of cs) all[c.id] = 1; try { localStorage.setItem(hatchKey, JSON.stringify(all)); } catch { /* */ } return; }
    if (!fresh) return;
    seen[fresh.id] = 1;
    try { localStorage.setItem(hatchKey, JSON.stringify(seen)); } catch { /* */ }
    setParty(fresh.id);
  }, [W.world?.creatures, party, hatchKey]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Actions ────────────────────────────────────────────────────────────────
  const doAction = useCallback(() => {
    const L = live.current, t = currentTarget.current;
    if (!t || !L.W.canAct || overlayOpen.current) return;
    if (t.kind === "sign") { setBoard(true); return; }
    if (t.kind === "building" || t.kind === "patch" || t.kind === "storage") { setMenu(t); return; }
    if (t.kind === "house") { setFarmerOpen(true); return; }
    if (t.kind === "trough") { L.W.dispatch({ type: "fill_trough" }); return; }
    if (t.kind === "workshop") { L.W.dispatch({ type: "hand_craft", key: t.id }); return; }
    if (t.kind === "hatchery") {
      const h = (L.world.hatcheries || []).find(x => x.id === t.id);
      if (h?.egg) L.W.dispatch({ type: "warm_egg", hid: t.id });
      else if (h) setEggPick(t.id);
      return;
    }
    if (t.kind === "buyplot") { L.W.dispatch({ type: "buy_plot" }); return; }
    if (t.kind === "buypen") { L.W.dispatch({ type: "buy_pen" }); return; }
    if (t.kind === "plot") {
      const crop = L.world.plots[t.i];
      if (!crop) L.W.dispatch({ type: "plant", i: t.i, kind: L.seed });
      else if (CROPS[crop.kind].type === "food" && growth(crop, L.W.now()) >= 1) L.W.dispatch({ type: "harvest", i: t.i });
    } else if (t.kind === "creature") {
      L.W.dispatch({ type: "feed", cid: t.id });
    }
  }, []);
  // F / MENU: the menu for whatever you're standing next to
  const openMenu = useCallback(() => {
    const t = currentTarget.current;
    if (menuRef.current) { setMenu(null); return; }
    if (!t) return;
    if (t.kind === "house") { setFarmerOpen(true); return; }
    if (t.kind === "sign") { setBoard(true); return; }
    if (HAS_MENU.has(t.kind)) setMenu(t);
  }, []);
  const doPet = useCallback(() => {
    const L = live.current, t = currentTarget.current;
    if (t?.kind === "creature" && L.W.canAct) L.W.dispatch({ type: "pet", cid: t.id });
  }, []);
  const pressAction = useCallback(() => {
    if (actionRef.current.held) return;
    actionRef.current.held = true;
    actionRef.current.acc = 0;
    doAction();
  }, [doAction]);
  const releaseAction = useCallback(() => {
    const a = actionRef.current, L = live.current, t = currentTarget.current;
    if (a.held && t?.kind === "visitor" && a.acc > 0.05) L.W.dispatch({ type: "offer", vid: t.id, s: Math.round(a.acc * 100) / 100 });
    a.held = false; a.acc = 0;
  }, []);

  // ── Keyboard ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const down = (e) => {
      if (e.target?.tagName === "INPUT" || e.target?.tagName === "SELECT" || live.current.inRun || live.current.manager) return;
      const k = KEYMAP[e.key];
      if (k) { e.preventDefault(); keysRef.current[k] = true; return; }
      if (e.key === "e" || e.key === "E" || e.key === " ") { e.preventDefault(); if (!e.repeat) pressAction(); return; }
      if (e.key === "q" || e.key === "Q") { if (!e.repeat) doPet(); return; }
      if (e.key === "f" || e.key === "F") { if (!e.repeat) openMenu(); return; }
      if (e.key === "r" || e.key === "R" || e.key === "Tab") { e.preventDefault(); setRanchTab("creatures"); setRoster(o => !o); return; }
      if (e.key === "Escape") { setRoster(false); setMenu(null); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= SEEDS.length) setSeed(SEEDS[n - 1]);
    };
    const up = (e) => {
      const k = KEYMAP[e.key];
      if (k) delete keysRef.current[k];
      if (e.key === "e" || e.key === "E" || e.key === " ") releaseAction();
    };
    const blur = () => { keysRef.current = {}; releaseAction(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [pressAction, releaseAction, doPet]);

  // Phones treat a long-press as "select this", which greys out the whole canvas.
  // Block selection while the game is open and clear any that sneaks through.
  useEffect(() => {
    const b = document.body.style;
    const prev = [b.userSelect, b.webkitUserSelect, b.webkitTouchCallout];
    b.userSelect = "none"; b.webkitUserSelect = "none"; b.webkitTouchCallout = "none";
    // (never while typing in a box: clearing the selection there kills the cursor, so you couldn't type a name)
    const clear = () => { const a = document.activeElement; if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return; const sel = window.getSelection?.(); if (sel && sel.rangeCount) sel.removeAllRanges(); };
    const noMenu = (e) => { const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return; e.preventDefault(); };
    // Safari/iPad won't let you type in a box whose page says "no selecting", so text boxes opt back in.
    const css = document.createElement("style");
    css.textContent = "input, textarea { -webkit-user-select: text !important; user-select: text !important; -webkit-touch-callout: default !important; }";
    document.head.appendChild(css);
    document.addEventListener("selectionchange", clear);
    document.addEventListener("contextmenu", noMenu);
    return () => {
      [b.userSelect, b.webkitUserSelect, b.webkitTouchCallout] = prev;
      document.removeEventListener("selectionchange", clear);
      document.removeEventListener("contextmenu", noMenu);
      css.remove();
    };
  }, []);

  useEffect(() => {
    const check = () => setPortrait(isTouch() && window.innerHeight > window.innerWidth);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ── Game loop (starts once the farm has loaded and the canvas exists) ─────
  const hasWorld = W.ready && !!W.world;
  useEffect(() => {
    if (!hasWorld) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf = 0, last = performance.now(), lastSend = 0, lastTargetKey = "", lastDraw = 0;
    const gate = frameGate(touchFirst ? 30 : 60);        // tablets: the farm is calm, 30 a second keeps them cool

    function resize() {
      const dpr = canvasDpr(2);
      canvas.width  = Math.round(canvas.clientWidth  * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    }
    resize();
    window.addEventListener("resize", resize);
    const ro = new ResizeObserver(resize); ro.observe(canvas);          // also when Manager mode resizes it
    if (window.__ARCADE_DEBUG__) window.__ARCADE_DEBUG__.farm = { me: meRef.current, pos: posCache, target: currentTarget, live };

    function frame(nowMs) {
      raf = requestAnimationFrame(frame);
      if (!gate(nowMs)) return;
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      const L = live.current, world = L.world;
      if (!world || L.inRun) return;                     // out on a run: the farm waits behind it
      if (L.covered && nowMs - lastDraw < 250) return;   // a board is open over the farm: 4 frames a second is plenty behind it
      lastDraw = nowMs;
      const me = meRef.current, partner = partnerRef.current;
      const worldNow = L.W.now();
      const tSec = worldNow / 1000;

      if (world.dayTime !== lastTickRef.current.dayTime) lastTickRef.current = { dayTime: world.dayTime, at: nowMs };
      const tickFrac = Math.min(1.2, (nowMs - lastTickRef.current.at) / 1000);

      // ── Move me ───────────────────────────────────────────────────────────
      const k = keysRef.current, st = stickRef.current;
      let dx = 0, dy = 0;
      if (L.manager) { dx = 0; dy = 0; }                        // Manager mode: your farmer stands still
      else if (st.active) { dx = st.x; dy = st.y; }
      else { dx = (k.right ? 1 : 0) - (k.left ? 1 : 0); dy = (k.down ? 1 : 0) - (k.up ? 1 : 0); }
      let mag = Math.hypot(dx, dy);
      if (mag > 1) { dx /= mag; dy /= mag; mag = 1; }
      const t0 = currentTarget.current;
      const offering = actionRef.current.held && t0?.kind === "visitor";
      const speed = (offering ? SNEAK : WALK) * mag * (L.boots ? 1.2 : 1);   // Speedy Boots perk
      if (mag > 0.05) {
        me.x = Math.max(18, Math.min(worldWidth(L.world) - 18, me.x + (dx / (mag || 1)) * speed * dt));
        me.y = Math.max(MAP.wildEdge + 14, Math.min(worldHeight(L.world) - 12, me.y + (dy / (mag || 1)) * speed * dt));
        if (Math.abs(dx) > 0.15) me.face = dx > 0 ? 1 : -1;
      }
      me.moving = mag > 0.05;
      me.speed = me.moving ? speed : 0;

      // ── Partner smoothing ────────────────────────────────────────────────
      const partnerHere = !L.solo && partner.seen && nowMs - partner.at < 4000;
      if (partnerHere) {
        const a = 1 - Math.exp(-dt * 14);
        partner.x += (partner.tx - partner.x) * a;
        partner.y += (partner.ty - partner.y) * a;
      }

      // ── Send my position ─────────────────────────────────────────────────
      if (!L.solo && nowMs - lastSend > SEND_MS) {
        L.net.send("pos", { x: Math.round(me.x), y: Math.round(me.y), f: me.face, m: me.moving ? 1 : 0 }, { volatile: true });
        lastSend = nowMs;
      }

      // ── Where everything is this frame ───────────────────────────────────
      const people = { [L.myId]: me };
      if (partnerHere && L.partnerId) people[L.partnerId] = partner;
      const cache = {};
      const drawables = [];
      const guests = hotelGuests(world);                          // staying at the Creature Hotel
      const ysc = world.buildings?.yard ? yardScene(world, worldNow) : null;   // a rival at the Sparring Yard: who stands where

      for (const c of Object.values(world.creatures)) {
        if (c.away) continue;                                     // out in the Wilds
        const leader = c.follow ? people[c.follow] : null;
        let pos;
        if (leader) {
          const f = followRef.current[c.id] || (followRef.current[c.id] = { x: leader.x - 30, y: leader.y + 6, face: 1, moving: false });
          const gx = leader.x - leader.face * 32, gy = leader.y + 8;
          const ddx = gx - f.x, ddy = gy - f.y, dist = Math.hypot(ddx, ddy);
          f.moving = dist > 6;
          if (dist > 4) { const step = Math.min(dist, Math.max(WALK * 1.05, dist * 3) * dt); f.x += (ddx / dist) * step; f.y += (ddy / dist) * step; }
          if (Math.abs(ddx) > 2) f.face = ddx > 0 ? 1 : -1;
          pos = { x: f.x, y: f.y, face: f.face, moving: f.moving };
        } else {
          delete followRef.current[c.id];
          pos = workerPos(c, tSec, stateOf(c), world.plots.length, guests.has(c.id));
        }
        const yo = ysc?.ours[c.id];
        if (yo) {                                                 // on the Yard team: walking to the ring, or fighting in it
          const k = yo.k;
          pos = { x: pos.x + (yo.x - pos.x) * k, y: pos.y + (yo.y - pos.y) * k, face: k > 0.5 ? yo.face : (yo.x > pos.x ? 1 : -1), moving: yo.moving || (k < 1 && pos.moving), ring: k >= 1, alpha: yo.alpha };
        }
        cache[c.id] = pos;
        drawables.push({ y: pos.y, kind: "creature", c, pos });
      }
      // the Sanctuary's retired creatures, pottering about its lawn
      if (world.sanctuary && world.buildings?.sanctuary) {
        Object.values(world.sanctuary).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, SANCTUARY_SHOWN).forEach((c, i) => {
          const pos = sanctuaryPos(c, i, tSec);
          drawables.push({ y: pos.y, kind: "retired", c, pos });
        });
      }
      for (const v of world.visitors) {
        const p = visitorPos(v, v.age + tickFrac);
        cache[v.id] = p;
        drawables.push({ y: p.y, kind: "visitor", v, pos: p });
      }
      if (ysc) {                                                  // the rival's team and the rival
        for (const r of ysc.rivals) if (r.alpha > 0) drawables.push({ y: r.y, kind: "rivalc", r, pos: r });
        const tr = ysc.trainer;
        if (tr && tr.alpha > 0) drawables.push({ y: tr.y, kind: "rival", p: tr, pos: tr });
      }
      drawables.push({ y: me.y, kind: "farmer", who: L.myId, p: me });
      if (partnerHere) drawables.push({ y: partner.y, kind: "farmer", who: L.partnerId, p: partner });
      posCache.current = cache;

      // ── What's in reach? visitor > creature > plot > your own follower ───
      // (your follower is always right beside you, so it only counts when
      //  nothing else is in reach — otherwise you could never plant)
      let best = null, bestD = REACH;
      for (const v of world.visitors) { const p = cache[v.id]; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bestD + 10) { best = { kind: "visitor", id: v.id }; bestD = d - 10; } }
      if (!best) for (const c of Object.values(world.creatures)) { if (c.follow === L.myId || !cache[c.id]) continue; const p = cache[c.id]; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bestD) { best = { kind: "creature", id: c.id }; bestD = d; } }
      if (!best && Math.hypot(MAP.sign.x - me.x, MAP.sign.y - 18 - me.y) < REACH + 10) best = { kind: "sign" };
      // standing right at the trough beats a creature wandering past it (the Feeder hangs around here)
      const dTrough = Math.hypot(MAP.trough.x - me.x, MAP.trough.y - me.y);
      if ((!best && dTrough < REACH + 14) || (dTrough < 42 && best?.kind !== "visitor")) best = { kind: "trough" };
      // the next pen spot for sale (a dashed hutch at the back of the pen)
      { const sp = hutchSpots(world)[penSlots(world)]; if (sp && Math.hypot(sp.x - me.x, sp.y - 10 - me.y) < 26 && best?.kind !== "visitor") best = { kind: "buypen" }; }
      // workshops: standing at the door beats creatures (Crafters crowd around them). Unbuilt ones are empty spots to buy.
      for (const key of Object.keys(MAP.workshops || {})) {
        const wp = MAP.workshops[key], built = !!world.workshops?.[key]?.level;
        if (!built && !patchInfo(world, `ws:${key}`)) continue;
        const dW = Math.hypot(wp.x - me.x, wp.y + 24 - me.y);
        if ((!best && dW < REACH + 10) || (dW < 40 && best?.kind !== "visitor")) best = built ? { kind: "workshop", id: key } : { kind: "patch", id: `ws:${key}` };
      }
      // the Sparring Yard: anywhere along the ring (it's big) beats the creatures in it
      if (MAP.yard && (world.buildings?.yard || patchInfo(world, "b:yard"))) {
        const Y = MAP.yard, inX = Math.abs(me.x - Y.x) < Y.w / 2 + 16, inY = me.y > Y.y - Y.h / 2 - 8 && me.y < Y.y + Y.h / 2 + 22;
        if (inX && inY && best?.kind !== "visitor") best = world.buildings?.yard ? { kind: "building", id: "yard" } : { kind: "patch", id: "b:yard" };
      }
      // buildings with a menu (and empty spots for the ones you haven't built)
      for (const key of MENU_BUILDINGS) {
        const bp = MAP[key];
        if (!bp) continue;
        const built = !!world.buildings?.[key];
        if (!built && !patchInfo(world, `b:${key}`)) continue;
        const dB = Math.hypot(bp.x - me.x, bp.y + 10 - me.y);
        if ((!best && dB < REACH + 10) || (dB < 36 && best?.kind !== "visitor")) best = built ? { kind: "building", id: key } : { kind: "patch", id: `b:${key}` };
      }
      { // the next Hatchery spot, the storage crate, the house door
        const n = (world.hatcheries || []).length, hp = MAP.hatcheries[n];
        if (hp && patchInfo(world, "hatchery")) { const dH = Math.hypot(hp.x - me.x, hp.y + 20 - me.y); if ((!best && dH < REACH + 10) || (dH < 36 && best?.kind !== "visitor")) best = { kind: "patch", id: "hatchery" }; }
        const dS = Math.hypot(MAP.store.x - me.x, MAP.store.y + 6 - me.y);
        if ((!best && dS < REACH + 6) || (dS < 30 && best?.kind !== "visitor")) best = { kind: "storage" };
        const door = { x: MAP.house.x + MAP.house.w / 2, y: MAP.house.y + MAP.house.h };
        if (!best && Math.hypot(door.x - me.x, door.y - me.y) < REACH + 6) best = { kind: "house" };
      }
      // hatcheries: standing at the coop beats the creatures nesting beside it
      (world.hatcheries || []).forEach((h, i) => {
        const hp = MAP.hatcheries[i];
        if (!hp) return;
        const dH = Math.hypot(hp.x - me.x, hp.y + 20 - me.y);
        if ((!best && dH < REACH + 10) || (dH < 40 && best?.kind !== "visitor")) best = { kind: "hatchery", id: h.id };
      });
      if (!best) for (let i = 0; i <= world.plots.length; i++) { const r = plotRect(i); const d = Math.hypot(r.cx - me.x, r.cy - me.y); if (d < bestD + 8) { best = i === world.plots.length ? { kind: "buyplot", i } : { kind: "plot", i }; bestD = d - 8; } }
      if (!best) for (const c of Object.values(world.creatures)) { if (c.follow !== L.myId || !cache[c.id]) continue; const p = cache[c.id]; if (Math.hypot(p.x - me.x, p.y - me.y) < REACH) best = { kind: "creature", id: c.id }; }
      currentTarget.current = best;
      const key = best ? `${best.kind}:${best.id ?? best.i}` : "";
      if (key !== lastTargetKey) { lastTargetKey = key; setTarget(best); }

      // ── Befriending (hold) ───────────────────────────────────────────────
      const act = actionRef.current;
      if (act.held && best?.kind === "visitor") {
        act.acc += dt;
        if (act.acc >= OFFER_EVERY) { L.W.dispatch({ type: "offer", vid: best.id, s: Math.round(act.acc * 100) / 100 }); act.acc = 0; }
      } else if (act.held) {
        act.acc = 0;
      }

      // ── Rushing at visitors spooks them ──────────────────────────────────
      if (me.speed > SPOOK_SPEED && !offering) {
        for (const v of world.visitors) {
          const p = cache[v.id];
          if (Math.hypot(p.x - me.x, p.y - me.y) < SPOOK_RADIUS && v.trust > 0 && nowMs - (spookRef.current[v.id] || 0) > 2000) {
            spookRef.current[v.id] = nowMs;
            L.W.dispatch({ type: "spook", vid: v.id });
          }
        }
      }

      // ── Draw ─────────────────────────────────────────────────────────────
      const cw = canvas.width, ch = canvas.height;
      // Wide screen: fit the farm above the seed bar so nothing hides under it.
      const dprNow = cw / (canvas.clientWidth || cw);
      const seedStrip = 92 * dprNow, topStrip = 80 * dprNow;      // keep clear of the seed bar + top chips
      const WW = worldWidth(world);                // grows east as you buy land
      // Manager mode shows the whole farm; walking keeps the usual zoom and the
      // camera slides east/west with you once the farm is wider than the screen.
      const WH = worldHeight(world);               // grows south as the pen grows
      const availH = ch - seedStrip - topStrip;
      let scale = Math.min(cw / (L.manager ? WW : VIEW_W), availH / (L.manager ? WH : WORLD_H));
      let ox = WW * scale <= cw ? (cw - WW * scale) / 2 : Math.max(cw - WW * scale, Math.min(0, cw / 2 - me.x * scale));
      // taller than the screen: the camera follows you up and down too
      let oy = WH * scale <= availH ? topStrip + (availH - WH * scale) / 2 : Math.max(topStrip + availH - WH * scale, Math.min(topStrip, topStrip + availH / 2 - me.y * scale));
      if (L.manager) {
        // Manager mode: the whole farm, however wide it has grown, beside the panel.
      } else if (ch < 520 * dprNow && ch <= cw * 1.15) {
        // Short landscape (phone on its side): zoom in to fill the height and
        // let the camera follow you up/down, so the bars never hide where you are.
        scale = ch / (WORLD_H * 0.8);
        const worldW = WW * scale, worldH = WH * scale;
        ox = worldW <= cw ? (cw - worldW) / 2 : Math.max(cw - worldW, Math.min(0, cw / 2 - me.x * scale));
        oy = Math.max(ch - worldH - seedStrip, Math.min(topStrip, ch / 2 - me.y * scale));   // can scroll past the edges so the bars never cover the farm's edge
      } else if (ch > cw * 1.15) {
        // Tall (portrait) screen: zoom the farm to fill the space between the
        // top bar and the controls, and scroll sideways to follow you.
        const dpr = cw / (canvas.clientWidth || cw);
        const top = 150 * dpr, bottom = 240 * dpr;
        const band = Math.max(ch * 0.4, ch - top - bottom);
        scale = band / WORLD_H;
        oy = WH * scale <= band ? top + (band - WH * scale) / 2 : Math.max(top + band - WH * scale, Math.min(top, top + band / 2 - me.y * scale));
        const worldPx = WW * scale;
        ox = Math.max(cw - worldPx, Math.min(0, cw / 2 - me.x * scale));
      }
      ox = Math.round(ox); oy = Math.round(oy);                 // whole pixels: the farm's still layer copies 1:1, crisp and fast
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;   // always start a frame fully opaque, so a hiccup can never leave the farm faded
      ctx.fillStyle = "#1d3b22";
      ctx.fillRect(0, 0, cw, ch);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);

      // what part of the farm is on screen (anything else isn't drawn)
      const view = { x0: -ox / scale - 90, y0: -oy / scale - 120, x1: (cw - ox) / scale + 90, y1: (ch - oy) / scale + 60 };
      drawMap(ctx, world, worldNow, tSec, view);

      // highlight target
      if (best?.kind === "plot" || best?.kind === "buyplot") {
        const r = plotRect(best.i);
        ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8); ctx.stroke();
      } else if (best?.kind === "sign") {
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(MAP.sign.x, MAP.sign.y, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (best?.id === "yard" || best?.id === "b:yard") {
        const Y = MAP.yard;
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(Y.x - Y.w / 2 - 6, Y.y - Y.h / 2 - 6, Y.w + 12, Y.h + 12, 16); ctx.stroke();
      } else if (best?.kind === "building" || best?.kind === "patch" || best?.kind === "storage") {
        const at = best.kind === "storage" ? MAP.store : best.kind === "building" ? MAP[best.id] : best.id === "hatchery" ? MAP.hatcheries[(world.hatcheries || []).length] : best.id.startsWith("ws:") ? MAP.workshops[best.id.slice(3)] : MAP[best.id.slice(2)];
        if (at) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(at.x, at.y + (best.id?.startsWith?.("ws:") ? 22 : 12), 40, 9, 0, 0, Math.PI * 2); ctx.stroke(); }
      } else if (best?.kind === "workshop") {
        const wp = MAP.workshops[best.id];
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(wp.x, wp.y + 22, 42, 9, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (best && cache[best.id]) {
        const p = cache[best.id];
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
      }

      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) {
        const dp = d.pos || d.p;
        if (dp && (dp.x < view.x0 || dp.x > view.x1 || dp.y < view.y0 || dp.y > view.y1)) continue;   // off screen
        if (d.kind === "farmer") {
          drawFarmer(ctx, d.p.x, d.p.y, L.colorOf(d.who), d.p.face, tSec, d.p.moving, d.who === L.myId ? "you" : L.nameOf(d.who));
        } else if (d.kind === "creature") {
          const c = d.c;
          drawCreatureFast(ctx, d.pos.x, d.pos.y, c.species, c.traits, { face: d.pos.face, t: tSec, moving: d.pos.moving, alpha: d.pos.alpha ?? 1, scale: CREATURE_SCALE * (c.grow != null ? 0.55 + 0.45 * Math.round(c.grow * 10) / 10 : 1) });   // babies start small
          // owner heart + hunger warning
          if (c.owner) drawHeart(ctx, d.pos.x + 15, d.pos.y - 10, 9, L.colorOf(c.owner));
          if (d.pos.ring) continue;                               // in the Sparring Yard's ring: its health bar says it all
          const cst = stateOf(c);
          const icon = cst === "working" ? c.job : cst === "following" || cst === "idle" ? (c.hunger < 25 ? "starving" : null) : cst === "meadow" ? (c.hunger < 25 ? "starving" : "meadow") : cst;
          if (icon) drawWorkIcon(ctx, d.pos.x, d.pos.y - 46, icon, tSec);
          if (best?.id === c.id) {
            drawBar(ctx, d.pos.x, d.pos.y - 56, c.hunger / 100, "#ffb347");
            drawBar(ctx, d.pos.x, d.pos.y - 48, c.happy / 100, "#ff7ac8");
          }
        } else if (d.kind === "rivalc") {
          drawCreatureFast(ctx, d.r.x, d.r.y, d.r.species, d.r.traits, { face: d.r.face, t: tSec + d.r.x, moving: false, scale: CREATURE_SCALE, alpha: Math.min(1, d.r.alpha) });
        } else if (d.kind === "rival") {
          drawFarmer(ctx, d.p.x, d.p.y, d.p.color, d.p.face, tSec, d.p.moving, d.p.name);
        } else if (d.kind === "retired") {
          const c = d.c;
          drawCreatureFast(ctx, d.pos.x, d.pos.y, c.species, c.traits, { face: d.pos.face, t: tSec, moving: false, scale: CREATURE_SCALE * 0.85 });
          if (c.hunger < 25) drawWorkIcon(ctx, d.pos.x, d.pos.y - 40, "starving", tSec);
          else if (d.pos.nap) { ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "bold 9px sans-serif"; const z = (tSec * 0.7) % 1; ctx.globalAlpha = 1 - z; ctx.fillText("z", d.pos.x + 10 + z * 5, d.pos.y - 28 - z * 10); ctx.globalAlpha = 1; }
        } else if (d.kind === "visitor") {
          const v = d.v;
          drawCreatureFast(ctx, d.pos.x, d.pos.y, v.species, v.traits, { face: d.pos.face, t: tSec, moving: v.age + tickFrac < 5, scale: CREATURE_SCALE, alpha: 0.95 });
          drawQuestion(ctx, d.pos.x, d.pos.y - 48 + Math.sin(tSec * 3) * 2, 18);
          if (v.trust > 0) drawBar(ctx, d.pos.x, d.pos.y - 58, v.trust / 100, "#ff9ad5", 40);
          if (VISITOR_WARN(v)) { ctx.font = "bold 10px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("leaving soon!", d.pos.x, d.pos.y + 14); }
        }
      }

      drawYardTop(ctx, ysc, tSec);                               // health bars, damage, the countdown

      // hearts drifting toward the visitor while offering
      // (the visitor can be befriended mid-frame and vanish, so check it's still here)
      const heartTarget = offering && best?.kind === "visitor" ? cache[best.id] : null;
      if (heartTarget) {
        const p = heartTarget;
        for (let i = 0; i < 3; i++) {
          const k2 = ((tSec * 1.4 + i / 3) % 1);
          ctx.globalAlpha = 1 - k2;
          drawHeart(ctx, me.x + (p.x - me.x) * k2, me.y - 30 + (p.y - me.y) * k2 - Math.sin(k2 * Math.PI) * 14, 12, "#ff7ac8");
        }
        ctx.globalAlpha = 1;
      }

      // prompt bubble over me
      const prompt = promptFor(best, world, worldNow, L.seed, offering);
      if (prompt) {
        ctx.font = "bold 12px system-ui, sans-serif";
        const w2 = ctx.measureText(prompt).width + 16;
        const bx = Math.max(w2 / 2 + 4, Math.min(WW - w2 / 2 - 4, me.x)), by = me.y - 62;
        ctx.fillStyle = "rgba(15,12,30,0.8)";
        ctx.beginPath(); ctx.roundRect(bx - w2 / 2, by - 15, w2, 22, 8); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center";
        ctx.fillText(prompt, bx, by);
      }
    }
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("resize", resize); };
  }, [hasWorld]);

  // ── Render ─────────────────────────────────────────────────────────────────
  if (!W.ready || !W.world) {
    return (
      <main style={{ minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", color: C.dim, background: "#1d3b22", fontFamily: "system-ui, sans-serif" }}>
        waking up the farm…
      </main>
    );
  }

  const world = W.world;
  const needsStarter = myId && !world.starters[myId];
  const dayLeft = Math.max(0, DAY_LEN - world.dayTime);
  const targetCreature = target?.kind === "creature" ? world.creatures[target.id] : null;
  const actionLabel = buttonLabel(target, world, W.now(), seed);

  return (
    <div style={{ position: "relative", height: "100svh", overflow: "hidden", background: "#1d3b22", touchAction: "none", ...noSelect, fontFamily: "ui-rounded, 'Nunito', system-ui, sans-serif" }}>
      {/* In Manager mode the farm shrinks into the space beside the panel, so you can watch your workers */}
      <canvas ref={canvasRef} style={{ width: manager ? `calc(100% - ${MANAGER_PANEL_W})` : "100%", height: "100%", display: "block", ...noSelect }} />

      {/* Top bar */}
      <div style={{ position: "absolute", top: 46, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", zIndex: 20, pointerEvents: "none", fontSize: 13, fontWeight: 700 }}>
        <Chip><Icon draw={drawSun} /> Day {world.day} · {Math.floor(dayLeft / 60)}:{String(Math.floor(dayLeft % 60)).padStart(2, "0")} left</Chip>
        <FarmerBadge world={world} myId={myId} onOpen={() => setFarmerOpen(true)} />
        <Chip color="#ffd65a"><CoinDot /> {Math.floor(world.coins || 0)}</Chip>
        <Chip color="#ffe9a0"><MedalIcon size={14} /> {world.medals || 0}</Chip>
        <Chip color="#7ff0e0"><CrystalDot /> {Math.floor(world.food?.crystal || 0)}</Chip>
        <Chip>{STORE_ITEMS.map(k => (
          <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3, marginRight: 8 }}><CropIcon kind={k} /> {Math.floor(world.food[k] || 0)}</span>
        ))}</Chip>
        {world.peace && W.now() < world.peace.until && <Chip color="#9cc3ff">Peaceful Night +{Math.round((world.peace.boost - 1) * 100)}% · {Math.ceil((world.peace.until - W.now()) / 60000)}m</Chip>}
        <Chip color={solo ? C.dim : C.good}><Dot color={solo ? C.dim : C.good} /> {solo ? "playing solo" : `${nameOf(partnerId)} is here`}</Chip>
        {W.saveState === "error" && <Chip color={C.bad}>save failed, retrying</Chip>}
      </div>

      {/* on a phone held upright the buttons get shorter so they don't run into the room code
          (Manager mode is then inside the Ranch drawer's header) */}
      <button onClick={onLeave} style={{ ...smallBtn, position: "absolute", top: 10, left: 10, zIndex: 25, ...(portrait ? { padding: "6px 10px", fontSize: 12 } : {}) }}>{portrait ? "←" : "← rooms"}</button>
      {!manager && (
        <div style={{ position: "absolute", top: 10, right: 8, zIndex: 25, display: "flex", gap: 6 }}>
          <button onClick={() => openRanch("overview")} style={{ ...smallBtn, fontSize: portrait ? 12 : 14, display: "flex", alignItems: "center", gap: portrait ? 4 : 6, ...(portrait ? { padding: "6px 9px" } : {}) }}>
            <Icon draw={drawPaw} size={portrait ? 15 : 18} /> {Object.keys(world.creatures).length}{portrait ? "" : " · Ranch"}{alertsFor(world).filter(a => a.level !== "good").length ? <span style={{ background: C.bad, color: "#fff", borderRadius: 999, padding: "0 6px", fontSize: 11 }}>{alertsFor(world).filter(a => a.level !== "good").length}</span> : null}
          </button>
          <button data-stickers onClick={() => setBook(true)} style={{ ...smallBtn, fontSize: portrait ? 12 : 13, ...(portrait ? { padding: "6px 9px" } : {}) }}>{portrait ? "Book" : "Stickers"}<StickerBadge world={world} /></button>
          {!portrait && <button onClick={() => setMode("manage")} style={{ ...smallBtn, fontSize: 13 }}>Manager mode</button>}
        </div>
      )}

      {/* Toasts */}
      <div style={{ position: "absolute", top: 84, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, zIndex: 30, pointerEvents: "none" }}>
        {toasts.map(tst => (
          <div key={tst.id} style={{
            padding: "8px 14px", borderRadius: 12, fontWeight: 800, fontSize: tst.kind === "catch" ? (portrait ? 13 : 16) : 13,
            maxWidth: "min(560px, calc(100vw - 24px))", textAlign: "center", boxSizing: "border-box",
            background: tst.kind === "catch" ? "rgba(255,204,77,0.95)" : "rgba(15,12,30,0.85)",
            color: tst.kind === "catch" ? "#2a1d00" : C.text, boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          }}>{tst.text}</div>
        ))}
      </div>

      {/* top-left: your next quest, and the Sparring Yard when a rival's coming / fighting */}
      {!myRun && (
        <div style={{ position: "absolute", top: 84, left: 10, zIndex: 22, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
          <QuestPill world={world} myId={myId} onOpen={() => setQuestsOpen(true)} />
          {(() => {
            const h = yardHeadline(world, W.now());
            if (!h) return null;
            return (
              <div data-yard-headline style={{ maxWidth: "min(340px, 45vw)", padding: "7px 12px", borderRadius: 12, fontSize: 12, fontWeight: 900, pointerEvents: "none",
                background: h.hot ? "rgba(255,107,107,0.92)" : "rgba(15,12,30,0.85)", color: h.hot ? "#2a0a0a" : C.text, boxShadow: "0 4px 14px rgba(0,0,0,0.3)" }}>{h.text}</div>
            );
          })()}
        </div>
      )}
      {questsOpen && world && <QuestBook world={world} W={W} myId={myId} onClose={() => setQuestsOpen(false)} />}

      {/* Seed bar (Walk mode) */}
      {!manager && (
            <div style={{ position: "absolute", bottom: portrait ? 172 : 22, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6, zIndex: 20 }}>
        {SEEDS.map((id, i) => (
          <button key={id} onClick={() => setSeed(id)} style={{
            padding: "6px 9px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", color: C.text,
            background: seed === id ? "rgba(255,204,77,0.25)" : "rgba(15,12,30,0.65)",
            border: `2px solid ${seed === id ? C.accent : "rgba(255,255,255,0.15)"}`,
            display: "flex", flexDirection: "column", alignItems: "center", minWidth: 56,
          }}>
            <CropIcon kind={id} size={26} />
            <span style={{ fontSize: 10, color: CROPS[id].type === "lure" ? "#ffb3e6" : "#c8f59a" }}>
              {!isTouch() && `${i + 1} · `}{CROPS[id].type}
            </span>
          </button>
        ))}
      </div>
      )}

      {!isTouch() && (
        <div style={{ position: "absolute", bottom: 4, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,0.45)", fontSize: 11, zIndex: 5, pointerEvents: "none" }}>
          WASD move · E action (hold to befriend) · F menu · Q pet · R creatures · 1–4 seeds
        </div>
      )}
      {/* the menu button: shows when what you're next to has a menu */}
      {!manager && !menu && !isTouch() && target && (HAS_MENU.has(target.kind) || target.kind === "house") && (
        <button data-menu-open onClick={openMenu} style={{ ...smallBtn, position: "absolute", bottom: portrait ? 236 : 96, left: "50%", transform: "translateX(-50%)", zIndex: 21, background: "rgba(15,12,30,0.85)", border: `2px solid ${C.accent}`, color: C.accent, fontWeight: 900 }}>
          F · {menuLabel(target, world)}
        </button>
      )}
      {levelUps.length > 0 && world && <LevelUp ups={levelUps} world={world} nameOf={(id) => cap(nameOf(id))} myId={myId} onClose={closeLevelUps} />}
      {menu && world && (
        <FarmMenu target={menu} world={world} W={W} myId={myId} nameOf={nameOf} colorOf={colorOf} seed={seed} onClose={() => setMenu(null)}
          partnerId={partnerId} partnerHere={!!net.partnerOnline && !solo} startRun={(kind, level) => { setMenu(null); startRun(kind, level); }}
          openRanch={(tab) => { setMenu(null); openRanch(tab); }} openEggPick={(hid) => { setMenu(null); setEggPick(hid); }} openFarmer={() => { setMenu(null); setFarmerOpen(true); }} />
      )}

      {!manager && (
        <TouchControls stickRef={stickRef} onAction={pressAction} onActionEnd={releaseAction} onPet={doPet}
          actionLabel={actionLabel} showPet={!!targetCreature} onMenu={openMenu} showMenu={!!target && (HAS_MENU.has(target.kind) || target.kind === "house") && !menu} />
      )}

      {/* "while you were away" nudge (Walk mode) */}
      {!manager && !roster && world.report && world.report.to > reportSeen && (
        <button onClick={() => openRanch("overview")} style={{ ...smallBtn, position: "absolute", top: 84, left: "50%", transform: "translateX(-50%)", zIndex: 31, background: "rgba(255,214,90,0.95)", color: "#2a1d00", border: "none", fontWeight: 900 }}>
          The farm kept going while you were away · see what happened
        </button>
      )}

      {/* Ranch: Manager mode (big panel, farm keeps running beside it) or the Walk-mode drawer */}
      {(manager || roster) && (
        <RanchPanel world={world} W={W} myId={myId} nameOf={nameOf} colorOf={colorOf}
          layout={manager ? "manager" : "drawer"} tab={ranchTab} onOpenBook={() => setBook(true)}
          onClose={() => { setRoster(false); setReportSeen(readSeen()); }}
          onSwitchMode={() => setMode(manager ? "walk" : "manage")}
          onFollow={(cid) => W.dispatch({ type: "follow", cid })}
          onWatchExpedition={(id) => { setWatchExp(id); setRoster(false); }}
          reportKey={reportKey} />
      )}

      {partnerRun && !myRun && (
        <div style={{ position: "absolute", top: 84, left: "50%", transform: "translateX(-50%)", zIndex: 35, display: "flex", alignItems: "center", gap: 10, padding: "8px 10px 8px 14px", borderRadius: 14, background: "rgba(15,12,30,0.9)", border: `1px solid ${C.accent2}`, color: C.text, fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>
          {partnerRun.kind === "skirmish" ? (partnerRun.level === "rival" ? `${cap(nameOf(partnerId))} is fighting the rival at the Sparring Yard: help out (2 creatures each)` : `${cap(nameOf(partnerId))} challenged you to a fight at the Sparring Yard!`) : partnerRun.kind === "wilds" ? `${cap(nameOf(partnerId))} is planning a trip into the Wilds` : partnerRun.kind === "defend" ? `${cap(nameOf(partnerId))} is getting ready to defend the farm` : RUNS.find(r => r.id === partnerRun.kind)?.mini ? `${cap(nameOf(partnerId))} is playing ${runName(partnerRun.kind)}` : `${cap(nameOf(partnerId))} is on a ${RUNS.find(r => r.id === partnerRun.kind)?.name ?? "run"} run (${LEVELS[partnerRun.level]?.name})`}
          <button onClick={joinRun} style={{ ...smallBtn, background: C.accent2, color: "#06202a", border: "none" }}>Join</button>
          <button onClick={() => setPartnerRun(null)} style={{ ...smallBtn, padding: "7px 9px" }} aria-label="dismiss">x</button>
        </div>
      )}

      {book && world && (
        <div style={overlayStyle} onClick={() => setBook(false)}>
          <div style={{ ...panelStyle, maxWidth: 760, width: "calc(100% - 24px)", maxHeight: "calc(100svh - 24px)", overflowY: "auto", alignItems: "stretch" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}><button onClick={() => setBook(false)} style={smallBtn}>close</button></div>
            <StickerBook world={world} W={W} big />
          </div>
        </div>
      )}
      {eggPick && world && (
        <EggPicker world={world} hid={eggPick} myId={myId} leader={myLeader()} canAct={W.canAct}
          onMake={(a, b) => { W.dispatch({ type: "make_egg", hid: eggPick, a, b }); setEggPick(null); }} onClose={() => setEggPick(null)} />
      )}
      {party && world?.creatures?.[party] && (
        <HatchParty c={world.creatures[party]} world={world} mine={world.creatures[party].owner === myId}
          onName={(name) => name && W.dispatch({ type: "rename", cid: party, name })} onClose={() => setParty(null)} />
      )}
      {farmerOpen && world && <FarmerPanel world={world} myId={myId} partnerId={solo ? null : partnerId} nameOf={nameOf} W={W} onClose={() => setFarmerOpen(false)} />}
      {watchExp && world && !myRun && (
        <div style={{ position: "absolute", inset: 0, zIndex: 70, display: "flex", flexDirection: "column" }}>
          <ExpeditionWatch world={world} W={W} myId={myId} expId={watchExp} nameOf={nameOf} ui={{ ItemIcon, EggIcon, clock: fmtClock }} onExit={() => setWatchExp(null)} />
        </div>
      )}
      {!myRun && !board && !party && !watchExp && world && (() => {
        const pc = (world.postcards || []).find(p => p.by === String(myId));
        return pc ? <Postcard key={pc.id} pc={pc} world={world} ui={{ ItemIcon, EggIcon, Portrait }} onClose={() => W.dispatch({ type: "postcard_seen", id: pc.id })} /> : null;
      })()}
      {board && (
        <RunBoard leader={myLeader()} world={world} partnerRun={partnerRun} partnerName={cap(nameOf(partnerId))}
          onStart={startRun} onJoin={joinRun} onClose={() => setBoard(false)} canAct={W.canAct} myId={myId} dispatch={W.dispatch}
          onExpeditions={() => { setBoard(false); openRanch("expeditions"); }} />
      )}

      {(myRun?.kind === "wilds" || myRun?.kind === "defend") && (
        <WildsRun key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} tripHost={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline}
          nameOf={nameOf} onExit={exitRun} mode={myRun.kind} />
      )}

      {myRun?.kind === "market" && (
        <MarketRush key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />
      )}
      {myRun?.kind === "fair" && (
        <CreatureFair key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />
      )}
      {myRun?.kind === "skirmish" && <SkirmishRun key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} mode={myRun.level === "rival" ? "rival" : "versus"} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />}
      {myRun?.kind === "story" && <StoryRun key={runKey} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />}
      {myRun?.kind === "gauntlet" && <Gauntlet key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />}
      {myRun?.kind === "squads" && <SquadBattle key={runKey} world={world} W={W} myId={myId} onExit={exitRun} />}
      {myRun?.kind === "frontier" && <FrontierRun world={world} W={W} myId={myId} onExit={exitRun} />}
      {myRun?.kind === "hill" && (
        <HillClimb key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />
      )}
      {myRun?.kind === "races" && (
        <CritterRaces key={runKey} onAgain={myRun.host ? againRun : undefined} net={net} host={myRun.host} world={world} W={W} myId={myId} partnerId={partnerId} partnerHere={!!net.partnerOnline} nameOf={nameOf} onExit={exitRun} />
      )}
      {myRun?.kind === "stampede" && (() => {
        const leader = myLeader();
        return (
          <StampedeRun key={runKey} net={net} runHost={myRun.host} level={myRun.level} species={leader?.species || "mossling"} hue={leader?.traits?.hue ?? 0} pens={world.penSlots || 4}
            myName={cap(nameOf(myId))}
            crews={{ 0: crewOf(world, myRun.host ? myId : partnerId), 1: crewOf(world, myRun.host ? partnerId : myId) }}
            onCrewGo={(cids) => cids.length && W.dispatch({ type: "stampede_go", cids })}
            partnerName={cap(nameOf(partnerId))}
            onAdopt={(c) => W.dispatch({ type: "adopt", species: c.species, hue: c.hue, size: c.size, rare: !!c.rare, r: Math.random() })}
            onWin={(level) => W.dispatch({ type: "run_won", level })}
            onLoot={(l) => W.dispatch({ type: "run_loot", level: l.level, coins: l.coins, goods: l.goods, egg: l.egg, crew: l.crew, secs: l.secs, r: Math.random() })}
            onExit={exitRun} />
        );
      })()}


      {needsStarter && (
        <StarterPicker taken={world.starters} onPick={(species) => W.dispatch({ type: "choose_starter", species, r: Math.random() })} canAct={W.canAct} />
      )}
    </div>
  );
}

// ── Labels ────────────────────────────────────────────────────────────────────
const VISITOR_WARN = (v) => v.age > 120 && !(v.heldAt && Date.now() - v.heldAt < 4000);   // (not while you're befriending it)

// things with an on-farm menu (F)
const HAS_MENU = new Set(["creature", "workshop", "building", "patch", "trough", "storage", "hatchery", "plot"]);
const MENU_BUILDINGS = ["dummy", "station", "stall", "hatmaker", "sanctuary"];   // (the Sparring Yard has its own, bigger spot)
function menuLabel(t, world) {
  if (t.kind === "creature") return `${world.creatures[t.id]?.name || "creature"}'s menu`;
  if (t.kind === "workshop") return `${WORKSHOPS[t.id].name} menu`;
  if (t.kind === "building") return `${BUILDINGS[t.id].name} menu`;
  if (t.kind === "patch") return `Build here`;
  if (t.kind === "house") return "Your farmer";
  return "Menu";
}
function promptFor(t, world, now, seed, offering) {
  if (!t) return null;
  if (t.kind === "sign") return "Go on a run";
  if (t.kind === "patch") { const p = patchInfo(world, t.id); return p ? `Empty spot: ${p.name} · ${p.cost} coins` : null; }
  if (t.kind === "building" && t.id === "yard") return "Sparring Yard";
  if (t.kind === "building") return BUILDINGS[t.id].name;
  if (t.kind === "storage") return "Storage";
  if (t.kind === "house") return "Your house · farmer level & perks";
  if (t.kind === "trough") {
    const have = STORE_ITEMS.reduce((n, k) => n + (world.trough?.[k] || 0), 0), capN = troughCap(world);
    const stored = STORE_ITEMS.reduce((n, k) => n + Math.floor(world.food?.[k] || 0), 0);
    return have >= capN ? `Trough is full (${have}/${capN})` : stored ? `Fill the trough (${have}/${capN})` : "Trough · no food in storage";
  }
  if (t.kind === "buypen") {
    return `Build pen spot ${penSlots(world) + 1} · ${penPriceText(world)}${canBuyPen(world) ? "" : " (not enough yet)"}`;
  }
  if (t.kind === "buyplot") {
    const cost = plotCost(world.plots.length + 1);
    return `Buy plot ${world.plots.length + 1} · ${cost} coins${(world.coins || 0) < cost ? ` (you have ${Math.floor(world.coins || 0)})` : ""}`;
  }
  if (t.kind === "hatchery") {
    const h = (world.hatcheries || []).find(x => x.id === t.id), e = h?.egg;
    if (!e) return "Hatchery · make an egg!";
    const pct = Math.floor((e.progress || 0) * 100);
    if (e.stage === "laying") return `${world.creatures[e.a]?.name || "?"} and ${world.creatures[e.b]?.name || "?"} are making an egg (${pct}%) · tap to help`;
    return `${RARITY_INFO[e.rarity].name} egg · tap to keep it warm (${pct}%)`;
  }
  if (t.kind === "workshop") {
    const ws = WORKSHOPS[t.id], st = world.workshops?.[t.id] || {};
    const miss = missingInputs(world, ws.needs).map(([k]) => ITEMS[k].name.toLowerCase());
    const recipe = Object.entries(ws.needs).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(" + ");
    if (miss.length) return `${ws.name} · needs ${miss.join(" and ")} (${recipe})`;
    return `${ws.name} · help make ${ITEMS[ws.makes].name.toLowerCase()} (${Math.floor((st.progress || 0) * 100)}%)`;
  }
  if (t.kind === "plot") {
    const crop = world.plots[t.i];
    if (!crop) return `Plant ${CROPS[seed].name}`;
    const g = growth(crop, now);
    if (g < 1) return `${CROPS[crop.kind].name} ready in ${Math.ceil((1 - g) * CROPS[crop.kind].grow / 1000)}s`;
    return CROPS[crop.kind].type === "food" ? `Harvest ${CROPS[crop.kind].name}` : "Luring... something will come";
  }
  if (t.kind === "visitor") {
    const v = world.visitors.find(x => x.id === t.id);
    if (!v) return null;
    const sp = SPECIES[v.species];
    const has = (world.food[sp.food] || 0) > 0;
    const full = Object.values(world.creatures).filter(c => c.housed).length >= homeSpots(world);
    const warn = full ? " · pens are full, it'll wait in the meadow" : "";
    if (offering) return `Befriending… ${Math.floor(v.trust)}%${warn}`;
    return `Hold to befriend · loves ${CROPS[sp.food].name}${has ? "" : " (you have none, slower)"}${warn}`;
  }
  if (t.kind === "creature") {
    const c = world.creatures[t.id];
    if (!c) return null;
    const anyFood = STORE_ITEMS.some(k => (world.food[k] || 0) >= 1);
    const feed = c.hunger >= FEED_BELOW ? "not hungry" : anyFood ? "Feed" : "no food!";
    return `${c.name}${stateOf(c) === "meadow" ? " · no pen spot" : ""} · ${feed} · Pet`;
  }
  return null;
}

function buttonLabel(t, world, now, seed) {
  if (!t) return "";
  if (t.kind === "sign") return "RUNS";
  if (t.kind === "patch") return "BUILD";
  if (t.kind === "building" || t.kind === "storage") return "OPEN";
  if (t.kind === "house") return "FARMER";
  if (t.kind === "trough") return "FILL";
  if (t.kind === "buypen") return canBuyPen(world) ? "BUILD" : "";
  if (t.kind === "buyplot") return (world.coins || 0) >= plotCost(world.plots.length + 1) ? "BUY" : "";
  if (t.kind === "workshop") return missingInputs(world, WORKSHOPS[t.id].needs).length ? "" : "CRAFT";
  if (t.kind === "hatchery") { const h = (world.hatcheries || []).find(x => x.id === t.id); return h?.egg ? "WARM" : "EGG"; }
  if (t.kind === "plot") {
    const crop = world.plots[t.i];
    if (!crop) return "PLANT";
    return CROPS[crop.kind].type === "food" && growth(crop, now) >= 1 ? "HARVEST" : "";
  }
  if (t.kind === "visitor") return "HOLD";
  if (t.kind === "creature") return world.creatures[t.id]?.hunger < FEED_BELOW ? "FEED" : "";
  return "";
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ── Run board (the signpost) ──────────────────────────────────────────────────
// A player's Stampede crew, ready for the run: [{ cid, species, hue, size, rare, fight, name }]
function crewOf(world, uid) {
  if (uid == null) return [];
  return ((world?.crew || {})[uid] || []).map(id => world.creatures[id])
    .filter(c => c && (!c.away || c.away === "stampede") && !c.nest && c.grow == null)
    .slice(0, CREW_MAX)
    .map(c => ({ cid: c.id, species: c.species, hue: c.traits?.hue, size: c.traits?.size || 1, rare: !!c.traits?.rare, fight: c.skills?.fight || 1, name: c.name }));
}

function CrewPicker({ world, myId, dispatch, canAct, leader }) {
  const mine = (world?.crew || {})[myId] || [];
  const options = Object.values(world?.creatures || {})
    .filter(c => canManage(c, myId) && c.grow == null && !c.nest && (!c.away || c.away === "stampede"))
    .sort((a, b) => (b.skills?.fight || 1) - (a.skills?.fight || 1));
  const toggle = (id) => {
    const next = mine.includes(id) ? mine.filter(x => x !== id) : mine.length >= CREW_MAX ? mine : [...mine, id];
    dispatch({ type: "set_crew", cids: next });
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 10px", borderRadius: 10, background: "rgba(0,0,0,0.2)" }}>
      <span style={{ fontSize: 12, color: C.dim }}>
        <b style={{ color: C.text }}>Your crew ({mine.length}/{CREW_MAX})</b>: you run as your farmer, and these farm creatures start in your herd. Higher Fight = tougher, and they count extra for herd abilities. They can't be snatched and always come home (with some Fight practice).
      </span>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {options.map(c => {
          const on = mine.includes(c.id);
          return (
            <button key={c.id} data-crew={c.id} disabled={!canAct || (!on && mine.length >= CREW_MAX)} onClick={() => toggle(c.id)}
              style={{ ...smallBtn, padding: "3px 8px 3px 3px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4, ...(on ? { background: C.accent, color: "#1a1300", border: "none" } : {}), opacity: !on && mine.length >= CREW_MAX ? 0.45 : 1 }}>
              <Portrait species={c.species} traits={c.traits} size={22} /> {c.name} <span style={{ opacity: 0.7 }}>Fi {c.skills?.fight || 1}</span>
            </button>
          );
        })}
        {!options.length && <span style={{ fontSize: 12, color: C.faint }}>No one free.</span>}
      </div>
    </div>
  );
}

// what the shared loot (runLoot.js) comes to for a run, in words
const RUN_MIN = { frontier: 3, squads: 3, market: 2, fair: 2, races: 1.5, hill: 1.5, story: 1.5, skirmish: 2, gauntlet: 10, wilds: 12, defend: 5, stampede: 7 };
const runShare = (r) => {
  const m = RUN_MIN[r.id] || 5;
  if (m >= 10) return `${Math.round(m / 10)} Medal and ${Math.round(m / 5)} crystals a run`;
  if (m >= 5) return `a Medal every ${Math.round(10 / m)} runs, ${Math.round(m / 5)} crystal a run`;
  return `a Medal every ${Math.round(10 / m)} ${r.id === "story" || r.id === "skirmish" ? "battles" : "games"}, a crystal every ${Math.round(5 / m)}`;
};

function RunCard({ r, world, canAct, onStart, onExpeditions, onStampede }) {
  const [open, setOpen] = useState(false);
  const out = !!world?.wilds && (r.id === "wilds" || r.id === "defend");
  const action = r.id === "expeditions" ? onExpeditions : r.id === "stampede" ? onStampede : () => onStart(r.id, "easy");
  const label = r.id === "expeditions" ? "Send a team" : out ? "Squad is out" : r.play;
  const status = r.id === "expeditions" ? ((world?.expeditions || []).length ? `${world.expeditions.length} team${world.expeditions.length === 1 ? " is" : "s are"} out now` : "Nobody's out right now")
    : r.id === "stampede" ? `${LEVEL_ORDER.filter(id => world?.runsBeaten?.[id]).length}/${LEVEL_ORDER.length} levels beaten`
    : r.id === "story" ? `Chapter ${world?.story?.ch || 1}: ${Object.keys(world?.story?.cleared || {}).length} battles won` : null;
  return (
    <div data-run={r.id} style={{ padding: 12, borderRadius: 14, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", flexDirection: "column", gap: 7 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontWeight: 900, fontSize: 16, flex: 1 }}>{r.name}</span>
        <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: "rgba(255,255,255,0.08)", color: C.dim }}>{r.time}</span>
        <span style={{ fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: "rgba(120,200,255,0.12)", color: "#9fd8ff" }}>{r.who}</span>
      </div>
      <span style={{ fontSize: 13 }}>{r.pitch}</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, padding: "8px 10px", borderRadius: 10, background: "rgba(0,0,0,0.22)" }}>
        <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.08em", color: "#ffd65a" }}>LOOT</span>
        <span style={{ fontSize: 12, color: "#ffe9a0", display: "flex", gap: 7, alignItems: "center", fontWeight: 800 }}>
          <MedalIcon size={13} /> Medals and wild crystals, like every run{r.id === "expeditions" ? " (1 Medal per 8 fights won)" : ` (about ${runShare(r)})`}
        </span>
        {r.loot.map((l, i) => (
          <span key={i} style={{ fontSize: 12, color: C.text, display: "flex", gap: 7, alignItems: "baseline" }}>
            <span style={{ width: 5, height: 5, borderRadius: 3, background: "#ffd65a", flex: "none", transform: "translateY(-2px)" }} />{l}
          </span>
        ))}
      </div>
      {open && <span style={{ fontSize: 12, color: C.dim }}>{r.how}</span>}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button onClick={() => setOpen(v => !v)} style={{ ...smallBtn, fontSize: 12, padding: "5px 10px" }}>{open ? "Hide how it works" : "How it works"}</button>
        <span style={{ flex: 1, fontSize: 11, color: C.faint, textAlign: "right" }}>{status}</span>
        <button data-mini={r.mini ? r.id : undefined} data-go-run={r.id} disabled={(!canAct && r.id !== "expeditions") || out} onClick={action} style={{ ...smallBtn, background: C.accent, color: "#1a1300", border: "none" }}>{label}</button>
      </div>
    </div>
  );
}

// Critter Stampede's prep screen: pick your crew, then a level (like the other runs' team screens).
function StampedePrep({ leader, world, canAct, myId, dispatch, onStart, onBack }) {
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>Critter Stampede</div>
        <button data-stampede-back onClick={onBack} style={smallBtn}>back to runs</button>
      </div>
      <div style={{ fontSize: 12, color: C.dim }}>1. Pick your crew (optional) · 2. Pick a level. Each level unlocks when you beat the one before.</div>
      <CrewPicker world={world} myId={myId} dispatch={dispatch} canAct={canAct} leader={leader} />
      {LEVEL_ORDER.map(id => {
        const L = LEVELS[id], open = levelUnlocked(world, id), beaten = !!world?.runsBeaten?.[id];
        return (
          <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(0,0,0,0.2)", opacity: open ? 1 : 0.5 }}>
            <span style={{ flex: 1 }}>
              <span style={{ fontWeight: 800, fontSize: 15 }}>{L.name}</span>
              {beaten && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 800, color: C.good }}>BEATEN</span>}
              <span style={{ display: "block", fontSize: 12, color: C.dim }}>{open ? L.desc : `Beat ${LEVELS[LEVEL_ORDER[LEVEL_ORDER.indexOf(id) - 1]].name} to unlock`}</span>
            </span>
            {open
              ? <button data-stampede-level={id} disabled={!canAct} onClick={() => onStart("stampede", id)} style={{ ...smallBtn, background: C.accent, color: "#1a1300", border: "none" }}>Head out</button>
              : <LockIcon />}
          </div>
        );
      })}
    </>
  );
}

function RunBoard({ leader, world, partnerRun, partnerName, onStart, onJoin, onClose, canAct, myId, dispatch, onExpeditions }) {
  const [prep, setPrep] = useState(false);       // Stampede prep screen
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...panelStyle, maxWidth: 560, maxHeight: "calc(100svh - 24px)", overflowY: "auto", alignItems: "stretch" }} onClick={e => e.stopPropagation()}>
        {prep ? <StampedePrep leader={leader} world={world} canAct={canAct} myId={myId} dispatch={dispatch} onStart={onStart} onBack={() => setPrep(false)} /> : <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Runs</div>
          <button onClick={onClose} style={smallBtn}>close</button>
        </div>
        {partnerRun && (
          <button disabled={!canAct} onClick={onJoin} style={{ ...smallBtn, padding: 12, background: C.accent2, color: "#06202a", border: "none", fontSize: 15 }}>
            {partnerRun.kind === "wilds" ? `Join ${partnerName}'s Wilds trip` : partnerRun.kind === "defend" ? `Help ${partnerName} defend the farm` : RUNS.find(r => r.id === partnerRun.kind)?.mini ? `Join ${partnerName}: ${runName(partnerRun.kind)}` : `Join ${partnerName}'s ${RUNS.find(r => r.id === partnerRun.kind)?.name ?? ""} run (${LEVELS[partnerRun.level]?.name})`}
          </button>
        )}
        {RUNS.filter(r => !r.hidden).map((r, i, list) => (
          <React.Fragment key={r.id}>
            {r.group && list[i - 1]?.group !== r.group && <div style={{ fontSize: 13, fontWeight: 900, color: C.dim, letterSpacing: "0.08em", textTransform: "uppercase", marginTop: 6 }}>{r.group}</div>}
            <RunCard r={r} world={world} canAct={canAct} onStart={onStart} onExpeditions={onExpeditions} onStampede={() => setPrep(true)} />
          </React.Fragment>
        ))}
        <div style={{ fontSize: 11, color: C.faint }}>The farm keeps going while you're out. Your partner gets a Join button.</div>
        </>}
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="20" viewBox="0 0 18 20" aria-label="locked">
      <path d="M4 9V6a5 5 0 0 1 10 0v3" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.2" />
      <rect x="1.5" y="9" width="15" height="10" rx="2.5" fill="rgba(255,255,255,0.6)" />
    </svg>
  );
}

// ── Starter picker ────────────────────────────────────────────────────────────
function StarterPicker({ onPick, canAct }) {
  const starters = Object.keys(SPECIES).filter(k => SPECIES[k].starter);
  return (
    <div style={overlayStyle}>
      <div style={{ ...panelStyle, maxWidth: 560 }}>
        <div style={{ fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", color: C.dim }}>welcome to the farm</div>
        <div style={{ fontSize: 24, fontWeight: 800 }}>Pick your first creature</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          {starters.map(id => {
            const sp = SPECIES[id];
            return (
              <button key={id} disabled={!canAct} onClick={() => onPick(id)} style={{
                width: 150, padding: 12, borderRadius: 16, cursor: canAct ? "pointer" : "default", fontFamily: "inherit", color: C.text,
                background: "rgba(255,255,255,0.05)", border: `2px solid hsl(${sp.hue}, 60%, 55%)`,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
              }}>
                <Portrait species={id} traits={{ hue: sp.hue, size: 1, personality: "bold" }} size={96} />
                <span style={{ fontWeight: 800, fontSize: 16 }}>{sp.name}</span>
                <span style={{ fontSize: 12, color: C.dim, display: "flex", alignItems: "center", gap: 4 }}>{sp.element} · loves <CropIcon kind={sp.food} size={16} /></span>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 12, color: C.faint }}>it'll follow you around and bond with you</div>
      </div>
    </div>
  );
}

// ── Roster ────────────────────────────────────────────────────────────────────
function Roster({ world, myId, colorOf, nameOf, onFollow, onClose, canAct }) {
  const list = Object.values(world.creatures).sort((a, b) => {
    const am = a.owner === myId ? 0 : 1, bm = b.owner === myId ? 0 : 1;
    return am - bm || (a.born || 0) - (b.born || 0);
  });
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...panelStyle, maxWidth: 520, maxHeight: "80svh", overflowY: "auto", alignItems: "stretch" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}><Icon draw={drawPaw} size={22} /> Creatures ({list.length})</div>
          <button onClick={onClose} style={smallBtn}>close</button>
        </div>
        {list.length === 0 && <div style={{ color: C.dim }}>No creatures yet. Plant a lure crop (Sweetroot or Glowcap) to attract one!</div>}
        {list.map(c => {
          const sp = SPECIES[c.species];
          const mine = c.owner === myId;
          const canFollow = mine || (c.bond[myId] || 0) >= FOLLOW_BOND;
          const following = c.follow === myId;
          return (
            <div key={c.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: 10, borderRadius: 14, background: "rgba(255,255,255,0.04)", border: `1px solid ${mine ? colorOf(myId) : "rgba(255,255,255,0.08)"}` }}>
              <Portrait species={c.species} traits={c.traits} size={64} />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontWeight: 800 }}>
                  {c.name} <span style={{ color: C.dim, fontWeight: 600, fontSize: 12 }}>the {sp.name} · {c.traits.personality}</span>
                </div>
                <div style={{ fontSize: 11, color: C.faint, display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>{PERSONALITIES[c.traits.personality]} · loves <CropIcon kind={sp.food} size={14} /> · {mine ? "yours" : `${nameOf(c.owner)}'s`}</div>
                <Meter label="food" value={c.hunger} color="#ffb347" />
                <Meter label="happy" value={c.happy} color="#ff7ac8" />
                <div style={{ fontSize: 11, display: "flex", gap: 10 }}>
                  {Object.entries(c.bond).map(([uid, b]) => (
                    <span key={uid} style={{ color: colorOf(uid), display: "inline-flex", alignItems: "center", gap: 3 }}><Icon draw={(ctx, s) => drawHeart(ctx, s / 2, s / 2, s, colorOf(uid))} size={12} deps={[uid]} /> {nameOf(uid)} {Math.round(b)}</span>
                  ))}
                </div>
              </div>
              <button disabled={!canFollow || !canAct} onClick={() => onFollow(c.id)} title={canFollow ? "" : `needs ${FOLLOW_BOND} bond with you`} style={{
                ...smallBtn, opacity: canFollow ? 1 : 0.35, minWidth: 82,
                background: following ? "rgba(126,224,129,0.2)" : smallBtn.background,
              }}>
                {following ? "Back to pen" : "Walk with me"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Meter({ label, value, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: C.dim }}>
      <span style={{ width: 34 }}>{label}</span>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(0,0,0,0.4)" }}>
        <div style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: "100%", borderRadius: 3, background: value < 25 ? C.bad : color }} />
      </div>
    </div>
  );
}

// Small static drawing of a creature
function Portrait({ species, traits, size = 64 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const dpr = canvasDpr(2);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const s = size / 48;
    ctx.save();
    ctx.translate(size / 2, size * 0.86);
    ctx.scale(s, s);
    drawCreature(ctx, 0, 0, species, traits, { face: 1, t: 1 });
    ctx.restore();
  }, [species, traits, size]);
  return <canvas ref={ref} style={{ width: size, height: size, flexShrink: 0 }} />;
}

// ── Touch controls ────────────────────────────────────────────────────────────
function TouchControls({ stickRef, onAction, onActionEnd, onPet, actionLabel, showPet, onMenu, showMenu }) {
  const zoneRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, on: false });
  const R = 56;
  if (!isTouch()) return null;

  const setFromEvent = (e) => {
    const r = zoneRef.current.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / R, dy = (e.clientY - (r.top + r.height / 2)) / R;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    const dead = m < 0.18;
    stickRef.current = { x: dead ? 0 : dx, y: dead ? 0 : dy, active: true };
    setKnob({ x: dx * R, y: dy * R, on: true });
  };
  const end = () => { stickRef.current = { x: 0, y: 0, active: false }; setKnob({ x: 0, y: 0, on: false }); };

  const btn = (size, accent) => ({
    width: size, height: size, borderRadius: "50%", touchAction: "none", WebkitTapHighlightColor: "transparent",
    display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
    fontWeight: 800, fontSize: 12, lineHeight: 1.1, padding: 4, boxSizing: "border-box",
    background: accent ? "rgba(255,204,77,0.22)" : "rgba(245,230,200,0.14)",
    border: `2px solid ${accent ? "rgba(255,204,77,0.6)" : "rgba(245,230,200,0.3)"}`,
    color: accent ? C.accent : "rgba(245,230,200,0.85)",
  });

  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 22, pointerEvents: "none", display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 18px calc(18px + env(safe-area-inset-bottom, 0px))", ...noSelect }}>
      <div
        ref={zoneRef}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); setFromEvent(e); }}
        onPointerMove={(e) => { if (knob.on || e.buttons) setFromEvent(e); }}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
        style={{ pointerEvents: "auto", width: R * 2, height: R * 2, borderRadius: "50%", position: "relative", touchAction: "none", background: "rgba(245,230,200,0.08)", border: "2px solid rgba(245,230,200,0.2)" }}
      >
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 44, height: 44, borderRadius: "50%", background: knob.on ? "rgba(245,230,200,0.4)" : "rgba(245,230,200,0.22)", transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`, pointerEvents: "none" }} />
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-end", pointerEvents: "auto" }}>
        {showMenu && (
          <div data-touch-menu style={btn(60, false)}
            onPointerDown={(e) => { e.preventDefault(); onMenu(); }} onContextMenu={e => e.preventDefault()}>
            MENU
          </div>
        )}
        {showPet && (
          <div style={btn(60, false)}
            onPointerDown={(e) => { e.preventDefault(); onPet(); }} onContextMenu={e => e.preventDefault()}>
            PET
          </div>
        )}
        <div style={{ ...btn(88, true), opacity: actionLabel ? 1 : 0.4 }}
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); onAction(); }}
          onPointerUp={onActionEnd} onPointerCancel={onActionEnd} onLostPointerCapture={onActionEnd}
          onContextMenu={e => e.preventDefault()}>
          {actionLabel || "ACTION"}
        </div>
      </div>
    </div>
  );
}

// ── Icons (drawn with code, no emojis) ───────────────────────────────────────
// draw(ctx, size) — or pass one of the drawFarm sprite functions, which take (ctx, cx, cy, size)
function Icon({ draw, size = 18, deps = [] }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (draw.length >= 4) draw(ctx, size / 2, size / 2, size);   // sprite fn (ctx, cx, cy, size)
    else draw(ctx, size);
  }, [draw, size, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} style={{ width: size, height: size, display: "inline-block", verticalAlign: "middle", flexShrink: 0 }} />;
}
function CropIcon({ kind, size = 18 }) {
  return <Icon draw={(ctx, s) => drawCropSprite(ctx, kind, s / 2, s / 2, s, 1)} size={size} deps={[kind]} />;
}
function CrystalDot() {
  return <svg width="12" height="14" viewBox="0 0 12 14" style={{ flex: "none" }}><path d="M6 0l5 4-5 10L1 4z" fill="#7ff0e0" stroke="#2f9c8f" strokeWidth="1" /><path d="M6 0l2 4H4z" fill="#d8fff9" /></svg>;
}
function CoinDot() {
  return <span style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: "#ffd65a", boxShadow: "inset 0 0 0 2px #e0a82e" }} />;
}
function Dot({ color }) {
  return <span style={{ display: "inline-block", width: 9, height: 9, borderRadius: "50%", background: color, verticalAlign: "middle" }} />;
}

// ── Little UI bits ────────────────────────────────────────────────────────────
const noSelect = {
  userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent",
};
function Chip({ children, color = C.text }) {
  return <span style={{ padding: "5px 10px", borderRadius: 999, background: "rgba(15,12,30,0.7)", border: "1px solid rgba(255,255,255,0.12)", color, display: "inline-flex", alignItems: "center", gap: 5 }}>{children}</span>;
}
// ── Kid-friendly egg picker (walk mode, at an empty Hatchery) ────────────────
// Big pictures, no menus: your follower + whoever you tap make an egg.
function EggPicker({ world, hid, myId, leader, canAct, onMake, onClose }) {
  const [partner, setPartner] = useState(null);
  const free = (c) => c && c.housed && !c.away && c.grow == null && !c.nest;
  const ok = (c) => free(c) && canManage(c, myId);
  const first = ok(leader) ? leader : null;
  const [pickA0] = [first?.id || null];
  const mineList = Object.values(world.creatures).filter(c => ok(c) && !c.follow);
  // first parent: yours. Friend: anyone on the farm (your partner's creatures too)
  const anyList = (a) => Object.values(world.creatures).filter(c => free(c) && c.id !== a && (!c.follow || c.id === first?.id));
  const [pickA, setPickA] = useState(pickA0);
  const A = world.creatures[pickA], B = world.creatures[partner];
  const preview = A && B ? eggPreview(A, B) : null;
  const room = roomForBaby(world);
  const afford = preview && room && preview.every(o => canAfford(world, o.rarity));
  const best = preview?.[0];
  const card = (c, on, onClick) => (
    <button key={c.id} onClick={onClick} style={{ ...smallBtn, padding: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, width: 96,
      ...(on ? { background: C.accent, color: "#1a1300", border: "none" } : {}) }}>
      <Portrait species={c.species} traits={c.traits} size={64} />
      <span style={{ fontWeight: 800, fontSize: 13 }}>{c.name}</span>
    </button>
  );
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...panelStyle, maxWidth: 560, maxHeight: "calc(100svh - 24px)", overflowY: "auto", alignItems: "stretch" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 22, fontWeight: 900 }}>Make an egg!</div>
          <button onClick={onClose} style={smallBtn}>close</button>
        </div>
        {(() => {
          const info = suggestInfo(world, myId), sug = info.best;
          if (!sug) return <div data-sug-why style={{ fontSize: 13, color: C.dim, textAlign: "center" }}>No sticker suggestion right now. {SUGGEST_WHY[info.why]}</div>;
          return sug && (
            <button onClick={() => { setPickA(sug.a); setPartner(sug.b); }} style={{ ...smallBtn, padding: "10px 14px", fontSize: 15, fontWeight: 900, background: "linear-gradient(90deg, #ffd65a, #ff9ac6)", color: "#3a0020", border: "none" }}>
              Find me a new sticker! ({Math.round(sug.chance * 100)}% chance)
            </button>
          );
        })()}
        {!pickA ? (
          <>
            <div style={{ fontSize: 14, color: C.dim }}>Who's the first parent?</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{mineList.map(c => card(c, false, () => setPickA(c.id)))}</div>
            {!mineList.length && <div style={{ color: C.faint }}>None of your creatures are free. They need a pen spot and can't be babies.</div>}
          </>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15 }}>
              {A && card(A, true, () => { setPickA(null); setPartner(null); })}
              <span style={{ fontSize: 28, fontWeight: 900, color: "#ff8ab8" }}>+</span>
              {B ? card(B, true, () => setPartner(null)) : <span style={{ color: C.dim }}>tap a friend below</span>}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{anyList(pickA).filter(c => c.id !== partner).map(c => card(c, false, () => setPartner(c.id)))}</div>
            {!anyList(pickA).length && <div style={{ color: C.faint }}>Nobody else is free. Creatures need a pen spot to make eggs.</div>}
          </>
        )}
        {preview && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center", padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.05)" }}>
            {newStickerChance(world, A, B) > 0
              ? <div style={{ fontSize: 14, fontWeight: 900, color: "#ff8ab8" }}>{Math.round(newStickerChance(world, A, B) * 100)}% chance of a NEW sticker!</div>
              : <div style={{ fontSize: 12, color: C.dim }}>You already have every sticker these two can make.</div>}
            <div style={{ fontSize: 14 }}>Most likely: <b>{best.types.length === 1 ? `a ${SPECIES[best.types[0]].name}` : `a ${best.types.map(t => SPECIES[t].name).join("-")} mix`}</b> ({Math.round(best.chance * 100)}%)</div>
            <EggCostList preview={preview} world={world} big />
            <button disabled={!afford || !canAct} onClick={() => onMake(A.id, B.id)} style={{ ...smallBtn, padding: "12px 26px", fontSize: 18, fontWeight: 900, background: afford ? "#ff8ab8" : undefined, color: afford ? "#3a0020" : undefined, border: "none" }}>
              {afford ? "Make an egg!" : !room ? "Build a pen spot first" : "Need more food"}
            </button>
            <div style={{ fontSize: 12, color: C.faint }}>Then come back and tap the Hatchery to keep the egg warm. It hatches faster!</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Hatch party: the baby pops out, big and bouncy, and you get to name it ───
function HatchParty({ c, world, mine, onName, onClose }) {
  const [name, setName] = useState(c.name);
  const [t0] = useState(() => performance.now());
  const [, force] = useState(0);
  useEffect(() => { let raf; const loop = () => { force(n => n + 1); if (performance.now() - t0 < 1600) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf); }, [t0]);
  const k = Math.min(1, (performance.now() - t0) / 900);
  const bounce = k < 1 ? 0.3 + 0.7 * (1 - Math.cos(k * Math.PI * 2.5) * (1 - k)) : 1;
  const isNew = c.genes && (world.dex || {})[comboKey(c.genes)] === 1;
  const R = c.rarity && RARITY_INFO[c.rarity];
  const done = () => { if (mine && name.trim() && name.trim() !== c.name) onName(name.trim()); onClose(); };
  return (
    <div style={overlayStyle} onClick={done}>
      <div style={{ ...panelStyle, maxWidth: 380, alignItems: "center", textAlign: "center", gap: 8 }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 2, color: R?.color || C.accent }}>{R ? `${R.name.toUpperCase()} EGG` : "AN EGG"} HATCHED!</div>
        <div style={{ transform: `scale(${bounce})`, transition: "none", filter: c.traits?.rare ? "drop-shadow(0 0 14px #ffd65a)" : "none" }}>
          <Portrait species={c.species} traits={c.traits} size={150} />
        </div>
        {isNew && <div style={{ fontSize: 15, fontWeight: 900, color: "#ff8ab8" }}>NEW MIX! Nobody's hatched one of these before!</div>}
        {c.traits?.rare && <div style={{ fontSize: 14, fontWeight: 900, color: "#ffd65a" }}>It's GOLDEN!</div>}
        <div style={{ fontSize: 13, color: C.dim }}>{typeLabel(c)}</div>
        {mine ? (
          <>
            <div style={{ fontSize: 13, color: C.dim }}>Give your baby a name:</div>
            <input value={name} maxLength={14} onChange={e => setName(e.target.value)} onKeyDown={e => { e.stopPropagation(); if (e.key === "Enter") done(); }}
              ref={el => { if (el && !el.dataset.focused) { el.dataset.focused = "1"; el.focus({ preventScroll: true }); el.select(); } }} onFocus={e => e.target.select()}
              style={{ userSelect: "text", WebkitUserSelect: "text", fontSize: 22, fontWeight: 900, textAlign: "center", padding: "8px 10px", borderRadius: 12, border: "2px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.3)", color: C.text, width: 220, fontFamily: "inherit" }} />
          </>
        ) : <div style={{ fontSize: 22, fontWeight: 900 }}>{c.name}</div>}
        <button onClick={done} style={{ ...smallBtn, padding: "10px 24px", fontSize: 16, fontWeight: 900, background: C.accent, color: "#1a1300", border: "none" }}>Hello, {name.trim() || c.name}!</button>
        <div style={{ fontSize: 12, color: C.faint }}>Pet your baby to help it grow up faster.</div>
      </div>
    </div>
  );
}

const smallBtn = {
  padding: "7px 11px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700,
  background: "rgba(15,12,30,0.7)", border: "1px solid rgba(255,255,255,0.15)", color: C.text,
};
const overlayStyle = {
  position: "absolute", inset: 0, zIndex: 60, background: "rgba(5,4,12,0.72)",
  display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
};
const panelStyle = {
  width: "100%", background: "#1a1630", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 18,
  padding: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: C.text, textAlign: "left",
  boxSizing: "border-box",
};