self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const clientsList=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of clientsList){
      if("focus" in client)return client.focus();
    }
    if(self.clients.openWindow)return self.clients.openWindow(self.registration.scope);
  })());
});
