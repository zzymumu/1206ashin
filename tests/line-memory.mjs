import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../assets/line-memory.js",import.meta.url),"utf8");
function fixture(size=0){
  const host={},map=new Map(),requests=[];
  Function("window",source)(host);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const memory={kind:"promise",text:"小雨答應星期六到車站接玩家",refs:[0]};
  const room={
    key:"profile/room",reset:0,rows:[],storage,kind:"story",title:"小雨",
    check(){},refresh:()=>room,nameOf:()=>"小雨",
    async request(data){requests.push(data);return {ok:true,memories:[memory]}}
  };
  let number=0;
  function add(count){
    for(let i=0;i<count;i++){
      const n=++number;
      room.rows.push({id:"m"+n,time:n,role:n%2?"user":"assistant",content:"訊息 "+n});
    }
  }
  add(size);
  return {...host.LineMemory,room,add,requests,memory};
}

test("local recall works in short chats with no model or saved state",async()=>{
  const {room,view,context,digest,requests}=fixture(22);
  room.rows[2].content="我不喝熱咖啡。";
  room.rows[17].content="我們約好週六一起出門。";
  room.rows[18].content="週六的約會取消了。";
  assert.deepEqual(view(room).memories.map(m=>m.kind).sort(),["closed","preference","promise"]);
  const prompt=context(room,"週六",room.rows);
  assert.match(prompt.text,/取消了/);
  assert.match(prompt.text,/不重演/);
  assert.equal(prompt.rows,room.rows);
  assert.equal(view(room).auto,false);
  await digest(room,true);
  assert.equal(requests.length,0);
  assert.equal(room.storage.getItem(room.key),null);
});

test("opt-in starts at the current boundary, triggers once at 20 and honors opt-out",async()=>{
  const {room,add,digest,edit,requests}=fixture(25);
  edit(room,"toggle");
  room.rows.pop(); // deleting the boundary may not opt older messages in
  add(19);
  await digest(room,true);
  assert.equal(requests.length,0);
  add(1);
  await Promise.all([digest(room,true),digest(room,true)]);
  assert.equal(requests.length,1);
  assert.equal(requests[0].lines.length,20);
  assert.equal(requests[0].lines[0].text,"訊息 26");
  edit(room,"toggle");
  add(25);
  await digest(room,true);
  assert.equal(requests.length,1);
});

test("manual batches work backwards, retain 12 recent texts and never remove originals or cards",async()=>{
  const {room,context,digest,view,requests}=fixture(70);
  const card={role:"user",type:"transfer",content:"款項"},failed={role:"assistant",deliveryStatus:"failed",content:"發送失敗"};
  room.rows.splice(35,0,card,failed,{role:"user",content:"密碼 1234"},{role:"user",photoId:"abc",content:"圖片"});
  const original=JSON.stringify(room.rows);
  assert.equal(await digest(room),1);
  const {rows,text}=context(room,"車站",room.rows);
  assert.equal(requests[0].lines.length,40);
  assert.equal(requests[0].lines[0].text,"訊息 31");
  assert.ok(requests[0].lines.every(l=>/^訊息 \d+$/.test(l.text)));
  assert.equal(rows.length,30+4+12);
  assert.ok(rows.includes(card)&&rows.includes(failed));
  assert.deepEqual(rows.slice(-12),room.rows.slice(-12));
  assert.match(text,/車站/);
  assert.equal(view(room).eligible,30);
  await digest(room);
  assert.equal(requests[1].lines[0].text,"訊息 1");
  assert.equal(view(room).eligible,0);
  assert.equal(JSON.stringify(room.rows),original);
  assert.doesNotMatch(room.storage.getItem(room.key),/發送失敗|訊息 42|密碼/);
});

test("a changed source, different owner, reset or rollback cannot revive a saved fact",async()=>{
  const {room,digest,view,context}=fixture(24);
  await digest(room);
  assert.equal(view(room).memories.length,1);
  for(const changed of [{key:"other/room"},{key:"profile/other"},{reset:300},{rows:room.rows.slice(0,-2)}]){
    assert.equal(view({...room,...changed}).memories.length,0);
  }
  room.rows[2].content="改過的訊息";
  assert.equal(view(room).memories.length,0);
  assert.equal(context(room,"車站",room.rows).rows,room.rows);
});

