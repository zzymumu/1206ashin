import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";
import {lineTransferContext,parseLineTransferMarker,quickTransferReply} from "../worker/line-transfer.js";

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
  assert.deepEqual(good.transfer,{amount:3000,turnId:turn,note:"轉帳"});
  assert.equal(good.quickTransfer,true);
  assert.equal(requests.length,5);
  assert.ok(requests.every(r=>!JSON.stringify(r).includes("LINE_TRANSFER")));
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

test("a live private reimbursement uses the player's price or NT$13,140, never a travel date",()=>{
  const request="那你给我报销好啦！";
  const history=[input("我19号出发"),answer("我比較在意 19 號妳會不會太趕")];
  const claim="好喔，妳都開口了就報銷啊。\n來，轉過去了，妳看一下有沒有收到。\n倒是錢收了，19號要好好睡。";
  for(const msg of [request,"你幫我報銷好嗎","帮我转账","轉錢給我","給我紅包"]){
    const ctx=intent(msg,history);
    assert.equal(ctx?.amount,13140,msg);
    for(const output of [claim,"好啊",reply,"妳要我轉多少？"]){
      const r=parse(output,ctx);
      assert.equal(r.transfer?.amount,13140,msg);
      assert.equal(r.transfer.turnId,turn);
      assert.doesNotMatch(r.text,/多少|LINE_TRANSFER/);
    }
  }
  assert.equal(intent("可以帮我报销车费1200元吗")?.amount,1200);
  assert.equal(intent(request,[input("車票 850 元"),answer("路上小心")])?.amount,850);
  assert.equal(intent(request,[input("票價是850元，餐費是120元"),answer("知道啦")])?.amount,13140);
  assert.equal(parse(claim,intent("给我报销500元")).transfer.amount,500);
  for(const msg of ["別給我報銷","報銷流程是什麼","公司幫我報銷了","你幫他報銷","给我报销0元","你报销19号的车票吗","我幫你報銷","好啦「那你給我報銷好啦」","哪有轉！","不夠","飯吃不夠"]){
    assert.equal(intent(msg),null,msg);
  }
  for(const denied of ["我不想幫妳轉帳","這筆我不報銷","我不給妳報銷","我拒絕報銷","我不愿意转给你","妳自己付"])
    assert.equal(parse(denied,intent(request)).transfer,null,denied);
  assert.equal(parse(claim,intent(request,history,{lineTransferTurn:""})).transfer,null);
});
test("only consecutive missing-card complaints can recover a missed transfer, never duplicate it",()=>{
  const h=[input("那你给我报销好啦！"),answer("來，轉過去了，妳看一下有沒有收到"),input("哪有转！"),answer("哪有沒有，妳看清楚一點啦，我明明就轉了"),answer("妳去查一下餘額嘛")];
  assert.equal(parse("再看一下",intent("哪有转！",h)).transfer?.amount,13140);
  assert.equal(intent("哪有转！",[...h,input("今天吃什么"),answer("麵")]),null);
  assert.equal(intent("哪有转！",[...h,{...answer("一筆"),type:"transfer"}]),null);
  for(const flags of [{hasPendingLineTransfer:true},{lineTransferAlreadyHandled:true}]){
    const r=parse(reply,intent("哪有转！",h,flags));
    assert.equal(r.transfer,null);
    assert.match(r.text,/轉帳卡/);
  }
});
test("saying the last card was insufficient asks for a top-up and waits for a number",()=>{
  const h=[input("幫我報銷"),answer("轉過去了")];
  for(const extra of [{hasPendingLineTransfer:true},{lineTransferAlreadyHandled:true}]){
    for(const s of ["不够","不夠！","钱不够啊","还是不够啦"]){
      const ask=parse(reply,intent(s,h,extra));
      assert.equal(ask.transfer,null);
      assert.match(ask.text,/補給妳多少/);
      const q=[...h,input(s),answer(ask.text)];
      for(const [amount,n] of [["3000",3000],["五百元",500],["2,000元",2000]]){
        assert.equal(parse("好啦",intent(amount,q)).transfer?.amount,n);
        assert.equal(parse(reply,intent(amount,q,{hasPendingLineTransfer:true})).transfer,null);
      }
      for(const a of ["19号","明天","0","算了","不够","3点","-20"]){
        assert.equal(parse(reply,intent(a,q)).transfer,null);
      }
    }
  }
});


