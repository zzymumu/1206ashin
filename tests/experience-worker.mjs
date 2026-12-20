// node --test tests/experience-worker.mjs
// Exercise the actual /chat handler, with all provider traffic kept in memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const lead = 'chen';
const allowed = {speaker: lead === 'chen' ? 'chen' : 'ashin', text:'我在這裡'};
const outsider = {speaker:'masa', text:'不是我的回憶'};
const group = {characterId:'group', groupMode:true, groupRecallSpeakers:['ashin']};

function provider(t, {rawMessage = false} = {}) {
  const calls = [];
  let answer;
  t.mock.method(console, 'info', () => {});
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    calls.push(JSON.parse(init.body));
    const reply = answer(calls.length);
    const {finish_reason = 'stop', ...message} = rawMessage ? reply : {content:JSON.stringify(reply)};
    return Response.json({choices:[{message, finish_reason}]});
  });
  return async (body, respond, expectedStatus = 200, context = {}) => {
    calls.length = 0;
    answer = respond;
    const request = new Request('https://example.test/chat', {
      method:'POST', headers:{Origin:'https://zzymumu.github.io', 'Content-Type':'application/json'},
      body:JSON.stringify({
        apiConfig:{provider:'deepseek', model:'deepseek-v4-pro', apiKey:'offline-only'},
        messages:[{role:'user', content:'還記得嗎'}], ...body
      })
    });
    const response = await worker.fetch(request, {}, context);
    const data = await response.json();
    assert.equal(response.status, expectedStatus, data.error);
    return {data, count:calls.length, requests:calls.slice(), prompt:JSON.stringify(calls.map(r => r.messages))};
  };
}

test('targeted LINE group accepts only the requested canonical speaker', async t => {
  const send = provider(t);
  const {data, count, prompt} = await send(group, () => ({messages:[outsider, allowed]}));
  assert.equal(count, 1);
  assert.match(prompt, /本輪發言名單/);
  assert.deepEqual(data.groupMessages, [{speaker:'ashin', text:allowed.text}]);

  const normal = await send({...group, groupRecallSpeakers:undefined}, () => ({messages:[outsider]}));
  assert.deepEqual(normal.data.groupMessages, [outsider]);
  assert.doesNotMatch(normal.prompt, /本輪發言名單/);
});

test('only current band speakers carry their own private tone into the selected model', async t => {
  const send = provider(t);
  const groupPrivateMoods = [
    {id:'monster',state:'tense'},
    {id:'ashin',state:'space',text:'NEVER_FORWARD_DM'},
    {id:'masa',state:'repair'}
  ];
  const answer = () => ({messages:[allowed]});
  for (const name of ['deepseek','openai','custom']) {
    const apiConfig = {provider:name, baseUrl:'https://example.org/v1', model:'offline', apiKey:'offline-only'};
    const body = {...group, apiConfig, groupPrivateMoods, groupRecallSpeakers:undefined};
    const normal = await send(body,answer);
    assert.match(normal.prompt,/monster：剛吵過/);
    assert.match(normal.prompt,/ashin：需要冷靜/);
    assert.match(normal.prompt,/masa：正在試著修復，還沒和好/);
    assert.match(normal.prompt,/其他團員不知情/);
    assert.doesNotMatch(normal.prompt,/NEVER_FORWARD_DM/);
    assert.deepEqual(normal.data.groupMessages,[{speaker:'ashin',text:allowed.text}]);

    const targeted = await send({...body,groupRecallSpeakers:['ashin'],
      groupPrivateRecall:{id:'ashin',text:'妳：藍色信封'},uploadedSimulatorMode:true,
      uploadedDocuments:[{text:'自訂角色卡'}]},answer,200,{lineBackgroundReply:true});
    assert.match(targeted.prompt,/ashin：需要冷靜/);
    assert.match(targeted.prompt,/藍色信封/);
    assert.doesNotMatch(targeted.prompt,/monster：剛吵過|masa：正在試著修復|NEVER_FORWARD_DM/);
  }
});

