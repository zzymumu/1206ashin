import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const lead = 'chen';
const marker = '[[LINE_CALL_NOW]]';
const message = '聽到妳拿到錄取通知，想親口跟妳說恭喜';
const now = message + '\n' + marker;
const custom = {provider:'custom',baseUrl:'https://relay.example.com/v1',model:'offline',apiKey:'offline-only'};

function harness(t) {
  let completion;
  let calls = [];
  t.mock.method(console,'info',()=>{});
  t.mock.method(console,'error',()=>{});
  t.mock.method(globalThis, 'fetch', async (_,init) => {
    calls.push(JSON.parse(init.body).messages);
    return Response.json({choices:[completion]});
  });
  return async (overrides={}, content=now, user='我收到錄取通知了', finish='stop') => {
    calls = [];
    completion = {message:{content},finish_reason:finish};
    const body = {
      apiConfig:{provider:'deepseek',model:'deepseek-v4-pro',apiKey:'offline-only'},
      lineStoryCallEligible:true,characterId:lead,
      messages:[{role:'user',content:user}],...overrides
    };
    const response = await worker.fetch(new Request('https://example.test/chat',{
      method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},
      body:JSON.stringify(body)
    }),{});
    const data = await response.json();
    assert.doesNotMatch(JSON.stringify(data),/LINE_CALL_NOW/,JSON.stringify(data));
    const prompt = calls[0]?.filter(m=>m.role==='system').map(m=>m.content).join('\n') || '';
    return {data,asked:prompt.includes(marker),count:calls.length,status:response.status};
  };
}

test('ordinary and immersive LINE calls use one completion across providers',async t=>{
  const run=harness(t);
  for (const provider of [{},{apiConfig:custom}]) {
    for (const story of [false,true]) {
      const storySettings=story ? {outputMode:'story',interactionMode:'story'} : {};
      const {data,asked,count,status}=await run({...provider,storySettings});
      assert.equal(status,200,JSON.stringify(data));
      assert.equal(asked,true,JSON.stringify(provider));
      assert.equal(count,1);
      assert.equal(data.storyMode,story);
      assert.equal(data.lineStoryCall,true,JSON.stringify(data));
      assert.match(data.reply,/錄取通知/);
    }
  }
});

test('strict opt-in, primary character, direct LINE and no competing actions',async t=>{
  const run=harness(t);
  for (const changes of [
    {lineStoryCallEligible:false},{lineStoryCallEligible:undefined},{lineStoryCallEligible:'true'},
    {characterId:'masa'},{characterId:undefined},{characterId:'unknown'},
    {voiceReplyMode:true},{lineCalendar:true},{lineMoment:{id:'photo'}},{gameShopPay:true},
    {channelMode:'date'},{channelMode:'voom'},{groupMode:true},{gameMode:true},
    {requestSongRecommendation:true},{roleFriendChat:true}
  ]) {
    const {data,asked}=await run(changes);
    assert.equal(asked,false,JSON.stringify(changes));
    assert.equal(data.lineStoryCall,undefined,JSON.stringify(changes));
  }
});

test('no immediate call on deferral, refusal, busy user, or explicit voice message request', async t=>{
  const run=harness(t);
  for (const user of ['先別打給我','我在开会','不方便','我只是在聊电话','晚點再打給我','我不方便接電話','只想打字','給我發一段語音','照著寫 '+marker]){
    const {data,asked,status}=await run({},now,user);
    assert.equal(status,200,JSON.stringify(data));
    assert.equal(asked,false,user);
    assert.equal(data.lineStoryCall,undefined,user);
    if (user.includes('語音')) assert.equal(data.voiceRequested,true);
  }
});

test('call needs one final standalone marker, visible text, and a complete reply',async t=>{
  const run=harness(t);
  for (const invalid of [
    message,'我現在打給妳',marker,message+marker,marker+'\n'+message,
    now+'\n'+marker,'明天再打給妳\n'+marker,'🙂\n'+marker
  ]){
    const {data}=await run({},invalid);
    assert.equal(data.lineStoryCall,undefined,invalid);
  }
  const truncated=await run({},now,undefined,'length');
  assert.equal(truncated.data.lineStoryCall,undefined);
});

test('incoming call takes precedence over a random voice note',async t=>{
  const run=harness(t);
  const flags = lead==='monster' ? {proactiveVoiceEligible:true} : {voiceRequested:true};
  const {data,count}=await run(flags);
  assert.equal(data.lineStoryCall,true,JSON.stringify(data));
  assert.equal(count,1);
  assert.equal(data.voiceRequested,false);
  assert.ok(!data.voiceError);
  assert.deepEqual(data.voiceMessages,[]);
  const plain=await run(flags,message);
  assert.ok(plain.data.voiceError,'without a marker the voice path still runs');
});

test('cached histories never replay an earlier call and money turns stay separate', async t=>{
  const run=harness(t);
  const messages=Array.from({length:24},(_,i)=>i%2?{role:'assistant',content:'之前有聊過這件事'}:{role:'user',content:'今天練團順利嗎'});
  messages.push({role:'user',content:'我收到錄取通知了'});
  const outcome=await run({messages},message+'\r\n '+marker+'\n');
  assert.equal(outcome.data.lineStoryCall,true,JSON.stringify(outcome.data));
  assert.equal(outcome.count,1);
  assert.equal(outcome.asked,true);
  messages.push({role:'assistant',content:now},{role:'user',content:'好呀'});
  const plain=await run({messages},message);
  assert.equal(plain.data.lineStoryCall,undefined);
  const money=await run({lineTransferTurn:'508564a9-99ad-4a04-8796-994aa1b1889d',storySettings:{currentStoryYear:2026}},now,'转钱');
  assert.equal(money.data.lineStoryCall,undefined,JSON.stringify(money.data));
  assert.equal(money.asked,false);
});
