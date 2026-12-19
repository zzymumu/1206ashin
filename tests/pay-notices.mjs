import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../assets/pay-notices.js",import.meta.url),"utf8");
function device(receipt){
  const banners=[],window={addEventListener(){}};
  const host={querySelector(){return {querySelector(){return {querySelector:()=>null}}}}};
  const document={readyState:"loading",addEventListener(){},createElement(){
    return {setAttribute(name,value){this[name]=value},remove(){}};
  }};
  runInNewContext(source,{window,document,queueMicrotask,setTimeout(){}});
  const {bind,notify,open}=window.PayNotices;
  bind({screen:{appendChild:b=>banners.push(b)},scope:()=>"test",ledger:()=>[receipt],
    storage:{getItem:()=>null,setItem(){}},host,home:{querySelector:()=>null},
    reply:async()=>true,launch:id=>{assert.equal(id,"messages");open()}});
  return {notify,host,banners};
}
const purchase={id:"receipt-1",at:+new Date(2026,11,19,9,5),merchant:"ÉCRIN",amount:848000};
test("purchase banners, spoken previews and SMS use the card from the transaction",async()=>{
  for(const [cardId,bank,last4] of [["midnight","台北富邦","0520"],["rose","國泰世華","0823"],["partner","玉山銀行","1128"],["partner","玉山銀行","1206"]]){
    const r={...purchase,cardId,bank,last4,partner:cardId==="partner"};
    const {notify,host,banners}=device(r);
    assert.ok(await notify(r));
    await notify(r);
    assert.equal(banners.length,1);
    const [button]=banners;
    button.onclick();
    for(const content of [button.innerHTML,button["aria-label"],host.innerHTML]){
      for(const token of [bank,(r.partner?"附卡":"信用卡")+" ****"+last4,"NT$848,000","ÉCRIN","12/19 09:05"])
        assert.ok(content.includes(token),token);
      assert.doesNotMatch(content,/錢包|查詢|末四碼|餘額|額度|pn-actions/);
    }
  }
});
test("old entries cannot leak a longer account number or invent a missing suffix",async()=>{
  for(const last4 of ["0000 8080 0520 1128",undefined]){
    const r={...purchase,last4,cardId:"partner",bank:"玉山銀行"};
    const {notify,banners,host}=device(r);
    await notify(r);
    banners[0].onclick();
    assert.doesNotMatch(host.innerHTML,/8080|0520|undefined/);
    assert.equal(host.innerHTML.includes("****"),!!last4);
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
