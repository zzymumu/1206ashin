(function(){
  "use strict";
  const state={root:null,apiBase:"",project:"",tokenKey:"",token:"",records:[],loading:true,error:"",search:"",category:"全部",selectedId:"",currentId:"",adminOpen:false,adminMessage:"",uploading:false,speed:1};
  const audio=new Audio();
  audio.preload="metadata";
  audio.crossOrigin="anonymous";
  const $=(selector)=>state.root&&state.root.querySelector(selector);
  const esc=(value)=>String(value==null?"":value).replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const apiUrl=(path)=>state.apiBase.replace(/\/+$/,"")+path;
  const tokenHeaders=()=>state.token?{Authorization:"Bearer "+state.token}:{};
  const formatTime=(value)=>{
    const seconds=Math.max(0,Math.floor(Number(value)||0));
    return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  };
  const formatDate=(value)=>{
    const date=new Date(value||Date.now());
    if(!Number.isFinite(date.getTime()))return "日期未設定";
    return new Intl.DateTimeFormat("zh-TW",{year:"numeric",month:"numeric",day:"numeric"}).format(date);
  };
  const formatBytes=(value)=>{
    const bytes=Math.max(0,Number(value)||0);
    return bytes>=1048576?(bytes/1048576).toFixed(1)+" MB":Math.max(1,Math.round(bytes/1024))+" KB";
  };
  const playIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.8c0-.8.9-1.3 1.6-.8l9.1 6.1a1.1 1.1 0 0 1 0 1.8l-9.1 6.1c-.7.5-1.6 0-1.6-.8V5.8Z" fill="currentColor"/></svg>';
  const pauseIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5c0-.8.6-1.3 1.3-1.3h1.4c.8 0 1.3.5 1.3 1.3v13c0 .8-.5 1.3-1.3 1.3H8.3c-.7 0-1.3-.5-1.3-1.3v-13Zm8 0c0-.8.6-1.3 1.3-1.3h1.4c.8 0 1.3.5 1.3 1.3v13c0 .8-.5 1.3-1.3 1.3h-1.4c-.7 0-1.3-.5-1.3-1.3v-13Z" fill="currentColor"/></svg>';
  function waveform(seedValue,playing){
    let seed=0;
    const seedText=String(seedValue||"memo");
    for(let i=0;i<seedText.length;i++)seed=(seed*31+seedText.charCodeAt(i))>>>0;
    let bars="";
    for(let i=0;i<44;i++){
      seed=(seed*1664525+1013904223)>>>0;
      const height=7+(seed%25);
      bars+='<i style="height:'+height+'px"></i>';
    }
    return '<span class="vm-wave'+(playing?" is-playing":"")+'">'+bars+'</span>';
  }
  function currentRecord(){
    return state.records.find((item)=>item.id===state.currentId)||state.records.find((item)=>item.id===state.selectedId)||null;
  }
  function filteredRecords(){
    const query=state.search.trim().toLocaleLowerCase();
    return state.records.filter((item)=>{
      const category=String(item.category||"一般");
      const matchesCategory=state.category==="全部"||category===state.category;
      const matchesQuery=!query||(String(item.title||"")+" "+category+" "+formatDate(item.recordedAt)).toLocaleLowerCase().includes(query);
      return matchesCategory&&matchesQuery;
    });
  }
  function renderList(){
    const target=$("#vmRecordList");
    if(!target)return;
    if(state.loading){target.innerHTML='<div class="vm-empty"><span class="vm-empty-symbol">◌</span><strong>正在載入錄音</strong><p>請稍等一下</p></div>';return;}
    if(state.error&&!state.records.length){target.innerHTML='<div class="vm-empty"><span class="vm-empty-symbol">!</span><strong>暫時無法載入錄音</strong><p>'+esc(state.error)+'</p><button type="button" class="vm-text-button" data-vm-action="reload">重新整理</button></div>';return;}
    const records=filteredRecords();
    if(!records.length){
      target.innerHTML='<div class="vm-empty"><span class="vm-empty-symbol">♫</span><strong>'+(state.records.length?"找不到符合的錄音":"尚未加入錄音")+'</strong><p>'+(state.records.length?"試試其他搜尋字詞或分類":"管理者新增的語音會收藏在這裡")+'</p></div>';
      return;
    }
    target.innerHTML=records.map((item)=>{
      const active=state.currentId===item.id;
      const playing=active&&!audio.paused;
      const selected=state.selectedId===item.id;
      return '<article class="vm-record'+(selected?" is-selected":"")+'" data-vm-row="'+esc(item.id)+'">'+
        '<button type="button" class="vm-record-play" data-vm-play="'+esc(item.id)+'" aria-label="'+(playing?"暫停":"播放")+'">'+(playing?pauseIcon:playIcon)+'</button>'+
        '<button type="button" class="vm-record-main" data-vm-select="'+esc(item.id)+'">'+
          '<span class="vm-record-title">'+esc(item.title||"未命名錄音")+'</span>'+
          '<span class="vm-record-meta">'+esc(formatDate(item.recordedAt))+' <b>·</b> '+esc(item.category||"一般")+' <b>·</b> '+esc(formatTime(item.duration))+'</span>'+
          waveform(item.id,playing)+
        '</button>'+
        '<span class="vm-record-duration">'+esc(formatTime(item.duration))+'</span>'+
        (state.token?'<button type="button" class="vm-delete-record" data-vm-delete="'+esc(item.id)+'" aria-label="刪除錄音">×</button>':"")+
      '</article>';
    }).join("");
  }
  function renderCategories(){
    const target=$("#vmCategories");
    if(!target)return;
    const categories=["全部"].concat(Array.from(new Set(state.records.map((item)=>String(item.category||"一般")))).sort());
    target.innerHTML=categories.map((category)=>'<button type="button" class="vm-category'+(state.category===category?" active":"")+'" data-vm-category="'+esc(category)+'">'+esc(category)+'</button>').join("");
  }
  function renderPlayer(){
    const target=$("#vmPlayer");
    if(!target)return;
    const item=currentRecord();
    if(!item){target.innerHTML="";target.hidden=true;return;}
    target.hidden=false;
    const duration=Math.max(0,Number(audio.duration)||Number(item.duration)||0);
    const current=state.currentId===item.id?Math.max(0,audio.currentTime||0):0;
    const playing=state.currentId===item.id&&!audio.paused;
    target.innerHTML='<div class="vm-player-top"><div><span class="vm-player-eyebrow">NOW PLAYING</span><strong>'+esc(item.title||"未命名錄音")+'</strong><small>'+esc(formatDate(item.recordedAt))+'</small></div><button type="button" class="vm-player-close" data-vm-action="close-player" aria-label="收起播放器">⌄</button></div>'+
      '<div class="vm-player-wave">'+waveform(item.id,playing)+'</div>'+
      '<div class="vm-progress-wrap"><input id="vmSeek" type="range" min="0" max="'+Math.max(1,duration)+'" step="0.1" value="'+Math.min(current,duration)+'" aria-label="播放進度"><div class="vm-time-row"><span id="vmCurrentTime">'+formatTime(current)+'</span><span id="vmDuration">'+formatTime(duration)+'</span></div></div>'+
      '<div class="vm-player-controls"><button type="button" data-vm-action="back" aria-label="倒退十五秒"><span class="vm-skip">15</span><small>↶</small></button><button type="button" class="vm-main-play" data-vm-action="toggle-play" aria-label="'+(playing?"暫停":"播放")+'">'+(playing?pauseIcon:playIcon)+'</button><button type="button" data-vm-action="forward" aria-label="快轉十五秒"><span class="vm-skip">15</span><small>↷</small></button><button type="button" class="vm-speed" data-vm-action="speed">'+state.speed.toFixed(2).replace(/0+$/,"").replace(/\.$/,"")+"×"+'</button></div>';
  }
  function renderAdmin(){
    const target=$("#vmAdminOverlay");
    if(!target)return;
    if(!state.adminOpen){target.hidden=true;target.innerHTML="";return;}
    target.hidden=false;
    if(!state.token){
      target.innerHTML='<div class="vm-admin-sheet"><div class="vm-admin-heading"><div><span>CREATOR ACCESS</span><strong>管理者登入</strong></div><button type="button" data-vm-action="close-admin">×</button></div><p class="vm-admin-note">只有妳可以新增或管理語音檔案。玩家不會看到錄音與上傳功能。</p><form id="vmAdminLogin"><label>管理者密碼<input type="password" name="password" autocomplete="current-password" required placeholder="輸入管理者密碼"></label><button class="vm-admin-primary" type="submit">登入管理</button></form><div class="vm-admin-status">'+esc(state.adminMessage||"")+'</div></div>';
      return;
    }
    const rows=state.records.map((item)=>'<div class="vm-admin-record"><div><strong>'+esc(item.title||"未命名錄音")+'</strong><small>'+esc(formatDate(item.recordedAt))+' · '+esc(formatTime(item.duration))+'</small></div><button type="button" data-vm-delete="'+esc(item.id)+'">刪除</button></div>').join("");
    target.innerHTML='<div class="vm-admin-sheet"><div class="vm-admin-heading"><div><span>CREATOR ACCESS</span><strong>語音管理</strong></div><button type="button" data-vm-action="close-admin">×</button></div><p class="vm-admin-note">目前是管理者模式。玩家端只會顯示播放功能，不會出現這個上傳介面。</p><form id="vmUploadForm" class="vm-upload-form"><label>錄音名稱<input name="title" maxlength="80" required placeholder="替這段錄音命名"></label><div class="vm-upload-grid"><label>分類<select name="category"><option>回憶</option><option>日常</option><option>語音留言</option><option>其他</option></select></label><label>錄音日期<input name="recordedAt" type="datetime-local"></label></div><label class="vm-file-pick">選擇音訊檔案<input id="vmAudioFile" name="audio" type="file" accept=".mp3,.m4a,.aac,.wav,audio/mpeg,audio/mp4,audio/aac,audio/wav" required><span>支援 MP3、M4A、AAC、WAV，單檔上限 12 MB</span></label><button class="vm-admin-primary" type="submit" '+(state.uploading?"disabled":"")+'>'+(state.uploading?"正在上傳…":"新增語音備忘錄")+'</button></form><div class="vm-admin-status">'+esc(state.adminMessage||"")+'</div><div class="vm-admin-list-title">已發布錄音 <span>'+state.records.length+'</span></div><div class="vm-admin-record-list">'+(rows||'<p class="vm-admin-empty">目前還沒有錄音</p>')+'</div><button type="button" class="vm-admin-logout" data-vm-action="logout">登出管理者</button></div>';
  }
  function render(){
    if(!state.root)return;
    const item=currentRecord();
    const categories=["全部"].concat(Array.from(new Set(state.records.map((record)=>String(record.category||"一般")))).sort());
    state.root.innerHTML='<div class="app-status-spacer"></div><main class="vm-root"><header class="vm-header"><div class="vm-header-top"><span class="vm-eyebrow">VOICE MEMOS</span><button type="button" class="vm-manage" data-vm-action="manage">管理</button></div><h1>語音備忘錄</h1><p>把想留下的聲音，好好收藏起來</p></header><label class="vm-search"><span>⌕</span><input id="vmSearch" type="search" placeholder="搜尋錄音" value="'+esc(state.search)+'"><kbd>⌕</kbd></label><div class="vm-section-heading"><strong>所有錄音</strong><span>'+state.records.length+' 段</span></div><div class="vm-categories" id="vmCategories">'+categories.map((category)=>'<button type="button" class="vm-category'+(state.category===category?" active":"")+'" data-vm-category="'+esc(category)+'">'+esc(category)+'</button>').join("")+'</div><section class="vm-record-list" id="vmRecordList"></section><p class="vm-privacy-note"><span>●</span> 僅供播放 · 語音由管理者提供</p><section class="vm-player-panel" id="vmPlayer" hidden></section></main><div class="vm-admin-overlay" id="vmAdminOverlay" hidden></div><div class="app-homebar"></div>';
    renderList();
    renderCategories();
    renderPlayer();
    renderAdmin();
    state.root.onclick=handleClick;
    state.root.onsubmit=handleSubmit;
    state.root.oninput=handleInput;
    state.root.onchange=handleChange;
  }
  function updatePlayback(){
    if(!state.root)return;
    const item=currentRecord();
    if(!item)return;
    const duration=Math.max(0,Number(audio.duration)||Number(item.duration)||0);
    const current=state.currentId===item.id?Math.max(0,audio.currentTime||0):0;
    const seek=$("#vmSeek");
    if(seek){seek.max=String(Math.max(1,duration));seek.value=String(Math.min(current,duration));}
    const elapsed=$("#vmCurrentTime");if(elapsed)elapsed.textContent=formatTime(current);
    const total=$("#vmDuration");if(total)total.textContent=formatTime(duration);
    const row=$("#vmRecordList [data-vm-row='"+CSS.escape(item.id)+"']");
    if(row){
      const button=row.querySelector(".vm-record-play");
      if(button)button.innerHTML=audio.paused?playIcon:pauseIcon;
      const wave=row.querySelector(".vm-wave");
      if(wave)wave.classList.toggle("is-playing",!audio.paused);
    }
    const wave=$("#vmPlayer .vm-wave");if(wave)wave.classList.toggle("is-playing",!audio.paused);
    const main=$("#vmPlayer .vm-main-play");if(main){main.innerHTML=audio.paused?playIcon:pauseIcon;main.setAttribute("aria-label",audio.paused?"播放":"暫停");}
  }
  async function loadRecords(){
    state.loading=true;state.error="";
    renderList();
    try{
      const response=await fetch(apiUrl("/voice-memos"),{cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"錄音清單讀取失敗");
      state.records=Array.isArray(data.recordings)?data.recordings:[];
      if(state.selectedId&&!state.records.some((item)=>item.id===state.selectedId))state.selectedId="";
      if(state.currentId&&!state.records.some((item)=>item.id===state.currentId)){audio.pause();audio.removeAttribute("src");state.currentId="";}
    }catch(error){state.error=error&&error.message?error.message:"目前無法連線到語音備忘錄";state.records=[];}
    state.loading=false;
    if(state.root){renderList();renderCategories();renderPlayer();if(state.adminOpen&&state.token)renderAdmin();}
  }
  async function loadAdminRecords(){
    if(!state.token)return;
    try{
      const response=await fetch(apiUrl("/admin/voice-memos"),{headers:tokenHeaders(),cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(response.status===401){logout(false);state.adminMessage="管理者登入已過期，請重新登入";return;}
      if(!response.ok)throw new Error(data.error||"無法讀取管理清單");
      state.records=Array.isArray(data.recordings)?data.recordings:[];
      state.error="";
      if(state.root){renderList();renderCategories();renderPlayer();renderAdmin();}
    }catch(error){state.adminMessage=error.message||"管理清單讀取失敗";renderAdmin();}
  }
  async function playRecord(id){
    const item=state.records.find((record)=>record.id===id);
    if(!item)return;
    state.selectedId=id;
    if(state.currentId===id&&!audio.paused){audio.pause();updatePlayback();return;}
    if(state.currentId!==id){
      audio.pause();
      state.currentId=id;
      audio.src=apiUrl("/voice-memos/audio/"+encodeURIComponent(id));
      audio.load();
    }
    renderPlayer();
    try{await audio.play();}catch(error){state.adminMessage="這段錄音目前無法播放，請稍後再試";showStatus(state.adminMessage);}
    updatePlayback();
    renderList();
  }
  function showStatus(message){
    state.adminMessage=String(message||"");
    const target=$("#vmAdminOverlay .vm-admin-status");
    if(target)target.textContent=state.adminMessage;
  }
  function logout(renderAfter){
    state.token="";
    try{sessionStorage.removeItem(state.tokenKey);}catch(_){}
    if(renderAfter!==false){render();loadRecords();}
  }
  async function handleClick(event){
    const play=event.target.closest("[data-vm-play]");
    if(play){event.preventDefault();await playRecord(play.dataset.vmPlay);return;}
    const select=event.target.closest("[data-vm-select]");
    if(select){state.selectedId=select.dataset.vmSelect;renderPlayer();return;}
    const category=event.target.closest("[data-vm-category]");
    if(category){state.category=category.dataset.vmCategory;renderCategories();renderList();return;}
    const remove=event.target.closest("[data-vm-delete]");
    if(remove){await deleteRecord(remove.dataset.vmDelete);return;}
    const action=event.target.closest("[data-vm-action]");
    if(!action)return;
    const name=action.dataset.vmAction;
    if(name==="manage"){state.adminOpen=true;state.adminMessage="";renderAdmin();if(state.token)loadAdminRecords();return;}
    if(name==="close-admin"){state.adminOpen=false;renderAdmin();return;}
    if(name==="logout"){logout(true);return;}
    if(name==="reload"){loadRecords();return;}
    if(name==="close-player"){state.selectedId="";if(state.currentId!==""&&audio.paused){state.currentId="";audio.removeAttribute("src");}renderPlayer();return;}
    if(name==="toggle-play"){if(state.currentId)await playRecord(state.currentId);else if(state.selectedId)await playRecord(state.selectedId);return;}
    if(name==="back"){audio.currentTime=Math.max(0,(audio.currentTime||0)-15);updatePlayback();return;}
    if(name==="forward"){audio.currentTime=Math.min(audio.duration||0,(audio.currentTime||0)+15);updatePlayback();return;}
    if(name==="speed"){state.speed=state.speed>=2?0.75:Math.min(2,state.speed+0.25);audio.playbackRate=state.speed;renderPlayer();updatePlayback();return;}
  }
  async function handleSubmit(event){
    if(event.target.id==="vmAdminLogin"){
      event.preventDefault();
      const password=new FormData(event.target).get("password");
      state.adminMessage="正在驗證管理者身分…";renderAdmin();
      try{
        const response=await fetch(apiUrl("/admin/login"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:String(password||"")})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(data.error||"登入失敗");
        state.token=String(data.token||"");
        if(!state.token)throw new Error("管理者驗證未成功");
        try{sessionStorage.setItem(state.tokenKey,state.token);}catch(_){}
        state.adminMessage="登入成功";
        await loadAdminRecords();
        renderAdmin();
      }catch(error){state.token="";state.adminMessage=error.message||"登入失敗";renderAdmin();}
      return;
    }
    if(event.target.id==="vmUploadForm"){
      event.preventDefault();
      if(!state.token){state.adminMessage="請先登入管理者帳號";renderAdmin();return;}
      const form=event.target;
      const file=form.querySelector("#vmAudioFile")?.files?.[0];
      if(!file){showStatus("請先選擇音訊檔案");return;}
      if(file.size>12*1024*1024){showStatus("單檔不能超過 12 MB");return;}
      const ext=(file.name.split(".").pop()||"").toLowerCase();
      if(!["mp3","m4a","aac","wav"].includes(ext)){showStatus("目前只支援 MP3、M4A、AAC、WAV");return;}
      state.uploading=true;state.adminMessage="正在上傳語音…";renderAdmin();
      try{
        const duration=await readDuration(file);
        const data=new FormData(form);
        const recordedAt=String(data.get("recordedAt")||"").trim();
        if(recordedAt){const localDate=new Date(recordedAt);if(Number.isFinite(localDate.getTime()))data.set("recordedAt",localDate.toISOString());}
        data.set("audio",file,file.name);
        data.set("duration",String(duration||0));
        const response=await fetch(apiUrl("/admin/voice-memos"),{method:"POST",headers:tokenHeaders(),body:data});
        const result=await response.json().catch(()=>({}));
        if(response.status===401){logout(false);throw new Error("管理者登入已過期，請重新登入");}
        if(!response.ok)throw new Error(result.error||"上傳失敗");
        state.adminMessage="已新增語音備忘錄";
        state.uploading=false;
        await loadRecords();
        renderAdmin();
      }catch(error){state.adminMessage=error.message||"上傳失敗";state.uploading=false;renderAdmin();}
      return;
    }
  }
  async function readDuration(file){
    return new Promise((resolve)=>{
      const url=URL.createObjectURL(file),probe=new Audio();
      probe.preload="metadata";
      probe.onloadedmetadata=()=>{const duration=Number.isFinite(probe.duration)?probe.duration:0;URL.revokeObjectURL(url);resolve(duration);};
      probe.onerror=()=>{URL.revokeObjectURL(url);resolve(0);};
      probe.src=url;
    });
  }
  async function deleteRecord(id){
    if(!state.token)return;
    const item=state.records.find((record)=>record.id===id);
    if(!item||!window.confirm("確定刪除「"+(item.title||"這段錄音")+"」？"))return;
    try{
      const response=await fetch(apiUrl("/admin/voice-memos/delete"),{method:"POST",headers:Object.assign({"Content-Type":"application/json"},tokenHeaders()),body:JSON.stringify({id})});
      const data=await response.json().catch(()=>({}));
      if(response.status===401){logout(false);throw new Error("管理者登入已過期");}
      if(!response.ok)throw new Error(data.error||"刪除失敗");
      if(state.currentId===id){audio.pause();audio.removeAttribute("src");state.currentId="";}
      if(state.selectedId===id)state.selectedId="";
      state.adminMessage="已刪除錄音";
      await loadRecords();
      renderAdmin();
    }catch(error){showStatus(error.message||"刪除失敗");}
  }
  function handleInput(event){
    if(event.target.id==="vmSearch"){state.search=event.target.value;renderList();return;}
    if(event.target.id==="vmSeek"&&state.currentId&&Number.isFinite(audio.duration)){audio.currentTime=Number(event.target.value)||0;updatePlayback();}
  }
  function handleChange(event){
    if(event.target.id==="vmAudioFile"){
      const file=event.target.files&&event.target.files[0];
      if(file){
        const title=$("#vmUploadForm [name=title]");
        if(title&&!title.value)title.value=file.name.replace(/\.[^.]+$/,"");
      }
    }
  }
  function render(root,options){
    state.root=root;
    state.apiBase=String(options&&options.apiBase||"").replace(/\/+$/,"");
    state.project=String(options&&options.project||"project");
    state.tokenKey="voice_memos_admin_"+state.project+"_v1";
    try{state.token=sessionStorage.getItem(state.tokenKey)||"";}catch(_){state.token="";}
    state.adminOpen=false;
    state.search="";
    state.category="全部";
    state.loading=true;
    state.error="";
    root.classList.add("voice-memos-window");
    render();
    loadRecords();
    if(state.token)loadAdminRecords();
  }
  function stop(){
    if(!audio.paused)audio.pause();
  }
  audio.addEventListener("timeupdate",updatePlayback);
  audio.addEventListener("loadedmetadata",updatePlayback);
  audio.addEventListener("play",updatePlayback);
  audio.addEventListener("pause",updatePlayback);
  audio.addEventListener("ended",()=>{state.currentId="";updatePlayback();renderList();renderPlayer();});
  window.VoiceMemoApp={render:render,stop:stop};
})();