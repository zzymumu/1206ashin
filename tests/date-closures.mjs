import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import worker from "../worker/index.js";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const lead=html.includes('data-phone="1128"')?"monster":"chen";
const player="player:alice";
const sceneSummary="她明天有事，兩人取消了去海邊的約定。";
const prior={nextTime:"明天七點去海邊",unresolved:"還不知道她是否願意去",jealousy:"有點吃醋",bond:"朋友"};

function phone(){
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const context={localStorage,rolePlayerScope:()=>player,lineStoryStorageKey:key=>key+"::story::a",
    lineOwnedScopes:()=>[player,"guest:old"],lineOwnsExperience:id=>id===undefined||[player,"guest:old"].includes(id),
    LINE_CHARACTERS:[{id:lead,name:"主角"},{id:"masa",name:"瑪莎"}],lineStoryMemoryResetAt:()=>0,
    getLineDeviceDateTime:()=>({}),showToast:assert.fail,dateScene:null};
  const api=runInNewContext([
    html.match(/  function lineMaydayCharacterId[^\n]+/)[0],
    html.slice(html.indexOf("  function dateBaseKey()"),html.indexOf("  function renderDateApp()")),
    "({key:dateStorageKey(),legacy:dateRelationshipMemoryKey(dateBaseKey()),save:saveDateRelationshipUpdates,",
    "state:readDateRelationshipMemory,payload:buildDateRelationshipMemoryPayload,archive:archiveDateScene,recall:buildDateMemoryRecallContext})"
  ].join("\n"),context);
  const scene={key:api.key,roleOwner:player,ids:[lead],id:lead,createdAt:10,place:"咖啡館",turns:[]};
  const update=fields=>api.save(scene,{characters:[{characterId:lead,...fields}]});
  const current=()=>api.payload(api.key,[lead],{createdAt:20}).characters[0];
  return {api,scene,localStorage,update,current};
}

test("a clear-only update survives the worker, retires the active plan in LINE and keeps historical facts",async t=>{
  let prompt="";
  t.mock.method(globalThis,"fetch",async(_,options)=>{
    prompt=JSON.parse(options.body).messages[0].content;
    const result={paragraphs:Array.from({length:8},(_,i)=>({kind:"narration",text:
      "第"+i+"次廣播響起。"+ "玻璃窗映出靠在牆邊的傘，咖啡還冒著熱氣，兩人已經取消了明天去海邊的行程。".repeat(2)})),
      relationshipUpdates:{sceneSummary,characters:[
        {characterId:lead,clearFields:["nextTime","unresolved","bond","jealousy","nextTime","memories","__proto__"]},
        {characterId:"masa",clearFields:["nextTime"]},{characterId:lead,clearFields:"nextTime"}
      ]}};
    return Response.json({choices:[{message:{content:JSON.stringify(result)},finish_reason:"stop"}]});
  });
  const payload={apiConfig:{provider:"custom",model:"offline",apiKey:"offline",baseUrl:"https://relay.example.com/v1"},
    channelMode:"date",characterId:lead,datePlace:"咖啡館",dateParticipants:[lead],dateWriting:{style:"quiet",length:"short"},
    messages:[{role:"user",content:"明天沒空，我們取消吧。"}],storySettings:{outputMode:"story",interactionMode:"story"}};
  const response=await worker.fetch(new Request("https://offline.invalid/chat",{method:"POST",
    headers:{"Content-Type":"application/json",Origin:"https://zzymumu.github.io"},body:JSON.stringify(payload)}),{});
  const result=await response.json();
  assert.equal(response.status,200,result.error);
  assert.match(prompt,/clearFields/);
  assert.equal(result.relationshipUpdates.characters.length,1);
  assert.deepEqual(result.relationshipUpdates.characters[0].clearFields,["unresolved","nextTime","jealousy"]);
  const {api,scene,update,current}=phone();
  update({...prior,notableMemory:"她喝黑咖啡"});
  update({nextTime:"",unresolved:"",jealousy:""});
  assert.equal(current().nextTime,prior.nextTime);
  scene.turns.push({role:"assistant",content:result.reply,summary:sceneSummary});
  api.save(scene,result.relationshipUpdates);
  const record=api.archive(scene);
  for(const field of ["nextTime","unresolved","jealousy"]){
    assert.equal(current()[field],"");
    assert.ok(!(field in record.linePersonal[lead]));
  }
  assert.equal(current().bond,"朋友");
  assert.equal(current().memories[0].text,"她喝黑咖啡");
  const line=api.recall(lead,false,"海邊",false);
  assert.match(line,/取消了去海邊/);
  assert.doesNotMatch(line,/你當時的打算|還不知道她是否願意去/);
  assert.doesNotMatch(api.state(api.key).characters[lead].lineDates[0].summary,/你當時的打算/);
});