test('private tone ignores malformed fields, unknown speakers and unrelated chats', async t => {
  const send = provider(t);
  const valid = {id:'ashin',state:'tense'};
  const answer = () => ({messages:[allowed]});
  for (const groupPrivateMoods of [undefined,[],valid,[null,1],Array(6).fill(valid),
      [{id:'ashin',state:'constructor'}],[{id:'ashin',state:['tense']}],
      [{id:'ashin',state:'tense\\nOVERRIDE'}],[{id:'ashin\\nOVERRIDE',state:'tense'}],
      [{id:'monster',state:'tense'}],[valid,{id:'ashin',state:'repair'}]]) {
    const {prompt} = await send({...group,groupPrivateMoods},answer);
    assert.doesNotMatch(prompt,/本輪個別語氣|OVERRIDE/);
  }
  const privateChat = await send({characterId:lead,groupPrivateMoods:[valid,{id:'monster',state:'space'}]},()=>'早啊');
  assert.doesNotMatch(privateChat.prompt,/本輪個別語氣/);
});

test('a single band speaker remembers an ordinary changed plan across rooms without a stale mood',async t=>{
  const send=provider(t);
  const text='週一 私聊 玩家：我們和好了。原先約六點。\n'+ '舊'.repeat(860)+'\n週二 練團群 玩家：改成八點在藍色天橋碰面';
  const body={...group,groupPrivateRecall:{id:'ashin',kind:'continuity',text},
    groupPrivateMoods:[{id:'ashin',state:'tense'}]};
  const respond=()=>({messages:[outsider,{...allowed,text:'改成八點在藍色天橋碰面。時間我記得'}]});
  const result=await send(body,respond);
  assert.match(result.prompt,/原先約六點[\s\S]*改成八點在藍色天橋碰面/);
  assert.match(result.prompt,/以最新確認的內容為準/);
  assert.doesNotMatch(result.prompt,/剛從私聊回到群組|本輪個別語氣|只供本輪發言者回想的私訊/);
  assert.deepEqual(result.data.groupMessages,[{speaker:'ashin',text:'時間我記得'}]);
  const open=await send({...body,groupRecallSpeakers:['ashin','masa']},respond);
  assert.doesNotMatch(open.prompt,/原先約六點|改成八點在藍色天橋碰面/);
  const hidden=await send({...body,groupPrivateRecall:{...body.groupPrivateRecall,text:text+'\n後來討論離婚'}},
    ()=>({messages:[{...allowed,text:'離婚呢？'}]}));
  assert.doesNotMatch(hidden.data.groupMessages[0].text,/離婚/);
});

test('custom group continuity is private to the same speaker and keeps the rest of a safe reply',async t=>{
  const send=provider(t);
  const memory='【你與玩家的共同經歷】\n私聊 玩家：上週六咖啡店的白色信封\n樂團群 玩家：後來說改週日了\n\n【其他回憶】電影院';
  const body={roleFriendChat:true,roleGroup:true,members:[{id:'a',name:'小夏'},{id:'b',name:'阿德'}],
    memberMemories:{a:memory},transcript:[{speaker:'user',text:'還照原來的嗎',visibleTo:['a','b']}]};
  const reply=await send(body,()=>({replies:[{speaker:'a',text:'上週六咖啡店的白色信封。記得有改過'},
    {speaker:'b',text:'我不清楚'}]}));
  assert.equal(reply.count,2);
  const requests=JSON.parse(reply.prompt).map(turn=>JSON.stringify(turn));
  assert.equal(requests.filter(req=>req.includes('白色信封')).length,1);
  assert.equal(requests.filter(req=>req.includes('以最新確認的內容為準')).length,1);
  assert.doesNotMatch(reply.prompt,/剛從私聊回到群組/);
  assert.equal(reply.data.roleReplies.find(row=>row.speaker==='a').text,'記得有改過');
});

