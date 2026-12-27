// Exercise the real lock screen, LINE form and IndexedDB on an isolated origin.
// All requests are intercepted. No accounts are created on the live service.
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try { ({chromium}=createRequire(import.meta.url)("playwright")); } catch {}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const root=fileURLToPath(new URL("../",import.meta.url));
const game=fs.readFileSync(path.join(root,"index.html"),"utf8").match(/data-phone="(\d+)"/)[1];
const app=game==="1128"?"1128hbd":"1206ashin";
const character=game==="1128"?"monster":"chen";

async function seed({app,game,character,secondary}){
  const key=app+":role-guest-v2",guest=crypto.randomUUID(),owner="guest:"+guest;
  const prefix=secondary?"phone-v1/"+app+"/@account/"+encodeURIComponent(owner)+"/":"";
  const role=app+":role-friends:v2:"+owner+":"+character+"::call-history";
  const meta=app+"_line_meta_v2"+(game==="1206"?"::story::default":"");
  const settings={relationship:"friends",storyPeriod:"2026"};
  const now=Date.now(),save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  localStorage.setItem(key,guest);
  localStorage.setItem(key+"/original",secondary?"guest:older":owner);
  if(secondary)localStorage.setItem(key+"/first-player","player:first");
  save(prefix+game+":phone-desktop:v1",{v:1,items:[{id:"line",kind:"app",at:2}],hidden:[]});
  save(prefix+app+":phone-note:reminder",{text:"保留原來的備忘錄",updatedAt:now});
  save(prefix+meta,{displayName:"小雨",activeCharacterId:character,chats:{[character]:{remark:"",unreadCount:0}},
    storySettings:settings,memories:[{id:"shared",roleOwner:owner,scope:character,category:"shared",text:"下週一起去海邊",
      createdAt:now-90000,updatedAt:now-90000}]});
  if(game==="1206")save(prefix+app+"_story_profiles_v1",{profiles:[{id:"default",name:"原本的故事",
    storySettings:settings,createdAt:now-90000,updatedAt:now-90000}]});
  save(role,{friends:{local:{id:"local",name:"自設旅伴",personality:"熱愛旅行"}},groups:{}});
  save(role+"/local",[{role:"user",roleOwner:owner,content:"旅伴的留言",time:now-90000}]);
  save(role+"/persona-v1/"+(character==="chen"?"ashin":character),{version:2,personality:"喜歡拍底片",style:"簡短",books:[]});
  save(role+"/line-affection-v1",{reset:0,status:"growing",count:37,turns:[],messageId:""});
  async function put(name,store,record){
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open(name,store==="photos"?2:1);
      request.onupgradeneeded=()=>{
        if(store==="photos")request.result.createObjectStore("wallpapers");
        request.result.createObjectStore(store,{keyPath:"id"});
      };
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction(store,"readwrite");
        tx.objectStore(store).put(record);
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onabort=()=>reject(tx.error);
      };
    });
  }
  const row=(roleOwner,content,age)=>({role:"user",roleOwner,content,time:now-age});
  const local=row(owner,"local conversation",60000);
  await put(app+"-line-history","chats",{id:character,messages:[
    row("player:first","other player",120000),row("guest:unrelated","other guest",90000),local
  ]});
  const png=atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");
  await put(prefix+app+"-phone-wallpapers","photos",{id:"old-photo",title:"海邊的合照",album:"library",
    blob:new Blob([Uint8Array.from(png,c=>c.charCodeAt(0))],{type:"image/png"}),createdAt:now-60000});
  // Produce a real recall pack tied to this exact conversation, with a mocked model response.
  const room={key:role+"/recall-v1/dm/"+character,kind:"direct",nameOf:()=>"角色",reset:0,
    rows:[local],storage:localStorage,check(){},refresh:()=>room,
    request:async()=>({ok:true,memories:[{kind:"fact",refs:[0],text:"旅程從南站開始"}]})};
  if(await LineMemory.digest(room)!==1)throw Error("Failed to prepare recall fixture");
  return owner;
}

