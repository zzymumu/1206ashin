// Load the real game and service worker on loopback. Simulate a notification
// delivered while the page misses the service worker's transient message.
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFileSync,existsSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const root=new URL("../",import.meta.url);

// Keep the service worker's own delivery, storage, click and postMessage logic.
// Replace OS UI and the user gesture required by WindowClient.focus().
const intercept=`
const handlers={},on=self.addEventListener.bind(self);
self.addEventListener=(type,fn,...args)=>{handlers[type]=fn;on(type,fn,...args)};
self.registration.showNotification=async(title,options)=>{self.notice=options};
const windows=self.clients.matchAll.bind(self.clients);
self.clients.matchAll=async options=>(await windows(options)).map(client=>({
  url:client.url,id:client.id,frameType:client.frameType,focus:async()=>client,postMessage:data=>client.postMessage(data)
}));
self.fire=async(type,payload)=>{
  const tasks=[];
  handlers[type]({...payload,waitUntil:task=>tasks.push(task)});
  await Promise.all(tasks);
};
`;
function serve(req,res){
  const file=req.url.slice(1).split("?")[0];
  let body="",type="text/html; charset=utf-8";
  if(file==="sw.js"){type="text/javascript";body=intercept+readFileSync(new URL(file,root),"utf8")}
  else if(!file)body=readFileSync(new URL("index.html",root));
  else if(!file.includes("..")&&/^assets\/[\w./-]+\.(?:css|js|mjs|json)$/.test(file)&&existsSync(new URL(file,root))){
    type=file.endsWith(".css")?"text/css":file.endsWith(".json")?"application/json":"text/javascript";
    body=readFileSync(new URL(file,root));
  }else if(file!=="seed")res.statusCode=404;
  res.setHeader("Content-Type",type);
  res.end(body);
}
async function seed({story,unread}){
  const guest="guest:"+crypto.randomUUID(),key="1206ashin:role-guest-v2",first="player:first";
  const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  // Both signup paths keep the guest owner in history, even while logged in.
  const linked=story!=="default";
  const prefix=linked?"phone-v1/1206ashin/@account/"+encodeURIComponent(guest)+"/":"";
  localStorage.setItem(key+"/original",linked?"guest:former":guest);
  localStorage.setItem(key+"/first-player",linked?"player:former":first);
  if(linked)save(key+"/linked-players",{[first]:guest});
  else localStorage.setItem(key+"/primary-signup-v1",first);
  save("1206ashin_player_social_v1",{token:"fixture",profile:{id:"first",displayName:"小雨",friendCode:"1206-11111111"}});
  localStorage.setItem(prefix+"1206ashin_active_story_v1",story);
  save(prefix+"1206ashin_story_profiles_v1",{profiles:[{id:story,name:"旅行"}]});
  save(prefix+"1206ashin_line_meta_v2::story::"+story,{activeCharacterId:"chen",chats:{chen:{unreadCount:unread}}});
  const id=story==="default"?"chen":"chen::story::"+story;
  const rows=[{id:"old",roleOwner:guest,role:"assistant",content:"旅程的第一天",time:Date.now()-50000}];
  if(linked)rows.unshift({id:"unrelated",roleOwner:"player:former",role:"user",content:"其他帳號",time:Date.now()-60000});
  await new Promise((resolve,reject)=>{
    const req=indexedDB.open("1206ashin-line-history",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("chats",{keyPath:"id"});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction("chats","readwrite");
      tx.objectStore("chats").put({id,messages:rows,unreadCount:unread,updatedAt:Date.now()});
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onabort=()=>reject(tx.error);
    };
  });
  return {guest,id};
}
function history(id){
  return new Promise((resolve,reject)=>{
    const req=window.indexedDB.open("1206ashin-line-history",1);
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,read=db.transaction("chats").objectStore("chats").get(id);
      read.onsuccess=()=>{db.close();resolve(read.result)};
      read.onerror=()=>reject(read.error);
    };
  });
}
async function run(browser,url,{story="default",unread=0,mode="tap"}){
  const context=await browser.newContext({reducedMotion:"reduce",viewport:{width:390,height:844}});
  try{
    await context.route("https://**/*",route=>{
      const file=new URL(route.request().url()).pathname;
      const profile={id:"first",displayName:"小雨",friendCode:"1206-11111111"};
      const json=file==="/social/me"?{profile}:file==="/social/friends"?{friends:[],incoming:[],outgoing:[]}:
        file==="/social/conversations"?{conversations:[]}:{socialStorageConfigured:true};
      return route.fulfill({json,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,OPTIONS"}});
    });
    await context.addInitScript(mode=>{
      Object.defineProperty(navigator,"standalone",{value:true});
      if(!navigator.serviceWorker)return; // Initial about:blank has no service worker.
      navigator.serviceWorker.ready.then(()=>{window.workerReady=true});
      window.taps=[];
      navigator.serviceWorker.addEventListener("message",event=>{
        window.taps.push(event.data.type);
        if(event.data.type==="LINE_PUSH_RECEIVED"&&mode!=="control")event.stopImmediatePropagation();
      });
    },mode);
    const errors=[];
    context.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
    context.setDefaultTimeout(12000);
    let page=await context.newPage();
    const click=target=>page.locator(target).first().evaluate(el=>el.click());
    await page.goto(url+"seed");
    const {guest,id}=await page.evaluate(seed,{story,unread});
    const room=page.locator('[data-line-action="open-chat"][data-character-id="chen"]').first();
    async function unlock(){
      await page.locator('[data-app="line"]').first().waitFor({state:"attached"});
      await click("#lockScreen");
      for(const digit of "1206")await click('[data-key="'+digit+'"]');
    }
    async function enterLine(preview){
      await unlock();
      await page.waitForSelector("#homeScreen.visible");
      await click('[data-app="line"]');
      await room.filter({hasText:preview}).waitFor();
    }
    await page.goto(url);
    await enterLine("旅程的第一天");
    if(mode==="inRoom"){
      await room.click();
      await page.locator("#lineMessageInput").waitFor();
    }else{
      await click("#homeIndicator");
      await page.waitForSelector("#homeScreen.visible");
    }
    await page.waitForFunction(()=>window.workerReady);
    const worker=context.serviceWorkers()[0],preview="火車快到了，記得帶相機",later="我在第二月台等你";
    async function deliver(text,slot){
      const notice=await worker.evaluate(async({story,text,slot})=>{
        const data={characterId:"chen",storyId:story,id:"daily-"+slot,title:"陳信宏",body:text,
          parts:[text],sentAt:Date.now(),expires:Date.now()+600000};
        await self.fire("push",{data:{json:()=>data}});
        return self.notice;
      },{story,text,slot});
      assert.equal(notice?.body,text);
      return notice.data;
    }
    const first=await deliver(preview,202612271);
    if(mode==="double")await deliver(later,202612272);
    await page.waitForFunction(n=>window.taps.filter(t=>t==="LINE_PUSH_RECEIVED").length===n,mode==="double"?2:1);
    const before=await page.evaluate(history,id);
    assert.equal(before.messages.at(-1).content,mode==="double"?later:preview);
    assert.equal(before.messages.at(-1).roleOwner,guest);
    if(mode==="cold"){
      // The OS opens this URL when the original window is no longer running.
      await page.close();
      page=await context.newPage();
      assert.equal(first.pushId,"daily-202612271");
      await page.goto(url+"?lineNotification=chen&lineStory=default&linePushId="+first.pushId);
      await page.locator("#lockScreen").waitFor();
      // Allow both delayed URL handlers to run while the phone is locked.
      await page.waitForTimeout(2500);
      assert.equal(await page.locator("#appWindow.visible").count(),0,"a tap must not bypass the passcode");
      assert.ok(!(await page.locator("body").innerText()).includes(preview));
      await unlock();
      // No extra LINE or chat tap. The pending route should open on unlock.
    }else if(["tap","control","double"].includes(mode)){
      // Tap the earlier preview even when another push has since arrived.
      await worker.evaluate(data=>self.fire("notificationclick",{notification:{data,close(){}}}),first);
      await page.waitForFunction(()=>window.taps.includes("LINE_OPEN_CHARACTER_CHAT"));
    }else{
      if(mode!=="manual")await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
      if(mode!=="inRoom"){
        await click('[data-app="line"]');
        await room.click();
      }
    }
    await page.locator("#lineMessageInput").waitFor();
    const messages=page.locator(".line-message-row:not(.line-typing)");
    // Allow a background refresh to complete before checking both views.
    await messages.filter({hasText:preview}).first().waitFor({timeout:3000}).catch(()=>{});
    const after=await page.evaluate(history,id);
    assert.deepEqual(after.messages.map(m=>m.id).sort(),before.messages.map(m=>m.id).sort(),"keep each chat row, including other accounts");
    assert.equal(await messages.filter({hasText:"其他帳號"}).count(),0);
    assert.equal(after.messages.filter(m=>m.content===preview).length,1,"opening a stale room must not erase the persisted push");
    assert.equal(await messages.filter({hasText:preview}).count(),1,"the delivered message must be visible exactly once");
    assert.equal(await messages.filter({hasText:"旅程的第一天"}).count(),1);
    if(mode==="double"){
      await messages.filter({hasText:later}).waitFor();
      await page.reload();
      await enterLine(later);
      await room.click();
      await messages.filter({hasText:later}).waitFor();
      assert.deepEqual((await messages.allTextContents()).map(text=>[preview,later].find(t=>text.includes(t))),
        [undefined,preview,later],"both pushes should survive reload in order");
    }
    if(mode==="control"){
      // Saving a deliberate deletion must not merge the deleted push back.
      await messages.filter({hasText:preview}).dispatchEvent("contextmenu");
      await click('[data-line-message-menu-action="delete"]');
      await messages.filter({hasText:preview}).waitFor({state:"detached"});
      assert.equal((await page.evaluate(history,id)).messages.some(m=>m.content===preview),false);
      await page.reload();
      await enterLine("旅程的第一天");
      await room.click();
      await messages.filter({hasText:"旅程的第一天"}).waitFor();
      assert.equal(await messages.filter({hasText:preview}).count(),0);
    }
    assert.deepEqual(errors,[]);
  }finally{await context.close()}
}
test("1206 scheduled push survives a suspended page",{
  skip:!chromium||!existsSync(executablePath)
},async t=>{
  const server=createServer(serve);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/";
  const browser=await chromium.launch({headless:true,executablePath,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-proxy-server","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"]});
  try{
    await t.test("missed event, tap with unread",()=>run(browser,url,{unread:1}));
    await t.test("missed event, tap in another story",()=>run(browser,url,{story:"trip"}));
    await t.test("resume from home",()=>run(browser,url,{mode:"resume"}));
    await t.test("resume with the room already open",()=>run(browser,url,{mode:"inRoom"}));
    await t.test("manually entering LINE without a resume event",()=>run(browser,url,{mode:"manual"}));
    await t.test("tap the earlier of two missed pushes and reload",()=>run(browser,url,{mode:"double"}));
    await t.test("cold notification waits for unlock before opening the room",()=>run(browser,url,{mode:"cold"}));
    await t.test("live push can be deliberately deleted",()=>run(browser,url,{mode:"control"}));
  }finally{await browser.close();server.closeAllConnections();server.close()}
});
