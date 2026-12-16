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
const verse=Array.from({length:8},(_,i)=>"第"+i+"盞路燈下，"+"木盒上的雨珠順著指尖滑進袖口。".repeat(8)).join("\n");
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
