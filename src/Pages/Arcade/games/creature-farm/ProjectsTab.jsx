// src/Pages/Arcade/games/creature-farm/ProjectsTab.jsx
//
// The Projects tab in the Ranch panel: the chain of Farm Projects, the current
// one with "Chip in" buttons for each thing it needs, and the ones you've
// finished. Rules: projects.js. RanchPanel passes Card / ItemIcon / EggIcon in `ui`.

import React, { useEffect, useRef } from "react";
import { C } from "../../ui";
import { ITEMS } from "./ranch";
import { PROJECTS, currentProject, projectDone, needName, haveFor, progressOf, givenTo } from "./projects";
import { drawProject } from "./drawFarm";

function btn(active = false, extra = {}) {
  return {
    padding: "8px 12px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800,
    background: active ? C.accent : "rgba(255,255,255,0.06)", color: active ? "#1a1300" : C.text,
    border: active ? "none" : "1px solid rgba(255,255,255,0.15)", ...extra,
  };
}

export function ProjectPic({ id, size = 64, faded = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    const tall = id === "tower" ? 130 : id === "lighthouse" ? 90 : 70;
    const s = (size * 0.92) / tall;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, (dpr * size) / 2, dpr * size * 0.94);
    ctx.globalAlpha = faded ? 0.35 : 1;
    drawProject(ctx, id, 0, 0, 0);
  }, [id, size, faded]);
  return <canvas ref={ref} style={{ width: size, height: size, display: "block", flex: "0 0 auto" }} />;
}

function NeedIcon({ k, ui, size = 18 }) {
  const { ItemIcon, EggIcon } = ui;
  if (ITEMS[k]) return <ItemIcon kind={k} size={size} />;
  if (k === "epicEggs") return <EggIcon rarity="epic" size={size + 4} />;
  const col = k === "coins" ? "#ffd65a" : k === "medals" ? "#c9a0ff" : "#ff8fc4";
  return <span style={{ width: size, height: size, borderRadius: "50%", background: col, display: "inline-block", boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.25)" }} />;
}

export default function ProjectsTab({ world, W, ui }) {
  const { Card } = ui;
  const cur = currentProject(world);
  const done = PROJECTS.filter(p => projectDone(world, p.id));
  return (
    <>
      <div style={{ fontSize: 12, color: C.dim }}>
        Big builds you work on together, one after another. Each needs things from all over the farm (workshops, the Wilds, the Gauntlet, the Fair and Races…), and finishing one changes the farm for good. Anyone can chip in, a bit at a time.
      </div>
      <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
        {PROJECTS.map((p, i) => {
          const isDone = projectDone(world, p.id), isCur = cur?.id === p.id;
          return (
            <React.Fragment key={p.id}>
              {i > 0 && <span style={{ width: 14, height: 2, background: isDone || isCur ? "#ffd65a" : "rgba(255,255,255,0.15)" }} />}
              <div title={p.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: 4, borderRadius: 10, background: isCur ? "rgba(255,214,90,0.12)" : "transparent", border: isCur ? "1px solid rgba(255,214,90,0.4)" : "1px solid transparent" }}>
                <ProjectPic id={p.id} size={46} faded={!isDone && !isCur} />
                <span style={{ fontSize: 10, fontWeight: 800, color: isDone ? C.good : isCur ? "#ffd65a" : C.faint }}>{isDone ? "done" : isCur ? "now" : `#${i + 1}`}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {cur ? (
        <Card title={`Now building: ${cur.name}`} accent="#ffd65a">
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
            <ProjectPic id={cur.id} size={96} />
            <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 13 }}>{cur.desc}</div>
              <div style={{ fontSize: 13, color: "#7fdc8a", fontWeight: 800 }}>When it's done: {cur.reward}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(cur.needs).map(([k, n]) => {
              const got = Math.min(n, progressOf(world, k)), full = got >= n, have = haveFor(world, k);
              const canGive = k !== "ribbons" && !full && have > 0;
              return (
                <div key={k} data-need={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <NeedIcon k={k} ui={ui} />
                  <span style={{ width: 150, fontWeight: 800 }}>{needName(k)}</span>
                  <span style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: `${(got / n) * 100}%`, background: full ? C.good : "#ffd65a" }} /></span>
                  <span style={{ width: 80, textAlign: "right", fontWeight: 800, color: full ? C.good : C.text }}>{got}/{n}</span>
                  {k === "ribbons"
                    ? <span style={{ width: 110, fontSize: 11, color: C.dim }}>{full ? "won enough!" : "win them at the Fair & Races"}</span>
                    : <button data-give={k} disabled={!W.canAct || !canGive} onClick={() => W.dispatch({ type: "project_give", need: k, r: Math.random() })}
                        style={btn(canGive, { width: 110, padding: "5px 8px", fontSize: 12, opacity: canGive || full ? 1 : 0.45 })}>
                        {full ? "done" : have > 0 ? `Chip in ${Math.min(have, n - givenTo(world, k))}` : "none yet"}
                      </button>}
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card title="Every project is done!" accent={C.good}>
          <div style={{ fontSize: 13 }}>The farm has everything. More projects are coming.</div>
        </Card>
      )}

      {done.length > 0 && (
        <Card title={`Finished · ${done.length}/${PROJECTS.length}`}>
          {done.map(p => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
              <ProjectPic id={p.id} size={40} />
              <span><b>{p.name}</b> <span style={{ color: C.dim }}>· {p.reward}</span></span>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}