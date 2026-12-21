import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const lead=html.includes('data-phone="1128"')?'monster':'chen';
const hour=3600000;
function fn(name){
  const start=name==='lineMessageRow'?html.lastIndexOf('  function lineMessageRow('):html.search(new RegExp('^ +(?:async )?function '+name+'\\(','m'));
  assert.notEqual(start,-1,name);
  const eol=html.indexOf('\n',start);
  return html.slice(start,html[eol-1]==='}'?eol:html.indexOf('\n  }',eol)+4);
}
const source=[
  html.match(/const lineWindowKey=.*?;/)[0],
  ...['normalizeLineCallSettings','lineOwnsExperience','lineOwnedRows','lineProactiveLegacyCooldownDelay',
    'lineStoryCallEligible','lineQueueStoryCall','lineTryStoryCall','lineClearIncomingCall','lineIncomingCallHtml',
    'lineUnansweredIncoming','lineCallSummary','lineLogIncomingResult','lineSaveIncomingChat',
    'lineDeclineText','lineReplyToDecline','lineProactiveCorpusStage','lineCallLogRowHtml','lineMessageRow','lineMessagePreview',
    'showLineIncomingCall','finishLineIncomingCall','acceptLineIncomingCall','lineIsInDoNotDisturb',
    'lineDoNotDisturbEndDelay','scheduleLineIncomingCall','startLineVoiceCall','requestLineCallGreeting',
    ...(lead==='chen'?['scheduleLineIncomingCallCore']:[])].map(fn)
].join('\n');

// Run the page's queue, timers, incoming overlay and conversation entry together.
// Only the clock, phone surface, persistence and network boundaries are controlled.
function phone(){
  let now=+new Date(2027,2,23,14),serial=0;
  const timers=new Set(),messages=[],rings=[],requests=[],toasts=[];
  const noop=()=>{};
  class Clock extends Date {
    constructor(...args){super(...(args.length?args:[now]))}
    static now(){return now}
  }
  const c={
    Date:Clock,document:{visibilityState:'visible'},StoryPhone:{leaving:false},
    setTimeout(cb,ms){const t={cb,at:now+ms};timers.add(t);return t},
    clearTimeout:t=>timers.delete(t),clearInterval:noop,
    advance(ms=500){
      const end=now+ms;
      for(;;){
        const t=[...timers].filter(t=>t.at<=end).sort((a,b)=>a.at-b.at)[0];
        if(!t)break;
        timers.delete(t);now=t.at;t.cb();
      }
      now=end;
    },
    LINE_CALL_CHARACTER_ID:lead,LINE_API_URL:'offline',OWNER_TEST_MODE:false,
    lineFirstPlayer:'player:a',lineOriginalGuest:'guest',lineFixedOwner:'player:a',
    story:'one',reset:0,rolePlayerScope:()=>c.lineFixedOwner,roleKey:()=>c.lineFixedOwner+'/'+c.story,
    lineStoryMemoryResetAt:()=>c.reset,lineFixedClaimKey:String,roleRead:()=>[],
    lineProactiveCharacterIsContact:id=>id===lead,hasPlayerApiSettings:()=>true,
    lineStore:{chats:{[lead]:{messages}},callSettings:{enabled:true,frequencyHours:72,nextIncomingAt:now+72*hour},
      proactiveSettings:{recentSentAt:[]}},
    lineHistoryLoaded:true,lineStorySaveBusy:false,lineCallActive:false,lineCallSending:false,lineSending:false,
    lineIncomingCallActive:false,lineIncomingCallTimer:null,lineIncomingCallRingTimer:null,
    lineCallConnecting:false,lineStoryCallPending:null,lineRingingContext:null,phoneCallMode:null,
    lineCallAttemptTimer:null,lineCallAttemptId:0,lineCallTurnId:0,lineCallTimer:null,
    lineActiveCharacterId:'other',activeApp:'line',lineEscape:String,getLineCharacter:()=>({}),
    lineCharacterAvatarSrc:()=>null,lineLeadName:()=>lead,lineDisplayNameFor:String,
    phoneScreen:{
      insertAdjacentHTML(pos,markup){assert.match(markup,/data-line-incoming-action="accept"/);rings.push(markup)},
      querySelector(){return {remove(){c.removed++}}}
    },
    removed:0,homeScreen:{classList:{remove:noop}},hapticFeedback:noop,showToast:t=>toasts.push(t),
    saveLineMetadata(){c.saved=JSON.stringify(c.lineStore.callSettings);return true},
    hydrateLineHistories:async()=>{},unlockLineCallAudioFromGesture:noop,stopLineCallRecordingPlayback:noop,
    renderLine:noop,renderLineCallLayer:noop,startLineCallTimer:noop,appendLineCallRecordingTurn:noop,
    roleCheckScope(key){assert.equal(key,c.roleKey())},
    getLineDeviceDateTime:noop,lineMonsterVoiceMemoriesForPrompt:()=>[],lineChenVoiceMemoriesForPrompt:()=>[],
    lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),lineExperience:()=>'',buildLineApiHistory:rows=>rows,
    async requestLineCallApi(url,data){requests.push(data);return {reply:'我在，慢慢講。'}},
    lineView:'chat',activeLineTab:'chat',crypto,archives:[],alerts:[],saves:[],lineIcons:{call:'phone'},
    lineMessageTime:()=> '12:05',lineCharacterAvatarHtml:()=>'<img>',lineHasQueued:()=>false,
    lineAddCharacterUnread:()=>{},lineRefreshDirect:noop,lineMonsterMemoriesForPrompt:()=>[],lineChenMemoriesForPrompt:()=>[],
    async appendLineCallHistoryRecord(row){c.archives.push(row)},
    async lineSaveTurn(id,chat){assert.equal(id,lead);c.saves.push(chat.messages.slice())},
    lineShowCharacterMessageNotification(id,text,force,count){c.alerts.push([id,text,force,count])},
    messages,rings,toasts,requests,
    turn(){
      const row={role:'user',roleOwner:c.rolePlayerScope(),type:'text',content:'我剛從醫院出來',time:now,id:'m'+(++serial)};
      messages.push(row,{role:'assistant',roleOwner:row.roleOwner,time:now,content:'我現在打給妳'});
      return row;
    },
    queue(row=c.turn()){c.lineQueueStoryCall(lead,row,c.roleKey());return row}
  };
  runInNewContext(source,c);
  return c;
}

