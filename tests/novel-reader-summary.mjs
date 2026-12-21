// Run the phone's real submission builder and Worker against offline completions.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {novelTurn} from "../worker/novel-simulator.js";

const phone={crypto};
phone.window=phone;
for(const name of ["novel-books","novel-roles","novel-memory","novel-simulator"]){
  const code=readFileSync(new URL("../assets/"+name+".js",import.meta.url),"utf8");
  vm.runInNewContext(code.replace("window.NovelSimulator={open,close,icon}","window.NovelSimulator={fresh,submission}"),phone);
}
const {fresh,submission}=phone.NovelSimulator;
const {overviews,visibleChapter}=phone.NovelBooks.memory;
const clone=value=>JSON.parse(JSON.stringify(value));
const list=(history,book="")=>clone(overviews(history,book));
const first="妳和阿原在花蓮車站找到阿嬤的寄物單，循著她留下的數字來到三號寄物櫃。櫃門卡住了，兩人只好先到服務台等站長回來。";
const second="阿嬤留在花蓮車站的寄物單帶妳們找到三號櫃，站長終於設法打開櫃門。阿原從裡頭取出一只木盒，妳認出盒底的藍色印章。";
const hidden="只有站長知道的牛皮紙袋";
const addition="值班的站務員拿出一本登記簿，翻到今天早上那一頁。阿嬤在領件人那一欄簽了名，旁邊還蓋著紅色的章。";
const updated="妳和阿原在花蓮車站認出寄物單上阿嬤的筆跡，又從站務員拿出的登記簿發現她早上已簽名領件。兩人沒能打開三號寄物櫃，便在服務台等站長。";
// The album has two different photos per page. Reusing the same prose with
// only the page number changed would trigger a rewrite in this one-call test.
const subjects=[
  "手裡提著兩桶花的阿姨","穿著深藍制服的年輕站員","拎著黑色皮箱的乘客","賣熱便當的老闆娘",
  "騎著紅色單車的郵差","揹著吉他的長髮女孩","帶著小白狗的老先生","頭戴斗笠的果農",
  "剛從車廂下來的列車長","別著胸花的新郎","拿了兩杯涼茶的司機"
];
const places=[
  "舊站房的拱門底下","一排堆得比人還高的木箱旁","開往臺北的列車前","剛刷好白漆的欄杆邊",
  "報攤那頂綠色大傘下","掛著花蓮站牌的柱子後方","玻璃窗映出的候車室裡","天橋最靠近海的那一頭",
  "售票口前的長椅旁","停了輛貨車的巷子裡","通往廣場的石階上","站前那棵老榕樹下","地下道的入口處"
];
const details=[
  "看向鏡頭外，像是認出了誰","正朝著鐵軌那頭用力揮手","側著臉，躲開直射過來的陽光",
  "微微彎著腰，跟身旁的小朋友說話","低下頭去看地上的一隻貓","把臉轉向鏡頭，笑得瞇起眼睛",
  "被一陣風吹亂了頭髮，嘴巴張得老大","伸長了脖子，想看清楚遠處的告示","正要往前走，腳跟才剛抬起來",
  "讓一對拄著拐杖的老夫婦先過去","回頭張望，身影被雨水暈開了一半","望著天空，身上落了幾朵白色的小花",
  "臉上的表情被一道閃光給抹掉了","瞪大眼睛盯著照片邊緣伸出來的手","似乎在跟拍照的人商量什麼事情",
  "迎著風，衣襬被吹得鼓了起來","正笑著跟一個擦肩而過的熟人打招呼"
];
const photo=i=>places[i%places.length]+"，"+subjects[i%subjects.length]+details[i%details.length]+"。";
const discoveries=[
  "相簿封底貼著阿嬤在花蓮的舊地址。阿原翻過封面，發現內頁還有一個用信封黏成的小口袋。",
  "小口袋裡裝著一張剪成兩半的車票。妳把兩片拼在一起，票面上花蓮車站的字樣才完整地露出來。",
  "票背有幾道很淡的鉛筆印。阿原拿手機的手電筒從側邊照過去，紙上浮出一行小字，叫妳們翻到下一頁。",
  "下一張照片的邊角翹了起來，裡頭夾著一張寄物單。寄件人那欄簽的是阿嬤的名字，墨水已經暈開了。",
  "寄物單折了好幾摺。阿原小心攤開那張薄紙，在最後一道摺痕底下找到阿嬤習慣畫在數字外面的圓圈。",
  "圓圈裡那個歪歪的三，跟相簿裡畫的地圖剛好對上。妳沿著紅線看到盡頭，終點就在車站的東出口。",
  "東出口旁開了一家新麵包店，店員聽說妳們在找舊櫃子，指著烤箱旁邊那道窄門，讓妳們從那裡穿過去。",
  "門後留著一排寄物櫃。阿原蹲下來擦去銅牌上的灰塵，第三格的鎖孔裡已經插著一把斷掉的鑰匙。",
  "妳試著拉了兩下三號櫃的把手，櫃門卡得很緊。阿原扶住搖晃的鐵架，請經過的清潔員幫忙叫人。",
  "清潔員領妳們到了服務台，說站長才有工具能把斷掉的那截取出來。妳收好寄物單，坐在長椅上等他回來。",
  "牆上的時鐘過了十二點。阿原問起換班的時間，櫃檯裡的小姐遞來一支筆，請妳先在報修單上留個電話。",
  "報修單有一欄要填物品特徵。妳從照片角落認出阿嬤裝茶葉的木盒，盒蓋缺了一小片，阿原把缺口畫了下來。",
  "那張草圖讓值班員想起一件事。他拿起話筒，請月台上的同事查查今早有沒有人送來半截銅鑰匙。",
  "對講機裡傳來一陣雜音，接著有人報出一串號碼。妳翻過手裡的存根，末尾四碼居然一個也沒差。",
  "一個穿背心的男人跑來，把小小的透明袋擱在桌上。裡面的銅片繫著一條綠繩，繩尾還打著阿嬤教過妳的結。",
  "阿原指給妳看，袋子上寫著撿到鑰匙的地點。那是車站後方的修車行，老闆正好是阿嬤以前的鄰居。",
  "電話撥通後，修車行老闆認出了妳的聲音。他說阿嬤早上借了鉗子去開櫃子，後來又把鉗子送回來了。",
  "妳還在聽老闆解釋，站長已經提著工具箱走進大廳。阿原把寄物單交給他，讓他核對右下方的編號。",
  "站長用細鉤挑出了卡在鎖芯裡的碎片。碎片和透明袋裡的銅片拼成一把完整的鑰匙，齒尖還沾著鐵鏽。",
  "備用鑰匙轉了半圈，三號寄物櫃終於開了。阿原捧出那只木盒，妳一眼就認出盒底蓋著的藍色印章。",
  "印章上刻著照相館的店名。妳把盒蓋往缺口的方向輕輕一推，一疊還沒沖洗的底片從夾層裡滑了出來。",
  "底片袋封口貼了一小張收據，阿原念出上頭的地址。站長摘下眼鏡，說那家店去年已經搬到後站去了。",
  "妳們向站長道了謝，沿著地下道往後站走。出口旁有間小店掛著沖印招牌，玻璃門上貼著今天的營業時間。",
  "推門進去的時候鈴鐺響了兩聲。老闆從暗房探出頭來，接過阿原遞出的底片袋，轉身把門口的燈打開。",
  "老闆拿出一張泛黃的價目表，問妳們要洗多大。妳把手裡的相簿攤給他看，空白頁上還留著四枚紙角。",
  "他量好紙角之間的距離，讓妳們半小時後再來。阿原拉開店外的兩張摺椅，從背包裡找出一包餅乾。",
  "餅乾才吃到一半，店裡傳來一聲招呼。老闆把第一張試印的樣片貼在窗邊，照片上有個熟悉的背影。",
  "背影旁邊立著一塊木牌，妳湊近看才讀出上面的日期。那天正是阿嬤從老家搬來花蓮的第一個星期天。",
  "阿原從櫃檯接過其餘的照片，照著背後的編號排成一列。最後那張裡，阿嬤手裡握著一台裝了快門線的相機。",
  "原來這些人都在跟阿嬤打招呼。妳把她的自拍照嵌進相簿最後一頁，阿原按下通話鍵，讓妳親口告訴她木盒找到了。"
];
const chapterText=n=>[
  "相簿第"+n+"頁的左邊是張黑白照。"+photo(n*2),
  "右邊是彩照。"+photo(n*2+1),
  discoveries[n-1]
].join("\n");
const chapters=through=>Array.from({length:10},(_,i)=>chapterText(through-9+i));
const answer=n=>({scene:chapterText(n),choices:["打電話給阿嬤","請人幫忙","留在原地"],
  summary:n%10?hidden+first:n===10?first:second,summaryThrough:999,chapterSummary:hidden,recap:hidden});