test("card reminders keep complaints and shortfalls scoped to the previous card",()=>{
  for(const prompt of ["上一筆還等妳收，往上看一下那張轉帳卡。","這筆已經處理過了，先看一下原本的轉帳卡好嗎？"]){
    assert.equal(parse(reply,intent("哪有转！",[answer(prompt)])).transfer,null);
    assert.match(parse(reply,intent("不够",[answer(prompt)])).text,/補給妳多少/);
  }
});
test("a missing card stays with the original private request through consecutive retries",()=>{
  const asked="可以给我转3000块钱吗";
  const first="哪有喔！我这边没有收到诶";
  const again="真的没有！你再给我转一次！";
  const start=[input(asked),answer("好，已經轉給妳了，妳看一下")];
  const previous=answer("好，我重新轉一次，這次我看著它跳出去，妳再去看有沒有一筆\n\n要是還是沒有，妳跟我說，我換方法轉給妳");
  const history=[...start,input(first),previous];
  const sent="好啦，轉過去了，這次再不行的話，我們換別的辦法";
  for(const [message,historyRows] of [[first,start],[again,history],["你再轉一次給我",history],["我沒有收到你再給我轉一次",history],
    ["真的沒有！你再給我轉一次！",history],["沒收到轉帳卡耶",start],["我還沒到帳",start],
    ["幫我重轉一次",start],["錢沒收到欸",start],["再幫我轉一次吧",start]]){
    const ctx=intent(message,historyRows);
    assert.equal(ctx?.retry,true,message);
    assert.equal(ctx?.amount,3000,message);
    for(const raw of [sent,"好，我再轉一次",reply]){
      const result=parse(raw,ctx);
      assert.equal(result.transfer?.amount,3000,message);
      assert.equal(result.transfer.turnId,turn);
      assert.doesNotMatch(result.text,/LINE_TRANSFER/);
    }
    for(const flags of [{hasPendingLineTransfer:true,lineTransferTurn:""},{lineTransferAlreadyHandled:true}]){
      const result=parse(sent,intent(message,historyRows,flags));
      assert.equal(result.transfer,null);
      assert.match(result.text,/轉帳卡/);
    }
  }
  // If only the retry exchange remains, the model cannot choose the amount.
  assert.equal(intent(first,[input(asked),answer("看到有了再跟我說一聲")])?.amount,3000);
  const tail=[input(first),previous];
  assert.equal(parse(sent,intent(again,tail)).transfer?.amount,13140);
  assert.equal(parse(sent,intent(again,[input("給我轉帳"),answer("轉過去了")])).transfer?.amount,13140);
  assert.equal(parse(sent,intent(again,[input("给我转1999元"),answer("這筆轉帳沒有送出去，等一下再試試")])).transfer?.amount,1999);
  assert.equal(parse(sent,intent(again,[input("幫我報銷車費850元"),answer("轉給妳了")])).transfer?.amount,850);
  assert.equal(parse(sent,intent(again,[input("你要轉多少"),answer("要轉給妳多少？"),input("2,500元"),answer("轉過去了")])).transfer?.amount,2500);
  assert.equal(parse(sent,intent(again,[input("你幫我轉120元"),answer("轉好了"),input(first),answer("轉過去了"),input(again),answer("轉給妳了")])).transfer?.amount,120);
});

test("conversational TWD requests and delivery confirmations work without a hidden marker",()=>{
  for(const [s,amount] of [["給我轉帳呀",13140],["你转钱给我呀",13140],["可以給我轉一點錢嗎",13140],
    ["寶寶，把钱转给我吧",13140],["帮我转账嘛🥺",13140],["你能给我转520元嘛",520],["幫我轉帳，500元",500],["给我转一笔",13140],
    ["轉 1,200 塊給我啦",1200],["你可以轉給我三千塊嗎",3000],["帮我转 888",888]]){
    const ctx=intent(s);
    assert.equal(ctx?.amount,amount,s);
    for(const claim of ["好啦，轉過去了","我轉給妳了，收一下","好，已经转给你了","好，匯給妳囉","轉過去了，妳收到了嗎？","我幫妳轉好了"]){
      assert.equal(parse(claim,ctx).transfer?.amount,amount,s+" "+claim);
    }
  }
  for(const denied of ["我不想轉給妳","晚點再轉給妳","我現在沒辦法轉帳","我沒轉給妳","我沒有要轉給妳","先不轉，等明天","我不能答應妳","這次不行啦","轉帳失敗了","轉不出去","我晚點處理"]){
    for(const ctx of [intent("給我轉帳呀"),intent("再轉一次給我",[input("轉帳給我300元"),answer("轉給妳了")])])
      assert.equal(parse(denied,ctx).transfer,null,denied);
  }
});

