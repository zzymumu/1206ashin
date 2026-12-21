import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {storyContext,yearsChapter} from "../worker/novel-stories.js";
import {novelTurn} from "../worker/novel-simulator.js";

const day="2026-12-14";
const man={date:day,time:"19:43",place:"練團室"};
const woman={date:day,time:"16:10",place:"公車站"};
const future={date:"2032-12-19",time:"20:38",place:"婚後住處"};
const bonus={date:"2027-04-17",time:"20:41",place:"隊友旅館"};
const viewClocks={man,woman};
const scene="他撥了第一通電話。";
const format=(label,c)=>label+" "+c.date+" "+c.time+" "+c.place+" \n"+scene;
const recent=[{scene:[format("男主視角 · 婚後",future),format("男主視角 · 醒來",man),
  format("女主視角",woman),format("隊友彩蛋",bonus)].join("\n")}];
const context=({rows=recent,turn=1,...raw}={})=>{
  const state={turn,recent:rows};
  storyContext(raw,state,{book:"years"});
  return state;
};
const result=(m=man,w=woman)=>({
  views:{man:{...m,text:"值班員遞來一張折好的紙條。他拆開以後才發現，背面寫著今晚可以接通的分機號碼。"},
    woman:{...w,text:"櫃台的小姐看了一眼你手上的票，伸手推開玻璃窗，把雨天改道的告示轉了過來。"}},
  choices:["我問她站牌搬去哪裡","我去借一把傘","我撥電話找朋友"]
});

test("only each live viewpoint's own prior minute sets its lower bound",()=>{
  const state=context({viewClocks:{man:{...man,text:"私人筆記"},woman,future,bonus},rows:[{scene}]});
  assert.deepEqual(state.viewClocks,viewClocks);
  assert.deepEqual(state.clock,woman);
  for(const [m,w,label] of [
    [woman,man,"男主視角"],[man,{...woman,time:"16:09"},"女主視角"],
    [{...man,date:"2026-12-13",time:"23:59"},woman,"男主視角"]
  ]){
    const issue={};
    assert.equal(yearsChapter(result(m,w),state,s=>s,undefined,issue),undefined);
    assert.equal(issue.disconnected,true);
    assert.ok(issue.reason.includes(label));
  }
  const next=yearsChapter(result({...man,date:"2026-12-15",time:"00:01"}),state,s=>s);
  assert.equal(next.progress.time,woman.time);
  assert.deepEqual(next.views.map(t=>t.time),["00:01",woman.time]);
  assert.ok(yearsChapter(result(),state,s=>s));
});

test("legacy headings recover only the last accepted living viewpoints, never a future or bonus clock",()=>{
  assert.deepEqual(context().viewClocks,viewClocks);
  const clipped=[...recent,{scene:format("男主視角 · 婚後",future)+"\n"+format("隊友彩蛋",bonus)}];
  const bad=context({rows:clipped,viewClocks:{man:{...man,time:"24:00"},woman:{...woman,date:"2026-02-30"}}});
  assert.equal(bad.viewClocks,undefined);
  assert.ok(yearsChapter(result(),bad,s=>s));
  assert.deepEqual(context({rows:clipped,progress:woman,viewClocks:{man:{...bonus,key:"bonus"}}}).viewClocks,{woman});
  assert.deepEqual(context({rows:clipped,progress:woman,viewClocks:{man,woman:future}}).viewClocks,viewClocks);
  const first=context({turn:0,viewClocks});
  assert.equal(first.viewClocks,undefined);
  const opening=result();
  opening.views.future={...future,text:"廚房裡點著一盞燈。"};
  assert.equal(yearsChapter(opening,first,s=>s).progress.date,woman.date);
  opening.views.woman.date=future.date;
  assert.equal(yearsChapter(opening,first,s=>s),undefined);
  assert.equal(context({rows:[{scene:format("男主視角",man)+"\n"+format("男主視角",bonus)}]}).viewClocks,undefined);
});

test("a swapped pair of clocks repairs the same chapter once without carrying over a rejected draft",async()=>{
  const source=readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8");
  const window={NovelBooks:globalThis.NovelBooks};
  runInNewContext(source.replace("window.NovelSimulator={open,close,icon}",
    "window.NovelSimulator={fresh,submission}"),{window,crypto});
  const run=window.NovelSimulator.fresh("years");
  run.mode="off";
  run.draft="我詢問如何轉車";
  const views=[
    {...man,key:"man",label:"男主視角",text:"經紀人遞給他一張便條。",privateRecord:"不可混入"},
    {...woman,key:"woman",label:"女主視角",text:"紅色公車停在對面。"},
    {...bonus,key:"bonus",label:"隊友彩蛋",text:"一陣紛亂的腳步聲。".repeat(430)}
  ];
  run.history=[{scene:views.map(v=>v.label+" "+v.date+" "+v.time+" "+v.place+" \n"+v.text).join("\n"),views,progress:woman}];
  const input=JSON.parse(JSON.stringify(window.NovelSimulator.submission(run,"turn",()=>({words:60}))));
  assert.deepEqual(input.viewClocks,viewClocks);
  assert.doesNotMatch(input.recent[0].scene,/男主視角|女主視角/);
  const calls=[];
  const pair=result(woman,man);
  pair.views.man.text="失敗版本的暗號";
  const out=await novelTurn(input,async messages=>{
    const state=JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1));
    calls.push(state);
    return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(calls.length===1?pair:result())}}]});
  },s=>s,(body,status)=>({body,status}));
  assert.equal(out.status,200,out.body.error);
  assert.equal(calls.length,2);
  assert.deepEqual(calls[1].viewClocks,viewClocks);
  assert.match(calls[1].retryGuide,/男主視角的時間/);
  assert.equal(calls[1].handoff.manEnd,views[0].text);
  assert.equal(calls[1].handoff.end,views[1].text);
  assert.equal(calls[1].number,2);
  assert.equal(calls[1].action,input.action);
  assert.doesNotMatch(JSON.stringify(calls[1]),/失敗版本/);
  assert.deepEqual(out.body.chapter.views.map(v=>v.place),[man.place,woman.place]);
});
