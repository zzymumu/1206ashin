// Exercise the real chapter projection and excerpt selector with synthetic books.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import "../assets/line-worldbook.js";
import {worldbookLayerError} from "../worker/novel-simulator.js";

const window={NovelBooks:globalThis.NovelBooks};
const source=readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8");
runInNewContext(source.replace("window.NovelSimulator={open,close,icon}",
  "window.NovelSimulator={worldInput,setWorldBook,fresh,submission,branchAfter}"),
  {window,crypto,LineWorldBook:globalThis.LineWorldBook});
const {worldInput,setWorldBook,fresh,submission,branchAfter}=window.NovelSimulator;
const get=(worldbooks,turn=1)=>JSON.parse(JSON.stringify(worldInput({worldbooks,history:Array(turn)},"雨停了")));
const book=(text,priority=50,position="beforeScript")=>({name:"PRIVATE_FILE_NAME",text,enabled:true,position,priority});

test("custom positions preserve upload order across priorities and only send a book on eligible chapters",()=>{
  const on=setWorldBook(book("島上沒有車站",0,"afterAction"),true,2);
  const off=setWorldBook(book("NOT_SENT",99),false,1);
  const legacy={text:"潮汐",enabled:true};
  const worlds=[on,legacy,off,book("潮聲",99)];
  const prev=get(worlds,1);
  assert.deepEqual(prev.worldbookLayers,[{position:"beforeHistory",priority:50,text:"潮汐"},{position:"beforeScript",priority:99,text:"潮聲"}]);
  const packet=get(worlds,2);
  assert.equal(packet.worldbook,undefined);
  assert.deepEqual(packet.worldbookLayers.map(row=>row.text),["島上沒有車站","潮汐","潮聲"]);
  assert.doesNotMatch(JSON.stringify(packet),/NOT_SENT|PRIVATE_FILE_NAME|enabled|fromChapter/);
  assert.deepEqual(get([off]),{});
  assert.deepEqual(get([legacy]),{worldbook:"潮汐",worldbookFixed:true});
  const run={...fresh("","雨季","舊車站"),worldbooks:worlds,history:[{scene:"第一幕"},{scene:"第二幕"},{scene:"第三幕"}]};
  const fork=branchAfter(run,2);
  assert.equal(fork.worldbooks.includes(on),false);
  assert.doesNotMatch(JSON.stringify(submission(fork,"turn",()=>({}))),/島上沒有車站|PRIVATE_FILE_NAME|NOT_SENT/);
});

test("priority allocates the shared budget first, including long and tied books, without changing the saved text",()=>{
  const books=[book("低".repeat(9000),15,"auto"),book("高".repeat(9000),99,"beforeAction"),
    book("固定",99,"afterScript")];
  const original=structuredClone(books);
  const packet=get(books);
  assert.equal(worldbookLayerError(packet),undefined);
  assert.deepEqual(books,original);
  assert.ok(packet.worldbookLayers[0].text.length>7800);
  assert.equal(packet.worldbookLayers[1].text,"固定");
  assert.doesNotMatch(JSON.stringify(packet),/低/);
  const ties=get([book("雨".repeat(12000),4,"auto"),book("海".repeat(9000),4,"afterScript")]);
  assert.equal(worldbookLayerError(ties),undefined);
  assert.equal(ties.worldbookLayers[0].position,"beforeAction");
  assert.ok(ties.worldbookLayers.every(row=>row.text.length>3800));
  const many=get(Array.from({length:128},(_,i)=>book(String(i)+"🌊".repeat(140))));
  assert.equal(many.worldbookLayers.length,128);
  assert.equal(worldbookLayerError(many),undefined);
  assert.ok(many.worldbookLayers.every(row=>row.text.isWellFormed()));
});

test("older shelf and save priorities stay usable without rewriting their source",()=>{
  const old=[book("最重要",999),book("一般",100),book("較重要",500),book("低",0),book("保留",20)];
  const before=structuredClone(old);
  const request=get(old);
  assert.deepEqual(request.worldbookLayers.map(row=>row.priority),[99,50,72,0,20]);
  assert.equal(worldbookLayerError(request),undefined);
  assert.deepEqual(get([book("舊預設",100,"auto")]),{worldbook:"舊預設",worldbookFixed:true});
  const mixed=get([book("較低",80),book("舊版",100),book("最高",999)]);
  assert.deepEqual(mixed.worldbookLayers.map(row=>row.priority),[80,81,99]);
  assert.deepEqual(get([book("上限",99),book("低",0)]).worldbookLayers.map(row=>row.priority),[99,0]);
  assert.deepEqual(old,before);
});
