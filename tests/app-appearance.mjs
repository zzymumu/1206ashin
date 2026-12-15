// Run with node --test tests/app-appearance.mjs.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";

const read = name => readFileSync(new URL("../"+name, import.meta.url), "utf8");
const script = read("assets/app-appearance.js");

function phone(dark = false) {
  const device = new EventTarget();
  device.matches = dark;
  const window = new EventTarget();
  const document = new EventTarget();
  const root = document.documentElement = {dataset:{}};
  const child = {dataset:{}};
  const host = {
    dataset:{},
    querySelector(selector) {
      assert.equal(selector,'iframe[title="Instagram"]');
      return {contentDocument:{documentElement:child}};
    }
  };
  window.matchMedia = query => {
    assert.equal(query,"(prefers-color-scheme: dark)");
    return device;
  };
  runInNewContext(script, {window,document});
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