test("forgetting one fact removes duplicates, clearing keeps chat available for a new digest",async()=>{
  const {room,digest,view,edit,context}=fixture(60);
  await digest(room);
  await digest(room);
  assert.equal(view(room).memories.length,1);
  edit(room,"forget",view(room).memories[0].id);
  assert.equal(view(room).memories.length,0);
  assert.equal(context(room,"車站",room.rows).rows,room.rows);
  edit(room,"clear");
  assert.equal(view(room).eligible,40);
  assert.equal(room.rows.length,60);
});

test("empty, invalid, failed and late results never compact the raw transcript",async()=>{
  for(const mode of ["empty","bad","offline","edit","optout","switch"]){
    const {room,digest,edit,view,context,memory}=fixture(25);
    edit(room,"toggle");
    room.request=async()=>{
      if(mode==="offline")throw Error("private upstream response");
      if(mode==="edit")room.rows[1].recalled=true;
      if(mode==="optout")edit(room,"toggle");
      if(mode==="switch")room.refresh=()=>({...room,key:"profile/other"});
      if(mode==="bad")memory.refs=[25];
      return {ok:true,memories:mode==="empty"?[]:[memory]};
    };
    await digest(room);
    assert.equal(view(room).memories.length,0,mode);
    assert.equal(context(room,"車站",room.rows).rows,room.rows,mode);
    if(["bad","offline"].includes(mode)){
      assert.ok(view(room).error);
      assert.doesNotMatch(view(room).error,/upstream/);
      assert.equal(view(room).eligible,25);
    }
  }
});

test("the chat provider receives a grounded digest after reload in both LINE and story mode", async t=>{
  const {default:worker}=await import("../worker/index.js");
  const chen=readFileSync(new URL("../index.html",import.meta.url),"utf8").includes('data-phone="1206"');
  const apiConfig={provider:"deepseek",model:"deepseek-v4-flash",apiKey:"offline-only"};
  const send=(endpoint,body)=>worker.fetch(new Request("https://worker.invalid/"+endpoint,{
    method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
    body:JSON.stringify({...body,apiConfig})
  }),{});
  const {room,context,digest,memory}=fixture(30);
  room.rows[0].content="妳說好星期六來接我。";
  room.rows[1].content="好，我到車站去接妳。";
  const prompts=[];
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async(_,init)=>{
    const {messages}=JSON.parse(init.body);
    prompts.push(messages);
    const content=prompts.length===1?JSON.stringify({memories:[{...memory,refs:[0,1]}]}):"好，我記得。";
    return Response.json({choices:[{message:{content},finish_reason:"stop"}]});
  });
  room.request=async payload=>(await send("memory",payload)).json();
  assert.equal(await digest(room),1);
  const loaded={...room,rows:JSON.parse(JSON.stringify(room.rows))};
  for(const mode of ["line","story"]){
    loaded.kind=mode==="line"?"direct":"story";
    const current={role:"user",content:"星期六在哪裡見？"};
    const result=context(loaded,current.content,loaded.rows);
    const response=await send("chat",{messages:[...result.rows,current],characterId:chen?"chen":"monster",
      storySettings:{[chen?"interactionMode":"outputMode"]:mode},historyRecallContext:result.text});
    assert.equal(response.status,200);
    const messages=prompts.at(-1);
    assert.ok(messages.some(m=>m.role==="system"&&m.content.includes(memory.text)));
    assert.ok(!messages.some(m=>m.content.includes("妳說好星期六來接我")));
    assert.ok(messages.some(m=>m.content.includes("訊息 30")));
  }
  assert.equal(prompts.length,3);
});

