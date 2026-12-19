import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");

test("LINE photo sending preserves originals and avoids 640px thumbnail downscaling",()=>{
  assert.match(html,/async function linePhotoBlobForSend\(file\)/);
  assert.match(html,/const maxBytes=1300000/);
  assert.match(html,/if\(file\.size<=maxBytes\)return file/);
  assert.match(html,/\[\[1920,0\.88\],\[1600,0\.84\],\[1280,0\.78\]\]/);
  assert.match(html,/const blob=await linePhotoBlobForSend\(file\)/);
  assert.doesNotMatch(html,/const blob=await compressPhotoFile\(file,640,0\.68\)/);
});
