// Gatekeepers: a town. Recruit creatures from your dwellings, build one thing a day, and trade.
// If your hero is standing in this town, new creatures join the army straight away.
// Otherwise they wait here until the hero comes to pick them up.
import React from "react";
import { C } from "../../ui";
import { sfx } from "../walk-3d/sfx";
import { CREATURES, BUILDINGS, GROWTH, MARKET, HP_MUL, TOWN_INCOME, ids } from "./gkData";
import { build, recruit, trade, cantBuild, buildingName, townAtHero, pickUpGarrison, weekOf, dayOfWeek } from "./world";
import { Pic, btn, ghostBtn, panel, Res, Cost, ArmyRow, FONT } from "./gkUi";

export default function TownScreen({ w, act, tid, onClose, onSwitch }) {
  const t = w.towns[tid];
  if (!t) return null;
  const here = townAtHero(w) === t;
  const fac = ids(w.faction);
  const towns = Object.keys(w.towns);
  const name = towns.indexOf(tid) === 0 ? "Home town" : `Town ${towns.indexOf(tid) + 1}`;
  const incomeHere = TOWN_INCOME + BUILDINGS.filter(b => b.income && t.built[b.id]).reduce((s, b) => s + b.income, 0);
  const buy = (type, n) => { const got = act(wr => recruit(wr, tid, type, n)); if (got) sfx.pop(); else sfx.beep(false); };
  const doBuild = (bid) => { if (act(wr => build(wr, tid, bid))) sfx.fanfare(); else sfx.beep(false); };
  const builtToday = t.builtDay === w.day;

  return (
    <div style={{ position: "fixed", inset: 0, overflowY: "auto", background: C.bg, color: C.text, fontFamily: FONT, padding: "56px 14px 24px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button data-close-town onClick={onClose} style={btn(true)}>← Back to the map</button>
          <div style={{ fontSize: 24, fontWeight: 900 }}>{name}</div>
          <span style={{ color: C.dim, fontSize: 13 }}>level {t.lv} · week {weekOf(w.day)}, day {dayOfWeek(w.day)} · +{incomeHere} gold a day</span>
          <span style={{ flex: 1 }} />
          <Res r="gold" n={w.res.gold} /><Res r="wood" n={w.res.wood} /><Res r="stone" n={w.res.stone} />
        </div>
        {towns.length > 1 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {towns.map((id, i) => <button key={id} onClick={() => onSwitch(id)} style={ghostBtn(id === tid ? { color: C.text, borderColor: C.accent } : {})}>{i === 0 ? "Home town" : `Town ${i + 1}`}</button>)}
          </div>
        )}
        <div style={{ ...panel, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 300px" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>{here ? "Your hero is here" : "Your hero is away"}</div>
            {here ? <ArmyRow army={w.hero.army} size={34} empty="no army yet" /> : <div style={{ fontSize: 13, color: C.dim }}>Creatures you recruit will wait here until your hero visits.</div>}
          </div>
          <div style={{ flex: "1 1 260px" }}>
            <div style={{ fontWeight: 900, marginBottom: 6 }}>Waiting in town</div>
            <ArmyRow army={t.garrison} size={34} empty="nobody" />
            {here && Object.keys(t.garrison).length > 0 && <button onClick={() => act(wr => pickUpGarrison(wr))} style={btn(true, { marginTop: 6 })}>Take them along</button>}
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
          {/* recruit */}
          <div style={{ ...panel, flex: "1 1 440px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>Recruit</div>
            <div style={{ fontSize: 12, color: C.dim }}>Each dwelling gets new creatures every week (on day 1).</div>
            {fac.map((type, i) => {
              const b = BUILDINGS.find(x => x.tier === i + 1), D = CREATURES[type], has = t.built[b.id], left = t.pool[type] || 0;
              const max = Math.min(left, Math.floor(w.res.gold / D.cost));
              return (
                <div key={type} data-recruit={type} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 6px", borderRadius: 12, background: has ? "rgba(255,255,255,0.04)" : "transparent", opacity: has ? 1 : 0.45 }}>
                  <Pic type={type} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800 }}>{D.name} {has && <span style={{ color: C.accent }}>{left} ready</span>}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>
                      {has ? `${buildingName(w, b)} · +${GROWTH[i]} a week` : `build the ${buildingName(w, b)} first`} · power {D.power} · health {Math.round(D.hp * HP_MUL)}{D.range ? " · shoots" : ""}{D.fly ? " · flies" : ""}
                    </div>
                  </div>
                  {has && <>
                    <Res r="gold" n={D.cost} />
                    <button onClick={() => buy(type, 1)} disabled={max < 1} style={btn(max >= 1, { padding: "6px 10px" })}>+1</button>
                    <button onClick={() => buy(type, 5)} disabled={max < 1} style={btn(max >= 1, { padding: "6px 10px" })}>+5</button>
                    <button data-buy-all={type} onClick={() => buy(type, max)} disabled={max < 1} style={btn(max >= 1, { padding: "6px 10px" })}>All{max > 0 ? ` (${max})` : ""}</button>
                  </>}
                </div>
              );
            })}
          </div>
          {/* build */}
          <div style={{ ...panel, flex: "1 1 360px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>Build <span style={{ fontSize: 12, color: builtToday ? "#ffa04a" : C.dim, fontWeight: 700 }}>{builtToday ? "· you already built here today" : "· one building a day"}</span></div>
            {BUILDINGS.filter(b => b.id !== "d1").map(b => {
              const why = cantBuild(w, t, b), done = why === "built";
              return (
                <div key={b.id} data-build={b.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", borderRadius: 12, background: done ? "rgba(126,224,129,0.08)" : "rgba(255,255,255,0.04)" }}>
                  {b.tier ? <Pic type={fac[b.tier - 1]} size={34} /> : <BuildingIcon id={b.id} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800 }}>{buildingName(w, b)} {done && <span style={{ color: "#7ee081", fontSize: 12 }}>built</span>}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>{b.tier ? `Recruit ${CREATURES[fac[b.tier - 1]].name}s (+${GROWTH[b.tier - 1]} a week).` : b.desc}</div>
                    {!done && <div style={{ fontSize: 12, marginTop: 2 }}><Cost cost={b.cost} have={w.res} />{why && why !== "not enough" && <span style={{ color: "#ffa04a", marginLeft: 8 }}>{why}</span>}</div>}
                  </div>
                  {!done && <button onClick={() => doBuild(b.id)} disabled={!!why} style={btn(!why, { padding: "6px 12px" })}>Build</button>}
                </div>
              );
            })}
          </div>
        </div>
        {/* market */}
        <div style={{ ...panel, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ fontWeight: 900 }}>Market</div>
          <span style={{ fontSize: 12, color: C.dim }}>Sell 1 for {MARKET.sell} gold, buy 1 for {MARKET.buy} gold.</span>
          {["wood", "stone"].map(r => (
            <span key={r} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Res r={r} n={w.res[r]} />
              <button onClick={() => act(wr => trade(wr, r, -1))} disabled={w.res[r] < 1} style={ghostBtn({ padding: "6px 10px" })}>Sell 1</button>
              <button onClick={() => act(wr => trade(wr, r, 1))} disabled={w.res.gold < MARKET.buy} style={ghostBtn({ padding: "6px 10px" })}>Buy 1</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// little drawn icons for the non-creature buildings
function BuildingIcon({ id }) {
  const s = { width: 34, height: 34, flexShrink: 0, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.06)" };
  if (id === "hospital") return <div style={s}><div style={{ position: "relative", width: 20, height: 20 }}><div style={{ position: "absolute", left: 7, top: 0, width: 6, height: 20, background: "#ff5d6b", borderRadius: 2 }} /><div style={{ position: "absolute", top: 7, left: 0, width: 20, height: 6, background: "#ff5d6b", borderRadius: 2 }} /></div></div>;
  if (id === "mage") return <div style={s}><div style={{ width: 0, height: 0, borderLeft: "10px solid transparent", borderRight: "10px solid transparent", borderBottom: "22px solid #8a7aff" }} /></div>;
  return <div style={s}><div style={{ width: 22, height: 14, background: "#ffcc4d", borderRadius: "3px 3px 0 0", boxShadow: "inset 0 -4px 0 #c8962a" }} /></div>;
}