import React, { useState } from "react";

// Who else farms here (everyone who picked a starter), apart from me.
export const otherFarmers = (world, myId) => Object.keys(world?.starters || {}).filter(id => id !== String(myId));

// "Give to Bash" with a "Yes, give" check, so a stray tap doesn't give anyone away.
// what: "creature" (needs c) or "egg" (needs hid for a Hatchery egg, or eid for a wild egg).
// style(primary, extra) is the screen's own button style.
export default function GiveTo({ what = "creature", c, hid, eid, world, W, myId, nameOf, style, label }) {
  const [to, setTo] = useState(null);
  const others = otherFarmers(world, myId);
  if (!others.length || !W) return null;
  const nm = (id) => nameOf?.(id) || "your partner";
  const thing = what === "creature" ? c?.name : "this egg";
  const give = (id) => {
    if (what === "creature") W.dispatch({ type: "give_creature", cid: c.id, to: id });
    else W.dispatch({ type: "give_egg", hid, eid, to: id });
    setTo(null);
  };
  if (to) {
    return (
      <div data-give-confirm style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
        <span>Give {thing} to <b>{nm(to)}</b>?{what === "creature" ? " It'll be theirs for good." : " The baby will be theirs."}</span>
        <button data-give-yes disabled={!W.canAct} onClick={() => give(to)} style={style(true)}>Yes, give</button>
        <button onClick={() => setTo(null)} style={style(false)}>Keep</button>
      </div>
    );
  }
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {others.map(id => (
        <button key={id} data-give={id} disabled={!W.canAct} onClick={() => setTo(id)} style={style(false, { display: "inline-flex", alignItems: "center", gap: 6 })}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="9" width="18" height="12" rx="2" fill="#ff8ab8" />
            <rect x="2" y="7" width="20" height="4" rx="1.5" fill="#ffb3d1" />
            <rect x="11" y="7" width="2" height="14" fill="#ffd65a" />
            <path d="M12 7c-2-4-6-4-6-1.5S10 7 12 7zm0 0c2-4 6-4 6-1.5S14 7 12 7z" fill="none" stroke="#ffd65a" strokeWidth="1.8" />
          </svg>
          {label ? label(nm(id)) : `Give to ${nm(id)}`}
        </button>
      ))}
    </div>
  );
}