test('first DM and subsequent distinct turns can ring even inside all scheduled cooldowns',()=>{
  const c=phone(),due=c.lineStore.callSettings.nextIncomingAt;
  c.lineStore.proactiveSettings.recentSentAt.push(c.Date.now());
  c.document.activeElement={matches:()=>true};
  for(let n=1;n<=4;n++){
    const row=c.queue();c.advance();
    assert.equal(c.rings.length,n);
    assert.equal(c.lineRingingContext.storyTurn.id,row.id);
    assert.ok(JSON.parse(c.saved).lastIncomingKey);
    c.queue(row);
    c.finishLineIncomingCall('declined');
    c.lineStore.callSettings=JSON.parse(c.saved);
    c.queue(row);c.advance();
    assert.equal(c.rings.length,n);
    assert.equal(c.lineStore.callSettings.nextIncomingAt,due);
    assert.equal(c.lineStore.callSettings.lastIncomingAt,0);
  }
});

test('scheduled calls keep their interval, and do not block a new story decision',()=>{
  const c=phone();
  c.turn();c.turn();c.turn();
  c.lineStore.callSettings.nextIncomingAt=c.Date.now()+1000;
  c.scheduleLineIncomingCall();c.advance(999);
  assert.equal(c.rings.length,0);
  c.advance(1);
  assert.equal(c.lineRingingContext.storyTurn,null);
  c.finishLineIncomingCall('declined');
  const {lastIncomingAt,nextIncomingAt}=c.lineStore.callSettings;
  assert.equal(lastIncomingAt,c.Date.now());
  assert.ok(nextIncomingAt>=lastIncomingAt+72*hour&&nextIncomingAt<lastIncomingAt+78*hour);
  const row=c.queue();c.advance();
  assert.equal(c.rings.length,2);
  c.advance(40000);
  assert.equal(c.lineIncomingCallActive,false);
  c.queue(row);c.advance();
  assert.equal(c.rings.length,2);
  assert.equal(c.lineStore.callSettings.nextIncomingAt,nextIncomingAt);
});

test('busy send waits, hidden turn resumes once on foreground, and an expired turn stays silent',()=>{
  const c=phone();
  c.lineSending=true;c.queue();c.advance(1500);
  assert.equal(c.rings.length,0);
  c.document.visibilityState='hidden';c.lineSending=false;c.advance(5000);
  assert.equal(c.rings.length,0);
  c.document.visibilityState='visible';c.scheduleLineIncomingCall();c.scheduleLineIncomingCall();
  assert.equal(c.rings.length,1);
  c.finishLineIncomingCall('declined');
  c.document.visibilityState='hidden';c.queue();c.advance(11*60000);
  c.document.visibilityState='visible';c.scheduleLineIncomingCall();
  assert.equal(c.rings.length,1);
});

