import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const src=readFileSync(new URL("../assets/game-cards.js",import.meta.url),"utf8");

// Each read returns a detached copy, just like a localStorage round-trip.
// Recreate GameCards on the same data to simulate reopening the phone.
function fixture(hero="monster"){
  const state={wallet:{balance:4500,transactions:[{id:"prior"}],shopReceipts:{legacy:1200}},
    active:true,canSave:true,reset:0,now:1780000000000,relationship:"friends",
    alerts:[],gifts:[],toasts:[],saveChat:true};
  const window={};
  runInNewContext(src,{window,Date:{now:()=>state.now}});
  const env={
    hero,player:()=>"小雨",settings:()=>({relationship:state.relationship}),
    read:()=>structuredClone(state.wallet),
    write:w=>{if(!state.canSave)return false;state.wallet=structuredClone(w);return true},
    recipients:()=>[{id:"monster",name:"怪獸"},{id:"chen",name:"阿信"}],
    active:()=>state.active,reset:()=>state.reset,lock:async f=>f(),
    toast:t=>state.toasts.push(t),notify:r=>state.alerts.push(r),
    delivered:async r=>{if(!state.saveChat)return false;state.gifts.push(r);return true}
  };
  const open=(id=hero)=>window.GameCards.create({...env,hero:id});
  return {state,open,cards:open(),eligible:window.GameCards.eligible};
}

const order=(id,fields={})=>({id,amount:3600,merchant:"ÉCRIN",summary:"絲巾",
  items:[{name:"絲巾",brand:"Hermès",color:"海軍藍",size:"45 cm",qty:1,price:3600}],...fields});
const card=(cards,id)=>cards.model().cards.find(c=>c.id===id);

test("personal cards share NT$900,000 across rebinding, purchases and reloads",async()=>{
  const {cards,open,state}=fixture();
  assert.equal(card(cards,"midnight").amount,900000);
  assert.equal(card(cards,"line").amount,4500);
  assert.equal(cards.add("rose","1234-5678"),false);
  assert.equal(cards.add("rose","小雨"),true);
  assert.equal(cards.model().defaultId,"rose");
  assert.equal(cards.prefer("midnight"),true);
  assert.equal(cards.add("rose","雨"),true);
  assert.equal(cards.model().defaultId,"midnight");
  assert.equal(card(open(),"rose").owner,"雨");
  const paid=cards.capture(order("order-01"),"rose");
  assert.equal(paid.items[0].color,"海軍藍");
  assert.equal(paid.items[0].size,"45 cm");
  assert.equal(cards.remove("rose"),true);
  assert.equal(cards.remove("line"),false);
  assert.equal(open().add("rose","雨"),true);
  assert.equal(card(cards,"midnight").amount,896400);
  assert.equal(card(open(),"rose").amount,896400);
  assert.equal(state.wallet.balance,4500);
  assert.deepEqual(state.wallet.transactions,[{id:"prior"}]);
  assert.equal(state.wallet.shopReceipts.legacy,1200);
  await Promise.resolve();
  assert.equal(state.alerts.length,1);
  assert.equal(state.alerts[0].last4,paid.last4);
  assert.equal(state.alerts[0].partner,false);
});

test("both relationship formats gate partner enrollment and revalidate before charge",async()=>{
  for(const [hero,digits] of [["monster","1128"],["chen","1206"]]){
    const {state,cards,open,eligible}=fixture(hero);
    for(const r of ["friends","exes","reunion","ambiguous","朋友","已分手","分手後重新聯絡","曖昧中"]){
      assert.equal(eligible({relationship:{status:r}}),false,r);
    }
    for(const r of ["dating","long_term","married","conflict","交往中","穩定交往","已婚"]){
      assert.equal(eligible({relationship:r}),true,r);
    }
    assert.equal(eligible({relationship:"custom",relationshipCustom:"戀人"}),true);
    assert.equal(cards.invitePartner(),null);
    assert.equal(cards.add("partner"),false);
    state.relationship=hero==="chen"?{status:"交往中"}:"dating";
    assert.equal(cards.model().eligible,true);
    assert.equal(cards.model().partnerInvited,false);
    assert.ok(!cards.model().available.some(c=>c.partner));
    assert.equal(cards.add("partner"),false);
    const invitation=cards.invitePartner();
    assert.equal(invitation.number,"0000 8080 0520 "+digits);
    assert.equal(invitation.last4,digits);
    assert.equal(open().model().partnerInvited,true);
    assert.deepEqual(open().model().available.find(c=>c.partner),invitation);
    assert.equal(card(cards,"partner"),undefined);
    assert.equal(cards.capture(order("gift-00"),"partner"),null);
    state.relationship="friends";
    assert.equal(cards.invitePartner(),null);
    assert.equal(cards.add("partner"),false);
    state.relationship="dating";
    assert.equal(cards.add("partner"),true);
    assert.equal(card(open(),"partner").last4,digits);
    const gift=order("gift-01",{amount:2500000,recipientId:hero});
    state.relationship="exes";
    assert.equal(card(cards,"partner"),undefined);
    assert.notEqual(cards.model().defaultId,"partner");
    assert.equal(cards.capture(gift,"partner"),null);
    state.relationship="married";
    assert.equal(cards.capture(gift,"partner").recipientName,hero==="chen"?"阿信":"怪獸");
    assert.equal(card(open(),"midnight").amount,900000);
    assert.equal(card(open(),"line").amount,4500);
    await Promise.resolve();
    assert.equal(state.alerts.length,1);
    assert.equal(state.alerts[0].partner,true);
    assert.equal(state.gifts.length,0);
  }
});

