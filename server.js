const { DatabaseSync } = require("node:sqlite"),
  { randomBytes, randomInt } = require("node:crypto");
const missions = require("./missions"),
  db = new DatabaseSync(process.env.DB || "battle.db");
const admin = process.env.ADMIN_KEY || randomBytes(12).toString("hex");
if (!process.env.ADMIN_KEY) console.log("Teacher key", admin);
db.exec("CREATE TABLE IF NOT EXISTS players(code TEXT PRIMARY KEY,data TEXT)");
const save = (p) =>
  db
    .prepare("INSERT OR REPLACE INTO players VALUES (?,?)")
    .run(p.code, JSON.stringify(p));
const pass = [60, 70, 75],
  seconds = [600, 900, 1200];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function task(p) {
  const [title, ...pairs] = missions[p.track][p.level][1 + p.step].split("|");
  return {
    title,
    rows: pairs.map((x) => x.split("=")[0]),
    answers: pairs.map((x) => x.split("=")[1]),
  };
}
function finish(p, now) {
  p.time += Math.min(seconds[p.level], now - p.start);
  p.start = null;
  p.status =
    p.scores[p.level] < pass[p.level]
      ? "out"
      : p.level === 2
        ? "winner"
        : "ready";
  if (p.status === "ready") p.level++;
  save(p);
}
function expire(p, now) {
  if (p.start && now >= p.start + seconds[p.level]) finish(p, now);
  return p;
}
const hash = require("node:util").promisify(require("node:crypto").scrypt);
db.exec(
  "CREATE TABLE IF NOT EXISTS accounts(roll TEXT PRIMARY KEY,name TEXT,salt TEXT,digest TEXT,token TEXT UNIQUE,expiry INTEGER)",
);
async function api(
  { action, key, name, roll, password, track, answers, id },
  token = "",
  now = Math.floor(Date.now() / 1000),
) {
  if (action === "roster") {
    if (key !== admin) throw Error("Check teacher key");
    const list = db
      .prepare("SELECT data FROM players")
      .all()
      .map((r) => expire(JSON.parse(r.data), now));
    const waiting = db
      .prepare(
        "SELECT name,roll FROM accounts WHERE roll NOT IN (SELECT code FROM players)",
      )
      .all();
    return [
      ...list.map(({ code, ...r }) => ({ ...r, roll: r.roll || "Archived" })),
      ...waiting.map((r) => ({ ...r, status: "Choosing" })),
    ];
  }
  if (action === "register" || action === "login") {
    roll = String(roll || "")
      .trim()
      .toUpperCase();
    if (
      !/^[A-Z0-9_-]{2,30}$/.test(roll) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      throw Error(
        "Use a valid roll number and a password of 8–128 characters.",
      );
    const user = db.prepare("SELECT * FROM accounts WHERE roll=?").get(roll);
    const salt = user?.salt || randomBytes(16).toString("hex");
    const digest = (await hash(password, salt, 64)).toString("hex");
    if (action === "register") {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.length > 50
      )
        throw Error("Enter your full name.");
      if (
        !db
          .prepare(
            "INSERT OR IGNORE INTO accounts(roll,name,salt,digest) VALUES(?,?,?,?)",
          )
          .run(roll, name.trim(), salt, digest).changes
      )
        throw Error("Roll number already registered. Sign in instead.");
    } else if (!user || user.digest !== digest)
      throw Error("Incorrect roll number or password.");
    token = randomBytes(32).toString("hex");
    db.prepare("UPDATE accounts SET token=?,expiry=? WHERE roll=?").run(
      token,
      now + 28800,
      roll,
    );
    return { token };
  }
  if (action === "logout") {
    db.prepare("UPDATE accounts SET token=NULL WHERE token=?").run(token);
    return { token: "" };
  }
  if (action === "board") {
    return db
      .prepare("SELECT data FROM players")
      .all()
      .map((r) => expire(JSON.parse(r.data), now))
      .filter((p) => p.track === track && p.status === "winner")
      .map(({ name, scores, time }) => ({
        name,
        total: scores.reduce((a, b) => a + b),
        time,
      }))
      .sort((a, b) => b.total - a.total || a.time - b.time);
  }
  const account = db
    .prepare("SELECT roll,name FROM accounts WHERE token=? AND expiry>?")
    .get(token, now);
  if (!account) return { status: "guest" };
  const code = account.roll;
  const row = db.prepare("SELECT data FROM players WHERE code=?").get(code);
  const p = row
    ? expire(JSON.parse(row.data), now)
    : { ...account, code, status: "choose" };
  if (
    action === "choose" &&
    ["choose", "ready"].includes(p.status) &&
    !p.level &&
    [0, 1].includes(track)
  ) {
    Object.assign(p, {
      track,
      status: "ready",
      level: 0,
      scores: [0, 0, 0],
      time: 0,
    });
    save(p);
  }
  if (p.status === "choose") return { ...account, status: "choose" };
  if (action === "start" && p.status === "ready" && id === p.level) {
    Object.assign(p, { status: "playing", step: 0, start: now });
    save(p);
  }
  if (
    action === "submit" &&
    p.status === "playing" &&
    id === p.level + "-" + p.step
  ) {
    const correct = task(p).answers;
    if (
      !Array.isArray(answers) ||
      answers.length !== 4 ||
      new Set(answers).size !== 4 ||
      !answers.every((a) => correct.includes(a))
    )
      throw Error("Complete all four matches");
    p.scores[p.level] += 5 * correct.filter((a, i) => answers[i] === a).length;
    if (++p.step === 5) finish(p, now);
    else save(p);
  }
  const result = {
    ...p,
    titles: missions[p.track].map((m) => m[0]),
    pass,
    seconds,
  };
  if (p.status === "playing") {
    const { title, rows, answers } = task(p);
    Object.assign(result, {
      title,
      rows,
      choices: shuffle(answers),
      left: p.start + seconds[p.level] - now,
    });
  }
  delete result.code;
  return result;
}
module.exports = api;
if (require.main === module) {
  const fs = require("node:fs"),
    dir = __dirname + "/dist";
  const pages = new Map([
    ["/", dir + "/index.html"],
    ...fs
      .readdirSync(dir + "/assets")
      .map((f) => ["/assets/" + f, dir + "/assets/" + f]),
  ]);
  const limits = new Map();
  require("node:http")
    .createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      if (pages.has(req.url) && req.method === "GET") {
        res.setHeader(
          "Content-Type",
          req.url === "/"
            ? "text/html; charset=utf-8"
            : req.url.endsWith(".css")
              ? "text/css"
              : "text/javascript",
        );
        return fs.createReadStream(pages.get(req.url)).pipe(res);
      }
      res.setHeader("Content-Type", "application/json");
      try {
        if (
          req.url !== "/api" ||
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json"
        )
          throw Error("Invalid request");
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 4096) throw Error("Request too large");
        }
        const data = JSON.parse(body);
        if (["register", "login", "roster"].includes(data.action)) {
          const ip = req.socket.remoteAddress;
          const hits = (limits.get(ip) || []).filter(
            (t) => Date.now() - t < 60000,
          );
          if (hits.length >= 30)
            throw Error("Too many requests. Wait a minute.");
          limits.set(ip, [...hits, Date.now()]);
        }
        const token =
          req.headers.cookie?.match(
            /(?:^|; *)battle=([a-f0-9]{64})(?:;|$)/,
          )?.[1] || "";
        const result = await api(data, token);
        if (Object.hasOwn(result, "token")) {
          res.setHeader(
            "Set-Cookie",
            "battle=" +
              result.token +
              "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
              (result.token ? 28800 : 0) +
              (process.env.SECURE_COOKIE ? " ; Secure" : ""),
          );
          return res.end("{}");
        }
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: e.message }));
      }
    })
    .listen(process.env.PORT || 3000, () =>
      console.log("Open http://localhost:" + (process.env.PORT || 3000)),
    );
}
