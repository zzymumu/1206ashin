// Old releases removed the guest handle while leaving its LINE data on disk.
// Use an isolated origin, real IndexedDB, and local fixtures for every request.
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
const others=game==="1128"?["ashin","masa","stone","guanyou","mayday-group"]:["monster","masa","stone","guanyou","mayday-group"];
const words={
  ...Object.fromEntries(others.map(id=>[id,"這是旅途中存在另一個聊天室裡的留言 "+id])),
  a:"上星期我們沿著河堤找到一間只在星期四營業的手工麵包店",
  b:"我在藍色帆布袋裡放了兩張去花蓮看日出的火車票",
  reply:"記得帶上那台銀色底片相機一起出發",
  first:"這是另一位玩家先前留下的訊息",
  current:"註冊後我又在這條故事線上說了一句話"
};

async function seed({app,character,profile,branch,words,others}){
  const multi=app==="1206ashin",base=multi?"default":"main",marker="phone-v1/"+app+"/";
  const owner="guest:"+crypto.randomUUID(),partition=marker+"@account/"+encodeURIComponent(owner)+"/";
  const story=branch?(multi?"story-":"save-")+crypto.randomUUID().replaceAll("-","").slice(0,multi?18:32):base;
  const prefix=branch&&!multi?marker+story+"/":"";
  const meta=partition+prefix+app+"_line_meta_v2"+(multi?"::story::"+story:"");
  const key=app+":role-guest-v2",stamp=profile.createdAt;
  // Exercise the earlier chat-only upgrade and manual fallback independently.
  localStorage.setItem(key+"/auto-phone-v1","done");
  localStorage.setItem(key+"/original","guest:old");
  localStorage.setItem(key+"/first-player","player:first");
  localStorage.setItem(app+"_player_social_v1",JSON.stringify({token:"fixture",profile}));
  localStorage.setItem(meta,JSON.stringify({displayName:profile.displayName,activeCharacterId:character,
    chats:Object.fromEntries([character,...others].map(id=>[id,{remark:"",unreadCount:0}])),memories:[]}));
  async function put(dbName,store,records){
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>request.result.createObjectStore(store,{keyPath:"id"});
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction(store,"readwrite");
        for(const row of records)tx.objectStore(store).put(row);
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onabort=()=>reject(tx.error);
      };
    });
  }
  if(branch){
    const config={id:story,name:"舊日旅行",storySettings:{},createdAt:stamp-3600000,updatedAt:stamp-60000};
    localStorage.setItem(partition+app+(multi?"_active_story_v1":"_active_story_branch_v1"),story);
    if(multi)localStorage.setItem(partition+app+"_story_profiles_v1",JSON.stringify({profiles:[config]}));
    else await put(partition+app+"-story-saves-v1","saves",[{...config,app,version:1,branch:true,branchId:story,
      livePhone:true,auto:false,sourceStoryName:config.name,sourceStoryId:base,roleOwner:owner}]);
  }
  const row=(roleOwner,content,offset,role="user")=>({id:crypto.randomUUID(),roleOwner,role,
    type:"text",content,time:stamp+offset,reactions:[],replyTo:null});
  const source={db:prefix+app+"-line-history",id:character+(branch&&multi?"::story::"+story:"")};
  const main={db:app+"-line-history",id:character};
  const messages=[row("player:first",words.first,-600000),row(owner,words.a,-300000),
    row(owner,words.reply,-180000,"assistant"),row(owner,words.b,-60000)];
  const current=row("player:new",words.current,30000);
  if(branch)await put(main.db,"chats",[{id:main.id,messages:[current],updatedAt:current.time}]);
  else messages.push(current);
  const more=others.map(id=>({id:id+(branch&&multi?"::story::"+story:""),updatedAt:stamp-50000,
    messages:[row("player:first",words.first,-550000),row(owner,words[id],-50000)]}));
  await put(source.db,"chats",[{id:source.id,messages,updatedAt:messages.at(-1).time},...more]);
  const rooms=[character,...others];
  return {base,meta,source:{db:source.db,ids:[source.id,...more.map(item=>item.id)]},main:{db:main.db,ids:rooms}};
}

async function readRooms({db,ids}){
  return new Promise((resolve,reject)=>{
    const request=window.indexedDB.open(db);
    request.onupgradeneeded=()=>request.transaction.abort();
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const handle=request.result,tx=handle.transaction("chats","readonly"),rooms=[];
      for(const id of ids){
        const read=tx.objectStore("chats").get(id);
        read.onsuccess=()=>rooms.push((read.result?.messages||[]).map(m=>[m.roleOwner,m.role,m.content,m.time]));
      }
      tx.oncomplete=()=>{handle.close();resolve(rooms)};
      tx.onabort=()=>{handle.close();reject(tx.error)};
    };
  });
}

