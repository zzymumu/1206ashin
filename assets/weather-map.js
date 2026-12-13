/* Web Mercator viewport with point forecasts. Only visible base tiles are loaded. */
(() => {
'use strict';
const D=window.PhoneWeatherData,{ok,clamp,clock,esc,baseHour,num,windDir}=D;
const {icon}=window.PhoneWeatherSky;
const limit=85.05112878,wrap=lng=>((lng+180)%360+360)%360-180;
const world=z=>256*2**z;
const project=({lat,lon},z)=>[(lon+180)/360*world(z),(1-Math.asinh(Math.tan(clamp(lat,-limit,limit)*Math.PI/180))/Math.PI)/2*world(z)];
const unproject=([x,y],z)=>({lon:wrap(x/world(z)*360-180),lat:clamp(Math.atan(Math.sinh(Math.PI*(1-2*y/world(z))))*180/Math.PI,-limit,limit)});
function open(host,{p,rec,service,u,btn,circle,haptic,toast,visit,pick}){
  let zoom=7,center=p,selected=p,data=rec?.d,mode=service.state.opt.mode,step=0,play=0,oldPinch=0,changing=false;
  let records=[],sampleTimer=0,query,held,version=0,paintTick=0,paused=false;
  const keys=['temp','rain','wind'],names={temp:'氣溫',rain:'降雨機率',wind:'風速'};
  const stop=new AbortController(),touches=new Map();
  host.innerHTML='<div class="wa-tiles-map"><div></div></div><div class="wa-points"></div>'+
    '<header>'+circle('dismiss','關閉地圖','close')+btn('cycle','切換地圖資料',icon('layers',20)+'<b></b>','','wa-pill')+'</header>'+
    '<div class="wa-toolstack">'+circle('center','回到原位置','place')+circle('maplist','位置列表','list')+circle('in','放大','add')+circle('out','縮小','minus')+'</div>'+
    '<div class="wa-timebar"><div class="wa-maplabel"></div><div>'+circle('play','播放預報','play')+'<input aria-label="預報小時" type="range" value="0" min="0" max="12" step="1"><time>現在</time></div></div>'+
    '<div class="wa-mapcredit"><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></div>';
  const one=q=>host.querySelector(q),surface=one('.wa-tiles-map'),tiles=surface.firstChild,points=one('.wa-points'),slider=one('input');
  const bounds=()=>{const [x,y]=project(center,zoom);return [x-host.clientWidth/2,y-host.clientHeight/2]};
  const screenPt=loc=>{
    const [x,y]=project(loc,zoom),[bx,by]=bounds(),w=world(zoom);
    return [x-bx-Math.round((x-bx-host.clientWidth/2)/w)*w,y-by];
  };
  function drawTiles(){
    const [left,top]=bounds(),grid=2**zoom,keep=new Set(),old=new Map(Array.from(tiles.children).map(i=>[i.dataset.tile,i]));
    for(let x=Math.floor(left/256);x<Math.ceil((left+host.clientWidth)/256);x++){
      for(let y=Math.max(0,Math.floor(top/256));y<Math.min(grid,Math.ceil((top+host.clientHeight)/256));y++){
        const key=zoom+'/'+((x%grid+grid)%grid)+'/'+y;
        let img=old.get(key);keep.add(key);
        if(!img){
          img=new Image();img.alt='';img.draggable=false;img.dataset.tile=key;
          img.src='https://tile.openstreetmap.org/'+key+'.png';
          img.onerror=()=>{img.hidden=true;if(img.isConnected&&!one('.wa-map-warning')){
            const msg=document.createElement('div');msg.className='wa-map-warning';msg.textContent='部分底圖無法載入';host.append(msg);
          }};
          tiles.append(img);
        }
        img.style.transform='translate('+Math.round(x*256-left)+'px,'+Math.round(y*256-top)+'px)';
      }
    }
    old.forEach((t,k)=>{if(!keep.has(k))t.remove()});
  }
  function value(d){
    if(!d)return '—';
    const j=baseHour(d)+step,hs=d.hourly,c=d.current;
    if(mode==='rain')return ok(hs.precipitation_probability?.[j])?hs.precipitation_probability[j]+'%':'—';
    if(mode==='wind'){
      const dir=step?hs.wind_direction_10m?.[j]:c.wind_direction_10m;
      return (ok(dir)?windDir(dir)+' ':'')+u.speed(step?hs.wind_speed_10m?.[j]:c.wind_speed_10m);
    }
    return u.deg(step?hs.temperature_2m?.[j]:c.temperature_2m);
  }
  function paint(){
    one('header b').textContent=names[mode]+(mode==='wind'?' · '+u.u.wind:'');
    host.dataset.mode=mode;
    const positions=[];
    let html='';
    for(const t of [{...selected,d:data},...records]){
      const [x,y]=screenPt(t);
      if(x<0||y<0||x>host.clientWidth||y>host.clientHeight||positions.some(a=>Math.abs(a[0]-x)<72&&Math.abs(a[1]-y)<52))continue;
      positions.push([x,y]);
      const label=value(t.d);
      html+='<span style="left:'+x+'px;top:'+y+'px" class="wa-pin'+(t.id===selected.id?' wa-here':'')+'">'+esc(label)+'</span>';
    }
    points.innerHTML=html;
    const at=step&&data?.hourly?.time?.[baseHour(data)+step];
    one('.wa-timebar time').textContent=!step?'現在':at?clock(at):'+'+step+' 時';
    one('.wa-maplabel').innerHTML='<div><b>'+esc(selected.name)+'　'+esc(value(data))+'</b><small>'+(data?'逐時預報 · 點選地圖查看其他位置':changing?'正在取得天氣…':'此位置暫時沒有資料')+'</small></div>'+btn('visit','查看天氣','查看','','wa-pill');
  }
  async function samples(){
    const rect=host.getBoundingClientRect(),[left,top]=bounds(),pts=[];
    for(const y of [.23,.49,.73])for(const x of [.22,.72]){
      const v=unproject([left+rect.width*x,top+rect.height*y],zoom);
      pts.push({lat:+v.lat.toFixed(2),lon:+v.lon.toFixed(2)});
    }
    query?.abort();const token=query=new AbortController();
    try{
      const rows=await D.json(D.api,{latitude:pts.map(v=>v.lat).join(','),longitude:pts.map(v=>v.lon).join(','),timezone:'auto',
        current:'temperature_2m,wind_speed_10m,wind_direction_10m',hourly:'temperature_2m,wind_speed_10m,wind_direction_10m,precipitation_probability',forecast_days:2},token.signal);
      if(token.signal.aborted||!Array.isArray(rows))return;
      records=pts.map((v,i)=>({...v,d:rows[i]})).filter(v=>v.d?.current?.time&&v.d?.hourly?.time);paint();
    }catch{}
  }
  function update(final=true){
    if(stop.signal.aborted)return;
    paint();
    if(!final)return;
    drawTiles();clearTimeout(sampleTimer);query?.abort();
    sampleTimer=setTimeout(samples,850);
  }
  function zoomBy(delta){
    const z=clamp(zoom+delta,3,13);if(z===zoom)return;
    records=[];zoom=z;update();
  }
  function requestPlace(loc){
    const v=++version;
    selected=loc;center=loc;changing=true;data=service.get(loc)?.d;update();
    service.load(loc).then(res=>{
      if(v!==version||stop.signal.aborted)return;
      data=res?.d;changing=false;paint();
    });
    if(!loc.area&&loc.id!=='here')D.reverse(loc.lat,loc.lon,stop.signal).then(addr=>{
      if(v!==version||stop.signal.aborted||!addr)return;
      selected={...loc,name:addr.name,area:addr.area};paint();
    }).catch(()=>{});
  }
  function playPause(){
    const b=one('[data-wa=play]');
    if(play){clearInterval(play);play=0;b.innerHTML=icon('play');b.setAttribute('aria-label','播放預報');return}
    b.innerHTML=icon('pause');b.setAttribute('aria-label','暫停播放');
    play=setInterval(()=>{if(document.hidden||paused)return;step=(step+1)%13;slider.value=step;paint()},940);
  }
  slider.oninput=()=>{step=Number(slider.value);if(play)playPause();paint()};
  host.onclick=e=>{
    const action=e.target.closest('button')?.dataset.wa;
    switch(action){
      case 'cycle':mode=keys[(keys.indexOf(mode)+1)%3];paint();break;
      case 'in':zoomBy(1);break;
      case 'out':zoomBy(-1);break;
      case 'center':requestPlace(p);break;
      case 'visit':if(changing)toast('正在取得天氣');else visit(selected);break;
      case 'maplist':pick();break;
      case 'play':playPause();break;
    }
  };
  const gap=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  surface.onpointerdown=e=>{
    if(e.button!==0)return;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});surface.setPointerCapture(e.pointerId);paused=true;
    if(touches.size>1){oldPinch=gap();held=null;return}
    held={x:e.clientX,y:e.clientY,c:project(center,zoom),moved:false};
  };
  surface.onpointermove=e=>{
    if(!touches.has(e.pointerId))return;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size>1){
      const g=gap();
      if(g>oldPinch*1.36||g<oldPinch*.72){zoomBy(g>oldPinch?1:-1);oldPinch=g}
      return;
    }
    if(!held)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    if(!held.moved&&Math.hypot(dx,dy)<6)return;
    held.moved=true;center=unproject([held.c[0]-dx,held.c[1]-dy],zoom);
    tiles.style.transform='translate('+dx+'px,'+dy+'px)';
    cancelAnimationFrame(paintTick);paintTick=requestAnimationFrame(()=>update(false));
  };
  surface.onpointerup=surface.onpointercancel=e=>{
    touches.delete(e.pointerId);if(touches.size)return;
    paused=false;tiles.style.transform='';
    if(held&&!held.moved&&e.type==='pointerup'){
      const rect=surface.getBoundingClientRect(),[l,t]=bounds();
      const v=unproject([l+e.clientX-rect.left,t+e.clientY-rect.top],zoom);
      haptic(5);requestPlace(D.city(v.lat.toFixed(2)+'°, '+v.lon.toFixed(2)+'°','',+v.lat.toFixed(2),+v.lon.toFixed(2)));
    }else update();
    held=null;
  };
  const resize=new ResizeObserver(()=>update());resize.observe(host);update();
  return ()=>{stop.abort();version++;clearTimeout(sampleTimer);query?.abort();clearInterval(play);cancelAnimationFrame(paintTick);resize.disconnect()};
}
window.PhoneWeatherMap={open};
})();
