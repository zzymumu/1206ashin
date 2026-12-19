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
