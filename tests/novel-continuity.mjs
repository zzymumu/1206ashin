// Full phone projection and Worker, using scripted model replies.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {novelTurn} from "../worker/novel-simulator.js";
import {stopsFor,bridge} from "../worker/novel-continuity.js";

const {NovelBooks}=globalThis,window={NovelBooks};
const phone=readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8");
vm.runInNewContext(phone.replace("window.NovelSimulator={open,close,icon}",
  "window.NovelSimulator={fresh,submission}"),{window,crypto});
const {fresh,submission}=window.NovelSimulator;
const question="妳走到倉庫門口，老警衛便把手伸向妳。「妳真的要把銀鑰匙交給我，讓我來開這扇門嗎？」";
const action="我把銀鑰匙交給警衛，請他開門";
const choices=["我跟他走進去","我請他打電話報警","我把地圖攤在長椅上"];
const newScene="鎖芯只轉了半圈就卡住了。警衛蹲下來，用手電筒照著鑰匙孔裡一塊閃光的金屬。\n門內忽然傳來敲擊聲，兩長一短。他趴在地上，從門縫底下接過一封信。";
const good={scene:newScene,choices};
function packet(scene=question,choice=action){
  const run=fresh("","查清倉庫裡的聲音","碼頭");
  run.history=(Array.isArray(scene)?scene:[{scene}]);
  run.mode="off";run.draft=choice;
  return submission(run,"turn",()=>NovelBooks.writingPreference({words:60}));
}
async function invoke(input,...replies){
  const calls=[];
  const result=await novelTurn(input,async messages=>{
    const row=replies[calls.length];
    calls.push(JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1)));
    return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(row)}}]});
  },s=>s,(body,status)=>({body,status}));
  return {...result,calls};
}
test("a reworded decision with the same selected action gets one clean repair",async()=>{
  const loop={scene:"倉庫的燈在黑夜裡忽明忽暗。風從警衛的袖口鑽進去，他朝妳攤開手掌。\n「妳確定要把銀鑰匙交給我，讓我來開門嗎？」",choices:[action,...choices],changes:[{key:"草稿",fact:"假設已經抵達月台"}]};
  const input=packet();
  const {calls,body,status}=await invoke(input,loop,good);
  assert.equal(status,200,body.error);
  assert.equal(calls.length,2);
  assert.match(calls[1].retryGuide,/問過同一個問題/);
  assert.equal(calls[1].action,action);
  assert.equal(calls[1].number,2);
  assert.doesNotMatch(JSON.stringify(calls[1]),/假設已經抵達月台|忽明忽暗/);
  assert.deepEqual(body.chapter.choices,choices);
  assert.equal(body.chapter.scene,newScene);
  const again=await invoke(input,loop,loop);
  assert.equal(again.status,502);
  assert.equal(again.body.chapter,undefined);
  assert.equal(again.calls.length,2);
});
test("one shared phrase does not reject new action, but repeating a whole line or two old beats does",async()=>{
  const first="警衛在走廊盡頭的盆栽下找到了一枚被泥土覆蓋的銀色鑰匙。";
  const second="他把裝著照片的舊牛皮紙袋放進雨衣最裡面的口袋。";
  for(const scene of [first+newScene+first,first.replace("找到","撿到")+second.replace("照片","相片")+newScene]){
    const x=await invoke(packet(first+second),{scene,choices},good);
    assert.equal(x.body.chapter?.scene,newScene);
    assert.equal(x.calls.length,2);
  }
  const freshBeat={scene:"「銀鑰匙？」他搖搖頭。"+newScene,choices};
  const res=await invoke(packet(),freshBeat);
  assert.equal(res.calls.length,1);assert.equal(res.body.chapter.scene,freshBeat.scene);
});
test("previous block tails are validated across chapter 10 without being sent back as prompt or recap",async()=>{
  const lost="站務員把黑色錄音帶從紙箱裡翻了出來，信封上貼著一張用紅筆寫著晚班列車停駛的公告。";
  const history=Array.from({length:10},(_,n)=>({scene:"移動到第"+n+"號門。",choices:["玩家未選項"],lineChat:"跨局資料"}));
  history[7].scene=lost;
  Object.assign(history[9],{scene:question,summaryThrough:10,summary:"巡夜的人已經確認倉庫的門被鎖住了。兩個人正在討論手上的東西應該交給誰來保管。"});
  const input=packet(history);
  assert.equal(input.recent.length,1);
  assert.equal(input.replayBefore.length,2);
  assert.doesNotMatch(JSON.stringify(input),/玩家未選項|跨局資料/);
  const result=await invoke(input,{scene:lost+newScene,choices},good);
  assert.equal(result.body.chapter.scene,newScene);
  assert.match(result.calls[1].retryGuide,/第 8 章/);
  assert.doesNotMatch(JSON.stringify(result.calls),/黑色錄音帶|replayBefore/);
  const earlier=await invoke(packet(history.slice(0,7)),{scene:lost+newScene,choices});
  assert.equal(earlier.calls.length,1);
});
test("a correction to a thread replaces its earlier open record, even when separators change",async()=>{
  const change=(key,status)=>({key,fact:status==="open"?"鑰匙一直由我保管":"保管已移交",knownBy:"警衛",status});
  const input=packet([{scene:"提到那件事。",changes:[change("老警衛的銀鑰匙","open")]},
    {scene:"接收人簽了名。",changes:[change("老警衛・銀鑰匙","closed")]}],"繼續");
  const {calls}=await invoke(input,good);
  assert.equal(calls[0].threads.length,1);
  assert.deepEqual(calls[0].handoff.closed,["老警衛・銀鑰匙"]);
  assert.match(calls[0].continuation.start,/不替玩家/);
});
test("player and other viewpoint stops survive a long bonus in new and older saves",()=>{
  const run=fresh("years","","");
  const man="他把提琴交給站務員。",woman="她坐在便利商店等車。";
  const views=[{key:"man",label:"男主視角",text:man},{key:"woman",label:"女主視角",text:woman},{key:"bonus",label:"隊友彩蛋",text:"他們在飯店後門。".repeat(510)}];
  const format=rows=>rows.map(v=>v.label+" 2026-01-02 12:22 台北 \n"+v.text).join("\n");
  run.history=[{views,scene:format(views)}];run.draft="繼續";
  const input=submission(run,"turn",()=>NovelBooks.writingPreference({words:80}));
  assert.deepEqual({...input.viewStops},{man,woman});
  for(const [scene,stops] of [[input.recent[0].scene,input.viewStops],[format(views).slice(0,260),undefined]]){
    const state={turn:1,action:"繼續",recent:[{scene}]};
    const {handoff}=bridge(state,stopsFor(state,"years",stops));
    assert.equal(handoff.end,woman);
    assert.equal(handoff.manEnd,man);
    assert.doesNotMatch(JSON.stringify(handoff),/飯店後門/);
  }
});
test("physical seams are checked on continuation and repairs, skipping deliberate cuts and player releases",async()=>{
  const input=packet("他左手拿著手電筒，右手拎著紙箱。","我問他裡面是什麼");
  const impossible={scene:"他又伸出另一隻手摸了摸妳的頭。"+newScene,choices};
  const repaired=await invoke(input,impossible,good);
  assert.equal(repaired.status,200);
  assert.equal(repaired.calls.length,2);
  assert.match(repaired.calls[1].retryGuide,/兩手/);
  assert.equal(repaired.body.chapter.scene,newScene);
  const failed=await invoke(input,impossible,impossible);
  assert.equal(failed.status,502);
  assert.match(failed.body.error,/動作.*保留/);
  for(const props of [{jumpTo:"三年後"},{pace:"skip"},{action:"我接過他右手裡的紙箱"}]){
    const ok=await invoke({...input,...props},impossible);
    assert.equal(ok.calls.length,1);
    assert.equal(ok.status,200);
  }
});
test("an inserted paragraph cannot make a validated draft impossible at either join",async()=>{
  const scene="他左手拎著袋子，右手捧著一盆花。\n"+newScene;
  const input=packet();
  const result=await invoke({...input,writing:{words:900}},{scene,choices},{insertions:[{view:"scene",before:1,text:"他同時又伸出另一隻手來替我拿走桌上的文件。"}]});
  assert.equal(result.calls.length,2);
  assert.ok(result.calls[1].expansion);
  assert.equal(result.body.chapter.scene,scene);
});