test("one digest covers multiple scenes, a middle outcome and an otherwise lost clue",async()=>{
  const {room,add,digest,edit,context,view}=fixture(40);
  const old=room.rows[1];
  old.content="起點。"+"窗外下雨。".repeat(110)+"週六的演出改到週日，銀色鑰匙放進了天藍色信封。"+"海面反光。".repeat(110)+"散場。";
  const original=old.content;
  room.fold=s=>String(s).replaceAll("银","銀").replaceAll("钥","鑰");
  let calls=0;
  room.request=async ({lines,ends})=>{
    calls++;
    assert.ok(ends.length>1&&ends.length<=8);
    assert.equal(ends.at(-1),39);
    assert.ok(lines.every(l=>l.text.length<=700));
    assert.ok(lines.reduce((n,r)=>n+r.text.length,0)<=12400);
    assert.match(lines[1].text,/改到週日/);
    assert.match(lines[1].text,/散場/);
    assert.ok(lines[1].text.length>310);
    return {ok:true,memories:[{kind:"closed",text:"週六的演出改到週日",refs:[1]}],
      recaps:[{end:ends[0],text:"約好週日去看演出。",refs:[1]},
        {end:39,text:"已在北門集合。",refs:[39]},{end:ends[1],text:"跨段錯誤",refs:[0]}]};
  };
  assert.equal(await digest(room),3);
  assert.equal(calls,1);
  const prompt=context(room,"银色钥匙放在哪裡",room.rows);
  assert.match(prompt.text,/天藍色信封/);
  assert.match(prompt.text,/週六的演出改到週日/);
  assert.match(prompt.text,/北門集合/);
  assert.doesNotMatch(prompt.text,/跨段錯誤/);
  assert.equal(prompt.rows.length,12);
  assert.equal(old.content,original);
  assert.equal(view(room).memories.filter(m=>m.kind==="summary").length,2);
  assert.doesNotMatch(context(room,"繼續",room.rows).text,/天藍色信封/);
  add(3);
  assert.deepEqual(context(room,"繼續",room.rows).rows.slice(0,12),prompt.rows);
  const item=view(room).memories.find(m=>m.text.includes("北門"));
  edit(room,"forget",item.id);
  assert.doesNotMatch(context(room,"繼續",room.rows).text,/北門/);
  old.recalled=true;
  assert.equal(view(room).memories.filter(m=>m.ai).length,0);
  assert.doesNotMatch(context(room,"银色钥匙",room.rows).text,/天藍色信封/);
});

test("LINE respects long pauses and ignores fabricated section ids and out-of-section references",async()=>{
  const {room,digest,view,requests}=fixture(8);
  room.kind="direct";
  for(const m of room.rows.slice(4))m.time+=3600000;
  room.request=async req=>{
    requests.push(req);
    return {ok:true,memories:[],recaps:[
      {text:"兩人決定先去巷口。",refs:[2],end:3},
      {text:"時間不對",refs:[2],end:7},{text:"沒有這一段",refs:[5],end:6}
    ]};
  };
  assert.equal(await digest(room),1);
  assert.deepEqual(requests[0].ends,[3,7]);
  assert.deepEqual(view(room).memories.map(m=>m.text),["兩人決定先去巷口。"]);
});

test("summary sharing for a solo date cannot widen a single targeted quote in the group", async()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const start=html.indexOf("  function lineDatePrivateDialogue(");
  const end=html.indexOf("  function buildLineCrossSurfaceMemoryContext(",start);
  assert.ok(start>0&&end>start);
  const {room,context,digest,memory}=fixture(26);
  await digest(room);
  const {runInNewContext}=await import("node:vm");
  const calls=[];
  const quote=runInNewContext("("+html.slice(start,end)+")",{
    LineMemory:{},LINE_CHARACTERS:[{id:"friend",name:"小雨"}],lineMaydayCharacterId:id=>id,
    lineStore:{chats:{friend:{messages:room.rows}}},lineOwnedRows:rows=>rows,
    roleVisible:()=>true,roleCanonicalId:id=>id,lineRecallMatcher:()=>0,lineRecallSnippet:s=>s,
    lineRecallDialogue:(lines,q,limit,recent,one)=>lines.slice(one?-2:0).join("\n").slice(-limit),
    lineRecallForPrompt:(channel,id,rows,query)=>{
      calls.push([channel,id]);return context({...room,rows},query,rows);
    }
  });
  assert.doesNotMatch(quote("friend","車站",800,2,true),/星期六/);
  assert.equal(calls.length,0);
  const solo=quote("friend","車站",4600,14);
  assert.ok(solo.includes(memory.text));
  assert.match(solo,/訊息 26/);
  assert.deepEqual(calls,[["dm","friend"]]);
  assert.equal(quote("other","車站",4600,14),"");
});
