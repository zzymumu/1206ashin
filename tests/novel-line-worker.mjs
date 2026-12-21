// All model transports are local stubs.
import assert from "node:assert/strict";
import test from "node:test";
import worker from "../worker/index.js";
import {novelTurn} from "../worker/novel-simulator.js";

const outside="OUTSIDE_THIS_THREAD";
const sent={self:true,n:2,text:"天亮前會到",quote:"趕得上嗎？"};
const incoming={self:false,n:1,text:sent.quote};
const line={task:"line",app:"LINE",book:"marriage",turn:2,peer:"阿言",player:"",
  relation:"契約婚姻",scene:"阿言把車票交給妳",thread:[incoming,sent]};
const completion=row=>Response.json({
  choices:[{finish_reason:"stop",message:{content:JSON.stringify(row)}}]
});
async function send(packet,output){
  const calls=[];
  const result=await novelTurn(packet,async(...args)=>{
    calls.push(args);
    return output;
  },s=>s,(body,status)=>({body,status}));
  return {...result,calls};
}
const state=out=>JSON.parse(out.calls[0][0][1].content.split("本局進度與行動\n").at(-1));

const turn={script:"尋找舊戲院的底片",task:"turn",turn:1,mode:"off",action:"掀開布簾",
  recent:[{scene:"站長指著售票口旁的藍布簾。"}],writing:{words:60},storyControl:{initiative:"balanced"}};
const retired=[
  line,{...line,app:"Instagram"},
  {...turn,action:"繼續",storyControl:{lead:true,initiative:"active"}},
  {...turn,action:"【劇中私訊｜第1章第1則｜LINE｜阿言】回覆「走了嗎？」：等等"},
  {...turn,action:"看了時鐘；【劇中私訊｜第1章第2則｜Instagram｜小安】回覆「走了嗎？」：等等"},
  {...turn,action:"【劇中私訊｜第1章第1則｜KakaoTalk｜阿言】回覆「走了嗎？」：等等"}
];
test("cached control requests cannot start a turn or reach a model",async()=>{
  for(const packet of retired){
    const before=structuredClone(packet);
    const result=await send(packet);
    assert.equal(result.status,410);
    assert.equal(result.calls.length,0);
    assert.match(result.body.error,/已移除/);
    assert.deepEqual(packet,before);
  }
});

test("foreground, streaming and queue endpoints refuse retired actions before billing or enqueueing",async t=>{
  const fetch=t.mock.method(globalThis,"fetch",async()=>{throw Error("unexpected model call")});
  const apiConfig={provider:"custom",model:"offline",apiKey:"test-key",baseUrl:"https://relay.example.com/v1"};
  const DB={prepare(sql){
    assert.match(sql,/^SELECT .* FROM chapter_jobs /);
    return {bind:()=>({first:async()=>null})};
  }};
  for(const novelSimulator of retired){
    for(const [path,Accept] of [["chat","application/json"],["chat","application/vnd.chapter+json"],["novel-job","application/json"]]){
      const response=await worker.fetch(new Request("https://local.example.com/"+path,{method:"POST",
        headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json",Accept},
        body:JSON.stringify({apiConfig,novelSimulator,op:"start",id:"a".repeat(32),token:"b".repeat(64),
          messages:[{role:"user",content:outside}],characterId:outside,memories:[outside]})
      }),{DB});
      assert.equal(response.status,410,path);
      const data=await response.json();
      assert.deepEqual(Object.keys(data),["error"]);
      assert.match(data.error,/已移除/);
      assert.doesNotMatch(data.error,/OUTSIDE_THIS_THREAD|test-key/);
    }
  }
  assert.equal(fetch.mock.callCount(),0);
});

const chapter={scene:"一聲短促的汽笛隔著玻璃傳來，售票口那排人循聲望去。阿言掀開布簾，放映師頭髮溼透，喘著氣把一捆接好的膠卷擱上窗臺。",
  choices:["收下底片","打電話給站長","前往放映室","詢問原因"]};
const log=[{app:"LINE",peer:"阿言",self:true,text:"趕得上嗎？",n:1},
  {app:"LINE",peer:"阿言",self:false,text:"我在月台等妳。",n:1}];
test("ordinary chapters see bounded, already sent private exchanges without changing the action or repeating mail",async()=>{
  const invalid={...log[0],text:outside};
  const mail={app:"LINE",sender:"阿言",original:log[1].text};
  const out=await send({...turn,phoneLog:[{...invalid,n:0},{...invalid,n:2},{...invalid,app:"other"},
      {...invalid,peer:" "},{...invalid,self:"true"},{...invalid,unsent:true},{...log[0],extra:outside},log[1]]},
    completion({...chapter,mail:[mail,{...mail,sender:"小安"},{...mail,app:"Instagram"}]}));
  assert.equal(out.status,200,out.body.error);
  assert.deepEqual(state(out).phoneLog,log);
  assert.equal(state(out).action,turn.action);
  assert.equal(state(out).privateReplies,undefined);
  assert.match(out.calls[0][0][0].content,/不重播、不重送/);
  assert.doesNotMatch(JSON.stringify(out),/OUTSIDE_THIS_THREAD/);
  assert.deepEqual(out.body.chapter.mail.map(m=>[m.sender,m.app]),[["小安","LINE"],["阿言","Instagram"]]);
  assert.equal(out.body.chapter.phoneLog,undefined);
  const long=await send({...turn,phoneLog:Array.from({length:80},(_,n)=>({...log[0],text:n+"長".repeat(1400)}))},completion(chapter));
  const rows=state(long).phoneLog;
  assert.ok(rows.length<=24&&rows.every(row=>row.text.length<=1200)&&rows.map(m=>m.text).join("").length<=6000);
  assert.ok(rows.at(-1).text.startsWith("79"));
  const opening=await send({...turn,turn:0,phoneLog:log},completion(chapter));
  assert.equal(state(opening).phoneLog,undefined);
});

if(globalThis.NovelBooks.fields("school").length)test("campus conversations stay outside the 1990s chapter timeline",async()=>{
  const cards={g0f0:"阿夏",g1f0:"青梅竹馬",g1f1:"一起搭公車上學"};
  const out=await send({...turn,book:"school",cards,stats:globalThis.NovelBooks.initial("school",cards.g1f0),
    phoneLog:[{...log[0],text:outside}]},completion(chapter));
  assert.equal(out.status,200,out.body.error);
  assert.equal(state(out).phoneLog,undefined);
  assert.doesNotMatch(JSON.stringify(out),/OUTSIDE_THIS_THREAD/);
});
