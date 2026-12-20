(() => {
  "use strict";
  const goods=window.PhoneGoods;
  const paths = {
    search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    cart:'M1 3h3l3 13h12l3-10H5 M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0 M19 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
    msg:'M21 11c0 5-4 9-10 9-2 0-3 0-4-1l-5 2 1.4-5A9 9 0 0 1 2 11C2 6 6 2 12 2s9 4 9 9ZM7 9h9m-9 4h6',
    home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
    bag:'M4 7h16l1.3 14H2.7L4 7ZM8 9V6a4 4 0 0 1 8 0v3',
    bell:'M3 18h18l-2.5-4V9a6.5 6.5 0 0 0-13 0v5L3 18ZM10 21q2 2 4 0M12 1v1',
    profile:'M17 7A5 5 0 1 1 7 7a5 5 0 1 1 10 0 M3 21a9 7 0 0 1 18 0Z',
    heart:'M12 21 3 12C-2 5 7-2 12 6c5-8 14-1 9 6Z',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 3',
    grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
    box:'m12 2 10 5v10l-10 5-10-5V7L12 2ZM2 7l10 5 10-5m-10 5v10M7 4.5l10 5V14',
    truck:'M3 17V5h12v12H9m6-8h4l3 4v4h-2M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    back:'m14 4-8 8 8 8M7 12h15',next:'m9 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19',check:'M4 12l5 5L20 6',
    link:'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M10 7l3-3a4 4 0 0 1 6 6l-3 3',
    arrow:'M5 19 19 5M6 5h13v13',trash:'M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    share:'M3 19Q4 8 14 8V3l8 8-8 7v-5Q9 12 3 19Z',
    filter:'M2 5h20l-8 9v5l-4 2v-7Z',list:'M3 4h5v5H3zM3 14h5v5H3zm9-9h9m-9 4h6m-6 6h9m-9 4h6',
    store:'M4 11v10h16V11M5 3h14l3 6q-2 6-6.6 1-3.4 5-6.8 0Q4 15 2 9l3-6ZM9 21v-6h6v6',
    wallet:'M20 8V6H4a2 2 0 0 1 0-4h13v4M2 4v15a2 2 0 0 0 2 2h16v-4m1-6h-6v5h6z',
    bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',feed:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2 6-6 2 2-6z',
    notes:'M5 3h14v18H5ZM8 8h8m-8 4h8m-8 4h5'
  };
  const icon=(name,size=22,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const esc=v=>String(v??"").replace(/[<>&"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const btn=(a,label,val="",cl="",aria="")=>`<button type="button" class="${cl}" data-r="${a}" data-v="${esc(val)}" ${aria?'aria-label="'+esc(aria)+'"':""}>${label}</button>`;
  const nav=(page,label,cl="",aria="")=>btn("go",label,page,cl,aria);
  const ext=(url,label,cl="")=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="${cl}">${label}${icon("arrow",15)}</a>`;
  function allowedUrl(id,url) {
    try {
      const u=new URL(url);
      if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
      const pattern=id==="shopee"?/(^|\.)(shopee\.sg|shp\.ee|shope\.ee)$/:/(^|\.)(taobao\.com|tmall\.com|tb\.cn)$/;
      return pattern.test(u.hostname)?u.href:"";
    } catch {return ""}
  }
  function sourceImg(raw){
    try{
      const u=new URL(raw);
      return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/(^|\.)(susercontent\.com|shopee\.sg|alicdn\.com|taobaocdn\.com|tbcdn\.cn)$/.test(u.hostname)?u.href:"";
    }catch{return ""}
  }
  const stay = window.StayrealCatalog || [];
  const lookbook = new Map(stay.map(p => [p.id,p]));
  const stayName = "STAYREAL";
  const mentionsStay = q => /stay[\s-]*real|阿信的?潮牌|不二良|鼠小小/i.test(q);
  const selectShot = (p,variant) => {
    const row=lookbook.get(p?.id);
    if (!row) return null;
    const color=(variant||p.variant||"").split(" ／ ")[0];
    return row.photos.find(v=>v.color===color)||row.photos[0];
  };
  function stayItems() {
    return stay.map(p=>{
      const variants=p.photos.flatMap(v=>p.sizes.map(s=>v.color+" ／ "+s));
      return {id:p.id, name:/stayreal/i.test(p.name)?p.name:stayName+" "+p.name,
        storeName:stayName, currency:"CNY", price:p.price, variants, gameItem:true, category:p.category,
        desc:[p.note,p.section, p.photos.map(r=>r.color).join("、"),p.sizes.join("、")].filter(Boolean).join("　·　")+(new Set(p.photos.map(r=>r.image)).size<p.photos.length?"　·　多色合照":""),
        keywords:["STAYREAL 阿信 潮牌 不二良 陳信宏 陈信宏",p.section,p.tags].join(" ")};
    });
  }
  function stayPhoto(p,variant) {
    const shot=selectShot(p,variant);
    if (!shot) return "";
    return '<span class="rs-fallback rs-stay-pic"><span>STAYREAL</span><img alt="'+esc(p.name+" "+shot.color)+'" src="'+esc(shot.image)+'" referrerpolicy="no-referrer" decoding="async" loading="lazy"></span>';
  }
  const pic=(p,variant)=>stayPhoto(p,variant) || goods.sprite(p) || (p?.photoKey && /^[a-z-]+$/.test(p.photoKey)?`<img src="assets/market/${p.photoKey}.webp" alt="" loading="lazy">`:
    `<span class="rs-fallback">${icon("bag",30)}${sourceImg(p?.imageUrl)?`<img src="${esc(p.imageUrl)}" referrerpolicy="no-referrer" loading="lazy" alt="">`:""}</span>`);
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const favesOrRecent=(arr,value,max=80)=>[value,...arr.filter(x=>x!==value)].slice(0,max);
  const filters=()=>({sort:"default",low:"",high:"",list:false});
  function create(env) {

    const {id,cfg,s,host,toast,key,save,find,canOrder,controls,orders,checkout,official,api,preview,active,generate,username}=env;
    goods.init(cfg);
    const sg=id==="shopee",all=cfg.products;
    if(id==="taobao" && !all.some(p=>lookbook.has(p.id))) all.push(...stayItems());
    const prefsKey=key("ui","v1"), refs=goods.links(id);
    const ui=Object.assign({favorites:[],viewed:[],queries:[],imports:[]},read(prefsKey,{}));
    for(const k of Object.keys(ui)) if(!Array.isArray(ui[k]))ui[k]=[];
    const saveUI=()=>{if(!store(prefsKey,ui))toast("手機空間不足，暫時無法儲存")};
    const tile=n=>all.find(p=>p.tile===n);
    const categoryList=Object.keys(goods.departments);
    const stack=[];
    const count=rows=>rows.reduce((n,x)=>n+Number(x.quantity),0);
    const money=n=>`${sg?"S$":"CNY "}${Number(n).toLocaleString("en-US",{maximumFractionDigits:2,minimumFractionDigits:sg||!Number.isInteger(Number(n))?2:0})}`;
    const badge=()=>s.cart.length?`<sup>${Math.min(count(s.cart),99)}</sup>`:"";
    const isFav=p=>ui.favorites.includes(p.id);
    const heart=p=>btn("fav",icon("heart",19,isFav(p)),p.id,"rs-fav"+(isFav(p)?" on":""),isFav(p)?"取消收藏":"收藏");
    const choice=(a,text,val,on,cl="")=>btn(a,text,val,cl+(on?" on":""));
    const empty=(title,detail="")=>`<div class="rs-empty">${icon("bag",47)}<b>${esc(title)}</b><p>${esc(detail)}</p>${nav("home","去逛逛","rs-solid")}</div>`;
    let filter=filters(),sheet="",lastPage="",live=[],busy=false,checked=0,seq=0,controller,view="all",topic="",status="",draft="",timer=null,root;
    s.excluded=[];
    const findLocal=k=>all.find(p=>p.id===k)||find(k)||s.cart.find(p=>p.id===k);
    const cartButton=()=>nav("cart",icon("cart",24)+badge(),"rs-ico","購物車");
    const back=()=>btn("back",icon("back",24),"","rs-ico","返回");
    const price=(p,allowZero=false)=>p.price>0||(allowZero&&p.price===0)?`<strong class="rs-price"><small>${sg?"S$":"CNY "}</small>${money(p.price).replace(/^(S\$|CNY )/,"")}</strong>`:'<b class="rs-check-price">到原站看價格</b>';
    const headerName={detail:"商品詳情",cart:"購物車",checkout:"確認訂單",orders:"我的訂單",categories:"全部分類",favorites:"我的收藏",history:"瀏覽紀錄",saved:"已匯入商品",import:"匯入商品",messages:sg?"通知":"消息",feed:sg?"每日新發現":"逛逛",deals:sg?"限時特賣":"限時秒殺",profile:sg?"我的蝦皮":"我的淘寶",mall:"蝦皮商城",shop:"店鋪",topic:"主題選物"};
    const hot=sg?["手機殼","藍牙耳機","包包","應援棒","香水","拍立得","貓跳台","鍵盤"]:["STAYREAL","連身裙","小卡冊","包包","手機殼","耳機","毛絨玩具","戒指","針織衫"];
    const categoriesTop=sg?["手機配件","美妝","女裝","家電","包包","零食","追星","寵物","運動"]:["女裝","美妝","鞋靴","包包","飾品","手機配件","追星","家電","玩具"];
    const tabs=sg?[["home","bag","首頁"],["feed","feed","探索"],["mall","store","商城"],["messages","bell","通知"],["profile","profile","我的"]]:[["home","home","首頁"],["feed","feed","逛逛"],["messages","msg","消息"],["cart","cart","購物車"],["profile","profile","我的淘寶"]];
    const offerPool=(sg?[25,26,48,47,45,46,80,81,82,83,84,0]:[37,21,50,32,33,85,16,64,46,40,41,34]).map(tile);
    const slot=()=>Math.floor(new Date().getHours()/4);
    let campaign=slot();
    const offers=()=>offerPool.concat(offerPool).slice(2*campaign,2*campaign+9);
    const orderRows=()=>env.allOrders().sort((a,b)=>b.createdAt-a.createdAt);
    const selected=()=>s.cart.filter(p=>!s.excluded.includes(p.cartId));
    const browse=()=>host.querySelector(".rs-page");
    const searchButton=()=>btn("focus",`${icon("search",19)}<span>${esc(s.page==="search"?s.query:sg?"搜尋蝦皮商品":"搜尋淘寶好物")}</span>${!sg?"<b>搜尋</b>":""}`,"","rs-searchbtn","搜尋商品");
    function top(){
      if(s.page==="home")return sg?`<header class="rs-sgbar">${searchButton()}${cartButton()}${nav("messages",icon("msg",24),"rs-ico","聊聊與通知")}</header>`:
        `<header class="rs-tbbar"><div>${nav("categories",icon("grid",20)+"分類","rs-tools")}<div class="rs-tbnav">${nav("favorites","收藏")}${nav("home","推薦","on")}${nav("deals","閃購")}</div>${nav("import",icon("link",22),"rs-ico","貼上商品連結")}</div>${searchButton()}</header>`;
      if(s.page==="focus")return `<header class="rs-sub">${back()}<form class="rs-search" id="rs-search">${icon("search",18)}<input type="search" id="bshop-query" enterkeyhint="search" autocomplete="off" aria-label="商品名稱" maxlength="2048" placeholder="商品名稱、賣場或連結" value="${esc(draft)}"><button type="submit">搜尋</button></form></header>`;
      if(s.page==="search"||s.page==="categories")return `<header class="rs-sub">${back()}${searchButton()}${cartButton()}</header>`;
      if(s.page==="profile")return "";
      const title=s.page==="topic"||s.page==="shop"?topic:s.page==="category"?s.category:headerName[s.page];
      return `<header class="rs-sub">${back()}<b>${esc(title)}${s.page==="cart"?` (${count(s.cart)})`:""}</b>
        ${s.page==="detail"?btn("share",icon("share"),"","rs-ico","分享到 LINE"):""}
        ${s.page==="cart"?nav("import",icon("link"),"rs-ico","貼上商品連結"):s.page==="history"?btn("clear","清除","viewed"):s.page==="checkout"?'<span class="rs-ico"></span>':cartButton()}</header>`;
    }
    function bottom(){
      if(!tabs.some(t=>t[0]===s.page))return "";
      return `<nav class="rs-tabs">${tabs.map(([p,i,t])=>btn("tab",`<span>${!sg&&p==="home"&&s.page==="home"?'<b>淘</b>':icon(i,23)}${p==="cart"?badge():""}</span>${t}`,p,s.page===p?"on":"")).join("")}</nav>`;
    }
    function card(p) {
      const ai=p.catalogSource==="ai-simulated", label=lookbook.get(p.id)?.latest?"12 月新品":ai?"AI 推薦":p.via==="import"?"已匯入":p.sold>7200?(sg?"熱銷":"人氣"):"";
      const sold=Number.isFinite(p.sold)&&p.sold?`${(p.sold>999?(Math.floor(p.sold/100)/10)+"千":p.sold)}${sg?" 已售":"人付款"}`:"";
      return `<article class="rs-card">${btn("product",`<span class="rs-img">${pic(p)}${label?`<em>${label}</em>`:""}</span>
        <span class="rs-info"><span class="rs-name">${esc(p.name)}</span><span class="rs-cardmeta">${price(p)}<small>${sold}</small></span>
        <span class="rs-meta">${p.stars?`<i>★</i> ${esc(p.stars)} · `:""}${esc(p.storeName||p.category)}</span></span>`,p.id,"rs-open")}${heart(p)}</article>`;
    }
    const grid=(rows,list=false)=>`<div class="rs-grid ${list?"rs-list":""}">${rows.map(card).join("")}</div>`;
    const shuffled=(sg?[26,20,31,60,75,35,21,37,55,25,90,29]:[35,20,30,26,25,37,90,60,48,17,40,31]).map(tile);
    const feed=[...shuffled,...all.filter(p=>!shuffled.includes(p)&&!lookbook.has(p.id)).sort((a,b)=>(b.sold%61)-(a.sold%61))];
    const dealStrip=()=>`<div class="rs-strip">${offers().map(p=>btn("product",`<span class="rs-img">${pic(p)}</span>${price(p)}<small>${sg?"熱賣中":"搶購中"}</small>`,p.id)).join("")}</div>`;
    const cat=name=>btn("category",`<span>${pic(tile(goods.departments[name]))}</span>${name}`,name);
    const section=(title,target)=>`<div class="rs-heading"><b>${title}</b>${nav(target,"看全部"+icon("next",15))}</div>`;
    const brandRows = sg?[]:all.filter(p=>lookbook.has(p.id));
    const brandSections = ["全部","12 月新品","近期在售",...new Set(brandRows.map(p=>lookbook.get(p.id).section))];
    function brandBanner() {
      if(!brandRows.length)return "";
      const peek=brandRows.slice(0,3).map(p=>pic(p)).join("");
      return btn("shop",`<span><b>STAYREAL</b><small>12 月上新　進店逛逛 ›</small></span><i>${peek}</i>`,stayName,"rs-stay","進入 STAYREAL 店鋪");
    }
    function brandPage(){
      const selected=filter.brandSection||"全部";
      const rows=brandRows.filter(p=>{
        const entry=lookbook.get(p.id);
        if(selected==="12 月新品")return entry.latest;
        if(selected==="近期在售")return entry.current;
        return selected==="全部"||entry.section===selected;
      });
      return `<div class="rs-stay-rail">${brandSections.map(x=>choice("staySection",x,x,x===selected)).join("")}</div>${selected==="近期在售"?'<div class="rs-stay-date">依 12 月 20 日品牌商城上架資料整理</div>':""}`+results(rows);
    }
    function stayOptions(p){
      const row=lookbook.get(p.id);
      if(!row)return "";
      const [color,size]=s.selectedVariant.split(" ／ ");
      return `<div class="rs-chips">${row.photos.map(x=>choice("variant",esc(x.color),x.color+" ／ "+size,x.color===color)).join("")}</div>
        <div class="rs-chips">${row.sizes.map(x=>choice("variant",esc(x),color+" ／ "+x,x===size)).join("")}</div>`;
    }
    function home(){
      const shortcuts=`<div class="rs-cats">${categoriesTop.map(cat).join("")}${nav("categories",`<span>${icon("grid",24)}</span>全部分類`)}</div>`;
      const sales=`<b class="rs-flash">${icon("bolt",18,true)}${sg?"限時特賣":"限時秒殺"}</b><time class="rs-clock"></time>`;
      const promo=sg?`${nav("deals",'<span><small>SHOPEE · 精選好物</small><strong>數位好物祭</strong><b>立即逛逛 ›</b></span>',"rs-promo")}
        <div class="rs-sgtools">${nav("import",icon("link",21)+"貼上連結")}${nav("favorites",icon("heart",20)+"我的收藏")}${nav("history",icon("clock",20)+"最近看過")}</div>
        ${shortcuts}<section class="rs-white">${section(sales,"deals")}${dealStrip()}</section>`:
        `${brandBanner()}${shortcuts}<div class="rs-offers">${nav("deals",`<span>${sales}</span><div>${offers().slice(0,2).map(p=>`<div>${pic(p)}${price(p)}</div>`).join("")}</div>`)}
        ${nav("feed",`<span><b>淘寶逛逛</b><small>穿搭靈感</small></span><div>${[16,22].map(n=>`<div>${pic(tile(n))}${price(tile(n))}</div>`).join("")}</div>`)}</div>`;
      return `${promo}<div class="rs-picks">${sg?"每日新發現":"猜你喜歡"}<small>今日精選</small></div>${grid(feed)}<p class="rs-note">已經逛到底囉</p>`;
    }


    const sourceName=p=>p.via==="platform"?"公開列表":p.via==="import"?"我的匯入":p.via==="index"?"公開索引":"已收錄連結";
    const localRefs=()=>[...ui.imports.map(findLocal).filter(Boolean),...refs];
    const refRows=()=>{
      const unique=new Map();
      for(const p of [...live,...goods.match(localRefs(),s.query)]) {
        const url=allowedUrl(id,p.productUrl);
        if(url&&!unique.has(url))unique.set(url,p);
      }
      return [...unique.values()];
    };
    const chips=items=>`<div class="rs-chips">${items.map(q=>btn("search",esc(q),q)).join("")}</div>`;
    function suggestions(){
      if(!draft.trim())return `<section class="rs-panel">${ui.queries.length?`<div class="rs-heading"><b>最近搜尋</b>${btn("clear",icon("trash",18),"queries","rs-ico","清除搜尋紀錄")}</div>${chips(ui.queries)}`:""}<h3>熱門搜尋</h3>${chips(hot)}
        ${nav("import",icon("link",18)+"貼上商品連結","rs-link")}</section>`;
      if(/https:\/\//i.test(draft))return `<section class="rs-panel">${btn("search",icon("link",18)+"匯入商品連結",draft,"rs-row")}</section>`;
      return `<section class="rs-panel">${btn("search",icon("search",18)+`搜尋「${esc(draft)}」`,draft,"rs-row")}${goods.match(all,draft).slice(0,6).map(p=>btn("search",pic(p)+esc(p.name),p.name,"rs-row")).join("")}</section>`;
    }
    function sortRows(items){
      const rows=items.filter(p=>(!filter.low||p.price>=Number(filter.low))&&(!filter.high||p.price<=Number(filter.high)));
      if(filter.sort==="sales")rows.sort((a,b)=>(b.sold||0)-(a.sold||0));
      if(filter.sort==="up"||filter.sort==="down")rows.sort((a,b)=>(a.price-b.price)*(filter.sort==="up"?1:-1));
      if(filter.sort==="rating")rows.sort((a,b)=>(b.stars||0)-(a.stars||0));
      return rows;
    }
    function priceSort(sort){
      const ascending=sort==="up", descending=sort==="down";
      const mark=`<svg class="rs-price-order" aria-hidden="true" viewBox="0 0 10 16" width="10" height="16">
        <path class="${ascending?"selected":""}" d="M1.1 6.7 5 1.7l3.9 5Z"/>
        <path class="${descending?"selected":""}" d="M1.1 9.3 5 14.3l3.9-5Z"/></svg>`;
      return btn("sort","價格"+mark,ascending?"down":"up","rs-sort-price"+(ascending||descending?" on":""),ascending?"價格由低到高，點按改為由高到低":descending?"價格由高到低，點按改為由低到高":"按價格由低到高排序");
    }
    function results(items){
      const f=filter.sort,rows=sortRows(items);
      return `<div class="rs-sort">${choice("sort","綜合","default",f==="default")}${choice("sort","銷量","sales",f==="sales")}${choice("sort","評價","rating",f==="rating")}${priceSort(f)}${choice("filters",icon("filter",15)+"篩選","",filter.low||filter.high)}${btn("layout",icon(filter.list?"grid":"list",18),"","","切換顯示方式")}</div>
      <div class="rs-caption">站內商品 · ${rows.length} 件${filter.low||filter.high?btn("reset","清除篩選"):""}</div>`+(rows.length?grid(rows,filter.list):empty("沒有符合的商品","換個關鍵字或調整價格範圍"));
    }
    function platformRows(){
      const list=refRows(), more=list.length>2&&view==="all";
      const note=checked && live.length?`最近查詢 ${new Date(checked).toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit"})}`:"";
      return `<div class="rs-public"><div class="rs-heading"><b>${sg?"Shopee 新加坡":"淘寶／天貓"}</b>${ext(official(goods.platformQuery(id,s.query)),"到原站搜尋")}</div>
        ${(more?list.slice(0,2):list).map(p=>`<div class="rs-source"><a href="${esc(allowedUrl(id,p.productUrl))}" target="_blank" rel="noopener noreferrer">${p.imageUrl?pic(p):`<i>${sg?"S":"淘"}</i>`}<span>${esc(p.name)}<small>${sourceName(p)} · ${p.price>0?money(p.price):"原站查價"} ${icon("arrow",12)}</small></span></a>${btn("use-link","匯入",p.productUrl)}</div>`).join("")}
        ${more?btn("view","查看全部 "+list.length+" 件平台商品","web","rs-more"):""}
        <p class="rs-feedback" role="status">${busy?"正在查詢公開商品頁…":live.length?note+" · 售價、庫存以原站為準":"暫時查不到即時商品，請到原站確認"+(list.length?"連結是否仍有貨":"")}${!busy&&!live.length?btn("retry","再試一次"):""}</p>
        ${view==="web"?nav("import",icon("link",17)+"貼上其他商品連結","rs-link"):""}</div>`;
    }
    function searchPage(){
      const brand=!sg&&mentionsStay(s.query);
      const local=goods.match(brand?brandRows:all,s.query), ai=s.catalogItems||[];
      return `${brand?brandBanner():""}<div class="rs-switch">${[["all","全部"],["web","平台商品"],["local","站內商品"]].map(([v,t])=>choice("view",t,v,view===v)).join("")}</div>
        ${view!=="local"?`<div class="rs-remote">${platformRows()}</div>`:""}
        ${view!=="web"?`${local.length?results(local):'<p class="rs-note">站內沒有符合的商品</p>'}
          ${s.catalogLoading?'<p class="rs-note">正在整理推薦商品…</p>':ai.length?'<div class="rs-caption">AI 推薦 · 參考價格</div>'+grid(ai):`<div class="rs-panel rs-ai">${s.catalogError?`<p>${esc(s.catalogError)}</p>`:""}${btn("suggest","用我的 AI 模型推薦更多商品","","rs-link")}</div>`}`:""}`;
    }
    async function searchWeb(q){
      const current=++seq;
      controller?.abort();
      const task=controller=new AbortController();
      const stop=setTimeout(()=>task.abort(),11000);
      busy=true;live=[];checked=0;
      const update=()=>{
        if(!active()||s.page!=="search"||s.query!==q||!root?.isConnected)return;
        const block=root.querySelector(".rs-remote");
        if(block)block.innerHTML=platformRows();
      };
      update();
      try{
        const url=new URL("/commerce/search",api);
        url.searchParams.set("market",id);
        url.searchParams.set("q",goods.platformQuery(id,q));
        const res=await fetch(url,{signal:task.signal,credentials:"omit",referrerPolicy:"no-referrer"});
        if(!res.ok)throw new Error();
        const data=await res.json();
        if(current!==seq)return;
        if(data.ok&&Array.isArray(data.products)){
          checked=data.checkedAt;
          live=data.products.filter(p=>p?.name&&p.currency===cfg.currency&&allowedUrl(id,p.productUrl)&&["index","platform"].includes(p.via));
        }
      }catch{ /* Keep saved links and the original search URL available. */ }
      finally{clearTimeout(stop);if(current===seq){busy=false;update()}}
    }
    function runQuery(q) {
      q=q.trim();
      if(!q)return toast("先輸入想找的商品");
      if(/https:\/\//i.test(q)){openImport(q);return}
      q=q.slice(0,80);
      ui.queries=favesOrRecent(ui.queries,q,12);saveUI();
      s.catalogSeq=(s.catalogSeq||0)+1;
      Object.assign(s,{query:q,catalogItems:[],catalogLoading:false,catalogError:""});
      filter=filters();view=!sg&&mentionsStay(q)?"local":"all";live=[];busy=true;
      if(s.page!=="focus"&&s.page!=="search")remember();
      s.page="search";
      if(view==="local"){seq++;controller?.abort();busy=false;render(0);return}
      render(0);searchWeb(q);
    }
    let imp={};
    function openImport(value=""){
      const p=refRows().find(p=>p.productUrl===value);
      imp={value,name:p?.name||"",price:p?.price||"",image:p?.imageUrl||""};
      go("import");
    }
    function importPage(){
      return `<section class="rs-panel"><h3>貼上${sg?"蝦皮新加坡站":"淘寶或天貓"}連結</h3>
        <form id="rs-import"><label>商品連結<input name="link" type="text" inputmode="url" placeholder="https://" value="${esc(imp.value)}" required maxlength="2048"></label>
        <label>商品名稱<input name="title" placeholder="可自動讀取" maxlength="120" value="${esc(imp.name)}"></label>
        <label>已確認的單價（${cfg.currency}）<input name="price" type="number" inputmode="decimal" min="0.01" max="99999999" step="0.01" placeholder="讀不到價格時，請按原站填寫" value="${esc(imp.price)}"></label>
        <p class="rs-note">請以平台幣別填寫單價。匯入後可收藏、分享或下單，不會向原站付款。</p>
        <button type="submit" class="rs-solid">匯入商品</button></form></section>`;
    }
    const importNote="價格與庫存以原站為準。";
    async function submitImport(form){
      const raw=new FormData(form);
      const url=allowedUrl(id,raw.get("link").match(/https:\/\/[^\s<>「」"']+/i)?.[0]);
      if(!url)return toast("請貼上此平台的 HTTPS 商品連結");
      const submit=form.querySelector("button[type=submit]");
      submit.disabled=true;submit.textContent="正在讀取商品…";
      try{
        const item=await preview(url);
        if(!form.isConnected||!active())return;
        const final=item?.resolvedUrl||url;
        if(!allowedUrl(id,final)||item?.priceCurrency&&item.priceCurrency!==cfg.currency)return toast("商品地區或幣別不符，無法匯入");
        const name=String(raw.get("title")||item?.title||"").trim().slice(0,120);
        if(raw.get("link")!==form.elements.link.value)return toast("連結已變更，請重新匯入");
        const value=Number(raw.get("price")||(item?.priceCurrency===cfg.currency?item.priceAmount:0));
        if(!name||name===new URL(url).hostname.replace(/^www\./,""))return toast("原站沒有提供名稱，請補上商品名稱");
        if(!Number.isFinite(value)||value<0.01||value>99999999)return toast("請補上原站的 "+cfg.currency+" 單價");
        const product={id:"game-link-"+crypto.randomUUID(),via:"import",name,price:Math.round(value*100)/100,
          currency:cfg.currency,priceCurrency:cfg.currency,productUrl:url,priceSource:raw.get("price")?"player-entered":"page",
          desc:importNote,variants:["標準"],storeName:cfg.label,imageUrl:sourceImg(item?.imageUrl||imp.image)};
        if(!store(key("item",product.id),product))return toast("儲存空間不足");
        ui.imports=favesOrRecent(ui.imports,product.id);saveUI();
        productPage(product.id,false);
      }finally{submit.disabled=false;submit.textContent="匯入商品"}
    }


    const step=(n,k="")=>`<span class="rs-step">${btn("minus","−",k,"","減少數量")}<b>${n}</b>${btn("plus","＋",k,"","增加數量")}</span>`;
    const related=p=>feed.filter(i=>i.category===p.category&&i.id!==p.id).slice(0,6);
    function detail(p){
      if(!p)return empty("沒有找到這件商品","請重新搜尋或從購物車開啟");
      const real=p.catalogSource==="ai-simulated"?"":allowedUrl(id,p.productUrl);
      return `<button class="rs-hero" type="button" data-r="zoom" aria-label="放大商品圖片">${pic(p,s.selectedVariant)}</button>
        <section class="rs-panel rs-detail"><div class="rs-heading">${price(p)}${heart(p)}</div>
        <h2>${esc(p.name)}</h2><div class="rs-meta">${p.stars?`<i>★</i> ${esc(p.stars)}　已售 ${esc(p.sold)}　·　`:""}${real?(p.priceSource==="player-entered"?"自行填價":"已匯入"):p.catalogSource==="ai-simulated"?"AI 推薦 · 參考價格":"站內商品"}</div></section>
        <section class="rs-panel"><div class="rs-heading"><b>選擇規格</b><span>${esc(s.selectedVariant)}</span></div>
        ${lookbook.has(p.id)?stayOptions(p):`<div class="rs-chips">${(p.variants?.length?p.variants:["標準"]).map(v=>choice("variant",esc(v),v,v===s.selectedVariant)).join("")}</div>`}
        <div class="rs-heading"><b>數量</b>${step(s.quantity)}</div></section>
        <section class="rs-panel">${btn("share",`${icon("share",20)}分享到 LINE ／ 請他代付${icon("next",16)}`,"","rs-row")}
        ${all.includes(p)?btn("shop",`${icon("store",21)}${esc(p.storeName)}${icon("next",16)}`,p.storeName,"rs-row"):""}
        <h3>商品詳情</h3><p>${esc(p.via==="import"?importNote:p.desc||p.name)}</p>
        ${real?ext(real,"查看原站商品","rs-link"):ext(official(goods.platformQuery(id,p.name)),"到"+cfg.label+"搜尋同款","rs-link")}</section>
        ${related(p).length?`<div class="rs-caption">你可能也喜歡</div>${grid(related(p))}`:""}`;
    }
    function actions(){
      if(s.page==="detail"&&findLocal(s.selectedId))return `<footer class="rs-buy">${btn("share",icon("share",21)+"LINE")}${cartButton()}${btn("add","加入購物車")}${btn("buy","立即購買")}</footer>`;
      if(s.page==="cart"&&s.cart.length){
        const items=selected();
        return `<footer class="rs-total">${choice("all",`<i>${icon("check",15)}</i>全選`,"",items.length===s.cart.length)}<span>合計 ${price({price:items.reduce((a,p)=>a+p.price*p.quantity,0)},true)}</span>${btn("checkout",`結帳 (${count(items)})`,"","rs-solid")}</footer>`;
      }
      return "";
    }
    function cart() {
      if(!s.cart.length)return empty("購物車還是空的","先去逛逛，或從右上角貼上商品連結");
      const groups=new Map();
      for(const p of s.cart){
        const name=p.storeName||cfg.label;
        if(!groups.has(name))groups.set(name,[]);
        groups.get(name).push(p);
      }
      return [...groups].map(([name,rows])=>`<section class="rs-panel rs-storecart"><div>${icon("store",18)}<b>${esc(name)}</b></div>${rows.map(p=>`<article>
        ${choice("toggle",`<i>${icon("check",15)}</i>`,p.cartId,!s.excluded.includes(p.cartId),"rs-tick")}
        ${btn("product",pic(p),p.id,"rs-thumb",p.name)}
        <div><b>${esc(p.name)}</b><small>${esc(p.variant||"標準")}</small><div>${price(p)}${step(p.quantity,p.cartId)}</div></div>
        ${btn("remove",icon("trash",17),p.cartId,"rs-del","移除")}</article>`).join("")}</section>`).join("")+`<div class="rs-caption">配送費 ${money(2.5)}，結帳時計入</div>`;
    }
    function add(buy) {
      const p=findLocal(s.selectedId);
      if(!canOrder(p))return toast("請先確認商品價格及幣別");
      const row={...p,cartId:"cart-"+crypto.randomUUID(),quantity:s.quantity,variant:s.selectedVariant||"標準"};
      if(buy){s.instant=row;go("checkout");return}
      const prev=s.cart;
      const same=prev.find(x=>x.id===p.id&&x.variant===row.variant);
      if(same&&same.quantity+row.quantity>99)return toast("同一款商品最多 99 件");
      s.cart=same?prev.map(x=>x===same?{...x,quantity:x.quantity+row.quantity}:x):[...prev,row];
      if(!save()){s.cart=prev;return}
      s.excluded=s.excluded.filter(k=>k!==same?.cartId);
      toast("已加入購物車");render();
    }
    function sheetHtml(){
      if(!sheet)return "";
      const close=btn("close",icon("close"),"","rs-ico","關閉");
      let inside;
      if(sheet==="zoom")inside=pic(findLocal(s.selectedId),s.selectedVariant);
      if(sheet==="share")inside=`<h3>分享到 LINE</h3>${controls()}`;
      if(sheet==="filters")inside=`<h3>價格範圍（${cfg.currency}）</h3><form id="rs-filters"><div class="rs-prices">${["low","high"].map((k,i)=>`<input type="number" min="0" max="99999999" step="0.01" name="${k}" inputmode="decimal" value="${esc(filter[k])}" placeholder="${i?"最高價":"最低價"}">`).join(" 至 ")}</div><div>${btn("reset","重設")}<button type="submit" class="rs-solid">套用篩選</button></div></form>`;
      return `<div class="rs-shade"><div role="dialog" aria-modal="true" class="rs-sheet ${sheet==="zoom"?"rs-zoom":""}">${close}${inside}</div></div>`;
    }
    const themes=[
      ["演唱會那天帶什麼",[29,33,34,48,26,0,20,17]],
      ["週末約會穿搭",[35,16,20,22,40,41,21,24,44]],
      ["在家放一張唱片",[27,25,60,61,54,50,64,47]],
      ["寫給喜歡的人",[90,91,93,31,94,52,92,30]],
      ["說走就走的旅行",[68,69,65,66,67,78,45,7]]
    ];
    function feedPage(){
      return themes.map(([title,items],i)=>btn("topic",`<span>${items.slice(0,3).map(n=>pic(tile(n))).join("")}</span><b>${esc(title)}${icon("next",16)}</b><small>${items.length} 件好物</small>`,i,"rs-theme")).join("");
    }
    const statuses=[["pending","wallet","待付款"],["preparing","box","待出貨"],["shipping","truck","運送中"],["completed","notes","已完成"]];
    const row=(page,symbol,label)=>nav(page,icon(symbol,20)+label+icon("next",16),"rs-row");
    function profile(){
      const rows=orderRows();
      return `<div class="rs-account"><span>${icon("profile",30)}</span><div><b>${esc(username()||headerName.profile)}</b><small>${sg?"Shopee · 新加坡":"我的淘寶"}</small></div>${cartButton()}</div>
        <section class="rs-panel">${section("我的訂單","orders")}<div class="rs-status">${statuses.map(([v,i,t])=>btn("status",`${icon(i,23)}${t}<small>${rows.filter(r=>r.status===v).length}</small>`,v)).join("")}</div></section>
        <section class="rs-panel">${row("favorites","heart",`我的收藏 · ${ui.favorites.length}`)}${row("history","clock",`瀏覽紀錄 · ${ui.viewed.length}`)}${row("saved","link",`已匯入商品 · ${ui.imports.length}`)}${row("import","link","貼上商品連結")}${row("categories","grid","全部分類")}${ext(cfg.website,"前往"+cfg.label+"官網","rs-row")}</section>`;
    }
    function body(){
      switch(s.page){
        case "home":return home();
        case "focus":return `<div id="rs-suggest">${suggestions()}</div><p class="rs-note">按搜尋會一併查詢平台與公開搜尋引擎</p>`;
        case "search":return searchPage();
        case "categories":return brandBanner()+`<div class="rs-cats rs-fullcats">${categoryList.map(cat).join("")}</div>`;
        case "mall":return `<div class="rs-caption">商城分類</div><div class="rs-cats rs-fullcats">${categoryList.map(cat).join("")}</div>`+grid(feed.filter(p=>p.stars==="5.0"));
        case "category":return `<div class="rs-rail">${categoryList.map(c=>choice("switchCat",c,c,c===s.category)).join("")}</div>`+results(all.filter(p=>p.category===s.category))+btn("search","搜尋更多「"+esc(s.category)+"」",s.category,"rs-more");
        case "shop":return !sg&&topic===stayName?brandPage():results(all.filter(p=>p.storeName===topic));
        case "profile":return profile();
        case "detail":return detail(findLocal(s.selectedId));
        case "cart":return cart();
        case "checkout":{
          const cart=s.instant?[s.instant]:selected();
          return `<section class="rs-panel">${cart.map(p=>`<div class="rs-row">${pic(p)}<span>${esc(p.name)}<small>${esc(p.variant)} × ${p.quantity}</small></span>${price({price:p.price*p.quantity})}</div>`).join("")}</section>${checkout(cart)}`;
        }
        case "orders":return `<div class="rs-rail">${[["","","全部"],...statuses,["cancelled","","已取消"]].map(([k,i,t])=>choice("orderFilter",t,k,status===k)).join("")}</div>`+orders(status);
        case "messages":return `<section class="rs-panel">${row("deals","bolt","優惠活動")}${row("orders","truck","訂單與物流")}${row("favorites","heart","收藏的商品")}</section>`+orderRows().map(o=>btn("order",`${pic(o.items[0])}<span>${esc(o.items[0].name)}<small>${env.orderLabel(o.status)} · ${money(o.total)}</small></span>${icon("next",16)}`,o.id,"rs-message")).join("");
        case "favorites":case "history":case "saved":{
          const items=ui[{favorites:"favorites",history:"viewed",saved:"imports"}[s.page]].map(findLocal).filter(Boolean);
          return items.length?grid(items):empty({favorites:"還沒收藏商品",history:"還沒有瀏覽紀錄",saved:"還沒匯入商品"}[s.page]);
        }
        case "import":return importPage();
        case "feed":return feedPage();
        case "topic":return grid(themes.find(([t])=>t===topic)[1].map(tile));
        case "deals":return `<div class="rs-deals">${icon("bolt",24,true)}${headerName.deals}<time class="rs-clock"></time></div>`+results(offers());
        default:return home();
      }
    }


    const remember=()=>{stack.push({page:s.page,category:s.category,selectedId:s.selectedId,selectedVariant:s.selectedVariant,quantity:s.quantity,filter,topic,view,scroll:browse()?.scrollTop||0});if(stack.length>24)stack.shift()};
    function go(page,rememberPage=true){
      if(rememberPage)remember();
      if(page==="orders")status="";
      s.page=page;sheet="";filter=filters();render(0);
    }
    function goBack(){
      if(sheet){sheet="";render();return}
      if(s.page==="checkout")s.instant=null;
      const last=stack.pop();
      if(!last){go("home",false);return}
      ({filter,topic,view}=last);
      for(const k of ["page","category","selectedId","selectedVariant","quantity"])s[k]=last[k];
      render(last.scroll);
    }
    function productPage(k,push=true){
      const p=findLocal(k);
      if(!p)return toast("找不到這項商品");
      if(push)remember();
      Object.assign(s,{selectedId:p.id,selectedStoreId:p.storeId||"",selectedVariant:p.variants?.[0]||p.variant||"標準",quantity:1});
      ui.viewed=favesOrRecent(ui.viewed,p.id,50);saveUI();go("detail",false);
    }
    function click(e){
      const b=e.target.closest("[data-r]");
      if(!b){
        if(e.target.classList.contains("rs-shade"))goBack();
        return;
      }
      e.preventDefault();e.stopPropagation();
      const {r:a,v}=b.dataset;
      switch(a){
        case "back":case "close":return goBack();
        case "go":case "tab":
          if(v==="import")return openImport();
          if(a==="tab"||v==="home")stack.length=0;
          return go(v,a!=="tab"&&v!=="home");
        case "category":case "switchCat":
          if(a==="category")remember();
          s.category=v;return go("category",false);
        case "staySection":filter.brandSection=v;return render(0);
        case "topic":case "shop":
          remember();topic=a==="topic"?themes[Number(v)][0]:v;return go(a,false);
        case "focus":
          draft=s.page==="search"?s.query:"";go("focus",s.page!=="search");
          root.querySelector("#bshop-query").focus();return;
        case "clear":ui[v]=[];saveUI();break;
        case "search":return runQuery(v);
        case "view":view=v;render(0);if(v!=="local"&&!sg&&mentionsStay(s.query)&&!live.length&&!busy)searchWeb(s.query);return;
        case "retry":return searchWeb(s.query);
        case "suggest":return generate(s.query);
        case "use-link":return openImport(v);
        case "sort":filter.sort=v;return render(0);
        case "layout":filter.list=!filter.list;break;
        case "reset":filter={...filters(),brandSection:filter.brandSection};sheet="";return render(0);
        case "product":return productPage(v);
        case "fav":ui.favorites=ui.favorites.includes(v)?ui.favorites.filter(k=>k!==v):favesOrRecent(ui.favorites,v,200);saveUI();break;
        case "variant":s.selectedVariant=v;break;
        case "zoom":case "filters":case "share":sheet=a;break;
        case "add":case "buy":return add(a==="buy");
        case "plus":case "minus":case "remove":{
          const delta=a==="plus"?1:-1;
          const change=n=>Math.min(99,Math.max(1,n+delta));
          if(!v)s.quantity=change(s.quantity);
          else {
            const prev=s.cart;
            s.cart=a==="remove"?prev.filter(p=>p.cartId!==v):prev.map(p=>p.cartId===v?{...p,quantity:change(p.quantity)}:p);
            if(!save())s.cart=prev;
          }
          break;
        }
        case "toggle":s.excluded=s.excluded.includes(v)?s.excluded.filter(k=>k!==v):s.excluded.concat(v);break;
        case "all":s.excluded=selected().length===s.cart.length?s.cart.map(p=>p.cartId):[];break;
        case "checkout":if(!selected().length)return toast("請先勾選商品");s.instant=null;return go("checkout");
        case "status":remember();status=v;s.page="orders";return render(0);
        case "orderFilter":status=v;return render(0);
        case "order":go("orders");root.querySelector('[data-order-ref="'+CSS.escape(v)+'"]')?.scrollIntoView({block:"center"});return;
        default:return;
      }
      render();
    }
    function submit(e){
      const form=e.target;
      if(!["rs-search","rs-import","rs-filters"].includes(form.id))return;
      e.preventDefault();e.stopPropagation();
      if(form.id==="rs-search")return runQuery(form.querySelector("input").value);
      if(form.id==="rs-import")return submitImport(form).catch(()=>toast("無法匯入，請確認連結後再試"));
      const data=new FormData(form),low=data.get("low"),high=data.get("high");
      if(high&&Number(high)<Number(low))return toast("最高價需大於或等於最低價");
      Object.assign(filter,{low,high});sheet="";render(0);
    }
    function tick(){
      const time=root.querySelector(".rs-clock");
      if(!time||!root.isConnected||!active()){clearInterval(timer);return}
      if(campaign!==slot()){campaign=slot();render();return}
      const now=new Date(),parts=[3-now.getHours()%4,59-now.getMinutes(),59-now.getSeconds()];
      time.innerHTML=parts.map(t=>`<span>${String(t).padStart(2,"0")}</span>`).join(":");
    }
    function render(scroll){
      if(!active())return;
      if(s.page==="orders"&&lastPage==="checkout"){stack.length=0;status=""}
      if(!root?.isConnected){sheet="";if(s.page==="orders")status=""}
      const prev=lastPage===s.page&&root?.isConnected?browse():null;
      const topPos=scroll??prev?.scrollTop??0;
      const railX=prev?.querySelector(".rs-stay-rail")?.scrollLeft||0;
      const scrollX=prev?.querySelector(".rs-strip")?.scrollLeft||0;
      lastPage=s.page;
      clearInterval(timer);
      campaign=slot();
      const orange=s.page==="home"&&sg || s.page==="profile";
      const background=orange?(sg?"#ee4d2d":"#ff6909"):s.page==="home"?"#fff3e9":"#fff";
      document.querySelector("#status")?.classList.toggle("dark",!orange);
      host.innerHTML=`<div class="app-status-spacer" style="background:${background};--edge-top:${background}"></div>
        <div class="app-content"><section class="bshop-app retail ${sg?"rs-sg":"rs-tb"} rs-page-${s.page}" style="--bshop-brand:${cfg.accent};--bshop-soft:${cfg.soft};--bshop-brand-dark:${cfg.dark}">
          ${top()}<div class="rs-page">${body()}</div>${actions()}${bottom()}${sheetHtml()}</section></div>
        <div class="app-homebar" style="background:#fff;--edge-bottom:#fff"></div>`;
      root=host.querySelector(".retail");
      const stayRail=root.querySelector(".rs-stay-rail");
      if(stayRail)stayRail.scrollLeft=railX;
      root.onclick=click;root.onsubmit=submit;
      root.addEventListener("error",e=>{if(e.target.tagName==="IMG")e.target.hidden=true},true);
      root.oninput=e=>{
        if(e.target.form?.id==="rs-import"&&e.target.name==="link"&&imp.value){
          e.target.form.elements.title.value="";
          e.target.form.elements.price.value="";
          imp={value:"",name:"",price:"",image:""};
        }
        if(e.target.id==="bshop-query"){
          draft=e.target.value;
          root.querySelector("#rs-suggest").innerHTML=suggestions();
        }
      };
      if(sheet){
        Array.from(root.children).forEach(c=>{if(!c.classList.contains("rs-shade"))c.inert=true});
        const select=root.querySelector("#gameShopFriend");
        if(select&&!select.options.length)select.closest("section").textContent="先在 LINE 加入好友，就能分享商品或請他代付";
      }
      browse().scrollTop=topPos;
      const rail=root.querySelector(".rs-rail");
      if(rail)rail.scrollLeft=Math.max(0,(rail.querySelector(".on")?.offsetLeft||0)-80);
      const strip=root.querySelector(".rs-strip");
      if(strip)strip.scrollLeft=scrollX;
      if(root.querySelector(".rs-clock")){tick();timer=setInterval(tick,1000)}
    }
    return {render};
  }
  window.PhoneShops={create};
})();
