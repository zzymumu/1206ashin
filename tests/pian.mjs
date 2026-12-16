import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("only 片 uses the extended crossbar in regular and bold UI and reading fonts", () => {
  const css = read("assets/pian.css");
  const faces = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)];
  const styles = [];
  for (const [, face] of faces) {
    const family = face.match(/font-family:\s*"Pian (Sans|Serif)"/)[1];
    const weight = face.match(/font-weight:\s*(\d+)/)[1];
    styles.push(family + weight);
    assert.deepEqual([...face.matchAll(/unicode-range:\s*([^;]+);/gi)].map(m => m[1]), ["U+7247"]);
    const data = Buffer.from(face.match(/data:font\/woff2;base64,([\w+/=]+)/)[1], "base64");
    assert.equal(data.toString("ascii", 0, 4), "wOF2");
    assert.equal(data.readUInt32BE(8), data.length);
  }
  assert.deepEqual(styles.sort(), ["Sans400", "Sans700", "Serif400", "Serif700"]);
});

test("the gallery, phone, chat, story readers and separate app documents use the single-character font", () => {
  const html = read("index.html");
  assert.match(html, /<html[^>]+lang="zh-Hant"/);
  for (const page of ["index.html","instagram.html","pet-house.html","pixel-town.html","seaside-kitchen.html"]) {
    const src = read(page);
    assert.match(src, /<link[^>]*href="(?:\.\/)?assets\/pian\.css(?:\?[^"]*)?"/, page);
    assert.match(src, /"Pian Sans",/, page);
  }
  for (const [file, rule] of [
    ["photos", /\.ph-root\s*\{[^}]*font-family:\s*"Pian Sans",/],
    ["iphone", /--phone-font:\s*"Pian Sans",/],
    ["line-ui", /\.line-root\s*\{[^}]*font-family:\s*"Pian Sans",/],
    ["date-ui", /--serif:\s*"Pian Serif",/],
    ["novel-simulator", /--type:\s*"Pian Serif",/]
  ]) {
    const path = "assets/" + file + ".css";
    assert.ok(html.includes(path), path);
    assert.match(read(path), rule, path);
  }
  assert.ok(read("assets/photos.js").includes("張照片"));
});
