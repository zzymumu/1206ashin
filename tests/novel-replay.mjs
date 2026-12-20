import test from "node:test";
import assert from "node:assert/strict";
import "../assets/novel-books.js";
import "../assets/novel-memory.js";
import {replayReason} from "../worker/novel-replay.js";

const opened="警衛把銀鑰匙插進鎖孔，用力轉了兩圈，倉庫的大門終於打開了。";
const inter="一股潮濕的氣味從裡頭撲出來。我拿手電筒往裡一照，最裡面那排木櫃上全是灰，只有一處留下方方正正的白印。";
const twice="他接過我遞來的那把鑰匙，對準生鏽的鎖眼一扭，兩扇沉重的鐵門應聲而開。";
const after="木櫃後面有人輕輕咳嗽了一聲。他把手裡的燈關了，我們在一片漆黑中聽見了急促的腳步。";
const photo="我拉開皮箱的拉鍊，翻出一張泛黃的照片。";
const found="我打開了行李箱。在裡面發現一張發黃的相片。";
test("detect reworded events within one chapter including an insertion",()=>{
  for(const scene of [opened+inter+twice+after,photo+inter+found,
      "他推開練習室的門，把一杯咖啡放在我面前。"+inter+"他打開練習室的門，將還冒著熱氣的咖啡擱到我眼前。",
      photo+after+"我打开了行李箱，在里面发现一张发黄的相片。"]){
    assert.match(replayReason(scene),/場面/u,scene);
    assert.doesNotMatch(replayReason(scene),/警衛|鑰匙|行李|照片/u);
    assert.match(replayReason(scene,"請不要重複"),/場面/u);
  }
});
test("a previous ending can only disqualify a replay in new prose",()=>{
  assert.match(replayReason(twice+after,"繼續",opened+inter),/場面/u);
  assert.equal(replayReason(after,"繼續",opened+inter+twice),"");
  assert.equal(replayReason(twice,"我把門關上",opened),"");
  assert.equal(replayReason("雨".repeat(550)+"。"+twice,"繼續",opened),"");
  assert.equal(replayReason(opened+inter+"雨".repeat(3000)),"");
});
test("no false alarm for changes of actor, prop, order, time or an explicit replay",()=>{
  for(const scene of [
      opened+inter+after,opened+inter+"門又關上了。"+twice,opened+"另一道門擋住去路。"+twice,
      opened.replace("大門","木門")+inter+twice,opened+inter+twice.replace(/^他/u,"我"),
      photo+inter+"她打開行李箱，發現一張發黃的相片。",photo+inter+"我找到照片上的人，請他幫忙打開行李箱。",
      photo+inter+"我把東西放回去，合上了箱子。"+found,photo+inter+"隔天。"+found,
      opened+inter+"腦海裡浮現剛才的情景。"+twice,opened+inter+"「"+twice+"」"
    ])assert.equal(replayReason(scene),"",scene);
  for(const scene of [
      "他打開鐵門，發現地上的信封。紙面上沾著泥水。他打開信封，看見門口的密碼。",
      "我拉開黑色的行李箱，發現一張泛黃的照片。我拉開白色的行李箱，找到兩張全新的相片。",
      "我打開了箱子，發現一張照片。她笑得很開心。我打開箱子裡的信封，發現照片背面提到的地址。",
      "她拿出手機撥通辦公室的電話。手機的電量還剩三格。她拿出手機打給了母親，電話很快接起。",
      "警衛擰了擰手中的鑰匙，鐵門打開了。客廳裡的人紛紛回過頭看他。警衛轉動了鑰匙，房間的門開了。"
    ])assert.equal(replayReason(scene),"",scene);
  for(const requested of ["我要求警衛再做一次","回憶開門那幕",twice])
    assert.equal(replayReason(opened+inter+twice,requested),"",requested);
});
test("near copies of long lines and substantial repeated exchanges",()=>{
  const first="警衛在走廊盡頭的盆栽下找到了一枚被泥土覆蓋的銀色鑰匙。";
  assert.match(replayReason(first+inter+first.replace("找到","撿到")),/長敘述/u);
  for(const change of [first.replace("找到","沒找到"),first.replace("銀色","金色"),first.replace("一枚","兩枚")])
    assert.equal(replayReason(first+inter+change),"");
  const line="「你昨晚把那封信交給誰了？」",short="「那封信呢？」「我藏起來了。」";
  for(const quotes of [line,short]){
    assert.match(replayReason(quotes+inter+quotes),/對白/u);
    assert.equal(replayReason(quotes+inter+"她沒聽清楚。"+quotes),"");
    assert.equal(replayReason(quotes+inter+quotes,quotes),"");
  }
  assert.equal(replayReason("他問："+line+inter+"她問："+line),"");
  assert.equal(replayReason("「走吧。」"+inter+"「走吧。」"),"");
});
