import {L,createAtlas} from './atlas.js?v=2';
import {icon as i} from './icons.js';
import {kinds,valid,coords,clean,parsePoint,place,unique,storageKey,readSaved,distance,duration,instruction,modes,appleLink,routeURL,parseRoute} from './geo.mjs';
const licenses=new URL('LICENSES.txt',import.meta.url).href;
let lastRouteRequest=0;

const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const tags={home:['住家','#1482ff'],work:['公司','#ad815c'],school:['學校','#8761d5']};
const layers={explore:['探索','layers'],drive:['開車','drive'],rail:['大眾運輸','train']};
const ll=p=>[p.lat,p.lon];
const button=(action,inside,cls='',title='')=>`<button type="button" data-do="${action}" class="${cls}"${title?` aria-label="${esc(title)}" title="${esc(title)}"`:''}>${inside}</button>`;
const round=(action,glyph,title)=>button(action,i(glyph,19),'pm-round',title);
const out=(url,label,cls='')=>`<a class="${cls}" target="_blank" rel="noopener" href="${esc(url)}">${label}</a>`;
const circle=(key,c,size=20)=>`<span class="pm-circle" style="--tint:${c}">${i(key,size)}</span>`;
const mapCredits=out('https://openfreemap.org/','OpenFreeMap')+' '+out('https://openmaptiles.org/','© OpenMapTiles')+' '+out('https://www.openstreetmap.org/copyright','© OpenStreetMap');
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function formURL(text){
  const u=new URL('https://photon.komoot.io/api/');
  u.searchParams.set('q',text);u.searchParams.set('limit','10');
  return u;
}

