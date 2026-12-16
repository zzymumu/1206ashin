import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {randomUUID} from "node:crypto";
import worker from "../worker/index.js";
import "../assets/line-affection.js";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const chen=html.includes('data-phone="1206"');
const hero=chen?"chen":"monster",other=chen?"monster":"ashin",A=globalThis.LineAffection;
const initial=chen?{relationship:{status:"朋友",howMet:"同學"}}:{relationship:"friends",playerIdentity:"同學"};
const stage=id=>A.stage({relationship:id});
const owner="player:first";
const user=(id,text="奶茶")=>({id,role:"user",type:"text",roleOwner:owner,time:200,content:text});
const past=n=>Array.from({length:n},(_,i)=>user("past-"+i));
const ask="妳說的奶茶我一直記得。我喜歡妳，妳願意跟我在一起嗎？";
const event={id:"ask",role:"assistant",affectionConfession:true,content:ask};

test("relationship offsets cover both editors and changing the offset does not add credits",()=>{
  for(const [id,n] of Object.entries({strangers:0,acquaintances:5,初次認識:5,friends:20,朋友:20,close_friends:45,
      childhood_friends:55,青梅竹馬:55,crush:65,ambiguous:80,曖昧中:80,exes:30,已分手:30,
      分手後重新聯絡:40,reunion:60,"破鏡重圓／重新認識":60})){
    assert.equal(stage(id).start,n,id);
    assert.equal(stage({status:id}).start,n,id);
  }
  assert.equal(A.stage({relationship:"custom",relationshipCustom:"剛認識"}).start,5);
  for(const name of ["","dating","conflict","long_term","married","custom","其他","已婚","交往中","穩定交往","戀愛中／冷戰","不談戀愛"])
    assert.ok(!stage(name)&&!stage({status:name}),name);
  const state=A.initial(past(10),0);
  assert.equal(A.score(state,5),15);assert.equal(A.score(state,80),90);
  assert.equal(A.score(state,5),15);
});
test("historical delivery and retries count once per real private send",()=>{
  const u=user("1");
  const state=A.initial([u,{...u},user("2"),{...user("3"),type:"sticker",content:""},
    ...["failed","sending","pending"].map(deliveryStatus=>({...user(deliveryStatus),deliveryStatus})),
    {...user("4"),proactiveTest:true},{...user("5"),affectionSent:false},{...user("6"),type:"call"},
    {...user("7"),role:"assistant"},{...user("8"),speakerId:"masa"},
    {...user("9"),type:"image",content:"",deliveryStatus:"read"}],0);
  assert.equal(state.count,4);
  assert.equal(A.credit(state,"new",20),false);
  assert.equal(A.credit(state,"new",20),false);
  assert.equal(state.count,5);
  const old=A.initial(past(135),0);
  assert.equal(A.score(old,20),100);
  assert.equal(old.status,"growing");
  assert.ok(A.credit(old,"next",20));
  assert.equal(A.score(old,20),100);
});
test("only the player's own answer can move a relationship forward",()=>{
  for(const text of ["好啊","我答應你！","好呀，我也喜欢你","那就在一起吧","我願意跟你交往","好，我們在一起吧"])
    assert.equal(A.answer(user("turn",text),event,"ask"),"yes",text);
  for(const text of ["讓我再想想","你是認真的嗎？","如果我說好啊","我不願意","我答應你，但不是現在","她說「好啊」","不行","不要","我也喜歡你，可是先當朋友","好啊，那明天喝奶茶"])
    assert.notEqual(A.answer(user("turn",text),event,"ask"),"yes",text);
  assert.equal(A.answer(user("turn","對不起，我只想當朋友"),event,"ask"),"no");
  assert.equal(A.answer(user("turn","好啊"),{id:"other"},"ask"),"");
  assert.equal(A.answer({...user("turn","我願意"),replyTo:{id:"other"}},event,"ask"),"");
  assert.equal(A.answer(user("turn","我想好了，我愿意跟你在一起"),{id:"later"},"ask"),"yes");
  assert.equal(A.answer({...user("turn","好啊"),type:"image"},event,"ask"),"");
});
test("persona fallback stays in character and prompt routing excludes other surfaces",()=>{
  const body={characterId:hero,lineAffection:"ask",storySettings:initial};
  assert.match(A.prompt(body,hero),chen?/陳信宏/:/溫尚翊/);
  for(const change of [{characterId:other},{groupMode:true},{channelMode:"date"},{voiceReplyMode:true},
    {roleFriendChat:true},{uploadedSimulatorMode:true},{gameShopPay:true},{lineAffection:"arbitrary"},{storySettings:{relationship:"dating"}}]){
    assert.equal(A.prompt({...body,...change},hero),"");
  }
  for(const style of ["new","friends","close","crush","again"]){
    assert.ok(A.proposal(A.fallback(hero,style)),style);
    assert.notEqual(A.fallback("chen",style),A.fallback("monster",style));
  }
  const separate=A.split("好啊\n[[CONFESSION]]我喜歡妳，妳願意跟我在一起嗎？[[LINE_TRANSFER:888]]",s=>s);
  assert.equal(separate.reply,"好啊");assert.ok(!separate.confession);
});
test("Worker uses the existing private request, keeps the extra message out of speech and wallet parsing",async t=>{
  const calls=[];
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async(_,opts)=>{
    const req=JSON.parse(opts.body);calls.push(req);
    const reply=JSON.stringify(req).includes("[[CONFESSION]]")?"好，我記得\n[[CONFESSION]]"+ask:"晚點見";
    return Response.json({choices:[{message:{content:reply},finish_reason:"stop"}]});
  });
  async function send(event){
    const body={characterId:hero,lineAffection:event,storySettings:initial,
      apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      messages:[{role:"user",content:"還記得那杯奶茶嗎"}]};
    const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",
      headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
    const data=await res.json();assert.equal(res.status,200,data.error);return data;
  }
  const normal=await send(undefined);assert.equal(normal.lineConfession,undefined);
  const separate=await send("ask");assert.match(separate.reply,/記得/);assert.doesNotMatch(separate.reply,/CONFESSION|喜歡/);
  assert.equal(separate.lineConfession,ask);assert.equal(separate.transfer,undefined);
  assert.equal((await send("pending")).lineConfession,undefined);
  for(const event of ["again","chance"]){
    const retry=await send(event);
    assert.equal(retry.lineConfession,ask);
    assert.doesNotMatch(retry.reply,/CONFESSION/);
    const prompt=JSON.stringify(calls.at(-1));
    assert.match(prompt,/上回之後/);
    assert.match(prompt,chen?/陳信宏/:/溫尚翊/);
  }
  for(const event of ["later","stop","no"])assert.equal((await send(event)).lineConfession,undefined);
  assert.equal(calls.length,8);
});

