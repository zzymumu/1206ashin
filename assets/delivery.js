/* The two delivery storefronts share the game's existing LINE and order services. */
(() => {
  'use strict';
  const paths={
    back:'M15 4 7 12l8 8',next:'M9 5l7 7-7 7',down:'m6 9 6 6 6-6',close:'m5 5 14 14M5 19 19 5',
    search:'M17 17l5 5M19 10.7a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 0 1 16.6 0',
    cart:'M1 3h3l2.5 12h12.8l2.4-9H5m3 14a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0m12 0a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0',
    bag:'M5 7h14l2 14H3L5 7ZM8 10V6a4 4 0 0 1 8 0v4',
    star:'m12 2 3.1 6.4 7.1 1.1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1.1L12 2Z',
    pin:'M20.3 10.2c0 5.3-8.3 12-8.3 12s-8.3-6.7-8.3-12a8.3 8.3 0 1 1 16.6 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
    clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6v6l4 2',
    heart:'M12 21 3.8 13C-2.6 6.2 6.9-.8 12 6.1 17.1-.8 26.6 6.2 20.2 13Z',
    selected:'m4 12 5 5L20 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    home:'M2 10 12 2l10 8-2 1.2V21h-6v-7h-4v7H4v-9.8Z',
    orders:'M5 3h14v19l-3.5-2-3.5 2-3.5-2L5 22V3Zm4 5h6m-6 5h4',
    profile:'M17 7A5 5 0 1 1 7 7a5 5 0 1 1 10 0ZM3.5 21a8.6 7 0 0 1 17 0Z',
    pickup:'M4 11v10h16V11M2 8l2-5h16l2 5q0 6-5 2-2.5 3-5 0-2.5 3-5 0-5 4-5-2ZM9 21v-6h6v6',
    sliders:'M3 6h10m4 0h4M3 17h5m4 0h9M17 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    link:'M8 9l-4 4a5 5 0 0 0 7 7l4-4M9 8l4-4a5 5 0 1 1 7 7l-4 4M8 16l8-8',
    trash:'M3 6h18M9 3h6M5 6l1 15h12l1-15M10 10v7m4-7v7',
    message:'M21.5 11.5c0 5.3-4.4 9-9.5 9a11 11 0 0 1-4-.8l-5 1.6 1.4-4.5c-5.8-8.9 3-17.5 11.7-13.5a9 9 0 0 1 5.4 8.2M7.6 11.8h.4m3.8 0h.4m3.8 0h.4',
    grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z'
  };
  const icon=(name,size=20,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(a,v,body,cls='',label='',extra='')=>`<button type="button" data-f="${a}" data-v="${esc(v)}" class="${cls}" ${label?'aria-label="'+esc(label)+'"':''} ${extra}>${body}</button>`;
  const sugar=['甜度','正常甜','七分糖','半糖','微糖','無糖'],ice=['冰量','少冰','正常冰','微冰','去冰'];
  const prep={
    pure:[sugar,[...ice,'熱飲']],milk:[sugar,[...ice,'熱飲'],['配料','原配料','加珍珠','不加料']],
    cold:[sugar,ice],warm:[['溫度','熱飲','溫飲','冰飲'],sugar],coffee:[['溫度','熱飲','冰飲'],['糖包','不需糖包','附糖包']],
    rice:[['飯量','正常飯','半飯','不要飯']],noodle:[['麵條','細麵','寬麵'],['蔥花','正常蔥','不加蔥']],
    spice:[['辣度','小辣','微辣','中辣','大辣']],sauce:[['醬料','正常醬','醬料另放','不加醬']],
    herb:[['香菜','加香菜','不加香菜']],pepper:[['調味','正常調味','少鹽','加辣','不調味']],
    dress:[['沙拉醬','和風醬','胡麻醬','油醋醬','不加醬']],hotpot:[['主食','白飯','冬粉','烏龍麵']],
    sweet:[['糖水','正常甜','少糖','不加糖水']]
  };
  const options=p=>prep[p?.prep] || (p?.drinkOptions?prep.milk:p?.variants?.length?[['規格',...p.variants]]:[]);
  const normalizeChar={饭:'飯',鸡:'雞',猪:'豬',鱼:'魚',虾:'蝦',烧:'燒',鸭:'鴨',饺:'餃',面:'麵',锅:'鍋',饮:'飲',汤:'湯',卖:'賣',汉:'漢',绿:'綠',鲜:'鮮',肠:'腸',红:'紅',酱:'醬',烫:'燙',浆:'漿',鲑:'鮭',盐:'鹽',苏:'蘇',润:'潤',块:'塊',柠:'檸',卤:'滷',类:'類',饼:'餅',头:'頭',团:'團',龙:'龍',蛳:'螄',凉:'涼',台:'臺',寿:'壽',线:'線',焖:'燜',蛎:'蠣',轻:'輕',当:'當',点:'點',松:'鬆',营:'營',乐:'樂',里:'裡',炼:'煉',乌:'烏',馄:'餛',饨:'飩',萝:'蘿',鲔:'鮪',义:'義',颂:'頌',热:'熱',层:'層',韩:'韓',传:'傳',黄:'黃',铁:'鐵',浓:'濃',亚:'亞',熏:'燻',药:'藥',顶:'頂',满:'滿',饱:'飽',圆:'圓',兰:'蘭',盖:'蓋',欧:'歐',玛:'瑪',萨:'薩',灯:'燈',杨:'楊',贝:'貝',灿:'燦',节:'節',干:'乾',苹:'蘋',宝:'寶',爱:'愛',馆:'館',双:'雙',间:'間',门:'門',妈:'媽',铺:'鋪',岩:'巖',庆:'慶',开:'開',马:'馬',云:'雲',葱:'蔥',糰:'團'};
  const fold=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/\s/g,'')
    .replace(/[\u3400-\u9fff]/g,ch=>normalizeChar[ch]||ch);
  function render(host,id,cfg,s,api){
    const logo=api.logo.replace('app-icon-image','fd-logo');
    const panda=id==='hungrypanda',shopList=cfg.stores,shop=k=>shopList.find(x=>x.id===k);
    const key=api.key+'-delivery';
    if(!s.food){
      let prefs={};
      try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
      s.food={stars:Array.isArray(prefs.stars)?prefs.stars:[],recent:Array.isArray(prefs.recent)?prefs.recent:[],
        sort:'推薦',filters:[],panel:'',orderTab:'全部',history:[],saved:{}};
      if(panda&&prefs.pickup) s.fulfillment='pickup';
    }
    const ui=s.food, pickup=panda&&s.fulfillment==='pickup', here=s.page;
    const store=shop(s.selectedStoreId);
    const find=(productId,storeId)=>api.find(productId,storeId);
    const current=here==='detail'?find(s.selectedId,s.selectedStoreId):null;
    const money=v=>api.money(Math.round(v*100)/100);
    const amount=p=>p.quantity*p.price;
    const subtotal=rows=>rows.reduce((sum,p)=>sum+amount(p),0);
    const count=rows=>rows.reduce((sum,p)=>sum+p.quantity,0);
    const fee=pickup?0:Number(s.cart[0]?.deliveryFee)||0,total=Math.round((subtotal(s.cart)+fee)*100)/100;
    const orders=()=>api.orders().sort((a,b)=>b.createdAt-a.createdAt);
    const cartShop=s.cart[0]?.storeId, sameCart=!s.cart.length || cartShop===s.selectedStoreId;
    const nb=count(s.cart);
    const savePrefs=()=>{try{localStorage.setItem(key,JSON.stringify({stars:ui.stars,recent:ui.recent,pickup:s.fulfillment==='pickup'}))}catch{api.toast('裝置無法儲存這次變更')}};
    const pic=(p,cls='')=>{
      const src=api.photo(p);
      return src?`<img loading="lazy" decoding="async" draggable="false" class="fd-pic ${cls}" src="${src}" alt="${esc(p.name)}">`:
        `<span class="fd-pic fd-blank ${cls}">${icon('bag',25)}</span>`;
    };
    const ship=st=>pickup?'免配送費':st.fee?'配送 '+money(st.fee):'免配送費';
    const eta=st=>pickup?Math.max(5,parseInt(st.eta,10)-10)+' 分可取':st.eta+'鐘';
    const cartIcon=()=>btn('go','cart',icon('cart',23)+(nb?`<em>${nb}</em>`:''),'fd-carticon','購物車');
    const back=()=>btn('back','',icon('back',22),'fd-back','返回');
    const top=(title,right='')=>`<header class="fd-title">${back()}<b>${esc(title)}</b><div>${right}</div></header>`;
    function empty(message,action='去逛逛',to='home'){
      return `<div class="fd-empty">${icon('bag',46)}<b>${esc(message)}</b>${action?btn('tab',to,action,'fd-yellow'):''}</div>`;
    }
    function nav(){
      const tabs=panda?[['home','首頁'],['pickup','自取'],['orders','訂單'],['profile','我的']]:
        [['home','首頁'],['favorites','收藏'],['orders','訂單'],['profile','我的']];
      const active=here==='home'&&pickup?'pickup':here;
      return `<nav class="fd-tabs">${tabs.map(([k,n])=>btn('tab',k,
        (k==='home'?logo:icon(k==='favorites'?'heart':k,23,k==='favorites'&&active===k))+n,active===k?'on':'')).join('')}</nav>`;
    }
    function bar(searching=false){
      const mode=panda?`<div class="fd-modes">${btn('tab','home','外送',!pickup?'on':'')}${btn('tab','pickup','自取',pickup?'on':'')}</div>`:
        `<strong class="fd-mtbrand">${logo}美團外賣</strong>`;
      const header=`<div class="fd-brandrow">${mode}${btn('go','favorites',icon('heart',22),'','收藏店家')}${cartIcon()}</div>`;
      return `<div class="fd-head">${searching?'':header}<div class="fd-row">${searching?back():''}
        <form class="fd-search" id="fd-query">${icon('search',17)}<input type="search" enterkeyhint="search" maxlength="80" placeholder="${panda?'搜尋餐廳、餐點或飲料':'搜尋商家或美食'}" autocomplete="off" aria-label="搜尋餐點" value="${esc(searching?s.query:'')}"><button>搜尋</button></form>${searching?cartIcon():''}</div></div>`;
    }
    const categoryList=panda?['手搖飲','便當','日式料理','麵食','台式小吃','早餐','宵夜','甜點烘焙','健康餐']:
      ['家常菜','火鍋','手搖飲','麵食','燒烤','便當','甜點烘焙','速食','宵夜'];
    function categories(){
      return `<div class="fd-cats">${categoryList.map(cat=>{
        const item=shopList.find(st=>st.category===cat).items[0];
        return btn('category',cat,pic(item)+cat);
      }).join('')}${btn('panel','categories','<i>'+icon('grid',23)+'</i>全部分類')}</div>`;
    }
    function feature(){
      if(panda){
        const deals=[['eat-tea','午後來杯茶','白玉歐蕾・熟檸紅茶',0,1],['eat-rice','巷口好滋味','滷肉飯・古早味排骨飯',0,2],['eat-ice','留點胃給甜點','黑糖豆花・芋圓仙草',0,1]];
        return `<div class="fd-promos">${deals.map(([k,title,sub,a,b])=>{
          const st=shop(k);
          return btn('store',k,`<span><small>熊貓精選</small><b>${title}</b><small>${sub} ${icon('next',11)}</small></span>${pic(st.items[a])}${pic(st.items[b])}`,'fd-ad');
        }).join('')}</div>`;
      }
      return `<div class="fd-zones">${[['eat-chili','一人食','人氣小火鍋'],['eat-skewer','夜宵專場','炭火現烤']].map(([k,t,sub])=>btn('store',k,`<span><b>${t}</b><small>${sub}</small></span>${pic(shop(k).items[0])}`)).join('')}</div>`;
    }
    function shopCard(st){
      const heart=ui.stars.includes(st.id);
      return `<article class="fd-shop">${btn('store',st.id,`${pic(st.items[0])}<div class="fd-shopcopy"><b>${esc(st.name)}</b>
        <div><strong>${icon('star',12,true)} ${st.rating}</strong><span>月售 ${st.sold}+</span><small>${eta(st)}</small></div>
        <div><span>${panda?st.category:'免起送'} · ${ship(st)}</span><small>${st.distance} km</small></div>
        <div class="fd-chips"><i>${esc(st.tag)}</i><i>${panda?'可自取':st.category}</i></div></div>`,'fd-store')}
        ${btn('heart',st.id,icon('heart',17,heart),'fd-like '+(heart?'on':''),heart?'取消收藏':'收藏店家')}</article>`;
    }
    function shopRows(stores){
      const shown=stores.filter(x=>ui.filters.every(f=>f==='免配送費'?pickup||!x.fee:f==='4.8 分以上'?+x.rating>=4.8:f==='30 分鐘內'?parseInt(x.eta)+(pickup?-10:10)<=30:ui.stars.includes(x.id)));
      const compare={'銷量':(a,b)=>b.sold-a.sold,'距離':(a,b)=>a.distance-b.distance,'評分':(a,b)=>b.rating-a.rating,'速度':(a,b)=>parseInt(a.eta)-parseInt(b.eta)};
      if(compare[ui.sort]) shown.sort(compare[ui.sort]);
      return `<div class="fd-results"><div class="fd-tools">${['推薦','銷量','距離','評分','速度'].map((n,i)=>btn('sort',n,i?n:'綜合推薦',ui.sort===n?'on':'')).join('')}
        ${btn('panel','filter','篩選'+icon('sliders',14),ui.filters.length?'on':'')}</div>
        ${shown.map(shopCard).join('')||btn('reset','', '沒有符合的店家，清除篩選','fd-reset')}
        <p class="fd-fine">遊戲模擬的店家、價格、銷量與配送資訊</p></div>`;
    }
    function home(){
      return bar()+`<div class="fd-scroll fd-front">${panda?feature()+categories():categories()+feature()}
        <h2>${panda?(pickup?'到店自取':'附近餐廳'):'附近商家'}</h2>${shopRows(shopList)}
        ${btn('panel','import',icon('link',17)+'貼上平台分享連結','fd-import-btn')}</div>`+nav();
    }
    function search(){
      if(!s.query){
        const tags=panda?['白玉歐蕾','滷肉飯','豆花','蛋餅','牛肉麵','握壽司']:['麻辣燙','螺螄粉','酸菜魚','炒飯','烤雞翅','小龍蝦'];
        const chips=words=>`<div class="fd-keywords">${words.map(t=>btn('term',t,esc(t))).join('')}</div>`;
        return bar(true)+`<div class="fd-scroll fd-suggestions">${ui.recent.length?'<h2>最近搜尋'+btn('forget','',icon('trash',18),'','清除搜尋紀錄')+'</h2>'+chips(ui.recent):''}<h2>大家都在搜</h2>${chips(tags)}</div>`;
      }
      const hits=ui.hits||[],results=hits.length?hits:s.catalogItems||[];
      return bar(true)+`<div class="fd-scroll fd-found">${s.catalogLoading?'<div class="fd-empty">搜尋中…</div>':
        results.length ? results.map(p=>mealRow(p,p.storeId,true)).join(''):
          '<div class="fd-empty">'+icon('search',36)+'<b>找不到符合的餐點</b><span>'+esc(s.catalogError||'換個關鍵字試試看')+'</span>'+btn('term',s.query,'重新搜尋','fd-yellow')+'</div>'}</div>`;
    }

    function mealRow(p,storeId,searching=false){
      const selected=s.cart.filter(r=>r.id===p.id), qty=count(selected);
      const extra='data-shop="'+esc(storeId)+'"';
      const label=options(p).length?'選規格':icon('plus',18);
      const subtitle=searching?(p.storeName||'')+(p.catalogSource==='ai-simulated'?' · 估算價格':'') : p.desc;
      const title=btn('item',p.id,`${pic(p)}<span><b>${esc(p.name)}</b><small>${esc(subtitle)}</small><small>${p.sales?'月售 '+esc(p.sales)+' 份':''}</small><strong>${money(p.price)}</strong></span>`,'fd-food-name','',extra);
      const more=btn(options(p).length?'item':'quick',p.id,label+(qty&&options(p).length?'<em>'+qty+'</em>':''),'fd-add '+(options(p).length?'fd-choose':''),'加入 '+p.name,extra);
      const minus=qty&&!options(p).length?btn('decrement',selected[0].cartId,icon('minus',16),'fd-sub','減少一份')+'<b>'+qty+'</b>':'';
      return `<article class="fd-food">${title}<div class="fd-counter">${minus}${more}</div></article>`;
    }
    function merchant(){
      if(!store)return home();
      const fav=ui.stars.includes(store.id);
      const tools=btn('heart',store.id,icon('heart',22,fav),fav?'on':'',fav?'取消收藏':'收藏店家')+cartIcon();
      const hero=`<div class="fd-restaurant">${pic(store.items[0])}<div><h1>${esc(store.name)}</h1>
        <p><strong>${icon('star',13,true)} ${store.rating}</strong> · 月售 ${store.sold}+ · ${eta(store)}</p>
        <p>${store.distance} km · ${ship(store)} · ${store.tag}</p></div></div>`;
      const list=store.items, tab=s.storeTab||'menu';
      let body='';
      if(tab==='menu'){
        const sections=[['人氣推薦',list.slice(0,3)],...[...new Set(list.map(x=>x.section))].map(k=>[k,list.filter(x=>x.section===k)])];
        body=`<div class="fd-menu"><aside>${sections.map(([k],n)=>btn('jump',n,k,n===0?'on':'')).join('')}</aside>
          <div class="fd-scroll fd-menuitems">${sections.map(([k,rows],n)=>`<section data-sec="${n}"><h3>${k}</h3>${rows.map(p=>mealRow(p,store.id)).join('')}</section>`).join('')}</div></div>`;
      }else if(tab==='reviews'){
        const review = store.category==='手搖飲'||store.category==='咖啡'?'照備註做了微糖，喝得到香氣，下次再試試別款':'送來的時候包裝很完整，份量一個人吃很剛好';
        body=`<div class="fd-scroll fd-reviews"><h2>${store.rating} <small>商家評分</small></h2>
          ${[[list[0],'小魚',review],[list[1],'阿岑','上次點了'+list[0].name+'，今天換成這個也好吃！']].map(([p,n,t])=>
            `<article>${pic(p)}<b>${n}　<span>${icon('star',12,true).repeat(5)}</span></b><p>${t}</p><small>點了 ${esc(p.name)}</small></article>`).join('')}
            <p class="fd-fine">遊戲內模擬評價</p></div>`;
      }else body=`<div class="fd-scroll fd-pad">${pair('店家名稱',esc(store.name))}${pair('餐點類型',store.category)}${pair('店內品項',list.length+' 款')}${pair('預估時間',eta(store))}${pair('取餐方式',pickup?'自取':'外送')}${pair('配送費',money(pickup?0:store.fee))}<p class="fd-fine">遊戲內模擬商家，未連接實體店家</p></div>`;
      const tabs=[['menu',panda?'菜單':'點菜'],['reviews','評價'],['info','商家']];
      return top('',tools)+hero+`<div class="fd-subtabs">${tabs.map(([k,text])=>btn('subtab',k,text,k===tab?'on':'')).join('')}</div>`+body+shopBar();
    }
    function shopBar(){
      const text=nb ? (sameCart?ship(store):'購物車來自其他店家') : ship(store);
      return `<div class="fd-bar-wrap"><div class="fd-shopbar">${btn('go','cart',`<i>${icon('bag',25)}${nb?'<em>'+nb+'</em>':''}</i>
        <span><b>${nb?money(subtotal(s.cart)):'尚未選購餐點'}</b><small>${text}</small></span>`,'fd-bag','查看購物車')}
        ${btn('go',nb&&sameCart?'checkout':'cart',nb&&!sameCart?'查看購物車':'去結算','fd-yellow','',nb?'':'disabled')}</div></div>`;
    }
    const pair=(a,b,cls='')=>`<div class="fd-pair ${cls}"><span>${a}</span><b>${b}</b></div>`;
    const foot=(text,control)=>`<footer class="fd-foot"><div>${text}</div>${control}</footer>`;
    const price=v=>`<strong class="fd-price">${money(v)}</strong>`;
    function quantity(n,cartId=''){
      return `<div class="fd-counter">${btn(cartId?'decrement':'less',cartId,icon('minus',17),'fd-sub','減少一份',!cartId&&n<=1?'disabled':'')}<b>${n}</b>${btn(cartId?'increment':'more',cartId,icon('plus',18),'fd-add','增加一份',n>=99?'disabled':'')}</div>`;
    }
    function detail(){
      const p=current;
      if(!p)return top('餐點詳情')+empty('這份餐點暫時無法供應');
      const groups=options(p);
      const values=groups.map(([,first,...others],i)=>{
        const old=s.selectedVariant?.split('／')[i];
        return [first,...others].includes(old)?old:first;
      });
      if(groups.length)s.selectedVariant=values.join('／');
      const choices=groups.map(([title,...values],i)=>`<div class="fd-choice"><b>${esc(title)}</b><div>
        ${values.map(v=>btn('option',v,esc(v),s.selectedVariant.split('／')[i]===v?'on':'','','data-group="'+i+'"')).join('')}</div></div>`).join('');
      const link=p.productUrl&&/^https:\/\//i.test(p.productUrl)?`<a href="${esc(p.productUrl)}" target="_blank" rel="noopener noreferrer">查看平台商品</a>`:'';
      const valid=api.allowed(p);
      return top(p.storeName||cfg.label,cartIcon())+`<div class="fd-scroll fd-product">${pic(p)}<div class="fd-pad">
        <h1>${esc(p.name)}</h1><p>${esc(p.desc)}</p>${link}
        ${p.catalogSource==='ai-simulated'?'<small>遊戲內估算價格</small>':''}
        <div class="fd-between">${price(p.price)}${quantity(s.quantity)}</div>
        ${choices}</div><div class="fd-line">${api.share()}</div></div>`+
        foot(price(p.price*s.quantity),btn('put','cart','加入購物車','fd-soft','',valid?'':'disabled')+btn('put','checkout','立即購買','fd-yellow','',valid?'':'disabled'));
    }
    function cartRows(rows,edit=false){
      return rows.map(p=>`<div class="fd-lineitem">${pic(p)}<div><b>${esc(p.name)}</b><small>${esc(p.variant||'標準')}${edit?'':' × '+p.quantity}</small>
        <div class="fd-between">${price(amount(p))}${edit?quantity(p.quantity,p.cartId):''}</div></div></div>`).join('');
    }
    function summary(){
      return pair('餐點小計',money(subtotal(s.cart)))+pair(pickup?'到店自取':'配送費',money(fee))+pair('合計',money(total),'fd-total');
    }
    function fulfillment(){
      return panda?`<div class="fd-deliver">${btn('mode','delivery','外送',!pickup?'on':'')}${btn('mode','pickup','到店自取',pickup?'on':'')}</div>`:'';
    }
    function cart(){
      const head=top('購物車',nb?btn('panel','clear',icon('trash',19),'','清空購物車'):'');
      if(!nb)return head+empty('購物車還是空的');
      const restaurant=shop(cartShop);
      return head+`<div class="fd-scroll fd-paper">${fulfillment()}<section class="fd-block">
        ${restaurant?btn('store',cartShop,esc(restaurant.name)+icon('next',15),'fd-to-shop'):'<b>'+esc(s.cart[0].storeName)+'</b>'}
        ${cartRows(s.cart,true)}${summary()}</section>
        ${restaurant?btn('store',cartShop,'＋ 繼續加點','fd-again'):''}</div>`+
        foot('共 '+nb+' 份　'+price(total),btn('go','checkout','去結算','fd-yellow'));
    }
    function mealRecipient(){
      const people=[{id:'',name:'自己'},...api.people()];
      const choices=people.map(p=>btn('recipient',p.id,
        `<span class="fd-face">${p.id?api.avatar(p.id,'fd-portrait'):icon('profile',25)}<i>${icon('selected',11)}</i></span><span>${esc(p.name)}</span>`,
        'fd-person',p.name,'aria-pressed="'+(!p.id)+'"')).join('');
      return `<section class="fd-block fd-people">
        <label>幫誰點餐<select name="gift">${people.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
        <div class="fd-faces">${choices}</div>
        <p class="fd-to-person" aria-live="polite" hidden></p>
      </section>`;
    }
    function checkout(){
      if(!nb)return top('確認訂單')+empty('購物車還是空的');
      const st=shop(cartShop), wallet=api.wallet(total);
      return top('確認訂單')+`<div class="fd-scroll fd-paper"><form id="bshop-checkout-form">
        ${mealRecipient()}
        <section class="fd-block fd-to-self"><h3>${pickup?'到店自取':'外送到家'}　<small>${st?eta(st):''}</small></h3>
          <label>${pickup?'取餐人':'收件人'}<input name="recipient" maxlength="40" placeholder="遊戲暱稱" value="${esc(api.username())}" required autocomplete="off"></label>
          <label>聯絡電話<input name="phone" maxlength="30" type="tel" value="0900-000-000" placeholder="可填虛擬號碼" autocomplete="off" required></label>
        </section>
        <section class="fd-block"><h3>${esc(s.cart[0].storeName||cfg.label)}</h3>${cartRows(s.cart)}${summary()}</section>
        <section class="fd-block">
          <label>訂單備註<textarea name="note" placeholder="口味、餐具等需求（選填）" maxlength="240"></textarea></label>
          <label>付款方式<select name="payment"><option value="cards">錢包 · 銀行卡／附卡</option><option value="wallet">LINE Pay（LINE 錢包）</option><option value="cod">${pickup?'取餐付款':'貨到付款'}</option></select></label>
          <p class="fd-fine fd-wallet" hidden>LINE 錢包將扣 NT$ ${wallet.amount}，餘額 NT$ ${wallet.balance}${panda?'':'<br>遊戲匯率 1 CNY ＝ NT$ '+wallet.rate}</p>
        </section>
        <p class="fd-fine">僅限遊戲內模擬下單，不會實際扣款或配送</p></form></div>`+
        foot('合計 '+price(total),'<button class="fd-yellow" type="submit" form="bshop-checkout-form">提交訂單</button>');
    }
    function progress(status,isPickup){
      const step=['preparing','shipping','completed'].indexOf(status);
      if(step<0||step===2)return '';
      const labels=isPickup?['店家備餐','等待取餐','已取餐']:['店家備餐','外送途中','已送達'];
      return `<div class="fd-progress">${labels.map((text,i)=>`<span class="${i<=step?'on':''}" ${i===step?'aria-current="step"':''}>${text}</span>`).join('')}</div>`;
    }
    function ordersView(){
      const rows=orders().filter(o=>ui.orderTab==='全部'||(ui.orderTab==='進行中'?['preparing','shipping','pending'].includes(o.status):o.status==='completed'));
      return top('我的訂單',cartIcon())+`<div class="fd-subtabs">${['全部','進行中','已完成'].map(k=>btn('orderTab',k,k,ui.orderTab===k?'on':'')).join('')}</div>
        <div class="fd-scroll fd-paper">${rows.map(o=>{
          const st=o.items[0]?.storeName||cfg.label,canNext=['preparing','shipping'].includes(o.status),isPickup=o.fulfillment==='pickup';
          const orderBtn=(name,label,cls='')=>`<button class="${cls}" data-bshop-action="order-${name}" data-order-id="${esc(o.id)}">${label}</button>`;
          const label=isPickup?({shipping:'等待取餐',completed:'已取餐'}[o.status]||api.status(o.status)):api.status(o.status);
          return `<article class="fd-block" data-order-ref="${esc(o.id)}">${pair(esc(st),label,'fd-status')}
            <small>${esc(new Date(o.createdAt).toLocaleString('zh-TW'))} · ${isPickup?'自取':'外送'}</small>
            ${progress(o.status,isPickup)}${cartRows(o.items)}${pair(o.paidBy?esc(o.paidBy)+' 已代付':o.paid?esc(o.method||'LINE 錢包')+' 已支付':o.payment==='cod'?(isPickup?'取餐付款':'貨到付款'):'訂單金額',money(o.total),'fd-total')}
            ${!o.delivery&&o.recipientName?`<p class="fd-note">幫 ${esc(o.recipientName)} 點餐</p>`:''}
            ${o.delivery?'<p class="fd-note">'+esc(o.delivery)+'</p>':''}
            ${o.note?'<p class="fd-note">備註　'+esc(o.note)+'</p>':''}
            <div class="fd-actions">${o.status==='pending'?orderBtn('cancel','取消訂單')+orderBtn('pay','選擇付款 · NT$ '+api.wallet(o.total).amount,'fd-yellow'):''}
            ${canNext&&!o.tracked?orderBtn('next',o.status==='preparing'?(isPickup?'備餐完成':'開始配送'):(isPickup?'確認取餐':'確認送達'),'fd-yellow'):''}
            ${!canNext&&o.status!=='pending'?btn('repeat',o.id,'再來一單','fd-yellow'):''}</div></article>`;
        }).join('')||empty('目前沒有這類訂單')}<p class="fd-fine">遊戲訂單會自動更新備餐與配送進度</p></div>`+nav();
    }
    function profile(){
      return `<div class="fd-scroll fd-paper"><div class="fd-profile">${logo}<h1>${cfg.label}</h1><p>${orders().length} 筆訂單　·　${ui.stars.length} 家收藏</p></div>
        <div class="fd-block fd-account">${[['orders','orders','我的訂單'],['favorites','heart','收藏店家'],['cart','bag','購物車'],['import','link','貼上分享連結']].map(([k,i,t])=>btn(k==='import'?'panel':'go',k,icon(i,20)+t+icon('next',15))).join('')}
        <button data-bshop-action="official">${icon('link',20)}官方網站${icon('next',15)}</button></div>
        <p class="fd-fine">遊戲內模擬帳戶 · 價格以 ${cfg.currency} 計算</p></div>`+nav();
    }
    function panel(){
      const name=ui.panel;
      if(!name)return '';
      const titles={categories:'全部分類',filter:'篩選店家',import:'平台分享連結',switch:'要更換店家嗎？',clear:'清空購物車？',repeat:'要重新點餐嗎？'};
      let body='';
      if(name==='categories') body=`<div class="fd-picks">${cfg.categories.map(c=>btn('category',c,c,c===s.category?'on':'')).join('')}</div>`;
      else if(name==='filter')body=`<div class="fd-picks">${['免配送費','4.8 分以上','30 分鐘內','只看收藏'].map(c=>btn('filter',c,c,ui.filters.includes(c)?'on':'')).join('')}</div>
        <div class="fd-actions">${btn('reset','','重置')}${btn('close','','查看結果','fd-yellow')}</div>`;
      else if(name==='import')body=api.importPanel().replace('<details ','<details open ');
      else body=`<p>${name==='clear'?'這會移除購物車裡的所有餐點':name==='repeat'?'會用這筆訂單取代目前的購物車':'目前的購物車來自「'+esc(s.cart[0]?.storeName)+'」，換店會清空原本的餐點'}</p>
        <div class="fd-actions">${btn('close','','取消')}${btn('confirm','',name==='clear'?'清空':name==='switch'?'換店並加入':'重新點餐','fd-yellow')}</div>`;
      return `<div class="fd-mask" data-f="close"></div><section class="fd-panel" role="dialog" aria-label="${titles[name]}"><header><h2>${titles[name]}</h2>${btn('close','',icon('close',21),'','關閉')}</header>${body}</section>`;
    }
    function content(){
      switch(here){
        case 'category':return top(s.category,cartIcon())+'<div class="fd-scroll">'+shopRows(shopList.filter(st=>s.category==='全部'||st.category===s.category))+'</div>';
        case 'favorites':return top('收藏店家',cartIcon())+'<div class="fd-scroll">'+(ui.stars.length?shopList.filter(x=>ui.stars.includes(x.id)).map(shopCard).join(''):empty('還沒有收藏店家'))+'</div>'+nav();
        case 'search':return search();
        case 'merchant':return merchant();
        case 'detail':return detail();
        case 'cart':return cart();
        case 'checkout':return checkout();
        case 'orders':return ordersView();
        case 'profile':return profile();
        default:return home();
      }
    }

    if(ui.panelFor!==here)ui.panel='';
    const brand=here==='home'||here==='profile'||here==='pickup';
    host.innerHTML=`<div class="app-status-spacer"></div><main class="fd-app fd-${id}${brand?' fd-brand':''}" aria-label="${cfg.label}">${content()}${panel()}</main><div class="app-homebar"></div>`;
    const root=host.querySelector('.fd-app'), $=sel=>root.querySelector(sel), scroller=$('.fd-scroll');
    if(here==='detail'&&ui.friend&&$('#gameShopFriend')&&Array.from($('#gameShopFriend').options).some(x=>x.value===ui.friend))$('#gameShopFriend').value=ui.friend;
    function syncRail(){
      const items=$('.fd-menuitems');
      if(!items)return;
      let index=0;
      for(const sec of items.querySelectorAll('section')){
        if(sec.offsetTop<=items.scrollTop+6)index=Number(sec.dataset.sec);
      }
      if(items.scrollHeight-items.scrollTop-items.clientHeight<2)index=items.children.length-1;
      for(const b of root.querySelectorAll('aside button'))b.classList.toggle('on',+b.dataset.v===index);
    }
    if(scroller){
      scroller.scrollTop=ui.saved[here]||0;
      if(scroller.classList.contains('fd-menuitems')){
        syncRail();
        scroller.addEventListener('scroll',syncRail,{passive:true});
      }
    }
    function redraw(){
      if(!root.isConnected)return;
      if(scroller)ui.saved[here]=scroller.scrollTop;
      if($('.fd-promos'))ui.promo=$('.fd-promos').scrollLeft;
      if($('#gameShopFriend'))ui.friend=$('#gameShopFriend').value;
      api.draw();
    }
    if($('.fd-promos'))$('.fd-promos').scrollLeft=ui.promo||0;
    function navigate(page,back=false){
      ui.panel='';
      if(!back){
        if(page!==here&&here!=='detail')ui.history.push({page:here,store:s.selectedStoreId,tab:s.storeTab});
        if(ui.history.length>14)ui.history.shift();
        ui.saved[page]=0;
      }
      s.page=page;
      redraw();
    }
    function tab(page){
      ui.history=[];
      ui.panel='';
      ui.saved={};
      s.query='';
      s.catalogSeq=(s.catalogSeq||0)+1;
      s.catalogLoading=false;
      if(page==='home'||page==='pickup'){
        s.fulfillment=page==='pickup'?'pickup':'delivery';
        s.category='全部';savePrefs();page='home';
      }
      if(page==='orders')ui.orderTab='全部';
      s.page=page;
      api.draw();
    }
    function goBack(){
      if(ui.panel){ui.panel='';return redraw()}
      if(here==='orders'||here==='profile')return tab(pickup?'pickup':'home');
      const prev=ui.history.pop();
      if(!prev)return tab(pickup?'pickup':'home');
      s.selectedStoreId=prev.store;
      s.storeTab=prev.tab;
      navigate(prev.page,true);
    }
    function showPanel(n){ui.panel=n;ui.panelFor=here;redraw()}
    function replaceCart(rows){
      const old=s.cart;
      s.cart=rows;
      if(api.save())return true;
      s.cart=old;return false;
    }
    function add(p,variant,qty,target,force=false){
      if(!p||!api.allowed(p))return api.toast('餐點價格或幣別有誤');
      if(!force&&s.cart.some(x=>x.storeId!==p.storeId)){
        ui.pending={p,variant,qty,target};
        return showPanel('switch');
      }
      const rows=force?[]:s.cart.map(x=>({...x}));
      const old=rows.find(x=>x.id===p.id&&x.variant===variant);
      if(old&&old.quantity+qty>99)return api.toast('同一份餐點最多可選 99 份');
      if(old)old.quantity+=qty;
      else rows.push({...p,variant,quantity:qty,cartId:'meal-'+crypto.randomUUID()});
      if(!replaceCart(rows))return;
      ui.panel='';ui.pending=null;
      if(here==='detail'&&target==='cart'&&ui.history.at(-1)?.page==='merchant')return goBack();
      if(target==='stay')return redraw();
      if(target==='checkout'&&here==='detail')ui.history.push({page:'cart',store:p.storeId,tab:'menu'});
      navigate(target);
    }
    function repeat(rows){
      if(!rows.every(p=>api.allowed(p)&&p.quantity>0&&p.quantity<=99&&p.storeId===rows[0].storeId))return api.toast('部分餐點無法重新加入');
      if(replaceCart(rows.map(p=>({...p,cartId:'meal-'+crypto.randomUUID()})))) navigate('cart');
    }
    function query(text){
      const q=text.trim().slice(0,80);
      s.query=q;
      ui.hits=[];s.catalogItems=[];s.catalogError='';s.catalogLoading=false;
      s.catalogSeq=(s.catalogSeq||0)+1;
      ui.saved.search=0;
      if(here!=='search')ui.history.push({page:here,store:s.selectedStoreId,tab:s.storeTab});
      s.page='search';
      if(scroller&&here!=='search')ui.saved[here]=scroller.scrollTop;
      if(q){
        ui.recent=[q,...ui.recent.filter(t=>t!==q)].slice(0,8);
        savePrefs();
        const words=fold(q);
        ui.hits=api.products().filter(p=>fold([p.name,p.storeName,p.category,p.section,p.desc].join(' ')).includes(words));
        ui.hits.sort((a,b)=>Number(fold(b.name).includes(words))-Number(fold(a.name).includes(words)));
        if(!ui.hits.length)return api.query(q);
      }
      api.draw();
      if(!q)host.querySelector('#fd-query input')?.focus({preventScroll:true});
    }
    root.addEventListener('submit',e=>{
      if(e.target.id==='fd-query'){e.preventDefault();e.stopPropagation();query(e.target.querySelector('input').value)}
    });
    root.addEventListener('change',e=>{
      if(e.target.name==='gift'){
        const selected=e.target.value;
        for(const b of root.querySelectorAll('.fd-person')){
          const active=b.dataset.v===selected;
          b.setAttribute('aria-pressed',String(active));
          if(active)b.scrollIntoView({inline:'nearest',block:'nearest'});
        }
        const note=$('.fd-to-person'), name=e.target.selectedOptions[0].text;
        $('.fd-to-self').hidden=!!selected;
        note.hidden=!selected;
        note.textContent=selected?(pickup?'由 '+name+' 到店取餐':'直接外送給 '+name)+'，'+(pickup?'取餐':'送達')+'後留意 LINE。':'';
      }
      if(e.target.name==='payment')$('.fd-wallet').hidden=e.target.value!=='wallet';
      if(e.target.id==='gameShopFriend')ui.friend=e.target.value;
    });
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.isComposing){e.stopPropagation();e.preventDefault();goBack()}
    });
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-f]');
      if(!b||!root.contains(b)||b.disabled)return;
      e.preventDefault();e.stopPropagation();
      const v=b.dataset.v,a=b.dataset.f;
      switch(a){
        case 'recipient':{
          const gift=$('select[name=gift]');
          gift.value=v;
          gift.dispatchEvent(new Event('change',{bubbles:true}));
          return;
        }
        case 'back':return goBack();
        case 'tab':return tab(v);
        case 'go':return navigate(v);
        case 'close':return showPanel('');
        case 'panel':return showPanel(v);
        case 'mode':s.fulfillment=v;savePrefs();return redraw();
        case 'term':return query(v);
        case 'forget':ui.recent=[];savePrefs();return redraw();
        case 'category':s.category=v;return navigate('category');
        case 'sort':ui.sort=v;return redraw();
        case 'reset':ui.filters=[];ui.sort='推薦';return showPanel('');
        case 'filter':ui.filters=ui.filters.includes(v)?ui.filters.filter(t=>t!==v):[...ui.filters,v];return redraw();
        case 'heart':ui.stars=ui.stars.includes(v)?ui.stars.filter(k=>k!==v):[...ui.stars,v];savePrefs();return redraw();
        case 'store':s.selectedStoreId=v;s.storeTab='menu';return navigate('merchant');
        case 'subtab':s.storeTab=v;ui.saved.merchant=0;return api.draw();
        case 'jump':{
          const target=root.querySelector('[data-sec="'+v+'"]');
          if(target)scroller.scrollTop=target.offsetTop;
          syncRail();return;
        }
        case 'item':{
          const p=find(v,b.dataset.shop);
          if(!p)return api.toast('餐點暫時無法顯示');
          s.selectedStoreId=b.dataset.shop;s.selectedId=v;s.quantity=1;
          s.selectedVariant=options(p).map(g=>g[1]).join('／');
          return navigate('detail');
        }
        case 'quick':return add(find(v,b.dataset.shop),'',1,'stay');
        case 'option':{
          const parts=s.selectedVariant.split('／');
          parts[Number(b.dataset.group)]=v;s.selectedVariant=parts.join('／');
          b.parentElement.querySelectorAll('button').forEach(n=>n.classList.toggle('on',n===b));return;
        }
        case 'more':case 'less':s.quantity=Math.max(1,Math.min(99,s.quantity+(a==='more'?1:-1)));return redraw();
        case 'put':return add(current,s.selectedVariant,s.quantity,v);
        case 'increment':case 'decrement':{
          const rows=s.cart.map(p=>p.cartId===v?{...p,quantity:Math.min(99,p.quantity+(a==='increment'?1:-1))}:p).filter(p=>p.quantity>0);
          if(replaceCart(rows))redraw();
          return;
        }
        case 'orderTab':ui.orderTab=v;ui.saved.orders=0;return api.draw();
        case 'repeat':{
          const order=orders().find(x=>x.id===v);
          if(!order?.items?.length)return;
          ui.repeat=order.items;return nb?showPanel('repeat'):repeat(ui.repeat);
        }
        case 'confirm':{
          if(ui.panel==='clear'){if(replaceCart([]))showPanel('');return}
          if(ui.panel==='repeat')return repeat(ui.repeat);
          const x=ui.pending;
          if(ui.panel==='switch'&&x)return add(x.p,x.variant,x.qty,x.target,true);
        }
      }
    });
  }
  window.GameDelivery={render};
})();