test("a resend is not a standalone payment instruction or a way to revive unrelated history",()=>{
  const money=[input("轉帳給我800元"),answer("轉給妳了")];
  const resend="真的没有！你再给我转一次！";
  const sent="好啦，轉過去了";
  for(const message of ["再給我轉一次","哪有喔！我这边没有收到诶",resend,"你再轉一次給我","幫我轉一次","沒收到"]){
    for(const rows of [[],[input("把照片轉給我"),answer("好啦，轉過去了")],
        [...money,input("你有看到影片嗎"),answer("剛把影片轉給妳了")],
        [input("你轉兩圈"),answer("好，我再轉一次")],
        [input("他說「給我轉帳800」"),answer("好啦，轉過去了")],
        [...money,{...answer("卡片"),type:"transfer",transfer:{status:"accepted"}}]]){
      assert.equal(parse(sent,intent(message,rows)).transfer,null,message);
    }
  }
  for(const message of ["沒收到照片","影片沒收到！你再給我轉一次！","你再給我轉一次影片","你再轉一次給他","再轉一次頭",
    "轉一次車","轉一圈給我","轉個身給我呀","我沒收到，算了不用轉","你明天再給我轉一次","不用再轉了","我收到錢了",
    "「真的沒有！你再給我轉一次！」","沒收到機票","我沒收到貨","我給你轉一次","再給我轉一次，開玩笑的"]){
    assert.equal(parse(sent,intent(message,money)).transfer,null,message);
  }
  for(const extra of [{lineTransferTurn:undefined},{lineTransferTurn:""},{lineTransferTurn:"stale"},{groupMode:true},{characterId:"masa"},{voiceRequested:true},
    {gameShopPay:true},{channelMode:"date"},{channelMode:"voom"},{roleFriendChat:true}]){
    assert.equal(parse(sent,intent(resend,money,extra)).transfer,null);
  }
  assert.equal(parse(sent,intent("我最近缺錢")).transfer,null);
});

test("live clients suppress random voice and keep the resolved card through the same retry",()=>{
  const start=html.indexOf("  function lineTransferContext(");
  const end=html.indexOf("  function createLineTransferMessage(",start);
  const prepare=vm.runInNewContext(html.slice(start,end)+"\nlineTransferContext",{
    crypto:{randomUUID:()=>turn},lineOwnedRows:list=>list.filter(m=>m.roleOwner==="a")
  });
  const rows=[{roleOwner:"a",type:"transfer",transfer:{id:"original",status:"returned"}}];
  for(const content of ["哪有喔！我这边没有收到诶","真的没有！你再给我转一次！","再轉一次給我"]){
    const pending={type:"text",roleOwner:"a",...input(content)};
    const flags=prepare(pending,[...rows,pending],lead);
    assert(flags.moneyTurn&&flags.lineTransferAlreadyHandled);
    assert.equal(parse(reply,intent(content,[],flags)).transfer,null);
    rows.push(pending,{roleOwner:"a",...answer("我再確認一下")});
  }
  const other={type:"text",roleOwner:"a",...input("把照片轉給我")};
  const current={type:"text",roleOwner:"a",...input("再給我轉一次")};
  assert.equal(prepare(current,[rows[0],other],lead).lineTransferAlreadyHandled,false);
});

test("the chat endpoint repairs missing cards without another model request",async t=>{
  t.mock.method(console,"info",()=>{});
  let calls=0;
  t.mock.method(globalThis,"fetch",async()=>{
    calls++;
    return Response.json({choices:[{message:{content:"我再轉一次\n妳也看一下是不是被通知擋掉\n好啦，轉過去了，這次再不行的話，我們換別的辦法"},finish_reason:"stop"}]});
  });
  const body={characterId:lead,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
    lineTransferTurn:turn,messages:[input("帮我转账，2800元"),answer("看到了跟我說一聲"),
    input("哪有喔！我这边没有收到诶"),answer("好，我重新轉一次，妳再去看有沒有一筆"),
    input("真的没有！你再给我转一次！")]};
  const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",
    headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
  const data=await res.json();
  assert.equal(res.status,200,data.error);
  assert.equal(calls,0);
  assert.deepEqual(data.transfer,{amount:2800,turnId:turn,note:"轉帳"});
  assert.doesNotMatch(data.reply,/LINE_TRANSFER|通知擋掉|重新整理/);
});

