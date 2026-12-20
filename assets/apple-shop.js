(() => {
  "use strict";
  const paths={
    home:"M3 10l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
    catalog:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    saved:"M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z",
    search:"M21 21l-5-5M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0Z",
    bag:"M5 7h14q1 0 1 1v12q0 1-1 1H5q-1 0-1-1V8q0-1 1-1ZM8 7V6a4 4 0 0 1 8 0v1",
    orders:"M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5",
    back:"M15.5 4L7.5 12l8 8",next:"M9 5l7 7-7 7",plus:"M5 12h14M12 5v14",minus:"M5 12h14",
    check:"M4 13l5 5L20 6",refresh:"M20 8a9 9 0 1 0 .6 7M20 3v6h-6",
    gift:"M4 11h16v10H4zM2 7h20v4H2zM12 7V21M12 7C3 7 5-2 10 3L12 7C21 7 20-2 14 3Z"
  };
  const icon = (name, size = 22, fill = false) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const esc = text => String(text ?? "").replace(/[<>&"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const button = (action, content, value = "", cls = "", label = "", extra = "") =>
    `<button type="button" data-ash="${action}" value="${esc(value)}" class="${cls}"${label ? ' aria-label="'+esc(label)+'"' : ""} ${extra}>${content}</button>`;
  const money = n => "NT$ " + n.toLocaleString("en-US");
  const count = rows => rows.reduce((sum, line) => sum + line.qty, 0);
  const total = rows => rows.reduce((sum, line) => sum + line.qty * line.price, 0);
  const isAmount = n => Number.isSafeInteger(n) && n > 0;
  const date = at => new Date(at).toLocaleString("zh-TW", {
    year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hour12:false
  });
  const code = id => String(id).replace(/-/g,"").slice(-10).toUpperCase();
  const newId = () => crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,"0")).join("");

  const list = value => Array.isArray(value) ? value : [];
  const tabs = {home:"為你推薦",catalog:"產品",saved:"收藏",search:"搜尋",bag:"購物袋"};
  const labels = {Watch:"Apple Watch",Vision:"Apple Vision Pro",家庭:"居家",配件:"配件"};
  const aliases = {iPhone:"手機 手机",iPad:"平板",Mac:"電腦 电脑 筆電 笔记本",Watch:"手錶 手表 腕表",AirPods:"耳機 耳机",Vision:"空間 空间 頭戴 头显",家庭:"家庭 居家 家居 音箱",配件:"保護殼 保护壳 配件"};
  const fold = value => value.normalize("NFKC").toLowerCase().replace(/[\s\-·]/g,"");
  const paint = c => /^#[\da-f]{3,8}$/i.test(c) ? c : "#ddd";
  const minPrice = p => Math.min(...p.options.map(o=>o.price));
  const from = p => money(minPrice(p))+(p.options.some(o=>o.price!==minPrice(p))?" 起":"");
  const valid = p => p && typeof p.id==="string" && p.name && p.family &&
    list(p.colors).length && p.colors.every(c=>c?.label && c.image) &&
    list(p.options).length && p.options.every(o=>o?.label && isAmount(o.price));
  function open(host,env) {
    const products = list(window.AppleProducts).filter(valid);
    const catalog = new Map(products.map(p=>[p.id,p]));
    const families = [...new Set(products.map(p=>p.family))];
    const familyName = name => labels[name] || name;
    const familyProducts = family => products.filter(p=>p.family===family);
    const heroProducts = ["iPhone","Mac","iPad","Watch","AirPods","Vision","家庭","配件"]
      .map(k=>familyProducts(k)[0]).filter(Boolean);
    const selected = (p,row) => p?.colors.find(c=>c.label===row?.color) || p?.colors[0];
    const option = (p,row) => p?.options.find(o=>o.label===row?.size);
    const keywords = new Map(products.map(p=>[p.id,fold(["Apple","蘋果","苹果",p.family,familyName(p.family),aliases[p.family],
      p.name,p.tagline,...p.colors.map(c=>c.label),...p.options.map(o=>o.label)].join(" "))]));
    const recipients = () => list(env.recipients?.()).filter(r=>r?.id&&r.name);
    const recipient = () => recipients().find(r=>r.id===state.recipientId);
    const saved = env.load() || {};
    const bag = list(saved.bag).filter(row=>{
      const p = catalog.get(row?.id);
      return p && selected(p,row).label===row.color && option(p,row) && isAmount(row.qty);
    }).map(({id,size,color,qty})=>({id,size,color,qty}));
    const orders = list(saved.orders).filter(o=>o && typeof o.id==="string" && Number.isFinite(o.at) &&
      isAmount(o.total) && list(o.items).length && o.items.every(r=>r && isAmount(r.qty) && isAmount(r.price) && r.name));
    let state = {
      recipientId:typeof saved.recipientId==="string"?saved.recipientId:"",
      favorites:[...new Set(list(saved.favorites).filter(id=>catalog.has(id)))],
      bag,orders,pending:typeof saved.pending==="string" && /^[a-f\d-]{32,36}$/i.test(saved.pending) &&
        bag.length && bag.length===saved.bag?.length && !orders.some(o=>o.id===saved.pending) ? saved.pending:""
    };
    const lines = () => state.bag.map(row=>{
      const p=catalog.get(row.id);
      return {...row,name:p.name,brand:"Apple",category:p.family,price:option(p,row).price};
    });
    let page = {name:"home"}, busy = false, refreshTimer;
    const stack = [];
    host.innerHTML='<div class="app-status-spacer"></div><section class="apple-shop" aria-label="Apple Store" lang="zh-Hant"></section><div class="app-homebar"></div>';
    const root=host.querySelector(".apple-shop");
    const find=s=>root.querySelector(s);
    const active=()=>root.isConnected && env.active();
    function save(changes,message="無法儲存，請檢查手機的可用空間。") {
      const next={...state,...changes};
      try { if (env.save(next)) { state=next; return true; } } catch {}
      env.toast(message);
      return false;
    }
    const validImage=src=>/^(?:https:\/\/|assets\/|\.\/assets\/|data:image\/(?:webp|png|jpeg);base64,)/i.test(src);
    function picture(p,row,large=false) {
      const color=selected(p,row);
      if(!color) return "";
      const src=String(color.image);
      const allowed=validImage(src);
      const label=esc(p.name+" · "+color.label);
      return `<span class="ash-art">${allowed?`<img ${large?'fetchpriority="high"':'loading="lazy"'} src="${esc(src)}" alt="${label}" referrerpolicy="no-referrer" decoding="async" data-product="${esc(p.id)}" data-tone="${esc(color.label)}">`:`<span>${label}</span>`}</span>`;
    }
    root.addEventListener("error",e=>{
      const img=e.target;
      if(img.tagName!=="IMG" || !img.isConnected)return;
      const c=selected(catalog.get(img.dataset.product),{color:img.dataset.tone});
      const alternatives=list(c?.alternates).filter(x=>typeof x==="string" && validImage(x));
      const index=Number(img.dataset.try||0);
      if(index<alternatives.length){img.dataset.try=String(index+1);img.src=alternatives[index];return}
      const holder=img.parentElement;
      holder.classList.add("ash-failed");
      img.hidden=true;
      const message=document.createElement("span");
      message.textContent="圖片暫時無法載入";
      holder.append(message);
    },true);
    const pressed = on => `aria-pressed="${on}"`;
    function bookmark(p) {
      const on = state.favorites.includes(p.id);
      return button("favorite",icon("saved",21,on),p.id,"ash-mark",(on?"取消收藏 ":"收藏 ")+p.name,pressed(on));
    }
    function top(){
      const title=({family:familyName(page.family),orders:"訂單",checkout:"確認訂單",receipt:"訂單詳細資訊",item:catalog.get(page.id)?.name})[page.name];
      const nested=!!stack.length;
      const ordersButton=button("orders",icon("orders",23),"","ash-icon","查看訂單");
      if(!nested && page.name==='orders')return `<div class="ash-title"><h1>訂單</h1></div>`;
      if(!nested)return `<div class="ash-title"><h1>${tabs[page.name]}</h1>${ordersButton}</div>`;
      return `<div class="ash-title ash-compact">${button("back",icon("back",25),"","ash-icon","返回")}<h2>${esc(title||tabs[page.name]||"Apple Store")}</h2>${page.name==="item"?bookmark(catalog.get(page.id)):page.name==="orders"||page.name==="receipt"?"<span></span>":ordersButton}</div>`;
    }
    const badge=()=>state.bag.length?`<sup>${Math.min(99,count(state.bag))}${count(state.bag)>99?"+":""}</sup>`:"";
    function navigation(){
      const selected=stack[0]?.name || page.name;
      return `<nav aria-label="Apple Store">${Object.entries(tabs).map(([name,title])=>button("tab",
        `<span>${icon(name,23)}${name==="bag"?badge():""}</span>${title}`,name,"","",name===selected?'aria-current="page"':"")).join("")}</nav>`;
    }
    function empty(title,detail,action=true) {
      return `<div class="ash-empty"><h2>${title}</h2><p>${detail}</p>${action?button("tab","選購產品","catalog","ash-primary"):""}</div>`;
    }
    function grid(items) {
      return `<div class="ash-grid">${items.map(p=>`<article>${button("item",`${picture(p)}<span class="ash-dots">${p.colors.slice(0,6).map(c=>`<i style="background:${paint(c.hex)}"></i>`).join("")}</span>
        <b>${esc(p.name)}</b><small>${from(p)}</small>`,p.id,"ash-tile")}${bookmark(p)}</article>`).join("")}</div>`;
    }
    function familiesRail(){
      return `<div class="ash-rail">${families.map(f=>button("family",picture(familyProducts(f)[0])+esc(familyName(f)),f)).join("")}</div>`;
    }
    function home(){
      const [lead,...more]=heroProducts;
      if(!lead)return empty("目前沒有產品","請稍後再試。",false);
      const card=(p,idx)=>button("item",`<b>${esc(p.name)}</b><span>${esc(p.tagline||"")}</span><small>${from(p)}</small><em>選購</em>${picture(p,null,idx===0)}`,p.id,"ash-feature");
      return `<div class="ash-stage" aria-label="精選產品">${heroProducts.slice(0,4).map(card).join("")}</div>
        <div class="ash-pages">${heroProducts.slice(0,4).map((p,i)=>button("slide","",i,"",p.name,pressed(i===0))).join("")}</div>
        <h2 class="ash-heading">依類別選購</h2>${familiesRail()}
        <h2 class="ash-heading">精選推薦</h2>${grid(more.concat(familyProducts(lead.family).slice(1,3)))}`;
    }
    function browse(){
      return `<div class="ash-categories">${families.map(f=>button("family",picture(familyProducts(f)[0])+`<b>${esc(familyName(f))}</b>`+icon("next",17),f)).join("")}</div>`;
    }
    function results(){
      const q=fold(page.query || "");
      if(!q)return `<h2 class="ash-heading">快速連結</h2>${browse()}`;
      const matches=products.filter(p=>keywords.get(p.id).includes(q));
      return matches.length?grid(matches):empty("找不到相符的產品","試試產品名稱、顏色或容量。",false);
    }
    function detail(){
      const p=catalog.get(page.id), color=selected(p,page);
      return `<div class="ash-view">${picture(p,page,true)}<h1>${esc(p.name)}</h1><p>${esc(p.tagline||"")}</p>
        <h2>顏色<span> · ${esc(color.label)}</span></h2>
        <div class="ash-swatches">${p.colors.map(c=>button("color",`<i style="background:${paint(c.hex)}"></i>`,c.label,"",c.label,pressed(c===color))).join("")}</div>
        <h2>${esc(p.specLabel||"規格")}</h2><div class="ash-options">${p.options.map(o=>
          button("size",`<b>${esc(o.label)}</b><span>${money(o.price)}</span>`,o.label,"","",pressed(o.label===page.size))).join("")}</div></div>`;
    }
    function row(line, index, editable) {
      const p = catalog.get(line.id);
      const thumb = p ? button("inspect",picture(p,line),index,"ash-thumb",line.name) : "";
      const stepper = `<div class="ash-step">${button("minus",icon("minus",17),index,"","減少數量",line.qty === 1 ? "disabled" : "")}
        <span>${line.qty}</span>${button("plus",icon("plus",17),index,"","增加數量")}</div>`;
      return `<article class="ash-row">${thumb}<div><b class="ash-brand">${esc(line.brand)}</b>
        <div>${esc(line.name)}</div><small>${esc(line.color)}　/　${esc(line.size)}</small>
        ${line.qty > 1 ? `<small>單價 ${money(line.price)}</small>` : ""}
        <div class="ash-sum">${editable ? stepper : "× "+line.qty}<strong>${money(line.price * line.qty)}</strong></div></div>
        ${editable ? button("remove","移除",index,"ash-remove","移除 "+line.name) : ""}</article>`;
    }
    function destination(editable, order) {
      const name = order ? order.recipientName || "自己" : state.recipientId ? recipient()?.name || "請重新選擇" : "自己";
      const label = `<span>${icon("gift",20)}收件人</span>`;
      if (!editable) return `<div class="ash-recipient">${label}<strong>${esc(name)}</strong></div>`;
      const options = [{id:"",name:"自己"},...recipients()];
      const option = r => `<option value="${esc(r.id)}" ${state.recipientId === r.id ? "selected" : ""}>${esc(r.name)}</option>`;
      return `<label class="ash-recipient">${label}<select aria-label="收件人">
        ${state.recipientId && !recipient() ? '<option disabled selected>請重新選擇</option>' : ""}
        ${options.map(option).join("")}</select>${icon("next",16)}</label>`;
    }
    function tracking(order) {
      const info = env.tracking?.(order.id);
      if (!info) return "";
      const next = list(info.steps).find(s => !s.done && s.at > Date.now());
      if (next) refreshTimer = setTimeout(() => {
        if (active() && page.order === order) { remember(); render(); }
      }, Math.min(2147483647,next.at - Date.now() + 50));
      return `<div class="ash-progress"><h3>配送進度 ${button("refresh",icon("refresh",17)+"重新整理")}</h3>
        <ol>${list(info.steps).map(step => `<li class="${step.done ? "ash-done" : ""}">${esc(step.label)}
          <small>${step.at ? (step.done ? "" : "預計 ") + date(step.at) : ""}</small></li>`).join("")}</ol></div>`;
    }
    function purchase() {
      const order = page.order;
      const cart = page.name === "bag";
      const rows = order ? order.items : lines();
      if (!rows.length) return empty("你的購物袋是空的。","選購 Apple 產品和配件。");
      const rowsHtml = rows.map((line,i) => row(line,i,cart)).join("");
      const summary = `<div class="ash-sum ash-total">共 ${count(rows)} 件<strong>${money(order ? order.total : total(rows))}</strong></div>`;
      const payment = `<div class="ash-sum ash-payment">付款方式<span>${esc(order ? order.method : "錢包或 LINE")}</span></div>`;
      const receipt = order ? `<div class="ash-paid">${icon("check",28)}<h2>付款成功</h2><span>Apple Store　#${esc(code(order.id))}</span><small>${date(order.at)}</small></div>` : "";
      return `<div class="ash-inner">${receipt}${destination(cart, order)}${order ? tracking(order) : ""}${rowsHtml}${cart ? "" : summary + payment}
        <p class="ash-note">可在「訂單」查看配送進度。</p></div>`;
    }
    function history() {
      if (!state.orders.length) return empty("尚無訂單","完成付款後，可以在這裡查看明細。");
      return '<div class="ash-inner">'+state.orders.map((o,i) => {
        const first = o.items[0], p = catalog.get(first.id);
        return button("receipt",`<small>${date(o.at)}<span>${esc(env.tracking?.(o.id)?.label || "已付款")}</span></small>
          <span>${p ? picture(p,first) : ""}<span>${esc(first.name)}<small>${o.recipientId ? "送給 "+esc(o.recipientName || "收件人")+"　·　" : ""}共 ${count(o.items)} 件　·　${money(o.total)}</small></span>${icon("next",17)}</span>`,i,"ash-record");
      }).join("")+'</div>';
    }

    function body(){
      switch(page.name){
        case "home":return home();
        case "catalog":return browse();
        case "family":return grid(familyProducts(page.family));
        case "saved":return state.favorites.length ? grid(state.favorites.map(id=>catalog.get(id))) :
          empty("尚未收藏產品","點一下書籤圖示，就能在這裡找到喜歡的產品。");
        case "search":return `<div class="ash-input">${icon("search",18)}<input type="search" value="${esc(page.query||"")}" placeholder="搜尋產品與配件" aria-label="搜尋產品與配件" enterkeyhint="search"></div><div class="ash-results">${results()}</div>`;
        case "item":return detail();
        case "orders":return history();
        default:return purchase();
      }
    }
    function bottom(){
      const primary=(action,label)=>button(action,label,"","ash-primary");
      const charge=(title,n)=>`<span><small>${title}</small><strong>${money(n)}</strong></span>`;
      let main="";
      if(page.name==="item")main=charge("總計",option(catalog.get(page.id),page).price)+primary("add","加入購物袋");
      if(page.name==="bag"&&state.bag.length)main=charge("合計 "+count(state.bag)+" 件",total(lines()))+primary("checkout","結帳");
      if(page.name==="checkout")main=primary("pay","選擇付款方式");
      if(page.name==="receipt")main=primary("browse","繼續選購");
      return (main?`<footer>${main}</footer>`:"") + (["checkout","receipt","item"].includes(page.name)?"":navigation());
    }
    function remember(){
      page.scroll=find(".ash-scroll")?.scrollTop || 0;
      page.rail=find(".ash-rail")?.scrollLeft || 0;
    }
    function render(){
      clearTimeout(refreshTimer);
      root.innerHTML=top()+'<div class="ash-scroll">'+body()+'</div>'+bottom();
      const stage=find(".ash-stage");
      if(stage){
        const current=page, dots=root.querySelectorAll(".ash-pages button");
        const update=()=>{
          if(!stage.isConnected)return;
          current.slide=Math.round(stage.scrollLeft/(stage.clientWidth+12));
          dots.forEach((dot,i)=>dot.setAttribute("aria-pressed",String(i===current.slide)));
        };
        stage.scrollLeft=(current.slide||0)*(stage.clientWidth+12);
        stage.onscroll=update;
        update();
        find(".ash-rail").scrollLeft=page.rail||0;
      }
      find(".ash-scroll").scrollTop=page.scroll||0;
    }
    function go(next){remember();stack.push(page);page=next;render()}
    function back(){
      if(busy)return;
      if(!stack.length){env.home();return}
      page=stack.pop();render();
    }
    function switchTab(name){
      stack.length=0;
      page={name};render();
      if(name==="search")find("input")?.focus();
    }
    function inspect(id,row){
      const p=catalog.get(id);
      if(!p)return;
      const o=option(p,row)||p.options[0];
      go({name:"item",id:p.id,color:selected(p,row).label,size:o.label});
    }
    function changeBag(next) {
      if (!save({bag:next,pending:"",recipientId:next.length ? state.recipientId : ""})) return false;
      remember(); render(); return true;
    }
    function completeOrder(receipt, items) {
      const order = {
        id:state.pending, recipientId:state.recipientId,
        recipientName:receipt.recipientName || recipient()?.name || "自己",
        total:total(items), items, at:receipt.at || Date.now(), method:receipt.method || "錢包"
      };
      if (!save({orders:[order,...state.orders],recipientId:"",pending:"",bag:[]},
          "已付款，訂單未能儲存。請清出空間並重新開啟 Apple Store。")) return;
      stack.length = 0;
      stack.push({name:"orders"});
      page = {name:"receipt",order};
    }
    async function pay() {
      if (busy || !state.bag.length || page.name !== "checkout") return;
      const recipientId = state.recipientId, chosen = recipient();
      if (recipientId && !chosen) { env.toast("請回購物袋重新選擇收件人。"); return; }
      const items = lines(), amount = total(items);
      if (!isAmount(amount)) { env.toast("請確認商品數量。"); return; }
      // Persist before opening the payment sheet. Retries use the same order key,
      // even if the app closed after the wallet posted the transaction.
      if (!state.pending && !save({pending:newId()})) return;
      const id = state.pending;
      busy = true;
      const payButton = find('[data-ash="pay"]');
      payButton.disabled = true;
      payButton.textContent = "等待付款…";
      try {
        const receipt = await env.pay({id,recipientId,merchant:'Apple Store',total:amount,items:items.map(({id,...fields}) => fields)});
        if (!active() || !receipt) return;
        completeOrder(receipt,items);
        if (page.name === "receipt") render();
      } catch {
        if (active()) env.toast("未能確認付款，請稍後再試。");
      } finally {
        busy = false;
        payButton.disabled = false;
        payButton.textContent = "選擇付款方式";
      }
    }
    root.addEventListener("change", e => {
      if (page.name !== "bag" || e.target.tagName !== "SELECT") return;
      const recipientId = e.target.value;
      if (recipientId !== state.recipientId && !save({recipientId,pending:""})) e.target.value = state.recipientId;
    });

    root.addEventListener("input",e=>{
      if(page.name!=="search"||e.target.type!=="search")return;
      page.query=e.target.value;
      find(".ash-results").innerHTML=results();
      find(".ash-scroll").scrollTop=0;
    });
    root.addEventListener("keydown",e=>{
      if(e.isComposing)return;
      if(e.key==="Enter" && e.target.type==="search")e.target.blur();
      if(e.key==="Escape")back();
    });
    let edge=null, swiped=false;
    root.addEventListener("pointerdown",e=>{
      swiped=false;
      edge=stack.length && e.isPrimary && e.clientX-root.getBoundingClientRect().left<26 &&
        !e.target.closest("select,input,.ash-rail,.ash-stage") ? e : null;
    });
    root.addEventListener("pointercancel",()=>{edge=null});
    root.addEventListener("pointerup",e=>{
      if(!edge||e.pointerId!==edge.pointerId)return;
      const dx=e.clientX-edge.clientX,dy=e.clientY-edge.clientY;
      edge=null;
      if(dx>62 && dx>Math.abs(dy)*2){swiped=true;back()}
    });
    root.addEventListener("click",e=>{
      if(swiped && e.detail){swiped=false;e.preventDefault();return}
      const el=e.target.closest("button[data-ash]");
      if(!el||busy||!active())return;
      const action=el.dataset.ash,v=el.value;
      switch(action){
        case "tab":switchTab(v);break;
        case "back":back();break;
        case "orders":go({name:"orders"});break;
        case "family":go({name:"family",family:v});break;
        case "item":inspect(v);break;
        case "inspect":{
          const row=(page.order?.items||state.bag)[v];
          if(row)inspect(row.id,row);
          break;
        }
        case "favorite":{
          const ids=state.favorites;
          if(save({favorites:ids.includes(v)?ids.filter(i=>i!==v):[v,...ids]})){remember();render()}
          break;
        }
        case "color":case "size":remember();page[action]=v;render();break;
        case "slide":{
          const stage=find(".ash-stage");
          stage.scrollTo({left:(stage.clientWidth+12)*Number(v),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
          break;
        }
        case "browse":switchTab("home");break;
        case "checkout":
          if (state.recipientId && !recipient()) env.toast("請重新選擇收件人。");
          else go({name:action});
          break;
        case "refresh": remember(); render(); break;
        case "add": {
          const {id,color,size} = page;
          const match = state.bag.find(r => r.id === id && r.color === color && r.size === size);
          const next = match ? state.bag.map(r => r === match ? {...r,qty:r.qty + 1} : r) : [...state.bag,{id,color,size,qty:1}];
          if (changeBag(next)) switchTab("bag");
          break;
        }
        case "plus": case "minus": case "remove": {
          const next = [...state.bag];
          if (action === "remove") next.splice(Number(v),1);
          else next[v] = {...next[v], qty:Math.max(1,next[v].qty+(action === "plus" ? 1 : -1))};
          changeBag(next); break;
        }
        case "pay": pay(); break;
        case "receipt": go({name:"receipt",order:state.orders[v]}); break;
      }
    });
    // The wallet can finish before the sheet closes. Reconcile a committed
    // order interrupted during that interval without starting another payment.
    if (state.pending && active()) {
      const paid = list(env.ledger?.()).find(r => r.id === state.pending && r.merchant === "Apple Store" &&
        r.amount === total(lines()) && r.recipientId === state.recipientId &&
        (!env.matches || env.matches(r,{amount:r.amount,merchant:"Apple Store",recipientId:state.recipientId,items:lines()})));
      if (paid) completeOrder(paid,lines());
    }
    render();
  }
  window.AppleShop = {open};
})();
