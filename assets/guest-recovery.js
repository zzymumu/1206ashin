// Old builds sometimes switched away from an unpaired guest after registration.
// Resolve the original phone once, before loading the desktop. Keep the
// old message-only migration separate from the reversible phone selector.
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

  async function recover({app,phone,session,open,fallback,contacts},manual=false,automatic=false){
    const multi=app==="1206ashin",root=multi?"default":"main";
    const raw=window.localStorage,store=phone.physicalStorage;
    const guestKey=app+":role-guest-v2",prefix="phone-v1/"+app+"/@account/";
    const resetKey=app+(multi?"-story-memory-reset-at-v1::story::default":"_story_memory_reset_at_v1");
    const marker=guestKey+"/continued-v1";
    const rooms=[multi?"chen":"ashin","monster","masa","stone","guanyou",group];
    function login(){
      if(raw.getItem(guestKey)||!manual&&(phone.id!==root||Number(phone.localStorage.getItem(resetKey))!==0))fail();
      phone.assertCurrent();
      const s=session(),p=s?.profile,me=phone.accountAtLaunch();
      const current=decode(raw.getItem(app+"_player_social_v1"));
      if(!s?.token||current?.token!==s.token||current.profile?.id!==p?.id||!p?.id||
         me!=="player:"+encodeURIComponent(p.id)||!manual&&phone.localScope(me)!==me||
         !Number.isFinite(p.createdAt)||p.createdAt<=0||current.profile.createdAt!==p.createdAt||
         raw.getItem("phone-restore/"+(multi?"1206":"1128")))fail();
      return {me,token:s.token,at:p.createdAt,name:nickname(p.displayName)};
    }
    // Search only explicitly partitioned guests in this edition. The original
    // phone, unlabelled histories and all account partitions are off limits.
    function sources(user,wholePhone=false){
      const links=decode(raw.getItem(guestKey+"/linked-players")??"{}");
      const original=raw.getItem(guestKey+"/original"),first=raw.getItem(guestKey+"/first-player");
      if(!original||!first||!manual&&first===user.me||!links||Array.isArray(links)||typeof links!=="object"||links[user.me])return [];
      const reserved=new Set([original,first,...Object.values(links)]);
      const prior=decode(raw.getItem(guestKey+"/previous-phone-v1"));
      if(prior)reserved.add(prior.guest);
      const found=[],visited=new Set();
      for(const key of store.keys()){
        if(!key.startsWith(prefix+"guest%3A")||!key.includes(app+"_line_meta_v2"))continue;
        const token=key.slice(prefix.length).split("/")[0],match=token.match(uuid);
        if(!match||visited.has(token))continue;
        visited.add(token);
        const owner="guest:"+match[1],base=prefix+token+"/";
        if(reserved.has(owner))continue;
        if(wholePhone){
          const candidates=stories(owner,base,user);
          if(candidates.length)found.push(candidates);
          if(found.length>1)break;
          continue;
        }
        // Retain the original, single-story scope for the earlier text copy.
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
        return Array.isArray(claims)&&claims.every(c=>c&&typeof c==="object"&&"source" in c&&c.source!==src.owner&&!(src.duplicateOf&&c.source===null));
      });
    }
    function previousChat(src,room){
      if(room!==group)return src.meta.chats?.[room]?.messages;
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
    // Each 1206 phone has its own story catalog. The last open story can
    // be empty even when another live story still owns the guest's progress.
    // The shared history database is never an authority for choosing a phone.
    function stories(owner,base,user,first){
      const selected=raw.getItem(base+app+"_active_story_v1")||root;
      const profiles=decode(raw.getItem(base+app+"_story_profiles_v1"))?.profiles;
      const ids=new Set([root]);
      if(Array.isArray(profiles))for(const item of profiles.slice(0,20)){
        if(typeof item?.id==="string"&&/^[\w-]{1,48}$/.test(item.id))ids.add(item.id);
      }
      const result=[];
      for(const story of ids){
        const resetKey=base+app+"-story-memory-reset-at-v1::story::"+story;
        const reset=Number(raw.getItem(resetKey));
        // Never bypass a reset by jumping to a different story.
        if(!Number.isFinite(reset)||reset<0||reset>=user.at){
          if(story===selected)return [];
          continue;
        }
        const metaKey=base+app+"_line_meta_v2";
        const meta=decode(store.getItem(metaKey+"::story::"+story)??(story===root?store.getItem(metaKey):null));
        if(!first&&(!(meta?.chats||Array.isArray(meta?.memories))||nickname(meta.displayName)!==user.name))continue;
        if(first&&Array.isArray(meta?.memories)&&meta.memories.some(m=>m?.roleOwner===first))return [];
        const device=phone.forStory(story).prefix;
        result.push({owner,local:base,device,story,selected,reset,meta:meta||{},duplicateOf:first});
      }
      return result.sort((a,b)=>Number(b.story===selected)-Number(a.story===selected));
    }
    // The first of two concurrent registrations used to take the original
    // guest. Only a signed-in, server-verified pair can use that guest here.
    // Do not sign in to the interrupted account or expose its player rows.
    async function duplicateSource(user){
      const first=raw.getItem(guestKey+"/first-player"),owner=raw.getItem(guestKey+"/original");
      if(!phone.secondary||first===user.me||!/^player:p_[a-f0-9]{32}$/.test(first)||
          !/^player:p_[a-f0-9]{32}$/.test(user.me)||!uuid.test(encodeURIComponent(owner))||
          raw.getItem(guestKey+"/primary-signup-v1"))return;
      const links=decode(raw.getItem(guestKey+"/linked-players")??"{}");
      if(!links||typeof links!=="object"||Array.isArray(links)||links[user.me]||Object.values(links).includes(owner))return;
      const candidates=stories(owner,"",user,first);
      if(!candidates.length)return;
      if(store.keys().some(k=>k.includes(app+":role-friends:v2:"+first+":")&&
         (/::call-history$|\/persona-v1\/|\/recall-v1\//.test(k))))return;
      // Older iOS releases support AbortController but not AbortSignal.timeout.
      // An interrupted check must not look like a negative result or complete
      // the one-time repair. Do not expose response bodies or login details.
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),6500);
      let response;
      try{
        response=await fetch("https://"+app+"-line-ai.332128272.workers.dev/social/check-registration",{
          method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+user.token},
          body:JSON.stringify({firstId:first.slice(7)}),credentials:"omit",cache:"no-store",redirect:"error",
          signal:controller.signal
        });
        if(!response.ok)fail();
        const result=await response.json();
        if(result?.ok!==true||typeof result.duplicate!=="boolean")fail();
        if(!result.duplicate)return;
      }catch{
        const status=response?.status;
        const message=status===401?"LINE 登入已過期，暫時無法核對註冊記錄。請保留資料，不要重新註冊。":
          controller.signal.aborted?"核對註冊記錄逾時。請保留資料，網路穩定後重新開啟遊戲。":
          response?"註冊記錄服務暫時無法使用。請保留資料，稍後重新開啟遊戲。":
          "無法連線核對註冊記錄。請保留資料，連網後重新開啟遊戲。";
        throw Object.assign(new Error(message),{phoneCheck:true});
      }finally{clearTimeout(timer)}
      return candidates;
    }
    // Inspect only a candidate's own registered stories. Prefer the active
    // one, then the unique most recent eligible story on that same phone.
    async function resolveStory(candidates,user){
      const db=await readHistory(app+"-line-history");
      let best,tied=false;
      try{
        for(const src of candidates){
          if(!rooms.every(room=>unclaimed(src,room)))return {reason:"other"};
          let last=0,messages=0,memories=0,authored=false;
          // Unlabelled old rows belong to the original phone only. They can
          // never identify an unbound secondary guest. For the original we
          // also require the server's paired-registration check and no claims.
          function evidence(row,stamp){
            if(!row||!Number.isFinite(stamp)||stamp<=src.reset||
               row.deleted||row.unsent||row.withdrawn||row.recalled)return false;
            const legacy=src.duplicateOf&&row.roleOwner===undefined&&(src.meta.chats||Array.isArray(src.meta.memories));
            if(row.roleOwner!==src.owner&&!legacy)return false;
            // Device timestamps can be ahead of the registration server.
            if(stamp>user.at+(src.duplicateOf&&row.roleOwner===src.owner?300000:0))return false;
            last=Math.max(last,stamp);
            return true;
          }
          if(Array.isArray(src.meta.memories))for(const m of src.meta.memories)
            if(evidence(m,m?.createdAt??m?.updatedAt))memories++;
          const suffix=src.story===root?"":"::story::"+src.story;
          for(const room of rooms){
            const record=await readRoom(db,room+suffix);
            const rows=record===undefined?previousChat(src,room):record?.messages;
            if(Array.isArray(rows))for(const m of rows){
              if(src.duplicateOf&&m?.roleOwner===src.duplicateOf)return {reason:"other"};
              if(!evidence(m,m?.time))continue;
              if(m.role==="user"||m.speaker==="user")authored=true;
              messages++;
            }
          }
          // An assistant greeting is not proof of a player's activity.
          // Check their custom friends and groups even after such a greeting.
          if(!authored&&!memories){
            const key=app+":role-friends:v2:"+src.owner+":chen"+suffix+"::call-history";
            const catalog=decode(store.getItem(key));
            for(const entries of [catalog?.friends,catalog?.groups]){
              for(const [id,room] of Object.entries(entries||{})){
                if(room?.id!==id||!/^[\w-]{1,64}$/.test(id)||store.getItem(key+"/claimed/"+id))continue;
                const rows=decode(store.getItem(key+"/"+id));
                if(!Array.isArray(rows))continue;
                for(const m of rows){
                  if(!m||m.speaker!=="user"&&m.role!=="user"||
                     m.roleOwner!==undefined&&m.roleOwner!==src.owner)continue;
                  if(evidence({...m,roleOwner:src.owner},m.time)){messages++;authored=true}
                }
              }
            }
          }
          if(!last||automatic&&!authored&&!memories)continue;
          const current=src.story===src.selected;
          if(!best||current||!best.current&&last>best.summary.last){
            best={src,current,summary:{last,messages,memories}};
            tied=false;
          }else if(!best.current&&last===best.summary.last)tied=true;
        }
      }finally{db?.close()}
      return tied?{reason:"multiple"}:best||{reason:"missing"};
    }
    async function inspectPhone(){
      const key=guestKey+"/previous-phone-v1",old=raw.getItem(key);
      const prior=decode(old),me=phone.accountAtLaunch();
      const none=reason=>({reason});
      if(!session()?.token)return none("login");
      if(old!==null&&(!prior||prior.player!==me))return none("other");
      if(!prior&&phone.localScope(me)!==me)return none("linked");
      const user=login();
      if(prior){
        if(typeof prior.active!=="boolean"||!uuid.test(encodeURIComponent(prior.guest))||
           phone.localScope(me)!==(prior.active?prior.guest:me))fail();
        return offer(prior.guest,!prior.active,undefined,prior.primary===true,prior.duplicateOf);
      }
      const activeReset=app+"-story-memory-reset-at-v1::story::"+phone.id;
      if(automatic&&Number(phone.localStorage.getItem(activeReset))!==0)return none("reset");
      const first=raw.getItem(guestKey+"/first-player");
      // The first player already uses the same physical phone. Its old
      // owner-specific recall and persona keys may still be under the guest.
      if(first===me&&!phone.secondary){
        const guest=raw.getItem(guestKey+"/original");
        const hasRole=scope=>store.keys().some(k=>!k.includes("/@account/")&&
          (k.startsWith(app+":")||k.startsWith("phone-v1/"+app+"/"))&&
          (k.includes(app+":role-friends:v2:"+scope+":")||k.includes(app+":ig:v1:"+phone.id+":"+scope+":")));
        if(uuid.test(encodeURIComponent(guest))&&hasRole(guest)&&(!automatic||!hasRole(me)))
          return offer(guest,true,undefined,true);
        if(automatic)return none("first");
      }
      // A verified interrupted registration takes precedence over another
      // unbound guest with the same display name.
      const pair=await duplicateSource(user);
      const list=pair?[pair]:sources(user,true);
      if(list.length!==1)return none(list.length?"multiple":first===me?"first":"missing");
      const match=await resolveStory(list[0],user);
      if(!match.src)return {...none(match.reason),paired:!!pair};
      const src=match.src;
      return offer(src.owner,true,match.summary,!!src.duplicateOf,src.duplicateOf,src);
      function offer(guest,active,summary,primary=false,duplicateOf,source){
        function select(){
          const now=login(),links=decode(raw.getItem(guestKey+"/linked-players")??"{}");
          if(raw.getItem(key)!==old||now.me!==me||now.token!==user.token||now.at!==user.at||
             now.name!==user.name||!links||typeof links!=="object"||Array.isArray(links)||links[me]||Object.values(links).includes(guest)||
             (primary?(duplicateOf||me)!==raw.getItem(guestKey+"/first-player")||guest!==raw.getItem(guestKey+"/original"):
             guest===raw.getItem(guestKey+"/original")))fail();
          if(source){
            const groups=duplicateOf?[stories(guest,"",now,duplicateOf)]:sources(now,true);
            const same=groups.length===1&&groups[0].find(c=>c.owner===guest&&c.story===source.story&&
              c.selected===source.selected&&c.reset===source.reset);
            if(!same||!rooms.every(room=>unclaimed(same,room)))fail();
          }
          const landing=prior?.landing??(source&&source.story!==source.selected?
            {story:source.story,from:source.selected}:undefined);
          // A single atomic pointer write. On quota failure neither phone
          // changes. No data is deleted when switching back.
          raw.setItem(key,JSON.stringify({player:me,guest,active,primary,duplicateOf,landing}));
          phone.changeAccount();
        }
        return {active,primary:primary&&!duplicateOf,summary,select};
      }
    }
    if(manual)return inspectPhone();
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
  async function resumeOnUpgrade(options){
    const {app,phone,session}=options,raw=window.localStorage;
    const base=app+":role-guest-v2/",marker=base+"auto-phone-v2";
    async function run(){
      if(raw.getItem(marker)||raw.getItem(base+"previous-phone-v1"))return false;
      phone.assertCurrent();
      if(!session()?.token||!Number.isFinite(session()?.profile?.createdAt))return false;
      const option=await recover(options,true,true);
      phone.assertCurrent();
      if(raw.getItem(marker)||raw.getItem(base+"previous-phone-v1"))return false;
      if(option.active&&option.select){
        // The routing record is itself the completion marker. A failed
        // write leaves the current phone intact and the repair retryable.
        option.select();
        return true;
      }
      raw.setItem(marker,"done");
      if(option.paired){
        const message=option.reason==="missing"?
          "已核對重複註冊，這個入口尚未讀到可恢復的舊進度。請保留圖示和網站資料。":
          "已核對重複註冊，舊進度的歸屬仍不明確。兩邊的資料都已保留。";
        options.onUnresolved?.(message);
      }
      return false;
    }
    return navigator.locks?navigator.locks.request(app+"_player_social_v1",{ifAvailable:true},
      lock=>lock?run():false):run();
  }
  return {recover,inspectPhone:options=>recover(options,true),resumeOnUpgrade};
})();
