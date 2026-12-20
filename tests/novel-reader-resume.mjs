// Local Chromium and IndexedDB, with the real reader and an offline chapter queue.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const read=name=>readFileSync(new URL("../assets/"+name,import.meta.url),"utf8");
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
test("reader restores only the matching unsent turn and never overwrites a background result",{
  skip:!chromium||!existsSync(executablePath)
},async()=>{
  const browser=await chromium.launch({headless:true,executablePath});
  try{
    const page=await browser.newPage({viewport:{width:393,height:852}});
    await page.route("**/*",r=>r.fulfill({contentType:"text/html",
      body:'<div id="host" style="display:flex;flex-direction:column;height:830px"></div>'}));
    await page.goto("https://offline.invalid/");
    await page.addStyleTag({content:read("novel-simulator.css")});
    for(const file of ["novel-books","novel-memory","novel-roles","chapter-jobs","novel-simulator"])
      await page.addScriptTag({content:read(file+".js").replace("window.NovelSimulator={open,close,icon}",
        "window.NovelSimulator={open,close,icon,fresh,storage}")});
    await page.evaluate(async()=>{
      window.StoryPhone={id:"one",accountAtLaunch:()=>window.account};
      const env={db:indexedDB,dbName:"book",configured:()=>true,visible:()=>true,preferences:localStorage,
        settings:()=>({}),home:()=>NovelSimulator.close(),
        post:async req=>{
          if(req.op!=="start")return {};
          window.action=req.novelSimulator.action;
          return new Promise(resolve=>{window.finish=resolve});
        }};
      const run=NovelSimulator.fresh("marriage");
      run.history=[{scene:"她在街角等人。",choices:["等他"]},{
        scene:Array.from({length:44},(_,i)=>i+"。她把杯子放下，轉向街角走來的少年。").join("\n"),
        progress:{step:"free",place:"街角",when:"傍晚"},choices:["問他去哪裡","看信","打電話"]
      }];
      window.db=NovelSimulator.storage(env);
      window.runId=(await db.save(run)).id;
      window.enter=(who="A")=>{
        window.account=who;
        NovelSimulator.open(document.querySelector("#host"),env);
      };
      NovelSimulator.boot(env);
      enter();
    });
    const press=action=>page.locator('[data-nv="'+action+'"]').first().dispatchEvent("click");
    const state=async()=>{
      await page.waitForSelector('[data-view="reader"] [data-input]');
      return page.evaluate(()=>({top:document.querySelector(".nv-scroll").scrollTop,
        draft:document.querySelector("[data-input]").value,
        picks:[...document.querySelectorAll(".nv-picked")].map(el=>el.dataset.value)}));
    };
    const blank={top:0,draft:"",picks:[]};
    await press("resume");await press("choose");
    await page.locator("[data-input]").fill("我問他那封信是不是寄給我的？");
    await page.locator(".nv-scroll").evaluate(el=>{el.scrollTop=el.scrollHeight-800});
    const mark=await state();
    assert(mark.top>0);assert.deepEqual(mark.picks,["0"]);
    await press("library");await press("resume");
    assert.deepEqual(await state(),mark);
    await page.evaluate(()=>{NovelSimulator.close();enter("B")});
    await press("resume");assert.deepEqual(await state(),blank);
    await page.evaluate(()=>{NovelSimulator.close();enter()});
    await press("resume");assert.deepEqual(await state(),mark);
    assert.deepEqual(await page.evaluate(async()=>{
      const {rev,draft}=await db.get(runId);
      return [rev,draft,localStorage.length,sessionStorage.length];
    }),[1,"",0,0]);

    // A failed jump, rewrite, or ordinary retry must not eat a selected
    // action or put its text into the editable draft a second time.
    const failed=async()=>{
      await page.waitForFunction(()=>window.finish);
      await page.evaluate(()=>{
        finish({state:"ready",body:{error:"離線測試失敗，請重試"}});
        window.finish=null;
      });
      await page.waitForSelector(".nv-alert:not([hidden])");
      assert.deepEqual(await state(),mark);
    };
    await press("advance");
    await page.locator("#nv-destination").fill("隔天出發前");
    await page.locator('[data-tempo="apply"]').dispatchEvent("click");
    await failed();
    await press("rewrite");await failed();
    await press("send");await failed();
    assert.equal(await page.evaluate(()=>action),"問他去哪裡；"+mark.draft);

    // A rewrite remains a preview until adopted.
    await press("rewrite");await page.waitForFunction(()=>window.finish);
    await page.evaluate(()=>{
      Object.defineProperty(document,"hidden",{value:true,configurable:true});
      finish({state:"ready",body:{chapter:{
        scene:"車鈴響了。靠近馬路的裁縫鋪前停了一輛藍色單車，少年從車籃拿出摺好的信紙，往店裡探了探頭。櫃檯後的小學徒伸手指著門旁的告示。",
        choices:["讀告示","問路","等一會"]
      }}});
      window.finish=null;
    });
    await page.waitForSelector('[data-view="versions"]');
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))});
    await press("keep");assert.deepEqual(await state(),mark);
    assert.equal(await page.evaluate(()=>!!NovelJobs.byRun(runId)),false);
    await press("library");await press("resume");
    assert.deepEqual(await state(),mark);

    // Returning to a failed background jump must restore the original
    // chapter, selection, free text and destination, without resubmitting.
    await press("advance");
    await page.locator("#nv-destination").fill("隔天中午的月台");
    await page.locator('[data-tempo="apply"]').dispatchEvent("click");
    await page.waitForFunction(()=>window.finish);
    await press("background");
    await page.evaluate(()=>{
      finish({state:"ready",body:{error:"背景快轉失敗"}});
      window.finish=null;
    });
    await page.waitForFunction(()=>NovelJobs.byRun(runId)?.done);
    await page.evaluate(()=>enter());await press("resume");
    await page.waitForSelector(".nv-alert:not([hidden])");
    assert.deepEqual(await state(),mark);
    await press("advance");
    assert.equal(await page.locator("#nv-destination").inputValue(),"隔天中午的月台");
    await page.locator('[data-tempo="cancel"]').first().dispatchEvent("click");
    await press("send");await page.waitForFunction(()=>window.finish);
    assert.equal(await page.evaluate(()=>action),"問他去哪裡；"+mark.draft);
    await press("background");
    await page.evaluate(()=>finish({state:"ready",body:{chapter:{
      scene:"少年停在路邊，翻過手裡那只信封。妳看見背面有一枚小小的郵戳，印著故鄉的舊路名。他指著信封角落那行字，問妳還認不認得這座郵局。",
      choices:["仔細看信","問地址","點頭"]
    }}}));
    await page.waitForFunction(()=>NovelJobs.byRun(runId)?.done);
    await page.evaluate(()=>{window.finish=null});
    await page.evaluate(()=>enter());await press("resume");
    await page.waitForFunction(()=>!NovelJobs.byRun(runId));
    assert.deepEqual(await state(),blank);
    assert.equal(await page.evaluate(async()=>(await db.get(runId)).history.length),3);

    // A different save at the same chapter, or a new revision after a
    // rewrite in another tab, must not inherit the player's old response.
    await page.locator("[data-input]").fill("舊版本的回信");
    await press("rewrite");await page.waitForFunction(()=>window.finish);
    await page.evaluate(()=>{
      finish({state:"ready",body:{chapter:{
        scene:"屋外的雨停了，裁縫師用長尺指了指巷子盡頭。那裡有一間賣傘的小店，門前已經排了十幾個人，都是來等修傘師傅的。",
        choices:["進小店","問路","等一會"]
      }}});
      window.finish=null;
    });
    await press("adopt");
    await page.waitForSelector('[data-view="reader"] [data-input]');
    assert.deepEqual(await state(),blank);

    await press("rewrite");await page.waitForFunction(()=>window.finish);
    await page.evaluate(()=>{
      finish({state:"ready",body:{chapter:{
        scene:"收音機裡傳來老式唱片的雜音，老闆從櫃台後抬頭，慢慢把雨衣的帽沿往上推了一點，正好讓妳看清那道熟悉的疤痕。",
        choices:["詢問往事","開門","揮手"]
      }}});
      window.finish=null;
    });
    await press("keep");
    await page.locator("[data-input]").fill("問他是否記得那封信");
    await press("send");await page.waitForFunction(()=>window.finish);
    await page.evaluate(()=>{
      finish({state:"ready",body:{error:"未取得章節"}});
      window.finish=null;
    });
    await page.waitForSelector(".nv-alert:not([hidden])");
    await page.locator("[data-input]").fill("這封信不帶去別的分支");
    await press("journal");await press("read");await press("fork");
    assert.deepEqual(await state(),blank);
    assert.deepEqual(await page.evaluate(async()=>{
      const old=await db.get(runId),row=(await db.get()).find(t=>t.id!==runId);
      const fork=await db.get(row.id);
      return [!!old.chapterCandidate,!!old.receivedChapter,!!old.chapterAction,
        fork.history.length,!!fork.chapterCandidate,!!fork.receivedChapter,!!fork.chapterAction,!!fork.draftPicks?.length];
    }),[true,true,true,1,false,false,false,false]);
    await page.evaluate(async()=>{
      NovelSimulator.close();
      const run=await db.get(runId);
      run.history.at(-1).scene="換一個角度，信裡另有隱情。";
      // Simulate another tab adopting a rewrite of this very chapter.
      run.draft="";run.draftPicks=[];delete run.chapterAction;delete run.chapterCandidate;
      await db.save(run);
      enter();
    });
    await press("resume");assert.deepEqual(await state(),blank);
    assert.match(await page.locator("article").innerText(),/另有隱情/);

    // An edit in another tab replaces this very chapter while the stale
    // answer is in flight. Both the displayed scene and actions must reload.
    await page.locator("[data-input]").fill("追查信封");
    await press("send");await page.waitForFunction(()=>window.finish);
    await page.evaluate(async()=>{
      const latest=await db.get(runId);
      latest.history[latest.history.length-1]={
        scene:"窗外有個人正在敲玻璃。",choices:["敲回去","拉上窗簾","打開窗戶"],
        progress:{step:"free",place:"屋內",when:"晚上"}
      };
      latest.draft="先開燈";latest.draftPicks=["敲回去"];
      delete latest.chapterAction;
      await db.save(latest);
      finish({state:"ready",body:{chapter:{scene:"這是過期回覆"}}});
      window.finish=null;
    });
    await page.waitForSelector(".nv-alert:not([hidden])");
    assert.match(await page.locator("article").innerText(),/正在敲玻璃/);
    assert.match(await page.locator(".nv-choice").first().innerText(),/敲回去/);
    assert.deepEqual(await state(),{top:0,draft:"先開燈",picks:["0"]});
    await press("send");await page.waitForFunction(()=>window.finish);
    assert.equal(await page.evaluate(()=>action),"敲回去；先開燈");
    await press("stop");
  }finally{await browser.close()}
});
