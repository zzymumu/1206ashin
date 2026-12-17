import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('  function linePersonaKey('),end=html.indexOf('  function lineDirectTyping()',start);
assert(start>0&&end>start);
function device(data=new Map(),scope='A/story-1',now=0){
  const timers=new Map(),calls=[],rows=[],errors=[];
  let seq=0;
  const flush=(room,id)=>calls.push({room,id,now});
  const env={
    window:{addEventListener(){}},navigator:{},StoryPhone:{leaving:false,prefix:scope},
    lineStorySaveBusy:false,lineStoryMemoryResetAt:()=>0,lineCallActive:false,
    lineGroupSending:false,lineSending:false,lineProactiveSending:false,rolePending:new Set(),
    roleKey:()=>scope,roleHistoryKey:id=>scope+'/'+id,roleCheckScope:k=>assert.equal(k,scope),
    roleCanonicalId:id=>id==='chen'?'ashin':id,hasPlayerApiSettings:()=>true,
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
    Date:{now:()=>now},clearTimeout:id=>timers.delete(id),
    setTimeout(fn,delay){timers.set(++seq,{fn,at:now+delay});return seq},
    lineQueueRoleText:(id,t)=>String(rows.push(t)),lineQueueBandText:t=>String(rows.push(t)),
    lineQueueDirectText:(id,t)=>String(rows.push(t)),lineFlushRoleText:flush,
    lineFlushDirectText:flush,lineFlushBandText:id=>flush('band',id),
    roleRefresh(){},lineRefreshBand(){},lineRefreshDirect(){},showToast:m=>errors.push(m)
  };
  const api=runInNewContext(html.slice(start,end)+
    '({send:lineQueueText,has:lineHasQueued,cancel:lineCancelQueued,resume:lineResumeWindows,prefs:linePersonaFor,save:lineSavePersona})',env);
  async function advance(time){
    for(;;){
      const next=[...timers].filter(([,r])=>r.at<=time).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next)break;
      const [id,r]=next;
      timers.delete(id);now=r.at;await r.fn();
    }
    now=time;
    assert.deepEqual(errors,[]);
  }
  return {...api,data,env,calls,advance,rows};
}

test('each room waits from the first text, carries the latest ID and fires only once',async()=>{
  const d=device();
  await d.send('dm:monster','一起');
  await d.advance(20000);await d.send('dm:monster','去海邊');
  await d.send('band','大家呢');
  await d.advance(29000);await d.send('dm:monster','好不好');
  await d.send('role:coffee','晚一點');
  assert.deepEqual(d.rows,['一起','去海邊','大家呢','好不好','晚一點']);
  assert.ok(!JSON.stringify([...d.data]).includes('去海邊'));
  await d.advance(29999);assert.equal(d.calls.length,0);
  await d.advance(30000);assert.deepEqual(d.calls,[{room:'monster',id:'4',now:30000}]);
  assert.equal(d.has('dm:monster'),false);
  await d.advance(120000);
  assert.deepEqual(d.calls.map(c=>[c.room,c.now]),[['monster',30000],['band',50000],['coffee',59000]]);
});

test('a busy call does not drop text and a cancelled or stale window never fires',async()=>{
  const d=device();
  await d.send('dm:chen','第一句');
  d.env.lineSending=true;
  await d.advance(30000);await d.send('dm:chen','再補一句');
  await d.advance(30100);assert.equal(d.calls.length,0);
  d.env.lineSending=false;
  await d.advance(30400);assert.equal(d.calls[0].id,'2');
  await d.send('band','已撤回');d.cancel('band');
  await d.send('dm:chen','別條線');d.env.StoryPhone.leaving=true;
  await d.advance(99000);assert.equal(d.calls.length,1);
});