async function inspectPhone({app,game,character}){
  await StoryPhone.flush();
  const owner=StoryPhone.localScope(StoryPhone.accountAtLaunch()),storage=StoryPhone.localStorage;
  const role=app+":role-friends:v2:"+owner+":"+character+"::call-history";
  const read=k=>JSON.parse(storage.getItem(k)||"null");
  const meta=read(app+"_line_meta_v2"+(game==="1206"?"::story::default":""));
  const get=(name,table,id)=>new Promise((resolve,reject)=>{
    const req=StoryPhone.indexedDB.open(name);
    let missing=false;
    req.onupgradeneeded=()=>{missing=true;req.transaction.abort()};
    req.onerror=e=>{if(missing){e.preventDefault();resolve()}else reject(req.error)};
    req.onsuccess=()=>{
      const db=req.result,record=db.transaction(table,"readonly").objectStore(table).get(id);
      record.onsuccess=()=>{db.close();resolve(record.result)};
      record.onerror=()=>reject(record.error);
    };
  });
  const photo=await get(app+"-phone-wallpapers","photos","old-photo");
  const chat=await get(app+"-line-history","chats",character);
  const rows=chat.messages.filter(m=>m.roleOwner===owner);
  const recall=LineMemory.view({key:role+"/recall-v1/dm/"+character,kind:"direct",nameOf:()=>"角色",reset:0,rows,storage});
  return {owner,line:read(game+":phone-desktop:v1")?.items.find(i=>i.id==="line")?.at,
    note:read(app+":phone-note:reminder")?.text,memory:meta?.memories?.map(m=>m.text),
    friend:read(role)?.friends?.local?.name,privateText:read(role+"/local")?.[0]?.content,
    persona:read(role+"/persona-v1/"+(character==="chen"?"ashin":character))?.personality,
    recall:recall.memories.filter(m=>m.ai).map(m=>m.text),affection:read(role+"/line-affection-v1")?.count,
    photo:photo?.title,photoSize:photo?.blob?.size,chat:rows.map(m=>m.content)};
}

