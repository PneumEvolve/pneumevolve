// Chasing Utopia: the page. React draws the menus, game.js runs everything on the canvas.
import { useEffect, useRef, useState } from "react";
import { createGame, JOBS } from "./game.js";
import { ICONS, portrait } from "./art.js";
import "./ChasingUtopia.css";

function Bar({ value, max, className = "" }) {
  const width = max ? Math.min(100, (value / max) * 100) : 100;
  return (
    <span className={`cu-bar ${className}`}>
      <i style={{ width: `${width}%` }} />
    </span>
  );
}

function Header({ ui }) {
  return (
    <header className="cu-header">
      <h1>Chasing Utopia</h1>
      <span className="cu-stat">
        Day <b>{ui.day}</b>
      </span>
      {ui.items.map(([id, label, n]) => (
        <span className="cu-stat" key={id} title={label}>
          <img src={ICONS[id]} alt={label} />
          <b>{n}</b>
        </span>
      ))}
      {ui.comfort && (
        <span className="cu-stat">
          You <Bar value={ui.comfort.have} max={ui.comfort.need} />
          <b>
            {ui.comfort.have}/{ui.comfort.need}
          </b>
        </span>
      )}
      {ui.forest && (
        <span className="cu-stat">
          Forest <Bar value={ui.forest.have} max={ui.forest.next} className="cu-leaf" />
          <b>
            {ui.forest.have}
            {ui.forest.next ? `/${ui.forest.next}` : ""}
          </b>
        </span>
      )}
    </header>
  );
}

function Dialogue({ talk, onChoose }) {
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, [talk.title, talk.text]);

  return (
    <div className="cu-talk" role="dialog" aria-label={talk.title}>
      <h2>{talk.title}</h2>
      <p>{talk.text}</p>
      <div className="cu-choices">
        {talk.choices.map((label, i) => (
          <button key={label} ref={i === 0 ? first : null} onClick={() => onChoose(i)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function WolfMenu({ wolves, onJob, onClose }) {
  const box = useRef(null);
  useEffect(() => {
    box.current?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, []);

  // Arrow keys move around the grid of job buttons
  const onKeyDown = (e) => {
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    const { row, col } = e.target.dataset;
    if (!move || row === undefined) return;
    e.preventDefault();
    box.current?.querySelector(`[data-row="${+row + move[0]}"][data-col="${+col + move[1]}"]`)?.focus();
  };

  return (
    <div className="cu-menu" role="dialog" aria-label="Your wolves" ref={box} onKeyDown={onKeyDown}>
      <div className="cu-menu-top">
        <h2>Your wolves</h2>
        <button onClick={onClose}>
          Close <kbd>F</kbd>
        </button>
      </div>
      <ul>
        {wolves.map((w, row) => (
          <li key={w.id}>
            <img src={portrait(w.id)} alt="" />
            <div className="cu-who">
              <h3>{w.name}</h3>
              <p>
                Tracking <b>{w.track.toFixed(1)}</b> Hunting <b>{w.kill.toFixed(1)}</b>
              </p>
              <p>
                {w.need ? (
                  <>
                    Comfort{" "}
                    <b>
                      {w.have}/{w.need}
                    </b>{" "}
                    Stays near home
                  </>
                ) : (
                  "Roams far"
                )}
                {w.hungry && <span className="cu-hungry"> Hungry</span>}
              </p>
              {w.fire && <p>{w.fire}</p>}
            </div>
            <div className="cu-jobs" role="group" aria-label={`Job for ${w.name}`}>
              {JOBS.map(([job, label], col) => (
                <button
                  key={job}
                  data-row={row}
                  data-col={col}
                  aria-pressed={w.job === job}
                  onClick={() => onJob(w.id, job)}
                >
                  {label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ChasingUtopia() {
  const canvas = useRef(null);
  const game = useRef(null);
  const [ui, setUi] = useState(null);

  useEffect(() => {
    const g = createGame(canvas.current, setUi);
    game.current = g;
    if (import.meta.env.DEV) window.__chasingUtopia = g; // handy in the browser console
    return () => {
      g.destroy();
      game.current = null;
    };
  }, []);

  // Buttons give focus back so the keyboard keeps working
  const press = (action) => (e) => {
    e.currentTarget.blur();
    game.current?.[action]();
  };

  return (
    <div className="cu-root">
      {ui && <Header ui={ui} />}
      <div className="cu-stage">
        <canvas ref={canvas} aria-label="Top-down view of the forest" />

        {ui?.goal?.[0] && !ui.menu && (
          <div className="cu-goal">
            <b>{ui.goal[0]}</b>
            {ui.goal[1]}
          </div>
        )}

        {ui && !ui.talk && !ui.menu && (
          <>
            <div className="cu-toasts" aria-live="polite">
              {ui.toasts.map((t) => (
                <span key={t.id}>{t.text}</span>
              ))}
            </div>
            <div className="cu-actions">
              {ui.canHowl && (
                <button className="cu-howl" onClick={press("howl")}>
                  Howl <kbd>H</kbd>
                </button>
              )}
              {ui.canMenu && (
                <button className="cu-wolves" onClick={press("openMenu")}>
                  Wolves <kbd>F</kbd>
                </button>
              )}
              {ui.action && (
                <button onClick={press("act")}>
                  {ui.action} <kbd>E</kbd>
                </button>
              )}
            </div>
          </>
        )}

        <div className="cu-fade" style={{ opacity: ui?.fading ? 1 : 0 }} />
        {ui?.menu && (
          <WolfMenu
            wolves={ui.menu}
            onJob={(id, job) => game.current?.setJob(id, job)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.talk && <Dialogue talk={ui.talk} onChoose={(i) => game.current?.choose(i)} />}
      </div>
    </div>
  );
}