test("an invitation survives payments and reloads, is scoped to hero and reset, and ends on removal",async()=>{
  const {cards,state,open}=fixture();
  state.relationship="long_term";
  const invitation=cards.invitePartner();
  assert.deepEqual(open().invitePartner(),invitation);
  assert.equal(cards.model().available.filter(c=>c.partner).length,1);
  assert.equal(cards.add("rose","雨"),true);
  assert.equal(cards.prefer("midnight"),true);
  assert.equal(cards.remove("rose"),true);
  assert.ok(cards.capture(order("buy-001"),"line"));
  assert.ok(cards.capture(order("buy-002"),"midnight"));
  state.now+=200000;
  await cards.settle();
  assert.deepEqual(open().model().available.find(c=>c.partner),invitation);
  const other=open("chen");
  assert.equal(other.model().partnerInvited,false);
  assert.ok(!other.model().available.some(c=>c.partner));
  assert.equal(other.add("partner"),false);
  state.reset=state.now;
  assert.equal(cards.model().partnerInvited,false);
  assert.equal(cards.add("partner"),false);
  assert.deepEqual(cards.invitePartner(),invitation);
  assert.equal(cards.add("partner"),true);
  assert.deepEqual(open().invitePartner(),card(cards,"partner"));
  assert.equal(cards.model().cards.filter(c=>c.partner).length,1);
  assert.equal(cards.remove("partner"),true);
  assert.equal(open().model().partnerInvited,false);
  assert.ok(!open().model().available.some(c=>c.partner));
  assert.equal(cards.add("partner"),false);
  assert.ok(cards.invitePartner());
  assert.equal(open().add("partner"),true);
});

test("existing linked cards retain access until unlinked without a new LINE invitation",()=>{
  const {cards,state,open}=fixture("chen");
  state.relationship="married";
  state.wallet.gameCards={cards:[{id:"partner"}],defaultId:"partner"};
  assert.equal(cards.model().partnerInvited,false);
  assert.equal(cards.model().defaultId,"partner");
  assert.equal(card(cards,"partner").last4,"1206");
  assert.ok(cards.capture(order("gift-01"),"partner"));
  assert.equal(open().remove("partner"),true);
  assert.equal(cards.add("partner"),false);
  assert.equal(cards.capture(order("gift-02"),"partner"),null);
});

test("inactive or failed saves cannot grant access or disclose the card",()=>{
  const {cards,state,open}=fixture();
  state.relationship="dating";
  const before=structuredClone(state.wallet);
  state.active=false;
  assert.equal(cards.invitePartner(),null);
  state.active=true;
  state.canSave=false;
  assert.equal(cards.invitePartner(),null);
  assert.deepEqual(state.wallet,before);
  assert.equal(open().model().partnerInvited,false);
  assert.equal(cards.add("partner"),false);
});

