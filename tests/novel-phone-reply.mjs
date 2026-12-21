// The real reader runs offline. No player data, real service or provider is used.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
import test from "node:test";

const read=name=>readFileSync(new URL("../assets/"+name,import.meta.url),"utf8");
const files=["novel-books","novel-memory","novel-roles","chapter-jobs","novel-simulator"];
const source=name=>read(name+".js").replace("window.NovelSimulator={open,close,icon}",
  "window.NovelSimulator={open,close,icon,fresh,storage,visibleAction,chapterExtras,submission}");
const ctx={crypto};ctx.window=ctx;
for(const name of files.filter(n=>n!=="chapter-jobs"))runInNewContext(source(name),ctx);
const {visibleAction,chapterExtras,submission,fresh}=ctx.NovelSimulator;
const legacy="叫車；【劇中私訊｜第1章第1則｜KakaoTalk｜阿言】回覆「天亮前到得了嗎？」：我在等車";
const oldLine={app:"LINE",self:true,peer:"阿言",text:"我在等車",quote:"天亮前到得了嗎？"};
const oldIG={app:"Instagram",self:false,peer:"小安",text:"照片收到了"};
const log=[oldLine,oldIG,...[{hidden:true},{recalled:true},{status:"已撤回"},{unsent:true},{view:"bonus"},{view:"man"},{deleted:true},{failed:true}].map(flags=>({...oldLine,text:"PRIVATE",...flags}))];
const prior={action:legacy,scene:"她在站牌邊停下。",posts:["早班車已出發"],phoneLog:log};

test("old chapter text, quotes and visible messages remain readable and cannot start another chat",()=>{
  const before=structuredClone(prior);
  const text=visibleAction(prior.action);
  assert.equal(text,"叫車\n在 LINE 回覆阿言「我在等車」");
  const archive=chapterExtras(prior,1);
  assert.match(archive,/我 → 阿言/);
  assert.match(archive,/天亮前到得了嗎？/);
  assert.match(archive,/小安.*Instagram.*照片收到了|Instagram.*小安.*照片收到了/s);
  assert.match(archive,/早班車已出發/);
  assert.doesNotMatch(archive,/PRIVATE|data-nv|<button|<textarea|<input/);
  assert.equal(chapterExtras({scene:"新章節"},0),"");
  assert.doesNotMatch(chapterExtras({phoneLog:[{...oldLine,quote:"<b>",peer:"<i>",text:"<script>"}]},0),/<(?:b|i|script)>/);
  const run={...fresh("","故事","車站"),history:[prior],draft:text};
  const input=submission(run,"turn",()=>({}),"");
  assert.equal(input.action,text);
  assert.equal(input.phoneLog.length,2);
  assert.deepEqual(Array.from(input.phoneLog,m=>m.text),[oldLine.text,oldIG.text]);
  assert.deepEqual(prior,before);
});
test("the reader no longer loads a contact picker or dispatches private actions",()=>{
  const html=read("../index.html");
  assert.doesNotMatch(html,/novel-contacts/);
  assert.doesNotMatch(source("novel-simulator"),/NovelContacts|task:"line"|data-phone-draft|phone-send|phone-reply|open-phone|讓角色先行動/);
});

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const browserOnly={skip:!chromium||!existsSync(executablePath)};

async function readerFixture(t,book,history){
  const browser=await chromium.launch({headless:true,executablePath});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:350,height:704}});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>r.fulfill({contentType:"text/html",
    body:'<!doctype html><style>body{margin:0}#host{display:flex;flex-direction:column;height:100dvh}</style><div id="host"></div>'}));
  await page.goto("https://offline.invalid/");
  await page.addStyleTag({content:read("novel-simulator.css")});
  for(const file of files)await page.addScriptTag({content:source(file)});
  await page.evaluate(async({book,history})=>{
    window.chapters=[];
    window.requests=[];
    const env={db:indexedDB,dbName:"private-book",configured:()=>true,visible:()=>true,preferences:localStorage,
      settings:()=>({}),home:()=>NovelSimulator.close(),
      request:async payload=>{requests.push(payload);throw Error("Unexpected private request")},
      post:async req=>{
        if(req.op!=="start")return {};
        chapters.push(structuredClone(req.novelSimulator));
        return new Promise(resolve=>{window.finish=resolve});
      }};
    const run=NovelSimulator.fresh(book);
    run.history=history;
    window.db=NovelSimulator.storage(env);
    window.runId=(await db.save(run)).id;
    NovelSimulator.boot(env);
    window.enter=()=>NovelSimulator.open(document.querySelector("#host"),env);
    enter();
  },{book,history});
  const click=(action,value)=>page.locator('[data-nv="'+action+'"]'+(value===undefined?"":'[data-value="'+value+'"]')).first().dispatchEvent("click");
  await click("resume");
  await page.waitForSelector('[data-view="reader"]');
  return {page,click,errors};
}

test("a saved chapter has read-only history, no phone or cast shortcut, and still accepts player actions",browserOnly,async t=>{
  const history=[{...prior,progress:{step:"free",place:"車站",when:"早上"},choices:["收好車票","去南門","打給車行"],
    mail:[{app:"LINE",sender:"小鹿",original:"北門還開著"}]}];
  const {page,click,errors}=await readerFixture(t,"marriage",history);
  const removed='[data-nv="phone"],[data-nv="open-phone"],[data-nv="lead"],[data-nv="phone-reply"],[data-nv="line-new"],[data-phone-draft]';
  assert.equal(await page.locator(removed).count(),0);
  assert.match(await page.locator("article").innerText(),/北門還開著/);
  await page.locator("summary").filter({hasText:"本章舊對話"}).click();
  const body=await page.locator("article").innerText();
  assert.match(body,/照片收到了/);
  assert.doesNotMatch(body,/PRIVATE/);
  assert.deepEqual(await page.evaluate(async()=>(await db.get(runId)).history),history);
  await click("choose","0");
  await page.locator("[data-input]").fill("手機");
  await click("send");
  await page.waitForFunction(()=>chapters.length===1);
  const request=await page.evaluate(()=>chapters[0]);
  assert.equal(request.action,"收好車票；手機");
  assert.equal(request.task,"turn");
  assert.equal("lead" in request.storyControl,false);
  assert.equal(await page.evaluate(()=>requests.length),0);
  assert.deepEqual(errors,[]);
});
