// Exercise actual /chat requests with an offline completion provider.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import worker from "../worker/index.js";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const chen=html.includes('data-phone="1206"');
const lead=chen?"chen":"monster", partner=chen?"陳信宏（阿信）":"溫尚翊（怪獸）";
const band={monster:"怪獸",ashin:"阿信",masa:"瑪莎",stone:"石頭",guanyou:"冠佑"};
const others=Object.keys(band).filter(id=>id!==(chen?"ashin":lead));
const settings=(name="小禾",status=chen?"已婚":"married")=>chen
  ? {playerIdentity:{name,occupation:"燈光設計師"},relationship:{status}}
  : {playerName:name,playerIdentity:"燈光設計師",relationship:status};
const morning={date:"2026-12-21",weekday:"星期一",time:"08:29:07",timeZone:"Asia/Taipei",utcOffset:"UTC+08:00"};
const tag="【五月天同群身分】";
function harness(t){
  t.mock.method(console,"info",()=>{});
  let sent,answer;
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    sent=JSON.parse(init.body).messages;
    return Response.json({choices:[{message:{content:answer},finish_reason:"stop"}]});
  });
  return async (id,change={},reply="小禾，早啊")=>{
    answer=reply;
    const body={characterId:id,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      messages:[{role:"user",content:"你知道我是誰嗎"}],storySettings:settings(),currentTime:morning,...change};
    const res=await worker.fetch(new Request("https://example.test/chat",{method:"POST",
      headers:{"Content-Type":"application/json",Origin:"https://zzymumu.github.io"},body:JSON.stringify(body)}),{});
    const data=await res.json();
    assert.equal(res.status,200,data.error);
    const sys=sent.filter(m=>m.role==="system").map(m=>m.content);
    return {prompt:sys.join("\n"),prefix:sys[0],data};
  };
}
const groupAnswer=JSON.stringify({messages:[{speaker:"stone",text:"早啊"}]});
test("all five current speakers get their own card and the local minute on the first turn",async t=>{
  const send=harness(t);
  for(const id of [...others,lead,"group"]){
    const group=id==="group";
    const {prompt}=await send(id,{groupMode:group},group?groupAnswer:undefined);
    assert.ok(prompt.includes("2026-12-21｜星期一｜08:29"),id);
    assert.ok(prompt.includes("Asia/Taipei")&&prompt.includes("UTC+08:00")&&prompt.includes("別把白天當深夜"),id);
    assert.ok(!prompt.includes("剛剛睡著了，被手機震醒"),id);
    assert.ok(!prompt.includes("08:15"),id);
    for(const other of others){
      assert.equal(prompt.includes("【"+band[other]+"的接話習慣】"),group||id===other,id+" "+other);
    }
    if(id===lead){
      assert.ok(!prompt.includes(tag));
      assert.ok(prompt.includes(chen?"語感示範：學自然反應":"學生時期與人生選擇"));continue;
    }
    const facts=prompt.split(tag)[1];
    assert.ok(facts?.includes("小禾")&&facts.includes("燈光設計師")&&facts.includes("已婚")&&facts.includes(partner),id);
    assert.ok(!prompt.includes("只輸出阿信會傳送的訊息文字"),id);
    if(group)for(const speaker of Object.keys(band))assert.ok(prompt.includes("speaker="+speaker),speaker);
    else assert.ok(facts.includes("首次私訊不等於初次見面"));
  }
});
test("a branch edit changes identity immediately, despite a stale denial, without resetting speaker preferences",async t=>{
  const send=harness(t);
  const messages=Array.from({length:35},(_,n)=>n%2?{role:"assistant",content:"我不認識妳"}:{role:"user",content:"真的嗎"});
  const options={messages,linePersonas:{stone:{style:"只屬於石頭"},masa:{style:"不應該出現"}},lineNickname:"另一個暱稱"};
  const a=await send("stone",options);
  const b=await send("stone",{...options,storySettings:settings("小桃",chen?"已分手":"exes")});
  assert.ok(a.prefix.includes("小禾")&&b.prefix.includes("小桃")&&b.prefix.includes("已分手"));
  assert.ok(!b.prompt.includes("小禾")&&!b.prompt.includes("另一個暱稱")&&!b.prompt.includes("不應該出現"));
  assert.ok(b.prompt.includes("只屬於石頭")&&!b.prompt.includes("【石頭的接話習慣】"));
  const night=await send("stone",{...options,currentTime:{...morning,time:"00:03",date:"2026-12-22",weekday:"星期二"}});
  assert.equal(a.prefix===night.prefix,true);
  assert.ok(night.prompt.includes("2026-12-22｜星期二｜00:03")&&!night.prompt.includes("別把白天當深夜"));
});
test("uploaded stories keep control, with no preset relationship or stale profile",async t=>{
  const send=harness(t);
  const {prompt}=await send("masa",{uploadedSimulatorMode:true,uploadedDocuments:[{name:"原作",text:"【故事設定最新修訂】玩家小桃，是主角的青梅竹馬。"}]});
  assert.ok(prompt.includes("玩家小桃")&&prompt.includes("啟用的文件及最新修訂"));
  assert.ok(!prompt.includes("小禾")&&!prompt.includes("燈光設計師"));
});
test("nickname fallback, explicit relationship and another person's own progression stay separate",async t=>{
  const send=harness(t);
  const {prompt}=await send(chen?"monster":"ashin",{storySettings:chen?{relationship:{status:""}}:{relationship:"custom",relationshipCustom:"同校學長妹"},
    lineNickname:"小星",ashinRelationshipStatus:"ambiguous"});
  assert.ok(prompt.includes('"LINE 暱稱":"小星"'));
  if(chen){
    assert.ok(!prompt.includes("穩定交往"));
    const orig=await send("masa",{storySettings:{},lineOriginalStory:true});
    assert.ok(orig.prompt.includes('"玩家與'+partner+'的關係":"穩定交往"'));
  }else{
    assert.ok(prompt.includes("同校學長妹")&&prompt.includes("正處於曖昧期"));
    const invite=await send("group",{friendRequest:{memberId:"stone"},groupContext:"石頭：燈光就拜託妳了"},
      JSON.stringify({friendRequest:{speaker:"stone",accepted:true,text:"好啊"}}));
    assert.ok(invite.prompt.includes("這次只是加 LINE 好友")&&invite.prompt.includes("燈光就拜託妳了"));
    assert.equal(invite.data.friendRequest.accepted,true);
  }
});
test("custom friends and rooms see local time but not Mayday membership",async t=>{
  const send=harness(t);
  for(const roleGroup of [false,true]){
    const {prompt}=await send(lead,{roleFriendChat:true,roleGroup,members:[{id:"extra",name:"小林"}],
      transcript:[{speaker:"user",text:"早",visibleTo:["extra"]}]},JSON.stringify({replies:[{speaker:"extra",text:"早"}]}));
    assert.ok(prompt.includes("星期一｜08:29")&&!prompt.includes(tag));
  }
});
test("background clock uses the scheduled local day when a reply crosses midnight",()=>{
  const start=html.indexOf("  function getLineDeviceDateTime(");
  const clock=runInNewContext("("+html.slice(start,html.indexOf("\n  }",start)+4)+")",{Intl,Date});
  const t=new Date(2026,11,31,23,59,55).getTime();
  assert.equal(clock(t).date,"2026-12-31");
  assert.equal(clock(t+10000).date,"2027-01-01");
  assert.equal(clock(t+10000).time,"00:00:05");
  assert.ok(html.includes("body.currentTime=getLineDeviceDateTime(job.due)"));
});
test("remove a stray morning bedtime bubble without dropping the real answer or rewriting a night shift",async t=>{
  const send=harness(t);
  const text="妳怎麼還沒睡？";
  for(const id of [lead,"stone"]){
    const day=await send(id,{},text+"\n我有留票給妳");
    assert.ok(day.data.reply.includes("我有留票給妳")&&!day.data.reply.includes("還沒睡"));
    const afterWork=await send(id,{messages:[{role:"user",content:"我昨天上夜班"}]},text);
    assert.ok(afterWork.data.reply.includes("還沒睡"));
    const bedtime=await send(id,{currentTime:{...morning,time:"01:07"}},text);
    assert.ok(bedtime.data.reply.includes("還沒睡"));
  }
  const group=await send("group",{groupMode:true},JSON.stringify({messages:[{speaker:"stone",text}]}));
  assert.ok(!group.data.groupMessages[0].text.includes("還沒睡"));
});
test("stale or out-of-zone daily alerts are discarded before writing a chat or showing a banner",async()=>{
  const calls=[],listeners={};
  const now=Date.UTC(2026,11,21,8,12);
  const src=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
  const self={addEventListener:(k,fn)=>listeners[k]=fn,clients:{matchAll:async()=>[]},
              registration:{showNotification:async t=>calls.push(t)}};
  runInNewContext(src+'\nlinePushRoute=async key=>key==="player"?"guest:phone":null;linePushIsActive=async()=>true;linePushPersistMessage=async()=>{self.writes++;return 1}',{self,Date:{now:()=>now},Intl,console});
  self.writes=0;
  const send=async patch=>{
    let task;
    listeners.push({waitUntil:t=>task=t,data:{json:()=>({id:"daily-210015",characterId:lead,title:"test",...patch})}});
    await task;
  };
  await send({expires:now});
  const zone=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hourCycle:"h23"}).format(now)==="08"?"Asia/Taipei":"UTC";
  await send({expires:now+1000,zone});
  assert.equal(self.writes,0);
  assert.equal(calls.length,0);
  await send({expires:now+1000,zone:Intl.DateTimeFormat().resolvedOptions().timeZone});
  assert.equal(self.writes,1);
  assert.equal(calls.length,1);
});
