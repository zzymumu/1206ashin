import test from "node:test";
import assert from "node:assert/strict";
import {motionConflict} from "../worker/novel-motion.js";

test("literal actions are checked across adjacent clauses, paragraphs and a chapter seam",()=>{
  for(const [prev,next,reason] of [
    ["他雙手都捧著紙箱","下一秒，他又伸出另一隻手替妳開門。",/兩手/],
    ["阿俊左手拎著背包，右手握著傘","阿俊同時抬起另一隻手向妳揮了揮。",/兩手/],
    ["她一手提著行李，另一手拿著車票","她的另一隻手拉住了我。",/兩手/],
    ["他的雙手依然被反綁在背後","他抬手擦掉眼角的淚水。",/束縛/],
    ["她雙手被銬在背後","她伸手撥了撥瀏海。",/束縛/],
    ["我仍緊閉著雙眼","我清楚看見了門牌上的紅字。",/睜眼/],
    ["她一直背對著他","她卻和他四目相交。",/背對/],
    ["他和妳之間隔著一扇緊閉的玻璃門","妳伸手握住了他的手。",/阻隔/],
    ["她双手紧紧捧着花盆","同时又用另一只手拉住了他。",/兩手/]
  ]){
    for(const join of ["，","。","。\n"])assert.match(motionConflict(prev+join+next),reason,prev+join+next);
    assert.match(motionConflict(next,prev+"。"),reason,prev+next);
  }
});

test("changes of actor, movement and releases reset the physical constraint",()=>{
  const left="他左手握著鐵鎚，右手拎著水桶。";
  for(const s of ["她用另一隻手開門。","他把水桶放下，伸出另一隻手開門。","三天後，他用另一隻手接了電話。",
    "他鬆開手，又用另一隻手接住了鐵鎚。","他抬起右手，把水桶遞給我。"])assert.equal(motionConflict(s,left),"",s);
  for(const s of ["他左手提著籃子，另一隻手伸向門把。","他左手拿著書，她右手拿著筆。她用另一隻手遞給他車票。",
    "她雙手被綁在身前，伸手抹了抹眼睛。","他閉著眼，聽著外頭的腳步聲。","她閉上眼睛，再睜開時讀出了信上的字。",
    "他背對著妳。他卻和她四目相交。","他背對著妳，轉頭與妳四目相交。",
    "他和妳之間隔著一扇緊閉的玻璃門。他推開門，握住妳的手。"])assert.equal(motionConflict(s),"",s);
});

test("dialogue, nonliteral actions and established exceptions do not block narration",()=>{
  const s="她雙手捧著玻璃缸。她又伸出另一隻手給小狗梳毛。";
  for(const quoted of ["「"+s+"」","如果"+s,"他說："+JSON.stringify(s),"“"+s+"”"])assert.equal(motionConflict(quoted),"");
  assert.equal(motionConflict(s,"","他們都是三頭六臂的神。"),"");
  assert.equal(motionConflict("她只好先等人來幫忙。",s),"");
  assert.equal(motionConflict("他背對著妳，透過鏡子和妳四目相對。"),"");
  assert.equal(motionConflict("他閉著雙眼。他看清了記憶中的字跡。"),"");
  assert.equal(motionConflict("他閉著雙眼。他看清了事情的本質。"),"");
  assert.equal(motionConflict("他閉著雙眼。他讀出手指下的盲文字母。"),"");
});
test("changes in posture or distance require a feasible transition",()=>{
  const floor="他仍平躺在地板上。",far="她和妳相距五公尺。",box="他雙手捧著裝滿菜的紙箱。";
  assert.match(motionConflict("他卻站在餐桌旁。",floor),/起身/);
  assert.match(motionConflict("妳握住她的手。",far),/阻隔/);
  assert.match(motionConflict("他伸手掏出手機。",box),/騰出手/);
  assert.equal(motionConflict("他扶著桌沿起身，走到門口。",floor),"");
  assert.equal(motionConflict("妳快步走近，伸手握住她的手。",far),"");
  assert.equal(motionConflict("他把紙箱放下，伸手掏出手機。",box),"");
  assert.equal(motionConflict("她站在餐桌旁，叫他起床。",floor),"");
});
