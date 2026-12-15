
(()=>{
  let current;
  function close(){
    const old=current;
    if(!old)return;
    current=null;
    old.dispose?.();
    old.host.classList.remove('pm-window');
  }
  function open(env){
    close();
    const host=env.host,session=current={host};
    host.classList.add('pm-window');
    host.innerHTML='<div class="app-status-spacer" style="--edge-top:#efede8"></div><main class="pm-app" aria-label="地圖"><div class="pm-loading">正在載入地圖…</div></main><div class="app-homebar"></div>';
    const root=host.querySelector('.pm-app');
    import('./ui.js?v=2').then(ui=>{
      if(current===session&&root.isConnected)session.dispose=ui.mount(root,env);
    }).catch(error=>{
      if(current!==session)return;
      console.error('無法開啟地圖',error);
      root.innerHTML='<div class="pm-loading">地圖載入失敗，請檢查網路連線<button>重試</button></div>';
      root.querySelector('button').onclick=()=>open(env);
    });
  }
  window.PhoneMaps={open,close};
})();
