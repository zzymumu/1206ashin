import worker from '../worker/index.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../migrations/0001_player_social.sql',import.meta.url),'utf8'));
const DB={
  prepare(query){
    const s=sqlite.prepare(query);
    return {bind(...a){return {
      first:async()=>s.get(...a)??null,
      all:async()=>({results:s.all(...a)}),
      run:async()=>({meta:s.run(...a)})
    }}};
  },
  batch: statements=>Promise.all(statements.map(s=>s.run()))
};
async function call(token,op,params={},status=200){
  const r=await worker.fetch(new Request('https://localhost/social/'+(op?'ig':'register'),{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({op,...params})
  }),{DB});
  const data=await r.json();
  assert.equal(r.status,status,op+' '+(data.error||''));
  return data;
}
const a=(await call('',null,{},201)).token,b=(await call('',null,{},201)).token;
await call('invalid','sync',{},401);
assert.equal((await call(a,'sync')).self,null);
const join=async(t,name)=>(await call(t,'join',{handle:name,name})).self.uid;
const x=await join(a,'alice'),y=await join(b,'zzzzzy');
assert.equal((await call(a,'search',{q:'zzzzzy'})).items[0].uid,y);
const photo='data:image/jpeg;base64,/9j/2Q==';
const {id}=await call(a,'publish',{photo});
const story=await call(a,'shareStory',{photo});
await call(b,'follow',{to:x,on:true});
const sync=await call(b,'sync');
assert.equal(sync.latest[0],id);
assert.equal(sync.stories[0].id,story.id);
await call(b,'photoLike',{id,on:true});
await call(b,'photoComment',{id,text:'hi'});
assert.equal((await call(a,'activity')).items.length,3);
await call(b,'send',{to:x,text:'hi'});
assert.equal((await call(a,'thread',{to:y})).request,true);
await call(b,'send',{to:x,text:'again'},403);
await call(a,'decide',{to:y,accept:true});
await call(b,'send',{to:x,photo});
console.log('IG social checks passed');
