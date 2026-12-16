/* Time Machine manages saves. LINE edits the active story on both phones. */
(() => {
  "use strict";
  const escape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const read=(obj,key)=>key.split(".").reduce((item,k)=>item?.[k],obj);
  function write(obj,key,value){
    const [k,part]=key.split(".");
    if(part) obj[k]={...obj[k],[part]:value}; else obj[k]=value;
  }
  const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#192e4b"/>
    <path fill="#ffdf96" d="M13.5 9q.5 4.2 4.8 4.8-4.3.6-4.8 4.8-.6-4.2-4.8-4.8Q13 13.2 13.5 9M49 45q.6 4 4.7 4.7-4.1.6-4.7 4.6-.6-4-4.7-4.6Q48.4 49 49 45"/>
    <circle cx="22" cy="8" r="1.25" fill="#fdf6dd"/>
    <circle cx="8.5" cy="26" r="1" fill="#fdf6dd"/>
    <circle cx="55" cy="39.5" r="1.35" fill="#fdf6dd"/>
    <ellipse cx="32" cy="34" rx="30.5" ry="8" transform="rotate(-30 32 34)" fill="none" stroke="#8fa9c5" stroke-width="1.55"/>
    <g transform="rotate(17 32 34)">
      <circle cx="32" cy="8" r="4.7" fill="none" stroke="#eec07f" stroke-width="2.2"/>
      <rect x="28.2" y="10" width="7.6" height="6" rx="1.2" fill="#c58d4e"/>
      <rect x="27.3" y="10" width="9.4" height="2.6" rx="1" fill="#ffe1a4"/>
    </g>
    <circle cx="32" cy="35.3" r="20" fill="#ac713e"/>
    <circle cx="32" cy="34" r="20" fill="#efbc75"/>
    <circle cx="32" cy="34" r="17.7" fill="#fff5d9" stroke="#f9d89e" stroke-width="1.2"/>
    <path d="M32 18.8v2M47.2 34h-2M32 49.2v-2M16.8 34h2" stroke="#263951" stroke-width="2" stroke-linecap="round"/>
    <path d="m24.4 20.8.8 1.4m-6.4 4.2 1.4.8m19.4-6.4-.8 1.4m6.4 4.2-1.4.8m-19.4 20 .8-1.4m-6.4-4.2 1.4-.8m19.4 6.4-.8-1.4m6.4-4.2-1.4-.8" stroke="#a37951" stroke-width="1.25" stroke-linecap="round"/>
    <path d="M25.7 28.8 32 34l8.8-7.6" fill="none" stroke="#223953" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"/>
    <path d="m32 34-3.2 9.8" fill="none" stroke="#c54834" stroke-width="1.25" stroke-linecap="round"/>
    <circle cx="32" cy="34" r="2.25" fill="#ca4b35"/>
    <path d="M58.4 18.75C64 28.25 10.7 59 5.6 49.25" stroke="#192e4b" fill="none" stroke-width="3.2"/>
    <path d="M58.4 18.75C64 28.25 10.7 59 5.6 49.25" stroke="#f9e5aa" fill="none" stroke-linecap="round" stroke-width="1.85"/>
    <circle cx="14.7" cy="49.3" r="2.8" fill="#f29a70"/>
  </svg>`;
  const glyphs={
    back:"m15 5-7 7 7 7", next:"m9 5 7 7-7 7", plus:"M12 4v16M4 12h16",
    close:"M5 5l14 14M19 5 5 19", down:"m6 9 6 6 6-6",
    book:"M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
    save:"M5 3h14v18l-7-5-7 5zM9 8h6", ok:"m4.5 12 5 5 10-11",
    person:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 0 1 16 0Z",
    world:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20",
    heart:"M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5Z",clock:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
    files:"M7 3h8l5 5v13H5V3zM14 3v6h5M9 13h7m-7 4h4",
    tune:"M2 7h5m4 0h11M2 17h11m4 0h5M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    magic:"M12 2Q11 11 3 12q8 1 9 10 1-9 9-10-8-1-9-10ZM20 2v5m-2.5-2.5h5",
    trash:"M3 6h18M9 3h6M5 6l1 15h12l1-15M10 10v7m4-7v7",restore:"M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2",
    home:"m3 11 9-8 9 8m-16-1v11h5v-7h4v7h5V10"
  };
  const svg=(key,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[key]}"/></svg>`;
  const button=(a,html,c="",id="",label="")=>`<button type="button" class="${c}" data-book="${a}" data-key="${escape(id)}" ${label?'aria-label="'+escape(label)+'"':''}>${html}</button>`;
  const date=stamp=>new Date(stamp||Date.now()).toLocaleString("zh-TW",{year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
  const yearLimit=()=>Math.max(2026,new Date(Date.now()+8*3600000).getUTCFullYear());
  const tones=[["natural","自然生活化"],["slow_burn","慢熱曖昧"],["sweet","甜蜜親近"],["dramatic","戲劇張力"],["comedy","輕鬆幽默"],["realistic","寫實克制"],["custom","自訂風格"]];
  const modes=[["line","LINE 日常聊天"],["story","沉浸式劇情"]];
  const options=list=>list.map(s=>typeof s==="string"?[s,s]:Array.isArray(s)?s:[s.id,s.label]);
  // Field keys are the existing saved property paths. Reuse the same mapping for the form and the request.
  function groups(api){
    const lastYear=yearLimit();
    const years=Array.from({length:lastYear-1991},(_,i)=>[String(1992+i),(1992+i)+" 年"]);
    const yearTip="選擇 1992 到 "+lastYear+" 年間的起點。聊天時輸入「隔年」或「故事推進到 2001 年」就能往後走";
    if(api.profiles)return [
      ["world","故事世界",[
        ["storyName","故事名稱",80,"替這條故事取名"],["storyPeriod","起始年份",years,"",yearTip],
        ["worldline","世界觀與時間背景",700,"例如 1997 年的台北"],["premise","故事開端",900,"妳們怎麼遇見彼此？",true],["timeline","重要時間線",900,"依序記下已經發生的事",true]
      ]],
      ["person","我的身份",[
        ["playerIdentity.name","姓名",700,"希望他怎麼叫妳？"],["playerIdentity.age","年齡",700],["playerIdentity.occupation","職業或身份",700,"例如大學生、攝影師"],
        ["playerIdentity.background","成長背景",500,"",true],["playerIdentity.personality","性格",350,"",true],["playerIdentity.interests","興趣與喜好",350,"",true],
        ["playerIdentity.speakingStyle","說話習慣",350,"",true],["playerIdentity.importantFacts","其他重要設定",500,"",true]
      ]],
      ["heart","我們的關係",[
        ["relationship.status","目前關係",[["","未指定"],...options(["初次認識","朋友","青梅竹馬","曖昧中","交往中","穩定交往","已分手","分手後重新聯絡","破鏡重圓／重新認識","已婚","其他"])]],
        ["relationship.duration","關係持續時間",700],["relationship.howMet","相識經過",350,"",true],["relationship.sharedPast","曾經一起經歷的事",600,"",true],
        ["relationship.breakupReason","分手原因",450,"如果適用再填",true],["relationship.whoInitiated","誰提出分手",700],["relationship.separationLength","分開多久",700],
        ["relationship.contactStatus","聯絡狀態",300,"",true],["relationship.currentFeelings","感情狀態",400,"",true],["relationship.unresolvedIssues","還沒解開的心結",450,"",true],["relationship.boundaries","雙方界線與禁忌",350,"",true]
      ]],
      ["magic","阿信的人設",[["characterVersionNotes","性格與近期狀態",700,"這條故事裡的他，最近有什麼不同？",true]]],
      ["book","目前劇情",[
        ["currentScene.chapter","目前章節",700],["currentScene.location","場景",700],["currentScene.event","正在發生的事",500,"下一幕想從哪裡接起？",true],
        ["currentScene.emotionalState","兩人的心情",350,"",true],["currentScene.conflict","當前衝突",400,"",true],["currentScene.recentEvents","最近發生的事",600,"",true]
      ]],
      ["tune","互動方式與偏好",[
        ["plotProgression","劇情推進",[["natural","自然接續"],["proactive","主動推進"],["slow_burn","慢熱鋪陳"],["player_led","由妳主導"],["custom","自訂"]]],
        ["plotProgressionCustom","推進方式補充",450,"",true],["storyTone","故事風格",tones],["storyToneCustom","自訂風格",700],
        ["interactionMode","互動方式",modes],["storyRules","劇情規則與界線",900,"留給妳決定的事、想避開的情節",true]
      ]]
    ];
    return [
      ["world","故事世界",[
        ["storyWorld","世界觀",options(api.worlds)],["storyWorldCustom","自訂世界名稱",160,"例如平行時空的台北"],
        ["storyPeriod","起始年份",years,"",yearTip],["storyBackground","共同背景",1600,"時間、地點和世界規則",true]
      ]],
      ["person","我的身份",[
        ["playerName","希望他怎麼叫妳？",40,"留空就讓他自然稱呼妳"],["playerPronoun","第二人稱",["妳","你",["TA","避免性別化稱呼"]]],
        ["playerIdentity","身份",100,"輸入或選擇身份"],["playerProfile","身份補充",1200,"年齡、職業、性格和背景",true]
      ]],
      ["heart","我們的關係",[
        ["relationship","目前關係",options(api.relations)],["relationshipCustom","自訂關係",240,"妳們現在是什麼關係？"],
        ["relationshipHistory","關係歷史",1200,"共同經歷、分手原因或還沒解開的心結",true]
      ]],
      ["magic","怪獸的人設",[["monsterPersona","性格與相處習慣",1600,"這條故事裡，妳希望他有哪些不同？",true]]],
      ["book","目前劇情",[["currentPlot","目前進度與接下來的發展",1600,"故事走到哪裡了？下一幕想怎麼開始？",true]]],
      ["tune","互動方式與偏好",[
        ["tone","故事風格",options(api.tones)],["toneCustom","自訂風格",240],["outputMode","互動方式",modes],["boundaries","其他界線與偏好",1000,"希望他留意哪些事？",true]
      ]]
    ];
  }
  function labelFor(field,value){
    const choices=field[2];
    return Array.isArray(choices)?options(choices).find(([k])=>k===value)?.[1]||value:value;
  }
  // Save only field names and edit times, never a second copy of a person's old identity.
  function stampEdits(previous,settings,api){
    const times={...previous.bookEdits},now=Date.now();
    for(const [,,fields] of groups(api))for(const [key] of fields){
      if(key==="storyName")continue;
      if(String(read(previous,key)??"")!==String(read(settings,key)??""))times[key]=now;
    }
    settings.bookEdits=times;
    return settings;
  }
  const rule="從這一幕起，稱呼、語氣、親疏、行動及後續情節都依照現在的人設和關係自然發展。只接續相容的經歷，與新設定衝突的舊劇情或記憶不再沿用，別提設定變動。";
  function forRequest(settings,profiles){
    const {bookEdits,...out}=settings;
    if(!bookEdits||!Object.keys(bookEdits).length)return out;
    const key=profiles?"storyRules":"boundaries",existing=String(out[key]||"");
    const recent=Math.max(...Object.values(bookEdits));
    const names=profiles?{"playerIdentity":"玩家身份","relationship":"雙方關係","currentScene":"目前劇情",characterVersionNotes:"阿信的人設",worldline:"世界觀",storyPeriod:"故事年代",premise:"故事開端",timeline:"重要時間線"}:
      {playerName:"玩家稱呼",playerProfile:"身份背景",playerIdentity:"玩家身份",relationship:"雙方關係",relationshipCustom:"自訂關係",relationshipHistory:"感情經歷",storyWorld:"故事世界",storyBackground:"共同背景",storyPeriod:"故事年代",monsterPersona:"怪獸的人設",currentPlot:"目前劇情"};
    const edited=[...new Set(Object.keys(bookEdits).filter(k=>bookEdits[k]===recent).map(k=>names[k.split(".")[0]]).filter(Boolean))];
    const update=edited.length?"本故事最新修改的"+edited.join("、")+"優先於相衝突的舊場景。":"";
    const space=(profiles?700:1000)-existing.length-1;
    if(space>=rule.length)out[key]=[existing,(space>=update.length+rule.length?update:"")+rule].filter(Boolean).join("\n");
    return out;
  }
  function documents(docs,settings,api){
    const active=docs.filter(d=>d?.enabled!==false&&String(d.text||"").trim()).sort((a,b)=>b.createdAt-a.createdAt);
    if(!active.length)return [];
    const edits=settings?.bookEdits||{}, latest=Number(active[0].createdAt)||0,changes=[];
    // Uploaded simulators take precedence on the server. Include the player's later edits as
    // an amendment to the submitted copy, keeping the local originals intact.
    for(const [,section,fields] of groups(api))for(const field of fields){
      const [key,title]=field,at=Number(edits[key]);
      if(!at||at<latest)continue;
      const value=read(settings,key);
      if(key==="storyWorldCustom"&&settings.storyWorld!=="custom"||key==="relationshipCustom"&&settings.relationship!=="custom")continue;
      changes.push([at,section+"・"+title+"　"+(value?labelFor(field,value):"已取消此設定，不再沿用舊值")]);
    }
    if(changes.length&&settings.currentStoryYear&&edits.storyPeriod>=latest)changes.push([edits.storyPeriod,"故事當前年份　"+settings.currentStoryYear]);
    const amendment=changes.length?["【故事設定最新修訂】","以下各項由新到舊排列，取代文件中的舊版本，未修改的內容繼續沿用。"+rule,...changes.sort((a,b)=>b[0]-a[0]).map(p=>p[1]),"【原文】",""].join("\n"):"";
    const result=[];let left=36000;
    for(const d of active){
      if(left<=0||result.length>=8)break;
      const text=((result.length?"":amendment)+d.text).slice(0,Math.min(25000,left));
      result.push({name:String(d.name||"玩家設定文件").slice(0,100),text});left-=text.length;
    }
    return result;
  }

  let controls;
  function close(){
    controls?.abort();
    controls=null;
  }
  function header(title,action="",back="home"){
    return `<header>${button(back,svg(back==="home"?"home":"back",22),"sb-icon","",back==="home"?"回桌面":"返回")}<h1>${title}</h1><div>${action}</div></header>`;
  }
  function mount(host,api,perform,submit,line=false){
    close();
    controls=new AbortController();
    const {signal}=controls;
    host.innerHTML=line
      ? '<main class="sb-app sb-settings" aria-label="人設與故事設定"></main>'
      : '<div class="app-status-spacer"></div><main class="sb-app" aria-label="時光機"></main><div class="app-homebar"></div>';
    const root=host.querySelector(".sb-app"),q=s=>root.querySelector(s),alive=()=>!signal.aborted&&root.isConnected&&api.visible();
    window.watchWritingViewport?.(root,preparing=>{
      const prompt=q(".sb-prompt");
      if(prompt)return window.fitWritingViewport(prompt,q(".sb-sheet"),{preparing});
      if(q(".sb-editor"))return window.fitWritingViewport(root,q(".sb-scroll"),{inline:true,preparing});
      return false;
    },signal);
    let busy=false;
    const profile=api.profiles, hero=()=>api.hero?.()||(profile?"陳信宏":"溫尚翊"), schema=groups(api);
    const fieldMap=new Map(schema.flatMap(([,section,list])=>list.map(f=>[f[0],f])));
    async function run(action){
      if(busy||!alive())return;
      busy=true;
      root.setAttribute("aria-busy","true");
      try{await action()}catch(e){if(alive())api.toast(e.message||"這次操作沒有完成")}
      finally{busy=false;root.removeAttribute("aria-busy")}
    }
    root.addEventListener("click",e=>{
      const b=e.target.closest("[data-book]");
      if(!b||!root.contains(b))return;
      e.preventDefault();e.stopPropagation();
      run(()=>perform(b.dataset.book,b.dataset.key));
    });
    root.addEventListener("submit",e=>{
      e.preventDefault();e.stopPropagation();
      run(()=>submit(e.target));
    });
    document.addEventListener("keydown",e=>{
      if(!alive()||e.key!=="Escape"||e.isComposing)return;
      e.preventDefault();e.stopPropagation();
      run(()=>perform(line?"cancel":q(".sb-sheet")?"dismiss":"home"));
    },{signal,capture:true});
    root.innerHTML='<div class="sb-empty">正在讀取故事…</div>';
    return {root,q,alive,run,profile,hero,schema,fieldMap};
  }

  function open(host,api){
    const {root,q,alive,run,profile,hero,fieldMap}=mount(host,api,perform,submit);
    let tab="stories",saves=[],filter="manual",error="";
    const relation=s=>profile?s.relationship?.status||"未指定關係":s.relationship==="custom"?s.relationshipCustom||"自訂關係":labelFor(fieldMap.get("relationship"),s.relationship);
    const period=s=>!profile&&s.storyWorld!=="modern"?labelFor(fieldMap.get("storyWorld"),s.storyWorld):(s.currentStoryYear||s.storyPeriod||2026)+" 年";
    const sub=s=>[period(s),relation(s)].filter(Boolean).join(" · ");
    const current=()=>api.current(saves);
    const nameOf=p=>p.name||"原本的故事";
    const byId=id=>saves.find(r=>r.id===id);
    const status=()=>error?`<p class="sb-note sb-danger">${escape(error)} ${button("retry","重新讀取")}</p>`:"";
    const cover=(small=false)=>`<div class="sb-cover${small?" sb-compact":""}" aria-hidden="true">${icon}</div>`;
    function tabs(){
      return `<nav>${[["stories","restore","故事線"],["saves","save","存檔"]].map(([id,g,name])=>button("tab",svg(g,23)+name,tab===id?"selected":"",id)).join("")}</nav>`;
    }
    function stories(){
      const active=current(),s=active.settings;
      const plot=profile?s.currentScene?.event||s.currentScene?.chapter||s.premise:s.currentPlot||s.storyBackground;
      const list=api.stories(saves).filter(item=>item.id!==active.id);
      const stats=[hero(),sub(s)].join(" · ");
      const tools=button("new",svg("plus",19)+"新增","sb-text");
      return header("時光機",tools)+`<div class="sb-scroll">
        <article class="sb-now">
          <div class="sb-main">${cover()}<div><small><i></i>目前故事</small><h2>${escape(nameOf(active))}</h2><p>${escape(stats)}</p>${plot?'<p class="sb-preview">'+escape(plot)+'</p>':""}</div></div>
          <div class="sb-actions">${button("save",svg("save",17)+"儲存進度","sb-solid")}</div>
        </article>
        <div class="sb-flex"><h2>切換故事線</h2>${button("tab","讀取存檔"+svg("next",15),"sb-text","saves")}</div>
        ${status()}
        ${list.length?list.map(p=>`<article class="sb-row">
           <div class="sb-main">${cover(true)}<div><h3>${escape(p.name)}</h3><p>${escape(sub(p.settings||{}))}</p><p>${escape(date(p.updatedAt||p.createdAt))}</p></div>
             ${button("switch","切換","sb-soft",p.id,"切換到"+p.name)}</div>
           ${(profile?p.id!=="default":byId(p.id)?.branch)?'<div class="sb-right">'+button("remove","刪除故事","sb-text sb-danger",p.id)+'</div>':""}
          </article>`).join(""):""}
        ${button("new",svg("plus",18)+"建立新故事","sb-create")}
        <p class="sb-note">每條故事線都有自己的手機。新故事會從初始桌面開始，切回來就能接著用原本的手機。只有 API、語音服務和真人玩家帳號會沿用</p>
        <div class="sb-flex"><h2>最近存檔</h2>${button("tab","查看全部"+svg("next",15),"sb-text","saves")}</div>
        ${saves.filter(r=>!r.branch).slice(0,2).map(r=>saveCard(r,false)).join("")||'<p class="sb-note">想留住這一刻，可以先儲存進度</p>'}
      </div>`+tabs();
    }
    function saveCard(r,full){
      const stats=r.stats||{};
      const desc=[r.sourceStoryName,sub(r.storySettings||{})].filter((p,i)=>p&&(profile||i||r.branchId)).join(" · ");
      const actions=full?'<div class="sb-right">'+(!r.auto?button("overwrite","覆蓋","sb-text",r.id):"")+button("delete","刪除","sb-text sb-danger",r.id)+'</div>':"";
      return `<article class="sb-row"><div class="sb-main"><i class="sb-badge">${svg(r.auto?"restore":"save",20)}</i><div><h3>${escape(r.name)}</h3><p>${escape(date(r.updatedAt||r.createdAt))}</p></div>${button("load","讀取","sb-soft",r.id,"讀取"+r.name)}</div>
        ${full?`<p>${escape(desc)}</p><p>${+stats.chats||0} 則訊息 · ${+stats.voom||0} 則動態 · ${+stats.calls||0} 通電話 · ${+stats.photos||0} 張相片</p>`:""}${actions}</article>`;
    }
    function library(){
      const list=saves.filter(r=>!r.branch&&Boolean(r.auto)===(filter==="auto"));
      return header("進度存檔",button("save",svg("plus",19)+"存檔","sb-text"))+`<div class="sb-scroll">
        <div class="sb-tabs">${button("filter","手動存檔",filter==="manual"?"on":"","manual")}${button("filter","自動備份",filter==="auto"?"on":"","auto")}</div>
        <p class="sb-note">目前故事　${escape(nameOf(current()))}</p>${status()}
        ${list.length?list.map(r=>saveCard(r,true)).join(""):`<div class="sb-empty">${svg(filter==="manual"?"save":"restore",35)}<h3>${filter==="manual"?"還沒有手動存檔":"還沒有自動備份"}</h3><p>${filter==="manual"?"先替今天的進度取個名字":"讀檔前會自動備份現在的進度"}</p>${filter==="manual"?button("save","儲存目前進度","sb-solid"):""}</div>`}
        <p class="sb-note">存檔保存在這台裝置的瀏覽器內。${profile?"最多 30 個手動存檔":"故事線與手動存檔共用 30 個位置"}。每條故事線另保留最近一次開新線前的存檔。一般自動備份保留最近 5 次</p></div>`+tabs();
    }
    let opener=null;
    function dismiss(){
      const prompt=q(".sb-prompt");
      if(!prompt)return;
      q(".sb-sheet input")?.blur();
      prompt.remove();
      q(".sb-shade")?.remove();
      for(const sibling of root.children)sibling.inert=false;
      if(opener?.isConnected)opener.focus({preventScroll:true});
      opener=null;
    }
    function promptName(branch){
      if(q(".sb-prompt"))return;
      opener=document.activeElement;
      for(const sibling of root.children)sibling.inert=true;
      root.insertAdjacentHTML("beforeend",`<div class="sb-shade" data-book="dismiss"></div><div class="sb-prompt"><section class="sb-sheet" role="dialog" aria-modal="true" aria-label="${branch?"新增故事線":"儲存進度"}">
        <div class="sb-flex"><h2>${branch?"新增故事線":"儲存進度"}</h2>${button("dismiss",svg("close"),"sb-icon","","取消")}</div>
        <p>${branch?"會先自動備份目前進度，再切換到全新的手機。切換後可到 LINE 主頁設定人設與故事":"保留目前的人設、對話與故事進度"}</p>
        <form data-create="${branch?"branch":"save"}"><input type="text" name="name" maxlength="${branch&&profile?80:60}" required autocomplete="off" placeholder="${branch?"替新故事取名":"例如　重逢前一晚"}" aria-label="${branch?"故事名稱":"存檔名稱"}">
        <button class="sb-solid" type="submit">${branch?"建立並切換":"儲存進度"}</button></form></section></div>`);
      q(".sb-sheet input").focus({preventScroll:true});
    }
    function draw(){
      if(!alive())return;
      window.clearWritingViewport?.(root);
      opener=null;
      root.innerHTML=tab==="saves"?library():stories();
    }
    async function refresh(){
      try{saves=await api.slots();error=""}catch(e){error=e.message||"無法讀取存檔"}
      draw();
    }
    async function perform(a,id){
      if(a==="home"){api.home();return}
      if(a==="dismiss"){dismiss();return}
      if(a==="retry"){await refresh();return}
      if(a==="tab"){
        if(tab===id){q(".sb-scroll").scrollTop=0;return}
        tab=id;draw();return;
      }
      if(a==="filter"){filter=id;draw();return}
      if(a==="save"||a==="new"){promptName(a==="new");return}
      const record=byId(id);
      if(a==="delete"||a==="overwrite"){
        if(!record)return;
        const message=a==="delete"?"刪除「"+record.name+"」這份存檔嗎？目前遊玩的進度會保留":"用目前的進度覆蓋「"+record.name+"」嗎？原有存檔會被取代";
        if(!confirm(message))return;
        if(a==="delete")await api.removeSave(id);else await api.snapshot(record.name,id);
        await refresh();api.toast(a==="delete"?"已刪除存檔":"已覆蓋存檔");return;
      }
      if(a==="remove"){
        await api.removeProfile(id);await refresh();return;
      }
      if(a==="switch"||a==="load"){
        const switching=profile&&a==="switch";
        const story=switching?api.stories(saves).find(p=>p.id===id):record;
        if(!story)return;
        const message=switching?"切換到「"+story.name+"」嗎？目前的故事進度會保留":
          (a==="switch"?"切換到故事線":"讀取存檔")+"「"+story.name+"」嗎？會先自動備份現在的進度";
        if(!confirm(message))return;
        if(switching)await api.switchProfile(id);else await api.restore(id,a==="switch");
        if(!alive())return;
        tab="stories";await refresh();api.toast((a==="load"?"已讀取":"已切換到")+"「"+story.name+"」");
      }
    }
    async function submit(form){
      const name=form.elements.name.value.trim();
      if(!name)throw Error("請先輸入名稱");
      const branch=form.dataset.create==="branch";
      if(branch)await api.branch(name);else await api.snapshot(name);
      if(!alive())return;
      tab=branch?"stories":"saves";filter="manual";
      await refresh();api.toast((branch?"已建立故事線":"已儲存進度")+"「"+name+"」");
    }
    run(refresh);
  }

  function openSettings(host,api){
    const {root,q,alive,run,profile,hero,schema,fieldMap}=mount(host,api,perform,commit,true);
    let editor=null,dirty=false;
    function field(spec,s){
      const [key,title,config,hint="",long]=spec, id="sb-"+key.replaceAll(".","-");
      let val=String(read(s,key)??"");
      const attrs=`id="${id}" name="${key}" autocomplete="off"`;
      let control;
      if(Array.isArray(config)){
        const opts=options(config).map(([k,n])=>{
          if(key!=="relationship"&&key!=="relationship.status")return [k,n];
          const stage=window.LineAffection?.stage({relationship:k});
          return [k,stage?n+" · 起始 "+stage.start+" 分":n];
        });
        if(val&&!opts.some(([k])=>k===val))opts.push([val,val]);
        control=`<select ${attrs}>${opts.map(([k,n])=>`<option value="${escape(k)}" ${k===val?"selected":""}>${escape(n)}</option>`).join("")}</select>`;
      }else if(long===true){
        control=`<textarea ${attrs} placeholder="${escape(hint)}" maxlength="${config}" rows="${["monsterPersona","currentPlot","characterVersionNotes","currentScene.event"].includes(key)?6:3}">${escape(val)}</textarea>`;
      }else control=`<input ${attrs} type="text" value="${escape(val)}" maxlength="${config}" placeholder="${escape(hint)}" ${key==="playerIdentity"?'list="sb-identities"':""}>`;
      if(key==="relationship"||key==="relationship.status")control+='<small data-affection-hint hidden></small>';
      return `<label class="sb-field" data-field="${key}" for="${id}"><span>${escape(title)}</span>${control}${typeof long==="string"?"<small>"+long+"</small>":""}</label>`;
    }
    function showOptions(){
      const form=q(".sb-editor");
      const hint=q("[data-affection-hint]");
      if(hint){
        const relation=form.elements[profile?"relationship.status":"relationship"]?.value;
        const stage=window.LineAffection?.stage({relationship:relation,relationshipCustom:form.elements.relationshipCustom?.value});
        hint.hidden=!stage;
        hint.textContent=stage?"好感度從 "+stage.start+" 分起算，過去成功送達的私訊也算，每則加 1 分。滿 100 分時，他會主動告白。":"";
      }
      for(const [key,condition] of [["storyPeriod",["storyWorld","modern"]],["storyWorldCustom",["storyWorld","custom"]],["relationshipCustom",["relationship","custom"]],["toneCustom",["tone","custom"]]]){
        const node=q('[data-field="'+key+'"]');
        if(node&&form.elements[condition[0]])node.hidden=form.elements[condition[0]].value!==condition[1];
      }
    }
    function docList(){
      q(".sb-docs").innerHTML=editor.docs.map(d=>`<div class="sb-doc">
        <label><input type="checkbox" data-enable="${escape(d.id)}" ${d.enabled===false?"":"checked"}><span>${escape(d.name)}<small>${String(d.text||"").length} 字</small></span></label>
        ${button("drop",svg("trash",18),"sb-icon sb-danger",d.id,"移除文件")}</div>`).join("");
    }
    function fields(){
      const st=editor.settings;
      const details=([g,title,list])=>`<details class="sb-part" data-part="${g}"><summary>${svg(g)}<strong>${escape(g==="magic"?hero()+"的人設":title)}</strong>${svg("down",17)}</summary><div>${list.map(spec=>field(spec,st)).join("")}</div></details>`;
      root.innerHTML=header("人設與故事設定",'<button class="sb-text" type="submit" form="sb-editor">儲存</button>',"cancel")+
        `<div class="sb-scroll"><form id="sb-editor" class="sb-editor">
          <div class="sb-intro"><small>目前故事</small><h2>${escape(editor.name)}</h2>
            <p>只套用到這條故事線。下一則回覆會依新設定接續，原本的聊天記錄會保留</p></div>
          ${profile?"":'<datalist id="sb-identities">'+api.identities.map(v=>'<option value="'+escape(v)+'">').join("")+'</datalist>'}
          ${schema.map(details).join("")}
          <details class="sb-part" data-part="files"><summary>${svg("files")}<strong>設定文件</strong>${svg("down",17)}</summary><div>
            <p>勾選的文件會隨請求送給設定的 AI 服務。儲存後，較晚修改的人設欄位會更新文件裡對應的設定</p>
            <div class="sb-docs"></div>
            <label class="sb-create" for="sb-files">${svg("plus",17)}加入設定文件</label>
            <input id="sb-files" type="file" accept=".txt,.md,.markdown,.json,.csv,.pdf,.docx" multiple hidden>
            <small>最多 8 份，每份 12 MB、25,000 字。每次最多載入 36,000 字，包含最新修訂</small>
          </div></details>
          <button type="submit" class="sb-solid sb-wide">儲存設定</button>
          ${profile?"":button("reset","重置劇情設定","sb-text sb-danger sb-wide")}
        </form></div>`;
      docList();showOptions();
    }

    async function begin(){
      const target=await api.current();
      if(!alive())return;
      const settings={...target.settings};
      if(profile){
        settings.storyName=target.name;
        const year=Number(settings.storyPeriod||settings.startYear||settings.currentStoryYear||settings.worldline?.match(/(?:19|20)\d{2}/)?.[0]);
        settings.storyPeriod=String(year>=1992&&year<=yearLimit()?year:2026);
        settings.plotProgression||="natural";settings.storyTone||="natural";settings.interactionMode||="line";
      }
      const docs=await api.docs(target.id);
      if(!alive())return;
      editor={...target,settings,docs,changedDocs:false};
      fields();
    }
    async function upload(files){
      if(files.length+editor.docs.length>8)throw Error("每條故事線最多可以加入 8 份文件");
      const batch=[];
      for(const file of files){
        if(file.size>12*1024*1024)throw Error("請選擇小於 12 MB 的文件");
        let text=String(await api.extract(file)||"").replace(/\u0000/g,"").trim();
        if(!text)throw Error(file.name+" 沒有可讀取的文字");
        if(text.length>25000&&!confirm("「"+file.name+"」超過 25,000 字，只加入前 25,000 字嗎？"))continue;
        text=text.slice(0,25000);
        const item={id:"story-doc-"+crypto.randomUUID(),name:file.name,createdAt:Date.now(),text,charCount:text.length,enabled:true,type:file.type};
        if(profile)item.storyId=editor.id;
        batch.push(item);
      }
      if(batch.length&&alive()){editor.docs.unshift(...batch);editor.changedDocs=true;dirty=true;docList()}
    }
    async function commit(form){
      const old=editor.settings,next={...old};
      for(const [key] of fieldMap)write(next,key,String(form.elements.namedItem(key).value||"").trim());
      if(profile&&!next.storyName)throw Error("先替故事取個名字");
      if(next.storyPeriod!==old.storyPeriod||!next.currentStoryYear)next.currentStoryYear=Number(next.storyPeriod);
      const changed=stampEdits(old,next,api);
      await api.apply(editor,changed);
      if(!alive())return;
      dirty=false;
      api.back();api.toast("已儲存人設與故事設定");
    }
    function perform(a,id){
      if(a==="cancel"){
        if(!dirty||confirm("還沒儲存這次修改，要放棄變更嗎？"))api.back();
        return;
      }
      if(a==="retry")return load();
      if(a==="drop"){
        if(confirm("移除這份設定文件嗎？儲存後才會生效")){
          editor.docs=editor.docs.filter(d=>d.id!==id);editor.changedDocs=true;dirty=true;docList();
        }
        return;
      }
      if(a==="reset"){
        if(confirm("重置世界、時間、劇情和偏好嗎？身份、人設、關係和聊天都會保留，儲存後才會生效")){
          for(const [key,v] of Object.entries({storyWorld:"modern",storyPeriod:"2026",storyWorldCustom:"",storyBackground:"",currentPlot:"",tone:"natural",toneCustom:"",outputMode:"line",boundaries:""}))q(".sb-editor").elements[key].value=v;
          dirty=true;editor.settings.currentStoryYear=2026;showOptions();
        }
        return;
      }
    }
    root.addEventListener("input",e=>{if(e.target.closest(".sb-editor")&&e.target.type!=="file")dirty=true});
    root.addEventListener("change",e=>{
      const el=e.target;
      if(el.id==="sb-files"){const files=Array.from(el.files);el.value="";run(()=>upload(files));return}
      if(el.dataset.enable){
        const d=editor.docs.find(doc=>doc.id===el.dataset.enable);
        if(d){editor.docs=editor.docs.map(row=>row===d?{...d,enabled:el.checked}:row);editor.changedDocs=true;dirty=true}
      }
      if(el.tagName==="SELECT"||el.name==="relationshipCustom"){dirty=true;showOptions()}
    });
    async function load(){
      try{await begin()}catch(e){
        if(!alive())return;
        root.innerHTML=header("人設與故事設定","","cancel")+
          `<div class="sb-empty"><p>${escape(e.message||"無法讀取故事設定")}</p>${button("retry","重新讀取","sb-soft")}</div>`;
      }
    }
    run(load);
  }
  // Keep the desktop artwork separate from the existing cover inside the app.
  const desktopIcon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#20384c"/>
    <path d="M9.5 10q.5 4.7 4.9 5.1-4.3.5-4.9 5.1Q9 15.6 4.6 15q4.4-.4 4.9-5M55.5 42q.4 4.3 4.4 4.7-4 .4-4.4 4.7-.4-4.3-4.4-4.7 4-.4 4.4-4.7" fill="#ffdf9d"/>
    <circle cx="22" cy="7.5" r="1.35" fill="#fff4d7"/>
    <circle cx="55" cy="25" r="1.1" fill="#fff4d7"/>
    <ellipse cx="32" cy="34" rx="31.8" ry="9.3" transform="rotate(-35 32 34)" stroke="#9cb7c4" stroke-width="1.35" fill="none"/>
    <g transform="rotate(15 32 34)">
      <circle cx="32" cy="7.6" r="4.55" fill="none" stroke="#f5cf8d" stroke-width="2.25"/>
      <rect x="28.8" y="10" width="6.4" height="5" rx="1" fill="#ba814f"/>
      <rect x="27.4" y="9.4" width="9.2" height="2.85" rx="1.2" fill="#ffdda1"/>
    </g>
    <circle cx="32" cy="35.2" r="21.6" fill="#ab7149"/>
    <circle cx="32" cy="34" r="21.6" fill="#f2c586"/>
    <circle cx="32" cy="34" r="19.1" fill="#fff4d9" stroke="#ffe2ae" stroke-width="1.1"/>
    <circle cx="40.25" cy="30.5" r="4.85" fill="#e66243"/>
    <path d="M13.6 39q5-3 15.9-1.5 14.5 1.2 21-8a19.05 19.05 0 0 1-1.6 13.3H15.1Z" fill="#9bbdb7"/>
    <path d="M13.9 40q6-1 6.5-1.6l4.4-4.3h3.5l4.8 5.2q5 2.1 16.4 2.3a19.1 19.1 0 0 1-35.6-1.6" fill="#3e6e82"/>
    <path d="m20.5 38.3 4.3-4.2h3.5l4.7 5.1-3.4-1.6-1 1.2-2.1-1.6-1.8 1.6-1.1-1.2Z" fill="#fff9ec"/>
    <path d="M15.7 43.7q7-3.7 15.5-1 7 2.1 17.6.1a19 19 0 0 1-33.1.9" fill="#669699"/>
    <path d="M32 17.15v2.35M15.2 34h2.1M48.8 34h-2.1" fill="none" stroke="#213c52" stroke-width="1.8" stroke-linecap="round"/>
    <path d="m23.7 19.6.75 1.3m-6.8 4.7 1.4.8m21.3-6.8-.75 1.3m6.8 4.7-1.4.8" stroke="#987148" stroke-width="1.25" stroke-linecap="round"/>
    <path d="m24 28 8 6 5.3-11.1" fill="none" stroke="#203548" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="32" cy="34" r="2.15" fill="#d19d58"/>
    <path d="M58.05 15.76C65.4 26.25 13.3 62.74 5.95 52.24" fill="none" stroke="#20384c" stroke-width="3.2"/>
    <path d="M58.05 15.76C65.4 26.25 13.3 62.74 5.95 52.24" fill="none" stroke="#ffe2a6" stroke-width="1.65" stroke-linecap="round"/>
    <circle cx="14" cy="53.25" r="2.35" fill="#f28a64"/>
  </svg>`;
  window.StoryBook={yearLimit,icon:desktopIcon,open,openSettings,close,forRequest,documents};
})();
