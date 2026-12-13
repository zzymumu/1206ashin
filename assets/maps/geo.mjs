
// Small, serializable place records. Device location is kept in memory only.
const kinds = {
  sight:['景點','#9860cb','star'], food:['餐飲','#ed8b24','fork'], cafe:['咖啡','#b97b49','coffee'],
  shop:['購物','#e25486','bag'], rail:['車站','#1575cf','train'], green:['公園','#409c51','leaf'],
  park:['停車場','#6c83a4','parking'], health:['醫療','#e64955','cross'], hotel:['住宿','#8851be','bed'],
  school:['學校','#ae7650','school'], pin:['地點','#eb4842','pin'], road:['道路','#737b89','road'],
  area:['地區','#59809b','globe'], bank:['金融','#557aac','bank'], here:['我的位置','#1479ff','locate']
};
function category(c,s){
  if(/^(cafe|coffee|coffee_shop|tea|tea_house)$/.test(s))return 'cafe';
  if(/^(station|subway|tram_stop|bus_stop|halt|bus_station|ferry_terminal)$/.test(s))return 'rail';
  if(/^(park|garden|nature_reserve|playground|national_park)$/.test(s))return 'green';
  if(/^(mall|supermarket|department_store|convenience|bakery|marketplace|clothes)$/.test(s))return 'shop';
  if(/^(restaurant|food_court|fast_food|bar|pub|ice_cream)$/.test(s))return 'food';
  if(/^(museum|attraction|theatre|cinema|gallery|viewpoint|monument|artwork|zoo|aquarium|town_hall|library|stadium|temple|arts_centre|place_of_worship)$/.test(s))return 'sight';
  if(/^(parking|parking_entrance)$/.test(s))return 'park';
  if(/^(clinic|pharmacy|hospital|doctors|dentist)$/.test(s))return 'health';
  if(/^(school|college|university|kindergarten)$/.test(s))return 'school';
  if(/^(hotel|motel|hostel|guest_house)$/.test(s))return 'hotel';
  if(/^(bank|atm)$/.test(s))return 'bank';
  return ({shop:'shop',grocery:'shop',clothing_store:'shop',railway:'rail',bus:'rail',park:'green',hospital:'health',tourism:'sight',place:'area',highway:'road',restaurant:'food',lodging:'hotel',attraction:'sight'})[c]||'pin';
}
function valid(p){
  return !!p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=85.051129&&Math.abs(p.lon)<=180;
}
const coords=p=>`${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;
const clean=s=>String(s||'').trim().normalize('NFKC').toLowerCase().replace(/[\s·\-]/g,'').replace(/[臺]/g,'台').replace(/车/g,'車').replace(/区/g,'區').replace(/铁/g,'鐵').replace(/东/g,'東').replace(/湾/g,'灣').replace(/义/g,'義').replace(/园/g,'園');
function parsePoint(q){
  const m=q.trim().match(/^([+-]?\d{1,2}(?:\.\d+)?)[,，\s]+([+-]?\d{1,3}(?:\.\d+)?)$/);
  if(!m)return null;
  const point={lat:+m[1],lon:+m[2],name:'已標示的位置',kind:'pin'};
  return valid(point)?point:null;
}
function place(feature){
  const {properties:p={},geometry:g}=feature||{};
  if(g?.type!=='Point'||!Array.isArray(g.coordinates))return null;
  const [lon,lat]=g.coordinates;
  if(!valid({lat,lon}))return null;
  const house=p.housenumber||'';
  const chinese=/^(TW|CN|HK|MO|JP)$/.test(p.countrycode);
  const street=chinese?(p.street||'')+house+(house&&p.countrycode==='TW'&&!/號$/.test(house)?'號':''):[house,p.street].filter(Boolean).join(' ');
  const name=p.name||street||p.district||p.city||p.country;
  if(!name)return null;
  const parts=chinese?[p.state,p.city,p.district,street]:[street,p.district,p.city,p.state,p.country];
  const address=[...new Set(parts.filter(a=>a&&a!==name))].join(chinese?'':', ')|| (p.country!==name?p.country:'')||'';
  return {name,lat,lon,address,kind:category(p.osm_key,p.osm_value)};
}
function unique(list,limit=12){
  const out=[];
  for(const p of list){
    if(!valid(p)||!p.name)continue;
    if(!out.some(a=>coords(a)===coords(p)||(clean(a.name)===clean(p.name)&&Math.hypot(a.lat-p.lat,a.lon-p.lon)<0.0008)))out.push(p);
    if(out.length===limit)break;
  }
  return out;
}
function storageKey(project){return `${project}:phone-maps:v1`}
function readSaved(raw){
  let s;
  try{s=JSON.parse(raw)}catch{}
  function safe(p){return valid(p)&&typeof p.name==='string'&&Object.hasOwn(kinds,p.kind)&&p.kind!=='here'}
  const list=(v,n)=>Array.isArray(v)?unique(v.filter(safe),n):[];
  const shortcuts={};
  for(const id of ['home','work','school'])if(safe(s?.shortcuts?.[id]))shortcuts[id]=s.shortcuts[id];
  return {shortcuts,favorites:list(s?.favorites,150),recent:list(s?.recent,12),layer:['drive','rail'].includes(s?.layer)?s.layer:'explore'};
}
const distance=m=>m>=1000?`${(m/1000).toFixed(m<10000?1:0)} 公里`:`${Math.round(m)} 公尺`;
function duration(sec){
  const m=Math.max(1,Math.round(sec/60));
  return (m>=60?`${Math.floor(m/60)} 小時`:'')+(m%60?` ${m%60} 分鐘`:'').trimStart();
}
function instruction(step){
  const m=step.maneuver||{};
  const road=step.name||step.ref||'';
  if(m.type==='arrive')return '抵達目的地';
  if(m.type==='depart')return road?`沿${road}出發`:'從起點出發';
  if(/^(roundabout|rotary)$/.test(m.type))return m.exit?`進入圓環，從第 ${m.exit} 個出口駛出`:'進入圓環';
  const dir={left:'左轉',right:'右轉',straight:'直行','slight left':'靠左','slight right':'靠右','sharp left':'向左急轉','sharp right':'向右急轉',uturn:'迴轉'}[m.modifier]||'繼續前進';
  return dir+(road?`，往${road}`:'');
}
const modes={car:['開車','drive','d'],foot:['步行','walk','w'],bike:['自行車','bike','b'],transit:['大眾運輸','train','r']};
function appleLink(point,start,mode){
  const url=new URL('https://maps.apple.com/');
  if(mode==='bike'){
    url.pathname='/directions';
    url.searchParams.set('mode','cycling');
    if(start)url.searchParams.set('source',coords(start));
    url.searchParams.set('destination',coords(point));
  }else if(modes[mode]){
    if(start)url.searchParams.set('saddr',coords(start));
    url.searchParams.set('daddr',coords(point));
    url.searchParams.set('dirflg',modes[mode][2]);
  }else{
    url.searchParams.set('ll',coords(point));
    url.searchParams.set('q',point.name);
  }
  return url.href;
}
function routeURL(from,to,mode){
  if(!valid(from)||!valid(to)||!['car','foot','bike'].includes(mode))throw new Error('路線格式錯誤');
  const xy=p=>`${p.lon.toFixed(6)},${p.lat.toFixed(6)}`;
  return `https://routing.openstreetmap.de/routed-${mode}/route/v1/driving/${xy(from)};${xy(to)}?overview=full&geometries=geojson&steps=true`;
}
function parseRoute(data){
  const r=data?.routes?.[0];
  const points=r?.geometry?.coordinates;
  if(data?.code!=='Ok'||!Array.isArray(points)||points.length<2||!Number.isFinite(r.distance)||!Number.isFinite(r.duration))return null;
  if(!points.every(pair=>Array.isArray(pair)&&valid({lat:pair[1],lon:pair[0]})))return null;
  return {path:points.map(([x,y])=>[y,x]),meters:r.distance,seconds:r.duration,steps:(r.legs||[]).flatMap(l=>l.steps||[])};
}
export {kinds,category,valid,coords,clean,parsePoint,place,unique,storageKey,readSaved,distance,duration,instruction,modes,appleLink,routeURL,parseRoute};
