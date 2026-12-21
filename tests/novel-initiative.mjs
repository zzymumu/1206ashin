import test from "node:test";
import assert from "node:assert/strict";
import {novelTurn} from "../worker/novel-simulator.js";

const initial={script:"追查舊戲院最後一場的底片。",mode:"off",turn:0,memoryInterval:10,
  writing:{words:60},storyControl:{initiative:"balanced"}};
const options=["我到後台查看","我打電話給站長","我打開箱子"];
const basis="阿言把最後一把鑰匙壓在帳本底下";
const role={who:"阿言",basis,relation:"開始相信妳沒有洩漏地址",want:"獨自去找走失的放映師",thread:"阿言的放映師",view:"scene"};
const open={key:"阿言・放映師",fact:"聯絡不上放映師",knownBy:"阿言接到電話",status:"open"};
const first={scene:basis+"。售票口還排著十幾個人，沒有人知道放映室出了什麼事。\n「那個人一直沒來。」阿言放下電話，朝二樓看了一眼。",choices:options,changes:[open],castUpdates:[role]};
const next={scene:"一聲短促的汽笛隔著玻璃傳來，售票口那排人循聲望去。阿言掀開布簾，放映師頭髮溼透，喘著氣把一捆接好的膠卷擱上窗臺。",choices:options};
const closure={key:"阿言放映師",fact:"放映師剛剛到場",knownBy:"阿言親眼目睹",status:"closed"};
const follow=(castState,more={})=>({...initial,turn:1,action:"繼續",recent:[{scene:first.scene}],castState,
  storyMemory:{threads:[{...open,n:1}]},...more});
async function invoke(packet,...replies){
  const calls=[];
  const result=await novelTurn(packet,async messages=>{
    const reply=replies[calls.length];
    const [prefix,body]=messages[1].content.split("本局進度與行動\n");
    calls.push({system:messages[0].content,prefix,state:JSON.parse(body)});
    return Response.json({choices:[{message:{content:JSON.stringify(reply)},finish_reason:"stop"}]});
  },s=>s,(body,status)=>({body,status}));
  assert.equal(result.status,200,result.body.error);
  assert.equal(calls.length,replies.length);
  return {chapter:result.body.chapter,calls,...calls[0]};
}
function builtIn(book){
  const cards={};
  for(const f of globalThis.NovelBooks.fields(book))cards[f.key]=f.options?.[0]||(f.name.startsWith("年齡")?"28":"旅人");
  return {...initial,book,cards,stats:globalThis.NovelBooks.initial(book,cards.g1f0)};
}

test("only witnessed changes enter a new cast snapshot, and closed business cannot drive another chapter",async()=>{
  const {chapter,system,state}=await invoke({...initial,castState:{through:0,people:[role]}},{...first,castUpdates:[
    {...role,unrelated:"局外資料",n:44}, {...role,who:"阿文"}, {...role,basis:options[0]}
  ]});
  assert.equal(state.castState,undefined);
  assert.match(system,/不代答/);
  assert.deepEqual(chapter.castState,{through:1,people:[{...role,n:1}]});
  const out=await invoke(follow(chapter.castState,{storyControl:{initiative:"active"}}),{...next,changes:[closure]});
  assert.deepEqual(out.state.storyControl,{initiative:"active"});
  assert.doesNotMatch(out.system,/lead 為 true|privateReplies/);
  assert.deepEqual(out.state.beatFocus.scene,{who:"阿言",thread:open.key});
  assert.equal(out.state.castState.people[0].want,role.want);
  assert.equal(out.chapter.castState.people[0].want,undefined);
  assert.equal(out.chapter.castState.people[0].thread,undefined);
  assert.equal(out.chapter.castState.people[0].relation,role.relation);
  assert.equal(out.chapter.castState.through,2);
  assert.equal(chapter.castState.people[0].want,role.want);
  const cancelled=await invoke(follow(chapter.castState),{...next,castUpdates:[
    {who:"阿言",basis:"阿言掀開布簾",closed:true}
  ]});
  assert.equal(cancelled.chapter.castState,undefined);
});

