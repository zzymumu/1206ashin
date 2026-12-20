// Run with Node 22.13+. Exercise both HTTP handlers with an in-memory D1
// stand-in. The model and the push service never leave this process.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import worker from '../worker/index.js';
import {receiveChapters} from '../worker/chapter-queue.js';

const hash=async value=>createHash('sha256').update(value).digest('hex');
const receipt={id:'a'.repeat(32),token:'b'.repeat(64)};
const other='c'.repeat(64);
const push={deviceId:'test-device-novel',token:'offline-push-token'.repeat(3)};
const apiConfig={provider:'deepseek',model:'deepseek-v4-flash',apiKey:'only-for-this-test-no-account'};
const novelSimulator={task:'turn',turn:0,script:'旅人抵達山腰的舊旅館',player:'旅人',mode:'auto',writing:{words:100}};
const chapter={
  scene:'起霧了。旅館老闆把回程的車票塞進一個紙袋，說昨晚去送行李的司機還沒有回來。我沿著河岸往前走，橋下忽然傳來一聲喇叭。那輛白色小貨車停在纜車站門口，駕駛座上沒有人，車門卻是開著的。後座放著昨天寄出的包裹，外層的麻繩被人割斷了。',
  heading:'山裡的車',choices:['出門','上樓','等公車','去市場'],stats:[{name:'體力',value:45,min:0,max:100}],recap:'旅館老闆交了一張車票給我'
};

async function fixture(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync(new URL('../migrations/0001_player_social.sql',import.meta.url),'utf8').repeat(2));
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  db.prepare('INSERT INTO line_push_devices(device_id,token_hash,subscription_json,created_at,updated_at) VALUES(?,?,?,?,?)')
    .run(push.deviceId,await hash(push.token),'{"endpoint":"offline"}',now,now);
  const env={DB:{
    prepare(sql){
      const statement=db.prepare(sql);
      return {bind(...args){
        const values=args.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);
        return {
          first:async()=>statement.get(...values),
          run:async()=>({meta:statement.run(...values)}),
          all:async()=>({results:statement.all(...values)})
        };
      }};
    },
    batch:async statements=>Promise.all(statements.map(s=>s.run()))
  }};
  const calls=[],outgoing=[],alerts=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    outgoing.push({url,payload:JSON.parse(init.body)});
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(chapter)}}]});
  });
  const http=(path,body)=>worker.fetch(new Request('https://test.invalid/'+path,{
    method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},
    body:JSON.stringify(body)
  }),env,{});
  const post=async(op='status',change={})=>{
    const args=op==='start'?{apiConfig,novelSimulator,push,messages:[{role:'user',content:'LINE_ONLY'}]}:{};
    const res=await http('novel-job',{...receipt,...args,op,...change});
    return {status:res.status,...await res.json()};
  };
  const row=()=>db.prepare('SELECT * FROM chapter_jobs WHERE id=?').get(receipt.id);
  const count=table=>db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n;
  const run=(enqueue,{generate,notify}={})=>{
    let first=true;
    return receiveChapters(env,async data=>{
      calls.push(data);
      return generate?generate(data):http('chat',data);
    },async(sub,payload)=>{
      alerts.push({sub,payload});
      if(notify)await notify();
    },hash,async()=>{
      if(first){first=false;await enqueue()}
    });
  };
  return {post,run,row,count,calls,outgoing,alerts,advance:ms=>{now+=ms}};
}

test('lost response and repeated submission share one model call and one private, retrievable result',async t=>{
  const f=await fixture(t);
  let active;
  await f.run(async()=>{
    const results=await Promise.all([f.post('start'),f.post('start')]);
    assert.deepEqual(results.map(r=>r.state),['queued','queued']);
    assert.equal(f.count('chapter_jobs'),1);
    const packet=Buffer.from(f.row().packet);
    for(const secret of [apiConfig.apiKey,receipt.token,novelSimulator.script,push.token])assert.ok(!packet.includes(secret));
    assert.equal((await f.post('status',{token:other})).state,'missing');
    assert.equal((await f.post()).state,'queued');
    // A stale device cannot cancel or acknowledge somebody else's work.
    await f.post('cancel',{token:other});
    await f.post('ack');
    assert.equal(f.row().state,'queued');
  },{notify:()=>{active=f.row();throw Error('push service unavailable')}});
  assert.deepEqual(f.calls,[{apiConfig,novelSimulator}]);
  assert.equal(f.outgoing.length,1);
  assert.equal(f.outgoing[0].url,'https://api.deepseek.com/chat/completions');
  assert.doesNotMatch(JSON.stringify(f.outgoing[0].payload),/LINE_ONLY|offline-push-token/);
  assert.equal(active?.state,'ready');
  assert.ok(!Buffer.from(active.packet).includes(chapter.scene));
  assert.equal(f.alerts.length,1);
  const {sub,payload}=f.alerts[0];
  assert.equal(sub.endpoint,'offline');
  assert.equal(payload.novelJob,receipt.id);
  assert.ok(payload.expires>Date.now());
  assert.deepEqual(Object.keys(payload).filter(k=>!['novelJob','success','expires'].includes(k)),[]);
  assert.equal((await f.post('status',{token:other})).state,'missing');
  assert.equal((await f.post('start')).body.chapter.scene,chapter.scene);
  f.advance(600000);
  const result=await f.post();
  assert.equal(result.body.chapter.scene,chapter.scene);
  assert.deepEqual(await f.post(),result);
  assert.equal(f.count('line_push_queue')+f.count('line_reply_jobs'),0);
  await f.post('ack');
  assert.equal(f.row().packet,null);
  assert.equal((await f.post('start')).state,'cancelled');
  assert.equal(f.calls.length,1);
});