test('switch, quiet hours, call conflicts, wrong recipient and stale turns are checked before ringing',()=>{
  for(const change of [
    c=>c.lineStore.callSettings.enabled=false,
    c=>Object.assign(c.lineStore.callSettings,{dndStart:'12:00',dndEnd:'16:00'}),
    c=>c.lineCallActive=true,c=>c.phoneCallMode='active',c=>c.lineProactiveCharacterIsContact=()=>false,
    c=>c.lineFixedOwner='player:b',c=>c.story='two',c=>c.reset=c.Date.now()+1,c=>c.StoryPhone.leaving=true,
    c=>c.turn(),c=>c.messages[0].withdrawn=true,c=>c.messages[0].deliveryStatus='reply-failed'
  ]){
    const c=phone();c.queue();change(c);c.advance();
    assert.equal(c.rings.length,0,String(change));
    assert.equal(c.lineStoryCallPending,null,String(change));
  }
  const c=phone(),row=c.turn();
  c.lineQueueStoryCall('other',row,c.roleKey());
  c.lineQueueStoryCall(lead,{...row,roleOwner:'player:b'},c.roleKey());
  c.lineQueueStoryCall(lead,row,'stale');
  c.advance();
  assert.equal(c.rings.length,0);
});

test('answering twice opens one connected call with the right participant, direction and recent context',async()=>{
  for(const story of [true,false]){
    const c=phone();
    c.messages.push({role:'user',content:'different owner',roleOwner:'player:b',time:c.Date.now()});
    if(story){c.queue();c.advance()}
    else{c.turn();c.turn();c.turn();c.lineStore.callSettings.nextIncomingAt=c.Date.now();c.scheduleLineIncomingCall()}
    c.lineSending=true;await c.acceptLineIncomingCall();
    assert.equal(c.lineIncomingCallActive,true);
    c.lineSending=false;
    await Promise.all([c.acceptLineIncomingCall(),c.acceptLineIncomingCall()]);
    assert.equal(c.requests.length,1);
    const payload=c.requests[0];
    assert.equal(payload.characterId,lead);
    assert.equal(payload.voiceReplyMode,true);
    assert.ok(payload.messages.some(m=>m.content==='我剛從醫院出來'));
    assert.ok(!payload.messages.some(m=>m.content==='different owner'));
    const prompt=payload.messages.at(-1).content;
    assert.match(prompt,/主動打/);
    assert.doesNotMatch(prompt,/她主動打電話給你/);
    assert.equal(prompt.includes('剛才私聊'),story);
    assert.equal(c.lineCallConversation[0].content,'我在，慢慢講。');
    assert.equal(c.lineIncomingCallActive,false);
    assert.equal(c.lineCallConnecting,false);
    assert.equal(c.lineCallActive,true);
    c.advance(40000);
    assert.equal(c.rings.length,1);
  }
});

test('an account switch or reset during answer never sends a greeting in a different scope',async()=>{
  for(const change of [c=>c.lineFixedOwner='player:b',c=>c.story='two',c=>c.reset=c.Date.now(),c=>c.lineStore.callSettings.enabled=false]){
    const c=phone();c.queue();c.advance();
    c.hydrateLineHistories=async()=>{change(c)};
    await c.acceptLineIncomingCall();c.advance(41000);
    assert.equal(c.requests.length,0);
    assert.equal(c.lineCallConnecting,false);
    assert.equal(c.lineIncomingCallActive,false);
    assert.equal(c.removed,1);
  }
});

test('a scheduled slot due during a story ring is fulfilled once, without a second call after rejection',()=>{
  for(const delta of [-1000,1000]){
    const c=phone();
    c.turn();c.turn();
    c.lineStore.callSettings.nextIncomingAt=c.Date.now()+delta;
    c.queue();c.advance(2000);
    assert.ok(c.lineRingingContext.storyTurn);
    c.finishLineIncomingCall('declined');
    c.scheduleLineIncomingCall();c.advance(2000);
    assert.equal(c.rings.length,1);
    assert.ok(c.lineStore.callSettings.nextIncomingAt>=c.lineStore.callSettings.lastIncomingAt+72*hour);
    c.queue();c.advance();
    assert.equal(c.rings.length,2);
    assert.ok(c.lineRingingContext.storyTurn);
  }
});