const historyOf=count=>Array.from({length:count},(_,i)=>({scene:chapterText(i+1),action:"往下翻一頁",stats:[],
  ...((i+1)%10?{}:{summaryThrough:i+1,summary:i===9?first:second})}));
function packet(history,words=150){
  const run=fresh("","在花蓮尋找阿嬤留下的物品","車站裡的相簿");
  Object.assign(run,{history,mode:"off",draft:history.length?"往下翻一頁":"",writing:{words}});
  const input=clone(submission(run,"turn",()=>({})));
  assert.equal(input.memoryInterval,10);
  return input;
}
async function invoke(input,replies,status=200){
  const calls=[];
  const result=await novelTurn(input,async messages=>{
    const row=replies[calls.length];
    calls.push(messages);
    return Response.json({choices:[{message:{content:typeof row==="string"?row:JSON.stringify(row)}}]});
  },s=>s,(body,status)=>({body,status}));
  assert.equal(result.status,status,JSON.stringify(result.body));
  assert.equal(calls.length,replies.length,"unexpected number of model calls");
  return {calls,...result.body};
}
const state=messages=>JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1));
const absent=chapter=>{
  assert.ok(!chapter.summary);
  assert.ok(!chapter.summaryThrough);
};

test("21 consecutive turns use one call each, collect only chapters 10 and 20 and send only the latest overview",async()=>{
  const history=[];
  for(let n=1;n<=21;n++){
    const {calls,chapter}=await invoke(packet(history),[answer(n)]);
    const sent=state(calls[0]);
    assert.equal(sent.number,n);
    assert.equal(sent.checkpoint,n%10===0);
    if(n<=10)assert.ok(!sent.overview);
    else assert.deepEqual(sent.overview,n<=20?{through:10,text:first}:{through:20,text:second});
    assert.ok(!JSON.stringify(sent).includes(hidden));
    if(n===21)assert.ok(!JSON.stringify(sent).includes(first));
    if(n%10===0){
      assert.equal(chapter.summary,n===10?first:second);
      assert.equal(chapter.summaryThrough,n);
    }else{
      absent(chapter);
      assert.ok(!chapter.chapterSummary&&!chapter.recap);
    }
    history.push({...chapter,action:n===1?"":"往下翻一頁"});
  }
  assert.deepEqual(list(history),[{through:10,text:first},{through:20,text:second}]);
});

