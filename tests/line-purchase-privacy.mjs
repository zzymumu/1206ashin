import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const start=html.indexOf("  function linePurchaseNoticeForModel(");
const end=html.indexOf("function mergeLineApiContent",start);
assert(start>=0&&end>start,"purchase privacy helper and LINE API serializer must exist");
const lineApiContent=runInNewContext(html.slice(start,end)+"lineApiContent");

test("legacy purchase notification before 604 chat rows exposes merchant only to the model",()=>{
  const old={
    id:"card-purchase-legacy-1",role:"assistant",
    content:"欸，妳買了 Hermès 絲巾喔？",
    purchaseContext:"她剛用你的附卡在ÉCRIN下單，禮物還沒送到，品項為Hermès 絲巾（海軍藍，45 cm）。"
  };
  const rows=[old,...Array.from({length:603},(_,i)=>({
    id:"ordinary-"+i,role:i%2?"user":"assistant",content:"普通聊天 "+i
  }))];
  assert.equal(rows.length,604);
  const payload=rows.map(lineApiContent);
  assert.equal(payload.length,604);
  assert.match(payload[0],/ÉCRIN/);
  assert.match(payload[0],/不知道/);
  assert.doesNotMatch(payload[0],/Hermès|絲巾|海軍藍|45 cm|禮物還沒送到/);
  assert.equal(payload[1],"普通聊天 0");
});

test("new purchase notice marker keeps only merchant context even if the visible bubble has old text",()=>{
  const row={
    id:"card-purchase-new-1",role:"assistant",purchaseNotice:true,purchaseMerchant:"ÉCRIN",
    content:"妳買了 Hermès 絲巾喔？",
    purchaseContext:"她剛用你的附卡在ÉCRIN消費。品項為Hermès 絲巾。"
  };
  const payload=lineApiContent(row);
  assert.match(payload,/ÉCRIN/);
  assert.doesNotMatch(payload,/Hermès|絲巾/);
});

test("LINE memory recall source sanitizes legacy purchase rows without changing visible history",()=>{
  assert.match(html,/delete safe\.purchaseContext/);
  assert.match(html,/content:linePurchaseNoticeForModel\(message\)/);
  assert.ok(html.includes('message.purchaseNotice===true||String(message.id||" ").startsWith("card-purchase-")'.replace('||" "','||""')));
});
