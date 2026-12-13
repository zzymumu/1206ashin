function systemArtwork(id) {
  // All drawing coordinates are relative to a 120-unit tile. Keep paint servers
  // local to this instance, including when an app also appears in the Dock.
  const prefix='ph-art-'+(systemArtwork.serial=(systemArtwork.serial||0)+1)+'-';
  const ref=key=>'url(#'+prefix+key+')';
  let defs='', bg='', art='';
  const stops=colors=>colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('');
  const grad=(key,colors,diagonal=false)=>{
    defs+='<linearGradient id="'+prefix+key+'" x1="0%" y1="0%" x2="'+(diagonal?'100':'0')+'%" y2="100%">'+stops(colors)+'</linearGradient>';
    return ref(key);
  };
  const glow=(key,colors,x=50,y=50,r=55)=>{
    defs+='<radialGradient id="'+prefix+key+'" cx="'+x+'%" cy="'+y+'%" r="'+r+'%">'+stops(colors)+'</radialGradient>';
    return ref(key);
  };
  const tile=(...colors)=>{bg=grad('tile',colors)};
  const path=(d,f,a='')=>'<path d="'+d+'" fill="'+f+'" '+a+'/>';
  const disk=(x,y,r,f,a='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" '+a+'/>';
  const box=(x,y,w,h,r,f,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" '+a+'/>';
  const line=(d,color,w,a='')=>path(d,'none','stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+a);
  const ring=(r,color,w)=>disk(60,60,r,'none','stroke="'+color+'" stroke-width="'+w+'"');
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const rot=angle=>'transform="rotate('+angle+' 60 60)"';
  const white=grad('ice',['#ffffff','#ffffff','#e5f4ff']);
  function porcelain(d,shade) {
    return path(d,shade,'opacity=".32" transform="translate(0 3)"')+
      path(d,white,'stroke="#fff" stroke-width="1.4" stroke-linejoin="round"');
  }
  switch(id) {
    case 'settings': {
      tile('#e5e9ef','#bfc8d3','#9ba6b6');
      const metal=grad('metal',['#fbfdff','#cbd5df','#97a4b6','#e4ecf4'],true);
      const bevel=grad('bevel',['#ffffff','#c5cfdb','#788495']);
      const well=glow('well',['#121a24','#4a5360','#151b26']);
      art=disk(60,62,50,'#fff','opacity=".55"')+disk(60,60,50,bevel)+disk(60,60,46.5,well)+
        repeat(48,i=>line('M60 15V18','#cad3e1',1.4,rot(i*7.5)+' opacity=".7"'));
      const gear=repeat(12,i=>path('M52 30L54 20Q54.3 18 56 18H64Q65.7 18 66 20L68 30Z',bevel,rot(i*30)));
      art+='<g transform="translate(0 1)">'+gear+disk(60,60,34,metal)+ring(31,'#ebf2f9',1.8)+disk(60,60,28,well)+
        repeat(8,i=>box(56.8,31,6.4,14,1,metal,rot(i*45)))+disk(60,60,20,bevel)+ring(18,'#7a8796',1.6)+
        disk(60,60,14,well)+ring(12,'#8996a7',1)+'</g>';
      break;
    }
    case 'camera': {
      tile('#f5f7fa','#c6cdd5','#949daa');
      const body='M17 45Q17 35 27 35H36Q39 35 42 29Q44 25 50 25H70Q76 25 78 29Q81 35 84 35H93Q103 35 103 45V84Q103 94 93 94H27Q17 94 17 84Z';
      art=path(body,'#fff','opacity=".45" transform="translate(0 2)"')+
        path(body,grad('case',['#353a44','#11141b','#05070a']))+
        disk(60,63,27,grad('lensrim',['#707780','#d6dce4','#424651'],true))+
        disk(60,63,24,'#11151d')+disk(60,63,20,glow('iris',['#84cfe6','#37477d','#14182b','#090b17'],28,23,74))+
        disk(60,63,12,'#05091b')+disk(54,56,4.6,'#e8faff','opacity=".8"')+
        disk(68,71,5,'#657fff','opacity=".43"')+line('M47 76Q58 87 73 77','#9ccce7',1.5,'opacity=".55"')+
        disk(92,45,4.3,'#ffbd41')+disk(91,44,2.3,'#fff6db')+box(24,30,11,3,1.5,'#454d5a');
      break;
    }
    case 'photos': {
      tile('#ffffff','#fbfcff','#edf2f8');
      const hues=[['#ffd113','#ff8c0c'],['#ffe70c','#b0dc12'],['#73db35','#00bc86'],['#0fddd3','#039cf7'],['#22a2ff','#4247e6'],['#8368ff','#bf37df'],['#ff42ac','#ff2770'],['#ff484f','#ff7d08']];
      art=repeat(8,i=>path('M60 54C52 52 43 41 43 29C43 18 50 10 60 10C70 10 77 18 77 29C77 41 68 52 60 54Z',
        grad('petal'+i,hues[i],true),rot(i*45)+' opacity=".91" style="mix-blend-mode:multiply"'));
      break;
    }
    case 'weather': {
      tile('#055fe8','#2fa5fc','#72d3ff');
      art=disk(79,42,25,glow('sun',['#fff591','#ffdc28','#ffad09'],42,28,74))+
        path('M31 94C7 94 5 60 28 56C35 25 77 25 83 58C112 53 118 94 90 94Z','#187cd5','opacity=".35" transform="translate(0 4)"')+
        path('M31 94C7 94 5 60 28 56C35 25 77 25 83 58C112 53 118 94 90 94Z',grad('cloud',['#fff','#f8fdff','#c8e6ff']),'opacity=".96" stroke="white" stroke-width="1.5"')+
        path('M29 59Q34 39 55 38Q76 39 81 59Q71 42 56 43Q40 42 29 59Z','#fff');
      break;
    }
    case 'messages': {
      tile('#72f477','#2cd655','#06ba49');
      art=porcelain('M60 19C86 19 106 35 106 56C106 77 86 94 60 94Q53 94 46 92Q36 101 21 102Q30 94 31 86C20 79 14 68 14 56C14 35 34 19 60 19Z','#067d31')+
        path('M24 47C35 15 92 18 99 49Q62 28 24 47Z','#fff','opacity=".55"');
      break;
    }
    case 'music': {
      tile('#ff758e','#fc3459','#e80f47');
      art=porcelain('M48 34Q48 29 53 28L88 20Q94 19 94 25V79C94 91 80 96 71 93C62 90 62 79 70 75Q74 73 82 72Q86 71 86 67V42L56 49V88C56 100 42 104 33 102C22 99 22 86 33 82L44 79Q48 78 48 74Z','#aa0432');
      break;
    }
    case 'notes': {
      tile('#fff','#fffef7','#f5f4ef');
      art=box(0,0,120,32,0,grad('gold',['#ffe674','#ffd337','#ffba01']))+
        line('M0 32H120','#bf8414',1.5,'opacity=".4"')+
        line('M0 38H120','#c1bdb3',1.4,'stroke-dasharray="3 4"')+
        repeat(3,i=>line('M0 '+(58+i*22)+'H120','#c9cdd4',1.8));
      break;
    }
    case 'clock': {
      tile('#23262c','#07090c');
      art=disk(60,60,53,'#fff')+ring(52.6,'#d7dde6',1)+
        repeat(60,i=>line(i%5?'M60 10V12':'M60 10V14',i%5?'#8d939d':'#15181d',i%5 ? .95 : 1.8,rot(i*6)))+
        repeat(12,i=>'<text x="'+(60+37*Math.sin(i*Math.PI/6)).toFixed(1)+'" y="'+(65-37*Math.cos(i*Math.PI/6)).toFixed(1)+'" text-anchor="middle" font-family="-apple-system,Arial,sans-serif" font-size="14.7" font-weight="600" fill="#11141a">'+(i||12)+'</text>')+
        line('M60 63V35','#090d16',5.2,'class="dial-hour" style="transform-origin:60px 60px"')+
        line('M60 63V18','#090d16',3.6,'class="dial-minute" style="transform-origin:60px 60px"')+
        disk(60,60,4.7,'#090d16')+
        line('M60 70V11','#ff7209',1.65,'class="dial-second" style="transform-origin:60px 60px"')+
        disk(60,60,2.7,'#ff7209')+disk(60,60,1.4,'#fff');
      break;
    }
    case 'mail': {
      tile('#0c61eb','#258ef9','#55cbfc');
      art=box(16,31,88,63,10,'#1467c8','opacity=".32"')+
        box(16,28,88,63,10,white)+
        line('M18 87L48 60M102 87L72 60','#3e9df9',3.5)+
        path('M19 32Q21 28 28 28H92Q99 28 101 32L65 62Q60 66 55 62Z','#ffffff')+
        line('M17 34L54 64Q60 68 66 64L103 34','#268ef9',4);
      break;
    }
    case 'wallet': {
      tile('#353842','#1c1d22','#101014');
      art=box(12,16,96,90,15,grad('edge',['#626774','#353841','#4a4b54']))+
        box(15,19,90,81,12,'#080b10')+
        repeat(4,i=>box(18,22+i*12,84,43,9,
          grad('card'+i,[['#ffda5d','#ff9e20'],['#60c9ff','#167def'],['#53e0a2','#19ae88'],['#ff7464','#e73359']][i],true),
          'stroke="#fff" stroke-opacity=".3" stroke-width="1"'))+
        path('M13 69H43Q46 69 49 73Q60 86 71 73Q74 69 77 69H107V92Q107 105 93 105H27Q13 105 13 92Z',grad('pocket',['#505561','#282b32']),'stroke="#747986" stroke-width="1.4"');
      break;
    }
    case 'phone': {
      tile('#69ed70','#24d45a','#08bc47');
      art=porcelain('M23 27Q30 19 37 19Q41 19 44 24L53 41Q55 45 51 49L44 55C49 64 56 71 65 76L71 69Q75 65 79 67L96 76Q101 79 101 83Q100 90 93 97C88 102 79 102 68 97C48 88 32 72 23 52C18 41 18 32 23 27Z','#017c31');
      break;
    }
    case 'safari': {
      tile('#fff','#f6f9fd','#d8e5f3');
      art=disk(60,61,51,'#a8bfd6')+disk(60,60,50.5,grad('ocean',['#3dd5fa','#168aff','#0659e4']))+
        repeat(60,i=>line(i%5?'M60 13V16':'M60 13V21','#fff',i%5?1.15:2,rot(i*6)))+
        '<g '+rot(42)+'>'+path('M60 14L70 60L60 106L50 60Z','#0a398f','opacity=".4" transform="translate(2 2)"')+
        path('M60 14L70 60H50Z','#ff303e')+path('M60 14V60H50Z','#ff7864')+
        path('M60 106L70 60H50Z','#fff')+path('M60 106V60H50Z','#d7e1ef')+'</g>'+
        disk(60,60,3.4,'#e7ebf0')+disk(60,60,1.8,'#9ea9b6');
      break;
    }
    case 'calendar': {
      tile('#fff','#fdfdff','#eef2f8');
      const now=new Date();
      art='<g text-anchor="middle" font-family="-apple-system,Arial,sans-serif"><text x="60" y="34" font-size="23" font-weight="600" fill="#fa3b3d">星期'+('日一二三四五六'[now.getDay()])+'</text>'+
        '<text x="60" y="99" font-size="78" font-weight="300" fill="#15171e">'+now.getDate()+'</text></g>';
      break;
    }
    case 'maps': {
      tile('#e8e4d7','#faf6ec');
      art=path('M0 0H65L30 73L0 64Z','#7bdc76')+path('M116 0H120V120H18Z','#89d8fa')+
        line('M-3 74L125 31M72 -10L34 125','#fff',10)+line('M-5 6L123 115','#fff',22)+line('M-5 6L123 115','#ffcc4f',14)+
        path('M14 98Q44 100 61 76L109 -8','none','stroke="#fff" stroke-width="19"')+
        line('M14 98Q44 100 61 76L109 -8','#2687ff',11)+disk(60,65,28,'#fff')+
        disk(60,65,24,grad('route',['#49bcff','#0961ec']))+
        path('M60 45L77 81L60 73L43 81Z','#fff',rot(20));
      break;
    }
    case 'voice-memos': {
      tile('#22252d','#08090b','#010204');
      art=repeat(25,i=>{
        const h=[3,6,9,5,12,18,7,21,35,28,14,39,27,36,15,22,10,17,28,19,7,11,6,3,2][i];
        return line('M'+(9+i*4.25)+' '+(60-h)+'v'+2*h,i>=7&&i<=16?'#ff454b':'#f9faff',2.6);
      })+line('M58 11V109','#ffb346',1.5)+disk(58,12,3,'#ffb346');
      break;
    }
    default:return '';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false"><defs>'+defs+'</defs>'+box(0,0,120,120,0,bg)+art+'</svg>';
}
// Measure after fonts, viewport changes and wake-from-standby. Leave room for all labels.
function fitPhoneGrid(container, available, itemHeight) {
  const rows = Math.max(1, Math.floor((available + 12) / (itemHeight + 12)));
  const gap = rows < 2 ? 12 : Math.max(12, Math.min(38, Math.floor((available - itemHeight * rows - 1) / (rows-1))));
  container.style.setProperty('--phone-gap', gap+'px');
  return gap;
}
document.addEventListener('DOMContentLoaded', () => {
  const screen=document.getElementById('screen');
  const home=document.getElementById('homeScreen');
  const win=document.getElementById('appWindow');
  const clock=()=>{
    if(document.hidden||!home.classList.contains('visible'))return;
    const face=home.querySelector('[data-app="clock"]');
    if(!face)return;
    const date=new Date(),seconds=date.getSeconds(),minutes=date.getMinutes()+seconds/60;
    const rotate=(name,angle)=>{
      const hand=face.querySelector('.dial-'+name);
      if(hand)hand.style.transform='rotate('+angle+'deg)';
    };
    rotate('hour',date.getHours()%12*30+minutes/2);
    rotate('minute',minutes*6);
    rotate('second',seconds*6);
  };
  let timer;
  function refresh(){
    clearInterval(timer);
    if(!document.hidden&&home.classList.contains('visible')){
      clock();timer=setInterval(clock,1000);
    }
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  new MutationObserver(refresh).observe(home,{attributes:true,attributeFilter:['class']});
  refresh();
  const pages=home.querySelector('#appPages,#homePager');
  new MutationObserver(clock).observe(pages,{childList:true});
  function setOrigin(target){
    const box=target.getBoundingClientRect(),frame=screen.getBoundingClientRect();
    if(!box.width||!frame.width)return;
    win.style.setProperty('--launch-x',(box.left+box.width/2-frame.left)+'px');
    win.style.setProperty('--launch-y',(box.top+box.height/2-frame.top)+'px');
  }
  home.addEventListener('click',e=>{
    const item=e.target.closest('[data-app],[data-home-widget]');
    if(item&&e.isTrusted)setOrigin(item.querySelector('.app-icon')||item);
  },true);
  const indicator=document.getElementById('homeIndicator');
  indicator.setAttribute('aria-label','鎖定螢幕');
  function accessibleButton(node){
    if(!node||node.matches('button,[tabindex]'))return;
    node.tabIndex=0;
    node.setAttribute('role','button');
    node.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click()}
    });
  }
  accessibleButton(indicator);
  new MutationObserver(()=>{
    const bar=win.querySelector(':scope > .app-homebar');
    if(!bar)return;
    bar.setAttribute('aria-label','回到主畫面');
    accessibleButton(bar);
  }).observe(win,{childList:true});
  // Search only the installed game apps. Use their existing buttons to open them.
  const dots=home.querySelector('.page-dots');
  const lens='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21" stroke-linecap="round"/></svg>';
  const find=document.createElement('button');
  find.type='button';find.className='phone-find';find.setAttribute('aria-label','搜尋 App');
  find.innerHTML=lens;
  home.append(find);
  new ResizeObserver(()=>{
    home.style.setProperty('--dots-width',dots.offsetWidth+'px');
  }).observe(dots);
  const sheet=document.createElement('section');
  sheet.className='phone-search';sheet.hidden=true;
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','搜尋 App');sheet.setAttribute('aria-modal','true');
  sheet.innerHTML='<form><label>'+lens+'<input type="search" placeholder="搜尋 App" aria-label="搜尋 App" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button type="button">取消</button></form><div class="find-list"></div>';
  screen.append(sheet);
  const input=sheet.querySelector('input'),list=sheet.querySelector('.find-list');
  const aliases={settings:'设置設定',messages:'信息訊息短信',camera:'相機相机',photos:'照片相册相簿',phone:'电话電話',weather:'天气天氣',music:'音乐音樂',safari:'瀏覽器浏览器',clock:'时钟鬧鐘闹钟',notes:'备忘录笔记',date:'约会',calendar:'日历行事曆',wallet:'钱包','voice-memos':'语音备忘录录音',instagram:'ig',mail:'邮件郵件','pet-house':'宠物','pixel-town':'像素小镇',flight:'飞行棋',encore:'练团室大逃脱',drawguess:'你画我猜'};
  function results(){
    list.replaceChildren();
    const term=input.value.trim().toLowerCase();
    for(const app of home.querySelectorAll('button[data-app]')){
      const id=app.dataset.app,name=app.getAttribute('aria-label').slice(2);
      if(![id,name,aliases[id]||''].join(' ').toLowerCase().includes(term))continue;
      const row=document.createElement('button');
      row.type='button';
      const icon=app.querySelector('.app-icon').cloneNode(true);
      const art=systemArtwork(id);
      if(art)icon.innerHTML=art;
      icon.setAttribute('aria-hidden','true');
      row.append(icon,document.createTextNode(name));
      row.addEventListener('click',()=>{setOrigin(icon);closeSearch();app.click()});
      list.append(row);
    }
    if(!list.children.length)list.textContent='找不到相符的 App';
    list.scrollTop=0;
  }
  function fitSearch(){
    if(sheet.hidden)return;
    const viewport=window.visualViewport;
    const cover=viewport?screen.getBoundingClientRect().bottom-viewport.height-viewport.offsetTop:0;
    sheet.style.setProperty('--search-cover',Math.max(0,cover)+'px');
  }
  function openSearch(){
    if(!home.classList.contains('visible')||!sheet.hidden)return;
    sheet.hidden=false;home.inert=true;indicator.inert=true;
    input.value='';results();fitSearch();input.focus({preventScroll:true});
  }
  function closeSearch(){
    input.blur();sheet.hidden=true;home.inert=false;indicator.inert=false;
    input.value='';list.replaceChildren();
  }
  find.addEventListener('click',openSearch);
  sheet.querySelector('form button').addEventListener('click',closeSearch);
  sheet.addEventListener('keydown',e=>{if(e.key==='Escape')closeSearch()});
  sheet.querySelector('form').addEventListener('submit',e=>{
    e.preventDefault();list.querySelector('button')?.click();
  });
  sheet.addEventListener('click',e=>{if(e.target===sheet)closeSearch()});
  input.addEventListener('input',results);
  window.visualViewport?.addEventListener('resize',fitSearch);
  new MutationObserver(()=>{
    if(!sheet.hidden&&!home.classList.contains('visible'))closeSearch();
  }).observe(home,{attributes:true,attributeFilter:['class']});
  let drag;
  home.addEventListener('touchstart',e=>{
    drag=e.touches.length===1&&!e.target.closest('#dock,.page-dots,.phone-find')?e.touches[0]:null;
  },{passive:true});
  home.addEventListener('touchmove',e=>{
    if(!drag)return;
    const t=e.touches[0],dx=Math.abs(t.clientX-drag.clientX),dy=t.clientY-drag.clientY;
    if(dx>18&&dx>dy||dy< -14||e.touches.length!==1){drag=null;return}
    if(dy>10&&dy>1.5*dx&&e.cancelable)e.preventDefault();
  },{passive:false});
  home.addEventListener('touchend',e=>{
    if(!drag)return;
    const t=e.changedTouches[0],dx=Math.abs(t.clientX-drag.clientX),dy=t.clientY-drag.clientY;
    drag=null;
    if(dy>62&&dy>1.6*dx){
      if(e.cancelable)e.preventDefault();
      openSearch();
    }
  },{passive:false});
  home.addEventListener('touchcancel',()=>{drag=null},{passive:true});
});
