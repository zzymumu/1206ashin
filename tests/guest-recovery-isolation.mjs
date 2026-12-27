// Each case gets a fresh, offline origin with the real StoryPhone, LINE
// archive and shared history database. No production data or network is used.
import {createRequire} from "node:module";
import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const read=file=>fs.readFileSync(new URL("../"+file,import.meta.url),"utf8");
const game=read("index.html").match(/data-phone="(1128|1206)"/)[1];
const app=game==="1128"?"1128hbd":"1206ashin";
const scripts=["line-archive","story-phone","guest-recovery"].map(name=>read("assets/"+name+".js"));

async function seed({app,mode}){
  const multi=app==="1206ashin",hero=multi?"chen":"monster",base=multi?"default":"main";
  const other=multi?"1128hbd":"1206ashin",key=app+":role-guest-v2";
  const guest=()=>"guest:"+crypto.randomUUID(),owner=guest(),second=guest();
  const login=app+"_player_social_v1",stamp=Date.now()-120000;
  const profile={id:mode==="first"?"first":"new",displayName:"小雨",createdAt:stamp};
  const raw=window.localStorage;
  raw.setItem(login,JSON.stringify({token:"fixture",profile}));
  raw.setItem(key+"/first-player","player:first");
  raw.setItem(key+"/original",mode==="original"?owner:guest());
  if(mode==="active")raw.setItem(key,owner.slice(6));
  if(mode==="upgraded")raw.setItem(key+"/continued-v1","done");
  if(mode==="otherPending")raw.setItem(key+"/continued-v1","player:other");
  if(mode==="restore")raw.setItem("phone-restore/"+(multi?"1206":"1128"),"pending");
  if(mode==="bound"||mode==="linked")
    raw.setItem(key+"/linked-players",JSON.stringify(mode==="bound"?{"player:other":owner}:{"player:new":second}));
  const prefix=(project,id)=>"phone-v1/"+project+"/@account/"+encodeURIComponent(id)+"/";
  function meta(project,id){
    const name=project+"_line_meta_v2"+(project==="1206ashin"?"::story::default":"");
    const different=mode==="name"||mode==="unique"&&id===second;
    const value={displayName:different?"小晴":"小雨",memories:[],chats:{},avatar:"excluded"};
    if(mode==="empty")value.chats[hero]={messages:rows};
    raw.setItem(prefix(project,id)+name,JSON.stringify(value));
  }
  if(mode==="reset"||mode==="resetTarget")raw.setItem(prefix(app,mode==="reset"?owner:"player:new")+(multi?
    "1206ashin-story-memory-reset-at-v1::story::default":"1128hbd_story_memory_reset_at_v1"),String(stamp-1000));
  if(mode==="claimed")raw.setItem("local-fixed-claims-v1/"+app+"/"+base+"/"+(multi?"ashin":hero),
    JSON.stringify([{source:owner,owner:"player:other",until:stamp}]));
  const first="我想帶那台藍色的底片相機去海邊拍日落";
  const last="我們下次在老火車站旁邊那間麵包店碰面";
  const row=(roleOwner,content,offset,role="user")=>({
    roleOwner,role,content,time:stamp+offset,type:"text",id:crypto.randomUUID()
  });
  const source=mode==="otherPlayer"?"player:other":mode==="current"?"player:new":owner;
  const rows=[
    row(source,first,-80000),
    row(source,"好啊，我去找找有沒有多的底片。",-60000,"assistant"),
    row(mode==="mixed"?second:source,last,-30000)
  ];
  if(mode==="assistant")for(const r of rows)r.role="assistant";
  if(mode==="single")rows.splice(0,3,row(owner,"好啊",-50000));
  if(mode==="late")for(const r of rows)r.time+=100000;
  if(mode==="untagged")for(const r of rows)delete r.roleOwner;
  if(mode==="recalled")for(const r of rows)r.recalled=true;
  if(mode==="unsent")for(const r of rows)r.deliveryStatus="failed";
  const many=["rooms","retry","interrupted"].includes(mode);
  if(many){
    rows[0].replyTo={preview:"excluded"};
    rows.push({...row(owner,"excluded",-12000),type:"image",imageData:"excluded"});
    rows.push({...row(owner,"excluded",-10000),deliveryStatus:"failed"});
    rows.push(row(owner,"excluded",10000));
  }
  if(mode==="unique"||mode==="ambiguous"){
    rows.push(row(second,"excluded",-70000),row(second,"excluded",-40000));
  }
  rows.push(row("player:first","excluded",-90000),row("player:new","excluded",30000));
  rows.sort((a,b)=>a.time-b.time);
  if(mode==="absent")return;
  meta(mode==="foreignMeta"?other:app,owner);
  if(["unique","ambiguous","mixed"].includes(mode))meta(app,second);
  if(mode==="missing")return;
  const project=mode==="foreignDB"?other:app;
  await new Promise((resolve,reject)=>{
    const req=window.indexedDB.open(project+"-line-history",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("chats",{keyPath:"id"});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction("chats","readwrite");
      const store=tx.objectStore("chats");
      store.add({id:hero,messages:mode==="empty"?[]:rows,updatedAt:rows.at(-1).time,unreadCount:2,otherData:"keep"});
      if(many){
        for(const id of [multi?"monster":"ashin","stone","guanyou"])
          store.add({id,messages:[row(owner,"今天還好嗎"+id,-40000)]});
        store.add({id:"masa",messages:[row(owner,"下個月還會來嗎",-42000),row(second,"excluded",-39000)]});
        store.add({id:"mayday-group",messages:[row(owner,"大家一起吃火鍋好不好",-35000),
          {...row(owner,"我贊成",-30000,"assistant"),speakerId:"ashin"}]});
      }
      tx.onabort=()=>reject(tx.error);
      tx.oncomplete=()=>{db.close();resolve()};
    };
  });
}