async function run(browser,branch){
  const context=await browser.newContext({serviceWorkers:"block",reducedMotion:"reduce",viewport:{width:390,height:844}});
  try{
    const page=await context.newPage(),leaks=[];
    page.setDefaultTimeout(30000);
    const dialogs=[],errors=[];
    let recoveryLoads=0;
    page.on("pageerror",error=>errors.push(error.message));
    page.on("dialog",dialog=>{dialogs.push(dialog.message());return dialog.accept()});
    const profile={id:"new",friendCode:game+"-12345678",displayName:"小雨",avatar:"",createdAt:Date.now()-120000};
    const privateText=Object.values(words).map(text=>text.slice(2,-2));
    await context.route("**/*",route=>{
      const req=route.request(),url=new URL(req.url()),file=url.pathname.slice(1);
      const outgoing=[req.url(),req.postData(),JSON.stringify(req.headers())].join(" ");
      for(const excerpt of privateText){
        if(outgoing.includes(excerpt)||outgoing.includes(encodeURIComponent(excerpt)))leaks.push(file);
      }
      if(url.hostname==="phone.test"){
        if(file==="assets/guest-recovery.js")recoveryLoads++;
        if(file==="seed")return route.fulfill({body:"seed",contentType:"text/html"});
        if(!file)return route.fulfill({path:path.join(root,"index.html"),contentType:"text/html; charset=utf-8"});
        if(/^assets\/[\w./-]+\.(?:css|js|mjs|json)$/.test(file)&&fs.existsSync(path.join(root,file)))
          return route.fulfill({path:path.join(root,file)});
        return route.fulfill({status:404,body:""});
      }
      const json={};
      if(file==="health")json.socialStorageConfigured=true;
      if(file==="social/me")json.profile=profile;
      if(file==="social/friends")Object.assign(json,{friends:[],incoming:[],outgoing:[]});
      if(file==="social/conversations")json.conversations=[];
      return route.fulfill({json,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"POST,GET,OPTIONS"}});
    });
    await page.goto("https://phone.test/seed");
    const data=await page.evaluate(seed,{app,character,profile,branch,words,others});
    const foreign=rooms=>rooms.map(rows=>rows.filter(([owner])=>owner!=="player:new"));
    const original=foreign(await page.evaluate(readRooms,data.source));
    const click=selector=>page.locator(selector).first().evaluate(el=>el.click());
    const room=page.locator('[data-line-action="open-chat"][data-character-id="'+character+'"]').first();
    async function openLine(){
      await page.locator('#homeScreen [data-app="line"]').first().waitFor({state:"attached"});
      if(!await page.locator("#homeScreen.visible").count()){
        await click("#lockScreen");
        for(const digit of game)await click('[data-key="'+digit+'"]');
      }
      await page.waitForSelector("#homeScreen.visible");
      await click('[data-app="line"]');
    }
    async function checkHistory(){
      assert.deepEqual(dialogs,[],"automatic recovery requires no answers");
      assert.equal(await page.locator("dialog[open]").count(),0);
      assert.equal(await page.evaluate(()=>StoryPhone.id),data.base,"recovery must stay in the current story");
      assert.equal(await page.evaluate(()=>StoryPhone.accountAtLaunch()),"player:new");
      assert.ok(await page.evaluate(meta=>StoryPhone.physicalStorage.getItem(meta),data.meta));
      const source=await page.evaluate(readRooms,data.source);
      assert.deepEqual(foreign(source),original,"the original guest and other player's records must stay intact");
      const current=await page.evaluate(readRooms,data.main);
      const owned=current.map(rows=>rows.filter(([owner])=>owner==="player:new").map(([,role,content])=>[role,content]));
      assert.deepEqual(owned,[
        [["user",words.a],["assistant",words.reply],["user",words.b],["user",words.current]],
        ...others.map(id=>[["user",words[id]]])
      ],"recover all rooms once, retaining the new account's messages and excluding other players");
    }
    async function checkChat(id){
      const group=id==="mayday-group";
      const target=group?'[data-line-action="open-group-chat"],[data-line-action="open-mayday-group"]':
        '[data-line-action="open-chat"][data-character-id="'+id+'"]';
      const expected=id===character?[words.a,words.reply,words.b,words.current]:[words[id]];
      await page.locator(target).first().click();
      const input=page.locator(group?"#lineGroupMessageInput":"#lineMessageInput");
      await input.waitFor();
      assert.ok(await input.isEditable(),"the original chat composer must be usable");
      const rows=page.locator(group?".line-group-message-row":".line-message-row");
      const messages=await rows.allTextContents();
      assert.equal(messages.length,expected.length,id+" must show exactly the recovered and current messages");
      expected.forEach((text,i)=>assert.ok(messages[i].includes(text),id+" must preserve the conversation order"));
      assert.ok(!messages.join("").includes(words.first),"no cross-account data");
      if(id===character){
        await input.fill("未發送的測試草稿");
        assert.equal(await input.inputValue(),"未發送的測試草稿");
        await input.fill("");
      }
      await click('[data-line-action="back"]');
    }
    await page.goto("https://phone.test/");
    for(let attempt=0;attempt<2;attempt++){
      if(attempt)await page.reload();
      await openLine();
      await room.filter({hasText:words.current}).waitFor();
      await checkHistory();
      for(const id of [character,...others])await checkChat(id);
      await checkHistory();
      assert.equal(recoveryLoads,1,"the upgrade module should only load on the first visit");
      assert.deepEqual(errors,[]);
    }
    assert.deepEqual(leaks,[],"recovery must stay on this device");
  }finally{await context.close()}
}

test("Guest LINE history reappears in the same chats after refresh, without prompts or duplicates",{
  skip:!chromium||!fs.existsSync(executablePath)
},async t=>{
  const browser=await chromium.launch({headless:true,executablePath,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
  try{
    await t.test("original story",()=>run(browser,false));
    await t.test("non-default story",()=>run(browser,true));
  }finally{await browser.close()}
});