test("rewrites, forks and later checkpoints use the accepted history as their clock",async()=>{
  const history=historyOf(21),snapshot=clone(history);
  for(const n of [1,10,11,19,20]){
    const branch=history.slice(0,n-1);
    const {calls}=await invoke({...packet(branch),rewrite:1},[answer(n)]);
    const sent=state(calls[0]);
    assert.equal(sent.checkpoint,n%10===0);
    assert.equal(sent.overview?.through,n>10?10:undefined);
    assert.ok(!JSON.stringify(sent).includes(second));
    assert.deepEqual(list(branch),n>10?[{through:10,text:first}]:[]);
  }
  const third="阿原與妳已經找到木盒，兩人帶著底片到照相館，拿到新洗的照片後準備聯絡阿嬤。";
  const {calls,chapter}=await invoke(packet(historyOf(29)),[{...answer(30),summary:third}]);
  assert.equal(chapter.summary,third);
  assert.equal(state(calls[0]).checkpoint,true);
  assert.equal(chapter.summaryThrough,30);
  assert.deepEqual(history,snapshot);
});

test("the phone ignores misplaced markers and private fields, retaining legacy years summaries only at tens",()=>{
  const history=historyOf(25);
  const privateData={readerSummary:hidden+first,chapterSummary:hidden,recap:hidden,secret:hidden,choices:[hidden],
    changes:[{key:"車站",fact:hidden,knownBy:"站長"}],progress:{privateRecord:hidden}};
  Object.assign(history[2],privateData,{summaryThrough:3,summary:hidden+first});
  Object.assign(history[9],privateData);
  delete history[9].summaryThrough;
  assert.deepEqual(list(history),[{through:20,text:second}]);
  assert.deepEqual(list(history,"years"),[{through:10,text:first},{through:20,text:second}]);
  history[19].summaryThrough=10;
  assert.deepEqual(list(history),[]);
  assert.deepEqual(list(history.slice(0,9),"years"),[]);
});

