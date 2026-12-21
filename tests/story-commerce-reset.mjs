// Run with node --test tests/story-commerce-reset.mjs. No network or player data.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const html=read("index.html"),phone=html.match(/data-phone="(\d+)"/)[1];
const multi=phone==="1206",app=multi?"1206ashin":"1128hbd",hero=multi?"chen":"monster";
function section(a,b){
  const start=html.indexOf(a),end=html.indexOf(b,start+1);
  assert(start>=0&&end>start,a);
  return html.slice(start,end);
}
function storage(){
  const map=new Map();
  return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
}
const wallet=app+"-line-wallet-v1",legacy=app+"_inapp_commerce_v1",market=phone+"-brand-app-";
function device(){
  const raw=storage(),session=storage(),window={localStorage:raw,sessionStorage:session,addEventListener(){}};
  const document={documentElement:{dataset:{phone}}};
  const login=id=>raw.setItem(app+"_player_social_v1",JSON.stringify({token:"test",profile:{id}}));
  raw.setItem(app+":role-guest-v2/first-player","player:A");
  function open(){
    runInNewContext(read("assets/story-phone.js"),{window,document,location:{reload(){}}});
    return window.StoryPhone;
  }
  login("A");
  const original=open();
  original.localStorage.setItem(app+"_story_profiles_v1",JSON.stringify({profiles:[{id:"second"}]}));
  original.enter("second","B");
  const current=open();
  login("B");
  const other=open();
  login("A");
  return {window,document,current,original,other};
}

test(phone+" confirms before changing the wallet and clears purchases under the payment lock",()=>{
  const init=section("async function initialize"+phone+"StoryProgress()","async function hydrateLineHistories(");
  assert.match(init,/if\(!window\.confirm\(.*錢包.*附卡.*外送.*\)\)return;[\s\S]*await prepareLineCallsForReset\(\)[\s\S]*await withGameWalletLock\([\s\S]*bookRequireIdle\(\);[\s\S]*markLineStoryMemoryReset\(\);\s*resetStoryCommerce\(stamp\)/);
  assert.equal(html.match(/resetStoryCommerce\(stamp\);/g)?.length,1);
});

test(phone+" resets only current story, including paid orders, card access and pending deliveries",()=>{
  const {window,document,current,original,other}=device();
  const shopData=[legacy,market+"boutique",market+"apple-store",market+"meituan-delivery",market+"shopee:ui:v1"];
  for(const id of ["hungrypanda","meituan","shopee","taobao"])
    for(const tail of ["",":paid:old",":declined:old",":feed:query",":item:old"])shopData.push(market+id+tail);
  const snapshot=JSON.stringify({balance:777,transactions:[{id:"before",type:"received",amount:777}],shopReceipts:{old:70},
    gameCards:{balance:500,partnerInvite:{hero,reset:0},cards:[{id:"partner"}],defaultId:"partner",ledger:[{id:"old",cardId:"partner",at:1,reset:0}]}});
  for(const p of [current,original,other]){
    p.localStorage.setItem(wallet,snapshot);
    for(const key of shopData)p.localStorage.setItem(key,"old");
  }
  const local=current.localStorage,tab=current.sessionStorage;
  const prefix=owner=>app+":role-friends:v2:"+owner+":"+hero+(multi?"::story::second":"")+"::call-history|";
  const sms=prefix("player:A")+"0-sms-read-v1",pending=prefix("player:A")+"0-purchase-replies-v1";
  const keep=[app+"_player_api_v1",app+"-notes-v1",(multi?"1128":"1206")+"-brand-app-boutique",prefix("player:B")+"0-sms-read-v1"];
  for(const k of [...keep,sms])local.setItem(k,"kept");
  tab.setItem(pending,"old");tab.setItem("unrelated","kept");
  runInNewContext(read("assets/game-cards.js"),{window});
  let stamp=0,cleared=0,badges=0;
  const state={orders:["old"],cart:["old"],catalogSeq:7};
  window.PayNotices={reset(){badges++}};
  const ctx={window,document,localStorage:local,sessionStorage:tab,StoryPhone:current,
    lineStoryMemoryResetAt:()=>stamp,lineOwnedScopes:()=>["player:A"],roleKeyForStory:(_,id)=>prefix(id).slice(0,-1),
    LINE_CALL_CHARACTER_ID:hero,brandCommerceStates:{meituan:state},gameDeliveryTimer:32,lastShipmentView:"old",
    lineShopPayment:{id:"old"},shopCommerceStore:state,shopCommerceStoreLoaded:true,shopCommerceDraft:{},shopCommerceBusy:true,
    clearTimeout:t=>cleared=t,showToast(){}};
  const script=section("  const LINE_WALLET_STORAGE_KEY=","  function lineFormatTWD(")+
    section("  const SHOP_COMMERCE_STORAGE_KEY=","  let shopCommerceStore=")+
    section("  const BRAND_COMMERCE_STORAGE_PREFIX=","  const BRAND_COMMERCE_CONFIG=")+
    section("  function resetStoryCommerce(","  function getGameCardScope(")+
    "({reset:resetStoryCommerce,read:loadLineWallet,save:saveLineWallet})";
  const active=runInNewContext(script,ctx),stale=runInNewContext(script,{...ctx});
  const cards=()=>window.GameCards.create({read:active.read,hero,player:()=>"test",reset:()=>stamp,
    settings:()=>({relationship:"dating"}),active:()=>true,toast(){},write:w=>{local.setItem(wallet,JSON.stringify(w));return true}});
  assert.equal(cards().model().defaultId,"partner");
  active.reset(++stamp);
  assert.equal(cleared,32);assert.equal(badges,1);
  assert.equal(ctx.lineShopPayment,null);assert.equal(ctx.shopCommerceStore.orders.length,0);
  assert.equal(ctx.brandCommerceStates.meituan,undefined);assert.notEqual(state.catalogSeq,7);
  assert.equal(tab.getItem(pending),null);assert.equal(tab.getItem("unrelated"),"kept");
  for(const key of [wallet,...shopData,sms])assert.equal(local.getItem(key),null,key);
  for(const k of keep)assert.equal(local.getItem(k),"kept",k);
  for(const p of [original,other]){
    assert.equal(p.localStorage.getItem(wallet),snapshot);
    for(const key of shopData)assert.equal(p.localStorage.getItem(key),"old",key);
  }
  assert.equal(stale.save(),false);assert.equal(active.save(),true);
  assert.deepEqual(JSON.parse(local.getItem(wallet)),{balance:0,transactions:[],shopReceipts:{}});
  const model=cards().model();
  assert.equal(model.history.length,0);assert.equal(model.partnerInvited,false);
  assert.equal(model.cards.find(c=>c.id==="midnight").amount,900000);
  assert.equal(cards().add("partner"),false);
  assert.ok(cards().invitePartner());assert.equal(cards().add("partner"),true);
});
