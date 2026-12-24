// Chasing Utopia: the page. React draws the menus, game.js runs everything on the canvas.
import { useEffect, useRef, useState } from "react";
import { createGame } from "./game.js";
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

const SKY = { light: "Light", dusk: "Getting dark", dark: "Dark", dawn: "Getting light" };

function Header({ ui }) {
  return (
    <header className="cu-header">
      <h1>Chasing Utopia</h1>
      <span className="cu-stat">
        Day <b>{ui.day}</b>
      </span>
      <span className="cu-stat">
        <img src={ICONS[ui.sky]} alt="" />
        {SKY[ui.sky]}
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
      {ui.lang !== null && (
        <span className="cu-stat">
          Language <Bar value={ui.lang} max={100} className="cu-words" />
          <b>{ui.lang}</b>
        </span>
      )}
    </header>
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
      {askable && <small>Pick a phrase to ask about.</small>}
      {talk.asked && talk.line.some((p) => !p.known) && (
        <small>You can ask him about another one tomorrow.</small>
      )}
    </div>
  );
}

function Dialogue({ talk, onChoose, onAsk }) {
  const box = useRef(null);
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, [talk.title, talk.text]);

  // Arrow keys move between the phrases and the choices
  const onKeyDown = (e) => {
    const move = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const all = [...box.current.querySelectorAll("button")];
    all[(all.indexOf(document.activeElement) + move + all.length) % all.length]?.focus();
  };

  return (
    <div className="cu-talk" role="dialog" aria-label={talk.title} ref={box} onKeyDown={onKeyDown}>
      <h2>{talk.title}</h2>
      {talk.line.length > 0 && <Speech talk={talk} onAsk={onAsk} />}
      {talk.text && <p>{talk.text}</p>}
      {talk.learned && (
        <p className="cu-learned">
          <b>{talk.learned.la}</b> means <b>{talk.learned.en}</b>
        </p>
      )}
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

// The wolves at the pile and the villagers at the stockpile use the same menu
function JobMenu({ menu, onJob, onClose }) {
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
    <div className="cu-menu" role="dialog" aria-label={menu.title} ref={box} onKeyDown={onKeyDown}>
      <div className="cu-menu-top">
        <h2>{menu.title}</h2>
        <button onClick={onClose}>
          Close <kbd>F</kbd>
        </button>
      </div>
      {menu.note && <p className="cu-note">{menu.note}</p>}
      <ul>
        {menu.rows.map((b, row) => (
          <li key={b.id}>
            <img src={portrait(b.id)} alt="" />
            <div className="cu-who">
              <h3>{b.name}</h3>
              {b.jobs.length > 0 && (
                <p>
                  Tracking <b>{b.track.toFixed(1)}</b> Hunting <b>{b.kill.toFixed(1)}</b>
                </p>
              )}
              <p>
                {b.about}
                {b.hungry && <span className="cu-hungry"> Hungry</span>}
              </p>
              {b.trust !== null && (
                <p className="cu-trust">
                  Trusts fire <Bar value={b.trust} max={100} /> <b>{b.trust}</b>
                </p>
              )}
            </div>
            {b.jobs.length > 0 && (
              <div
                className="cu-jobs"
                role="group"
                aria-label={`Job for ${b.name}`}
                style={{ gridTemplateColumns: `repeat(${b.jobs.length}, minmax(0, 1fr))` }}
              >
                {b.jobs.map(([job, label], col) => (
                  <button
                    key={job}
                    data-row={row}
                    data-col={col}
                    aria-pressed={b.job === job}
                    onClick={() => onJob(b.id, job)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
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

        {ui && !ui.menu && ui.goals.length > 0 && (
          <div className="cu-goals">
            {ui.goals.map(([title, text]) => (
              <div className="cu-goal" key={title}>
                <b>{title}</b>
                {text}
              </div>
            ))}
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
                  {ui.canMenu === "town" ? "Village" : "Wolves"} <kbd>F</kbd>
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
          <JobMenu
            menu={ui.menu}
            onJob={(id, job) => game.current?.setJob(id, job)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.talk && (
          <Dialogue
            talk={ui.talk}
            onChoose={(i) => game.current?.choose(i)}
            onAsk={(id) => game.current?.askAbout(id)}
          />
        )}
      </div>
    </div>
  );
}