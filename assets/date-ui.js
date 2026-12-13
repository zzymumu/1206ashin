/* Date planner, story reader and keepsakes. The game owns its scenes and saves. */
(() => {
'use strict';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  bookmark:'<path d="M5 6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v14.1a.6.6 0 0 1-.96.48L12 16.3l-6.04 4.28a.6.6 0 0 1-.96-.48Z"/><path fill="currentColor" stroke="none" d="M12 8c-2.3-2.5-6 1.25 0 5 6-3.75 2.3-7.5 0-5Z"/>',
  pin:'<path d="M20 10c0 4.3-4.3 9-7 11a1.6 1.6 0 0 1-2 0C8.3 19 4 14.3 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  back:'<path d="m14.8 4.5-7.6 7.6 7.6 7.5"/>',
  down:'<path d="m4.5 9 7.5 7.5L19.5 9"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  check:'<path d="m5.3 12.2 4.6 4.5 9.1-9.4" stroke-width="2.8"/>',
  draw:'<path d="M4 15.5 15.5 4a3.19 3.19 0 0 1 4.5 4.5L8.5 20 3 21Zm9-9 4.5 4.5M13 20h7"/>',
  send:'<path d="M3.4 9 20 2.9a1 1 0 0 1 1.2 1.3l-6.1 16.3c-.4 1.2-2.2 1.3-2.7 0L9.7 14 3.4 11.6c-1.2-.5-1.2-2.1 0-2.6Z"/><path d="m9.8 14.1 6.1-6.3"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v2.4M12 20.6V23M1 12h2.4M20.6 12H23M4 4l1.9 1.9m12.2 12.2L20 20M4 20l1.9-1.9M18.1 5.9 20 4"/>',
  hearts:'<path d="M10.4 19.4C8.7 18 1.9 13.7 2 9.7c.1-4.3 5.3-5.4 8.2-1.4 2.5-4.3 7.9-3.5 8.2.7.3 4.1-6.5 9.5-8 10.4Z"/><path d="M13 4.4c3.1-3.4 10.2-1.8 9.3 4.9-.5 3.6-3.8 7-6.5 9"/>',
  heart:'<path fill="currentColor" stroke="none" d="M12 21.8C10 20.4 1.7 14.7 1.7 8.8 1.7 2.8 8.9.5 12 6.1 15.2.5 22.3 2.8 22.3 8.8c0 5.9-8.3 11.6-10.3 13Z"/>',
  calendar:'<rect x="3" y="5.2" width="18" height="16" rx="4"/><path d="M7.5 3v4m9-4v4M3 10.4h18"/><path fill="currentColor" stroke="none" d="M12 13.7c-1.8-2.4-5.5.6 0 4.8 5.5-4.2 1.8-7.2 0-4.8Z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon=(k,n=20)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>';
const duo='<img class="dt-duo" alt="" src="assets/date-pals.webp" draggable="false">';
const flourish='<svg class="dt-ink" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M3 8Q43 -1 97 6Q58 4 26 10" fill="none" stroke="currentColor" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const faces=(view,ids)=>'<span class="dt-faces">'+ids.map(id=>'<img alt="" draggable="false" src="'+escape(view.avatar(id))+'">').join('')+'</span>';
const placeArt=(view,place)=>{
  const i=view.places.indexOf(place);
  return i<0?'<span aria-hidden="true" class="dt-art dt-private">'+duo+'</span>':'<span aria-hidden="true" class="dt-art dt-photo dt-photo-'+i+'"></span>';
};
const modeName=m=>m==='rivalry'?'修羅場模式':m==='outing'?'輕鬆同行':'專屬約會';
let controller;
function unmount(){
  controller?.abort();controller=null;
}
function mount(view,page,body){
  unmount();
  const host=view.app;
  controller=new AbortController();
  const {signal}=controller;
  host.innerHTML='<div class="app-status-spacer"></div><main aria-label="約會" class="date-page dt-'+page+'">'+body+'</main><div class="app-homebar" role="button" aria-label="回到主畫面"></div>';
  const root=host.querySelector('.date-page'),find=s=>root.querySelector(s),scroll=find('.dt-scroll');
  const close=find('[data-dt-home]');
  if(close)close.onclick=view.home;
  // The iOS software keyboard resizes the visual viewport, not the game shell.
  const viewport=window.visualViewport;
  if(viewport&&find('input[type=text],textarea')){
    let tick=0;
    function fit(){
      if(signal.aborted||!root.isConnected)return;
      const focused=document.activeElement,editing=root.contains(focused)&&focused.matches('input[type=text],textarea');
      const rect=host.getBoundingClientRect();
      const offset=editing?Math.max(0,rect.bottom-viewport.height-viewport.offsetTop):0;
      const top=editing?Math.max(0,viewport.offsetTop-rect.top):0;
      root.classList.toggle('dt-typing',offset+top>90);
      root.style.marginBottom=offset>90?offset+'px':'';
      root.style.marginTop=top>40?top+'px':'';
      if(editing&&focused.tagName==='INPUT'){
        const r=focused.getBoundingClientRect(),box=scroll.getBoundingClientRect();
        if(r.bottom>box.bottom-14)scroll.scrollTop+=r.bottom-box.bottom+14;
        else if(r.top<box.top+14)scroll.scrollTop+=r.top-box.top-14;
      }
    }
    const sync=()=>{cancelAnimationFrame(tick);tick=requestAnimationFrame(fit)};
    for(const event of ['resize','scroll'])viewport.addEventListener(event,sync,{passive:true,signal});
    for(const event of ['focusin','focusout'])root.addEventListener(event,sync,{signal});
    signal.addEventListener('abort',()=>{cancelAnimationFrame(tick);if(root.contains(document.activeElement))document.activeElement.blur()},{once:true});
  }
  return {root,find,scroll};
}
function plan(view,count,history,start){
  const {people,places,nav}=view;
  const selected=nav.plan||{ids:[],place:places[0],mode:'rivalry',custom:'',y:0};
  const check=v=>v?' checked':'';
  const today=new Date();
  const date=(today.getMonth()+1)+' 月 '+today.getDate()+' 日　星期'+'日一二三四五六'[today.getDay()];
  const peopleRow=people.map(({id})=>{
    const name=escape(view.name(id));
    return '<label class="date-person" title="'+name+'"><input type="checkbox" name="person" value="'+escape(id)+'"'+check(selected.ids.includes(id))+'>'+
      '<span><i><img alt="" src="'+escape(view.avatar(id))+'" draggable="false"><em>'+icon('heart',12)+'</em></i><b>'+name+'</b></span></label>';
  }).join('');
  const moods=[['rivalry','hearts','有點吃醋，有點心動'],['outing','sun','大家自在地玩在一起']].map(([id,g,note])=>
    '<label class="date-mode"><input type="radio" name="dateMode" value="'+id+'"'+check(selected.mode===id)+'><span>'+icon(g,21)+'<strong>'+modeName(id)+'</strong><small>'+note+'</small></span></label>').join('');
  const tickets=places.map(place=>
    '<label class="date-ticket"><input type="radio" name="place" value="'+escape(place)+'"'+check(selected.place===place)+'>'+
      '<span class="dt-shot">'+placeArt(view,place)+'<b>'+escape(place)+'</b><i>'+icon('check',16)+'</i></span></label>'
  ).join('');
  const markup='<form id="datePlan" class="dt-stack"><div class="dt-scroll app-content"><div class="dt-wrap">'+
    '<div class="dt-dayline"><div>'+icon('calendar',17)+date+'</div><button class="date-history-open" type="button" id="dateHistoryOpen">'+icon('bookmark',17)+'回憶'+(count?'<span>'+count+'</span>':'')+'</button></div>'+
    '<div class="dt-hello"><div><h1>今天想<span>和誰'+flourish+'</span>約會？</h1><p id="dateSelectionNote" aria-live="polite"></p></div><div class="dt-pals">'+duo+'</div></div>'+
    '<fieldset><legend class="dt-sr">同行的人，可複選</legend><div class="date-people">'+peopleRow+'</div></fieldset>'+
    '<fieldset id="dateModeFieldset" hidden><legend>這次的氣氛</legend><div class="date-modes">'+moods+'</div></fieldset>'+
    '<fieldset class="dt-where"><legend class="dt-sr">約會地點</legend>'+
    '<div class="dt-section"><h2>'+icon('pin',19)+'想去哪裡？</h2>'+
    '<label class="dt-own"><input type="radio" name="place" value=""'+check(!selected.place)+'><span>'+icon('draw',15)+'自訂地點</span></label></div>'+
    '<div class="dt-custom" hidden><input type="text" name="custom" placeholder="寫下想去的地方" aria-label="自訂地點" maxlength="80" autocomplete="off" enterkeyhint="done" value="'+escape(selected.custom)+'"><button type="button" aria-label="取消自訂地點">'+icon('close',16)+'</button></div>'+
    '<div class="date-tickets">'+tickets+'</div></fieldset></div></div>'+
    '<div class="dt-dock"><button type="submit" class="date-go dt-cta" disabled><span>一起出發</span>'+icon('send',19)+'</button></div></form>';
  const {find,scroll}=mount(view,'planner',markup);
  const form=find('#datePlan'),els=form.elements,custom=els.custom;
  const box=find('.dt-custom'),go=find('.date-go'),note=find('#dateSelectionNote'),mode=find('#dateModeFieldset');
  const chosen=()=>Array.from(form.querySelectorAll('[name="person"]:checked'),item=>item.value);
  const place=()=>els.place.value||custom.value.trim();
  let lastPlace=selected.place||places[0];
  function update(){
    const ids=chosen(),n=ids.length,own=!els.place.value;
    if(!own)lastPlace=els.place.value;
    mode.hidden=n<2;
    box.hidden=!own;custom.required=own;custom.disabled=!own;
    go.disabled=!n||!place();
    const label=!n?'可以單獨約，也可以大家一起去':n===1?'和 '+view.name(ids[0])+' 的專屬約會':'已選 '+n+' 人，一起出門吧';
    if(note.textContent!==label)note.textContent=label;
    note.title=ids.map(view.name).join('、');
    go.querySelector('span').textContent=n&&!place()?'先寫下想去的地方':'一起出發';
  }
  form.onchange=e=>{
    if(e.target===custom)return;
    update();view.haptic(5);
    if(e.target.name==='place'&&!els.place.value)custom.focus({preventScroll:true});
  };
  custom.oninput=update;
  custom.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();custom.blur()}};
  find('.dt-custom button').onclick=()=>{els.place.value=lastPlace;update()};
  find('#dateHistoryOpen').onclick=()=>{
    nav.plan={ids:chosen(),place:els.place.value,custom:custom.value,mode:els.dateMode.value,y:scroll.scrollTop};
    nav.listTop=0;history();
  };
  form.onsubmit=e=>{e.preventDefault();if(!go.disabled)start(chosen(),place(),els.dateMode.value)};
  update();scroll.scrollTop=selected.y;
}
const backButton=(id,label)=>'<button id="'+id+'" class="dt-round" type="button" aria-label="'+label+'">'+icon('back',21)+'</button>';
function history(view,records,back,replay){
  const cards=records.map(r=>{
    const ids=view.ids(r),names=ids.map(view.name).join('、');
    return '<button type="button" class="date-history-card" data-date-replay="'+escape(r.archiveId)+'">'+
      '<span class="dt-print">'+placeArt(view,r.place)+'</span>'+
      '<span class="dt-caption"><time>'+escape(view.time(r))+'</time>'+
      '<strong>'+escape(r.place||'未記錄地點')+'</strong>'+
      '<span class="dt-hist-cast">'+escape(names)+'</span>'+
      '<span class="dt-summary">'+escape(view.summary(r))+'</span></span></button>';
  }).join('');
  const empty='<div class="date-history-empty"><div class="dt-empty-art"><div class="dt-print">'+placeArt(view,view.places[4])+'</div>'+duo+'</div>'+
    '<h2>還沒有約會紀錄</h2><p>等妳結束第一次約會，就能來這裡重溫了</p>'+
    '<button type="button" class="dt-cta">去約會'+icon('arrow',19)+'</button></div>';
  const {find,root,scroll}=mount(view,'history','<nav class="dt-bar">'+backButton('dateHistoryBack','返回約會')+'<h1>約會回憶</h1><span class="dt-total">'+(records.length?records.length+' 篇':'')+'</span></nav>'+
    '<div class="dt-scroll app-content">'+(records.length?'<div class="dt-wrap date-history-list">'+cards+'</div>':empty)+'</div>');
  find('#dateHistoryBack').onclick=back;
  if(!records.length)find('.dt-cta').onclick=back;
  root.querySelectorAll('[data-date-replay]').forEach((button,i)=>button.onclick=()=>{view.nav.listTop=scroll.scrollTop;replay(records[i])});
  scroll.scrollTop=view.nav.listTop||0;
}
function prose(turn){
  if(turn.role==='user')return '<div class="date-player"><i>'+icon('draw',15)+'</i><p>'+escape(turn.content)+'</p></div>';
  const body=String(turn.content||'').split(/\n+/).map(p=>p.trim()).filter(Boolean).map(p=>'<p'+(/(?:^|：)「/.test(p)?' class="date-speech"':'')+'>'+escape(p)+'</p>').join('');
  return '<section class="date-prose">'+body+'</section>';
}
function reader(view,scene,{back,busy,saveDraft,submit,end}){
  const replay=!!back,turns=scene.turns||[],ids=view.ids(scene);
  const names=ids.map((id,i)=>'<span>'+escape(view.name(id))+(i<ids.length-1?'、':'')+'</span>').join('');
  const place=escape(scene.place||'約會回憶');
  const nav='<nav class="dt-bar">'+(replay?backButton('dateReplayBack','返回約會回憶'):'<button class="dt-round" type="button" data-dt-home aria-label="收起約會，回到主畫面">'+icon('down',22)+'</button>')+
    '<h1><span>'+(replay?'約會回放':'約會中')+'</span><b>'+place+'</b></h1>'+
    (replay?'<span></span>':'<button type="button" id="dateEnd">結束約會</button>')+'</nav>';
  const custom=!view.places.includes(scene.place);
  const cover='<header class="dt-cover'+(custom&&String(scene.place).length>17?' dt-long':'')+'">'+placeArt(view,scene.place)+'<div><small>'+icon('pin',15)+modeName(scene.mode)+'</small><h2>'+place+'</h2></div></header>'+
    '<div class="date-cast">'+faces(view,ids)+'<div><strong>'+names+'</strong><time>'+escape(view.time(scene))+'</time></div></div>';
  const mark='<div class="dt-mark" aria-hidden="true">'+icon('heart',12)+'</div>';
  const waiting='<p role="status" class="dt-wait"><span>'+(!turns.length?'正在寫下開場':'正在續寫')+'</span><i></i><i></i><i></i></p>';
  const pending=busy&&turns.length&&scene.draft?prose({role:'user',content:scene.draft}):'';
  const field='<textarea aria-label="妳的動作或台詞" maxlength="1400" rows="1" placeholder="寫下妳的動作或想說的話">'+escape(scene.draft)+'</textarea>'+
    '<button type="submit" class="dt-send" aria-label="接著寫">'+icon('send',21)+'</button>';
  const problem=!busy&&view.nav.error?'<div role="alert" class="dt-problem"><span>'+escape(view.nav.error)+'</span><button type="button" aria-label="關閉提示">'+icon('close',17)+'</button></div>':'';
  const form='<form id="dateTurn" class="dt-dock">'+problem+(busy?waiting:turns.length?'<div class="dt-input">'+field+'</div>':'<button type="submit" class="dt-cta">'+icon('draw',18)+'寫下開場</button>')+'</form>';
  const finish='<button type="button" class="date-replay-back">'+icon('bookmark',17)+'返回約會回憶</button>';
  const opening=busy||problem?(custom?'':'<div class="dt-loading">'+duo+'</div>'):'<p class="dt-first-try">還沒收到開場，點下方再試一次</p>';
  const {find,scroll,root}=mount(view,'reading',nav+'<div class="dt-scroll app-content"><div class="dt-wrap">'+cover+
    '<article>'+turns.map(prose).join('')+pending+'</article>'+(replay?mark+finish:!turns.length?opening:'')+'</div></div>'+(replay?'':form));
  const banner=find('.dt-cover');
  const collapse=()=>root.classList.toggle('dt-scrolled',scroll.scrollTop>banner.offsetHeight-22);
  scroll.onscroll=collapse;
  if(replay){
    find('#dateReplayBack').onclick=find('.date-replay-back').onclick=back;
    return;
  }
  find('#dateEnd').onclick=end;
  const compose=find('#dateTurn'),input=find('textarea');
  if(problem)find('.dt-problem button').onclick=()=>{view.nav.error='';find('.dt-problem').remove()};
  if(input){
    const resize=()=>{
      const atEnd=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<5;
      input.style.height='auto';
      input.style.height=input.scrollHeight+'px';
      find('.dt-send').disabled=!input.value.trim();
      if(atEnd)scroll.scrollTop=scroll.scrollHeight;
    };
    input.oninput=()=>{resize();saveDraft(input.value)};
    resize();
  }
  compose.onsubmit=e=>{
    e.preventDefault();
    if(!busy&&(!input||input.value.trim()))submit(input?.value.trim()||'');
  };
  const latest=find('.date-prose:last-child');
  if(busy||problem)scroll.scrollTop=scroll.scrollHeight;
  else if(latest&&turns.length>1)scroll.scrollTop+=latest.getBoundingClientRect().top-scroll.getBoundingClientRect().top-15;
  collapse();
}
window.DateBook={plan,history,reader,unmount};
})();
