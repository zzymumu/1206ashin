(() => {
'use strict';
const D=window.PhoneWeatherData,S=window.PhoneWeatherSky;
if(!D||!S)return;
const {ok,round,esc,clamp,clock,mins,desc,windDir,airLabel,localTime,dayLabel,num,units,baseHour,phase}=D;
const {icon,symbol,scene,gradient}=S;
const btn=(a,label,body='',k='',cls='')=>'<button type="button" class="'+cls+'" data-wa="'+a+'" data-id="'+esc(k)+'" aria-label="'+esc(label)+'">'+(body||esc(label))+'</button>';
const circle=(a,label,g,cls='',k='',size=22)=>btn(a,label,icon(g,size),k,'wa-circle '+cls);
const head=(g,t)=>'<h3>'+icon(g,15)+'<span>'+t+'</span></h3>';
const pct=n=>ok(n)?round(n)+'%':'—';
const comma=t=>t.filter(Boolean).join('，');
const degreeRange=(r,u,i=0)=>{
  const a=r.temperature_2m_max?.[i],b=r.temperature_2m_min?.[i];
  return ok(a)&&ok(b)?'最高 '+u.deg(a)+'　最低 '+u.deg(b):'';
};
const modeNames={temp:'天氣狀況',rain:'降雨',wind:'風'};
const tempColor=x=>x<-8?'#abaffe':x<2?'#68bcff':x<12?'#5bdded':x<19?'#7ae2c2':x<23?'#a2e580':x<27?'#f7de59':x<32?'#ffb147':x<37?'#ff8244':'#ff5d59';
const rangeLabel={wind:'風速',rain:'降雨機率',temp:'氣溫'};
const arrow=(dir,n=20)=>ok(dir)?'<i class="wa-windarrow" style="transform:rotate('+dir+'deg)">'+icon('arrow',n)+'</i>':icon('wind',n);
const credit='<span>天氣資料與城市搜尋</span> <a href="https://open-meteo.com/" rel="noopener" target="_blank">Open-Meteo</a><br>空氣品質 <a href="https://atmosphere.copernicus.eu/" rel="noopener" target="_blank">CAMS</a> · 地名 <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© OpenStreetMap</a>';
function digest(d,u){
  const h=d.hourly,idx=baseHour(d),now=d.current;
  const wet=c=>c>=51,cur=now.weather_code;
  const i=h.weather_code?.findIndex((c,j)=>j>idx&&j<=idx+8&&ok(c)&&(wet(c)!==wet(cur)||!wet(cur)&&D.skyKind(cur)!==D.skyKind(c)&&Math.abs(cur-c)>1))??-1;
  const next=h.precipitation_probability?.slice(idx,idx+6).filter(ok)||[];
  const high=d.daily.temperature_2m_max?.[0];
  if(i>idx&&h.time[i]){
    const at=h.time[i].slice(11,16);
    return '預計 '+at+' 左右'+(wet(cur)&&!wet(h.weather_code[i])?'降水暫歇':'轉為'+desc(h.weather_code[i]))+'。';
  }
  const sentence=comma([desc(cur),now.is_day===0&&ok(d.daily.temperature_2m_min?.[0])?'最低氣溫 '+u.deg(d.daily.temperature_2m_min[0]):ok(high)?'最高氣溫 '+u.deg(high):'']);
  return next.length&&Math.max(...next)>=30?'未來 '+next.length+' 小時降雨機率最高 '+pct(Math.max(...next))+'。':sentence+'。';
}
function hourStrip(d,u,mode){
  const h=d.hourly,r=d.daily,start=baseHour(d),c=d.current,events=[];
  for(let i=start;i<Math.min(h.time.length,start+24);i++)events.push({at:i===start?c.time:h.time[i],i});
  for(const [key,g,t] of [['sunrise','dawn','日出'],['sunset','dusk','日落']])for(const at of r[key]||[]){
    if(at&&at>c.time&&at<=events.at(-1)?.at)events.push({at,g,t});
  }
  events.sort((a,b)=>a.at.localeCompare(b.at));
  return events.map(({at,i,g,t})=>{
    if(g)return btn('info',t+clock(at),'<span>'+clock(at)+'</span><div>'+symbol(g,1,29)+'</div><strong>'+t+'</strong>','sunset','wa-hour wa-event');
    const first=i===start,code=first?c.weather_code:h.weather_code?.[i],day=first?c.is_day:h.is_day?.[i];
    const time=first?'現在':at.slice(11,13)+'時',prob=h.precipitation_probability?.[i];
    const temp=first?c.temperature_2m:h.temperature_2m?.[i];
    const val=mode==='rain'?pct(prob):mode==='wind'?u.speed(first?c.wind_speed_10m:h.wind_speed_10m?.[i]):u.deg(temp);
    const glyph=mode==='wind'?arrow(first?c.wind_direction_10m:h.wind_direction_10m?.[i],24):symbol(code,day,29);
    const amount=h.precipitation?.[i],sub=mode==='rain'?ok(amount)&&amount>0?u.mm(amount)+' '+u.u.rain:'':mode==='wind'?windDir(h.wind_direction_10m?.[i]):prob>=30?pct(prob):'';
    return btn('hour',time+' '+desc(code)+' '+val+' '+sub,'<span>'+time+'</span><div>'+glyph+'<small>'+sub+'</small></div><strong>'+val+'</strong>',i,'wa-hour');
  }).join('');
}
function daily(d,u,mode){
  const r=d.daily,lows=r.temperature_2m_min||[],highs=r.temperature_2m_max||[];
  const floor=Math.min(...lows.filter(ok)),ceiling=Math.max(...highs.filter(ok)),range=Math.max(1,ceiling-floor);
  return r.time.slice(0,10).map((date,i)=>{
    const name=dayLabel(date,i),lo=lows[i],hi=highs[i],code=r.weather_code?.[i],prob=r.precipitation_probability_max?.[i];
    const info=mode==='wind'?arrow(r.wind_direction_10m_dominant?.[i],22):symbol(code,1,27);
    let bar='—';
    if(mode==='temp'&&ok(lo)&&ok(hi)){
      const l=clamp((lo-floor)/range*100,0,96),end=clamp((hi-floor)/range*100,l+4,100),where=clamp((d.current.temperature_2m-floor)/range*100,l,end);
      bar='<span>'+u.deg(lo)+'</span><i class="wa-scale"><b style="left:'+l+'%;right:'+(100-end)+'%;background:linear-gradient(90deg,'+tempColor(lo)+','+tempColor(hi)+')"></b>'+(!i?'<em style="left:'+where+'%"></em>':'')+'</i><span>'+u.deg(hi)+'</span>';
    }else if(mode==='rain'){
      bar='<span>'+pct(prob)+'</span><i class="wa-scale"><b style="width:'+clamp(prob||0,0,100)+'%;background:#68d2ff"></b></i><span>'+u.mm(r.precipitation_sum?.[i])+'<small> '+u.u.rain+'</small></span>';
    }else if(mode==='wind'){
      const sp=r.wind_speed_10m_max?.[i];
      bar='<span>'+windDir(r.wind_direction_10m_dominant?.[i])+'</span><i class="wa-scale"><b style="width:'+clamp(sp/Math.max(1,...r.wind_speed_10m_max?.filter(ok)||[])*100||0,0,100)+'%;background:#87ebe1"></b></i><span>'+u.speed(sp)+'<small> '+u.u.wind+'</small></span>';
    }
    const chance=mode==='temp'&&prob>=30?'<small>'+pct(prob)+'</small>':'';
    const label=mode==='temp'?degreeRange(r,u,i):mode==='rain'?pct(prob):u.speed(r.wind_speed_10m_max?.[i])+u.u.wind;
    return btn('day',name+' '+desc(code)+' '+label,'<strong>'+name+'</strong><div class="wa-code">'+info+chance+'</div><div class="wa-range">'+bar+'</div>',i,'wa-day');
  }).join('');
}
function sunGraph(d){
  const rise=mins(d.daily.sunrise?.[0]),set=mins(d.daily.sunset?.[0]),now=mins(d.current.time);
  const usingToday=ok(rise)&&ok(set)&&set>rise;
  if(!usingToday)return '';
  const x=now/1440*160,a=rise/1440*160,b=set/1440*160;
  function y(v){
    if(v>=a&&v<=b)return 31-25*Math.sin((v-a)/(b-a)*Math.PI);
    return 31+12*Math.sin(((v<a?v+160:v)-b)/(160-b+a)*Math.PI);
  }
  const points=Array.from({length:161},(_,i)=>i+','+y(i).toFixed(2)).join(' ');
  return '<svg class="wa-sunplot" viewBox="0 0 160 48"><polyline points="'+points+'" fill="none" stroke="#ffffff60" stroke-width="2.4"/><path d="M0 31H160" stroke="#ffffffb9" stroke-width=".9"/><polyline points="'+points+'" fill="none" stroke="#ffdc80" stroke-width="3.4" style="clip-path:inset(0 0 17px)"/><circle r="4.8" cx="'+x+'" cy="'+y(x)+'" fill="#fff"/></svg>';
}
function lunar(){
  const m=phase(),w=Math.abs(Math.cos(m.f*2*Math.PI))*27,side=m.f<.5?1:0,inner=m.f<.25||m.f>=.75?1-side:side;
  return '<svg class="wa-luna" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#172336"/><path fill="#f3f2ee" d="M30 3A27 27 0 0 '+side+' 30 57A'+w+' 27 0 0 '+inner+' 30 3"/></svg>';
}
function tiles(rec,u){
  const {d,a}=rec,h=d.hourly,r=d.daily,c=d.current,i=baseHour(d),uv=h.uv_index?.[i],t=mins(c.time);
  const uvLevel=!ok(uv)?'':uv<3?'低':uv<6?'中等':uv<8?'高':uv<11?'非常高':'極高';
  const am=t<mins(r.sunrise?.[0])||t>=mins(r.sunset?.[0]),tomorrow=t>=mins(r.sunset?.[0]),sun=am?'日出':'日落';
  const sunrise=clock(r.sunrise?.[tomorrow?1:0]),sunset=clock(r.sunset?.[tomorrow?1:0]);
  const tile=(key,title,val,mid='',foot='',cls='')=>btn('info',title+' '+String(val).replace(/<[^>]+>/g,''),head(key,title)+'<strong>'+val+'</strong>'+mid+'<p>'+foot+'</p>',key,'wa-tile wa-card '+cls);
  const metric=(n,unit)=>n+'<small> '+unit+'</small>';
  const marker=(v,max,kind)=>'<div class="wa-band '+kind+'">'+(ok(v)?'<i style="left:'+clamp(100*v/max,1,99)+'%"></i>':'')+'</div>';
  const wind=c.wind_direction_10m,dew=h.dew_point_2m?.[i],pp=r.precipitation_probability_max?.[0];
  const w=tile('wind','風','<span>'+u.speed(c.wind_speed_10m)+metric('',u.u.wind)+'</span>','<div class="wa-compass"><span>北</span><span>東</span><span>南</span><span>西</span><i style="transform:rotate('+(wind||0)+'deg)"></i></div>',
    '陣風 '+u.speed(c.wind_gusts_10m)+' '+u.u.wind+'<br>'+windDir(wind)+'風 '+num(wind)+'°','wa-broad wa-wind');
  return '<div class="wa-tiles">'+
    (ok(a?.us_aqi)?tile('air','空氣品質',round(a.us_aqi)+' · '+airLabel(a.us_aqi),marker(a.us_aqi,300,'wa-airscale'),'美國空氣品質指標','wa-broad wa-air'):'')+
    tile('uv','紫外線指數',num(uv),'<b>'+uvLevel+'</b>'+marker(uv,12,'wa-uv'),'今天最高 '+num(r.uv_index_max?.[0]))+
    tile('sunset',sun,am?sunrise:sunset,sunGraph(d),(am?'日落 '+sunset:'日出 '+sunrise))+
    w+
    tile('temp','體感溫度',u.deg(c.apparent_temperature),'','實際氣溫 '+u.deg(c.temperature_2m))+
    tile('rain','降雨量',metric(u.mm(r.precipitation_sum?.[0]),u.u.rain),'<b>今天預估</b>','降雨機率 '+pct(pp))+
    tile('humid','濕度',pct(c.relative_humidity_2m),'','露點 '+u.deg(dew))+
    tile('look','能見度',metric(u.distance(h.visibility?.[i]),u.u.dist),'','雲量 '+pct(c.cloud_cover))+
    tile('pressure','氣壓',metric(u.pressure(c.pressure_msl),u.u.pres),'<div class="wa-pressure">'+marker((c.pressure_msl??NaN)-970,80,'')+'</div>','海平面氣壓')+
    tile('moon','月相',phase().name,lunar(),'照明度約 '+phase().lit+'%','wa-moon')+
    '</div>';
}
function create({key,appWindow:app,toast,haptic,widget}){
  let view;
  const service=D.create(key,reason=>{syncWidget();view?.changed(reason)});
  const {state:s,selected,list,get,load,save,errors,pending}=service;
  // The lock screen, gallery and all instances use the same selected city.
  function desktop(){
    const p=selected(),rec=get(p),d=rec?.d,c=d?.current,u=units(s.opt),error=p&&errors.has(p.id),old=rec&&Date.now()-rec.at>service.ttl;
    const h=d?.hourly,base=c&&h?baseHour(d):0;
    const hours=h?.time?.slice(base+1,base+5).map((t,j)=>{
      const i=base+j+1;
      return {time:t.slice(11,13)+"時",temp:u.deg(h.temperature_2m[i]),glyph:symbol(h.weather_code?.[i],h.is_day?.[i]??c?.is_day,20)};
    })||[];
    return {
      place:p?.name||(s.locating?"正在定位…":"天氣"),temp:c?u.deg(c.temperature_2m):"—°",
      label:c?desc(c.weather_code):error?"無法取得天氣":p?"更新中…":s.locating?"我的位置":"選擇城市",
      range:old||error&&d?"上次更新 "+localTime(d.timezone,rec.at):d?degreeRange(d.daily,u):error?"點一下重試":p?"":"點一下查看天氣",
      glyph:c?symbol(c.weather_code,c.is_day,21):icon("cloud",21),background:gradient(d),hours
    };
  }
  function syncWidget(){
    document.getElementById("homeScreen")?.dispatchEvent(new Event("hd-weather"));
    if(!widget)return;
    const p=selected(),c=get(p)?.d?.current,u=units(s.opt);
    const lock=document.getElementById("lockWeatherLabel"),glyph=document.getElementById("lockWeatherEmoji");
    if(lock)lock.textContent=c?p.name+" · "+u.deg(c.temperature_2m):s.locating?"正在定位…":p?.name||"選擇城市";
    if(glyph)glyph.innerHTML=c?symbol(c.weather_code,c.is_day,16):icon("cloud",14);
  }
  function reloadWidget(){
    if(!selected()||selected().id==='here')service.locate(true,true);
    else load(selected(),true);
    syncWidget();
  }
  function close(){view?.destroy();view=null}
  function open(){
    close();view=mount();view.begin();
  }
  function mount(){
    app.innerHTML='<div class="wa-sky" aria-hidden="true"></div><div class="app-status-spacer"></div><section class="wa-root" aria-label="天氣"><main class="wa-main"></main><div class="wa-layer"></div><div class="wa-extra"></div></section><div class="app-homebar" role="button" aria-label="回到主畫面"></div>';
    const root=app.querySelector('.wa-root'),main=root.firstElementChild,layer=main.nextElementSibling,extra=layer.nextElementSibling,sky=S.background(app.firstElementChild);
    const one=(q,base=root)=>base.querySelector(q);
    const controller=new AbortController(),{signal}=controller;
    const valid=()=>root.isConnected&&!signal.aborted;
    let page='main',dialog='',preview=null,previewSource='',results=[],editing=false,request,tick,debounce,prevQuery='',worker=0,drag,swipe,stopClick=false;
    let disposeExtra=null,desiredLocation=false,refreshing=false,refreshStart,scrollFrame=0;
    const place=()=>preview||selected();
    const currentUnits=()=>units(s.opt);
    function statusBar(d){
      const u=currentUnits(),p=place(),mode=s.opt.mode;
      const label=p.id==='here'&&p.name!=='我的位置'?'<small>'+icon('pin',11)+' 我的位置</small>':'';
      const c=d.current;
      const title='<h1>'+esc(p.name)+'</h1>';
      const now=u.deg(c.temperature_2m),weather=desc(c.weather_code);
      return '<header class="wa-hero">'+label+title+'<div class="wa-big">'+now+'</div><strong>'+weather+'</strong><p>'+degreeRange(d.daily,u)+'</p></header>'+
        '<div class="wa-condensed">'+title+'<p>'+now+' <i></i> '+weather+'</p></div>'+
        '<section class="wa-card wa-hours"><div class="wa-summary"><span>'+(mode==='temp'?digest(d,u):mode==='rain'?'降雨機率與降雨量':'風速與風向（'+u.u.wind+'）')+'</span>'+
        btn('modes','切換預報內容',icon(mode==='temp'?'cloud':mode,19)+icon('down',10),'','wa-mode')+'</div>'+
        '<div class="wa-strip">'+hourStrip(d,u,mode)+'</div></section>'+
        '<section class="wa-card wa-days" data-mode="'+mode+'">'+head('calendar','10 天天氣預報'+(mode==='temp'?'':' · '+rangeLabel[mode]))+daily(d,u,mode)+'</section>';
    }
    function bottom(){
      if(preview)return '<div class="wa-preview-nav">'+circle('previewBack','取消','close')+btn('add','加入城市','加入','','wa-pill wa-save')+'</div>';
      const dots=list().map(p=>btn('select',p.name,p.id==='here'?icon('pin',13):'<i></i>',p.id,p.id===selected()?.id?'wa-selected':'')).join('');
      return '<nav class="wa-toolbar">'+circle('map','顯示地圖','map','',null,24)+'<div class="wa-dots">'+dots+'</div>'+circle('list','位置列表','list','',null,25)+'</nav>';
    }
    function mapCard(d){
      return btn('map','檢視天氣地圖',head('map','天氣地圖')+'<span class="wa-map-art">'+icon('map',37)+'<span>'+esc(place().name)+'<small>'+degreeRange(d.daily,currentUnits())+'</small></span>'+icon('right',16)+'</span>','','wa-card wa-map-card');
    }
    function paint(keep=false){
      if(!valid()||page!=='main')return;
      const p=place();if(!p){showList();return}
      const prior=one('.wa-scroll'),scroll=keep?prior?.scrollTop||0:0,strip=keep?one('.wa-strip')?.scrollLeft||0:0;
      const rec=get(p),d=rec?.d,err=errors.has(p.id),waiting=pending.has(p.id),aged=rec&&Date.now()-rec.at>service.ttl;
      root.classList.toggle('wa-preview',!!preview);root.classList.toggle('wa-night',!!d&&!d.current.is_day);
      sky.set(d);main.classList.remove('wa-moving');
      const updated=rec?localTime(d.timezone,rec.at,true):'';
      let html;
      if(d){
        const stale=err||aged?'<div class="wa-stale">'+(waiting?'正在更新':'無法更新')+' · 上次更新 '+updated+'</div>':'';
        html=statusBar(d).replace('<section class="wa-card wa-hours">',stale+'<section class="wa-card wa-hours">')+
          '<div class="wa-weather-cards">'+tiles(rec,currentUnits())+'</div>'+mapCard(d)+
          '<footer>'+btn('refresh','更新天氣',icon('reload',13)+'<span>'+(waiting?'正在更新':'更新於 '+updated)+'</span>')+
          esc(p.name)+(p.area&&p.area!==p.name?'，'+esc(p.area):'')+'<br>'+credit+'</footer>';
      }else{
        html='<div class="wa-loading"><h1>'+esc(p.name)+'</h1><strong>—°</strong><p>'+(err?'暫時無法取得天氣':'正在更新天氣…')+'</p>'+
          (err?btn('refresh','再試一次','','','wa-pill')+(preview?'':btn('list','其他城市','','','wa-pill')):'<i class="wa-spinner"></i>')+'</div>';
      }
      main.innerHTML='<div class="wa-scroll"><div class="wa-feed">'+html+'</div></div>'+bottom();
      const sc=one('.wa-scroll'),row=one('.wa-strip');
      sc.scrollTop=scroll;if(row)row.scrollLeft=strip;
      function collapse(){
        if(!sc.isConnected)return;
        const y=sc.scrollTop;
        main.style.setProperty('--fade',clamp((y-44)/90,0,1));
        main.classList.toggle('wa-shrunk',y>115);
      }
      sc.onscroll=()=>{cancelAnimationFrame(scrollFrame);scrollFrame=requestAnimationFrame(collapse)};collapse();
      const dot=one('.wa-dots .wa-selected');if(dot)dot.parentNode.scrollLeft=dot.offsetLeft-(dot.parentNode.clientWidth-dot.offsetWidth)/2;
    }
    function setPage(next){
      page=next;root.dataset.page=next;root.classList.remove('wa-searching');main.inert=next!=='main';layer.hidden=next==='main';
      if(next==='main'){clearTimeout(debounce);request?.abort();worker++;layer.replaceChildren();editing=false;adjust()}
    }
    function show(p,dir=0){
      if(!p)return;
      desiredLocation=false;preview=null;dismiss();setPage('main');
      service.choose(p);service.refresh(p);paint();
      if(dir&&!matchMedia('(prefers-reduced-motion: reduce)').matches)main.animate([{transform:'translateX('+(dir*21)+'%)',opacity:.26},{transform:'none',opacity:1}],{duration:245,easing:'ease-out'});
    }
    function previewCity(p,from='list'){
      if(!p)return;
      const old=list().find(t=>D.same(p,t));
      if(old){show(old);return}
      desiredLocation=false;dismiss();preview=p;previewSource=from;setPage('main');load(p,false,true);paint();
    }
    function tileHTML(p){
      const rec=get(p),d=rec?.d,c=d?.current,u=currentUnits(),old=rec&&Date.now()-rec.at>service.ttl;
      const low=d?degreeRange(d.daily,u):'',err=errors.has(p.id);
      const time=old?'上次更新 '+localTime(d.timezone,rec.at):p.id==='here'?'我的位置':d?localTime(d.timezone)||clock(c.time):p.area;
      return '<div class="wa-town" data-kind="'+scene(d).kind+'" style="background:'+S.thumbnail(d)+'"><span><b>'+esc(p.name)+'</b><small>'+esc(time)+'</small><em>'+(d?desc(c.weather_code):err?'點一下重試':'正在更新…')+'</em></span>'+
        '<span><strong>'+(c?u.deg(c.temperature_2m):'—°')+'</strong><em>'+low+'</em></span></div>';
    }
    function cards(){
      const dest=one('.wa-saved');if(!dest)return;
      dest.innerHTML=list().map(p=>'<div data-place="'+esc(p.id)+'" class="wa-swipe">'+
        circle('remove','移除'+p.name,'trash','wa-red',p.id)+
        '<div class="wa-cover">'+(editing?circle('reveal','移除'+p.name,'minus','wa-minus',p.id,15):'')+
        btn('select',p.name,tileHTML(p),p.id,'wa-open-city')+(editing&&p.id!=='here'?circle('grip','重新排列 '+p.name,'drag','wa-grip',p.id):'')+'</div></div>').join('');
    }
    function listHeader(){
      const h=one('.wa-list-nav');if(!h)return;
      h.innerHTML=(selected()?circle('listBack','返回','back'):'<span></span>')+'<h1>天氣</h1>'+(editing?btn('edit','完成','','','wa-pill'):circle('options','更多選項','more'));
    }
    function showList(){
      desiredLocation=false;dismiss();preview=null;setPage('list');
      sky.set(null);editing=false;results=[];prevQuery='';
      layer.innerHTML='<section class="wa-locations"><div class="wa-list-nav"></div>'+
        '<div class="wa-searchbar"><label>'+icon('search',20)+'<input type="search" id="wa-query" placeholder="搜尋城市或機場" aria-label="搜尋城市或機場" autocomplete="off" autocapitalize="off" enterkeyhint="search"></label>'+btn('cancelSearch','取消')+'</div>'+
        '<div class="wa-list-scroll"><div class="wa-catalog"><div class="wa-saved"></div><div class="wa-local"></div></div><div class="wa-matches" hidden></div><footer>'+credit+'</footer></div></section>';
      listHeader();cards();localChoice();
      const field=one('#wa-query');
      field.onfocus=()=>{desiredLocation=false;root.classList.add('wa-searching');if(editing){editing=false;listHeader();cards()}};
      field.oninput=e=>{if(!e.isComposing)query(field.value)};
      field.oncompositionend=()=>query(field.value);
      field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){field.blur();query(field.value,true)}};
      const batch=++worker,queue=list().slice();
      async function fill(){
        while(batch===worker&&valid()&&page==='list'&&queue.length){
          const p=queue.shift();await load(p);
        }
      }
      fill();fill();
    }
    function localChoice(){
      const container=one('.wa-local');if(!container)return;
      const empty=!list().length;
      let html='';
      if(!s.current||s.geoError)html=btn('locate','使用目前位置',icon('pin',16)+(s.locating?'正在定位…':'使用目前位置'),'','wa-locate')+
        '<p role="status">'+esc(s.geoError||(empty?'也可以直接搜尋城市':'') )+'</p>';
      if(empty){
        html+='<h2>常用城市</h2><div class="wa-quick">'+['台北','新加坡','香港','上海','東京','高雄'].map(name=>btn('quick',name,'',name)).join('')+'</div>';
      }
      container.innerHTML=html;
    }
    function query(raw,instant=false){
      const q=raw.trim();
      request?.abort();clearTimeout(debounce);prevQuery=q;
      const box=one('.wa-matches');
      if(!box)return;
      box.hidden=!q;one('.wa-catalog').hidden=!!q;
      if(!q){box.innerHTML='';return}
      const draw=(list,msg='')=>{
        results=list;
        box.innerHTML=list.map((p,i)=>btn('result',p.name+' '+p.area,icon('search',17)+'<span>'+esc(p.name)+(p.area!==p.name?'<small>'+esc(p.area)+'</small>':'')+'</span>'+(service.list().some(c=>D.same(c,p))?icon('check',18):''),i,'wa-match')).join('')+
          (msg?'<p role="status">'+esc(msg)+'</p>':'');
      };
      const quick=D.localFind(q);
      draw(quick,quick.length?'':q.length<2?'請多輸入一個字':'正在搜尋…');
      if(q.length<2)return;
      request=new AbortController();
      const sig=request.signal;
      debounce=setTimeout(async()=>{
        try{
          const out=await D.search(q,sig);
          if(!sig.aborted&&box.isConnected)draw(out,out.length?'':'找不到城市，試試其他名稱。');
        }catch{if(!sig.aborted&&box.isConnected&&!quick.length)draw([],'目前無法連線搜尋，請稍後再試。')}
      },instant?0:330);
    }
    function cancelSearch(){
      const f=one('#wa-query');if(!f)return;
      f.blur();f.value='';root.classList.remove('wa-searching');query('');
    }
    function dismiss(){
      disposeExtra?.();disposeExtra=null;
      dialog='';extra.hidden=true;extra.replaceChildren();layer.inert=false;main.inert=page!=='main';
    }
    function popup(type,body){
      dismiss();dialog=type;extra.hidden=false;main.inert=true;layer.inert=true;
      extra.innerHTML=btn('dismiss','關閉選單','<span></span>','','wa-shade')+body;
    }
    const option=(a,t,g,k='',checked=false)=>btn(a,t,'<span>'+esc(t)+'</span>'+(checked||g?icon(checked?'check':g,19):''),k,'wa-option'+(checked?' wa-checked':''));
    function options(){
      popup('options','<section class="wa-menu" role="dialog">'+(list().length?option('edit','編輯列表','list'):'')+
        option('locate','使用目前位置','pin')+option('units','單位','right')+
        '<hr>'+option('unit','攝氏度 °C','temp','f:0',!s.opt.f)+option('unit','華氏度 °F','temp','f:1',s.opt.f)+'</section>');
    }
    function modes(){
      popup('modes','<section class="wa-menu wa-modes" role="dialog">'+Object.entries(modeNames).map(([k,t])=>option('mode',t,k==='temp'?'cloud':k,k,k===s.opt.mode)).join('')+'</section>');
      const b=one('.wa-mode'),menu=one('.wa-modes');
      menu.style.top=clamp(b.getBoundingClientRect().bottom-root.getBoundingClientRect().top+6,6,root.clientHeight-menu.offsetHeight-10)+'px';
    }
    function unitSheet(){
      const rows=[['溫度','f',[['0','攝氏度（°C）'],['1','華氏度（°F）']]],['風速','wind',[['kph','公里/小時'],['ms','公尺/秒'],['mph','英里/小時'],['kn','節']]],['降雨量','inch',[['0','毫米'],['1','英寸']]],['距離','mi',[['0','公里'],['1','英里']]],['氣壓','hg',[['0','百帕'],['1','英寸汞柱']]]];
      const y=one('.wa-unit-body')?.scrollTop||0;
      const html=rows.map(([name,k,opts])=>'<h3>'+name+'</h3><div>'+opts.map(([v,label])=>option('unit',label,'',k+':'+v,k==='wind'?s.opt.wind===v:String(+s.opt[k])===v)).join('')+'</div>').join('');
      popup('units','<section class="wa-sheet" role="dialog" aria-label="單位"><header><span></span><b>單位</b>'+circle('dismiss','完成','check')+'</header><div class="wa-unit-body">'+html+'</div></section>');
      one('.wa-unit-body').scrollTop=y;
    }
    function inspect(metric,idx=0,hour){
      const rec=get(place());if(!rec||!window.PhoneWeatherChart)return;
      popup('info','<section class="wa-sheet wa-chart" role="dialog" aria-label="天氣狀況"></section>');
      disposeExtra=window.PhoneWeatherChart.open(one('.wa-chart'),{rec,metric,idx,hour,u:currentUnits(),haptic,btn,circle});
    }
    function mapView(){
      const p=place();if(!p||!window.PhoneWeatherMap)return;
      popup('map','<section class="wa-map" role="dialog" aria-label="天氣地圖"></section>');
      disposeExtra=window.PhoneWeatherMap.open(one('.wa-map'),{p,rec:get(p),service,u:currentUnits(),btn,circle,haptic,toast,
        visit:pp=>previewCity(pp,'map'),pick:()=>{dismiss();showList()}});
    }
    function locate(){
      desiredLocation=true;dismiss();cancelSearch();
      service.locate(true,true);
    }
    function reorder(i,j){
      if(i===j||i<0||j<0||j>=s.items.length)return;
      s.items.splice(j,0,s.items.splice(i,1)[0]);save();cards();syncWidget();haptic(6);
    }
    function refresh(){
      if(refreshing||!place())return;
      const p=place();refreshing=true;
      const promise=p.id==='here'?service.locate(false,true).then(v=>v?load(v,false,true):s.current===p?load(p,true,true):null):load(p,true,true);
      main.classList.add('wa-updating');
      promise.finally(()=>{refreshing=false;if(valid()){main.classList.remove('wa-updating');if(page==='main'&&p===place())paint(true)}});
    }
    function act(a,k,b){
      const mode=s.opt.mode,rec=get(place());
      switch(a){
        case 'list':showList();break;
        case 'listBack':show(selected());break;
        case 'locate':locate();break;
        case 'cancelSearch':cancelSearch();break;
        case 'quick':previewCity(D.localFind(k)[0]);break;
        case 'result':previewCity(results[+k]);break;
        case 'select':if(!editing)show(list().find(p=>p.id===k));break;
        case 'add':{
          if(preview){const add=preview;if(!service.add(add))toast('儲存空間不足，城市僅保留於此次遊戲');haptic(6);show(add)}break;
        }
        case 'previewBack':{
          const q=prevQuery,from=previewSource;preview=null;
          if(from==='map'&&selected()){show(selected());mapView()}
          else{showList();if(q){one('#wa-query').value=q;root.classList.add('wa-searching');query(q)}}
          break;
        }
        case 'options':options();break;
        case 'edit':dismiss();editing=!editing;cancelSearch();listHeader();cards();break;
        case 'remove':service.remove(k);if(!list().length)editing=false;cards();listHeader();localChoice();haptic(5);break;
        case 'reveal':b.closest('.wa-swipe').classList.add('wa-reveal');break;
        case 'units':unitSheet();break;
        case 'unit':{
          const [name,v]=k.split(':');s.opt[name]=name==='wind'?v:v==='1';save();syncWidget();
          if(dialog==='units')unitSheet();else dismiss();
          cards();break;
        }
        case 'modes':modes();break;
        case 'mode':s.opt.mode=k;save();dismiss();paint(true);break;
        case 'map':mapView();break;
        case 'info':inspect(k==='temp'?'feel':k==='rain'?'amount':k);break;
        case 'day':inspect(mode,+k);break;
        case 'hour':if(rec)inspect(mode,Math.max(0,rec.d.daily.time.indexOf(rec.d.hourly.time[+k].slice(0,10))),+k);break;
        case 'refresh':refresh();break;
        case 'dismiss':dismiss();break;
      }
    }
    root.onclick=e=>{
      if(stopClick&&e.detail){stopClick=false;e.preventDefault();return}
      const b=e.target.closest('[data-wa]');if(!b||b.disabled)return;
      act(b.dataset.wa,b.dataset.id,b);
    };
    root.onkeydown=e=>{
      if(e.key==='Escape'){
        if(dialog)dismiss();
        else if(root.classList.contains('wa-searching'))cancelSearch();
        else if(preview)act('previewBack');
        else if(page==='list'&&selected())show(selected());
      }
      const grip=e.target.closest('.wa-grip');
      if(grip&&['ArrowUp','ArrowDown'].includes(e.key)){
        const i=s.items.findIndex(p=>p.id===grip.dataset.id);reorder(i,i+(e.key==='ArrowUp'?-1:1));e.preventDefault();
      }
    };
    root.onpointerdown=e=>{
      if(!e.isPrimary)return;
      stopClick=false;swipe=null;
      if(dialog||e.target.closest('.wa-strip,.wa-dots,.wa-toolbar,.wa-red,input,a'))return;
      const shown=one('.wa-reveal');
      if(shown){shown.classList.remove('wa-reveal');stopClick=true;return}
      const row=e.target.closest('.wa-swipe');
      if(row&&e.target.closest('.wa-grip')){
        const idx=s.items.findIndex(p=>p.id===row.dataset.place);
        drag={row,y:e.clientY,idx,to:idx};row.classList.add('wa-lift');row.setPointerCapture(e.pointerId);return;
      }
      if(row&&!editing||page==='main'&&!preview)swipe={row,x:e.clientX,y:e.clientY,dx:0};
    };
    root.onpointermove=e=>{
      if(!e.isPrimary||dialog)return;
      if(drag){
        const rows=Array.from(layer.querySelectorAll('.wa-swipe:not([data-place="here"])'));
        drag.to=0;
        rows.forEach((r,i)=>{if(e.clientY>=r.getBoundingClientRect().top)drag.to=i;r.classList.remove('wa-target')});
        rows[drag.to]?.classList.add('wa-target');
        drag.row.lastElementChild.style.transform='translateY('+(e.clientY-drag.y)+'px)';
        const sc=one('.wa-list-scroll'),box=sc.getBoundingClientRect();
        if(e.clientY<box.top+45)sc.scrollTop-=10;else if(e.clientY>box.bottom-50)sc.scrollTop+=10;
        return;
      }
      if(!swipe)return;
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(!swipe.dx&&(Math.abs(dy)>11||swipe.row&&dx>9)){swipe=null;return}
      if(!swipe.dx&&Math.abs(dx)<9)return;
      const target=swipe.row||main;
      target.setPointerCapture(e.pointerId);
      swipe.dx=dx;stopClick=true;
      if(swipe.row){
        swipe.row.classList.add('wa-dragging');
        target.style.setProperty('--slide',clamp(dx,-94,0)+'px');
      }else{
        const i=list().findIndex(p=>p.id===place()?.id),blocked=dx>0?i<=0:i===list().length-1;
        main.classList.add('wa-moving');
        one('.wa-scroll').style.transform='translateX('+dx*(blocked ? .13 : .74)+'px)';
      }
    };
    function finish(e){
      const cancel=e.type==='pointercancel';
      if(drag){
        drag.row.classList.remove('wa-lift');drag.row.lastElementChild.style.transform='';
        one('.wa-target')?.classList.remove('wa-target');if(!cancel)reorder(drag.idx,drag.to);drag=null;return;
      }
      if(!swipe)return;
      const {row,dx}=swipe;swipe=null;
      if(row){
        row.classList.toggle('wa-reveal',!cancel&&dx<-32);row.classList.remove('wa-dragging');row.style.removeProperty('--slide');
      }else{
        main.classList.remove('wa-moving');
        const sc=one('.wa-scroll');if(sc)sc.style.transform='';
        if(!cancel&&Math.abs(dx)>43){
          const i=list().findIndex(p=>p.id===place()?.id),dir=dx>0?-1:1,next=list()[i+dir];
          if(next){haptic(4);show(next,dir)}
        }
      }
    }
    root.onpointerup=finish;root.onpointercancel=finish;
    root.addEventListener('touchstart',e=>{
      refreshStart=!dialog&&page==='main'&&one('.wa-scroll')?.scrollTop===0&&e.touches.length===1&&!e.target.closest('.wa-strip')?e.touches[0].clientY:null;
    },{passive:true});
    root.addEventListener('touchend',e=>{
      if(refreshStart!=null&&!dialog&&page==='main'&&!stopClick&&e.changedTouches[0]?.clientY-refreshStart>85&&one('.wa-scroll')?.scrollTop<=0)refresh();
      refreshStart=null;
    },{passive:true});
    function adjust(){
      if(!valid())return;
      const v=window.visualViewport,rect=app.getBoundingClientRect(),typing=document.activeElement===one('#wa-query');
      const gap=typing&&v?Math.max(0,rect.bottom-v.height-v.offsetTop):0;
      const top=typing&&v?Math.max(0,v.offsetTop-rect.top):0;
      root.style.marginBottom=gap>90?gap+'px':'';root.style.marginTop=top>50?top+'px':'';
      app.classList.toggle('wa-typing',gap+top>105);
      if(page==='main')root.style.setProperty('--wa-tail',(app.querySelector('.app-homebar')?.offsetHeight||34)+'px');
    }
    for(const name of ['resize','scroll'])window.visualViewport?.addEventListener(name,adjust,{signal,passive:true});
    for(const name of ['focusin','focusout'])root.addEventListener(name,()=>requestAnimationFrame(adjust),{signal});
    function changed(reason){
      if(!valid())return;
      if(reason==='located'&&desiredLocation&&s.current){show(s.current);return}
      if(reason==='geoError'){
        const fallback=desiredLocation&&!s.current&&!!selected();
        desiredLocation=false;
        if(fallback){show(selected());return}
      }
      if(reason==='remove'&&page==='main'&&!preview){dismiss();if(selected())show(selected());else showList();return}
      if(page==='list'){
        if(reason==='located'&&!editing&&s.current&&!root.classList.contains('wa-searching')&&!s.items.length){show(s.current);return}
        if(['locating','located','geoError','name','remove'].includes(reason)){listHeader();localChoice();if(!drag)cards()}
        else if(reason!=='air'){
          const card=Array.from(layer.querySelectorAll('.wa-swipe')).find(v=>v.dataset.place===reason);
          const p=list().find(t=>t.id===reason);
          if(card&&p)one('.wa-open-city',card).innerHTML=tileHTML(p);
        }
      }else if(!dialog&&(reason===place()?.id||reason==='name'||reason==='located'||reason==='geoError')){
        paint(true);
      }else if(reason==='air'&&get(place())?.a&&one('.wa-weather-cards')&&!one('.wa-air')){
        one('.wa-weather-cards').innerHTML=tiles(get(place()),currentUnits());
      }
    }
    function resume(){
      if(document.hidden||!valid()||dialog)return;
      if(page==='main'&&place())service.refresh(place());
      else if(page==='list'&&!editing&&!drag)cards();
    }
    document.addEventListener('visibilitychange',resume,{signal});
    return {changed,begin(){
      extra.hidden=true;
      if(s.useLocation&&s.choice==='here'&&!s.current&&!s.geoError&&navigator.geolocation){
        showList();locate();
      }else if(selected())show(selected());else{
        showList();
        if(!s.geoError&&!s.locating&&navigator.geolocation&&(!s.choice||s.useLocation))locate();
      }
      tick=setInterval(resume,60000);
    },destroy(){
      controller.abort();clearInterval(tick);clearTimeout(debounce);request?.abort();cancelAnimationFrame(scrollFrame);worker++;
      disposeExtra?.();sky.destroy();app.classList.remove('wa-typing');
      if(root.contains(document.activeElement))document.activeElement.blur();
      root.remove();app.querySelector('.wa-sky')?.remove();
    }};
  }
  syncWidget();service.boot(widget);
  return {open,close,syncWidget,reloadWidget,desktop,refreshDesktop:()=>selected()&&load(selected())};
}
window.PhoneWeather={create};
})();
