// Run with node tests/shared-notes.mjs. All storage, time and upstream completions are local.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
import worker from '../worker/index.js';

const window=new EventTarget(), cache=new Map();
let now=new Date(2026,10,28,12).getTime();
class Clock extends Date{
  constructor(...args){super(...(args.length?args:[now]))}
  static now(){return now}
}
const localStorage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)};
runInNewContext(readFileSync(new URL('../assets/notes-journal.js',import.meta.url),'utf8'),{
  window,document:new EventTarget(),navigator:{},localStorage,crypto:webcrypto,
  Event,EventTarget,AbortController,Date:Clock,setTimeout,clearTimeout
});

const monster={id:'monster',name:'溫尚翊',canonical:'溫尚翊',builtin:true,main:true};
const ashin={id:'ashin',name:'陳信宏',canonical:'陳信宏',builtin:true};
const group={id:'g',name:'要買的',members:[monster,ashin],notes:[],last:{},rev:'1'};
const solo={id:'s',name:'和怪獸的隨筆',members:[{id:'monster',name:'怪獸'}],notes:[],last:{},rev:'1'};
const calls=[];
let hold=null;
let key='story-a',online=true,answer='买蛋。';
const oldFetch=globalThis.fetch;
globalThis.fetch=async (_url,request)=>{
  const {messages}=JSON.parse(request.body);
  const speaker=calls.at(-1).members[0].id;
  assert.equal(messages.length,2);
  calls.at(-1).messages=messages;
  const content=JSON.stringify({replies:[{speaker,text:answer}]});
  return Response.json({choices:[{message:{content}}]});
};
const j=window.PhoneJournals.create({
  key:()=>key,loading:()=>false,roster:()=>[monster,ashin],settings:()=>({relationship:'dating',currentPlot:'私人場景'}),
  privateContext:p=>({turns:[{at:now,text:p.id+'的私訊',player:false}],memories:['私人回憶']}),
  prepare:async()=>online?{apiConfig:{provider:'deepseek',apiKey:'local-test',model:'test'}}:null,
  async write(body){
    calls.push(body);
    if(hold)await hold;
    const r=await worker.fetch(new Request('https://example.test/chat',{
      method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},body:JSON.stringify(body)
    }),{});
    assert.equal(r.status,200);
    return (await r.json()).roleReplies;
  }
});
async function update(){
  j.wake();j.wake();
  for(let n=0;n<100;n++){
    await new Promise(resolve=>setImmediate(resolve));
    if(j.folders().every(f=>f.members.every(m=>j.status(f,m.id)==='done')))return;
  }
  assert.fail('daily queue did not finish');
}
try{
  j.edit(list=>list.push(solo,group));
  await update();
  assert.equal(j.folders()[0].name,'和溫尚翊的備忘錄');
  assert.equal(j.folders()[0].notes[0].text,'買蛋');
  assert.equal(j.folders()[0].notes[0].title,'');
  assert.equal(j.folders()[0].notes[0].stage,'love');
  assert.equal(j.folders()[1].name,'要買的');
  assert.equal(j.folders()[1].notes.length,2);
  assert.ok(j.folders()[1].notes.every(n=>n.stage==='group'));
  assert.match(calls[0].messages[1].content,/monster的私訊/);
  for(const req of calls){
    assert.equal(req.members.length,1);
    assert.doesNotMatch(req.messages[0].content,/你在 LINE 與玩家聊天|一到六則/);
  }
  for(const req of calls.slice(1))assert.doesNotMatch(JSON.stringify(req),/私人回憶|的私訊|私人場景/);
  monster.name='改過的備註';
  await update();
  assert.equal(j.folders()[0].name,'和改過的備註的備忘錄');
  assert.equal(calls.length,3);
  // A new post gets one top-level comment. Reading it, checking an item, or
  // waking twice must not generate extra comments or consume tomorrow's entry.
  const draft={id:'mine',by:'user',name:'我',at:now,day:j.dayOf(),title:'回家前',text:'牛奶\n拿包裹',checklist:true,checked:[0],audience:'monster'};
  function note(){return j.folders()[0].notes[0]}
  async function drain(){
    j.wake();j.wake();
    for(let n=0;n<100;n++){
      await new Promise(resolve=>setImmediate(resolve));
      if(!j.folders().some(f=>f.notes.some(n=>n.outbox?.length)))return;
    }
    assert.fail('comment queue did not finish');
  }
  j.edit(([f])=>{
    f.notes.unshift(draft);
    assert.ok(j.enqueue(f,draft));
    assert.ok(!j.enqueue(f,draft));
  });
  const start=calls.length;
  const last=j.folders()[0].last.monster;
  answer='包裹我去拿，幾點關門啊';
  await drain();
  assert.equal(calls.length,start+1);
  assert.equal(note().comments[0].text,answer);
  assert.equal(note().comments[0].replyTo,'');
  assert.equal(note().unread,true);
  assert.ok(calls.at(-1).noteComment);
  assert.match(calls.at(-1).messages[0].content,/留言內容/);
  assert.doesNotMatch(calls.at(-1).messages[0].content,/備忘錄全文/);
  assert.match(calls.at(-1).messages[1].content,/已勾選的項目/);
  assert.doesNotMatch(calls.at(-1).messages[1].content,/monster的私訊|私人回憶/);
  const comment={id:'c1',at:now,by:'user',replyTo:note().comments[0].id,text:'八點喔'};
  j.edit(([f])=>{
    const n=f.notes[0];
    n.comments.push(comment);
    assert.ok(j.enqueue(f,n,'monster',comment.id));
  });
  answer='還來得及啦，我等一下繞過去';
  await drain();
  const req=calls.at(-1);
  assert.equal(calls.length,start+2);
  assert.equal(note().comments[2].text,answer);
  assert.equal(note().comments[2].replyTo,comment.id);
  assert.match(req.messages[1].content,/八點喔/);
  assert.match(req.messages[1].content,/幾點關門/);
  assert.equal(j.folders()[0].last.monster,last);
  j.edit(([f,g])=>{
    assert.ok(!j.enqueue(f,f.notes[0],'monster',comment.id));
    assert.ok(!j.enqueue(f,f.notes[0],'monster',f.notes[0].comments[2].id));
    const n=g.notes[0];
    n.comments=[{id:'cg1',at:now,by:'user',text:'雞蛋要幾顆'}];
    assert.ok(!j.enqueue(g,n,'outsider','cg1'));
    assert.ok(j.enqueue(g,n,'ashin','cg1'));
  });
  answer='兩顆就夠了喔';
  await drain();
  const reply=j.folders()[1].notes[0].comments[1];
  assert.equal(reply.by,'ashin');
  assert.equal(reply.text,answer);
  assert.equal(reply.replyTo,'cg1');
  assert.equal(calls.length,start+3);
  assert.doesNotMatch(JSON.stringify(calls.at(-1)),/八點喔|私人回憶|的私訊|私人場景|包裹/);
  await drain();
  assert.equal(calls.length,start+3);
  // Changing the audience while a request is in flight keeps late replies out.
  let release;
  hold=new Promise(resolve=>{release=resolve});
  j.edit(([f])=>{
    const n=f.notes[0];
    n.comments.push({id:'wait',at:now,by:'user',text:'還在嗎'});
    assert.ok(j.enqueue(f,n,'monster','wait'));
  });
  j.wake();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,start+4);
  j.edit(([f])=>{
    f.rev='2';f.members=[ashin];
    assert.ok(!j.enqueue(f,f.notes[0],'ashin','wait'));
  });
  release();hold=null;
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(note().comments.length,4);
  j.edit(([f])=>{f.members=[monster];f.rev='3';f.notes[0].outbox=[]});
  now+=86400000;
  answer='回家要帶\n牛奶\n麵包';
  await update();
  assert.equal(j.folders()[0].notes[0].text,answer);
  now+=86400000;
  j.edit(([f])=>{f.name='我的日記';f.autoName=false});
  answer='今天的麵包特別好吃\n'+'我又去排了一次隊，'.repeat(45)+'還是買到了';
  await update();
  assert.equal(j.folders()[0].notes[0].text,answer);
  assert.equal(j.folders()[0].notes[0].kind,'diary');
  j.edit(([f])=>{f.autoName=true});
  online=false;
  for(let n=0;n<60;n++){now+=86400000;await update()}
  const offline=j.folders()[0].notes.slice(0,12);
  assert.equal(new Set(offline.map(n=>n.text)).size,12);
  assert.ok(offline.some(n=>n.kind==='memo'));
  const month=j.folders()[0].notes.slice(0,60);
  assert.ok(month.filter(n=>n.checklist).length>=48);
  assert.ok(month.some(n=>!n.checklist));
  assert.ok(j.folders()[1].notes.slice(0,60).every(n=>n.checklist&&n.kind==='list'));
  j.invalidate();key='story-b';
  assert.equal(j.folders().length,0);
  console.log('Shared Notes passed');
}finally{
  j.invalidate();globalThis.fetch=oldFetch;
}
