// src/Pages/Arcade/games/creature-farm/HatsTab.jsx
//
// The Hats tab in the Ranch panel: build the Hat Maker, make hats from goods,
// and put them on creatures (tap a hat, then tap who wears it: best wearers
// first). Also exports HatIcon and HatRow (the hat line on a creature card).
// RanchPanel passes Card / Portrait / ItemIcon in `ui` so this file doesn't
// import RanchPanel back. Rules: hats.js.

import React, { useEffect, useRef, useState } from "react";
import { C } from "../../ui";
import { canManage, ITEMS, BUILDINGS } from "./ranch";
import { SPECIES } from "./species";
import { HATS, HAT_KEYS, hatOf, hatsMade, bestWearers, drawHat, crownMadeBy, planHatAll } from "./hats";

function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}

export function HatIcon({ hat, size = 34 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    const s = size / 30;
    ctx.translate(size / 2, size * (hat === "wizard" || hat === "flowerpot" ? 0.82 : 0.66));
    drawHat(ctx, hat, 0, s);
  }, [hat, size]);
  return <canvas ref={ref} style={{ width: size, height: size, display: "block", flex: "0 0 auto" }} />;
}
const fitText = (c, hat) => (HATS[hat].fits === c.species ? "suits its type" : "works fully on anyone");