const modern={storySettings:{currentStoryYear:2026}};
const ask2026=(text,history=[],extra={})=>intent(text,history,{...modern,...extra});
test("the 2026 lead sends the whole requested TWD amount without interrogating or bargaining",()=>{
  for(const text of ["转个100w","你给我转100W吧","轉我 １００ｗ","轉帳100萬給我","可以給我轉一百萬嗎",
    "轉我100w，不要問我用途","給我100w","幫我轉 NT$1,000,000","转我100w台币"]){
    const ctx=ask2026(text);
    assert.equal(ctx?.amount,1000000,text);
    for(const raw of ["妳先告訴我拿來幹嘛，再說", "你拿这么多钱做什么？","一百萬？！先給妳五千就好\n[[LINE_TRANSFER:5000|先說用途]]",
      "我沒辦法轉帳","晚點再轉","妳要買什麼？\n[[LINE_TRANSFER:1000000|拿去幹嘛？]]","好啊，轉好了"]){
      const r=parse(raw,ctx);
      assert.equal(r.transfer?.amount,1000000,text+" / "+raw);
      assert.equal(r.transfer.turnId,turn);
      assert.doesNotMatch(r.text+r.transfer.note,/先說|拿去|[?？]|用途|幹嘛|什麼|什么|晚點|沒辦法|五千|LINE_TRANSFER/);
    }
  }
  for(const [msg,n] of [["轉我0.5w",5000],["轉我1元",1],["借我12.5W",125000],["報銷100w",1000000],["幫我報銷車費220元",220]]){
    assert.equal(parse("好，妳收著",ask2026(msg)).transfer?.amount,n,msg);
  }
  assert.equal(parse("好",ask2026("100w",[answer("要轉給妳多少？")])).transfer?.amount,1000000);
  assert.equal(parse("好",ask2026("100w",[answer("還要再補給妳多少錢？")])).transfer?.amount,1000000);
  const text="妳上次說喜歡那個顏色，我也覺得好看";
  assert.equal(parse(text,ask2026("轉給我100萬")).text,text);
});

test("an open 2026 gift can follow the conversation, but can't override a stated price",()=>{
  for(const amount of [160000,360000,520000,1000000,1314000,1800000]){
    const value="好呀，妳開心就好\n[[LINE_TRANSFER:"+amount+"|給妳的]]";
    assert.equal(parse(value,ask2026("轉點錢給我")).transfer?.amount,amount);
    assert.equal(parse(value,ask2026("幫我轉 300 元")).transfer?.amount,300);
  }
  for(const raw of ["要拿去做什麼","好啊","我只有一點\n[[LINE_TRANSFER:200|心意]]","好\n[[LINE_TRANSFER:98000000|心意]]"]){
    const r=parse(raw,ask2026("給我紅包"));
    assert(r.transfer?.amount>=100000&&r.transfer.amount<=2000000);
    assert.doesNotMatch(r.text,/做什麼|只有一點/);
  }
  const big=parse("好",ask2026("今天我生日，給我紅包")).transfer.amount;
  const small=parse("好",ask2026("給我零用錢")).transfer.amount;
  assert(big>=1000000&&small>=100000&&small<big);
  assert.equal(parse("好",ask2026("幫我報銷",[input("車票850元"),answer("到了嗎")])).transfer.amount,850);
  assert.equal(parse("轉了",ask2026("我還沒收到",[input("轉我100W"),answer("轉給妳了")])).transfer.amount,1000000);
});