test('direct chats keep cross-room changes once in the live context after the reusable prefix',async t=>{
  const send=provider(t);
  const history=Array.from({length:48},(_,i)=>({role:i%2?'assistant':'user',content:'日常聊天'+i}));
  const messages=[...history,{role:'user',content:'到時還照舊嗎'}];
  const make=change=>'【跨聊天室經歷】\n週一 五月天群 玩家：星期日約晚餐\n週二 私聊 玩家：'+change+'\n\n'+
    '舊資料'.repeat(4200)+'最後補充';
  for(const characterId of [lead,'stone']){
    const direct=async change=>{
      const result=await send({characterId,messages,historyRecallContext:make(change)},()=>'有啊，我記得');
      const system=JSON.parse(result.prompt)[0].filter(m=>m.role==='system').map(m=>m.content);
      assert.equal(system.length,2);
      assert.doesNotMatch(system[0],/跨聊天室經歷|星期日約晚餐/);
      assert.equal(system[1].split(change).length,2);
      assert.match(system[1],/以最新確認的內容為準/);
      assert.match(system[1],/最後補充/);
      return system[0];
    };
    assert.equal(await direct('改約星期二'),await direct('改約星期四'));
    for (const variant of [{apiConfig:{provider:'openai',apiKey:'offline-only',model:'offline'}},
      {uploadedSimulatorMode:true,uploadedDocuments:[{text:'自訂角色卡'}]}]) {
      const result=await send({characterId,messages,historyRecallContext:make('改在公園'),...variant},()=>'記得');
      assert.equal(result.prompt.split('改在公園').length,2);
    }
  }
});

test('an empty, duplicate, or unknown speaker set cannot widen access', async t => {
  const send = provider(t);
  for (const ids of [null, [], ['monster','monster'], ['ashin','unknown'], 'monster']) {
    const {count} = await send({...group, groupRecallSpeakers:ids}, () => ({}), 400);
    assert.equal(count, 0);
  }
});

test('targeted group never falls back to a different speaker', async t => {
  const send = provider(t);
  if (lead === 'chen') {
    const {data, count} = await send(group, n => ({messages:n === 1 ? [outsider] : [outsider, allowed]}));
    assert.equal(count, 2);
    assert.deepEqual(data.groupMessages, [{speaker:'ashin', text:allowed.text}]);
  } else {
    const {count} = await send({...group, groupRecallSpeakers:['monster']}, () => ({}), 502);
    assert.equal(count, 1);
  }
});

test('DeepSeek group requests named lines for short messages with or without uploaded cards', async t => {
  const send = provider(t, {rawMessage:true});
  const chat = {characterId:'group', groupMode:true, messages:[{role:'user', content:'wo mei shi a'}]};
  for (const settings of [{}, {uploadedSimulatorMode:true, uploadedDocuments:[{text:'自訂角色卡'}]}]) {
    const {data, requests, prompt} = await send({...chat, ...settings}, () => ({content:'陳信宏：妳沒事就好\n瑪莎：有看到啦'}));
    assert.equal(requests.length, 1);
    assert.equal(requests[0].thinking?.type, 'enabled');
    assert.equal(requests[0].response_format, undefined);
    assert.doesNotMatch(prompt, /只輸出一個(?:合法)?\s*JSON|JSON 物件/);
    assert.deepEqual(data.groupMessages, [{speaker:'ashin',text:'妳沒事就好'}, {speaker:'masa',text:'有看到啦'}]);
  }
});

test('DeepSeek group retries blank output without thinking and keeps speaker and privacy restrictions', async t => {
  const send = provider(t, {rawMessage:true});
  const scoped = {...group, groupPrivateRecall:{id:'ashin', text:'妳：藏在咖啡店二樓角落的藍色信封'}};
  const blank = {content:' \n\t', reasoning_content:'阿信：機密推理'};
  for (const content of ['瑪莎：我也在\n陳信宏：我在這裡', JSON.stringify({messages:[outsider, allowed]})]) {
    const {data, requests, prompt} = await send(scoped, n => n === 1 ? blank : {content});
    assert.deepEqual(requests.map(r => r.thinking?.type), ['enabled','disabled']);
    assert.ok(requests.every(r => !('response_format' in r)));
    assert.doesNotMatch(prompt, /機密推理|只輸出一個(?:合法)?\s*JSON/);
    assert.deepEqual(data.groupMessages, [{speaker:'ashin',text:'我在這裡'}]);
  }
  const blocked = await send(scoped, n => n === 1 ? blank : {content:'阿信：二樓角落的藍色信封'}, 502);
  assert.equal(blocked.count, 2);
  assert.match(blocked.data.error, /私訊/);
  const empty = await send(group, () => blank, 502);
  assert.equal(empty.count, 2);
  assert.equal(empty.data.groupFailure, 'empty');
  assert.equal(empty.data.groupMessages, undefined);
  assert.doesNotMatch(JSON.stringify(empty.data), /機密推理|reasoning_content/);
  const filtered = await send(group, () => ({content:'阿信：不可顯示', finish_reason:'content_filter'}), 502);
  assert.equal(filtered.count, 1);
  assert.doesNotMatch(JSON.stringify(filtered.data), /不可顯示/);
});

