import {L,createAtlas} from "./atlas.js?v=line1";
import {valid,parsePoint,place,unique} from "./geo.mjs";

const noop=()=>{};
const attribution='<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>';
export function thumbnail(node,p){
  if(!valid(p))return;
  node.classList.add("pm-map");
  const atlas=createAtlas(node,"explore",{center:[p.lat,p.lon],drag:noop,blank:noop,select:noop,pin:noop,scale:noop,
    error:bad=>node.classList.toggle("ls-unavailable",bad&&!node.querySelector(".leaflet-tile-loaded"))});
  node.tabIndex=-1;
  atlas.map.keyboard.disable();
  return ()=>{atlas.destroy();node.replaceChildren()};
}
export function mount(env){
  const {main,signal,view,icon,esc,pin,send,apple,ll,clean,alive,publish}=env;
  const $=s=>main.querySelector(s);
  const location=p=>clean({...p,kind:"location"});
  const coords=p=>ll(p).replace(",",", ");
  main.innerHTML=(view?"":'<form class="ls-search"><label>'+icon("search")+'<input type="text" maxlength="120" placeholder="搜尋地點或地址" aria-label="搜尋地點或地址" autocomplete="off" enterkeyhint="search"></label><button>搜尋</button></form>')+
    '<div class="ls-viewport"><div class="pm-map" aria-label="地圖"></div><div class="ls-target" hidden>'+pin+'</div>'+
    '<div class="ls-zoom"><button type="button" aria-label="放大">＋</button><button type="button" aria-label="縮小">−</button></div>'+
    '<button type="button" class="ls-retry" hidden>地圖未完整載入 · 重試</button><small class="ls-credit">'+attribution+'</small></div>'+
    '<section class="ls-results" hidden></section><section class="ls-info"></section>';
  const box=$(".ls-viewport"),target=$(".ls-target"),info=$(".ls-info"),results=$(".ls-results");
  let revision=0,job=null,selected=null,dragging=false;
  function invalidate(){revision++;job?.abort();job=null;return revision}
  const atlas=createAtlas($(".pm-map"),"explore",{
    center:view?[view.lat,view.lon]:undefined,
    pin:p=>!view&&choose(p),
    select:p=>!view&&choose(p),
    blank:ll=>!view&&choose({lat:ll.lat,lon:ll.lng,name:"已標示的位置"}),
    drag(){
      if(view)return;
      invalidate();dragging=true;target.hidden=false;
      send.disabled=true;selected=null;results.hidden=true;
    },
    error:bad=>$(".ls-retry").hidden=!bad,scale:noop
  });
  const {map}=atlas;
  const resize=new ResizeObserver(()=>map.invalidateSize({animate:false,pan:true}));
  resize.observe(box);
  signal.addEventListener("abort",()=>{invalidate();resize.disconnect();atlas.destroy()},{once:true});
  $(".ls-zoom button").onclick=()=>map.zoomIn();
  $(".ls-zoom button:last-child").onclick=()=>map.zoomOut();
  $(".ls-retry").onclick=()=>atlas.repaint("explore");
  const detail=p=>'<div class="ls-point">'+icon("location")+'<span><b>'+esc(p.name)+'</b><small>'+esc(p.address||coords(p))+'</small></span></div>';
  if(view){
    L.marker([view.lat,view.lon],{interactive:false,keyboard:false,icon:L.divIcon({html:pin,className:"ls-mark",iconSize:[34,42],iconAnchor:[17,42]})}).addTo(map);
    const google="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(ll(view));
    info.innerHTML=detail(view)+(view.address?'<p>'+coords(view)+'</p>':"")+
      '<div class="ls-links"><a href="'+esc(apple(view))+'" rel="noopener noreferrer" target="_blank">Apple 地圖</a><a href="'+esc(google)+'" rel="noopener noreferrer" target="_blank">Google 地圖</a></div>';
    return;
  }
  const input=$("input");
  send.hidden=false;
  send.disabled=true;
  send.onclick=()=>{if(selected&&!dragging&&alive())publish(selected)};
  info.innerHTML='<button type="button" class="ls-gps">'+icon("locate")+'<span>我的位置</span></button><div class="ls-current"></div>'+
    '<div class="ls-status" role="status"></div><button class="ls-address" type="button" hidden>查詢附近地址</button><p class="ls-privacy"></p>';
  const status=$(".ls-status"),gps=$(".ls-gps"),address=$(".ls-address");
  const initial="搜尋地點、點選或拖曳地圖來選擇位置";
  const message=s=>{status.textContent=s;status.hidden=!s};
  const notice=$(".ls-privacy");
  function clearSelection(){
    invalidate();dragging=false;selected=null;target.hidden=true;
    $(".ls-current").replaceChildren();send.disabled=true;address.hidden=true;gps.disabled=false;
    results.hidden=true;notice.textContent="按「我的位置」才會向手機要求定位，地圖會載入該區圖資";
  }
  clearSelection();message(initial);
  function choose(p,zoom=map.getZoom(),accuracy=0){
    if(!alive())return;
    clearSelection();
    selected=location(p);
    if(!selected){message("地點座標不正確，請重新選擇");return}
    input.blur();input.value="";
    target.hidden=false;
    $(".ls-current").innerHTML=detail(selected);
    address.hidden=!!selected.address;
    send.disabled=false;
    message(Number.isFinite(accuracy)&&accuracy>0?"定位精確度約 "+Math.ceil(accuracy)+" 公尺":"");
    notice.textContent=env.social?"「"+env.recipient+"」的成員會收到此位置的座標":"「"+env.recipient+"」會收到地名，座標只留在卡片裡";
    map.stop();
    map.setView([selected.lat,selected.lon],zoom,{animate:false});
  }
  map.on("moveend",()=>{
    if(!dragging||!alive())return;
    const center=map.getCenter().wrap();
    choose({lat:center.lat,lon:center.lng,name:"已標示的位置"});
  });
  gps.onclick=()=>{
    input.blur();input.value="";clearSelection();
    if(!navigator.geolocation){message("裝置無法定位，請搜尋地址或在地圖上選點");return}
    const request=revision;
    const live=()=>alive()&&revision===request;
    message("正在取得目前位置…");gps.disabled=true;
    function fail(e){
      if(!live())return;
      gps.disabled=false;
      message((e?.code===1?"尚未允許定位":e?.code===3?"定位逾時":"無法取得位置")+"，仍可搜尋地點或在地圖上選點");
    }
    try{
      navigator.geolocation.getCurrentPosition(({coords:c})=>{
        if(!live())return;
        choose({name:"我的位置",lat:c.latitude,lon:c.longitude},17,c.accuracy);
      },fail,{enableHighAccuracy:true,timeout:12000,maximumAge:0});
    }catch{fail()}
  };
  // Only an explicit search or address lookup contacts the geocoder. A
  // geocoder result can label a pin, but may never move a selected GPS fix.
  async function query(path,params,done){
    const r=invalidate(),controller=job=new AbortController();
    const timer=setTimeout(()=>controller.abort(),10000);
    const url=new URL("https://photon.komoot.io/"+path);
    for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
    let list=null;
    try{
      const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal});
      if(response.ok)list=(await response.json()).features.slice(0,12).map(place).filter(Boolean);
    }catch{}finally{clearTimeout(timer)}
    if(!alive()||r!==revision)return;
    job=null;done(list);
  }
  address.onclick=()=>{
    if(!selected)return;
    const {lat,lon}=selected;
    message("正在查詢地址…");address.hidden=true;
    query("reverse",{lat,lon,limit:1},rows=>{
      const nearby=rows?.[0];
      if(!nearby||map.distance([lat,lon],[nearby.lat,nearby.lon])>180){
        message("查不到附近地址，仍可傳送原本選擇的座標");address.hidden=false;return;
      }
      selected=location({...selected,address:nearby.name+"附近"+(nearby.address?" · "+nearby.address:"")});
      $(".ls-current").innerHTML=detail(selected);
      message("地址參考自 Photon，圖釘位置維持不變");
    });
  };
  function show(list,statusText){
    results.hidden=false;
    results.innerHTML='<div class="ls-result-head"><span>'+esc(statusText)+'</span><button type="button" aria-label="關閉搜尋結果">'+icon("close")+'</button></div>'+
      list.map((p,i)=>'<button type="button" class="ls-row" data-index="'+i+'">'+detail(p)+'</button>').join("");
    results.querySelector("button").onclick=()=>{clearSelection();input.value="";message(initial)};
    results.querySelectorAll("[data-index]").forEach(button=>button.onclick=()=>choose(list[+button.dataset.index],16));
  }
  input.oninput=()=>{clearSelection();message(initial)};
  $("form").onsubmit=e=>{
    e.preventDefault();
    const text=input.value.trim();
    if(!text)return;
    input.blur();clearSelection();
    const point=parsePoint(text);
    if(point){choose(point,17);return}
    const local=atlas.find(text);
    show(local,"正在搜尋…");
    query("api/",{q:text,limit:10},rows=>{
      const list=unique([...(rows||[]),...local,...atlas.find(text)],12);
      show(list,list.length?(rows?"搜尋結果 · Photon 與地圖":"目前地圖上的地點"):rows?"查無結果，請換個地名或地址":"搜尋暫時無法連線，請在地圖上選點");
    });
  };
}