test('cancel before pickup erases input, never generates or notifies',async t=>{
  const f=await fixture(t);
  await f.run(async()=>{
    assert.equal((await f.post('start')).state,'queued');
    await f.post('cancel');
  });
  assert.equal(f.row().packet,null);
  assert.equal((await f.post()).state,'cancelled');
  assert.equal(f.calls.length+f.alerts.length,0);
});

test('cancel in flight drops the late result, including its notification',async t=>{
  const f=await fixture(t);
  let claimed,state;
  await f.run(()=>f.post('start'),{generate:async()=>{
    claimed=f.row();
    state=(await f.post('start')).state;
    await f.post('cancel');
    return Response.json({chapter});
  }});
  assert.equal(f.calls.length,1);
  assert.equal(state,'running');
  assert.equal(claimed.packet,null);
  assert.equal(f.row().state,'cancelled');
  assert.equal(f.row().packet,null);
  assert.equal(f.alerts.length,0);
});

test('ready results expire and are purged even if the client never returns',async t=>{
  const f=await fixture(t);
  await f.run(()=>f.post('start',{push:{...push,token:other}}));
  assert.equal((await f.post()).state,'ready');
  assert.equal(f.alerts.length,0);
  f.advance(86400001);
  assert.equal((await f.post()).state,'expired');
  await f.run(()=>{});
  assert.equal(f.count('chapter_jobs'),0);
  assert.equal(f.calls.length,1);
});

test('invalid jobs and expired queued work cannot start a model call',async t=>{
  const f=await fixture(t);
  await f.run(async()=>{
    assert.equal((await f.post('start',{apiConfig:{}})).status,400);
    assert.equal((await f.post('start',{novelSimulator:{task:'summarize'}})).status,400);
    assert.equal((await f.post('start',{id:'wrong'})).status,400);
    assert.equal(f.count('chapter_jobs'),0);
    await f.post('start');
    f.advance(120000);
  });
  assert.equal((await f.post()).state,'expired');
  assert.equal(f.calls.length+f.alerts.length,0);
});

test('foreground fallback starts with a heartbeat and preserves one timeout across retries',async t=>{
  const attempts=[];
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    attempts.push({signal:init.signal,payload:JSON.parse(init.body)});
    await gate;
    if(attempts.length===1)return Response.json({},{status:503});
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(chapter)}}]});
  });
  t.mock.method(globalThis,'setTimeout',fn=>queueMicrotask(fn));
  const response=await worker.fetch(new Request('https://test.invalid/chat',{
    method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json',Accept:'application/vnd.chapter+json'},
    body:JSON.stringify({apiConfig,novelSimulator})
  }),{});
  const reader=response.body.getReader();
  const first=await reader.read();
  release();
  assert.match(new TextDecoder().decode(first.value),/^\s+$/);
  assert.match(response.headers.get('cache-control'),/no-store/);
  let raw='';
  for(;;){
    const chunk=await reader.read();
    if(chunk.done)break;
    raw+=new TextDecoder().decode(chunk.value);
  }
  assert.equal(JSON.parse(raw).chapter.scene,chapter.scene);
  assert.equal(attempts.length,2);
  assert.equal(attempts[0].payload.thinking.type,'disabled');
  assert.ok(attempts[0].signal);
  assert.equal(attempts[0].signal,attempts[1].signal);
});

test('a cancel received before a delayed upload suppresses that same ticket',async t=>{
  const f=await fixture(t);
  await f.run(async()=>{
    await f.post('cancel');
    assert.equal((await f.post('start')).state,'cancelled');
  });
  assert.equal(f.calls.length,0);
  assert.equal(f.alerts.length,0);
});

test('a cold receiver declines a new job without starting a model',async t=>{
  const f=await fixture(t);
  assert.equal((await f.post('start')).state,'unavailable');
  assert.equal(f.count('chapter_jobs'),0);
  assert.equal(f.outgoing.length,0);
});
