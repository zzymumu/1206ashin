import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../assets/pay-notices.js",import.meta.url),"utf8");
function device(receipt,hero="monster",orders=[receipt]){
  const banners=[],replies=[],window={addEventListener(){}};
  const host={querySelector(){return {querySelector(){return {querySelector:()=>null}}}}};
  const document={readyState:"loading",addEventListener(){},createElement(){
    return {setAttribute(name,value){this[name]=value},remove(){}};
  }};
  runInNewContext(source,{window,document,queueMicrotask,setTimeout(){}});
  const {bind,notify,open}=window.PayNotices;
  bind({screen:{appendChild:b=>banners.push(b)},scope:()=>"test",ledger:()=>orders,orders:()=>orders,
    storage:{getItem:()=>null,setItem(){}},host,home:{querySelector:()=>null},
    hero,reply:async(...args)=>{replies.push(args);return true},launch:id=>{assert.equal(id,"messages");open()}});
  return {notify,host,banners,replies};
}
const purchase={id:"receipt-1",at:+new Date(2026,11,19,9,5,4),merchant:"ÉCRIN",amount:848000};
test("purchase banners, spoken previews and SMS use the card from the transaction",async()=>{
  for(const [cardId,bank,last4] of [["midnight","台北富邦","0520"],["rose","國泰世華","0823"],["partner","玉山銀行","1128"],["partner","玉山銀行","1206"]]){
    const r={...purchase,cardId,bank,last4,partner:cardId==="partner"};
    const {notify,host,banners}=device(r);
    assert.ok(await notify(r));
    await notify(r);
    assert.equal(banners.length,1);
    const [button]=banners;
    button.onclick();
    const suffix=last4+(r.partner?"（附卡）":"（正卡）");
    const title=bank==="玉山銀行"?"玉山":bank;
    const expected=[title+"信用卡消費通知","卡號：末四碼"+suffix,
      "授權時間：115/12/19 09:05:04","消費金額：848,000元","消費商店：ÉCRIN"].join("\n");
    assert.equal(button["aria-label"],expected);
    assert.ok(host.innerHTML.includes("<p>"+expected+"</p>"));
    for(const token of [bank,"****"+suffix+" 消費 NT$848,000","12/19 09:05　ÉCRIN"])
      assert.ok(button.innerHTML.includes(token),token);
    for(const content of [button.innerHTML,button["aria-label"],host.innerHTML]){
      assert.doesNotMatch(content,/錢包|查詢|您的附卡|已扣款|交易成功|餘額|額度|pn-actions/);
    }
  }
});
test("delivery SMS uses the authorization date across New Year, and escapes the shop name",async()=>{
  const r={...purchase,at:+new Date(2027,0,1,0,2,3),last4:"1206",cardId:"partner",
    bank:"玉山銀行",merchant:"美團外送\nA & B <食堂>",amount:360};
  const {notify,banners,host}=device(r);
  await notify(r);
  banners[0].onclick();
  assert.ok(host.innerHTML.includes("授權時間：116/01/01 00:02:03\n消費金額：360元\n消費商店：美團外送 A &amp; B &lt;食堂&gt;"));
  assert.ok(banners[0].innerHTML.includes("美團外送 A &amp; B &lt;食堂&gt;"));
});
test("old entries cannot leak a longer account number or invent a missing suffix",async()=>{
  for(const last4 of ["0000 8080 0520 1128",undefined]){
    const r={...purchase,last4,cardId:"partner",bank:"玉山銀行"};
    const {notify,banners,host}=device(r);
    await notify(r);
    banners[0].onclick();
    for(const content of [banners[0].innerHTML,banners[0]["aria-label"],host.innerHTML])
      assert.doesNotMatch(content,/8080|0520|undefined/);
    assert.ok(host.innerHTML.includes(last4?"卡號：末四碼1128（附卡）":"卡別：附卡"));
    assert.equal(banners[0].innerHTML.includes("****"),!!last4);
  }
});
test("LINE Pay and pay on delivery do not generate bank SMS",async()=>{
  for(const cardId of ["line","cod"]){
    const r={...purchase,cardId};
    const {notify,banners}=device(r);
    assert.equal(await notify(r),false);
    assert.equal(banners.length,0);
  }
});

test("purchase notices reveal only the merchant, never item, recipient or gift intent",async()=>{
  const r={...purchase,cardId:"partner",partner:true,recipientId:"chen",merchant:"ÉCRIN",
    summary:"Hermès 絲巾",items:[{name:"Hermès 絲巾",brand:"Hermès",color:"海軍藍",size:"45 cm",qty:1,price:3600}]};
  for(const [hero,expected] of [
    ["monster","欸，手機跳通知了，妳剛在 ÉCRIN 刷了一筆？買什麼好東西啦？"],
    ["chen","我這邊跳出 ÉCRIN 的刷卡通知了，妳今天買了什麼呀？"]
  ]){
    const {notify,replies}=device(r,hero);
    assert.equal(await notify(r),true);
    const notice=replies[0][1];
    assert.equal(notice.content,expected);
    assert.equal(notice.purchaseNotice,true);
    assert.equal(notice.purchaseMerchant,"ÉCRIN");
    assert.match(notice.purchaseContext,/尚未告訴你商品、用途或收件人/);
    assert.doesNotMatch(JSON.stringify(notice),/Hermès|絲巾|海軍藍|45 cm|這是送人|送給/);
  }
});

test("successive card purchases use varied character-specific wording without revealing items",async()=>{
  for(const [hero,expectedCount] of [["monster",8],["chen",8]]){
    const notices=[];
    const receipts=[];
    for(let i=0;i<expectedCount;i++){
      const receipt={...purchase,id:"receipt-"+hero+"-"+i,at:purchase.at+i*1000,cardId:"partner",partner:true,
        merchant:"ÉCRIN",summary:"Hermès 絲巾",items:[{name:"Hermès 絲巾",brand:"Hermès",color:"海軍藍",size:"45 cm",qty:1,price:3600}]};
      receipts.push(receipt);
      const {notify,replies}=device(receipt,hero,receipts);
      assert.equal(await notify(receipt),true);
      notices.push(replies[0][1]);
    }
    const lines=notices.map(x=>x.content);
    assert.equal(new Set(lines).size,expectedCount,"consecutive notices should not repeat");
    for(const notice of notices){
      assert.match(notice.purchaseContext,/尚未告訴你商品、用途或收件人/);
      assert.doesNotMatch(JSON.stringify(notice),/Hermès|絲巾|海軍藍|45 cm/);
    }
  }
});
