import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read = p => readFileSync(new URL("../"+p,import.meta.url),"utf8");
const browser = {};
runInNewContext(read("assets/partner-invite.js"),{window:browser});
const {PartnerInvite}=browser;
const html=read("index.html");
const start=html.indexOf("  async function lineAnswerPartnerRequest(");
const end=html.indexOf("  function linePersonaEditorScope(",start);
assert.ok(start>0 && end>start);

test("a direct request can be affectionate, but mentions, transfers and refusals stay in normal chat",()=>{
  for(const q of ["寶寶，給我一張附卡好不好🥺","宝，我想绑你的卡","给我发个副卡好嘛","老公，讓我綁定你的信用卡～",
    "副卡呢","可以把你的卡号发我吗","給我辦張附屬卡嘛","我想要你的卡号","你给我张卡嘛","我要綁卡","你可以把附卡給我嗎","綁副卡","绑定副卡","我想绑定你的副卡"])
    assert.ok(PartnerInvite.asks(q),q);
  for(const q of ["我不想绑卡","不要给我附卡","不用办副卡了","帮我解绑副卡","我的银行卡没钱了","你有附卡嗎","我剛綁定你的卡",
    "給我轉帳13140","想看你的照片","副卡買東西會提醒你嗎","給我辦會員卡","你想要我的卡号吗","我想要一張明信片","https://example.test/绑卡",
    "我要用副卡买包","你的副卡额度是多少","你上次给我的副卡呢","我绑好了你的卡","给我发张生日卡片","绑定副卡就是不好 我消费你都能看见啊啊啊","綁副卡就是不好","我其實不想辦副卡"])
    assert.ok(!PartnerInvite.asks(q),q);
});

function phone(hero,{eligible=true,failHistory=false,failCard=false,existingPartner=false}={}){
  const state={reset:1,invites:0,assistant:[],calls:0,banners:0,history:[]};
  const chat={messages:[]};
  const env={PartnerInvite,LINE_CALL_CHARACTER_ID:hero,lineStore:{chats:{[hero]:chat,other:chat}},crypto,
    roleKey:()=>"owner",roleCheckScope:k=>assert.equal(k,"owner"),lineStoryMemoryResetAt:()=>state.reset,
    rolePlayerScope:()=>"owner",lineHistoryLoaded:true,lineOwnedRows:rows=>rows,lineApiContent:m=>m.replyTo?.preview||m.content,
    lineQueuedSender:"",lineRefreshDirect(){},gameCardActive:()=>true,withGameWalletLock:f=>f(),
    lineMessagePreview:m=>m.content,lineNotifyReply:()=>state.banners++,sendLinePayload:()=>state.calls++,
    setTimeout:fn=>{state.onWait?.();fn()},
    lineSaveTurn:async(id,c)=>{
      state.history.push(c.messages.at(-1).type);
      return !failHistory||c.messages.at(-1).type!=="partner_card";
    },
    gameCards:{model:()=>({eligible,cards:existingPartner?[{partner:true}]:[],partnerInvited:state.invites>0}),invitePartner(){
      assert.equal(state.history.at(-1),"partner_card");
      assert.ok(eligible);
      if(failCard)return null;
      state.invites++;
      return {last4:hero==="monster"?"1128":"1206"};
    }}
  };
  const flush=runInNewContext(html.slice(start,end)+"\nlineFlushDirectText",env);
  return {state,chat,send:async(content,id=hero,quote="")=>{
    const row={id:crypto.randomUUID(),content,role:"user",type:"text",lineQueued:true,replyTo:{preview:quote}};
    chat.messages.push(row);
    await flush(id,row.id);
    return chat.messages.at(-1);
  }};
}

test("the invitation is saved after the character replies and survives without sending a model request",async()=>{
  const lines=[];
  for(const hero of ["chen","monster"]){
    const {state,chat,send}=phone(hero);
    const result=await send("給我一張附卡嘛");
    assert.equal(state.invites,1);
    assert.deepEqual(state.history,["text","partner_card"]);
    assert.equal(state.calls,0);
    assert.equal(state.banners,1);
    assert.equal(result.cardHero,hero);
    assert.equal(result.last4,hero==="chen"?"1206":"1128");
    assert.equal(chat.messages[0].deliveryStatus,"read");
    lines.push(chat.messages[1].content);
    assert.ok(!JSON.stringify(chat.messages).includes("0000 8080"));
  }
  assert.notEqual(lines[0],lines[1]);
});

test("only the lead can invite, quoted text and previous chat messages cannot unlock a card",async()=>{
  const {state,send}=phone("chen");
  await send("你上次说了什么","chen","给我附卡");
  await send("給我附卡","other");
  assert.equal(state.invites,0);
  assert.equal(state.calls,2);
  const restricted=phone("monster",{eligible:false});
  assert.equal((await restricted.send("我要绑你的卡")).type,"text");
  assert.equal(restricted.state.invites,0);
});

test("a reset, failed message write or unavailable wallet never grants an invitation",async()=>{
  for(const options of [{failHistory:true},{failCard:true},{}]){
    const {state,chat,send}=phone("monster",options);
    if(!Object.keys(options).length)state.onWait=()=>state.reset++;
    await assert.rejects(send("給我一張副卡"));
    assert.equal(state.invites,0);
    assert.ok(!chat.messages.some(m=>m.type==="partner_card"));
  }
});

test("an already-linked partner card is never issued again",async()=>{
  for(const hero of ["chen","monster"]){
    const {state,chat,send}=phone(hero,{existingPartner:true});
    const answer=await send("給我一張附卡嘛");
    assert.equal(answer.partnerReply,true);
    assert.equal(state.invites,0);
    assert.deepEqual(state.history,["text"]);
    assert.equal(chat.messages.filter(row=>row.type==="partner_card").length,0);
  }
});
