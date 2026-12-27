// Exercise the Settings flow on an isolated origin with iPhone Home Screen
// mode, real localStorage/IndexedDB, and no requests to the live service.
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
const app=game==="1128"?"1128hbd":"1206ashin",character=game==="1128"?"monster":"chen";
const avatar="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

const pairModes=["retry","duplicate","different","first-active","renamed","legacy","legacy-claimed","clock-skew","branch"];
async function seed({app,character,game,profile,avatar,mode,pair}){
  const marker="phone-v1/"+app+"/@account/",key=app+":role-guest-v2",at=profile.createdAt;
  const guest="guest:"+crypto.randomUUID(),player="player:"+profile.id;
  const legacy=mode==="legacy"||mode==="legacy-claimed";
  const skew=mode==="clock-skew";
  const story=mode==="branch"?"story-"+crypto.randomUUID():"default";
  const suffix=mode==="branch"?"::story::"+story:"";
  const first=pair?"player:p_"+"a".repeat(32):"player:first";
  const rootOwner=["first","original"].includes(mode);
  const partition=owner=>rootOwner&&owner===player||pair&&owner===guest?"":marker+encodeURIComponent(owner)+"/";
  const meta=app+"_line_meta_v2"+(game==="1206"?"::story::default":"");
  const desktop=game+":phone-desktop:v1",note=app+":phone-note:reminder";
  localStorage.setItem(key+"/first-player",rootOwner?player:first);
  // These phones have already tried v1. Only v2 can retry the old signup.
  if(pair)localStorage.setItem(key+"/auto-phone-v1","done");
  if(!pair&&mode!=="automatic")localStorage.setItem(key+"/auto-phone-v2","done");
  localStorage.setItem(key+"/original",mode==="original"||pair?guest:"guest:old");
  localStorage.setItem(key+"/continued-v1","done");
  localStorage.setItem(app+"_player_social_v1",JSON.stringify({token:"fixture",profile}));
  if(mode==="claimed")localStorage.setItem(key+"/linked-players",JSON.stringify({"player:else":guest}));
  if(mode==="legacy-claimed")localStorage.setItem("local-fixed-claims-v1/"+app+"/default/ashin",
    JSON.stringify([{source:null,owner:"player:else",until:at}]));
  if(mode==="branch"){
    // The selector pointed at an empty story when the old signup happened.
    localStorage.setItem("phone-v1/"+app+"/@owner","default");
    localStorage.setItem(app+"_active_story_v1","default");
    localStorage.setItem(meta,JSON.stringify({displayName:profile.displayName,chats:{},memories:[]}));
    localStorage.setItem(app+"_story_profiles_v1",JSON.stringify({profiles:[
      {id:"default",name:"原本的故事"},{id:story,name:"旅行的故事",createdAt:at-600000,storySettings:{}}
    ]}));
  }
  async function put(name,store,record){
    await new Promise((resolve,reject)=>{
      const req=indexedDB.open(name,store==="photos"?2:1);
      req.onupgradeneeded=()=>{
        if(store==="photos")req.result.createObjectStore("wallpapers");
        req.result.createObjectStore(store,{keyPath:"id"});
      };
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction(store,"readwrite");
        tx.objectStore(store).put(record);
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onabort=()=>reject(tx.error);
      };
    });
  }
  async function create(owner,label,time,slot){
    const prefix=partition(owner),branch=owner===guest&&mode==="branch";
    const device=prefix+(branch?"phone-v1/"+app+"/"+story+"/":"");
    const role=app+":role-friends:v2:"+owner+":"+character+(branch?suffix:"")+"::call-history";
    const friend="custom-"+slot,persona=role+"/persona-v1/"+(character==="chen"?"ashin":character);
    const recall=role+"/recall-v1/dm/"+character;
    const save=(key,data)=>localStorage.setItem(key,JSON.stringify(data));
    save(device+desktop,{v:1,items:[{kind:"app",id:"line",at:slot},{kind:"app",id:"settings",at:3}],hidden:[]});
    save(device+note,{text:label+"的備忘錄",updatedAt:time});
    save(prefix+app+"_player_api_v1",{fixture:label});
    // Avoid providing a second source of evidence in the legacy and clock tests.
    const chatOnly=owner===guest&&(legacy||skew);
    save(prefix+(branch?app+"_line_meta_v2"+suffix:meta),{
      displayName:owner===guest&&mode==="renamed"?"登記前的名字":profile.displayName,
      avatar:owner===guest?avatar:"",activeCharacterId:character,
      chats:{[character]:{remark:"",unreadCount:0}},memories:chatOnly?[]:[{id:"one",category:"shared",roleOwner:owner,
        text:label+"的共同記憶",scope:character,createdAt:time,updatedAt:time}]});
    save(role,{friends:{[friend]:{id:friend,name:label+"的朋友",personality:label+"的朋友設定"}},groups:{}});
    save(role+"/"+friend,[{roleOwner:owner,role:chatOnly?"assistant":"user",content:label+"的私人留言",time}]);
    save(persona,{version:2,personality:label+"的人設",style:label+"的習慣",books:[]});
    save(recall,{v:1,reset:0,auto:false,packs:[{items:[{text:label+"的角色記憶"}]}]});
    await put(device+app+"-phone-wallpapers","photos",{id:"photo-fixture",album:"library",createdAt:time,
      title:label+"的相片",blob:new Blob([Uint8Array.from(atob(avatar.split(",")[1]),c=>c.charCodeAt(0))],{type:"image/png"})});
    return {owner,prefix,label,slot,role,friend,persona,recall};
  }
  const current=await create(player,"新帳號",at+(skew?360000:60000),0);
  const prior=mode==="missing"?null:await create(guest,"原訪客",at-60000,2);
  if(mode==="custom"||mode==="empty"){
    const key=prior.prefix+meta,source=JSON.parse(localStorage.getItem(key));
    if(mode==="custom"){
      source.memories=[];
      localStorage.setItem(prior.role+"/"+prior.friend,JSON.stringify([
        {speaker:"user",text:"原訪客的私人留言",time:at-150000,id:crypto.randomUUID()}]));
    }else delete source.chats;
    localStorage.setItem(key,JSON.stringify(source));
  }
  if(mode==="ambiguous")await create("guest:"+crypto.randomUUID(),"另一份訪客",at-75000,1);
  if(mode==="original"){
    // This first player owns the original unpartitioned phone. Only the
    // owner-qualified profile data had changed address on registration.
    for(const key of Object.keys(localStorage))if(key.startsWith(prior.prefix))localStorage.removeItem(key);
  }
  const row=(roleOwner,content,delta,role="user")=>({id:crypto.randomUUID(),roleOwner,role,content,
    time:at+delta,type:"text",replyTo:null,reactions:[]});
  const messages=[row(mode==="first-active"?first:"player:first","其他玩家的聊天內容",-900000)];
  if(prior&&mode!=="empty"&&mode!=="custom"){
    const old=[row(guest,"原訪客在車站旁買了兩張車票",skew?298000:-300000),
      row(guest,"記得帶著相機一起去旅行",skew?299000:-240000,"assistant")];
    if(legacy)for(const m of old)delete m.roleOwner;
    messages.push(...old);
  }
  const fresh=row(player,"新帳號的對話也要留下來",skew?360000:60000);
  if(suffix)await put(app+"-line-history","chats",{id:character,messages:[fresh],updatedAt:fresh.time});
  else messages.push(fresh);
  await put(app+"-line-history","chats",{id:character+suffix,messages,updatedAt:messages.at(-1).time});
  return {app,character,desktop,note,meta:suffix?app+"_line_meta_v2"+suffix:meta,key,current,prior,messages,first,pair,story,suffix};
}