async function run(browser,{secondary=false,twice=false,expired=false,quota=false}){
  const context=await browser.newContext({serviceWorkers:"block",reducedMotion:"reduce",viewport:{width:390,height:844}});
  try{
    await context.addInitScript(()=>Object.defineProperty(navigator,"standalone",{value:true,configurable:true}));
    const page=await context.newPage(),dialogs=[];
    page.setDefaultTimeout(30000);
    page.on("dialog",async d=>{dialogs.push(d.message()+" "+d.defaultValue());await d.accept()});
    let registrations=0,loads=0,unauthorized=0,legacyScans=0;
    const createdAt=Date.now();
    const profile=id=>({id,createdAt,displayName:id,friendCode:game+"-12345678",avatar:""});
    await context.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url()),file=url.pathname.slice(1);
      if(file==="assets/guest-recovery.js")legacyScans++;
      if(url.hostname==="phone.test"){
        if(file==="seed")return route.fulfill({body:'<script src="/assets/line-memory.js"></script>',contentType:"text/html"});
        if(!file){
          loads++;
          return route.fulfill({path:path.join(root,"index.html"),contentType:"text/html; charset=utf-8"});
        }
        if(/^assets\/[\w./-]+\.(?:css|js|mjs|json)$/.test(file)&&fs.existsSync(path.join(root,file)))
          return route.fulfill({path:path.join(root,file)});
        return route.fulfill({status:404,body:""});
      }
      const json={};
      if(file==="health")json.socialStorageConfigured=true;
      if(file==="social/register"&&req.method()==="POST"){
        const id="new"+(++registrations);
        Object.assign(json,{profile:profile(id),token:id,recoveryCode:"test-code-"+id});
      }
      const reject=expired&&file==="social/me"&&req.method()==="GET";
      if(reject){unauthorized++;json.error="Expired login"}
      else if(file==="social/me")json.profile=profile(req.headers().authorization?.slice(7));
      if(file==="social/friends"){
        const friends=req.headers().authorization==="Bearer new1"?[{id:"social",displayName:"帳號好友",avatar:""}]:[];
        Object.assign(json,{friends,incoming:[],outgoing:[]});
      }
      if(file==="social/conversations")json.conversations=[];
      return route.fulfill({json,status:reject?401:200,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,GET,OPTIONS"}});
    });
    const click=selector=>page.locator(selector).first().evaluate(el=>el.click());
    async function openLine(){
      await page.locator('#homeScreen [data-app="line"]').first().waitFor({state:"attached"});
      await click("#lockScreen");
      for(const digit of game)await click('[data-key="'+digit+'"]');
      await page.waitForSelector("#homeScreen.visible");
      await click('[data-app="line"]');
    }
    const nextText="接著聊聊剛才的旅行";
    async function checkPhone({continued=false,social=false,other=false}={}){
      const state=await page.evaluate(inspectPhone,{app,game,character});
      const local=page.locator('[data-role-action="open"][data-id="local"]');
      const remote=page.locator('[data-social-action="open-friend-chat"][data-friend-id="social"]');
      if(other){
        assert.equal(state.owner,"player:first");
        assert.deepEqual(state.chat,["other player"]);
        for(const field of ["note","friend","privateText","persona","photo","affection"])assert.equal(state[field],undefined);
        assert.ok(!state.memory?.length&&!state.recall.length);
        assert.equal(await local.count(),0);
        assert.equal(await remote.count(),0);
        return;
      }
      assert.equal(state.owner,original,"registration must retain the precise local owner");
      assert.equal(state.line,2);
      assert.equal(state.note,"保留原來的備忘錄");
      assert.deepEqual(state.memory,["下週一起去海邊"]);
      assert.equal(state.friend,"自設旅伴");
      assert.equal(state.privateText,"旅伴的留言");
      assert.equal(state.persona,"喜歡拍底片");
      assert.deepEqual(state.recall,["旅程從南站開始"]);
      assert.equal(state.affection,37);
      assert.equal(state.photo,"海邊的合照");
      assert.ok(state.photoSize>0);
      assert.deepEqual(state.chat,continued?["local conversation",nextText]:["local conversation"]);
      await local.filter({hasText:"自設旅伴"}).waitFor();
      if(social)await remote.filter({hasText:"帳號好友"}).waitFor();
    }
    async function checkRoom(content,{send=false,continued=false}={}){
      const room=page.locator('[data-line-action="open-chat"][data-character-id="'+character+'"]');
      await room.filter({hasText:content}).first().click();
      const messages=page.locator(".line-message-row:not(.line-typing)");
      await messages.filter({hasText:content}).first().waitFor();
      assert.equal(await messages.count(),continued?2:1,"the guest and unrelated owners must stay isolated");
      if(content!=="other player"){
        const meter=page.locator('[role="meter"][aria-label="好感度"]');
        assert.equal(await meter.getAttribute("aria-valuenow"),"57");
      }
      if(send){
        const input=page.locator("#lineMessageInput");
        await input.fill(nextText);
        await input.press("Enter");
        await messages.filter({hasText:nextText}).first().waitFor();
        await page.waitForFunction(({app,character,nextText})=>new Promise(resolve=>{
          const request=StoryPhone.indexedDB.open(app+"-line-history");
          request.onsuccess=()=>{
            const db=request.result,read=db.transaction("chats","readonly").objectStore("chats").get(character);
            read.onsuccess=()=>{db.close();resolve(read.result?.messages?.some(m=>m.content===nextText))};
          };
        }),{app,character,nextText});
      }
      if(send||continued){
        const text=await messages.allTextContents();
        assert.equal(text.length,2);
        assert.ok(text[0].includes("local conversation")&&text[1].includes(nextText));
      }
      await click('[data-line-action="back"]');
    }

    await page.goto("https://phone.test/seed");
    const original=await page.evaluate(seed,{app,game,character,secondary});
    await page.goto("https://phone.test/");
    await openLine();
    await checkRoom("local conversation");
    await checkPhone();
    await page.evaluate(app=>{
      StoryPhone.localStorage.setItem("test-preference","guest-value");
      StoryPhone.localStorage.setItem(app+"_player_api_v1",JSON.stringify({apiKey:"mock-only"}));
    },app);
    await click('[data-social-action="open-social-profile"]');
    const guest=await page.evaluate(()=>StoryPhone.accountAtLaunch());
    if(quota)await page.evaluate(app=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key===app+"_player_social_v1")throw new DOMException("Full","QuotaExceededError");
        return set.call(this,key,value);
      };
    },app);
    assert.match(await page.locator("#lineSocialCreateForm").textContent(),/自動沿用/);
    const prompt=quota?page.waitForEvent("dialog"):null;
    await page.locator("#lineSocialCreateForm button").evaluate((button,twice)=>{
      button.click();
      if(twice)button.click();
    },twice);
    if(quota){
      await prompt;
      assert.match(dialogs.join(" "),/test-code-new1/,"the one-time code must remain available");
      assert.equal(loads,1);
      assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),guest);
      assert.equal(await page.evaluate(app=>window.localStorage.getItem(app+"_player_social_v1"),app),null);
      await page.reload();
      await openLine();
      assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),guest);
      await checkRoom("local conversation");
      await checkPhone();
      return;
    }
    await page.waitForFunction(()=>document.querySelector(".line-social-recovery-code")||
      performance.getEntriesByType("navigation")[0].type==="reload");
    assert.equal(registrations,1,"a second tap must not issue a second registration");
    assert.equal(loads,1,"registering must stay in LINE and never reboot the phone");
    assert.deepEqual(dialogs,[]);
    assert.equal(await page.locator(".line-social-recovery-code").innerText(),"test-code-new1");
    assert.equal(unauthorized,0,"no social requests before the player sees the recovery code");
    assert.ok((await page.locator(".line-social-card").innerText()).includes(game+"-12345678"));
    await click('[data-social-action="finish-recovery"]');
    await checkRoom("local conversation",{send:!expired});
    await checkPhone({continued:!expired,social:!expired});
    if(expired){
      assert.ok(unauthorized>0);
      assert.equal(loads,1,"a 401 must not reboot or abandon the local phone");
      await click('[data-social-action="open-social-profile"]');
      await page.locator("#lineSocialRecoverForm").waitFor();
      assert.equal(await page.locator("#lineSocialCreateForm").count(),0);
      return;
    }
    await page.reload();
    await openLine();
    assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),"player:new1");
    await checkRoom(nextText,{continued:true});
    await checkPhone({continued:true,social:true});
    assert.equal(await page.evaluate(()=>StoryPhone.localStorage.getItem("test-preference")),"guest-value");
    assert.equal(legacyScans,0,"signup keeps the current guest without looking for old guests");
    // End the current page before seeding another session, so the running
    // app never observes a simulated sign-in behind its back.
    await page.goto("https://phone.test/seed");
    await page.evaluate(({app,profile})=>window.localStorage.setItem(app+"_player_social_v1",
      JSON.stringify({token:profile.id,profile})),{app,profile:profile("first")});
    await page.goto("https://phone.test/");
    await openLine();
    assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),"player:first");
    await checkRoom("other player");
    await checkPhone({other:true});
    assert.equal(await page.evaluate(()=>StoryPhone.localStorage.getItem("test-preference")),null);
  }finally{await context.close()}
}

test("LINE registration keeps the active guest's phone, memories and conversations",{
  skip:!chromium||!fs.existsSync(executablePath)
},async t=>{
  const browser=await chromium.launch({headless:true,executablePath,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
  try{
    await t.test("first guest",()=>run(browser,{}));
    await t.test("guest after an earlier player",()=>run(browser,{secondary:true}));
    await t.test("double tap",()=>run(browser,{twice:true}));
    await t.test("a 401 keeps local chat and offers recovery only",()=>run(browser,{expired:true}));
    await t.test("storage full after registration",()=>run(browser,{quota:true}));
    await t.test("storage full for a later guest",()=>run(browser,{quota:true,secondary:true}));
  }finally{await browser.close()}
});