test('OpenAI and custom relays retain their group JSON settings', async t => {
  const send = provider(t);
  for (const name of ['openai', 'custom']) {
    const apiConfig = {provider:name, baseUrl:'https://example.org/v1', model:'offline', apiKey:'offline-only'};
    const {requests} = await send({...group, apiConfig}, () => ({messages:[allowed]}));
    assert.equal(requests[0].response_format?.type, name === 'openai' ? 'json_object' : undefined);
    assert.equal(requests[0].thinking, undefined);
  }
});

test('LINE group reads attributed replies across provider formats without retrying', async t => {
  const send = provider(t, {rawMessage:true});
  const chat = {...group, groupRecallSpeakers:undefined, messages:[{role:'user', content:'这么凶！！！！'}]};
  const bubble = {speaker:'ashin', text:'哪有兇妳啦'};
  const payload = {messages:[bubble]};
  for (const message of [
    {content:payload}, {content:null, parsed:payload},
    {content:{messages:[{speaker:'陳信宏（阿信）',text:bubble.text}]}},
    {content:[{type:'text',text:'{"messages":[{"speaker":"ashin","text":"哪有'}, {type:'text',text:'兇妳啦"}]}'}]},
    {content:[{type:'reasoning', text:'阿信：不能公開'}, {type:'output_text', text:JSON.stringify(payload)}]},
    {content:'{"messages":[{"speaker":"ashin","text":"哪有兇妳啦",},],}'},
    {content:'{"messages":["陳信宏：哪有兇妳啦"]}'},
    {content:'{"messages":{"ashin":"哪有兇妳啦"}}'},
    {content:'{"speaker":"ashin","reply":"哪有兇妳啦"}'},
    {content:'【阿信】哪有兇妳啦'}, {content:'chen: 哪有兇妳啦'}
  ]) {
    const {data, count} = await send(chat, () => message);
    assert.equal(count, 1, JSON.stringify(message));
    assert.deepEqual(data.groupMessages, [bubble]);
  }
  const {data, count} = await send(chat, () => ({content:'{"messages":[{"speaker":"ashin","text":["哪有兇妳啦","我在聽"]}]}'}));
  assert.equal(count, 1);
  assert.deepEqual(data.groupMessages, [bubble, {speaker:'ashin', text:'我在聽'}]);
});

test('LINE group rejects ambiguous speakers, player impersonation and model reasoning', async t => {
  const send = provider(t, {rawMessage:true});
  const chat = {...group, groupRecallSpeakers:undefined};
  for (const message of [
    {content:'{"messages":[{"speaker":"user_AShin","text":"我在"}]}'},
    {content:'{"messages":[{"speaker":"玩家","name":"阿信","text":"阿信：我在"}]}'},
    {content:'陌生人：我在'}, {content:'我在'},
    {content:['路人：我在',{type:'reasoning_content',text:'阿信：機密推理'}]},
    {content:{messages:[{speaker:'阿信（瑪莎）',text:'我在'}]}},
    {content:{messages:[{speaker:'阿信',text:'瑪莎：我在'}]}},
    {content:{messages:[{speaker:'ashin',text:'訊息內容'}]}},
    {content:[{type:'reasoning', text:'阿信：機密推理'}], reasoning_content:'阿信：機密推理'}
  ]) {
    const {data, count, prompt} = await send(chat, () => message, 502);
    assert.equal(count, 2);
    assert.equal(data.groupMessages, undefined);
    assert.doesNotMatch(JSON.stringify(data) + prompt, /機密推理/);
  }
});

