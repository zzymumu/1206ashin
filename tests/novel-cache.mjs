// Offline regression tests for the phone's request builder and Worker transport.
import {test,after} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";

const file=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const {NovelBooks}=globalThis;
const window={NovelBooks};
vm.runInNewContext(file("assets/novel-simulator.js").replace(
  "window.NovelSimulator={open,close,icon}","window.NovelSimulator={fresh,submission,chapterUsage}"
),{window,crypto});
const {fresh,submission,chapterUsage}=window.NovelSimulator;
const input=(run,task="turn")=>JSON.parse(JSON.stringify(submission(run,task,()=>NovelBooks.writingPreference())));
const entry=id=>{
  const run=fresh(id,id?"":"查明雨夜裡消失的車票","老車站");
  for(const f of NovelBooks.fields(id)){
    run.cards[f.key]=f.options?.[0]||(f.name.startsWith("年齡")?"29":"旅人");
  }
  if(id==="stage"||id==="years")run.plan="本局大綱";
  return run;
};
const config={provider:"custom",model:"offline",apiKey:"test-key",baseUrl:"https://relay.example.com/v1"};
const foreign="OUTSIDE_THIS_RUN";
const scene=n=>Array.from({length:8},(_,i)=>"第"+n+"回片段"+i+"，"+("手裡的車票被雨水浸濕了。").repeat(10)).join("\n");
const saved=n=>({scene:scene(n),action:"調查第"+n+"張票",recap:"車票線索"+n,
  progress:{beat:Math.min(6,n-1),ready:n===5,privateRecord:"這一局的紀錄"+n},
  cacheUsage:{hit:15434892,miss:7000}});
const answer={scene:scene(100),choices:["調查","收好車票","開門"],recap:"拿到了車票"};
const actualFetch=globalThis.fetch;
after(()=>{globalThis.fetch=actualFetch});
const sent=[];
let replies=[];
globalThis.fetch=async(url,init)=>{
  sent.push(JSON.parse(init.body));
  const next=replies.shift();
  if(!next)return new Response(null,{status:401});
  return Response.json({choices:[{message:{content:JSON.stringify(next.story||answer)}}],usage:next.usage});
};
async function send(novelSimulator,extra={},expected=502){
  const response=await worker.fetch(new Request("https://local.invalid/chat",{
    method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
    body:JSON.stringify({apiConfig:config,novelSimulator,messages:[{role:"user",content:foreign}],
      storySettings:{profile:foreign},characterId:foreign,groupContext:foreign,memories:[foreign],
      sharedNotes:[foreign],dateMemory:foreign,uploadedDocuments:[{text:foreign}],...extra})
  }),{});
  const result=await response.json();
  assert.equal(response.status,expected,JSON.stringify(result));
  return result;
}
function state(messages){
  return JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1));
}
async function prompt(packet){
  const before=sent.length;
  await send(packet);
  assert.equal(sent.length,before+1);
  assert.doesNotMatch(JSON.stringify(sent.at(-1)),/OUTSIDE_THIS_RUN|15434892|test-key/);
  return sent.at(-1).messages;
}

test("phone bridge passes only the selected model and current novel packet",async()=>{
  const html=file("index.html");
  const src=html.slice(html.indexOf('    if(id==="simulator"){'),html.indexOf('    if(id==="story-book"){'));
  let body,env;
  vm.runInNewContext("(function(){"+src+"})()",{
    id:"simulator",window:{NovelSimulator:{open:(_,arg)=>{env=arg}}},appWindow:{},StoryPhone:{},
    goHome(){},showToast(){},hasPlayerApiSettings:()=>true,loadPlayerApiSettings:()=>({...config,ttsApiKey:foreign}),
    LINE_API_URL:"/chat",lineAiEndpoint:()=>"/chat",lineAiHeaders:x=>x,
    fetch:(_,init)=>{body=JSON.parse(init.body)}
  });
  const packet=input(entry(""));
  await env.request(packet);
  assert.deepEqual(body,{apiConfig:config,novelSimulator:packet});
  const count=sent.length;
  await send(null,{gameCatalog:true,roleFriendChat:true},400);
  assert.equal(sent.length,count);
  await send(packet,{gameCatalog:true,roleFriendChat:true});
  assert.equal(sent.length,count+1);
  assert.equal(state(sent.at(-1).messages).number,1);
});

