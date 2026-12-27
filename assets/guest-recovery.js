// Old builds sometimes switched away from an unpaired guest after registration.
// Never change a phone's routing or hand an entire guest profile to a login.
window.GuestRecovery=(()=>{
  "use strict";
  const changed="帳號或記錄已變更，原有資料已保留。";
  const fail=()=>{throw Error(changed)};
  const nickname=value=>String(value||"").slice(0,24).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim()||"玩家";
  const uuid=/^guest%3A([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i;
  const decode=value=>{try{return JSON.parse(value)}catch{return null}};
  const group="mayday-group";
  // Opening a missing database must not create a replacement for it.
  function readHistory(name){
    return new Promise((resolve,reject)=>{
      const req=window.indexedDB.open(name);
      let absent=false,stopped=false;
      req.onupgradeneeded=()=>{absent=true;req.transaction.abort()};
      req.onblocked=()=>{stopped=true;reject(Error("請先關閉其他遊戲分頁再試。"))};
      req.onerror=event=>{event.preventDefault();if(absent)resolve(null);else reject(req.error)};
      req.onsuccess=()=>{
        const db=req.result;
        if(stopped||!db.objectStoreNames.contains("chats")){db.close();resolve(null)}
        else resolve(db);
      };
    });
  }
  function readRoom(db,id){
    if(!db)return;
    return new Promise((resolve,reject)=>{
      const req=db.transaction("chats","readonly").objectStore("chats").get(id);
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }

  async function recover({app,phone,session,open,fallback,contacts}){
    const multi=app==="1206ashin",root=multi?"default":"main";
    const raw=window.localStorage,store=phone.physicalStorage;
    const guestKey=app+":role-guest-v2",prefix="phone-v1/"+app+"/@account/";
    const resetKey=app+(multi?"-story-memory-reset-at-v1::story::default":"_story_memory_reset_at_v1");
    const marker=guestKey+"/continued-v1";
    const rooms=[multi?"chen":"ashin","monster","masa","stone","guanyou",group];
    function login(){
      if(phone.id!==root||raw.getItem(guestKey)||Number(phone.localStorage.getItem(resetKey))!==0)fail();
      phone.assertCurrent();
      const s=session(),p=s?.profile,me=phone.accountAtLaunch();
      const current=decode(raw.getItem(app+"_player_social_v1"));
      if(!s?.token||current?.token!==s.token||current.profile?.id!==p?.id||!p?.id||
         me!=="player:"+encodeURIComponent(p.id)||phone.localScope(me)!==me||
         !Number.isFinite(p.createdAt)||p.createdAt<=0||current.profile.createdAt!==p.createdAt||
         raw.getItem("phone-restore/"+(multi?"1206":"1128")))fail();
      return {me,token:s.token,at:p.createdAt,name:nickname(p.displayName)};
    }
    // Search only explicitly partitioned guests in this edition. The original
    // phone, unlabelled histories and all account partitions are off limits.
    function sources(user){
      const links=decode(raw.getItem(guestKey+"/linked-players")??"{}");
      const original=raw.getItem(guestKey+"/original"),first=raw.getItem(guestKey+"/first-player");
      if(!original||!first||first===user.me||!links||Array.isArray(links)||typeof links!=="object"||links[user.me])return [];
      const reserved=new Set([original,first,...Object.values(links)]);
      const found=[],visited=new Set();
      for(const key of store.keys()){
        if(!key.startsWith(prefix+"guest%3A")||!key.includes(app+"_line_meta_v2"))continue;
        const token=key.slice(prefix.length).split("/")[0],match=token.match(uuid);
        if(!match||visited.has(token))continue;
        visited.add(token);
        const owner="guest:"+match[1],base=prefix+token+"/";
        if(reserved.has(owner))continue;
        const story=raw.getItem(base+app+(multi?"_active_story_v1":"_active_story_branch_v1"))||root;
        if(!/^[\w-]{1,80}$/.test(story))continue;
        if(multi&&story!==root){
          const profiles=decode(raw.getItem(base+app+"_story_profiles_v1"))?.profiles;
          if(story.length>48||!Array.isArray(profiles)||!profiles.slice(0,20).some(p=>p?.id===story))continue;
        }
        const device=phone.forStory(story).prefix,local=base+(multi?"":device);
        const metaKey=local+app+"_line_meta_v2"+(multi?"::story::"+story:"");
        const meta=decode(store.getItem(metaKey)??(multi&&story===root?store.getItem(local+app+"_line_meta_v2"):null));
        if(!meta?.chats||nickname(meta.displayName)!==user.name)continue;
        const reset=Number(raw.getItem(local+app+(multi?"-story-memory-reset-at-v1::story::"+story:"_story_memory_reset_at_v1")));
        if(!Number.isFinite(reset)||reset<0||reset>=user.at)continue;
        found.push({owner,story,device,local,meta,reset});
        if(found.length>1)break;
      }
      return found;
    }
    function unclaimed(src,room){
      const id=room===group?"mayday":room==="chen"?"ashin":room;
      const key="local-fixed-claims-v1/"+app+"/"+(multi?src.story:"main")+"/"+id;
      // Older versions also used the unprefixed address for some claims.
      return [src.device+key,key].every(k=>{
        const claims=decode(raw.getItem(k)??"[]");
        return Array.isArray(claims)&&claims.every(c=>c&&typeof c==="object"&&"source" in c&&c.source!==src.owner);
      });
    }
    function previousChat(src,room){
      if(room!==group)return src.meta.chats[room]?.messages;
      const item=decode(store.getItem(src.local+app+(multi?"_mayday_group_history::"+src.story:"_line_group_v1")));
      return multi?item:item?.messages;
    }
    function eligible(row,src,user){
      return row?.roleOwner===src.owner&&Number.isFinite(row.time)&&row.time>src.reset&&row.time<=user.at&&
        (row.role==="user"||row.role==="assistant")&&(!row.type||row.type==="text")&&
        typeof row.content==="string"&&!!row.content.trim()&&!row.deleted&&!row.unsent&&!row.recalled&&!row.withdrawn&&
        !row.purchaseNotice&&!row.purchaseContext&&!row.visibleTo&&
        !["failed","reply-failed","sending","pending"].includes(row.deliveryStatus);
    }
    // This upgrade applies to the login present when the fixed build first
    // opens. Never repeat the search on later sign-ins or after a chat reset.
    async function run(){
      const state=raw.getItem(marker);
      if(state==="done")return;
      const me=phone.accountAtLaunch();
      if(!session()?.token||!phone.secondary||phone.localScope(me)!==me||raw.getItem(guestKey)||
          phone.id!==root||Number(phone.localStorage.getItem(resetKey))!==0||state&&state!==me){
        raw.setItem(marker,"done");
        return;
      }
      const user=login();
      // Reserve the migration for this account, including on storage errors.
      raw.setItem(marker,user.me);
      const candidates=sources(user);
      if(candidates.length!==1){raw.setItem(marker,"done");return}
      const src=candidates[0],copies=new Map();
      let sent=false;
      const db=await readHistory((multi?"":src.device)+app+"-line-history");
      try{
        for(const room of rooms){
          if(!unclaimed(src,room))continue;
          const key=room+(multi&&src.story!==root?"::story::"+src.story:"");
          const record=await readRoom(db,key);
          // A cleared chat takes precedence over an obsolete local fallback.
          const rows=record===undefined?previousChat(src,room):record?.messages;
          if(!Array.isArray(rows))continue;
          const messages=[];
          for(const row of rows){
            if(!eligible(row,src,user))continue;
            const {role,time,content,speakerId}=row;
            if(role==="user")sent=true;
            // Never requeue delivery, cross-link replies or copy remote IDs.
            const item={id:crypto.randomUUID(),roleOwner:me,role,time,type:"text",content};
            if(room===group&&["monster","ashin","masa","stone","guanyou"].includes(speakerId))item.speakerId=speakerId;
            messages.push(item);
          }
          if(messages.length)copies.set(room,messages);
        }
      }finally{db?.close()}
      if(!sent){raw.setItem(marker,"done");return}
      const target=await open();
      function validate(){
        const current=login();
        if(user.me!==current.me||user.token!==current.token||user.name!==current.name||
           user.at!==current.at||raw.getItem(marker)!==me)fail();
        const list=sources(current),next=list[0];
        if(list.length!==1||next.owner!==src.owner||next.story!==src.story||next.reset!==src.reset||
           [...copies.keys()].some(room=>!unclaimed(next,room)))fail();
      }
      validate();
      // Commit every room together. Read current rows inside this transaction
      // so new conversations and all other owners' records remain intact.
      let count=0;
      await new Promise((resolve,reject)=>{
        const tx=target.transaction("chats","readwrite"),chats=tx.objectStore("chats");
        const last=[...copies.keys()].at(-1);
        let failure;
        tx.onabort=()=>reject(failure||tx.error||Error(changed));
        tx.oncomplete=resolve;
        for(const [id,messages] of copies){
          const request=chats.get(id);
          request.onsuccess=()=>{
            try{
              const record=request.result;
              const rows=record===undefined?fallback(id)??[]:record?.messages;
              if(!Array.isArray(rows))fail();
              // Also covers a tab closing after commit but before "done".
              const key=m=>JSON.stringify([m.time,m.role,m.content,m.speakerId||""]);
              const seen=new Map();
              for(const m of rows)if(m?.roleOwner===me&&(!m.type||m.type==="text")){
                const k=key(m);
                seen.set(k,(seen.get(k)||0)+1);
              }
              const earlier=messages.filter(m=>{
                const k=key(m),n=seen.get(k);
                if(!n)return true;
                seen.set(k,n-1);
                return false;
              });
              if(earlier.length){
                count+=earlier.length;
                chats.put({...record,id,messages:earlier.concat(rows),updatedAt:Date.now()});
              }
              if(id===last)validate();
            }catch(error){failure=error;tx.abort()}
          };
        }
      });
      phone.assertCurrent();
      await contacts([...copies.keys()].filter(id=>id!==group));
      raw.setItem(marker,"done");
      return {count};
    }
    return navigator.locks?navigator.locks.request(app+"_player_social_v1",run):run();
  }
  return {recover};
})();
