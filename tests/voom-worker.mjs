// Run the production chat endpoint and inspect the final model request offline.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {voomAction,voomResponse} from '../worker/voom.js';
const lead='chen',ash=lead==='chen'?'chen':'ashin';
const settings={storyPeriod:'1997',currentStoryYear:1997,storyWorld:'modern',...(lead==='chen'?
  {playerIdentity:{name:'小葵',occupation:'底片行工讀生'},currentScene:{event:'沖錯一捲底片'},characterVersionNotes:'最近要搬家',relationship:{status:'舊室友'}}:
  {playerIdentity:'底片行工讀生',currentPlot:'沖錯一捲底片',monsterPersona:'最近要搬家',relationship:'custom',relationshipCustom:'舊室友'})};
const secret='半夜約在車站北邊的長椅';
const thread='玩家回覆阿信「我留靠窗的座位」';
const turn=(kind,characterId=lead)=>({channelMode:'voom',characterId,voomOriginalPost:kind==='post',
  voomTurn:{characterId,kind,recall:secret},ashinRelationshipStatus:'dating'});
function harness(t){
  const original=globalThis.fetch,log=console.info;
  t.after(()=>{globalThis.fetch=original;console.info=log});
  console.info=()=>{};
  return async(extra,output='有風的那一邊喔')=>{
    const calls=[];
    globalThis.fetch=async(url,init)=>{
      calls.push(JSON.parse(init.body));
      return Response.json({choices:[{message:{content:output},finish_reason:'stop'}]});
    };
    const body={apiConfig:{provider:'deepseek',model:'deepseek-v4-pro',apiKey:'offline-only'},
      characterId:lead,storySettings:settings,currentTime:{date:'2026-12-16',time:'13:40'},
      voomContext:thread,messages:[{role:'user',content:'今天車站下雨了'}],...extra};
    const res=await worker.fetch(new Request('https://example.test/chat',{method:'POST',
      headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},body:JSON.stringify(body)}),{});
    const data=await res.json();
    assert.equal(calls.length,1);
    const messages=calls[0].messages;
    const system=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n');
    return {system,data,status:res.status,publicText:JSON.stringify(messages.filter(m=>m.role!=='system'))};
  };
}
test('VOOM uses this story, active character and private background for posts and replies without creating LINE actions',async t=>{
  const send=harness(t);
  for(const kind of ['post','reply']){
    const {system,publicText,data,status}=await send(turn(kind));
    assert.equal(status,200,data.error);
    for(const phrase of [secret,thread,'最近要搬家','沖錯一捲底片','舊室友','【VOOM 互動規則】','不得透露'])assert.ok(system.includes(phrase),phrase);
    assert.ok(!publicText.includes(secret));
    assert.deepEqual(data,{reply:'有風的那一邊喔'});
  }
  const {system}=await send(turn('reply',ash));
  if(ash==='ashin'){
    assert.match(system,/阿信和玩家目前的關係是已確認交往/);
    assert.doesNotMatch(system,/你和玩家是熟識的團員朋友|阿信、石頭、冠佑維持朋友/);
  }
  const uploaded=await send({...turn('reply',ash),uploadedSimulatorMode:true,uploadedDocuments:[{name:'角色卡',text:'茶館的獨立設定'}]});
  assert.ok(uploaded.system.includes('茶館的獨立設定'));
  assert.ok(!uploaded.system.includes('阿信和玩家目前的關係是已確認交往'));
});
test('VOOM comments and DMs remain separate, no private fields on peer posts and no malformed or echoed text published',async t=>{
  const send=harness(t);
  const response=JSON.stringify({comment:'靠窗那個位置喔',privateMessage:secret,replyToCommentId:'voom-abc'});
  const result=await send(turn('reaction'),response);
  assert.equal(result.status,200,result.data.error);
  assert.deepEqual(JSON.parse(result.data.reply),JSON.parse(response));
  const peer=await send(turn('peer','stone'),response);
  assert.deepEqual(JSON.parse(peer.data.reply),{comment:'靠窗那個位置喔',privateMessage:'',replyToCommentId:''});
  for(const [kind,bad] of [['reaction',response.slice(0,-1)],['reply',response],['post',secret],['reply','[[VOICE_MESSAGE]]好']]){
    const {data,status}=await send(turn(kind),bad);
    assert.equal(status,502);
    assert.equal(data.reply,undefined);
    assert.ok(!JSON.stringify(data).includes(secret));
  }
  const parsed=voomAction(turn('reply'),lead);
  assert.equal(voomResponse(parsed,secret,x=>x,secret).reply,secret);
});
test('public VOOM reply is visible to LINE without backstage recall in unrelated, IG or wrong-character requests',async t=>{
  const send=harness(t);
  const extra=turn('reply');
  for(const body of [{},{...extra,channelMode:'instagram'},{...extra,channelMode:'line'},
      {...extra,characterId:'masa'},{channelMode:'voom'}]){
    const {system,status,data}=await send(body);
    assert.equal(status,200,data.error);
    assert.ok(system.includes(thread));
    assert.ok(!system.includes(secret));
    assert.ok(!system.includes('【VOOM 互動規則】'));
  }
});

test('all five authors have distinct post directions without private-chat formatting, and an uploaded card has priority',async t=>{
  const send=harness(t);
  const directions=[[ash,'照你自己的聯想走'],['monster','手邊在忙什麼'],['masa','哪裡不對勁'],
    ['guanyou','偶爾替自己辯一句'],['stone','耳朵聽見的聲音']];
  const recent=['昨天弄丟的東西','還在找'];
  for(const [id,hint] of directions){
    const post=turn('post',id);
    Object.assign(post.voomTurn,{tails:['啦','不可拿來當語尾'],recent});
    const {system,status,data}=await send(post);
    assert.equal(status,200,data.error);
    for(const s of [hint,'可以像朋友都知道前因','昨天弄丟的東西','「啦」','沖錯一捲底片'])assert.ok(system.includes(s),id+' '+s);
    for(const [other,otherHint] of directions)if(other!==id)assert.ok(!system.includes(otherHint));
    for(const s of ['【一對一聊天規則】','不可拿來當語尾','只回應玩家這個聊天室裡的話','只輸出你會直接傳給玩家的 LINE 訊息',
                    '所有回覆只輸出 LINE 訊息內容','使用 LINE 日常聊天方式回覆，只輸出阿信會傳送的訊息文字'])
      assert.ok(!system.includes(s),id+' '+s);
  }
  const custom=await send({...turn('post',ash),uploadedSimulatorMode:true,uploadedDocuments:[{name:'設定',text:'自訂人設優先'}]});
  assert.ok(custom.system.includes('自訂人設優先'));
  assert.ok(!custom.system.includes('照你自己的聯想走'));
});
