/* The clock keeps absolute deadlines. A view may be closed or suspended at any time. */
(() => {
'use strict';
const pad=n=>String(n).padStart(2,'0');
const stamp=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const id=()=>crypto.randomUUID();
const num=v=>Number.isFinite(+v)&&+v>0?+v:0;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sounds=[
  ['曙光',[523,659,784,1047]],['漣漪',[1047,784,523,784,1047]],['晨鐘',[587,880,1175]],
  ['節拍',[784,784,0,784,784]],['星光',[880,1318,1175,1568,1318]],['輕柔',[392,494,587,494]],['無',[]]
];
const soundKey=i=>sounds[i]?Number(i):0;
const localZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
const validZone=z=>{try{new Intl.DateTimeFormat('en',{timeZone:z});return typeof z==='string'&&!!z}catch{return false}};
const timeOK=t=>typeof t==='string'&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(t);
function duration(ms,fine=false){
  const value=Math.max(0,ms),t=fine?Math.floor(value/1000):Math.ceil(value/1000),h=Math.floor(t/3600);
  return (h?pad(h)+':':'')+pad(Math.floor(t/60)%60)+':'+pad(t%60)+(fine?'.'+pad(Math.floor(value/10)%100):'');
}
function units(ms){
  const total=Math.ceil(ms/1000),h=Math.floor(total/3600),m=Math.floor(total/60)%60,s=total%60;
  return [h?h+' 小時':'',m?m+' 分鐘':'',s?s+' 秒':''].filter(Boolean).join(' ')||'0 秒';
}
function nextAt(a,now=Date.now()){
  const [h,m]=a.time.split(':').map(Number),today=new Date(now);
  for(let n=0;n<=7;n++){
    const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+n,h,m,0,0);
    if(+d>now&&(!a.days.length||a.days.includes(d.getDay())))return +d;
  }
  return 0;
}
function alarm(value={}){
  const days=Array.isArray(value.days)?[...new Set(value.days.filter(d=>Number.isInteger(d)&&d>=0&&d<=6))].sort():[];
  return {id:value.id||id(),time:timeOK(value.time)?value.time:'07:00',enabled:value.enabled!==false,
    label:String(value.label||'').slice(0,80),days,sound:soundKey(value.sound),snooze:value.snooze!==false,
    delay:Math.min(15,Math.max(1,Math.floor(num(value.delay)||9))),nap:num(value.nap),
    sleep:!!value.sleep,bed:timeOK(value.bed)?value.bed:'23:00',at:num(value.at)};
}
const left=t=>t.end?Math.max(0,t.end-Date.now()):t.remaining;
const elapsed=s=>s.elapsed+(s.since?Math.max(0,Date.now()-s.since):0);
const timer=value=>({id:value.id||id(),length:num(value.length),label:String(value.label||'').slice(0,80),
  sound:soundKey(value.sound),end:num(value.end),remaining:num(value.remaining)});
const city=(zone,name='')=>({id:id(),zone,name});
function decode(data){
  const safe=k=>Array.isArray(data?.[k])?data[k].filter(Boolean):[];
  const now=Date.now(),local=localZone();
  let cities;
  if(Array.isArray(data?.cities)){
    cities=data.cities.filter(c=>c&&(c.zone==='local'||validZone(c.zone))).map(c=>({id:c.id||id(),zone:c.zone,name:String(c.name||'')}));
  }else{
    const zones=data?safe('zones'):['Asia/Taipei','Asia/Tokyo','Europe/London','America/New_York'];
    cities=[city('local'),...Array.from(new Set(zones)).filter(z=>validZone(z)&&z!==local).map(z=>city(z))];
  }
  const alarms=safe('alarms').map(a=>alarm(a)),timers=safe('timers').map(timer).filter(t=>t.length&&(t.end||t.remaining));
  for(const a of alarms)if(a.enabled&&!a.at)a.at=nextAt(a,now);
  if(!Array.isArray(data?.timers)&&(num(data?.end)||num(data?.remaining))){
    const length=Math.max(num(data.timerLength),num(data.remaining),num(data.end)-now,1000);
    timers.push(timer({length,end:data.end,remaining:data.remaining}));
  }
  return {version:2,tab:[0,1,2,3].includes(data?.tab)?data.tab:0,cities,alarms,timers,zone:local,
    recent:safe('recent').map(timer).filter(t=>t.length).slice(0,15),length:Math.min(86399000,num(data?.length)||60000),
    tone:soundKey(data?.tone),elapsed:num(data?.elapsed),since:num(data?.since),analog:!!data?.analog,
    laps:safe('laps').filter(v=>Number.isFinite(v)&&v>0),alerts:safe('alerts').filter(e=>e.at>now-3600000)};
}
function start({key,screen,lockScreen,haptic,toast}){
  let raw=null,error=false;
  try{raw=JSON.parse(localStorage.getItem(key))}catch{error=true}
  const s=decode(raw);
  let view=null,wake,liveTick,ctx,gain,ringLoop,ringId='',liveId='',visibleZone=s.zone;
  const alert=document.createElement('aside'),live=document.createElement('div');
  alert.className='tc-notice';alert.setAttribute('role','alertdialog');alert.setAttribute('aria-label','時鐘提醒');alert.hidden=true;
  live.className='tc-live';live.dataset.notification='clock';live.hidden=true;
  screen.append(alert);lockScreen.append(live);
  function unlock(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ctx??=new Audio();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{}
  }
  function hush(){
    if(gain){try{gain.disconnect()}catch{}gain=null}
  }
  function tone(k){
    hush();
    const notes=sounds[soundKey(k)][1];
    if(!ctx||!notes.length)return;
    try{
      const bus=ctx.createGain();bus.connect(ctx.destination);gain=bus;
      const t0=ctx.currentTime+.015;
      notes.forEach((hz,i)=>{
        if(!hz)return;
        const o=ctx.createOscillator(),g=ctx.createGain(),at=t0+i*(k===3 ? .135 : .235);
        o.type=k===3?'triangle':'sine';o.frequency.value=hz;
        g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(k===5 ? .045 : .095,at+.018);
        g.gain.exponentialRampToValueAtTime(.0001,at+(k===3 ? .118 : .48));
        o.connect(g);g.connect(bus);o.onended=()=>{o.disconnect();g.disconnect()};o.start(at);o.stop(at+.55);
      });
    }catch{}
  }
  function mark(){
    try{localStorage.setItem(key,JSON.stringify(s));error=false}
    catch{error=true;toast('時鐘設定無法儲存，請確認可用空間')}
  }
  function signal(){
    clearInterval(ringLoop);ringLoop=null;
    const e=s.alerts[0];
    if(!e||document.hidden||Date.now()-e.at>90000){hush();return}
    tone(e.sound);
    if(sounds[soundKey(e.sound)][1].length){
      try{navigator.vibrate?.([150,90,140])}catch{}
      ringLoop=setInterval(()=>{
        if(!s.alerts.length||document.hidden||Date.now()-e.at>90000){clearInterval(ringLoop);hush();return}
        tone(e.sound);
      },2300);
    }
  }
  function showAlert(){
    const e=s.alerts[0];
    if(!e){
      if(ringId){clearInterval(ringLoop);hush();try{navigator.vibrate?.(0)}catch{}}
      alert.hidden=true;alert.replaceChildren();ringId='';return;
    }
    if(ringId===e.id){
      const count=alert.querySelector('.tc-queue');
      if(count)count.textContent=s.alerts.length>1?'（'+s.alerts.length+'）':'';
      return;
    }
    ringId=e.id;alert.hidden=false;
    const timer=e.kind==='timer',main=timer?'重複':e.item.snooze?'稍後提醒':'';
    const caption=timer?units(e.item.length):e.item.time;
    alert.innerHTML='<div class="tc-notice-body"><i>'+window.PhoneClock.icon(timer?'timer':'alarm',30)+'</i><div><small>'+
      (timer?'計時器':'鬧鐘')+' · '+esc(caption)+'<span class="tc-queue">'+(s.alerts.length>1?'（'+s.alerts.length+'）':'')+'</span>'+
      '</small><b>'+esc(e.item.label||(timer?'計時結束':e.item.sleep?'起床':'鬧鐘'))+'</b></div></div><div class="tc-notice-buttons">'+
      (main?'<button type="button" data-response="again">'+main+'</button>':'')+
      '<button type="button" data-response="stop">停止</button></div>';
    signal();
  }
  function answer(again){
    const e=s.alerts.shift();if(!e)return;
    if(again){
      if(e.kind==='timer')begin(e.item);
      else{
        const a=s.alarms.find(x=>x.id===e.item.id);
        if(a&&a.snooze){a.nap=Date.now()+a.delay*60000;unlock()}
      }
    }
    haptic(8);commit();view?.changed();
  }
  alert.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)answer(b.dataset.response==='again')});
  function lockActivity(){
    clearTimeout(liveTick);
    const chosen=s.timers.find(t=>t.end)||s.timers[0];
    const nap=s.alarms.filter(a=>a.nap).sort((a,b)=>a.nap-b.nap)[0];
    if(document.hidden||!chosen&&!nap||s.alerts.length){live.hidden=true;liveId='';return}
    const ident=chosen?chosen.id+':'+!!chosen.end:nap.id+':nap';
    if(liveId!==ident){
      liveId=ident;live.hidden=false;
      live.innerHTML='<span><small>'+(chosen?'計時器':'稍後提醒')+'</small><b></b></span>'+
        (chosen?'<button data-live="toggle" aria-label="'+(chosen.end?'暫停':'繼續')+'">'+window.PhoneClock.icon(chosen.end?'pause':'play',22)+'</button>':'')+
        '<button data-live="cancel" aria-label="停止">'+window.PhoneClock.icon('close',19)+'</button>';
      live.onclick=e=>{
        const b=e.target.closest('button');if(!b)return;e.stopPropagation();
        if(chosen)timerAction(chosen.id,b.dataset.live);else nap.nap=0;
        commit();view?.changed();
      };
    }
    const remaining=chosen?left(chosen):Math.max(0,nap.nap-Date.now());
    live.querySelector('b').textContent=duration(remaining);
    if(chosen?.end||!chosen)liveTick=setTimeout(lockActivity,Math.max(60,remaining%1000+12));
  }
  // Schedule the next transition even when Clock isn't the foreground game app.
  function schedule(){
    clearTimeout(wake);
    const waits=[...s.alarms.flatMap(a=>[a.enabled?a.at:0,a.nap]),...s.timers.map(t=>t.end)].filter(Boolean);
    if(!waits.length)return;
    wake=setTimeout(check,Math.min(60000,Math.max(5,Math.min(...waits)-Date.now())));
  }
  function commit(){
    mark();schedule();showAlert();lockActivity();
  }
  function check(){
    const now=Date.now(),zone=localZone();let changed=false;
    if(zone!==visibleZone){
      visibleZone=zone;s.zone=zone;
      for(const a of s.alarms)if(a.enabled)a.at=nextAt(a,now);
      changed=true;
    }
    const add=(kind,item,at)=>{
      s.alerts.push({id:id(),kind,item:{...item},at,sound:item.sound});
    };
    for(const t of s.timers.slice())if(t.end&&t.end<=now){
      add('timer',t,t.end);s.timers.splice(s.timers.indexOf(t),1);changed=true;
    }
    for(const a of s.alarms){
      const normal=a.enabled&&a.at<=now,nap=a.nap&&a.nap<=now;
      if(!normal&&!nap)continue;
      const at=normal?a.at:a.nap;
      if(!a.days.length||now-at<3600000)add('alarm',a,at);
      a.nap=0;
      if(normal){a.enabled=!!a.days.length;a.at=a.enabled?nextAt(a,now):0}
      changed=true;
    }
    if(changed){commit();view?.changed()}else schedule();
  }
  function arm(a,on){
    if(on)unlock();
    a.enabled=on;a.nap=0;a.at=on?nextAt(a):0;
  }
  function begin(value){
    if(!value.length)return;
    unlock();
    const t=timer({...value,id:id(),end:Date.now()+value.length,remaining:0});
    s.timers.unshift(t);s.length=t.length;s.tone=t.sound;
    const match=x=>x.length===t.length&&x.label===t.label&&x.sound===t.sound;
    s.recent=[{...t,id:id(),end:0},...s.recent.filter(x=>!match(x))].slice(0,15);
    return t;
  }
  function timerAction(k,action){
    const t=s.timers.find(t=>t.id===k);if(!t)return;
    if(action==='cancel')s.timers.splice(s.timers.indexOf(t),1);
    else if(t.end){t.remaining=left(t);if(!t.remaining){check();return}t.end=0}
    else{unlock();t.end=Date.now()+t.remaining;t.remaining=0}
  }
  function unmount(){if(view){view.destroy();view=null;if(!ringId)hush()}}
  function mount(app){
    unmount();check();
    if(error)toast('無法讀取時鐘的本機資料');
    view=window.PhoneClock.open(app,{s,id,esc,stamp,pad,duration,units,nextAt,elapsed,left,alarm,localZone,sounds,arm,
      timerAction,begin,commit,check,preview:k=>{unlock();tone(k)},hush:()=>{if(!ringId)hush()},toast,haptic});
  }
  function resume(){
    if(document.hidden){clearInterval(ringLoop);hush();clearTimeout(liveTick);return}
    const prev=ringId;check();showAlert();lockActivity();if(prev&&ringId===prev)signal();view?.resume();
  }
  window.addEventListener('pageshow',resume);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('storage',e=>{
    if(e.key!==key||!e.newValue)return;
    try{
      const state=decode(JSON.parse(e.newValue));Object.assign(s,state);
      liveId='';schedule();showAlert();lockActivity();view?.changed();
    }catch{}
  });
  document.addEventListener('pointerup',()=>{
    if((s.alarms.some(a=>a.enabled||a.nap)||s.timers.length||ringId)&&ctx?.state!=='running')unlock();
  },{passive:true});
  if(!error&&!raw?.version&&raw)mark();
  check();showAlert();lockActivity();
  return {mount,unmount};
}
window.PhoneClockEngine={start};
})();