test("legacy decisions, old receipts and discarded drafts cannot supply current motives",async()=>{
  const discarded={...role,want:"廢稿的答案"};
  const out=await invoke(initial,{scene:"片段",choices:options,castUpdates:[discarded]},first);
  assert.doesNotMatch(JSON.stringify([out.calls,out.chapter]),/廢稿的答案/);
  const prior=out.chapter.castState;
  for(const castState of [null,[],{through:4,people:prior.people},{through:1,people:[null,4,{...role,n:0},{...role,n:3}]},
    {through:1,people:{unrelated:"無效"}}]){
    const retry=await invoke(follow(castState,{rewrite:2}),next);
    assert.equal(retry.state.castState,undefined);
    assert.equal(retry.chapter.castState,undefined);
    assert.deepEqual(retry.state.beatFocus,{scene:{thread:open.key}});
  }
  const legacy=await invoke(follow(prior,{storyControl:undefined,mail:[{app:"Instagram",sender:"阿文",original:"局外資料"}]}),next);
  assert.doesNotMatch(JSON.stringify(legacy),/castState|局外資料/);
});

test("old open matters are focused by the current choice and scene, never a closed key or an unselected option",async()=>{
  const ticket={key:"半張電影票",status:"open",fact:"時間對不上",knownBy:"阿言"};
  const base=follow(undefined,{action:"拿出电影票",turn:8,storyMemory:{threads:[{n:4,...ticket},{n:7,...open}]}});
  const out=await invoke(base,next);
  assert.equal(out.state.beatFocus.scene.thread,ticket.key);
  base.storyMemory.threads.push({n:8,...ticket,status:"closed"},{n:8,...closure});
  const closed=await invoke(base,next);
  assert.equal(closed.state.beatFocus,undefined);
  assert.equal(closed.state.handoff.end,first.scene);
});

test("named evidence cannot come from the bystander, a missing actor or a cut-off object",async()=>{
  const other="小安把機票藏進手提箱";
  const scene="阿言沒有來。"+other+"。小安追問阿言是否知道訂票的日期，辦事處早已經把行李送到月臺，站務員在遠處搖頭。";
  const rows=[other,"阿言沒有來","阿言是否知道訂票的日期"].map(basis=>({...role,basis}));
  const bad=await invoke(initial,{...first,scene,castUpdates:rows});
  assert.equal(bad.chapter.castState,undefined);
  const old=await invoke(follow({through:1,people:[{...role,n:1,basis:other}]}),next);
  assert.equal(old.state.castState,undefined);
  const cancelled=await invoke(follow({through:1,people:[{...role,n:1}]}),
    {...next,castUpdates:[{...role,closed:true,basis:"阿言掀開布簾"}]});
  assert.equal(cancelled.chapter.castState,undefined);
});

test("a new open matter is not permission to assign another actor a secret",async()=>{
  const other={...open,key:"小安的秘密",n:1};
  const storyControl={initiative:"active"};
  for(const knownBy of ["小安","小安知道，阿言不知道","小安還沒有告訴阿言","阿言仍不知情","知情者未明"]){
    const threads=[{...other,knownBy}];
    const prior={through:1,people:[{...role,n:1,thread:other.key}]};
    const out=await invoke(follow(prior,{action:"我問阿言",storyControl,storyMemory:{threads}}),next);
    assert.deepEqual(out.state.beatFocus,{scene:{who:"阿言"}},knownBy);
    const [p]=out.state.castState.people;
    assert.equal(p.want,undefined);
    assert.equal(p.thread,undefined);
    assert.equal(p.relation,role.relation);
    const update=await invoke(initial,{...first,changes:threads,castUpdates:[{...role,thread:other.key}]});
    assert.equal(update.chapter.castState.people[0].want,undefined);
  }
  const uninvolved=await invoke(follow(undefined,{storyControl,storyMemory:{threads:[{...other,knownBy:"小安"}]}}),next);
  assert.equal(uninvolved.state.beatFocus,undefined);
  const left=await invoke(follow(undefined,{recent:[{scene:"阿言拿起雨傘，走出戲院。阿言已經離開。"}]}),next);
  assert.equal(left.state.beatFocus,undefined);
  const otherTarget=await invoke(follow(undefined,{action:"我去問站長，放映師回來了嗎？"}),next);
  assert.equal(otherTarget.state.beatFocus,undefined);
  const shared=await invoke(follow({through:1,people:[{...role,n:1}]},{action:"我問阿言",storyControl,
    storyMemory:{threads:[{...open,n:1,knownBy:"小安、阿言都看過收據"}]}}),next);
  assert.deepEqual(shared.state.beatFocus.scene,{who:"阿言",thread:open.key});
});

