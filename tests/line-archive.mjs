// Exercise actual browser transactions on an isolated test origin.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
import {test} from "node:test";
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const game=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8").match(/data-phone="(\d+)"/)[1];
const options={headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']};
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
