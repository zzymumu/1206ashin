// Offline chapter-to-chapter tests. Only the adopted branch may set the stage.
import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {novelTurn} from "../worker/novel-simulator.js";
import {sceneConflict,detachedInsert,lastVoice} from "../worker/novel-scene.js";

const window={NovelBooks:globalThis.NovelBooks};
vm.runInNewContext(readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8")
  .replace("window.NovelSimulator={open,close,icon}","window.NovelSimulator={fresh,submission}"),{window,crypto});
const {fresh,submission}=window.NovelSimulator;
const question="阿言問：「妳真的看過那張照片嗎？」";
const before="照片背面留著一小塊乾透的膠。小安轉身離開了房間。\n"+question;
const valid="阿言聽見妳的回答，先把檯燈轉了個方向。那層膠底下有半個字，他隔著袖口輕輕擦掉旁邊的灰。\n「這是我弟的學號。」他拉開抽屜，遞來一本畢業紀念冊，封皮上還有那間照相館的章。";
const choices=["我仔細看那個印章","我去門外找小安","我問他畢業的年份"];
const packet=(prior=before,action="我說我看過",extra={})=>({turn:1,mode:"off",script:"尋找失蹤的攝影師",action,writing:{words:60},
  storyControl:{initiative:"balanced"},recent:[{scene:prior}],...extra});
async function invoke(input,...scenes){
  const calls=[];
  const out=await novelTurn(input,async messages=>{
    const scene=scenes[calls.length];
    const row=typeof scene==="string"?{scene,choices}:scene;
    calls.push(JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1)));
    return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(row)}}]});
  },s=>s,(body,status)=>({body,status}));
  return {...out,calls};
}

test("a question about tomorrow does not change the time or free a hand",async()=>{
  const input=packet("他左手拿著手電筒，右手拎著紙箱。",
    "我問他，明天再來嗎？");
  const result=await invoke(input,"他又伸出另一隻手摸了摸妳的頭。"+valid,valid);
  assert.equal(result.calls.length,2);
  const {continuation,action}=result.calls[0];
  assert.equal(action,input.action);
  assert.equal(continuation.askedBy,undefined);
  assert.equal((await invoke(packet(),valid)).calls[0].continuation.askedBy,"阿言");
  assert.equal(continuation.firstRecent,1);
  assert.equal(continuation.private,undefined);
  assert.match(result.calls[1].retryGuide,/兩手/);
  assert.equal(result.body.chapter.scene,valid);
});

