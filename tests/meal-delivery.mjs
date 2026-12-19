import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync(new URL("../assets/"+name+".js",import.meta.url),"utf8");

function phone(){
  const window={addEventListener(){}},document={readyState:"loading",addEventListener(){}};
  const state={balance:9000,transactions:[],shopReceipts:{}},messages=[];
  let now=1782000000000;
  const env={window,document,Date:{now:()=>now}};
  runInNewContext(read("game-cards"),env);
  runInNewContext(read("pay-notices"),env);
  const contacts=["monster","chen","masa","stone","guanyou","ashin"];
  const cards=window.GameCards.create({
    read:()=>structuredClone(state),write:w=>{Object.assign(state,w);return true},
    recipients:()=>contacts.map(id=>({id,name:id})),active:()=>true,reset:()=>0,
    player:()=>"玩家",settings:()=>({relationship:"friends"}),hero:"monster",
    lock:async fn=>fn(),toast:()=>{},notify:()=>{},delivered:window.PayNotices.delivered
  });
  window.PayNotices.bind({hero:"monster",scope:()=>"demo",ledger:cards.ledger,orders:cards.ledger,
    reply:(r,msg)=>{messages.push({...msg,order:r.id});return true}});
  const order=(recipientId,method,drink=false,pickup=false)=>cards.capture({
    id:"meal-"+cards.ledger().length,food:true,amount:150,merchant:"美團 · 測試餐廳",
    recipientId,pickup,items:[drink?{name:"紅茶",variant:"半糖、少冰"}:{name:"牛肉麵"}]
  },method);
  const tick=async ms=>{now+=ms;await cards.settle()};
  return {contacts,messages,cards,order,tick};
}

test("a meal to a LINE contact works as friends, independently of who pays",async()=>{
  const {messages,cards,order,tick,contacts}=phone();
  for(const [i,id] of contacts.entries())assert(order(id,i%2?"line":"midnight"));
  assert(order("","line"));
  assert.equal(order("stranger","line"),null);
  await tick(30000);
  assert(cards.ledger().every(r=>cards.tracking(r).status==="shipping"));
  await tick(59999);
  assert.equal(messages.length,0);
  await tick(1);
  assert.deepEqual(messages.map(m=>m.id),contacts);
  for(const m of messages){
    assert(m.arrival);
    assert.match(m.content,/牛肉麵.*？/);
    assert.match(m.purchaseContext,/外送.*送到.*牛肉麵/);
  }
  assert.notEqual(messages[0].content,messages[1].content);
  await tick(90000);
  assert.equal(messages.length,contacts.length);
});

test("drink options and pickup reach the right conversation only once",async()=>{
  const {order,messages,tick}=phone();
  assert(order("chen","line",true,true));
  await tick(100000);
  assert.equal(messages.length,1);
  assert.equal(messages[0].id,"chen");
  assert.match(messages[0].content,/半糖的紅茶/);
  assert.match(messages[0].purchaseContext,/取到.*紅茶.*少冰/);
  assert(order("chen","midnight",true));
  await tick(150000);
  assert.equal(messages.length,2);
  assert.notEqual(messages[0].content,messages[1].content);
});
