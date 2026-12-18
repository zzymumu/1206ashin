import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=file=>readFileSync(new URL("../assets/"+file,import.meta.url),"utf8");
const ctx={};
ctx.window=ctx;
runInNewContext(read("line-memory.js"),ctx);
runInNewContext(read("date-story.js"),ctx);

function visit(length=98){
  const turns=[];
  for(let i=1;i<=length;i++){
    turns.push({role:"user",content:"繼續"},{role:"assistant",content:"第"+i+"次經過畫框。",summary:"第"+i+"站。"});
  }
  return {key:"local",ids:["lead"],place:"臺北",turns};
}
function recall(scene,entry){
  const text=ctx.DateStory.prepare(scene,scene.ids,[],s=>s.ids).direction(entry);
  const record=text.split("\n").find(line=>line.includes('{"chapters"'));
  const json=record.slice(record.indexOf('{"chapters"'));
  assert.ok(json.length<=3400);
  return JSON.parse(json);
}

test("topic changes follow the new wording, even when the next chapter corrects a plan without naming it",()=>{
  const scene=visit();
  const at=n=>scene.turns[n*2-1];
  at(8).summary="一起約好週六去巷口的麵店。";
  at(9).summary="他在日曆上畫了一個圈。";
  at(9).content="他把月曆翻過來。臨時改到週日晚上。鉛筆放在桌上。";
  for(let n=30;n<80;n++)at(n).summary="第"+n+"張畫已完成。";
  at(84).summary="下次答應帶上紫色拼圖。";
  const record=recall(scene,"上回那家小馆子呢？");
  const facts=JSON.stringify(record.chapters);
  assert.match(facts,/巷口的麵店/);
  assert.match(facts,/改到週日晚上/);
  assert.ok(facts.indexOf("麵店")<facts.indexOf("改到"));
  assert.match(facts,/紫色拼圖/);

  at(98).content="他指著那家小館子的照片。";
  assert.match(JSON.stringify(recall(scene,"后来呢？").chapters),/改到週日晚上/);
  at(9).content="他把月曆翻過來。";
  assert.doesNotMatch(JSON.stringify(recall(scene,"面馆")),/改到週日/);
});

test("long visits keep a chronological digest without changing accepted turns or replaying private notes",()=>{
  const scene=visit(182);
  scene.linePersonal={lead:{notes:["HIDDEN_NOTE"]}};
  scene.unfinished={updates:{sceneSummary:"HIDDEN_DRAFT"}};
  for(let n=1;n<=180;n++){
    const row=scene.turns[n*2-1];
    row.summary="第"+n+"站的紀錄。"+"海浪穿過長堤。".repeat(17);
  }
  const before=structuredClone(scene);
  const record=recall(scene,"繼續");
  assert.ok(record.chapters.length<=14);
  assert.ok(record.segments.length>=5&&record.segments.length<=7);
  const labels=new Set(record.chapters.map(row=>row[2].split("。")[0]));
  let end=0;
  for(const [from,to,number,line] of record.segments){
    assert.ok(from>end&&number>=from&&number<=to&&to<=180);
    assert.match(line,new RegExp("第"+number+"站"));
    assert.ok(!labels.has(line.split("。")[0]));
    end=to;
  }
  assert.doesNotMatch(JSON.stringify(record),/HIDDEN/);
  assert.deepEqual(scene,before);
});

test("a shared visit with old or malformed annotations uses only printed text",()=>{
  for(const linePersonal of [undefined,"legacy",[]]){
    const scene=visit(66);
    Object.assign(scene,{mode:"outing",ids:["lead","guest"],linePersonal,memoryNotes:["PRIVATE"]});
    scene.turns[5]={role:"assistant",content:"捷運車廂外有紅色小花。",summary:"PRIVATE"};
    const facts=JSON.stringify(recall(scene,"地铁"));
    assert.match(facts,/捷運車廂/);
    assert.doesNotMatch(facts,/PRIVATE/);
  }
});
