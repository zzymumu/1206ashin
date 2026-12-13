/* Forecast storage belongs to a single game. Device coordinates only live in memory. */
(() => {
'use strict';
const ok=Number.isFinite,round=Math.round;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pad=n=>String(n).padStart(2,'0');
const clock=t=>t?.slice(11,16)||'—';
const mins=t=>Number(t?.slice(11,13))*60+Number(t?.slice(14,16));
const pretty=t=>String(t??'').replaceAll('臺','台').replaceAll('市辖区','市轄區').replaceAll('区','區').replaceAll('县','縣').replaceAll('台灣省','台灣');
const clean=s=>pretty(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f ._-]/g,'').replace(/市$/,'');
const codeLabel={0:'晴朗',1:'大致晴朗',2:'局部多雲',3:'多雲',45:'有霧',48:'霧凇',51:'毛毛雨',53:'細雨',55:'較強毛毛雨',56:'凍毛毛雨',57:'強凍毛毛雨',61:'小雨',63:'下雨',65:'大雨',66:'凍雨',67:'強凍雨',71:'小雪',73:'下雪',75:'大雪',77:'雪粒',80:'陣雨',81:'陣雨',82:'強陣雨',85:'陣雪',86:'強陣雪',95:'雷雨',96:'雷雨伴隨冰雹',99:'強雷雨伴隨冰雹'};
const desc=c=>codeLabel[c]||'—';
const skyKind=c=>c>=95?'storm':[71,73,75,77,85,86].includes(c)?'snow':c>=51?'rain':c>=45?'fog':c===3?'cloud':c===2?'partly':c===1?'fair':'clear';
const windDir=a=>ok(a)?['北','東北','東','東南','南','西南','西','西北'][Math.round(a/45)%8]:'—';
const airLabel=a=>!ok(a)?'—':a<=50?'良好':a<=100?'普通':a<=150?'對敏感族群不健康':a<=200?'不健康':a<=300?'非常不健康':'危害';
function phase(at=Date.now()){
  const f=(((at/86400000+2440587.5-2451550.26)/29.53058885)%1+1)%1;
  return {f,lit:round((1-Math.cos(2*Math.PI*f))*50),name:['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'][Math.round(f*8)%8]};
}
function localTime(zone,ts=Date.now(),date=false){
  try{return new Intl.DateTimeFormat('zh-TW',{timeZone:zone||undefined,hourCycle:'h23',hour:'2-digit',minute:'2-digit',...(date?{month:'numeric',day:'numeric'}:{})}).format(ts)}catch{return ''}
}
function dayLabel(d,i){
  if(!i)return '今天';
  return '週'+'日一二三四五六'[new Date(d+'T12:00:00Z').getUTCDay()];
}
const num=(v,d=0)=>!ok(v)?'—':String(d?+v.toFixed(d):round(v));
function units(settings){
  const temp=c=>settings.f?c*1.8+32:c;
  const wind=v=>v*({kph:1,mph:1/1.609344,ms:1/3.6,kn:1/1.852})[settings.wind];
  const rain=v=>settings.inch?v/25.4:v;
  const dist=v=>v/(settings.mi?1609.344:1000);
  const pres=v=>settings.hg?v/33.86388667:v;
  const u={temp:settings.f?'°F':'°C',wind:{kph:'公里/時',mph:'英里/時',ms:'公尺/秒',kn:'節'}[settings.wind],rain:settings.inch?'英寸':'毫米',dist:settings.mi?'英里':'公里',pres:settings.hg?'英寸汞柱':'百帕'};
  return {u,temp,wind,rain,dist,pres,deg:v=>ok(v)?round(temp(v))+'°':'—',speed:v=>ok(v)?num(wind(v),settings.wind==='ms'?1:0):'—',
    mm:v=>ok(v)?num(rain(v),settings.inch?2:1):'—',distance:v=>ok(v)?num(dist(v),v<10000?1:0):'—',pressure:v=>ok(v)?num(pres(v),settings.hg?2:0):'—'};
}
// A small bilingual search index also works when the geocoder is slow.
const places=[
['台北','台灣',25.04,121.56,'Taipei'],['新北','台灣',25.01,121.46,'New Taipei 板橋 板桥'],['桃園','台灣',24.99,121.3,'Taoyuan 桃园'],
['新竹','台灣',24.81,120.97,'Hsinchu'],['苗栗','台灣',24.56,120.82,'Miaoli'],['台中','台灣',24.15,120.67,'Taichung'],
['彰化','台灣',24.08,120.54,'Changhua'],['南投','台灣',23.92,120.68,'Nantou'],['嘉義','台灣',23.48,120.45,'Chiayi 嘉义'],
['台南','台灣',22.99,120.21,'Tainan'],['高雄','台灣',22.63,120.3,'Kaohsiung'],['屏東','台灣',22.67,120.49,'Pingtung 屏东'],
['宜蘭','台灣',24.75,121.75,'Yilan 宜兰'],['花蓮','台灣',23.98,121.61,'Hualien 花莲'],['台東','台灣',22.76,121.15,'Taitung 台东'],['基隆','台灣',25.13,121.74,'Keelung'],
['淡水','台灣・新北',25.17,121.44,'Tamsui Danshui'],['馬公','台灣・澎湖',23.57,119.57,'Magong 澎湖 马公'],['金城','台灣・金門',24.43,118.32,'Kinmen 金門 金门'],
['新加坡','新加坡',1.29,103.85,'Singapore'],['吉隆坡','馬來西亞',3.14,101.69,'Kuala Lumpur KL'],['檳城','馬來西亞',5.41,100.33,'Penang 槟城'],
['香港','香港',22.32,114.17,'Hong Kong'],['澳門','澳門',22.2,113.55,'Macau 澳门'],['上海','中國',31.23,121.47,'Shanghai'],
['北京','中國',39.9,116.41,'Beijing'],['廣州','中國',23.13,113.26,'Guangzhou 广州'],['深圳','中國',22.54,114.06,'Shenzhen'],
['杭州','中國',30.27,120.16,'Hangzhou'],['南京','中國',32.06,118.8,'Nanjing'],['武漢','中國',30.59,114.31,'Wuhan 武汉'],['廈門','中國',24.48,118.09,'Xiamen 厦门'],
['成都','中國',30.66,104.07,'Chengdu'],['重慶','中國',29.56,106.55,'Chongqing 重庆'],['西安','中國',34.26,108.94,'Xian'],
['東京','日本',35.68,139.69,'Tokyo 东京'],['大阪','日本',34.69,135.5,'Osaka'],['京都','日本',35.01,135.77,'Kyoto'],['札幌','日本',43.06,141.35,'Sapporo'],['福岡','日本',33.59,130.4,'Fukuoka 福冈'],
['首爾','韓國',37.57,126.98,'Seoul 首尔'],['釜山','韓國',35.18,129.08,'Busan'],['曼谷','泰國',13.76,100.5,'Bangkok'],
['雪梨','澳洲',-33.87,151.21,'Sydney 悉尼'],['墨爾本','澳洲',-37.81,144.96,'Melbourne 墨尔本'],['倫敦','英國',51.51,-.13,'London 伦敦'],
['巴黎','法國',48.86,2.35,'Paris'],['柏林','德國',52.52,13.41,'Berlin'],['羅馬','義大利',41.9,12.5,'Rome 罗马'],
['紐約','美國',40.71,-74.01,'New York 纽约'],['洛杉磯','美國',34.05,-118.24,'Los Angeles 洛杉矶'],['舊金山','美國',37.77,-122.42,'San Francisco 旧金山'],
['溫哥華','加拿大',49.28,-123.12,'Vancouver 温哥华'],['多倫多','加拿大',43.65,-79.38,'Toronto 多伦多']
];
const valid=p=>p&&typeof p.name==='string'&&!!p.name&&ok(p.lat)&&ok(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
const city=(name,area,lat,lon)=>({name:pretty(name).slice(0,80),area:pretty(area).slice(0,120),lat,lon,id:'p'+lat.toFixed(3)+'_'+lon.toFixed(3)});
const localFind=q=>places.filter(([name,area,,,alias])=>[name,alias,area].some(t=>clean(t).includes(clean(q)))).sort((a,b)=>+(clean(b[0])===clean(q))-+(clean(a[0])===clean(q))).map(p=>city(...p));
const same=(a,b)=>a.id===b.id||a.name===b.name&&Math.abs(a.lat-b.lat)<.2&&Math.abs(a.lon-b.lon)<.2;
const url=(base,p)=>base+'?'+new URLSearchParams(p);
async function json(base,params,signal,limit=12000){
  const c=new AbortController(),cancel=()=>c.abort(),timer=setTimeout(cancel,limit);
  if(signal?.aborted)cancel();
  signal?.addEventListener('abort',cancel,{once:true});
  try{
    const r=await fetch(url(base,params),{signal:c.signal});
    if(!r.ok)throw Error('HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
async function search(q,signal){
  const list=localFind(q),p=await json('https://geocoding-api.open-meteo.com/v1/search',{name:q.trim(),count:12,language:'zh',format:'json'},signal,7200);
  for(const x of p.results||[]){
    if(!x.name||!ok(x.latitude)||!ok(x.longitude))continue;
    const pl=city(x.name,[...new Set([x.admin1,x.country].filter(s=>s&&s!==x.name))].join('・'),x.latitude,x.longitude);
    if(valid(pl)&&!list.some(t=>same(pl,t)||Math.abs(t.lat-pl.lat)+Math.abs(t.lon-pl.lon)<.05))list.push(pl);
  }
  return list;
}
let lastLookup=0;
async function reverse(lat,lon,signal){
  const closest=places.find(p=>Math.hypot(p[2]-lat,p[3]-lon)<.064);
  if(closest)return city(...closest);
  if(Date.now()-lastLookup<1200)return null;
  lastLookup=Date.now();
  const v=await json('https://nominatim.openstreetmap.org/reverse',{format:'jsonv2',lat,lon,zoom:10,addressdetails:1,'accept-language':'zh-TW'},signal,5000);
  const a=v.address||{},name=a.city||a.town||a.village||a.municipality||a.county||a.state_district||a.state;
  return name?city(name,[a.state!==name&&a.state,a.country].filter(Boolean).join('・'),lat,lon):null;
}
const api='https://api.open-meteo.com/v1/forecast';
const params={
  current:'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover',
  hourly:'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weather_code,precipitation,precipitation_probability,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility,is_day,pressure_msl,cloud_cover',
  daily:'temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,uv_index_max',
  forecast_days:10,timezone:'auto'
};
const coords=p=>({latitude:p.lat,longitude:p.lon});
const usable=d=>ok(d?.current?.temperature_2m)&&typeof d.current.time==='string'&&Array.isArray(d.daily?.time)&&d.daily.time.length&&Array.isArray(d.hourly?.time)&&d.hourly.time.length;
function baseHour(d){
  const times=d.hourly.time,target=d.current.time.slice(0,13);
  const idx=times.findIndex(x=>x.slice(0,13)===target);
  return idx>=0?idx:Math.max(0,times.findIndex(t=>t>=d.current.time));
}
function create(key,onChange){
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const saved=read(key)||{},opt=saved.opt||{};
  const state={items:(Array.isArray(saved.items)?saved.items:[]).filter(valid).map(p=>city(p.name,p.area,p.lat,p.lon)),
    current:null,choice:saved.choice||'',useLocation:!!saved.useLocation,locating:false,geoError:'',
    opt:{f:!!opt.f,wind:['kph','ms','mph','kn'].includes(opt.wind)?opt.wind:'kph',mi:!!opt.mi,inch:!!opt.inch,hg:!!opt.hg,
      mode:['temp','rain','wind'].includes(opt.mode)?opt.mode:'temp'}};
  const cache=new Map(),pending=new Map(),errors=new Map(),airPending=new Set();
  const ttl=15*60*1000;
  const list=()=>state.current?[state.current,...state.items]:state.items.slice();
  const selected=()=>list().find(p=>p.id===state.choice)||list()[0];
  function save(){
    const {items,choice,opt,useLocation}=state;
    return write(key,{items,choice,opt,useLocation});
  }
  const notify=reason=>onChange?.(reason);
  const cacheKey=id=>key+':forecast:'+id;
  function get(p){
    if(!p)return null;
    if(cache.has(p.id))return cache.get(p.id);
    if(p.id==='here')return null;
    const c=read(cacheKey(p.id));
    if(c&&usable(c.d)&&ok(c.at)&&Date.now()-c.at<86400000){cache.set(p.id,c);return c}
    return null;
  }
  function keep(p){
    if(state.items.some(t=>t.id===p.id)&&cache.has(p.id))write(cacheKey(p.id),cache.get(p.id));
  }
  async function air(p,rec){
    if(!rec||rec.a||airPending.has(rec)||Date.now()-rec.airTry<ttl)return;
    airPending.add(rec);rec.airTry=Date.now();
    try{
      const a=await json('https://air-quality-api.open-meteo.com/v1/air-quality',{...coords(p),current:'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide',timezone:'auto'},null,8500);
      if(ok(a.current?.us_aqi)&&cache.get(p.id)===rec){rec.a=a.current;keep(p);notify('air')}
    }catch{}finally{airPending.delete(rec)}
  }
  function load(p,force=false,withAir=false){
    if(!p)return Promise.resolve(null);
    const old=get(p),age=Date.now()-(old?.at||0);
    const newHour=old&&Math.floor(old.at/3600000)!==Math.floor(Date.now()/3600000);
    if(!force&&old&&!newHour&&age>=0&&age<ttl){if(withAir)air(p,old);return Promise.resolve(old)}
    if(pending.has(p.id)){
      const running=pending.get(p.id);
      if(withAir)running.then(rec=>air(p,rec));
      return running;
    }
    const bad=errors.get(p.id);
    if(!force&&bad&&Date.now()-bad<60000)return Promise.resolve(old);
    errors.delete(p.id);
    const request=(async()=>{
      try{
        const d=await json(api,{...coords(p),...params});
        if(!usable(d))throw Error('incomplete forecast');
        if(pending.get(p.id)!==request)return null;
        const rec={at:Date.now(),d};
        if(!cache.has(p.id)&&cache.size>35)cache.delete(cache.keys().next().value);
        cache.set(p.id,rec);keep(p);
        if(withAir)air(p,rec);
        return rec;
      }catch{
        if(pending.get(p.id)===request)errors.set(p.id,Date.now());
        return old;
      }finally{
        if(pending.get(p.id)===request){pending.delete(p.id);notify(p.id)}
      }
    })();
    pending.set(p.id,request);
    return request;
  }
  function choose(p){
    if(!p)return;
    state.choice=p.id;save();notify('choice');
  }
  function add(p){
    const known=state.items.find(x=>same(x,p));
    if(!known)state.items.push(p);
    const place=known||p;
    state.choice=place.id;
    const stored=save();
    keep(place);notify('add');
    return stored;
  }
  function remove(id){
    if(id==='here'){
      state.current=null;state.useLocation=false;state.geoError='';locationGeneration++;
      state.locating=false;pending.delete('here');cache.delete('here');
    }else{
      state.items=state.items.filter(v=>v.id!==id);
      try{localStorage.removeItem(cacheKey(id))}catch{}
    }
    if(state.choice===id)state.choice=list()[0]?.id||'';
    save();notify('remove');
  }
  let locationGeneration=0,locatedAt=0;
  async function locate(activate=true,force=false){
    if(state.locating)return;
    const token=++locationGeneration,initialChoice=state.choice;
    state.locating=true;state.geoError='';notify('locating');
    try{
      const pos=await new Promise((resolve,reject)=>{
        if(!navigator.geolocation){reject({code:2});return}
        navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:10000,maximumAge:force?0:120000});
      });
      if(token!==locationGeneration)return;
      const lat=+pos.coords.latitude.toFixed(2),lon=+pos.coords.longitude.toFixed(2);
      const prev=state.current,moved=!prev||prev.lat!==lat||prev.lon!==lon;
      const p=moved?{id:'here',name:'我的位置',area:'',lat,lon}:prev;
      if(!valid(p))throw Error('coordinates');
      if(moved){pending.delete('here');cache.delete('here');errors.delete('here')}
      state.current=p;state.useLocation=true;locatedAt=Date.now();
      if((activate&&initialChoice===state.choice)||!state.choice)state.choice=p.id;
      state.locating=false;save();
      load(p,force,activate);notify('located');
      if(moved||!p.area)reverse(lat,lon).then(v=>{
        if(!v||p!==state.current)return;
        p.name=v.name;p.area=v.area||v.name;notify('name');
      }).catch(()=>{});
      return p;
    }catch(e){
      if(token!==locationGeneration)return;
      state.locating=false;
      state.geoError=e.code===1?'定位未開啟，仍可搜尋城市。':e.code===3?'定位逾時，請再試一次或搜尋城市。':'暫時無法定位，請搜尋城市。';
      if(e.code===1){state.current=null;state.useLocation=false;pending.delete('here');cache.delete('here');if(state.choice==='here')state.choice=state.items[0]?.id||'';save()}
      notify('geoError');
    }
  }
  async function boot(widget){
    if(widget&&state.items.length)load(selected());
    try{
      const permission=await navigator.permissions.query({name:'geolocation'});
      if(permission.state==='granted'&&(state.useLocation||widget&&!state.items.length)&&!state.current&&!state.locating)locate(false);
      permission.onchange=()=>{if(permission.state==='denied'&&state.current)remove('here')};
    }catch{}
  }
  function refresh(p){
    if(p?.id==='here'&&Date.now()-locatedAt>ttl&&!state.locating&&!state.geoError)locate(false);
    return load(p,false,true);
  }
  return {state,list,selected,save,choose,add,remove,locate,load,get,errors,pending,refresh,boot,ttl};
}
window.PhoneWeatherData={create,ok,round,esc,clamp,pad,clock,mins,pretty,desc,skyKind,windDir,airLabel,phase,localTime,dayLabel,num,units,city,localFind,same,json,search,reverse,baseHour,api};
})();