test('a reload restores only this player and story, and two live copies cannot both claim a turn',async()=>{
  const a=device();
  await a.send('dm:chen','不要外傳');
  a.save('ashin',{personality:'先前',style:'第一版'});
  for(const scope of ['B/story-1','A/story-2']){
    const b=device(a.data,scope,12000);b.resume();
    assert.equal(b.has('dm:chen'),false);assert.equal(b.prefs('chen').style,'');
  }
  const reopened=device(a.data,'A/story-1',14000);reopened.resume();
  reopened.save('chen',{personality:'現在',style:'第二版'});
  assert.equal(a.prefs('ashin').style,'第二版');
  assert.equal(a.prefs('monster').personality,'');
  await reopened.advance(29999);assert.equal(reopened.calls.length,0);
  await reopened.advance(30000);await a.advance(30000);
  assert.equal(reopened.calls.length,1);assert.equal(a.calls.length,0);
  reopened.save('chen',{personality:'',style:''});
  assert.equal(a.prefs('ashin').style,'');
});

test('register before pagehide, preserve the timer across app switches and replace the snapshot on each edit',async()=>{
  const sent=[],cancelled=[];
  const d=device();
  const {env}=d;
  const page='https://example.test/game/';
  Object.assign(env,{
    URL,crypto,location:{href:page},document:{hidden:false},
    navigator:{serviceWorker:{controller:{scriptURL:page+'sw.js',postMessage:m=>sent.push(m.payload)}}},
    rolePlayerScope:()=>'player',linePushStoryId:()=>'story',lineReplyRoomTitle:r=>r,
    linePushApi:async(path,payload)=>cancelled.push(payload.replyKey),
    linePushHasDevice:()=>true,linePushLoadDevice:()=>({deviceId:'phone',token:'mock-only'}),
    linePushRandomToken:()=>'test-only-key',lineReplySnapshot:async job=>({text:d.rows.at(-1),style:d.prefs('lead').style}),
    lineReplyMailbox:{prepare:async()=>true,drop:async()=>{}}
  });
  const a=html.indexOf('  const lineReplyToken='),b=html.indexOf('  async function lineTakeBackground(',a);
  assert(a>0&&b>a);
  // Reuse the window registry from device(). No visibility signal is needed.
  const app=runInNewContext(html.slice(a,b)+'({hide:lineLeaveReplyPage,show:lineReturnReplyPage})',env);
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  await d.send('dm:lead','我到囉');await settle();
  assert.equal(sent.length,1);
  assert.equal(sent[0].early,true);
  assert.equal(sent[0].due,30000);
  env.document.hidden=true;app.hide();env.document.hidden=false;app.show();await settle();
  assert.equal(sent.length,1);assert.deepEqual(cancelled,[]);
  await d.advance(10000);await d.send('dm:lead','妳呢');await settle();
  await d.advance(22000);d.save('lead',{personality:'',style:'講話慢一點'});await settle();
  assert.equal(sent.length,3);
  assert.deepEqual(cancelled,sent.slice(0,2).map(m=>m.replyKey));
  assert.deepEqual(sent.map(m=>m.due),[30000,30000,30000]);
  assert.equal(new Set(sent.map(m=>m.replyKey.slice(0,26))).size,1);
  assert.ok(sent[0].replyKey<sent[1].replyKey&&sent[1].replyKey<sent[2].replyKey);
  assert.equal(sent[2].chat.style,'講話慢一點');
  assert.equal(sent[2].chat.text,'妳呢');
  assert.doesNotMatch(JSON.stringify([...d.data].filter(([k])=>k.includes('windows'))),/mock-only|妳呢|test-only-key|講話慢一點/);
  env.linePushHasDevice=()=>false;
  await d.send('dm:other','沒有開推播');await settle();
  assert.equal(sent.length,3);
});

test('notification permission and a live subscription are separate checks',()=>{
  const from=html.indexOf('  function linePushStatusText('),end=html.indexOf('  function lineRefreshPushStatus(',from);
  assert(from>0&&end>from);
  const env={window:{Notification:{permission:'granted'}},linePushReady:false,linePushRestorePromise:null,
    linePushSubscriptionMissing:true,lineNeedsHomeScreenForPush:()=>false,linePushHasDevice:()=>true,
    linePushLoadDevice:()=>({deviceId:'cached-id'})};
  const status=runInNewContext(html.slice(from,end)+'linePushStatusText',env);
  assert.match(status(),/完成設定/);
  env.linePushSubscriptionMissing=false;env.linePushReady=true;
  assert.match(status(),/已開啟/);
  env.window.Notification.permission='denied';
  assert.match(status(),/已關閉/);
});
