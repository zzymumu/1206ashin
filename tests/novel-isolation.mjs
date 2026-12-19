// Exercise the same phone and Worker across switches. No real network requests.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";

const file=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=file("index.html"),lead=html.includes('data-phone="1206"')?"chen":"monster";
const apiConfig={provider:"deepseek",model:"deepseek-v4-flash",apiKey:"offline-only"};
const main="約好星期天去灰鯨麵店",date="約會用的松鼠胸針",clue="鑲著石榴石的夜車車票";
const digest="在老車站認出"+clue+"，循著票背留下的數字開啟寄物櫃，拿到站長寄放的獎章。";
const post=(path,body)=>worker.fetch(new Request("https://offline.invalid/"+path,{
  method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
  body:JSON.stringify({apiConfig,...body})
}),{});

function phoneSession(){
  const saved=new Map(),rows=[],requests=[];
  const localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  const phone=vm.createContext({
    crypto,AbortController,setTimeout,clearTimeout,localStorage,
    appWindow:{},StoryPhone:{localStorage},goHome(){},showToast(){},activeApp:"simulator",
    roleKey:()=>"local/player",roleCheckScope(){},lineStoryMemoryResetAt:()=>0,
    LINE_CHARACTERS:[{id:lead,name:"同行者"}],lineOwnedRows:rows=>rows,lineRecallFold:String,
    roleCanonicalId:id=>id==="chen"?"ashin":id,roleVisible:()=>true,
    lineSettingsForChat:()=>({}),lineCurrentStorySettings:()=>({}),lineUsageScope:()=>({}),
    lineDisplayNameFor:String,lineCanonicalCharacterNameFor:String,lineStore:{chats:{[lead]:{messages:rows}}},
    hasPlayerApiSettings:()=>true,loadPlayerApiSettings:()=>apiConfig,
    LINE_API_URL:"/chat",lineAiEndpoint:path=>"/"+path,lineAiHeaders:x=>x,
    fetch(path,init){
      const body=JSON.parse(init.body);
      requests.push(body);
      return post(path.slice(1),body);
    }
  });
  phone.window=phone;
  for(const asset of ["line-memory","date-story","novel-books","novel-roles","novel-memory","novel-simulator"]){
    const code=file("assets/"+asset+".js").replace("window.NovelSimulator={open,close,icon}",
      "window.NovelSimulator={fresh,submission,withOverview,open:(_,env)=>window.env=env}");
    vm.runInContext(code,phone);
  }
  vm.runInContext(html.slice(html.indexOf("  function lineRecallRoom("),html.indexOf("  async function lineRecallClick(")),phone);
  const bridge=html.slice(html.indexOf('    if(id==="simulator"){'),html.indexOf('    if(id==="story-book"){'));
  vm.runInContext('(function(id){'+bridge+'})("simulator")',phone);
  return {phone,rows,saved,requests};
}

