import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../assets/pay-notices.js",import.meta.url),"utf8");
function device(receipt,hero="monster",ledger=[receipt]){
  const replies=[];
  const banners=[],window={addEventListener(){}};
  const host={querySelector(){return {querySelector(){return {querySelector:()=>null}}}}};
  const document={readyState:"loading",addEventListener(){},createElement(){
    return {setAttribute(name,value){this[name]=value},remove(){}};
  }};
  runInNewContext(source,{window,document,queueMicrotask,setTimeout(){}});
  const {bind,notify,open,delivered}=window.PayNotices;
  bind({screen:{appendChild:b=>banners.push(b)},scope:()=>"test",hero,ledger:()=>ledger,
    storage:{getItem:()=>null,setItem(){}},host,home:{querySelector:()=>null},
    reply:async(ref,reply)=>{replies.push({ref,...reply});return true},launch:id=>{assert.equal(id,"messages");open()}});
  return {notify,host,banners,delivered,replies};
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

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const api=runInNewContext([
  section("function buildLineApiHistory(","function buildLineHistoryRecallContext("),
  section("function linePurchaseNoticeForModel(","async function openLinePhotoPicker("),
  section("function buildLineHistoryRecallContext(","function lineEscape("),
  section("const lineRecallVariants=","function lineRecallMatcher("),
  "({buildLineApiHistory,lineApiContent,buildLineHistoryRecallContext})"
].join("\n"),{isLineVoiceScaffoldMessage:()=>false});
const asRow=r=>({id:(r.arrival?"gift-arrived-":"card-purchase-")+r.ref.id,role:"assistant",
  type:"text",content:r.content,purchaseContext:r.purchaseContext});
const secret={...purchase,cardId:"partner",partner:true,bank:"玉山銀行",last4:"1128",
  summary:"送給瑪莎 · Hermès Kelly Doll",recipientId:"masa",recipientName:"瑪莎",
  items:[{brand:"Hermès",name:"Kelly Doll 凱莉娃娃包",color:"櫻花粉",size:"15 cm",qty:2}]};

test("billing only names the shop, regardless of basket, cost or destination",async()=>{
  for(const hero of ["monster","chen"]){
    const lines=new Set();
    for(let n=0;n<8;n++){
      const previous=Array.from({length:n},(_,i)=>({...secret,id:"order-"+i,at:secret.at-i-1}));
      for(const merchant of ["ÉCRIN","美團外送 · 小食堂"]){
        const variants=[
          {...secret,merchant},
          {...secret,merchant,recipientId:hero,amount:108,summary:"Gibson",items:[{name:"Gibson 吉他"}]},
          {...secret,merchant,recipientId:"",recipientName:"",amount:50,food:true,items:[{name:"珍珠奶茶",size:"半糖"}]},
        ];
        const compare=new Set();
        for(const receipt of variants){
          const {notify,replies}=device(receipt,hero,[receipt,...previous]);
          assert.ok(await notify(receipt));
          assert.ok(await notify(receipt));
          assert.equal(replies.length,1);
          const [msg]=replies;
          assert.equal(msg.id,hero);
          assert.equal(msg.arrival,false);
          assert.ok(msg.content.includes(merchant));
          assert.ok(msg.purchaseContext.includes(merchant));
          assert.doesNotMatch(JSON.stringify(msg),/Kelly|凱莉|櫻花粉|15 cm|瑪莎|masa|Hermès|Gibson|吉他|珍珠|半糖|禮物|送給|848[,.]?000|items|summary|recipientId|recipientName/);
          compare.add(JSON.stringify(msg));
          if(merchant==="ÉCRIN")lines.add(msg.content);
          const history=api.buildLineApiHistory([asRow(msg)],600,90000,"你知道我買了什麼嗎",true);
          assert.equal(history.length,2);
          assert.equal(history[1].role,"assistant");
          assert.ok(history[1].content.includes(merchant));
          assert.doesNotMatch(history[1].content,/凱莉|瑪莎|品項為/);
        }
        assert.equal(compare.size,1);
      }
    }
    assert.equal(lines.size,8);
  }
});

test("only the recipient learns about the items at delivery, including a first-ever LINE conversation",async()=>{
  for(const hero of ["monster","chen"]){
    for(const recipientId of ["",hero,"masa"]){
      const receipt={...secret,recipientId};
      const {notify,delivered,replies}=device(receipt,hero);
      await notify(receipt);
      assert.equal(await delivered(receipt),!!recipientId);
      assert.equal(replies.length,recipientId?2:1);
      assert.doesNotMatch(JSON.stringify(replies[0]),/Kelly|櫻花粉/);
      if(!recipientId)continue;
      const arrived=replies[1];
      assert.equal(arrived.id,recipientId);
      assert.ok(arrived.arrival);
      assert.match(arrived.content,/Kelly Doll/);
      const rows=replies.filter(r=>r.id===recipientId).map(asRow);
      const history=api.buildLineApiHistory(rows,600,90000);
      assert.match(history.at(-1).content,/已收到.*Kelly Doll.*櫻花粉.*15 cm/);
    }
  }
});

test("old itemized authorization text stays in local history without re-sending the item list to the model",()=>{
  const old=Object.freeze({id:"card-purchase-1",role:"assistant",content:"黑色的 Lady Dior 手袋裡面塞得下我的吉他彈片嗎？",
    purchaseContext:"她剛用你的附卡在ÉCRIN下單，品項為Lady Dior 手袋（黑色）。"});
  assert.doesNotMatch(api.lineApiContent(old),/Lady Dior|黑色|手袋/);
  const recall=api.buildLineHistoryRecallContext([old,...Array.from({length:604},(_,i)=>({
    role:i%2?"user":"assistant",content:"早安"+i
  }))],"你還記得之前我買了什麼嗎？","私訊","怪獸",600);
  assert.doesNotMatch(recall,/Dior|黑色|手袋/);
  assert.match(old.content,/Dior/);
  assert.match(api.lineApiContent({role:"user",content:"我買了 Lady Dior"}),/Dior/);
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
    const notice=replies[0];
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
      notices.push(replies[0]);
    }
    const lines=notices.map(x=>x.content);
    assert.equal(new Set(lines).size,expectedCount,"consecutive notices should not repeat");
    for(const notice of notices){
      assert.match(notice.purchaseContext,/尚未告訴你商品、用途或收件人/);
      assert.doesNotMatch(JSON.stringify(notice),/Hermès|絲巾|海軍藍|45 cm/);
    }
  }
});
