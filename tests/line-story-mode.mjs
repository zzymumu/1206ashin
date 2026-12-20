// node --test tests/line-story-mode.mjs — no accounts, network or provider keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker from '../worker/index.js';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const chen=html.includes('data-phone="1206"');
const lead=chen?'chen':'monster', mode=chen?'interactionMode':'outputMode';
const others=['masa','stone','guanyou',chen?'monster':'ashin'];
const parts=['外套有帶啦','等我一下喔'], reply=parts.join('\n\n');
const settings=Object.freeze({[mode]:'story',storyPeriod:'1997',currentStoryYear:1998});
const apiConfig={provider:'deepseek',model:'deepseek-v4-pro',apiKey:'offline-only'};
function section(from,to){
  const start=html.indexOf('  '+from),end=html.indexOf('  '+to,start+1);
  assert.ok(start>=0&&end>start,from);
  return html.slice(start,end);
}

test('old clients cannot put other LINE rooms into story mode, with or without story documents',async t=>{
  let prompt;
  t.mock.method(console,'info',()=>{});
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    const {messages}=JSON.parse(init.body);
    prompt=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n');
    return Response.json({choices:[{message:{content:reply},finish_reason:'stop'}]});
  });
  for(const characterId of [...others,lead])for(const uploaded of [false,true]){
    const body={characterId,apiConfig,storySettings:settings,messages:[{role:'user',content:'記得帶外套'}],
      uploadedSimulatorMode:uploaded,uploadedDocuments:uploaded?[{name:'設定',text:'下課後在車站見面'}]:[]};
    const response=await worker.fetch(new Request('https://example.test/chat',{method:'POST',
      headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},body:JSON.stringify(body)}),{});
    const data=await response.json();
    assert.equal(response.status,200,data.error);
    assert.equal(data.storyMode,characterId===lead,characterId);
    assert.equal(prompt.includes('【沉浸式私聊的寫法】'),characterId===lead,characterId);
    if(characterId!==lead)assert.doesNotMatch(prompt,/【劇情輸出協定】|採用沉浸式劇情互動|沉浸式劇情模式：/);
    if(uploaded)assert.match(prompt,/下課後在車站見面/);
  }
});

const client=[
  section('function lineSettingsForChat(',chen?'function advanceLineStoryYear(':'function lineStoryRelationshipLabel('),
  section(chen?'function isLineMeaningfulReplyPart(':'function splitAssistantReply(','const LINE_REACTION_OPTIONS='),
  section('const LINE_REACTION_OPTIONS=',chen?'function safeReadLineStorage(':'function normalizeLineGroupMessages('),
  section('function linePrivateBubbleRows(','function lineMessageRow('),
  section('function lineMessageCanBeCopied(','function lineMessageCanBeDeleted('),
  section('const lineQuotes=','function lineQuoteName('),
  section('function lineBeginQuote(','function lineSeekQuote('),
  chen?'':section('function lineUsageScope(','function validLineUsage('),
  section('async function sendLinePayload(',chen?'async function sendLineMessage(':'async function sendLineGroupFriendRequest('),
  '({sendLinePayload,linePrivateBubbleRows,normalizeLineMessages,lineBeginQuote,lineTakeQuote,settings:'+(chen?'lineStoryForReply':'lineStorySettingsForApi')+'})'
].join('\n');

function phone(id,stored=settings,handle=null){
  const chat={messages:[]},requests=[];
  const post=async (_,init)=>{
    requests.push(JSON.parse(init.body));
    if(handle)return handle(requests.at(-1));
    // Simulate an older server which always returns the story flag.
    return Response.json({storyMode:true,reply});
  };
  const noop=()=>{},identity=value=>value;
  const ctx={
    lineQueueStoryCall:(who,pending)=>{chat.ring={who,id:pending.id,time:pending.time}},
    lineStoryCallEligible:who=>who===lead,window:{},lineActiveStoryId:'default',lineActiveCharacterId:id,lineState:chat,
    lineStore:{chats:{[id]:chat},storySettings:stored},lineCurrentStorySettings:()=>stored,
    normalizeLineStorySettings:s=>({...s}),lineStoryLayouts:new Map(),lineGroupMessages:[],
    rolePlayerScope:()=>'test',roleKey:noop,roleCheckScope:noop,lineSending:false,lineHistoryLoaded:true,
    linePushReady:false,activeApp:'line',LINE_API_URL:'',lineAiFetch:post,lineChatFetch:post,
    lineAiEndpoint:noop,lineAiHeaders:noop,hasPlayerApiSettings:()=>true,lineApiRequestContext:()=>({apiConfig}),
    hydrateLineCallHistory:noop,hydrateLineGroupHistory:noop,linePrepareCommercePayload:identity,
    lineView:'chat',lineVoiceRecording:false,lineCallHistoryStorageId:()=>id,lineMessageStamp:m=>m.time,
    lineCancelQueued:noop,lineSaveTurn:noop,linePersonaPayload:()=>({}),
    lineGroupRowsForMember:()=>[],lineMemoryParts:()=>'',
    lineComposerDrafts:{},lineHistoryList:noop,$:noop,
    lineAffectionStart:noop,lineAffectionFinish:noop,renderLine:noop,saveLineState:noop,
    lineOwnedRows:identity,lineApiContent:m=>m.content,buildLineApiHistory:()=>[],getLineDeviceDateTime:noop,
    buildLineHistoryRecallContext:noop,buildLineCrossSurfaceMemoryContext:noop,lineTransferContext:()=>({}),
    lineDisplayNameFor:identity,lineCanonicalCharacterNameFor:identity,captureExplicitMemoryFromText:noop,
    advanceLineStoryYear:noop,lineVoomContextForPrompt:noop,lineChenMemoriesForPrompt:noop,
    lineMonsterMemoriesForPrompt:noop,lineGroupMemoriesForPrompt:noop,buildLineGroupSharedContext:noop,
    lineAshinRelationshipStatus:'friends',lineCanSendProactiveVoice:noop,shouldRequestOccasionalLineVoice:noop,
    lineParseCommercePaymentMarker:text=>({text}),
    lineParseCommerceSearchMarkers:text=>({text,searches:[]}),
    lineCommerceSanitizeCurrencySymbols:identity,lineAutoStickerForReply:noop,createLineTransferMessage:noop,
    lineCreateCommercePaymentMessage:noop,recordLineUsage:noop,showToast:assert.fail,
    lineEscape:t=>t.replaceAll('<','&lt;'),lineQuoteBlock:()=>'<quote/>'
  };
  return {...runInNewContext(client,ctx),requests,chat};
}

