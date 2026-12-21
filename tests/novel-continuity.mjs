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

const unlocked="警衛把銀鑰匙插進鎖孔，用力轉了兩圈，倉庫的大門終於打開了。";
const inside="一股潮濕的氣味從裡頭撲出來。我拿手電筒往裡一照，最裡面那排木櫃上全是灰，只有一處留下方方正正的白印。";
const rewind="他接過我遞來的那把鑰匙，對準生鏽的鎖眼一扭，兩扇沉重的鐵門應聲而開。";
const outcome="木櫃後面有人輕輕咳嗽了一聲。他把手裡的燈關了，我們在一片漆黑中聽見了急促的腳步。";
const intact={scene:[unlocked,inside,outcome].join("\n"),choices};
const wrongCut={scene:"隔天中午，我在車站旁邊的麵店點了兩碗麵。櫃檯後的電視正在轉播球賽，老闆抬頭看了一眼比數，一不小心往碗裡多加了一勺辣油。",choices:["我把麵退回去","我請他重煮一份","我先付錢"]};

test("a scene replay in the draft or across chapters uses the same repair slot, with no leaked progress",async()=>{
  for(const [input,scene] of [
    [packet(),[unlocked,inside,rewind,outcome].join("\n")],
    [packet(unlocked+inside,"我靠近木櫃查看"),rewind+outcome]
  ]){
    const result=await invoke(input,{scene,choices,changes:[{key:"廢稿",fact:"倉庫失火"}]},good);
    assert.equal(result.status,200,result.body.error);
    assert.equal(result.calls.length,2);
    assert.equal(result.calls[1].action,input.action);
    assert.equal(result.calls[1].expansion,undefined);
    assert.doesNotMatch(JSON.stringify(result.calls[1]),/倉庫失火|生鏽的鎖眼/);
    assert.equal(result.body.chapter.scene,newScene);
    assert.equal(result.body.chapter.changes,undefined);
  }
});
test("a scene cut that abandons the pending choice is repaired without chaining the rejected scene",async()=>{
  const input=packet();
  const result=await invoke(input,wrongCut,intact);
  assert.equal(result.status,200,result.body.error);
  assert.equal(result.calls.length,2);
  assert.match(result.calls[1].retryGuide,/轉場/);
  assert.equal(result.calls[1].action,action);
  assert.equal(result.calls[1].handoff.end,question);
  assert.doesNotMatch(JSON.stringify(result.calls[1]),/球賽|辣油/);
  assert.equal(result.body.chapter.scene,intact.scene);
  const failed=await invoke(input,wrongCut,wrongCut);
  assert.equal(failed.calls.length,2);
  assert.equal(failed.status,502);
  assert.match(failed.body.error,/銜接.*保留/);
  assert.equal(failed.body.chapter,undefined);
});
test("explicit time jumps, a bridged cut, speech and an immediate consequence remain playable",async()=>{
  for(const [props,scene] of [
    [{jumpTo:"第二天中午"},wrongCut.scene],[{pace:"skip"},wrongCut.scene],
    [{action:"快进到第二天吃午饭"},wrongCut.scene],
    [{action:"回憶和爸爸第一次吃麵"},wrongCut.scene],
    [{},"隔天上午，警衛把斷在鎖裡的半截銀鑰匙交給了刑警。"+wrongCut.scene],
    [{},"「隔天中午再來吧。」他沒接那串鑰匙。"+newScene],
    [{},"一聲脆響。銅片折在裡頭，怎麼也拔不出來。有人從暗處打亮了燈，又隔著牆敲了三下。外頭兩個人對望一眼，沒敢出聲。"]
  ]){
    const result=await invoke({...packet(),...props},{scene,choices});
    assert.equal(result.calls.length,1,scene);
    assert.equal(result.body.chapter?.scene,scene);
  }
});
test("expansion cannot replay an earlier paragraph, start a new day, or displace a live opening",async()=>{
  for(const [before,text] of [[2,rewind],[1,wrongCut.scene],[0,"車站長椅坐滿了趕末班火車的人，妳向人群借過，才在角落找到一處空位。"]]){
    const result=await invoke({...packet(),writing:{words:1000}},intact,
      {insertions:[{view:"scene",before,text}],summary:"未批准的情節",choices:[]});
    assert.equal(result.calls.length,2);
    assert.ok(result.calls[1].expansion);
    assert.equal(result.body.chapter?.scene,intact.scene);
    assert.deepEqual(result.body.chapter.choices,choices);
  }
  const extra="白印旁邊有一小塊新鮮的紅蠟，細看還留著指腹按過的紋路。";
  const result=await invoke({...packet(),writing:{words:1000}},intact,{insertions:[{view:"scene",before:2,text:extra}]});
  assert.equal(result.body.chapter.scene,[unlocked,inside,extra,outcome].join("\n"));
});

