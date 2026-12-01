// src/Pages/Arcade/games/creature-farm/QuestBook.jsx
//
// The questline on screen (rules in quests.js):
//   QuestPill   a small button on the farm: your next quest, or "Reward ready!"
//   QuestBook   the chapter you're on: every quest, a hint for each, Claim buttons
import React from "react";
import { C } from "../../ui";
import { questState, rewardText, CHAPTERS } from "./quests";

const Check = ({ on }) => (
  <svg width="22" height="22" viewBox="0 0 22 22" style={{ flex: "none" }}>
    <circle cx="11" cy="11" r="9.5" fill={on ? "#8ee69a" : "none"} stroke={on ? "#8ee69a" : "rgba(255,255,255,0.3)"} strokeWidth="2" />
    {on && <path d="M6.5 11.3l3 3 6-6.3" fill="none" stroke="#1d4a22" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>
);
const Scroll = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" style={{ flex: "none" }}>
    <rect x="3" y="2" width="10" height="12" rx="2" fill="#f4e3c0" stroke="#8a5a34" strokeWidth="1.2" />
    <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" stroke="#8a5a34" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export function QuestPill({ world, myId, onOpen }) {
  if (!world || myId == null) return null;
  const st = questState(world, myId);
  if (!st.chapter) return null;                                        // every quest done
  const ready = st.ready > 0;
  return (
    <button data-quest-pill onClick={onOpen} style={{
      display: "flex", alignItems: "center", gap: 7, maxWidth: "min(340px, 45vw)", padding: "7px 12px", borderRadius: 12, cursor: "pointer", fontFamily: "inherit",
      fontSize: 12, fontWeight: 900, textAlign: "left", border: ready ? "none" : "1px solid rgba(255,214,90,0.5)",
      background: ready ? "#ffd65a" : "rgba(15,12,30,0.85)", color: ready ? "#2a1d00" : C.text, boxShadow: ready ? "0 0 14px rgba(255,214,90,0.6)" : "0 4px 14px rgba(0,0,0,0.3)",
    }}>
      <Scroll />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {ready ? `Quest reward ready! (${st.ready})` : `Quest: ${st.next?.quest.title || "claim your rewards"}`}
      </span>
    </button>
  );
}

export default function QuestBook({ world, W, myId, onClose }) {
  const st = questState(world, myId);
  return (
    <div data-quest-book onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 46, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, background: "rgba(10,8,20,0.45)" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(560px, 100%)", maxHeight: "min(82svh, 720px)", overflowY: "auto", borderRadius: 18, padding: 16,
        background: "rgba(22,18,36,0.97)", border: "1px solid rgba(255,214,90,0.4)", boxShadow: "0 12px 40px rgba(0,0,0,0.5)", color: C.text, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Scroll size={26} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: "#ffd65a", letterSpacing: "0.08em" }}>{st.chapter ? `QUESTS · CHAPTER ${st.ch} OF ${CHAPTERS.length}` : "QUESTS"}</div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{st.chapter ? st.chapter.title : "Every quest done!"}</div>
          </div>
          <button data-quest-close onClick={onClose} style={{ padding: "4px 10px", borderRadius: 10, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 800, background: "rgba(255,255,255,0.07)", color: C.text, border: "1px solid rgba(255,255,255,0.15)" }}>close</button>
        </div>
        {/* progress through the whole questline */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <span style={{ display: "block", height: "100%", width: `${(st.claimedCount / st.total) * 100}%`, background: "#ffd65a" }} />
          </span>
          <span style={{ fontSize: 11, color: C.dim, fontWeight: 800 }}>{st.claimedCount}/{st.total}</span>
        </div>
        {!st.chapter && <div style={{ fontSize: 14, color: C.dim }}>You've done everything on the farm. Amazing! Keep collecting stickers and climbing the Champion rounds.</div>}
        {st.list.map(({ quest: q, done, claimed }) => (
          <div key={q.id} data-quest={q.id} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, borderRadius: 14,
            background: done && !claimed ? "rgba(255,214,90,0.12)" : "rgba(255,255,255,0.04)", border: done && !claimed ? "1px solid rgba(255,214,90,0.5)" : "1px solid transparent", opacity: claimed ? 0.6 : 1 }}>
            <Check on={done} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 900 }}>{q.title}</div>
              {!done && <div style={{ fontSize: 12, color: C.dim }}>{q.hint}</div>}
              <div style={{ fontSize: 12, fontWeight: 800, color: "#ffd65a" }}>{rewardText(q.reward)}</div>
            </div>
            {done && !claimed && (
              <button data-quest-claim={q.id} disabled={!W.canAct} onClick={() => W.dispatch({ type: "quest_claim", id: q.id, r: Math.random() })}
                style={{ padding: "10px 16px", borderRadius: 12, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 900, background: "#ffd65a", color: "#2a1d00" }}>Claim!</button>
            )}
            {claimed && <span style={{ fontSize: 12, fontWeight: 800, color: C.good }}>claimed</span>}
          </div>
        ))}
        {st.chapter && st.ch < CHAPTERS.length && <div style={{ fontSize: 12, color: C.dim }}>Claim every reward in this chapter to open chapter {st.ch + 1}: {CHAPTERS[st.ch].title}.</div>}
      </div>
    </div>
  );
}