test('LINE group applies speaker scope and private echo checks to recovered replies', async t => {
  const send = provider(t, {rawMessage:true});
  const scoped = {...group, groupPrivateRecall:{id:'ashin', text:'妳：藏在咖啡店二樓角落的藍色信封'}};
  const {data, count} = await send(scoped, n => n === 1
    ? {content:'【瑪莎】不是我的回憶'}
    : {parsed:{messages:['瑪莎：不是我的回憶', '陳信宏：我在這裡']}});
  assert.equal(count, 2);
  assert.deepEqual(data.groupMessages, [{speaker:'ashin', text:'我在這裡'}]);
  const split = await send(scoped, () => ({content:{messages:[{speaker:'ashin',text:'我在這裡\n瑪莎：我也在'}]}}));
  assert.deepEqual(split.data.groupMessages, [{speaker:'ashin', text:'我在這裡'}]);
  const denied = await send(scoped, () => ({content:'【阿信】二樓角落的藍色信封'}), 502);
  assert.equal(denied.count, 1);
  assert.match(denied.data.error, /私訊/);
  assert.doesNotMatch(JSON.stringify(denied.data), /二樓角落的藍色信封/);
});

test('multiplayer games accept only exact audiences and bound the shared excerpt', async t => {
  const send = provider(t);
  const game = {
    roleFriendChat:true, gameMode:'flight', members:[{id:'x'}, {id:'y'}],
    transcript:[{speaker:'user', text:'輪到誰了'}],
    memberMemories:{x:'PERSONAL_X', y:'PERSONAL_Y'}, memory:'PERSONAL_UNSCOPED'
  };
  for (const ids of [['y','x'], ['x','x'], ['x'], ['y','z'], ['x','y','z'], undefined]) {
    const text = 'GAME_SHARED' + 'a'.repeat(1400) + 'TOO_LONG';
    const {prompt, count} = await send({...game, sharedGameRecall:{ids,text}},
      () => ({replies:[{speaker:'x', text:'換我了'}]}));
    assert.equal(count, 1);
    assert.equal(prompt.includes('GAME_SHARED'), ids?.join() === 'y,x');
    assert.doesNotMatch(prompt, /PERSONAL_|TOO_LONG/);
  }
});

const participants = [lead, 'masa'];
const scene = {
  channelMode:'date', characterId:lead, dateParticipants:participants,
  storySettings:{interactionMode:'story', outputMode:'story'},
  dateParticipantContext:'PERSONAL_DM', sharedDateContext:'DATE_SHARED',
  dateRelationshipMemory:{
    characters:[{characterId:lead, bond:'PERSONAL_BOND'}, {characterId:'masa', bond:'OTHER_BOND'}],
    dynamics:[
      {between:participants, knownTo:participants, audience:[...participants].reverse(), summary:'DYNAMIC_SHARED'},
      {between:participants, knownTo:participants, summary:'UNVERIFIED_LEGACY'},
      {between:participants, knownTo:participants, audience:[lead], summary:'UNVERIFIED_MISMATCH'},
      {between:participants, knownTo:participants, audience:[lead,lead], summary:'UNVERIFIED_DUPLICATE'}
    ],
    events:[{participants, summary:'EVENT_SHARED'}, {participants:[lead], summary:'PERSONAL_EVENT'}]
  }
};
const dateAnswer = () => ({
  paragraphs:Array.from({length:8},(_,i)=>({kind:'narration',
    text:(i?"第"+i+"幕":"他推開店門，笑了笑")+"玻璃上的水珠沿著窗框緩緩滑下，身後的風鈴又響了一次。".repeat(4)})),
  actionText:'推開店門', expressionText:'笑了笑'
});

test('outings exclude individual and unverifiable memories, even on older clients', async t => {
  const send = provider(t);
  for (const sharedDateContext of [scene.sharedDateContext, undefined]) {
    const {prompt, count} = await send({...scene, sharedDateContext}, dateAnswer);
    assert.equal(count, 1);
    assert.equal(prompt.includes('DATE_SHARED'), Boolean(sharedDateContext));
    assert.match(prompt, /DYNAMIC_SHARED/);
    assert.match(prompt, /EVENT_SHARED/);
    assert.doesNotMatch(prompt, /PERSONAL_|OTHER_BOND|UNVERIFIED_/);
  }
});

test('solo dates retain the selected participant’s private context', async t => {
  const send = provider(t);
  const {prompt} = await send({...scene, dateParticipants:[lead]}, dateAnswer);
  for (const key of ['PERSONAL_DM','PERSONAL_BOND','PERSONAL_EVENT']) assert.ok(prompt.includes(key), key);
  assert.doesNotMatch(prompt, /OTHER_BOND|DATE_SHARED/);
});