function phone(n=79){
  const messages=past(n);
  const storage=new Map(),notices=[],saves=[];
  const story={storySettings:structuredClone(initial)};
  const state={chats:{[hero]:{messages}},storySettings:structuredClone(initial)};
  const context={
    window:{LineAffection:A,addEventListener(){}},document:{hidden:false,addEventListener(){}},
    crypto:{randomUUID},LineAffection:A,StoryPhone:{id:"current",prefix:"phone/",leaving:false},
    LINE_CALL_CHARACTER_ID:hero,LINE_STORY_SAVE_IS_1206:chen,
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},navigator:{},
    lineStore:state,lineCurrentStory:()=>story,lineStorySaveCurrentSettings:()=>chen?story.storySettings:state.storySettings,
    roleKey:()=>hero+":"+context.StoryPhone.id+":"+context.owner,roleCheckScope:k=>assert.equal(k,context.roleKey()),
    rolePlayerScope:()=>context.owner,owner,lineOwnedRows:rows=>rows.filter(m=>m.roleOwner===context.owner&&m.time>context.reset),
    lineStoryMemoryResetAt:()=>context.reset,reset:0,lineProactiveCharacterIsContact:id=>id===hero,
    lineActiveCharacterId:hero,lineHistoryLoaded:true,lineProactiveSending:false,lineCallSending:false,phoneCallMode:"",
    lineStorySaveBusy:false,lineCallActive:false,lineSending:false,activeApp:"home",lineView:"tabs",
    linePushHistoryStorageId:id=>id,linePushStoryId:()=>"current",writeLineHistory:async(id,rows)=>{saves.push(rows.length)},
    saveLineState:async()=>true,saveLineStoryProfiles:()=>true,saveLineMetadata:()=>true,scheduleLineProactiveMessages(){},
    lineShowCharacterMessageNotification:(...args)=>notices.push(args),setTimeout(){return 1},clearTimeout(){},console,
    showToast:msg=>assert.fail(msg)
  };
  const code=html.slice(html.indexOf("  let lineAffectionTimer="),html.indexOf("  async function sendLinePayload("));
  const api=runInNewContext(code+"\n({start:lineAffectionStart,finish:lineAffectionFinish,deliver:lineAffectionDeliver,scope:lineAffectionScope,read:lineAffectionRead})",context);
  const current=()=>api.read(api.scope(hero));
  async function send(text,id=randomUUID(),fail=false,draft=ask){
    const row=user(id,text),turn=api.start(hero,row,{});
    row.deliveryStatus=fail?"failed":"read";messages.push(row);
    if(!fail){messages.push({role:"assistant",roleOwner:owner,time:201,content:"好啊"});await api.finish(turn,row,{reply:"好啊",lineConfession:draft})}
    return turn;
  }
  return {api,current,context,send,messages,notices,saves,storage};
}
test("full old chats wait for a new successful send, then deliver one real LINE message",async()=>{
  const p=phone(145);
  assert.equal(p.current().status,"growing");assert.equal(p.notices.length,0);
  await p.send("未送達","failed",true);assert.equal(p.current().status,"growing");
  const turn=await p.send("謝謝");assert.equal(turn.intent,"ask");
  const id=p.current().messageId;assert.equal(p.current().status,"queued");
  p.context.lineSending=true;await p.api.deliver(turn,id);assert.equal(p.notices.length,0);
  p.context.lineSending=false;
  await Promise.all([p.api.deliver(turn,id),p.api.deliver(turn,id)]);
  assert.equal(p.current().status,"asked");assert.equal(p.notices.length,1);assert.equal(p.saves.length,1);
  assert.equal(p.messages.at(-1).content,ask);assert.equal(p.messages.at(-1).proactiveMessage,true);
  assert.equal(p.messages.at(-1).roleOwner,owner);
  assert.equal((await p.send("讓我再想想")).intent,"wait");
  assert.equal((await p.send("好呀")).intent,"pending");
  assert.equal((await p.send("我願意跟你交往")).intent,"yes");
  assert.equal(p.api.scope(hero),null);
  const settings=p.context.lineStorySaveCurrentSettings();
  if(chen){assert.equal(settings.relationship.status,"交往中");assert.equal(settings.relationship.howMet,"同學")}
  else{assert.equal(settings.relationship,"dating");assert.equal(settings.playerIdentity,"同學")}
});
test("only a delivered acceptance changes the active relationship in subsequent requests",async()=>{
  const p=phone(),turn=await p.send("今天想喝奶茶");
  await p.api.deliver(turn,p.current().messageId);
  const before=p.context.lineStorySaveCurrentSettings();
  await p.send("我願意","failed-answer",true);
  assert.equal(p.current().status,"asked");
  assert.deepEqual(p.context.lineStorySaveCurrentSettings(),initial);
  assert.equal((await p.send("我願意")).intent,"yes");
  const saved=p.context.lineStorySaveCurrentSettings();
  assert.ok(saved.bookEdits[chen?"relationship.status":"relationship"]>0);
  const window={};
  runInNewContext(readFileSync(new URL("../assets/story-book.js",import.meta.url),"utf8"),{window});
  const next=window.StoryBook.forRequest(saved,chen);
  assert.equal(chen?next.relationship.status:next.relationship,chen?"交往中":"dating");
  assert.match(chen?next.storyRules:next.boundaries,/雙方關係/);
  assert.deepEqual(before,initial);
  assert.equal(await p.send("明天見"),null);
  assert.equal(p.notices.length,1);
});

