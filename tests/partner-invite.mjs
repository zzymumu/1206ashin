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

const normalChat=[
  "啊啊啊副卡好讨厌 买什么你都知道","啊啊啊附卡好討厭，買什麼你都知道！","副卡好討厭", "我討厭你的副卡",
  "绑定副卡就是不好 我消费你都能看见啊啊啊","綁副卡就是不好","我其實不想辦副卡",
  "我想要知道副卡消費你都看得到嗎","你可不可以不要看副卡刷了什麼","副卡刷完你能不能收到短信？",
  "你是不是能看到我副卡買了什麼","副卡消费会给我发短信吗","我绑副卡后买东西你会知道吗",
  "我想要用副卡付錢","能不能用你的卡给我买包","我要刷你的附卡","副卡可以用嗎","你給我辦的附卡很好用",
  "你给我的副卡呢","我已经有副卡了","我的副卡呢","副卡","你給我附卡的時候說過什麼","你怎麼又給我附卡啦",
  "我要看附卡帳單","附卡能不能查余额","我想取消副卡","不要再发副卡给我了","算了，不想绑副卡了",
  "附卡不用再給我","你再发我副卡我就生气了","我刚刚绑上你的副卡","副卡绑好了","给我绑副卡失败了",
  "绑定副卡要怎么弄","你给我发过副卡了","你是要我给你副卡吗","想要我给你的副卡吗","我要绑我自己的信用卡",
  "给我张附卡，算了，不用了","我想买包，副卡可以吗","先把你的卡号发我，开玩笑的","別再傳卡號給我",
  "把你的副卡给我解绑","我给你发张副卡","附卡再發一次通知給我","我要申请副卡退款","你给我发的卡号错了",
  "你想要副卡吗","你要绑附卡吗","我給你的副卡","你要附卡吗","附卡消費通知不見了，可以重發一次嗎"
];

test("complaints, spending, privacy questions and past or declined binding stay in normal chat",()=>{
  for(const text of normalChat){
    assert.equal(PartnerInvite.asks(text),false,text);
    assert.equal(PartnerInvite.resend(text),false,text);
  }
});

test("only an explicit repeat delivery of a card or number counts as a resend",()=>{
  for(const text of ["宝宝～让我绑你的卡好不好🥺","老公，給我一張附卡好不好～","寶寶我想跟你討一張附卡嘛",
    "我可以绑你的副卡吗","可以把你的副卡綁進我的錢包嗎","能幫我把你的附卡綁到我的錢包嗎","你的附卡可以給我綁一下嗎","副卡呢",
    "人家想要一张你的副卡呀","给我发一张亲密卡","你的卡号给我嘛","你能再帮我办张副卡吗"]){
    assert.ok(PartnerInvite.asks(text),text);
    assert.equal(PartnerInvite.resend(text),false,text);
  }
  for(const text of ["麻煩重傳附卡給我","亲爱的，再发我一张副卡吧","老公你能不能把你的卡号再发给我一次呀",
    "帮我补发一下附卡","副卡再发一次给我","你可以再給我一次你的卡號嗎","重新發送附卡邀請","給我再傳一下副卡",
    "剛才的附卡找不到了，麻煩再發我一次","把你的卡號重新傳一次給我","副卡可以再發一次嗎",
    "把副卡的號碼再發給我","能不能再把副卡號碼傳一次給我","拜托重新发一下卡片嘛","副卡的卡号重发一下","把那张副卡再给我一次"]){
    assert.ok(PartnerInvite.asks(text),text);
    assert.ok(PartnerInvite.resend(text),text);
  }
});

function phone(hero,{eligible=true,failHistory=false,failCard=false,existingPartner=false}={}){
  const state={bound:existingPartner,reset:1,invites:0,assistant:[],calls:0,banners:0,history:[]};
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
    gameCards:{model:()=>({eligible,cards:state.bound?[{partner:true}]:[],partnerInvited:state.invites>0}),invitePartner(){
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

test("both direct chats route ordinary card talk to the model, even after binding",async()=>{
  for(const hero of ["monster","chen"]){
    const {send,state,chat}=phone(hero);
    for(const bound of [false,true]){
      state.bound=bound;
      for(const text of normalChat)await send(text);
    }
    assert.equal(state.calls,2*normalChat.length);
    assert.equal(state.invites,0);
    assert.equal(state.banners,0);
    assert.ok(!chat.messages.some(row=>row.role==="assistant"));
  }
});

test("binding suppresses duplicate invitations unless the player explicitly asks for another copy",async()=>{
  for(const hero of ["monster","chen"]){
    const {send,state,chat}=phone(hero);
    await send("給我附卡");
    state.bound=true;
    const hint=await send("我想绑你的卡");
    assert.equal(hint.type,"text");
    assert.match(hint.content,/錢包|玉山那張/);
    assert.equal(state.invites,1);
    await send("附卡好討厭，買什麼你都知道",hero,"再給我一次附卡");
    assert.equal(state.calls,1);
    assert.equal(state.invites,1);
    const result=await send("把卡号再发我一次");
    assert.equal(result.type,"partner_card");
    assert.equal(result.last4,hero==="monster"?"1128":"1206");
    assert.equal(state.invites,2);
    assert.equal(chat.messages.filter(m=>m.type==="partner_card").length,2);
  }
});

test("binding while waiting for the wallet lock also prevents a duplicate",async()=>{
  const {state,send}=phone("chen");
  state.onWait=()=>{if(state.history.length)state.bound=true};
  await send("给我张副卡嘛");
  assert.equal(state.bound,true);
  assert.equal(state.invites,0);
  assert.deepEqual(state.history,["text"]);
});

test("a routine request cannot reissue a previously linked card",async()=>{
  for(const hero of ["chen","monster"]){
    const {state,chat,send}=phone(hero,{existingPartner:true});
    const answer=await send("給我一張附卡嘛");
    assert.equal(answer.partnerReply,true);
    assert.equal(state.invites,0);
    assert.deepEqual(state.history,["text"]);
    assert.equal(chat.messages.filter(row=>row.type==="partner_card").length,0);
  }
});

test("repeat requests do not duplicate a pending invitation without an explicit resend",async()=>{
  for(const hero of ["monster","chen"]){
    const {state,chat,send}=phone(hero);
    await send("給我一張附卡嘛");
    const hint=await send("給我一張附卡嘛");
    assert.equal(hint.partnerReply,true);
    assert.match(hint.content,/錢包/);
    assert.equal(state.invites,1);
    assert.deepEqual(state.history,["text","partner_card","text"]);
    const again=await send("請再發一次卡號給我");
    assert.equal(again.type,"partner_card");
    assert.equal(chat.messages.filter(row=>row.type==="partner_card").length,2);
  }
});

test("repeated complaints about spending never trigger a card reply",async()=>{
  for(const hero of ["monster","chen"]){
    const {state,send}=phone(hero,{existingPartner:true});
    for(let i=0;i<2;i++)await send("啊啊啊副卡好讨厌 买什么你都知道");
    assert.equal(state.calls,2);
    assert.deepEqual(state.history,[]);
    assert.equal(state.invites,0);
  }
});