test("an absent or malformed overview never discards the playable tenth chapter",async()=>{
  for(const summary of [undefined,{}, "打不開寄物櫃"]){
    const {chapter}=await invoke(packet(historyOf(9)),[{...answer(10),summary}]);
    absent(chapter);
    assert.equal(chapter.scene,chapterText(10));
    assert.deepEqual(list([...historyOf(9),chapter]),[]);
  }
});

test("only a fully applied expansion replaces the checkpoint summary with the patch's version",async()=>{
  const good={view:"scene",before:2,text:addition};
  const input=packet(historyOf(9),500);
  const {chapter,calls}=await invoke(input,[answer(10),{insertions:[good],summary:updated}]);
  assert.equal(state(calls[1]).checkpoint,true);
  assert.ok(chapter.scene.includes(addition));
  assert.equal(chapter.summary,updated);
  assert.equal(chapter.summaryThrough,10);
  assert.deepEqual(chapter.choices,answer(10).choices);
  const unchanged=await invoke(input,[answer(10),{insertions:[],summary:updated}]);
  assert.equal(unchanged.chapter.summary,first);
  assert.equal(unchanged.chapter.scene,chapterText(10));
  const ordinary=await invoke(packet(historyOf(10),500),[answer(11),{insertions:[good],summary:updated}]);
  assert.ok(ordinary.chapter.scene.includes(addition));
  absent(ordinary.chapter);
});

test("missing or partially rejected patch summaries never describe an edited checkpoint",async()=>{
  const good={view:"scene",before:2,text:addition};
  for(const patch of [{insertions:[good]},{insertions:[good,{...good,before:99,text:"站長回來了。"}],summary:updated}]){
    const {chapter}=await invoke(packet(historyOf(9),500),[answer(10),patch]);
    assert.ok(chapter.scene.includes(addition));
    absent(chapter);
  }
});

