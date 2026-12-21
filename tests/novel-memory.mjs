// Exercise the actual phone projection and Worker without sending stories to an API.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {novelTurn} from "../worker/novel-simulator.js";

const source=file=>readFileSync(new URL("../"+file, import.meta.url),"utf8");
const phone={crypto};
phone.window=phone;
const html=source("index.html");
for(const [,src] of html.matchAll(/<script src="(assets\/novel-[\w-]+\.js)\?/g)){
  vm.runInNewContext(source(src).replace("window.NovelSimulator={open,close,icon}","window.NovelSimulator={fresh,submission}"),phone);
}
const {fresh,submission}=phone.NovelSimulator;
const clone=data=>JSON.parse(JSON.stringify(data));
const pack=(run,jumpTo)=>clone(submission(run,"turn",()=>({}),jumpTo));
const legacy=n=>({scene:"路過第"+n+"間店，順著河堤繼續走。",action:"繼續",recap:"在河邊散步",stats:[]});
const runOf=(n,book="")=>{
  const run=fresh(book,book?"":"從車站沿著河堤散步","回程");
  for(const f of phone.NovelBooks.fields(book)){
    run.cards[f.key]=f.options?.[0]||(f.name.startsWith("年齡")?"27":"小禾");
  }
  run.draft="繼續";
  run.history=Array.from({length:n},(_,i)=>({...legacy(i+1),stats:run.stats}));
  return run;
};
const pledge={key:"阿原保管木盒",fact:"阿原答應生日那天把木盒還給妳",knownBy:"阿原與妳當面約好",status:"open"};
const settled={...pledge,fact:"生日當天已如約歸還",status:"closed"};
const verse=Array.from({length:8},(_,i)=>"第"+i+"盞路燈下，"+Array.from({length:8},(_,j)=>"第"+(i*8+j+1)+"滴雨珠順著木盒滑進袖口。").join("")).join("\n");
const answer={scene:verse,recap:"雨勢漸小",choices:["收起傘","開門","下樓"]};
async function capture(input,answers=[],expected=answers.length?200:502){
  const states=[],instructions=[];
  const result=await novelTurn(input,async messages=>{
    const data=messages[1].content.split("本局進度與行動\n").at(-1);
    states.push(JSON.parse(data));instructions.push(messages[0].content);
    if(!answers.length)return new Response(null,{status:401});
    return Response.json({choices:[{message:{content:JSON.stringify(answers.shift())}}]});
  },s=>s,(body,status)=>({body,status}));
  assert.equal(result.status,expected,JSON.stringify(result.body));
  return {states,instructions,chapter:result.body.chapter,state:states.at(-1)};
}

test("after the tenth turn, every built-in and uploaded script can still use the opening even if recap forgot it",async()=>{
  for(const book of ["",...phone.NovelBooks.books.map(b=>b.id)]){
    const run=runOf(11,book);
    run.history[0]={...run.history[0],action:"把盒子交給阿原",scene:"天色漸暗。"+pledge.fact+"。他收起傘。",recap:"車站初遇"};
    const saved=clone(run),packet=pack(run);
    const {state}=await capture(packet);
    assert.equal(state.recent.length,4);
    assert.equal(state.recap,"在河邊散步");
    assert.equal(state.timeline.length,7);
    assert(state.timeline[0].text.includes(pledge.fact));
    assert.match(state.timeline[0].text,/把盒子交給阿原/);
    assert.deepEqual(pack(saved),packet);
    assert.deepEqual(clone(run),saved);
    const other=runOf(11,book);
    assert.doesNotMatch(JSON.stringify(pack(other)),/木盒|阿原/);
  }
});

test("120 chapters retain decisions and pending changes, then close them once on the accepted branch only",async()=>{
  const parent=runOf(120);
  parent.history[0].changes=[pledge];
  parent.history[40].action="我拒絕去海邊";
  const prior=pack(parent);
  const {state}=await capture(prior);
  assert.equal(state.timeline.length+state.recent.length,120);
  assert.equal(state.timeline[40].n,41);
  assert.match(state.timeline[40].text,/拒絕去海邊/);
  assert.deepEqual(state.threads,[{n:1,...pledge}]);
  const {chapter,states}=await capture(prior,[
    {...answer,scene:"過短",changes:[{...settled,fact:"失敗的草稿"}]},
    {...answer,changes:[{...settled,unrelated:"不能帶入"}]}
  ]);
  assert.equal(states.length,2);
  assert.doesNotMatch(JSON.stringify({chapter,states}),/失敗的草稿|不能帶入/);
  assert.deepEqual(chapter.changes,[settled]);
  const resumed=structuredClone(parent);
  resumed.history.push({...chapter,action:parent.draft});
  const resumedPacket=pack(resumed);
  assert.deepEqual(resumedPacket.storyMemory.threads,[{n:121,...settled}]);
  const source={...resumed,history:resumed.history.slice(0,-1)};
  const rewrite=await capture({...pack(source),rewrite:1});
  assert.deepEqual(rewrite.state.threads,state.threads);
  assert.doesNotMatch(JSON.stringify(rewrite.state),/已如約歸還/);
  const fork={...resumed,history:resumed.history.slice(0,20)};
  assert.deepEqual(pack(fork).storyMemory.threads,[{n:1,...pledge}]);
  assert.doesNotMatch(JSON.stringify(pack(fork)),/拒絕去海邊|已如約歸還/);
  assert.deepEqual(pack(parent),prior);
});

test("a long save finds the original words beyond the timeline, including simplified input, chapter numbers and time skips",async()=>{
  const run=runOf(600);
  run.history[59].scene="每個月第一場雨。".repeat(85)+"藍鑰匙就藏在樹下那只鞋裡。"+"她抬起頭。".repeat(700);
  run.history[596].scene="海風暗號寫成了六行字。"+"夕陽。".repeat(1300);
  run.draft="蓝钥匙在哪？";
  const {state}=await capture(pack(run));
  assert(state.recall.some(e=>e.n===60&&e.text.includes("樹下那只鞋")));
  assert.equal(state.action,run.draft);
  assert(state.timeline.length<=180);
  assert(JSON.stringify(pack(run).storyMemory).length<25000);
  run.draft="";
  const jump=pack(run,"去找藍鑰匙");
  assert.match(JSON.stringify(jump.storyMemory.recall),/樹下那只鞋/);
  assert.equal((await capture(jump)).state.jumpTo,jump.jumpTo);
  run.draft="再看看第六十章";
  assert(pack(run).storyMemory.recall.some(e=>e.n===60));
  run.draft="海风暗号是什么";
  assert.match(JSON.stringify(pack(run).storyMemory.recall),/六行字/);
});

test("the latest resolution follows a matching old promise even when many unrelated threads are open",async()=>{
  const run=runOf(350);
  run.history[0].changes=[pledge];
  run.history[185].changes=[settled];
  for(let i=200;i<350;i++)run.history[i].changes=[{key:"電車"+i,fact:"等下班",knownBy:"我",status:"open"}];
  run.draft="他當年答應的是什麼？";
  const {state}=await capture(pack(run));
  assert.deepEqual(state.threads.find(t=>t.key===pledge.key),{n:186,...settled});
  assert.equal(state.threads.filter(t=>t.key===pledge.key).length,1);
});

test("the last accepted chapter keeps all of its changes ahead of old keyword hits within both thread limits",async()=>{
  for(const long of [false,true]){
    const run=runOf(32);
    run.draft="我去碼頭搭船回家";
    run.history[29].summaryThrough=30;
    run.history[29].summary="渡輪已重新開放售票，城裡的人排著隊準備離島，末班船能不能如期出航還不確定。";
    for(const [i,t] of run.history.slice(0,-1).entries()){
      t.changes=["乘客","旅客"].map(who=>({key:who+i+"搭船",status:"closed",knownBy:"我",
        fact:"在碼頭搭船回家。"+(long?"等到查驗船票後才上船。".repeat(12):"")}));
    }
    const last=run.history.at(-1);
    last.scene="小王終於找到了父親。"+"船艙裡滿是人。".repeat(500)+"甲板旁排起了領船票的長龍。";
    last.changes=Array.from({length:6},(_,i)=>({key:"尋人案"+i,fact:"小王找到了父親，已撤下第"+i+"張告示",knownBy:"我",status:"closed"}));
    const packet=pack(run);
    assert(!packet.recent.at(-1).scene.includes("父親"));
    const {state}=await capture(packet);
    assert.deepEqual(state.threads.filter(t=>t.n===32),last.changes.map(c=>({n:32,...c})));
    assert.deepEqual(state.continuation.latestKeys,last.changes.map(c=>c.key));
    assert(state.threads.some(t=>t.n<32));
    assert(state.threads.length<=48);
    assert(state.threads.reduce((n,t)=>n+t.key.length+t.fact.length+t.knownBy.length,0)<=3600);
    const rewrite=pack({...run,history:run.history.slice(0,-1)});
    assert.doesNotMatch(JSON.stringify(rewrite),/尋人案|父親/);
  }
});

test("older private sources retain their point of view, uncertainty and read status without broadening the narrator's access",async()=>{
  const run=runOf(120,"years");
  for(const [i,t] of run.history.entries())t.facts=[{who:"男主",what:"車票"+i,via:"售票員",certainty:"推測"}];
  run.history[1].facts=[{who:"男主",what:"銀釦是朋友的",when:"上午",via:"聽店員說",certainty:"懷疑"}];
  run.history[1].mail=[{app:"Instagram",view:"man",sender:"店員",original:"銀釦送來了",time:"12:10",status:"未讀"}];
  run.history[110].mail=Array.from({length:12},(_,i)=>({view:"woman",sender:"同學",original:"下課"+i,status:"已讀"}));
  run.draft="那枚銀釦？";
  const {state,instructions}=await capture(pack(run));
  assert(!JSON.stringify(state.knowledge).includes("銀釦"));
  assert.match(JSON.stringify(state.recall),/男主.*懷疑.*銀釦是朋友的.*聽店員說/);
  assert.match(JSON.stringify(state.recall),/man.*未讀.*銀釦送來了/);
  assert.equal(state.mail[0].view,"woman");
  assert.equal(state.mail[0].status,"已讀");
  assert.match(instructions[0],/不自動互通/);
});

test("fresh starts, unselected options, stale or forged fields, and malformed optional updates",async()=>{
  const run=runOf(19);
  const marker="OUTSIDE_THE_STORY";
  Object.assign(run.history[0],{changes:[{...pledge,other:marker}],choices:[marker],notesAtTurn:marker,writingAtTurn:{prompt:marker},lineChat:marker});
  const packet=pack(run);
  assert(!JSON.stringify(packet).includes(marker));
  const raw=packet.storyMemory;
  raw.threads[0].leak=marker;
  raw.timeline.push({n:19,text:marker});
  raw.recall=[{n:20,text:marker},{n:0,text:marker},{n:"1",text:marker},{n:1,text:{invalid:marker}}];
  const {state}=await capture(packet);
  assert(!JSON.stringify(state).includes(marker));
  const start=pack(runOf(0));
  assert.equal(start.storyMemory,undefined);
  const clean=await capture({...start,storyMemory:raw},[{...answer,changes:[null,1,{}, {key:"空白",fact:" "}]}]);
  assert(!clean.chapter.changes);
  for(const key of ["threads","timeline","recall"])assert.equal(clean.state[key],undefined);
  delete packet.storyMemory;
  const legacy=await capture(packet);
  assert.equal(legacy.state.number,20);
});

test("settled leads remain visible even when the player simply continues after a flood of unresolved leads",async()=>{
  const run=runOf(240);
  run.history[0].changes=[pledge];
  run.history[30].changes=[settled];
  run.history[15].scene="她答應替我找鑰匙。海風把報紙吹到腳邊。她把鑰匙交還給我。";
  run.history[15].recap="答應找鑰匙";
  for(let i=40;i<run.history.length;i++)run.history[i].changes=[{key:"站牌"+i,fact:"正在等車",knownBy:"他",status:"open"}];
  const {state}=await capture(pack(run));
  assert.deepEqual(state.threads.filter(t=>t.key===pledge.key),[{n:31,...settled}]);
  assert.ok(state.threads.some(t=>t.status==="open"));
  assert.ok(state.timeline.some(t=>t.n===16&&t.text.includes("交還給我")));
  assert.ok(state.timeline.some(t=>t.n===31&&t.text.includes("已結")));
  assert.ok(state.threads.length<=48);
  run.requiredContent="讓阿原拿出当年的木盒";
  const packet=pack(run);
  assert.ok(packet.storyMemory.recall.some(t=>t.n===1&&t.text.includes("木盒")));
});

test("memory browsing searches accepted prose, hiding private notes, clues, choices and discarded branches",()=>{
  const history=runOf(20).history;
  const {excerpts}=phone.NovelBooks.memory;
  const entry=history[1];
  const hidden="隱藏的謎底";
  Object.assign(entry,{scene:"舊信封裡藏著一把銀鑰匙。",choices:[hidden],recap:hidden,secret:hidden,
    changes:[{...pledge,fact:hidden}],progress:{privateRecord:hidden}});
  assert.equal(excerpts(history,"银钥匙")[0].n,2);
  assert.equal(excerpts(history,hidden).length,0);
  assert.equal(excerpts(history.slice(0,1),"银钥匙").length,0);
  assert.ok(!JSON.stringify(excerpts(history)).includes(hidden));
  assert.ok(excerpts(history).some(e=>e.n===2));
  const views=[{scene:hidden,views:[{text:"已經看過的場景"}]}];
  assert.equal(excerpts(views,hidden).length,0);
});

test("older chapters outside the recent window still block wholesale copies",()=>{
  const {repeated}=phone.NovelBooks.memory;
  const run=runOf(80);
  const scene=Array.from({length:55},(_,i)=>"順著第"+i+"張車票上的地址，按響第"+i+"號門鈴。").join("\n");
  run.history[11].scene=scene;
  assert.equal(repeated(run.history,{scene:scene.replaceAll("，","、")}),12);
  assert.equal(repeated(run.history,{scene:scene.slice(0,-20)+"最後一間沒有人。"}),12);
  assert.equal(repeated(run.history,{scene:scene.slice(0,260)+verse}),0);
  assert.equal(repeated(run.history.slice(0,11),{scene}),0);
  assert.match(source("assets/novel-simulator.js"),/memory\.repeated\(source\.history,body\.chapter,input\.requiredContent\)/);
});

test("the reader catches pasted or lightly edited passages across a checkpoint, keeping short references",()=>{
  const {repeated}=phone.NovelBooks.memory;
  const old="阿原蹲在三號櫃旁邊，從工具箱裡挑出一把尖嘴鉗。他把那截斷掉的鑰匙夾出來，慢慢擱在妳攤開的掌心。齒尖還沾著半乾的藍色油漆。";
  const ending="站長掏出一把備用鑰匙，把它遞給阿原，轉頭問妳要不要現在就開櫃子。";
  const fresh="櫃門打開，擱板上卻沒有木盒。那張撕成兩半的寄物單被人重新貼好，背面多了一行鉛筆字，畫的是從車站到漁港的路。";
  const history=runOf(10).history;
  history[7].scene=old+"\n妳把斷掉的鑰匙交給站長。";
  history[9].scene="站長從口袋裡摸出一串鑰匙。"+ending;
  const before=clone(history);
  assert.equal(repeated(history,{scene:ending+"\n"+fresh}),10);
  const edited=old.replace("三號","三号").replace("挑出","取出").replace("擱","放").replaceAll("，","\n");
  assert.equal(repeated(history,{scene:"燈忽然熄了。"+edited+"\n"+fresh+verse}),8);
  assert.equal(repeated(history.slice(0,7),{scene:edited+fresh}),0);
  assert.equal(repeated(history,{scene:"「齒尖還沾著半乾的藍色油漆。」"+fresh}),0);
  assert.equal(repeated(history,{scene:fresh,choices:[old],changes:[{fact:ending}]}),0);
  assert.equal(repeated(history,{views:[{text:fresh},{text:edited}],scene:fresh}),8);
  assert.deepEqual(clone(history),before);
});

test("a required literal may recur once within fresh prose, never exempting a whole chapter",()=>{
  const {repeated}=phone.NovelBooks.memory;
  const letter="請在第一班車駛出月台以前到北邊的售票口，把妳手上的舊車票交給那個穿灰色外套的女人。";
  const rule="讀出信裡這句話「"+letter+"」";
  const history=[{scene:"她從包裡取出信封，紙上寫著「"+letter+"」"}];
  const scene="擴音器裡傳來熟悉的嗓音。「"+letter+"」\n排隊的人同時回頭，只有一名婦人往出口跑去，外套被她扔進了垃圾桶。";
  assert.equal(repeated(history,{scene}),1);
  for(const required of [rule,[rule]]){
    assert.equal(repeated(history,{scene},required),0);
    assert.equal(repeated(history,{scene:scene+letter},required),1);
    assert.equal(repeated(history,history[0],required),1);
  }
});

test("long multi-view scenes keep each clipped ending with its speaker, never resending visible prose",async()=>{
  const run=runOf(10,"years"),last=run.history.at(-1);
  const man="他把火車票折好，遞給值班的站務員。",woman="她拿起電話，撥通了站長辦公室的分機。";
  last.views=[
    {key:"man",label:"男主視角",date:"2026-10-10",time:"11:30",place:"車站",text:man,privateRecord:"局外註記"},
    {key:"woman",label:"女主視角",date:"2026-10-10",time:"12:10",place:"旅館",text:woman},
    {key:"bonus",label:"隊友彩蛋",text:"牆角的收音機。".repeat(500)+"唱盤上是校歌。"}
  ];
  last.scene=last.views.map(v=>v.label+"\n"+v.text).join("\n");
  last.summaryThrough=10;
  last.summary="阿原從車站往月台走去，妳還在旅館等消息。兩人約好一拿到車票就先打電話報平安。";
  run.draft="我請接電話的人幫忙轉告站長";
  const packet=pack(run);
  assert.equal(packet.recent.length,1);
  assert.equal(packet.recent[0].scene,last.scene.slice(-3200));
  const {state}=await capture(packet);
  assert.equal(state.action,run.draft);
  for(const [label,stop] of [["男主視角",man],["女主視角",woman]]){
    assert.ok(state.recall.some(r=>r.n===10&&r.text.includes(label)&&r.text.endsWith(stop)));
  }
  assert.doesNotMatch(JSON.stringify(state.recall),/局外註記|唱盤上是校歌/);
  last.views.pop();
  last.scene=last.views.map(v=>v.text).join("\n");
  assert.doesNotMatch(JSON.stringify(pack(run).storyMemory),/撥通了站長|值班的站務員/);
});

test("ordinary chapters keep changes without asking for a per-turn recap or synthesizing a summary",async()=>{
  const packet=pack(runOf(0));
  const result="雨停了，阿原在站門口把木盒歸還給妳，盒內那張車票還沒驗過。";
  for(const chapterSummary of [undefined,{text:"不應出現"},"本章結果與待續",result]){
    const first=await capture(packet,[{...answer,chapterSummary,summary:result,changes:[settled]}]);
    assert.equal(first.states.length,1);
    assert.equal(first.state.checkpoint,false);
    assert.doesNotMatch(first.instructions[0],/每一章都要寫 chapterSummary|本局滾動摘要/);
    assert.deepEqual(first.chapter.changes,[settled]);
    for(const key of ["chapterSummary","recap","summary","summaryThrough"])assert.equal(first.chapter[key],undefined);
    assert.equal(first.chapter.scene,verse);
  }
});

test("the last two chapters keep full recent text and old prose remains searchable after compression",async()=>{
  const run=runOf(10);
  for(const [i,t] of run.history.entries()){
    t.scene="她在站口拿到第"+i+"張票。"+verse;
    t.chapterSummary="第"+(i+1)+"站的車票已經收好。";
  }
  run.history[3].scene="那張鍍金票根背面寫著藍色車廂。"+verse;
  run.history[3].chapterSummary="票面印字模糊，站員約好等列車到站再核對。";
  run.history[3].recap="過期的滾動前情";
  const baseline=clone(run);
  const packet=pack(run);
  const {state}=await capture(packet);
  assert.deepEqual(clone(run),baseline);
  assert.equal(state.recent.length,2);
  assert.deepEqual(state.recent.map(t=>t.scene),run.history.slice(-2).map(t=>t.scene));
  assert.equal(state.timeline.length,8);
  assert.match(state.timeline[3].text,/站員約好/);
  assert.doesNotMatch(JSON.stringify(state),/過期的滾動前情/);
  const saved=clone(packet);
  const legacy=clone(run);
  for(const row of legacy.history)delete row.chapterSummary;
  assert.ok(JSON.stringify(saved).length<JSON.stringify(pack(legacy)).length*.55);
  run.draft="看一眼镀金票根";
  assert.match(JSON.stringify(pack(run).storyMemory.recall),/藍色車廂/);
  run.history=run.history.slice(0,3);
  assert.doesNotMatch(JSON.stringify(pack(run)),/藍色車廂|站員約好/);
});

test("explicit chapter lookup survives long archives and does not expose narrator-only summaries",async()=>{
  const run=runOf(510);
  for(const [i,t] of run.history.entries())t.chapterSummary="一行人抵達第"+(i+1)+"站，等候下一班車。";
  run.history[1].chapterSummary="只有站長知道為何有人更改月台編號。";
  run.history[1].scene="清晨六點的鐘聲。".repeat(280);
  run.draft="再看看第二章";
  const {state}=await capture(pack(run));
  assert.match(JSON.stringify(state.recall),/更改月台編號/);
  assert.equal(state.timeline.at(-1).n,508);
  assert.ok(state.timeline.length<=180);
  assert.ok(state.timeline.reduce((sum,row)=>sum+row.text.length,0)<=8400);
  const {excerpts}=phone.NovelBooks.memory;
  assert.equal(excerpts(run.history,"月台編號").length,0);
  assert.doesNotMatch(JSON.stringify(excerpts(run.history)),/更改月台編號/);
});

test("a saved private reply does not trigger a new reply or replay a chapter from its quotation",async()=>{
  const run=runOf(14);
  run.history[0]={action:"我決定跟小趙去北投",scene:"小趙約我在旅館等他。",changes:[pledge],
    mail:[{app:"LINE",sender:"小原",original:"第二章的菜單選哪一道？",view:"scene"}]};
  run.history[1].scene="一間早已歇業的電影院。";
  run.history[2].scene="黑板上貼著一張霧港地圖。";
  run.history[5].changes=[settled];
  run.history[9].summaryThrough=10;
  run.history[9].summary="一行人在車站碰面，保管的物品已經送回。離開後，妳沿著山路繼續前行，來到碼頭。";
  run.history.at(-1).scene="背後的風停了。";
  for(const app of ["KakaoTalk","LINE","Instagram"]){
    run.history[0].mail[0].app=app;
    const ref="【劇中私訊｜第1章第1則｜"+app+"｜小原】回覆「第二章的菜單選哪一道？」：";
    const prior="放好雨傘；"+ref+"拉麵";
    run.history.at(-1).action=prior;
    run.draft="撐開雨傘";
    const {state}=await capture(pack(run));
    assert.equal(state.action,run.draft);
    assert.equal(state.recent.at(-1).action,prior.replace("KakaoTalk","LINE"));
    assert.equal(run.history.at(-1).action,prior);
    assert.equal(state.privateReplies,undefined);
    assert.doesNotMatch(JSON.stringify(state.recall||[]),/北投|旅館|電影院|木盒|open/);
    run.draft="我去找雾港地图";
    assert.match(JSON.stringify(pack(run).storyMemory.recall),/霧港地圖/);
    run.draft="再看看第三章";
    const recall=pack(run).storyMemory.recall;
    assert.ok(recall.some(t=>t.n===3));
    assert.ok(recall.every(t=>t.n!==1&&t.n!==2));
    run.draft="回想第一章發生的事";
    assert.match(JSON.stringify(pack(run).storyMemory.recall),/北投|旅館/);
  }
});

test("a superseded clue keeps its original words without reviving the former status",async()=>{
  const run=runOf(14);
  run.history[0].changes=[{...pledge,key:"阿原・木盒"}];
  const closed={...settled,key:"阿原／木盒",fact:"取消寄放，已當面歸還"};
  run.history[5].changes=[closed];
  run.history[9].summaryThrough=10;
  run.history[9].summary="一行人在車站碰面，保管的物品已經送回。離開後，妳沿著山路繼續前行，來到碼頭。";
  run.draft="我想起第一章的木盒，阿原當時怎麼答應的？";
  const {state}=await capture(pack(run));
  assert.deepEqual(state.threads,[{...closed,n:6}]);
  assert.deepEqual(state.handoff.closed,[closed.key]);
  assert.equal(state.beatFocus,undefined);
  const old=state.recall.find(t=>t.n===1&&t.text.includes(pledge.fact));
  assert.match(old.text,/第6章已結/);
  assert.doesNotMatch(old.text,/open/);
  const other={...pledge,key:"小禾・木盒"};
  run.history[11].changes=[other];
  assert.deepEqual(pack(run).storyMemory.threads,[{...closed,n:6},{...other,n:12}]);
  const branch=pack({...run,history:run.history.slice(0,4)});
  assert.deepEqual(branch.storyMemory.threads,[{n:1,...run.history[0].changes[0]}]);
  assert.doesNotMatch(JSON.stringify(branch),/取消寄放/);
  const legacy=pack(run);
  const reopened={...pledge,n:14,key:"阿原：木盒",fact:"雙方同意重新寄放"};
  legacy.storyMemory.threads.unshift(reopened);
  const fresh=(await capture(legacy)).state;
  assert.deepEqual(fresh.threads,[{...other,n:12},reopened]);
  assert.deepEqual(fresh.handoff.closed,[]);
});

test("an incidental overlap or a bonus scene cannot redirect a continuation",async()=>{
  const run=runOf(20,"years");
  Object.assign(run.history[19],{summaryThrough:20,summary:"一行人在車站碰面，保管的物品已經送回。離開後，妳沿著山路繼續前行，來到碼頭。"});
  run.history[0].scene="那年在霧港燈塔藏了望遠鏡。";
  run.history[1].scene="玻璃窗邊的失物招領箱。";
  run.history[2].scene="薄荷綠雨傘在月台等妳。";
  const last=run.history.at(-1);
  last.views=[
    {key:"woman",label:"女主視角",text:"玻璃碎了，薄荷綠雨傘掉到地上。"},
    {key:"man",label:"男主視角",text:"他回頭張望。"},
    {key:"bonus",label:"隊友彩蛋",text:"霧港燈塔的燈又亮了。"}
  ];
  last.scene=last.views.map(v=>v.text).join("\n");
  const {state}=await capture(pack(run));
  assert.match(JSON.stringify(state.recall),/薄荷綠雨傘/);
  assert.doesNotMatch(JSON.stringify(state.recall),/望遠鏡|失物招領箱/);
  run.draft="去霧港燈塔";
  assert.match(JSON.stringify(pack(run).storyMemory.recall),/望遠鏡/);
});
