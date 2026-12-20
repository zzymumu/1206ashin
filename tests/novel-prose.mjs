import test from "node:test";
import assert from "node:assert/strict";
import {cleanProse} from "../worker/novel-prose.js";

const story="守夜人按了一下鈴，淋溼的巡邏簿裡突然掉出一把鑰匙。\n「這是妳要找的那把嗎？」他把手縮了回去，望向倉庫門口。";
const choices=["我拿起鑰匙","我問他怎麼回事","我先報警"];

test("reader-only heading, outro and duplicate options stay out of the next handoff",()=>{
  const menu="接下來，妳想怎麼做？\n\n**選項：**\nＡ． 我拿起鑰匙\nＢ． 我問他怎麼回事\nＣ． 我先報警";
  for(const scene of [
    "## 第一章：雨夜\n"+story+"\n---\n"+menu,
    "第 1 章\n"+story+"\n【本章結束】\n（本章約 1,100 字，已符合 chapterGuide。）",
    "**雨夜**\n\n"+story+"\n1) 我拿起鑰匙。\n2) 我問他怎麼回事。\n3) 我先報警。",
    story+"\n(A) 我拿起鑰匙\n(B) 我先報警\n【本章完】"
  ])assert.equal(cleanProse(scene,"雨夜",choices),story);
});

test("a fragment can't use a second action menu as padding",()=>{
  const scene="門開了。\nA. 我拿起鑰匙拚命往外跑。\nB. 我問他巡邏簿上面怎麼會有我的名字。\nC. 我先報警，再打給哥哥問清楚。";
  assert.equal(cleanProse(scene,"雨夜",choices),"門開了。");
});

test("dialogue, letters, clues and multiple chapter markers stay intact",()=>{
  for(const scene of [
    "第一章 雨夜\n"+story+"\n第二章 黎明\n天亮了。",
    story+"\n「接下來，妳想怎麼做？」",
    story+"\nA. 倉庫\nB. 碼頭\nC. 郵局",
    story+"\n紙上寫著：\nA. 我會留下來\nB. 我想離開\nC. 我在這裡等",
    story+"\n「【本章結束】」",
    story+"\nA. 我拿起鑰匙\nB. 我先報警\n信上只印了這兩行。",
    "第一章是他最喜歡的部分。\n"+story,
    story+"\n她寫道：「本章約一千字。」"
  ])assert.equal(cleanProse(scene,"雨夜",choices),scene);
});