test("manual backfill receives ten visible chapters and the previous overview without private fields",async()=>{
  for(const through of [10,20]){
    const previous=through===10?"":first,summary=through===10?first:second;
    const pages=chapters(through);
    pages[0]=visibleChapter({scene:hidden,views:[{label:"甲",text:pages[0],privateRecord:hidden},{label:"乙",text:addition}]});
    assert.ok(pages[0].includes(addition)&&!pages[0].includes(hidden));
    const raw={task:"summarize",through,chapters:pages,previous,script:hidden,notes:hidden,chapterSummary:hidden,
      recent:[{scene:hidden}],worldbook:hidden,action:hidden,secret:hidden,choices:[hidden],recap:hidden};
    const {calls,cacheUsage,...body}=await invoke(raw,[{summary,secret:hidden,scene:hidden}]);
    const sent=JSON.stringify(calls);
    for(const page of chapters(through))for(const line of page.split("\n"))assert.ok(sent.includes(line));
    if(previous)assert.ok(sent.includes(previous));
    assert.ok(!sent.includes(hidden));
    assert.deepEqual(body,{summary});
  }
});

test("manual backfill refuses partial or invalid batches before calling the model, and malformed replies afterwards",async()=>{
  const pages=chapters(10);
  const raw={task:"summarize",through:10,chapters:pages,previous:""};
  for(const through of [undefined,0,-10,9,11,10.5,"10"])await invoke({...raw,through},[],400);
  for(const invalid of [undefined,[],pages.slice(1),[...pages,pages[0]],pages.with(5," \n "),pages.with(1,{scene:pages[1]})]){
    await invoke({...raw,chapters:invalid},[],400);
  }
  for(const row of ["{",{chapterSummary:first},{summary:"阿原找到寄物單。"},{summary:first.repeat(60)}]){
    const response=await invoke(raw,[row],502);
    assert.equal(response.summary,undefined);
  }
});

test("the phone requests missing overviews in order, once per complete block of accepted prose",()=>{
  const {overviewInput}=phone.NovelBooks.memory;
  const history=historyOf(21);
  for(const n of [10,20]){
    delete history[n-1].summary;
    delete history[n-1].summaryThrough;
  }
  Object.assign(history[6],{secret:hidden,choices:[hidden],recap:hidden,chapterSummary:hidden});
  assert.ok(!overviewInput(history.slice(0,9),"",10));
  assert.ok(!overviewInput(history,"",20));
  assert.deepEqual(clone(overviewInput(history,"",10)),{task:"summarize",through:10,previous:"",chapters:chapters(10)});
  Object.assign(history[9],{summaryThrough:10,summary:first});
  assert.ok(!overviewInput(history,"",10));
  assert.deepEqual(clone(overviewInput(history,"",20)),{task:"summarize",through:20,previous:first,chapters:chapters(20)});
  history[12].scene=" ";
  assert.ok(!overviewInput(history,"",20));
});

test("the tenth turn includes clipped openings from this block and ignores older or future chapters",async()=>{
  const history=historyOf(19);
  history[9].scene="舊章專屬文字"+"過去。".repeat(1200);
  history[10].scene="月台上有張手寫的紅紙條。"+"開往花蓮的班車。".repeat(550);
  const packet20=packet(history);
  assert.equal(packet20.openings.length,1);
  assert.equal(packet20.openings[0].n,11);
  assert.ok(packet20.openings[0].text.startsWith("月台上"));
  const fake=[{n:10,text:hidden},{n:20,text:hidden}];
  const {calls}=await invoke({...packet20,openings:[...packet20.openings,...fake]},[answer(20)]);
  const sent=state(calls[0]);
  assert.deepEqual(sent.openings,packet20.openings);
  assert.ok(!JSON.stringify(sent).includes(hidden));
  const ordinary=await invoke({...packet(history.slice(0,-1)),openings:fake},[answer(19)]);
  assert.equal(state(ordinary.calls[0]).openings,undefined);
});

test("a stale overview cannot advance its chapter number, even during manual repair",async()=>{
  const same={...answer(30),summary:second.replaceAll("。","！")};
  const {chapter}=await invoke(packet(historyOf(29)),[same]);
  assert.equal(chapter.scene,same.scene);
  assert.equal(chapter.summaryThrough,undefined);
  assert.equal(chapter.summary,undefined);
  await invoke({task:"summarize",through:30,previous:second,chapters:chapters(30)},[same],502);
});
