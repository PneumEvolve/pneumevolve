// Chasing Utopia: the page. React draws the menus, game.js runs everything on the canvas.
import { useEffect, useRef, useState } from "react";
import { createGame, lastSlot, listSaves, setSlot, wipeSave } from "./game.js";
import { EMBLEMS, ICONS, MOONS, portrait } from "./art.js";
import "./ChasingUtopia.css";

function Bar({ value, max, className = "", color }) {
  const width = max ? Math.min(100, (value / max) * 100) : 100;
  return (
    <span className={`cu-bar ${className}`}>
      <i style={{ width: `${width}%`, background: color }} />
    </span>
  );
}

// One moon for each of the 6 days, and then it starts over
const MOON = ["Full moon", "Half moon", "Crescent moon", "New moon", "Crescent moon", "Half moon"];

// Green adds wildness and purple takes it away, everywhere. Comfort doesn't have a color.
const TINT = { 1: "var(--cu-leaf)", [-1]: "#c9a9ff" };
const signed = (n) => (n ? `${n > 0 ? "+" : "−"}${Math.abs(n)}` : "0");
const Wild = ({ n, children }) => (
  <b style={n ? { color: TINT[Math.sign(n)] } : undefined}>
    {signed(n)}
    {children}
  </b>
);
// Finds the wildness in a sentence and colors it. {w:...} and {t:...} are marks from the game.
function Tint({ children }) {
  if (typeof children !== "string") return children;
  return children.split(/(\{[wt]:[^}]*\}|[+−]\d+ wildness)/).map((x, i) => {
    if (i % 2 === 0) return x;
    const mark = x.match(/^\{([wt]):(.*)\}$/),
      way = mark ? { w: 1, t: -1 }[mark[1]] : x[0] === "+" ? 1 : -1;
    return (
      <span key={i} style={{ color: TINT[way], fontWeight: 700 }}>
        {mark ? mark[2] : x}
      </span>
    );
  });
}

// What added wildness and what took it away, and what that comes to
const Sum = ({ up, down, net, short }) => (
  <span style={{ whiteSpace: "nowrap" }}>
    <b style={{ color: TINT[1] }}>+{up}</b> <b style={{ color: TINT[-1] }}>−{down}</b> ={" "}
    <Wild n={net}>{short ? "" : " wildness"}</Wild>
  </span>
);
function Halves({ up, down, net, short }) {
  const most = Math.max(10, up, down); // the den and a few other things go past 10
  return (
    <>
      <Bar value={up} max={most} className="cu-half" />
      <Bar value={down} max={most} className="cu-half cu-human" color={TINT[-1]} />
      <Sum up={up} down={down} net={net} short={short} />
    </>
  );
}

// ---------- A phone on its side ----------
// There's lots of room to the sides and almost none from top to bottom, so everything is laid out differently. The game
// covers the whole screen, and the buttons are where the right thumb is.
const FLAT = "(orientation: landscape) and (max-height: 500px) and (min-width: 540px) and (pointer: coarse)";
const isFlat = () => !!window.matchMedia?.(FLAT).matches,
  isTall = () => window.innerWidth <= 640 && !isFlat();
// First, what's on the screen all the time: what to do next, where he's been today, how wild he is, the day, and how much
// energy he has.
// Everything else is in the menu.
// Then the part for thumbs in general: every button has its own place, and nothing moves when another one shows up.
// From the bottom up on a phone: what he's carrying, Build and Menu, the action button, and picking things up above it.
const FLATCSS = `
.cu-root.cu-root{grid-template-rows:minmax(0,1fr)}
.cu-hud{position:absolute;inset:12px 12px auto;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px 12px;align-items:start;pointer-events:none;transition:opacity .15s}
.cu-root .cu-hud :is(.cu-next,.cu-between,.cu-wildness,.cu-day,.cu-power){background:#12241fe6;border:3px solid var(--cu-black)}
.cu-root .cu-hud button{pointer-events:auto}
.cu-next{grid-column:1;justify-self:start;max-width:360px;padding:6px 13px 7px;text-align:left;font-size:15px;line-height:1.35}
.cu-next b{display:block;font-size:17px;line-height:1.3;color:var(--cu-leaf)}
.cu-between{grid-column:2;display:flex;align-items:center;gap:10px;min-height:40px;padding:0 11px}
.cu-between img{height:22px;image-rendering:pixelated}
.cu-track{position:relative;width:200px;height:14px;background:var(--cu-black)}
.cu-track i{position:absolute}
/* At work in the city, it goes in the corner, so it isn't on top of how much of the shift is left */
.cu-hud .cu-city{grid-column:1;justify-self:start;gap:7px;padding:0 8px}
.cu-hud .cu-city .cu-track{width:104px}
.cu-fill{top:2px;bottom:2px}
.cu-tick{top:2px;bottom:2px;width:2px;background:#24443a}
.cu-noon{top:-3px;bottom:-3px;background:var(--cu-soft)}
.cu-here{top:-5px;bottom:-5px;width:9px;margin-left:-4px;background:var(--cu-ink);border:2px solid var(--cu-black);transition:left 2s linear}
.cu-gain{min-width:22px;text-align:center;font-size:17px}
.cu-corner{grid-column:3;justify-self:end;display:grid;grid-template-columns:auto auto;justify-content:end;justify-items:end;gap:6px}
.cu-corner:not(:has(.cu-wildness)){grid-template-columns:auto}
.cu-corner:not(:has(.cu-wildness)) .cu-day{justify-self:stretch;justify-content:space-between}
.cu-power{grid-column:1/-1;justify-self:stretch;display:flex;align-items:center;gap:8px;min-width:104px;height:28px;padding:0 9px 0 8px;pointer-events:auto}
.cu-power img{height:16px;image-rendering:pixelated}
.cu-root .cu-power .cu-bar{flex:1;width:auto;height:12px;padding:2px}
.cu-power .cu-bar i{transition:width .3s}
.cu-root .cu-power.cu-low .cu-bar i{background:var(--cu-warm)}
.cu-day,.cu-wildness{white-space:nowrap}
.cu-wildness{gap:5px}
.cu-wildness b{font-size:18px}
.cu-wildness.cu-off{color:var(--cu-warm)}
.cu-day,.cu-wildness{display:flex;align-items:center;gap:9px;min-height:40px;padding:0 13px;font-size:16px}
.cu-day b{font-size:18px}
.cu-day img{height:20px;image-rendering:pixelated}
.cu-root .cu-toasts{bottom:14px}
.cu-actions .cu-mid{grid-template-rows:auto;grid-auto-rows:minmax(0,auto)}
.cu-actions .cu-pocket{min-height:44px}
.cu-actions .cu-pocket .cu-spare button{background:#12241fd0;pointer-events:none}
.cu-goals{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:14px;align-items:start}
.cu-goals .cu-goal,.cu-goals .cu-also,.cu-menu .cu-list{background:#0f211c}
.cu-goals .cu-also button{padding:6px 12px;font-size:15px}
.cu-goals .cu-also p{font-size:15px}
.cu-menu .cu-list{padding:9px 12px 11px;font-size:15px}
.cu-menu .cu-list li{padding-top:5px}
.cu-menu .cu-checks{padding:0 12px 10px 24px;font-size:14px}
.cu-menu .cu-checks b{color:inherit}
.cu-menu .cu-checks small{display:block;color:var(--cu-soft)}
.cu-menu .cu-checks .cu-done small{display:inline;margin-left:4px}
.cu-menu .cu-sub{margin:20px 0 8px;font-size:17px;color:var(--cu-leaf)}
.cu-menu .cu-sub small{display:inline;margin-left:8px;font-weight:400}
.cu-menu .cu-more-buttons{margin:20px 0 0}
.cu-touch .cu-do{flex-direction:column;align-items:center;flex-wrap:nowrap}
.cu-root .cu-do .cu-idle{background:var(--cu-panel);color:var(--cu-soft);opacity:.55;box-shadow:none;transform:none;cursor:default}
.cu-touch .cu-actions .cu-do button{min-width:132px}
@media (max-width:640px){
.cu-root:not(.cu-flat) .cu-mid{display:contents}
.cu-root:not(.cu-flat) .cu-pocket{order:0}
.cu-root:not(.cu-flat) .cu-keys{order:1;flex-wrap:nowrap}
.cu-root:not(.cu-flat) .cu-do{order:2;flex-direction:column;align-items:flex-end}
.cu-root:not(.cu-flat) .cu-hud{inset:8px 8px auto;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto 1fr;gap:6px 12px}
.cu-root:not(.cu-flat) .cu-between{grid-column:1;grid-row:1}
.cu-root:not(.cu-flat) .cu-between{gap:7px;padding:0 8px}
.cu-root:not(.cu-flat) .cu-corner{display:contents}
.cu-root:not(.cu-flat) .cu-day{grid-column:2;grid-row:1;justify-self:end}
.cu-root:not(.cu-flat) .cu-wildness{grid-column:1/-1;grid-row:2;justify-self:end}
.cu-root:not(.cu-flat) .cu-power{grid-row:3;justify-self:end;width:100px;min-width:0}
.cu-root:not(.cu-flat) .cu-hud:not(:has(.cu-wildness)) .cu-power{grid-row:2}
.cu-root:not(.cu-flat) .cu-next{grid-column:1/-1;grid-row:2/4;max-width:min(300px,calc(100% - 112px))}
.cu-root:not(.cu-flat) .cu-track{width:min(112px,27vw)}
.cu-root:not(.cu-flat) .cu-day{padding:0 10px;gap:7px}
.cu-root:not(.cu-flat) .cu-toasts{bottom:132px;max-width:44%}
.cu-root:not(.cu-flat) .cu-tabs{gap:4px}
.cu-root:not(.cu-flat) .cu-menu-top{gap:6px}
.cu-root:not(.cu-flat) .cu-menu-top button{padding:0 8px;font-size:15px;flex:none}
}
.cu-flat{position:fixed;inset:0;z-index:2000;height:100vh;height:100dvh;min-height:0;overscroll-behavior:none;touch-action:manipulation}
.cu-flat .cu-stage{--l:max(8px,env(safe-area-inset-left));--r:max(8px,env(safe-area-inset-right));--b:max(8px,env(safe-area-inset-bottom))}
.cu-flat .cu-hud{inset:6px var(--r) auto var(--l)}
.cu-flat .cu-next{max-width:250px;padding:4px 10px 5px;font-size:13px;line-height:1.3}
.cu-flat .cu-next b{font-size:15px}
.cu-flat :is(.cu-between,.cu-wildness,.cu-day){min-height:32px;font-size:14px}
.cu-flat .cu-power{height:22px;gap:6px;min-width:92px;padding:0 7px}
.cu-flat .cu-power img{height:13px}
.cu-flat .cu-power .cu-bar{height:10px}
.cu-flat .cu-between img,.cu-flat .cu-day img{height:18px}
.cu-flat .cu-track{width:140px;height:12px}
.cu-flat .cu-toasts{left:calc(var(--l) + 100px);bottom:calc(var(--b) + 50px);max-width:40%;font-size:13px}
.cu-flat .cu-toasts span:not(.cu-hide){padding:2px 8px;line-height:1.3}
.cu-flat .cu-actions{inset:auto var(--r) var(--b) var(--l);display:block;height:42px;max-width:none}
.cu-flat .cu-mid{position:static;display:block}
.cu-flat .cu-pocket{position:absolute;left:50%;bottom:0;max-width:none;width:max-content;transform:translateX(-50%);gap:3px;margin:0;flex-wrap:nowrap}
.cu-flat .cu-actions .cu-pocket>.cu-slot>button{width:40px;min-height:40px;border-width:2px}
.cu-flat .cu-actions .cu-pocket>.cu-wide>button{width:83px}
.cu-flat .cu-mid>.cu-many{flex-wrap:wrap-reverse;justify-content:center;width:calc(100% - 318px)}
.cu-flat .cu-actions .cu-many>.cu-slot>button{width:35px;min-height:38px}
.cu-flat .cu-actions .cu-many>.cu-wide>button{width:73px}
.cu-flat .cu-many img{max-width:24px}
.cu-flat .cu-pocket b{font-size:13px;right:3px}
.cu-flat .cu-keys{position:absolute;right:0;bottom:0;flex-wrap:nowrap;gap:6px}
.cu-flat .cu-actions .cu-keys button{min-height:40px;padding:0 10px;font-size:14px;border-width:2px;box-shadow:0 3px 0 var(--cu-black)}
.cu-flat .cu-do{position:absolute;right:0;bottom:52px;display:flex;flex-direction:column;align-items:flex-end;gap:7px;max-width:44%}
.cu-flat .cu-actions .cu-do button{min-height:48px;padding:3px 18px;font-size:16px;line-height:1.2}
.cu-flat .cu-place{bottom:var(--b);width:max-content;max-width:calc(100% - 24px);display:flex;align-items:center;gap:14px;padding:8px 12px 11px;text-align:left}
.cu-flat .cu-place div{margin:0;flex:none}
.cu-flat .cu-place button{min-height:42px}
.cu-flat :is(.cu-talk,.cu-menu){padding:10px 14px;font-size:15px;line-height:1.4;overscroll-behavior:contain;border-width:3px}
.cu-flat .cu-menu{top:5px;width:min(900px,calc(100% - 20px - 2 * env(safe-area-inset-left)));max-height:calc(100% - 10px)}
.cu-flat .cu-talk{bottom:5px;width:min(760px,calc(100% - 20px));max-height:calc(100% - 10px)}
.cu-flat :is(.cu-talk,.cu-menu) h2{font-size:18px}
.cu-flat .cu-talk p{font-size:15px;margin-top:4px}
.cu-flat .cu-talk .cu-line{font-size:18px}
.cu-flat .cu-menu-top{top:-10px;margin:-10px -14px 8px;padding:7px 14px;border-width:0 0 3px}
.cu-flat .cu-menu-top button,.cu-flat .cu-tabs button{min-height:36px;padding:0 14px;border-width:2px}
.cu-flat .cu-choices{margin-top:8px;gap:7px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.cu-flat .cu-choices button{min-height:42px;padding:4px 12px;border-width:2px}
.cu-flat .cu-note{padding:2px 0 8px;font-size:14px}
.cu-flat .cu-carry{font-size:14px;gap:2px 14px}
.cu-flat :is(.cu-craft:not(.cu-log,.cu-saves),.cu-craft>div:has(>.cu-recipe)){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;align-content:start}
.cu-flat :is(.cu-craft:not(.cu-log,.cu-saves),.cu-craft>div:has(>.cu-recipe))>*{grid-column:1/-1}
.cu-flat :is(.cu-craft,.cu-craft>div)>:is(.cu-recipe,.cu-move){grid-column:auto}
.cu-flat .cu-craft>div:has(>button[aria-expanded=false]):not(:has(>.cu-recipe)):not(.cu-built){grid-column:auto}
.cu-flat .cu-shop>.cu-recipe:has(.cu-two){grid-column:1/-1}
.cu-flat .cu-craft>div>button[aria-expanded]{margin-top:7px!important;padding:8px 12px!important}
.cu-flat .cu-recipe{grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;margin-top:8px;padding-top:8px;border-top-width:2px}
.cu-flat .cu-recipe p{font-size:14px;line-height:1.35}
.cu-flat .cu-recipe p+p{margin-top:3px}
.cu-flat .cu-recipe button{min-height:42px;padding:0 12px;font-size:15px}
.cu-flat .cu-two{justify-content:flex-end}
.cu-flat .cu-move{grid-template-columns:104px 66px minmax(0,1fr) 48px;gap:0 8px;padding:2px 0;font-size:13px}
.cu-flat .cu-move .cu-slider{grid-column:auto;grid-row:auto;min-width:40px}
.cu-flat .cu-move b{font-size:15px}
.cu-flat .cu-piles{margin-bottom:8px}
.cu-flat .cu-piles button{padding:2px 12px;line-height:1.25}
.cu-flat .cu-all button{min-height:38px;border-width:2px}
.cu-flat .cu-keeps button,.cu-flat .cu-undo{min-height:38px;border-width:2px}
.cu-flat .cu-spot{margin-top:8px;padding-top:8px;border-top-width:2px}
.cu-flat .cu-you{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 26px;font-size:14px}
.cu-flat .cu-who{width:min(820px,calc(100% - 20px));padding:8px 12px 10px}
.cu-flat .cu-card{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:6px 16px;padding:7px 0}
.cu-flat .cu-who .cu-card{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) auto;gap:7px 18px;align-items:start}
.cu-flat .cu-who .cu-card>*{grid-column:1}
.cu-flat .cu-who .cu-card>.cu-close{grid-column:3;grid-row:1;min-height:38px;border-width:2px}
.cu-flat .cu-who .cu-card>.cu-gear{grid-column:2!important;grid-row:1}
.cu-flat .cu-who .cu-card>.cu-swaps{grid-column:2/-1;grid-row:2}
.cu-flat .cu-who .cu-card>:is(.cu-jobs,.cu-more){grid-column:1/-1}
.cu-flat .cu-who .cu-acts button{min-height:40px;padding:0 13px}
.cu-flat .cu-name{min-height:44px;grid-template-columns:52px minmax(0,1fr) 16px;gap:10px}
.cu-flat .cu-name img{width:52px;height:36px}
.cu-flat .cu-jobs{border-width:2px}
.cu-flat .cu-jobs button{min-height:42px}
.cu-flat .cu-swap .cu-pocket{position:static;transform:none;width:auto;flex-wrap:wrap}
.cu-flat .cu-swap .cu-pocket button{width:42px;min-height:38px}
.cu-flat .cu-log ol{columns:2;column-gap:28px}
@media (max-width:760px){
.cu-flat .cu-actions .cu-keys button{padding:0 8px;font-size:13px}
.cu-flat .cu-keys{gap:4px}
.cu-flat .cu-track{width:110px}
.cu-flat .cu-corner{grid-template-columns:auto}
.cu-flat .cu-day{order:-1}
.cu-flat .cu-city .cu-track{width:56px}
}
@media (max-width:620px){
.cu-flat .cu-pocket{left:43%}
}

.cu-root .cu-step{position:relative;display:inline-grid;grid-template-columns:1fr 1fr;width:132px;min-height:40px;padding:0;flex:0 0 auto;background:#0f211c;border:2px solid var(--cu-line);color:var(--cu-soft);font-weight:700;font-size:15px;box-shadow:none;transform:none;overflow:hidden;cursor:pointer;touch-action:manipulation}
.cu-root .cu-step:hover{border-color:var(--cu-leaf)}
.cu-root .cu-step i{position:absolute;inset:0 50% 0 0;background:var(--cu-leaf);transition:transform .18s cubic-bezier(.3,1.25,.5,1)}
.cu-root .cu-step span{position:relative;display:grid;place-items:center;transition:color .18s}
.cu-root .cu-step .cu-on{color:var(--cu-night)}
.cu-root .cu-swaps>.cu-step{flex-basis:132px;margin-right:calc(100% - 132px)}
.cu-root .cu-swap .cu-pocket button:not(:disabled):active{transform:scale(.92)}
.cu-root .cu-swap .cu-pocket button{border:0}
.cu-root.cu-root .cu-swap .cu-pocket button.cu-could{box-shadow:inset 0 0 0 2px #ffe27a99}
.cu-root.cu-root .cu-swap .cu-pocket button.cu-could:hover{box-shadow:inset 0 0 0 3px #ffe27a}
.cu-root.cu-root .cu-swap .cu-pocket button.cu-picked{background:#4a4115;box-shadow:inset 0 0 0 3px #ffe27a}
.cu-root .cu-swap .cu-pocket em{position:absolute;z-index:2;left:50%;top:-9px;transform:translateX(-50%);padding:0 5px;background:#ffe27a;color:#1d1a08;font-size:12px;font-style:normal;font-weight:700;line-height:16px;white-space:nowrap;pointer-events:none}
.cu-root .cu-swaps>.cu-ask{flex-basis:100%;margin:0;color:#ffe27a;font-size:15px;line-height:1.35}
.cu-root .cu-sort{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0 4px}
.cu-root .cu-sort span{color:var(--cu-soft);margin-right:4px}
.cu-root .cu-sort button{min-height:40px;padding:2px 12px;border:2px solid var(--cu-line);background:#0f211c;line-height:1.1}
.cu-root .cu-sort button[aria-pressed=true]{background:var(--cu-leaf);border-color:var(--cu-black);color:var(--cu-night);font-weight:700}
.cu-root .cu-sort button small{display:block;font-size:12px;line-height:1.1;color:inherit;opacity:.8;font-weight:400}
.cu-root .cu-jobhead{display:flex;align-items:center;gap:8px;margin:16px 0 0}
.cu-root .cu-jobhead b{color:var(--cu-soft)}
@media (prefers-reduced-motion:reduce){.cu-root .cu-step i,.cu-root .cu-step span{transition:none}}
`;