test('declining from another room records the caller, then posts just one scoped text',async()=>{
  for(const story of [true,false]){
    const c=phone();
    c.lineStore.chats.other={messages:[]};
    c.messages.push({role:'user',roleOwner:'player:b',content:'other owner',time:c.Date.now()},
      {role:'user',roleOwner:'player:a',content:'withdrawn',withdrawn:true,time:c.Date.now()});
    if(story){c.queue();c.advance()}else{c.turn();c.showLineIncomingCall()}
    c.finishLineIncomingCall('declined');
    c.finishLineIncomingCall('declined');
    c.finishLineIncomingCall('missed');
    const card=c.messages.at(-1);
    assert.equal(c.saves.length,1);
    assert.equal(c.archives.length,1);
    assert.equal(c.archives[0].callRecording.length,0);
    assert.equal(c.archives[0].roleOwner,'player:a');
    assert.equal(card.callArchiveId,c.archives[0].id);
    assert.equal(c.lineMessagePreview(card),'已拒絕');
    const markup=c.lineMessageRow(card,3);
    assert.match(markup,/declined.*已拒絕.*語音通話.*12:05/);
    assert.doesNotMatch(markup,/00:00|通話結束/);
    assert.equal(c.requests.length,0);
    c.advance(4500);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(c.requests.length,1);
    const req=c.requests[0];
    assert.equal(req.characterId,lead);
    assert.equal(req.voiceReplyMode,false);
    assert.equal(req.lineStoryCallEligible,false);
    assert.equal(req.storySettings[lead==='monster'?'outputMode':'interactionMode'],'line');
    assert.equal(req.messages.at(-1).content.includes('剛才私聊'),story);
    assert.match(req.messages.at(-1).content,/沒接通/);
    assert.match(JSON.stringify(req.messages),/我剛從醫院出來/);
    assert.doesNotMatch(JSON.stringify(req.messages),/other owner|withdrawn/);
    assert.equal(c.messages.at(-1).callReactionId,card.callArchiveId);
    assert.equal(c.messages.at(-1).role,'assistant');
    assert.equal(c.saves.length,2);
    assert.deepEqual(c.alerts,[[lead,'我在，慢慢講',false,1]]);
    assert.equal(c.lineStore.chats.other.messages.length,0);
    assert.equal(c.lineActiveCharacterId,'other');
    c.advance(41000);
    assert.equal(c.archives.length,1);
    assert.equal(c.alerts.length,1);
  }
});

test('letting it ring or disabling incoming calls never sends a rejection response',async()=>{
  for(const disable of [false,true]){
    const c=phone();
    c.queue();c.advance();
    if(disable)c.finishLineIncomingCall('disabled');
    c.advance(50000);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(c.archives.length,disable?0:1);
    assert.equal(c.requests.length,0);
    assert.equal(c.alerts.length,0);
    if(!disable){
      const row=c.messages.at(-1);
      assert.match(c.lineMessageRow(row,2),/missed.*未接來電/);
      assert.equal(c.lineMessagePreview(row),'未接來電');
    }
  }
});

test('stale responses do not cross owners, stories, resets, new texts or redials',async()=>{
  for(const change of [c=>c.lineFixedOwner='player:b',c=>c.story='two',c=>c.reset=1,
    c=>c.turn(),c=>c.lineCallActive=true,c=>c.StoryPhone.leaving=true,c=>c.lineHasQueued=()=>true]){
    for(const before of [true,false]){
      const c=phone();
      let release;
      c.requestLineCallApi=()=>new Promise(r=>{release=r});
      c.queue();c.advance();c.finishLineIncomingCall('declined');
      if(before)change(c);
      c.advance(4100);
      assert.equal(!!release,!before);
      if(!before){change(c);release({reply:'too late'})}
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(c.alerts.length,0);
      assert.equal(c.saves.length,1);
      assert.ok(!c.messages.some(m=>m.callReactionId));
    }
  }
});

test('outages, control markers and repeated text use a different short local reply',async()=>{
  const c=phone();
  for(const value of [null,'[[LINE_CALL_NOW]]','（來電事件）']){
    c.requestLineCallApi=async()=>{if(value===null)throw Error('offline');return {reply:value}};
    c.queue();c.advance();c.finishLineIncomingCall('declined');c.advance(4000);
    await new Promise(resolve=>setImmediate(resolve));
  }
  const texts=c.alerts.map(a=>a[1]);
  assert.equal(new Set(texts).size,3);
  assert.ok(texts.every(text=>text.length>2&&!/來電事件|LINE_CALL_NOW|。/.test(text)));
  assert.notEqual(c.lineDeclineText(texts.at(-1),c.messages,'friends'),texts.at(-1));
});
