// Exercise both sides of the push route with no real phone, notification or provider.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const file=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=file("index.html"),sw=file("sw.js"),id="0123456789abcdef".repeat(2);
const now=Date.now(),payload={novelJob:id,expires:now+60000};
const scope="https://example.test/phone/";
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function service(){
  const routes={novels:[{id,storyId:"one",owner:"guest:one",expires:now+60000}],active:"one",player:"guest:one"};
  const listeners={},notifications=[],messages=[],opened=[];
  const clients=[{url:scope+"reader",postMessage:data=>messages.push(data),focus(){}},
                 {url:"https://example.test/other/",postMessage:assert.fail}];
  const self={addEventListener:(type,fn)=>listeners[type]=fn,
    registration:{scope,showNotification:(title,opts)=>notifications.push({title,...opts})},
    clients:{matchAll:()=>clients,openWindow:url=>opened.push(url)}};
  runInNewContext(sw+"\nlinePushRoute=key=>routes[key];linePushPersistMessage=fail;",{self,routes,URL,fail:assert.fail});
  const run=(type,init)=>{
    let work;
    listeners[type]({...init,waitUntil:promise=>work=promise});
    assert.ok(work);
    return work;
  };
  return {routes,clients,notifications,messages,opened,
    push:data=>run("push",{data:{json:()=>data}}),
    tap:()=>run("notificationclick",{notification:{data:notifications[0].data,close(){}}})};
}
test("a novel push has no content, LINE writes or unrelated browser recipients",async()=>{
  const s=service();
  await s.push({...payload,body:"private",title:"private",characterId:"monster",replyKey:id});
  assert.equal(s.notifications.length,1);
  assert.equal(s.notifications[0].title,"劇本殺");
  assert.doesNotMatch(JSON.stringify(s.notifications),/private|monster|LINE/);
  assert.deepEqual(s.messages.map(m=>m.type),["NOVEL_READY"]);
  assert.equal(s.messages[0].systemShown,true);
  await s.tap();
  assert.deepEqual(s.messages.map(m=>m.type),["NOVEL_READY","NOVEL_OPEN"]);
  s.clients.length=0;
  await s.tap();
  assert.deepEqual(s.opened,[scope+"#novelJob="+id]);
  s.routes.active="two";
  await s.tap();
  assert.equal(s.opened.length,1);
});
test("drop expired, unknown, cancelled and other-account routes",async()=>{
  const s=service();
  for(const novelJob of ["",null,"a".repeat(32),"b".repeat(31)])await s.push({...payload,novelJob});
  await s.push({...payload,expires:now-1});
  s.routes.player="another";
  await s.push(payload);
  s.routes.player="guest:one";
  s.routes.active="another";
  await s.push(payload);
  s.routes.active="one";
  s.routes.novels=[];
  await s.push(payload);
  assert.equal(s.notifications.length,0);
  assert.equal(s.messages.length,0);
});

function page(){
  let current=null;
  const handlers={},events=[],ids=new Set([id]);
  const env={window:{addEventListener:(key,fn)=>handlers[key]=fn,location:{hash:"#novelJob="+id,pathname:"/a",search:"?x=y"},
      NovelJobs:{has:key=>ids.has(key),select:key=>events.push(key),wake:()=>events.push("wake")}},
    history:{replaceState:(state,label,url)=>events.push(url)},
    StoryPhone:{assertCurrent(){},leaving:false},linePushStoryId:()=>"one",roleKey:()=>"p",lineStoryMemoryResetAt:()=>0,
    phoneScreen:{querySelector:()=>current,appendChild:b=>current=b},
    lineMessageNotificationTimer:null,queueMicrotask,setTimeout:(fn,ms)=>{if(!ms)fn();return 1},clearTimeout(){},
    lineViewingReplyRoom:()=>false,iconSvg:{line:"<svg></svg>",simulator:"<svg>book</svg>"},lineEscape:v=>v,
    homeScreen:{classList:{contains:()=>false}},activeApp:null,lockedCamera:false,lineCallActive:false,phoneCallMode:"",
    launchApp:app=>events.push(app),confirm:()=>false,
    document:{addEventListener:(type,fn)=>handlers[type]=fn,hidden:false,createElement:()=>{
      const b={dataset:{},setAttribute:(k,v)=>b[k]=v,querySelectorAll:()=>[],querySelector:()=>({remove(){}}),
        addEventListener:(k,fn)=>b[k]=fn,remove:()=>current=null};
      return b;
    }}};
  const section=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)+1));
  runInNewContext(section("  function lineReplyCountsKey(","  function lineReplyCounts(")+
    section("  function lineScheduleReplyBanner(","  function lineMarkReplyRead(")+
    section("  function lineQueueBanners(","  async function lineOpenCharacterChatFromNotification(")+
    section("  let linePendingMessageNotifications=", "  "+'if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",lineSocialHandleServiceWorkerMessage);'),env);
  return {env,events,ids,handlers,alerts:env.window.NovelAlerts,get banner(){return current}};
}
test("cold and warm notification taps respect the game lock and recheck ownership after unlock",()=>{
  const a=page();
  a.handlers.DOMContentLoaded();
  assert.deepEqual(a.events,["/a?x=y"]);
  a.env.homeScreen.classList.contains=()=>true;
  a.alerts.resume();
  a.alerts.resume();
  assert.deepEqual(a.events,["/a?x=y",id,"simulator"]);
  assert.match(html,/function finishUnlock\([^]*?window\.NovelAlerts\?\.resume\(\)/);
  const b=page();
  b.env.lineSocialHandleServiceWorkerMessage({data:{type:"NOVEL_OPEN",novelJob:id}});
  b.ids.clear();
  b.env.homeScreen.classList.contains=()=>true;
  b.alerts.resume();
  assert.equal(b.events.length,0);
});
test("tap opens the intended book only on request and keeps existing edits when declined",async()=>{
  const p=page();
  p.env.activeApp="notes";
  p.alerts.notify(id,true);
  assert.match(p.banner.innerHTML,/新章寫好了/);
  assert.doesNotMatch(p.banner["aria-label"],/LINE/);
  assert.equal(p.events.length,0);
  p.banner.click();
  await tick();
  assert.deepEqual(p.events,[id,"simulator"]);
  assert.equal(p.banner,null);
  p.alerts.notify(id,true);
  assert.equal(p.banner,null);
  const b=page();
  b.env.activeApp="simulator";
  b.alerts.open(id);
  assert.equal(b.events.length,0);
  b.env.lineSocialHandleServiceWorkerMessage({data:{type:"NOVEL_READY",novelJob:id,systemShown:true}});
  assert.deepEqual(b.events,["wake"]);
  b.alerts.notify(id,true);
  assert.equal(b.banner,null);
});