// What everything in the hut adds up to, for whoever sleeps there
const HutSum = ({ sum }) => (
  <>
    In here <b style={{ color: "var(--cu-ink)" }}>+{sum.comfort} comfort</b>,{" "}
    <Sum up={sum.up} down={sum.down} net={sum.net} />
  </>
);

// ---------- What's always on the screen ----------
// The one thing to do next. While he's still learning the game, the explanation stays open. After that it folds itself
// up, and clicking on it brings it back. On a phone, it starts out folded by then.
let folded = ""; // the last one that got folded, so it stays that way after a menu closes
function Next({ step: [title, text, rows], late }) {
  const [open, setOpen] = useState(folded !== title && !(late && (isTall() || isFlat())));
  const fold = (on) => {
    folded = on ? "" : title;
    setOpen(on);
  };
  useEffect(() => {
    if (!late || folded === title) return;
    const timer = setTimeout(() => {
      folded = title;
      setOpen(false);
    }, 15000);
    return () => clearTimeout(timer);
  }, [title, late]);
  return (
    <button
      className="cu-next"
      aria-expanded={open}
      onClick={(e) => {
        e.currentTarget.blur(); // or Space would press it again
        fold(!open);
      }}
    >
      <b>{title}</b>
      {open && <Tint>{text}</Tint>}
      {/* The whole checklist is in the menu */}
      {open && rows && (
        <span style={{ display: "block", color: "var(--cu-soft)" }}>
          Still to go:{" "}
          {rows
            .filter(([done]) => !done)
            .map(([, name]) => name.toLowerCase())
            .join(", ")}
        </span>
      )}
    </button>
  );
}

// Where he's spent his day. The forest is on the left, like on the map. It starts in the middle every morning, and the
// white mark moves toward whichever side he's on. Every whole point gets filled in, and counts when he wakes up.
function DayBar({ n, at, most, city, onClick }) {
  const spot = (v) => `${50 - (v / most) * 50}%`,
    says = `Where you've spent your day: ${signed(n)} wildness so far. Time in the forest adds up to ${most}, and time in the village takes away up to ${most}.`;
  return (
    <button
      className={city ? "cu-between cu-city" : "cu-between"}
      title={says}
      aria-label={`${says} Open your goals`}
      onClick={onClick}
    >
      <img src={ICONS.woods} alt="" />
      <span className="cu-track">
        <i
          className="cu-fill"
          style={{
            left: spot(Math.max(0, n)),
            right: `calc(100% - ${spot(Math.min(0, n))})`,
            background: TINT[Math.sign(n) || 1],
          }}
        />
        {Array.from({ length: most * 2 - 1 }, (_, i) => (
          <i
            key={i}
            className={i === most - 1 ? "cu-tick cu-noon" : "cu-tick"}
            style={{ left: `calc(${((i + 1) / (most * 2)) * 100}% - 1px)` }}
          />
        ))}
        <i className="cu-here" style={{ left: spot(at) }} />
      </span>
      <img src={ICONS.homes} alt="" />
      <span className="cu-gain">
        <Wild n={n} />
      </span>
    </button>
  );
}
// How wild he is right now. It turns orange once somebody can't understand him.
function HowWild({ wild, off, onClick }) {
  const says = `You're ${wild} wild. Below 30, the wolves can't understand you. Above 70, the village can't.`;
  return (
    <button
      className={off ? "cu-wildness cu-off" : "cu-wildness"}
      title={says}
      aria-label={`${says} Open your goals`}
      onClick={onClick}
    >
      <b>{wild}</b> wild
    </button>
  );
}

// How much energy he has left. It turns orange when there isn't much.
const TIRED = 12;
function Energy({ have, max }) {
  const says = `Energy: ${have} of ${max}. Eating and sleeping fill it up.`;
  return (
    <div className={have <= TIRED ? "cu-power cu-low" : "cu-power"} role="img" aria-label={says} title={says}>
      <img src={ICONS.bolt} alt="" />
      <Bar value={have} max={max} className="cu-energy" />
    </div>
  );
}

function Hud({ ui, onGoals }) {
  const step = ui.goals?.main || ui.goals?.three?.find((g) => g.step)?.step;
  return (
    <div className={ui.behind === "top" ? "cu-hud cu-behind" : "cu-hud"}>
      {step && <Next key={step[0]} step={step} late={!!ui.goals.three} />}
      {ui.lean && <DayBar {...ui.lean} onClick={onGoals} />}
      <div className="cu-corner">
        {ui.comfort && !ui.lean?.city && (
          <HowWild wild={ui.comfort.wild} off={ui.comfort.low || ui.comfort.high} onClick={onGoals} />
        )}
        <div className="cu-day" title={MOON[ui.moon]}>
          <span>
            Day <b>{ui.day}</b>
          </span>
          {ui.sky === "dark" ? (
            <img src={MOONS[ui.moon]} alt={MOON[ui.moon]} />
          ) : (
            <img
              src={ICONS[ui.sky]}
              alt={{ light: "Light", dusk: "Getting dark", dawn: "Getting light" }[ui.sky]}
            />
          )}
        </div>
        {ui.energy && <Energy {...ui.energy} />}
      </div>
    </div>
  );
}

// How many: a slider with the number next to it
function Slider({ label, value, min = 0, max, onChange }) {
  return (
    <input
      type="range"
      className="cu-slider"
      aria-label={label}
      min={min}
      max={max}
      step={1}
      value={value}
      style={{ "--at": `${max > min ? ((value - min) / (max - min)) * 100 : 100}%` }}
      onChange={(e) => onChange(+e.target.value)}
    />
  );
}

// ---------- The first page of the menu ----------
// What's done and what isn't: [done, name, who does it, or how to get there]
const Checks = ({ rows }) => (
  <div className="cu-list cu-checks">
    <ul>
      {rows.map(([done, name, more]) => (
        <li key={name} className={done ? "cu-done" : undefined}>
          <span className="cu-box" aria-hidden="true">
            {done ? "✓" : ""}
          </span>
          <span>
            <b>{name}</b>
            <span className="cu-hide">{done ? ", done. " : ", not yet. "}</span> <small>{more}</small>
          </span>
        </li>
      ))}
    </ul>
  </div>
);
// A list of quests. The first one starts out open, and clicking on another one reads it.
function QuestList({ list }) {
  const [open, setOpen] = useState({}); // what he clicked on: true to show it, false to hide it
  return (
    <ul className="cu-also">
      {list.map(([title, text, rows], i) => {
        const on = open[title] ?? i === 0;
        return (
          <li key={title}>
            <button aria-expanded={on} onClick={() => setOpen({ ...open, [title]: !on })}>
              {title}
            </button>
            {on && (
              <p>
                <Tint>{text}</Tint>
              </p>
            )}
            {on && rows && <Checks rows={rows} />}
          </li>
        );
      })}
    </ul>
  );
}

