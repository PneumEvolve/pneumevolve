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

const SKY = { light: "Light", dusk: "Getting dark", dark: "Dark", dawn: "Getting light", full: "Full moon" };

// The boy's comfort, with a half for each side
function Halves({ wolf, human }) {
  return (
    <>
      <Bar value={wolf} max={10} className="cu-half" />
      <Bar value={human} max={10} className="cu-half cu-human" />
      <b>{wolf + human}/20</b>
    </>
  );
}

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
      {ui.energy && (
        <span className="cu-stat">
          Energy <Bar value={ui.energy.have} max={ui.energy.max} className="cu-energy" />
          <b>{ui.energy.have}</b>
        </span>
      )}
      {ui.comfort && (
        <span className="cu-stat" title="Your comfort last night: the wolf half and the human half">
          Comfort <Halves {...ui.comfort} />
        </span>
      )}
      {ui.forest && (
        <span className="cu-stat" title="The forest's comfort last night">
          Forest <Bar value={ui.forest.have} max={ui.forest.next || ui.forest.have} className="cu-leaf" />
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

// The panels at the sides of the screen. Their titles show and hide them.
function Side({ id, title, hotkey, open, onToggle, children }) {
  return (
    <section className={`cu-side cu-${id}`}>
      <button aria-expanded={open} onClick={onToggle}>
        {title} <span aria-hidden="true">{open ? "−" : "+"}</span> <kbd>{hotkey}</kbd>
      </button>
      {open && children}
    </section>
  );
}

// What counts toward tomorrow morning's comfort, and what's done already
function Today({ today }) {
  const list = (title, rows) => (
    <div className="cu-list">
      <h3>{title}</h3>
      <ul>
        {rows.map((x) => (
          <li key={x.label} className={x.done ? "cu-done" : undefined}>
            <span className="cu-box" aria-hidden="true">
              {x.done ? "✓" : ""}
            </span>
            <span>
              {x.label}
              {x.more && <small>{x.more}</small>}
            </span>
            <b>+{x.worth}</b>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <>
      {list(
        "You, wolf half",
        today.mine.filter((x) => !x.human),
      )}
      {list(
        "You, human half",
        today.mine.filter((x) => x.human),
      )}
      {today.pack.length > 0 && list("The pack", today.pack)}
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

// The top of every full-screen menu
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

// Where comfort came from: [label, got, worth, human half?]
function Parts({ parts }) {
  return (
    <ul className="cu-parts">
      {parts.map(([label, got, worth]) => (
        <li key={label} className={got ? undefined : "cu-none"}>
          <span>{label}</span>
          <b>{got ? `+${got}` : `0 of ${worth}`}</b>
        </li>
      ))}
    </ul>
  );
}

// One wolf or person. Tap the name for the details.
function Card({ who, open, onOpen, onJob }) {
  return (
    <li className="cu-card">
      <button className="cu-name" aria-expanded={open} onClick={onOpen}>
        <img src={portrait(who.id)} alt="" />
        <span>
          <strong>{who.name}</strong>
          <small>{who.doing}</small>
          {who.hungry && <small className="cu-warn">Hungry</small>}
        </span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {who.jobs.length > 0 && (
        <div className="cu-jobs" role="group" aria-label={`Job for ${who.name}`}>
          {who.jobs.map(([job, label]) => (
            <button key={job} aria-pressed={who.job === job} onClick={() => onJob(who.id, job)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {open && (
        <div className="cu-more">
          <dl>
            {[...who.skills, ...who.facts].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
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
              <h3>Comfort last night: {who.comfort.have}</h3>
              <Parts parts={who.comfort.parts} />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

// You, the wolves and the people. Opens anywhere.
function Panel({ menu, onTab, onJob, onClose }) {
  const box = useRef(null);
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
  const cards = (list) => (
    <ul className="cu-cards">
      {list.map((who) => (
        <Card
          key={who.id}
          who={who}
          open={open === who.id}
          onOpen={() => setOpen(open === who.id ? null : who.id)}
          onJob={onJob}
        />
      ))}
    </ul>
  );
  return (
    <div className="cu-menu" role="dialog" aria-label="Your panel" ref={box} onKeyDown={onKeyDown}>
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
          {you.comfort && (
            <section>
              <h3>Comfort last night</h3>
              <p className="cu-row">
                <Halves wolf={you.comfort.wolf} human={you.comfort.human} />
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
          <section>
            <h3>{menu.shared ? "You and the stockpile" : "You're carrying"}</h3>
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
          {menu.forest && (
            <p className="cu-note">
              The forest was at <b>{menu.forest.have}</b> last night. That's every wolf added up, plus your
              wolf half ({menu.forest.mine}).
              {menu.forest.next && ` At ${menu.forest.next}, somebody new comes.`}
            </p>
          )}
          {cards(menu.wolves)}
        </>
      )}

      {tab === "people" && (
        <>
          {menu.stock && (
            <p className="cu-note">
              The stockpile has <b>{menu.stock.cooked}</b> cooked and <b>{menu.stock.raw}</b> raw meat
              {menu.stock.more.map((t) => `, ${t}`).join("")}. The village eats {menu.stock.eats} cooked a
              day.
            </p>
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
            <h3>Your comfort</h3>
            <p className="cu-row">
              <Halves wolf={menu.mine.wolf} human={menu.mine.human} />
            </p>
            <Parts parts={menu.mine.parts} />
          </section>
        )}
        {menu.forest && (
          <section>
            <h3>
              The forest: {menu.forest.total}
              {menu.forest.next && ` of ${menu.forest.next}`}
            </h3>
            <ul className="cu-parts">
              {menu.forest.who.map((w) => (
                <li key={w.name}>
                  <span>
                    {w.name}
                    <small>{w.why}</small>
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
            <h3>The village stockpile</h3>
            <Things rows={menu.village.things} />
            <p>{menu.village.text}</p>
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
                <li key={i}>{t}</li>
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
function CraftMenu({ menu, onMake, onTakeApart, onClose }) {
  const box = useRef(null);
  useEffect(() => {
    const find = (q) => box.current?.querySelector(q);
    (find(".cu-recipe button:not(:disabled)") || find("button"))?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="cu-menu cu-craft" role="dialog" aria-label={menu.title} ref={box}>
      <MenuTop title={menu.title} hotkey="C" onClose={onClose} />
      <p className="cu-carry">
        You have
        {menu.have.map((m) => (
          <span key={m.id}>
            <img src={ICONS[m.id]} alt="" /> {m.name} <b>{m.n}</b>
          </span>
        ))}
      </p>
      {menu.site && (
        <div className="cu-recipe">
          <div>
            <h3>{menu.site}, half built</h3>
            <p>Taking it apart gives everything back.</p>
          </div>
          <button onClick={onTakeApart}>Take it apart</button>
        </div>
      )}
      {menu.recipes.map((r) => (
        <div className="cu-recipe" key={r.id}>
          <div>
            <h3>{r.name}</h3>
            <p>{r.about}</p>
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
          </div>
          <button disabled={!!r.cannot} onClick={() => onMake(r.id)}>
            Choose a spot
          </button>
        </div>
      ))}
      {menu.recipes.length === 0 && <p className="cu-note">You don't know how to make anything yet.</p>}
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
  const press = (action, value) => (e) => {
    e.currentTarget.blur();
    game.current?.[action](value);
  };

  return (
    <div className="cu-root">
      {ui && <Header ui={ui} />}
      <div className="cu-stage">
        <canvas ref={canvas} aria-label="Top-down view of the forest" />

        {ui && !ui.menu && ui.goals.length > 0 && (
          <Side
            id="quests"
            title="Quests"
            hotkey="J"
            open={ui.view.quests}
            onToggle={press("toggle", "quests")}
          >
            {ui.goals.map(([title, text]) => (
              <div className="cu-goal" key={title}>
                <b>{title}</b>
                {text}
              </div>
            ))}
          </Side>
        )}
        {ui?.today && !ui.menu && (
          <Side id="today" title="Today" hotkey="T" open={ui.view.today} onToggle={press("toggle", "today")}>
            <Today today={ui.today} />
          </Side>
        )}

        {ui?.placing && (
          <div className="cu-place">
            <p aria-live="polite">
              {ui.placing.problem ||
                `Tap where you want the ${ui.placing.name.toLowerCase()}, or move it with the arrow keys.`}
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
        {ui && !ui.talk && !ui.menu && !ui.placing && (
          <>
            {ui.canLog && (
              <button className="cu-toasts" onClick={press("log")}>
                <span className="cu-hide">Open the log. Latest:</span>
                {ui.toasts.map((t) => (
                  <span key={t.id}>{t.text}</span>
                ))}
                <span className="cu-open">
                  Log <kbd>L</kbd>
                </span>
              </button>
            )}
            <div className="cu-actions">
              <div>
                {ui.canEat && (
                  <button className={ui.hungry ? "cu-eat cu-now" : "cu-eat"} onClick={press("eat")}>
                    Eat <kbd>Q</kbd>
                  </button>
                )}
                {ui.canCraft && (
                  <button onClick={press("craft")}>
                    Craft <kbd>C</kbd>
                  </button>
                )}
                {ui.look && (
                  <button onClick={press("look")}>
                    {ui.look} <kbd>E</kbd>
                  </button>
                )}
                {ui.canMenu && (
                  <button className="cu-wolves" onClick={press("panel")}>
                    Panel <kbd>F</kbd>
                  </button>
                )}
                {ui.canHowl && (
                  <button className="cu-howl" onClick={press("howl")}>
                    Howl <kbd>H</kbd>
                  </button>
                )}
              </div>
              {ui.action && (
                <button className="cu-main" onClick={press("act")}>
                  {ui.action} <kbd>Space</kbd>
                </button>
              )}
            </div>
          </>
        )}

        <div className="cu-fade" style={{ opacity: ui?.fading ? 1 : 0 }} />
        {ui?.menu?.kind === "craft" && (
          <CraftMenu
            menu={ui.menu}
            onMake={(id) => game.current?.make(id)}
            onTakeApart={() => game.current?.takeApart()}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "panel" && (
          <Panel
            menu={ui.menu}
            onTab={(id) => game.current?.setTab(id)}
            onJob={(id, job) => game.current?.setJob(id, job)}
            onClose={() => game.current?.closeMenu()}
          />
        )}
        {ui?.menu?.kind === "report" && <Report menu={ui.menu} onClose={() => game.current?.closeMenu()} />}
        {ui?.menu?.kind === "log" && <Log log={ui.menu.log} onClose={() => game.current?.closeMenu()} />}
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