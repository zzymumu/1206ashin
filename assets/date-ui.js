/* A photographic date journal. Scenes and their saved records belong to the game. */
(() => {
'use strict';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  draw:'<path d="m4.6 15.1 12-12a1.6 1.6 0 0 1 2.3 0l2 2a1.6 1.6 0 0 1 0 2.3l-12 12-6.1 1.8Z M14.7 5l4.3 4.3"/>',
  plus:'<path d="M4 12h16M12 4v16" stroke-width="1.9"/>',
  forward:'<path d="m9 5 7 7-7 7"/>',
  archive:'<rect x="2.4" y="6" width="16" height="14.5" rx="1.7"/><path d="M6.6 2.7h13.1q2 0 2 2v12.2M2.8 16l4.3-4.3 3.8 3.8 2.2-2.2 5.3 5.3"/><circle cx="13.7" cy="10" r="1.15"/>',
  back:'<path d="m14.8 4.5-7.6 7.6 7.6 7.5"/>',
  down:'<path d="m4.5 9 7.5 7.5L19.5 9"/>',
  arrow:'<path d="M2 12h19m-6-6 6 6-6 6"/>',
  check:'<path d="m5.3 12.2 4.6 4.5 9.1-9.4" stroke-width="2.4"/>',
  up:'<path stroke-width="1.9" d="M12 20V4M5 11l7-7 7 7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const icon=(k,n=20)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>';
const pad=n=>String(n).padStart(2,'0');
function stamp(at){
  const d=new Date(Number(at)||Date.now());
  if(!Number.isFinite(d.getTime()))return '';
  return '<time aria-hidden="true" class="dt-stamp">’'+pad(d.getFullYear()%100)+' '+pad(d.getMonth()+1)+' '+pad(d.getDate())+'</time>';
}
const faces=(view,ids)=>'<span class="dt-faces">'+ids.map(id=>'<img alt="" draggable="false" src="'+escape(view.avatar(id))+'">').join('')+'</span>';
const placeArt=(view,place)=>{
  const i=view.places.indexOf(place);
  return '<span aria-hidden="true" class="dt-art '+(i<0?'dt-private':'dt-photo dt-photo-'+i)+'"></span>';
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
  if(viewport){
    let tick=0;
    function fit(){
      if(signal.aborted||!root.isConnected)return;
      const focused=document.activeElement,editing=root.contains(focused)&&focused.matches('input[type=text],textarea');
      const panel=find('.dt-writing');
      if(panel&&window.fitWritingViewport){
        root.style.marginTop=root.style.marginBottom='';
        root.classList.remove('dt-typing');
        window.fitWritingViewport(panel,find('.dt-writing-scroll'));
        return;
      }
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
    window.addEventListener('resize',sync,{passive:true,signal});
    for(const event of ['focusin','focusout'])root.addEventListener(event,sync,{signal});
    signal.addEventListener('abort',()=>{cancelAnimationFrame(tick);if(root.contains(document.activeElement))document.activeElement.blur()},{once:true});
  }
  return {root,find,scroll};
}
function writingButton(busy=false){
  return '<button id="dateWritingOpen" type="button" aria-haspopup="dialog" aria-label="約會文筆與篇幅"'+(busy?' disabled':'')+'>'+icon('draw',16)+'文筆</button>';
}
function bindWriting(view,root){
  const opener=root.querySelector('#dateWritingOpen');
  if(!window.DateWriting){opener.hidden=true;return}
  const {styles,lengths,preference,limit}=window.DateWriting;
  let saved=view.writing||preference();
  // Keep the planner/reader mounted so a draft, location and scroll position survive.
  opener.onclick=()=>{
    if(root.querySelector('.dt-writing'))return;
    const layer=document.createElement('div');
    layer.className='dt-writing';
    const option=(name,item,caption)=>'<label><input type="radio" name="'+name+'" value="'+item.id+'"><span><b>'+item.label+'</b>'+caption+'</span></label>';
    layer.innerHTML='<form role="dialog" aria-modal="true" aria-labelledby="dateWritingTitle">'+
      '<header><button type="button" data-dismiss>取消</button><h2 id="dateWritingTitle">約會文筆</h2><button type="submit">儲存</button></header>'+
      '<div class="dt-writing-scroll">'+
      '<fieldset><legend>敘事風格</legend><div class="dt-style-list">'+styles.map(s=>option('style',s,icon('check',16))).join('')+'</div></fieldset>'+
      '<p class="dt-sample" aria-live="polite"></p>'+
      '<fieldset><legend>每輪篇幅 <small>正文最低字數</small></legend><div class="dt-length-list">'+lengths.map(n=>option('length',n,'<small>'+n.low.toLocaleString('en-US')+' 字起</small>')).join('')+'</div></fieldset>'+
      '<label class="dt-prompt-label" for="dateWritingPrompt">我的文筆提示詞 <small></small></label>'+
      '<textarea id="dateWritingPrompt" rows="3" maxlength="'+limit+'" placeholder="例如，多寫手上的小動作，把心事藏在對白裡，少用比喻"></textarea>'+
      '<p class="dt-writing-note">只套用在這條故事線的約會，從下一次寫作開始。字數不足時會自動補寫一次，可能增加等待時間和 API 用量</p>'+
      '<p role="alert" hidden></p><button type="button" data-reset>恢復預設</button></div></form>';
    const form=layer.querySelector('form'),field=layer.querySelector('textarea');
    const style=form.elements.namedItem('style'),length=form.elements.namedItem('length');
    const cancel=layer.querySelector('[data-dismiss]'),alert=layer.querySelector('[role=alert]');
    const prior=[...root.children].filter(el=>!el.inert);
    function close(){
      field.blur();
      prior.forEach(el=>el.inert=false);
      layer.remove();
      opener.focus({preventScroll:true});
    }
    function preview(){
      form.querySelector('.dt-sample').textContent=styles.find(s=>s.id===style.value).example;
      form.querySelector('.dt-prompt-label small').textContent=field.value.length+' / '+limit;
    }
    function fill(value){
      style.value=value.style;
      length.value=value.length;
      field.value=value.prompt;
      preview();
    }
    form.onchange=preview;
    field.oninput=preview;
    cancel.onclick=close;
    layer.onclick=e=>{if(e.target===layer)close()};
    layer.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close()}};
    form.querySelector('[data-reset]').onclick=()=>fill(preference());
    form.onsubmit=e=>{
      e.preventDefault();
      const next=preference({style:style.value,length:length.value,prompt:field.value});
      if(!next||!view.saveWriting(next)){
        alert.hidden=false;
        alert.textContent='文筆設定未能儲存，請確認可用空間後再試';
        alert.scrollIntoView({block:'nearest'});
        return;
      }
      saved=next;
      view.haptic(5);
      close();
    };
    prior.forEach(el=>el.inert=true);
    root.append(layer);
    fill(saved);
    cancel.focus({preventScroll:true});
  };
}

function plan(view,count,history,start){
  const {people,places,nav}=view;
  const selected=nav.plan||{ids:[],place:places[0],mode:'rivalry',custom:'',y:0};
  const check=v=>v?' checked':'';
  const peopleRow=people.map(({id})=>{
    const name=escape(view.name(id));
    return '<label class="date-person" title="'+name+'"><input type="checkbox" name="person" value="'+escape(id)+'"'+check(selected.ids.includes(id))+'>'+
      '<span><i><img alt="" src="'+escape(view.avatar(id))+'" draggable="false"><em>'+icon('check',13)+'</em></i><b>'+name+'</b></span></label>';
  }).join('');
  const moods=['rivalry','outing'].map(id=>'<label class="date-mode"><input type="radio" name="dateMode" value="'+id+'"'+check(selected.mode===id)+'><span>'+modeName(id)+'</span></label>').join('');
  const tickets=places.map((place,i)=>
    '<label class="date-ticket" title="'+escape(place)+'"><input type="radio" name="place" value="'+escape(place)+'"'+check(selected.place===place)+'>'+
      '<span class="dt-shot">'+placeArt(view,place)+'</span><b aria-hidden="true">'+['士林','饒河','電影','花蓮','墾丁','環島'][i]+'</b><b class="dt-sr">'+escape(place)+'</b></label>'
  ).join('');
  const markup='<form id="datePlan" class="dt-stack"><div class="dt-scroll app-content"><div class="dt-wrap">'+
    '<div class="dt-dayline"><h1>約會</h1><div class="dt-tools">'+writingButton()+'<button class="date-history-open" type="button" id="dateHistoryOpen">'+icon('archive',18)+'回憶'+(count?'<span>'+count+'</span>':'')+'</button></div></div>'+
    '<fieldset class="dt-where"><legend class="dt-sr">約會地點</legend>'+
    '<div class="dt-frame" aria-hidden="true"><div class="dt-negative"></div>'+stamp()+'</div>'+
    '<div class="dt-index" aria-live="polite"><h2></h2><span></span></div>'+
    '<div class="date-tickets">'+tickets+'</div>'+
    '<div class="dt-manual"><label class="dt-own"><input type="radio" name="place" value=""'+check(!selected.place)+'><span><i>'+icon('plus',16)+'</i>自訂地點'+icon('forward',17)+'</span></label>'+
    '<div class="dt-custom" hidden><label for="dt-custom-field">自訂地點</label><input id="dt-custom-field" type="text" name="custom" placeholder="輸入想去的地方" aria-label="自訂地點" maxlength="80" autocomplete="off" enterkeyhint="done" value="'+escape(selected.custom)+'"><button type="button" aria-label="取消自訂地點">'+icon('close',17)+'</button></div></div></fieldset>'+
    '<fieldset class="dt-with"><legend class="dt-sr">同行的人，可複選</legend>'+
    '<div class="dt-section"><h2>和誰一起</h2><p id="dateSelectionNote" aria-live="polite"></p></div>'+
    '<div class="date-people">'+peopleRow+'</div></fieldset>'+
    '<fieldset id="dateModeFieldset" hidden><legend class="dt-sr">這次的氣氛</legend><div class="date-modes">'+moods+'</div></fieldset></div></div>'+
    '<div class="dt-dock"><button type="submit" class="date-go dt-cta" disabled><span>一起出發</span>'+icon('arrow',21)+'</button></div></form>';

  const {find,scroll,root}=mount(view,'planner',markup);
  bindWriting(view,root);
  const form=find('#datePlan'),els=form.elements,custom=els.custom;
  const box=find('.dt-custom'),go=find('.date-go'),note=find('#dateSelectionNote'),mode=find('#dateModeFieldset');
  const chosen=()=>Array.from(form.querySelectorAll('[name="person"]:checked'),item=>item.value);
  const place=()=>els.place.value||custom.value.trim();
  let lastPlace=selected.place||selected.lastPlace||places[0],shown;
  const frame=find('.dt-frame'),negative=find('.dt-negative'),title=find('.dt-index h2'),number=find('.dt-index span');
  function update(){
    const ids=chosen(),n=ids.length,own=!els.place.value;
    if(!own)lastPlace=els.place.value;
    mode.hidden=n<2;
    box.hidden=!own;find('.dt-own').hidden=own;
    custom.required=own;custom.disabled=!own;
    go.disabled=!n||!place();
    const label=n?'已選 '+n+' 人':'可複選';
    if(note.textContent!==label)note.textContent=label;
    note.title=ids.map(view.name).join('、');
    go.querySelector('span').textContent=own&&!place()?'請輸入地點':'一起出發';
    const next=els.place.value;
    if(shown!==next){
      const idx=places.indexOf(next);
      frame.classList.toggle('dt-unexposed',own);
      negative.innerHTML=placeArt(view,own?lastPlace:next);
      if(own)negative.insertAdjacentHTML('beforeend','<div class="dt-viewfinder" aria-hidden="true"><span></span></div>');
      if(shown!==undefined&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        negative.animate([{opacity:.52},{opacity:1}],{duration:230,easing:'ease-out'});
      number.textContent=own?'':pad(idx+1)+' / '+pad(places.length);
      shown=next;
    }
    title.textContent=own?'預設地點':next;
    if(own)find('.dt-viewfinder span').textContent=custom.value.trim()||'想去哪裡？';
  }
  function selectPlace(place){
    if(document.activeElement===custom)custom.blur();
    els.place.value=place;update();view.haptic(5);
  }
  let swipe=null;
  frame.onpointerdown=e=>{
    if(e.isPrimary&&e.button===0){swipe=[e.clientX,e.clientY,e.pointerId];frame.setPointerCapture(e.pointerId)}
  };
  frame.onpointercancel=()=>{swipe=null};
  frame.onpointerup=e=>{
    if(!swipe||swipe[2]!==e.pointerId)return;
    const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
    if(Math.abs(dx)<38||Math.abs(dx)<Math.abs(dy)*1.4)return;
    const now=places.indexOf(lastPlace),dir=dx<0?1:-1;
    selectPlace(places[(now+dir+places.length)%places.length]);
  };
  form.onchange=e=>{
    if(e.target===custom)return;
    const showModes=mode.hidden;
    update();view.haptic(5);
    if(showModes&&!mode.hidden){
      const clipped=mode.getBoundingClientRect().bottom-scroll.getBoundingClientRect().bottom;
      if(clipped>0)scroll.scrollTop+=clipped+16;
    }
    if(e.target.name==='place'&&!els.place.value)custom.focus({preventScroll:true});
  };
  custom.oninput=update;
  custom.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();custom.blur()}};
  find('.dt-custom button').onclick=()=>selectPlace(lastPlace);

  find('#dateHistoryOpen').onclick=()=>{
    nav.plan={ids:chosen(),place:els.place.value,lastPlace,custom:custom.value,mode:els.dateMode.value,y:scroll.scrollTop};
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
  const empty='<div class="date-history-empty">'+icon('archive',36)+'<h2>還沒有約會紀錄</h2><p>結束約會後，就能在這裡重溫</p>'+
    '<button type="button" class="dt-cta">去約會'+icon('arrow',19)+'</button></div>';
  const {find,root,scroll}=mount(view,'history','<nav class="dt-bar">'+backButton('dateHistoryBack','返回約會')+'<h1>約會回憶</h1><span class="dt-total">'+(records.length?records.length+' 篇':'')+'</span></nav>'+
    '<div class="dt-scroll app-content">'+(records.length?'<div class="dt-wrap date-history-list">'+cards+'</div>':empty)+'</div>');
  find('#dateHistoryBack').onclick=back;
  if(!records.length)find('.dt-cta').onclick=back;
  root.querySelectorAll('[data-date-replay]').forEach((button,i)=>button.onclick=()=>{view.nav.listTop=scroll.scrollTop;replay(records[i])});
  scroll.scrollTop=view.nav.listTop||0;
}
function prose(turn){
  if(turn.role==='user')return '<div class="date-player"><p>'+escape(turn.content)+'</p></div>';
  const body=String(turn.content||'').split(/\n+/).map(p=>p.trim()).filter(Boolean).map(p=>'<p'+(/(?:^|：)「/.test(p)?' class="date-speech"':'')+'>'+escape(p)+'</p>').join('');
  return '<section class="date-prose">'+body+'</section>';
}
function reader(view,scene,{back,busy,saveDraft,submit,end}){
  const replay=!!back,turns=scene.turns||[],ids=view.ids(scene);
  const names=ids.map((id,i)=>'<span>'+escape(view.name(id))+(i<ids.length-1?'、':'')+'</span>').join('');
  const place=escape(scene.place||'約會回憶');
  const nav='<nav class="dt-bar">'+(replay?backButton('dateReplayBack','返回約會回憶'):'<div class="dt-reading-tools"><button class="dt-round" type="button" data-dt-home aria-label="收起約會，回到主畫面">'+icon('down',22)+'</button>'+writingButton(busy)+'</div>')+
    '<h1><span>'+(replay?'約會回放':'約會中')+'</span><b>'+place+'</b></h1>'+
    (replay?'<span></span>':'<button type="button" id="dateEnd">結束約會</button>')+'</nav>';
  const custom=!view.places.includes(scene.place);
  const cover='<header class="dt-cover">'+(custom?'':'<div class="dt-frame">'+placeArt(view,scene.place)+stamp(scene.createdAt||scene.endedAt)+'</div>')+
    '<div class="dt-index"><h2>'+place+'</h2><small>'+modeName(scene.mode)+'</small></div></header>'+
    '<div class="date-cast">'+faces(view,ids)+'<div><strong>'+names+'</strong><time>'+escape(view.time(scene))+'</time></div></div>';
  const mark='<div class="dt-mark" aria-hidden="true"></div>';
  const partial=!replay&&globalThis.DateStory?.checkpoint(scene,String(scene.draft||'').trim());
  const progress=partial?partial.count+' / '+partial.minimum+' 字':'';
  const waiting='<p role="status" class="dt-wait"><span>'+(partial?'正在補寫這一幕 · '+progress:!turns.length?'正在寫下開場':'正在續寫')+'</span><i></i><i></i><i></i></p>';
  const pending=busy&&turns.length&&scene.draft?prose({role:'user',content:scene.draft}):'';
  const field='<textarea aria-label="妳的動作或台詞" maxlength="1400" rows="1" placeholder="寫下妳的動作或想說的話">'+escape(scene.draft)+'</textarea>'+
    '<button type="submit" class="dt-send" aria-label="接著寫">'+icon('up',20)+'</button>';
  const problem=!busy&&view.nav.error?'<div role="alert" class="dt-problem"><span>'+escape(view.nav.error)+'</span><button type="button" aria-label="關閉提示">'+icon('close',17)+'</button></div>':'';
  const resume=partial?'<div class="dt-resume"><span>已寫 '+progress+'</span><button type="submit">接著補寫'+icon('arrow',15)+'</button></div>':'';
  const form='<form id="dateTurn" class="dt-dock">'+problem+(busy?waiting:resume+(turns.length?'<div class="dt-input">'+field+'</div>':partial?'':'<button type="submit" class="dt-cta">'+icon('draw',18)+'寫下開場</button>'))+'</form>';
  const finish='<button type="button" class="date-replay-back">'+icon('archive',16)+'返回約會回憶</button>';
  const opening=busy||problem||partial?'':'<p class="dt-first-try">還沒收到開場，點下方再試一次</p>';
  const {find,scroll,root}=mount(view,'reading',nav+'<div class="dt-scroll app-content"><div class="dt-wrap">'+cover+
    '<article>'+turns.map(prose).join('')+pending+'</article>'+(replay?mark+finish:!turns.length?opening:'')+'</div></div>'+(replay?'':form));
  const banner=find('.dt-cover');
  const collapse=()=>root.classList.toggle('dt-scrolled',scroll.scrollTop>banner.offsetHeight-22);
  scroll.onscroll=collapse;
  if(replay){
    find('#dateReplayBack').onclick=find('.date-replay-back').onclick=back;
    return;
  }
  bindWriting(view,root);
  find('#dateEnd').disabled=!!busy;
  find('#dateEnd').onclick=end;
  const compose=find('#dateTurn'),input=find('textarea');
  if(problem)find('.dt-problem button').onclick=()=>{view.nav.error='';find('.dt-problem').remove()};
  if(input){
    const resize=()=>{
      const atEnd=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<5;
      input.style.height='auto';
      input.style.height=input.scrollHeight+'px';
      find('.dt-send').disabled=!input.value.trim();
      if(partial)find('.dt-resume').hidden=partial.entry!==input.value.trim();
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
  if(busy||problem||partial)scroll.scrollTop=scroll.scrollHeight;
  else if(latest&&turns.length>1)scroll.scrollTop+=latest.getBoundingClientRect().top-scroll.getBoundingClientRect().top-15;
  collapse();
}
window.DateBook={plan,history,reader,unmount};
})();