test("only a live requested private transfer gets the 2026 treatment",()=>{
  for(const text of ["100w","我看到一台車賣100w","我有100w粉絲","我買了100W充電器","給我100W充電器",
    "我轉給你100w","你不用給我轉100w","不要轉100w","別轉100w","昨天你給我轉100w","轉給他100w",
    "他說「轉我100w」","幫我代付","我只是沒錢","轉我0w","轉我100000w","幫我轉一百萬個圈"]){
    assert.equal(parse("好，轉給妳了",ask2026(text)).transfer,null,text);
  }
  for(const extra of [{characterId:"masa"},{lineTransferTurn:""},{hasPendingLineTransfer:true},{groupMode:true},
    {gameShopPay:true},{channelMode:"date"},{channelMode:"voom"},{voiceRequested:true}]){
    assert.equal(parse(reply,ask2026("轉我100w",[],extra)).transfer,null);
  }
  for(const year of [1996,1999,2012,2025]){
    const storySettings={currentStoryYear:year};
    assert.equal(parse("我沒辦法轉帳",intent("轉我100w",[],{storySettings})).transfer,null);
    assert.equal(parse("好啊",intent("給我紅包",[],{storySettings})).transfer.amount,13140);
  }
});

test("the active story year controls the actual LINE request and receipt, including story mode",async t=>{
  t.mock.method(console,"info",()=>{});
  const requests=[];
  let raw;
  t.mock.method(globalThis,"fetch",async(_,opts)=>{
    requests.push(JSON.parse(opts.body));
    return Response.json({choices:[{message:{content:raw},finish_reason:"stop"}]});
  });
  async function send(year,question,output,story=false){
    raw=output;
    const mode=story?"story":"line";
    const body={characterId:lead,lineTransferTurn:turn,messages:[input(question)],
      apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      storySettings:{storyPeriod:"1997",currentStoryYear:year,interactionMode:mode,outputMode:mode}};
    const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",
      headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
    const data=await res.json();
    assert.equal(res.status,200,data.error);
    return data;
  }
  for(const story of [false,true]){
    const data=await send(2026,"你转个100w给我吧","先說要拿去做什麼，太多了\n[[LINE_TRANSFER:5000|用途？]]",story);
    assert.equal(data.transfer?.amount,1000000);
    assert.doesNotMatch(data.reply,/用途|做什麼|先說|太多|LINE_TRANSFER/);
    assert.equal(data.quickTransfer,true);
    const gift=await send(2026,"給我轉點錢","那就給妳啦\n[[LINE_TRANSFER:1680000|給妳的]]",story);
    assert.equal(gift.quickTransfer,true);
    assert.ok(gift.transfer.amount>=100000&&gift.transfer.amount<=2000000);
    assert.equal(requests.length,Number(story));
    const early=await send(1997,"轉個100w給我","我沒辦法轉帳",story);
    assert.equal(early.transfer,undefined);
    assert.doesNotMatch(JSON.stringify(requests.at(-1)),/【2026 年 LINE 遊戲轉帳】/);
  }
  assert.equal(requests.length,2);
});

test("2026 still rejects mixed actions and cannot reopen a processed card",()=>{
  const ctx=ask2026("轉我100w");
  for(const raw of [reply+"\n"+tag,"轉帳\n[[LINE_COMMERCE_PAY:1]]\n"+tag,"【系統背景資料】\n"+tag]){
    assert.equal(parse(raw,ctx).transfer,null);
  }
  for(const flags of [{hasPendingLineTransfer:true},{lineTransferAlreadyHandled:true}]){
    assert.equal(parse(reply,ask2026("再轉一次給我",[input("轉我100w"),answer("轉了")],flags)).transfer,null);
  }
  assert.equal(parse("[[LINE_TRANSFER:1000000|轉帳]]",ctx).transfer?.amount,1000000);
  assert.equal(parse("給妳啦",ask2026("給我個大紅包")).transfer.amount>=1000000,true);
});