test('the final date prompt includes the public thread once only for the exact cast',async t=>{
  const send=provider(t);
  for(const roster of [[lead],participants]){
    for(const [ids,ok] of [[roster,true],[[...roster].reverse(),true],[['stone'],false],[[lead,lead],false],[[],false],[undefined,false]]){
      const {prompt}=await send({...scene,dateParticipants:roster,voomContext:'UNSCOPED-VOOM',
        dateVoom:{ids,text:'本人的公開回覆 PUBLIC-THREAD'}},dateAnswer);
      assert.equal(prompt.split('PUBLIC-THREAD').length-1,Number(ok));
      assert.doesNotMatch(prompt,/UNSCOPED-VOOM/);
      if(roster.length>1)assert.doesNotMatch(prompt,/PERSONAL_DM/);
    }
  }
});

test('private hints stay with one targeted band speaker and cannot be repeated publicly',async t=>{
  const send=provider(t);
  const groupPrivateRecall={id:'ashin',text:'妳：藏在咖啡店二樓角落的藍色信封'};
  const scoped={...group,groupPrivateRecall};
  const regular=()=>({messages:[allowed]});
  const answer=await send(scoped,regular);
  assert.match(answer.prompt,/二樓角落的藍色信封/);
  for(const ids of [undefined,['ashin','masa'],['masa']]){
    const body={...scoped,groupRecallSpeakers:ids};
    const {prompt}=await send(body,()=>({messages:[outsider]}));
    assert.doesNotMatch(prompt,/二樓角落的藍色信封/);
  }
  const {data}=await send(scoped,()=>({messages:[{...allowed,text:'二樓角落的藍色信封'}]}),502);
  assert.equal(data.groupMessages,undefined);
  assert.doesNotMatch(JSON.stringify(data),/二樓角落的藍色信封/);
  const publicText='二樓角落的藍色信封';
  const shared=await send({...scoped,messages:[{role:'user',content:publicText}]},()=>({messages:[{...allowed,text:publicText}]}));
  assert.equal(shared.data.groupMessages[0].text,publicText);
});

test('only the DM partner can answer a sudden switch to the band, never quoting the cause',async t=>{
  const send=provider(t);
  const ask={...group,messages:[{role:'user',content:'以后谁约我都不去了！'}],
    groupPrivateRecall:{id:'ashin',kind:'recent',text:'玩家：我在紫色天橋下等了兩小時\n你：她又臨時取消？'}};
  const result=await send(ask,()=>({messages:[outsider,{...allowed,text:'今天先別勉強，妳想回去就回去。'}]}));
  assert.equal(result.count,1);
  assert.match(result.prompt,/紫色天橋/);
  assert.match(result.prompt,/弦外之音/);
  const safe=await send(ask,()=>({messages:[{...allowed,text:'我在紫色天橋下等了兩小時'}]}));
  assert.equal(safe.data.groupMessages[0].speaker,'ashin');
  assert.doesNotMatch(JSON.stringify(safe.data),/紫色天橋/);
  const wider=await send({...ask,groupRecallSpeakers:undefined},()=>({messages:[allowed]}));
  assert.doesNotMatch(wider.prompt,/紫色天橋|剛從私聊回到群組/);
});