test("isolation, retry deduplication, refusal and a story reset",async()=>{
  const p=phone(78);p.messages.push({...user("foreign"),roleOwner:"player:other"});
  assert.equal(p.api.scope(other),null);assert.equal(p.current().count,78);
  await p.send("嗨","once");await p.send("嗨","once");assert.equal(p.current().count,79);
  const turn=await p.send("成功");const id=p.current().messageId;
  p.context.owner="player:other";assert.equal(p.current().count,1);await p.api.deliver(turn,id);
  p.context.owner=owner;p.context.StoryPhone.id="another";await p.api.deliver(turn,id);assert.equal(p.notices.length,0);
  p.context.StoryPhone.id="current";await p.api.deliver(turn,id);assert.equal(p.notices.length,1);
  assert.equal((await p.send("我只想當朋友")).intent,"no");assert.equal(p.current().status,"declined");
  await p.send("哈哈");await p.api.deliver(turn,id);assert.equal(p.notices.length,1);
  p.context.reset=Date.now()+10;
  assert.equal(p.current().count,0);assert.equal(p.current().status,"growing");
});

test("a pending message cannot be delivered under a new starting relationship or to someone already dating",async()=>{
  const p=phone(),turn=await p.send("我回來了"),id=p.current().messageId;
  const s=p.context.lineStorySaveCurrentSettings();
  s.relationship=chen?{status:"交往中"}:"dating";
  assert.equal(p.api.scope(hero),null);await p.api.deliver(turn,id);assert.equal(p.notices.length,0);
  s.relationship=chen?{status:"初次認識"}:"acquaintances";
  await p.api.deliver(turn,id);assert.equal(p.notices.length,0);
  assert.equal(A.score(p.current(),5),85);
  assert.equal(p.current().status,"growing");
});

