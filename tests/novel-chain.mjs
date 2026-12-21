import test from "node:test";
import assert from "node:assert/strict";
import {novelTurn} from "../worker/novel-simulator.js";

const old="值班員從夾層取出失物招領單，把夾在裡頭的那張票放進玻璃盒。\n牆上時刻表停在三年前，往港口的夜車只剩下鉛筆描過的痕跡。\n「這裡從來沒有四號月台。」他指向貼在門背後那張褪了色的平面圖。";
const last="拆掉的月台被畫成一片空地，只有一條小路通往海邊。\n值班員收回那把銅鑰匙，在借用欄蓋了歸還的紅印。就在他鎖上櫃門時，電話響了。\n「有人留了錄音，要現在放嗎？」";
const next="開關一響，擴音器傳出兩聲船笛。一個小男孩緊接著報出一串座標。\n值班員才聽到一半就按了暫停。他取下牆角的海圖，用指節壓著防波堤的缺口。\n「那是我兒子的聲音。他怎麼會跑去港口？」";
const input={turn:12,mode:"off",memoryInterval:10,script:"追查失蹤旅客",action:"我請他播放錄音",writing:{words:85},
  recent:[{scene:"已有一段概要。"},{scene:old},{scene:last}],handoff:{end:"外來內容"},
  storyMemory:{threads:[{n:12,status:"closed",key:"交還鑰匙",fact:"值班員已收回鑰匙"},{n:12,status:"open",key:"錄音",fact:"還沒有播放"}]}};
async function run(packet,...outputs){
  const calls=[];
  const result=await novelTurn(packet,async messages=>{
    calls.push(JSON.parse(messages[1].content.split("本局進度與行動\n").at(-1)));
    const row=outputs[calls.length-1];
    const data={scene:row,choices:["說話","打開海圖","問路"],changes:[{key:"紀錄",fact:row===next?"聽到船笛":"不要保存這份草稿"}]};
    return Response.json({choices:[{message:{content:JSON.stringify(data)},finish_reason:"stop"}]});
  },s=>s,(data,status)=>({data,status}));
  return {...result,calls};
}
test("a chapter follows the actual scene and action even on rewrite, including closed threads",async()=>{
  const {data,status,calls}=await run({...input,rewrite:1},next);
  assert.equal(status,200);
  assert.equal(calls.length,1);
  assert.equal(data.chapter.scene,next);
  assert.equal(calls[0].action,input.action);
  assert.deepEqual(calls[0].handoff,{after:12,end:last,closed:["交還鑰匙"]});
  assert.doesNotMatch(JSON.stringify(calls),/外來內容/);
  const opening=await run({...input,turn:0},next);
  assert.equal(opening.calls[0].handoff,undefined);
});
test("a replay with a different opening uses the repair slot once, without leaking the draft",async()=>{
  const {data,status,calls}=await run(input,"門外颳起了風。\n"+old.replaceAll("，","。")+"\n他把門關上。",next);
  assert.equal(status,200,JSON.stringify(data));
  assert.equal(calls.length,2);
  assert.match(calls[1].retryGuide,/重複了第 11 章/);
  assert.deepEqual(calls[1].handoff,calls[0].handoff);
  assert.equal(calls[1].expansion,undefined);
  assert.equal(data.chapter.scene,next);
  assert.equal(data.chapter.changes[0].fact,"聽到船笛");
  assert.doesNotMatch(JSON.stringify(calls[1]),/不要保存這份草稿/);
});
test("two repeated drafts cannot advance a save",async()=>{
  const {data,status,calls}=await run(input,last,old);
  assert.equal(status,502);
  assert.equal(calls.length,2);
  assert.match(data.error,/重複.*保留/);
  assert.equal(data.chapter,undefined);
});
