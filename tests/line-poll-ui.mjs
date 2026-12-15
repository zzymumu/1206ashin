import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const ctx={window:{},document:{documentElement:{dataset:{phone:"1128"}}}};
for(const f of ["line-share","line-poll"])runInNewContext(read("assets/"+f+".js"),ctx);
Object.assign(ctx,ctx.window);
const {LineShare,LinePoll}=ctx;
const poll={kind:"poll",id:"v2-12345678",name:"晚餐吃什麼",options:["飯","麵"]};
const people=[{id:"abc",name:"甲"},{id:"def",name:"乙"}];
const plain=data=>JSON.parse(JSON.stringify(data));

function mockGroup(scope,ask){
  const db={history:[],people:[...people],active:true};
  const service=LinePoll.local({scope,ask,showNew(){},failed(){},notify(){},
    snapshot(){
      if(!db.active)throw Error("scope");
      return {
        visible:db.history,
        members:m=>db.people.filter(p=>m.visibleTo.includes(p.id)),
        append(share){
          const m={share,id:"msg",pollState:{ballots:[]},visibleTo:db.people.map(p=>p.id)};
          db.history.push(m);
          return m;
        },
        async save(){db.history=plain(db.history)}
      };
    }
  });
  return {db,service};
}

test("late answers merge with the new choice, reject spectators and retry only for missing participants",async()=>{
  const wait=Promise.withResolvers(),asked=[];
  const {db,service}=mockGroup("room1",async(poll,cast)=>{
    asked.push(cast.map(p=>p.id));
    if(asked.length===1)await wait.promise;
    return {pollId:poll.id,ballots:[
      {id:"abc",choice:asked.length===1?1:0},{id:"me",choice:1},
      {id:"new",choice:1},{id:"def",choice:asked.length===1?-1:0}
    ]};
  });
  await service.create(poll);
  await service.vote("msg",1);
  await service.vote("msg",0);
  await service.vote("msg",0);
  await service.retry("msg");
  assert.equal(service.read("msg").ballots.length,1);
  db.people.push({id:"new",name:"新同學"});
  wait.resolve();await new Promise(setImmediate);
  assert.deepEqual(plain(service.read("msg").missing),["乙"]);
  await service.retry("msg");
  assert.deepEqual(asked,[["abc","def"],["def"]]);
  assert.deepEqual(plain(service.list().polls[0].ballots).map(v=>[v.id,v.choice]),[["me",0],["abc",1],["def",0]]);
  assert.equal(db.history.length,1);
  assert.match(LineShare.prompt(poll,db.history[0].pollState),/飯（2 票，玩家、乙）/);
  assert.match(LineShare.card(poll,"msg",db.history[0].pollState),/3 人已投票/);
  await assert.rejects(service.vote("msg",10));
});

test("an answer cannot repopulate a deleted poll or follow a member, story or account switch",async()=>{
  for(const action of ["deleted","left","scope"]){
    const wait=Promise.withResolvers();
    const {db,service}=mockGroup("room-"+action,()=>wait.promise);
    await service.create(poll);
    if(action==="deleted")db.history=[];
    if(action==="left")db.people.shift();
    if(action==="scope")db.active=false;
    wait.resolve({pollId:poll.id,ballots:[{id:"abc",choice:1}]});
    await new Promise(setImmediate);
    assert.equal(db.history[0]?.pollState.ballots.length||0,0);
    assert.equal(db.history.length,action==="deleted"?0:1);
  }
});

test("model failure preserves the card and player choice, no fabricated votes",async()=>{
  const {service}=mockGroup("unavailable",async()=>{throw Error("offline")});
  await service.create(poll);
  await service.vote("msg",1);
  await assert.rejects(service.retry("msg"),/offline/);
  assert.equal(service.read("msg").waiting,false);
  assert.deepEqual(plain(service.read("msg").ballots),[{id:"me",name:"妳",choice:1}]);
});

test("player voting identifies a real message and room and supplies no actor or names",async()=>{
  const calls=[];
  const service=LinePoll.social("room2",async(path,opts)=>{
    calls.push([path,plain(opts||{})]);return {polls:[{messageId:"msg2",poll,ballots:[]}]};
  });
  await service.read("msg2");
  await service.vote("msg2",0);
  assert.deepEqual(calls,[
    ["/polls?conversationId=room2&messageId=msg2",{}],
    ["/polls",{method:"POST",body:{conversationId:"room2",messageId:"msg2",choice:0}}]
  ]);
});