test("an action menu cannot supply missing prose or become the next live ending",async()=>{
  const menu="\n接下來，妳想怎麼做？\nA. 我先去警局找前幾天和我聯絡的那一位警察\nB. 我在這裡等他們過來找我然後一起回家\nC. 我繼續研究那份寫滿名字的名單";
  const displayed=await invoke(packet(),{scene:"第 2 章：暗處\n"+intact.scene+menu,heading:"暗處",choices});
  assert.equal(displayed.body.chapter.scene,intact.scene);
  const short=await invoke(packet(),{scene:"門開了。"+menu,choices},good);
  assert.equal(short.calls.length,2);
  assert.ok(!short.calls[1].expansion);
  assert.equal(short.body.chapter.scene,newScene);
  const legacy=await invoke(packet(question+menu,"下一章"),good);
  assert.equal(legacy.calls[0].handoff.end,question);
  assert.match(legacy.calls[0].continuation.start,/不替玩家/);
  assert.doesNotMatch(legacy.calls[0].recent.at(-1).scene,/警察/);
});

test("hidden viewpoints cannot leak mail through the reader, recall or the next submission",async()=>{
  const run=fresh("years","","");
  for(const f of NovelBooks.fields("years"))run.cards[f.key]=f.options?.[0]||(f.name.startsWith("年齡")?"29":"旅人");
  run.plan="兩條時間線";run.writing=NovelBooks.writingPreference({words:60});
  const view={date:"2026-12-14",time:"17:00",place:"街口",text:"買好的票還放在桌上。"};
  const views={future:{...view,date:"2031-12-14"},man:{...view,text:newScene},woman:{...view,text:intact.scene},bonus:view};
  const mail=["woman","man","future","bonus","scene",""].map(view=>({view,sender:"隊友",original:view==="bonus"?"未公開的暗號":"已讀"+view}));
  const input=submission(run,"turn",()=>run.writing);
  const out=await invoke(input,{views,mail,choices,signed:true});
  assert.equal(out.status,200,out.body.error);
  const chapter=out.body.chapter;
  assert.deepEqual(chapter.mail.map(m=>m.view),["woman","man","future","scene",""]);
  // Legacy saves can still contain mail from omitted views.
  run.history=[{...chapter,mail}];
  run.draft="我問他未公開的暗號";
  const next=submission(run,"turn",()=>run.writing);
  assert.doesNotMatch(JSON.stringify([next.mail,next.storyMemory]),/未公開的暗號/);
  assert.equal(run.history[0].mail.length,6);
  const follow=await invoke(next,{views:{...views,man:{...view,text:"信封還沒封口，散落了幾張沖印過的相片。他一眼便認出最後那張裡的隊友，伸手拍了拍他的肩。"},woman:{...view,text:"「兩長一短，是撤退的意思。」黑暗中有人壓低了聲音，往妳手裡塞了一張摺過的路線圖。"}},mail,choices,signed:true});
  assert.equal(follow.status,200,follow.body.error);
  assert.deepEqual(follow.body.chapter.mail.map(m=>m.view),["woman","man","bonus","scene",""]);
});

