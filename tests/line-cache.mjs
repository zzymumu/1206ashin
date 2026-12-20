// node tests/line-cache.mjs. Exercise the browser's history builder and the
// Worker together. No external API calls or player data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker from '../worker/index.js';

const lead = 'chen';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const history = runInNewContext('(' + html.slice(html.indexOf('  function buildLineApiHistory('),
  html.indexOf('  function buildLineHistoryRecallContext(')) + ')', {
  isLineVoiceScaffoldMessage: () => false, isLineInternalScaffoldMessage: () => false,
  lineApiContent: m => m.content, mergeLineApiContent: (a,b) => a+'\n\n'+b
});
const fixture = Array.from({length:800}, (_, i) => ({
  role: i%2 ? 'assistant' : 'user', content: (i%2 ? '我到了' : '在老地方喔')+i
}));
const base = {
  apiConfig:{provider:'deepseek', model:'deepseek-v4-pro', apiKey:'offline-only'},
  characterId:lead, currentTime:{date:'2026-12-14', time:'12:07', weekday:'星期一'},
  storySettings:{storyPeriod:'1997', currentStoryYear:1997, storyWorld:'modern'},
  memories:[{category:'preference',text:'咖啡無糖'}, {category:'preference',text:'紅茶半糖'}],
  groupContext:'瑪莎：我們在二樓', voomContext:'大家去公園', historyRecallContext:'昨天約好去看海'
};
const user = content => ({role:'user',content});
const msgs = (n=100, text='今天去哪') => [...history(fixture.slice(0,n),600,90000,text),user(text)];
const system = req => req.messages.filter(m=>m.role==='system').map(m=>m.content).join('');
const turns = req => req.messages.filter(m=>m.role!=='system');
let runs, log, failure, usage;
const saved = {fetch:globalThis.fetch, info:console.info};
console.info = (title, data) => { if (title.includes('completion received')) log=data };
globalThis.fetch = async (url,init) => {
  const req = JSON.parse(init.body);
  runs.push(req);
  if (failure && runs.length===1) return Response.json({error:{message:failure}}, {status:400});
  const content = req.response_format ? '{"messages":[{"speaker":"masa","text":"走啊"}]}'
    : system(req).includes('【群聊訊息格式】') ? '瑪莎：走啊' : '好啊，走';
  return Response.json({choices:[{message:{content},finish_reason:'stop'}],usage});
};
async function send(body={},error='') {
  runs=[]; failure=error; log=undefined;
  const res=await worker.fetch(new Request('https://example.test/chat',{method:'POST',
    headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},
    body:JSON.stringify({...base,messages:msgs(),...body})}),{});
  assert.equal(res.status,200,await res.text());
  assert.equal(runs.length,error?2:1);
  return runs.at(-1);
}

