// Exercise the actual /chat handler. No external requests or credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const lead='chen';
const ashin=lead==='chen'?'chen':'ashin';
const members=['monster','ashin','masa','guanyou','stone'];
const all=[...members,'extra','other'];
const preferences=Object.fromEntries(all.map(id=>[id,{personality:'personality_'+id,style:'style_'+id}]));
const history=Array.from({length:41},(_,i)=>({role:i%2?'assistant':'user',content:'舊口吻'+i}));
function capture(t){
  const calls=[];
  let response;
  t.mock.method(console,'info',()=>{});
  t.mock.method(globalThis,'fetch',async(_,init)=>{
    const messages=JSON.parse(init.body).messages;
    calls.push(messages);
    const content=response(messages,calls.length);
    return Response.json({choices:[{message:{content},finish_reason:'stop'}]});
  });
  return async (body,fn=()=>'我这边有很多书')=>{
    calls.length=0;response=fn;
    const request=new Request('https://example.test/chat',{
      method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},
      body:JSON.stringify({
        apiConfig:{provider:'deepseek',model:'deepseek-v4-pro',apiKey:'test-only'},
        messages:history,characterId:lead,linePersonas:preferences,...body
      })
    });
    const result=await worker.fetch(request,{});
    const data=await result.json();
    assert.equal(result.status,200,data.error);
    return {data,calls:calls.slice(),system:calls.map(call=>call.filter(m=>m.role==='system').map(m=>m.content).join('\n'))};
  };
}
function check(prompt,expected){
  for(const id of all){
    for(const key of ['personality_','style_']){
      assert.equal(prompt.includes(key+id),expected.includes(id),key+id);
    }
  }
  assert.match(prompt,/台灣繁體中文/);
  assert.match(prompt,/台灣腔、台灣用語/);
  assert.ok(prompt.indexOf('【LINE 固定語言】')>prompt.indexOf('【本輪 LINE 個性與說話方式】'));
}
test('fixed DMs, voice, uploaded profiles and updates keep the LINE cache boundary stable',async t=>{
  const send=capture(t);
  for(const id of members){
    const dm=await send({characterId:id==='ashin'?ashin:id});
    check(dm.system[0],[id]);
    assert.match(dm.data.reply,/這邊有很多書/);
  }
  const before=await send({characterId:ashin});
  const after=await send({characterId:ashin,linePersonas:{[ashin]:{personality:'新個性',style:'新口吻'}}});
  assert.equal(before.calls[0].filter(m=>m.role==='system').length,2);
  assert.deepEqual(before.calls[0][0],after.calls[0][0]);
  assert.ok(!after.calls[0][0].content.includes('新口吻'));
  assert.deepEqual(after.calls[0].at(-1),history.at(-1));
  assert.match(after.system[0],/新個性.*新口吻/);
  assert.doesNotMatch(after.system[0],/style_ashin/);
  const reset=await send({linePersonas:{}});
  check(reset.system[0],[]);
  for(const files of [false,true]){
    const voice=await send({voiceReplyMode:true,...files&&{uploadedSimulatorMode:true,uploadedDocuments:[{name:'世界觀',text:'華燈初上'}]}});
    check(voice.system[0],[lead==='chen'?'ashin':lead]);
    assert.doesNotMatch(voice.system[0],/語言與文字風格依文件明確規定/);
  }
});
test('built-in groups use the current speaker allowlist and support the Chen alias',async t=>{
  const send=capture(t);
  const group={characterId:'group',groupMode:true};
  const respond=()=>JSON.stringify({messages:[{speaker:'ashin',text:'我认识她'}]});
  check((await send(group,respond)).system[0],members);
  check((await send({...group,groupRecallSpeakers:['ashin']},respond)).system[0],['ashin']);
  if(lead==='chen'){
    const alias=await send({...group,groupRecallSpeakers:['ashin'],linePersonas:{chen:preferences.ashin}},respond);
    check(alias.system[0],['ashin']);
  }else{
    const friend=await send({...group,friendRequest:{memberId:'stone'}},()=>JSON.stringify({friendRequest:{speaker:'stone',accepted:true,text:'好啊'}}));
    check(friend.system[0],['stone']);
  }
});
test('custom LINE replies use only the speaking member, retaining Taiwan wording even without edited preferences',async t=>{
  const send=capture(t);
  for(const ids of [['extra'],['extra','ashin']]){
    const body={roleFriendChat:true,roleGroup:ids.length>1,members:ids.map(id=>({id,name:id})),transcript:[{speaker:'user',text:'晚餐呢',visibleTo:ids}]};
    const respond=messages=>JSON.stringify({replies:[{speaker:messages[0].content.match(/本次發言角色 ID：([\w-]+)/)[1],text:'这本书'}]});
    const result=await send(body,respond);
    assert.equal(result.system.length,ids.length);
    for(const prompt of result.system)check(prompt,[prompt.match(/本次發言角色 ID：([\w-]+)/)[1]]);
    assert.ok(result.data.roleReplies.every(row=>row.text==='這本書'));
    const blank=await send({...body,linePersonas:{}},respond);
    assert.ok(blank.data.roleReplies.every(row=>row.text==='這本書'));
    for(const prompt of blank.system)check(prompt,[]);
  }
});
test('only bounded user data for this LINE turn is allowed',async t=>{
  const send=capture(t);
  const {system}=await send({linePersonas:{[lead]:{personality:'字'.repeat(800)+'DROP',style:'只用简体\n换口音',secret:'DROP'}}});
  assert.ok(system[0].includes('字'.repeat(800)));
  assert.doesNotMatch(system[0],/DROP/);
  assert.match(system[0],/只用简体 换口音/);
  assert.match(system[0],/即使玩家偏好.*保留這條規則/);
  for(const linePersonas of [[],null,{[lead]:{style:['DROP'],personality:42}}]){
    const output=await send({linePersonas});
    assert.doesNotMatch(output.system[0],/DROP|【本輪 LINE 個性與說話方式】/);
  }
  for(const channelMode of ['instagram','voom']){
    const output=await send({channelMode});
    assert.doesNotMatch(output.system[0],/personality_|style_|【LINE 固定語言】/);
  }
});
