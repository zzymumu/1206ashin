import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const page=read("index.html"),ashin=page.includes('data-phone="1206"')?"chen":"ashin";
const fn=name=>{
  const start=page.indexOf("  function "+name+"(");
  assert.notEqual(start,-1,name);
  return page.slice(start,page.indexOf("\n  }",start)+4);
};
const section=(from,to)=>{
  const start=page.indexOf(from),end=page.indexOf(to,start);
  assert.ok(start>=0&&end>start,from);
  return page.slice(start,end);
};
function setup(){
  const people=[{id:"monster",name:"怪獸"},{id:ashin,name:"阿信"}];
  const env={
    LINE_GROUP_MEMBERS:[{id:"monster"},{id:"ashin"}],LINE_CHARACTERS:people,
    localStorage:{getItem:()=>null},lineOwnedRows:r=>r,lineStoryMemoryResetAt:()=>0,roleKey:()=>"me",roleCheckScope(){},
    lineStore:{chats:{}},lineDisplayNameFor:String,lineCanonicalCharacterNameFor:String,lineUsageScope:()=>({}),
    lineSettingsForChat:()=>({}),lineCurrentStorySettings:()=>({}),stripLineStickerEcho:x=>x,isLineVoiceScaffoldMessage:()=>false,isLineInternalScaffoldMessage:()=>false,
    dateStorageKey:()=>"save1",currentDateForRecall:()=>null,rolePlayerScope:()=>"me",lineOwnsExperience:s=>s==="me",
    lineMaydayCharacterId:id=>id==="ashin"?ashin:id,readDateRelationshipMemory:()=>({characters:{}}),
    readDateHistoryRecords:()=>env.records
  };
  env.window=env;
  runInNewContext([
    read("assets/line-memory.js"),read("assets/line-memory-view.js"),
    section("  const roleCanonicalId=","  function roleUniqueMessages("),
    section("  const lineRecallVariants=","  function buildLineCallMemoryContext("),
    fn("normalizeLineGroupMessages"),fn("lineGroupRowsForMember"),fn("lineBandPromptRows"),
    fn("buildLineGroupSharedContext"),fn("buildLineCrossSurfaceMemoryContext"),fn("lineMemoryParts"),
    ashin==="chen"?"":fn("lineGroupPromptMessageText"),
    fn("lineRecallRoom"),fn("lineRecallForPrompt"),fn("buildLineHistoryRecallContext"),
    fn("dateRecordTimeLabel"),fn("dateRecordParticipantIds")
  ].join("\n"),env);
  return env;
}
test("visibility survives group reload, raw prompts, per-actor recall, and malformed visibility",()=>{
  const c=setup();
  const rows=c.lineGroupMessages=c.normalizeLineGroupMessages(["全員","阿信限定","怪獸限定","拒絕","無效"].map((content,i)=>({
    content,role:"user",time:i+1,visibleTo:[undefined,["chen"],["monster"],[],null][i]
  })));
  assert.equal(rows.length,5);
  assert.deepEqual(Array.from(c.lineGroupRowsForMember(ashin),r=>r.content),["全員","阿信限定"]);
  assert.deepEqual(Array.from(c.lineBandPromptRows(rows),r=>r.content),["全員"]);
  const band=c.lineRecallForPrompt("band","mayday",rows,"還記得嗎");
  assert.deepEqual(Array.from(band.rows,r=>r.content),["全員"]);
  const dm=c.lineRecallForPrompt("dm","monster",rows,"還記得嗎");
  assert.deepEqual(Array.from(dm.rows,r=>r.content),["全員","怪獸限定"]);
});
test("LINE retrieves a paraphrased earlier outing and its changed date, excluding other audiences",()=>{
  const c=setup();
  const date=(n,ids,content,extra={})=>({ids,archiveId:String(n),key:"save1",roleOwner:"me",endedAt:n*10000,
    place:"臺北",turns:[{role:"assistant",content}],...extra});
  c.records=[date(1,["monster"],"窗".repeat(1000)+"巷口的麵店改到星期日。"+"雨".repeat(1050)),
    date(2,["monster"],"另一個存檔在麵店",{key:"save2"}),date(3,["monster"],"別人的麵店",{roleOwner:"else"}),
    date(4,[ashin],"阿信私下的麵店"),date(5,["monster",ashin],"兩人一起看電影",{
      linePersonal:{monster:{feeling:"怪獸心事"}},turns:[{role:"assistant",content:"兩人一起看電影",summary:"舊版私事",privateSummary:true}]})];
  const query="上回那家小馆子呢？";
  const solo=c.buildDateMemoryRecallContext("monster",false,query);
  assert.match(solo,/巷口的麵店改到星期日/);
  assert.doesNotMatch(solo,/另一個存檔|別人的麵店|阿信私下|舊版私事/);
  const group=c.buildDateMemoryRecallContext("group",true,query,false,["monster",ashin]);
  assert.match(group,/一起看電影/);
  assert.doesNotMatch(group,/麵店|怪獸心事|舊版私事/);
});
test("older undigested messages are matched by subject, omitting recalled text",()=>{
  const c=setup();
  const rows=["好呀","巷口麵店","改到星期日","撤回的麵店",...Array.from({length:628},(_,i)=>"日常"+i)].map((content,i)=>({
    role:i%2?"user":"assistant",content,time:i+1,recalled:i===3
  }));
  const recall=c.buildLineHistoryRecallContext(rows,"上回那家小馆子？","私訊","怪獸",600);
  assert.match(recall,/巷口麵店/);assert.match(recall,/改到星期日/);assert.doesNotMatch(recall,/撤回的麵店/);
});
test("provider-reported totals are weighted and scoped; no guess without usage",()=>{
  const meter=setup().LineMemoryView;
  for(const entry of [undefined,{hit:null,miss:5},{hit:2,miss:-1},{hit:0,miss:0}])meter.record("a",entry);
  assert.equal(meter.usage("a"),"");
  meter.record("a",{hit:800,miss:200});meter.record("a",{hit:0,miss:1000});
  assert.match(meter.usage("a"),/40.0%/);
  assert.equal(meter.usage("b"),"");meter.clearUsage();assert.equal(meter.usage("a"),"");
});