// A bar from wild to tame, with the middle filled in and one mark for everybody.
// Point at a mark, or tap it, to see whose it is.
function Middle({ all }) {
  const [at, setAt] = useState(null), // where on the bar he's pointing, from 0 to 100
    timer = useRef(0);
  const near = at === null ? null : Math.min(...all.map((o) => Math.abs(o.n - at))),
    // Everybody whose marks are on top of each other, so nobody is hidden behind somebody else
    spot = near !== null && near <= 6 ? all.find((o) => Math.abs(o.n - at) === near).n : null,
    who = spot === null ? [] : all.filter((o) => Math.abs(o.n - spot) <= 2);
  const point = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    clearTimeout(timer.current);
    setAt(100 - ((e.clientX - box.left) / box.width) * 100);
    // There's nothing to move away on a touch screen
    if (e.pointerType !== "mouse") timer.current = setTimeout(() => setAt(null), 3000);
  };
  return (
    <span
      role="img"
      aria-label={all.map((o) => `${o.name}: ${o.n} wild`).join(", ")}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
      style={{
        position: "relative",
        flex: 1,
        height: 12,
        margin: "-8px 0",
        padding: "8px 0",
        boxSizing: "content-box",
        background: "var(--cu-black) content-box",
        pointerEvents: "auto",
      }}
    >
      <i style={{ position: "absolute", inset: "10px 30%", background: "var(--cu-line)" }} />
      {all.map(({ name, n }, i) => (
        <i
          key={i}
          style={{
            position: "absolute",
            top: 6,
            bottom: 6,
            left: `calc(${100 - Math.max(0, Math.min(100, n))}% - 2px)`,
            width: 5,
            border: `1px solid ${who.some((o) => o.name === name) ? "var(--cu-ink)" : "var(--cu-black)"}`,
            background: n >= 30 && n <= 70 ? "var(--cu-leaf)" : "var(--cu-warm)",
          }}
        />
      ))}
      {who.length > 0 && (
        <span
          style={{
            position: "absolute",
            top: 26,
            left: spot > 50 ? 0 : "auto",
            right: spot > 50 ? "auto" : 0,
            zIndex: 5,
            padding: "4px 8px",
            border: "2px solid var(--cu-leaf)",
            background: "var(--cu-black)",
            color: "#fff",
            fontSize: 14,
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {who.map((o, i) => (
            <span key={i} style={{ display: "block" }}>
              {o.name}, {o.n} wild
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
const WildBar = ({ name, all, n }) => (
  <div className="cu-row">
    <strong style={{ fontSize: 17, color: { Village: TINT[-1], Forest: TINT[1] }[name] }}>{name}</strong>
    <Middle all={all} />
    <strong style={{ minWidth: 26, textAlign: "right" }}>{n}</strong>
  </div>
);

// The three goals: you, the forest and the village. Each has a bar and what to do about it.
// Before he knows about those, it's the story and everything else he could do.
function Goals({ three, main, also, bars = [] }) {
  if (!three)
    return (
      <div className="cu-goals">
        {bars.map((g) => (
          <div key={g.id} className="cu-goal">
            <WildBar {...g} />
          </div>
        ))}
        <QuestList list={[main, ...also].filter(Boolean)} />
      </div>
    );
  return (
    <div className="cu-goals">
      {three.map(({ id, name, all, n, state, note, step, more }) => (
        <div key={id}>
          <div className="cu-goal">
            <WildBar name={name} all={all} n={n} />
            {note && <span style={{ display: "block", fontSize: 14, color: "var(--cu-soft)" }}>{note}</span>}
            {state && <span style={{ fontSize: 14, color: "#ffc9ad" }}>{state}</span>}
          </div>
          <QuestList list={[step, ...more].filter(Boolean)} />
        </div>
      ))}
    </div>
  );
}

// Everything that used to be on the screen: the goals, today's list, and the buttons he only needs once in a while
function GoalsPage({ ui, slot, onLog, onSaves, onSound }) {
  return (
    <>
      <p className="cu-carry" style={{ marginBottom: 12 }}>
        <span>
          <img src={MOONS[ui.moon]} alt="" /> Day <b>{ui.day}</b> {MOON[ui.moon]}
        </span>
        {ui.energy && (
          <span>
            Energy <b>{ui.energy.have}</b>
          </span>
        )}
        {ui.copper !== null && (
          <span>
            {ui.silver > 0 && (
              <>
                <img src={ICONS.silver} alt="Silver" /> <b>{ui.silver}</b>
              </>
            )}
            <img src={ICONS.copper} alt="Copper" /> <b>{ui.copper}</b>
          </span>
        )}
      </p>
      {ui.goals && <Goals {...ui.goals} />}
      {ui.today && <Today today={ui.today} />}
      <div className="cu-all cu-more-buttons">
        <button onClick={onLog}>
          Log <kbd>L</kbd>
        </button>
        <button onClick={onSaves}>Save {slot}</button>
        <button aria-pressed={ui.sound} onClick={onSound}>
          Sound {ui.sound ? "on" : "off"} <kbd>M</kbd>
        </button>
      </div>
    </>
  );
}

// What he's carrying: one box for each slot, and a double one for a log.
// Clicking on something opens a little menu right above it.
// Who works at a station. Only somebody who's following him can be put to work there.
// It's also the list of who could live in a hut. Anybody can, wherever they are.
const HAND = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  textAlign: "left",
  marginTop: 6,
};
const PLACE = {
  ...HAND,
  padding: "4px 10px",
  background: "#0f211c",
  color: "var(--cu-ink)",
  border: "2px solid var(--cu-leaf)",
};
const FACE = { width: 34, height: 34, objectFit: "contain", imageRendering: "pixelated", flex: "0 0 34px" };
function Crew({ crew, act, fold }) {
  const near = crew.jobs.some((j) => j.near.length);
  const [open, setOpen] = useState(!fold || near);
  if (!open)
    return (
      <button
        style={{ ...PLACE, margin: "0 0 12px", padding: "8px 12px", border: "2px solid var(--cu-line)" }}
        onClick={() => setOpen(true)}
      >
        <span style={{ flex: 1 }}>
          Who works here{" "}
          <small>
            {crew.jobs.map((j) => `${j.name}: ${j.here.map((b) => b[1]).join(", ") || "nobody"}`).join(". ")}
          </small>
        </span>
        <span aria-hidden="true">+</span>
      </button>
    );
  return (
    <section className="cu-spot" aria-label={crew.hut ? "Who lives here" : "Who works here"}>
      {crew.jobs.map((j) => (
        <div key={j.job} role="group" aria-label={j.name} style={{ margin: "10px 0" }}>
          <h3>
            {crew.jobs.length > 1 || crew.hut ? j.name : "Who works here"}
            <b>
              {j.here.length} of {j.most}
            </b>
          </h3>
          {j.here.map(([id, name, n, note, pelt, free = true]) => (
            <div key={id} style={HAND}>
              <img src={face(id, pelt)} alt="" style={FACE} />
              <span style={{ flex: 1 }}>
                <strong>{name}</strong>{" "}
                <small>{crew.hut ? note : `${n} ${j.name.toLowerCase()}${note ? `. ${note}` : ""}`}</small>
              </span>
              {free && (
                <button
                  style={{ ...PLACE, width: "auto", marginTop: 0, border: "2px solid var(--cu-line)" }}
                  onClick={() => act.letGo(id)}
                >
                  {crew.hut ? (id === "boy" ? "Give it up" : "Move out") : "Let go"}
                </button>
              )}
            </div>
          ))}
          {j.near.map(([id, name, n, why, price, pelt]) =>
            why ? (
              <div key={id} style={{ ...HAND, opacity: 0.75 }}>
                <img src={face(id, pelt)} alt="" style={FACE} />
                <span style={{ flex: 1 }}>
                  <strong>{name}</strong> <small>{why}</small>
                </span>
              </div>
            ) : (
              <button key={id} style={PLACE} onClick={() => act.assign(crew.id, j.job, id)}>
                <img src={face(id, pelt)} alt="" style={FACE} />
                <span>
                  {crew.hut ? name : `Put ${name.replace(/^The /, "the ")} to work`}{" "}
                  <small>
                    {crew.hut ? price : `${n} ${j.name.toLowerCase()}${price ? `, ${price}` : ""}`}
                  </small>
                </span>
              </button>
            ),
          )}
          {j.whistle && (
            <button style={PLACE} disabled={!j.whistle[0]} onClick={() => act.blow(crew.id, j.job)}>
              <img src={ICONS.bones} alt="" style={{ ...FACE, height: 24 }} />
              <span>
                Blow the whistle <small>{j.whistle[1]}</small>
              </span>
            </button>
          )}
        </div>
      ))}
      {crew.hint && <p>{crew.hint}</p>}
      {crew.note && <p>{crew.note}</p>}
    </section>
  );
}
const PLAIN = { margin: 0, padding: 0, border: 0 }; // the save button's styles have the same class name
// Every slot he has, with the empty ones at the end, so he can see how much more he could carry
function Pocket({ pocket, onSlot, onDo }) {
  const { open } = pocket,
    seen = {},
    spare = Math.max(0, pocket.max - pocket.filled);
  return (
    <div
      className={pocket.max > 6 ? "cu-pocket cu-many" : "cu-pocket"}
      role="group"
      aria-label={`What you're carrying: ${pocket.filled} of ${pocket.max} slots full`}
    >
      {pocket.slots.map(([id, name, n, wide]) => {
        const i = (seen[id] = (seen[id] ?? -1) + 1),
          on = open?.k === id && open.i === i;
        return (
          <span key={id + i} className={wide > 1 ? "cu-slot cu-wide" : "cu-slot"} style={PLAIN}>
            {on && (
              <span className="cu-pop" role="group" aria-label={name}>
                {open.acts.map(([what, label]) => (
                  <button key={what} onClick={(e) => onDo(e, what)}>
                    {label}
                  </button>
                ))}
              </span>
            )}
            <button title={name} aria-expanded={on} onClick={(e) => onSlot(e, id, i)}>
              <img src={ICONS[id]} alt={name} />
              <b>{n}</b>
            </button>
          </span>
        );
      })}
      {Array.from({ length: spare }, (_, i) => (
        <span key={i} className="cu-slot cu-spare" style={PLAIN} aria-hidden="true">
          <button disabled />
        </span>
      ))}
    </div>
  );
}

// What counts toward tomorrow morning, and what's done already.
// His own list is wildness. The pack's and the village's lists are comfort, with the wildness for each of them under it.
function Today({ today }) {
  const list = (title, rows, his) =>
    rows.length > 0 && (
      <div className="cu-list">
        <h3>{title}</h3>
        <ul>
          {rows.map((x) => (
            <li key={x.label} className={x.done ? "cu-done" : undefined}>
              <span className="cu-box" aria-hidden="true">
                {x.done ? "✓" : ""}
              </span>
              <span>
                {x.label} {x.more && <small>{x.more}</small>}
              </span>
              {his ? (
                <Wild n={x.human ? -x.worth : x.worth} />
              ) : (
                <span style={{ textAlign: "right" }}>
                  <b>+{x.worth}</b>
                  {x.way ? (
                    <small style={{ display: "block", color: TINT[x.way] }}>
                      {signed(x.way * x.each)} each
                    </small>
                  ) : null}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <>
      <h3 className="cu-sub">
        Today
        {today.soFar && (
          <small title="Where you sleep tonight still counts after this">
            So far: <Sum {...today.soFar} />
          </small>
        )}
      </h3>
      <div className="cu-goals">
        {list(
          "You: more wild",
          today.mine.filter((x) => !x.human),
          true,
        )}
        {list(
          "You: less wild",
          today.mine.filter((x) => x.human),
          true,
        )}
        {list("The pack's comfort", today.pack)}
        {list("The village's comfort", today.town)}
      </div>
    </>
  );
}

// What a villager says. Words the boy knows show up in English.
// If he can still ask today, each phrase he doesn't know is a button.
function Speech({ talk, onAsk }) {
  const askable = talk.canAsk && talk.line.some((p) => !p.known);
  return (
    <div className="cu-speech">
      <p className="cu-line">
        {talk.line.map((p) => {
          const words = p.parts.map((w, i) => (
            <span key={i} className={w.known ? "cu-known" : undefined}>
              {w.text}
            </span>
          ));
          return askable && !p.known ? (
            <button key={p.id} onClick={() => onAsk(p.id)}>
              {words}
            </button>
          ) : (
            <span key={p.id}>{words}</span>
          );
        })}
      </p>
      {talk.needs && <small>{talk.needs}</small>}
      {askable && <small>Pick a phrase to ask about.</small>}
      {talk.asked && talk.line.some((p) => !p.known) && (
        <small>You can ask about another one tomorrow.</small>
      )}
    </div>
  );
}

function Dialogue({ talk, onChoose, onAsk, act }) {
  const box = useRef(null);
  const first = useRef(null);
  const [n, setN] = useState(talk.slider?.start || 1);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);

  // Arrow keys move between the phrases and the choices
  const onKeyDown = (e) => {
    const move = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!move) return;
    // Left and right move the slider while it's picked
    if (e.target.type === "range" && /Left|Right/.test(e.key)) return;
    e.preventDefault();
    const all = [...box.current.querySelectorAll("button, input")];
    all[(all.indexOf(document.activeElement) + move + all.length) % all.length]?.focus();
  };

  return (
    <div className="cu-talk" role="dialog" aria-label={talk.title} ref={box} onKeyDown={onKeyDown}>
      <h2>{talk.title}</h2>
      {talk.line.length > 0 && <Speech talk={talk} onAsk={onAsk} />}
      {talk.text && (
        <p>
          <Tint>{talk.text}</Tint>
        </p>
      )}
      {talk.learned && (
        <p className="cu-learned">
          <b>{talk.learned.la}</b> means <b>{talk.learned.en}</b>
        </p>
      )}
      {talk.slider && (
        <p className="cu-amount">
          <Slider label="How many" min={1} max={talk.slider.max} value={n} onChange={setN} />
          <b>{n}</b>
        </p>
      )}
      {talk.crew && <Crew crew={talk.crew} act={act} />}
      <div className="cu-choices">
        {talk.choices.map((label, i) => (
          <button key={label} ref={i === 0 ? first : null} onClick={() => onChoose(i, n)}>
            {label.replace("{n}", n)}
          </button>
        ))}
      </div>
    </div>
  );
}

// Human clothes come with their own picture
const face = (id, look) => (typeof look === "string" ? look : portrait(id, look));
// The top of every full-screen menu
// Three games, side by side
function Saves({ slot, onPlay, onWipe, onClose }) {
  const box = useRef(null);
  const [sure, setSure] = useState(null); // the save he's about to start over
  const [saves, setSaves] = useState(listSaves);
  useEffect(() => box.current?.querySelector("button")?.focus({ preventScroll: true }), []);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  return (
    <div
      className="cu-menu cu-craft cu-saves"
      role="dialog"
      aria-label="Your saves"
      ref={box}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <MenuTop title="Your saves" hotkey="Esc" onClose={onClose} />
      <ul>
        {saves.map(({ n, day, wolves, people }) => (
          <li key={n}>
            <div>
              <h3>Save {n}</h3>
              <p>
                {sure === n
                  ? `Day ${day} will be gone for good.`
                  : day === null
                    ? "Empty"
                    : `Day ${day}, ${count(wolves, "wolf", "wolves")}${people ? `, ${count(people, "person", "people")}` : ""}`}
              </p>
            </div>
            {sure === n ? (
              <>
                <button onClick={() => setSure(null)}>Never mind</button>
                <button
                  className="cu-main"
                  onClick={() => {
                    setSure(null);
                    onWipe(n);
                    setSaves(listSaves());
                  }}
                >
                  Start over
                </button>
              </>
            ) : (
              <>
                {day !== null && <button onClick={() => setSure(n)}>Start over</button>}
                <button className="cu-main" onClick={() => (n === slot ? onClose() : onPlay(n))}>
                  {n === slot ? "Keep going" : day === null ? "New game" : "Play"}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MenuTop({ title, hotkey, onClose }) {
  return (
    <div className="cu-menu-top">
      <h2>{title}</h2>
      <button onClick={onClose}>
        Close <kbd>{hotkey}</kbd>
      </button>
    </div>
  );
}

// Where last night's numbers came from: [label, got, worth, adds wildness (1) or takes it away (-1)]
// For wolves and people, comfort is in its own column. For him, there's only wildness.
function Parts({ parts, comfort, calm }) {
  return (
    <ul className="cu-parts">
      {comfort && (
        <li className="cu-none">
          <span />
          <span style={{ display: "flex", gap: 12, fontSize: 14 }}>
            <span>Comfort</span>
            <span style={{ width: 62, textAlign: "right" }}>Wildness</span>
          </span>
        </li>
      )}
      {parts.map(([label, got, worth, way]) => (
        <li key={label} className={got ? undefined : "cu-none"}>
          <span>{label}</span>
          {!got ? (
            <b style={comfort && { marginRight: 74 }}>0 of {worth}</b>
          ) : comfort ? (
            <span style={{ display: "flex", gap: 12, flex: "none" }}>
              <b>+{got}</b>
              <span style={{ width: 62, textAlign: "right" }}>{way ? <Wild n={way * got} /> : null}</span>
            </span>
          ) : (
            <Wild n={way * got} />
          )}
        </li>
      ))}
      {calm && (
        <li>
          <span>{calm[0]}</span>
          <Wild n={calm[1]} />
        </li>
      )}
    </ul>
  );
}

// One wolf or person. Tap the name for the details.
// Every skill has an emblem. The bright ones are learned, and the faded ones are still being learned.
const SKILL = {
  track: "Tracking",
  kill: "Hunting",
  scav: "Scavenging",
  cook: "Cooking",
  haul: "Hauling",
  guard: "Guarding",
  farm: "Farming",
  craft: "Crafting",
  trade: "Trading",
  fish: "Fishing",
};
const BADGE = { width: 24, height: 24, imageRendering: "pixelated", objectFit: "contain", flex: "0 0 24px" };
function Emblems({ list, name }) {
  if (!list.length) return null;
  return (
    <ul
      aria-label={`What ${name} knows`}
      style={{
        margin: "6px 0 0",
        display: "flex",
        flexWrap: "wrap",
        gap: 6,
        listStyle: "none",
        padding: 0,
      }}
    >
      {list.map(([k, n, learned, now]) => (
        <li
          key={k}
          title={`${SKILL[k]} ${n}${learned ? "" : ", still learning"}${now ? ", working on it now" : ""}`}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "2px 6px 2px 3px",
            background: "#0f211c",
            border: `2px ${learned ? "solid" : "dashed"} ${now ? "var(--cu-leaf)" : "var(--cu-line)"}`,
            fontSize: 14,
            lineHeight: 1,
          }}
        >
          <img src={EMBLEMS[k]} alt={SKILL[k]} style={{ ...BADGE, opacity: learned ? 1 : 0.4 }} />
          <b style={{ color: learned ? "var(--cu-ink)" : "var(--cu-soft)" }}>{n}</b>
        </li>
      ))}
    </ul>
  );
}
function Card({ who, open, onOpen, onJob, corner, children }) {
  return (
    <li className="cu-card">
      <div style={{ minWidth: 0 }}>
        <button className="cu-name" style={{ width: "100%" }} aria-expanded={open} onClick={onOpen}>
          <img src={face(who.id, who.pelt)} alt="" />
          <span>
            <strong>{who.name}</strong>
            {who.wild && (
              <span
                style={{ display: "block", fontSize: 15, lineHeight: 1.25 }}
                title={`${who.wild[0]} wild${who.wild[1] === null ? "" : `, ${signed(who.wild[1])} last night`}. Under 30 is tame, and over 70 is wild.`}
              >
                <b style={{ color: who.wild[0] > 70 ? TINT[1] : who.wild[0] < 30 ? TINT[-1] : undefined }}>
                  {who.wild[0]}
                </b>{" "}
                wild{" "}
                {who.wild[1] !== null && (
                  <>
                    (<Wild n={who.wild[1]} />)
                  </>
                )}
              </span>
            )}
            <small>{who.doing}</small>
            {who.hungry && <small className="cu-warn">Hungry</small>}
          </span>
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
        <Emblems list={who.emblems} name={who.name} />
      </div>
      {corner}
      {children}
      {who.jobs.length > 0 && (
        <div className="cu-jobs" role="group" aria-label={`Job for ${who.name}`}>
          {who.jobs.map(([job, label, price, line]) => (
            <button
              key={job}
              style={line && { flex: "2 1 130px", padding: "5px 8px" }}
              aria-pressed={who.job === job}
              onClick={() => onJob(who.id, job)}
            >
              {label}
              {line && <small style={{ fontSize: 13, opacity: 1 }}>{line}</small>}
              {price && <small style={{ fontSize: 13 }}>{price}</small>}
            </button>
          ))}
        </div>
      )}
      {open && (
        <div className="cu-more">
          <dl>
            {[...(who.place ? [["Works at", who.place]] : []), ...who.skills, ...who.facts].map(
              ([k, v, icon]) => (
                <div key={k}>
                  <dt>
                    {icon && (
                      <img
                        src={EMBLEMS[icon]}
                        alt=""
                        style={{ ...BADGE, width: 18, height: 18, marginRight: 6, verticalAlign: "-4px" }}
                      />
                    )}
                    {k}
                  </dt>
                  <dd>{v}</dd>
                </div>
              ),
            )}
            {who.bars.map(([name, n]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <Bar value={n} max={100} /> {n}
                </dd>
              </div>
            ))}
          </dl>
          {who.comfort && (
            <div>
              <h3>
                Last night: {who.comfort.have} comfort,{" "}
                <Wild
                  n={who.comfort.parts.reduce(
                    (a, [, got, , way]) => a + got * way,
                    who.comfort.calm?.[1] || 0,
                  )}
                >
                  {" "}
                  wildness
                </Wild>
              </h3>
              <Parts parts={who.comfort.parts} calm={who.comfort.calm} comfort />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

// A row of slots. Clicking one moves what's in it to the other side.
// What he likes in the menus stays that way, even after closing the game
const LIKES = "chasing-utopia-menus";
const likes = (() => {
  try {
    return { one: false, sort: "", flip: false, ...JSON.parse(localStorage.getItem(LIKES) || "{}") };
  } catch {
    return { one: false, sort: "", flip: false };
  }
})();
function like(change) {
  Object.assign(likes, change);
  try {
    localStorage.setItem(LIKES, JSON.stringify(likes));
  } catch {
    /* storage is off, so it only lasts until he closes the game */
  }
}
// Moving one thing at a time, or a whole stack. It's the same switch everywhere, so it's always how he left it.
function useOne() {
  const [one, set] = useState(likes.one);
  return [one, (on) => (like({ one: on }), set(on))];
}
function OneOrStack({ one, onChange }) {
  const flip = useRef(null);
  useEffect(() => {
    flip.current = () => onChange(!one);
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() === "x" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) flip.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <button
      className="cu-step"
      role="switch"
      aria-checked={!one}
      aria-label="Move whole stacks"
      title="Move 1 at a time, or a whole stack (X)"
      onClick={() => onChange(!one)}
    >
      <i aria-hidden="true" style={{ transform: one ? "none" : "translateX(100%)" }} />
      <span className={one ? "cu-on" : undefined}>1×</span>
      <span className={one ? undefined : "cu-on"}>Stack</span>
    </button>
  );
}
// picked: the slots that are about to be swapped. could: the ones they could be swapped for.
function Slots({ label, slots, off, onPick, tall, one, full, picked = [], could }) {
  // Holding a slot down keeps moving one at a time, and gets faster
  const now = useRef({ slots, onPick, full }),
    held = useRef({});
  useEffect(() => {
    now.current = { slots, onPick, full };
  });
  const letGo = () => clearTimeout(held.current.timer);
  // The slot could be empty by the time he lets go, so this listens everywhere
  useEffect(() => {
    const stop = () => clearTimeout(held.current.timer);
    window.addEventListener("pointerup", stop);
    return () => {
      stop();
      window.removeEventListener("pointerup", stop);
    };
  }, []);
  const hold = (k) => {
    letGo();
    held.current = { moved: 0 };
    if (!one) return;
    const again = () => {
      const h = held.current,
        had = now.current.slots.reduce((a, o) => a + (o?.[0] === k ? o[2] || 0 : 0), 0);
      // It ran out, or there's no more room for it
      if (!had || now.current.full?.(k) || (had === h.had && ++h.same > 3)) return;
      if (had !== h.had) {
        Object.assign(h, { had, same: 0, moved: h.moved + 1 });
        now.current.onPick(k, 1);
      }
      h.timer = setTimeout(again, Math.max(45, 130 - h.moved * 12));
    };
    held.current.timer = setTimeout(again, 320);
  };
  const click = (e, s, i) => {
    letGo();
    if (held.current.moved) return void (held.current.moved = 0);
    // Shift does the other one
    onPick(s[0], one !== e.shiftKey ? 1 : s[2], i);
  };
  return (
    <div className="cu-swap" style={tall ? { flexDirection: "column", alignItems: "flex-start" } : undefined}>
      <span>{label}</span>
      <div
        className="cu-pocket"
        style={tall ? { flexWrap: "wrap", justifyContent: "flex-start", gap: 3 } : undefined}
        role="group"
        aria-label={label}
      >
        {slots.map((s, i) => (
          <button
            key={i}
            disabled={!s || off}
            title={s?.[1]}
            className={picked.includes(i) ? "cu-picked" : s && could?.(s[0]) ? "cu-could" : undefined}
            aria-pressed={picked.includes(i) || undefined}
            style={{ touchAction: "manipulation", WebkitTouchCallout: "none", userSelect: "none" }}
            onPointerDown={(e) => !e.button && hold(s[0])}
            onPointerUp={letGo}
            onPointerLeave={letGo}
            onPointerCancel={letGo}
            onContextMenu={(e) => one && e.preventDefault()}
            onClick={(e) => click(e, s, i)}
          >
            {s && <img src={ICONS[s[0]]} alt={s[1]} />}
            {s?.[2] > 0 && <b>{s[2]}</b>}
            {picked[0] === i && could === undefined && <em>Swap?</em>}
          </button>
        ))}
      </div>
    </div>
  );
}

// His slots next to somebody else's: storage, a station, a wolf or a person. A click moves things over, and when there's no
// room for a stack, it can be swapped for one on the other side.
// trade: what's on both sides, and can: { give, take, no, stays } for each thing. words: what to call that side.
// made: what's done at a station, which gets a big button of its own.
const IN_HERE = { none: "Nothing you have goes in here.", there: "something in here", more: "from in here" };
function Trade({
  trade,
  label,
  words = IN_HERE,
  tall = true,
  made = [],
  off,
  onSlot,
  onSwap,
  onTake,
  children,
}) {
  const [one, setOne] = useOne();
  // what is the stack that didn't fit, his is whether it's one of his, and others is what he wants to swap it for, which is
  // only more than one when a log needs two slots
  const [swap, setSwap] = useState(null),
    [said, setSaid] = useState(null), // [which place it's about, what it says]
    side = (his) => (his ? trade.mine : trade.theirs),
    there = (his, [i, id, n]) => side(his)[i]?.[0] === id && side(his)[i][2] === n,
    can = (id) => trade.can[id] || {},
    stuck = (his, id) => !(his ? can(id).give : can(id).take);
  // It's off as soon as anything about it isn't true anymore
  const on =
    swap &&
    swap.id === trade.id &&
    there(swap.his, swap.what) &&
    stuck(swap.his, swap.what[1]) &&
    side(!swap.his).some(Boolean) &&
    swap.others.every((o) => there(!swap.his, o))
      ? swap
      : null;
  if (swap && !on) setSwap(null);
  const say = (text) => setSaid(text && [trade.id, text]);
  // Both halves of a log light up
  const lit = (his, all) =>
    all.flatMap(([i]) => {
      const out = [i];
      while (side(his)[i + 1]?.[2] === 0) out.push(++i);
      return out;
    });
  const pick = (his, id, n, i) => {
    say(null);
    // Holding one down only moves things
    if (i === undefined) return onSlot(id, n, his);
    while (i && !side(his)[i][2]) i--;
    const what = [i, id, side(his)[i][2]];
    if (on && on.his === his && on.what[0] === i) return setSwap(null);
    if (on && on.his !== his) {
      const again = on.others.some((o) => o[0] === i),
        others = again ? on.others.filter((o) => o[0] !== i) : [...on.others, what];
      if (again) return setSwap({ ...on, others });
      if (his && can(id).no) return say(can(id).no);
      const plain = (all) => all.map(([, k, m]) => [k, m]),
        no = his ? onSwap(plain(others), plain([on.what])) : onSwap(plain([on.what]), plain(others));
      if (no !== "give" && no !== "get") return setSwap(null);
      // It's the log that needs another stack, so if that was the second thing he picked, it goes first now
      return setSwap(
        on.his === (no === "give") && others.length === 1
          ? { ...on, his, what, others: [on.what] }
          : { ...on, others },
      );
    }
    if (!stuck(his, id)) {
      setSwap(null);
      return onSlot(id, n || 1, his);
    }
    setSwap(null);
    if (his && can(id).no) return say(can(id).no);
    if (!his && can(id).stays) return;
    // Is there anything on the other side that he could swap it for?
    if (!side(!his).some((s) => s && (his ? !can(s[0]).stays : !can(s[0]).no)))
      return say(`There's no room for it.${his ? "" : ` ${words.none} ${trade.tip}`}`);
    setSwap({ id: trade.id, his, what, others: [] });
  };
  const about = said?.[0] === trade.id ? said[1] : "",
    ask = !on
      ? about
      : on.others.length
        ? `${[on.what, ...on.others].some((o) => o[1] === "log") ? "A log takes up 2 slots" : "That isn't enough room"}. Pick one more ${on.his ? words.more : "of yours"}.`
        : `${about || "There's no room for it."} Pick ${on.his ? words.there : "one of yours"} to swap it for, or pick it again to cancel.`;
  const slotsOf = (his) => ({
    tall,
    one,
    off,
    slots: side(his),
    onPick: (id, n, i) => pick(his, id, n, i),
    full: (id) => !!on || stuck(his, id),
    picked: !on ? [] : lit(his, on.his === his ? [on.what] : on.others),
    could: on && on.his !== his ? (id) => (his ? !can(id).no : !can(id).stays) : undefined,
  });
  const any = [...trade.theirs, ...trade.mine].some(Boolean);
  return (
    <>
      {made.length > 0 && (
        <div
          className="cu-made"
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "4px 0 12px" }}
        >
          <span>Done</span>
          {made.map(([id, name, n]) => (
            <button
              key={id}
              style={PICK}
              onClick={() => {
                // With no room for any of it, it's the same as clicking on its slot
                if (stuck(false, id))
                  return pick(
                    false,
                    id,
                    n,
                    trade.theirs.findIndex((s) => s?.[0] === id),
                  );
                say(null);
                onTake(id);
              }}
            >
              <img src={ICONS[id]} alt="" style={PICTURE} />
              <span>
                <strong>Take {name}</strong>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="cu-swaps" style={tall ? { marginBottom: 12, position: "relative" } : undefined}>
        {any && !off && <OneOrStack one={one} onChange={setOne} />}
        <Slots label={label[0]} {...slotsOf(false)} />
        {!off && <Slots label={label[1]} {...slotsOf(true)} />}
        {ask && (
          <p className="cu-ask" role="status">
            {ask}
          </p>
        )}
        {children}
      </div>
    </>
  );
}

// What somebody has on: one slot for each kind of thing. Clicking on a slot shows what could go in it.
const BOX = {
  display: "grid",
  placeItems: "center",
  width: 58,
  height: 52,
  padding: 0,
  background: "#0f211c",
  color: "var(--cu-ink)",
};
const PICTURE = { width: 36, height: 36, objectFit: "contain", imageRendering: "pixelated" };
const PICK = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  minHeight: 50,
  padding: "4px 12px 4px 8px",
  background: "#0f211c",
  color: "var(--cu-ink)",
  border: "2px solid var(--cu-leaf)",
  textAlign: "left",
};
function Choices({ slot, onPick }) {
  const box = useRef(null);
  // It can open below the bottom of the page
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div
      ref={box}
      role="group"
      aria-label={`${slot.use}: what to put here`}
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 }}
    >
      {slot.picks.map(([id, icon, name, n, way, note]) => (
        <button key={id} style={PICK} onClick={() => onPick(id)}>
          <img src={ICONS[icon]} alt="" style={PICTURE} />
          <span>
            <strong>{name}</strong> {n > 1 && <b>({n})</b>}
            <small style={{ display: "block" }}>{way ? <Wild n={way}> wildness a night</Wild> : note}</small>
          </span>
        </button>
      ))}
      {slot.off && (
        <button
          style={{ ...PICK, padding: "4px 14px", borderColor: "var(--cu-line)" }}
          onClick={() => onPick(slot.off)}
        >
          Take off
        </button>
      )}
      {!slot.picks.length && !slot.off && <small>{slot.none}</small>}
    </div>
  );
}
function Gear({ slots, off, onPick }) {
  const box = useRef(null);
  const [at, setAt] = useState(null);
  const open = !off && slots.find((q) => q.id === at);
  return (
    <div ref={box} className="cu-gear" style={{ gridColumn: "1 / -1" }}>
      <div role="group" aria-label="Wearing" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {slots.map((q) => (
          <span key={q.id} style={{ textAlign: "center" }}>
            <button
              data-slot={q.id}
              disabled={off}
              title={q.name || `${q.use}: empty`}
              aria-label={`${q.use}: ${q.name || "empty"}`}
              aria-expanded={open === q}
              style={{
                ...BOX,
                border: `3px ${q.on ? "solid" : "dashed"} ${open === q ? "var(--cu-leaf)" : "var(--cu-line)"}`,
              }}
              onClick={() => setAt(open === q ? null : q.id)}
            >
              {q.on && <img src={ICONS[q.on]} alt="" style={PICTURE} />}
            </button>
            <small>{q.use}</small>
          </span>
        ))}
      </div>
      {open && (
        <Choices
          slot={open}
          onPick={(id) => {
            // The button he pressed is about to disappear
            box.current?.querySelector(`[data-slot="${open.id}"]`)?.focus({ preventScroll: true });
            setAt(null);
            onPick(id);
          }}
        />
      )}
    </div>
  );
}

// One wolf or person, from clicking on them
function Who({ menu, onGesture, onSlot, onSwap, onJob, onClose }) {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const { who, acts } = menu;
  // Buttons disappear once they're used, so keep the focus somewhere useful
  useEffect(() => {
    const find = (q) => box.current?.querySelector(q);
    (find(".cu-acts button") || find(".cu-close"))?.focus({ preventScroll: true });
  }, [who.id, acts.length]);
  return (
    <div className="cu-talk cu-who" role="dialog" aria-label={who.name} ref={box}>
      <ul>
        <Card
          who={who}
          open={open}
          onOpen={() => setOpen(!open)}
          onJob={onJob}
          corner={
            <button className="cu-close" onClick={onClose}>
              Close <kbd>E</kbd>
            </button>
          }
        >
          {(menu.text || menu.hint || acts.length > 0) && (
            <div className="cu-acts">
              {menu.text && <p>{menu.text}</p>}
              {acts.map(([id, label]) => (
                <button key={id} onClick={() => onGesture(id)}>
                  {label}
                </button>
              ))}
              {menu.hint && <small>{menu.hint}</small>}
            </div>
          )}
          {menu.gear.length > 0 && (
            <Gear key={who.id} slots={menu.gear} off={!menu.near} onPick={onGesture} />
          )}
          {menu.swap && (
            <Trade
              tall={false}
              // From too far away, it's only for looking
              trade={menu.swap.trade || { id: who.id, theirs: menu.swap.theirs, mine: [], can: {} }}
              off={!menu.swap.trade}
              label={[`${menu.swap.who} has`, "You have"]}
              words={{
                none: `${menu.swap.who} can't carry anything you have.`,
                there: `something ${menu.swap.who.toLowerCase()} has`,
                more: `thing ${menu.swap.who.toLowerCase()} has`,
              }}
              onSlot={onSlot}
              onSwap={onSwap}
            >
              {menu.swap.note && <small role="status">{menu.swap.note}</small>}
            </Trade>
          )}
        </Card>
      </ul>
    </div>
  );
}

// If last night was a good night, and how many there have been
function Good({ side, have }) {
  const short = side.need - have;
  return (
    <>
      {short > 0 ? `That's ${short} short of a good night.` : "That was a good night."}
      {side.of > 0 && ` ${side.of} good nights in a row bring somebody new. That's ${side.nights} so far.`}
    </>
  );
}
function Supplies({ title, things, full = [0, 0] }) {
  return (
    <p className="cu-carry cu-supplies">
      {title}
      {full[1] > 0 && (
        <small className={full[0] >= full[1] ? "cu-warn" : undefined}>
          {full[0]} of {full[1]} slots full
        </small>
      )}
      {things.length === 0 && " nothing right now."}
      {things.map(([id, name, n]) => (
        <span key={name}>
          <img src={ICONS[id === "carrot" ? "townCarrot" : id]} alt="" /> {name} <b>{n}</b>
        </span>
      ))}
    </p>
  );
}

// The one menu: goals, the wolves, the people, and you. Opens anywhere.
// Ways to put everybody in order: [id, name, what it says, and what it says the other way around]
const SORTS = [
    ["", "Who came first"],
    ["wild", "Wildness", "wildest first", "tamest first"],
    ["night", "Last night", "got wilder", "got tamer"],
    ["job", "Job", "working first", "resting first"],
  ],
  JOBS = ["hunt", "haul", "craft", "cook", "farm", "scav", "guard", "fish", "trade", "follow", "rest"],
  JOBNAME = { hunt: "Hunting", trade: "Running a shop", follow: "Following you", rest: "Resting" },
  JOBPIC = Object.fromEntries(JOBS.map((job) => [job, job === "hunt" ? "kill" : job]));
function Panel({ menu, goals, onTab, onJob, onWear, onClose }) {
  const box = useRef(null);
  const [worn, setWorn] = useState(null); // which of his own slots is open
  const [open, setOpen] = useState(null);
  useEffect(() => {
    box.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);
  const { you, tab } = menu;
  const onKeyDown = (e) => {
    const tabs = menu.tabs.map((t) => t[0]);
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move || e.target.getAttribute("role") !== "tab") return;
    e.preventDefault();
    const next = tabs[(tabs.indexOf(tab) + move + tabs.length) % tabs.length];
    onTab(next);
    box.current?.querySelector(`[data-tab="${next}"]`)?.focus();
  };
  const [order, setOrder] = useState({ by: likes.sort, flip: likes.flip });
  const sortBy = (by) => {
    const next = { by, flip: by !== "" && by === order.by && !order.flip };
    like({ sort: next.by, flip: next.flip });
    setOrder(next);
  };
  const row = (who) => (
    <Card
      key={who.id}
      who={who}
      open={open === who.id}
      onOpen={() => setOpen(open === who.id ? null : who.id)}
      onJob={onJob}
    />
  );
  const cards = (list) => {
    const wild = list.some((who) => who.wild),
      by = (order.by === "wild" || order.by === "night") && !wild ? "" : order.by,
      way = order.flip ? -1 : 1,
      // Somebody without a number goes last, whichever way it's sorted
      num = { wild: (who) => who.wild?.[0] ?? null, night: (who) => who.wild?.[1] ?? null }[by],
      sorted = !num
        ? list
        : [...list].sort((a, b) => {
            const [x, y] = [num(a), num(b)];
            return x === null || y === null ? (x === null) - (y === null) : (y - x) * way;
          }),
      jobs = [...JOBS, ...new Set(list.map((who) => who.does).filter((j) => !JOBS.includes(j)))],
      groups = (order.flip ? [...jobs].reverse() : jobs)
        .map((job) => [job, list.filter((who) => who.does === job)])
        .filter(([, here]) => here.length);
    return (
      <>
        {list.length > 2 && (
          <div className="cu-sort" role="group" aria-label="Sort by">
            <span>Sort by</span>
            {SORTS.filter(([id]) => wild || !["wild", "night"].includes(id)).map(([id, name, down, up]) => (
              <button key={id} aria-pressed={by === id} onClick={() => sortBy(id)}>
                {name}
                {by === id && down && <small>{order.flip ? up : down}</small>}
              </button>
            ))}
          </div>
        )}
        {by === "job" ? (
          groups.map(([job, here]) => (
            <section key={job}>
              <h3 className="cu-jobhead">
                {EMBLEMS[JOBPIC[job]] && <img src={EMBLEMS[JOBPIC[job]]} alt="" style={BADGE} />}
                {JOBNAME[job] || SKILL[job] || job} <b>{here.length}</b>
              </h3>
              <ul className="cu-cards">{here.map(row)}</ul>
            </section>
          ))
        ) : (
          <ul className="cu-cards">{sorted.map(row)}</ul>
        )}
      </>
    );
  };
  return (
    <div className="cu-menu" role="dialog" aria-label="The menu" ref={box} onKeyDown={onKeyDown}>
      <div className="cu-menu-top">
        <div className="cu-tabs" role="tablist">
          {menu.tabs.map(([id, label]) => (
            <button key={id} role="tab" data-tab={id} aria-selected={tab === id} onClick={() => onTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={onClose}>
          Close <kbd>F</kbd>
        </button>
      </div>

      {tab === "goals" && goals}

      {tab === "you" && (
        <div className="cu-you">
          <section>
            <h3>Skills</h3>
            <ul className="cu-skills">
              {you.skills.map(([name, n, next]) => (
                <li key={name}>
                  <strong>
                    {name} <b>{n}</b>
                  </strong>
                  <small>{next}</small>
                </li>
              ))}
            </ul>
          </section>
          {you.wild && (
            <section>
              <h3>How wild you are</h3>
              <p className="cu-row">
                <Bar value={you.wild.n} max={100} className="cu-wild" color={TINT[1]} /> <b>{you.wild.n}</b>
              </p>
              <p>{you.wild.text}</p>
              <p>
                Everything you do in a day changes your wildness a little. The wolf half adds it, and the
                human half takes it away.
              </p>
            </section>
          )}
          {you.comfort && (
            <section>
              <h3>Last night</h3>
              <p className="cu-row">
                <Halves {...you.comfort} />
              </p>
              <Parts parts={you.comfort.parts} />
            </section>
          )}
          <section>
            <h3>Your body</h3>
            <p>Energy {you.energy}</p>
            {you.slow && <p className="cu-warn">{you.slow}</p>}
            <p>{you.ate ? `You ate ${you.ate} today.` : "You haven't eaten today."}</p>
          </section>
          {you.gear.length > 0 && (
            <section>
              <h3>Equipped</h3>
              <ul style={{ display: "flex", flexWrap: "wrap", gap: 8, listStyle: "none", padding: 0 }}>
                {you.gear.map(([use, icon, name, slot]) => {
                  const picture = name && (
                      <img
                        src={ICONS[icon]}
                        alt=""
                        style={{ width: 42, height: 42, objectFit: "contain", imageRendering: "pixelated" }}
                      />
                    ),
                    on = slot && worn === slot.id,
                    box = {
                      display: "grid",
                      placeItems: "center",
                      width: "100%",
                      height: 58,
                      padding: 0,
                      marginBottom: 4,
                      background: "#0f211c",
                      border: `3px ${name ? "solid" : "dashed"} var(--cu-${on ? "leaf" : "line"})`,
                    };
                  return (
                    <li key={use} style={{ width: 92, textAlign: "center", lineHeight: 1.2 }}>
                      {/* Clothes and things for his neck can be changed. Tools can't. */}
                      {slot ? (
                        <button
                          style={box}
                          aria-label={`${use}: ${name || "empty"}`}
                          aria-expanded={on}
                          onClick={() => setWorn(on ? null : slot.id)}
                        >
                          {picture}
                        </button>
                      ) : (
                        <span style={box}>{picture}</span>
                      )}
                      <strong style={{ fontSize: 14 }}>{name || "Nothing yet"}</strong>
                      <small style={{ display: "block", color: "var(--cu-soft)" }}>{use}</small>
                    </li>
                  );
                })}
              </ul>
              {you.gear
                .filter(([, , , slot]) => slot && slot.id === worn)
                .map(([use, , , slot]) => (
                  <Choices
                    key={use}
                    slot={slot}
                    onPick={(id) => {
                      setWorn(null);
                      onWear(id);
                    }}
                  />
                ))}
              <p>Tools don&apos;t take up a slot, and you use the right one by yourself.</p>
            </section>
          )}
          {you.fish.length > 0 && (
            <section>
              <h3>Fish you&apos;ve caught</h3>
              <ul className="cu-parts">
                {you.fish.map(([name, n, best]) => (
                  <li key={name}>
                    <span>
                      {name} <b>{n}</b>
                    </span>
                    <span>longest {best} cm</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h3>You&apos;re carrying</h3>
            <p>{you.slots}</p>
            <p className="cu-carry">
              {you.carry.map(([id, name, n]) => (
                <span key={id}>
                  <img src={ICONS[id]} alt="" /> {name} <b>{n}</b>
                </span>
              ))}
            </p>
          </section>
          {you.lang !== null && (
            <section>
              <h3>Words you know</h3>
              <p className="cu-row">
                Language <Bar value={you.lang} max={100} className="cu-words" /> <b>{you.lang}</b>
              </p>
              <p>Once you understand 2 out of 3 words, you can answer.</p>
              <ul className="cu-parts">
                {you.phrases.map(([la, en]) => (
                  <li key={la}>
                    <i>{la}</i>
                    <span>{en}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {tab === "wolves" && (
        <>
          {menu.lost && <p className="cu-note cu-warn">{menu.lost}</p>}
          {menu.forest && (
            <p className="cu-note">
              Last night: <b>{menu.forest.have}</b> comfort.{" "}
              <Good side={menu.forest} have={menu.forest.have} />
            </p>
          )}
          <Supplies title="The forest has" things={menu.woods} full={menu.full.forest} />
          {cards(menu.wolves)}
        </>
      )}

      {tab === "people" && (
        <>
          {menu.noise && <p className="cu-note cu-warn">{menu.noise}</p>}
          {menu.stock?.comfort && (
            <p className="cu-note">
              Last night: <b>{menu.stock.comfort.have}</b> comfort.{" "}
              <Good side={menu.stock.comfort} have={menu.stock.comfort.have} />
            </p>
          )}
          {menu.stock && (
            <>
              <Supplies title="The village has" things={menu.stock.things} full={menu.full.village} />
              <p className="cu-note">
                The village eats {menu.stock.eats} cooked meat a day.
                {menu.stock.farm !== null && ` The farm has ${menu.stock.farm} chickens.`}
              </p>
            </>
          )}
          {cards(menu.people)}
        </>
      )}
    </div>
  );
}

// The morning screen: everything that happened yesterday
function Report({ menu, onClose }) {
  const start = useRef(null);
  useEffect(() => {
    start.current?.focus({ preventScroll: true });
  }, []);
  const Things = ({ rows }) => (
    <table>
      <thead>
        <tr>
          <th scope="col">
            <span className="cu-hide">Item</span>
          </th>
          <th scope="col">Had</th>
          <th scope="col">Got</th>
          <th scope="col">Used</th>
          <th scope="col">Now</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((x) => (
          <tr key={x.id}>
            <th scope="row">
              {ICONS[x.id] && <img src={ICONS[x.id]} alt="" />} {x.name}
            </th>
            <td>{x.from}</td>
            <td className={x.got ? "cu-up" : undefined}>{x.got ? `+${x.got}` : 0}</td>
            <td className={x.used ? "cu-warn" : undefined}>{x.used ? `−${x.used}` : 0}</td>
            <td>
              <b>{x.now}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <div className="cu-menu cu-report" role="dialog" aria-label="Good morning">
      <div className="cu-menu-top">
        <div>
          <h2>Good morning</h2>
          <p>
            Here's how day {menu.day} went.{!menu.slept && " You stayed up all night."}
          </p>
        </div>
        <button className="cu-go" ref={start} onClick={onClose}>
          Start the day
        </button>
      </div>
      <div className="cu-you">
        {menu.mine && (
          <section>
            <h3>Your wildness</h3>
            <p className="cu-row">
              <Halves {...menu.mine} />
            </p>
            <Parts parts={menu.mine.parts} />
            {menu.wild && (
              <p>
                {menu.wild.from === menu.wild.to
                  ? `You're ${menu.wild.to} wild, same as yesterday.`
                  : `You're ${menu.wild.to} wild. Yesterday you were ${menu.wild.from}.`}
              </p>
            )}
          </section>
        )}
        {menu.forest && (
          <section>
            <h3>
              The forest: {menu.forest.total}/{menu.forest.need} comfort
            </h3>
            <p>
              <Good side={menu.forest} have={menu.forest.total} />
            </p>
            <ul className="cu-parts">
              {menu.forest.who.map((w) => (
                <li key={w.name}>
                  <span>
                    {w.name}
                    <small>
                      <Tint>{w.why}</Tint>
                    </small>
                  </span>
                  <b>{w.have}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h3>Food and supplies</h3>
          <Things rows={menu.things} />
          {menu.ate.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
        {menu.village && (
          <section>
            <h3>The village's storage</h3>
            <Things rows={menu.village.things} />
            <p>{menu.village.text}</p>
          </section>
        )}
        {menu.village?.total != null && (
          <section>
            <h3>
              The village: {menu.village.total}/{menu.village.need} comfort
            </h3>
            <p>
              <Good side={menu.village} have={menu.village.total} />
            </p>
            <ul className="cu-parts">
              {menu.village.who.map((p) => (
                <li key={p.name}>
                  <span>
                    {p.name}
                    <small>
                      <Tint>{p.why}</Tint>
                    </small>
                  </span>
                  <b>{p.have}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
        {menu.brought.length > 0 && (
          <section>
            <h3>Who scavenged what</h3>
            <ul className="cu-parts">
              {menu.brought.map(([name, what]) => (
                <li key={name}>
                  <span>{name}</span>
                  <b>{what}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
        {menu.skills.length > 0 && (
          <section>
            <h3>Who got better</h3>
            <ul className="cu-parts">
              {menu.skills.map((k) => (
                <li key={k.name + k.skill}>
                  <span>
                    {k.name}, {k.skill.toLowerCase()}
                  </span>
                  <b>
                    {k.from} to {k.to}
                  </b>
                </li>
              ))}
            </ul>
          </section>
        )}
        {menu.news.length > 0 && (
          <section>
            <h3>What happened</h3>
            <ul className="cu-news">
              {menu.news.map((t, i) => (
                <li key={i}>
                  <Tint>{t}</Tint>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

// Every message so far, newest at the bottom
function Log({ log, onClose }) {
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    end.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="cu-menu cu-craft cu-log" role="dialog" aria-label="Log">
      <MenuTop title="Log" hotkey="L" onClose={onClose} />
      <ol tabIndex={-1} ref={end}>
        {log.map(([day, text], i) => (
          <li key={i}>
            {(i === 0 || log[i - 1][0] !== day) && <h3>Day {day}</h3>}
            {text}
          </li>
        ))}
      </ol>
    </div>
  );
}

// Pick something to make. The game then asks where to put it.
const lastShelf = {}; // which pile of recipes was open last time, in a hut, in the den and outside
const SHELF = {
  width: "100%",
  marginTop: 8,
  padding: "10px 12px",
  border: "2px solid var(--cu-leaf)",
  background: "var(--cu-black)",
  color: "var(--cu-leaf)",
  font: "inherit",
  fontWeight: 700,
  textAlign: "left",
  cursor: "pointer",
};
// Pick how many, and make them. Each one takes a few seconds.
function HowMany({ r, onMake }) {
  const [want, setWant] = useState(r.start || 1),
    n = Math.max(1, Math.min(want, r.most));
  return (
    <span style={{ display: "grid", gap: 6, justifyItems: "stretch", minWidth: 120 }}>
      {r.most > 1 && (
        <Slider label={`How many: ${r.name}`} min={1} max={r.most} value={n} onChange={setWant} />
      )}
      <button disabled={!!r.cannot} onClick={() => onMake(r.id, n)}>
        {r.verb} {n > 1 ? n : "it"} yourself
      </button>
      <small style={{ textAlign: "center" }}>{Math.round(r.time * n)} seconds</small>
    </span>
  );
}

const ASK = {
  minWidth: 44,
  minHeight: 44,
  padding: "0 10px",
  background: "#0f211c",
  color: "var(--cu-ink)",
  borderColor: "var(--cu-line)",
};
// How many of something a crafter should make: any number, or as many as they can
function Ask({ r, who, onAsk }) {
  const n = r.order,
    from = Math.max(0, n);
  return (
    <div
      className="cu-count"
      style={{ flexWrap: "wrap", justifyContent: "flex-start", alignItems: "center", margin: "8px 0 0" }}
      role="group"
      aria-label={`${r.name}: how many ${who} should make`}
    >
      <small style={{ flexBasis: "100%" }}>Ask {who} for</small>
      {[-10, -1].map((d) => (
        <button key={d} style={ASK} disabled={n < 1} onClick={() => onAsk(r.id, Math.max(0, from + d))}>
          −{-d}
        </button>
      ))}
      <b style={{ minWidth: 30, textAlign: "center" }}>{n < 0 ? "∞" : n}</b>
      {[1, 10].map((d) => (
        <button key={d} style={ASK} onClick={() => onAsk(r.id, from + d)}>
          +{d}
        </button>
      ))}
      <button
        style={n < 0 ? { ...ASK, borderColor: "var(--cu-leaf)" } : ASK}
        aria-pressed={n < 0}
        onClick={() => onAsk(r.id, n < 0 ? 0 : -1)}
      >
        Forever
      </button>
    </div>
  );
}

// Everything he built around here, folded up every time the menu opens. Each one can be destroyed.
function Built({ list, where, onWreck }) {
  const [open, setOpen] = useState(false);
  if (!list?.length) return null;
  return (
    <div className="cu-built" style={{ marginBottom: isFlat() ? 2 : 12 }}>
      <button
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        style={{ ...SHELF, borderColor: "var(--cu-warm)", color: "var(--cu-warm)" }}
      >
        {open ? "−" : "+"} Crafted already {where} ({list.length})
      </button>
      {open && (
        <p className="cu-note">You get half of what it took back. It takes a moment, and moving stops it.</p>
      )}
      {open &&
        list.map((q) => (
          <div className="cu-recipe" key={q.id}>
            <div>
              <h3>{q.name}</h3>
              {q.info && <p>{q.info}.</p>}
              <p>{q.stays ? `${q.stays}.` : q.back}</p>
            </div>
            <button
              disabled={!!q.stays}
              style={q.stays ? undefined : { background: "var(--cu-warm)", color: "#1d0f08" }}
              aria-label={`Destroy: ${q.name}`}
              onClick={() => onWreck(q.id)}
            >
              Destroy
            </button>
          </div>
        ))}
    </div>
  );
}

function CraftMenu({ menu, act, onMake, onAsk, onTakeApart, onWreck, onClose }) {
  const box = useRef(null);
  useEffect(() => {
    const find = (q) => box.current?.querySelector(q);
    (
      find(".cu-made button") ||
      find(".cu-recipe > button:not(:disabled), .cu-recipe > span button:not(:disabled)") ||
      find("button")
    )?.focus({ preventScroll: true });
  }, []);
  // A short list is just a list. A long one gets folded up, and remembers what was open last time.
  const groups = [...new Set(menu.recipes.map((r) => r.group))],
    fold = menu.recipes.length > 6 && groups.length > 1,
    place = menu.place || "station",
    // Indoors, what fits in here is already open
    [shelf, setShelf] = useState(
      lastShelf[place] !== undefined ? lastShelf[place] : ["hut", "den"].includes(place) ? groups[0] : null,
    ),
    pickShelf = (name) => setShelf((lastShelf[place] = shelf === name ? null : name));
  const recipe = (r) => (
    <div className="cu-recipe" key={r.id}>
      <div>
        <h3>{r.name}</h3>
        <p>
          <Tint>{r.about}</Tint>
        </p>
        <p className="cu-carry">
          {r.needs.map((m) => (
            <span key={m.id} className={m.have < m.need ? "cu-short" : undefined}>
              <img src={ICONS[m.id]} alt={m.name} />
              <b>
                {m.have}/{m.need}
              </b>
            </span>
          ))}
        </p>
        {r.cannot && <p>{r.cannot}</p>}
        {!r.gives && !r.cannot && r.needs.some((m) => m.have < m.need) && (
          <p>You can pick a spot now, and bring the rest a little at a time.</p>
        )}
        {menu.asking && r.order !== null && <Ask r={r} who={menu.asks} onAsk={onAsk} />}
      </div>
      {r.gives ? (
        <HowMany r={r} onMake={onMake} />
      ) : (
        <button disabled={!!r.cannot} onClick={() => onMake(r.id)}>
          Choose a spot
        </button>
      )}
    </div>
  );
  return (
    <div className="cu-menu cu-craft" role="dialog" aria-label={menu.title} ref={box}>
      <MenuTop title={menu.title} hotkey={menu.hotkey} onClose={onClose} />
      <p className="cu-carry">
        You have
        {menu.have.map((m) => (
          <span key={m.id}>
            <img src={ICONS[m.id]} alt="" /> {m.name} <b>{m.n}</b>
          </span>
        ))}
      </p>
      {menu.sum && (
        <p style={{ margin: "8px 0 0" }}>
          <HutSum sum={menu.sum} />
        </p>
      )}
      {menu.note && menu.kind === "craft" && <p className="cu-note">{menu.note}</p>}
      {menu.acts?.length > 0 && (
        <div className="cu-all">
          {menu.acts.map(([id, name]) => (
            <button key={id} onClick={() => act.stationDo(id)}>
              {name}
            </button>
          ))}
        </div>
      )}
      {menu.trade && (
        <Trade
          trade={menu.trade}
          label={["In here", "You"]}
          made={menu.made}
          onSlot={act.moveSlot}
          onSwap={act.swapStacks}
          onTake={act.takeMade}
        />
      )}
      {menu.there && <p className="cu-note">Waiting here to be used: {menu.there}.</p>}
      {menu.crew && <Crew key={menu.crew.id} crew={menu.crew} act={act} fold />}
      {menu.sites.map((q) => (
        <div className="cu-recipe" key={q.id}>
          <div>
            <h3>
              {q.up ? `${q.up} ${q.where}, turning into a storehouse` : `${q.name}, half built ${q.where}`}
            </h3>
            <p>
              {q.needs ? `It still needs ${q.needs}. ` : ""}
              {q.up
                ? "Stopping opens it again, and gives everything back."
                : "Taking it apart gives everything back."}
            </p>
          </div>
          <button onClick={() => onTakeApart(q.id)}>{q.up ? "Stop" : "Take it apart"}</button>
        </div>
      ))}
      <Built list={menu.built} where={menu.builtNote} onWreck={onWreck} />
      {!fold && menu.recipes.map(recipe)}
      {fold &&
        groups.map((name) => {
          const list = menu.recipes.filter((r) => r.group === name),
            ready = list.filter((r) => !r.cannot && r.needs.every((m) => m.have >= m.need)).length;
          return (
            <div key={name}>
              <button aria-expanded={shelf === name} onClick={() => pickShelf(name)} style={SHELF}>
                {shelf === name ? "−" : "+"} {name} ({list.length})
                {ready > 0 && shelf !== name && `, ${ready} ready`}
              </button>
              {shelf === name && list.map(recipe)}
            </div>
          );
        })}
      {menu.recipes.length === 0 && <p className="cu-note">You don't know how to build anything yet.</p>}
      {menu.note && menu.kind === "station" && (
        <p className="cu-note" style={{ paddingTop: 14 }}>
          {menu.note}
        </p>
      )}
    </div>
  );
}

// What's in storage on this side of the river: one page for each stockpile, with its own things in it
function Store({ menu, act, onMove, onSlot, onSwap, onAll, onKeep, onUnbuild, onUpgrade, onOpen, onClose }) {
  const box = useRef(null);
  useEffect(() => {
    const find = (q) => box.current?.querySelector(q);
    (find(".cu-slider") || find("button"))?.focus({ preventScroll: true });
  }, []);
  // Left and right switch pages, like the panel
  const onKeyDown = (e) => {
    const at = menu.tabs.findIndex((t) => t.id === menu.open),
      step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step || e.target.getAttribute("role") !== "tab") return;
    e.preventDefault();
    const next = menu.tabs[(at + step + menu.tabs.length) % menu.tabs.length].id;
    onOpen(next);
    box.current?.querySelector(`[data-tab="${next}"]`)?.focus();
  };
  return (
    <div
      className="cu-menu cu-craft cu-store"
      role="dialog"
      aria-label={menu.title}
      ref={box}
      onKeyDown={onKeyDown}
    >
      <MenuTop title={menu.title} hotkey="E" onClose={onClose} />
      <div className="cu-tabs cu-piles" role="tablist">
        {menu.tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            data-tab={t.id}
            aria-selected={menu.open === t.id}
            onClick={() => onOpen(t.id)}
          >
            {t.name}
            <small>
              {t.used} of {t.size}
            </small>
          </button>
        ))}
      </div>
      {menu.trade && <Trade trade={menu.trade} label={["In here", "You"]} onSlot={onSlot} onSwap={onSwap} />}
      {menu.crew && <Crew key={menu.crew.id} crew={menu.crew} act={act} fold />}
      {menu.rows.length === 0 && <p>It's empty, and you aren't carrying anything.</p>}
      {menu.rows.length > 0 && (
        <div className="cu-all">
          <button disabled={!menu.rows.some((x) => x.min < x.mine)} onClick={() => onAll(true)}>
            Put all
          </button>
          <button disabled={!menu.rows.some((x) => x.max > x.mine)} onClick={() => onAll(false)}>
            Take all
          </button>
        </div>
      )}
      {menu.rows.map((x) => (
        <div className="cu-move" key={x.id}>
          <span className="cu-what">
            <img src={ICONS[x.id]} alt="" /> {x.name}
          </span>
          <span>
            In here <b>{x.theirs}</b>
          </span>
          <Slider
            label={`${x.name} you're carrying`}
            max={x.mine + x.theirs}
            value={x.mine}
            onChange={(n) => onMove(x.id, Math.max(x.min, Math.min(x.max, n)))}
          />
          <span>
            You <b>{x.mine}</b>
          </span>
        </div>
      ))}
      <div className="cu-spot">
        <h3>What goes in here</h3>
        <div className="cu-keeps" role="group" aria-label={`What goes in: ${menu.name}`}>
          {menu.keep.map(([id, name, on]) => (
            <button key={id} aria-pressed={on} onClick={() => onKeep(menu.open, id)}>
              <span aria-hidden="true">{on ? "✓" : ""}</span> {name}
            </button>
          ))}
        </div>
        {menu.wrong && <p className="cu-wrong">{menu.wrong}</p>}
        {menu.built && (
          <button className="cu-undo" onClick={() => onUnbuild(menu.open)}>
            Destroy it, and get half back
          </button>
        )}
      </div>
      {menu.upgrade && (
        <div className="cu-recipe">
          <div>
            <h3>Turn it into a storehouse</h3>
            <p>{menu.upgrade.about}</p>
            <p>Needs {menu.upgrade.needs.join(" and ")}.</p>
            {menu.upgrade.food && <p className="cu-warn">{menu.upgrade.food}</p>}
            {menu.upgrade.only && (
              <p className="cu-warn">
                It's the only one open on this side, so there won't be any storage here until it's done.
              </p>
            )}
          </div>
          <button onClick={() => onUpgrade(menu.upgrade.id)}>Upgrade</button>
        </div>
      )}
      <p className="cu-note">
        {menu.note} You're using {menu.slots} slots.
      </p>
    </div>
  );
}

// One thing the trader wants, and how many of them to sell
function Sell({ thing, one, onSell }) {
  const [want, setWant] = useState(one ? 1 : thing.most);
  useEffect(() => setWant(one ? 1 : 1e9), [one]);
  const n = Math.max(1, Math.min(want, thing.most));
  return (
    <div className="cu-recipe">
      <p className="cu-carry">
        <span>
          <img src={ICONS[thing.id]} alt="" /> {thing.name} <b>{thing.n}</b>
        </span>
        <small>
          {thing.lot > 1 ? `${thing.lot} for ${thing.price} copper` : `${thing.price} copper each`}
        </small>
      </p>
      {thing.most < 1 ? (
        <small>{thing.poor ? "He's out of copper" : `He only wants ${thing.lot} at a time`}</small>
      ) : (
        <span className="cu-two">
          <Slider label={`${thing.name} to sell`} min={1} max={thing.most} value={n} onChange={setWant} />
          <button onClick={() => onSell(thing.id, n)}>
            Sell {n * thing.lot} for {n * thing.price}
          </button>
        </span>
      )}
    </div>
  );
}

// One thing the city wants. He can put it in a little at a time.
function Letter({ thing, text, children, one, onSend }) {
  const [want, setWant] = useState(one ? 1 : Math.max(1, thing.mine));
  const all = useRef(thing.mine);
  useEffect(() => {
    all.current = thing.mine;
  });
  useEffect(() => setWant(one ? 1 : Math.max(1, all.current)), [one]);
  const n = Math.max(1, Math.min(want, thing.most));
  return (
    <div className="cu-recipe">
      <p className="cu-carry">
        <span>
          <img src={ICONS[thing.icon]} alt="" /> {children}
        </span>
        <small>{text}</small>
      </p>
      {thing.most < 1 ? (
        <small>You don't have any</small>
      ) : (
        <span className="cu-two">
          <Slider label={`${thing.name} to send`} min={1} max={thing.most} value={n} onChange={setWant} />
          <button onClick={() => onSend(thing.id, n)}>Put in {n}</button>
        </span>
      )}
    </div>
  );
}

// Something the haulers send by themselves. He picks how much stays home on each side.
// With two mailboxes, each one only counts its own side.
function Standing({ thing, side, both, onStanding }) {
  return (
    <div className="cu-recipe">
      <div>
        <p className="cu-carry">
          <span>
            <img src={ICONS[thing.icon]} alt="" /> {thing.name}
          </span>
          <small>{thing.price}</small>
        </p>
        {both ? (
          <p>
            Keep <b>{thing.keep}</b> in the {side}'s storage. It has {thing.there[side === "village" ? 0 : 1]}
            .
          </p>
        ) : (
          <p>
            Keep <b>{thing.keep}</b> on each side. The village has {thing.there[0]}, and the forest has{" "}
            {thing.there[1]}.
          </p>
        )}
        <Slider
          label={`${thing.name} to keep`}
          max={thing.top}
          value={thing.keep}
          onChange={(n) => onStanding(thing.id, n)}
        />
      </div>
      <button aria-pressed={thing.on} onClick={() => onStanding(thing.id)}>
        {thing.on ? "✓ On" : "Turn on"}
      </button>
    </div>
  );
}

// Contracts from the city
function Mail({ menu, onSend, onStanding, onJob, onClose }) {
  const [one, setOne] = useOne();
  const { job, side, both } = menu;
  return (
    <div className="cu-menu cu-craft cu-shop" role="dialog" aria-label="The mailbox">
      <MenuTop title={both ? `The ${side}'s mailbox` : "The mailbox"} hotkey="E" onClose={onClose} />
      <p className="cu-carry">
        <span>
          <img src={ICONS.copper} alt="" /> <b>{menu.owed}</b> copper coming in the morning
        </span>
      </p>
      <p>
        You can send what you're carrying and what's in the {side}'s storage.
        {side === "village" && " The village eats from there too."}
      </p>
      <OneOrStack one={one} onChange={setOne} />
      <h3>Contracts</h3>
      {menu.offers.map((o) => (
        <Letter one={one} key={o.id} thing={o} text={`${o.pay} copper when it's full`} onSend={onSend}>
          {o.name}{" "}
          <b>
            {o.has} of {o.n}
          </b>
        </Letter>
      ))}
      <h3>Always open</h3>
      {menu.open.map((o) => (
        <Letter one={one} key={o.id} thing={o} text={o.price} onSend={onSend}>
          {o.name}, as much as you want{o.sent > 0 && `. ${o.sent} sent today`}
        </Letter>
      ))}
      <h3>Standing orders</h3>
      <p>
        Whoever hauls {both ? `in the ${side} ` : ""}brings these to the mailbox every day, without you.{" "}
        {both
          ? `They only count for the ${side}. The other mailbox has its own.`
          : "They count for both sides of the river."}{" "}
        {menu.haulers}
      </p>
      {menu.open.map((o) => (
        <Standing key={o.id} thing={o} side={side} both={both} onStanding={onStanding} />
      ))}
      <h3>A job in the city</h3>
      <div className="cu-recipe">
        <div>
          <h3>{job.name}</h3>
          <p>
            {job.about} Go over the bridge at the top of the village within {job.late} seconds of waking up,
            or somebody else gets it. It takes until dusk.
            {job.most > 0 && ` A whole day there is −${job.most} wildness.`}
          </p>
          {job.warn && <p className="cu-warn">{job.warn}</p>}
        </div>
        <button disabled={job.taken} onClick={onJob}>
          {job.taken ? "See you tomorrow" : "Work tomorrow"}
        </button>
      </div>
    </div>
  );
}

// Selling to the trader, and buying things for the forest
function Shop({ menu, onSell, onBuy, onClose }) {
  const [one, setOne] = useOne();
  const box = useRef(null);
  useEffect(() => {
    box.current?.querySelector(".cu-recipe button:not(:disabled)")?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="cu-menu cu-craft cu-shop" role="dialog" aria-label="The trader's shop" ref={box}>
      <MenuTop title="The trader's shop" hotkey="E" onClose={onClose} />
      <p className="cu-carry">
        <span>
          <img src={ICONS.copper} alt="" /> You have{" "}
          {menu.silver > 0 && (
            <>
              <b>{menu.silver}</b> silver and{" "}
            </>
          )}
          <b>{menu.copper}</b> copper
        </span>
        <span>
          He has <b>{menu.purse}</b> copper
        </span>
      </p>
      <h3>He buys</h3>
      {menu.sell.length === 0 && <p>You aren't carrying anything he wants.</p>}
      {menu.sell.length > 0 && <OneOrStack one={one} onChange={setOne} />}
      {menu.sell.map((x) => (
        <Sell one={one} key={x.id} thing={x} onSell={onSell} />
      ))}
      <h3>He sells</h3>
      <p>{menu.hint}</p>
      {menu.buy.map((x) => (
        <div className="cu-recipe" key={x.id}>
          <div>
            <h3>
              <img src={ICONS[x.id]} alt="" /> {x.name}
              {x.own > 0 && ` (you have ${x.own})`}
              {x.full && x.left > 0 && ". You need a free slot to carry it"}{" "}
              <small>{x.left ? `${x.left} left` : "Sold out"}</small>
            </h3>
            <p>
              <Tint>{x.about}</Tint>
            </p>
          </div>
          <span style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "flex-end" }}>
            <button disabled={!x.can} onClick={() => onBuy(x.id)}>
              Buy for {x.price}
            </button>
            {x.many > 0 && (
              <button onClick={() => onBuy(x.id, x.many)}>
                {x.many} for {x.price * x.many}
              </button>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ChasingUtopia() {
  const root = useRef(null);
  const canvas = useRef(null);
  const game = useRef(null);
  const [ui, setUi] = useState(null);
  // Which save he's playing. A new run starts the game again from whatever is in it.
  const [run, setRun] = useState(() => ({ slot: lastSlot(), n: 0 }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const g = createGame(canvas.current, setUi, run.slot);
    game.current = g;
    if (import.meta.env.DEV) window.__chasingUtopia = g; // handy in the browser console
    return () => {
      g.destroy();
      game.current = null;
    };
  }, [run]);
  // What the buttons for who works at a station do
  const act = {
    assign: (id, job, who) => game.current?.assign(id, job, who),
    letGo: (who) => game.current?.letGo(who),
    blow: (id, job) => game.current?.blow(id, job),
    takeMade: (id) => game.current?.takeMade(id),
    stationDo: (id) => game.current?.stationDo(id),
    moveSlot: (id, n, put) => game.current?.moveSlot(id, n, put),
    swapStacks: (give, get) => game.current?.swapStacks(give, get),
  };
  const showSaves = (on) => {
    game.current?.hold(on);
    setSaving(on);
  };
  const playSave = (slot) => {
    setSlot(slot);
    setSaving(false);
    setRun({ slot, n: run.n + 1 });
  };
  const wipe = (slot) => {
    if (slot === run.slot) game.current?.forget();
    wipeSave(slot);
    if (slot === run.slot) playSave(slot);
  };

  // Turning the phone switches between the two layouts
  const [flat, setFlat] = useState(isFlat);
  useEffect(() => {
    const q = window.matchMedia?.(FLAT),
      turn = () => setFlat(isFlat());
    q?.addEventListener?.("change", turn);
    return () => q?.removeEventListener?.("change", turn);
  }, []);
  // The page behind it can't scroll while the game covers all of it
  useEffect(() => {
    if (!flat) return;
    const page = document.documentElement,
      was = page.style.overflow;
    page.style.overflow = "hidden";
    return () => {
      page.style.overflow = was;
    };
  }, [flat]);

  // Scrolling anywhere on the game never moves the page. Lists in the game still scroll until they reach the end.
  useEffect(() => {
    const el = root.current;
    const onWheel = (e) => {
      if (e.ctrlKey) return; // zooming
      for (let q = e.target; q && q !== el; q = q.parentElement) {
        const room = e.deltaY > 0 ? q.scrollHeight - q.clientHeight - q.scrollTop : q.scrollTop;
        if (room > 1 && /auto|scroll/.test(getComputedStyle(q).overflowY)) return;
      }
      e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Buttons give focus back so the keyboard keeps working
  const press =
    (action, ...values) =>
    (e) => {
      e.currentTarget.blur();
      game.current?.[action](...values);
    };

  // Whether the buttons are for thumbs
  const idle = !!ui?.pocket && (flat || ui.touch || isTall());
  // He's walking around, and no menu is in the way
  const playing = !!ui && !ui.talk && !ui.placing && (!ui.menu || !!ui.pocket?.open);
  const toasts = ui?.toasts.slice(-2) || [];

  return (
    <div className={`cu-root${ui?.touch || flat ? " cu-touch" : ""}${flat ? " cu-flat" : ""}`} ref={root}>
      <style>{FLATCSS}</style>
      <div className="cu-stage">
        <canvas ref={canvas} aria-label="Top-down view of the forest" />

        {playing && !ui.fishing && <Hud ui={ui} onGoals={press("goals")} />}

        {ui?.placing && (
          <div className="cu-place">
            <p aria-live="polite">
              {ui.placing.problem ||
                `${ui.touch ? "Tap" : "Click"} where you want the ${ui.placing.name.toLowerCase()}${ui.touch ? "" : ", or move it with WASD"}.`}
            </p>
            <div>
              <button onClick={press("cancel")}>
                Cancel <kbd>Esc</kbd>
              </button>
              <button className="cu-main" disabled={!!ui.placing.problem} onClick={press("place")}>
                Put it here <kbd>Space</kbd>
              </button>
            </div>
          </div>
        )}
        {playing && (
          <>
            {/* What just happened. It goes away by itself, and the whole log is in the menu. */}
            {ui.canLog && toasts.length > 0 && (
              <button className="cu-toasts" onClick={press("log")}>
                <span className="cu-hide">Open the log. Latest:</span>
                {toasts.map((t) => (
                  <span key={t.id}>{t.text}</span>
                ))}
              </button>
            )}
            {/* What he's doing and carrying in the middle, everything else in the corner */}
            <div className="cu-actions">
              <div className={ui.behind === "mid" ? "cu-mid cu-behind" : "cu-mid"}>
                {(ui.action || ui.gather || idle) && (
                  <div className="cu-do">
                    {ui.gather && (
                      <button className="cu-main cu-gather" onClick={press("gather")}>
                        {ui.gather} <kbd>E</kbd>
                      </button>
                    )}
                    {ui.action && (
                      <button
                        className="cu-main"
                        // Reeling in a fish is holding it down, not clicking
                        onPointerDown={ui.fishing ? () => game.current?.reel(true) : undefined}
                        style={ui.fishing ? { touchAction: "none", userSelect: "none" } : undefined}
                        onContextMenu={(e) => e.preventDefault()}
                        onClick={press("act")}
                      >
                        {ui.action} <kbd>Space</kbd>
                      </button>
                    )}
                    {/* Its place stays there when there's nothing to do, so the other buttons never move */}
                    {!ui.action && idle && (
                      <button className="cu-main cu-idle" disabled>
                        Nothing here
                      </button>
                    )}
                  </div>
                )}
                {ui.pocket && (
                  <Pocket
                    pocket={ui.pocket}
                    onSlot={(e, id, i) => press("slot", id, i)(e)}
                    onDo={(e, what) => press("slotDo", what)(e)}
                  />
                )}
              </div>
              <div className={ui.behind === "keys" ? "cu-keys cu-behind" : "cu-keys"}>
                {/* First, so it never pushes the others over */}
                {ui.canHowl && (
                  <button className="cu-howl" onClick={press("howl")}>
                    Howl <kbd>H</kbd>
                  </button>
                )}
                {ui.canCraft && (
                  <button onClick={press("craft")}>
                    Build <kbd>C</kbd>
                  </button>
                )}
                {ui.canMenu ? (
                  <button className="cu-wolves" onClick={press("panel")}>
                    Menu <kbd>F</kbd>
                  </button>
                ) : (
                  // There's nothing in the menu until after the first hunt
                  !ui.lean?.city && !ui.menu && <button onClick={() => showSaves(true)}>Saves</button>
                )}
              </div>
            </div>
          </>
        )}

        <div className="cu-fade" style={{ opacity: ui?.fading ? 1 : 0 }} />
        {(ui?.menu?.kind === "craft" || ui?.menu?.kind === "station") && (
          <CraftMenu
            act={act}
            menu={ui.menu}
            key={ui.menu.kind}
            onMake={(id, n) => game.current?.make(id, n)}
            onAsk={(id, n) => game.current?.askFor(id, n)}
            onTakeApart={(id) => game.current?.takeApart(id)}
            onWreck={(id) => game.current?.wreck(id)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "mail" && (
          <Mail
            menu={ui.menu}
            onSend={(id, n) => game.current?.send(id, n)}
            onStanding={(id, n) => game.current?.standing(id, n)}
            onJob={() => game.current?.takeJob()}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "shop" && (
          <Shop
            menu={ui.menu}
            onSell={(id, n) => game.current?.sell(id, n)}
            onBuy={(id, n) => game.current?.buy(id, n)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "store" && (
          <Store
            act={act}
            menu={ui.menu}
            onMove={(id, n) => game.current?.move(id, n)}
            onSlot={act.moveSlot}
            onSwap={act.swapStacks}
            onAll={(put) => game.current?.moveAll(put)}
            onKeep={(id, group) => game.current?.keep(id, group)}
            onUnbuild={(id) => game.current?.unbuild(id)}
            onUpgrade={(id) => game.current?.upgrade(id)}
            onOpen={(id) => game.current?.lookIn(id)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "who" && (
          <Who
            menu={ui.menu}
            onGesture={(id) => game.current?.gesture(id)}
            onSlot={act.moveSlot}
            onSwap={act.swapStacks}
            onJob={(id, job) => game.current?.setJob(id, job)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "panel" && (
          <Panel
            menu={ui.menu}
            goals={
              <GoalsPage
                ui={ui}
                slot={run.slot}
                onLog={() => {
                  game.current?.closeMenu();
                  game.current?.log();
                }}
                onSaves={() => showSaves(true)}
                onSound={() => game.current?.switchSound()}
              />
            }
            onTab={(id) => game.current?.setTab(id)}
            onWear={(id) => game.current?.wear(id)}
            onJob={(id, job) => game.current?.setJob(id, job)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "report" && <Report menu={ui.menu} onClose={() => game.current?.closeMenu()} />}
        {ui?.menu?.kind === "log" && <Log log={ui.menu.log} onClose={() => game.current?.closeMenu()} />}
        {ui?.talk && (
          <Dialogue
            key={ui.talk.title + ui.talk.text}
            talk={ui.talk}
            onChoose={(i, n) => game.current?.choose(i, n)}
            onAsk={(id) => game.current?.askAbout(id)}
            act={act}
          />
        )}
        {saving && <Saves slot={run.slot} onPlay={playSave} onWipe={wipe} onClose={() => showSaves(false)} />}
      </div>
    </div>
  );
}