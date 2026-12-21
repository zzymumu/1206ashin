import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=read("index.html"),phone=html.match(/data-phone="(\d+)"/)[1];
const code=read("assets/retire-chapters.js");

test("the desktop shell is present, with no chapter reader, history, or jobs",()=>{
  assert.match(html,/id:"simulator",name:"劇本殺",icon:"simulator"/);
  assert.match(html,/assets\/retire-chapters\.js/);
  assert.doesNotMatch(html,/assets\/(?:novel-|chapter-jobs)|NovelAlerts|NovelSimulator|NovelJobs|novel-job/);
  const shell=html.split('if(id==="simulator"){')[1].split('if(id==="story-book"){')[0];
  assert.equal(shell.match(/<button/g).length,1);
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
try {({chromium}=createRequire(import.meta.url)("playwright"));} catch {}
for(const fallback of [false,true]){
  test("remove only this project's legacy library across stories and accounts"+(fallback?" without databases()":""),{skip:!chromium},async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});
    try{
      const page=await browser.newPage();
      await page.route("**/*",r=>r.fulfill({body:'<html data-phone="'+phone+'"></html>',contentType:"text/html"}));
      await page.goto("https://game.test/?lineReply=keep#novelJob="+"a".repeat(32));
      await page.evaluate(async({phone,fallback})=>{
        const app=phone==="1128"?"1128hbd":"1206ashin",other=phone==="1128"?"1206ashin":"1128hbd";
        const prefix="phone-v1/"+app+"/",account=prefix+"@account/player%3Asecond/",branch=prefix+"encore/";
        const library=app+"-novel-simulator-v1",writing=library+"-writing",receipt="chapter-receipts-v1/"+library;
        const saves=app+"-story-saves-v1",routes=app+"-push-route-v1";
        const remove=[library,branch+library,prefix+"archived/"+library];
        const keep=[app+"-line-history",other+"-novel-simulator-v1",library+"0",prefix+"other/foreign/"+library,app+"-novel-simulator-v2"];
        const old=[writing,branch+writing,account+branch+receipt,receipt];
        const preserve=[app+"_player_api_v1",app+"-date-v1:writing-v1",other+"-novel-simulator-v1-writing","other/"+receipt];
        function db(name,store,entries){
          return new Promise((ok,no)=>{
            const r=indexedDB.open(name);
            r.onupgradeneeded=()=>r.result.createObjectStore(store);
            r.onerror=()=>no(r.error);
            r.onsuccess=()=>{
              const d=r.result, tx=d.transaction(store,entries?"readwrite":"readonly"), t=tx.objectStore(store);
              if(entries)for(const [k,v] of entries)t.put(v,k);
              const result=t.getAll();
              tx.oncomplete=()=>ok(result.result);
              tx.onabort=()=>no(tx.error);
              d.close();
            };
          });
        }
        for(const key of [...old,...preserve])localStorage.setItem(key,"keep text");
        sessionStorage.setItem(branch+receipt,"remove");
        for(const name of [...remove,...keep])await db(name,"runs",[["a",{worldBooks:["world"],script:"script"}]]);
        for(const name of [saves,account+saves])await db(name,"saves",[["slot",{
          app,id:"slot",branchId:"archived",historyRecords:["keep"],localStorageEntries:[[writing,"gone"],[receipt,"gone"],["LINE",writing]]
        }]]);
        await db(routes,"routing",[["active","active"],["calendar","calendar"],["novels",["old"]],["player","player"]]);
        const names=indexedDB.databases.bind(indexedDB);
        if(fallback)Object.defineProperty(indexedDB,"databases",{value:undefined});
        window.check=async()=>{
          const all=(await names()).map(d=>d.name);
          return {
            removed:remove.every(name=>!all.includes(name)),kept:keep.every(name=>all.includes(name)),
            clean:old.every(k=>localStorage.getItem(k)===null)&&sessionStorage.getItem(branch+receipt)===null,
            other:preserve.every(k=>localStorage.getItem(k)==="keep text"),
            stories:(await Promise.all([saves,account+saves].map(name=>db(name,"saves")))).every(([r])=>
              r.id==="slot"&&r.historyRecords[0]==="keep"&&JSON.stringify(r.localStorageEntries)===JSON.stringify([["LINE",writing]])),
            route:await db(routes,"routing"),hash:location.hash,search:location.search
          };
        };
      },{phone,fallback});
      for(let run=0;run<2;run++){
        await page.evaluate(code);
        assert.deepEqual(await page.evaluate(()=>window.check()),{
          removed:true,kept:true,clean:true,other:true,stories:true,route:["active","calendar","player"],hash:"",search:"?lineReply=keep"
        });
      }
    }finally{await browser.close()}
  });
}
