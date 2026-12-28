// Exercise the page's transaction callback with the data the worker has just
// committed, before a frozen page gets its first chance to refresh.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function section(start,end){
  const first=html.indexOf(start),last=html.indexOf(end,first+1);
  assert.ok(first>0&&last>first);
  return html.slice(first,last);
}
const code=[
  section("  function lineFixedRoom(","  function lineFixedGroupBackup("),
  section("  function lineFixedChatRecord(","  // Read and merge in the same transaction"),
  section("  async function writeLineHistory(","  function saveLineMetadata("),
  section("  const lineDeletingPushes=","  function lineResumePushes("),
  "({writeLineHistory,lineDeletingPushes})"
].join("\n");
const owner="guest:mine",other="player:other";
const message=(id,time,roleOwner=owner,pushMessage=false)=>({
  id,time,roleOwner,pushMessage,role:pushMessage?"assistant":"user",content:"row "+id
});
const old=message("a",1),theirs=message("push-daily-1-0",2,other,true);
const one=message("push-daily-1-0",3,owner,true),two=message("push-daily-2-0",5,owner,true);

function phone(reset=0){
  const initial={id:"chen",messages:[old,theirs,one,two],lastPushId:"daily-2",unreadCount:2,updatedAt:6};
  let row=structuredClone(initial);
  const env={
    lineStore:{chats:{chen:{lastPushId:"daily-0"}}},LINE_CHARACTERS:[{id:"chen"}],
    lineFixedOwner:owner,rolePlayerScope:()=>owner,lineStoryMemoryResetAt:()=>reset,
    lineOwnedRows:(rows,id,after=reset)=>rows.filter(m=>m.roleOwner===owner&&m.time>after),
    openLineHistoryDB:async()=>({}),
    lineWriteFixedRecord:async(db,store,id,merge)=>{
      assert.equal(store,"chats");assert.equal(id,"chen");
      row=structuredClone(merge(row));
    }
  };
  const api=runInNewContext(code,env);
  return {initial,read:()=>row,save:(rows,count)=>api.writeLineHistory("chen",rows,count),
    deleting:id=>api.lineDeletingPushes.add(id)};
}

test("reading a stale chat cannot remove a worker push or set unseen bubbles to read",async()=>{
  const p=phone();
  await p.save([old],0);
  assert.deepEqual(p.read(),p.initial);
  await p.save([old,one],0);
  assert.deepEqual(p.read(),{...p.initial,unreadCount:1});
  await p.save([old,one,two],0);
  assert.deepEqual(p.read(),{...p.initial,unreadCount:0});
});

test("a simultaneous outgoing save retains missed pushes in order without mutating pending turns",async()=>{
  const p=phone(),pending={...message("pending",4),deliveryStatus:"sending"},local=[old,pending];
  for(let i=0;i<2;i++){
    await p.save(local);
    assert.deepEqual(p.read().messages,[theirs,old,one,pending,two]);
    assert.equal(p.read().lastPushId,"daily-2");
    assert.deepEqual(local,[old,pending]);
    assert.equal(local[1],pending);
  }
});

test("a story reset and deliberate deletion both win over late delivery",async()=>{
  const cleared=phone(6);
  await cleared.save([]);
  assert.deepEqual(cleared.read().messages,[theirs]);
  const deleted=phone();
  deleted.deleting(one.id);
  await deleted.save([old]);
  assert.deepEqual(deleted.read().messages,[theirs,old,two]);
});
