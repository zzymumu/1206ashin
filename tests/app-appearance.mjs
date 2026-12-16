// Run with node --test tests/app-appearance.mjs.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";

const read = name => readFileSync(new URL("../"+name, import.meta.url), "utf8");
const script = read("assets/app-appearance.js");

function phone(dark = false, values = new Map(), id = "1128") {
  const device = new EventTarget();
  device.matches = dark;
  const window = new EventTarget();
  const document = new EventTarget();
  const root = document.documentElement = {dataset:{phone:id}};
  window.StoryPhone = {localStorage:{getItem:key=>values.get(key),setItem:(key,val)=>values.set(key,val)}};
  const child = {dataset:{}};
  const host = Object.assign(new EventTarget(),{
    dataset:{},
    querySelector(selector) {
      assert.equal(selector,'iframe[title="Instagram"]');
      return {contentDocument:{documentElement:child}};
    }
  });
  window.matchMedia = query => {
    assert.equal(query,"(prefers-color-scheme: dark)");
    return device;
  };
  runInNewContext(script, {window,document,Event});
  return {window,document,device,root,host,child,
    open:id => window.AppAppearance.enter(host,id),
    change:value => {
      device.matches=value;
      device.dispatchEvent(new Event("change"));
    }
  };
}

test("both appearances follow the device and refresh after backgrounding", () => {
  const p = phone(true);
  assert.equal(p.root.dataset.appearance,undefined);
  p.open("line");
  assert.equal(p.root.dataset.appearance,"dark");
  p.change(false);
  assert.equal(p.root.dataset.appearance,"light");
  p.device.matches = true;
  p.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(p.root.dataset.appearance,"dark");
  p.device.matches = false;
  p.window.dispatchEvent(new Event("pageshow"));
  assert.equal(p.root.dataset.appearance,"light");
});

test("the embedded feed can change without replacing the iframe", () => {
  const p = phone();
  p.open("instagram");
  assert.equal(p.child.dataset.appearance,"light");
  p.change(true);
  assert.equal(p.child.dataset.appearance,"dark");
  p.open("settings");
  p.change(false);
  assert.equal(p.child.dataset.appearance,"dark");
  assert.equal(p.host.dataset.app,"settings");
});

test("the launcher and every app in the games folder are excluded", () => {
  const p = phone(true);
  const games = JSON.parse(read("assets/home-screen.js").match(/\["遊戲",\s*(\[[^\]]+\])/)[1]);
  for (const id of [...games,null]) {
    p.open("photos");
    p.open(id);
    p.change(false);
    p.change(true);
    assert.equal(p.host.dataset.app,undefined,id);
    assert.equal(p.root.dataset.appearance,undefined,id);
  }
});

test("a fixed appearance survives app changes, system changes and reloads", () => {
  const values = new Map();
  const p = phone(true,values);
  const a = p.window.AppAppearance;
  assert.equal(a.preference,"system");
  p.open("settings");
  let updates = 0;
  p.host.addEventListener("appearancechange",()=>updates++);
  assert.equal(a.setPreference("dark"),true);
  assert.equal(updates,1);
  p.change(false);
  assert.equal(p.root.dataset.appearance,"dark");
  p.open("instagram");
  assert.equal(p.child.dataset.appearance,"dark");
  a.setPreference("light");
  assert.equal(p.child.dataset.appearance,"light");
  p.change(true);
  p.window.dispatchEvent(new Event("focus"));
  assert.equal(p.root.dataset.appearance,"light");
  p.open(null);
  assert.equal(p.root.dataset.appearance,undefined);
  const q=phone(true,values);
  q.open("line");
  assert.equal(q.root.dataset.appearance,"light");
  const other=phone(true,values,"1206");
  other.open("notes");
  assert.equal(other.window.AppAppearance.preference,"system");
  assert.equal(other.root.dataset.appearance,"dark");
  q.window.AppAppearance.setPreference("system");
  assert.equal(q.root.dataset.appearance,"dark");
  q.change(false);
  assert.equal(q.root.dataset.appearance,"light");
  assert.equal(phone(true,values).window.AppAppearance.preference,"system");
});

test("invalid preferences fall back to system and failed saves keep working in memory", () => {
  const p=phone(true,new Map([["phone-appearance-1128-v1","unknown"]]));
  p.open("phone");
  const a=p.window.AppAppearance;
  assert.equal(a.preference,"system");
  assert.equal(a.setPreference("not-a-mode"),false);
  assert.equal(p.root.dataset.appearance,"dark");
  p.window.StoryPhone.localStorage.setItem=()=>{throw Error("full")};
  assert.equal(a.setPreference("light"),false);
  p.window.dispatchEvent(new Event("pageshow"));
  p.open("flight");
  assert.equal(p.root.dataset.appearance,undefined);
  p.open("voice-memos");
  assert.equal(p.root.dataset.appearance,"light");
});
