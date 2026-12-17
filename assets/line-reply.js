// Web Push is sent only after the game's chat handler returns a real reply.
// Requests and provider credentials stay out of the database. The browser
// unwraps the per-turn response and shares one result with the open page.
(function(root){
  "use strict";
  const valid=k=>typeof k==="string"&&/^[a-f0-9]{32}$/.test(k);
  const lifetime=900000;
  const keyFor=k=>"reply-v1/"+k;
  const same=(a,b)=>a&&b&&a.owner===b.owner&&a.storyId===b.storyId&&a.room===b.room&&
    a.id===b.id&&a.reset===b.reset&&a.replyKey===b.replyKey;
  const allowed=(row,story,player)=>row&&!!player&&player===row.owner&&story===row.storyId;
  const json=text=>new TextEncoder().encode(text);
  const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  async function unbox(row,box){
    const raw=bytes(box);
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:raw.slice(0,12),additionalData:json(row.replyKey)},
      row.key,raw.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  // Project-specific bubble splitting, matching the chat view.
  // Match the conversation renderer before making a short lock-screen preview.
  function isLineMeaningfulReplyPart(value){
    const text=String(value??"").trim();
    return !!text&&/[\p{L}\p{N}\p{Extended_Pictographic}♡♥❤♪♫]/u.test(text);
  }
  function splitAssistantReplyForBubbles(value,preserveNaturalFlow=false){
    const lines=String(value??"").replace(/\r\n?/g,"\n").split(/\n+/).map(part=>part.trim()).filter(isLineMeaningfulReplyPart);
    const output=[];
    let pendingEmoji="";
    const isEmojiOnly=part=>/\p{Extended_Pictographic}/u.test(part)&&!/[^\s\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\u20E3\p{Emoji_Modifier}，。！？!?；;、,.]/u.test(part);
    if(preserveNaturalFlow){
      for(const line of lines){
        if(isEmojiOnly(line)){
          if(output.length)output[output.length-1]+=" "+line;
          else pendingEmoji=pendingEmoji?(pendingEmoji+" "+line):line;
          continue;
        }
        output.push(pendingEmoji?(pendingEmoji+" "+line):line);
        pendingEmoji="";
      }
      if(pendingEmoji&&output.length)output[output.length-1]+=" "+pendingEmoji;
      else if(pendingEmoji)output.push(pendingEmoji);
      return output;
    }
    for(const line of lines){
      const sentences=(line.match(/[^。！？!?；;]+[。！？!?；;]?/gu)||[line]).map(part=>part.trim()).filter(isLineMeaningfulReplyPart);
      for(const rawSentence of sentences){
        const sentence=rawSentence.trim();
        if(!sentence)continue;
        if(isEmojiOnly(sentence)){
          if(output.length)output[output.length-1]+=" "+sentence;
          else pendingEmoji=pendingEmoji?(pendingEmoji+" "+sentence):sentence;
          continue;
        }
        const combined=pendingEmoji?(pendingEmoji+" "+sentence):sentence;
        pendingEmoji="";
        if(combined.length<=30){output.push(combined);continue}
        const clauses=(combined.match(/[^，,、]+[，,、]?/gu)||[combined]).map(part=>part.trim()).filter(isLineMeaningfulReplyPart);
        let current="";
        for(const clause of clauses){
          if(current&&current.length+clause.length>24){output.push(current);current=clause;}
          else current+=clause;
        }
        if(current)output.push(current);
      }
    }
    if(pendingEmoji&&output.length)output[output.length-1]+=" "+pendingEmoji;
    return output;
  }
  const LINE_VOICE_SCAFFOLD_PATTERN=/(?:她傳來一則語音訊息|語音逐字稿|請依照逐字稿自然回應|不要假裝聽到逐字稿以外的內容|你先前傳給她的語音內容|妳先前傳給她的語音內容|她先前傳給你的語音內容|你先前有一則語音訊息因系統錯誤|你先前有一則語音回覆出現系統錯誤文字)/;
  function stripLineStickerEcho(value) {
    const raw = String(value ?? "");
    if (!/[貼贴][圖图]/u.test(raw)) return raw;
    const clean = raw
      .replace(/[（(【\[]\s*[你妳我他她]?\s*(?:先前|之前|剛剛|刚刚)\s*[傳传發发]送?[過过]?的\s*(?:LINE\s*)?[貼贴][圖图]\s*[:：][^）)】\]\r\n]*(?:[）)】\]]|$)/gmu, "")
      .replace(/^[ \t　]*[你妳]先前[傳传]送的[貼贴][圖图][ \t　]*[:：][^\r\n]*$/gmu, "");
    return clean === raw ? raw : clean.replace(/^[ \t　]*[。.]?[ \t　]*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  }
  function lineCommerceSanitizeCurrencySymbols(value){
    return String(value||"").replace(/[¥￥]\s*(?=[\d,])/g,"CNY ").replace(/[¥￥]/g,"");
  }
  function lineParseCommercePaymentMarker(value){
    const raw=String(value||"");const pattern=/\[\[LINE_COMMERCE_PAY:(\d{1,9})(?:\|([^\]\r\n]{0,80}))?\]\]/g;
    let match,payment=null;
    while((match=pattern.exec(raw))!==null){const amount=Number(match[1]);if(!payment&&Number.isSafeInteger(amount)&&amount>0&&amount<=999999999)payment={amount,note:String(match[2]||"").trim().slice(0,80)}}
    return {text:raw.replace(pattern,"").replace(/\n{3,}/g,"\n\n").trim(),payment};
  }
  function lineParseCommerceSearchMarkers(value){
    const raw=String(value||"");const pattern=/\[\[LINE_COMMERCE_SEARCH:(hungrypanda|meituan|shopee|taobao|momo|pchome|foodpanda|ubereats)\|([^\]\r\n]{1,100})\]\]/gi;
    const searches=[],seen=new Set();
    const text=raw.replace(pattern,(full,platform,query)=>{
      const key=String(platform||"").toLowerCase();const clean=String(query||"").trim().slice(0,100);
      if(clean&&searches.length<3&&!seen.has(key)){searches.push({platform:key,query:clean});seen.add(key)}
      return "";
    }).replace(/\n{3,}/g,"\n\n").trim();
    return {text,searches};
  }
  function lineCommerceSearchLabel(platform){
    return ({hungrypanda:"HungryPanda",meituan:"美團外賣",shopee:"蝦皮購物",taobao:"淘寶",momo:"momo 購物",pchome:"PChome 24h",foodpanda:"foodpanda",ubereats:"Uber Eats"})[String(platform||"").toLowerCase()]||"購物平台";
  }
  function previews(data,row){
    const room=row?.room;
    if(!data||typeof room!=="string")return [];
    const result=[];
    const push=(text,speaker)=>{
      if(typeof text!=="string"||!text.trim())return;
      const label=row.group&&typeof row.names?.[speaker]==="string"?row.names[speaker].trim():"";
      const raw=(label?label+"：":"")+text;
      const safe=/[<>{}\[\]【】]|(?:PAYMENT|TRANSFER|SEARCH|STICKER|LINE_|VOICE_|CALENDAR_)/i.test(raw)||
        LINE_VOICE_SCAFFOLD_PATTERN.test(raw)?"有新訊息":raw.replace(/\s+/g," ").trim();
      result.push(Array.from(safe).slice(0,110).join(""));
    };
    const parse=text=>lineParseCommerceSearchMarkers(lineParseCommercePaymentMarker(stripLineStickerEcho(text)).text);
    // Payment markers need a matching product price verified by the page.
    // Only show cards whose presence can be determined from the reply alone.
    const cards=(parts,speaker)=>{
      for(const s of parts.searches)push("分享了一個"+lineCommerceSearchLabel(s.platform)+"搜尋入口："+s.query,speaker);
    };
    if(room==="band"||room.startsWith("role:")){
      const band=room==="band",messages=band?data.groupMessages:data.roleReplies;
      if(!Array.isArray(messages))return [];
      const restrict=row.group&&row.names&&Object.keys(row.names).length>0;
      let count=0;
      for(const item of messages){
        if(typeof item?.text!=="string"||!item.text.trim()||restrict&&!Object.hasOwn(row.names,item.speaker))continue;
        if(band&&++count>4)break;
        const parts=parse(item.text);
        push(band?parts.text.slice(0,180):parts.text,item.speaker);
        if(band)cards(parts,item.speaker);
      }
      return result;
    }
    if(!room.startsWith("dm:")||typeof data.reply!=="string")return [];
    const id=room.slice(3),parts=parse(data.reply);
    const text=id==="chen"&&LINE_VOICE_SCAFFOLD_PATTERN.test(parts.text)
      ?"欸，妳剛剛說什麼？我沒聽清楚，再講一次啦。":lineCommerceSanitizeCurrencySymbols(parts.text);
    const lines=data.storyMode===true?[text]:splitAssistantReplyForBubbles(text,id==="chen");
    if(!lines.length||!text.trim())return [];
    const transfer=()=>{
      const amount=data.transfer?.amount;
      if(Number.isSafeInteger(amount)&&amount>0&&amount<=999999999)push("轉帳 NT$ "+amount.toLocaleString("zh-TW"));
    };
    const voices=id==="chen"&&Array.isArray(data.voiceMessages)?data.voiceMessages.slice(0,3)
      .filter(v=>typeof v?.text==="string"&&!LINE_VOICE_SCAFFOLD_PATTERN.test(v.text)&&
        typeof v.audioBase64==="string"&&/^[A-Za-z0-9+/=]+$/.test(v.audioBase64)):[];
    if(data.quickTransfer){transfer();push(text)}
    else{
      if(voices.length)for(const v of voices)push("語音訊息");
      else for(const line of lines)push(line);
      transfer();
    }
    cards(parts);
    return result;
  }

  const options=(replyKey,body,index=0)=>({body,tag:"line-reply-"+replyKey+"-"+index,
    data:{type:"LINE_OPEN_REPLY",replyKey}});
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function post(base,path,body){
    const payload=JSON.stringify(body);
    const res=await fetch(base+"/push/"+path,{method:"POST",redirect:"error",credentials:"omit",cache:"no-store",
      headers:{"Content-Type":"application/json"},body:payload,
      keepalive:!!root.document&&json(payload).length<63000});
    if(!res.ok)throw Error("LINE 背景回覆暫時無法使用");
    return res.json();
  }
  function storage(app){
    const connect=()=>new Promise((resolve,reject)=>{
      const req=root.indexedDB.open(app+"-push-route-v1",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("routing");
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
    async function change(key,fn){
      if(!valid(key))return null;
      const db=await connect();
      try{
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction("routing","readwrite"),store=tx.objectStore("routing");
          let result;
          tx.oncomplete=()=>resolve(result);
          tx.onerror=tx.onabort=()=>reject(tx.error||Error("無法讀取推播狀態"));
          const active=store.get("active"),player=store.get("player"),item=store.get(keyFor(key));
          item.onsuccess=()=>{
            const put=v=>v?store.put(v,keyFor(key)):store.delete(keyFor(key));
            result=fn(item.result,put,r=>allowed(r,active.result,player.result));
          };
        });
      }finally{db.close()}
    }
    function prune(){
      return connect().then(db=>new Promise((resolve,reject)=>{
        const tx=db.transaction("routing","readwrite");
        tx.oncomplete=()=>{db.close();resolve()};
        tx.onerror=tx.onabort=()=>{db.close();reject(tx.error)};
        const req=tx.objectStore("routing").openCursor(IDBKeyRange.bound(keyFor(""),keyFor("~")));
        req.onsuccess=()=>{
          const c=req.result;
          if(c){if(c.value.until<Date.now())c.delete();c.continue()}
        };
      }));
    }
    async function prepare(row,boxKey){
      const key=await crypto.subtle.importKey("raw",bytes(boxKey),"AES-GCM",false,["decrypt"]);
      return change(row.replyKey,(prev,put,active)=>{
        if(!active(row)||prev||Date.now()>row.due+lifetime)return false;
        put({...row,key,until:row.due+lifetime,state:"waiting"});
        return true;
      });
    }
    function drop(row){
      return change(row.replyKey,(prev,put)=>{if(same(row,prev))put(null)});
    }
    function take(row,armed){
      return change(row.replyKey,(prev,put,active)=>{
        if(!same(row,prev)||!active(prev))return null;
        if(prev.state==="ready"){
          // The page can resume between two notifications. Let the sender
          // finish its current step before claiming the remaining previews.
          if(prev.deliveringUntil>Date.now()&&!prev.stop)return {delivering:true};
          put({...prev,state:"opened",data:null});
          return {data:prev.data,notified:!!(prev.notified||prev.stop),notifiedCount:prev.notifiedCount||0};
        }
        if(armed&&prev.state==="waiting"&&prev.until>Date.now())return {pending:true};
        if(prev.state!=="opened")put(null);
        return null;
      });
    }
    function route(replyKey,stop=false){
      return change(replyKey,(prev,put,active)=>{
        if(!active(prev)||prev.until<=Date.now()||!["ready","opened","notice"].includes(prev.state))return;
        if(stop)put({...prev,stop:true});
        return {room:prev.room,storyId:prev.storyId,owner:prev.owner,reset:prev.reset,stop:stop||prev.stop};
      });
    }
    function note(row){
      return change(row.replyKey,(_,put,active)=>{
        if(!active(row))return false;
        put({...row,until:Date.now()+86400000,state:"notice"});
        return true;
      });
    }
    async function series(replyKey,title,parts,registration,visible){
      let sent=0;
      for(const [i,body] of parts.entries()){
        if(i)await pause(1550);
        const target=await route(replyKey);
        if(!target||target.stop||await visible())break;
        try{await registration.showNotification(title||"LINE",options(replyKey,body,i))}
        catch{break}
        sent++;
      }
      return sent;
    }
    function waiting(replyKey){
      return change(replyKey,(row,put,active)=>{
        if(active(row)&&row.state==="waiting"&&row.until>Date.now())return row;
      });
    }
    async function start(base,payload){
      // A transient disconnect before registration can be retried with the
      // same idempotency key. Never revive a replaced or already claimed turn.
      for(let attempt=0;attempt<2;attempt++){
        const row=await waiting(payload.replyKey);
        if(!row||row.due!==payload.due||row.device.deviceId!==payload.deviceId)return;
        try{return await post(base,"reply",payload)}
        catch(error){
          if(attempt||Date.now()>=payload.due||!(error instanceof TypeError))throw error;
          await pause(350);
        }
      }
    }
    async function receive(payload,base,sw){
      const {replyKey,expires}=payload;
      if(!valid(replyKey)||!Number.isSafeInteger(expires)||expires<=Date.now())return;
      const row=await waiting(replyKey);
      if(!row)return;
      const box=payload.box||(await post(base,"reply-result",{...row.device,replyKey})).box;
      if(!box)return;
      const data=await unbox(row,box);
      const parts=previews(data,row);
      if(!parts.length)return;
      const windows=async()=>sw?(await sw.clients.matchAll({type:"window",includeUncontrolled:true}))
        .filter(w=>w.url?.startsWith(sw.registration.scope)):[];
      const visible=async()=>(await windows()).some(w=>w.visibilityState==="visible");
      const notify=!!sw&&!await visible();
      const ready=await change(replyKey,(prev,put,active)=>{
        if(!same(row,prev)||!active(prev)||prev.state!=="waiting")return false;
        // Bound the wait if a browser terminates the worker during delivery.
        put({...prev,key:null,device:null,state:"ready",data,notified:false,
          deliveringUntil:notify?Date.now()+5000+1550*parts.length:0,until:Date.now()+86400000});
        return true;
      });
      if(!ready)return;
      if(sw){
        if(notify){
          const sent=await series(replyKey,row.title,parts,sw.registration,visible);
          await change(replyKey,(prev,put)=>{
            if(same(row,prev)&&prev.state==="ready")
              put({...prev,deliveringUntil:0,notified:sent===parts.length,notifiedCount:sent});
          });
        }
        for(const w of await windows())w.postMessage({type:"LINE_REPLY_READY",replyKey});
      }
    }
    return {prune,prepare,drop,take,route,note,receive,series,start};
  }
  root.LineReplyDelivery={storage,valid,previews,options,post};
})(globalThis);
