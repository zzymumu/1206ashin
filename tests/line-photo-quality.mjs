import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");

test("LINE preview uses the original photo and only compresses after confirmation",()=>{
  assert.match(html,/async function linePhotoBlobForSend\(file\)/);
  assert.match(html,/const maxBytes=1300000/);
  assert.match(html,/if\(file\.size<=maxBytes\)return file/);
  assert.match(html,/\[\[1920,0\.88\],\[1600,0\.84\],\[1280,0\.78\]\]/);
  assert.match(html,/await openLinePhotoPreview\(file,file\.name\|\|"手機照片",null,false,"",target\)/);
  assert.match(html,/await openLinePhotoPreview\(record\.blob,record\.name\|\|"相簿照片",record\.id,false,record\.caption\|\|"",target\)/);
  assert.match(html,/pendingLinePhotoOriginalBlob=blob/);
  assert.match(html,/const sendBlob=await linePhotoBlobForSend\(pendingLinePhotoOriginalBlob\)/);
  assert.match(html,/imageData=await blobToDataUrl\(sendBlob\)/);
  assert.doesNotMatch(html,/compressPhotoFile\(record\.blob,640,0\.68\)/);
  assert.doesNotMatch(html,/const blob=await linePhotoBlobForSend\(file\)/);
});
