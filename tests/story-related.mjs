// Run with a local Chromium and Playwright. No network or real player data.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {test} from "node:test";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const html=read("index.html");
const phone=html.match(/data-phone="(\d+)"/)[1],multi=phone==="1206",app=multi?"1206ashin":"1128hbd";
let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
function fn(name){
  const start=html.indexOf("function "+name+"("),end=html.indexOf("\n",start);
  assert(start>=0,name);
  return html.slice(html.lastIndexOf("\n",start)+1,html[end-1]==="}"?end:html.indexOf("\n  }",end)+4);
}
const code=["roleKeyForStory","lineOwnedScopes","lineOwnsExperience","lineOwnedRows","dateReadable","dateReservedIds",
  "dateRecordAllowed","dateRelationshipMemoryKey","dateHistoryStorageKey","deleteStoryRelatedData"].map(fn).join("\n");
test(phone+" story removal respects app, story, linked guest, mixed-account rows and active reset",{skip:!chromium},async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true});
  try{
    const page=await browser.newPage();
    await page.route("**/*",r=>r.fulfill({body:'<html data-phone="'+phone+'"><body></body></html>',contentType:"text/html"}));
    await page.goto("https://game.test/");
    await page.evaluate(app=>{
      localStorage.setItem(app+"_player_social_v1",JSON.stringify({token:"test",profile:{id:"A"}}));
      localStorage.setItem(app+":role-guest-v2/first-player","player:A");
      localStorage.setItem(app+":role-guest-v2/original","guest:linked");
    },app);
    await page.addScriptTag({content:read("assets/story-phone.js")});
    await page.addScriptTag({content:`
      const app='${app}',LINE_STORY_SAVE_APP=app,LINE_STORY_SAVE_IS_1206=${multi},lineFirstPlayer="player:A",
        lineOriginalGuest="guest:linked",rolePlayerScope=()=>lineFirstPlayer,roleCanonicalId=id=>id,
        lineStoryHistoryId=${multi}?(x=>x):undefined,LINE_CALL_HISTORY_STORAGE_KEY="calls",LINE_CALL_CHARACTER_ID="lead",LINE_TIMELINE_STORAGE_KEY="timeline",
        LINE_PLAYLIST_STORAGE_KEY="playlist",LINE_CALL_HISTORY_DB_NAME=app+"-line-calls",
        LINE_VOOM_DB_NAME=app+"-line-voom",LINE_STORY_DOC_DB_NAME=app+"-story-documents",
        WALLPAPER_DB_NAME=app+"-phone-wallpapers";
      ${code}`});
    const result=await page.evaluate(async multi=>{
      const target=StoryPhone.forStory("second"),other=StoryPhone.forStory("third"),here=StoryPhone;
      const put=(p,k,v)=>p.localStorage.setItem(k,JSON.stringify(v)),read=(p,k)=>JSON.parse(p.localStorage.getItem(k));
      const me={roleOwner:"player:A"},guest={roleOwner:"guest:linked"},them={roleOwner:"player:B"};
      const both=[me,guest,them],suffix=multi?"::story::second":"",story=multi?"second":"main";
      const diary=app+"-shared-journal-v1::story::"+story,base=app+"-date-v1"+suffix;
      const claim="local-date-claims-v1/"+encodeURIComponent(base);
      const ig=app+":ig:v1:"+(multi?"second:":"")+"0",myIG=target.prefix+ig+":player:A";
      const call="lead"+suffix+"::call-history",calls="calls::"+call;
      const shot=owner=>roleKeyForStory("second",owner)+"/x-v1/0/shot";
      const tables={
        media:[app+"-x-media-v1","shots",[{id:shot("player:A")},{id:shot("player:B")}]],
        calls:[LINE_CALL_HISTORY_DB_NAME,"calls",[{id:call,records:both},{id:"keep",records:[me]}]],
        docs:[LINE_STORY_DOC_DB_NAME,"documents",[{id:"a",storyId:"second"},{id:"b",storyId:"second",...them}]],
        posts:[LINE_VOOM_DB_NAME+(multi?"::second":""),"posts",[{...me,id:"mine"},{...them,id:"foreign",comments:[...both,{}]}]],
        photos:[WALLPAPER_DB_NAME,"photos",[{id:"a",album:"shared",storyId:"second"},{id:"b",album:"library"}]],
        ig:["phone-ig-v1","accounts",[myIG,[myIG,"media","1"],target.prefix+ig+":player:B"]]
      };
      async function table(kind,write){
        const [dbName,store,items]=tables[kind];
        const db=await new Promise((ok,no)=>{
          const q=(kind==="ig"?window.indexedDB:target.indexedDB).open(dbName);
          q.onupgradeneeded=()=>q.result.createObjectStore(store,kind==="ig"?undefined:{keyPath:"id"});
          q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);
        });
        try{return await new Promise((ok,no)=>{
          const t=db.transaction(store,write?"readwrite":"readonly"),object=t.objectStore(store);
          if(write)for(const item of items)kind==="ig"?object.put("media",item):object.put(item);
          const r=kind==="ig"?object.getAllKeys():object.getAll();
          t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error);
        })}finally{db.close()}
      }
      for(const kind of Object.keys(tables))await table(kind,true);
      put(target,claim,{records:[{...them,archiveId:"claimed"},{...me,archiveId:"self"}]});
      put(target,base+":history-v1",[...both,{archiveId:"claimed"}]);
      put(target,base+":player:A:relationship-memory-v1",{events:["hidden"]});
      put(target,base+":guest:linked",{turns:[]});
      put(target,diary,{v:1,folders:both.map(x=>({owner:x.roleOwner,id:x.roleOwner}))});
      const draft=diary+"/draft/player:A/rev/1";
      target.sessionStorage.setItem(draft,"draft");
      for(const p of [target,other])put(p,"unrelated-key",me);
      const note=ig+":memory:lead";
      for(const owner of ["player:A","player:B"])put(target,note+":"+owner,["text"]);
      put(target,note,["legacy"]);
      put(target,calls,{records:both});
      put(target,"playlist"+suffix,{songs:both});
      put(target,"timeline"+suffix,{events:both});
      const ownBase=app+"-date-v1"+(multi?"::story::default":"");
      put(here,ownBase,{turns:[me]});
      put(here,"calls::lead::call-history",{records:[me]});
      let guarded=false;
      try{await deleteStoryRelatedData(here)}catch{guarded=true}
      await deleteStoryRelatedData(target);
      const saved=read(here,ownBase);
      await deleteStoryRelatedData(here,{reset:true});
      return {guarded,saved,reset:read(here,ownBase),activeCall:read(here,"calls::lead::call-history"),
        untouched:read(other,"unrelated-key"),draft:target.sessionStorage.getItem(draft),
        diary:read(target,diary),history:read(target,base+":history-v1"),claims:read(target,claim),
        linked:read(target,base+":guest:linked"),summary:read(target,base+":player:A:relationship-memory-v1"),
        ig:[read(target,note),read(target,note+":player:A"),read(target,note+":player:B")],
        calls:read(target,calls),playlist:read(target,"playlist"+suffix),timeline:read(target,"timeline"+suffix),
        data:Object.fromEntries(await Promise.all(Object.keys(tables).map(async k=>[k,await table(k,false)])))};
    },multi);
    const me={roleOwner:"player:A"},them={roleOwner:"player:B"};
    assert(result.guarded);assert.deepEqual(result.saved,{turns:[me]});
    assert.deepEqual(result.activeCall,{records:[me]});assert.deepEqual(result.untouched,me);
    for(const key of ["reset","draft","linked","summary"])assert.equal(result[key],null,key);
    assert.deepEqual(result.history,[them,{archiveId:"claimed"}]);
    assert.deepEqual(result.claims.records,[{...them,archiveId:"claimed"}]);
    assert.deepEqual(result.diary.folders,[{owner:"player:B",id:"player:B"}]);
    assert.deepEqual(result.ig,[null,null,["text"]]);
    assert.deepEqual(result.playlist.songs,[them]);assert.deepEqual(result.timeline.events,[them]);
    assert.deepEqual(result.calls.records,[them]);
    const {calls,docs,posts,photos,ig}=result.data;
    assert.deepEqual(calls.find(r=>r.id==="keep").records,[me]);
    assert.deepEqual(calls.find(r=>r.id!=="keep").records,[them]);
    assert.deepEqual(posts,[{...them,id:"foreign",comments:[them,{}]}]);
    assert.deepEqual(photos.map(p=>p.id),["b"]);assert.deepEqual(docs.map(d=>d.id),["b"]);
    assert.equal(result.data.media.length,1);assert.match(result.data.media[0].id,/player:B/);
    assert.equal(ig.length,1);assert.match(ig[0],/:player:B$/);
  }finally{await browser.close()}
});