async function verify({app,mode}){
  const phone=window.StoryPhone,db=window.indexedDB,raw=window.localStorage;
  await phone.ready;
  const login=app+"_player_social_v1",saved=JSON.parse(raw.getItem(login));
  const session=()=>mode==="stale"?{...saved,token:"different"}:saved;
  const marker=()=>raw.getItem(app+":role-guest-v2/continued-v1");
  const name=app+"-line-history",nativeOpen=db.open.bind(db);
  const nativeTx=IDBDatabase.prototype.transaction;
  const nativePut=IDBObjectStore.prototype.put;
  const stats={connections:0,transactions:0,writes:0,destination:0,contacts:[]};
  function connect(){
    return new Promise((resolve,reject)=>{
      const req=nativeOpen(name);
      req.onupgradeneeded=()=>req.transaction.abort();
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function snapshot(){
    if(!(await db.databases()).some(d=>d.name===name))return null;
    const conn=await connect();
    try{
      return await new Promise((resolve,reject)=>{
        const req=nativeTx.call(conn,"chats","readonly").objectStore("chats").getAll();
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>resolve(req.result);
      });
    }finally{conn.close()}
  }
  const before=await snapshot();
  let fail=true;
  db.open=function(name,...args){
    if(name.endsWith("-line-history"))stats.connections++;
    return nativeOpen(name,...args);
  };
  IDBDatabase.prototype.transaction=function(...args){
    if(this.name.endsWith("-line-history"))stats.transactions++;
    return nativeTx.apply(this,args);
  };
  IDBObjectStore.prototype.put=function(...args){
    if(this.name==="chats"&&this.transaction.db.name.endsWith("-line-history")){
      stats.writes++;
      if(mode==="retry"&&fail&&stats.writes===2)
        throw new DOMException("simulated failure after first queued room","QuotaExceededError");
    }
    return nativePut.apply(this,args);
  };
  const connections=[];
  async function open(){
    stats.destination++;
    const conn=await connect();
    connections.push(conn);
    if(mode==="race")raw.setItem(login,JSON.stringify({...saved,token:"different"}));
    return conn;
  }
  function contacts(ids){
    stats.contacts.push(ids);
    if(mode==="interrupted"&&fail)throw new Error("interrupted after commit");
  }
  async function run(){
    try{return await window.GuestRecovery.recover({app,phone,session,open,fallback:()=>[],contacts})}
    catch(e){
      if(["TypeError","ReferenceError","SyntaxError"].includes(e.name))throw e;
      return null;
    }
  }
  let failure;
  if(mode==="retry"||mode==="interrupted"){
    const result=await run();
    failure={accepted:!!result,marker:marker(),rows:await snapshot(),stats:structuredClone(stats)};
    fail=false;
  }
  const result=await run(),after=await snapshot(),first=structuredClone(stats);
  const second=await run();
  for(const conn of connections)conn.close();
  return {accepted:!!result,count:result?.count,marker:marker(),failure,first,before,after,
    repeat:{accepted:!!second,stats,rows:await snapshot()}};
}

test("one-time guest recovery preserves active conversations and other owners",{
  skip:!chromium||!fs.existsSync(executablePath)
},async t=>{
  const browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  try{
    const page=await browser.newPage({serviceWorkers:"block"}),requests=[],dialogs=[];
    page.on("dialog",dialog=>{dialogs.push(dialog.type());return dialog.dismiss()});
    await page.route("**/*",route=>{
      const req=route.request();
      if(req.isNavigationRequest())return route.fulfill({contentType:"text/html",body:'<html data-phone="'+game+'"><body></body></html>'});
      requests.push(req.resourceType());
      return route.abort();
    });
    const counts={normal:3,unique:3,single:1,rooms:9,retry:9,interrupted:9};
    const cases={
      normal:"one matching guest",unique:"only one guest shares the nickname",single:"a single sent text is enough",
      rooms:"copy all six rooms and drop unrelated fields",
      retry:"failure in the second room rolls back the first and allows retry",
      interrupted:"retry after an interruption after commit makes no duplicate copies",
      race:"login changed before writing",upgraded:"completed upgrade skips even the first scan",
      otherPending:"pending upgrade belongs to another user",
      original:"original guest",bound:"guest already linked to another player",linked:"current account already linked",
      first:"first player",stale:"stale login token",claimed:"room already claimed by another player",
      active:"still active guest",name:"different nickname",recalled:"recalled message",unsent:"failed delivery",
      restore:"backup restoration in progress",empty:"cleared chat overrides outdated fallback",
      reset:"source story reset after the two messages",resetTarget:"destination story reset",
      mixed:"messages split between two guests",ambiguous:"two matching guests",
      otherPlayer:"other player's rows",current:"current player's rows",
      late:"messages after registration",untagged:"unlabelled legacy messages",assistant:"only assistant messages",
      foreignMeta:"metadata from another project",foreignDB:"history from another project",
      missing:"no history database",absent:"no history database or candidates"
    };
    for(const [mode,name] of Object.entries(cases))await t.test(name,async()=>{
      await page.goto("https://"+mode.toLowerCase()+".test/");
      await page.evaluate(seed,{app,mode});
      for(const content of scripts)await page.addScriptTag({content});
      const {accepted,count,before,after,first,repeat,marker,failure}=await page.evaluate(verify,{app,mode});
      assert.equal(repeat.accepted,false);
      assert.deepEqual(repeat.rows,after);
      if(marker==="done")assert.deepEqual(repeat.stats,first,"completed recovery must not even scan history again");
      if(["upgraded","absent"].includes(mode)){
        assert.equal(first.connections,0);
        assert.equal(first.transactions,0);
      }
      if(!counts[mode]){
        assert.equal(accepted,false);
        assert.deepEqual(after,before);
        assert.equal(first.writes,0);
        assert.deepEqual(first.contacts,[]);
        if(mode!=="race")assert.equal(first.destination,0);
        return;
      }
      assert.equal(accepted,true);
      assert.equal(count,mode==="interrupted"?0:counts[mode]);
      assert.equal(marker,"done");
      if(failure){
        assert.equal(failure.accepted,false);
        assert.notEqual(failure.marker,"done");
        if(mode==="retry"){
          assert.equal(failure.stats.writes,2);
          assert.deepEqual(failure.stats.contacts,[]);
          assert.deepEqual(failure.rows,before);
        }else assert.deepEqual(failure.rows,after);
      }
      assert.deepEqual(after.map(r=>r.id),before.map(r=>r.id));
      const hero=game==="1128"?"monster":"chen";
      const expected=before.map(r=>r.id).filter(id=>id!=="mayday-group");
      for(const id of expected.filter(id=>id!==hero))assert.ok(first.contacts.at(-1).includes(id));
      let copied=0;
      for(const room of before){
        const target=after.find(r=>r.id===room.id);
        const n=target.messages.length-room.messages.length;
        assert.ok(n>0);
        const rows=target.messages.slice(0,n);
        assert.deepEqual(target.messages.slice(n),room.messages,"preserve guest, other accounts and new chats");
        assert.deepEqual({...target,updatedAt:room.updatedAt,messages:[]},{...room,updatedAt:room.updatedAt,messages:[]});
        assert.doesNotMatch(JSON.stringify(rows),/excluded/);
        assert.ok(rows.every(m=>m.id&&!room.messages.some(prev=>prev.id===m.id)));
        assert.deepEqual(rows.map(({id,...rest})=>rest),room.messages.filter(m=>m.content!=="excluded").map(m=>({
          roleOwner:"player:new",type:"text",role:m.role,time:m.time,content:m.content,
          ...(m.speakerId?{speakerId:m.speakerId}:{})
        })));
        copied+=n;
      }
      assert.equal(copied,counts[mode]);
    });
    assert.deepEqual(requests,[]);
    assert.deepEqual(dialogs,[]);
  }finally{await browser.close()}
});