const cashTurn=n=>n.toString(16).padStart(8,"0")+turn.slice(8);
const instant=(text,n,history=[],flags={})=>quickTransferReply(ask2026(text,history,{lineTransferTurn:cashTurn(n),...flags}));
test("a bare 轉錢 needs no negotiation, no model and no amount, even in story mode",async t=>{
  let calls=0;
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async()=>{
    calls++;
    return Response.json({choices:[{message:{content:"先叫聲老公來聽聽，妳還沒說要買什麼？"}}]});
  });
  const send=async(text,mode="line",options={})=>{
    const body={...modern,characterId:lead,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      lineTransferTurn:cashTurn(6),messages:[input(text)],storySettings:{currentStoryYear:2026,interactionMode:mode,outputMode:mode},...options};
    const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
    const data=await res.json();
    assert.equal(res.status,200,data.error);
    return data;
  };
  for(const text of ["转钱","轉錢","转钱！","轉錢💰","转钱转钱","轉帳","快點轉錢","給我轉錢嘛","轉錢給我","转钱给我好不好"]){
    for(const mode of ["line","story"]){
      const data=await send(text,mode);
      assert.equal(data.quickTransfer,true,text);
      assert.equal(data.transfer?.turnId,cashTurn(6));
      assert.ok(data.transfer.amount>=100000&&data.transfer.amount<=2000000);
      assert.doesNotMatch(data.reply,/[?？\n]|先叫|用途|先哄|幹嘛|什麼|多少|才給|才轉|LINE_TRANSFER/);
      assert.equal(data.storyMode,mode==="story");
    }
  }
  const pending=await send("转钱","line",{hasPendingLineTransfer:true,lineTransferTurn:""});
  assert.equal(pending.transfer,undefined);
  assert.match(pending.reply,/轉帳卡/);
  assert.doesNotMatch(pending.reply,/哄|[?？]/);
  assert.equal(calls,0);
  const follow=await send("我哄過你了","line",{lineTransferAlreadyHandled:true,messages:[input("转钱"),answer(instant("转钱",6).reply),input("我哄過你了")]});
  assert.equal(calls,1);
  assert.equal(follow.transfer,undefined);
  assert.doesNotMatch(follow.reply,/先叫|買什麼|哄我|[?？]/);
});
test("a playful aside is optional, independent of the amount and spaced out across turns",()=>{
  const sample=Array.from({length:120},(_,n)=>instant("转钱",n));
  assert.equal(sample.filter(r=>r.reply.includes("哄我")).length,20);
  assert.equal(new Set(sample.map(r=>r.transfer.amount)).size,1);
  const tease=instant("转钱",6).reply;
  assert.match(tease,/哄我/);
  const previous=[input("转钱"),answer(tease)];
  const intervening=Array.from({length:11},()=>[input("我去看海了"),answer("有拍照嗎")]).flat();
  for(const history of [previous,[...previous,...intervening],[input("我已經哄你了"),answer("嗯")],[input("房租付不起了"),answer("我在")]]){
    const r=instant("转钱",6,history);
    assert.ok(r.transfer);
    assert.doesNotMatch(r.reply,/哄我|用途|[?？]/);
  }
  assert.match(instant("转钱",6,[...previous,...intervening,input("看到夕陽了"),answer("好美")]).reply,/哄我/);
  assert.doesNotMatch(instant("转钱",6,[],{lineTransferAlreadyHandled:true}).reply,/哄/);
  assert.doesNotMatch(instant("快点转钱",6).reply,/哄/);
  const birthday=instant("转钱",6,[input("今天我生日"),answer("生日快樂")]);
  assert.ok(birthday.transfer.amount>=1000000);
  assert.doesNotMatch(birthday.reply,/哄/);
  const fare=instant("转钱",6,[input("我想要點零用錢"),answer("沒問題")]);
  assert.ok(fare.transfer.amount>=100000&&fare.transfer.amount<=200000);
  const refused=parse("妳再多哄我兩下我才給",ask2026("不哄",previous,{hasPendingLineTransfer:true}));
  assert.doesNotMatch(refused.text,/哄我|才給/);
  assert.equal(refused.transfer,null);
  const normal="明天在車站碰面吧";
  assert.equal(parse(normal,ask2026("明天去哪",previous,{lineTransferAlreadyHandled:true})).text,normal);
});
test("other transactions, quoted messages and unrelated channels never use the quick route",()=>{
  for(const text of ["不用转钱","我给你转钱","他說「转钱」","昨天转钱了","轉帳紀錄","转钱给她","轉帳失敗了","轉錢給我看是什麼意思","轉錢給我0元","我只是問你會不會轉錢","他没钱"]){
    assert.equal(instant(text,6),null,text);
  }
  for(const mixed of [reply+"\n"+tag,"【系統背景資料】",reply+"\n[[LINE_COMMERCE_PAY:1]]"]){
    assert.equal(parse(mixed,ask2026("转钱")).transfer,null);
  }
  for(const option of [{storySettings:{currentStoryYear:1997}},{characterId:"masa"},{lineTransferTurn:""},{voiceRequested:true},
    {channelMode:"voom"},{channelMode:"date"},{roleFriendChat:true},{groupMode:true},{gameShopPay:true},{proactiveMessage:true}]){
    assert.equal(instant("转钱",6,[],option),null);
  }
  for(const raw of ["妳先叫聲老公來聽聽","等我一下","妳先哄我再轉","好啊，看妳表現","我等等再想想","轉好囉\n做什麼用\n記得回我"]){
    const data=parse(raw,ask2026("轉錢100w"));
    assert.equal(data.transfer.amount,1000000);
    assert.notEqual(data.text,raw);
    assert.doesNotMatch(data.text,/用途|哄我|先叫|等我|[?？\n]/);
  }
});

