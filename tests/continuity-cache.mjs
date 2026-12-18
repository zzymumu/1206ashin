// Exercise the actual Worker request layout and usage accounting, with no network access.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../worker/index.js";

const lead=readFileSync(new URL("../index.html",import.meta.url),"utf8").includes('data-phone="1128"')?"monster":"chen";
const apiConfig={provider:"deepseek",model:"deepseek-v4-flash",apiKey:"offline-only"};
const exchange=n=>Array.from({length:n},(_,i)=>({role:i%2?"assistant":"user",content:"車站相約第"+i+"句"}));
const reported={prompt_tokens:100,prompt_cache_hit_tokens:"75",prompt_cache_miss_tokens:25};
const nested={prompt_tokens:80,prompt_tokens_details:{cached_tokens:60}};
const normal={content:"一起去吧",usage:reported};
const scene={content:JSON.stringify({paragraphs:[{kind:"narration",text:"雨".repeat(910)}],
  relationshipUpdates:{sceneSummary:"交換車票"}}),usage:nested};

function harness(t) {
  const calls=[];
  let queue;
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async(_,init)=>{
    calls.push(JSON.parse(init.body));
    const {error,content,usage}=queue.shift();
    return error?Response.json({error:{message:error}},{status:400}):
      Response.json({choices:[{message:{content},finish_reason:"stop"}],usage});
  });
  return async (overrides={},answers=[normal])=>{
    calls.length=0;
    queue=answers.slice();
    const req=new Request("https://offline.invalid/chat",{method:"POST",
      headers:{"Content-Type":"application/json",Origin:"https://zzymumu.github.io"},
      body:JSON.stringify({apiConfig,characterId:lead,messages:exchange(13),...overrides})});
    const res=await worker.fetch(req,{});
    const data=await res.json();
    assert.equal(res.status,200,data.error);
    assert.equal(calls.length,answers.length);
    return {data,calls:calls.map(c=>c.messages),messages:calls[0].messages};
  };
}

test("short direct histories keep complete alternating pairs before fresh recall",async t=>{
  const send=harness(t);
  const before=await send({messages:exchange(11),historyRecallContext:"舊月台"});
  const after=await send({messages:exchange(17),historyRecallContext:"改到三號月台"});
  assert.deepEqual(before.messages.slice(0,9),after.messages.slice(0,9));
  assert.deepEqual(before.messages.slice(1,9),exchange(8));
  assert.equal(after.messages[9].role,"system");
  assert.match(after.messages[9].content,/改到三號月台/);
  assert.doesNotMatch(JSON.stringify(after.messages),/舊月台/);
  assert.deepEqual(after.messages.filter(m=>m.role!=="system"),exchange(17));
  assert.deepEqual(after.data.cacheUsage,{hit:75,miss:25});
  for (const overrides of [{messages:exchange(9)},{channelMode:"instagram"},
      {apiConfig:{...apiConfig,provider:"openai",model:"gpt-4o-mini"}}]) {
    assert.equal((await send(overrides)).messages.filter(m=>m.role==="system").length,1);
  }
  const {calls}=await send({historyRecallContext:"改約"},[{error:"System messages must come first"},normal]);
  assert.deepEqual(calls[1].slice(1),exchange(13));
  assert.equal(calls[1][0].content,calls[0].filter(m=>m.role==="system").map(m=>m.content).join(""));
});

test("only complete, consistent input counts are displayed",async t=>{
  const send=harness(t);
  const result=async usage=>(await send({},[{...normal,usage}])).data.cacheUsage;
  assert.deepEqual(await result(nested),{hit:60,miss:20});
  for(const usage of [undefined,{prompt_tokens:80},{...reported,prompt_tokens:102},
    {...reported,prompt_cache_hit_tokens:-1},{...nested,prompt_tokens:58},
    {prompt_cache_hit_tokens:0,prompt_cache_miss_tokens:0},
    {prompt_cache_hit_tokens:Number.MAX_SAFE_INTEGER,prompt_cache_miss_tokens:1}]){
    assert.equal(await result(usage),undefined);
  }
});

test("date writing instructions are reusable across live changes, repairs count both attempts",async t=>{
  const send=harness(t);
  const date=(key,answers=[scene])=>send({channelMode:"date",datePlace:"電影院",dateParticipants:[lead],
    storySettings:{playerName:"小葵",interactionMode:"story",outputMode:"story"},
    messages:exchange(5),dateParticipantContext:key,dateRelationshipMemory:{characters:[{characterId:lead,notableMemory:key}]}},answers);
  const before=await date("月台三號"),after=await date("月台四號");
  const stable=before.messages[0].content.split("月台三號")[0];
  assert.match(stable,/當面約會專用/);
  assert.match(stable,/relationshipUpdates\.sceneSummary/);
  assert.ok(after.messages[0].content.startsWith(stable));
  assert.match(after.messages[0].content,/月台四號/);
  assert.doesNotMatch(JSON.stringify(after.messages),/月台三號/);
  assert.match(after.messages.at(-1).content,/車站相約第0句[\s\S]*車站相約第4句$/);
  assert.deepEqual(after.data.cacheUsage,{hit:60,miss:20});
  const retry=await date("改期",[normal,scene]);
  assert.deepEqual(retry.data.cacheUsage,{hit:135,miss:45});
  assert.equal((await date("改期",[{content:"不合規"},scene])).data.cacheUsage,undefined);
});

test("short group histories keep their original layout and report only input usage",async t=>{
  const send=harness(t);
  const content=lead==="monster"?JSON.stringify({messages:[{speaker:"masa",text:"一起去吧"}]}):"瑪莎：一起去吧";
  const {data,messages}=await send({characterId:"group",groupMode:true},[{content,usage:reported}]);
  assert.equal(messages.filter(m=>m.role==="system").length,1);
  assert.deepEqual(data.cacheUsage,{hit:75,miss:25});
});

test("group dates keep the shared context and exclude solo memories after reordering",async t=>{
  const send=harness(t);
  const {messages}=await send({channelMode:"date",datePlace:"電影院",dateParticipants:[lead,"masa"],
    storySettings:{playerName:"小葵",interactionMode:"story",outputMode:"story"},
    messages:exchange(3),dateParticipantContext:"PRIVATE_ONLY",sharedDateContext:"WITNESSED_TOGETHER",
    dateRelationshipMemory:{characters:[{characterId:lead,notableMemory:"NEVER_SHARED"}]}},[scene]);
  const prompt=messages[0].content;
  assert.match(prompt,/當面約會專用[\s\S]*WITNESSED_TOGETHER/);
  assert.doesNotMatch(JSON.stringify(messages),/PRIVATE_ONLY|NEVER_SHARED/);
});