test("LINE preserves the next chapter's correction across a short continue action",()=>{
  const c=setup();
  c.records=[{archiveId:"a",ids:["monster"],key:"save1",roleOwner:"me",endedAt:1000,place:"書店",
    turns:["約好明晚去灰鯨麵店。","繼續","雨".repeat(1100)+"後來改到週日中午。"+"海".repeat(900),
           "走吧","沿街逛了逛","回家","搭車離開"].map((content,i)=>({role:i%2?"user":"assistant",content}))}];
  const recall=c.buildDateMemoryRecallContext("monster",false,"那家小馆子呢？");
  assert.match(recall,/灰鯨麵店[\s\S]*改到週日中午/);
});

test("band persistence keeps the archive and never resurrects withdrawn or unsent rows",()=>{
  const c=setup();
  const rows=Array.from({length:655},(_,i)=>({role:"user",id:"g"+i,time:i+1,
    content:i?"近況"+i:"書店那把藍色雨傘"}));
  for(const status of ["withdrawn","unsent","recalled","deleted"])rows.push({...rows[0],content:status,[status]:true});
  const saved=c.normalizeLineGroupMessages(rows);
  assert.equal(saved.length,655);
  const restored=c.normalizeLineGroupMessages(JSON.parse(JSON.stringify(saved)));
  assert.equal(restored.length,655);
  assert.equal(restored[0].id,"g0");
  c.lineGroupMessages=restored;
  assert.match(c.buildLineHistoryRecallContext(c.lineGroupRowsForMember(ashin),"蓝色雨伞","群聊","團員"),/書店那把藍色雨傘/);
  const row={role:"user",time:700,content:"尚未送達"};
  c.lineGroupMessages.push({...row,lineQueued:true},...["pending","sending","failed","reply-failed"].map(deliveryStatus=>({...row,deliveryStatus})),
    ...["unsent","deleted","withdrawn","recalled"].map(key=>({...row,[key]:true})));
  assert.equal(c.lineGroupRowsForMember(ashin).length,655);
  assert.equal(c.lineGroupRowsForMember("stranger").length,0);
});