export function mount(root,env){

  const key=storageKey(env.project),saved=readSaved(read(key));
  const avatar=/^(data:image\/|https:\/\/|blob:|\.?\/?assets\/)/.test(env.avatar||'')?`<img src="${esc(env.avatar)}" alt="">`:i('person',25,true);
  root.innerHTML=`<div class="pm-map" role="application" aria-label="街道地圖，長按可放置圖釘"></div>
    <div class="pm-controls pm-glass">${button('layers',i('layers',24),'','選擇地圖')}${button('locate',i('locate',24),'','顯示我的位置')}</div>
    <div class="pm-scale"></div>
    <div class="pm-zoom pm-glass">${button('in',i('add',19),'','放大')}${button('out',i('minus',19),'','縮小')}</div>
    <div class="pm-credits">${mapCredits}</div>
    <button type="button" class="pm-warn" data-do="retry" hidden>部分地圖載入失敗 · 重試</button>
    <div class="pm-notice" aria-live="polite" hidden></div>
    <section class="pm-sheet pm-glass" aria-label="地圖資訊">
      ${button('snap','<span></span>','pm-grip','展開或收起卡片')}
      <header class="pm-head"></header><div class="pm-scroll"></div>
    </section>`;
  const $=s=>root.querySelector(s);
  const sheet=$('.pm-sheet'),head=$('.pm-head'),body=$('.pm-scroll'),grip=$('.pm-grip'),notice=$('.pm-notice');
  let closed=false,page='home',tier=1,point=null,origin=null,goal=null,mode='car',trip=null,routeStatus='',showSteps=false;
  let query='',results=[],searched=false,target='',backPage='home',near='',pending='',rows=[],gps=null,currentMarker,locating=false;
  let job,routeTimer,noteTimer,gesture,locationId=0,fromSearch=false;
  function message(text){
    if(closed)return;
    clearTimeout(noteTimer);notice.textContent=text;notice.hidden=false;
    noteTimer=setTimeout(()=>notice.hidden=true,3200);
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(saved))}catch{message('儲存空間不足，暫時無法記住地點')}}
  function remember(p){
    if(p.kind==='here')return;
    saved.recent=unique([p,...saved.recent],12);save();
  }
  const levels=()=>[74,Math.round(Math.min(299,root.clientHeight*.415)),Math.max(140,root.clientHeight-16)];
  function snap(n){
    tier=n;root.style.setProperty('--height',levels()[n]+'px');
    sheet.dataset.tier=n;
    grip.setAttribute('aria-expanded',String(n===2));
    if(n<2&&head.contains(document.activeElement))document.activeElement.blur();
  }
  const atlas=createAtlas($('.pm-map'),saved.layer,{
    pin(p){env.tap?.(12);choose(p,true)},
    select(p){choose(p,false)},
    blank(){if(page==='layers'){restore();return}snap(tier===0?1:0)},
    drag(){if(tier!==0)snap(0)},
    error(bad){$('.pm-warn').hidden=!bad},
    scale(m,width){$('.pm-scale').innerHTML=`<span>${distance(m)}</span><b style="width:${width}px"></b>`}
  });
  const map=atlas.map,markers=L.layerGroup().addTo(map);
  function focus(p,zoom=16){
    const z=Math.max(3,Math.min(19,zoom));
    const center=map.unproject(map.project(ll(p),z).add([0,levels()[tier]*.47]),z);
    map.setView(center,z,{animate:false});
  }
  function marker(p,which,action){
    const html=which==='gps'?'<span class="pm-gps"></span>':which==='from'?'<span class="pm-origin"></span>':
      `<span class="pm-drop" style="--tint:${which==='selected'?'#fa3e38':kinds[p.kind]?.[1]||'#fa3e38'}">${i(which==='selected'?'pin':kinds[p.kind]?.[2],19)}</span>`;
    const mk=L.marker(ll(p),{icon:L.divIcon({className:'pm-mark',html,iconSize:[36,42],iconAnchor:[18,which==='from'||which==='gps'?21:42]}),
      title:p.name,alt:p.name,keyboard:!!action,interactive:!!action,autoPanOnFocus:false});
    if(action)mk.on('click',action);
    return mk;
  }
  function fit(points,cap=17){
    map.fitBounds(points,{paddingTopLeft:[35,68],paddingBottomRight:[54,levels()[1]+36],maxZoom:cap,animate:false});
  }
  function drawResults(){
    markers.clearLayers();
    for(const p of results)marker(p,'result',()=>choose(p)).addTo(markers);
    if(results.length===1)focus(results[0]);
    else if(results.length){
      const first=results[0];
      fit(results.filter(p=>map.distance(ll(first),ll(p))<25000).map(ll),16);
    }
  }
  function drawRoute(){
    markers.clearLayers();
    if(trip){
      for(const [color,weight] of [['white',10],['#0752d2',7],['#168bff',4.5]])L.polyline(trip.path,{color,weight,interactive:false,lineCap:'round',lineJoin:'round'}).addTo(markers);
    }
    if(origin)marker(origin,'from').addTo(markers);
    marker(goal,'selected').addTo(markers);
    if(origin)fit(trip?[ll(origin),...trip.path,ll(goal)]:[ll(origin),ll(goal)],18);
    else focus(goal);
  }
  function cancelJob(){
    if(job)job.abort();
    job=null;clearTimeout(routeTimer);locationId++;locating=false;
    $('.pm-controls [data-do="locate"]').classList.remove('pm-pulse');
  }
  async function request(url,done,fail){
    if(job)job.abort();
    const task=job=new AbortController(),timer=setTimeout(()=>task.abort(),12500);
    try{
      const r=await fetch(url,{signal:task.signal,credentials:'omit'});
      if(!r.ok)throw Error('無法連線');
      const data=await r.json();
      if(!closed&&job===task)done(data);
    }catch{if(!closed&&job===task)fail()}
    finally{clearTimeout(timer);if(job===task)job=null}
  }
  const favorite=p=>saved.favorites.some(f=>coords(f)===coords(p));
  const title=(text,control='',sub='')=>`<div class="pm-title"><div><h2>${esc(text)}</h2>${sub?`<small>${esc(sub)}</small>`:''}</div>${control}${round('back','close','關閉')}</div>`;
  function row(p,extra='',prefix=''){
    const n=rows.push(p)-1,[kind,color,glyph]=kinds[p.kind]||kinds.pin;
    const text=extra||p.address||(p.meters!==undefined?`${kind} · 距地圖中心 ${distance(p.meters)}`:`${kind} · ${coords(p)}`);
    return button('row:'+n,`${circle(prefix||glyph,prefix?'#969ca5':color)}<span><b>${esc(p.name)}</b><small>${esc(text)}</small></span>${i('next',15)}`,'pm-row');
  }
  const group=html=>`<div class="pm-group">${html}</div>`;
  const section=(text,action='')=>`<div class="pm-section"><strong>${text}</strong>${action}</div>`;
  function shortcuts(){
    return `<div class="pm-shortcuts">${Object.entries(tags).map(([key,[label,c]])=>{
      const item=saved.shortcuts[key];
      return button('tag:'+key,`${circle(key,c,26)}<b>${label}</b><small>${esc(item?.name||'加入')}</small>`,'pm-short');
    }).join('')}${button('new',circle('add','#007aff',28)+'<b>新增</b><small>地點</small>','pm-short')}</div>`;
  }
  function nearby(){
    return section('搜尋附近')+`<div class="pm-cats">${['food','cafe','shop','rail','green','park','hotel','health'].map(k=>{
      const [name,color,glyph]=kinds[k];
      return button('near:'+k,circle(glyph,color,19)+name,'pm-cat');
    }).join('')}</div>`;
  }
  function recent(){
    return saved.recent.length?section('最近使用',button('clear','清除'))+group(saved.recent.map(p=>row(p,'','history')).join('')):'';
  }
  const allPlaces=()=>unique([...Object.values(saved.shortcuts),...saved.favorites],160);
  function homeContent(){
    return section(button('library','資料庫 '+i('next',15),'pm-heading'),button('library',`${allPlaces().length} 個地點`))+
      shortcuts()+recent()+nearby()+`<div class="pm-foot">長按地圖即可放置圖釘<br>${out('https://www.openstreetmap.org/fixthemap','回報地圖問題')} · ${out(licenses,'圖資與授權')}</div>`;
  }
  function searchBar(){
    const hint=target==='start'?'搜尋起點':target==='end'?'搜尋目的地':tags[target]?`搜尋${tags[target][0]}地址`:'搜尋地圖';
    return `<form class="pm-search" role="search"><label>${i('search',21)}<input type="search" name="place" autocomplete="off" placeholder="${hint}" aria-label="${hint}" maxlength="120" enterkeyhint="search" value="${esc(query)}">${button('erase',i('close',14),'pm-erase','清除搜尋')}</label>
    ${page==='search'?button('back','取消','pm-cancel'):button('library',avatar,'pm-profile','我的資料庫')}</form>`;
  }
  function searchContent(){
    const routeTarget=['start','end'].includes(target);
    const here=routeTarget?group(button('here',circle('locate','#087cff')+'<b>我的位置</b>','pm-row')):'';
    if(!query.trim()&&!near)return here+(allPlaces().length?section('資料庫')+group(allPlaces().slice(0,5).map(p=>row(p)).join('')):'')+recent()+nearby();
    const label=near?`附近的${kinds[near][0]}`:searched?'搜尋結果':'建議地點';
    return section(label,near?button('area','搜尋這個區域'):'')+
      (pending?`<p role="status">${esc(pending)}</p>`:'')+
      (results.length?group(results.map(p=>row(p)).join('')):'')+
      (!near?button('submit',i('search',17)+' 搜尋「'+esc(query)+'」','pm-submit'):'')+
      (searched&&!results.length&&!pending?'<p>找不到相符地點，請試試完整地址或其他關鍵字</p>':'')+
      '<div class="pm-foot">搜尋服務 · '+out('https://photon.komoot.io/','Photon')+'</div>';
  }
  function library(){
    const locations=Object.entries(saved.shortcuts).map(([key,p])=>`<div class="pm-editrow">${row(p,tags[key][0],key)}${round('untag:'+key,'minus','移除'+tags[key][0])}</div>`).join('');
    return shortcuts()+(locations?group(locations):'')+
      section('喜好項目',button('new','新增地點'))+
      (saved.favorites.length?group(saved.favorites.map(p=>row(p)).join('')):'<p>點一下地點卡片上的愛心即可加入喜好項目</p>')+
      recent()+'<div class="pm-foot">地點與紀錄儲存在此裝置<br>'+out(licenses,'圖資與授權')+'</div>';
  }
  function layerOptions(){
    return `<div class="pm-layers">${Object.entries(layers).map(([k,[name,ico]])=>button('layer:'+k,
      `<span class="pm-preview pm-${k}">${i(ico,27)}</span><b>${name}</b>`,'pm-layer'+(saved.layer===k?' chosen':''))).join('')}</div>
      <p>開車模式會突顯主要道路，大眾運輸模式會標出軌道和車站</p><div class="pm-foot">${mapCredits} · ${out(licenses,'授權')}</div>`;
  }

  function detail(){
    const fav=favorite(point);
    const assign=Object.entries(tags).map(([key,[name]])=>{
      const match=saved.shortcuts[key]&&coords(saved.shortcuts[key])===coords(point);
      return button('assign:'+key,i(key,19)+(match?'移除':'設為')+name+(match?i('check',17):''),'pm-line');
    }).join('');
    return `<div class="pm-actions">${button('plan',i('route',21)+'路線','pm-primary')}${button('favorite',i('heart',20,fav)+(fav?'已加入':'喜好項目'),'pm-secondary')}</div>
    ${group(`<div class="pm-address"><small>地址</small><b>${esc(point.address||coords(point))}</b></div>`+
      button('copy',i('copy',18)+'複製座標','pm-line'))}
    ${section('資料庫')}${group(assign)}
    ${out(appleLink(point),i('open',18)+'在 Apple 地圖中打開','pm-apple')}
    <div class="pm-foot">${out('https://www.openstreetmap.org/fixthemap','回報地圖問題')} · ${out(licenses,'圖資與授權')}</div>`;
  }
  function turnIcon(m={}){
    if(m.type==='arrive')return i('flag',18);
    const dir=m.modifier||'';
    if(m.type==='depart'||dir==='straight')return i('straight',18);
    if(dir==='uturn')return i('uturn',18);
    return i(dir.includes('left')?'left':'route',18);
  }
  function directions(){
    const modeBar=`<div class="pm-modes">${Object.entries(modes).map(([key,[name,svg]])=>button('mode:'+key,i(svg,21),key===mode?'chosen':'',name)).join('')}</div>`;
    const fields=`<div class="pm-fields"><div>${button('start',i('locate',18)+`<span>${esc(origin?.name||'選擇起點')}</span>`)}${button('end',i('pin',18)+`<span>${esc(goal.name)}</span>`)}</div>${button('swap',i('swap',23),'','交換起點和目的地')}</div>`;
    const apple=out(appleLink(goal,origin,mode),i('open',17)+'在 Apple 地圖中查看路線','pm-apple');
    let result='';
    if(!origin)result=button('here',i('locate',18)+(locating?'定位中…':'從我的位置出發'),'pm-primary pm-wide');
    if(mode==='transit')result+='<p>班次與轉乘資訊可在 Apple 地圖中查詢</p>';
    else if(routeStatus)result+=`<p role="status">${esc(routeStatus)}</p>`+(routeStatus.includes('無法')?button('route','重新規劃','pm-submit'):'');
    else if(trip){
      result+=`<div class="pm-summary"><div><b>${duration(trip.seconds)}</b><small>${modes[mode][0]} · ${distance(trip.meters)}</small></div>${button('steps',showSteps?'收起':'步驟','pm-secondary')}</div>`;
      if(showSteps)result+=group(trip.steps.map(step=>`<div class="pm-step">${turnIcon(step.maneuver)}<span>${esc(instruction(step))}</span><small>${distance(step.distance)}</small></div>`).join(''));
    }
    return fields+modeBar+result+apple+`<div class="pm-foot">${out('https://routing.openstreetmap.de/','OSRM · FOSSGIS')} · ${out('https://www.openstreetmap.org/fixthemap','修正地圖')}</div>`;
  }
  function render(keepSearch=false){
    rows=[];
    sheet.dataset.page=page;
    if(!keepSearch){
      head.innerHTML=page==='home'||page==='search'?searchBar():
        page==='layers'?title('選擇地圖'):page==='library'?title('資料庫'):
        page==='detail'?title(point.name,round('share','share','分享地點'),kinds[point.kind]?.[0]||'地點'):title('路線');
    }
    body.innerHTML=page==='home'?homeContent():page==='search'?searchContent():page==='layers'?layerOptions():page==='library'?library():page==='detail'?detail():directions();
    body.scrollTop=0;
    $('.pm-controls [data-do="layers"]').innerHTML=i(layers[saved.layer][1],24);
  }
  function home(){
    cancelJob();page='home';query=near=target=pending='';fromSearch=false;
    markers.clearLayers();results=[];trip=origin=goal=point=null;snap(1);render();
  }
  function restore(){
    if(page==='layers'){
      page=backPage;snap(page==='library'?2:1);render();return;
    }
    cancelJob();
    if(page==='route'){
      point=goal;markers.clearLayers();page='detail';snap(1);
      if(point.kind==='here'){home();return}
      marker(point,'selected').addTo(markers);focus(point);render();return;
    }
    if(page==='search'&&['start','end'].includes(target)){
      page='route';target='';query=near=pending='';snap(1);render();drawRoute();
      if(!trip&&origin)route();
      return;
    }
    if(page==='detail'&&fromSearch&&results.length){
      page='search';snap(1);render();drawResults();return;
    }
    home();
  }
  function searchFor(what=''){
    cancelJob();page='search';target=what;near=query=pending='';searched=false;results=[];
    markers.clearLayers();
    snap(2);render();head.querySelector('input').focus({preventScroll:true});
  }
  function suggestions(){
    const q=clean(query);
    if(!q)return [];
    return unique([parsePoint(query),...allPlaces().concat(saved.recent).filter(p=>clean(p.name+(p.address||'')).includes(q)),...atlas.find(query)],10);
  }
  function submit(){
    if(near){nearbyPlaces(near);return}
    query=query.trim();
    if(!query)return;
    cancelJob();
    const coordinate=parsePoint(query);
    if(coordinate){choose(coordinate,true);return}
    results=suggestions();pending='正在搜尋…';searched=true;
    head.querySelector('input')?.blur();render(true);
    function finish(items,status=''){
      results=unique([...items,...results],12);
      pending=status;snap(results.length?1:2);render(true);
      drawResults();
    }
    request(formURL(query),data=>finish((data.features||[]).map(place)),()=>finish([],results.length?'連線失敗，先顯示裝置上找到的地點':'無法連上搜尋服務，請稍後再試'));
  }
  function nearbyPlaces(kind){
    cancelJob();page='search';near=kind;query=kinds[kind][0];searched=true;
    results=atlas.find('',kind);pending='';
    markers.clearLayers();
    if(!results.length)pending=map.getZoom()<15?'請放大地圖後再搜尋這個區域':'這個區域還沒有相符的地點，請移動地圖後再試';
    snap(1);render();
    for(const p of results)marker(p,'result',()=>choose(p)).addTo(markers);
  }
  function choose(p,pin=false){
    if(!valid(p)||closed)return;
    cancelJob();
    if(page==='search'&&target){
      if(tags[target]){saved.shortcuts[target]=p;save();message('已設為'+tags[target][0])}
      if(target==='new')addFavorite(p);
      if(target==='start'||target==='end'){
        if(target==='start')origin=p;else goal=p;
        target='';fromSearch=false;query=pending=near='';page='route';snap(1);route();return;
      }
      target='';
    }
    fromSearch=page==='search'&&!!results.length;
    pending='';point=p;page='detail';markers.clearLayers();snap(1);
    marker(p,'selected').addTo(markers);focus(p,pin?map.getZoom():p.kind==='area'?13:Math.max(16,map.getZoom()));
    render();
    if(!pin)remember(p);
    if(!p.address&&p.kind!=='here'&&p.kind!=='area'){
      const reverse=new URL('https://photon.komoot.io/reverse');
      reverse.searchParams.set('lat',p.lat);reverse.searchParams.set('lon',p.lon);reverse.searchParams.set('limit',1);
      request(reverse,data=>{
        const a=place(data.features?.[0]);
        if(!a||page!=='detail'||p!==point||map.distance(ll(a),ll(p))>280)return;
        point={...p,address:pin?`${a.name}附近${a.address?' · '+a.address:''}`:a.address||`${a.name}附近`};
        const address=$('.pm-address b');if(address)address.textContent=point.address;
      },()=>{});
    }
  }
  function addFavorite(p){
    if(p.kind==='here'||favorite(p))return;
    saved.favorites=unique([p,...saved.favorites],150);save();message('已加入喜好項目');
  }
  function route(){
    cancelJob();routeStatus='';trip=null;showSteps=false;drawRoute();
    if(!origin||mode==='transit'){render();return}
    if(map.distance(ll(origin),ll(goal))<5){routeStatus='起點和目的地相同，請選擇其他地點';render();return}
    routeStatus='正在規劃路線…';render();
    function unavailable(){routeStatus='無法取得這段路線，請換個起點或稍後再試';render()}
    routeTimer=setTimeout(()=>{
      if(closed||(page!=='route'&&!(page==='layers'&&backPage==='route')))return;
      lastRouteRequest=Date.now();
      request(routeURL(origin,goal,mode),data=>{
        const parsed=parseRoute(data);
        if(!parsed){unavailable();return}
        trip=parsed;routeStatus='';drawRoute();render();
      },unavailable);
    },Math.max(0,1100-(Date.now()-lastRouteRequest)));
  }
  function locate(asRoute){
    if(locating)return;
    if(!navigator.geolocation){message('無法使用定位，請搜尋地址或在地圖上長按');return}
    const id=++locationId;
    locating=true;
    const ctrl=$('.pm-controls [data-do="locate"]');
    ctrl.classList.add('pm-pulse');
    if(asRoute&&page==='route')render();
    function finish(){
      if(closed||id!==locationId)return false;
      locating=false;ctrl.classList.remove('pm-pulse');
      return true;
    }
    function error(e){
      if(!finish())return;
      if(asRoute&&page==='route')render();
      message(e?.code===1?'定位權限未開啟，仍可手動搜尋地址':'目前無法取得位置，請稍後再試');
    }
    try{
      navigator.geolocation.getCurrentPosition(pos=>{
        const p={name:'我的位置',kind:'here',lat:pos.coords.latitude,lon:pos.coords.longitude};
        if(!valid(p)){error();return}
        if(!finish())return;
        gps=p;currentMarker?.remove();currentMarker=marker(gps,'gps').addTo(map);
        ctrl.innerHTML=i('locate',24,true);
        if(asRoute){
          if(page==='layers')restore();
          if(page==='search')choose(p);
          else{origin=p;route()}
        }else{snap(0);focus(gps,17)}
      },error,{timeout:12000,maximumAge:30000,enableHighAccuracy:true});
    }catch{error()}
  }
  async function copy(text){
    try{await navigator.clipboard.writeText(text);message('已複製')}
    catch{if(!closed)window.prompt('複製以下內容',text)}
  }
  async function share(){
    const url=appleLink(point);
    if(!navigator.share){copy(url);return}
    try{await navigator.share({title:point.name,url})}catch(e){if(e.name!=='AbortError')copy(url)}
  }

  function onClick(e){
    const el=e.target.closest('button[data-do]');
    if(!el)return;
    const [action,value]=el.dataset.do.split(':');
    switch(action){
      case 'snap':if(!gesture?.moved)snap(tier===2?1:2);break;
      case 'in':map.zoomIn();break;
      case 'out':map.zoomOut();break;
      case 'retry':atlas.repaint(saved.layer);break;
      case 'locate':locate(false);break;
      case 'here':locate(true);break;
      case 'layers':
        if(page==='layers'){restore();break}
        backPage=page;page='layers';snap(1);render();break;
      case 'layer':saved.layer=value;save();atlas.repaint(value);restore();break;
      case 'library':page='library';snap(2);render();break;
      case 'clear':saved.recent=[];save();render();break;
      case 'back':restore();break;
      case 'tag':saved.shortcuts[value]?choose(saved.shortcuts[value]):searchFor(value);break;
      case 'untag':delete saved.shortcuts[value];save();render();break;
      case 'new':searchFor('new');break;
      case 'near':nearbyPlaces(value);break;
      case 'area':nearbyPlaces(near);break;
      case 'row':choose(rows[+value]);break;
      case 'submit':submit();break;
      case 'erase':searchFor(target);break;
      case 'share':share();break;
      case 'copy':copy(coords(point));break;
      case 'assign':
        if(saved.shortcuts[value]&&coords(saved.shortcuts[value])===coords(point))delete saved.shortcuts[value];
        else saved.shortcuts[value]=point;
        save();render();break;
      case 'favorite':
        if(favorite(point)){saved.favorites=saved.favorites.filter(p=>coords(p)!==coords(point));save();message('已從喜好項目移除')}
        else addFavorite(point);
        render();break;
      case 'plan':page='route';origin=null;goal=point;mode='car';snap(1);route();break;
      case 'start':case 'end':searchFor(action);break;
      case 'swap':
        if(!origin){searchFor('start');break}
        [goal,origin]=[origin,goal];route();break;
      case 'mode':if(mode!==value){mode=value;snap(1);route()}break;
      case 'route':route();break;
      case 'steps':showSteps=!showSteps;snap(showSteps?2:1);render();break;
    }
  }
  function onFocus(e){
    if(!e.target.matches('.pm-search input'))return;
    if(page==='home'){
      page='search';target='';near='';pending='';searched=false;
      $('.pm-profile').outerHTML=button('back','取消','pm-cancel');
      render(true);
    }
    snap(2);
  }
  function onInput(e){
    if(!e.target.matches('.pm-search input'))return;
    cancelJob();query=e.target.value;near='';searched=false;pending='';results=suggestions();markers.clearLayers();render(true);snap(2);
  }
  function onSubmit(e){e.preventDefault();submit()}
  function keys(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(page==='home')snap(0);else restore()}
  }
  function gripStart(e){
    if(e.target.closest('input,button:not(.pm-grip),a')||e.button!==0||!e.isPrimary)return;
    const k=levels();
    gesture={y:e.clientY,h:sheet.getBoundingClientRect().height,min:k[0],max:k[2],t:performance.now(),moved:false,id:e.pointerId};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function gripMove(e){
    if(gesture?.id!==e.pointerId)return;
    const dy=gesture.y-e.clientY;
    if(!gesture.moved&&Math.abs(dy)<4)return;
    gesture.moved=true;
    root.classList.add('pm-dragging');
    root.style.setProperty('--height',Math.max(gesture.min,Math.min(gesture.max,gesture.h+dy))+'px');
  }
  function gripEnd(e){
    if(gesture?.id!==e.pointerId)return;
    root.classList.remove('pm-dragging');
    if(gesture.moved){
      const k=levels(),dy=gesture.y-e.clientY;
      const h=gesture.h+dy;
      const closest=k.reduce((a,b,n)=>Math.abs(h-b)<Math.abs(h-k[a])?n:a,0);
      const fast=performance.now()-gesture.t<320&&Math.abs(dy)>28;
      snap(fast?Math.min(2,Math.max(0,tier+Math.sign(dy))):closest);
      const done=gesture;
      setTimeout(()=>{if(gesture===done)gesture=null},280);
    }else gesture=null;
  }
  const gestures={pointerdown:gripStart,pointermove:gripMove,pointerup:gripEnd,pointercancel:gripEnd};
  for(const drag of [grip,head])for(const [name,fn] of Object.entries(gestures))drag.addEventListener(name,fn);
  const events={click:onClick,focusin:onFocus,input:onInput,submit:onSubmit,keydown:keys};
  for(const [name,fn] of Object.entries(events))root.addEventListener(name,fn);
  function resize(){
    if(closed)return;
    map.invalidateSize({pan:false});snap(tier);
    const v=window.visualViewport;
    const gap=v?Math.max(0,root.getBoundingClientRect().bottom-v.height-v.offsetTop):0;
    root.style.setProperty('--kbd',Math.min(gap,root.clientHeight*.65)+'px');
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  window.visualViewport?.addEventListener('resize',resize);
  snap(1);render();
  return ()=>{
    closed=true;clearTimeout(noteTimer);cancelJob();
    observer.disconnect();window.visualViewport?.removeEventListener('resize',resize);
    for(const [name,fn] of Object.entries(events))root.removeEventListener(name,fn);
    for(const drag of [grip,head])for(const [name,fn] of Object.entries(gestures))drag.removeEventListener(name,fn);
    atlas.destroy();
  };
}
