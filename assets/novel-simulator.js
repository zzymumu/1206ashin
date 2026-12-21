(() => {
  "use strict";
  const {books,fields,initial,writingStyles,writingLimit,wordRange,emotions,balances,writingPreference,chapterTarget,chapterSize,completeChapter}=window.NovelBooks;
  const {roles}=window.NovelBooks;
  const artRoot="assets/novel-scenes/";
  const icon=`<svg class="nv-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#f4ecda"/>
    <path d="M6 16h52v33q-12-1-22.5 3.8h-7Q18 48 6 49Z" fill="#224d50" stroke="#224d50" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M8 14q12-2 24 4 12-6 24-4v33q-13-1-24 4-11-5-24-4Z" fill="#d4c29f"/>
    <path d="M9 11.7Q21 10.1 32 16q11-5.9 23-4.3v33q-12-.9-23 4.4-11-5.3-23-4.4Z" fill="#fffdf3" stroke="#51655e" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M10.8 15Q21 14 32 19.2q11-5.2 21.2-4.2v23.3Q43 37 32 42.7q-11-5.7-21.2-4.4Z" fill="#f5d7b1"/>
    <circle cx="20" cy="23.6" r="5.3" fill="#e15a40"/>
    <path d="M10.8 25.8q6.8-1.9 16.5 3.8l4.7 1.5 9-3 12.2-3.4v13.6Q43 37 32 42.7q-11-5.7-21.2-4.4Z" fill="#85adb0"/>
    <path d="M10.8 28q9 .2 15 3.5 5-1.6 12.7-10.1h4Q48 28 53.2 28.3v10Q43 37 32 42.7q-11-5.7-21.2-4.4Z" fill="#396c83"/>
    <path d="m33 27.1 5.5-5.7h4l5.2 5.4-4.1-1.4-1.4 1.5-2.5-1.7-2.1 2.2-1.2-1.4Z" fill="#fffdf3"/>
    <path d="M10.8 31Q21 30 32 35q11-5 21.2-4v7.3Q43 37 32 42.7q-11-5.7-21.2-4.4Z" fill="#578c95"/>
    <path d="m14 33 9 .8m-6.6 1.9 3.7.3m21.4-1.3 7.4-1.2" fill="none" stroke="#ffeab7" stroke-width="1.15" stroke-linecap="round"/>
    <path d="M32 16v33" stroke="#1e3836" opacity=".32" stroke-width="1.2"/>
    <path d="M43 40.7q2.7-.7 5.5-.7v15l-2.8-2.4-2.7 3Z" fill="#c44b36"/>
  </svg>`;
  const paths={
    advance:"M4 5l9 7-9 7ZM14 5l8 7-8 7Z",
    rewrite:"M3 11a9 9 0 1 1 2 7M3 4v7h7",
    back:"M15.5 4.5 8 12l7.5 7.5",next:"m9 5 7 7-7 7",up:"M12 16V3m-5 5 5-5 5 5M3.5 14v4.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V14",
    home:"M2.5 10.7 12 3l9.5 7.7M4.6 9.4v10.1q0 1 1 1h4V14h4.8v6.5h4q1 0 1-1V9.4",books:"M5 20.5h14V3.5H6.5a2.5 2.5 0 0 0-2.5 2.5v12a2.5 2.5 0 0 1 2.5-2.5h12M13 3.5v7l2-1.5 2 1.5v-7M4 18a2.5 2.5 0 0 0 2.5 2.5",
    edit:"M14 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M9 15l1-4L19 2l3 3-9 9Z",
    bin:"M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7M14 10v7",clock:"M12 7v5l3 2M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0",
    check:"M4 12l5 5L20 6",close:"M6 6l12 12M6 18 18 6",star:"M5 4q5-2.5 7 1 2-3.5 9-1v15q-6-2-9 1-3-3-9-1V4h2M12 5v15",
    menu:"M4 6h16M4 12h16M4 18h16",plus:"M12 4v16M4 12h16",send:"M12 20V4M5 11l7-7 7 7",
    list:"M3 5h3v3H3zM10 6.5h11M3 11h3v3H3zM10 12.5h11M3 17h3v3H3zM10 18.5h11",
    grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    arrow:"M3 12h18m-7-7 7 7-7 7",down:"m5 9 7 7 7-7",
    phone:"M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M10 18h4"
  };
  const glyph=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const button=(a,label,c="",value="",aria="")=>`<button type="button" data-nv="${a}" data-value="${esc(value)}" class="${c}" ${aria?'aria-label="'+esc(aria)+'"':""}>${label}</button>`;
  const bookOf=id=>books.find(b=>b.id===id);
  const cover=(id,cls="")=>`<img class="nv-cover ${cls}" alt="" draggable="false" decoding="async" src="${artRoot}${bookOf(id)?.id||"years"}.webp">`;
  const chapterLabel=n=>`第 ${n} 章`;
  const paragraphs=value=>String(value||"").split(/[\r\n]+/).map(line=>line.trim()).filter(Boolean);
  const prose=value=>paragraphs(value).map(line=>`<p>${esc(line)}</p>`).join("");

  const timestamp=n=>new Date(n).toLocaleString("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
  const problem=message=>Object.assign(Error(message),{explain:true});

  // This database is scoped by project and by the current StoryPhone. It is not part of a game snapshot.
  function storage(env){
    // Only source text and an empty template are reusable. Shelf entries store lightweight metadata, never the body.
    function addOriginal(originals,shelf,{title,script,updated},done){
      title=title.trim().slice(0,80)||"未命名劇本";
      script=script.trim().replace(/\r\n?/g,"\n");
      const matches=originals.index("byTitle").getAll(title);
      matches.onsuccess=()=>{
        const found=matches.result.find(item=>item.script===script);
        if(found)return done(found);
        const id="original-"+crypto.randomUUID();
        const item={id,title,script};
        originals.add(item);
        shelf.add({id,kind:"original",title,size:script.length,updated:updated||Date.now()});
        done(item);
      };
    }
    const open=()=>new Promise((resolve,reject)=>{
      window.StoryPhone?.assertCurrent?.();
      const request=env.db.open(env.dbName,2);
      let blocked=false;
      request.onupgradeneeded=event=>{
        const db=request.result;
        if(event.oldVersion<1){
          db.createObjectStore("runs",{keyPath:"id"});
          db.createObjectStore("shelf",{keyPath:"id"});
        }
        const originals=db.createObjectStore("originals",{keyPath:"id"});
        originals.createIndex("byTitle","title");
        if(event.oldVersion!==1)return;
        // One pass through old custom runs. Read one at a time and leave all saves untouched.
        const tx=request.transaction, shelf=tx.objectStore("shelf"), runs=tx.objectStore("runs");
        const previous=shelf.getAll();
        previous.onsuccess=()=>{
          const queue=previous.result.filter(row=>!row.book).sort((a,b)=>a.updated-b.updated);
          function next(){
            if(!queue.length)return;
            const row=queue.pop(), read=runs.get(row.id);
            read.onsuccess=()=>{
              const item=read.result;
              if(item?.book||typeof item?.script!=="string"||!item.script.trim()||item.script.length>60000)return next();
              addOriginal(originals,shelf,{title:row.title||"",script:item.script,updated:row.updated},next);
            };
          }
          next();
        };
      };
      request.onsuccess=()=>{
        const db=request.result;
        if(blocked)return db.close();
        db.onversionchange=()=>db.close();
        resolve(db);
      };
      request.onblocked=()=>{blocked=true;reject(problem("請先關閉其他開著劇本殺的分頁，再重新開啟"))};
      request.onerror=()=>reject(problem("無法開啟劇本殺書架，請確認裝置儲存空間"));
    });
    async function transact(mode,work,store="runs") {
      const db=await open();
      try{
        window.StoryPhone?.assertCurrent?.();
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction([store,"shelf"],mode);
          let answer,error;
          tx.oncomplete=()=>resolve(answer);
          tx.onabort=()=>reject(error||problem("儲存失敗，請確認裝置空間，原本的進度仍保留"));
          work(tx.objectStore(store),tx.objectStore("shelf"),value=>{answer=value},message=>{
            error=problem(message);tx.abort();
          });
        });
      } finally { db.close(); }
    }
    const get=id=>transact("readonly",(runs,shelf,done)=>{
      const req=id?runs.get(id):shelf.getAll();
      // Resolve renamed built-ins by stable ID without rewriting saves or changing imported titles.
      const currentTitle=row=>row?.book?{...row,title:bookOf(row.book)?.title||row.title}:row;
      req.onsuccess=()=>done(id?currentTitle(req.result):req.result.map(currentTitle));
    });
    // Check and write in the same transaction. Another tab may have advanced or deleted the run.
    const save=(item,remove=false,receipt=null)=>transact("readwrite",(runs,shelf,done,fail)=>{
      const req=shelf.get(item.id);
      req.onsuccess=()=>{
        if((req.result?.rev||0)!==item.rev)return fail("另一個分頁已更新這一局，請回書架重新開啟");
        if(receipt&&req.result?.requestId!==receipt.requestId)return fail("這一局已更新，請回書架重新開啟");
        if(remove){runs.delete(item.id);shelf.delete(item.id);return done()}
        const {id,title,book,history}=item, last=history.at(-1);
        const rev=item.rev+1, updated=Date.now();
        const copy={...item,rev,updated};
        const label=last?.ending?"已完結":last?chapterLabel(history.length):"待開局";
        runs.put(copy);shelf.put({id,book,title,rev,updated,label,
          ...(item.chapterAction?.requestId?{requestId:item.chapterAction.requestId}:{}),preview:last?.ending||last?.heading||item.player||""});
        done(copy);
      };
    });
    const collectOriginal=({title,script})=>transact("readwrite",(store,shelf,done,fail)=>{
      if(!script.trim()||script.length>60000)return fail("請確認原稿有內容且不超過 60,000 字");
      addOriginal(store,shelf,{title,script},done);
    },"originals");
    const original=(id,remove=false)=>transact(remove?"readwrite":"readonly",(store,shelf,done)=>{
      const read=store.get(id);
      read.onsuccess=()=>{
        if(remove&&read.result){store.delete(id);shelf.delete(id)}
        done(read.result);
      };
    },"originals");
    const rememberSheet=(item,sheet)=>transact("readwrite",(store,shelf,done)=>{
      const read=store.get(item.originalId);
      read.onsuccess=()=>{
        const source=read.result;
        if(source&&source.title===item.title&&source.script===item.script){
          store.put({...source,roleSheet:sheet});
        }
        done();
      };
    },"originals");
    return {get,save,collectOriginal,original,rememberSheet};
  }

  function fresh(book="",script="",title=""){
    const stats=initial(book);
    return {id:crypto.randomUUID(),rev:0,title:bookOf(book)?.title||title,book,script,player:"",cards:{},plan:"",
      stats,mode:stats.length?"custom":book?"off":"auto",notes:"",writing:null,pace:"normal",history:[],draft:""};
  }
  async function extract(file,env) {
    const ext=file.name.split(".").at(-1).toLowerCase();
    if(!/^(txt|md|markdown|csv|json|docx|pdf)$/.test(ext))throw problem("請選 TXT、MD、JSON、CSV、DOCX 或有文字的 PDF");
    if(file.size>10*1024*1024)throw problem("檔案超過 10 MB，請縮小檔案再匯入");
    let script;
    if(["docx","pdf"].includes(ext)){
      try{script=await env.extract(file)}
      catch(error){throw problem(error.message?.includes("80 頁")?error.message:"讀不到這份文件，請檢查網路或改用貼上文字")}
    } else {
      const bytes=await file.arrayBuffer();
      const prefix=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
      const enc=prefix[0]===255&&prefix[1]===254?"utf-16le":prefix[0]===254&&prefix[1]===255?"utf-16be":"utf-8";
      try{script=new TextDecoder(enc,{fatal:true}).decode(bytes)}
      catch{try{script=new TextDecoder("gb18030",{fatal:true}).decode(bytes)}catch{throw problem("讀不到文字，請另存為 UTF-8 或直接貼上")}}
    }
    if(!script.trim()||script.includes("\x00"))throw problem("沒有讀到劇本文字，掃描檔請先轉成文字");
    return fresh("",script.trim(),file.name.replace(/\.[^.]+$/,"").slice(0,80));
  }
  // Select fields from this save only. Display settings, alternate drafts,
  // usage figures and data from other books never enter a model request.
  const progressKeys={
    years:["phase","signed","recognized","date","time","place"],
    stage:["week","event","total","place"],
    marriage:["round","step","when","place"],
    yellow:["mode","when","place","schedule","finances"],
    priest:["beat","ready","axes","privateRecord"],
    school:["scene","replies","place","used"]
  };
  function select(row,keys){
    return Object.fromEntries(keys.filter(k=>row?.[k]!==undefined).map(k=>[k,row[k]]));
  }
  const activeBooks=run=>(run.worldbooks||[]).filter(b=>b.enabled===true);
  // Eligibility follows the history before the requested chapter, including
  // on a rewrite or fork. Legacy on/off settings have no recorded start.
  function setWorldBook(book,enabled,turn){
    return enabled?{...book,enabled:true,fromChapter:turn+1}:{...book,enabled:false};
  }
  function worldInput(run,query){
    const nextChapter=run.history.length+1;
    const active=activeBooks(run).filter(b=>!Number.isSafeInteger(b.fromChapter)||b.fromChapter<=nextChapter);
    if(!active.length)return {};
    if(!globalThis.LineWorldBook?.selectBooks)throw problem("世界書尚未載入，請重新整理後再試");
    const texts=active.map(b=>b.text);
    const worldbook=globalThis.LineWorldBook.selectBooks(texts,query);
    // Only complete books stay fixed. Never freeze a cue-dependent excerpt.
    return texts.reduce((size,s)=>size+s.length+2,-2)===worldbook.length
      ? {worldbook,worldbookFixed:true} : {worldbook};
  }
  // Only the selected chapter can update this notebook. Keep one-turn
  // direction separate from action, dialogue and the persistent correction.
  const initiatives=[
    ["responsive","等我決定","讓角色回應妳，重要選擇留給妳。"],
    ["balanced","自然互動","有人會先開口，也有人會等妳表態，照各自的性格和處境往下走。"],
    ["active","主動推進","角色會抓住機會先去做自己的事。妳仍然決定要不要跟上。"]
  ];
  function controlOf(value){
    const field=(k,n)=>typeof value?.[k]==="string"?value[k].trim().slice(0,n).replace(/[\uD800-\uDBFF]$/,""):"";
    const anchors=field("anchors",800);
    const data={initiative:initiatives.find(([id])=>id===value?.initiative)?.[0]||"balanced",
      ongoing:field("ongoing",190),once:field("once",190),anchors};
    // Local line indices distinguish picked quotes from handwritten corrections.
    if(Array.isArray(value?.pinRows)){
      const count=anchors.split("\n").length;
      data.pinRows=[...new Set(value.pinRows.slice(0,count).filter(i=>Number.isSafeInteger(i)&&i>=0&&i<count))];
    }
    return data;
  }
  const pinPrefix=n=>chapterLabel(n)+" · ";
  function pinBody(t){
    const line=s=>typeof s==="string"?s.trim().slice(0,16000).replace(/[\uD800-\uDBFF]$/,"").replace(/\s+/g," "):"";
    return Array.isArray(t.views)?t.views.map(v=>line(v.text)).join(" "):line(t.scene);
  }
  function pinnedLines(control,history){
    const lines=control.anchors.split("\n");
    if(control.pinRows)return new Set(control.pinRows.map(i=>lines[i]));
    // Legacy saves only stored the rendered text. Match the exact shapes
    // produced by excerpts(), never a chapter number or a keyword alone.
    return new Set(lines.filter(line=>{
      const match=line.match(/^第 ([1-9]\d*) 章 · (.+)$/u);
      if(!match)return false;
      const t=history[Number(match[1])-1],quote=match[2];
      if(!t)return false;
      if(window.NovelBooks.memory.excerpts([t])[0]?.text===quote)return true;
      const body=pinBody(t);
      const clip=s=>s.length<=120?s:s.trim().slice(0,119).replace(/[\uD800-\uDBFF]$/,"")+"…";
      if(quote===clip(body))return true;
      if(!quote.startsWith("…"))return false;
      const part=quote.slice(1).replace(/…$/,"");
      if(!part)return false;
      for(let i=body.indexOf(part,1);i>0;i=body.indexOf(part,i+1)){
        if(i+30<body.length&&quote==="…"+clip(body.slice(i)))return true;
      }
      return false;
    }));
  }
  function tagPins(control,pins){
    const data=controlOf(control);
    data.pinRows=data.anchors.split("\n").flatMap((line,i)=>pins.has(line)?[i]:[]);
    return data;
  }
  function controlAfterRewrite(run,choice){
    if(!run.storyControl?.anchors)return run.storyControl;
    const control=controlOf(run.storyControl),pins=pinnedLines(control,run.history);
    const prefix=pinPrefix(run.history.length),body=pinBody(choice);
    const anchors=control.anchors.split("\n").filter(line=>{
      if(!line.startsWith(prefix)||!pins.has(line))return true;
      const quote=line.slice(prefix.length);
      // A rewrite reuses the same action. Keep its quote and passages
      // still present in the chosen text, but not the rejected scene.
      return quote.startsWith("行動「")||body.includes(quote.replace(/^…|…$/gu,""));
    }).join("\n");
    return tagPins({...control,anchors},pins);
  }
  function requestControl(value,lead){
    const {initiative,ongoing,once,anchors}=controlOf(value);
    return {initiative,direction:[ongoing&&"本局："+ongoing,once&&"本章："+once].filter(Boolean).join("\n"),anchors,lead:lead===true};
  }
  function canLead(t){
    return !!t&&!t.ending&&t.progress?.step!=="free"&&!["dialog","farewell"].includes(t.progress?.mode);
  }
  // Only a prefix actually inserted by this reader is replaceable. A typed
  // sentence can begin with the same words, even with the same separator.
  function hasChoice(draft,choice){
    return !!choice&&(draft===choice||draft.startsWith(choice+"；"));
  }
  function mergeChoice(draft,option,previous){
    const known=hasChoice(draft,previous);
    if(!known&&hasChoice(draft,option))return {draft,choice:""};
    const text=known?draft.slice(previous.length+1):draft;
    const combined=text?option+"；"+text:option;
    if(combined.length>1200)throw problem("合併後的行動超過 1,200 字，請先縮短輸入");
    return {draft:combined,choice:option};
  }
  function branchAfter(run,n,restore=false){
    // No pending action, rewrite candidate, later settings or actor memory
    // can leak back from the other timeline. The original stays on its shelf.
    const history=run.history.slice(0,n),last=history.at(-1);
    if(!Number.isSafeInteger(n)||n<1||!last||n>=run.history.length)throw problem("找不到分支起點，請重新開啟本局");
    const {chapterAction,chapterCandidate,receivedChapter,draftPicks,draftChoice,worldbooks,...base}=run;
    const active=(worldbooks||[]).filter(b=>!Number.isSafeInteger(b.fromChapter)||b.fromChapter<=n);
    const undone=restore&&run.history[n];
    return {...base,...afterChapter(last),id:crypto.randomUUID(),rev:0,history,
      ...(active.length?{worldbooks:active}:{}),pace:last.paceAtTurn||"normal",
      notes:last.notesAtTurn||"",writing:last.writingAtTurn||null,
      storyControl:{...controlOf(last.storyAtTurn),once:""},
      ...(undone?.choiceAtTurn&&!undone.ledByCast?{draftChoice:undone.choiceAtTurn}:{}),
      draft:undone&&!undone.ledByCast?String(undone.action||"").slice(0,1200):""};
  }

  function priorCast(raw,turn){
    if(!turn||raw?.through!==turn||!Array.isArray(raw.people))return;
    const people=raw.people.slice(0,6).flatMap(row=>{
      if(!row||typeof row.who!=="string"||!row.who.trim()||!Number.isSafeInteger(row.n)||row.n<1||row.n>turn)return [];
      const person={n:row.n,view:["man","woman"].includes(row.view)?row.view:"scene"};
      for(const [key,limit] of [["who",32],["basis",56],["relation",60],["want",60],["thread",36]]){
        if(typeof row[key]==="string")person[key]=row[key].slice(0,limit).replace(/[\uD800-\uDBFF]$/,"");
      }
      return [person];
    });
    if(people.length)return {through:turn,people};
  }
  function submission(run,task,shelfWriting,jumpTo,lead=false){
    const {book,history}=run;
    const last=history.at(-1);
    const input={task,book,mode:run.mode,turn:history.length,
      stats:(last?.stats||run.stats||[]).map(s=>select(s,["name","value","min","max"]))};
    if(book)input.cards=select(run.cards,fields(book).map(f=>f.key));
    else{
      Object.assign(input,select(run,["script","title","player"]));
      const settings=roles.answers(run.roleSheet,run.roleValues);
      if(settings.length)input.roleSettings=settings;
    }
    const prior=window.NovelBooks.memory?.overviews?.(history,book).at(-1);
    if(task!=="plan"){
      input.storyControl=requestControl(run.storyControl,lead&&canLead(last)&&run.draft==="繼續"&&!jumpTo);
      const cast=priorCast(last?.castState,input.turn);
      if(cast)input.castState=cast;
    }
    if(run.worldbooks?.length){
      const cue=[run.script?.slice(0,240),run.title,run.player,...Object.values(run.cards||{}),
        ...(input.roleSettings||[]).map(field=>field.value),prior?.text,last?.scene?.slice(-320),last?.recap,run.notes,run.requiredContent,input.storyControl?.direction,input.storyControl?.anchors,run.draft,jumpTo];
      Object.assign(input,worldInput(run,cue.filter(Boolean).join("\n")));
    }
    if(task==="plan")return input;
    input.writing=writingPreference(run.writing||shelfWriting())||writingPreference();
    input.pace=run.pace||"normal";
    input.notes=run.notes;
    input.requiredContent=run.requiredContent||"";
    input.requiredStyle=run.requiredStyle||"";
    input.action=lineAction(run.draft);
    // A pasted or manually edited reference must still match the message
    // received on this branch. A quoted line may be older than mail's window.
    if(input.action?.includes("【劇中私訊｜")){
      for(const line of input.action.split("\n")){
        const ref=line.match(/(?:^|；)(【劇中私訊｜第(\d+)章第(\d+)則｜.*?】回覆「[^」]*」：)(.+)$/u);
        if(!ref){
          if(/(?:^|；)【劇中私訊｜/u.test(line))throw problem("這則私訊的引用不完整，請回劇中手機重新選擇。");
          continue;
        }
        const n=Number(ref[2]),index=Number(ref[3]);
        const t=history[n-1],source=t&&inboxMail(t)[index-1];
        if(!source||source.self||replyLabel({...source,n,index})!==ref[1]||!ref[4].trim())
          throw problem("這則私訊已不在目前的故事裡，請回劇中手機重新選擇。");
      }
    }
    input.memoryInterval=10;
    input.recent=window.NovelBooks.recentChapters(history,input.turn,10);
    if(jumpTo)input.jumpTo=jumpTo;
    if(history.length){
      const memory=window.NovelBooks.memory;
      if(!memory?.overviews)throw problem("本局記憶尚未載入，請重新整理後從書架繼續");
      // The first turn after an upgrade may still have the old digest.
      // A checkpoint always reads the full nine preceding scenes.
      if(!prior&&(last.recap||last.chapterSummary)&&history.length%10!==9){
        input.legacyWindow=true;
        input.recent=memory.recentWindow(history,window.NovelBooks.recentChapters(history,input.turn));
      }
      for(const row of input.recent)row.action=lineAction(row.action);
      // Keep the usual cached scene tails in place. On a checkpoint only,
      // include earlier paragraphs of long chapters after the shared prefix.
      if(history.length%10===9){
        const openings=history.slice(-9).flatMap((t,i)=>{
          const scene=t.scene.trim();
          if(scene.length<=3200)return [];
          const beginning=scene.slice(0,-3200);
          return [{n:history.length-8+i,text:beginning.slice(0,5000)}];
        });
        if(openings.length)input.openings=openings;
      }
      // Across a ten-chapter boundary, leave enough prose to check for a
      // replay. These extra tails go only to the validator, never the model.
      if(input.recent.length<3&&history.length>input.recent.length){
        input.replayBefore=history.slice(-3,-input.recent.length).map(t=>t.scene.trim().slice(-3200));
      }
      // In the parallel story the last page may be a bonus scene. Send
      // only the two accepted viewpoint endings, even if both were clipped.
      if(book==="years"&&Array.isArray(last.views)){
        input.viewClocks=Object.fromEntries(last.views.filter(v=>
          (v.key==="woman"||v.key==="man")&&v.date&&v.time&&v.place
        ).map(v=>[v.key,select(v,["date","time","place"])]));
        input.viewStops=Object.fromEntries(last.views.filter(v=>
          (v.key==="woman"||v.key==="man")&&typeof v.text==="string"
        ).map(v=>[v.key,v.text.trim().slice(-420).replace(/^[\uDC00-\uDFFF]/u,"")]));
      }
      if(prior)input.overview=prior;
      else if(last.recap)input.recap=last.recap;
      // Player corrections also help locate the original scene outside the latest ten chapters.
      const clues=[input.requiredContent,input.storyControl.direction,input.storyControl.anchors].filter(Boolean).join("\n");
      input.storyMemory=memory.build(history,input.recent,input.action,jumpTo,book,clues,prior?.through);
    }
    if(task==="turn"&&book!=="school"){
      const log=history.flatMap((t,i)=>directMail(t,i+1)).slice(-24);
      if(log.length)input.phoneLog=log.map(m=>select(m,["n","app","peer","self","text"]));
    }
    if((!book&&history.length)||["years","stage","marriage","yellow"].includes(book)){
      input.mail=history.slice(-12).flatMap(t=>window.NovelBooks.memory.visibleMail(t)).filter(m=>book||["LINE","Instagram"].includes(m?.app)&&(!m.view||m.view==="scene")).slice(-12)
        .map(m=>select(m,["app","sender","original","view","self","time","status"]));
    }
    if(!book)return input;
    if(last?.progress)input.progress=select(last.progress,progressKeys[book]||[]);
    if(book==="years"||book==="stage")input.plan=run.plan==="已確認"?"":run.plan;
    if(book==="marriage")input.secret=last?.secret;
    if(book==="years"){
      input.periodLog=history.flatMap(t=>t.events||[]).slice(-80)
        .map(e=>select(e,["kind","period","cause","result"]));
      input.knowledge=history.flatMap(t=>t.facts||[]).slice(-80)
        .map(f=>select(f,["who","what","when","via","certainty"]));
    }
    return input;
  }
  // A one-time event stays with the accepted chapter for rewrites. Failed
  // requests and unadopted versions must never consume the next event.
  function afterChapter(chapter){
    const content=chapter.requiredContentAtTurn||"";
    const repeatContent=chapter.repeatContentAtTurn===true;
    return {requiredContent:repeatContent?content:"",rewriteContent:repeatContent?"":content,
      repeatContent,requiredStyle:chapter.requiredStyleAtTurn||""};
  }
  function withOverview(chapter,through,response){
    const summary=window.NovelBooks.memory.overviewText(response?.summary);
    if(!summary)return;
    const summaryUsage=response.cacheUsage?select(response.cacheUsage,["hit","miss"]):{};
    return {...chapter,summary,summaryThrough:through,summaryUsage};
  }
  function summaryUsage(usage){
    if(!usage)return "";
    const {hit,miss}=usage;
    const detail=[hit,miss].every(n=>Number.isSafeInteger(n)&&n>=0)&&hit+miss?
      "命中 "+hit+"，未命中 "+miss+" 個 token":"服務未回報快取用量";
    return "<p>另一次補概要請求 · "+detail+"</p>";
  }
  function chapterUsage(usage){
    const {hit,miss}=usage||{};
    const total=hit+miss;
    if(![hit,miss,total].every(n=>Number.isSafeInteger(n)&&n>=0)||!total)return "";
    return `<details class="nv-form"><summary>這一章的快取</summary><p>輸入未命中率 ${(miss/total*100).toFixed(1)}% · 命中 ${hit}，未命中 ${miss} 個 token</p><p>只計算模型服務回報的這一版正文請求，含補寫或重試。與 LINE 私聊分開計算</p></details>`;
  }
  function meters(now,before=[],expanded=false) {
    if(!now?.length)return "";
    return `<details class="nv-meters" ${expanded?"open":""}><summary><span>本局指標</span><small>查看變化</small></summary><div>${now.map((s,i)=>{
      const diff=+(s.value-(before.find(p=>p.name===s.name)?.value??s.value)).toFixed(3);
      const percent=s.name==="金錢"?100:(s.value-s.min)*100/(s.max-s.min);
      return `<div class="nv-meter"><span>${esc(s.name)}</span><b>${esc(s.value.toLocaleString("zh-TW"))}</b>${diff?`<em class="${diff<0?"nv-down":""}">${diff>0?"+":""}${diff}</em>`:""}<i><u style="width:${Math.min(100,Math.max(0,percent))}%"></u></i>${diff&&s.reason?`<small>${esc(s.reason)}</small>`:""}</div>`
    }).join("")}</div></details>`;
  }
  // The phone belongs to this playthrough. A printed parallel viewpoint
  // is readable in the novel, but it isn't the player's inbox.
  // Convert only the channel in a serialized reply. Keep quoted text and free writing intact.
  const lineAction=text=>window.NovelBooks.memory.normalizeReplyRefs(text);
  // Direct messages belong to the accepted chapter in this particular save.
  // A fork can replay the prefix without copying a later conversation.
  function directMail(t,n){
    return (Array.isArray(t?.phoneLog)?t.phoneLog:[]).filter(m=>
      m&&["LINE","Instagram"].includes(m.app)&&typeof m.peer==="string"&&m.peer.trim()&&
      typeof m.text==="string"&&m.text.trim()&&typeof m.self==="boolean"&&
      !m.deleted&&!m.hidden&&!m.recalled&&!m.unsent&&!m.failed
    ).map(m=>({...m,n,original:m.text,sender:m.self?"我":m.peer,to:m.self?m.peer:""}));
  }
  function chatInput(run,app,peer,rows){
    const info=window.NovelContacts?.context(run,peer)||{};
    const input={task:"line",book:run.book,turn:run.history.length,title:run.title?.slice(0,80),app,peer,
      player:info.player||"",scene:info.scene||"",relation:info.relation||"",
      thread:rows.slice(-20).map(m=>({n:m.n,self:!!m.self,text:m.original.slice(0,1200),
        ...(m.self&&m.quote?{quote:m.quote.slice(0,800)}:{})}))};
    // Send just the speaker's public manner of speaking, never a manuscript,
    // plan, writing instructions, other viewpoints, or unsent story action.
    const traits={
      marriage:[["g0f2","g0f1"]],
      years:[["g1f0","g1f3","g1f4"],["g2f0","g2f3"]],
      priest:[["g1f0","g1f6","g1f7"],["g2f0","g2f2","g2f3"]]
    }[run.book]?.find(([key])=>run.cards?.[key]?.trim()===peer);
    if(traits)input.cards=select(run.cards,traits);
    if(!run.book){
      const era=run.script?.slice(0,600).match(/(?:\d{4}年(?:代)?|[一二三四五六七八九][〇零○十]年代|古代|古風|民國初年|日治時期|現代)/u)?.[0];
      if(era)input.era=era;
      const settings=roles.answers(run.roleSheet,run.roleValues);
      const named=settings.filter(f=>/^(姓名|名字|角色名|稱號)$/u.test(f.name));
      input.roleSettings=settings.filter(f=>{
        if(!/^(姓名|名字|角色名|稱號|個性|性格|語氣|口吻|口頭禪|說話習慣|說話方式|說話風格)$/u.test(f.name))return false;
        const matches=named.filter(g=>g.role===f.role);
        return matches.length?matches.length===1&&matches[0].value===peer:f.role===peer;
      });
    }
    return input;
  }
  function inboxMail(t){
    return window.NovelBooks.memory.visibleMail(t).filter(m=>
      m&&["Instagram","LINE"].includes(m.app)&&typeof m.original==="string"&&m.original.trim()&&
      typeof m.sender==="string"&&m.sender.trim()&&
      (Array.isArray(t.views)?m.view==="woman":(!m.view||m.view==="woman"||m.view==="scene")));
  }
  const inboxLine=(value,size)=>Array.from(value.replace(/[\s\u0000-\u001f]+/gu," ").trim()).slice(0,size).join("");
  function replyLabel(m){
    const sender=inboxLine(m.sender,40).replace(/[｜【】]/gu," ");
    const quote=inboxLine(m.original,72).replace(/「/gu,"『").replace(/」/gu,"』");
    return `【劇中私訊｜第${m.n}章第${m.index}則｜${m.app}｜${sender}】回覆「${quote}」：`;
  }
  // Rebuild only from accepted actions whose quoted source still belongs
  // to this branch. A draft, abandoned revision or later chapter cannot leak in.
  function inboxChapters(history){
    const chapters=[];
    for(const [i,t] of history.entries()){
      const n=i+1;
      const rows=inboxMail(t).map((m,j)=>({...m,n,index:j+1}));
      const sent=[];
      for(const line of lineAction(String(t.action||"")).split("\n")){
        const ref=line.match(/(?:^|；)(【劇中私訊｜第(\d+)章第(\d+)則｜.*?】回覆「[^」]*」：)(.+)$/u);
        if(!ref)continue;
        const source=chapters[Number(ref[2])-1]?.rows[Number(ref[3])-1];
        if(!source||source.self||replyLabel(source)!==ref[1])continue;
        const original=ref[4].trim();
        if(!original)continue;
        const echo=rows.find(m=>m.self&&!m.to&&m.app===source.app&&
          (m.original.trim()===original||typeof m.translation==="string"&&m.translation.trim()===original));
        if(echo)echo.to=source.sender;
        else sent.push({app:source.app,n,self:true,sender:"我",to:source.sender,original});
      }
      chapters.push({n,rows,sent,posts:Array.isArray(t.posts)?t.posts:[]});
    }
    return chapters;
  }
  function messages(list) {
    return list.map(m=>`<div class="nv-chat ${m.app==="LINE"?"nv-line":""} ${m.self?"nv-mine":""}">
      <small>${m.app==="LINE"?'<b class="nv-line-mark">LINE</b>':esc(m.app)} ${esc(m.sender)}</small><div>${esc(m.original)}${m.translation&&m.original!==m.translation?`<p>${esc(m.translation)}</p>`:""}</div><small>${esc([m.time,m.status].filter(Boolean).join(" · "))}</small></div>`).join("");
  }
  const dateLine=v=>`${v.date.replace("-"," 年 ").replace("-"," 月 ")} 日　星期${"日一二三四五六"[new Date(v.date).getUTCDay()]}　${v.time}　${esc(v.place)}`;
  let jobs;
  function acceptChapter(run,job,body){
    if(!body?.chapter?.scene)throw problem("未取得完整章節，行動已保留");
    const {action,jumpTo,requiredContent,storyAtTurn,ledByCast}=run.chapterAction;
    const source={history:job.redraft?run.history.slice(0,-1):run.history};
    const input={writing:{words:job.words},pace:run.pace,requiredContent,requiredStyle:run.requiredStyle||""};
    const label=chapterLabel(source.history.length+1);
    if(!completeChapter(body.chapter,input.writing))
      throw problem(label+"正文不完整或重複，進度已保留，請再試一次");
    {
      const duplicate=window.NovelBooks.memory.repeated(source.history,body.chapter,input.requiredContent);
      if(duplicate)throw problem("這一章重複了"+chapterLabel(duplicate)+"的段落，進度已保留。請再試一次");
    }
    const chapter={...body.chapter,action,storyAtTurn:controlOf(storyAtTurn),ledByCast:ledByCast===true,paceAtTurn:input.pace,...(jumpTo?{jumpTo}:{}),notesAtTurn:run.notes,
      requiredContentAtTurn:input.requiredContent,repeatContentAtTurn:!!run.repeatContent,requiredStyleAtTurn:input.requiredStyle,
      writingAtTurn:run.writing||null};
    if(chapter){
      const through=source.history.length+1;
      delete chapter.chapterSummary;
      delete chapter.recap;
      if(through%10||chapter.summaryThrough!==through||!window.NovelBooks.memory.overviewText(chapter.summary)){
        delete chapter.summary;
        delete chapter.summaryThrough;
      }
    }
    if(chapter&&body.cacheUsage)chapter.cacheUsage=select(body.cacheUsage,["hit","miss"]);
    const {chapterAction,chapterCandidate,...base}=run;
    const choice=job.redraft?run.history.at(-1)?.choiceAtTurn:run.draftChoice;
    delete chapter.choiceAtTurn;
    if(hasChoice(action,choice))chapter.choiceAtTurn=choice;
    if(job.redraft)return {...base,chapterCandidate:chapter};
    delete base.draftChoice;
    return {...base,...afterChapter(chapter),storyControl:{...chapter.storyAtTurn,once:""},draft:"",draftPicks:[],history:run.history.concat(chapter)};
  }
  function boot(env){
    if(window.createChapterJobs&&!jobs)jobs=window.NovelJobs=window.createChapterJobs(env,storage(env),acceptChapter);
  }
  // Leaving the reader must not write a new save revision or interfere
  // with an in-flight chapter. Keep a few exact positions in this page only.
  const readingPlaces=new Map();
  let cleanup;
  function close(){cleanup?.();cleanup=null}
  function open(host,env){
    close();
    host.innerHTML='<div class="app-status-spacer"></div><section class="nv-app" aria-label="劇本殺"></section><div class="app-homebar"></div>';
    const root=host.querySelector(".nv-app"), find=q=>root.querySelector(q), db=storage(env);
    let run=null, rows=[], originals=[], baseline=null, view="", busy=false, controller, alive=true, serial=0, picks=[];
    const visible=()=>alive&&env.visible()&&root.isConnected;
    const current=()=>run.history.at(-1);
    const choicesFor=t=>run.book==="priest"?window.NovelBooks.priestChoices(t):t.choices;
    const storyPhone=window.StoryPhone;
    const scope=JSON.stringify([env.dbName,storyPhone?.id,storyPhone?.accountAtLaunch?.()]);
    const placeKey=id=>scope+"/"+id;
    function rememberPlace(background=false){
      if(view!=="reader"||!run?.rev||storyPhone?.leaving)return;
      if(!background&&(busy||jobs?.byRun(run.id)))return;
      const scroll=find(".nv-scroll");
      if(!scroll)return;
      const key=placeKey(run.id);
      readingPlaces.delete(key);
      readingPlaces.set(key,{
        rev:run.rev,updated:run.updated,chapter:run.history.length,
        position:scroll.scrollTop/Math.max(1,scroll.scrollHeight-scroll.clientHeight),
        size:root.dataset.size, draft:find("[data-input]")?.value.slice(0,1200)||"",
        draftChoice:run.draftChoice,picks:picks.slice(0,3)
      });
      if(readingPlaces.size>8)readingPlaces.delete(readingPlaces.keys().next().value);
    }
    function takePlace(item){
      const key=placeKey(item.id),place=readingPlaces.get(key);
      readingPlaces.delete(key);
      if(place&&place.rev===item.rev&&place.updated===item.updated&&place.chapter===item.history.length)return place;
    }
    const home=()=>env.home();
    function keyboard(){
      const viewport=window.visualViewport;
      const field=document.activeElement;
      const editor=find(".nv-writing");
      if(editor&&window.fitWritingViewport){
        root.style.marginBottom="0";
        window.fitWritingViewport(editor,editor.querySelector(".nv-scroll"));
        return;
      }
      const inset=viewport&&root.contains(field)&&field.matches("textarea,input")?
        Math.max(0,host.getBoundingClientRect().bottom-viewport.offsetTop-viewport.height):0;
      root.style.marginBottom=inset>80?Math.max(0,inset-30)+"px":"0";
      if(inset>80)field.scrollIntoView({block:"nearest"});
    }
    const update=()=>requestAnimationFrame(()=>{if(visible())keyboard()});
    window.visualViewport?.addEventListener("resize",update);
    window.visualViewport?.addEventListener("scroll",update);
    window.addEventListener("resize",update);
    root.addEventListener("focusin",update);root.addEventListener("focusout",update);
    cleanup=()=>{
      rememberPlace();
      alive=false;serial++;controller?.abort();linePending?.ctrl.abort();unfollow();
      window.visualViewport?.removeEventListener("resize",update);
      window.visualViewport?.removeEventListener("scroll",update);
      window.removeEventListener("resize",update);
      root.remove();
    };
    const nav=(title,action="home",end="")=>`<header>${button(action,glyph(action==="home"?"home":"back",22),"nv-round","",action==="home"?"回桌面":"返回")}<h1>${esc(title)}</h1><div>${end}</div></header>`;
    const writingKey=env.dbName+"-writing";
    const writingButton=()=>button("writing","文筆","nv-round nv-pen","","本局文筆");
    // Tempo belongs to the active run. A destination is a one-off direction, never character dialogue.
    const speeds=[
      ["slow","慢寫","放慢時間，細寫動作、對白和心境的變化"],
      ["normal","原速","跟著劇本原來的安排走"],
      ["fast","加快","略過重複的鋪陳，讓這一章多些轉折"],
      ["skip","快轉","帶過日常和等待，直接寫到下個重要選擇"]
    ];
    const speedOf=value=>speeds.find(s=>s[0]===value)||speeds[1];
    const tempoButton=()=>button("pace","節奏","nv-round nv-pen nv-tempo-button"+(speedOf(run.pace)[0]==="normal"?"":" is-set"),"","劇情節奏");
    const jumpButton=()=>button("advance",glyph("advance",16)+"快轉一次","nv-link");
    let jumpDraft="";
    const labelForControl=()=>{
      const c=controlOf(run.storyControl);
      const label=initiatives.find(([id])=>id===c.initiative)[1];
      return [label,c.once?"下一章有安排":c.ongoing?"已調整":c.anchors?"已記下":""].filter(Boolean).join(" · ");
    };
    const storyButton=()=>button("story",glyph("star",17)+"故事走向<small>"+labelForControl()+"</small>"+glyph("next",14),"nv-story-open","","故事走向與記憶");
    function storyPanel(opener){
      const original=controlOf(run.storyControl);
      const pins=pinnedLines(original,run.history);
      let selected=original.initiative,saving=false;
      const dialog=document.createElement("section");
      dialog.className="nv-writing nv-direction";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label","故事走向");
      const next=chapterLabel(run.history.length+1);
      dialog.innerHTML=`<header><button type="button" data-cancel>取消</button><h1>故事走向</h1><span></span></header>
        <div class="nv-scroll">
          <section class="nv-role-set">
            <h2>角色怎麼行動</h2>
            <div class="nv-initiative" role="group" aria-label="角色主動程度">
              ${initiatives.map(([id,label])=>`<button type="button" data-initiative="${id}">${label}</button>`).join("")}
            </div>
            <p aria-live="polite" data-role-help></p>
          </section>
          <div class="nv-section"><h2>接下來想看什麼</h2></div>
          <p>寫給說故事的人。角色聽不見，已發生的事也不會改掉。</p>
          <div class="nv-styles nv-tempo-tabs" role="group" aria-label="走向有效期間">
            <button type="button" data-scope="once">只限${next}</button>
            <button type="button" data-scope="ongoing">持續生效</button>
          </div>
          <textarea aria-label="只用一章的走向" rows="3" maxlength="190" data-once placeholder="例：別讓他直接道歉，讓我從一件小事發現他還在意。"></textarea>
          <textarea aria-label="持續生效的走向" rows="3" maxlength="190" data-ongoing placeholder="例：讓兩人慢慢建立信任，配角也有自己的生活。"></textarea>
          <div class="nv-directions-note"><small data-limit></small><button type="button" data-clear>清空這一欄</button></div>
          <div class="nv-section"><label for="nv-anchor">記住或更正</label><small>只在這一局</small></div>
          <p>記下容易混淆的事，特別是誰知道、誰還不知道。存好後每章都會帶上，隨時可改。</p>
          <textarea id="nv-anchor" rows="3" maxlength="800" placeholder="例：在月台撿到鑰匙的是小夏。只有她知道信箱的位置。"></textarea>
          ${run.history.length?`<details class="nv-pins"><summary>從讀過的章節選一句</summary>
            <input type="search" aria-label="搜尋本局原文" placeholder="輸入名字、物品或關鍵字" maxlength="80">
            <div data-passages></div></details>`:""}
        </div>
        <footer><p role="alert" hidden></p><button type="button" data-apply class="nv-primary">套用到這一局</button></footer>`;
      const get=q=>dialog.querySelector(q),error=get('[role="alert"]');
      const fields={once:get("[data-once]"),ongoing:get("[data-ongoing]")},anchor=get("#nv-anchor");
      anchor.value=original.anchors;
      for(const k of Object.keys(fields))fields[k].value=original[k];
      let tab=original.ongoing&&!original.once?"ongoing":"once";
      const siblings=Array.from(root.children);
      siblings.forEach(s=>s.setAttribute("inert",""));
      root.append(dialog);
      function exit(){
        dialog.remove();
        siblings.forEach(s=>s.removeAttribute("inert"));
        opener.focus?.({preventScroll:true});update();
      }
      function paint(){
        for(const el of dialog.querySelectorAll("[data-initiative]"))el.setAttribute("aria-pressed",String(el.dataset.initiative===selected));
        get("[data-role-help]").textContent=initiatives.find(([id])=>id===selected)[2];
        for(const el of dialog.querySelectorAll("[data-scope]")){
          const key=el.dataset.scope;
          el.setAttribute("aria-pressed",String(tab===key));
          el.classList.toggle("is-written",!!fields[key].value.trim());
          fields[key].hidden=tab!==key;
        }
        get("[data-limit]").textContent=fields[tab].value.length+" / 190";
        get("[data-clear]").disabled=!fields[tab].value;
        error.hidden=true;
      }
      let excerpts=[],timer;
      const snippets=get("[data-passages]");
      function list(){
        if(!dialog.isConnected||!get("details").open)return;
        excerpts=window.NovelBooks.memory.excerpts(run.history,get("input").value).slice(0,6);
        snippets.innerHTML=excerpts.map((r,i)=>`<button type="button" data-pin="${i}"><span><small>${chapterLabel(r.n)}</small>${esc(r.text)}</span>${glyph("plus",16)}</button>`).join("")||"<p>找不到符合的內容</p>";
      }
      get("details")?.addEventListener("toggle",list);
      get("input")?.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(list,180)});
      dialog.addEventListener("input",paint);
      dialog.addEventListener("keydown",e=>{
        if(e.key==="Escape"&&!e.isComposing){e.preventDefault();e.stopPropagation();if(!saving)exit()}
      });
      dialog.addEventListener("click",async e=>{
        e.stopPropagation();
        const el=e.target.closest("button");
        if(!el||saving)return;
        if(el.hasAttribute("data-cancel"))return exit();
        if(el.dataset.initiative){selected=el.dataset.initiative;paint();return}
        if(el.dataset.scope){tab=el.dataset.scope;paint();return}
        if(el.hasAttribute("data-clear")){fields[tab].value="";paint();fields[tab].focus();return}
        if(el.hasAttribute("data-pin")){
          const row=excerpts[Number(el.dataset.pin)];
          if(!row)return;
          const item=pinPrefix(row.n)+row.text;
          if(anchor.value.includes(item)){anchor.focus();return}
          const joined=[anchor.value.trim(),item].filter(Boolean).join("\n");
          if(joined.length>800){error.textContent="記憶最多 800 字，請先整理已記下的內容";error.hidden=false;return}
          pins.add(item);anchor.value=joined;paint();get("details").open=false;anchor.focus();return;
        }
        if(!el.hasAttribute("data-apply"))return;
        const storyControl=tagPins({initiative:selected,once:fields.once.value,ongoing:fields.ongoing.value,anchors:anchor.value},pins);
        if(JSON.stringify(storyControl)===JSON.stringify(tagPins(original,pins)))return exit();
        saving=true;el.disabled=true;
        try{
          if(view==="reader"||view==="roles")collect();
          if(run.rev)await persist({...run,storyControl});
          else run.storyControl=storyControl;
          if(!visible()||!dialog.isConnected)return;
          opener.querySelector("small").textContent=labelForControl();
          exit();env.toast?.("已更新，從"+next+"開始生效");
        }catch(err){
          error.textContent=err.explain?err.message:"未能儲存，請確認裝置空間後再試";
          error.hidden=false;
        }finally{saving=false;el.disabled=false}
      });
      paint();get("[data-cancel]").focus?.({preventScroll:true});
    }
    function worldLabel(){
      const files=run.worldbooks||[];
      return files.length?"已開啟 "+activeBooks(run).length+" / "+files.length+" 本":"上傳或管理";
    }
    const worldButton=()=>button("worldbooks",glyph("books",18)+"世界書<small>"+worldLabel()+"</small>"+glyph("next",14),"nv-world-open");
    function worldPanel(opener){
      const dialog=document.createElement("section");
      dialog.className="nv-writing nv-worldbooks";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label","本局世界書");
      dialog.innerHTML=`<header><span></span><h1>本局世界書</h1><button type="button" data-world-done>完成</button></header>
        <div class="nv-scroll">
          <p class="nv-world-help">開啟後從下一章生效，重寫更早的章節也不會套用。長文會依情境選讀。關閉後不再讀取，已發生的劇情會保留。</p>
          <div class="nv-section"><h2>世界書</h2><small data-world-count></small></div>
          <div data-world-list></div>
          <input hidden multiple type="file" data-world-files aria-label="選擇世界書" accept=".json,.txt,.md,.markdown,.doc,.docx,application/json,text/plain,text/markdown,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
          <button type="button" class="nv-soft" data-world-add>${glyph("plus",17)}上傳世界書</button>
          <p class="nv-writing-help">可一次選取多份 DOC、DOCX、TXT、MD 或 JSON，每份上限 2 MB。新檔案預設開啟，同名檔會更新內容並保留開關。${run.rev?"":"本局儲存後會一併保留。"}</p>
          <p role="status" aria-live="polite"></p><p role="alert" hidden></p>
        </div>`;
      const get=q=>dialog.querySelector(q);
      const list=get("[data-world-list]"),input=get("[data-world-files]"),status=get("[role=status]"),error=get("[role=alert]");
      const siblings=Array.from(root.children);
      siblings.forEach(el=>el.setAttribute("inert",""));
      root.append(dialog);
      let saving=false;
      function paint(){
        opener.querySelector("small").textContent=get("[data-world-count]").textContent=worldLabel();
        list.innerHTML=(run.worldbooks||[]).map((b,i)=>`<div class="nv-world-row">
          <div><strong>${esc(b.name)}</strong><small>${b.enabled?(Number.isSafeInteger(b.fromChapter)?"從"+chapterLabel(b.fromChapter)+"生效":"已開啟"):"已關閉"}</small></div>
          <button type="button" data-world-toggle="${i}" role="switch" aria-checked="${!!b.enabled}" aria-label="${esc(b.name)}"><span></span></button>
          <button type="button" data-world-remove="${i}" aria-label="移除 ${esc(b.name)}">${glyph("bin",18)}</button>
        </div>`).join("");
      }
      function exit(){
        if(saving)return;
        dialog.remove();
        siblings.forEach(el=>el.removeAttribute("inert"));
        opener.focus({preventScroll:true});update();
      }
      async function apply(build,index){
        if(saving)return;
        saving=true;error.hidden=true;
        status.textContent="正在更新世界書";
        dialog.setAttribute("aria-busy","true");
        try{
          const worldbooks=await build();
          if(!visible()||!dialog.isConnected)return;
          if(view==="reader")collect();
          const next={...run,worldbooks};
          // A cached blank sheet belongs to its manuscript. A run-specific
          // analysis must not become the default for another playthrough.
          if(!run.book&&!run.history.length&&run.roleSheet)next.refreshRoles=true;
          if(run.rev)await persist(next);
          else run=next;
          if(!visible()||!dialog.isConnected)return;
          paint();
          if(index!=null)get('[data-world-toggle="'+index+'"]')?.focus({preventScroll:true});
          status.textContent=run.rev?"本局世界書已儲存":"已套用到這一局";
          const note=find("[data-analysis-note]");
          if(note&&run.refreshRoles)note.textContent=analysisNotice(false);
        }catch(e){
          status.textContent="";
          error.textContent=e.explain?e.message:"更新失敗，原本的世界書已保留";
          error.hidden=false;
        }finally{saving=false;dialog.removeAttribute("aria-busy")}
      }
      dialog.addEventListener("keydown",e=>{
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();exit()}
      });
      dialog.addEventListener("click",e=>{
        e.stopPropagation();
        const btn=e.target.closest("button");
        if(!btn||saving)return;
        if(btn.hasAttribute("data-world-done"))return exit();
        if(btn.hasAttribute("data-world-add"))return input.click();
        const toggle=btn.hasAttribute("data-world-toggle");
        const index=Number(toggle?btn.dataset.worldToggle:btn.dataset.worldRemove);
        const files=run.worldbooks||[],item=files[index];
        if(!item)return;
        if(!toggle&&!confirm("要從這一局移除「"+item.name+"」嗎？"))return;
        apply(()=>toggle?files.map(b=>b===item?setWorldBook(b,!b.enabled,run.history.length):b):files.filter(b=>b!==item),index);
      });
      input.addEventListener("change",e=>{
        e.stopPropagation();
        const uploads=Array.from(input.files);input.value="";
        if(!uploads.length||saving)return;
        apply(async()=>{
          const reader=globalThis.LineWorldBook;
          if(!reader?.readFile)throw problem("世界書尚未載入，請重新整理後再試");
          let files=run.worldbooks||[];
          // Commit the selection as one unit. A failed read cannot replace an existing book.
          for(const file of uploads){
            let text;
            try{text=await reader.readFile(file)}
            catch(err){throw problem(file.name+" · "+(err.message||"讀取失敗"))}
            const enabled=files.find(b=>b.name===file.name)?.enabled??true;
            files=files.filter(b=>b.name!==file.name);
            files.push(setWorldBook({name:file.name,text},enabled,run.history.length));
          }
          return files;
        });
      });
      paint();
      get("[data-world-done]").focus({preventScroll:true});
    }
    function pacePanel(opener,once){
      const reading=view==="reader", canJump=reading&&!current().ending;
      if(once&&!canJump)return;
      const [original]=speedOf(run.pace);
      let selected=original, saving=false;
      const dialog=document.createElement("section");
      dialog.className="nv-writing nv-tempo";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label","劇情節奏");
      const destinations=["下一個轉折","下次見面","隔天"];
      const pending=reading?picks.concat(find("[data-input]")?.value.trim()).filter(Boolean).join("；"):"";
      const progress=reading?current().progress:null;
      const needsAction=progress?.step==="free"||progress?.mode==="farewell";
      const reason=progress?.mode==="dialog"?"一對一對話中，請先回覆或按「結束對話」，回到日常後就能快轉":
        needsAction&&!pending?"這裡需要妳先決定，請先選擇行動或寫下回覆，再來快轉":"";
      dialog.innerHTML=`<header>
        <button type="button" data-tempo="cancel">取消</button><h1>劇情節奏</h1><span></span>
      </header>
      <div class="nv-scroll">
        ${canJump?`<div class="nv-styles nv-tempo-tabs" role="group" aria-label="套用範圍">
          <button type="button" data-tempo="run">本局節奏</button>
          <button type="button" data-tempo="once">快轉一次</button>
        </div>`:""}
        <div data-speeds>
          <div role="group" aria-label="本局節奏">${speeds.map(([key,title,description])=>
            `<button type="button" class="nv-speed" data-speed="${key}"><strong>${title}</strong><span>${description}</span>${glyph("check",17)}</button>`).join("")}</div>
          <p class="nv-writing-help">${reading?"下次續寫或重寫本章時生效":"開局後也能隨時調整，每局分開記住妳選的節奏"}。每回合都會寫完一章，重要決定由妳來做</p>
        </div>
        ${canJump?`<div data-jump-pane hidden>
          ${reason?`<p class="nv-tip">${reason}</p>`:`<label for="nv-destination">想快轉到哪裡？</label>
          <div class="nv-goals">${destinations.map(d=>`<button type="button" data-goal="${d}">${d}</button>`).join("")}</div>
          <input id="nv-destination" type="text" maxlength="120" autocomplete="off" placeholder="或自己寫，例如「簽售會開始前」">
          ${pending?`<div class="nv-pending"><small>會一起送出的行動</small><p>${esc(pending)}</p></div>`:""}
          <p class="nv-writing-help">只快轉一章，之後回到「${speedOf(original)[1]}」。如果途中需要妳決定，會先停在那裡</p>`}
        </div>`:""}
      </div>
      <footer><p role="alert" hidden></p><button type="button" class="nv-primary" data-tempo="apply"></button></footer>`;
      const get=q=>dialog.querySelector(q), apply=get('[data-tempo="apply"]'), alert=get('[role="alert"]');
      const field=get("#nv-destination");
      let goal=jumpDraft||destinations[0];
      if(field&&!destinations.includes(goal))field.value=goal;
      const siblings=Array.from(root.children);
      siblings.forEach(el=>el.setAttribute("inert",""));
      root.append(dialog);
      function exit(){
        dialog.remove();
        siblings.forEach(el=>el.removeAttribute("inert"));
        opener.focus?.({preventScroll:true});
        update();
      }
      function preview(){
        get("[data-speeds]").hidden=once;
        if(canJump){
          get("[data-jump-pane]").hidden=!once;
          get('[data-tempo="run"]').setAttribute("aria-pressed",String(!once));
          get('[data-tempo="once"]').setAttribute("aria-pressed",String(once));
        }
        for(const btn of dialog.querySelectorAll("[data-speed]"))btn.setAttribute("aria-pressed",String(btn.dataset.speed===selected));
        for(const btn of dialog.querySelectorAll("[data-goal]"))btn.setAttribute("aria-pressed",String(btn.dataset.goal===(field.value.trim()||goal)));
        apply.textContent=!once?"套用到這一局":reason?"回到故事":pending?"送出行動並快轉":"立即快轉";
        alert.hidden=true;
      }
      field?.addEventListener("input",()=>{goal="";preview()});
      dialog.addEventListener("keydown",e=>{
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();if(!saving)exit()}
      });
      dialog.addEventListener("click",async e=>{
        e.stopPropagation();
        const btn=e.target.closest("button");
        if(!btn||saving)return;
        if(btn.dataset.speed){selected=btn.dataset.speed;preview();return}
        if(btn.dataset.goal){goal=btn.dataset.goal;field.value="";preview();return}
        const cmd=btn.dataset.tempo;
        if(cmd==="cancel")return exit();
        if(cmd==="run"||cmd==="once"){once=cmd==="once";preview();return}
        if(cmd!=="apply")return;
        if(once){
          if(reason)return exit();
          const target=field.value.trim()||goal;
          if(!target||target.length>120){
            alert.textContent="選一個時間點，或用 120 字以內寫下想快轉到哪裡";
            alert.hidden=false;field.focus();return;
          }
          jumpDraft=target;
          collect();
          exit();
          return generate("turn",pending,target).catch(failed);
        }
        if(selected===original)return exit();
        saving=true;apply.disabled=true;
        try{
          if(reading||view==="roles")collect();
          if(run.rev)await persist({...run,pace:selected});
          else run.pace=selected;
          if(!visible())return;
          exit();
          find(".nv-tempo-button")?.classList.toggle("is-set",selected!=="normal");
          env.toast?.("本局節奏已調為「"+speedOf(selected)[1]+"」");
        }catch(err){
          alert.textContent=err.explain?err.message:"節奏未儲存，請確認裝置空間後重試";
          alert.hidden=false;
        }finally{saving=false;apply.disabled=false}
      });
      preview();
      get('[data-tempo="cancel"]').focus?.({preventScroll:true});
    }
    function shelfWriting(){
      try{
        return writingPreference(JSON.parse(env.preferences?.getItem(writingKey)||"null"))||writingPreference();
      }catch{return writingPreference()}
    }
    // Keep the form, its scroll position, consent checkbox and any unsent reply in place.
    function writingEditor(opener){
      if(find(".nv-writing"))return;
      const global=view==="library";
      const custom=global?null:run.writing&&writingPreference(run.writing);
      const initial=custom||shelfWriting();
      let follow=!global&&!custom, style=initial.style, emotion=initial.emotion, balance=initial.balance, saving=false;
      const dialog=document.createElement("section");
      dialog.className="nv-writing";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label",global?"書架文筆設定":"本局文筆設定");
      dialog.innerHTML=`<header>
        <button type="button" data-pen="cancel">取消</button>
        <h1>${global?"文筆設定":"本局文筆"}</h1>
        <button type="button" data-pen="reset">${global?"還原預設":"沿用書架"}</button>
      </header>
      <div class="nv-scroll">
        <p class="nv-scope" aria-live="polite"></p>
        <div class="nv-styles" role="group" aria-label="敘事風格">${writingStyles.map(s=>
          `<button type="button" data-style="${s.id}">${s.label}</button>`).join("")}</div>
        <div class="nv-specimen"><small></small><blockquote></blockquote></div>
        <div class="nv-tuning">
          <div class="nv-target-row">
            <label for="nv-target-words">每章字數</label>
            <div><input type="text" inputmode="numeric" enterkeyhint="done" id="nv-target-words" aria-describedby="nv-target-help" autocomplete="off" placeholder="1,100"> 字以上</div>
          </div>
          <div class="nv-tuning-options nv-targets" role="group" aria-label="快速選擇字數">
            ${wordRange.presets.map(n=>`<button type="button" data-words="${n}">${n||"預設"}</button>`).join("")}
          </div>
          <p id="nv-target-help" aria-live="polite"></p>
          <h2 id="nv-emotion-label">情感濃度</h2>
          <div class="nv-tuning-options" role="group" aria-labelledby="nv-emotion-label">
            ${emotions.map(item=>`<button type="button" data-emotion="${item.id}">${item.label}</button>`).join("")}
          </div>
          <p data-emotion-hint aria-live="polite"></p>
          <h2 id="nv-balance-label">敘事與對白</h2>
          <div class="nv-tuning-options" role="group" aria-labelledby="nv-balance-label">
            ${balances.map(item=>`<button type="button" data-balance="${item.id}">${item.label}</button>`).join("")}
          </div>
          <p>只調整寫法，不會直接改變好感度或劇情進度</p>
        </div>
        <div class="nv-section">
          <label for="nv-writing-prompt">我的文筆提示詞</label>
          <button type="button" class="nv-link" data-pen="example">${glyph("plus",13)}填入範例</button>
          <small data-length></small>
        </div>
        <textarea id="nv-writing-prompt" rows="5" maxlength="${writingLimit}" placeholder="可以寫妳喜歡的敘事方式、想少用的詞，也可以貼一小段喜歡的文字"></textarea>
        <p class="nv-writing-help">可填 2,000 字，留空就用上方的風格。寫正文時，妳選的模型會收到提示詞，劇本視角和互動規則照舊</p>
      </div>
      <footer><p role="alert" hidden></p>
        <button type="button" class="nv-primary" data-pen="apply">${global?"儲存為書架預設":"套用到這一局"}</button>
      </footer>`;
      const get=q=>dialog.querySelector(q);
      const field=get("textarea"), apply=get('[data-pen="apply"]'), alert=get('[role="alert"]');
      const target=get("#nv-target-words");
      target.value=initial.words||"";
      field.value=initial.prompt;
      const children=Array.from(root.children);
      children.forEach(el=>el.setAttribute("inert",""));
      root.append(dialog);
      function exit(){
        dialog.remove();
        children.forEach(el=>el.removeAttribute("inert"));
        opener.focus?.({preventScroll:true});
        update();
      }
      function count(){
        const hasText=field.value.length>0;
        get('[data-pen="example"]').hidden=hasText;
        const label=get("[data-length]");
        label.hidden=!hasText;
        label.textContent=field.value.length.toLocaleString("en-US")+" / "+writingLimit.toLocaleString("en-US");
        get(".nv-scope").textContent=global?"用於這個書架的新故事和沿用預設的存檔":
          (follow?"沿用書架預設":"這一局專用")+" · "+(run.history.length?"續寫或重寫時生效":"從第一章生效");
        alert.hidden=true;
      }
      function readWords(){
        const text=target.value.normalize("NFKC").trim();
        if(!text)return 0;
        const value=/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)?Number(text.replace(/,/g,"")):NaN;
        return Number.isSafeInteger(value)&&value>0?value:NaN;
      }
      function showTarget(){
        const words=readWords(),invalid=!Number.isFinite(words);
        target.setAttribute("aria-invalid",String(invalid));
        apply.disabled=saving||invalid;
        for(const b of dialog.querySelectorAll("[data-words]")){
          b.setAttribute("aria-pressed",String(Number(b.dataset.words)===words));
        }
        const help=get("#nv-target-help");
        help.classList.toggle("nv-invalid",invalid);
        if(invalid)help.textContent="請輸入正整數，留空使用預設";
        else help.textContent=(words?"每章以 ":"預設每章以 ")+chapterTarget(words).toLocaleString("en-US")+
          " 字以上為目標，多視角合計。達八成就直接收錄，未滿八成會嘗試補寫，沒補成也保留完整原稿"+(words>3000?"。篇幅較長時可能超出模型的輸出上限":"");
      }
      target.addEventListener("input",()=>{follow=false;showTarget();count()});
      target.addEventListener("keydown",e=>{
        if(e.key==="Enter"&&!e.isComposing){e.preventDefault();target.blur()}
      });
      function preview(){
        showTarget();
        for(const b of dialog.querySelectorAll("[data-emotion]"))b.setAttribute("aria-pressed",String(b.dataset.emotion===emotion));
        for(const b of dialog.querySelectorAll("[data-balance]"))b.setAttribute("aria-pressed",String(b.dataset.balance===balance));
        get("[data-emotion-hint]").textContent=emotions.find(item=>item.id===emotion).hint;
        for(const b of dialog.querySelectorAll("[data-style]"))b.setAttribute("aria-pressed",String(b.dataset.style===style));
        const chosen=writingStyles.find(s=>s.id===style);
        get(".nv-specimen small").textContent=chosen.sample?"風格試讀":"劇本原調";
        get(".nv-specimen blockquote").textContent=chosen.sample||"保留劇本自己的語氣和節奏。沒有指定文風時，就延續故事原來的寫法";
        count();
      }
      field.addEventListener("input",()=>{follow=false;count()});
      dialog.addEventListener("keydown",e=>{
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();if(!saving)exit()}
      });
      dialog.addEventListener("click",async e=>{
        e.stopPropagation();
        const el=e.target.closest("button");
        if(!el||saving)return;
        if(el.hasAttribute("data-words")){
          const words=Number(el.dataset.words);
          if(words!==readWords())follow=false;
          target.value=words||"";
          preview();return;
        }
        if(el.dataset.emotion){
          if(emotion!==el.dataset.emotion)follow=false;
          emotion=el.dataset.emotion;preview();return;
        }
        if(el.dataset.balance){
          if(balance!==el.dataset.balance)follow=false;
          balance=el.dataset.balance;preview();return;
        }
        if(el.dataset.style){
          if(style!==el.dataset.style)follow=false;
          style=el.dataset.style;preview();return;
        }
        const cmd=el.dataset.pen;
        if(cmd==="cancel")return exit();
        if(cmd==="reset"){
          const base=global?writingPreference():shelfWriting();
          follow=!global;style=base.style;emotion=base.emotion;balance=base.balance;
          target.value=base.words||"";field.value=base.prompt;preview();return;
        }
        if(cmd==="example"){
          field.value="讓我自己發現，他還記得我隨口說過的話。寫曖昧時，讓他嘴上說的和手上做的偶爾有點出入。對白裡留一點玩笑，別急著解釋他為什麼這樣做，也別替我說出心意。";
          follow=false;count();field.focus();return;
        }
        if(cmd!=="apply")return;
        const preference=writingPreference({style,prompt:field.value,words:readWords(),emotion,balance});
        if(!preference){alert.hidden=false;alert.textContent="請確認每章字數與文筆提示詞長度";return}
        saving=true;apply.disabled=true;field.readOnly=target.readOnly=true;
        try{
          if(global)env.preferences.setItem(writingKey,JSON.stringify(preference));
          else{
            if(view==="reader"||view==="roles")collect();
            const writing=follow?null:preference;
            if(run.rev)await persist({...run,writing});
            else run.writing=writing;
          }
        }catch(err){
          alert.textContent=err.explain?err.message:"文筆設定未儲存，請確認裝置的儲存空間後重試";
          alert.hidden=false;return;
        }finally{saving=false;field.readOnly=target.readOnly=false;showTarget()}
        if(visible()){
          exit();
          env.toast?.(global?"書架文筆已儲存":follow?"已沿用書架文筆":"已套用本局文筆");
        }
      });
      preview();
      get('[data-pen="cancel"]').focus?.({preventScroll:true});
    }
    function grow(input){
      input.style.height="auto";
      if(input.scrollHeight)input.style.height=Math.min(input.scrollHeight,112)+"px";
    }
    function page(header,body,foot=""){
      root.dataset.view=view;
      root.dataset.book=run?.book||"";
      if(["setup","roles","review","journal"].includes(view))
        body=(current()?.ending?"":storyButton())+worldButton()+body;

      const waitSlot=["reader","phone","phone-reply"].includes(view)?'<div data-line-wait hidden role="status"></div>':"";
      root.innerHTML=header+waitSlot+'<div role="alert" class="nv-alert" hidden></div><div class="nv-scroll">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':"");
      waitingNotice();keyboard();
    }
    function report(msg){
      if(!visible())return;
      const el=find(".nv-alert");
      if(el){el.hidden=false;el.textContent=msg}
    }
    function setWait(label){
      busy=true;
      const wait=document.createElement("div");wait.className="nv-wait";
      wait.innerHTML=`<div role="status">${glyph("star",30)}<strong>${label}</strong>${button("stop","取消","nv-soft")}</div>`;
      root.append(wait);
    }
    function stop(){
      serial++;controller?.abort();controller=null;busy=false;find(".nv-wait")?.remove();
      if(view==="journal")find("[data-memory]")?.dispatchEvent(new Event("memories-updated"));
    }
    let catalogTop=0, listView=false;
    // Older marriage saves recorded a story cycle (several chapters) on the shelf.
    const shelfLabel=row=>jobs?.byRun(row.id)&&!jobs.byRun(row.id).done?"正在寫作":row.book==="marriage"&&row.label?.endsWith(" 回合")?"閱讀中":row.label?.replace(/ 回合$/," 章");
    const slide=(row,i)=>button("resume",cover(row.book)+`<span class="nv-copy"><strong>${esc(row.title)}</strong><small>${esc(shelfLabel(row))}　${timestamp(row.updated)}</small>${row.preview?`<p>${esc(row.preview)}</p>`:""}</span>`+glyph("next",15),"nv-resume",i);
    const filePicker='<input hidden type="file" accept=".txt,.md,.markdown,.csv,.json,.docx,.pdf" aria-label="選擇劇本檔案">';
    // Originals deliberately skip replay(), which restores preferences for an existing player.
    const openOriginal=item=>{
      run=fresh("",item.script,item.title);
      run.originalId=item.id;
      run.roleSheet=roles.sheet(item.roleSheet);
      baseline=item;
      catalogTop=0;
      setup();
    };
    function originalRow(item,manage=false){
      const caption=item.size.toLocaleString("en-US")+" 字"+(manage?"　"+timestamp(item.updated):"");
      const label=`<span class="nv-spine" aria-hidden="true"></span>
        <span class="nv-copy"><strong>${esc(item.title)}</strong><small>${caption}</small></span>
        <span class="nv-from-start">從頭開始 ${glyph("next",14)}</span>`;
      return `<div class="nv-original-row">${button("original",label,"nv-original",item.id,"從頭開始《"+item.title+"》")}
        ${manage?button("remove-original",glyph("bin",16),"nv-round",item.id,"移除原稿《"+item.title+"》"):""}</div>`;
    }
    function myScripts(){
      if(!originals.length)return "";
      return `<section class="nv-originals"><div class="nv-section"><h2>我的劇本</h2>
        ${button("originals","全部 "+originals.length+glyph("next",14),"nv-link","","查看全部我的劇本")}</div>
        ${originals.slice(0,2).map(item=>originalRow(item)).join("")}</section>`;
    }
    function originalList(){
      view="originals";
      page(nav("我的劇本","library"),
        `<p class="nv-summary">每次都從原稿開新局，玩過的進度可以在「我的書架」接著讀</p>`+
        originals.map(item=>originalRow(item,true)).join("")+filePicker,
        button("upload",glyph("up",18)+"匯入劇本","nv-primary")+button("paste",glyph("edit",17)+"貼上文字","nv-soft"));
    }
    function cards(){
      return books.map((b,i)=>button("book",
        `<span class="nv-photo">${cover(b.id)}</span>
        <span class="nv-copy"><small><i>${String(i+1).padStart(2,"0")}</i>${esc(b.genre)}</small><strong>${esc(b.title)}</strong><p>${esc(b.intro)}</p></span>`,
        "nv-title",b.id,b.title)).join("");
    }
    const headings=()=>`<div class="nv-section"><h2>精選劇本</h2>
      ${button("layout",glyph(listView?"grid":"list",17)+(listView?"格狀":"列表"),"nv-link","",listView?"切換為格狀":"切換為列表")}</div>`;
    function library() {
      view="library";
      page(`<header class="nv-catalog-nav">${button("home",glyph("home",20),"nv-round","","回桌面")}
        <span class="nv-series">${button("writing",glyph("edit",16)+"文筆設定","nv-link")}</span>
        ${button("shelf",glyph("books",18)+"我的書架","nv-link")}</header>`,
        `<div class="nv-imprint"><h1>劇本殺</h1><i>文庫</i><span aria-hidden="true">Interactive Fiction</span></div>
        ${rows.length?`<div class="nv-latest"><div class="nv-section"><h2>接著讀</h2>${button("shelf","全部進度 "+glyph("next",14),"nv-link")}</div>${slide(rows[0],0)}</div>`:""}
        ${myScripts()}${headings()}<div class="nv-titles ${listView?"is-list":""}">${cards()}</div>
        <p class="nv-note">支援 TXT、MD、DOCX、文字 PDF、JSON、CSV<br>匯入的原稿會自動加入「我的劇本」<br>原稿和進度存在這個瀏覽器，換機前請先備份</p>${filePicker}`,
        button("upload",glyph("up",18)+"匯入劇本","nv-primary")+button("paste",glyph("edit",17)+"貼上文字","nv-soft"));
      const scroll=find(".nv-scroll");
      scroll.scrollTop=catalogTop;
      scroll.addEventListener("scroll",()=>{if(scroll.isConnected&&view==="library")catalogTop=scroll.scrollTop},{passive:true});
    }
    function shelf(){
      view="shelf";
      page(nav("我的書架","library",button("library",glyph("plus"),"nv-round","","新增劇本")),
        rows.length?`<div class="nv-summary">共 ${rows.length} 份存檔 · 最近更新的排在前面</div>`+rows.map((r,i)=>`<div class="nv-saved">${slide(r,i)}<div>${button("replay","另開一局","nv-link",i)}${button("remove",glyph("bin",15)+"移除","nv-link",i)}</div></div>`).join(""):
          `<div class="nv-empty">${cover("")}<h2>還沒開始第一本</h2><p>選一本劇本開始，進度會自動留在這裡</p>${button("library","去選劇本"+glyph("arrow",16),"nv-primary")}</div>`);
    }
    async function refresh(target="library"){
      const ticket=++serial;
      const saved=await db.get();
      if(!visible()||ticket!==serial)return;
      saved.sort((a,b)=>b.updated-a.updated);
      rows=saved.filter(row=>row.kind!=="original");
      originals=saved.filter(row=>row.kind==="original");
      if(target==="originals"&&originals.length)return originalList();
      if(target==="shelf")shelf();else library();
    }

    function selectField(f) {
      const val=run.cards[f.key]||"";
      const custom=val&&!f.options.includes(val);
      const selectOnly=f.name==="選擇男主"||f.name==="選擇 A";
      const blank=selectOnly?"請選擇":run.book==="marriage"?"隨機":"交給 DM";
      return `<label class="nv-field">${esc(f.name)}<select data-card="${f.key}"><option value="">${blank}</option>${f.options.map(v=>`<option ${v===val?"selected":""}>${esc(v)}</option>`).join("")}
        ${selectOnly?"":`<option value="__other" ${custom?"selected":""}>自己填寫</option>`}</select></label>
        ${selectOnly?"":`<input data-other="${f.key}" aria-label="自訂${esc(f.name)}" placeholder="寫下妳的設定" maxlength="800" value="${custom?esc(val):""}" ${custom?"":"hidden"}>`}`;
    }
    function field(f){
      if(f.options)return selectField(f);
      const value=run.cards[f.key]||"";
      if(run.book==="priest"&&f.name.startsWith("年齡")){
        return `<label class="nv-field">${esc(f.name)}<input type="text" inputmode="numeric" data-card="${f.key}" required maxlength="4" placeholder="請輸入年齡，須滿 18 歲" value="${esc(value)}"></label>`;
      }
      return `<label class="nv-field">${esc(f.name)}<textarea rows="${value.length>40?3:1}" data-card="${f.key}" maxlength="800" placeholder="${run.book==="years"?"請填寫，或交給 DM":"選填"}">${esc(value)}</textarea></label>`;
    }
    function folio(b){
      return `<div class="nv-folio">${cover(b.id)}<div><small>${esc(b.genre)}</small><h2>${esc(b.title)}</h2></div></div>`;
    }
    function roleCards(){
      const b=bookOf(run.book);
      if(b.id==="priest")return folio(b)+`<p class="nv-tip">請填寫妳和神父的年齡，兩人都須滿 18 歲。其他欄位可留白，保留固定前提，其餘由系統自然生成</p>${b.groups.map(([g],i)=>`<details class="nv-form" ${i<2?"open":""}><summary>${g}</summary>${fields(b.id).filter(f=>f.index===i).map(field).join("")}</details>`).join("")}`;
      return folio(b)+`<p class="nv-lede">${esc(b.note)}</p>
        <p class="nv-note">人物與情節均屬虛構，主要角色限成年人${b.by?"　"+b.by:""}</p>
        ${b.id==="years"?'<p class="nv-tip">四組角色卡都可自行填寫。留白的項目會交給 DM 補齊，確認後才開始第一章</p>':""}
        ${b.groups.map(([group],i)=>`<details class="nv-form" ${i===0||b.id!=="years"?"open":""}><summary>${group}</summary>
          ${fields(b.id).filter(f=>f.index===i).map(field).join("")}
          ${b.id==="years"?button("delegate","這組空白交給 DM","nv-link",i):""}</details>`).join("")}
        ${b.id==="yellow"?rulesPanel():""}
        ${run.stats.length&&b.id!=="years"?meters(run.stats,[],true):statSettings()}`;
    }
    function statRows(){
      return run.stats.map((s,i)=>`<div class="nv-number">
        <input aria-label="指標名稱" maxlength="32" data-stat="name" value="${esc(s.name)}" placeholder="指標名稱">
        ${["value","min","max"].map((key,k)=>`<input type="number" step="any" aria-label="${["初始值","下限","上限"][k]}" data-stat="${key}" value="${esc(s[key])}">`).join("")}
        ${button("drop",glyph("close",16),"nv-round",i,"移除指標")}</div>`).join("");
    }
    function statSettings(){
      return `<details class="nv-form" open><summary>本局指標</summary>
        <select aria-label="指標模式" data-mode>${[["auto","依劇本自動設定"],["custom","自己設定"],["off","不顯示指標"]].map(([v,t])=>`<option value="${v}" ${v===run.mode?"selected":""}>${t}</option>`).join("")}</select>
        <div class="nv-custom" ${run.mode==="custom"?"":"hidden"}><div class="nv-number"><small>指標名稱</small><small>初始</small><small>下限</small><small>上限</small></div>
        <div class="nv-rows">${statRows()}</div>${button("add",glyph("plus",16)+"新增指標","nv-link")}</div>
        <p>可分開記錄不同角色的好感，也能設定信任、體力或其他數值</p></details>`;
    }
    function originalInfo(){
      return `<div class="nv-source-info">${glyph("check",15)}原稿已收錄在「我的劇本」，這裡的修改只套用到本局</div>`;
    }
    async function keepOriginal(){
      const item=run;
      if(item.book||item.originalId||item.rev)return;
      if(!item.script)throw problem("請先匯入或貼上劇本");
      if(item.script.length>60000)throw problem("原稿超過 60,000 字，請分段或縮短內容");
      busy=true;
      try{
        const source=await db.collectOriginal(item);
        if(!visible()||run!==item)return;
        baseline=source;item.originalId=source.id;catalogTop=0;
        if(!activeBooks(item).length)item.roleSheet||=roles.sheet(source.roleSheet);
        find(".nv-collect")?.remove();
        find(".nv-manuscript")?.insertAdjacentHTML("beforebegin",originalInfo());
      }finally{busy=false}
    }
    function hasSetupChanges(){
      if(run.rev)return false;
      if(run.worldbooks?.length||run.storyControl)return true;
      if(roles.answers(run.roleSheet,run.roleValues).length)return true;
      if((run.pace&&run.pace!=="normal")||run.writing||run.player||Object.values(run.cards).some(Boolean))return true;
      if(run.book)return false;
      if(run.originalId&&run.originalId===baseline?.id){
        return run.title!==baseline.title||run.script!==baseline.script||run.mode!=="auto";
      }
      return Boolean(run.script);
    }
    function analysisNotice(cached){
      if(cached)return "已整理好角色欄位，下一步可以直接填寫，不會再次分析";
      return env.configured()?"按「下一步」會把本局劇本和名稱交給妳設定的 AI，分析一次簡介與角色欄位，可能計費。填好後再決定是否開局":
        "下一步會先在本機整理劇本標出的角色欄位。連接模型後可再分析完整劇本";
    }
    function customFields(){
      const summary=run.roleSheet?.synopsis||roles.preface(run.script);
      const info=run.script?'<div class="nv-import-info"><h3>劇情簡介</h3><p>'+esc(summary||"原稿沒有標出簡介。下一步可以一起整理故事背景和角色設定")+'</p></div>':"";
      return info+(run.originalId&&!run.rev?originalInfo():"")+`
        <div class="nv-form nv-manuscript">
          <label class="nv-field">劇本名稱<input data-title maxlength="80" placeholder="替這個故事取個名字" value="${esc(run.title)}"></label>
          <details class="nv-raw" ${run.script&&run.script.length<=60000?"":"open"}><summary>查看或修改劇本原文</summary>
            <label class="nv-field">劇本內容<textarea data-script rows="7" placeholder="貼上世界觀、角色、開局情境或玩法規則"></textarea></label>
            <small data-count>${run.script.length.toLocaleString()} / 60,000 字</small>
          </details>
          ${!run.originalId&&!run.rev?button("collect-original","只收錄原稿，不開局","nv-link nv-collect"):""}
        </div>
        <p class="nv-analysis-note" data-analysis-note>${esc(analysisNotice(run.roleSheet&&!run.refreshRoles))}</p>
        ${env.configured()?button("local-roles","只在本機整理","nv-link"):""}${statSettings()}`;
    }
    function roleField(f){
      const value=run.roleValues?.[f.key]||"";
      const attrs=`data-role-field="${f.key}" ${f.required?"required":""}`;
      const control=f.options.length?
        `<select ${attrs}><option value="">請選擇</option>${f.options.map(option=>`<option value="${esc(option)}" ${value===option?"selected":""}>${esc(option)}</option>`).join("")}</select>`:
        `<textarea ${attrs} rows="${value.length>40?3:1}" maxlength="${roles.sizes.answer}" placeholder="${f.required?"請填寫":"選填，留白依劇本安排"}">${esc(value)}</textarea>`;
      return `<label class="nv-field">${esc(f.name)}${f.required?'<span class="nv-required">必填</span>':""}
        ${f.hint?'<small class="nv-role-hint">'+esc(f.hint)+'</small>':""}${control}</label>`;
    }
    function roleForm(message=""){
      view="roles";run.atRoles=true;
      const sheet=run.roleSheet;
      const groups=sheet.groups.map((g,i)=>`<details class="nv-form" open>
        <summary>${esc(g.role)}</summary>
        ${g.fields.map((field,j)=>roleField({...field,key:"r"+i+"f"+j})).join("")}</details>`).join("");
      const local=run.localSheet;
      const info=local?(message||"已在本機整理原稿標出的欄位。敘述裡的設定可能需要再補充"):"";
      page(nav("角色設定","manuscript",tempoButton()+writingButton()),
        `<section class="nv-import-info">
          <h2>${esc(run.title)}</h2>
          ${sheet.synopsis?'<h3>劇情簡介</h3><p>'+esc(sheet.synopsis)+'</p>':""}
          <p class="nv-note">${groups?"選填的部分可以留白，準備好再開始第一章":"沒有找到可自填的角色欄位。妳可以沿用原稿，也可以在下方補充設定"}</p>
          ${info?'<div class="nv-tip">'+esc(info)+'</div>':""}
          ${local&&env.configured()?button("analyze-again","用 AI 分析完整劇本（可能計費）","nv-link"):""}
        </section>`+groups+
        `<label class="nv-field">其他角色設定或想扮演的身分（選填）<textarea data-player rows="2" maxlength="800" placeholder="只用於這一局，不會改動原稿">${esc(run.player)}</textarea></label>`+
        '<p class="nv-role-footnote">開始後，本局劇本、妳填的設定與進度會送到妳選用的 AI 服務。篇幅明顯偏短時會嘗試補寫，章節不完整時會重試。正文最多請求兩次。每十章一起整理前文概要，若缺漏會另送這十章與上一份概要補一次。每次請求都可能計費</p>'+configure(),
        button("save","先儲存","nv-soft")+button("start-custom","開始第一章"+glyph("arrow",16),"nv-primary"));
    }
    function fillSheet(sheet,local,message=""){
      // On an explicit retry only keep matching answers in this same run.
      const prior=new Map(roles.answers(run.roleSheet,run.roleValues).map(f=>[f.role+"\n"+f.name,f.value]));
      const values={};
      for(const f of roles.entries(sheet)){
        const old=prior.get(f.role+"\n"+f.name);
        if(old&&(!f.options.length||f.options.includes(old)))values[f.key]=old;
      }
      const missing=prior.size-Object.keys(values).length;
      if(missing>0&&!confirm("新的角色卡有 "+missing+" 個答案無法沿用。要換成新卡嗎？取消會保留原來的填寫內容"))return false;
      run.roleValues=values;run.roleSheet=sheet;run.localSheet=local;
      run.refreshRoles=false;run.sheetWithBooks=!local&&activeBooks(run).length>0;
      roleForm(message);
      return true;
    }
    async function analyzeRoles(force=false,local=false){
      if(run.roleSheet&&!force&&!run.refreshRoles)return roleForm();
      if(local||!env.configured())return fillSheet(roles.local(run.script),true);
      const ticket=++serial,item=run;
      const valid=()=>visible()&&ticket===serial&&item===run;
      setWait("正在整理劇情簡介和角色欄位");
      const ctrl=controller=new AbortController();
      const timeout=setTimeout(()=>ctrl.abort(),140000);
      try{
        // Omit mode so older Workers cannot mistake analysis for chapter one.
        const input={task:"roles",turn:0,title:item.title,script:item.script,...worldInput(item,item.script.slice(0,240)+" "+item.title)};
        const res=await env.request(input,ctrl.signal);
        const body=await res.json().catch(()=>null);
        if(!valid())return;
        const sheet=res.ok&&roles.sheet(body?.roleSheet);
        if(!sheet?.synopsis)throw problem(body?.error||"AI 沒有回傳完整的角色設定");
        if(!fillSheet(sheet,false))return;
        if(item.originalId&&!input.worldbook){
          // This optional cache never includes a player's answers or progress.
          await db.rememberSheet(item,sheet).catch(()=>{});
          if(!valid())return;
        }
      }catch(e){
        if(!valid())return;
        const notice=e.explain?e.message:"AI 分析暫時沒有完成";
        if(force&&item.roleSheet)return roleForm(notice+"。已保留原本的角色設定，尚未開局");
        fillSheet(roles.local(item.script),true,notice+"。已改用本機整理，尚未開局");
      }finally{
        clearTimeout(timeout);
        if(valid())stop();
      }
    }
    function checkAnswers(){
      for(const f of roles.entries(run.roleSheet)){
        const value=run.roleValues[f.key];
        if((!f.required&&!value)||(value&&(!f.options.length||f.options.includes(value))))continue;
        const input=find('[data-role-field="'+f.key+'"]');
        input.closest("details").open=true;input.focus();
        throw problem("請填寫「"+f.role+"」的「"+f.name+"」");
      }
    }
    const privacy='<p class="nv-note">每回合讀一整章，章末由妳決定故事的走向。進度存在本機。背景寫作時請求加密暫存，開始寫作即清除，完稿後請在 24 小時內回來收取。整理角色卡或遊玩時，本局劇本、設定和進度會送到妳設定的 AI 服務。篇幅明顯偏短時會嘗試補寫，章節不完整時會重試。正文最多請求兩次。每十章一起整理前文概要，若缺漏會另送這十章與上一份概要補一次。每次請求都可能計費</p>';
    const configure=()=>env.configured()?"":`<div class="nv-tip">先存到書架，就能到設定連接模型再回來玩${button("settings","儲存並開啟模型設定","nv-link")}</div>`;
    function setup(){
      view="setup";picks=[];
      if(!run.book)run.atRoles=false;
      const label=!run.book?"下一步":run.book==="years"?"整理角色卡":run.book&&run.book!=="priest"?"確認設定":"開始第一章";
      page(nav(run.book?"建立角色":"我的劇本","library",tempoButton()+writingButton()),(run.book?roleCards()+privacy:customFields())+configure(),
        button("save","先儲存","nv-soft")+button("prepare",label+glyph("next",16),"nv-primary"));
      if(!run.book){
        find("[data-script]").value=run.script;
        const local=find('[data-nv="local-roles"]');
        if(local)local.hidden=!!run.roleSheet;
      }
    }
    function collect(){
      if(!run)return;
      if(view==="setup"){
        if(run.book){
          for(const f of fields(run.book)){
            const control=find(`[data-card="${f.key}"]`);
            const raw=control.getAttribute("inputmode")==="numeric"?control.value.normalize("NFKC").trim():control.value.trim();
            run.cards[f.key]=raw==="__other"?find(`[data-other="${f.key}"]`).value.trim():raw;
          }
          if(run.book==="yellow"){
            const a=run.cards.g1f0;
            run.stats=initial(run.book,a||undefined);
          }
        }else{
          const script=find("[data-script]").value.trim().replace(/\r\n?/g,"\n");
          if(script!==run.script){
            run.roleSheet=null;run.roleValues={};run.localSheet=false;
          }
          run.title=find("[data-title]").value.trim()||"未命名劇本";
          run.script=script;
        }
        if(find("[data-mode]")){
          run.mode=find("[data-mode]").value;
          run.stats=Array.from(root.querySelectorAll(".nv-rows .nv-number"),group=>Object.fromEntries(
            Array.from(group.querySelectorAll("input"),el=>[el.dataset.stat,el.value.trim()])));
        }
      }else if(view==="roles"){
        run.player=find("[data-player]").value.trim();
        run.roleValues=Object.fromEntries(roles.entries(run.roleSheet).map(f=>[
          f.key,find('[data-role-field="'+f.key+'"]').value.trim()
        ]));
      }else if(view==="reader"&&find("[data-input]")){
        run.draft=find("[data-input]").value;
        run.draftPicks=current()?.progress?.step==="free"?picks.slice(0,3):[];
      }
    }
    function validate(){
      if(!run.book&&!run.script)throw problem("請先匯入或貼上劇本");
      if(run.script.length>60000)throw problem("超過 60,000 字，請分段或縮短後再儲存。內容未被截斷");
      if(run.mode==="custom"){
        if(!run.stats.length)throw problem("請新增至少一項指標");
        const names=new Set();
        for(const s of run.stats){
          if(!s.name||names.has(s.name))throw problem("請填寫不同的指標名稱");
          names.add(s.name);
          for(const k of ["value","min","max"]){
            if(s[k]===""||!Number.isFinite(+s[k])||Math.abs(+s[k])>1e12)throw problem("請填好指標數字");
            s[k]=Number(s[k]);
          }
          if(s.min>=s.max||s.value<s.min||s.value>s.max)throw problem("初始值須在下限和上限之間");
        }
      }
      for(const f of fields(run.book)){
        const v=run.cards[f.key]||"";
        if(f.name.startsWith("年齡")&&/\d+/.test(v)&&Number(v.match(/\d+/)[0])<18)throw problem("主要角色須為成年人，請確認年齡");
      }
    }
    function summaryCards(){
      const b=bookOf(run.book);
      return (run.book==="yellow"?rulesPanel():"")+b.groups.map(([name],i)=>`<details class="nv-form" open><summary>${name}</summary>
        ${fields(b.id).filter(f=>f.index===i).map(f=>`<dl><dt>${esc(f.name)}</dt><dd>${esc(run.cards[f.key]||"依劇情安排")}</dd></dl>`).join("")}</details>`).join("")+
        (run.plan&&run.plan!=="已確認"?`<div class="nv-form"><h3>${run.book==="years"?"人物關係與時間線":"人物檔案"}</h3><div class="nv-prose">${esc(run.plan)}</div></div>`:"")+
        meters(run.stats,[],true);
    }
    function review(){
      view="review";
      page(nav("確認開局","edit",tempoButton()+writingButton()),folio(bookOf(run.book))+summaryCards()+privacy+configure()+
        (run.book==="yellow"?'<label class="nv-accept"><input type="checkbox">我已確認五位角色、初始好感與互動規則</label>':""),
        button("edit","修改","nv-soft")+button("begin","開始第一章"+glyph("next",16),"nv-primary"));
    }
    function details(t){
      const p=t.progress;
      if(!p)return "";
      if(run.book==="years")return `<small>${esc(p.stage)}</small><div class="nv-date">${dateLine(p)}</div>`;
      if(run.book==="stage")return `<small>第 ${p.week} 週　事件 ${p.event} / ${p.total}　${esc(p.place)}</small><div class="nv-date">${esc(run.cards.g1f0)} · ${esc(p.stage)}</div>`;
      if(run.book==="marriage")return `<small>${esc(p.when)}　${esc(p.place)}</small><div class="nv-date">${p.step==="free"?"自由行動":"隨機事件"}</div>`;
      if(run.book==="yellow")return `<small>${esc(p.when)}　${esc(p.place)}</small><div class="nv-date">${esc(p.mode==="dialog"?"近距離對話":p.mode==="farewell"?"對話結束":"日常快轉")}${p.finances?" · "+esc(p.finances):""}</div>`;
      return "";
    }
    function visibleAction(text){
      return lineAction(String(text)).replace(/(^|；)【劇中私訊｜第\d+章第\d+則｜(LINE|Instagram)｜([^｜】\r\n]{1,40})】回覆「[^」\r\n]+」：([^\r\n]+)/gmu,
        (_,prefix,app,sender,body)=>(prefix?"\n":"")+"在 "+app+" 回覆"+sender+"「"+body+"」");
    }
    function article(t,i,preview=false){
      const msg=window.NovelBooks.memory.visibleMail(t);
      const showOverview=(i+1)%10===0&&t.summary&&(t.summaryThrough===i+1||run.book==="years"&&t.summaryThrough==null);
      const prev=i?run.history[i-1].stats:run.stats;
      const parts=t.views?t.views.map(v=>`<h3>${esc(v.label)}</h3><small>${dateLine(v)}</small><div class="nv-prose">${prose(v.text)}</div>${messages(msg.filter(m=>m.view===v.key))}`).join("")+messages(msg.filter(m=>!t.views.some(v=>v.key===m.view))):
        `<div class="nv-prose">${prose(t.scene)}</div>${run.book!=="marriage"||preview?messages(msg):""}`;
      const header=`<div class="nv-meta">${chapterLabel(i+1)}<span>${chapterSize(t).total.toLocaleString("en-US")} 字</span></div>${details(t)}`;
      return `<article>
        <div class="nv-scene">${cover(run.book)}</div>
        <div class="nv-chapter">${header}${t.ending||t.heading?`<h2>${esc(t.ending||t.heading)}</h2>`:""}</div>
        ${meters(t.stats,prev,false)}
        ${t.ledByCast?'<div class="nv-lead-caption">這一次，由角色先行動</div>':t.action?`<div class="nv-action">${esc(visibleAction(t.action))}</div>`:""}
        ${parts}
        ${t.events?.map(e=>`<div class="nv-tip">${e.kind==="week"?"本週事件":"本月意外"} · ${esc(e.date)}<p>${esc(e.cause)}　${esc(e.result)}</p></div>`).join("")||""}
        ${showOverview?`<details class="nv-form" ${run.book==="years"?"open":""}><summary>前文概要 · 截至${chapterLabel(i+1)}</summary><div class="nv-prose">${prose(t.summary)}</div>${summaryUsage(t.summaryUsage)}</details>`:""}
        ${preview?"":phoneButton()}</article>`;
    }
    function reader(place){
      view="reader";editions=[];scrolls=[];
      jumpDraft=run.chapterAction?.retryTarget||"";
      const t=current();
      const actionsForTurn=choicesFor(t);
      if(place)run.draftChoice=place.draftChoice;
      if(place&&t.progress?.step==="free")picks=place.picks;
      picks=t.progress?.step==="free"?[...new Set(picks)].filter(c=>actionsForTurn.includes(c)).slice(0,3):[];
      const multi=t.progress?.step==="free";
      const talk=t.progress?.mode==="dialog";
      const openReply=!run.book&&!actionsForTurn.length;
      const label=multi?"下一章":"送出行動並開始下一章";
      const hint=openReply?"寫下行動，或輸入「繼續」":talk?"寫下妳的回覆":multi?"補充妳的行動":String.fromCharCode(65+actionsForTurn.length)+"　自由輸入";
      const controls=t.ending?button("restart","再玩一次","nv-primary")+button("shelf","回到書架","nv-soft"):
        `<div class="nv-compose">
        <textarea data-input maxlength="1200" rows="1" aria-label="自由回覆" placeholder="${hint}"></textarea>
        ${button("send",multi?label:glyph("send",21),"nv-send"+(multi?" is-multi":""),"",label)}</div>`;
      const options=openReply||t.ending?"":`<div class="nv-options">
        ${actionsForTurn.length?`<h3>${multi?"下一章 · 自由行動可選三項":"下一章，妳想怎麼做？"}</h3>`:""}
        ${actionsForTurn.map((c,i)=>button("choose",`<b>${String.fromCharCode(65+i)}</b><span>${esc(c)}</span>`,"nv-choice"+(picks.includes(c)?" nv-picked":""),i)).join("")}
        ${run.book==="yellow"?yellowControls(t):""}</div>`;
      const actions=button("open-phone",glyph("phone",21),"nv-round","","劇中手機，傳 LINE")+tempoButton()+writingButton()+button("font","Aa","nv-round nv-size","","切換文字大小")+button("journal",glyph("menu"),"nv-round","","章節目錄與設定");
      const controlsForTurn=`<div class="nv-turn-tools"><small>${glyph("check",14)}本章已存</small>
        ${t.ending?"":jumpButton()}${button("rewrite",glyph("rewrite",16)+"重寫本章","nv-link")}</div>`;
      page(nav(run.title,"library",actions),article(t,run.history.length-1)+(t.ending?"":storyButton())+worldButton()+controlsForTurn+
        (canLead(t)?button("lead",glyph("arrow",17)+"讓角色先行動","nv-let-lead","","讓角色先行動，開始下一章"):"")+options+
        (!env.configured()?configure():""),controls);
      const reply=find("[data-input]");
      if(reply){reply.value=lineAction(place?.draft??run.draft??"");grow(reply)}

    }
    function journalSettings(){
      const content=find("[data-required-content]").value.trim();
      const repeatContent=find("[data-repeat-content]").checked;
      const rewriteOnly=!repeatContent&&content===run.rewriteContent;
      return {notes:find("[data-notes]").value.trim(),requiredStyle:find("[data-required-style]").value.trim(),
        repeatContent,requiredContent:rewriteOnly?"":content,rewriteContent:rewriteOnly?content:""};
    }
    function journal(){
      view="journal";
      const h=run.history,p=current().progress;
      page(nav("章節目錄與設定","reader"),`<div class="nv-section"><h2>${esc(run.title)}</h2>${button("restart","另開一局","nv-link")}</div>
        ${h.length>1?button("reconsider",glyph("rewrite",16)+"回到上一章，換個選擇","nv-reconsider"):""}
        <details class="nv-form" data-memory><summary>本局記憶</summary>
          <p>每 10 章，AI 會把新進展與先前的故事整理成一份前文概要${current().ending?"":"。下一份會在"+chapterLabel((Math.floor(h.length/10)+1)*10)+"完成後出現"}</p>
          <div data-memory-missing></div>
          <label class="nv-field">搜尋本局<input type="search" maxlength="80" data-memory-query placeholder="搜尋前文概要、正文或妳的行動"></label>
          <div data-memory-items></div></details>
        ${run.book?`<details class="nv-form"><summary>查看角色與設定</summary>${summaryCards()}</details>`:`<details class="nv-form"><summary>原始劇本</summary><div class="nv-prose">${esc(run.script)}</div></details>`}
        <details class="nv-form"><summary>暫停與補充設定</summary>
          <label class="nv-field">本局設定<textarea maxlength="2000" rows="3" data-notes placeholder="補充背景、規則或想避開的內容">${esc(run.notes)}</textarea></label>
          <label class="nv-field">必須出現的內容<textarea maxlength="2000" rows="3" data-required-content placeholder="例如，信封裡有一張「單程車票」">${esc(run.requiredContent||run.rewriteContent)}</textarea></label>
          <p>每行一項。想要逐字出現的台詞或詞語用「」標出</p>
          <label class="nv-accept"><input type="checkbox" data-repeat-content${run.repeatContent?" checked":""}>每章都要出現</label>
          <p data-required-scope></p>
          <label class="nv-field">必須遵循的寫作手法<textarea maxlength="2000" rows="3" data-required-style placeholder="例如，用動作表現緊張，讓對話留白">${esc(run.requiredStyle)}</textarea></label>
          <p>每行一項。寫作手法會沿用到妳修改或清空，返回時一併儲存</p>
          ${button("notes","儲存全部設定","nv-link")}</details>
        ${run.book==="years"?`<details class="nv-form"><summary>時間線與事件</summary><p>本週自 ${p.week} 起 · ${p.weekDone?"已發生":"待發生"}<br>${p.month} 月度意外 · ${p.monthDone?"已發生":"待發生"}</p>${h.flatMap(t=>t.events).map(e=>`<p>${esc([e.date,e.place,e.people,e.cause,e.result].join(" · "))}</p>`).join("")}</details>
        `:""}
        ${chapterUsage(current().cacheUsage)}
        <h3>章節目錄</h3>${h.map((t,i)=>button("read",`<small>${chapterLabel(i+1)}</small><span>${esc(t.ending||t.heading||t.scene.slice(0,22))}</span>`+glyph("next",16),"nv-history",i)).join("")}`);
      const diary=find("[data-memory]"),query=find("[data-memory-query]"),items=find("[data-memory-items]");
      const showMemories=()=>{
        if(!diary.open||!diary.isConnected)return;
        const memory=window.NovelBooks.memory;
        const history=run.history,needle=query.value.trim();
        const rows=memory.searchOverviews(history,run.book,needle);
        const done=new Set(memory.overviews(history,run.book).map(r=>r.through));
        const missing=[];
        for(let n=10;n<=history.length;n+=10)if(!done.has(n))missing.push(n);
        find("[data-memory-missing]").innerHTML=missing.length?
          `<p>有 ${missing.length} 份概要待補。每份會將對應的十章正文與前一份概要送給 AI 一次，可能計費</p>`+
          button("summarize","補到"+chapterLabel(missing[0]),"nv-link",missing[0])+
          (missing.length>1?button("summarize","補齊全部 "+missing.length+" 份","nv-soft","all"):""):"";
        const matches=needle?memory.excerpts(history,needle):[];
        items.innerHTML=rows.map(row=>
          `<div class="nv-memory-entry"><h3>前文概要 · 截至${chapterLabel(row.through)}</h3><div class="nv-prose">${prose(row.text)}</div>`+
          button("read","回到"+chapterLabel(row.through)+glyph("next",15),"nv-link",row.through-1)+'</div>'
        ).join("")+(matches.length?'<h3>符合的正文與行動</h3>'+matches.map(row=>
          button("read",'<small>'+chapterLabel(row.n)+'</small><span>'+esc(row.text)+'</span>'+glyph("next",15),"nv-history",row.n-1)
        ).join(""):"")|| (needle?'<p>找不到符合的內容</p>':"");
      };
      let searchTimer;
      diary.addEventListener("toggle",showMemories);
      diary.addEventListener("memories-updated",showMemories);
      query.addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(showMemories,180)});
      const scope=()=>{
        const settings=journalSettings();
        find("[data-required-scope]").textContent=settings.repeatContent?"續寫和重寫都會套用，直到妳修改或清空":
          settings.rewriteContent?"已寫入本章，只在重寫本章時沿用。可直接修改或清空":"用於下一章或這次重寫。採用後只會在重寫同一章時沿用";
      };
      find("[data-required-content]").addEventListener("input",scope);
      find("[data-repeat-content]").addEventListener("change",scope);
      scope();
    }
    // Save an accepted chapter even if its ten-chapter overview is missing.
    // Each backfill commits separately so a
    // cancellation or network failure preserves all completed work.
    async function fillSummaries(which,automatic=false){
      const {overviews,overviewInput}=window.NovelBooks.memory;
      const done=new Set(overviews(run.history,run.book).map(r=>r.through));
      const pending=[];
      for(let n=10;n<=run.history.length;n+=10)
        if(!done.has(n)&&(which==="all"||n===Number(which)))pending.push(n);
      if(!pending.length)return;
      if(!env.configured())return report("請先在設定連接 AI 模型，再補上概要");
      if(which==="all"&&!confirm("要補齊 "+pending.length+" 份前文概要嗎？每份會送出該段十章正文與上一份概要，依模型計費。中途取消會保留已完成的概要"))return;
      const ticket=++serial,id=run.id;
      const valid=()=>visible()&&ticket===serial&&run?.id===id;
      setWait("正在整理前文概要");
      const status=find(".nv-wait strong");
      let error="";
      try{
        for(const [j,through] of pending.entries()){
          const i=through-1,item=run,chapter=item.history[i];
          const packet=overviewInput(item.history,item.book,through);
          if(!packet)throw problem("需要先補齊前一份概要，正文已保留");
          status.textContent=(automatic?"正文已存，":"")+"正在整理截至"+chapterLabel(through)+"的前文概要"+
            (pending.length>1?"（"+(j+1)+" / "+pending.length+"）":"");
          const ctrl=controller=new AbortController();
          const timeout=setTimeout(()=>ctrl.abort(),92000);
          let result;
          try{
            const response=await env.request(packet,ctrl.signal);
            const body=await response.json().catch(()=>null);
            if(!valid())return;
            if(response.ok)result=withOverview(chapter,through,body);
            if(!result)throw problem(body?.error||"AI 沒有提供可用的前文概要，正文已保留");
          }finally{clearTimeout(timeout)}
          if(!valid()||run!==item)return;
          const history=item.history.slice();
          history[i]=result;
          const cancel=find(".nv-wait button");
          if(cancel)cancel.disabled=true;
          try{await persist({...item,history})}finally{if(cancel)cancel.disabled=false}
          if(!valid())return;
        }
      }catch(e){
        error=e?.explain?e.message:"前文概要暫時無法完成，正文已保留";
      }finally{
        if(valid()){
          stop();
          if(automatic&&view==="reader"&&!error)reader();
          if(error)report(error+(automatic?"，可到「本局記憶」再補":""));
          else if(!automatic)env.toast?.("已補上前文概要");
        }
      }
    }
    function readChapter(i){
      if(!run.history[i])return;
      view="read";
      const earlier=i<run.history.length-1;
      const browse=`<nav class="nv-browse" aria-label="回看已讀章節">
        ${i?button("read",glyph("back",15)+"上一章","nv-link",i-1):""}
        ${earlier?button("read","下一章"+glyph("next",15),"nv-link nv-later",i+1):""}</nav>`;
      page(nav(run.title,"journal",button("font","Aa","nv-round nv-size","","切換文字大小")),
        article(run.history[i],i,true)+browse,
        button("reader","回到最新進度","nv-primary")+(earlier?button("fork","從這章另開一局","nv-soft",i):""));
    }
    function phoneButton(){
      const count=inboxMail(current()).length+(current().posts?.length||0)+directMail(current(),run.history.length).length;
      return button("phone",glyph("phone",18)+"劇中手機"+
        `<small>${count?"本章 "+count+" 則":"主動傳 LINE"}</small>`+glyph("next",14),"nv-phone");
    }
    const peerName=name=>window.NovelContacts?.canonical(name,run)||String(name||"").trim();
    const validPeer=name=>name&&name.length<=80&&!/[\u0000-\u001f]|^(?:我|自己|玩家|妳|你|me|you)$/iu.test(name);
    const peerOf=m=>peerName(m.self?m.to:m.sender);
    const mailChannel=app=>`<span class="nv-channel${app==="LINE"?" is-line":""}">${esc(app)}</span>`;
    function mailBubble(m){
      const name=m.self?(m.to?"我 → "+m.to:"我"):m.sender;
      const reply=!m.self&&validPeer(peerOf(m))?
        button("phone-reply","回覆","nv-link",m.n+"."+m.index,"回覆"+m.sender+"第"+m.n+"章第"+m.index+"則私訊"):"";
      return `<div class="nv-letter${m.app==="LINE"?" is-line":""}${m.self?" is-self":""}">
        <div class="nv-letter-by"><strong>${esc(name)}</strong>${mailChannel(m.app)}</div>
        <div class="nv-letter-text">${esc(m.original)}${translation(m)}</div>
        <div class="nv-letter-foot"><small>${esc([m.time,m.status].filter(Boolean).join(" · "))}</small>${reply}</div>
      </div>`;
    }
    const translation=m=>m.translation&&m.original!==m.translation?`<p>${esc(m.translation)}</p>`:"";
    let phoneTab="",phoneTop=0,room,linePending;
    const lineDrafts=new Map();
    const avatar=name=>`<span aria-hidden="true" class="nv-line-avatar" style="--tone:${name.codePointAt(0)%6*58+15}">${esc([...name][0])}</span>`;
    function chatRows(chapters,app,peer){
      return chapters.flatMap(c=>[...c.sent,...c.rows,...c.direct]).filter(m=>m.app===app&&peerOf(m)===peer);
    }
    function mailChapters(){
      return inboxChapters(run.history).map((c,i)=>({...c,direct:directMail(run.history[i],c.n)}));
    }
    function contacts(chapters,app){
      const latest=new Map();
      for(const c of chapters){
        for(const m of [...c.sent,...c.rows,...c.direct]){
          const name=peerOf(m);
          if(m.app!==app||!validPeer(name))continue;
          latest.delete(name);latest.set(name,m);
        }
      }
      const people=app==="LINE"?(window.NovelContacts?.suggest(run)||[]).filter(name=>!latest.has(name)&&validPeer(name)):[];
      function contact(name,m){
        const preview=m?(m.self?"我　":"")+m.original:"";
        return button("line-open",avatar(name)+`<span><strong>${esc(name)}</strong>${m?`<small>${esc(preview.slice(0,120))}</small>`:""}</span>`+
          (m?`<small>${chapterLabel(m.n)}</small>`:"")+glyph("next",15),"nv-contact",name,"傳訊息給"+name);
      }
      return (app==="LINE"?`<div class="nv-new-line"><input data-line-peer aria-label="劇中角色姓名" maxlength="80" placeholder="輸入劇中角色的名字" autocomplete="off" enterkeyhint="go">
        ${button("line-new",glyph("edit",20)+"聊天","","","開啟 LINE 對話")}</div>`:"")+
        (latest.size?`<div class="nv-people"><h2>最近聊天</h2>${[...latest].reverse().map(([name,m])=>contact(name,m)).join("")}</div>`:"")+
        (people.length?`<div class="nv-people"><h2>劇中聯絡人</h2>${people.map(name=>contact(name)).join("")}</div>`:"")+
        (app==="LINE"?'<p class="nv-line-note">可以先傳訊息，聊天不會推進章節。</p>':"");
    }
    function phone(app="",position=0){
      const opening=view==="reader";
      view="phone";room=null;
      const chapters=mailChapters();
      const tabs=["","LINE","Instagram"];
      if(run.book==="marriage"||chapters.some(t=>t.posts.length))tabs.push("動態");
      const recent=chapters.some(t=>t.rows.length||t.sent.length||t.direct.length);
      if(opening&&!app&&!recent)app="LINE";
      phoneTab=app;
      const body=app==="LINE"?contacts(chapters,app):
        (app==="Instagram"?contacts(chapters,app):"")+
        chapters.slice().reverse().map(t=>{
          const entries=app==="動態"?t.posts.map(p=>`<div class="nv-post">${esc(p)}</div>`):
            t.sent.concat(t.rows,t.direct.map((m,i)=>({...m,index:"d"+i}))).filter(m=>!app||m.app===app).map(mailBubble);
          return entries.length?`<section class="nv-mail"><h2>${chapterLabel(t.n)}</h2>${entries.join("")}</section>`:"";
        }).join("");
      const start=!app?button("phone",glyph("edit",18)+"傳 LINE 給劇中角色"+glyph("next",14),"nv-line-start","LINE"):"";
      page(nav("劇中手機","reader"),`<div class="nv-styles nv-inbox-tabs" role="group" aria-label="頻道">${tabs.map(a=>
        `<button type="button" data-nv="phone" data-value="${a}" aria-pressed="${app===a}">${a||"私訊"}</button>`).join("")}</div>
        ${start}${body||(!app?"":`<p class="nv-note">${app==="動態"?"還沒有動態":"還沒有收到私訊"}</p>`)}`,
        button("reader","回到故事","nv-primary"));
      find(".nv-scroll").scrollTop=position;
      find("[data-line-peer]")?.addEventListener("keydown",e=>{
        if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();find("[data-nv=line-new]").click()}
      });
    }
    function replyTo(key){
      const [chapter,index]=key.split(".");
      const c=mailChapters()[Number(chapter)-1];
      const m=index.startsWith("d")?c?.direct[Number(index.slice(1))]:c?.rows[Number(index)-1];
      if(m&&!m.self)openRoom(m.app,peerOf(m),m.original);
    }
    function openRoom(app,name,quote=""){
      const peer=peerName(name);
      if(!validPeer(peer)||peer===window.NovelContacts?.context(run,peer).player)throw problem("請輸入對方的角色名字");
      phoneTop=find(".nv-scroll").scrollTop;
      view="phone-reply";
      const key=JSON.stringify([run.id,app,peer]);
      room={key,app,peer,quote};
      page(nav(peer,"phone-cancel",button("reader","回到故事","nv-link")),
        `<div class="nv-line-room">${mailChannel(app)}</div><div data-line-feed role="log" aria-live="polite"></div>`,
        `<div class="nv-line-compose"><div data-line-quote hidden></div>
          <div><textarea data-phone-draft rows="1" maxlength="1200" aria-label="傳訊息給${esc(peer)}" placeholder="輸入訊息"></textarea>
          ${button("phone-send",glyph("send",21),"nv-line-send","","傳送")}</div></div>`);
      const input=find("[data-phone-draft]"),activeRoom=room;
      input.value=lineDrafts.get(key)||"";
      input.addEventListener("input",()=>{
        if(input.value)lineDrafts.set(key,input.value);else lineDrafts.delete(key);
        grow(input);find(".nv-alert").hidden=true;
      });
      input.addEventListener("compositionstart",()=>{activeRoom.composing=true});
      input.addEventListener("compositionend",()=>{activeRoom.composing=false});
      grow(input);paintRoom();
    }
    function paintRoom(error=""){
      const {peer,app,quote,key}=room;
      const rows=chatRows(mailChapters(),app,peer);
      const last=rows.at(-1);
      const waiting=linePending?.key===key;
      const retry=!linePending&&last?.self&&last.id&&last.n===run.history.length;
      const feed=find("[data-line-feed]");
      feed.innerHTML=rows.map((m,i)=>{
        const divider=(!i||m.n!==rows[i-1].n)?`<div class="nv-line-divider">${chapterLabel(m.n)}</div>`:"";
        return divider+`<div class="nv-line-row${m.self?" mine":""}">${m.self?"":avatar(peer)}
          <div class="nv-line-bubble${m.self?" is-self":""}">${m.quote?`<blockquote>${esc(m.quote)}</blockquote>`:""}${esc(m.original)}${translation(m)}</div>
          ${m.time?`<small>${esc(m.time)}</small>`:""}</div>`;
      }).join("")+(!rows.length?`<div class="nv-line-intro">${avatar(peer)}<strong>${esc(peer)}</strong><span>傳一句話，開始你們的對話</span></div>`:"")+
        (waiting?`<div class="nv-line-row">${avatar(peer)}<span class="nv-line-dots" role="status" aria-label="正在輸入"><i></i><i></i><i></i></span>
          ${button("line-cancel","停止等待","nv-line-retry")}</div>`:
        retry?`<div class="nv-line-issue">${esc(error||"訊息已送出，還沒收到回覆。")}${button("line-retry","重新取得回覆","nv-line-retry")}</div>`:"");
      const tag=find("[data-line-quote]");
      tag.hidden=!quote;
      tag.innerHTML=quote?`<span><strong>${esc(peer)}</strong>${esc(quote)}</span>${button("line-unquote",glyph("close",18),"nv-round","","取消引用")}`:"";
      find("[data-nv=phone-send]").disabled=!!linePending;
      const scroll=find(".nv-scroll");
      scroll.scrollTop=scroll.scrollHeight;
    }
    function waitingNotice(){
      const spot=find("[data-line-wait]");
      if(!spot)return;
      spot.hidden=!linePending||room?.key===linePending.key;
      if(!spot.hidden)spot.innerHTML=`<span>正在等${esc(linePending.peer)}回覆</span>${button("line-cancel","停止等待","nv-link")}`;
    }
    function showPhoneUpdate(pending,error){
      if(!visible()||pending.runId!==run?.id)return;
      waitingNotice();
      if(view==="phone-reply"){
        if(room.key===pending.key)paintRoom(error);
        else find("[data-nv=phone-send]").disabled=false;
      }else if(view==="phone"){
        const field=find("[data-line-peer]"),focused=field&&field===document.activeElement;
        const name=field?.value;
        phone(phoneTab,find(".nv-scroll").scrollTop);
        const next=find("[data-line-peer]");
        if(next&&name)next.value=name;
        if(next&&focused)next.focus({preventScroll:true});
      }
      if(room?.key!==pending.key)env.toast?.(error||pending.peer+"傳來了訊息");
    }
    async function saveBubble(message){
      const t=current();
      const chapter={...t,phoneLog:[...(t.phoneLog||[]),message]};
      // Short lock around IndexedDB only. The reader remains accessible while
      // waiting for the model. Pessimistic UI on failure keeps the draft.
      busy=true;
      try{
        await persist({...run,history:[...run.history.slice(0,-1),chapter]});
      }finally{busy=false}
    }
    async function sendChat(retry){
      if(linePending||room.composing)return;
      if(!env.configured())throw problem("請先在設定中連接 AI 模型，再傳送訊息。");
      const {app,peer,key,quote}=room;
      const field=find("[data-phone-draft]");
      const n=run.history.length;
      let sent;
      if(retry){
        sent=chatRows(mailChapters(),app,peer).at(-1);
        if(!sent?.self||!sent.id||sent.n!==n)return;
      }else{
        const text=field.value.trim();
        if(!text)throw problem("請先輸入訊息");
        if(text.length>1200)throw problem("每則訊息最多 1,200 字");
        sent={id:crypto.randomUUID(),n,app,peer,self:true,text,...(quote?{quote:quote.slice(0,800)}:{})};
        field.readOnly=true;
        try{await saveBubble(sent)}finally{field.readOnly=false}
        if(!visible())return;
        field.value="";grow(field);lineDrafts.delete(key);room.quote="";
      }
      const ctrl=new AbortController();
      const pending=linePending={ctrl,key,peer,runId:run.id,rev:run.rev};
      const timer=setTimeout(()=>ctrl.abort(),60000);
      const stale=()=>!visible()||linePending!==pending||run?.id!==pending.runId||run.rev!==pending.rev;
      let issue="";
      try{
        find(".nv-alert").hidden=true;
        paintRoom();
        const packet=chatInput(run,app,peer,chatRows(mailChapters(),app,peer));
        const response=await env.request(packet,ctrl.signal);
        const data=await response.json();
        if(stale())return;
        if(!response.ok&&typeof data?.error==="string"&&data.error.length<=120)throw problem("訊息已送出。"+data.error);
        if(ctrl.signal.aborted||!response.ok||typeof data?.reply!=="string"||!data.reply.trim()){
          throw problem("訊息已送出，暫時無法取得回覆。");
        }
        if(view==="reader")collect();
        await saveBubble({id:crypto.randomUUID(),replyTo:sent.id,n,app,peer,self:false,text:data.reply.trim()});
      }catch(e){
        issue=ctrl.signal.aborted?"訊息已保留，尚未取得回覆。":
          e?.explain?e.message:"訊息已送出，連線暫時中斷。";
      }finally{
        clearTimeout(timer);
        if(linePending===pending){
          linePending=null;
          showPhoneUpdate(pending,issue);
        }
      }
    }
    function rulesPanel(){
      return '<div class="nv-form"><h3>開局規則</h3><p>A 很反感妳曾越過他的生活界線，他並不知道自己匿名關注的成人創作者就是妳。線上與現實的認知分開記錄</p><p>五人各自累積好感，關係進展緩慢。近距離對話時，章末留給妳回覆。獨處時可快轉。妳的課業、工作、收支和約定會跟著時間推進</p><p>人物皆為成年虛構角色，親密情節淡出</p></div>';
    }
    function yellowControls(t){
      if(t.progress.mode==="dialog")return button("finishTalk","結束對話","nv-soft");
      if(t.progress.mode==="farewell")return "";
      return `<div class="nv-tabs">${["半天","一天","三天"].map(n=>button("jump","快轉"+n,"nv-soft",n)).join("")}</div>`;
    }
    // Candidates stay in memory until the player picks one. Index 0 is always the saved turn.
    let editions=[],edition=0,scrolls=[],readerTop=0,attempt=0;
    function compare(index){
      view="versions";
      edition=index;
      const t=editions[index];
      const actionsForTurn=choicesFor(t);
      const choices=actionsForTurn.length?`<div class="nv-preview-choices"><h3>這一版的選項</h3>
        ${actionsForTurn.map((s,i)=>`<p>${String.fromCharCode(65+i)}　${esc(s)}</p>`).join("")}</div>`:"";
      const posts=(t.posts||[]).map(p=>`<div class="nv-form">${esc(p)}</div>`).join("");
      const tabs=editions.map((_,i)=>button("edition",i?"版本 "+(i+1):"原版",i===index?"nv-selected":"",i)).join("");
      page(nav("挑選版本","keep",button("font","Aa","nv-round nv-size","","切換文字大小")),
        `<p class="nv-version-note">重寫${chapterLabel(run.history.length)}，採用後才會更新存檔</p>`+
          article(t,run.history.length-1,true)+posts+choices,
        button("rewrite",glyph("rewrite",16)+"再寫一版","nv-soft")+
        (index?button("keep","保留原版","nv-soft")+button("adopt","採用這版","nv-primary"):button("keep","保留原版","nv-primary")));
      const bar=document.createElement("div");
      bar.className="nv-editions";
      bar.innerHTML=tabs;
      const area=find(".nv-scroll");
      root.insertBefore(bar,area);
      const selected=bar.querySelector(".nv-selected");
      selected.setAttribute("aria-pressed","true");
      bar.scrollLeft=Math.max(0,selected.offsetLeft-bar.clientWidth/2+selected.offsetWidth/2);
      area.scrollTop=scrolls[index]||0;
    }
    function rewrite(){
      if(view==="reader"){
        collect();
        readerTop=find(".nv-scroll").scrollTop;
        editions=[current()];edition=0;scrolls=[];
      }else scrolls[edition]=find(".nv-scroll").scrollTop;
      return generate("rewrite",current().action||"",current().jumpTo||"");
    }
    function dismissPreview(){
      // A result delivered in a hidden tab is kept for notifications.
      // Picking a version acknowledges that exact result, not a later job.
      const done=jobs?.byRun(run.id);
      if(done?.done&&done.redraft&&done.id===run.receivedChapter)jobs.consume(done);
    }
    async function adoptEdition(){
      const choice=editions[edition];
      if(!choice||!edition)return;
      busy=true;
      try{
        const storyControl=controlAfterRewrite(run,choice);
        // Rewriting prose does not unsend a conversation on the independent phone.
        const accepted=current().phoneLog?.length?{...choice,phoneLog:current().phoneLog}:choice;
        await persist({...run,storyControl,chapterCandidate:undefined,chapterAction:undefined,draft:"",draftChoice:"",draftPicks:[],...afterChapter(choice),history:[...run.history.slice(0,-1),accepted]});
        if(!visible())return;
        dismissPreview();picks=[];reader();env.toast?.("已採用這一版");
        if(run.history.length%10===0&&!choice.summary)await fillSummaries(run.history.length,true);
      }finally{if(!controller)busy=false}
    }
    async function persist(item){
      const next=await db.save(item);
      if(visible()&&run?.id===item.id)run=next;
    }
    let receipt=null,detach;
    function unfollow(){
      detach?.();detach=null;receipt=null;
    }
    function follow(r){
      const ticket=++serial;
      unfollow();receipt=r;
      setWait((r.redraft?"正在重寫":"正在寫")+chapterLabel(run.history.length+(r.redraft?0:1)));
      const info=find(".nv-wait strong");
      info.insertAdjacentHTML("afterend",'<span class="nv-job-status" aria-live="polite">正在送出，請稍候…</span>'+
        button("background","先回桌面","nv-primary"));
      const status=find(".nv-job-status");
      const complete=async event=>{
        if(!visible()||serial!==ticket)return;
        if(event.text){
          status.textContent=event.text;
          if(event.text.startsWith("正在儲存"))find('[data-nv="stop"]').disabled=true;
          if(event.text.includes("保持頁面"))find('[data-nv="background"]')?.remove();
          return;
        }
        const next=event.item||await db.get(r.run);
        if(!visible()||serial!==ticket)return;
        unfollow();
        stop();
        if(!next)return refresh();
        if(!event.hidden)jobs.consume(r);
        // Another tab may have advanced this story or adopted a different
        // edition at the same chapter number. Never leave the old buttons
        // bound to the newer save, including after a failed request.
        if(event.error&&next.rev!==run.rev||!event.error&&next.receivedChapter!==r.id){
          showSaved(next);
          report(event.error||"這一局已有新進度，已開啟最新存檔");
          return;
        }
        run=next;
        if(event.error){
          if(view==="reader"&&find("[data-input]")){
            // The same chapter is still open. Its selections are separate
            // from the free text, so retrying combines each action only once.
            const reply=find("[data-input]");
            reply.value=lineAction(run.draft||"");
            grow(reply);
          }
          report(event.error);
          return;
        }
        if(r.redraft&&run.chapterCandidate){
          if(!editions.length)editions=[current()];
          if(editions.some(t=>t.scene.trim()===run.chapterCandidate.scene.trim()))
            return report("這次的正文和已有版本相同，原文已保留，可以再試一次");
          editions.push(run.chapterCandidate);
          compare(editions.length-1);
        }else{picks=[];reader()}
        if(!event.hidden)env.toast?.(r.redraft?"新版本已寫好":"新章已寫好");
        if(!r.redraft&&run.history.length%10===0&&!current().summary&&!event.hidden)
          await fillSummaries(run.history.length,true);
      };
      detach=jobs.watch(r,event=>complete(event).catch(()=>{
        unfollow();stop();report("請從書架重新開啟這一局，確認最新進度");
      }));
    }
    async function resumeRun(id){
      const ticket=++serial;
      const item=await db.get(id);
      if(!visible()||serial!==ticket)return;
      if(!item)return refresh("shelf");
      const r=jobs?.byRun(id);
      showSaved(item,r);
      if(r)follow(r);
    }
    function showSaved(item,r){
      run=item;
      if(run.draft)run.draft=lineAction(run.draft);
      picks=current()?.progress?.step==="free"&&Array.isArray(item.draftPicks)?item.draftPicks.slice(0,3):[];
      readerTop=0;
      const place=takePlace(item);
      if(run.history.length){
        // A successful background job owns the new chapter. Only an
        // unfinished or failed action can still match this reading place.
        const restore=place&&(!r||!r.done||r.error);
        if(restore&&place.size){
          root.dataset.size=place.size;root.style.setProperty("--reading",place.size+"px");
        }
        reader(restore?place:undefined);
        if(restore){
          const scroll=find(".nv-scroll");
          scroll.scrollTop=place.position*Math.max(0,scroll.scrollHeight-scroll.clientHeight);
        }
      }
      else if(!run.book)run.atRoles&&run.roleSheet?roleForm():setup();
      else run.plan?review():setup();
    }
    async function generate(task,action="",jumpTo="",lead=false){
      if(!env.configured())throw problem("請先在設定連接 AI 模型，妳的劇本可以先儲存");
      if(action.length>1200)throw problem("請把這次的行動縮短至 1,200 字內");
      const pending=jobs?.byRun(run.id);
      if(pending&&!pending.done)return follow(pending);
      if(pending)jobs.consume(pending);
      readingPlaces.delete(placeKey(run.id));
      const ticket=++serial;
      const valid=()=>visible()&&ticket===serial;
      const plan=task==="plan",redraft=task==="rewrite";
      const label=chapterLabel(run.history.length+(redraft?0:1));
      setWait(plan?"正在整理角色卡":"正在儲存行動");
      controller=new AbortController();
      const ctrl=controller;
      const timeout=setTimeout(()=>ctrl.abort(),335000);
      let phase="prepare";
      try{
        if(!plan&&(!window.NovelBooks.memory?.repeated||!completeChapter||!jobs))
          throw problem("劇本殺元件尚未載入，請重新整理後再試");
        const source={...run,history:redraft?run.history.slice(0,-1):run.history,draft:action};
        // A rewrite uses the old turn's controls, not a direction awaiting
        // the next chapter. The current setup survives keeping or adopting it.
        const storyAtTurn=controlOf(redraft?current().storyAtTurn:run.storyControl);
        source.storyControl=storyAtTurn;
        const input=submission(source,redraft?"turn":task,shelfWriting,jumpTo,redraft?current().ledByCast:lead);
        if(redraft){
          input.rewrite=++attempt;
          input.requiredContent||=run.rewriteContent||"";
          if(run.book==="marriage"&&!source.history.length)input.secret=current().secret;
        }
        phase="save";
        if(!plan){
          // The current save revision and player action must be durable before
          // sending this turn. Rewrites are candidates, never automatic adoptions.
          // A foreground or background error must restore the reader's
          // own input, not turn selected actions into extra typed text.
          const draftPicks=current()?.progress?.step==="free"?picks.slice(0,3):[];
          const draft=redraft||jumpTo||lead||draftPicks.length?run.draft:find("[data-input]")?.value||action;
          await persist({...run,draft,draftPicks,
            chapterAction:{requestId:crypto.randomUUID(),action,jumpTo,requiredContent:input.requiredContent,storyAtTurn,ledByCast:input.storyControl.lead,
              ...(!redraft&&jumpTo?{retryTarget:jumpTo}:{})}});
          if(!valid())return;
          const job=jobs.start(run,input,redraft);
          stop();
          return follow(job);
        }
        await persist({...run,draft:action});
        if(!valid())return;
        phase="plan";
        const response=await env.request(input,ctrl.signal);
        const body=await response.json().catch(()=>null);
        if(!valid())return;
        if(!response.ok||!body?.setup?.plan)
          throw problem(body?.error||"暫時讀不到角色卡，進度已保留，請重試");
        phase="save";
        find(".nv-wait button")?.remove();
        await persist({...run,cards:body.setup.cards,plan:body.setup.plan});
        if(valid()){picks=[];review()}
      }catch(error){
        if(valid())report(error.explain?error.message:phase==="save"?"無法儲存本局，請確認裝置可用空間":
          phase==="plan"?"角色卡尚未整理完成，輸入已保留":"無法整理這一章，請從書架重新開啟");
      }finally{
        clearTimeout(timeout);
        if(valid())stop();
      }
    }

    function replay(item){
      run={...fresh(item.book,item.script,item.title),cards:{...item.cards},player:item.player,writing:item.writing||null,
        ...(["","years"].includes(item.book)?{stats:structuredClone(item.stats),mode:item.mode}:{})};
      if(run.book==="yellow")run.stats=initial("yellow",run.cards.g1f0);
      if(!run.book&&item.roleSheet&&!item.sheetWithBooks){
        run.roleSheet=item.roleSheet;run.roleValues={...item.roleValues};run.localSheet=item.localSheet;
        return roleForm();
      }
      setup();
    }
    function beginBook(id){
      const book=bookOf(id);
      if(!book)return;
      if(view==="library")catalogTop=find(".nv-scroll").scrollTop;
      const index=books.indexOf(book),next=books[(index+1)%books.length];
      run=fresh(id);view="intro";
      const credit=[book.by,["stage","yellow"].includes(id)?"五月天平行世界 · 純屬虛構":""].filter(Boolean).join("　");
      page(nav("劇情簡介","library"),
        `<section class="nv-preview" aria-labelledby="nv-book-title">
          ${cover(id,"nv-jacket")}
          <div class="nv-edition">${String(index+1).padStart(2,"0")}　${esc(book.genre)}</div>
          <h2 id="nv-book-title">${esc(book.title)}</h2>
          <div class="nv-plot">${prose((book.synopsis||[book.intro]).join("\n"))}</div>
          ${book.play?'<div class="nv-play"><h3>怎麼玩</h3><p>'+esc(book.play)+'</p></div>':""}
          ${credit?'<p class="nv-credit">'+esc(credit)+'</p>':""}
        </section>`,
        button("book","看下一本","nv-soft",next.id,"看下一本《"+next.title+"》")+button("edit","建立角色"+glyph("arrow",16),"nv-primary"));
    }
    async function act(a,v,el){
      if(a==="background"&&receipt){rememberPlace(true);home();return}
      if(a==="stop"){
        if(receipt&&!jobs.cancel(receipt))return;
        unfollow();stop();return;
      }
      if(busy||!visible()||find(".nv-writing"))return;
      if(a==="line-cancel"&&linePending){
        const pending=linePending;
        linePending=null;pending.ctrl.abort();
        showPhoneUpdate(pending,"訊息已保留，尚未取得回覆。");
        return;
      }
      if(linePending&&!["reader","phone","open-phone","phone-reply","phone-cancel","line-open","line-new","line-unquote","phone-send","font","choose"].includes(a))
        return env.toast?.("請等對方回覆，或點「停止等待」再繼續。");
      if(a==="story"&&run&&["reader","journal","setup","review","roles"].includes(view))return storyPanel(el);
      if(a==="lead"&&view==="reader"&&canLead(current())){
        collect();
        if(run.draft.trim()||picks.length)throw problem("還有沒送出的行動。送出或清空後，就能讓角色先行動");
        return generate("turn","繼續","",true);
      }
      if(a==="writing")return writingEditor(el);
      if(a==="worldbooks"&&run)return worldPanel(el);
      const alert=find(".nv-alert");if(alert)alert.hidden=true;
      if(a==="summarize"&&view==="journal")return fillSummaries(v);
      if(a==="pace"&&["setup","roles","review","reader"].includes(view))return pacePanel(el,false);
      if(a==="advance"&&view==="reader")return pacePanel(el,true);
      if(a==="rewrite"&&["reader","versions"].includes(view))return rewrite();
      if(view==="versions"){
        if(a==="keep"){
          dismissPreview();reader();find(".nv-scroll").scrollTop=readerTop;return;
        }
        if(a==="adopt")return adoptEdition();
        if(a==="edition"&&editions[Number(v)]){
          scrolls[edition]=find(".nv-scroll").scrollTop;
          return compare(Number(v));
        }
        if(a!=="font")return;
      }
      if(view==="journal"&&["reader","notes","read","restart","reconsider"].includes(a)){
        const settings=journalSettings();
        if(Object.entries(settings).some(([key,value])=>value!==(run[key]??(key==="repeatContent"?false:"")))){
          busy=true;
          try{await persist({...run,...settings})}finally{busy=false}
          if(!visible())return;
        }
        if(a==="notes")env.toast?.("本局設定已儲存");
      }
      if(a==="home")return home();
      if(a==="layout"){
        listView=!listView;
        const gallery=find(".nv-titles");
        gallery.classList.toggle("is-list",listView);
        el.innerHTML=glyph(listView?"grid":"list",17)+(listView?"格狀":"列表");
        el.setAttribute("aria-label",listView?"切換為格狀":"切換為列表");
        return;
      }
      if(a==="font"){
        const scroll=find(".nv-scroll");
        const ratio=scroll.scrollTop/Math.max(1,scroll.scrollHeight-scroll.clientHeight);
        const sizes=[17,19,21,15];
        const next=sizes[(sizes.indexOf(Number(root.dataset.size||17))+1)%sizes.length];
        root.dataset.size=String(next);root.style.setProperty("--reading",next+"px");
        scroll.scrollTop=ratio*Math.max(0,scroll.scrollHeight-scroll.clientHeight);
        return;
      }
      if(a==="library"||a==="shelf"){
        rememberPlace();
        if(view==="setup"){
          collect();
          if(hasSetupChanges()&&!confirm("要放棄這次還沒儲存的設定嗎？"))return;
        }
        return refresh(a);
      }
      if(a==="originals")return refresh("originals");
      if(a==="original"||a==="remove-original"){
        const item=originals.find(row=>row.id===v);
        if(!item)return refresh();
        const remove=a==="remove-original";
        if(remove&&!confirm("要從「我的劇本」移除《"+item.title+"》的原稿嗎？玩過的存檔都會保留"))return;
        const ticket=++serial, source=await db.original(v,remove);
        if(!visible()||ticket!==serial)return;
        if(remove||!source)return refresh("originals");
        return openOriginal(source);
      }
      if(a==="collect-original"){
        collect();
        await keepOriginal();
        if(visible())env.toast?.("已加入我的劇本");
        return;
      }
      if(a==="upload"){serial++;find("input[type=file]").click();return}
      if(a==="book"){serial++;return beginBook(v)}
      if(a==="paste"){serial++;run=fresh();return setup()}
      if(["resume","remove","replay"].includes(a)){
        const row=rows[Number(v)];
        if(a==="remove"){
          if(!confirm("要移除《"+row.title+"》的這一局嗎？其他局和遊戲存檔會保留"))return;
          const r=jobs?.byRun(row.id);
          if(r&&!jobs.cancel(r))return report("本章正在儲存，請稍後再試");
          await db.save(row,true);readingPlaces.delete(placeKey(row.id));return refresh("shelf");
        }
        if(a==="resume")return resumeRun(row.id);
        const ticket=++serial;
        const item=await db.get(row.id);
        if(!visible()||serial!==ticket)return;
        if(!item)return refresh("shelf");
        picks=[];return replay(item);
      }
      if(a==="manuscript"&&view==="roles"){collect();return setup()}
      if(a==="analyze-again"&&view==="roles"){
        collect();
        return analyzeRoles(true);
      }
      if(a==="start-custom"&&view==="roles"&&!run.book&&run.roleSheet&&!run.history.length){
        collect();validate();checkAnswers();
        return generate("turn");
      }
      if(a==="edit"){run.plan="";return setup()}
      if(a==="delegate"){
        for(const f of fields("years").filter(f=>f.index===Number(v))){
          const input=find(`[data-card="${f.key}"]`);
          if(!input.value.trim())input.value="交給 DM";
        }
        return;
      }
      if(a==="drop"||a==="add"){
        collect();
        if(a==="drop")run.stats.splice(Number(v),1);
        else if(run.stats.length<16)run.stats.push({name:"",value:0,min:0,max:100});
        else throw problem("這一局最多 16 項指標");
        find(".nv-rows").innerHTML=statRows();return;
      }
      if(["local-roles","prepare","settings","save"].includes(a)){
        collect();validate();
        if(!run.book&&!run.originalId&&!run.rev){
          await keepOriginal();
          if(!visible())return;
        }
        if(!run.book&&view==="setup"&&(a==="prepare"||a==="local-roles"))return analyzeRoles(false,a==="local-roles");
        if(a==="prepare"){
          if(["stage","yellow"].includes(run.book)&&!run.cards.g1f0)throw problem("請先選一位成員");
          if(run.book==="priest"){
            for(const key of ["g0f1","g1f1"]){
              if(/^(?:1[89]|[2-9]\d|1\d\d)(?:歲|岁)?$/.test(run.cards[key]))continue;
              const control=find(`[data-card="${key}"]`);
              control.closest("details").open=true;
              control.focus();
              throw problem(key==="g0f1"?"請填寫妳的年齡，須滿 18 歲":"請填寫神父的年齡，須滿 18 歲");
            }
            return generate("turn");
          }
          if(["years","stage"].includes(run.book))return generate("plan");
        }
        busy=true;
        try{
          await persist({...run,plan:a==="prepare"?"已確認":run.plan});
          if(!visible())return;
          if(a==="settings")return env.settings();
          if(a==="prepare")return review();
          return refresh("shelf");
        }finally{busy=false}
      }
      if(a==="begin"&&run.book&&view==="review"){
        if(run.book==="yellow"&&!find(".nv-accept input").checked)throw problem("請先確認角色和規則，再進入劇情");
        return generate("turn");
      }
      if(a==="phone-reply"&&view==="phone")return replyTo(v);
      if(a==="phone-cancel"&&view==="phone-reply")return phone(phoneTab,phoneTop);
      if(a==="line-new"&&view==="phone")return openRoom("LINE",find("[data-line-peer]").value);
      if(a==="line-open"&&view==="phone")return openRoom(phoneTab||"LINE",v);
      if(a==="line-unquote"&&view==="phone-reply"){room.quote="";paintRoom();return}
      if((a==="phone-send"||a==="line-retry")&&view==="phone-reply")return sendChat(a==="line-retry");
      if(a==="open-phone")a="phone";
      if(a==="phone"||a==="journal"){
        if(view==="reader"){rememberPlace();readerTop=find(".nv-scroll").scrollTop;collect()}
        return a==="phone"?phone(v):journal();
      }
      if(a==="reader"||a==="notes"){
        if(visible()){room=null;reader();find(".nv-scroll").scrollTop=readerTop}
        return;
      }
      if(a==="read")return readChapter(Number(v));
      if((a==="fork"&&view==="read")||(a==="reconsider"&&view==="journal")){
        const restore=a==="reconsider";
        if(restore&&!confirm("從上一章另開一局，讓妳改寫行動。原本的故事會留在書架，要繼續嗎？"))return;
        const n=restore?run.history.length-1:Number(v)+1;
        busy=true;
        try{
          const next=await db.save(branchAfter(run,n,restore));
          if(visible()){
            run=next;picks=[];reader();
            if(restore){
              const area=find(".nv-scroll");area.scrollTop=area.scrollHeight;
              env.toast?.("已另開一局，原本的進度仍在書架");
            }
          }
        }finally{busy=false}
        return;
      }
      if(a==="restart")return replay(run);
      // An instant choice would replace a queued private reply entirely.
      if(view==="reader"&&(a==="jump"||a==="choose"&&current().progress?.step!=="free")&&
         find("[data-input]")?.value.includes("【劇中私訊｜")){
        throw problem("行動欄還有私訊，請先送出或移除，再直接選擇其他行動");
      }
      if(a==="choose"){
        const choices=choicesFor(current()),option=choices[Number(v)];
        if(!option)return;
        if(current().progress?.step==="free"){
          if(picks.includes(option))picks=picks.filter(s=>s!==option);
          else if(picks.length>=3)throw problem("最多選三項，請先取消其中一項");
          else if(option)picks.push(option);
          el.classList.toggle("nv-picked",picks.includes(option));
          return;
        }
        const field=find("[data-input]"),draft=field?.value.trim();
        if(draft){
          const previous=choices.includes(run.draftChoice)?run.draftChoice:"";
          const merged=mergeChoice(draft,option,previous);
          field.value=merged.draft;run.draftChoice=merged.choice;
          grow(field);collect();field.focus();env.toast?.("已合併到行動欄，確認後再送出");
          return;
        }
        run.draftChoice=option;
        return generate("turn",option);
      }
      if(a==="jump")return generate("turn","獨處快轉"+v);
      if(a==="finishTalk")return generate("turn","【結束對話】");
      if(a==="send"){
        collect();
        const value=run.draft.trim();
        if(run.book==="marriage"&&/^[【\[]?手機[】\]]?$/.test(value)){readerTop=find(".nv-scroll").scrollTop;run.draft="";return phone()}
        const action=picks.concat(value).filter(Boolean).join("；");
        if(!action)throw problem("請先選擇行動或寫下妳的回覆");
        return generate("turn",action);
      }
    }
    const failed=e=>report(e?.explain?e.message:"暫時無法完成，請確認裝置空間後重試");
    root.addEventListener("click",e=>{
      const el=e.target.closest("[data-nv]");
      if(!el)return;
      e.stopPropagation();
      act(el.dataset.nv,el.dataset.value,el).catch(failed);
    });
    root.addEventListener("beforeinput",e=>{
      if(e.target.matches("[data-input]")&&e.target.selectionStart<run.draftChoice?.length)delete run.draftChoice;
    });
    root.addEventListener("input",e=>{
      if(e.target.matches("[data-input]")){
        if(!hasChoice(e.target.value,run.draftChoice))delete run.draftChoice;
        grow(e.target);
      }
      if(e.target.matches("[data-script]")){
        const changed=e.target.value.trim()!==run.script;
        find("[data-count]").textContent=e.target.value.length.toLocaleString()+" / 60,000 字";
        const summary=find(".nv-import-info");
        if(summary)summary.hidden=changed;
        const local=find('[data-nv="local-roles"]');
        if(local)local.hidden=!changed&&!!run.roleSheet;
        find("[data-analysis-note]").textContent=(changed&&run.roleSheet?"修改原稿後，下一步會重新整理空白角色卡。":"")+analysisNotice(!changed&&run.roleSheet&&!run.refreshRoles);
      }
    });
    root.addEventListener("change",async e=>{
      const input=e.target;
      if(input.type==="file"){
        const file=input.files[0];input.value="";
        if(!file||busy)return;
        setWait("正在讀取劇本");
        const token=++serial;
        try{
          const item=await extract(file,env);
          if(token!==serial||!visible())return;
          if(item.script.length>60000){
            run=item;setup();
            report("原稿超過 60,000 字，請分段或縮短後再收錄");
            return;
          }
          const source=await db.collectOriginal(item);
          if(token!==serial||!visible())return;
          openOriginal(source);
        }catch(error){if(token===serial)failed(error)}
        finally{if(token===serial)stop()}
      }else if(input.matches("[data-mode]")){
        find(".nv-custom").hidden=input.value!=="custom";
        if(input.value==="custom"&&!find(".nv-rows input")){
          run.stats=[{name:"好感度",value:0,min:0,max:100}];find(".nv-rows").innerHTML=statRows();
        }
      }else if(input.matches("select[data-card]")){
        const other=find(`[data-other="${input.dataset.card}"]`);
        if(other){other.hidden=input.value!=="__other";if(!other.hidden)other.focus()}
        if(run.book==="yellow"&&input.dataset.card==="g1f0"){
          run.stats=initial(run.book,input.value||undefined);
          find(".nv-meters").outerHTML=meters(run.stats,[],true);
        }
      }
    });
    const selected=jobs?.take();
    (selected?resumeRun(selected.run):refresh()).catch(failed);
  }
  window.NovelSimulator={open,close,icon};
  window.NovelSimulator.boot=boot;
})();