test("a validated band digest follows the player to a DM and disappears when its source or owner changes",async()=>{
  const c=setup(),store=new Map();
  Object.assign(c,{setTimeout,clearTimeout,AbortController,lineGroupMemberName:String,lineCanonicalGroupMemberName:String,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
  const rows=Array.from({length:32},(_,i)=>({id:"g"+i,time:i+1,role:"user",content:"練團結束"+i}));
  rows.push({role:"user",time:35,content:"只有團長知道",visibleTo:["monster"]});
  c.lineGroupMessages=c.normalizeLineGroupMessages(rows);
  const room=c.lineRecallRoom("band","mayday");
  room.request=async data=>{
    assert.ok(!JSON.stringify(data).includes("只有團長知道"));
    return {ok:true,memories:[{kind:"closed",refs:[0],text:"公園的約定改到週日中午"}]};
  };
  assert.equal(await c.LineMemory.digest(room),1);
  c.lineGroupMessages=c.normalizeLineGroupMessages([...c.lineGroupMessages,...Array.from({length:680},
    (_,i)=>({id:"n"+i,time:50+i,role:"user",content:"後來的對話"+i}))]);
  const group=()=>c.buildLineGroupSharedContext("公園的約定",ashin);
  const text=group();
  assert.match(text,/五月天群聊摘要.*\n.*改到週日中午/);
  assert.match(text,/後來的對話679/);
  assert.doesNotMatch(text,/只有團長知道|本聊天室記憶/);
  assert.ok(text.length<=(ashin==="chen"?4500:6000));
  c.roleKey=()=>"someone-else";
  assert.doesNotMatch(group(),/改到週日中午/);
  c.roleKey=()=>"me";
  c.lineGroupMessages[0].visibleTo=["monster"];
  assert.doesNotMatch(group(),/改到週日中午/);
  assert.doesNotMatch(c.buildLineGroupSharedContext("公園的約定","monster"),/改到週日中午/);
});

test("continuity has a protected first block, avoids duplicate excerpts and remains private on solo dates",()=>{
  const c=setup(),scopes=[],handoff="2027-01-01 12:30 五月天群聊｜玩家：新年禮物在門口";
  c.lineGroupMessages=[{role:"user",content:"新年禮物在門口"},{role:"user",content:"門牌是十號"}];
  Object.assign(c,{
    lineWitnessContext(id,query,opts){
      scopes.push([id,opts.room,opts.includeActive]);
      return {text:handoff+"\n"+"近".repeat(2000)+"最後一句"};
    },
    lineExperience:()=>"【五月天群聊】妳：新年禮物在門口\n"+"歷".repeat(5400),
    buildLineCallMemoryContext:()=>"話".repeat(1800),instagramMemory:()=>"圖".repeat(4000)
  });
  const cross=c.buildLineCrossSurfaceMemoryContext(ashin,false,"後來呢");
  const packed=c.lineMemoryParts([cross,...Array(3).fill("舊".repeat(10000))],12000);
  assert.ok(packed.startsWith("【跨聊天室經歷】\n"+handoff));
  assert.match(packed,/最後一句/);
  assert.equal(cross.split("新年禮物在門口").length,2);
  assert.doesNotMatch(c.buildLineGroupSharedContext("後來呢",ashin,c.lineGroupRowsForMember(ashin),cross),/新年禮物在門口/);
  assert.match(c.buildLineGroupSharedContext("後來呢",ashin,c.lineGroupRowsForMember(ashin),cross),/門牌是十號/);
  c.buildLineCrossSurfaceMemoryContext(ashin,false,"後來呢",false,true);
  c.buildLineCrossSurfaceMemoryContext(ashin,true,"後來呢");
  assert.deepEqual(scopes,[["ashin","ashin",true],["ashin","$date",false]]);
});

test("deferred DM uses live group hand-off once and keeps it separate from private chat history",async()=>{
  const c=setup(),lead=ashin==="chen"?"chen":"monster",noop=()=>{};
  runInNewContext([fn("roleUniqueMessages"),fn("roleRecallable"),fn("lineWitnessContext"),
    section("  async function lineReplyDirectSnapshot(","  async function lineReplyBandSnapshot(")].join("\n"),c);
  Object.assign(c,{
    lineActiveStoryId:"save1",lineGroupMemberName:String,lineCanonicalGroupMemberName:String,
    lineOwnedRows:rows=>rows.filter(m=>m.roleOwner==="me"),
    roleCatalog:()=>({friends:{},groups:{}}),lineVoomAcceptedMemberIds:()=>["monster","ashin"],
    lineApiRequestContext:()=>({apiConfig:{provider:"deepseek"}}),
    lineApiContent:m=>m.content,buildLineApiHistory:rows=>rows.slice(),lineVoomContextForPrompt:noop,
    lineWitnessDateScenes:()=>[{score:2,time:9,text:"約在公園"}],
    lineExperience:()=>"",buildLineCallMemoryContext:()=>"",instagramMemory:()=>"",
    lineAffectionStart:noop,lineMonsterMemoriesForPrompt:noop,lineChenMemoriesForPrompt:noop,
    lineStorySettingsForApi:noop,lineStoryForReply:noop,lineStoryCallEligible:noop,
    linePersonaPayload:noop,lineTransferContext:()=>({}),getLineDeviceDateTime:noop,
    hydrateLineCallHistory:noop,lineStoryLayouts:new Map()
  });
  c.LINE_GROUP_MEMBERS.forEach(p=>p.nickname=p.id);
  const row=(time,content,extra={})=>({time,content,id:"m"+time,type:"text",roleOwner:"me",role:"user",...extra});
  c.lineGroupMessages=[
    row(10,"臨時改到山上看雪"),row(11,"圍巾帶著",{role:"assistant",speakerId:lead==="chen"?"ashin":lead}),
    row(12,"另一個人的事",{visibleTo:[lead==="chen"?"monster":"ashin"]}),
    row(13,"已經撤回",{recalled:true}),row(14,"其他玩家",{roleOwner:"other"})
  ];
  c.lineStore.chats[lead]={messages:[row(15,"知道了",{role:"assistant"}),row(16,"後來呢",{lineQueued:true})]};
  for(const mode of ["story","direct"]){
    c.lineUsageScope=()=>({mode,key:"one"});
    const data=await c.lineReplyDirectSnapshot(lead,"m16");
    assert.match(data.historyRecallContext,/【跨聊天室經歷】[\s\S]*約在公園[\s\S]*臨時改到山上看雪[\s\S]*圍巾帶著/);
    assert.doesNotMatch(JSON.stringify(data.messages),/公園|山上|圍巾/);
    assert.doesNotMatch(JSON.stringify(data),/另一個人的事|已經撤回|其他玩家/);
    assert.equal(JSON.stringify(data).split("圍巾帶著").length,2);
  }
});
