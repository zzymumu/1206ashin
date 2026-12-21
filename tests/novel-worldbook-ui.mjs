// Exercise the actual world book panel, files, IndexedDB and chapter request offline.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

const read=name=>readFileSync(new URL("../assets/"+name,import.meta.url),"utf8");
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";

const browserOnly={skip:!chromium||!existsSync(executablePath)};

async function reader(t){
  const browser=await chromium.launch({headless:true,executablePath});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:320,height:620}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>route.fulfill({contentType:"text/html",
    body:'<!doctype html><style>body{margin:0}#appWindow{display:flex;flex-direction:column;height:100dvh}</style><div id="appWindow" data-app="simulator"></div>'}));
  await page.goto("https://offline.invalid/");
  for(const file of ["novel-simulator.css","app-appearance.css"])await page.addStyleTag({content:read(file)});
  for(const name of ["line-worldbook","novel-books","novel-memory","novel-roles","chapter-jobs","novel-simulator"])
    await page.addScriptTag({content:read(name+".js").replace("window.NovelSimulator={open,close,icon}",
      "window.NovelSimulator={open,close,icon,fresh,storage}")});
  const legacy={name:"舊檔.txt",text:"月台在橋的左邊。",enabled:true};
  const history=[{scene:"她在車站門口停了下來。",choices:["取票","找地圖","問路"]}];
  await page.evaluate(async({legacy,history})=>{
    window.sent=[];
    const env={db:indexedDB,dbName:"worldbooks",configured:()=>true,visible:()=>true,
      preferences:localStorage,settings:()=>({}),post:async req=>{
        if(req.op!=="start")return {};
        sent.push(structuredClone(req.novelSimulator));
        return {error:"離線測試，保留原進度"};
      }};
    const run=NovelSimulator.fresh("","海邊車站","雨季");
    window.db=NovelSimulator.storage(env);
    window.id=(await db.save({...run,history,worldbooks:[legacy]})).id;
    window.enter=()=>NovelSimulator.open(document.querySelector("#appWindow"),env);
    NovelSimulator.boot(env);
    enter();
  },{legacy,history});
  const tap=a=>page.locator('[data-nv="'+a+'"]').first().click();
  const panel=page.locator(".nv-worldbooks");
  const field=page.locator("[data-input]");
  const openBooks=async()=>{
    assert.equal((await page.locator('[data-nv="writing"]').first().innerText()).trim(),"設定");
    await tap("writing");
    await page.locator(".nv-writing #nv-target-words").waitFor();
    assert.ok((await page.locator("[data-pen-pane] .nv-scope").innerText()).trim());
    await page.locator('.nv-writing [data-nv="worldbooks"]').click();
    await panel.waitFor();
    assert.match(await panel.locator("[data-world-pane] .nv-scope").innerText(),/新開一局|下一章|生效|新局/);
  };
  const setting=(key,i)=>panel.locator('[data-world-'+key+'="'+i+'"]');
  const ready=()=>page.locator('.nv-worldbooks:not([aria-busy="true"])').waitFor();
  const save=async()=>{
    await ready();
    await panel.locator("[data-world-done]").click();
    await page.locator(".nv-writing").waitFor({state:"hidden"});
    return page.evaluate(()=>db.get(id));
  };
  const upload=async(...files)=>{
    await panel.locator("[data-world-files]").setInputFiles(files.map(([name,text])=>
      ({name,mimeType:"text/plain",buffer:Buffer.from(text)})));
    await ready();
  };
  const send=async n=>{
    await tap("send");
    await page.waitForFunction(n=>sent.length===n,n);
    await page.locator(".nv-wait").waitFor({state:"hidden"});
    return page.evaluate(()=>sent.at(-1));
  };
  await page.locator('[data-view="library"]').waitFor();
  return {page,errors,tap,panel,field,openBooks,setting,ready,save,upload,send,legacy,history};
}

