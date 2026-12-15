import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import worker from "../worker/index.js";
import {characterBallots} from "../worker/line-polls.js";

const poll={kind:"poll",id:"v2-abc123",name:"去哪玩？",options:["散步","海邊"]};
const wire=p=>"[投票] "+JSON.stringify(p);
const members=[{id:"monster",name:"溫尚翊"},{id:"new-77",name:"小白",persona:"愛看海"}];

test("a structured choice is scoped to an eligible member, never to a chat phrase",async()=>{
  const input={poll,members};
  const bad=[{id:"monster",choice:1},{id:"monster",choice:0},{id:"me",choice:1},{id:"absent",choice:0}];
  for(const choice of [null,2,-1,0.5,"1"]){
    await assert.rejects(characterBallots(input,()=>"",async()=>({votes:[...bad,{id:"new-77",choice}],text:"我投「海邊」"})),/有效選票/);
  }
  const out=await characterBallots(input,()=>"",async()=>({votes:[...bad,{id:"new-77",choice:0}]}));
  assert.deepEqual(out,{pollId:poll.id,ballots:[{id:"new-77",choice:0}]});
});

test("one model turn for a group, using member profiles without private messages",async t=>{
  const requests=[];
  const ballots=[{id:"monster",choice:0},{id:"new-77",choice:1}];
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    requests.push(JSON.parse(opts.body));
    return Response.json({choices:[{message:{content:JSON.stringify({votes:ballots})}}]});
  });
  const req=new Request("https://offline.invalid/chat",{method:"POST",
    headers:{"Content-Type":"application/json",Origin:"https://zzymumu.github.io"},
    body:JSON.stringify({apiConfig:{provider:"deepseek",apiKey:"offline-only",model:"deepseek-chat"},
      groupPoll:{poll,members,world:"2026"},messages:[{role:"user",content:"secret-room-history"}]})});
  const r=await worker.fetch(req,{}),data=await r.json();
  assert.equal(r.status,200,data.error);
  assert.deepEqual(data,{pollId:poll.id,ballots});
  assert.equal(requests.length,1);
  assert.match(JSON.stringify(requests),/愛看海/);
  assert.doesNotMatch(JSON.stringify(requests),/secret-room-history/);
});

test("authenticated group vote, retry, change, room boundaries, pagination and old cards",async t=>{
  const {DatabaseSync}=await import("node:sqlite");
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  const schema=readFileSync(new URL("../migrations/0001_player_social.sql",import.meta.url),"utf8");
  db.exec(schema);
  const DB={
    prepare(query){
      const stmt=db.prepare(query);
      return {bind:(...args)=>({
        first:async()=>stmt.get(...args)??null,
        all:async()=>({results:stmt.all(...args)}),
        run:async()=>({meta:stmt.run(...args)})
      })};
    },
    batch:async list=>Promise.all(list.map(s=>s.run()))
  };
  async function call(path,actor,body,status=200){
    const r=await worker.fetch(new Request("https://local.invalid/social/"+path,{
      method:body?"POST":"GET",headers:{Authorization:"Bearer "+actor?.token,"Content-Type":"application/json"},
      body:body?JSON.stringify(body):undefined
    }),{DB});
    const data=await r.json();
    assert.equal(r.status,status,path+" "+(data.error||r.status));
    return data;
  }
  const register=name=>call("register",null,{displayName:name},201);
  const a=await register("阿甲"),b=await register("小乙"),c=await register("小丙");
  for(const id of ["group","second"]){
    db.prepare("INSERT INTO conversations(id,type,created_at,updated_at) VALUES(?,'group',1,1)").run(id);
    for(const m of [a,b])db.prepare("INSERT INTO conversation_members(conversation_id,player_id,joined_at) VALUES(?,?,1)").run(id,m.profile.id);
  }
  const post=content=>call("messages",a,{conversationId:"group",content},201).then(r=>r.message);
  const {id:messageId,createdAt}=await post(wire(poll));
  const list="polls?conversationId=group",read=list+"&messageId="+messageId;
  const ballot={conversationId:"group",messageId,choice:1,playerId:b.profile.id};
  const cast=(actor,change={},status=200)=>call("polls",actor,{...ballot,...change},status);
  await call(read,c,null,403);
  await cast(c,{},403);
  await cast(a,{conversationId:"second"},404);
  for(const choice of [-1,2,null,0.1,"0"])await cast(b,{choice},400);
  await cast(a);
  await cast(a);
  await cast(b);
  db.exec(schema);
  const result=(await cast(a,{choice:0})).polls[0];
  assert.equal(result.ballots.length,2);
  assert.deepEqual(result.ballots.find(v=>v.id==="me"),{id:"me",choice:0,name:"阿甲"});
  const messages=(await call("messages?conversationId=group",b)).messages;
  assert.equal(messages.length,1);
  assert.equal(messages[0].pollState.ballots.find(v=>v.id==="me").choice,1);
  assert.equal(messages[0].pollState.ballots.find(v=>v.id===a.profile.id).choice,0);
  db.prepare("INSERT INTO conversation_members(conversation_id,player_id,joined_at) VALUES('group',?,?)").run(c.profile.id,createdAt+1);
  await call(read,c,null,404);
  await cast(c,{},404);
  db.prepare("UPDATE conversation_members SET left_at=123 WHERE player_id=?").run(b.profile.id);
  await cast(b,{},403);
  const msg=await post("普通訊息");
  await cast(a,{messageId:msg.id},404);
  const insert=db.prepare("INSERT INTO messages(id,conversation_id,sender_id,content,message_type,created_at) VALUES(?,'group',?,?,'text',?)");
  const add=(i,content)=>insert.run("msg_"+String(i).padStart(3,"0"),a.profile.id,content,createdAt+1000+i);
  const old={...poll,id:"legacy-abc"};
  add(1,wire(old));add(2,wire({kind:"vote",id:old.id,name:"海邊",choice:1}));
  for(let i=3;i<90;i++)add(i,"繼續聊天");
  assert(!(await call("messages?conversationId=group",a)).messages.some(m=>m.id===messageId));
  const items=(await call(list,a)).polls;
  assert.equal(items.length,2);
  assert.equal(items[0].ballots[0].choice,1);
  assert.equal(items[1].ballots.length,2);
  await cast(a,{messageId:"msg_001",choice:0});
  assert.deepEqual((await call(list,a)).polls[0].ballots.map(v=>v.choice),[0]);
  for(let i=90;i<133;i++)add(i,wire(poll));
  const page=await call(list,a);
  assert.equal(page.polls.length,40);
  assert(!page.polls.some(p=>p.ballots.length));
  const more=await call(list+"&before="+page.next,a);
  assert.equal(more.polls.length,5);
  assert.equal(more.polls.at(-1).messageId,messageId);
  db.prepare("UPDATE messages SET deleted_at=1 WHERE id=?").run(messageId);
  await cast(a,{},404);
  await call(read,a,null,404);
});
