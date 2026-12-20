// Offline reader → Worker → next turn. Omitted model fields are common on
// dialogue-heavy turns and must not erase the previous scene.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {novelTurn} from "../worker/novel-simulator.js";

const {NovelBooks}=globalThis;
const window={NovelBooks};
const phone=readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8");
vm.runInNewContext(phone.replace("window.NovelSimulator={open,close,icon}",
  "window.NovelSimulator={fresh,submission}"),{window,crypto});
function setup(id){
  const run=window.NovelSimulator.fresh(id,"","");
  for(const f of NovelBooks.fields(id)){
    run.cards[f.key]=f.options?.[0]||(f.name.startsWith("年齡")?"29":"旅人");
  }
  if(id==="stage")run.plan="跟著樂團巡演";
  run.writing=NovelBooks.writingPreference({words:70});
  return run;
}
const scenes=[
  "公車急煞，乘客手裡的購物袋應聲裂開。幾顆橘子一路滾到司機腳下。\n有人彎下腰去撿，卻摸到一張泛黃的照片。車上那個戴帽子的人忽然站起來了。",
  "「是我的，謝謝。」戴帽子的人接過相片，仔細拂去表面的灰塵。\n車窗上的倒影裡，一個小男孩正衝著鏡頭笑。那人指著他的外套問旁邊的人是否眼熟。",
  "售票員打開抽屜，拿出一件繡著同樣圖案的衣服。袖口有兩排手縫的字，藏在內襯裡。\n「你來問的前兩天就有人把這東西寄存在這兒了。」",
  "對方報出小孩的姓名，又補了一句他最後一次出門穿的是綠鞋。\n角落的年輕人一言不發，把報紙攤在桌上。尋人啟事裡寫的分明是另一種顏色。"
];
async function step(run,fields={}){
  const n=run.history.length;
  run.draft=n?["","我把照片遞給那位乘客","我到車站詢問售票員","我問起孩子的名字"][n]:"";
  const input=window.NovelSimulator.submission(run,"turn",()=>run.writing);
  let system,state;
  const chapter=await novelTurn(input,async messages=>{
    system=messages[0].content;
    state=JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1));
    const row={scene:scenes[n],choices:["詢問鄰座","比對蹤跡","記下時間"],...fields};
    return Response.json({choices:[{message:{content:JSON.stringify(row)},finish_reason:"stop"}]});
  },s=>s,(body,status)=>{
    assert.equal(status,200,body.error);
    return body.chapter;
  });
  run.history.push({...chapter,action:run.draft});
  return {system,state,progress:chapter.progress};
}
test("stage only suggests the opening on chapter one and carries the actual place across events and weeks",async()=>{
  const run=setup("stage");
  const start=await step(run,{place:"公車上"});
  assert.match(start.state.openingExample,/電視台側門/);
  const next=await step(run);
  assert.equal(next.system,start.system);
  assert.doesNotMatch(next.system,/電視台側門/);
  assert.equal(next.state.openingExample,undefined);
  assert.equal(next.state.lastPlace,"公車上");
  assert.equal(next.progress.place,"公車上");
  assert.equal(next.progress.event,2);
  await step(run,{place:"售票處"});
  const last=await step(run);
  assert.equal(last.progress.week,2);
  assert.equal(last.state.lastPlace,"售票處");
  assert.equal(last.progress.place,"售票處");
});
test("yellow keeps an unreported appointment and accepts a reschedule or cancellation without reviving it",async()=>{
  for(const updated of ["","行程已取消","開會改到週五上午"]){
    const run=setup("yellow");
    const old={when:"週三中午",place:"公車上",schedule:"下午三點開會",finances:"剩兩萬"};
    await step(run,old);
    const second=await step(run,{when:null,place:"  ",finances:{}});
    assert.deepEqual(second.progress,{mode:"daily",...old});
    const third=await step(run,{when:"週三下午",place:"售票處",schedule:updated,finances:"剩一萬"});
    assert.equal(third.state.schedule,old.schedule);
    const last=await step(run);
    assert.equal(last.state.schedule,updated);
    assert.deepEqual(last.progress,{mode:"daily",when:"週三下午",place:"售票處",schedule:updated,finances:"剩一萬"});
  }
});
test("marriage retains the last known setting without freezing the event cycle",async()=>{
  const run=setup("marriage");
  const first=await step(run,{when:"上午十點",place:"公車上"});
  const event=await step(run,{resolved:false});
  assert.equal(event.progress.step,"event");
  assert.equal(event.progress.when,first.progress.when);
  assert.equal(event.progress.place,first.progress.place);
  const next=await step(run,{resolved:true,when:"上午十一點",place:"售票處"});
  assert.equal(next.progress.round,first.progress.round+1);
  assert.equal(next.progress.step,"free");
  const after=await step(run);
  assert.equal(after.state.lastTime,"上午十一點");
  assert.equal(after.state.lastPlace,"售票處");
});