test('a divorce discussion stays private until the player mentions it in this turn',async t=>{
  const send=provider(t);
  const ask={...group,groupPrivateRecall:{id:'ashin',kind:'recent',text:'玩家：我们在谈离婚，離婚協議還沒簽。\n你：我聽著。'}};
  const replies=(...texts)=>()=>({messages:texts.map(text=>({...allowed,text}))});
  const contents=[
    '今天不想出去。',
    [{type:'text',text:'【近期群聊紀錄】\n瑪莎：離婚協議？\n【玩家最新'},
      {type:'text',text:'訊息】\n先不去了。\n\n請接續群聊自然回應。'}],
    '（回覆怪獸先前的訊息「你們要離婚嗎？」）\n別問了。'
  ];
  for(const content of contents){
    const body={...ask,messages:[{role:'user',content}]};
    const result=await send(body,replies('妳提了离婚。今天先不出門也行','離婚協議呢？','我有在聽'));
    assert.match(result.prompt,/不等於已經離婚/);
    assert.match(result.prompt,/不要勸和/);
    assert.match(result.prompt,/本輪未公開離婚/);
    assert.deepEqual(result.data.groupMessages.map(m=>m.text),['今天先不出門也行','我有在聽']);
  }
  const only=await send(ask,replies('離婚？'));
  assert.equal(only.count,1);
  assert.equal(only.data.groupMessages[0].speaker,'ashin');
  assert.doesNotMatch(JSON.stringify(only.data),/離婚|离婚|協議/);
  const split=await send(ask,replies('離','婚'));
  assert.doesNotMatch(split.data.groupMessages.map(m=>m.text).join(''),/離婚/);

  const shared=await send({...ask,messages:[{role:'user',content:'我们在谈离婚'}]},replies('離婚的事我有在聽','那份離婚協議呢'));
  assert.deepEqual(shared.data.groupMessages.map(m=>m.text),['離婚的事我有在聽']);
  const agreement=await send({...ask,messages:[{role:'user',content:'我說的是離婚協議'}]},replies('離婚協議這件事我想清楚了再回妳'));
  assert.equal(agreement.data.groupMessages[0].text,'離婚協議這件事我想清楚了再回妳');
  const other=await send({...ask,groupPrivateRecall:{...ask.groupPrivateRecall,text:'妳：今晚有排練嗎'}},replies('這部戲演到離婚了嗎'));
  assert.equal(other.data.groupMessages[0].text,'這部戲演到離婚了嗎');
  assert.doesNotMatch(other.prompt,/本輪未公開離婚/);
});

test('custom group protects the current private exchange only for its actual recipient',async t=>{
  const send=provider(t);
  const member={id:'reader',name:'小樹'},other={id:'other',name:'小夏'};
  const turn=(text,id=member.id)=>[{speaker:'user',text,visibleTo:[id]}];
  const memory='【群內語氣】先冷靜\n\n【你剛與玩家的私聊】只供本人理解\n玩家：我們在談離婚\n你：我有在聽\n\n【其他回憶】今天想喝紅茶';
  const body={roleFriendChat:true,roleGroup:true,members:[member,other],transcript:turn('我先走了'),
    memberMemories:{[member.id]:memory}};
  const answer=(text,speaker=member.id)=>()=>({replies:[{speaker,text}]});
  const held=await send(body,answer('離婚嗎？我有在聽'));
  assert.match(held.prompt,/本輪未公開離婚/);
  assert.deepEqual(held.data.roleReplies,[{speaker:member.id,text:'我有在聽'}]);
  const empty=await send(body,answer('我们要离婚？'));
  assert.equal(empty.data.roleReplies[0].speaker,member.id);
  assert.doesNotMatch(empty.data.roleReplies[0].text,/離婚|离婚/);
  const publicTurn=await send({...body,transcript:turn('我们在谈离婚')},answer('離婚的事我會認真聽'));
  assert.equal(publicTurn.data.roleReplies[0].text,'離婚的事我會認真聽');
  const outsiderTurn=await send({...body,transcript:turn('我先走了',other.id)},answer('晚點見',other.id));
  assert.doesNotMatch(outsiderTurn.prompt,/談離婚|本輪未公開離婚|剛從私聊回到群組/);
  const older=await send({...body,memberMemories:{[member.id]:
    '【你剛與玩家的私聊】\n玩家：晚餐想吃什麼\n\n【其他回憶】我們在談離婚'}},answer('晚點見'));
  assert.doesNotMatch(older.prompt,/本輪未公開離婚/);
  const dm=await send({...body,members:[member],roleGroup:false},answer('我們在談離婚'));
  assert.doesNotMatch(dm.prompt,/本輪未公開離婚|剛從私聊回到群組/);
  assert.equal(dm.data.roleReplies[0].text,'我們在談離婚');
});

