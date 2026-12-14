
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
async function linePushIsActive(storyId) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(LINE_PUSH_APP_PREFIX + "-push-route-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("routing");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    const active = await new Promise((resolve, reject) => {
      const req = db.transaction("routing").objectStore("routing").get("active");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return active === undefined || active === storyId;
  } finally { db.close(); }
}
async function linePushPersistMessage(data) {
  const characterId = String(data.characterId || "");
  if (!LINE_PUSH_CHARACTER_IDS.includes(characterId)) return 0;
  const historyId = linePushHistoryId(characterId, data.storyId);
  const db = await linePushOpenHistoryDb(data.storyId);
  try {
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction("chats", "readonly");
      const request = tx.objectStore("chats").get(historyId);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Unable to read LINE history"));
    });
    const messages = Array.isArray(record && record.messages) ? record.messages.slice() : [];
    const parts = Array.isArray(data.parts) ? data.parts.slice(0, 2) : [String(data.body || "")];
    const sentAt = Number(data.sentAt) || Date.now();
    let added = 0;
    for (let index = 0; index < parts.length; index++) {
      const content = String(parts[index] || "").trim().slice(0, 280);
      if (!content) continue;
      const id = "push-" + String(data.id || sentAt) + "-" + index;
      if (messages.some(message => message && message.id === id)) continue;
      messages.push({ id, role: "assistant", content, time: sentAt + index, proactiveMessage: true, pushMessage: true, ...(data.proactiveTest ? { proactiveTest: true } : {}) });
      added++;
    }
    const updated = {
      ...(record || {}),
      id: historyId,
      messages,
      unreadCount: Math.max(0, Number(record && record.unreadCount) || 0) + added,
      // Keep the last real delivery for cooldown and quota tracking.
      ...(data.proactiveTest ? {} : {
        lastPushSentAt: sentAt,
        lastPushActivityAt: Number(data.lastActivityAt) || 0
      }),
      lastPushId: String(data.id || "")
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction("chats", "readwrite");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Unable to save LINE history"));
      tx.onabort = () => reject(tx.error || new Error("LINE history save aborted"));
      tx.objectStore("chats").put({ ...updated, updatedAt: Date.now() });
    });
    const all = await new Promise((resolve, reject) => {
      const tx = db.transaction("chats", "readonly");
      const request = tx.objectStore("chats").getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error("Unable to count unread LINE messages"));
    });
    const totalUnread = all.reduce((sum, item) => {
      if (!item || !LINE_PUSH_CHARACTER_IDS.some(id => item.id === linePushHistoryId(id, data.storyId))) return sum;
      return sum + Math.max(0, Number(item.unreadCount) || 0);
    }, 0);
    return totalUnread;
  } finally {
    db.close();
  }
}
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (_) {}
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
    let totalUnread;
    try {
      totalUnread = await linePushPersistMessage(data);
    } catch (error) {
      console.warn(LINE_PUSH_APP_PREFIX + " push message could not be persisted:", error);
    }
    // A queued delivery may arrive after a switch. Keep it in its own chat
    // without showing the old message or badge over the newly active phone.
    if (!await linePushIsActive(data.storyId).catch(() => true)) return;
    await self.registration.showNotification(title, options);
    try {
      if (totalUnread !== undefined && self.navigator && typeof self.navigator.setAppBadge === "function") {
        if (totalUnread > 0) await self.navigator.setAppBadge(totalUnread);
        else if (typeof self.navigator.clearAppBadge === "function") await self.navigator.clearAppBadge();
      }
    } catch (_) {}
    const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url?.startsWith(self.registration.scope) && typeof client.postMessage === "function") {
        client.postMessage({ type: "LINE_PUSH_RECEIVED", characterId, storyId: String(data.storyId || ""), pushId: String(data.id || "") });
      }
    }
  })());
});

self.addEventListener("notificationclick",event=>{
  const data=event.notification.data&&typeof event.notification.data==="object"?event.notification.data:{};
  event.notification.close();
  event.waitUntil((async()=>{
    const scopeUrl=new URL(self.registration.scope);
    const clientsList=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of clientsList){
      let clientUrl;
      try{clientUrl=new URL(client.url)}catch(_){continue}
      if(clientUrl.origin!==scopeUrl.origin||!clientUrl.pathname.startsWith(scopeUrl.pathname))continue;
      if("focus" in client)await client.focus();
      if(data.type==="LINE_OPEN_CHARACTER_CHAT"&&typeof client.postMessage==="function"){
        client.postMessage({type:"LINE_OPEN_CHARACTER_CHAT",characterId:String(data.characterId||""),storyId:String(data.storyId||"")});
      }
      return;
    }
    if(self.clients.openWindow){
      const target=new URL(self.registration.scope);
      if(data.type==="LINE_OPEN_CHARACTER_CHAT"&&data.characterId){
        target.searchParams.set("lineNotification",String(data.characterId));
        if(data.storyId)target.searchParams.set("lineStory",String(data.storyId));
      }
      return self.clients.openWindow(target.toString());
    }
  })());
});
