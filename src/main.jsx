import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const tracks = ["Network Warriors", "Hardware Heroes"];
const levels = [
  ["Tech Explorer", "Connection Master", "Network Savior"],
  ["Hardware Hunter", "PC Builder", "Hardware Doctor"],
];
async function request(action, data = {}) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  });
  const x = await r.json();
  if (!r.ok) throw Error(x.error);
  return x;
}
function Circuit({ chip = false }) {
  return (
    <svg
      viewBox="0 0 320 180"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          opacity=".25"
          d={`M0 ${20 + i * 20}h45l30 -15h170l30 15h45`}
        />
      ))}
      {chip ? (
        <g transform="translate(160 90) rotate(-12)">
          <rect
            x="-60"
            y="-60"
            width="120"
            height="120"
            rx="12"
            fill="#193c37"
          />
          <rect x="-40" y="-40" height="80" width="80" rx="6" />
          {[0, 90, 180, 270].map((a) => (
            <path
              key={a}
              transform={"rotate(" + a + ")"}
              d="M-36 60v15m18 0V60m18 0v15m18 0V60m18 0v15"
            />
          ))}
          <path d="M-20 0h12l8 -20 8 40 8 -20h8" />
        </g>
      ) : (
        <>
          <path d="M160 40v52H65v35m95 -35h95v35m-95 -35v35" />
          {[
            [160, 40],
            [65, 130],
            [160, 130],
            [255, 130],
          ].map(([x, y]) => (
            <g key={x + "-" + y} transform={`translate(${x} ${y})`}>
              <rect
                x="-30"
                y="-21"
                width="60"
                height="42"
                fill="#173d36"
                rx="6"
              />
              <path d="M0 21v9m-16 0h32M-19 8h38" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
function Auth({ run }) {
  const [login, set] = useState(false);
  return (
    <div className="grid auth">
      <section>
        <small>Gandhinagar • Student arena</small>
        <h1>
          Tech Battle
          <br />
          <em>2026</em>
        </h1>
        <p>
          Choose your challenge. Clear three levels to earn your winner
          certificate.
        </p>
        <Circuit />
        <div className="row">
          <b>02 tracks</b>
          <b>45 minutes</b>
          <b>300 points</b>
        </div>
      </section>
      <article>
        <small>Student access</small>
        <h2>{login ? "Welcome back" : "Create your account"}</h2>
        <form
          key={String(login)}
          onSubmit={(e) => {
            e.preventDefault();
            run(
              login ? "login" : "register",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          {!login && (
            <label>
              Full name
              <input
                name="name"
                placeholder="Name for your certificate"
                autoComplete="name"
                required
                minLength="2"
                maxLength="50"
              />
            </label>
          )}
          <label>
            Roll number
            <input
              name="roll"
              placeholder="e.g. PK1024"
              autoComplete="username"
              minLength="2"
              maxLength="30"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength="8"
              maxLength="128"
              placeholder="At least 8 characters"
              autoComplete={login ? "current-password" : "new-password"}
            />
          </label>
          {!login && (
            <p>
              Choose a competition after registration. Winners’ names appear on
              the leaderboard.
            </p>
          )}
          <button className="primary">
            {login ? "Sign in" : "Register & continue"} →
          </button>
        </form>
        <button
          className="link"
          onClick={() => {
            set(!login);
            run("clear");
          }}
        >
          {login ? "New student? Register" : "Already registered? Sign in"}
        </button>
      </article>
    </div>
  );
}
function Choose({ p, run }) {
  return (
    <>
      <small>Welcome, {p.name}</small>
      <h2>Choose your competition</h2>
      <p>
        One attempt per roll number. Your selection locks when you start Level
        1.
      </p>
      <div className="grid">
        {tracks.map((t, i) => (
          <article key={t}>
            <div className={"art art" + i}>
              <Circuit chip={i === 1} />
            </div>
            <h2>{t}</h2>
            <p>
              {i
                ? "PC assembly, storage and hardware repair"
                : "Basic hardware, cabling and IP configuration"}
            </p>
            {levels[i].map((l, j) => (
              <div className="line" key={l}>
                <b>
                  0{j + 1}　{l}
                </b>
                {10 + j * 5} min
              </div>
            ))}
            <button
              className="primary"
              onClick={() => run("choose", { track: i })}
            >
              Select {t} →
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
function Game({ p, run }) {
  const [slots, put] = useState(Array(4).fill(null)),
    [tile, pick] = useState(null),
    [time, set] = useState(p.left);
  useEffect(() => {
    const end = Date.now() + p.left * 1000;
    const id = setInterval(() => {
      let n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(n);
      if (!n) {
        clearInterval(id);
        run("state");
      }
    }, 300);
    return () => clearInterval(id);
  }, [p]);
  function place(i, x) {
    if (x !== null && !p.choices.includes(x)) return;
    put(slots.map((v, j) => (i === j ? x : v === x ? null : v)));
    pick(null);
  }
  return (
    <>
      <section>
        <div className="row">
          <small>
            Level {p.level + 1} • Mission {p.step + 1}/5
          </small>
          <strong>
            {Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")}
          </strong>
        </div>
        <h2>{p.title}</h2>
        {p.scores[p.level]} / 100 points • Pass at {p.pass[p.level]}
      </section>
      <article>
        <p>
          Drag each tile to its match or select a tile and tap a target. Tap a
          filled target to clear it.
        </p>
        <div className="row">
          {p.choices.map((x) => (
            <button
              key={x}
              draggable
              disabled={slots.includes(x)}
              aria-pressed={tile === x}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", x)}
              onClick={() => pick(x === tile ? null : x)}
            >
              {x}
            </button>
          ))}
        </div>
        {p.rows.map((r, i) => (
          <div key={r} className="line">
            <b>{r}</b>
            <button
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                place(i, e.dataTransfer.getData("text/plain"));
              }}
              onClick={() => place(i, tile)}
            >
              {slots[i] || "+ Match"}
            </button>
          </div>
        ))}
        <button
          className="primary"
          disabled={slots.includes(null) || !time}
          onClick={() =>
            run("submit", { id: p.level + "-" + p.step, answers: slots })
          }
        >
          Submit matches →
        </button>
      </article>
    </>
  );
}
function Progress({ p, run, change }) {
  const total = p.scores.reduce((a, b) => a + b);
  if (p.status === "winner")
    return (
      <article className="cert">
        <small>Prakshal IT Academy • Gandhinagar</small>
        <h1>Winner Certificate</h1>Presented to<h2>{p.name}</h2>for clearing all
        three levels of {tracks[p.track]}
        <p>
          Tech Battle 2026 • {total}/300 • {p.time}s
        </p>
        <button onClick={() => window.print()}>Print / Save PDF</button>
      </article>
    );
  return (
    <>
      <section>
        <small>
          {p.name} • {p.roll}
        </small>
        <h2>{tracks[p.track]}</h2>
        {total}/300 points •{" "}
        {p.status === "out"
          ? "Attempt finished. Passing score missed."
          : "Once started, the timer continues even if you sign out."}
      </section>
      <article>
        {p.titles.map((l, i) => (
          <div key={l} className="line">
            <div>
              <b>
                0{i + 1}　{l}
              </b>
              <br />
              {p.seconds[i] / 60} min • Pass {p.pass[i]}/100
            </div>
            {i > p.level ? (
              "Locked"
            ) : i === p.level && p.status === "ready" ? (
              <button className="go" onClick={() => run("start", { id: i })}>
                Start level {i + 1}
              </button>
            ) : (
              p.scores[i] + "/100"
            )}
          </div>
        ))}
        {p.level === 0 && p.status === "ready" && (
          <button className="link" onClick={change}>
            Change competition
          </button>
        )}
      </article>
    </>
  );
}
function Results({ teacher }) {
  const [track, set] = useState(0),
    [rows, list] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    if (teacher) return;
    let live = true;
    list(null);
    const load = () =>
      request("board", { track })
        .then((x) => {
          if (live) {
            list(x);
            fail("");
          }
        })
        .catch((e) => live && fail(e.message));
    load();
    const i = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(i);
    };
  }, [track, teacher]);
  return (
    <article>
      <h2>{teacher ? "Teacher dashboard" : "Winner standings"}</h2>
      {teacher ? (
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              list(
                await request("roster", {
                  key: e.currentTarget.elements.secret.value,
                }),
              );
              fail("");
            } catch (e) {
              fail(e.message);
              list(null);
            }
          }}
        >
          <input
            name="secret"
            type="password"
            placeholder="Teacher key"
            required
          />
          <button>Load results</button>
        </form>
      ) : (
        <div className="row">
          {tracks.map((t, i) => (
            <button key={t} aria-pressed={track === i} onClick={() => set(i)}>
              {t}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {rows?.length === 0 && <p>No results yet.</p>}
      {rows?.map((x, i) => (
        <div className="line" key={i}>
          <b>
            {teacher ? x.roll : "#" + (i + 1)}　{x.name}
          </b>
          {teacher ? (
            <span>
              {tracks[x.track]} • {x.status} {x.scores?.join(" / ")}
            </span>
          ) : (
            <span>
              {x.total}/300 • {x.time}s
            </span>
          )}
        </div>
      ))}
    </article>
  );
}
function App() {
  const [p, update] = useState(null),
    [page, nav] = useState("arena"),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  async function run(action, data) {
    fail("");
    if (action === "clear") return;
    wait(true);
    try {
      let x = await request(action, data);
      if (["login", "register", "logout"].includes(action))
        x = await request("state");
      update(x);
      nav("arena");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run("state");
  }, []);
  const signed = p && p.status !== "guest";
  return (
    <>
      <header>
        <nav>
          <b>
            <i>P</i> PRAKSHAL <span> / Tech Battle</span>
          </b>
          <button onClick={() => run("state")}>Arena</button>
          {["Winners", "Teacher"].map((t) => (
            <button
              key={t}
              onClick={() => {
                nav(t);
                fail("");
              }}
            >
              {t}
            </button>
          ))}
          {signed && <button onClick={() => run("logout")}>Sign out</button>}
        </nav>
      </header>
      <main aria-busy={busy}>
        {error && <p role="alert">{error}</p>}
        {["Teacher", "Winners"].includes(page) ? (
          <Results key={page} teacher={page === "Teacher"} />
        ) : !p ? (
          "Loading arena…"
        ) : !signed ? (
          <Auth run={run} />
        ) : page === "choose" || p.status === "choose" ? (
          <Choose p={p} run={run} />
        ) : p.status === "playing" ? (
          <Game key={p.roll + "-" + p.level + "-" + p.step} p={p} run={run} />
        ) : (
          <Progress p={p} run={run} change={() => nav("choose")} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