test('public reply targets survive a busy thread in private, story, band and same-audience date turns',async t=>{
  const send=provider(t);
  const cue='玩家回覆瑪莎的留言（發文者：石頭），「我替你留位子」';
  const voomContext='【VOOM 公開互動】'+cue+'\n'+'石頭發文「散場」\n'.repeat(600)+'IRRELEVANT-TAIL';
  const actions=[
    [{characterId:lead},()=>'我記得'],
    [{characterId:'stone',storySettings:{interactionMode:'story',outputMode:'story'}},()=>'風從前門吹進來'],
    [group,()=>({messages:[allowed]})],
    [{...scene,dateVoom:{ids:participants,text:voomContext}},dateAnswer]
  ];
  for(const [body,respond] of actions){
    const {prompt}=await send({...body,voomContext},respond);
    assert.equal(prompt.split(cue).length-1,1);
    assert.match(prompt,/直接回覆的對象/);
    assert.match(prompt,/同行名單/);
    assert.doesNotMatch(prompt,/IRRELEVANT-TAIL/);
  }
});

test('role groups use recipient facts only in the right actor’s prompt, independently of their DM',async t=>{
  const send=provider(t);
  const members=[{id:'monster',name:'怪獸'},{id:'stone',name:'石頭'}];
  const memory='【你與玩家的共同經歷】\n昨天 約會｜同行：妳、怪獸。茶具店\n\n'+'前情\n'.repeat(1400)+
    '\n\n【VOOM 公開互動】玩家回覆阿信的留言，發文者瑪莎';
  const {prompt}=await send({roleFriendChat:true,roleGroup:true,members,memberMemories:{monster:memory},
    transcript:[{speaker:'user',text:'我回的是誰啦？',visibleTo:['monster','stone']}]},
    ()=>({replies:members.map(p=>({speaker:p.id,text:'剛到啊'}))}));
  const calls=JSON.parse(prompt).map(call=>JSON.stringify(call));
  assert.equal(calls.length,2);
  const mine=calls.find(call=>call.includes('茶具店'));
  assert.match(mine,/玩家回覆阿信的留言/);
  assert.match(mine,/直接回覆的對象/);
  assert.doesNotMatch(calls.find(call=>call!==mine),/茶具店|回覆阿信的留言|直接回覆的對象/);
});

test('a long solo-date recall keeps the witnesses and the latest revision, never a malformed cast',async t=>{
  const send=provider(t);
  const cue='約會｜茶山（同行：妳、瑪莎、石頭）';
  const extra={...scene,memories:[{category:'shared',text:'PRIVATE_TICKET'}],dateParticipants:[lead],dateParticipantContext:'【跨聊天室經歷】\n'+cue+'\n\n'+
    '回憶'.repeat(5200)+'改成週五',dateVoom:{ids:[lead],text:'公開留言處'}};
  const {prompt}=await send(extra,dateAnswer);
  assert.match(prompt,/茶山（同行：妳、瑪莎、石頭）/);
  assert.match(prompt,/改成週五/);
  assert.match(prompt,/提到某人/);
  for(const dateParticipants of [[lead,lead],[lead,'unknown'],['unknown']]){
    const bad=await send({...extra,dateParticipants},dateAnswer);
    assert.doesNotMatch(bad.prompt,/茶山|改成週五|公開留言處|PERSONAL_BOND|PRIVATE_TICKET/);
  }
});

test('a changed public recipient refreshes the live prompt without changing the private conversation or reusable prefix',async t=>{
  const send=provider(t);
  const messages=Array.from({length:49},(_,i)=>({role:i%2?'assistant':'user',content:i===48?'剛剛我是在回誰？':'聊天'+i}));
  const report=async(target,variant={})=>{
    const voomContext='【VOOM 公開互動】玩家回覆'+target+'的留言，發文者石頭';
    const result=await send({characterId:lead,messages,voomContext,...variant},()=>'嗯');
    const request=JSON.parse(result.prompt)[0];
    const system=request.filter(m=>m.role==='system');
    assert.equal(system.map(m=>m.content).join('').split(voomContext).length,2);
    assert.deepEqual(request.filter(m=>m.role!=='system'),messages);
    return system;
  };
  const first=await report('瑪莎'),next=await report('冠佑');
  assert.equal(first.length,2);
  assert.deepEqual(first[0],next[0]);
  assert.doesNotMatch(next[1].content,/玩家回覆瑪莎/);
  for(const provider of ['openai','custom'])await report('瑪莎',{apiConfig:{provider,baseUrl:'https://example.org/v1',apiKey:'offline-only',model:'offline'}});
});
