// Two independent Web Storage and IndexedDB environments, no real user records.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {existsSync,readFileSync} from "node:fs";
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const phone=read("index.html").match(/data-phone="(1128|1206)"/)[1],app=phone==="1128"?"1128hbd":"1206ashin";
const scripts=["story-phone","phone-backup","novel-books","novel-roles","novel-memory","novel-simulator"]
  .map(n=>"<script>"+read("assets/"+n+".js").replace("window.NovelSimulator={open,close,icon}","window.NovelSimulator={open,close,icon,storage}")+"</script>").join("");
const body='<html data-phone="'+phone+'"><meta charset="utf-8"><body>'+scripts+'<script>'+
  'window.env={db:StoryPhone.indexedDB,dbName:"'+app+'-novel-simulator-v1",preferences:StoryPhone.localStorage};'+
  'window.booksDb=NovelSimulator.storage(env);PhoneBackup.bind(task=>task());'+
  'if(PhoneBackup.recovering)PhoneBackup.resume();else window.loaded=true;</script></body></html>';
test("v1 and v2 encrypted backups restore original scripts and exact saved chapters on another phone, including into a v2 library",{
  skip:!chromium||!existsSync(executablePath)
},async()=>{
  const browser=await chromium.launch({executablePath,headless:true});
  const errors=[];
  async function device(id){
    const page=await browser.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(({app,id})=>{
      window.localStorage.setItem(app+":role-guest-v2",id);
      window.localStorage.setItem(app+":role-guest-v2/original","guest:"+id);
    },{app,id});
    await page.route("**/*",r=>r.fulfill({contentType:"text/html; charset=utf-8",body}));
    await page.goto("https://offline.invalid/");
    await page.waitForFunction(()=>window.loaded);
    return page;
  }
  async function backup(page){
    return page.evaluate(async phone=>{
      const {blob,summary}=await PhoneBackup.create({phone,password:"0520"});
      return {bytes:Array.from(new Uint8Array(await blob.arrayBuffer())),counts:summary.counts};
    },phone);
  }
  async function restore(page,{bytes}){
    await page.evaluate(async ({phone,bytes})=>{
      const file=new File([new Uint8Array(bytes)],"local.phonebackup");
      const backup=await PhoneBackup.inspect({phone,file,password:"0520"});
      await PhoneBackup.restore({phone,backup});
    },{phone,bytes});
    await page.reload();
    await page.waitForFunction(()=>window.loaded||document.querySelector("section button"));
    assert.equal(await page.evaluate(()=>window.loaded||document.body.innerText),true);
    assert.equal(await page.evaluate(()=>PhoneBackup.restored()),true);
  }
  async function state(page){
    return page.evaluate(async()=>{
      const rows=await booksDb.get(),originals=[];
      for(const row of rows)if(row.kind==="original")originals.push(await booksDb.original(row.id));
      return {runs:rows.filter(r=>r.kind!=="original").map(r=>r.id).sort(),
        originals:originals.map(r=>r.script).sort(),run:await booksDb.get("one")};
    });
  }
  try{
    const from=await device("alpha"),to=await device("bravo");
    const run={id:"one",title:"渡口",script:"渡船只在夜間開船。",rev:5,player:"旅人",book:"",
      notes:"guest:alpha",draft:"繼續問船長",updated:123,history:[{scene:"船還沒開。",summary:"他在等信。",choices:["等"]}]};
    await from.evaluate(item=>new Promise((resolve,reject)=>{
      const req=env.db.open(env.dbName,1);
      req.onupgradeneeded=()=>{
        const db=req.result;
        const runs=db.createObjectStore("runs",{keyPath:"id"}),shelf=db.createObjectStore("shelf",{keyPath:"id"});
        for(const id of ["one","two"]){
          runs.add({...item,id});
          shelf.add({id,title:item.title,rev:item.rev,updated:item.updated});
        }
      };
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{req.result.close();resolve()};
    }),run);
    const v1=await backup(from);
    assert.equal(v1.counts["劇本殺存檔"],2);
    assert.deepEqual(await to.evaluate(()=>booksDb.get()),[]);
    const expected={runs:["one","two"],originals:[run.script],run};
    assert.deepEqual(await state(from),expected);
    await restore(to,v1);
    assert.deepEqual(await state(to),expected);
    const extra="這一份原稿未曾開局，主角還未出門。";
    await from.evaluate(script=>booksDb.collectOriginal({title:"渡口",script}),extra);
    assert.deepEqual(await state(to),expected);
    const v2=await backup(from);
    assert.equal(v2.counts["劇本殺原稿"],2);
    await restore(to,v2);
    const all={...expected,originals:[run.script,extra].sort()};
    assert.deepEqual(await state(to),all);
    // The byTitle index also has to work after importing the backup.
    await to.evaluate(script=>booksDb.collectOriginal({title:"渡口",script}),extra);
    assert.deepEqual(await state(to),all);
    const rejected=await to.evaluate(async()=>{
      const saved=await booksDb.get("one");
      const next=await booksDb.save({...saved,chapterAction:{requestId:"reader-2"}});
      try{await booksDb.save({...next,draft:"過期的結果"},false,{requestId:"reader-1"});return false}
      catch{return (await booksDb.get("one")).draft===saved.draft}
    });
    assert.ok(rejected);
    assert.deepEqual(await state(from),all);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
