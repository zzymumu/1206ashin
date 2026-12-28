
if(typeof importScripts==="function")importScripts("./assets/line-calendar.js?v=20261217tw","./assets/line-reply.js?v=20261217c");
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
const LINE_PUSH_HISTORY_DB = "1206ashin-line-history";
const LINE_PUSH_APP_PREFIX = "1206ashin";
const LINE_PUSH_CHARACTER_IDS = ["monster", "ashin", "masa", "stone", "guanyou", "chen"];
function linePushHistoryId(characterId, storyId) {
  const id = String(characterId || "");
  const story = String(storyId || "");
  return story && story !== "default" ? id + "::story::" + story : id;
}
function linePushOpenHistoryDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LINE_PUSH_HISTORY_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("chats")) db.createObjectStore("chats", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open LINE history"));
    request.onblocked = () => reject(new Error("LINE history database is busy"));
  });
}
async function linePushRoute(key) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(LINE_PUSH_APP_PREFIX + "-push-route-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("routing");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("routing").objectStore("routing").get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally { db.close(); }
}
async function linePushIsActive(storyId) {
  const active = await linePushRoute("active");
  return active === undefined || active === storyId;
}
async function linePushFollowRoute(data) {
  const route = await linePushRoute("follow");
  const scope = data.followScope || data.dailyFollow?.scope;
  if (!scope || route?.scope !== scope || route.storyId !== data.storyId) return null;
  if (data.followOf && route.closed >= data.followOf) return null;
  return route;
}
// Check the actual conversation on this phone even if a reply was offline or
// the cancellation and Web Push crossed in flight. Never show an orphan nudge.
function linePushFollowParent(data, messages) {
  const key = data.followOf;
  if (!Number.isInteger(key) || key<=0 || key%10>=5 || data.id!=="daily-follow-"+key) return null;
  for (let i=messages.length-1; i>=0; i--) {
    const m=messages[i];
    if (!m || m.proactiveTest || !["user","assistant"].includes(m.role)) continue;
    if (m.role==="assistant" && m.pushMessage && m.id==="push-daily-"+key+"-0" &&
        m.dailyFollow?.scope===data.followScope && m.dailyFollow.key===key &&
        m.roleOwner===data.roleOwner) return m;
    return null;
  }
  return null;
}
async function linePushPersistMessage(data) {
  const characterId = String(data.characterId || "");
  if (!LINE_PUSH_CHARACTER_IDS.includes(characterId)) return null;
  const historyId = linePushHistoryId(characterId, data.storyId);
  const db = await linePushOpenHistoryDb(data.storyId);
  try {
    const insert = () => new Promise((resolve, reject) => {
      // Check and append in one IndexedDB transaction, including overlapping pushes.
      const tx = db.transaction("chats", "readwrite");
      const store = tx.objectStore("chats");
      let result=null;
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error || new Error("Unable to save LINE history"));
      const request = store.get(historyId);
      request.onsuccess = () => {
        const record = request.result || {};
        const messages = Array.isArray(record.messages) ? record.messages : [];
        const now = Date.now();
        if (data.followOf) {
          const parent = linePushFollowParent(data,messages);
          if (!parent || now>=data.expires) return;
          // A delayed original must never be followed immediately on reconnect.
          const delay=parent.receivedAt+30*60000-now;
          if (!Number.isFinite(delay) || delay>10000) return;
          if (delay>0) { result=delay; return; }
        }
        const parts = Array.isArray(data.parts) ? data.parts.slice(0, 2) : [String(data.body || "")];
        const sentAt = Number(data.sentAt) || now;
        let added = 0;
        for (let index = 0; index < parts.length; index++) {
          const content = String(parts[index] || "").trim().slice(0, 280);
          if (!content) continue;
          const id = "push-" + String(data.id || sentAt) + "-" + index;
          if (messages.some(message => message?.id === id && message.roleOwner === data.roleOwner)) continue;
          messages.push({id,role:"assistant",content,time:sentAt+index,proactiveMessage:true,pushMessage:true,
            ...(data.roleOwner ? {roleOwner:data.roleOwner} : {}),
            ...(data.dailyFollow ? {dailyFollow:data.dailyFollow,receivedAt:now} : {}),
            ...(data.followOf ? {followOf:data.followOf} : {}),
            ...(data.proactiveTest ? {proactiveTest:true} : {})});
          added++;
        }
        if (!added) return;
        store.put({...record,id:historyId,messages,updatedAt:now,
          unreadCount:Math.max(0,Number(record.unreadCount)||0)+added,
          ...(data.proactiveTest || data.followOf ? {} : {
            lastPushSentAt:sentAt,lastPushActivityAt:Number(data.lastActivityAt)||0
          }),
          lastPushId:String(data.id||"")
        });
        result=0;
      };
    });
    let wait=await insert();
    if (wait>0) {
      await new Promise(resolve=>setTimeout(resolve,wait));
      if (!await linePushFollowRoute(data) || !await linePushIsActive(data.storyId)) return null;
      wait=await insert();
    }
    if (wait!==0) return null;
    // The message is committed. Badge calculation is optional and shouldn't
    // load the photos and conversations of every other story into memory.
    try {
      const store=db.transaction("chats","readonly").objectStore("chats");
      const counts=await Promise.all(LINE_PUSH_CHARACTER_IDS.map(id=>new Promise((resolve,reject)=>{
        const req=store.get(linePushHistoryId(id,data.storyId));
        req.onsuccess=()=>resolve(Math.max(0,Number(req.result?.unreadCount)||0));
        req.onerror=()=>reject(req.error);
      })));
      return counts.reduce((total,n)=>total+n,0);
    } catch { return undefined; }
  } finally {
    db.close();
  }
}
self.addEventListener("message",event=>{
  if(event.data?.type!=="LINE_BACKGROUND_CHAT"||!event.source?.url?.startsWith(self.registration.scope))return;
  const box=LineReplyDelivery.storage(LINE_PUSH_APP_PREFIX);
  event.waitUntil(box.start("https://1206ashin-line-ai.332128272.workers.dev",event.data.payload).catch(()=>{}));
});
// Validate the local story and account both at delivery and on a later tap.
async function novelPushCurrent(id) {
  if(typeof id!=="string"||!/^[a-f0-9]{32}$/.test(id))return false;
  const [routes,active,owner]=await Promise.all(["novels","active","player"].map(linePushRoute));
  return !!owner&&routes?.some(row=>row.id===id&&row.expires>Date.now()&&row.owner===owner&&row.storyId===active);
}
async function novelPush(data) {
  const id=data.novelJob;
  if(!Number.isSafeInteger(data.expires)||data.expires<=Date.now()||!await novelPushCurrent(id).catch(()=>false))return;
  let systemShown=false;
  try{
    await self.registration.showNotification("劇本殺",{
      tag:"novel-"+id,body:data.success===false?"這一章沒寫完，進度已保留。":"新章寫好了，點一下繼續閱讀。",
      data:{type:"NOVEL_OPEN",novelJob:id}
    });
    systemShown=true;
  }catch{}
  for(const client of await self.clients.matchAll({type:"window",includeUncontrolled:true})){
    if(client.url?.startsWith(self.registration.scope))client.postMessage({type:"NOVEL_READY",novelJob:id,systemShown});
  }
}
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (_) {}
    if(data?.novelJob!==undefined)return novelPush(data);
    if(data.replyKey!==undefined)return LineReplyDelivery.storage(LINE_PUSH_APP_PREFIX).receive(data,"https://1206ashin-line-ai.332128272.workers.dev",self);
    if(data.calendarKey!==undefined)return LineCalendar.push(self,LINE_PUSH_APP_PREFIX,data);
    data.storyId = String(data.storyId || "default");
    if (data.storyId && !/^[\w-]{1,80}$/.test(data.storyId)) return;
    const characterId = String(data.testCharacterId || data.characterId || "");
    const title = String(data.title || "LINE").slice(0, 48);
    const body = String(data.body || "有新訊息").slice(0, 320);
    const iconValue = String(data.icon || "");
    const icon = iconValue ? new URL(iconValue, self.registration.scope).toString() : undefined;
    const options = {
      body,
      tag: "line-proactive-" + String(data.id || Date.now()),
      renotify: true,
      data: {
        type: "LINE_OPEN_CHARACTER_CHAT",
        characterId,
        storyId: String(data.storyId || "")
      }
    };
    if (icon) options.icon = icon;
    if (data.testCharacterId) return self.registration.showNotification(title, options);
    // Don't replay last night's queued greeting on waking up or after travelling.
    if (/^daily-(?:follow-)?\d+$/.test(String(data.id))) {
      const now=Date.now();
      if (Number(data.expires)>0 && Number(data.expires)<=now) return;
      if (data.zone) {
        try {
          const stamp=zone=>new Intl.DateTimeFormat("en-GB",{
            timeZone:zone,day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
          }).format(now);
          if (stamp(data.zone)!==stamp(undefined)) return;
        } catch { /* Expiry still protects devices without time zone support. */ }
      }
    }
    // The push payload is not an authority on local identity. An obsolete
    // follow-up or a queued daily for a different account must not be reassigned.
    const player=await linePushRoute("player").catch(()=>null);
    if(!player)return;
    data.roleOwner=player;
    if(data.id)options.data.pushId=String(data.id);
    const follow=String(data.id||"").startsWith("daily-follow-");
    if (follow || data.dailyFollow) {
      const route=await linePushFollowRoute(data).catch(()=>null);
      if (follow && (!route || !data.followOf || characterId!=="chen" ||
          !await linePushIsActive(data.storyId).catch(()=>false))) return;
      if(!route||route.owner!==player)return;
    }
    let totalUnread;
    for(let attempt=0;attempt<2;attempt++){
      try {
        totalUnread = await linePushPersistMessage(data);
        if (totalUnread===null) return;
        break;
      } catch (error) {
        // A suspended database can abort its first transaction on wake.
        // Reopen once, retaining the same delivery ID and owner.
        if(attempt||!data.id||error?.name==="QuotaExceededError"){
          console.warn(LINE_PUSH_APP_PREFIX + " push message could not be persisted:", error);
          return;
        }
        if(player!==await linePushRoute("player").catch(()=>null))return;
        if((follow||data.dailyFollow)&&!await linePushFollowRoute(data).catch(()=>null))return;
        if(data.expires&&Date.now()>=data.expires)return;
      }
    }
    // A queued delivery may arrive after a switch. Keep it in its own chat
    // without showing the old message or badge over the newly active phone.
    if (!await linePushIsActive(data.storyId).catch(() => false)) return;
    if(player!==await linePushRoute("player").catch(()=>null))return;
    if (follow && !await linePushFollowRoute(data).catch(()=>null)) return;
    // This scheduled Web Push owns its preview. Tell the page to update
    // history and badges without announcing the same message a second time.
    let systemShown=false;
    try{
      await self.registration.showNotification(title, options);
      systemShown=true;
    }catch{}
    try {
      if (totalUnread !== undefined && self.navigator && typeof self.navigator.setAppBadge === "function") {
        if (totalUnread > 0) await self.navigator.setAppBadge(totalUnread);
        else if (typeof self.navigator.clearAppBadge === "function") await self.navigator.clearAppBadge();
      }
    } catch (_) {}
    const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url?.startsWith(self.registration.scope) && typeof client.postMessage === "function") {
        client.postMessage({ type: "LINE_PUSH_RECEIVED", systemShown, characterId, storyId: String(data.storyId || ""), pushId: String(data.id || "") });
      }
    }
  })());
});