test("every book and uploaded scripts use only selected fields, even across saves and planning",async()=>{
  for(const id of ["",...NovelBooks.books.map(b=>b.id)]){
    const run=entry(id);
    run.lineProfile=foreign;
    run.cards.extra=foreign;
    run.draft="跟著腳印走";
    run.history=[{...saved(1),lineChat:foreign,progress:{...saved(1).progress,other:foreign},
      notesAtTurn:foreign,writingAtTurn:{prompt:foreign},mail:[{app:"書內",sender:"車長",original:"本局郵件",extra:foreign}],
      facts:[{who:"我",what:"本局情報",via:"親眼",extra:foreign}],summary:"本局小結",events:[{cause:"本局事件",extra:foreign}]}];
    if(id)run.player=run.script=foreign;
    const packet=input(run);
    assert(!JSON.stringify(packet).includes(foreign));
    packet.recent[0].unrelated=foreign;
    if(packet.cards)packet.cards.extra=foreign;
    if(packet.progress)packet.progress.extra=foreign;
    const messages=await prompt({...packet,lineProfile:foreign,memory:foreign,sceneGuide:foreign,retryGuide:foreign});
    const now=state(messages);
    assert.equal(now.action,run.draft);
    assert.equal(now.recent[0].scene,scene(1));
    assert.equal(!!now.knowledge,id==="years");
    assert.equal(!!now.mail,["years","stage","yellow","marriage"].includes(id));
    if(id==="years")assert.equal(now.knowledge[0].what,"本局情報");
    if(id==="priest")assert.equal(now.privateRecord,"這一局的紀錄1");
    const other=entry(id);
    const freshState=state(await prompt({...input(other),recent:[{scene:foreign}],recap:foreign,
      progress:{privateRecord:foreign},mail:[{original:foreign}],knowledge:[{what:foreign}],checkpoints:[foreign]}));
    assert.equal(freshState.turn,0);
    assert.deepEqual(freshState.recent,[]);
    assert.equal(freshState.recap,"");
    if(id==="years"||id==="stage"){
      const plan=await prompt({...input(other,"plan"),notes:foreign,writing:{prompt:foreign}});
      assert(!JSON.stringify(plan).includes("本局進度與行動"));
    }
  }
});

test("turns append after the same prefix, even across priest beats, rewinds and window boundaries",async()=>{
  for(const id of ["","priest"]){
    const run=entry(id);
    let preceding;
    for(let n=0;n<35;n++){
      run.draft=n?"核對線索"+n:"";
      run.pace=n%2?"fast":"normal";
      const messages=await prompt(input(run)),now=state(messages);
      assert.equal(now.number,n+1);
      assert.equal(now.recent.length,n<4?n:4+(n-4)%7);
      assert.equal(now.recent.at(-1)?.scene,run.history.at(-1)?.scene);
      assert.equal(now.recap,run.history.at(-1)?.recap||"");
      if(id==="priest")assert(now.sceneGuide);
      if(preceding){
        assert.deepEqual(messages[0],preceding[0]);
        const before=state(preceding);
        if(before.recent.length<10){
          const boundary=preceding[1].content.indexOf(',"recent":')+',"recent":'.length+JSON.stringify(before.recent).length-1;
          assert(boundary>0&&messages[1].content.startsWith(preceding[1].content.slice(0,boundary)));
        }else assert.equal(now.recent[0].scene,before.recent.at(-3).scene);
      }
      if(n===11){
        const legacy={...input(run),recent:run.history.slice(-10)};
        assert.deepEqual(await prompt(legacy),messages);
        const rewritten=state(await prompt({...input(run),rewrite:1}));
        assert.deepEqual(rewritten.recent,now.recent);
        assert(rewritten.rewrite);
      }
      preceding=messages;
      run.history.push(saved(n+1));
    }
    assert.equal(run.history.length,35);
    assert.equal(run.history[0].scene,scene(1));
    run.history=run.history.slice(0,6);
    assert.equal(state(await prompt(input(run))).recent.at(-1).scene,scene(6));
  }
});

test("chapter usage reports only complete provider counts including format repairs",async()=>{
  const packet=input(entry(""));
  const a={prompt_tokens:100,prompt_cache_hit_tokens:"80",prompt_cache_miss_tokens:20};
  const b={prompt_tokens:50,prompt_tokens_details:{cached_tokens:45}};
  async function result(...attempts){
    replies=attempts.map((usage,i)=>({usage,story:i===attempts.length-1?answer:{scene:"過短"}}));
    const response=await send(packet,{},200);
    assert.equal(replies.length,0);
    return response.cacheUsage;
  }
  assert.deepEqual(await result(a),{hit:80,miss:20});
  assert.deepEqual(await result(b),{hit:45,miss:5});
  const both=await result(a,b);
  assert.deepEqual(both,{hit:125,miss:25});
  assert.match(chapterUsage(both),/16\.7%/);
  assert.equal(chapterUsage(undefined),"");
  assert.equal(chapterUsage({hit:"bad",miss:1}),"");
  for(const bad of [undefined,{}, {prompt_tokens:99},{...a,prompt_tokens:122},{...b,prompt_tokens:1}]){
    assert.equal(await result(bad),undefined);
    assert.equal(await result(bad,a),undefined);
  }
});