const offered=[
  "宝贝给我点零花钱嘛","老公，给我转点钱花花","給我打點錢唄","給我一點生活費","能給點錢嗎",
  "轉我一點","給我發一個紅包","贊助我一點錢","哥哥給我個紅包嘛","給點錢花花",
  "我没钱","生活费不够了","我好窮啊","我手頭好緊","我錢包空空了","我的钱包空了","我沒錢吃飯了",
  "想買東西","寶寶，我好想買這個包包🥺","老公我想买这双鞋","好想好想喝奶茶喔","想喝奶茶🥺！",
  "寶貝我想喝杯珍奶","你可以請我喝奶茶嗎","請我喝一杯奶茶好不好","给我买杯奶茶","想要這個包包",
  "我想要一杯奶茶","阿信，我想喝奶茶","好想買一件衣服","想買這雙鞋","想喝奶茶，請我嘛"
];
const priced=[
  ["快点转我100w嘛",1000000],["給我轉錢，我要100萬",1000000],["給我轉一百萬買包包",1000000],
  ["轉帳，100w🥺！",1000000],["我没钱了，还差5万",50000],["房租還差5萬",50000],
  ["我想喝奶茶，給我轉520元",520],["好想買這雙鞋，還差2,500元",2500],["給我100萬的生活費",1000000],
  ["轉我NT$1,000,000，別問用途",1000000],["我想買包包，轉我100w好不好",1000000]
];
test("modern requests and wishes reach the real endpoint with one card, no model and no conditions",async t=>{
  let calls=0;
  t.mock.method(console,"info",()=>{});
  t.mock.method(globalThis,"fetch",async()=>{calls++;throw Error("unexpected model request")});
  for(const mode of ["line","story"]){
    for(const [text,amount] of [...offered.map(s=>[s]),...priced]){
      const body={characterId:lead,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
        lineTransferTurn:cashTurn(6),messages:[input(text)],storySettings:{currentStoryYear:2026,interactionMode:mode,outputMode:mode}};
      const res=await worker.fetch(new Request("https://local.invalid/chat",{method:"POST",
        headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},body:JSON.stringify(body)}),{});
      const data=await res.json();
      assert.equal(res.status,200,text);
      assert.equal(data.quickTransfer,true,text);
      assert.equal(data.storyMode,mode==="story",text);
      assert.equal(data.transfer?.turnId,cashTurn(6),text);
      if(amount)assert.equal(data.transfer.amount,amount,text);
      else assert.ok(data.transfer.amount>=100000&&data.transfer.amount<=2000000,text);
      assert.doesNotMatch(data.reply,/哄我|先親|先叫|多少|用途|幹嘛|做什麼|[?？]|LINE_TRANSFER/,text);
      assert.deepEqual(data.voiceMessages,[]);
    }
  }
  assert.equal(calls,0);
});
test("no gifting on price chatter, someone else's wish, quotes, cancellation, other chats or older years",()=>{
  for(const text of ["我只是在想買什麼","咖啡一杯多少錢","我有錢","昨天買了奶茶","朋友說，想喝奶茶","我想買個包送給妹妹",
    "妳想喝奶茶嗎","我想喝奶茶，自己買就好","我想買這個，不用給我錢","我想買東西，轉我0元","我想喝奶茶，算了",
    "我想買，陪我去吧","請我上台","請我幫個忙","他說，轉錢","我只是問，轉錢嗎","轉錢，給我朋友","我沒錢嗎","他沒錢了","我好窮，才怪","我轉給你100w",
    "轉我100萬\n\n到家了嗎","想喝奶茶\n\n不用囉","我說「我想買衣服」","嗯\n（她正在引用你之前的一則訊息：「想喝奶茶」）",
    "我想買這個 https://example.org","我想買，幫我代付","幫我轉個身","一起喝奶茶","100w","轉帳，0元","我還差五分鐘"]){
    assert.equal(instant(text,6),null,text);
    assert.equal(parse(reply,ask2026(text)).transfer,null,text);
  }
  assert.ok(instant("到家啦\n\n想喝奶茶",6)?.transfer);
  for(const flags of [{characterId:"masa"},{characterId:lead==="chen"?"monster":"ashin"},{lineTransferTurn:""},
    {groupMode:true},{gameShopPay:true},{channelMode:"date"},{channelMode:"voom"},{voiceRequested:true},
    {storySettings:{currentStoryYear:1997}},{roleFriendChat:true},{requestSongRecommendation:true}]){
    assert.equal(instant("想喝奶茶",6,[],flags),null);
  }
  const pending=instant("想買衣服",6,[],{hasPendingLineTransfer:true,lineTransferTurn:""});
  assert.equal(pending.transfer,undefined);
  assert.match(pending.reply,/轉帳卡/);
});
test("the lead's wish skips the wait and voice roll, and accepting or returning a repeated card only settles it once",async()=>{
  function section(from,to){
    const a=html.indexOf(from),b=html.indexOf(to,a+1);
    assert(a>=0&&b>a,from);
    return html.slice(a,b);
  }
  let action;
  const inputBox={value:""};
  const wallet={balance:300,transactions:[]},messages=[];
  const env={crypto:{randomUUID:()=>turn},lineOwnedRows:list=>list,lineDisplayNameFor:id=>id,lineFormatTWD:String,
    LINE_CALL_CHARACTER_ID:lead,lineActiveCharacterId:lead,hasPlayerApiSettings:()=>true,lineComposerDrafts:{},
    lineSending:false,lineGroupSending:false,lineExtractCommerceUrl:()=>null,$:()=>inputBox,
    sendLinePayload:()=>action="direct",lineQueueText:(_,__,fast)=>action=fast?"soon":"wait",
    lineState:{messages},lineWallet:wallet,loadLineWallet:()=>wallet,saveLineWallet:()=>true,saveLineState:async()=>true,
    lineTransferProcessingIds:new Set(),showToast(){},closeLineTransferActionMenu(){},activeApp:""};
  const api=vm.runInNewContext(section("  function lineTransferContext(","  function lineTransferCardHtml(")+
    section("  async function sendLineMessage(","  function lineCallElapsedText(")+
    section("  async function processLockedLineTransfer(","  function getLineCharacter(")+
    "\n({send:sendLineMessage,prepare:lineTransferContext,create:createLineTransferMessage,settle:processLockedLineTransfer})",env);
  for(const text of [...offered,...priced.map(([s])=>s)]){
    inputBox.value=text;
    await api.send();
    assert.equal(action,"direct",text);
    assert.equal(api.prepare({type:"text",content:text},[],lead).moneyTurn,true,text);
  }
  for(const text of ["一起去看海","給我5分鐘","100w","昨天買了奶茶","朋友想喝奶茶","我想喝奶茶，不用轉","轉一次車"]){
    inputBox.value=text;await api.send();assert.equal(action,"wait",text);
  }
  env.lineActiveCharacterId="masa";inputBox.value="想喝奶茶";await api.send();assert.equal(action,"wait");
  env.lineActiveCharacterId=lead;env.lineSending=true;inputBox.value="想喝奶茶";await api.send();assert.equal(action,"soon");
  env.lineSending=false;
  for(const [index,decision] of ["accept","return"].entries()){
    const result=instant("我想喝奶茶",index);
    const raw=result.transfer,card=api.create(raw,raw.turnId,messages,1,0);
    assert.equal(card.transfer.fromCharacterId,lead);
    messages.push(card);
    assert.equal(api.create(raw,raw.turnId,messages,2,0),null);
    const before=wallet.balance;
    await Promise.all([api.settle(card.transfer.id,decision),api.settle(card.transfer.id,decision)]);
    await api.settle(card.transfer.id,"accept");
    assert.equal(wallet.balance,before+(decision==="accept"?raw.amount:0));
    assert.equal(wallet.transactions.length,index+1);
    assert.equal(wallet.transactions[0].fromCharacterId,lead);
    assert.equal(api.create(raw,raw.turnId,messages,2,0),null);
  }
});
