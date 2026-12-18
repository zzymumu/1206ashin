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
const chapterText=n=>[
  "阿原翻到相簿的第"+n+"頁，妳把手邊的車票挪開，仔細比對照片裡的花蓮車站和眼前的月台。",
  "「妳看，這是阿嬤的筆跡。」阿原把照片背後夾著的寄物單湊到燈下，指著末尾那個歪歪的三。妳想起她以前連寫菜單都習慣把數字圈起來。",
  n<20?"妳們沿著走廊找到三號寄物櫃。阿原拉了兩下，櫃門還是打不開。妳把寄物單收好，決定先在服務台等站長回來。":
    "站長趕回來，拿備用鑰匙打開三號寄物櫃。阿原小心翼翼地捧出木盒，妳一眼就認出盒底那枚藍色印章。"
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
  const {calls,chapter}=await invoke(packet(historyOf(29)),[answer(30)]);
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