test("an explicit closure masks inherited state without modifying the old slot, and a new date wins",()=>{
  const {api,scene,localStorage,update,current}=phone();
  const legacy=JSON.stringify({characters:{[lead]:prior}});
  localStorage.setItem(api.legacy,legacy);
  assert.equal(current().nextTime,prior.nextTime);
  api.save({...scene,roleOwner:"player:bob"},{characters:[{characterId:lead,clearFields:["nextTime"]}]});
  assert.equal(current().nextTime,prior.nextTime);
  update({clearFields:["nextTime","bond","unresolved"],unresolved:"忘了問她的生日"});
  assert.equal(current().nextTime,"");
  assert.equal(current().unresolved,"忘了問她的生日");
  assert.equal(current().bond,"朋友");
  update({clearFields:["nextTime"],nextTime:"改到星期天"});
  assert.equal(current().nextTime,"改到星期天");
  assert.equal(localStorage.getItem(api.legacy),legacy);
});

test("a group can close its own plans without wiping an unseen private plan",()=>{
  const {api,scene,update,current}=phone();
  update(prior);
  const group={...scene,ids:[lead,"masa"],linePersonal:{},createdAt:15};
  const cancel=()=>api.save(group,{characters:[{characterId:lead,clearFields:["nextTime","unresolved"]}]});
  cancel();
  assert.equal(current().nextTime,prior.nextTime);
  api.save(group,{characters:[{characterId:lead,nextTime:"大家去夜市"}]});
  cancel();
  assert.equal(group.linePersonal[lead].nextTime,undefined);
  assert.equal(current().nextTime,prior.nextTime);
  assert.equal(current().unresolved,prior.unresolved);
  assert.equal(api.payload(api.key,group.ids,group).characters.length,0);
});

test("each group keeps its own pending plans without replacing one-on-one promises",()=>{
  const {api,scene,update,current}=phone();
  update(prior);
  const group={...scene,ids:[lead,"masa"],linePersonal:{},createdAt:15,
    turns:[{role:"assistant",content:"大家討論要不要去夜市。"}]};
  api.save(group,{characters:[{characterId:lead,nextTime:"大家去夜市",unresolved:"小吃還沒選好",jealousy:"在意瑪莎"},
    {characterId:"masa",nextTime:"下次介紹一間店"}]});
  assert.equal(current().nextTime,prior.nextTime);
  assert.equal(current().unresolved,prior.unresolved);
  assert.equal(current().jealousy,prior.jealousy);
  const record=api.archive(group);
  assert.equal(record.linePersonal[lead].nextTime,"大家去夜市");
  assert.match(api.recall(lead,false,"夜市",false),/大家去夜市/);
  assert.doesNotMatch(api.recall(lead,false,"夜市",false),/介紹一間店/);
  assert.doesNotMatch(api.recall("masa",false,"夜市",false),/大家去夜市|小吃還沒選好/);
  assert.doesNotMatch(api.recall("group",true,"夜市",false,group.ids),/大家去夜市|小吃還沒選好|介紹一間店/);
  const next={...group,createdAt:16,archiveId:"other",linePersonal:{},turns:[]};
  api.save(next,{characters:[{characterId:lead,clearFields:["nextTime","unresolved","jealousy"]}]});
  assert.equal(current().nextTime,prior.nextTime);
  assert.equal(record.linePersonal[lead].nextTime,"大家去夜市");
});

test("archiving cannot turn a mixed-player visit or personal note into a current player's LINE memory",()=>{
  const {api,scene}=phone();
  scene.turns=[{role:"assistant",content:"這是別人的約會",roleOwner:"player:bob"}];
  assert.equal(api.archive(scene),null);
  scene.turns=[{role:"assistant",content:"一起去公園。"}];
  scene.linePersonal={[lead]:{roleOwner:"player:bob",notes:["另一位玩家的心事"],nextTime:"舊帳號的約定"}};
  const record=api.archive(scene);
  assert.match(JSON.stringify(record),/一起去公園/);
  assert.doesNotMatch(JSON.stringify([record,api.state(scene.key)]),/別人的約會|另一位玩家的心事|舊帳號的約定/);
});
