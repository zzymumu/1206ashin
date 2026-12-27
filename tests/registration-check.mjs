// Local Worker + an in-memory copy of the production schema. No HTTP calls.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker/index.js";

const migration = readFileSync(new URL("../migrations/0001_player_social.sql", import.meta.url), "utf8");
const id = () => "p_" + randomBytes(16).toString("hex");
const tokenHash = token => createHash("sha256").update(token).digest("hex");

function fixture(t, { offset = -100, sessionDelay = 50 } = {}) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration);
  const firstId = id(), me = id(), now = Date.now() - 900000, firstAt = now + offset;
  const sql = (query,...args) => db.prepare(query).run(...args);
  function login(player, token, time) {
    sql("INSERT INTO player_sessions VALUES (?,?,?,?)", tokenHash(token), player, time, now + 86400000);
  }
  for (const [player,name,at] of [[me,"Changed nickname",now],[firstId,"Old nickname",firstAt]]) {
    sql("INSERT INTO players VALUES (?,?,?,?,?,?)", player, player, name, "", at, at);
  }
  login(firstId, "first-session", firstAt + 20);
  login(me, "current-session", now + sessionDelay);
  const DB = {
    prepare(query) {
      assert.match(query, /^\s*SELECT /i, "the entire endpoint must be read-only");
      return {bind: (...args) => ({first: async () => db.prepare(query).get(...args)})};
    }
  };
  async function check(expected, body = {firstId}, token = "current-session") {
    const request = new Request("https://worker.test/social/check-registration", {
      method:"POST", body:JSON.stringify(body),
      headers:{Authorization:"Bearer " + token, "Content-Type":"application/json",Origin:"https://zzymumu.github.io"}
    });
    const response = await worker.fetch(request, {DB});
    assert.equal(response.status, expected === null ? 401 : 200);
    // A successful POST without this header looks like a network error
    // to the game, even when the preflight and the database check succeed.
    assert.equal(response.headers.get("Access-Control-Allow-Origin"),request.headers.get("Origin"));
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    if (expected !== null) assert.deepEqual(await response.json(), {ok:true,duplicate:expected});
  }
  return {check, firstId, me, now, firstAt, sql, login};
}

test("the deployed game can preflight a signed check on its separate Worker origin", async () => {
  const site="https://zzymumu.github.io";
  const request=new Request("https://worker.test/social/check-registration", {
    method:"OPTIONS",headers:{Origin:site,"Access-Control-Request-Method":"POST",
      "Access-Control-Request-Headers":"authorization,content-type"}
  });
  const response=await worker.fetch(request,{});
  assert.ok(response.ok);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"),site);
  assert.match(response.headers.get("Access-Control-Allow-Methods"),/\bPOST\b/i);
  const allowed=response.headers.get("Access-Control-Allow-Headers").toLowerCase().split(/,\s*/);
  for(const name of ["authorization","content-type"])assert.ok(allowed.includes(name));
});

test("an authenticated registration can check only the one local first-player ID", async t => {
  const {check, me, firstId} = fixture(t);
  await check(null, {firstId}, "invalid");
  for (const value of [null, [], {}, me, "player:"+firstId, firstId+"x", "public-code", ""]) {
    await check(false, {firstId:value});
  }
  await check(false, {firstId,other:id()});
  await check(true);
  await check(false, {firstId:id()});
  await check(true);
});

test("missing players, unrelated registrations and subsequent logins yield the same response", async t => {
  const a = fixture(t);
  await a.check(false, {firstId:id()});
  await a.check(false);
  for (const offset of [-60001, -60000, 0, 60000, 60001]) {
    await fixture(t,{offset}).check(Math.abs(offset)<=60000);
  }
  await fixture(t,{sessionDelay:60001}).check(false);
  const b = fixture(t);
  b.login(b.me, "earlier", b.now);
  await b.check(false);
  const c = fixture(t);
  c.login(c.firstId, "recovered", c.now);
  await c.check(false);
});

test("a later authenticated login requires the original session and a pair within ten seconds", async t => {
  for (const offset of [-10001,-10000,0,10000,10001]) {
    const {me,now,login,check} = fixture(t,{offset,sessionDelay:300000});
    login(me,"original",now);
    await check(Math.abs(offset)<=10000);
  }
  const {me,now,login,check,sql} = fixture(t,{sessionDelay:300000});
  login(me,"original",now+60000);
  await check(true);
  sql("DELETE FROM player_sessions WHERE token_hash=?",tokenHash("original"));
  await check(false);
  login(me,"more-recent",now+60001);
  await check(false);
  login(me,"invalid",now-1);
  login(me,"plausible",now+50);
  await check(false);
  await fixture(t,{sessionDelay:-1}).check(false);
  await fixture(t,{sessionDelay:3600000}).check(false);
});

test("another login or activity on the interrupted account still rules out a match after recovery", async t => {
  const {me,firstId,now,login,check,sql} = fixture(t,{sessionDelay:300000});
  login(me,"original",now+50);
  await check(true);
  sql("INSERT INTO ig_profiles VALUES (?,'test','','','')",firstId);
  await check(false);
  sql("DELETE FROM ig_profiles WHERE uid=?",firstId);
  login(firstId,"another-login",now+100000);
  await check(false);
});

test("a signup avatar sync is allowed but a later profile edit is excluded", async t => {
  const {sql,check,firstAt,firstId} = fixture(t);
  const update = (avatar, offset) => sql("UPDATE players SET avatar=?,updated_at=? WHERE id=?",avatar,firstAt+offset,firstId);
  update("avatar",1200);
  await check(true);
  update("avatar",61000);
  await check(false);
  update("",1200);
  await check(false);
});

test("even historical contact, chat, Instagram and album activity disqualifies the old ID", async t => {
  const {sql,check,firstId,me,now} = fixture(t);
  for (const setup of [
    () => sql("INSERT INTO friend_requests VALUES ('request',?,?,'declined',?,?)",firstId,me,now,now),
    () => sql("INSERT INTO friend_requests VALUES ('request',?,?,'pending',?,?)",me,firstId,now,now),
    () => sql("INSERT INTO friendships VALUES (?,?,?)",...[me,firstId].sort(),now),
    () => {
      sql("INSERT INTO conversations(id,type,created_at,updated_at) VALUES ('room','group',?,?)",now,now);
      sql("INSERT INTO conversation_members(conversation_id,player_id,joined_at,left_at) VALUES ('room',?,?,?)",firstId,now,now);
    },
    () => sql("INSERT INTO ig_profiles VALUES (?,'test','','','')",firstId),
    () => sql("INSERT INTO photo_albums(id,owner,title,created,updated) VALUES ('album',?,'',?,?)",firstId,now,now)
  ]) {
    sql("SAVEPOINT fixture");
    setup();
    await check(false);
    sql("ROLLBACK TO fixture");
    sql("RELEASE fixture");
  }
  await check(true);
});