test("the addressee outranks a negated contact, a departed actor and an unrelated plan",async()=>{
  const cast={through:1,people:[
    {who:"小安",basis:"小安把機票藏進手提箱",view:"scene",n:1,want:"到樓下幫忙"},
    {...role,n:1,want:"",thread:""}
  ]};
  const storyMemory={threads:[]};
  const select=async(action,scene=first.scene)=>(await invoke(follow(cast,{action,storyMemory,
    storyControl:{initiative:"active"},recent:[{scene}]}),next)).state.beatFocus;
  for(const action of ["我沒有聯絡小安，直接把鑰匙交給阿言","我不问小安，改去找阿言","不要叫小安；我問阿言"]){
    assert.deepEqual(await select(action),{scene:{who:"阿言"}});
  }
  for(const action of ["沒有聯絡小安","我改問站長","我先問阿言，改去問站長","我自己走到後台","我不想找阿言"]){
    assert.equal(await select(action),undefined,action);
  }
  assert.equal(await select("繼續","小安敲了敲桌子。小安已經離開。"),undefined);
});

test("directing stays behind the scenes, handles malformed fields and never preempts a player's action",async()=>{
  const object={...role,n:1,extra:"UNRELATED_CHANNEL_21"};
  const storyControl={initiative:"active",direction:"前".repeat(420),anchors:"後".repeat(815),lead:false,extra:"UNRELATED_CHANNEL_21"};
  const x=await invoke(follow({through:1,people:[object]},{action:"我把報紙遞給阿言",storyControl}),next);
  assert.deepEqual(x.state.storyControl,{initiative:"active",direction:"前".repeat(400),anchors:"後".repeat(800)});
  assert.equal(x.state.action,"我把報紙遞給阿言");
  const y=await invoke(follow(undefined,{storyControl:{initiative:"UNRELATED_CHANNEL_21",direction:{},anchors:[],lead:1}}),next);
  assert.deepEqual(y.state.storyControl,{initiative:"balanced"});
  assert.equal(x.system,y.system);assert.equal(x.prefix,y.prefix);
  assert.doesNotMatch(JSON.stringify(x),/UNRELATED_CHANNEL_21/);
  for(const packet of [{...initial,storyControl},follow(undefined,{storyControl,jumpTo:"隔天"})]){
    assert.equal((await invoke(packet,next)).state.storyControl.lead,undefined);
  }
});

test("bounded, dated records forget transient intentions first and never carry invisible future or bonus views",async()=>{
  const roleAt=n=>({...role,n,thread:""});
  for(const [turn,kept] of [[4,true],[5,false],[13,false]]){
    const out=await invoke(follow({through:turn,people:[roleAt(1)]},{turn}),next);
    assert.equal(!!out.state.castState?.people[0]?.want,kept);
    assert.equal(!!out.state.castState?.people[0]?.relation,turn<=12);
  }
  const view={date:"2026-12-14",time:"17:00",place:"街口",text:first.scene};
  const views={future:{...view,date:"2031-12-14",text:"滿天星子倒映在草原上的清澈湖水裡。"},man:view,woman:{...view,text:"售票的阿姨把場次表攤在妳面前。"},bonus:view};
  const y=await invoke(builtIn("years"),{views,choices:options,changes:[open],
    castUpdates:["man","woman","future"].map(view=>({...role,view}))});
  assert.deepEqual(y.chapter.castState.people.map(p=>p.view),["man"]);
  const out=await invoke({...builtIn("years"),turn:1,recent:[{scene:y.chapter.scene}],action:"我叫阿言",
    storyMemory:{threads:[{n:1,...open}]},castState:y.chapter.castState,progress:y.chapter.progress},
    {views:{man:{...view,text:next.scene},woman:{...view,text:"阿姨指著倒數第二排的空位說只剩這個。"}},choices:options});
  assert.equal(out.state.beatFocus?.woman,undefined);
  assert.equal(out.state.beatFocus.man.who,"阿言");
});

