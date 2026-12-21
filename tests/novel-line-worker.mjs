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
const reply={reply:"我在月台等妳。"};
const completion=(row,finish_reason="stop",refusal="")=>Response.json({
  choices:[{finish_reason,message:{content:JSON.stringify(row),refusal}}]
});
async function send(packet,output=completion(reply)){
  const calls=[];
  const result=await novelTurn(packet,async(...args)=>{
    calls.push(args);
    if(output instanceof Error)throw output;
    return output;
  },s=>s.replaceAll("台灯","檯燈"),(body,status)=>({body,status}));
  return {...result,calls};
}
const prompt=out=>JSON.parse(out.calls[0][0][1].content);
const state=out=>JSON.parse(out.calls[0][0][1].content.split("本局進度與行動\n").at(-1));

test("the /chat route makes a single foreground request with no real-phone context",async t=>{
  const calls=[];
  let output=completion({...reply,chapter:{scene:outside},cacheUsage:outside});
  t.mock.method(globalThis,"fetch",async(_,init)=>{
    calls.push(JSON.parse(init.body));
    return output;
  });
  const apiConfig={provider:"custom",model:"offline",apiKey:"test-key",baseUrl:"https://relay.example.com/v1"};
  const request=()=>worker.fetch(new Request("https://local.example.com/chat",{method:"POST",
    headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
    body:JSON.stringify({apiConfig,novelSimulator:line,messages:[{role:"user",content:outside}],
      characterId:outside,memories:[outside],historyRecallContext:outside,storySettings:{profile:outside}})
  }),{});
  const response=await request();
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{reply:"我在月臺等妳。"});
  assert.equal(calls.length,1);
  assert.doesNotMatch(JSON.stringify(calls),/OUTSIDE_THIS_THREAD|test-key/);
  assert.deepEqual(calls[0].messages.map(m=>m.role),["system","user"]);
  output=Response.json({error:{message:outside}},{status:429});
  const busy=await request();
  assert.equal(busy.status,502);
  assert.equal(calls.length,2);
  assert.doesNotMatch(await busy.text(),/OUTSIDE_THIS_THREAD/);
});

test("only this speaker and room reach the prompt, with a single clean text reply",async()=>{
  const hidden={self:false,n:1,text:outside};
  const packet={...line,secret:outside,plan:outside,recap:outside,notes:outside,
    recent:[{scene:outside}],storyControl:{direction:outside},worldbook:outside,
    cards:{g0f2:"阿言",g0f1:"醫師",g0f4:outside,g0f5:outside,g0f9:outside},
    mail:[hidden],phoneLog:[hidden],action:outside,script:outside,player:"阿夏",
    thread:[{...hidden,view:"man"},{...hidden,sender:"小安"},{...hidden,hidden:true},{...hidden,app:"Instagram"},
      {...hidden,peer:"小安"},{...hidden,n:3},{...hidden,status:"已撤回"},
      {...incoming,extra:outside},{...sent,extra:outside}]};
  const before=structuredClone(packet);
  const out=await send(packet,completion({reply:"  阿言：「台灯還亮著。」  ",chapter:outside,secret:outside}));
  assert.deepEqual(packet,before);
  assert.equal(out.status,200);
  assert.deepEqual(out.body,{reply:"檯燈還亮著。"});
  assert.equal(out.calls.length,1);
  const [[messages,tokens,timeout,singleAttempt]]=out.calls;
  assert.equal(singleAttempt,true);
  assert.ok(tokens<1000&&timeout<=45000);
  assert.doesNotMatch(JSON.stringify(messages),/OUTSIDE_THIS_THREAD|本局進度與行動/);
  const data=prompt(out);
  assert.deepEqual(data.thread,line.thread);
  assert.equal(data.voice,"醫師");
  assert.equal(data.peer,line.peer);
  assert.equal(data.player,"阿夏");
  assert.equal(data.scene,line.scene);
  assert.equal(data.relation,line.relation);
});

test("custom scripts and multiple viewpoints cannot supply another person's secrets",async()=>{
  const custom=await send({...line,book:"",app:"Instagram",script:"故事發生在1997年。"+outside,
    roleSettings:[
      {role:"友人",name:"姓名",value:"阿言"},{role:"友人",name:"語氣",value:"說話很輕"},
      {role:"友人",name:"隱藏身分",value:outside},{role:"同伴",name:"姓名",value:"阿冬"},
      {role:"同伴",name:"語氣",value:outside}
    ]});
  assert.equal(prompt(custom).era,"1997年");
  assert.equal(prompt(custom).voice,"說話很輕");
  assert.equal(prompt(custom).app,"Instagram");
  assert.doesNotMatch(JSON.stringify(custom.calls),/OUTSIDE_THIS_THREAD/);
  const dual=await send({...line,book:"years",cards:{g1f0:"阿言",g1f3:"不擅長說笑",g1f5:outside,
    g2f0:"阿冬",g2f3:outside,g3f4:outside},knowledge:[outside],viewStops:{man:outside}});
  assert.equal(prompt(dual).voice,"不擅長說笑");
  assert.doesNotMatch(JSON.stringify(dual.calls),/OUTSIDE_THIS_THREAD/);
});

test("malformed, stale or unsuccessful sends never advance a chapter or retry a model",async()=>{
  for(const bad of [{turn:0},{book:"unknown"},{peer:" "},{app:"other"},{thread:[]},
    ...[{self:false},{n:1},{n:3},{text:" "},{text:"\u200b"},{text:"長".repeat(1201)},{hidden:true},{peer:"小安"}]
      .map(change=>({thread:[sent,{...sent,...change}]}))]){
    const out=await send({...line,...bad});
    assert.equal(out.status,400);
    assert.equal(out.calls.length,0);
  }
  for(const output of [completion({scene:"正文"}),completion(reply,"length"),completion(reply,"content_filter"),
      completion(reply,"stop","拒絕"),completion({reply:" "}),new Error(outside),new DOMException(outside,"TimeoutError")]){
    const out=await send(line,output);
    assert.equal(out.status,output.name==="TimeoutError"?504:502);
    assert.deepEqual(Object.keys(out.body),["error"]);
    assert.equal(out.calls.length,1);
    assert.doesNotMatch(JSON.stringify(out.body),/OUTSIDE_THIS_THREAD/);
  }
});

const turn={script:"尋找舊戲院的底片",task:"turn",turn:1,mode:"off",action:"掀開布簾",
  recent:[{scene:"站長指著售票口旁的藍布簾。"}],writing:{words:60},storyControl:{initiative:"balanced"}};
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
  const chat=await send({...line,book:"school",peer:"溫尚翊"});
  assert.match(prompt(chat).era,/九〇年代/);
  assert.match(prompt(chat).voice,/學長/);
  assert.match(chat.calls[0][0][0].content,/番外/);
  const cards={g0f0:"阿夏",g1f0:"青梅竹馬",g1f1:"一起搭公車上學"};
  const out=await send({...turn,book:"school",cards,stats:globalThis.NovelBooks.initial("school",cards.g1f0),
    phoneLog:[{...log[0],text:outside}]},completion(chapter));
  assert.equal(out.status,200,out.body.error);
  assert.equal(state(out).phoneLog,undefined);
  assert.doesNotMatch(JSON.stringify(out),/OUTSIDE_THIS_THREAD/);
});
