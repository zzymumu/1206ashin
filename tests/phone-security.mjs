import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const html=read("index.html"), game=html.match(/phone-security\.js[^>]+data-game="(1128|1206)"/)[1];
const source=read("assets/phone-security.js");
function phone(game,store=new Map()){
  const localStorage={getItem:k=>store.get(k)??null,setItem:(k,s)=>store.set(k,s),removeItem:k=>store.delete(k)};
  const window={crypto:webcrypto,localStorage};
  runInNewContext(source,{
    window,document:{currentScript:{dataset:{game}}},crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob,
    isSecureContext:true,navigator:{},location:new URL("https://example.com/")
  });
  return window.PhoneSecurity;
}

test("PIN changes are private to each game and persist across reloads",async()=>{
  const store=new Map(), lock=phone(game,store);
  const other=game==="1128"?"1206":"1128";
  assert.equal(lock.length(),4);
  assert.equal(await lock.verify(other),false);
  assert.equal(await lock.verify(game),true);
  await assert.rejects(lock.change(other,"012345"));
  await assert.rejects(lock.change(game,"12345"));
  await assert.rejects(lock.change(game,"123a"));
  assert.equal(store.size,0);
  await lock.change(game,"012345");
  const reloaded=phone(game,store);
  assert.equal(reloaded.length(),6);
  assert.equal(await reloaded.verify("012345"),true);
  assert.equal(await reloaded.verify(game),false);
  assert.equal(await reloaded.verify("012344"),false);
  assert.equal(await phone(other,store).verify(other),true);
  assert.equal(await phone(other,store).verify("012345"),false);
  assert.equal([...store.values()].some(s=>s.includes('"012345"')),false);
  await reloaded.change("012345","0017");
  assert.equal(lock.length(),4);
  assert.equal(await lock.verify("0017"),true);
  assert.equal(await lock.verify("012345"),false);
});
test("no authenticator does not unlock the phone or prevent PIN entry",async()=>{
  const lock=phone(game);
  assert.equal(await lock.available(),false);
  assert.equal(lock.enabled(),false);
  assert.equal(await lock.authenticate(),false);
  await assert.rejects(lock.enable());
  lock.disable();
  assert.equal(await lock.verify(game),true);
});
test("the protected photo albums use the same async verifier and PIN length",()=>{
  assert.match(html,/verify:code=>phoneSecurity\.verify\(code\),pinLength:\(\)=>phoneSecurity\.length\(\)/);
  assert.match(read("assets/photos.js"), /await api\.verify\(/);
});


test("pausing device unlock keeps the local registration, resetting removes it", async()=>{
  const key="phone-security-"+game+"-v1-key";
  const store=new Map([[key,JSON.stringify({id:"local",spki:"key",host:"example.com"})]]);
  const lock=phone(game,store);
  assert(lock.configured() && lock.enabled());
  lock.pause(true);
  const reopened=phone(game,store);
  assert.equal(reopened.configured(),true);
  assert.equal(reopened.enabled(),false);
  assert.equal(await reopened.authenticate(),false);
  assert(await reopened.verify(game));
  reopened.pause(false);
  assert.equal(lock.enabled(),true);
  reopened.disable();
  assert.equal(lock.configured(),false);
  assert.equal(lock.enabled(),false);
  assert.throws(()=>lock.pause(false));
  assert(await lock.verify(game));
});