test("world book controls survive replacement and reopening without touching the draft or other books",browserOnly,async t=>{
  const {page,errors,tap,panel,field,openBooks,setting,ready,save,upload,send,legacy,history}=await reader(t);
  const draft="我先看看時刻表";
  await tap("resume");
  await field.fill(draft);
  await openBooks();
  assert.deepEqual(await setting("priority",0).evaluate(el=>[el.min,el.max,el.step]),["0","99","1"]);
  assert.equal(await setting("position",0).inputValue(),"auto");
  assert.equal(await setting("priority",0).inputValue(),"50");
  assert.equal(await setting("toggle",0).getAttribute("aria-checked"),"true");
  assert.deepEqual(await setting("position",0).locator("option").evaluateAll(rows=>rows.map(r=>r.value).sort()),
    ["afterAction","afterScript","auto","beforeAction","beforeHistory","beforeScript"]);
  const filename="不應傳給模型".repeat(6)+".txt";
  await upload([filename,"尚待更新"],["暫停.txt","DISABLED_BOOK"]);
  assert.equal(await setting("priority",1).inputValue(),"50");
  await setting("toggle",2).click();
  await ready();
  assert.equal(await setting("toggle",2).getAttribute("aria-checked"),"false");
  for(const theme of ["light","dark"]){
    await page.evaluate(value=>document.documentElement.dataset.appearance=value,theme);
    assert.ok(await panel.locator(".nv-scroll").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  for(const [index,position,priority] of [[0,"beforeScript",0],[1,"afterAction",99]]){
    await setting("position",index).selectOption(position);
    await ready();
    await setting("priority",index).fill(String(priority));
    await setting("priority",index).blur();
    await ready();
  }
  const first=await save();
  assert.equal(first.draft,draft);
  assert.deepEqual(first.history,history);
  assert.deepEqual(first.worldbooks.map(b=>[b.name,b.enabled,b.position,b.priority]).slice(0,2),
    [[legacy.name,true,"beforeScript",0],[filename,true,"afterAction",99]]);
  assert.equal(first.worldbooks[2].enabled,false);
  await page.evaluate(()=>{NovelSimulator.close();enter()});
  await tap("resume");
  assert.equal(await field.inputValue(),draft);
  await openBooks();
  assert.equal(await setting("position",1).inputValue(),"afterAction");
  assert.equal(await setting("priority",0).inputValue(),"0");
  assert.equal(await setting("priority",1).inputValue(),"99");
  assert.equal(await setting("toggle",2).getAttribute("aria-checked"),"false");
  await upload([filename,"海風是船長的暱稱。"],["暫停.txt","STILL_DISABLED"]);
  const replacement=await save();
  assert.equal(replacement.worldbooks.length,3);
  assert.equal(replacement.worldbooks.find(b=>b.name==="暫停.txt").enabled,false);
  assert.equal(await field.inputValue(),draft);
  const request=await send(1);
  assert.equal(request.action,draft);
  assert.equal(request.worldbook,undefined);
  assert.deepEqual(request.worldbookLayers.sort((a,b)=>a.priority-b.priority),[
    {text:legacy.text,position:"beforeScript",priority:0},
    {text:"海風是船長的暱稱。",position:"afterAction",priority:99}
  ]);
  assert.doesNotMatch(JSON.stringify(request),/不應傳給模型|尚待更新|STILL_DISABLED|DISABLED_BOOK|舊檔.txt/);
  await openBooks();
  for(const [i,book] of replacement.worldbooks.entries())if(book.enabled){
    await setting("toggle",i).click();
    await ready();
  }
  const off=await save();
  assert.ok(off.worldbooks.every(b=>!b.enabled));
  const clean=await send(2);
  assert.equal(clean.worldbookLayers,undefined);
  assert.equal(clean.worldbook,undefined);
  assert.doesNotMatch(JSON.stringify(clean),/船長的暱稱|月台在橋的左邊|STILL_DISABLED/);
  assert.deepEqual(errors,[]);
});

test("shelf defaults seed new manuscripts only and remain independent of later in-game edits",browserOnly,async t=>{
  const {page,errors,tap,openBooks,setting,ready,save,upload,legacy}=await reader(t);
  const old=await page.evaluate(()=>db.get(id));
  await openBooks();
  await upload(["山城.txt","霧散之前不開車。"]);
  await setting("position",0).selectOption("beforeHistory");
  await ready();
  await setting("priority",0).fill("30");
  assert.deepEqual(await save(),old);

  await page.evaluate(()=>{NovelSimulator.close();enter()});
  await tap("resume");
  await openBooks();
  assert.equal(await setting("toggle",1).count(),0);
  assert.deepEqual((await save()).worldbooks,[legacy]);
  await tap("library");
  await tap("paste");
  const script="在山城等一班沒有時刻表的公車。";
  await page.locator("[data-script]").fill(script);
  await page.locator("[data-title]").fill("山城");
  await openBooks();
  assert.equal(await setting("toggle",0).getAttribute("aria-checked"),"true");
  assert.equal(await setting("position",0).inputValue(),"beforeHistory");
  assert.equal(await setting("priority",0).inputValue(),"30");
  await setting("toggle",0).click();
  await ready();
  await save();
  assert.equal(await page.locator("[data-script]").inputValue(),script);
  await tap("save");
  await page.locator('[data-view="shelf"]').waitFor();
  const fresh=await page.evaluate(async()=>{
    const row=(await db.get()).find(b=>b.title==="山城"&&b.kind!=="original");
    return db.get(row.id);
  });
  assert.equal(fresh.worldbooks.length,1);
  assert.equal(fresh.worldbooks[0].text,"霧散之前不開車。");
  assert.equal(fresh.worldbooks[0].enabled,false);
  await tap("library");
  await openBooks();
  assert.equal(await setting("toggle",0).getAttribute("aria-checked"),"true");
  assert.equal(await setting("priority",0).inputValue(),"30");
  assert.deepEqual((await save()).worldbooks,[legacy]);
  assert.deepEqual(errors,[]);
});

test("the two settings tabs keep unsaved edits together, reject invalid priorities and cancel cleanly",browserOnly,async t=>{
  const {page,errors,tap,panel,field,openBooks,setting,save}=await reader(t);
  const before=await page.evaluate(()=>db.get(id));
  await tap("resume");
  await field.fill("先進站");
  await openBooks();
  await setting("position",0).selectOption("beforeAction");
  await tap("pen-tab");
  await page.locator("#nv-target-words").fill("1300");
  await tap("worldbooks");
  assert.equal(await setting("position",0).inputValue(),"beforeAction");
  for(const invalid of ["-1","100","999","1000","2.5",""]){
    await setting("priority",0).fill(invalid);
    await panel.locator("[data-world-done]").click();
    const warning=panel.locator('[role="alert"]:visible');
    await warning.waitFor();
    assert.match(await warning.innerText(),/0\D+99(?!\d)/);
    assert.deepEqual(await page.evaluate(()=>db.get(id)),before);
  }
  await setting("priority",0).fill("21");
  await panel.locator('[data-pen="cancel"]').click();
  assert.equal(await field.inputValue(),"先進站");
  assert.deepEqual(await page.evaluate(()=>db.get(id)),before);

  await openBooks();
  assert.equal(await setting("position",0).inputValue(),"auto");
  assert.equal(await setting("priority",0).inputValue(),"50");
  await tap("pen-tab");
  assert.notEqual(await page.locator("#nv-target-words").inputValue(),"1300");
  await page.locator("#nv-target-words").fill("1400");
  await tap("worldbooks");
  await setting("priority",0).fill("23");
  const saved=await save();
  assert.equal(saved.writing.words,1400);
  assert.equal(saved.worldbooks[0].priority,23);
  assert.equal(saved.draft,"先進站");
  assert.deepEqual(errors,[]);
});
