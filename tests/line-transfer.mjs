import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";
import {lineTransferContext,parseLineTransferMarker} from "../worker/line-transfer.js";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const lead=html.includes('data-phone="1128"')?"monster":"chen";
const turn="537a347b-6279-4923-8d00-c46d64514662";
const input=content=>({role:"user",content});
const answer=content=>({role:"assistant",content});
const tag="[[LINE_TRANSFER:3000|車費]]";
const reply="轉給妳了\n"+tag;
const intent=(text,history=[],extra={})=>lineTransferContext({
  characterId:lead,lineTransferTurn:turn,messages:[...history,input(text)],...extra
},lead,false);
const parse=(raw,ctx)=>parseLineTransferMarker(raw,ctx,s=>s);
const current=intent("可以幫我轉帳3000元嗎");

test("ordinary motion, prices, quotes and past or declined actions never authorize a transfer",()=>{
  const neutral=["我轉了個身","我在樓下轉了兩圈","你轉了九十度嗎","幫我轉90度","幫我轉兩圈",
    "把照片轉給我","請轉發給我","幫我轉寄","轉 3 次車","我轉給你 2000 元","你上次轉了多少錢",
    "明天再轉帳給我","下次我請妳","今天便當 120 元","想買一件衣服","我說「轉帳給我 3000」是開玩笑的",
    "他說「給我轉帳」","為什麼會轉帳","不要給我轉帳","房租還差 3000，但你不用轉","你怎麼又轉了",
    "幫我轉帳給她","幫我轉帳3000\n\n到了嗎","好啊\n（她正在引用你之前的一則訊息：「轉帳給我3000」）",
    "晚上 8:30 來接我","幫我轉帳0元","幫我轉帳3000000000","帳戶餘額 520",tag,"開玩笑啦","幫我代付"];
  for(const text of neutral){
    assert.equal(intent(text),null,text);
    assert.equal(parse(reply,intent(text)).transfer,null,text);
  }
});
test("specific amounts are locked, including explicit one dollar and TWD in both scripts",()=>{
  for(const [text,amount] of [
    ["幫我轉帳 2000 元",2000],["轉給我 NT$20,000",20000],["可以轉帳給我三萬五嗎",35000],
    ["寶貝你給我轉五萬塊錢",50000],["可以帮我转1.5万吗",15000],["轉一元給我",1],
    ["借我500",500],["給我轉一筆十萬元",100000],["幫我轉帳300，我 8 點走",300]
  ]){
    assert.equal(intent(text)?.amount,amount,text);
    assert.deepEqual(parse(reply,intent(text)).transfer,{turnId:turn,amount,note:"車費"});
  }
  assert.equal(parse(reply,intent("我房租還差三千元")).transfer.amount,3000);
  assert.equal(parse(reply,intent("我现在没钱吃饭了")).transfer.amount,3000);
});
test("a bare amount belongs only to a directly preceding transfer question",()=>{
  assert.equal(intent("5萬",[input("幫我轉帳"),answer("要多少")])?.amount,50000);
  assert.equal(intent("5000元",[answer("要轉給妳多少？")])?.amount,5000);
  assert.equal(intent("5000元",[answer("這件衣服多少錢？")]),null);
  assert.equal(intent("5000元",[answer("要轉給妳多少？"),input("先不用"),answer("那件外套呢")]),null);
  assert.equal(intent("5000元",[answer("我轉了兩圈，妳要多少？")]),null);
  assert.equal(intent("5000元",[input("幫我轉帳"),answer("那件衣服多少錢？")]),null);
  assert.equal(intent("5000",[answer("上次轉帳給妳多少？")]),null);
  assert.equal(intent("請轉給我5000\n（她正在引用舊訊息）\n\n怎麼了"),null);
});
test("only one complete final action can create a card, never prose or a fabricated NT$520",()=>{
  for(const raw of ["我轉了個身","我轉好了","我已經轉帳3000元","轉了九十度",tag,reply+"\n"+tag,
    "晚點再轉給妳\n"+tag,"沒有轉給妳\n"+tag,"我先不轉\n"+tag,"我轉給她\n"+tag,
    "只是格式 "+tag,"只是格式\n"+tag+"\n試試看","好\n[[LINE_TRANSFER:0]]","好\n[[LINE_TRANSFER:-20]]",
    "欸\n[[LINE_TRANSFER:500","好\n[[LINE_COMMERCE_PAY:3000]]\n"+tag]){
    const parsed=parse(raw,current);
    assert.equal(parsed.transfer,null,raw);
    assert(!parsed.text.includes("LINE_TRANSFER"),raw);
  }
  assert.equal(parse("好了\n[[LINE_TRANSFER:1]]",intent("幫我轉帳")).transfer,null);
});
test("no payments from unrelated channels, other characters, non-text or pending turns",()=>{
  for(const options of [{groupMode:true},{characterId:"masa"},{channelMode:"voom"},{channelMode:"date"},
    {channelMode:"instagram"},{gameShopPay:true},{roleFriendChat:true},{requestSongRecommendation:true},
    {voiceReplyMode:true},{voiceRequested:true},{hasPendingLineTransfer:true},{lineTransferTurn:""}]){
    assert.equal(parse(reply,intent("轉給我3000",[],options)).transfer,null);
  }
  assert.equal(intent([{type:"text",text:"轉帳3000"},{type:"image_url"}]),null);
});
test("the actual LINE worker ignores stray markers, leaves normal replies alone and gates its prompt",async t=>{
  const requests=[];
  let output;
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async(_,opts)=>{
    requests.push(JSON.parse(opts.body));
    return Response.json({choices:[{message:{content:output},finish_reason:"stop"}]});
  });
  async function send(text,model,pending=false){
    output=model;
    const body={characterId:lead,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      lineTransferTurn:turn,hasPendingLineTransfer:pending,messages:[input(text)]};
    const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",
      headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
    const data=await res.json();
    assert.equal(res.status,200,data.error);assert(!data.reply.includes("LINE_TRANSFER"));
    return data;
  }
  for(const line of ["我轉了個身","我轉了兩圈","我轉了九十度","下次我請妳\n"+tag]){
    const data=await send("午餐花了 120 元",line);
    assert.equal(data.transfer,undefined);
    assert(!JSON.stringify(requests.at(-1)).includes("LINE_TRANSFER"));
  }
  const normal=await send("去哪裡了","我轉了個身",true);
  assert.match(normal.reply,/個身/);
  assert.equal(normal.transfer,undefined);
  assert.equal((await send("轉給我3000",reply,true)).transfer,undefined);
  const good=await send("幫我轉 3000 元",reply);
  assert.deepEqual(good.transfer,{amount:3000,turnId:turn,note:"車費"});
  assert.match(JSON.stringify(requests.at(-1)),/LINE_TRANSFER/);
  assert.equal(requests.length,7);
});
test("client rechecks pending, ownership and replay on arrival and never reconstructs history",()=>{
  assert(!html.includes("backfillMissingLineTransferCards"));
  assert(!html.includes("lineTransferClaimText"));
  const start=html.indexOf("  function lineTransferContext(");
  const end=html.indexOf("  function lineTransferCardHtml(",start);
  const {prepare,create}=vm.runInNewContext(html.slice(start,end)+"\n({prepare:lineTransferContext,create:createLineTransferMessage})",{
    crypto:{randomUUID:()=>turn},lineOwnedRows:list=>list.filter(m=>m.roleOwner==="a"),
    lineDisplayNameFor:id=>id,lineFormatTWD:String
  });
  const pending={type:"text",content:"轉帳給我"};
  const history=[{roleOwner:"b",type:"transfer",transfer:{id:"another",status:"pending"}}];
  assert.equal(prepare(pending,history,lead).lineTransferTurn,turn);
  assert.equal(prepare({type:"share"},history,lead).lineTransferTurn,"");
  const data={turnId:turn,amount:3000,note:"車費"};
  assert.equal(create({...data,turnId:"stale"},turn,history,1,0),null);
  assert.equal(create({amount:520},"",history,1,0),null);
  const card=create(data,turn,history,1,0);
  assert.equal(card.transfer.amount,3000);
  history.push({...card,roleOwner:"a"});
  assert.equal(prepare(pending,history,lead).hasPendingLineTransfer,true);
  assert.equal(create({...data,turnId:"later"},"later",history,2,1),null);
  for(const status of ["accepted","returned"]){
    card.transfer.status=status;
    assert.equal(prepare(pending,history,lead).hasPendingLineTransfer,false);
    assert.equal(create(data,turn,history,1,0),null);
    assert(create({...data,turnId:"later"},"later",history,2,1));
  }
});
