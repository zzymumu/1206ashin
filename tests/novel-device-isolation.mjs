// Different browser profiles represent separate phones on the same origin.
// Render the actual StoryPhone + index.html simulator bridge, offline.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createRequire} from "node:module";

const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const index=read("index.html"),phone=index.match(/data-phone="(1128|1206)"/)[1];
const app=phone==="1206"?"1206ashin":"1128hbd";
const bridge=index.slice(index.indexOf('    if(id==="simulator"){'),index.indexOf('    if(id==="story-book"){'));
const scripts=["story-phone","novel-books","novel-roles","novel-memory","chapter-jobs","novel-simulator"]
  .map(name=>"<script>"+read("assets/"+name+".js")+"</script>").join("\n");
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";

const title="舊車票",player="旅人";
const script=note=>"請從旅館門口開始，主角要追查車票上的目的地。\n原稿附記："+note;
const scenes={
  拿起車票:"票角藏著兩道不易察覺的刻痕。她將車票舉到燈下，透過鏤空的小孔看見一串數字，跟昨晚櫃檯小姐交給她的房間號碼完全一致，連最後那個字母也沒錯。",
  去車站:"站前廣場的鴿子撲著翅膀飛開了。穿制服的老先生站在時刻表前向她招手，說最後一班列車已經出發，卻有人把一把銅鑰匙留在剪票口，叮囑他親手轉交給她。"
};
const html=`<html data-phone="${phone}"><meta charset="utf-8"><body><div id="host"></div>${scripts}
  <script>
    const appWindow=document.getElementById("host"),activeApp="simulator",hasPlayerApiSettings=()=>true;
    function showToast(){} function goHome(){}
    function mount(host,env){
      NovelSimulator.boot({...env,settings:()=>({}),post:async req=>{
        if(req.op!=="start")return {};
        const {turn,player,action}=req.novelSimulator;
        const scene=turn?${JSON.stringify(scenes)}[action]:
          player+"推開玻璃門，入口處的鐘剛好響了三下。窗邊的木桌上擺著兩個信封，拆開第一個才發現，母親早在上星期就買好了車票，卻把目的地仔細剪了下來。";
        return {state:"ready",body:{chapter:{scene,choices:["拿起車票","去車站","關上門"]}}};
      }});
      NovelSimulator.open(host,env);
    }
    (function(id){${bridge.replace("window.NovelSimulator.open(","mount(")}})("simulator");
  </script></body></html>`;

async function device(browser,errors,note,action){
  const context=await browser.newContext(),page=await context.newPage();
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>r.request().resourceType()==="document"
    ?r.fulfill({contentType:"text/html; charset=utf-8",body:r.request().url().endsWith("/phone")?html:"<body></body>"})
    :r.abort());
  await page.goto("https://offline.invalid/");
  const button=a=>page.locator('[data-nv="'+a+'"]').first();
  const tap=a=>button(a).dispatchEvent("click");
  const titles=a=>page.locator('[data-nv="'+a+'"] strong').allTextContents();
  async function login(id){
    await page.evaluate(({app,id})=>{
      const raw=window.localStorage,first=app+":role-guest-v2/first-player";
      if(!raw.getItem(first))raw.setItem(first,"player:"+id);
      raw.setItem(app+"_player_social_v1",JSON.stringify({token:"offline",profile:{id}}));
    },{app,id});
    await page.goto("https://offline.invalid/phone");
    await button("paste").waitFor();
    assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),"player:"+id);
  }
  async function checkChapter(){
    await page.locator("article .nv-action").waitFor();
    assert.match(await page.locator("article .nv-meta").textContent(),/^第 2 章/);
    assert.equal(await page.locator("article .nv-action").textContent(),action);
    assert.equal(await page.locator("article .nv-prose").textContent(),scenes[action]);
  }
  async function create(){
    assert.deepEqual(await titles("original"),[]);
    assert.deepEqual(await titles("resume"),[]);
    await tap("shelf");await page.locator(".nv-empty").waitFor();
    await tap("library");await tap("paste");
    await page.locator("[data-title]").fill(title);
    await page.locator("[data-script]").fill(script(note));
    await tap("local-roles");
    await page.locator("[data-player]").fill(player);
    await tap("start-custom");
    await page.locator("[data-input]").waitFor();
    assert.ok((await page.locator("article").innerText()).includes(player+"推開玻璃門"));
    await page.locator('[data-nv="choose"]').filter({hasText:action}).dispatchEvent("click");
    await checkChapter();
  }
  async function readBack(){
    assert.deepEqual(await titles("original"),[title]);
    assert.deepEqual(await titles("resume"),[title]);
    await tap("original");
    assert.equal(await page.locator("[data-script]").inputValue(),script(note));
    await tap("library");await button("paste").waitFor();
    await tap("shelf");await page.locator(".nv-saved").first().waitFor();
    assert.deepEqual(await titles("resume"),[title]);
    await tap("resume");
    await checkChapter();
  }
  return {login,create,readBack};
}

test("two devices keep independent originals and chapters with the same title and nickname",{
  skip:!chromium||!existsSync(executablePath)
},async()=>{
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    const errors=[];
    const a=await device(browser,errors,"藍書籤","拿起車票");
    await a.login("a");await a.create();
    const b=await device(browser,errors,"紅書籤","去車站");
    await b.login("b");await b.create();
    // The shelf belongs to the device. Switching accounts on that device
    // should leave the original reader's saved manuscript and chapter intact.
    await a.login("b");await a.login("a");await a.readBack();
    await b.login("b");await b.readBack();
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
