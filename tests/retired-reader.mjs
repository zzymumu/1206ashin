import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=read("index.html"),phone=html.match(/data-phone="(\d+)"/)[1];
const code=read("assets/legacy-save-check.js");

test("the desktop shell is present, with no chapter reader, history, or jobs",()=>{
  assert.match(html,/id:"simulator",name:"劇本殺",icon:"simulator"/);
  assert.match(html,/assets\/legacy-save-check\.js/);
  assert.doesNotMatch(html,/retire-chapters\.js/);
  assert.doesNotMatch(read("assets/retire-chapters.js"),/deleteDatabase|removeItem|indexedDB/);
  assert.doesNotMatch(code,/readwrite|deleteDatabase|setItem|removeItem|fetch\(|sendBeacon/);
  assert.doesNotMatch(html,/assets\/(?:novel-|chapter-jobs)|NovelAlerts|NovelSimulator|NovelJobs|novel-job/);
  const shell=html.split('if(id==="simulator"){')[1].split('if(id==="story-book"){')[0];
  assert.equal(shell.match(/<button/g).length,2);
  assert.match(shell,/檢查舊存檔/);
  assert.match(shell,/checkLegacySaves\(check,status\)/);
  assert.match(shell,/重新製作中/);
  assert.match(shell,/goHome\(\)/);
  assert.doesNotMatch(shell,/fetch|indexedDB|localStorage/);
});

test("old chapter pushes and clicks are discarded and only chapter alerts close",async()=>{
  const handlers={},closed=[],wait=[];
  const self={addEventListener:(n,fn)=>handlers[n]=fn,registration:{
    getNotifications:async()=>["NOVEL_OPEN","LINE_OPEN_REPLY"].map(type=>({
      data:{type},tag:"novel-"+"1".repeat(32),close:()=>closed.push(type)
    }))
  }};
  runInNewContext(read("sw.js"),{self});
  const waitUntil=task=>wait.push(task);
  handlers.activate({waitUntil});
  handlers.push({waitUntil,data:{json:()=>({novelJob:"x"})}});
  handlers.notificationclick({waitUntil,notification:{data:{type:"NOVEL_OPEN"},close(){}}});
  await Promise.all(wait);
  assert.deepEqual(closed,["NOVEL_OPEN"]);
});

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"));}catch{}
test("the legacy checker only counts game saves and originals on explicit request", {skip:!chromium}, async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
  try {
    const page=await browser.newPage();
    await page.route("**/*",r=>r.fulfill({body:'<html data-phone="'+phone+'"><button></button><div></div></html>',contentType:"text/html"}));
    await page.goto("https://game.test/");
    const result=await page.evaluate(async({phone,code})=>{
      const app=phone==="1128"?"1128hbd":"1206ashin",other=phone==="1128"?"1206ashin":"1128hbd";
      const lib=app+"-novel-simulator-v1",prefix="phone-v1/"+app+"/",branch=prefix+"encore/";
      const partition=prefix+"@account/player%3Ame/";
      const factory=window.indexedDB,list=factory.databases.bind(factory);
      const button=document.querySelector("button"),status=document.querySelector("div");
      const calls=[],reads=[],writes=[];
      window.StoryPhone={assertCurrent(){},accountAtLaunch:()=>"player:me",prefix:branch};
      const open=factory.open.bind(factory);
      async function seed(name,version,n,o){
        return new Promise((resolve,reject)=>{
          const q=open(name,version);
          q.onupgradeneeded=()=>{
            const db=q.result,shelf=db.createObjectStore("shelf");
            shelf.put({preview:"unused"},"stale");
            const runs=db.createObjectStore("runs");
            for(let i=0;i<n;i++)runs.add({title:"private title"},i);
            if(version===2){
              const originals=db.createObjectStore("originals");
              for(let i=0;i<o;i++)originals.add({script:"private draft"},i);
            }
          };
          q.onsuccess=()=>{q.result.close();resolve()};
          q.onerror=()=>reject(q.error);
        });
      }
      const check=async()=>{
        await window.checkLegacySaves(button,status);
        if(button.disabled)throw Error("retry unavailable");
        return status.innerText;
      };
      factory.open=(name,...args)=>{calls.push(name);return open(name,...args)};
      const drop=factory.deleteDatabase.bind(factory);
      factory.deleteDatabase=()=>writes.push("deleteDatabase");
      const prototype=IDBObjectStore.prototype;
      for(const method of ["get","getAll","getAllKeys","openCursor","openKeyCursor"])
        prototype[method]=()=>reads.push(method);
      const transaction=IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction=function(stores,mode){
        if(mode!=="readonly")writes.push(mode);
        return transaction.call(this,stores,mode);
      };
      const script=document.createElement("script");
      script.textContent=code;document.body.appendChild(script);
      const before=calls.length;
      const empty=await check(),noDatabases=(await list()).length;
      factory.databases=undefined;
      const fallbackEmpty=await check(),noCreated=(await list()).length;
      factory.databases=list;
      const single=prefix+"only/"+lib;
      await seed(single,2,0,2);
      const originalsOnly=await check();
      await new Promise((ok,no)=>{const r=drop(single);r.onsuccess=ok;r.onerror=no});
      calls.length=0;
      await seed(lib,1,2,0);
      await seed(branch+lib,2,1,3);
      await seed(partition+lib,2,1,2);
      for(const name of [other+"-novel-simulator-v1",prefix+"@account/player%3Aother/"+lib,
        branch+lib+"0",prefix+"wrong/path/"+lib,app+"-line-history"])await seed(name,2,9,9);
      const start=await list();
      const found=await check();
      const touched=[...calls].sort();
      factory.open=name=>{if(name===branch+lib)throw Error("blocked");return open(name)};
      const partial=await check();
      factory.open=()=>{throw Error("blocked")};
      const failed=await check();
      factory.open=open;
      factory.databases=undefined;
      const fallback=await check();
      factory.databases=async()=>{throw Error("unavailable")};
      const denied=await check();
      factory.databases=async()=>[{name:lib}];
      window.StoryPhone.assertCurrent=()=>{throw Error("different player")};
      const changed=await check();
      const names=rows=>rows.map(r=>r.name+"@"+r.version).sort();
      return {before,noDatabases,empty,found,touched,fallbackEmpty,noCreated,originalsOnly,expected:[lib,branch+lib,partition+lib].sort(),
        partial,failed,denied,changed,fallback,reads,writes,start:names(start),end:names(await list())};
    },{phone,code});
    assert.equal(result.before,0);
    assert.equal(result.noDatabases,0);
    assert.equal(result.noCreated,0);
    assert.match(result.fallbackEmpty,/只能檢查/);
    assert.match(result.originalsOnly,/找到上傳原稿/);
    assert.match(result.originalsOnly,/舊存檔 0 筆.*上傳原稿 2 筆/);
    assert.match(result.empty,/沒有找到舊存檔/);
    assert.deepEqual(result.touched,result.expected);
    assert.match(result.found,/舊存檔 4 筆.*上傳原稿 5 筆/);
    assert.doesNotMatch(result.found,/private|unused/);
    assert.match(result.partial,/部分資料無法讀取/);
    for (const message of [result.failed,result.denied,result.changed]) {
      assert.match(message,/無法確認存檔/);
      assert.doesNotMatch(message,/0 筆|沒有找到/);
    }
    assert.match(result.fallback,/舊存檔 4 筆.*上傳原稿 5 筆/);
    assert.match(result.fallback,/只能檢查/);
    assert.deepEqual(result.start,result.end);
    assert.deepEqual(result.writes,[]);
    assert.deepEqual(result.reads,[]);
  } finally {await browser.close()}
});