// The hat line on a creature card: what it's wearing, and hats it could put on.
export function HatRow({ c, world, W, myId }) {
  const can = canManage(c, myId) && W.canAct && c.grow == null;
  const hat = hatOf(c);
  const spare = HAT_KEYS.filter(k => (world.hats?.[k] || 0) > 0);
  if (!hat && !spare.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
        {hat ? <>
          <HatIcon hat={hat} size={30} />
          <span style={{ flex: 1 }}><b>{HATS[hat].name}</b> <span style={{ color: C.dim }}>· {fitText(c, hat)}. {HATS[hat].desc}</span></span>
          {can && <button data-hatoff onClick={() => W.dispatch({ type: "hat_wear", cid: c.id, hat: null })} style={btn(false, { padding: "4px 8px", fontSize: 11 })}>Take off</button>}
        </> : <span style={{ color: C.dim }}>No hat.</span>}
      </div>
      {can && spare.length > 0 && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.dim }}>{hat ? "Swap for:" : "Put on:"}</span>
          {spare.map(k => (
            <button key={k} data-wear={k} onClick={() => W.dispatch({ type: "hat_wear", cid: c.id, hat: k })} title={HATS[k].desc}
              style={btn(false, { padding: "3px 8px 3px 4px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4, borderColor: HATS[k].fits === c.species ? "rgba(126,224,129,0.6)" : undefined })}>
              <HatIcon hat={k} size={22} />{HATS[k].name}{HATS[k].fits === c.species ? <span style={{ color: C.good }}> suits it</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// One button: every one of your hatless creatures gets its type's hat (spares first, then new ones).
function HatAll({ world, W, myId, ItemIcon, Card }) {
  const { list, total, afford } = planHatAll(world, myId);
  if (!list.length) return null;
  const spares = list.filter(p => !p.make).length, make = list.length - spares;
  const have = (k) => Math.floor(world.food?.[k] || 0);
  return (
    <Card title={`Hat everyone (${list.length} of yours need a hat)`}>
      <div style={{ fontSize: 12, color: C.dim }}>Each one gets the hat that suits its type{spares ? `: ${spares} from spare hats` : ""}{make ? `${spares ? "," : ":"} ${make} new` : ""}. If you can't afford them all, it does as many as it can.</div>
      {make > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", fontSize: 12, fontWeight: 800 }}>
          <span>All of them:</span>
          <span style={{ color: (world.coins || 0) >= total.coins ? C.text : "#ff9a9a" }}>{total.coins} coins</span>
          {Object.entries(total.goods).map(([k, n]) => (
            <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3, color: have(k) >= n ? C.text : "#ff9a9a" }}><ItemIcon kind={k} size={14} /> {n}</span>
          ))}
        </div>
      )}
      <button data-hat-all disabled={!W.canAct || !afford} onClick={() => W.dispatch({ type: "hat_all" })} style={btn(afford > 0, { alignSelf: "flex-start", padding: "9px 14px" })}>
        {!afford ? "Not enough for even one yet" : afford === list.length ? `Hat all ${list.length}` : `Hat ${afford} now (${list.length - afford} more when you have the goods)`}
      </button>
    </Card>
  );
}

export default function HatsTab({ world, W, myId, ui }) {
  const { Card, Portrait, ItemIcon } = ui;
  const [pick, setPick] = useState(null);          // hat chosen in the wardrobe
  const built = !!world.buildings?.hatmaker;
  const cost = BUILDINGS.hatmaker.cost(0);
  const mine = Object.values(world.creatures || {}).filter(c => canManage(c, myId) && c.grow == null);
  const wearing = Object.values(world.creatures || {}).filter(c => hatOf(c));
  const have = (k) => Math.floor(world.food?.[k] || 0);
  const spare = HAT_KEYS.filter(k => (world.hats?.[k] || 0) > 0);

  if (!built) {
    return (
      <Card title="Hat Maker">
        <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5 }}>
          Build the Hat Maker to make hats from your creatures' goods. Every type has a hat made for how it plays (tough Pebblets, hard-hitting Emberpups, healing Puddlets…), and there's one Golden Crown that everyone wants.
          Any creature can wear any hat, and every hat works fully on everyone.
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{HAT_KEYS.map(k => <HatIcon key={k} hat={k} size={40} />)}</div>
        <button data-build-hats disabled={!W.canAct || (world.coins || 0) < cost} onClick={() => W.dispatch({ type: "upgrade", key: "hatmaker" })} style={btn((world.coins || 0) >= cost, { alignSelf: "flex-start", padding: "10px 16px" })}>
          Build the Hat Maker ({cost} coins)
        </button>
      </Card>
    );
  }

  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>Any creature can wear any hat, and every hat works fully on everyone. Each one suits a type's way of playing best. Each farmer can make one Golden Crown.</div>

      <HatAll world={world} W={W} myId={myId} ItemIcon={ItemIcon} Card={Card} />

      {spare.length > 0 && (
        <Card title="Wardrobe: tap a hat, then who wears it">
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {spare.map(k => (
              <button key={k} data-spare={k} onClick={() => setPick(pick === k ? null : k)} style={btn(pick === k, { padding: "4px 10px 4px 4px", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 })}>
                <HatIcon hat={k} size={30} />{HATS[k].name}{world.hats[k] > 1 ? ` ×${world.hats[k]}` : ""}
              </button>
            ))}
          </div>
          {pick && (world.hats?.[pick] || 0) > 0 && (
            <div data-wearers style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: 8, display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 800 }}>Who wears the {HATS[pick].name}? (best first)</div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", maxHeight: 240, overflowY: "auto" }}>
                {bestWearers(mine, pick).map(c => (
                  <button key={c.id} data-wearer={c.id} disabled={!W.canAct} onClick={() => { W.dispatch({ type: "hat_wear", cid: c.id, hat: pick }); setPick(null); }}
                    style={btn(false, { padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 5, borderColor: HATS[pick].fits === c.species ? "rgba(126,224,129,0.6)" : undefined })}>
                    <Portrait species={c.species} traits={c.traits} size={26} />
                    <span style={{ textAlign: "left" }}>
                      <span style={{ display: "block", fontWeight: 900 }}>{c.name}</span>
                      <span style={{ display: "block", fontWeight: 700, opacity: 0.8 }}>{SPECIES[c.species]?.name} · {HATS[pick].fits === c.species ? "suits its type" : "works fully"}{hatOf(c) ? ` · swaps its ${HATS[hatOf(c)].name}` : ""}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      <Card title="Make a hat">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
          {HAT_KEYS.map(k => {
            const H = HATS[k];
            const made = hatsMade(world, k);
            const capped = (H.max && made >= H.max) || (H.perFarmer && crownMadeBy(world, myId));
            const enough = Object.entries(H.needs).every(([g, n]) => have(g) >= n) && (world.coins || 0) >= H.coins && (world.medals || 0) >= (H.medals || 0);
            return (
              <div key={k} data-hat={k} style={{ background: k === "crown" ? "rgba(255,214,90,0.08)" : "rgba(255,255,255,0.04)", border: k === "crown" ? "1px solid rgba(255,214,90,0.35)" : "1px solid transparent", borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <HatIcon hat={k} size={40} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{H.name}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>{H.fits ? `suits ${SPECIES[H.fits].name}s · works on anyone` : "for anyone · one per farmer"}{made ? ` · ${made} made` : ""}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: C.dim }}>{H.desc}</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 12, fontWeight: 800 }}>
                  {Object.entries(H.needs).map(([g, n]) => (
                    <span key={g} title={ITEMS[g].name} style={{ display: "inline-flex", alignItems: "center", gap: 3, color: have(g) >= n ? C.text : C.bad }}><ItemIcon kind={g} size={16} />{have(g)}/{n}</span>
                  ))}
                  <span style={{ color: (world.coins || 0) >= H.coins ? "#ffd65a" : C.bad }}>{H.coins} coins</span>
                  {H.medals ? <span style={{ color: (world.medals || 0) >= H.medals ? "#c9a0ff" : C.bad }}>{H.medals} Medals</span> : null}
                </div>
                <button data-make={k} disabled={!W.canAct || !enough || capped} onClick={() => W.dispatch({ type: "hat_make", hat: k })} style={btn(enough && !capped, { padding: "6px 12px", fontSize: 12, alignSelf: "flex-start" })}>
                  {capped ? (H.perFarmer ? "You've made yours" : "Already made") : enough ? "Make it" : "Not enough yet"}
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      {wearing.length > 0 && (
        <Card title={`Wearing hats · ${wearing.length}`}>
          {wearing.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
              <Portrait species={c.species} traits={c.traits} size={32} />
              <span style={{ flex: 1 }}><b>{c.name}</b> <span style={{ color: C.dim }}>· {HATS[hatOf(c)].name}, {fitText(c, hatOf(c))}</span></span>
              {canManage(c, myId) && <button onClick={() => W.dispatch({ type: "hat_wear", cid: c.id, hat: null })} disabled={!W.canAct} style={btn(false, { padding: "4px 8px", fontSize: 11 })}>Take off</button>}
            </div>
          ))}
        </Card>
      )}
    </>
  );
}