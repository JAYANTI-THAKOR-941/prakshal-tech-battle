process.env.DB = ":memory:";
process.env.ADMIN_KEY = "test";
const api = require("./server"),
  assert = require("node:assert/strict"),
  test = require("node:test");
const account = {
  name: "Test Student",
  password: "test-only",
  action: "register",
};
for (const track of [0, 1])
  test("Complete track " + track, async () => {
    const { token } = await api({ ...account, roll: "PK" + track });
    const run = (action, data) => api({ action, ...data }, token);
    assert.equal((await run("state")).status, "choose");
    await run("choose", { track: 1 - track });
    await run("choose", { track });
    for (let id = 0; id < 3; id++) {
      await run("start", { id });
      assert.equal((await run("choose", { track: 1 - track })).track, track);
      for (let i = 0; i < 5; i++) {
        const answers = require("./missions")
          [track][id][i + 1].split("|")
          .slice(1)
          .map((x) => x.split("=")[1]);
        const data = { id: id + "-" + i, answers };
        await run("submit", data);
        assert.equal((await run("submit", data)).scores[id], (i + 1) * 20);
      }
    }
    assert.equal((await run("state")).status, "winner");
    assert.equal((await run("board", { track }))[0].total, 300);
  });
test("Account, locks and timer", async () => {
  const user = { ...account, roll: "pk42" };
  const { token } = await api(user);
  await assert.rejects(api({ ...user, roll: "PK42" }));
  await assert.rejects(
    api({ ...user, action: "login", password: "incorrect" }),
  );
  await assert.rejects(api({ action: "roster" }));
  await api({ action: "choose", track: 0 }, token);
  assert.equal((await api({ action: "start", id: 2 }, token)).status, "ready");
  await api({ action: "start", id: 0 }, token, 100);
  await api({ action: "logout" }, token);
  assert.equal((await api({}, token)).status, "guest");
  const login = await api({ ...user, action: "login" });
  assert.equal((await api({}, login.token, 200)).left, 500);
  assert.equal(
    (await api({ action: "start", id: 0 }, login.token, 700)).status,
    "out",
  );
});