test("asking about tomorrow does not waive the opening, but a requested skip still works",async()=>{
  const late="翌日清晨，大雨把車站的廣場淹成一片。站務員拉下鐵門，用紅色膠帶在門口貼出公車停駛的通知。\n幾個候車的旅客在屋簷底下排隊，賣早點的老闆推著車，拐進對街的巷子。";
  for(const action of ["明天会下雨吗？","明天去不去？","明天還要找人嗎？"]){
    const result=await invoke(packet(before,action),late,valid);
    assert.equal(result.calls.length,2,action);
    assert.match(result.calls[1].retryGuide,/轉場/);
    assert.equal(result.body.chapter.scene,valid);
  }
  const ok=await invoke(packet(before,"快進到明天可以嗎？"),late);
  assert.equal(ok.body.chapter.scene,late);
});
test("out-of-order clocks, returning without a transition and swapped speakers cost at most the one repair",async()=>{
  for(const [prior,opening,reason] of [
    [before,"小安伸手拉住妳，指著桌底下一行藍色的字。",/離場/],
    ["19:20 · 港口\n"+before,"18:45 · 倉庫",/時間倒退/],
    [before,question.replace("阿言","小安"),/說話人/],
    [before,"阿言拿到回條。\n鏡頭一轉，後山下起雨。\n另一邊，站牌旁有人招手。",/反覆切/],
    [before,"小鹿推門離開了廣播室。\n小鹿拍了拍妳的肩膀。",/離場/]
  ]){
    const bad={scene:opening+"\n"+valid,choices,changes:[{key:"廢稿",fact:"不應保存的記憶",status:"open"}]};
    const repaired="阿言搖了搖頭，指向一個被擦掉的號碼。\n"+valid;
    const result=await invoke(packet(prior),bad,repaired);
    assert.equal(result.calls.length,2,opening);
    assert.match(result.calls[1].retryGuide,reason);
    assert.doesNotMatch(JSON.stringify(result.calls[1]),/不應保存的記憶/);
    assert.equal(result.body.chapter?.scene,repaired);
    assert.equal(result.body.chapter.changes,undefined);
    const fail=await invoke(packet(prior),bad,bad);
    assert.equal(fail.status,502);assert.equal(fail.calls.length,2);
    assert.equal(fail.body.chapter,undefined);
  }
});
test("do not turn a pronoun into a guessed speaker or confuse an explicit return, quote or next day with a conflict",()=>{
  assert.equal(lastVoice("他問：「妳真的看過那張照片嗎？」"),undefined);
  assert.equal(lastVoice("「妳真的看過那張照片嗎？」阿言問。"),"阿言");
  for(const s of ["小安折回來拿雨傘，隨即拉住妳的手。","妳追了出去。小安握住妳的手。","「小安伸手拉住妳。」阿言唸完筆記。","小安打電話來，請妳看窗外。"])
    assert.equal(sceneConflict(before,s,""),"",s);
  assert.equal(sceneConflict("23:58 · 大廳","00:03 · 大廳",""),"");
  assert.equal(sceneConflict("15:40 · 大廳","隔天清晨，飯店退房。\n09:10 · 大廳",""),"");
  assert.equal(detachedInsert("與此同時，另一座城市的病房裡，護士剛剛值完大夜。"),true);
  assert.equal(detachedInsert("「與此同時你在哪？」他把照片放下。"),false);
});
test("the reader rejects even a matching old reply as a new action and preserves historical mail",()=>{
  const run=fresh("","尋找失蹤的攝影師","失物");
  const message={app:"LINE",sender:"小鹿",original:"妳在哪？"};
  run.mode="off";
  run.history=[{scene:before,mail:[message]},...Array.from({length:13},()=>({scene:valid}))];
  const send=()=>submission(run,"turn",()=>window.NovelBooks.writingPreference());
  for(const app of ["LINE","Instagram","KakaoTalk"]){
    run.history[0].mail=[{...message,app}];
    run.draft="回到屋裡；【劇中私訊｜第1章第1則｜"+app+"｜小鹿】回覆「妳在哪？」：門口";
    assert.throws(send,/私訊/);
    assert.deepEqual(run.history[0].mail,[{...message,app}]);
    run.history[0].mail[0].sender="阿言";
    assert.throws(send,/私訊/);
    run.history[0].mail[0]={...message,app,recalled:true};
    assert.throws(send,/私訊/);
  }
});

test("a stale private reply cannot start a generation and old messages cannot redirect the current choice",async()=>{
  const action="我問阿言底片在哪";
  const old=action+"；【劇中私訊｜第1章第1則｜LINE｜小鹿】回覆「到哪了？」：車站";
  const people=["阿言","小鹿"].map(who=>({who,n:1,view:"scene",basis:who+"看過了底片",relation:"正在排查當夜行程"}));
  const input=packet("阿言看過了底片。小鹿看過了底片。",old,{castState:{through:1,people}});
  const refused=await invoke(input,valid);
  assert.equal(refused.calls.length,0);
  assert.ok(refused.status>=400&&refused.status<500);
  input.action=action;
  input.recent[0].action=old;
  const result=await invoke(input,valid);
  const turn=result.calls[0];
  assert.equal(turn.beatFocus.scene.who,"阿言");
  assert.equal(turn.privateReplies,undefined);
  assert.equal(turn.continuation.private,undefined);
  assert.equal(result.body.chapter.scene,valid);
});