try {
  const first = await send({messages:msgs(100,'咖啡')});
  const next = await send({messages:msgs(100,'紅茶')});
  assert.deepEqual(turns(first),JSON.parse(JSON.stringify(msgs(100,'咖啡'))));
  assert.equal(first.messages.filter(m=>m.role==='system').length,2);
  assert.ok(system(first).includes('咖啡無糖') && system(first).includes('紅茶半糖'));
  assert.equal(system(first).indexOf('咖啡無糖')<system(first).indexOf('紅茶半糖'),
    system(next).indexOf('咖啡無糖')<system(next).indexOf('紅茶半糖'));
  assert.equal(first.thinking.type,lead==='chen'?'enabled':'disabled');
  if (lead==='chen') assert.equal(first.reasoning_effort,'high');
  assert.equal(log.cacheMissRatePercent,null);
  usage={prompt_tokens:1000,prompt_cache_hit_tokens:875,prompt_cache_miss_tokens:125};
  const changed=await send({messages:msgs(102),historyRecallContext:'今晚改去夜市',
    currentTime:{date:'2026-12-14',time:'12:17'},memories:[{category:'shared',text:'不喝牛奶'}]});
  assert.equal(log.cacheMissRatePercent,12.5);
  assert.equal(log.cacheHitRatePercent,87.5);
  assert.deepEqual(first.messages.slice(0,65),changed.messages.slice(0,65));
  assert.deepEqual(changed.messages.at(-1),user('今天去哪'));
  assert.match(system(changed),/12:17/);
  assert.doesNotMatch(system(changed),/12:15/);
  assert.match(system(changed),/今晚改去夜市/);
  assert.match(system(changed),/不喝牛奶/);
  assert.doesNotMatch(system(changed),/昨天約好去看海|咖啡無糖/);
  const other=await send({storySettings:{...base.storySettings,currentStoryYear:2008},
    characterId:'stone',groupContext:'新群聊',voomContext:'另一篇',historyRecallContext:''});
  assert.match(system(other),/目前故事年份 2008/);
  assert.doesNotMatch(system(other),/我們在二樓|大家去公園|昨天約好去看海/);
  assert.notEqual(first.messages[0].content,other.messages[0].content);
  const files=await send({uploadedSimulatorMode:true,uploadedDocuments:[{name:'角色設定',text:'獨立宇宙測試'}]});
  assert.ok(files.messages[0].content.includes('獨立宇宙測試'));
  assert.doesNotMatch(system(files),/咖啡無糖/);
  const group=await send({characterId:'group',groupMode:true,groupContext:'',memories:[],historyRecallContext:''});
  assert.equal(group.response_format, undefined);
  assert.equal(group.messages.filter(m=>m.role==="system").length,2);
  assert.doesNotMatch(system(group),/昨天約好去看海|咖啡無糖/);
  const fallback=await send({},'System messages must come first');
  assert.equal(system(fallback),system(runs[0]));
  assert.deepEqual(turns(fallback),turns(runs[0]));
  assert.equal(fallback.messages.length,102);
  for (const options of [{channelMode:'instagram'}, {channelMode:'voom'},
    {apiConfig:{...base.apiConfig,provider:'openai'}}, {voiceReplyMode:true},
    {apiConfig:{...base.apiConfig,provider:'custom',baseUrl:'https://example.com/v1'}}]) {
    const req=await send(options);
    assert.equal(req.messages.filter(m=>m.role==='system').length,1);
  }
  for(let i=600;i<650;i+=2) {
    const list=msgs(i);
    assert.ok(list.length>=599&&list.length<=615);
    if ((i-600)%16) assert.deepEqual(list[0],msgs(i-2)[0]);
    assert.deepEqual(JSON.parse(JSON.stringify(list.slice(-599,-1))),fixture.slice(i-598,i));
    const req=await send({messages:list});
    assert.deepEqual(turns(req),JSON.parse(JSON.stringify(list)));
    assert.ok(turns(req).reduce((len,m)=>len+m.content.length,0)<=90000);
  }
  const dense=fixture.map(m=>({...m,content:'字'.repeat(450)}));
  const trimmed=history(dense,600,90000,'再一則');
  assert.ok(trimmed.length*450+3<=90000);
  const photo=fixture.slice(0,610);
  photo[0]=user([{type:'image_url',image_url:{url:'data:image/png;base64,AAAA'}}]);
  assert.deepEqual(history(photo,600,90000,'哈囉'),history(photo,600,90000));
  // Dense chat must include the entire original 90k window verbatim. The
  // optional leading pairs stay real, in order, and never exceed 4500 chars.
  const denseChat=fixture.map((m,i)=>({...m,content:String(i)+'x'.repeat(i%2?665:112)}));
  let normalMoves=0,cacheMoves=0,prevNormal,prevCached;
  for(let n=680;n<=728;n+=2){
    const raw=denseChat.slice(0,n);
    const normal=history(raw,600,90000,'這一輪');
    const cached=history(raw,600,90000,'這一輪',true);
    assert.deepEqual(cached.slice(-normal.length),normal);
    assert.deepEqual(JSON.parse(JSON.stringify(cached)),raw.slice(-cached.length));
    assert.equal(cached[0].role,'user');
    const length=list=>list.reduce((sum,m)=>sum+m.content.length,0);
    assert.ok(length(cached)-length(normal)<=4500);
    assert.ok(length(cached)+3<=94500);
    if(n>680){
      normalMoves+=Number(normal[0].content!==prevNormal);
      cacheMoves+=Number(cached[0].content!==prevCached);
    }
    prevNormal=normal[0].content;prevCached=cached[0].content;
    if(n===680||n===728){
      const messages=[...cached,user('這一輪')];
      const upstream=await send({messages});
      assert.deepEqual(turns(upstream),JSON.parse(JSON.stringify(messages)));
    }
  }
  assert.ok(cacheMoves<normalMoves/3);
  assert.deepEqual(history(fixture,600,90000,'你好',true),history(fixture,600,90000,'你好'));
  const exact=[...Array.from({length:12},(_,i)=>({role:i%2?'assistant':'user',content:'字'.repeat(7800)})),user('好'.repeat(900))];
  assert.deepEqual(turns(await send({messages:exact})),exact);
  for(const changes of [{messages:[...exact.slice(0,-1),user('好'.repeat(901))]},
     {channelMode:'instagram'},{apiConfig:{...base.apiConfig,provider:'openai'}},{characterId:'group',groupMode:true}]){
    const bounded=turns(await send({messages:exact,...changes}));
    assert.equal(bounded[0].role,'user');
    assert.deepEqual(bounded,(changes.messages||exact).slice(2));
  }
  const imageChat=fixture.slice(0,620);
  imageChat[66]=user([{type:'text',text:'舊照片'},{type:'image_url',image_url:{url:'data:image/png;base64,AAAA',detail:'low'}}]);
  function withImage(n){
    return [...history(imageChat.slice(0,n),600,90000,'圖片還在',true),user('圖片還在')];
  }
  // If the 601st input is an image, it must stay outside the normal window.
  const edge=fixture.slice(0,610);
  edge[10]=imageChat[66];
  assert.deepEqual(JSON.parse(JSON.stringify(history(edge,600,90000,'哈囉',true))),fixture.slice(12,610));
  const visionConfig={...base.apiConfig,visionModel:'deepseek-flash'};
  const previousPhoto=await send({messages:withImage(602),apiConfig:visionConfig});
  const nextPhoto=await send({messages:withImage(604),apiConfig:visionConfig,voomContext:'有留言'});
  assert.equal(nextPhoto.model,visionConfig.visionModel);
  assert.deepEqual(previousPhoto.messages.slice(0,577),nextPhoto.messages.slice(0,577));
  assert.deepEqual(turns(nextPhoto),JSON.parse(JSON.stringify(withImage(604))));
  assert.equal(turns(nextPhoto).filter(m=>Array.isArray(m.content)).length,1);

  assert.equal(nextPhoto.messages.filter(m=>m.role==="system").length,2);
  const freshPhoto=await send({messages:[...fixture.slice(0,100),imageChat[66]],apiConfig:visionConfig});
  assert.equal(freshPhoto.messages.filter(m=>m.role==="system").length,1);
  assert.equal(freshPhoto.model,visionConfig.visionModel);
  assert.deepEqual(freshPhoto.messages.at(-1),imageChat[66]);
  const olderPhoto=await send({messages:[...edge,user('還在嗎')],apiConfig:visionConfig});
  assert.equal(olderPhoto.model,visionConfig.model);
  assert.deepEqual(turns(olderPhoto),[...fixture.slice(12,610),user('還在嗎')]);
  const author=lead==='chen'?'ashin':lead;
  const note={apiConfig:base.apiConfig,roleFriendChat:true,gameMode:'shared-notes',
    members:[{id:author,name:lead==='chen'?'陳信宏':'溫尚翊'}],
    storySettings:base.storySettings,transcript:[{speaker:'user',text:'記得買牛奶'}]};
  const drafts=[];
  for (const noteComment of [false,true]) {
    runs=[];
    globalThis.fetch=async (_,init)=>{
      const req=JSON.parse(init.body);
      runs.push(req);
      drafts.push(system(req));
      const content=JSON.stringify({replies:[{speaker:author,text:'還要買蛋'}]});
      return Response.json({choices:[{message:{content}}]});
    };
    const res=await worker.fetch(new Request('https://example.test/chat',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({...note,noteComment})}),{});
    assert.equal(res.status,200);
    assert.equal(runs.length,1);
  }
  assert.ok(drafts[0].length>4000);
  assert.equal(drafts[0].slice(0,-500),drafts[1].slice(0,drafts[0].length-500));
  assert.match(drafts[0],/備忘錄全文/);
  assert.match(drafts[1],/留言內容/);
  console.log(lead,'LINE and Notes cache tests passed');
} finally {
  globalThis.fetch=saved.fetch;
  console.info=saved.info;
}