test('only a lead DM accepts the story flag, other messages remain independently addressable',async()=>{
  for(const id of [...others,lead]){
    const p=phone(id),story=id===lead;
    await p.sendLinePayload({type:'text',content:'帶外套\n晚點見'});
    assert.equal(p.requests.length,1);
    const [req]=p.requests;
    assert.equal(req.lineStoryCallEligible,story);
    assert.deepEqual(req.storySettings,{...settings,[mode]:story?'story':'line'});
    if(!chen)assert.equal(!!req.lineStoryCache,story);
    assert.equal(p.chat.messages[0].content,'帶外套\n晚點見');
    const rows=p.chat.messages.slice(1);
    assert.deepEqual(rows.map(m=>m.content),story?[reply]:parts);
    assert.ok(rows.every(m=>m.storyMode===story&&m.roleOwner==='test'));
    p.chat.messages=p.normalizeLineMessages(JSON.parse(JSON.stringify(p.chat.messages)));
    assert.equal(p.chat.messages.length,story?2:3);
    if(!story){
      p.lineBeginQuote('direct',2);
      const quoted=p.lineTakeQuote(false);
      assert.equal(quoted.preview,parts[1]);
      assert.equal(quoted.at,2);
    }
    for(const who of ['role','group'])assert.equal(p.settings(who)[mode],'line');
    assert.equal(p.settings(lead)[mode],'story');
  }
  const p=phone(lead,{...settings,[mode]:'line'});
  await p.sendLinePayload({type:'text',content:'等我'});
  assert.deepEqual(p.chat.messages.slice(1).map(m=>m.content),parts);
});

test('older replies reflow without writing to history or duplicating quotes and media',()=>{
  const legacy=Object.freeze({role:'assistant',content:'下課了\r\n\r\n<下一站>',storyMode:true,replyTo:{preview:'在哪'}});
  const render=(id,css='',body='')=>phone(id).linePrivateBubbleRows(legacy,1,css,body,'<time/>');
  const other=render('masa');
  assert.equal(other.match(/line-message-content-row/g).length,2);
  assert.equal(other.match(/<quote\/>/g).length,1);
  assert.match(other,/&lt;下一站>/);
  assert.doesNotMatch(other,/line-story-paragraph/);
  assert.equal(render(lead).match(/line-story-paragraph/g).length,2);
  assert.equal(render('masa',' line-voice-bubble','<audio/>').match(/line-message-content-row/g).length,1);
});

test('a real private message round-trip queues only the story call associated with the completed turn',async t=>{
  t.mock.method(console,'info',()=>{});
  let picked=0;
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    const {messages}=JSON.parse(init.body);
    const decision=messages.some(m=>m.role==='system'&&m.content.includes('[[LINE_CALL_NOW]]'));
    const content=decision?'讓我親口跟妳說一聲恭喜。\n[[LINE_CALL_NOW]]':'恭喜！';
    if(decision)picked++;
    return Response.json({choices:[{message:{content},finish_reason:'stop'}]});
  });
  for(const actor of [lead,'stone']){
    for(const setting of ['story','line']){
      const p=phone(actor,{...settings,[mode]:setting},body=>worker.fetch(new Request('https://example.test/chat',{
        method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},body:JSON.stringify(body)
      }),{}));
      await p.sendLinePayload({id:'my-turn',type:'text',content:'我收到了录取通知！'});
      assert.equal(p.chat.messages.at(-1).role,'assistant');
      assert.doesNotMatch(JSON.stringify(p.chat),/LINE_CALL_NOW/);
      if(actor===lead)assert.deepEqual({...p.chat.ring},{who:lead,id:'my-turn',time:p.chat.messages[0].time});
      else assert.equal(p.chat.ring,undefined);
    }
  }
  assert.equal(picked,2);
});