test("a specific choice after a question is consumed, with room to retry a failed attempt",async()=>{
  const stale={...intact,choices:[action,...choices]};
  const result=await invoke(packet(),stale,intact);
  assert.equal(result.calls.length,2);
  assert.match(result.calls[1].retryGuide,/剛才已做的決定/);
  assert.deepEqual(result.body.chapter.choices,choices);
  const blocked=await invoke(packet(),{scene:newScene,choices:stale.choices});
  assert.equal(blocked.calls.length,1);
  assert.deepEqual(blocked.body.chapter.choices,stale.choices);
});

test("declining a replay never disables scene, duplicate or chapter boundary checks",async()=>{
  for(const directive of ["不要再重複","不需要重播，從下一步開始","請別再演一次開門","请不要重演上一幕","別重複上文","不要重復這一段"]){
    const input=packet(unlocked+inside,directive);
    const result=await invoke(input,{scene:rewind+outcome,choices},good);
    assert.equal(result.calls.length,2,directive);
    assert.equal(result.calls[1].action,directive);
    assert.equal(result.body.chapter?.scene,newScene,directive);
  }
  const loop={scene:unlocked+inside+rewind+outcome,choices};
  const fix=await invoke(packet(question,"別再重演了"),loop,good);
  assert.equal(fix.calls.length,2);
  assert.equal(fix.body.chapter?.scene,newScene);
  const cut=await invoke(packet(question,"不用回憶，不要轉到其他地方"),wrongCut,good);
  assert.match(cut.calls[1].retryGuide,/轉場/);
  for(const request of ["我請他再做一次","不要重複對話，但請回憶開門那一幕","我想重复刚才的动作"]){
    const deliberate=await invoke(packet(question,request),loop);
    assert.equal(deliberate.calls.length,1,request);
    assert.equal(deliberate.body.chapter?.scene,loop.scene);
  }
});

test("short dialogue and actions are not played again at the exact chapter seam",async()=>{
  const ending="「請把那封信交給我，好嗎？」";
  for(const seam of [ending,"「那封信呢？」「我沒見過。」","他拿起地上的鐵棍。妳在門邊撿起紅手套。"]){
    const result=await invoke(packet(inside+seam,"繼續"),{scene:seam+newScene,choices},good);
    assert.equal(result.calls.length,2,seam);
    assert.equal(result.body.chapter?.scene,newScene);
    assert.match(result.calls[1].retryGuide,/章首|開頭/);
    const deliberate=await invoke(packet(inside+seam,"請回憶剛才那一幕"),{scene:seam+newScene,choices});
    assert.equal(deliberate.calls.length,1);
  }
  for(const [action,lead] of [["繼續","「那封信？」"],["繼續","她問："+ending],["繼續",ending+"她低聲重複他的問題。"],["我要照念"+ending,ending]]){
    const response=await invoke(packet(inside+"他問："+ending,action),{scene:lead+newScene,choices});
    assert.equal(response.body.chapter?.scene,lead+newScene);
  }
  const replay=await invoke(packet(unlocked+inside,"不要重新寫開門"),{scene:rewind+outcome,choices},good);
  assert.equal(replay.body.chapter?.scene,newScene);
});

test("a jump hidden mid-insertion is discarded but dialogue about tomorrow is allowed",async()=>{
  const before="警衛把鼻子湊近散發怪味的布袋，遲疑地皺起眉頭。";
  const valid="「先別急。隔天中午再來找我。」他對著無線電說完，將音量調低。";
  const output=await invoke({...packet(),writing:{words:1000}},intact,{insertions:[
    {view:"scene",before:1,text:before+wrongCut.scene},
    {view:"scene",before:2,text:valid}
  ]});
  assert.equal(output.calls.length,2);
  assert.ok(output.body.chapter.scene.includes(valid));
  assert.ok(!output.body.chapter.scene.includes("車站旁邊"));
  assert.ok(output.body.chapter.scene.endsWith(outcome));
});