// Read through the phone's normal storage routing. Do not create missing DBs.
async function inspect({data,expected}){
  await StoryPhone.flush();
  const {app,character,desktop,note,meta}=data;
  const store=StoryPhone.localStorage,read=k=>JSON.parse(store.getItem(k)||"null");
  const get=(name,table,id)=>new Promise((resolve,reject)=>{
    const req=StoryPhone.indexedDB.open(name);
    req.onupgradeneeded=()=>req.transaction.abort();
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,record=db.transaction(table,"readonly").objectStore(table).get(id);
      record.onsuccess=()=>{db.close();resolve(record.result)};
      record.onerror=()=>reject(record.error);
    };
  });
  const session=JSON.parse(window.localStorage.getItem(app+"_player_social_v1"));
  const photo=await get(app+"-phone-wallpapers","photos","photo-fixture");
  const history=await get(app+"-line-history","chats",character+data.suffix);
  if(data.suffix&&StoryPhone.id!==data.story)throw Error("Expected the original non-default story");
  if(data.suffix&&window.localStorage.getItem(app+"_active_story_v1")!=="default")
    throw Error("Recovery must not replace the original story selector");
  return {standalone:navigator.standalone,token:session.token,id:session.profile.id,owner:StoryPhone.accountAtLaunch(),
    scope:StoryPhone.localScope(data.current.owner),line:read(desktop)?.items.find(x=>x.id==="line")?.at,
    column:document.querySelector('#homeScreen .hd-cell[data-key="line"]')?.style.gridColumnStart,
    note:read(note)?.text,memory:read(meta)?.memories.map(m=>m.text),avatar:read(meta)?.avatar,
    api:read(app+"_player_api_v1")?.fixture,
    friend:read(expected.role)?.friends[expected.friend]?.name,custom:read(expected.role+"/"+expected.friend)?.[0]?.content??read(expected.role+"/"+expected.friend)?.[0]?.text,
    persona:read(expected.persona)?.personality,recall:read(expected.recall)?.packs[0]?.items[0]?.text,
    photo:photo?.title,size:photo?.blob?.size,
    rows:history.messages.map(m=>[m.roleOwner,m.role,m.content,m.time])};
}