test("LINE Pay posts one LINE purchase and COD posts no debit or bank notification",async()=>{
  const {cards,open,state}=fixture();
  const one=order("line-01"),two=order("order-02",{cod:true,food:true,pickup:true});
  assert.equal(cards.capture(one,"line").amount,3600);
  assert.equal(open().capture(one,"midnight").cardId,"line");
  assert.equal(cards.capture(two,"cod").cardId,"cod");
  assert.equal(state.wallet.shopReceipts[two.id],undefined);
  assert.equal(state.wallet.balance,900);
  assert.equal(state.wallet.transactions.length,2);
  assert.equal(state.wallet.transactions[0].type,"purchase");
  assert.equal(card(cards,"midnight").amount,900000);
  assert.equal(open().model().history.length,1);
  assert.equal(open().ledger().length,2);
  await Promise.resolve();
  assert.equal(state.alerts.length,0);
});

test("duplicates and changed orders cannot charge the player twice",async()=>{
  const {cards,state,open}=fixture();
  const one=order("order-01");
  const first=cards.capture(one,"midnight");
  state.now+=5000;
  assert.equal(open().capture(one,"line").at,first.at);
  for(const fields of [{items:[{...one.items[0],color:"粉紅"}]},{items:[{...one.items[0],size:"90 cm"}]},{amount:4100},{merchant:"蝦皮"},{recipientId:"chen"}]){
    assert.equal(cards.capture({...one,...fields},"midnight"),null);
  }
  assert.equal(cards.capture(order("legacy"),"midnight"),null);
  assert.equal(open().ledger().length,1);
  assert.equal(card(cards,"midnight").amount,896400);
  await Promise.resolve();
  assert.equal(state.alerts.length,1);
});

test("invalid, inactive, overdrawn and unsaved checkouts leave no debit, shipment or alert",async()=>{
  const {cards,state}=fixture();
  const before=structuredClone(state.wallet);
  const one=order("order-01");
  for(const fields of [{amount:0},{amount:1.2},{amount:900001},{amount:NaN},{id:"bad!"},{items:[]},{recipientId:"missing"}]){
    assert.equal(cards.capture({...one,...fields},"midnight"),null);
  }
  for(const id of ["partner","cod","rose","unknown"])assert.equal(cards.capture(one,id),null);
  assert.equal(cards.capture({...one,amount:4501},"line"),null);
  state.active=false;
  assert.equal(cards.capture(one,"midnight"),null);
  assert.equal(cards.add("rose"),false);
  state.active=true;
  state.canSave=false;
  assert.equal(cards.capture(one,"midnight"),null);
  assert.equal(cards.capture(one,"line"),null);
  await Promise.resolve();
  assert.deepEqual(state.wallet,before);
  assert.equal(cards.ledger().length,0);
  assert.equal(state.alerts.length,0);
});

test("tracking advances from receipt time and catches up once after a suspended session",async()=>{
  const {state,cards,open}=fixture();
  const gift=cards.capture(order("gift-01",{recipientId:"chen"}),"midnight");
  const meal=cards.capture(order("meal-01",{food:true,pickup:true,cod:true}),"cod");
  assert.equal(cards.tracking(gift).status,"preparing");
  state.now+=30000;
  assert.equal(cards.tracking(meal).label,"等待取餐");
  assert.equal(cards.tracking(gift).status,"preparing");
  state.now+=60000;
  assert.equal(cards.tracking(meal).label,"已取餐");
  assert.equal(cards.tracking(gift).status,"shipping");
  await cards.settle();
  assert.equal(state.gifts.length,0);
  assert.equal(state.toasts.length,1);
  state.active=false;
  state.now+=600000;
  await cards.settle();
  assert.equal(state.gifts.length,0);
  state.active=true;
  const fresh=open();
  assert.equal(fresh.tracking(gift).status,"delivered");
  await Promise.all([fresh.settle(),fresh.settle()]);
  await open().settle();
  assert.deepEqual(state.gifts.map(g=>g.id),[gift.id]);
  assert.equal(state.toasts.length,1);
  assert.ok(open().ledger().every(r=>r.arrived));
});

test("retry a failed arrival chat, never send an old story's gift after reset",async()=>{
  const {state,cards,open}=fixture();
  cards.capture(order("gift-01",{food:true,recipientId:"monster"}),"line");
  state.now+=90000;
  state.saveChat=false;
  await cards.settle();
  assert.ok(!open().ledger()[0].arrived);
  state.saveChat=true;
  await open().settle();
  assert.equal(open().ledger()[0].arrived,true);
  cards.capture(order("gift-02",{recipientId:"monster"}),"midnight");
  state.reset=state.now;
  state.now+=200000;
  await open().settle();
  assert.deepEqual(state.gifts.map(g=>g.id),["gift-01"]);
});
