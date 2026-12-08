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
