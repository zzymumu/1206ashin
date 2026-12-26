// Exercise actual browser transactions on an isolated test origin.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
import {test} from "node:test";
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const game=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8").match(/data-phone="(\d+)"/)[1];
const options={headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']};
async function run(browser,g) {
 const c=await browser.newContext({serviceWorkers:'block'}), p=await c.newPage();
 const app=g==='1128'?'1128hbd':'1206ashin',meta=app+'_line_meta_v2'+(g==='1128'?'':'::story::default');
 const src=fs.readFileSync(new URL('../assets/line-archive.js',import.meta.url),'utf8');
 await c.route('**/*',r=>r.fulfill({body:'<script>'+src+'</script>',contentType:'text/html;charset=utf-8'}));
 p.setDefaultTimeout(90000);
 await p.goto('https://fixture.test/');
 const ok=await p.evaluate(async({app,meta})=>{
   const s=window.localStorage;
   const old=JSON.stringify({avatar:'x'.repeat(810000),memories:[{text:'山頂的日出'}]});
   s.setItem(meta,old);
   s.setItem('other','別人的資料');
   let quota=false;
   try{for(let n=0;n<100;n++)s.setItem('filler'+n,'x'.repeat(90000))}catch(e){quota=e.name==='QuotaExceededError'}
   const proto=IDBObjectStore.prototype,put=proto.put;
   proto.put=function(){throw new DOMException('test','QuotaExceededError')};
   const a=LineArchive.create(app,s,window.indexedDB);
   await a.ready;
   const failure=await a.flush().then(()=>false,e=>e.message.includes('空間不足'));
   if(!failure||s.getItem(meta)!==old||a.storage.getItem(meta)!==old)throw Error(JSON.stringify({failure,warn:a.warning,raw:s.getItem(meta)?.length,read:a.storage.getItem(meta)?.length,old:old.length}));
   proto.put=put;
   const b=LineArchive.create(app,s,window.indexedDB); await b.ready;
   const clean=s.getItem(meta)===null&&b.storage.getItem(meta)===old;
   const x=LineArchive.create(app,s,window.indexedDB);await x.ready;
   const value=JSON.stringify({memories:Array.from({length:16000},(_,i)=>({text:i+'ab'.repeat(201)}))});
   b.storage.setItem(meta,value);await b.flush();
   const large=b.storage.getItem(meta)===value;
   x.storage.setItem(meta,'outdated');
   const stale=await x.flush().then(()=>false,e=>e.message.includes('另一個分頁'));
   proto.put=function(){throw new DOMException('test','QuotaExceededError')};
   b.storage.setItem(meta,'new');
   const rolledBack=await b.flush().then(()=>false,()=>b.storage.getItem(meta)===value);
   proto.put=put;
   if(s.getItem('other')!=='別人的資料')throw Error('unrelated data changed');
   return {quota,failure,clean,large,stale,rolledBack};
 },{app,meta});
 assert.deepEqual(ok,{quota:true,failure:true,clean:true,large:true,stale:true,rolledBack:true});
 await p.reload();
 const n=await p.evaluate(async({app,meta})=>{
   const a=LineArchive.create(app,localStorage,indexedDB);await a.ready;
   const n=JSON.parse(a.storage.getItem(meta)).memories.length;
   a.storage.removeItem(meta);await a.flush();
   const b=LineArchive.create(app,localStorage,indexedDB);await b.ready;
   if(b.storage.getItem(meta)!==null)throw Error('deleted data returned');
   return n;
 },{app,meta});
 assert.equal(n,16000); await c.close()
}
test("LINE keeps the old copy on quota failure, restores large saves, rejects stale writes and commits deletions",
  {skip:!chromium||!fs.existsSync(options.executablePath)},async()=>{
    const browser=await chromium.launch(options);
    try{await run(browser,game)}finally{await browser.close()}
  });

// This test also runs without player data or a network connection. Both
// releases share the origin. Only the older one writes to raw localStorage.
async function startupCases({app,meta}){
  const raw=window.localStorage,db=window.indexedDB;
  const data=text=>JSON.stringify({memories:[{text}]});
  const launch=async(factory=db)=>{
    const a=LineArchive.create(app,raw,factory);
    await a.ready;
    return a;
  };
  function check(condition,why){if(!condition)throw Error(why)}
  const secondary="phone-v1/"+app+"/@account/player%3Ab/"+app+"_line_meta_v2::story::trip";
  const sibling="1128hbd_line_meta_v2";
  const room=app+":role-friends:v2:player:a:chen::call-history/room1";
  const recall=app+":role-friends:v2:player:a:chen::call-history/recall-v1/dm/chen";
  const copies=new Map([
    [meta,data("archive")],[room,'[{"text":"room"}]'],[recall,'{"v":1,"packs":[]}'],
    [secondary,data("second account, other story")]
  ]);
  raw.setItem(sibling,"sibling");
  for(const [k,v] of copies)raw.setItem(k,v);
  const initial=await launch();
  for(const [k,v] of copies){
    check(initial.storage.getItem(k)===v&&raw.getItem(k)===null,"first migration");
    raw.setItem(k,k===room?"[]":data("older local copy"));
  }
  const current=await launch(),stale=await launch();
  check(!current.warning,"do not report a different player's unread copy");
  for(const [k,v] of copies){
    check(current.storage.getItem(k)===v,"wrong archive version");
    check(current.storage.keys().filter(x=>x===k).length===1,"duplicate key");
    check(raw.getItem(k)===(k===room?"[]":data("older local copy")),"legacy copy lost");
  }
  check(current.warning.includes("未合併"),"no warning about divergent data");
  current.storage.setItem(meta,data("after recovery"));await current.flush();
  stale.storage.setItem(meta,data("stale tab"));
  check(await stale.flush().then(()=>false,()=>true),"stale page overwrote IDB");
  const again=await launch();
  check(again.storage.getItem(meta)===data("after recovery"),"failed to reload");
  check(raw.getItem(meta)===data("older local copy"),"save changed older copy");
  raw.setItem(meta,data("old tab changed again"));
  again.storage.setItem(meta,data("must not commit"));
  check(await again.flush().then(()=>false,()=>true),"stale page overwrote local edit");
  const next=await launch();
  check(next.storage.getItem(meta)===data("after recovery"),"rollback failed");
  check(raw.getItem(meta)===data("old tab changed again"),"lost concurrent local edit");
  next.storage.removeItem(room);await next.flush();
  check((await launch()).storage.getItem(room)===null,"deleted room returned");
  check(raw.getItem(sibling)==="sibling","1128 changed");
  let opens=0;
  const flaky={open(...args){
    if(!opens++)throw new DOMException("temporary","UnknownError");
    return db.open(...args);
  }};
  check((await launch(flaky)).storage.getItem(meta)===data("after recovery")&&opens===2,"transient open failure");
  const denied={open(){throw new DOMException("access denied","SecurityError")}};
  check(await launch(denied).then(()=>false,e=>e.name==="SecurityError"),"unreadable DB started empty");
  const broken=await launch();
  broken.storage.setItem(meta,"{");await broken.flush();
  check(await launch().then(()=>false,e=>e.name==="ArchiveRecordError"),"unreadable archive won conflict");
  check(raw.getItem(meta)===data("old tab changed again"),"lost fallback after invalid record");
  return true;
}
test("1206 startup preserves divergent legacy copies, retries temporary failures and rejects stale writes",
  {skip:game!=="1206"||!chromium||!fs.existsSync(options.executablePath)},async()=>{
    const browser=await chromium.launch(options);
    try{
      const page=await browser.newPage({serviceWorkers:"block"});
      const src=fs.readFileSync(new URL("../assets/line-archive.js",import.meta.url),"utf8");
      await page.route("**/*",r=>r.fulfill({body:"<script>"+src+"</script>",contentType:"text/html;charset=utf-8"}));
      await page.goto("https://fixture.test/");
      assert.equal(await page.evaluate(startupCases,{app:"1206ashin",meta:"1206ashin_line_meta_v2::story::default"}),true);
    }finally{await browser.close()}
  });

test("Home Screen launch waits for visibility before retrying, and never starts empty after a failed open",async()=>{
  const doc=Object.assign(new EventTarget(),{hidden:true});
  const win={navigator:{standalone:true},addEventListener(){}};
  const src=fs.readFileSync(new URL("../assets/line-archive.js",import.meta.url),"utf8");
  Function("window","document",src)(win,doc);
  const raw={getItem:()=>null,setItem(){assert.fail("unexpected write")},removeItem(){assert.fail("unexpected delete")}};
  const resume=()=>{doc.hidden=false;doc.dispatchEvent(new Event("visibilitychange"))};
  let opens=0;
  const archive=win.LineArchive.create("1206ashin",raw,{open(){
    opens++;
    if(opens===1){
      doc.hidden=true;
      throw new DOMException("temporary failure","UnknownError");
    }
    throw new DOMException("unavailable","SecurityError");
  }});
  assert.equal(opens,0);
  resume();
  await new Promise(resolve=>setTimeout(resolve,420));
  assert.equal(opens,1);
  resume();
  await assert.rejects(archive.ready,{name:"SecurityError"});
  assert.equal(opens,2);
  await assert.rejects(archive.flush(),{name:"SecurityError"});
});

test("missing archive requires confirmation, preserves other data and rechecks for a returning database",
  {skip:!chromium||!fs.existsSync(options.executablePath)},async()=>{
    const browser=await chromium.launch(options);
    const file=path=>fs.readFileSync(new URL("../"+path,import.meta.url),"utf8");
    const html=file("index.html");
    const start=html.indexOf("(async function(){\n  if(window.StoryPhone?.ready");
    const end=html.indexOf("  parsed.then(()=>phoneDOM.dispatchEvent",start);
    assert.ok(start>=0&&end>start);
    const doc='<html data-phone="1206"><meta charset="utf-8">'+
      ["line-archive","story-phone","phone-backup"].map(name=>'<script>'+file("assets/"+name+".js")+'</script>').join("")+
      '<body><script>'+html.slice(start,end)+'document.body.textContent="ready";})();</script></body></html>';
    const marker="phone-v1/1206ashin/@line-archive",db="1206ashin-line-archive-v1";
    const meta="1206ashin_line_meta_v2::story::default",value='{"memories":[{"text":"local"}]}';
    const saved={[marker]:"1","1128hbd_line_meta_v2":"keep","1206ashin_player_api_v1":"existing"};
    try{
      for(const mode of ["create","returned","restore","changed"]){
        const context=await browser.newContext({serviceWorkers:"block"});
        const page=await context.newPage();
        page.setDefaultTimeout(5000);
        await page.route("**/*",r=>r.fulfill({body:r.request().url().endsWith("/game")?doc:"seed",contentType:"text/html;charset=utf-8"}));
        await page.goto("https://fixture.test/seed");
        await page.evaluate(keys=>Object.assign(window.localStorage,keys),saved);
        await page.goto("https://fixture.test/game");
        const button=page.getByRole("button",{name:"重建 LINE 記憶庫"});
        const missing=()=>page.evaluate(async name=>!(await window.indexedDB.databases()).some(d=>d.name===name),db);
        await button.waitFor();
        assert.ok(await missing());
        page.once("dialog",d=>d.dismiss());
        await button.click();
        assert.ok(await missing());
        assert.ok(await button.isEnabled());
        if(mode==="returned"){
          await page.evaluate(({db,meta,value})=>new Promise((yes,no)=>{
            const req=window.indexedDB.open(db,1);
            req.onupgradeneeded=()=>req.result.createObjectStore("records").put(value,meta);
            req.onsuccess=()=>{req.result.close();yes()};
            req.onerror=()=>no(req.error);
          }),{db,meta,value});
        }
        if(mode==="restore"||mode==="changed"){
          await page.evaluate(key=>window.localStorage.setItem(key,"changed"),mode==="restore"?"phone-restore/1206":marker);
          page.once("dialog",d=>d.accept());
          await button.click();
          await page.getByRole("status").filter({hasText:"請關閉其他 1206 分頁後重試"}).waitFor();
          assert.ok(await missing());
        }else{
          page.once("dialog",d=>d.accept());
          await button.click();
          await page.getByText("ready",{exact:true}).waitFor();
          assert.equal(await page.evaluate(key=>StoryPhone.physicalStorage.getItem(key),meta),mode==="returned"?value:null);
          assert.deepEqual(await page.evaluate(()=>({...window.localStorage})),saved);
          if(mode==="create"){
            await page.evaluate(async({meta,value})=>{
              StoryPhone.physicalStorage.setItem(meta,value);
              await StoryPhone.flush();
            },{meta,value});
            await page.reload();
            await page.getByText("ready",{exact:true}).waitFor();
            assert.equal(await page.evaluate(key=>StoryPhone.physicalStorage.getItem(key),meta),value);
          }
        }
        await context.close();
      }
    }finally{await browser.close()}
  });