self.addEventListener("notificationclick",event=>{
  const data=event.notification.data&&typeof event.notification.data==="object"?event.notification.data:{};
  event.notification.close();
  event.waitUntil((async()=>{
    if(data.type==="NOVEL_OPEN"&&!await novelPushCurrent(data.novelJob).catch(()=>false))return;
    if(data.type==="LINE_OPEN_REPLY"){
      const route=await LineReplyDelivery.storage(LINE_PUSH_APP_PREFIX).route(data.replyKey,true);
      if(!route)return;
    }
    const scopeUrl=new URL(self.registration.scope);
    const clientsList=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of clientsList){
      let clientUrl;
      try{clientUrl=new URL(client.url)}catch(_){continue}
      if(clientUrl.origin!==scopeUrl.origin||!clientUrl.pathname.startsWith(scopeUrl.pathname))continue;
      if(data.type==="LINE_OPEN_CHARACTER_CHAT"&&(client.frameType==="nested"||
         ![scopeUrl.pathname,scopeUrl.pathname+"index.html"].includes(clientUrl.pathname)))continue;
      if("focus" in client)await client.focus();
      if(data.type==="NOVEL_OPEN"){
        client.postMessage({type:"NOVEL_OPEN",novelJob:data.novelJob});
        return;
      }
      if(data.type==="LINE_OPEN_REPLY"&&LineReplyDelivery.valid(data.replyKey)){
        client.postMessage({type:"LINE_OPEN_REPLY",replyKey:data.replyKey});
        return;
      }
      if(data.type==="LINE_OPEN_CHARACTER_CHAT"&&typeof client.postMessage==="function"){
        client.postMessage({type:"LINE_OPEN_CHARACTER_CHAT",characterId:String(data.characterId||""),storyId:String(data.storyId||""),pushId:String(data.pushId||"")});
      }
      return;
    }
    if(self.clients.openWindow){
      const target=new URL(self.registration.scope);
      if(data.type==="NOVEL_OPEN")target.hash="novelJob="+data.novelJob;
      if(data.type==="LINE_OPEN_REPLY"&&LineReplyDelivery.valid(data.replyKey))target.searchParams.set("lineReply",data.replyKey);
      if(data.type==="LINE_OPEN_CHARACTER_CHAT"&&data.characterId){
        target.searchParams.set("lineNotification",String(data.characterId));
        if(data.storyId)target.searchParams.set("lineStory",String(data.storyId));
        if(data.pushId)target.searchParams.set("linePushId",String(data.pushId));
      }
      return self.clients.openWindow(target.toString());
    }
  })());
});