async function run(browser,mode){
  const context=await browser.newContext({serviceWorkers:"block",reducedMotion:"reduce",viewport:{width:390,height:844}});
  try{
    await context.addInitScript(()=>Object.defineProperty(navigator,"standalone",{value:true,configurable:true}));
    if(mode==="retry")await context.addInitScript(()=>Object.defineProperty(AbortSignal,"timeout",{value:undefined}));
    const page=await context.newPage(),errors=[],uploads=[],prompts=[];
    let accept=false;
    page.setDefaultTimeout(20000);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("dialog",d=>{prompts.push(d.type());return accept?d.accept():d.dismiss()});
    const checks=[];
    const pair=pairModes.includes(mode);
    const profile={id:pair?"p_"+"b".repeat(32):"new",friendCode:game+"-12345678",displayName:"小雨",avatar:"",createdAt:Date.now()-600000};
    await context.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url()),file=url.pathname.slice(1);
      if(url.hostname==="phone.test"){
        if(file==="seed")return route.fulfill({body:"seed",contentType:"text/html"});
        if(!file)return route.fulfill({path:path.join(root,"index.html"),contentType:"text/html; charset=utf-8"});
        if(/^assets\/[\w./-]+\.(?:css|js|mjs|json)$/.test(file)&&fs.existsSync(path.join(root,file)))
          return route.fulfill({path:path.join(root,file)});
        return route.fulfill({status:404,body:""});
      }
      if((req.postData()||"").includes(avatar)||file==="social/profile"&&req.method()==="POST")uploads.push(file);
      const json={};
      if(file==="social/check-registration"&&req.method()==="POST"){
        checks.push([req.headers().authorization,req.postDataJSON()]);
        if(mode==="retry"){
          if(checks.length<=2)return route.abort("internetdisconnected");
          if(checks.length===3)return route.fulfill({status:401,json:{error:"private failure"},
            headers:{"access-control-allow-origin":"https://phone.test"}});
        }
        Object.assign(json,{ok:true,duplicate:mode!=="different"});
      }
      if(file==="health")json.socialStorageConfigured=true;
      if(file==="social/me"||file==="social/profile")json.profile=profile;
      if(file==="social/friends")Object.assign(json,{friends:[],incoming:[],outgoing:[]});
      if(file==="social/conversations")json.conversations=[];
      return route.fulfill({json,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,GET,OPTIONS"}});
    });
    await page.goto("https://phone.test/seed");
    const data=await page.evaluate(seed,{app,character,game,profile,avatar,mode,pair});
    const click=selector=>page.locator(selector).first().evaluate(el=>el.click());
    async function unlock(){
      await page.locator('#homeScreen [data-app="settings"]').first().waitFor({state:"attached"});
      if(!await page.locator("#homeScreen.visible").count()){
        await click("#lockScreen");
        for(const digit of game)await click('[data-key="'+digit+'"]');
      }
      await page.waitForSelector("#homeScreen.visible");
    }
    async function assertPhone(expected){
      const state=await page.evaluate(inspect,{data,expected});
      const label=mode==="original"?data.current.label:expected.label;
      assert.equal(state.standalone,true);
      assert.deepEqual([state.id,state.token,state.owner,state.scope],[profile.id,"fixture",data.current.owner,expected.owner]);
      assert.equal(state.line,mode==="original"?data.current.slot:expected.slot);
      assert.equal(state.column,String((mode==="original"?data.current.slot:expected.slot)+1));
      assert.equal(state.note,label+"的備忘錄");
      assert.equal(state.api,data.current.label,"never use another device's API settings");
      const noMemory=["custom","legacy","clock-skew"].includes(mode)&&expected===data.prior;
      assert.deepEqual(state.memory,noMemory?[]:[label+"的共同記憶"]);
      assert.equal(state.avatar,mode!=="original"&&expected===data.prior?avatar:"");
      assert.equal(state.friend,expected.label+"的朋友");
      assert.equal(state.custom,expected.label+"的私人留言");
      assert.equal(state.persona,expected.label+"的人設");
      assert.equal(state.recall,expected.label+"的角色記憶");
      assert.equal(state.photo,label+"的相片");
      assert.ok(state.size>0);
      // Shared stores append the active owner's block on flush. Keep each
      // owner's own sequence and the full set of rows intact.
      const byOwner=(a,b)=>(a[0]??"").localeCompare(b[0]??"");
      assert.deepEqual(state.rows.sort(byOwner),data.messages.map(m=>[m.roleOwner,m.role,m.content,m.time]).sort(byOwner));
      assert.deepEqual(uploads,[],"do not upload the prior phone's avatar");
      assert.deepEqual(errors,[]);
    }
    async function chat(expected){
      await click('[data-app="line"]');
      const custom=page.locator('[data-role-action="open"][data-id="'+expected.friend+'"]');
      await custom.waitFor();
      assert.ok((await custom.textContent()).includes(expected.label+"的朋友"));
      const room=page.locator('[data-line-action="open-chat"][data-character-id="'+character+'"]').first();
      await room.click();
      await page.locator("#lineMessageInput").waitFor();
      const text=await page.locator(".line-message-row").allTextContents();
      const expectedRows=data.messages.filter(m=>m.roleOwner===expected.owner||
        mode==="legacy"&&m.roleOwner===undefined||
        mode==="original"&&[data.current.owner,data.prior.owner].includes(m.roleOwner));
      assert.equal(text.length,expectedRows.length);
      expectedRows.forEach((m,i)=>assert.ok(text[i].includes(m.content)));
      await assertPhone(expected);
      await click("#homeIndicator");
      await page.waitForSelector("#homeScreen.visible");
    }
    async function preview(){
      await click('[data-app="settings"]');
      await page.locator('[data-ps="backup"]').click();
      await page.locator('[data-pb="previous"]').click();
      await page.locator("[data-previous-status]").filter({hasText:/找到|正在使用/}).waitFor();
    }
    async function protectedValues(){
      return page.evaluate(({key,prior,current,desktop,note,meta,app})=>{
        const read=k=>StoryPhone.physicalStorage.getItem(k);
        return [key+"/linked-players",key+"/previous-phone-v1",app+"_player_social_v1",
          ...[prior,current].filter(Boolean).flatMap(p=>[p.role,p.persona,p.recall,p.role+"/"+p.friend,
            p.prefix+desktop,p.prefix+note,p.prefix+meta])].map(read);
      },data);
    }
    async function switchPhone(expected){
      accept=true;
      const before=prompts.length;
      await Promise.all([page.waitForEvent("load"),page.locator('[data-pb="switch-phone"]').click()]);
      assert.deepEqual(prompts.slice(before),["confirm"]);
      await unlock();
      await assertPhone(expected);
    }
    await page.goto("https://phone.test/",{waitUntil:"commit"});
    if(mode==="retry"){
      await unlock();
      await assertPhone(data.current);
      const before=await protectedValues();
      await click('[data-app="settings"]');
      await page.locator('[data-ps="backup"]').click();
      for(const text of ["無法連線核對註冊記錄","LINE 登入已過期"]){
        await page.locator('[data-pb="previous"]').click();
        await page.locator(".ps-backup").getByText(text,{exact:false}).first().waitFor();
        const screen=await page.locator(".ps-backup").innerText();
        assert.doesNotMatch(screen,/正在檢查|關閉其他遊戲分頁|private failure/);
        assert.deepEqual(await protectedValues(),before);
        assert.equal(await page.evaluate(key=>window.localStorage.getItem(key+"/auto-phone-v2"),data.key),null);
      }
      assert.equal(checks.length,3);
      await page.reload({waitUntil:"commit"});
    }
    if(data.pair||mode==="automatic"){
      const expected=["different","first-active","legacy-claimed"].includes(mode)?data.current:data.prior;
      for(let attempt=0;attempt<2;attempt++){
        if(attempt)await page.reload({waitUntil:"commit"});
        await page.waitForFunction(owner=>window.StoryPhone?.localScope(StoryPhone.accountAtLaunch())===owner&&
          document.querySelector("#homeScreen [data-app=settings]"),expected.owner);
        await unlock();
        await assertPhone(expected);
        await chat(expected);
        const requests=mode==="retry"?4:data.pair?1:0;
        assert.deepEqual(checks,Array(requests).fill(["Bearer fixture",{firstId:data.first.slice(7)}]));
        assert.deepEqual(prompts,[]);
      }
      return;
    }
    await unlock();
    await assertPhone(data.current);
    const before=await protectedValues();
    await preview();
    assert.deepEqual(await protectedValues(),before,"preview must not change account or saved data");
    const button=page.locator('[data-pb="switch-phone"]');
    if(["claimed","missing","ambiguous"].includes(mode)){
      assert.equal(await button.isVisible(),false);
      await assertPhone(data.current);
      assert.deepEqual(prompts,[]);
      return;
    }
    await button.waitFor();
    await assertPhone(data.current);
    assert.deepEqual(prompts,[]);
    const hint=await page.locator(".ps-backup").innerText();
    for(const row of data.messages)assert.ok(!hint.includes(row.content));
    await button.click();
    assert.deepEqual(prompts,["confirm"]);
    await assertPhone(data.current);
    assert.deepEqual(await protectedValues(),before,"cancelling must preserve both phones");
    await switchPhone(data.prior);
    if(mode==="original"){
      await preview();
      await switchPhone(data.current);
      return;
    }
    await chat(data.prior);
    if(mode==="empty"||mode==="custom")return;
    await page.reload();
    await unlock();
    await assertPhone(data.prior);
    await chat(data.prior);
    await preview();
    await switchPhone(data.current);
    await chat(data.current);
    await page.reload();
    await unlock();
    await assertPhone(data.current);
    await chat(data.current);
  }finally{await context.close()}
}

test("Switching to a previous Home Screen phone preserves both local profiles",{
  skip:!chromium||!fs.existsSync(executablePath)
},async t=>{
  const browser=await chromium.launch({headless:true,executablePath,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
  try{
    for(const mode of [...pairModes,"automatic","first","original","available","empty","custom","claimed","missing","ambiguous"])await t.test(mode,()=>run(browser,mode));
  }finally{await browser.close()}
});