const fresh="剛才妳說捨不得鬆手，我連回訊息都緊張了。我還是喜歡妳，這次願意跟我在一起嗎？";
const moment="最近跟你牽手，好像有點捨不得放開";
async function rejected(reply="我拒絕你"){
  const p=phone(),turn=await p.send("明天見");
  await p.api.deliver(turn,p.current().messageId);
  const response=await p.send(reply);
  assert.equal(p.current().status,"declined");
  assert.equal(p.notices.length,1);
  assert.deepEqual(p.context.lineStorySaveCurrentSettings(),initial);
  return {...p,response};
}
async function catchUp(p){
  for(const text of ["早安","睡得好嗎","幫你帶了咖啡"])assert.equal((await p.send(text)).intent,"later");
}
test("a pre-update rejection can be accepted later, but an unrelated yes changes nothing",async()=>{
  const p=await rejected("對不起，我只想當朋友");
  const old=p.current();delete old.refusal;
  p.storage.set(p.api.scope(hero).key,JSON.stringify(old));
  for(const s of ["好啊","好呀，明天見","如果我答應你的告白呢？","他說我們在一起吧","我想好了，我不想跟你在一起"]){
    assert.notEqual((await p.send(s)).intent,"yes");
    assert.equal(p.current().status,"declined");
  }
  await p.send("我答應你的告白","failed",true);
  assert.equal(p.current().status,"declined");
  assert.equal((await p.send("我改變心意了，我答應你了")).intent,"yes");
  assert.equal(p.api.scope(hero),null);
  assert.equal(p.notices.length,1);
  const s=p.context.lineStorySaveCurrentSettings();
  assert.equal(chen?s.relationship.status:s.relationship,chen?"交往中":"dating");
});
test("only a fresh opening after real private exchanges allows an optional second confession",async()=>{
  const p=await rejected();
  const first=p.current().messageId;
  await p.send("我想你","not-sent",true);
  p.messages.push({...user("not-mine"),roleOwner:"player:other"});
  await p.send("嗨","same");await p.send("嗨","same");
  assert.equal((await p.send(moment)).intent,"later");
  assert.equal((await p.send("晚餐想吃什麼")).intent,"later");
  assert.equal((await p.send("她說她好想你")).intent,"later");
  assert.equal((await p.send("我已經有男朋友了")).intent,"later");
  assert.equal((await p.send("我有點後悔拒絕你了",randomUUID(),false,null)).intent,"chance");
  for(const draft of [null,"格式不對",ask]){
    assert.equal((await p.send(moment,randomUUID(),false,draft)).intent,"chance");
    assert.equal(p.current().status,"declined");
  }
  const turn=await p.send(moment,randomUUID(),false,fresh);
  const next=p.current().messageId;
  assert.equal(turn.intent,"chance");assert.notEqual(next,first);
  assert.equal(p.current().status,"queued");assert.equal(p.notices.length,1);
  await p.api.deliver(turn,first);assert.equal(p.notices.length,1);
  await Promise.all([p.api.deliver(turn,next),p.api.deliver(turn,next)]);
  assert.equal(p.notices.length,2);assert.equal(p.messages.at(-1).content,fresh);
  assert.equal(p.messages.at(-1).proactiveMessage,true);
  assert.deepEqual(p.context.lineStorySaveCurrentSettings(),initial);
  p.storage.clear();
  assert.equal(p.current().status,"asked");assert.equal(p.current().messageId,next);
  assert.equal((await p.send("好呀")).intent,"yes");
  assert.equal(p.api.scope(hero),null);
});
test("boundaries pause pursuit, an explicit invitation reopens it, and each refusal stands on its own",async()=>{
  const p=await rejected("請不要再追我了好嗎？");
  assert.equal(p.response.intent,"stop");
  await catchUp(p);
  assert.equal((await p.send(moment)).intent,"later");assert.equal(p.current().status,"declined");
  const retry=await p.send("你可以再跟我告白一次嗎？");
  assert.equal(retry.intent,"again");
  const id=p.current().messageId;
  await p.api.deliver(retry,id);
  assert.notEqual(p.messages.at(-1).content,ask);
  assert.ok(A.proposal(p.messages.at(-1).content));
  assert.equal((await p.send("不用了，我們還是當朋友吧")).intent,"no");
  assert.notEqual(p.api.scope(hero),null);
  assert.equal(p.current().status,"declined");
  assert.equal((await p.send(moment)).intent,"later");
  assert.equal((await p.send("我想好了，我願意跟你在一起")).intent,"yes");
  assert.equal(p.api.scope(hero),null);assert.equal(p.notices.length,2);
});
test("an invitation does not transfer to another player or survive a change of mind in the queue",async()=>{
  for(const answer of ["我願意跟你交往","先不要","別再告白","算了","不要"]){
    const p=await rejected(),first=p.current().messageId;
    const next=await p.send("再表白一次好不好"),id=p.current().messageId;
    assert.equal(next.intent,"again");
    p.context.owner="player:other";await p.api.deliver(next,id);
    assert.equal(p.current().status,"growing");p.context.owner=owner;
    p.context.StoryPhone.id="other";await p.api.deliver(next,id);
    p.context.StoryPhone.id="current";assert.equal(p.current().status,"queued");
    await p.send(answer);await p.api.deliver(next,id);
    assert.equal(p.notices.length,1);
    if(answer.startsWith("我"))assert.equal(p.api.scope(hero),null);
    else{assert.equal(p.current().messageId,first);assert.equal(p.current().status,"declined")}
  }
});
test("reading a second invitation never treats the earlier refusal as its answer",()=>{
  const q={...event,id:"new"};
  const rows=[event,{...user("no"),affectionAnswer:"no"},q];
  assert.equal(A.initial(rows,0).status,"asked");
  assert.equal(A.answer({...user("accept","好啊"),replyTo:{id:"ask"}},q,"new"),"");
  assert.equal(A.answer({...user("accept","好啊"),replyTo:{id:"new"}},event,"new"),"yes");
  for(const value of ["我答應你的告白","我想好了，我愿意跟你在一起","我接受你上次的告白","上次的告白，我答應了","我后悔了，我们在一起吧","我反悔了，我願意","那天拒絕你我後悔了，我們在一起吧"])
    assert.equal(A.afterRefusal(user("ok",value),rows,"new"),"yes",value);
  for(const value of ["我不要你再表白","你不要再跟我告白了","别再追我了","如果你再告白一次呢","你可以再跟她告白一次嗎","「再告白一次」"])
    assert.ok(!A.canPropose(A.afterRefusal(user("no",value),rows,"new")),value);
});

test("switching the starting relationship drops a queued second question without undoing the refusal",async()=>{
  const p=await rejected(),first=p.current().messageId;
  const retry=await p.send("你可以再跟我告白一次嗎"),id=p.current().messageId;
  p.context.lineStorySaveCurrentSettings().relationship=chen?{status:"曖昧中"}:"ambiguous";
  await p.api.deliver(retry,id);
  assert.equal(p.notices.length,1);
  assert.equal(p.current().status,"declined");assert.equal(p.current().messageId,first);
  assert.equal((await p.send("好呀")).intent,"later");
  assert.equal(A.afterRefusal({...user("ok","好呀"),replyTo:{id:first}},p.messages,first),"yes");
});