test("novel overview stays with its run through LINE auto-digest, chat, solo date and resume",async t=>{
  const calls=[];
  let reply;
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async (_,init)=>{
    calls.push(JSON.stringify(JSON.parse(init.body).messages));
    const content=typeof reply==="string"?reply:JSON.stringify(reply);
    return Response.json({choices:[{message:{content},finish_reason:"stop"}]});
  });
  const {phone,rows,saved,requests}=phoneSession();
  const {NovelSimulator:sim,NovelBooks:books,env}=phone;
  assert.match(env.dbName,/-novel-simulator-v1$/);
  assert.equal(phone.lineRecallRoom("simulator",lead),undefined);
  assert.equal(phone.lineRecallRoom("dm","simulator"),undefined);
  const room=phone.lineRecallRoom("dm",lead);
  phone.LineMemory.edit(room,"toggle");
  rows.push(...Array.from({length:20},(_,i)=>({id:"m"+i,role:i%2?"assistant":"user",time:100+i,content:i?"訊息"+i:main})));
  const before=saved.get(room.key);
  const run=sim.fresh("","尋找失物","夜車");
  run.history=Array.from({length:10},(_,i)=>({scene:"翻到第"+(i+1)+"頁，看見"+clue+"。",action:"翻頁",stats:[]}));
  const overview=books.memory.overviewInput(run.history,run.book,10);
  reply={summary:digest};
  const response=await env.request(overview);
  assert.equal(response.status,200);
  run.history[9]=sim.withOverview(run.history[9],10,await response.json());
  assert.equal(run.history[9].summary,digest);
  assert.deepEqual(Object.keys(requests[0]).sort(),["apiConfig","novelSimulator"]);
  assert.equal(saved.get(room.key),before);
  assert.ok(calls[0].includes(clue)&&!calls[0].includes(main));

  reply={memories:[{kind:"promise",text:main,refs:[0]}]};
  await phone.lineRecallAfterTurn("dm",lead);
  assert.equal(calls.length,2);
  assert.ok(calls[1].includes(main));
  const dm=phone.lineRecallForPrompt("dm",lead,rows,"麵店在哪裡？");
  assert.ok(dm.text.includes(main));
  assert.ok(!JSON.stringify([...saved]).includes(clue));
  const chat={characterId:lead,messages:[{role:"user",content:"還記得那天嗎？"}],historyRecallContext:dm.text};
  reply="當然記得，星期天見。";
  assert.equal((await post("chat",chat)).status,200);
  assert.ok(calls.at(-1).includes(main));

  reply={paragraphs:Array.from({length:8},(_,i)=>({kind:"narration",
    text:(i?"第"+i+"幕":"他推開店門，笑了笑")+"玻璃上的水珠沿著窗框緩緩滑下，身後的風鈴又響了一次。".repeat(4)})),
    actionText:"推開店門",expressionText:"笑了笑"};
  const entry="推開店門",scene={place:"餐館",turns:[{role:"user",content:"進去吧"},{role:"assistant",content:date}]};
  const route=phone.DateStory.prepare(scene,[lead],[],r=>r.ids,entry);
  const outing={...chat,channelMode:"date",dateParticipants:[lead],dateParticipantContext:dm.text,
    messages:phone.DateStory.recent(scene.turns).concat({role:"user",content:route.direction(entry)}),
    storySettings:{interactionMode:"story",outputMode:"story"}};
  assert.equal((await post("chat",outing)).status,200);
  assert.ok(calls.at(-1).includes(date)&&calls.at(-1).includes(main));
  assert.ok(calls.slice(1).every(prompt=>!prompt.includes(clue)));

  const checkpoint=saved.get(room.key);
  Object.assign(run,{mode:"off",draft:"推開門",writing:{words:150}});
  const packet=sim.submission(run,"turn",()=>({}));
  assert.equal(packet.overview.through,10);
  assert.equal(packet.overview.text,digest);
  assert.ok(!JSON.stringify(sim.submission(sim.fresh("","另一次旅行","花園"),"turn",()=>({}))).includes(clue));
  reply={scene:[
    "他推開休息室的門，窗戶映出車站的燈。妳跟著他走進去，把剛才找到的獎章放到桌上。",
    "站長說那是他退休時拿到的，上面刻了一行字，只有對著燈光才能看清。妳照他的話拿起獎章，刻痕中竟然夾著細小的紙片。",
    "他看了一眼就轉頭走了。月台上的旅客陸續走上台階，妳發現那張紙寫著下一班列車的名字，卻沒有日期。"
  ].join("\n"),
    choices:["回車站","進房間","翻開手冊"]};
  // Even a client sending leftover LINE fields cannot pollute the novel prompt.
  const resumed=await post("chat",{...outing,novelSimulator:packet});
  assert.equal(resumed.status,200,await resumed.text());
  assert.ok(calls.at(-1).includes(digest));
  assert.ok(!calls.at(-1).includes(main)&&!calls.at(-1).includes(date));
  assert.equal(saved.get(room.key),checkpoint);
});

test("the LINE digest endpoint cannot summarize a novel, even with a valid transcript",async t=>{
  const send=t.mock.method(globalThis,"fetch",async()=>Response.error());
  for(const kind of ["novelSimulator","simulator","novel","summarize"]){
    const response=await post("memory",{kind,lines:[{speaker:"玩家",text:clue}],ends:[0]});
    assert.equal(response.status,400);
  }
  assert.equal(send.mock.callCount(),0);
});
