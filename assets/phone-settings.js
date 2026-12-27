// Settings is isolated from iOS. Radio switches only change the simulated phone.
(() => {
  "use strict";
  const facePath = "M5 10V8a3 3 0 0 1 3-3h2m10 0h2a3 3 0 0 1 3 3v2m0 10v2a3 3 0 0 1-3 3h-2m-10 0H8a3 3 0 0 1-3-3v-2m5.5-9.5V13m9-2.5V13m-4.3-2.5V16q0 1-1 1h-.5m-3 2q4.3 4 8.6 0";
  const tiles = (() => {
  // Each glyph is a separate image so both search and the list can reuse it.
  const blue = ["#50afff","#0088ff"], green = ["#72dd87","#34c759"];
  const gray = ["#b0b0b5","#909095"], red = ["#ff5872","#ff2852"];
  const indigo = ["#8f83ff","#6151df"];
  const path = (d,fill = "white") => '<path fill="'+fill+'" d="'+d+'"/>';
  const line = (d,w=1.6,c="white") =>
    '<path fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/>';
  const circle = (x,y,r,c="white") => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const rect = (x,y,w,h,r,c="white") =>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  const repeat = (n,fn) => Array.from({length:n},(_,i) => fn(i)).join("");
  const rotate = (deg,part) => '<g transform="rotate('+deg+' 15 15)">'+part+'</g>';
  function tile(colors,glyph,diagonal=false) {
    const stops = colors.map((color,i) => '<stop offset="'+(i===colors.length-1 ? 0.86 : i/colors.length)+'" stop-color="'+color+'"/>').join("");
    const svg = '<svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">'+
      '<defs><linearGradient id="paint" x2="'+(diagonal?1:0)+'" y2="1">'+stops+'</linearGradient></defs>'+
      rect(0,0,30,30,0,"url(#paint)")+glyph+'</svg>';
    return '<img alt="" width="30" height="30" draggable="false" src="data:image/svg+xml,'+encodeURIComponent(svg)+'">';
  }
  return {
    flight: tile(["#ffb269","#ff8d28"],
      path("M6.5 10.4h1.3l2.7 3.1 3.7-.2-3.25-7.15h1.95q.62.02.98.54l5.27 6.42h3.17q3.11.04 3.11 1.89 0 1.83-3.11 1.88h-3.17l-5.27 6.44q-.36.53-.98.53h-1.95l3.25-7.13-3.7-.22-2.7 3.1H6.5l.68-4.6Z")),
    wifi: tile(blue,
      path("M4.65 11.65a14.15 14.15 0 0 1 20.7 0l-2.27 2.34a11.06 11.06 0 0 0-16.16 0ZM8.67 15.82a8.75 8.75 0 0 1 12.66 0l-2.3 2.35a5.64 5.64 0 0 0-8.06 0ZM12.68 19.95a3.2 3.2 0 0 1 4.64 0l-1.99 2.09a.45.45 0 0 1-.66 0Z")),
    bluetooth: tile(blue,line("M9.9 9.65 20.7 19.7l-6.23 4.28V6.02L20.7 10.3 9.9 20.35",1.48)),
    cell: tile(green,
      circle(15,12.1,2.05)+line("M15 13v9.9M10.7 8.4a5.75 5.75 0 0 0-.08 7.35m8.68-7.35a5.75 5.75 0 0 1 .08 7.35M8 6a9.3 9.3 0 0 0-.1 12.04M22 6a9.3 9.3 0 0 1 .1 12.04",1.48)),
    hotspot: tile(green,
      line("M9.3 16.55a4.5 4.5 0 0 1 .14-9h5.04a4.5 4.5 0 0 1 .2 9h-1.45m7.47-3.1a4.5 4.5 0 0 1-.14 9h-5.04a4.5 4.5 0 0 1-.2-9h1.45",1.65)),
    battery: tile(green,
      '<rect x="5.25" y="10.2" width="17.95" height="9.6" rx="2.4" stroke="white" stroke-width=".95" fill="none"/>'+
      rect(6.9,11.85,14.65,6.3,1)+path("M24.7 13.23a1.9 1.9 0 0 1 0 3.54Z")),
    general: tile(gray,
      repeat(16,i=>rotate(i*22.5,rect(14.03,4.05,1.94,2.7,.46)))+
      '<circle cx="15" cy="15" r="8.6" fill="none" stroke="white" stroke-width="1.7"/>'+
      repeat(3,i=>rotate(i*120,line("M17.3 15h6",1.35)))+
      '<circle cx="15" cy="15" r="2.18" fill="none" stroke="white" stroke-width="1.4"/>'),
    display: tile(blue,
      line("m5 20.8 3.08-8.15 3.08 8.15M6.15 18h3.94",1.74)+
      line("m13.75 20.8 5.12-13.32 5.11 13.32M15.47 16.56h6.8",2.11)),
    wallpaper: tile(["#66e6e4","#15c3d6","#2e96ff"],
      repeat(12,i=>rotate(30*i,'<ellipse cx="15" cy="10.3" rx="3.45" ry="5.95" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-width=".8" stroke-opacity=".87"/>'))+circle(15,15,2.22)),
    lock: tile(indigo,
      line("M10.36 14V11a4.64 4.64 0 0 1 9.28 0v3",2.15)+rect(7.55,12.9,14.9,10.9,2.55)),
    security: tile(["#55e086","#10bb52"],line(facePath,1.8)),
    notifications: tile(red,
      path("M13.55 6.95a1.47 1.47 0 1 1 2.9 0c3.86.97 4.61 4.6 4.84 8.18.09 1.51.94 2.46 1.67 3.52.79 1.05.18 2.14-1.02 2.14H8.06c-1.2 0-1.81-1.09-1.02-2.14.73-1.06 1.58-2.01 1.67-3.52.23-3.58.98-7.21 4.84-8.18ZM12.37 22h5.26a2.7 2.7 0 0 1-5.26 0")),
    ai: tile(["#50cef5","#6f82ff","#a55aff","#fa59a6","#ff9273"],
      path("M13 7q.48 0 .6.86C14.59 13.64 15.76 14.8 21 16q1.26.25 0 .79C15.58 18 14.42 19.12 13.5 25q-.47 1.13-1 0c-.94-5.88-2.1-7-7.5-8.21q-1.28-.54 0-.79 7.12-1.45 7.4-8.14.12-.86.6-.86Z")+
      path("M21.66 4.1q.66 3.24 3.77 3.88.94.31 0 .66-3.1.54-3.77 3.96-.34.74-.66 0-.68-3.42-3.82-3.96-.95-.35 0-.66Q20.43 7.35 21 4.1q.32-.77.66 0Z"),true),
    reset: tile(["#ff7661","#ff3b30"],line("M7.55 10.45A8.45 8.45 0 1 1 6.7 16.8M7.1 5.95v5.04h5.05",2.05)),
    backup: tile(blue,line("M8 11.2V8.1A2.6 2.6 0 0 1 10.6 5.5h8.8A2.6 2.6 0 0 1 22 8.1v3.1M8 17.7v4.2a2.6 2.6 0 0 0 2.6 2.6h8.8a2.6 2.6 0 0 0 2.6-2.6v-4.2M13 21.9h4M4 14.5h22m-4-3.4 4 3.4-4 3.4",1.85)),
    apps: tile(["#aaaeb8","#818590"],
      repeat(9,i=>rect(6.22+(i%3)*6.22,6.22+Math.floor(i/3)*6.22,5.12,5.12,1.45))),
    privacy: tile(blue,
      path("M9 14.2V8.8a1.19 1.19 0 0 1 2.38 0v5.02a.43.43 0 0 0 .86 0V6.35a1.24 1.24 0 0 1 2.48 0v7.03a.42.42 0 0 0 .84 0V5.6a1.26 1.26 0 0 1 2.52 0v7.8a.42.42 0 0 0 .84 0V7.6a1.23 1.23 0 0 1 2.46 0v9.75c0 4.55-2.14 7.43-6.18 7.43-2.27 0-4.17-.81-5.7-3.11l-4.09-6.43c-.76-1.24.69-2.7 1.93-1.62l2.31 2.02Z")),
    accessibility: tile(blue,
      '<circle cx="15" cy="15" r="9.9" stroke="white" stroke-width="1.4" fill="none"/>'+
      circle(15,9.72,1.64)+line("M9.41 12.82Q15 14 20.59 12.82M15 13.63v3.24m-2.91 4.44L15 16.66l2.91 4.65",1.91)),
    sounds: tile(red,
      path("M5.4 12h2.65l4.45-3.66c.65-.51 1.37-.19 1.37.66v12c0 .85-.72 1.17-1.37.66L8.05 18H5.4a.93.93 0 0 1-.94-.95v-4.1A.93.93 0 0 1 5.4 12Z")+
      line("M16.7 12.12a4.74 4.74 0 0 1 0 5.76M19.48 9.54a8.63 8.63 0 0 1 0 10.92M22.37 7.23a12.33 12.33 0 0 1 0 15.54",1.56)),
    camera: tile(gray,
      '<path fill="white" fill-rule="evenodd" d="M5.85 11.88a2.49 2.49 0 0 1 2.5-2.52h2.1L12 7.47h6l1.55 1.89h2.1a2.49 2.49 0 0 1 2.5 2.52v8.69a2.43 2.43 0 0 1-2.5 2.38H8.35a2.43 2.43 0 0 1-2.5-2.38ZM15 11.46a4.46 4.46 0 1 0 0 8.92 4.46 4.46 0 0 0 0-8.92ZM20.8 11.2a.86.86 0 1 0 0 1.72.86.86 0 0 0 0-1.72Z"/>'+circle(15,15.92,3.31)),
    search: tile(gray,
      '<circle cx="13.1" cy="13.1" r="6.4" stroke="white" stroke-width="2.25" fill="none"/>'+line("m17.89 17.89 5.21 5.21",2.76)),
    control: tile(gray,
      rect(5.48,6.7,19.04,7.16,3.58)+circle(20.83,10.28,2.53,"#9898a0")+
      rect(5.48,16.14,19.04,7.16,3.58,"#414148")+circle(9.17,19.72,2.53)),
    focus: tile(indigo,
      path("M21.58 18.38A9.14 9.14 0 0 1 11.6 6.37c.21-.65-.16-.98-.76-.68A9.73 9.73 0 1 0 23.7 18.77c.3-.65-.1-.99-.76-.73q-.62.24-1.36.34Z")),
    home: tile(blue,
      '<rect x="7.38" y="4.55" width="15.24" height="20.9" rx="3.19" stroke="white" stroke-width="1.54" fill="none"/>'+
      repeat(9,i=>rect(9.58+(i%3)*3.81,7.45+Math.floor(i/3)*3.81,3.07,3.07,.9))+rect(9.55,20.69,10.9,2.25,1.12))
  };
})();
  const path = (d, size=24) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const chevron = '<i class="ps-chevron" aria-hidden="true"></i>';
  const back = path("M15.5 4 7.5 12l8 8");
  const close = path("m5 5 14 14M5 19 19 5");
  const lens = path("M16.5 9.8a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0ZM15.1 15l5.8 5.8",22);
  const mic = path("M9 6a3 3 0 1 1 6 0v5a3 3 0 0 1-6 0zM5.5 10.8a6.5 6.5 0 0 0 13 0M12 17.3V21m-3 0h6",21);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const icon = name => '<span class="ps-icon">'+tiles[name]+'</span>';
  const labels = {
    account:"Apple 帳號", backup:"備份與移轉", ai:"AI 模型設定", flight:"飛航模式", wifi:"Wi-Fi", bluetooth:"藍牙",
    cell:"行動服務", hotspot:"個人熱點", battery:"電池", general:"一般", about:"關於本機",
    display:"螢幕顯示與亮度", wallpaper:"背景圖片", lock:"鎖定螢幕", security:"面容 ID 與密碼", notifications:"通知",
    apps:"App", reset:"劇情初始化", profile:"LINE 個人資料", alerts:"LINE 主動訊息", time:"日期與時間"
  };
  const icons = {account:"general",about:"general",time:"general",profile:"apps",alerts:"notifications"};
  const rowIDs = {ai:"aiApiRow",lock:"lockRow",wallpaper:"wallpaperRow",reset:"storyResetRow"};
  const aliases = {
    backup:"備份 還原 移轉 轉移 匯入 匯出 下載 換機 存檔 备份 还原 恢复 转移 迁移 导入 导出 下载 换机 存档 backup restore",
    account:"我的帳號 账号 iCloud 暱稱 頭像", ai:"ai模型设定 自訂 API Key 模型设置 語音 中轉站 DeepSeek",
    flight:"飞行模式 飛航模式 airplane",wifi:"wifi 無線網路 无线局域网 WLAN",bluetooth:"蓝牙 bluetooth",
    cell:"行動數據 流量 蜂窝网络",hotspot:"热点",battery:"电池 低耗電模式",general:"通用 general",
    about:"关于本机 裝置 名稱",display:"顯示與亮度 外觀 深色模式 淺色模式 显示与亮度 夜间 暗黑 深色 浅色 跟隨系統 跟随系统 自动 light dark system",
    wallpaper:"桌布 牆紙 墙纸 壁纸 壁紙 背景图片 主畫面 wallpaper",lock:"鎖屏 锁屏 锁定屏幕",
    security:"Face ID Touch ID 臉部辨識 面容识别 人脸 面容ID与密码 改密碼 更改密碼 修改密码 变更密码 锁屏密码 鎖屏密碼 解鎖 解锁 通行密鑰 passcode",
    notifications:"LINE 訊息 消息",profile:"頭像 头像 暱稱 昵称",reset:"重置 清除 重設 剧情初始化",apps:"應用程式 软件"
  };
  const normalize = v => v.normalize("NFKC").toLowerCase().replace(/[\s-]/g,"");
  const groups = [["flight","wifi","bluetooth","cell","hotspot","battery"],["general","display","wallpaper","lock"],["notifications","security","apps"],["backup","reset"]];
  const sub = {backup:"general",about:"general",time:"general",profile:"account",alerts:"notifications"};
  const boolKeys = ["flight","wifi","bluetooth","cell","hotspot","lowPower","wifiBeforeFlight"];
  const appearanceLabels = {light:"淺色",dark:"深色",system:"跟隨系統"};
  // A change to automatic mode can leave the current color unchanged.
  function refreshAppearance(event) {
    const panel=event.currentTarget.querySelector(".ps-root");
    if(!panel)return;
    const {preference,current}=window.AppAppearance;
    const summary=panel.querySelector('[data-ps="display"] .ps-value');
    if(summary)summary.textContent=appearanceLabels[preference];
    panel.querySelectorAll(".ps-mode").forEach(button=>{
      button.setAttribute("aria-pressed",String(button.dataset.mode===current()));
    });
    panel.querySelector('[data-ps="follow-system"]')?.setAttribute("aria-checked",String(preference==="system"));
  }

  // This view owns only transient UI state. No password, file or restore
  // ticket is written to the simulated phone's settings.
  function transferPage(host,page,phone) {
    const engine=window.PhoneBackup,box=page.querySelector(".ps-backup"),heading=page.querySelector(".ps-nav h2");
    const find=selector=>box.querySelector(selector);
    const group=rows=>'<div class="ps-section">'+rows+'</div>';
    const note=message=>'<p class="ps-info">'+message+'</p>';
    const action=(id,label,style="")=>'<button type="button" data-pb="'+id+'" class="pb-button '+style+'">'+label+'</button>';
    const choice=(id,label,d)=>'<button type="button" class="ps-row" data-pb="'+id+'">'+path(d,23)+'<span>'+label+'</span>'+chevron+'</button>';
    const detail=(label,v)=>'<div class="ps-row"><span>'+esc(label)+'</span><span class="ps-value">'+esc(v)+'</span></div>';
    const field=(id,label,hint,isNew=false)=>'<label class="ps-row"><span>'+label+'</span><input type="'+(id==="line-id"?"text":"password")+'" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="'+(isNew?'new-password':'off')+'" id="pb-'+id+'" placeholder="'+hint+'" enterkeyhint="'+(id==="line-id"||id==="password"&&isNew?"next":"go")+'"></label>';
    const size=bytes=>bytes<1024?bytes+" B":bytes<1048576?Math.ceil(bytes/1024)+" KB":(bytes/1048576).toFixed(1)+" MB";
    let view="",file=null,output=null,ticket=null,shareFiles=null,busy=false,disposed=false,signIn=false;
    const modal=document.createElement("dialog");
    modal.className="pb-alert";
    modal.setAttribute("aria-labelledby","pb-alert-title");
    box.after(modal);
    function show(key,title,body){
      view=key;heading.textContent=title;
      box.innerHTML=body+'<p role="alert" class="ps-info pb-error" hidden></p>';
      page.scrollTop=0;
    }
    function warn(message){
      const label=find(".pb-error");
      label.hidden=false;label.textContent=message;
      label.scrollIntoView({block:"nearest"});
    }
    function clear(){
      if(ticket)engine?.cancel?.(ticket);
      signIn=false;
      ticket=output=shareFiles=file=null;
    }
    let previous;
    async function checkPrevious(){
      busy=true;
      show("previous","找回原來的小手機",note("正在檢查這個遊戲入口的本機存檔…"));
      try{
        previous=await window.inspectPreviousPhone();
        if(disposed)return;
        const {reason,active,summary,primary}=previous;
        const messages={
          login:"目前是訪客。請先確認原本的 LINE 帳號，別再次註冊。",
          linked:"已自動沿用註冊時的訪客手機，無需另行還原。可到「時光機」查看原本的故事線。",
          first:"目前已使用這台裝置最初的手機。請到「時光機」查看故事線和存檔。",
          other:"本機另有已綁定的資料。請使用當時的 LINE ID 和恢復碼登入原帳號。",
          multiple:"有多份可能的訪客存檔，無法確認是哪一份。已保留原狀。",
          missing:"請保留這個桌面圖示和網站資料。若曾用其他帳號，請使用原帳號登入。"
        };
        const title=reason?"沒有找到可直接切換的訪客手機":!active?"正在使用原來的訪客手機":"找到註冊前的訪客手機";
        const info=summary?group(detail("最近一筆記錄",new Date(summary.last).toLocaleString("zh-TW"))+
          detail("角色聊天與群組訊息",summary.messages+" 則")+detail("LINE 記憶",summary.memories+" 則"))+
          note("這裡只統計原故事中可辨認的 LINE 記錄。切換會開啟整份存檔。"):"";
        show("previous","找回原來的小手機",'<h3 data-previous-status>'+title+'</h3>'+info+
          (reason?note(messages[reason]):(primary?
            note("這個帳號和訪客共用同一台手機。切換會改用原本的角色記憶、人設與關係記錄。桌面與相簿維持原狀。"):
            note("兩份進度會分開保留，LINE 帳號不變。切換後可以在這裡切回來。")+
            note("原存檔裡的桌面、故事線、角色記憶、關係、相簿和其他 App 資料會一起開啟。模型 API 設定沿用目前帳號。"))+
            action("switch-phone",active?"切回原來的小手機":"返回註冊後的小手機","pb-primary"))+
          action("cancel","返回"));
      }catch(error){
        previous=null;
        if(disposed)return;
        const message=error?.phoneCheck?error.message:"暫時無法檢查本機存檔。請保留桌面圖示和網站資料，稍後再試。";
        show("previous","找回原來的小手機",'<h3 data-previous-status>檢查未完成</h3>'+
          note(esc(message))+note("這次檢查沒有切換或覆寫存檔。")+
          action("previous","重新檢查","pb-primary")+action("cancel","返回"));
      }
      finally{busy=false}
    }
    async function switchPhone(){
      if(!previous?.switchPhone)return;
      const text=previous.active?"確定這是你的訪客存檔，要切回原來的小手機嗎？":"要返回註冊後的小手機嗎？";
      if(!window.confirm(text+"\n\n兩邊的進度都會保留。遊戲會重新開啟一次。"))return;
      busy=true;
      try{await previous.switchPhone()}
      catch(e){if(!disposed)warn(e?.name==="Error"&&e.message||"切換未完成，兩份存檔都已保留。請確認裝置空間。")}
      finally{busy=false}
    }
    function main(){
      clear();
      previous=null;
      const graphic='<svg width="94" height="70" viewBox="0 0 94 70" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">'+
        '<rect x="4" y="9" width="31" height="56" rx="7" opacity=".5"/><path d="M16 15h7m-9 44h11" opacity=".5"/>'+
        '<rect x="56" y="4" width="34" height="62" rx="8" fill="currentColor" fill-opacity=".07"/><path d="M69 10h8m-6 50h5"/>'+
        '<rect x="25" y="22" width="43" height="26" rx="13" fill="var(--ps-card)" stroke="none"/><path d="M24 35h36m-9-9 9 9-9 9" stroke-width="4"/></svg>';
      show("main",labels.backup,group('<div class="pb-intro">'+graphic+'<strong>移轉 '+phone+' 的遊戲資料</strong>'+
        '<p>將這位玩家在本機的聊天紀錄、個人與共享備忘錄、照片、本機共享相簿、劇情、遊戲進度和設定存成一個加密檔案。</p></div>')+
        group(choice("previous","找回原來的小手機","M12 3a9 9 0 1 1-8 5M3 3v6h6M12 7v5l3 2"))+
        note("如果你之前建立 LINE 帳號後遺失進度，可以在這裡找回本機存檔，不需要備份檔。")+
        group(choice("export","建立備份","M12 3v12m-5-5 5 5 5-5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4")+
          choice("import","從檔案還原","M3 17V6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v2M3 18l2-8h17l-2 8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"))+
        note("換機時，在新裝置開啟 "+phone+"，點選「從檔案還原」，再選取備份檔並輸入密碼。")+
        note("沒有 LINE 恢復碼也能還原角色聊天和遊戲進度。與真人玩家的訊息和線上共享相簿，請連網登入原本的遊戲 LINE 帳號查看。"));
    }
    function create(){
      show("create","建立備份",'<h3>設定備份密碼</h3>'+group(field("password","密碼","至少 4 位，可用純數字",true)+field("repeat","確認","再輸入一次",true))+
        note("還原時需要這組密碼，忘記後無法找回。")+
        (window.StoryPhone?.previousActive?note("訪客手機備份不包含模型 API 設定與金鑰。"):
          group('<button type="button" class="ps-row ps-switch" data-pb="secrets" role="switch" aria-checked="false"><span>包含模型 API 設定與金鑰</span><i class="ps-toggle"></i></button>'))+
        note("預設不包含金鑰。若要一起備份，建議使用較長的密碼，並妥善保管檔案。")+action("create","建立加密備份","pb-primary"));
    }
    function select(){
      clear();
      show("select","從檔案還原",'<h3>備份檔案</h3><input type="file" hidden id="pb-file">'+
        group('<button type="button" class="ps-row" data-pb="choose">'+path("M3 18V6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",22)+'<span class="pb-filename">選擇備份檔</span>'+chevron+'</button>')+
        '<h3>備份密碼</h3>'+group(field("password","密碼","建立備份時的密碼",false))+
        note("請選擇自己建立的 "+phone+" 備份檔。檢查與解密都在本機進行，確認還原前不會更動資料。")+
        action("inspect","檢查備份","pb-primary"));
      find("#pb-file").onchange=event=>{
        const chosen=event.target.files[0];if(!chosen)return;
        file=chosen;
        find(".pb-filename").textContent=file.name+" · "+size(file.size);
        find(".pb-error").hidden=true;
      };
    }
    function details(summary,bytes){
      const date=new Date(summary.createdAt).toLocaleString("zh-TW",{year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
      const section=(title,counts)=>counts&&Object.keys(counts).length?
        '<h3>'+title+'</h3>'+group(Object.entries(counts).map(([name,count])=>detail(name,count.toLocaleString("zh-TW"))).join("")):"";
      return group(detail("遊戲版本",summary.phone)+detail("建立時間",date)+detail("檔案大小",size(bytes))+
        detail("模型 API 設定與金鑰",summary.includeSecrets?"已包含":"未包含"))+(summary.missing?note("有 "+summary.missing+" 個附件或相簿照片缺少原檔，這份備份無法還原這些檔案。"):"")+
        section("備忘錄",summary.notes)+
        note("合計所有故事線。生日提醒由系統產生，不列入筆數。還原後，可在「備忘錄」的「共享」查看各故事線的共享內容。")+
        section("共享相簿",summary.albums)+
        (summary.missingThumbs?note("有 "+summary.missingThumbs+" 張相簿照片缺少縮圖，原圖已備份。"):"")+
        note("與角色建立的本機相簿會一起還原。與真人玩家的線上相簿需登入原帳號查看。")+
        section("其他備份內容",summary.counts);
    }
    function ready(){
      const {blob,filename,summary}=output;
      try{
        const data={files:[new File([blob],filename,{type:blob.type||"application/octet-stream"})]};
        if(navigator.share&&navigator.canShare?.(data))shareFiles=data;
      }catch{}
      show("ready","儲存備份",'<div class="pb-ready">'+path("M4 12l5 5 11-11",23)+'<strong>備份檔已建立</strong><p>'+esc(filename)+' · '+size(blob.size)+'</p></div>'+
        action("download","下載備份檔","pb-primary")+(shareFiles?action("share","分享或儲存到「檔案」"):"")+
        note("離開前請確認檔案已儲存。換機時，可透過 AirDrop 或 iCloud 雲碟將檔案帶到新裝置。")+details(summary,blob.size));
    }
    function lineChoice(){
      show("line","LINE 帳號（選填）",'<h3>LINE 帳號</h3>'+
        group(field("line-id","LINE ID","輸入原帳號的 ID")+field("line-code","恢復碼","建立帳號時的安全碼"))+
        note("帳號恢復碼與備份密碼不同。忘記恢復碼也能跳過，角色聊天、照片和遊戲進度都能還原。")+
        action("login","驗證 LINE 帳號","pb-primary")+action("skip","跳過，僅還原本機資料")+
        note("驗證成功後，等你確認還原才會登入原帳號，讀取與其他玩家的訊息。"));
      find("#pb-line-id").value=ticket.friendCode||"";
    }
    function preview(login=false){
      signIn=login;
      const mode=signIn?"已驗證 LINE 帳號。確認還原後會登入原帳號。":ticket.currentPlayer?
        "只還原本機資料，保留目前登入的 LINE 帳號。":"只還原本機資料，不登入 LINE。";
      show("review","確認備份",(ticket.lineOptional?note(mode):"")+details(ticket.summary,file.size)+
        note("還原會以這份備份取代本機 "+phone+" 的遊戲資料。若要保留目前的進度，請先返回建立另一份備份。")+
        action("restore","還原此備份","pb-primary")+action("cancel","取消"));
    }
    function pop(title,body){
      modal.innerHTML='<strong id="pb-alert-title">'+title+'</strong>'+body;
      if(!modal.open)modal.showModal();
    }
    function confirm(){
      pop("取代目前的資料？",'<p>本機 '+phone+' 的進度與設定將被覆蓋。'+(signIn?"將登入原本的 LINE 帳號。":"")+'完成後會自動重新開啟遊戲。</p>'+
        action("dismiss","取消")+action("confirm","取代並還原","ps-danger"));
    }
    async function run(id){
      const restoring=id==="confirm",exporting=id==="create",login=id==="login";
      const password=find("#pb-password")?.value;
      if(!engine)return warn("無法載入備份功能，請重新整理後再試。");
      if(login){
        if(!find("#pb-line-id").value.trim()||!find("#pb-line-code").value.trim())
          return warn("請填寫 LINE ID 和恢復碼，或點選「跳過」。");
      }else if(!restoring){
        if(!exporting&&!file)return warn("請先選擇備份檔。");
        if(!password)return warn("請輸入備份密碼。");
        if(exporting&&password.length<4)return warn("備份密碼至少需要 4 位，可使用純數字。");
        if(exporting&&password!==find("#pb-repeat").value)return warn("兩次輸入的密碼不同，請重新確認。");
      }
      busy=true;
      find(".pb-error").hidden=true;
      document.activeElement?.blur();
      const onProgress=message=>{if(!disposed&&busy)modal.querySelector("[role=status]").textContent=message};
      try{
        pop(login?"正在驗證 LINE 帳號":restoring?"正在還原":exporting?"正在建立備份":"正在檢查備份",'<progress aria-hidden="true"></progress><p role="status">請保持此頁面開啟。</p>');
        if(login){
          const friendCode=find("#pb-line-id").value.trim(),recoveryCode=find("#pb-line-code").value.trim();
          find("#pb-line-code").value="";
          await engine.authenticate({backup:ticket,friendCode,recoveryCode});
          if(!disposed)preview(true);
          return;
        }
        if(restoring){
          await engine.restore({phone,backup:ticket,onProgress,signIn});
          ticket=null;
          location.reload();
          return;
        }
        if(exporting){
          const includeSecrets=find('[data-pb="secrets"]')?.getAttribute("aria-checked")==="true";
          output=await engine.create({phone,password,includeSecrets,onProgress});
          if(!disposed)ready();
        }else{
          ticket=await engine.inspect({phone,password,file,onProgress});
          if(!disposed)ticket.lineOptional?lineChoice():preview();
        }
      }catch(e){
        if(!disposed){
          if(restoring)select();
          warn(e?.message||"無法完成操作，請再試一次。");
        }
      }finally{
        busy=false;
        modal.close();
        if(disposed)clear();
      }
    }
    function download(){
      const url=URL.createObjectURL(output.blob);
      const link=document.createElement("a");
      link.href=url;link.download=output.filename;
      box.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    function clicked(e){
      const button=e.target.closest("[data-pb]");if(!button||busy)return;
      switch(button.dataset.pb){
        case "previous":return checkPrevious();
        case "switch-phone":return switchPhone();
        case "export":return create();
        case "import":return select();
        case "choose":return find("#pb-file").click();
        case "secrets":return button.setAttribute("aria-checked",String(button.getAttribute("aria-checked")!=="true"));
        case "create":case "inspect":case "confirm":case "login":return run(button.dataset.pb);
        case "skip":return preview();
        case "download":return download();
        case "share":return navigator.share(shareFiles).catch(e=>{if(e.name!=="AbortError"&&!disposed)warn("無法分享，請改用「下載備份檔」。")});
        case "restore":return confirm();
        case "dismiss":return modal.close();
        case "cancel":return main();
      }
    }
    function back(){
      if(busy)return true;
      if(modal.open){modal.close();return true}
      if(view==="main")return false;
      main();return true;
    }
    function key(event){
      if(event.key==="Escape"){
        event.stopImmediatePropagation();event.preventDefault();
        if(!back())page.querySelector('[data-ps="back"]').click();
      }
      if(event.key!=="Enter"||event.isComposing||busy||!box.contains(event.target)||!event.target.matches("input:not([type=file])"))return;
      event.preventDefault();
      if(view==="line"){
        if(event.target.id==="pb-line-id")find("#pb-line-code").focus();
        else run("login");
      }else if(view==="create"&&event.target.id==="pb-password")find("#pb-repeat").focus();
      else run(view==="create"?"create":"inspect");
    }
    function keyboard(){
      const field=document.activeElement,v=window.visualViewport;
      const gap=v&&box.contains(field)&&field.matches("input:not([type=file])")?Math.max(0,page.getBoundingClientRect().bottom-v.height-v.offsetTop):0;
      box.style.paddingBottom=gap+"px";
      if(gap)field.scrollIntoView({block:"nearest"});
    }
    function close(){
      if(disposed)return;
      disposed=true;observer.disconnect();window.removeEventListener("keydown",key,true);
      window.visualViewport?.removeEventListener("resize",keyboard);
      if(!busy)clear();
      modal.close();modal.remove();box.replaceChildren();
    }
    const observer=new MutationObserver(()=>{if(!box.isConnected||!host.classList.contains("visible"))close()});
    observer.observe(host,{childList:true,attributes:true,attributeFilter:["class"]});
    window.addEventListener("keydown",key,true);
    window.visualViewport?.addEventListener("resize",keyboard);
    box.addEventListener("click",clicked);
    box.addEventListener("input",()=>{find(".pb-error").hidden=true});
    modal.addEventListener("click",clicked);
    modal.addEventListener("cancel",e=>{if(busy)e.preventDefault()});
    main();
    return {back,close};
  }



  function securityPage(host,page) {
    const auth=window.PhoneSecurity, box=page.querySelector(".ps-security");
    const title=page.querySelector(".ps-nav h2"), backButton=page.querySelector('[data-ps="back"]');
    const row=(id,label)=>'<button type="button" class="ps-row" data-sec="'+id+'">'+label+'</button>';
    const note=msg=>'<p class="ps-info">'+msg+'</p>';
    const section=rows=>'<div class="ps-section">'+rows+'</div>';
    const find=s=>box.querySelector(s);
    const codeLabels={gate:"輸入鎖定螢幕密碼",old:"輸入舊密碼",new:"輸入新密碼",repeat:"確認新密碼"};
    const keys=["","", "ABC","DEF","GHI","JKL","MNO","PQRS","TUV","WXYZ"];
    const keypad='<div class="ps-pin-pad" role="group" aria-label="數字鍵盤">'+
      [1,2,3,4,5,6,7,8,9,0].map(n=>'<button type="button" data-digit="'+n+'" aria-label="'+n+'">'+n+'<small aria-hidden="true">'+keys[n]+'</small></button>').join("")+
      '<button type="button" data-sec="delete" aria-label="刪除最後一位">'+path("M21 5H9L2 12l7 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Zm-10 4 6 6m0-6-6 6",25)+'</button></div>';
    let step="",digits="",old="",pending="",size=6,busy=false,closed=false,revision=0,enrollment;
    const active=()=>!closed&&box.isConnected&&host.classList.contains("visible");
    function render(key,heading,html){
      revision++;
      step=key;
      digits="";
      busy=false;
      box.dataset.step=key;
      title.textContent=heading;
      box.innerHTML=html;
      page.scrollTop=0;
      backButton.setAttribute("aria-label",codeLabels[key]?"取消":"返回");
      title.tabIndex=-1;
      title.focus({preventScroll:true});
    }
    const alertText='<p role="alert" class="ps-info"></p>';
    function warn(message){
      const error=find("[role=alert]");
      error.textContent=message;
      const marks=find(".ps-pin-dots");
      if(marks && !matchMedia("(prefers-reduced-motion: reduce)").matches){
        marks.animate([0,9,-8,7,-4,0].map(x=>({transform:"translateX("+x+"px)"})),320);
      }
    }
    // The device checks the user. The portrait is a static guide, never a camera feed.
    function faceGuide(done){
      const tick=(offset,length)=>Array.from({length:60},(_,i)=>
        '<path transform="rotate('+(i*6+offset)+' 120 120)" d="M120 16v'+length+'"/>').join("");
      const guide='<g stroke="#fafafa" stroke-width="3.5"><path d="M14 48V33Q14 14 33 14H48M192 14H207Q226 14 226 33V48M226 192V207Q226 226 207 226H192M48 226H33Q14 226 14 207V192"/></g>'+
        '<g stroke="#dadade" stroke-width="2">'+
        '<path d="M63 185Q70 175 88 170L98 166Q102 163 102 149M177 185Q170 175 152 170L142 166Q138 163 138 149"/>'+
        '<path d="M82 107C80 96 79 82 82 72Q87 51 111 48C125 46 144 49 149 59C159 61 164 79 158 107"/>'+
        '<path d="M88 112C84 94 80 78 96 70Q111 73 138 65C150 74 154 87 152 96L151 112"/>'+
        '<path d="M88 106Q80 97 81 109C82 116 84 121 89 121Q91 136 99 144L109 153Q113 156 120 156T131 153L141 144Q149 136 151 121C156 121 158 116 159 109Q160 97 152 106"/>'+
        '<path d="M96 94Q104 90 111 94M129 94Q136 90 144 94M120 103L118 117Q117 120 122 120M109 132Q120 140 131 132M95 168Q120 186 145 168"/>'+
        '<path d="M104 102v4M136 102v4" stroke-width="3.6"/></g>';
      return '<svg class="ps-face-guide" viewBox="0 0 240 240" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
        '<g stroke="'+(done?"#30d158":"#919196")+'" stroke-width="2">'+tick(0,12)+tick(3,8)+'</g>'+
        (done?'<path class="ps-face-check" stroke="#30d158" stroke-width="10" d="M76 119l29 29 60-62"/>':guide)+'</svg>';
    }
    function main(success=""){
      old=pending="";
      const on=auth.enabled(), configured=auth.configured();
      const toggle='<button type="button" class="ps-row ps-switch" role="switch" aria-checked="'+on+'" '+
        (configured?'data-sec="'+(on?"disable":"resume")+'"':'disabled')+'><span>解鎖 iPhone</span><i class="ps-toggle"></i></button>';
      render("main",labels.security,
        section('<div class="ps-face-header">'+icon("security")+'<strong>面容 ID 與密碼</strong><p>使用面容 ID 解鎖，或輸入鎖定螢幕密碼。</p>'+
          '<button type="button" data-sec="privacy" aria-expanded="false">關於面容 ID 與隱私權⋯</button>'+
          '<p class="ps-face-privacy" hidden>驗證由裝置完成，遊戲不會取用相機、臉部資料、指紋或裝置密碼。更換裝置時請重新設定。</p></div>')+
        '<h3>使用面容 ID 來執行以下操作</h3>'+section(toggle)+
        (configured?note(on?"在鎖定畫面向上滑動即可驗證身分。":"目前使用鎖定螢幕密碼解鎖。"):"")+
        section(configured?row("reset","重置面容 ID"):row("enable","設定面容 ID"))+
        note(configured?"重置只會解除這部遊戲手機與通行密鑰的連結。":"透過通行密鑰驗證身分。實際驗證方式由裝置決定。")+
        section(row("change","更改密碼"))+note("鎖定螢幕密碼與 LINE 安全碼、備份密碼分開設定。")+
        alertText+'<div class="ps-sec-status" role="status"></div>');
      if(success)find('[role="status"]').innerHTML=path("M5 12l4 4 10-10",19)+esc(success);
    }
    function setup(success){
      const heading=success?"已設定面容 ID":"如何設定面容 ID";
      const copy=success?"現在可以在鎖定畫面向上滑動，使用通行密鑰解鎖。":"點一下「開始使用」，在系統視窗中建立通行密鑰，並依照裝置提示驗證身分。";
      render(success?"complete":"intro",heading,
        '<div class="ps-face-setup">'+
        (success?"":'<button type="button" data-sec="cancel">取消</button>')+
        '<div class="ps-face-content">'+faceGuide(success)+'<h2 tabindex="-1">'+heading+'</h2><p>'+copy+'</p></div>'+
        '<div class="ps-face-foot">'+alertText+
        (success?'<button type="button" class="ps-enroll" data-sec="done">完成</button>':
          '<p>裝置可使用面容 ID、Touch ID 或裝置密碼。<br>遊戲不會掃描或儲存你的臉部資料。</p>'+
          '<button type="button" class="ps-enroll" data-sec="enroll" disabled>正在檢查裝置⋯</button>')+
        '</div></div>');
      find("h2").focus({preventScroll:true});
      if(success)return;
      const rev=revision;
      Promise.resolve().then(()=>auth.available()).catch(()=>false).then(ok=>{
        if(!active()||rev!==revision)return;
        const button=find(".ps-enroll");
        button.disabled=!ok;
        button.textContent=ok?"開始使用":"無法設定面容 ID";
        if(!ok)warn("目前的裝置或瀏覽器不支援通行密鑰。你仍可使用遊戲密碼解鎖。");
      });
    }
    function reset(){
      render("reset","重置面容 ID",'<div class="ps-face-header">'+icon("security")+
        '<strong>重置面容 ID？</strong><p>這部遊戲手機將改用鎖定螢幕密碼解鎖。裝置上的面容 ID 和已儲存的通行密鑰都會保留。</p></div>'+
        section(row("confirm-reset","重置面容 ID")+row("cancel","取消"))+alertText);
    }
    async function enroll(){
      const rev=revision;
      const button=find(".ps-enroll");
      const controller=enrollment=new AbortController();
      busy=button.disabled=true;
      button.textContent="等待系統驗證⋯";
      find("[role=alert]").textContent="";
      try{
        const done=await auth.enable(controller.signal);
        if(!active()||rev!==revision)return;
        if(done && auth.enabled())setup(true);
        else throw Error("未完成設定，請再試一次。");
      }catch(e){
        if(!active()||rev!==revision)return;
        busy=button.disabled=false;
        button.textContent="再試一次";
        warn(e?.message||"未完成設定，請再試一次。");
      }finally{if(controller===enrollment)enrollment=null}
    }
    const length=()=>step==="new"||step==="repeat"?size:auth.length();
    function dots(){
      const group=find(".ps-pin-dots");
      group.setAttribute("aria-label","已輸入 "+digits.length+" 位，共 "+length()+" 位");
      [...group.children].forEach((el,i)=>el.classList.toggle("ps-filled",i<digits.length));
      find('[data-sec="delete"]').disabled=!digits;
    }
    function pin(next){
      const hint=next==="new"?"請勿使用真實手機或銀行的密碼。":next==="repeat"?"再次輸入剛才設定的 "+size+" 位數密碼。":"請輸入目前的遊戲密碼。";
      step=next;
      render(next,next==="gate"?"輸入密碼":"更改密碼",
        '<div class="ps-pin-copy"><strong>'+codeLabels[next]+'</strong>'+note(hint)+
        '<div class="ps-pin-dots" aria-live="polite" role="img">'+'<i></i>'.repeat(length())+'</div>'+alertText+
        (next==="new"?'<button type="button" data-sec="options">密碼選項</button>':'')+'</div>'+keypad);
      dots();
    }
    function options(){
      render("options","密碼選項",section([6,4].map(n=>row(n,n+" 位數密碼"+(n===size?path("M4 12l5 5 11-11",20):""))).join(""))+
        note("選擇新密碼的位數。"));
    }
    async function digit(n){
      if(busy||!codeLabels[step]||digits.length>=length())return;
      find("[role=alert]").textContent="";
      digits+=n;dots();
      if(digits.length!==length())return;
      if(step==="new"){pending=digits;pin("repeat");return}
      if(step==="repeat"&&digits!==pending){
        pending="";pin("new");warn("兩次密碼不相同，請重新設定。");return;
      }
      const rev=revision;
      busy=true;
      try{
        if(step==="repeat"){
          const saved=await auth.change(old,pending);
          if(!active()||revision!==rev)return;
          main(saved?"已更改密碼":"");
          if(!saved)warn("無法更改密碼，請再試一次。");
          return;
        }
        const ok=await auth.verify(digits);
        if(!active()||revision!==rev)return;
        if(!ok){
          busy=false;digits="";dots();warn("密碼錯誤，請再試一次。");return;
        }
        if(step==="gate")main();
        else{old=digits;size=6;pin("new")}
      }catch(e){
        if(!active()||revision!==rev)return;
        if(step==="repeat")main();
        else{busy=false;digits="";dots()}
        warn(e?.message||"無法驗證密碼，請再試一次。");
      }
    }
    function erase(){
      if(!busy&&digits){digits=digits.slice(0,-1);dots()}
    }
    function click(e){
      const b=e.target.closest("button");
      if(!b||b.disabled||!active())return;
      if(b.dataset.sec==="cancel"){enrollment?.abort();main();return}
      if(busy)return;
      if(b.dataset.digit)return digit(b.dataset.digit);
      switch(b.dataset.sec){
        case "change":return pin("old");
        case "privacy":{
          const text=find(".ps-face-privacy");
          text.hidden=!text.hidden;
          b.setAttribute("aria-expanded",String(!text.hidden));
          return;
        }
        case "enable":return setup(false);
        case "done":return main();
        case "reset":return reset();
        case "resume":case "disable":
          try{auth.pause(b.dataset.sec==="disable");main()}
          catch(e){warn(e?.message||"無法更改解鎖設定。")}
          return;
        case "confirm-reset":
          try{auth.disable();main("已重置面容 ID")}
          catch(e){warn(e?.message||"無法重置面容 ID。")}
          return;
        case "enroll":return enroll();
        case "delete":return erase();
        case "options":return options();
        case "4":case "6":size=Number(b.dataset.sec);return pin("new");
      }
    }
    function key(e){
      if(!active()||e.isComposing||e.metaKey||e.altKey||e.ctrlKey)return;
      if(e.key==="Escape")backButton.click();
      else if(codeLabels[step]&&/^[0-9]$/.test(e.key)){if(!e.repeat)digit(e.key)}
      else if(codeLabels[step]&&e.key==="Backspace")erase();
      else return;
      e.preventDefault();e.stopImmediatePropagation();
    }
    function back(){
      if(step==="main"||step==="gate")return false;
      if(step==="repeat"&&busy)return true;
      if(step==="options"){pin("new");return true}
      enrollment?.abort();
      main();return true;
    }
    function close(){
      if(closed)return;
      closed=true;
      enrollment?.abort();
      old=pending=digits="";
      observer.disconnect();
      window.removeEventListener("keydown",key,true);
      window.removeEventListener("pagehide",close);
      box.removeEventListener("click",click);
      box.replaceChildren();
    }
    const observer=new MutationObserver(()=>{if(!active())close()});
    observer.observe(host,{childList:true,attributes:true,attributeFilter:["class","data-app"]});
    window.addEventListener("keydown",key,true);
    window.addEventListener("pagehide",close);
    box.addEventListener("click",click);
    if(auth)pin("gate");
    else render("gate",labels.security,note("無法載入鎖定螢幕設定，請重新整理。"));
    return {back,close};
  }

  function mount(host, env) {
    const appearance=window.AppAppearance;
    host.addEventListener("appearancechange",refreshAppearance);
    const key="phone-settings-"+env.phone+"-v1";
    const state={flight:false,wifi:true,bluetooth:true,cell:true,hotspot:false,lowPower:false,wifiBeforeFlight:true};
    try {
      const saved=JSON.parse(env.store.getItem(key));
      for(const k of boolKeys) if(typeof saved?.[k]==="boolean")state[k]=saved[k];
    } catch {}
    const title=esc(env.name || "玩家");
    const avatar = /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(env.avatar || "")
      ? '<img alt="" src="'+env.avatar+'">' : '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="21" r="11.5" fill="white"/><path fill="white" d="M9 49C11 33 49 33 51 49Q30 65 9 49Z"/></svg>';
    const item = (id,content,cls="",attrs="") => '<button type="button" class="ps-row '+cls+'" data-ps="'+id+'" '+attrs+'>'+content+'</button>';
    const pack = (inner,cls="") => '<div class="ps-section '+cls+'">'+inner+'</div>';
    const text = content => '<p class="ps-info">'+content+'</p>';
    const value = label => '<span class="ps-value">'+label+'</span>';
    const on = b => b ? "開啟" : "關閉";
    const radio = id => state[id] && (id==="wifi" || !state.flight);
    const summaries = {
      display:()=>appearanceLabels[appearance.preference],
      wifi:()=>radio("wifi")?"HomeNet":"關閉",bluetooth:()=>on(state.bluetooth),
      hotspot:()=>on(radio("cell")&&state.hotspot),ai:()=>env.configured?"已設定":"尚未設定"
    };
    const toggle = (id,label,image="") => item("toggle-"+id,image+'<span>'+label+'</span><i class="ps-toggle"></i>',"ps-switch",
      'role="switch" aria-checked="'+state[id]+'" aria-label="'+label+'"');
    function row(id) {
      if(id==="flight")return toggle("flight",labels.flight,icon(id));
      const identifier=rowIDs[id]?'id="'+rowIDs[id]+'"':"";
      const disabled=(id==="hotspot"&&!radio("cell"))||(id==="cell"&&state.flight);
      return item(id,(id==="ai"?"":icon(icons[id]||id))+'<span class="ps-name">'+labels[id]+'</span>'+
        (summaries[id]?value(summaries[id]()):"")+chevron,id==="reset"?"ps-danger":"",identifier+(disabled?' disabled':""));
    }
    const menu = () => '<h1>設定</h1>'+pack(item("account",'<span class="ps-avatar">'+avatar+'</span><span class="ps-identity"><b>'+title+
      '</b><small>Apple 帳號、iCloud+ 和其他內容</small></span>'+chevron,"ps-account"))+pack(row("ai"))+
      groups.map(group=>pack(group.map(row).join(""))).join("");
    const info = (label,v) => '<div class="ps-row"><span>'+label+'</span>'+value(v)+'</div>';
    const connectionNote=text("此設定不會更改裝置的網路連線。");
    const pages = {
      account:()=>'<div class="ps-person"><span class="ps-avatar">'+avatar+'</span><b>'+title+'</b></div>'+pack(row("profile"))+pack(row("about")),
      wifi:()=>pack(toggle("wifi","Wi-Fi")+(radio("wifi")?'<div class="ps-row ps-network">'+path("M4 12l5 5 11-11",20)+'HomeNet'+icon("wifi")+'</div>':""))+connectionNote,
      bluetooth:()=>pack(toggle("bluetooth",labels.bluetooth))+connectionNote,
      cell:()=>pack(toggle("cell","行動數據")+row("hotspot"))+connectionNote,
      hotspot:()=>pack(toggle("hotspot","允許其他人加入"))+connectionNote,
      battery:()=>pack(toggle("lowPower","低耗電模式"))+text("此設定不會調整裝置亮度或限制背景活動。"),
      general:()=>pack(row("about"))+pack(row("time"))+pack(row("backup")+row("reset")),
      backup:()=>'<section class="ps-backup"></section>',
      security:()=>'<section class="ps-security"></section>',
      about:()=>pack(info("名稱",title+" 的 iPhone")+info("機型名稱","iPhone · "+env.phone)+info("語言","繁體中文")),
      time:()=>pack(info("自動設定","開啟")+info("時區",esc(Intl.DateTimeFormat().resolvedOptions().timeZone||"裝置時區"))),
      display:()=>'<h3>外觀</h3>'+pack(
        '<div class="ps-palettes" role="group" aria-label="外觀">'+["light","dark"].map(mode=>
          '<button type="button" class="ps-mode" data-mode="'+mode+'" aria-pressed="'+(appearance.current()===mode)+'">'+
          '<div aria-hidden="true"><i></i><i></i><i></i></div>'+appearanceLabels[mode]+
          '<span aria-hidden="true">'+path("M4 12l5 5 11-11",16)+'</span></button>'
        ).join("")+'</div>'+item("follow-system",'<span>跟隨系統</span><i class="ps-toggle"></i>',
          "ps-switch",'role="switch" aria-checked="'+(appearance.preference==="system")+'"')
      )+text("開啟後，App 會跟著 iPhone 切換外觀。點選淺色或深色即可固定外觀。"),
      notifications:()=>pack(row("alerts")),
      apps:()=>pack(env.apps.map((app,i)=>item("app-"+i,'<span class="ps-app-icon">'+env.art(app)+'</span><span class="ps-name">'+esc(app.name)+'</span>'+chevron)).join(""))
    };
    const actions={ai:env.ai,lock:env.lock,reset:env.reset,wallpaper:env.wallpaper,profile:env.profile,alerts:env.alerts};
    host.innerHTML='<div class="app-status-spacer"></div><main class="ps-root"><div class="ps-page" tabindex="-1"></div>'+
      '<div class="ps-title" aria-hidden="true">設定</div><div class="ps-items" hidden></div>'+
      '<div class="ps-find"><label>'+lens+'<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="搜尋設定" placeholder="搜尋"></label>'+
      '<button class="ps-mic" type="button" aria-label="聽寫提示">'+mic+'</button><button type="button" class="ps-clear" hidden aria-label="清除搜尋">'+close+'</button>'+
      '<button class="ps-cancel" aria-label="取消搜尋" hidden>'+close+'</button></div></main>'+
      '<div class="app-homebar" role="button" aria-label="回到主畫面"></div>';
    const root=host.querySelector(".ps-root"),q=s=>root.querySelector(s);
    const page=q(".ps-page"),results=q(".ps-items"),input=q("input"),find=q(".ps-find"),bar=q(".ps-title");
    const history=[];
    let current="", previousScroll=0, detailPage;
    const search = () => root.classList.contains("ps-searching");
    function restoreKeyboard(){
      root.style.removeProperty("--keyboard");
      window.visualViewport?.removeEventListener("resize",adjust);
      window.visualViewport?.removeEventListener("scroll",adjust);
    }
    function adjust(){
      if(!root.isConnected||!host.classList.contains("visible")||!search())return restoreKeyboard();
      const v=window.visualViewport;
      const gap=v?Math.max(0,root.getBoundingClientRect().bottom-v.height-v.offsetTop):0;
      root.style.setProperty("--keyboard",gap>80?gap+"px":"0px");
      root.classList.toggle("ps-keyboard",gap>80);
    }
    function updateTitle(){
      bar.classList.toggle("ps-show",page.scrollTop>55);
    }
    function paint(pos=0){
      detailPage?.close();detailPage=null;
      page.innerHTML=current?'<div class="ps-nav"><button aria-label="返回" data-ps="back">'+back+'</button><h2>'+labels[current]+'</h2></div>'+pages[current]():menu();
      if(current==="backup")detailPage=transferPage(host,page,env.phone);
      if(current==="security")detailPage=securityPage(host,page);
      bar.hidden=!!current;
      find.hidden=!!current;
      page.scrollTop=pos;
      updateTitle();
    }
    function list(){
      const term=normalize(input.value);
      q(".ps-clear").hidden=!input.value;q(".ps-mic").hidden=!!input.value;
      const entries=Object.keys(labels).filter(id=>(!term||normalize(labels[id]+" "+(aliases[id]||"")+" "+(id==="account"?env.name:"")).includes(term)));
      results.innerHTML=entries.length?pack(entries.map(id=>{
        const name=id==="account"?title:labels[id];
        return item(id,icon(icons[id]||id)+'<span><b>'+name+'</b><small>'+(sub[id]?labels[sub[id]]:id==="account"?labels.account:"設定")+'</small></span>',"ps-result");
      }).join("")):'<p class="ps-none">找不到相關設定</p>';
      results.scrollTop=0;
    }
    function begin(){
      if(search())return;
      previousScroll=page.scrollTop;
      root.classList.add("ps-searching");
      page.hidden=bar.hidden=false;
      page.inert=true;
      results.hidden=false;
      q(".ps-cancel").hidden=false;
      list();
    }
    function finish(){
      if(!search())return;
      input.blur();input.value="";
      root.classList.remove("ps-searching","ps-keyboard");
      restoreKeyboard();
      page.inert=false;
      q(".ps-cancel").hidden=results.hidden=q(".ps-clear").hidden=true;
      q(".ps-mic").hidden=false;
      results.replaceChildren();
      page.scrollTop=previousScroll;
    }
    function chooseAppearance(mode){
      if(!appearance.setPreference(mode))env.toast("無法儲存外觀，這次開啟期間仍會套用");
    }
    function activate(id){
      if(id==="follow-system"){
        chooseAppearance(appearance.preference==="system"?appearance.current():"system");
        return;
      }
      if(id==="back"){
        if(detailPage?.back())return;
        const entry=history.pop();
        if(entry){current=entry.id;paint(entry.pos)}
        return;
      }
      if(id==="flight"){finish();id="toggle-flight"}
      if(id.startsWith("toggle-")){
        const prop=id.slice(7);
        if(!boolKeys.includes(prop))return;
        state[prop]=!state[prop];
        if(prop==="flight"){
          if(state.flight){state.wifiBeforeFlight=state.wifi;state.wifi=false}
          else state.wifi=state.wifi||state.wifiBeforeFlight;
        }
        if(!radio("cell"))state.hotspot=false;
        try{env.store.setItem(key,JSON.stringify(state))}catch{}
        const pos=page.scrollTop;
        paint(pos);
        page.querySelector('[data-ps="'+id+'"]')?.focus({preventScroll:true});
        return;
      }
      if(id.startsWith("app-")){
        const app=env.apps[Number(id.slice(4))];if(app)env.open(app.id);
        return;
      }
      finish();
      if(actions[id]){actions[id]();return}
      if(id==="hotspot"&&!radio("cell")){env.toast("請先開啟行動服務");return}
      if(!pages[id])return;
      history.push({id:current,pos:page.scrollTop});current=id;paint();
    }
    page.addEventListener("scroll",updateTitle,{passive:true});
    input.addEventListener("focus",()=>{
      begin();adjust();
      window.visualViewport?.addEventListener("resize",adjust);
      window.visualViewport?.addEventListener("scroll",adjust);
    });
    input.addEventListener("blur",()=>{restoreKeyboard();root.classList.remove("ps-keyboard")});
    input.addEventListener("input",list);
    input.addEventListener("keydown",event=>{
      if(event.isComposing)return;
      if(event.key==="Escape")finish();
      if(event.key==="Enter")input.blur();
    });
    root.addEventListener("click",event=>{
      const btn=event.target.closest("button");if(!btn||btn.disabled)return;
      if(btn.classList.contains("ps-cancel"))finish();
      if(btn.classList.contains("ps-clear")){input.value="";list();input.focus()}
      if(btn.classList.contains("ps-mic")){input.focus();env.toast("點一下鍵盤上的麥克風即可聽寫")}
      if(btn.dataset.mode)chooseAppearance(btn.dataset.mode);
      if(btn.dataset.ps)activate(btn.dataset.ps);
    });
    paint();
  }
  window.PhoneSettings={mount};
})();