test("an unexposed intention in a ten-chapter summary is withheld, including after closure",async()=>{
  const previous={through:9,people:[{...role,n:9}]};
  const packet=follow(previous,{turn:9});
  const summary="戲院門前有十幾個人在排隊，放映師趕回來了，接好的膠卷就放在窗臺。";
  const safe=await invoke(packet,{...next,summary,changes:[closure]});
  assert.equal(safe.chapter.summary,summary);
  const leak=await invoke(packet,{...next,summary:summary+role.want,changes:[closure]});
  assert.equal(leak.chapter.summary,undefined);
  assert.equal(leak.chapter.scene,next.scene);
  for(const hidden of ["要偷票根","秘密會面"]){
    const guard=await invoke({...packet,storyControl:{direction:"本章：秘密会面"}},
      {...next,summary:summary+hidden,castUpdates:[{...role,basis:"阿言掀開布簾",want:"要偷票根"}]});
    assert.equal(guard.chapter.summary,undefined);
  }
});

test("a custom-story message belongs to this run, channel and recipient only",async()=>{
  const message={sender:"阿言",app:"Instagram",original:"看得到招牌嗎？",self:false,view:"scene"};
  const invalid=[{...message,app:"UNRELATED_CHANNEL_21"},{...message,view:"future",original:"UNRELATED_CHANNEL_21"},{...message,self:true,original:"代答"}];
  invalid.push({...message,status:"已撤回"},{...message,hidden:true},{...message,deleted:true});
  const out=await invoke(initial,{...first,mail:[message,...invalid]});
  assert.equal(out.chapter.mail.length,1);
  const action="我看著門外的招牌";
  const packet=follow(out.chapter.castState,{action,mail:[...out.chapter.mail,...invalid.slice(0,2)]});
  const read=await invoke(packet,{...next,mail:[{...message,self:true,original:"門口見"}]});
  assert.equal(read.state.action,action);
  assert.equal(read.state.privateReplies,undefined);
  assert.deepEqual(read.state.mail.map(m=>m.text),[message.original]);
  assert.doesNotMatch(JSON.stringify(read),/UNRELATED_CHANNEL_21/);
  assert.equal(read.chapter.mail,undefined);
  const empty=await invoke({...initial,mail:[message]},next);
  assert.equal(empty.state.mail,undefined);
});

test("legacy references remain readable as history only, without resending or replacing a player action",async()=>{
  const old="【劇中私訊｜第1章第1則｜KakaoTalk｜阿言】回覆「到哪了？」：門口見";
  const bubble={sender:"阿言",app:"KakaoTalk",original:"到哪了？",view:"scene"};
  for(const base of [initial,builtIn("marriage")]){
    const packet={...base,turn:1,action:"我把車票收進口袋",recent:[{scene:first.scene,action:old}],progress:{step:"free"},
      mail:[bubble,{...bubble,app:"Instagram"}],storyMemory:{recall:[{n:1,text:"玩家行動　"+old}]}};
    const before=structuredClone(packet);
    const out=await invoke(packet,{...next,mail:[
      {...bubble,original:"到門口了"},{...bubble,app:"Instagram",original:"照片已收到"}
    ]});
    assert.doesNotMatch(JSON.stringify(out),/KakaoTalk/);
    assert.equal(out.state.action,packet.action);
    assert.equal(out.state.recent[0].action,old.replace("KakaoTalk","LINE"));
    assert.equal(out.state.privateReplies,undefined);
    assert.equal(out.state.continuation.private,undefined);
    assert.deepEqual(out.state.mail.map(m=>m.app),["LINE","Instagram"]);
    assert.deepEqual(out.chapter.mail.map(m=>m.app),["LINE","Instagram"]);
    assert.deepEqual(packet,before);
  }
});
