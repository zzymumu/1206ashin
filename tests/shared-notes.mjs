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
const timers=new Map();
function arm(fn,delay){
  const handle=Symbol();
  timers.set(handle,{fn,at:now+delay});
  return handle;
}
const localStorage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)};
runInNewContext(readFileSync(new URL('../assets/notes-journal.js',import.meta.url),'utf8'),{
  window,document:new EventTarget(),navigator:{locks:{
    request:async(name,options,callback)=>(callback||options)({name})
  }},localStorage,crypto:webcrypto,
  Event,EventTarget,AbortController,Date:Clock,setTimeout:arm,clearTimeout:handle=>timers.delete(handle)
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
  // Use wall-clock dates, including where a local DST transition occurs.
  const nextDay=hour=>{now=new Clock().setHours(24+hour,0,0,0)};
  nextDay(0);
  const beforeDaily=calls.length;
  j.wake();j.wake();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,beforeDaily);
  // Discover the public status boundary and ensure it survives refresh and edits.
  const slots=[];
  function slot(f,id){
    const start=now;
    let lo=0,hi=24*60;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      now=new Clock(start).setHours(0,mid,0,0);
      if(j.status(f,id)==='scheduled')lo=mid+1;
      else hi=mid;
    }
    now=start;
    return lo;
  }
  for(const f of j.folders())for(const {id} of f.members){
    const minute=slot(f,id);
    assert.ok(minute>=480&&minute<=1350);
    assert.equal(slot({...f,rev:'different',name:'另一個名稱'},id),minute);
    slots.push(minute);
  }
  assert.ok(new Set(slots).size>1);
  // A player comment must not trigger or wait for an automatic note.
  j.edit(([f])=>{
    const n=f.notes[0];
    n.comments.push({id:'morning',at:now,by:'user',text:'早餐要吃什麼'});
    assert.ok(j.enqueue(f,n,'monster','morning'));
  });
  answer='我的蛋餅加起司';
  await drain();
  assert.equal(calls.length,beforeDaily+1);
  assert.equal(note().comments.at(-1).text,answer);
  assert.ok(j.folders().every(f=>f.members.every(m=>j.status(f,m.id)==='scheduled')));
  const first=new Clock().setHours(0,Math.min(...slots),0,0);
  now=first-1000;
  j.wake();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,beforeDaily+1);
  const next=[...timers.entries()].find(([,v])=>v.at===first);
  assert.ok(next,'timer wakes at the first local slot');
  now=first;
  answer='回家要帶\n牛奶\n麵包';
  timers.delete(next[0]);next[1].fn();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,beforeDaily+1+slots.filter(n=>n===Math.min(...slots)).length);
  // Resume after all remaining slots. One entry per author, no backlog.
  now=new Clock().setHours(23,0,0,0);
  window.dispatchEvent(new Event('pageshow'));
  await update();await update();
  assert.equal(calls.length,beforeDaily+1+slots.length);
  assert.equal(j.folders()[0].notes[0].text,answer);
  for(const f of j.folders())for(const {id} of f.members)
    assert.equal(f.notes.filter(n=>n.by===id&&n.day===j.dayOf()).length,1);
  nextDay(1);
  j.edit(([f])=>{f.name='我的日記';f.autoName=false});
  answer='今天的麵包特別好吃\n'+'我又去排了一次隊，'.repeat(45)+'還是買到了';
  const beforeManual=calls.length;
  j.retry(j.folders()[0]);j.retry(j.folders()[0]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,beforeManual+1);
  assert.equal(j.folders()[0].notes[0].text,answer);
  assert.equal(j.folders()[0].notes[0].kind,'diary');
  assert.ok(j.folders()[1].members.every(m=>j.status(j.folders()[1],m.id)==='scheduled'));
  now=new Clock().setHours(23,0,0,0);
  await update();
  assert.equal(calls.length,beforeManual+3);
  j.edit(([f])=>{f.autoName=true});
  online=false;
  for(let n=0;n<60;n++){nextDay(23);await update()}
  const offline=j.folders()[0].notes.slice(0,12);
  assert.equal(new Set(offline.map(n=>n.text)).size,12);
  assert.ok(offline.some(n=>n.kind==='memo'));
  const month=j.folders()[0].notes.slice(0,60);
  const practical=month.filter(n=>n.checklist).length;
  assert.ok(practical>=15&&practical<=36,'mix reminders with personal entries');
  for(const kind of ['memo','list','aside','diary','love'])assert.ok(month.some(n=>n.kind===kind));
  assert.ok(month.every((n,i)=>n.kind!==month[i+1]?.kind));
  assert.ok(month.every(n=>n.checklist===['memo','list'].includes(n.kind)));
  assert.ok(new Set(month.map(n=>n.text)).size>=54);
  assert.ok(j.folders()[1].notes.slice(0,60).every(n=>n.checklist&&n.kind==='list'));
  j.invalidate();key='story-b';
  assert.equal(j.folders().length,0);
  // Owned shared folders, a legacy guest archive, and AI context under the Worker cap.
  const blank=id=>({id,name:id,rev:'1',members:[monster],notes:[],last:{}});
  const archive={...blank('old'),notes:[{by:'user',text:'舊裝置備忘錄',audience:'monster',at:now,
    id:'archive',outbox:[{id:'archive',to:'monster',replyTo:''}]}]};
  let user='player:alice',storeKey='owners',stall,releaseWrite;
  const requests=[];
  const journal=window.PhoneJournals.create({
    key:()=>storeKey,owner:()=>user,
    ownsArchive:(origin,scope)=>origin===scope||(scope==='player:alice'&&
      (origin===undefined||origin==='guest:original')),
    loading:()=>false,roster:()=>[monster],settings:()=>({}),
    prepare:async()=>({apiConfig:{provider:'deepseek',model:'test'}}),
    privateContext:()=>({date:{at:now,place:'重複的約會'},memories:['甲'.repeat(4200)],
      turns:Array.from({length:10},(_,i)=>({at:now,player:true,text:'私訊第'+i+'則'+'哈'.repeat(90)}))}),
    experiences:(folder,thread)=>(thread?'共同留言':'共同經歷')+folder.id+'乙'.repeat(1800),
    async write(body){
      requests.push(body);
      if(stall)await stall;
      return [{speaker:'monster',text:body.noteComment?'筆芯我明天去拿':'拿筆芯'}];
    }
  });
  const flush=async()=>{journal.wake();await new Promise(resolve=>setImmediate(resolve))};
  const raw=()=>JSON.parse(cache.get(storeKey));
  const foreignArchive={...archive,owner:'player:other'};
  cache.set(storeKey,JSON.stringify({v:1,folders:[foreignArchive]}));
  await flush();
  assert.equal(requests.length,0);
  assert.equal(journal.folders().length,0);
  assert.equal(journal.owns(foreignArchive),false);
  journal.edit(list=>list.push(blank('a')));
  await flush();
  assert.equal(requests.length,1);
  const daily=requests[0].memberMemories.monster;
  assert.ok(daily.length<=3600);
  assert.match(daily,/共同經歷a乙{1100}/);
  assert.match(daily,/私訊第9則/);
  assert.doesNotMatch(daily,/舊裝置備忘錄|重複的約會/);
  assert.equal(raw().folders.find(f=>f.id==='a').owner,user);
  assert.deepEqual(raw().folders.find(f=>f.id==='old'),foreignArchive);
  journal.edit(([f])=>{
    const n=f.notes[0];
    n.text='長'.repeat(2000);
    n.comments=[{id:'latest',by:'user',text:'幫我買筆芯'}];
    assert.ok(journal.enqueue(f,n,'monster','latest'));
  });
  await flush();
  const thread=requests[1].memberMemories.monster;
  assert.ok(thread.length<=3600);
  assert.match(thread,/共同留言a乙{1100}/);
  assert.match(thread,/幫我買筆芯/);
  assert.doesNotMatch(thread,/私訊第9則|舊裝置備忘錄|重複的約會/);
  const saved=raw().folders.find(f=>f.id==='a');
  user='player:bob';
  assert.ok(!journal.folders().some(f=>f.id==='a'));
  journal.edit(list=>list.push(blank('b')));
  stall=new Promise(resolve=>{releaseWrite=resolve});
  await flush();
  assert.equal(requests.length,3);
  user='player:alice';
  releaseWrite();stall=null;
  await flush();
  assert.equal(raw().folders.find(f=>f.id==='b').notes.length,0);
  assert.deepEqual(raw().folders.find(f=>f.id==='a'),saved);
  journal.edit(list=>list.splice(0));
  assert.deepEqual(raw().folders.map(f=>f.id).sort(),['b','old']);
  // No first-open write. Old, already tagged and new folders coexist.
  storeKey='mixed';user='player:alice';
  const shared={...blank('earlier'),owner:'guest:original',name:'先前的日記'};
  const tagged={...blank('tagged'),owner:'player:alice',rev:'previous',name:'我的清單',
    notes:[{id:'t1',by:'user',text:'包裹',at:now,audience:'monster',comments:[{by:'monster',text:'拿了'}]}]};
  const unrelated={...blank('unrelated'),owner:'guest:other'};
  const mixed={v:1,legacyGuest:null,folders:[archive,shared,tagged,foreignArchive,unrelated]};
  // The two different players' folders have distinct ids even when names match.
  mixed.folders[3]={...foreignArchive,id:'foreign',name:'其他玩家的清單'};
  const original=JSON.stringify(mixed);
  cache.set(storeKey,original);
  const ids=()=>Array.from(journal.folders(),f=>f.id).sort();
  assert.deepEqual(ids(),['earlier','old','tagged']);
  assert.equal(journal.owns(archive),true);
  assert.equal(cache.get(storeKey),original);
  runInNewContext(readFileSync(new URL('../assets/notes-sharing.js',import.meta.url),'utf8'),{window});
  const ctrl=new AbortController();
  let warning='';
  const hub=window.PhoneNotesSharing.attach(journal,{
    root:new EventTarget(),signal:ctrl.signal,icon:()=>'',esc:String,toast:msg=>{warning=msg},
    button:(_,label,body)=>label+body
  });
  assert.match(hub.section(),/我的清單/);
  assert.match(hub.section(),/先前的日記/);
  assert.doesNotMatch(hub.section(),/取回|其他玩家的清單|unrelated/);
  assert.equal(cache.get(storeKey),original);
  user='player:other';
  assert.deepEqual(ids(),['foreign']);
  hub.handle('jn-create');
  assert.match(warning,/帳號/);
  ctrl.abort();
  user='player:alice';
  assert.throws(()=>journal.edit(list=>{list.splice(0);user='player:other'}),/玩家帳號/);
  assert.equal(cache.get(storeKey),original);
  user='player:alice';
  await flush();await flush();
  const visible=journal.folders();
  assert.equal(requests.length,7); // Prior 3, 3 daily entries and one queued comment.
  for(const f of visible)assert.equal(f.notes.filter(n=>n.by==='monster').length,1);
  const old=visible.find(f=>f.id==='old');
  assert.equal(old.notes.find(n=>n.id==='archive').comments[0].text,'筆芯我明天去拿');
  assert.ok(!Object.hasOwn(raw().folders.find(f=>f.id==='old'),'owner'));
  assert.equal(raw().legacyGuest,null);
  assert.equal(raw().folders.find(f=>f.id==='earlier').owner,'guest:original');
  assert.equal(raw().folders.find(f=>f.id==='tagged').rev,'previous');
  assert.equal(visible.find(f=>f.id==='tagged').notes.at(-1).comments[0].text,'拿了');
  for(const other of mixed.folders.slice(3))assert.deepEqual(raw().folders.find(f=>f.id===other.id),other);
  assert.ok(!requests.slice(3).some(b=>JSON.stringify(b).includes('其他玩家')));
  journal.edit(list=>list.unshift(blank('fresh')));
  assert.equal(raw().folders[0].owner,'player:alice');
  user='player:other';
  assert.deepEqual(ids(),['foreign']);
  // Older guest markers may name a known alias or a different device.
  storeKey='pinned';user='player:alice';
  for(const legacyGuest of ['guest:original','guest:other',undefined]){
    const data=JSON.stringify({v:1,legacyGuest,folders:[archive]});
    cache.set(storeKey,data);
    assert.deepEqual(ids(),legacyGuest==='guest:other'?[]:['old']);
    assert.equal(cache.get(storeKey),data);
  }
  journal.invalidate();
  // A host without a device policy still respects explicit owner tags.
  const noPolicy=window.PhoneJournals.create({key:()=>storeKey,owner:()=>user,roster:()=>[]});
  cache.set(storeKey,original);
  assert.deepEqual(Array.from(noPolicy.folders(),f=>f.id),['tagged']);
  noPolicy.invalidate();

  // Exercise the public queue with expensive-looking but entirely stubbed
  // answers. A rejected answer must not trigger a second completion.
  const qualityKey='test-note-variety',bodies=[];
  let answerText='',afterRequest=null,model=true,uploaded=false;
  const writers=[monster,ashin,...['stone','masa','guanyou'].map(id=>({id,name:id,canonical:id,builtin:true}))];
  const q=window.PhoneJournals.create({
    key:()=>qualityKey,roster:()=>writers,settings:()=>({relationship:'friends'}),loading:()=>false,
    privateContext:()=>({turns:[],memories:[]}),
    prepare:async()=>model?{apiConfig:{provider:'test'},uploadedSimulatorMode:uploaded}:null,
    async write(body){
      bodies.push(body);
      afterRequest?.();
      return [{speaker:body.members[0].id,text:answerText}];
    }
  });
  const run=async()=>{q.wake();q.wake();await new Promise(resolve=>setImmediate(resolve))};
  function seed(folders){
    q.invalidate();
    cache.set(qualityKey,JSON.stringify({v:1,folders}));
  }
  const past=(text,props={})=>({id:'last-entry',by:'monster',title:'',at:now-86400000,day:q.dayOf(now-86400000),
    kind:'memo',audience:'monster',stage:'friends',text,...props});
  async function propose(name,previous,candidate,accept=false){
    seed([{...blank('trial'),name,notes:previous}]);
    answerText=candidate;
    const start=bodies.length;
    await run();
    assert.equal(bodies.length,start+1);
    const entries=q.folders()[0].notes;
    assert.equal(entries.length,previous.length+1);
    assert.equal(entries[0].text===candidate,accept,candidate);
    assert.equal(JSON.stringify(entries.slice(1)),JSON.stringify(previous));
    return bodies.at(-1);
  }
  await propose('小事',[past('明天記得繳房租')],'今晚繳房租啦 😅');
  await propose('採買清單',[past('洗衣袋\n修鞋\n買襪子')],'修鞋\n買襪子\n洗衣袋');
  await propose('我的日記',[past('試了半天還是昨天的好聽')],'試了好半天，還是昨天的比較好聽啦');
  await propose('小事',[past('吉他的琴橋該調了')],'出門找看看有沒有比較薄的撥片');
  await propose('我的吉他日記',[past('吉他的琴橋該調了')],'出門找看看有沒有比較薄的撥片',true);
  await propose('小事',[past('去菜市場買兩斤橘子')],'把洗好的襯衫掛起來',true);
  const hidden='明天去看展覽';
  const same=await propose('小事',[past(hidden,{stage:'love'}),past('以前的讀者',{id:'old-team',audience:'ashin|monster'})],hidden,true);
  assert.doesNotMatch(same.memberMemories.monster,/明天去看展覽|以前的讀者/);
  const writerHistory=Array.from({length:62},(_,i)=>past('玩家寫的第'+i+'則',{by:'user',id:'u'+i}));
  writerHistory.push(past('下班去拿修好的手錶'));
  const crowded=await propose('小事',writerHistory,'下班去拿修好的手錶');
  assert.match(crowded.memberMemories.monster,/下班去拿修好的手錶/);
  // Same-reader parallel folders can reject the same author's duplicate
  // locally. Neither their content nor a different audience enters the prompt.
  answerText='去修紅色的雨鞋';
  for(const shared of [true,false]){
    const members=shared?[monster]:[monster,ashin];
    const other=past(answerText,{stage:shared?'friends':'group',audience:q.audience({members})});
    seed([blank('fresh'),{...blank('elsewhere'),members,notes:[other],last:{monster:q.dayOf(),ashin:q.dayOf()}}]);
    await run();
    assert.equal(q.folders()[0].notes[0].text===answerText,!shared);
    assert.doesNotMatch(JSON.stringify(bodies.at(-1)),/紅色的雨鞋/);
  }
  // A player's new text and ticks take precedence, even mid-completion.
  const mine=past('修理電腦',{by:'user',checklist:true,checked:[]});
  seed([{...blank('busy'),notes:[mine]}]);
  answerText='去車站接人';
  afterRequest=()=>q.edit(([f])=>Object.assign(f.notes[0],{text:answerText,checked:[0]}));
  await run();afterRequest=null;
  const kept=q.folders()[0].notes;
  assert.equal(kept.length,2);
  assert.notEqual(kept[0].text,answerText);
  assert.equal(kept[1].text,answerText);
  assert.equal(kept[1].checked[0],0);
  // Do not replace a player-authored persona with a stock voice.
  seed([{...blank('custom'),notes:[past(answerText)]}]);
  uploaded=true;
  await run();
  assert.equal(q.folders()[0].notes.length,1);
  assert.equal(q.status(q.folders()[0],'monster'),'failed');
  uploaded=false;
  // Repeated grocery lists should not elicit the same automatic comment.
  model=false;
  seed([{...blank('comments'),last:{monster:q.dayOf()}}]);
  for(let i=0;i<3;i++){
    q.edit(([f])=>{
      const n=past('買鮮奶',{id:'list-'+i,by:'user',at:now+i,checklist:true});
      f.notes.unshift(n);
      assert.ok(q.enqueue(f,n));
    });
    await run();
  }
  assert.equal(new Set(q.folders()[0].notes.map(n=>n.comments[0].text)).size,3);
  // Group members get distinct sequences and stay within a platonic boundary.
  seed([{...blank('band'),members:writers}]);
  for(let i=0;i<30;i++){nextDay(23);await run()}
  for(const {id} of writers){
    const notes=q.folders()[0].notes.filter(n=>n.by===id);
    assert.equal(notes.length,30);
    assert.ok(notes.every(n=>n.stage==='group'&&n.kind!=='love'));
    assert.deepEqual([...new Set(notes.map(n=>n.kind))].sort(),['aside','diary','list','memo']);
    assert.ok(new Set(notes.map(n=>n.text)).size>=28);
    assert.ok(notes.every((n,i)=>n.kind!==notes[i+1]?.kind));
  }
  q.invalidate();
  console.log('Shared Notes passed');
}finally{
  j.invalidate();globalThis.fetch=oldFetch;
}
