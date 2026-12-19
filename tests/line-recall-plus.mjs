import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const host={};
Function("window",readFileSync(new URL("../assets/line-memory.js",import.meta.url),"utf8"))(host);
const {topicKeys,topicScore,context,digest,edit,view}=host.LineMemory;
function fixture(size=28){
  const map=new Map(),calls=[];
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const room={key:"player/recall-v1/dm/a",kind:"direct",reset:0,rows:[],storage,
    nameOf:()=>"阿信",check(){},refresh:()=>room,
    request:async req=>{
      calls.push(req);
      return {ok:true,memories:[{kind:"event",text:"那天聊到晚餐。",refs:[0]}]};
    }};
  function add(n){
    for(let i=0;i<n;i++){
      const t=room.rows.length+1;
      room.rows.push({id:"m"+t,time:1700000000000+t*60000,role:t%2?"user":"assistant",content:"聊天 "+t});
    }
  }
  add(size);
  return {room,calls,add,recall:q=>context(room,q,room.rows).text};
}

test("topic scoring works without the host and matches across scripts and aliases",()=>{
  for(const [a,b] of [["小馆子","巷口的麵店"],["过生日","過生日"],["排练","練團"],
        ["出租车","計程車"],["银色钥匙","銀色鑰匙"],["相片","照片"],["地铁","捷運"]]){
    const keys=topicKeys(a+a);
    assert.deepEqual([...new Set(keys)],keys);
    assert.ok(topicScore(b,keys)>0,a);
    assert.ok(topicScore(a,keys)<=6);
  }
  assert.equal(topicScore("還記得上次嗎",topicKeys("那天怎么样")),0);
  assert.equal(topicScore("路口的麵包店",topicKeys("演唱會")),0);
  assert.deepEqual(topicKeys("繼續"),[]);
});

test("recall recovers a short exchange in order and the changed plan in the next bubble",async()=>{
  const {room,recall,calls}=fixture();
  room.rows[2].content="週六過去吃吧。";
  room.rows[3].content="巷口的麵店。";
  room.rows[4].content="週六得加班，改到週日。";
  await digest(room);
  const raw=JSON.stringify(room.rows);
  for(const q of ["上回那家小馆子呢？","面馆","巷口的麵店"]){
    const text=recall(q);
    assert.match(text,/週六過去吃吧.*巷口的麵店.*改到週日/);
    const records=JSON.parse(text.split("\n").at(-1));
    assert.ok(records.length<=15);
    assert.ok(records.every(([, , ,s])=>s.length<=110));
  }
  assert.equal(calls.length,1);
  assert.equal(JSON.stringify(room.rows),raw);
  assert.ok(!room.storage.getItem(room.key).includes("週六得加班"));
});

test("elliptical questions use recent same-room topics, not ordinary continuation or other rooms",async()=>{
  const {room,recall,add}=fixture();
  room.rows[2].content="排練結束後我把譜放進藍色袋子了。";
  await digest(room);
  add(1);room.rows.at(-1).content="你刚才说练团的事。";
  assert.match(recall("後來呢？"),/藍色袋子/);
  assert.doesNotMatch(recall("繼續"),/藍色袋子/);
  assert.doesNotMatch(context({...room,key:"player/recall-v1/dm/b"},"練團",room.rows).text,/藍色袋子/);
  assert.doesNotMatch(context({...room,reset:1},"練團",room.rows).text,/藍色袋子/);
});

test("quotes never hop over an excluded row or a pause, or resurface a forgotten source",async()=>{
  const {room,recall}=fixture();
  room.rows[1].content="遠端的前一句。";
  room.rows[2].content="密碼 1234";
  room.rows[3].content="捷運出口碰面。";
  room.rows[4].content="明天的午餐。";
  room.rows.slice(4).forEach(m=>m.time+=3600000);
  room.request=async()=>({ok:true,memories:[
    {kind:"event",text:"早上去散步。",refs:[0]},
    {kind:"promise",text:"明日相見。",refs:[2,3]}
  ]});
  await digest(room);
  assert.match(recall("地铁见"),/捷運出口/);
  assert.doesNotMatch(recall("地铁见"),/遠端|密碼|午餐/);
  edit(room,"forget",view(room).memories.find(m=>m.kind==="promise").id);
  assert.doesNotMatch(recall("地铁见"),/捷運出口|明日相見/);
  assert.doesNotMatch(recall("午餐"),/午餐/);
  assert.equal(room.rows[3].content,"捷運出口碰面。");
});

test("old batches retain a small index and original evidence with signature checks and clear/reset",async()=>{
  const {room,add,recall}=fixture(0);
  for(let n=0;n<62;n++){
    add(4);
    if(n===0)room.rows[1].content="找到了琥珀胸針，別在紅色背包上。";
    room.request=async()=>({ok:true,memories:[
      {kind:"fact",text:"資料"+n,refs:[0]},
      {kind:"event",text:"一起拍照"+n,refs:[1]},
      {kind:"closed",text:"已經交還物品"+n,refs:[2]}],
      recaps:[{end:3,text:"看完展覽"+n,refs:[3]}]});
    assert.equal(await digest(room),4);
  }
  const state=JSON.parse(room.storage.getItem(room.key));
  assert.equal(state.packs.length,60);
  assert.deepEqual(state.archive.map(p=>p.items.length),[2,2]);
  assert.deepEqual(state.archive[0].items.map(i=>i.kind),["closed","summary"]);
  assert.match(recall("琥珀胸針"),/紅色背包/);
  assert.equal(view(room).eligible,0);
  room.rows[2].recalled=true;
  assert.doesNotMatch(recall("琥珀胸針"),/紅色背包/);
  assert.ok(!view(room).memories.some(m=>m.text==="已經交還物品0"));
  edit(room,"clear");
  assert.equal(JSON.parse(room.storage.getItem(room.key)).archive,undefined);
  assert.ok(!view(room).memories.some(m=>m.ai));
  assert.equal(room.rows.length,248);
});

test("a separate correction survives when the summary already covers the original keyword",async()=>{
  const {room,recall}=fixture();
  room.rows[2].content="約在錄音室喔。";
  room.rows[3].content="抱歉說錯了，改到火車站。";
  room.request=async()=>({ok:true,memories:[{kind:"promise",text:"約在錄音室喔。",refs:[2]}]});
  await digest(room);
  assert.match(recall("录音棚"),/約在錄音室喔.*改到火車站/);
  assert.match(recall("录音室"),/約在錄音室喔.*改到火車站/);
});
