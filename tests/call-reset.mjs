// Exercise the actual LINE archive, ownership filters and prompt builder.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const phone=html.match(/data-phone="(1128|1206)"/)[1],lead=phone==="1206"?"chen":"monster";
const owner="player:a",other="player:b";
const part=(a,b)=>{
  const start=html.indexOf(a),end=html.indexOf(b,start+1);
  assert.ok(start>=0&&end>start,a);
  return html.slice(start,end);
};
const client=[
  part('  function linePriorFixedStorage(', '  function lineFixedGroupBackup('),
  part('  function lineOwnedRows(', '  function lineJournalExperience('),
  part('  function lineCallRecordingAudioSegments(', '  function appendLineCallRecordingTurn('),
  part('  function lineCallHistoryStorageId(', '  function openLineCallHistoryDB('),
  part('  async function writeLineCallHistoryStore(', '  function lineCallHistoryRecordHtml('),
  part('  function buildLineCallMemoryContext(', '  function lineDatePrivateDialogue('),
  '({prepare:prepareLineCallsForReset,load:hydrateLineCallHistory,save:saveLineCallHistory,append:appendLineCallHistoryRecord,prompt:()=>buildLineCallMemoryContext(LINE_CALL_CHARACTER_ID,"測試")})'
].join('\n');
function record(id,time,roleOwner=owner){
  return {id,time,roleOwner,characterId:lead,callRecording:[{role:'assistant',content:id,audio:[{audioBase64:'AQID',audioMime:'audio/mpeg'}]}]};
}
function device(db,reset=0,messages=[]){
  const ctx={
    LINE_CALL_CHARACTER_ID:lead,LINE_CALL_HISTORY_STORAGE_KEY:'fallback',lineActiveCharacterId:lead,
    lineFixedOwner:owner,rolePlayerScope:()=>owner,lineOwnsExperience:who=>who===owner,
    lineFixedClaimKey:()=>'',roleRead:()=>[],lineStoryMemoryResetAt:()=>reset,
    StoryPhone:{secondary:false},lineStore:{chats:{[lead]:{messages}}},lineState:null,
    lineHistoryLoaded:true,lineHistoryFallback:false,lineCallHistory:[],lineCallHistoryLoaded:false,
    lineCallHistoryLoadedId:'',lineCallHistoryLoading:null,lineCallHistoryError:'',lineCallHistoryUsingFallback:false,
    lineCallActive:false,lineCallSending:false,phoneCallMode:null,activeApp:null,
    safeReadLineStorage:()=>({}),readLineCallHistoryStore:async()=>db.row,openLineCallHistoryDB:async()=>db,
    lineWriteFixedRecord:async(db,_name,_id,merge)=>{if(db.fail)throw Error("no write");db.row=merge(db.row)},
    writeLineHistory:async()=>{},localStorage:{removeItem(){},setItem(){throw Error("full")}},
    lineDisplayNameFor:()=>lead,lineCanonicalCharacterNameFor:()=>lead,dateRecordTimeLabel:()=>'',crossSurfaceRecallScore:()=>0
  };
  if(phone==='1206')ctx.lineStoryHistoryId=k=>k+'::story::two';
  return {...runInNewContext(client,ctx),ctx,chat:ctx.lineStore.chats[lead]};
}
test('reset keeps call playback and Phone recents, and checks migration before resetting',()=>{
  const code=part('  async function initialize'+phone+'StoryProgress()', '  async function hydrateLineHistories(');
  assert.match(code,/await prepareLineCallsForReset\(\);[\s\S]*markLineStoryMemoryReset\(\)/);
  assert.doesNotMatch(code,/phoneRecents\s*=|removeItem\((?:phoneRecentsStorageKey|PHONE_RECENTS_KEY|LINE_CALL_HISTORY_STORAGE_KEY)|writeLineCallHistoryStore\(|lineCallHistory\s*=\[\]/);
  assert.ok(html.includes('records:lineOwnedRows(row.records,LINE_CALL_CHARACTER_ID,0)'));
});
test('reopen preserves audio and isolates playback, model context, summaries and other owners',async()=>{
  const db={row:{records:[record('BEFORE',90),record('BOUNDARY',100),record('PRIVATE',101,other),{...record('OLD_CLOCK',210),memoryEpoch:0}]}};
  const d=device(db,100);
  await d.load();
  assert.equal(d.ctx.lineCallHistory.length,3);
  assert.equal(d.ctx.lineCallHistory[0].callRecording[0].audio[0].audioBase64,'AQID');
  assert.equal(d.prompt(),'');
  assert.equal(d.chat.messages.length,0);
  await d.append({...record('AFTER',150),memoryEpoch:100});
  assert.match(d.prompt(),/AFTER/);
  assert.doesNotMatch(d.prompt(),/BEFORE|BOUNDARY|PRIVATE|OLD_CLOCK/);
  assert.equal(db.row.records.length,5);
  const reopened=device(db,100);
  await reopened.load();
  assert.equal(reopened.chat.messages.length,1);
  assert.equal(reopened.chat.messages[0].callArchiveId,'AFTER');
  assert.equal(reopened.ctx.lineCallHistory.length,4);
  const twice=device(db,180);
  await twice.load();
  assert.equal(twice.chat.messages.length,0);
  assert.equal(twice.prompt(),'');
  assert.equal(twice.ctx.lineCallHistory.length,4);
});
test('embedded calls must be archived before clearing, with no silent loss on failure',async()=>{
  const legacy={...record('ONLY_COPY',60),type:'call'};
  const db={row:{records:[record('OTHER',50,other)]},fail:true};
  const blocked=device(db,0,[legacy]);
  await assert.rejects(blocked.prepare());
  assert.equal(blocked.chat.messages[0],legacy);
  await assert.rejects(blocked.save());
  db.fail=false;
  await device(db,0,[legacy]).prepare();
  assert.equal(db.row.records.length,2);
  const after=device(db,80);
  await after.load();
  assert.equal(after.ctx.lineCallHistory.length,1);
  assert.equal(after.ctx.lineCallHistory[0].callRecording[0].audio[0].audioBase64,'AQID');
  assert.equal(after.prompt(),'');
  assert.equal(after.chat.messages.length,0);
});

test('unanswered calls rebuild exactly once, keep their status, and never displace audio',async()=>{
  const db={row:{records:Array.from({length:100},(_,i)=>record('saved-'+i,i+1))}};
  const d=device(db,150);
  await d.load();
  for(const [i,callOutcome] of ['已拒絕','未接來電'].entries()){
    await d.append({id:'ring-'+i,roleOwner:owner,memoryEpoch:150,characterId:lead,
      callOutcome,time:200+i,callRecording:[],callDurationSeconds:0});
  }
  const reloaded=device(db,150);
  await reloaded.load();
  assert.equal(reloaded.ctx.lineCallHistory.filter(row=>row.callRecording.length).length,100);
  assert.equal(reloaded.chat.messages.length,2);
  assert.equal(reloaded.chat.messages[0].content,'已拒絕');
  assert.equal(reloaded.chat.messages[1].callOutcome,'未接來電');
  assert.equal(reloaded.prompt(),'');
  const reopened=device(db,150,reloaded.chat.messages);
  await reopened.load();
  assert.equal(reopened.chat.messages.length,2);
  const reset=device(db,250);
  await reset.load();
  assert.equal(reset.chat.messages.length,0);
});
