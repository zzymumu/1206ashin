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
  return async (body, respond, expectedStatus = 200) => {
    calls.length = 0;
    answer = respond;
    const request = new Request('https://example.test/chat', {
      method:'POST', headers:{Origin:'https://zzymumu.github.io', 'Content-Type':'application/json'},
      body:JSON.stringify({
        apiConfig:{provider:'deepseek', model:'deepseek-v4-pro', apiKey:'offline-only'},
        messages:[{role:'user', content:'還記得嗎'}], ...body
      })
    });
    const response = await worker.fetch(request, {});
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
