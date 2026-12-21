import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker/index.js";

const origin = "https://zzymumu.github.io";
const migration = readFileSync(new URL("../migrations/0001_player_social.sql", import.meta.url), "utf8");

test("stale chapter clients cannot enqueue jobs or fall through to a model", async t => {
  const outbound = t.mock.method(globalThis, "fetch", async () => assert.fail("unexpected model call"));
  const env = { get DB() { assert.fail("unexpected D1 access"); } };
  for (const [path, data, accept] of [
    ["/novel-job", { op: "start" }],
    ["/novel-job", { op: "status" }],
    ["/chat", { novelSimulator: { task: "turn" } }],
    ["/chat", { novelSimulator: null, gameCatalog: true }],
    ["/chat", {}, "application/vnd.chapter+json"]
  ]) {
    const request = new Request("https://worker.invalid" + path, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json", Accept: accept || "application/json" },
      body: JSON.stringify(data)
    });
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 410);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
    assert.equal((await response.json()).state, "cancelled");
  }
  assert.equal(outbound.mock.callCount(), 0);
});

test("repeat deployments remove both legacy queues and leave LINE data and cron intact", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration);
  db.exec(`
    CREATE TABLE chapter_receivers(slot TEXT PRIMARY KEY, public_key BLOB, until_ms INTEGER);
    CREATE TABLE chapter_jobs(id TEXT PRIMARY KEY, owner TEXT, slot TEXT, state TEXT, packet BLOB, expires INTEGER);
    INSERT INTO chapter_receivers VALUES('slot', X'01', 1);
    INSERT INTO chapter_jobs VALUES('id', 'owner', 'slot', 'ready', X'02', 2);
    INSERT INTO players VALUES('p', 'friend', 'name', '', 1, 1);
    INSERT INTO line_push_devices VALUES('d', 'token', '{}', 1, 1, 1);
    INSERT INTO line_reply_jobs VALUES('d', 'reply', 1, 9999999999999, 'ready', 'keep');
  `);
  db.exec(migration.repeat(2));
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name IN ('chapter_receivers','chapter_jobs')").get().n, 0);
  const queries = [];
  const DB = { prepare(sql) {
    queries.push(sql);
    const statement = db.prepare(sql);
    return { bind: (...args) => ({
      run: async () => ({ meta: statement.run(...args) }),
      all: async () => ({ results: statement.all(...args) })
    }) };
  }};
  await worker.scheduled({ scheduledTime: Date.now() }, { DB }, {});
  assert.doesNotMatch(queries.join(" "), /chapter_/);
  for (const feature of ["line_daily_push", "line_event_clocks", "line_push_queue", "line_reply_jobs"]) {
    assert.ok(queries.some(sql => sql.includes(feature)), feature);
  }
  assert.equal(db.prepare("SELECT display_name FROM players WHERE id='p'").get().display_name, "name");
  assert.equal(db.prepare("SELECT box FROM line_reply_jobs WHERE device_id='d'").get().box, "keep");
});
