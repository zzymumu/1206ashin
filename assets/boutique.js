(() => {
  "use strict";
  const paths = {
    gift: "M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7C3 7 6 -3 12 7C18 -3 21 7 12 7Z",
    refresh: "M20 10a8.2 8.2 0 1 0-1 7M20 4v6h-6",
    back: "M15.5 4 7.5 12l8 8",
    next: "m9 5 7 7-7 7",
    arrow: "M2 12h20m-6-6 6 6-6 6",
    search: "M17.3 10.1a7.2 7.2 0 1 1-14.4 0 7.2 7.2 0 1 1 14.4 0ZM15.4 15.4 21 21",
    bag: "M4.5 7.5h15l1.4 13.3H3.1zM8.2 9V6a3.8 3.8 0 0 1 7.6 0v3",
    edit: "M2 9l5-6h10l5 6-10 12ZM2 9h20M12 21 8 9l4-6 4 6-4 12",
    brands: "M2.8 11V7a4 4 0 0 1 8 0v4zM13.2 11V7a4 4 0 0 1 8 0v4zM2.8 21v-4a4 4 0 0 1 8 0v4zM13.2 21v-4a4 4 0 0 1 8 0v4z",
    heart: "M12 20.6 4.4 13C-1.6 6.4 6.8-.5 12 6.5 17.2-.5 25.6 6.4 19.6 13Z",
    orders: "M3 7.4 12 2.5l9 4.9v10L12 22l-9-4.6zM3 7.4l9 4.9 9-4.9m-9 5V22M7.5 5l9 4.9v4",
    filter: "M2 7h5m4 0h11M2 17h11m4 0h5M7 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm6 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
    minus: "M5 12h14", plus: "M5 12h14M12 5v14", close: "M5 5l14 14M5 19 19 5",
    check: "M4 12l5 5L20 6", card: "M2 5h20v14H2zM2 9h20M6 15h4",
    trash: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"
  };
  const icon = (name, size = 22, fill = false) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const esc = text => String(text ?? "").replace(/[<>&"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const button = (action, content, value = "", cls = "", label = "", extra = "") =>
    `<button type="button" data-bq="${action}" value="${esc(value)}" class="${cls}"${label ? ' aria-label="'+esc(label)+'"' : ""} ${extra}>${content}</button>`;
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
  const scriptMap = Object.fromEntries("妆妝 项項 链鏈 镯鐲 环環 饰飾 钻鑽 气氣 饼餅 颊頰 腮腮 膏膏 笔筆 兰蘭 玛瑪 镜鏡 纹紋 苏蘇 浅淺 宝寶 爱愛 马馬 儿兒 园園 经經 罗羅 维維 萝蘿 尔爾 绸綢 凯凱 铂鉑 仑侖 结結 围圍 装裝 编編 绒絨 绣繡 乐樂 团團 设設 备備 电電 贝貝 钢鋼 风風 夹夾 钱錢 领領 链鏈 表錶 运運 动動 项項 环環 饰飾 丝絲 钻鑽 黄黃 红紅 绿綠 蓝藍 号號 单單 带帶 衬襯 裤褲 连連 长長 织織 针針 麦麥 键鍵 盘盤 机機 调調 铜銅 钹鈸".split(" ").map(pair => [...pair]));
  const normalize = value => value.normalize("NFKD").toLowerCase().replace(/[\s.'’&·-]|[\u0300-\u036f]/g, "").replace(/[\u3400-\u9fff]/g,c => scriptMap[c] || c);
  const aliases = {
    acnestudios:"Acne 艾克妮 艾克尼 瑞典笑臉 瑞典笑脸", nars:"娜斯", "植村秀":"Shu Uemura shuuemura", jimmychoo:"周仰傑 周仰杰 吉米周 JimmyCho", yvessaintlaurent:"YSL 聖羅蘭 圣罗兰", giorgioarmani:"Armani 阿瑪尼 阿玛尼", tomford:"TF 湯姆福特 汤姆福特", charlottetilbury:"CT", cledepeaubeaute:"肌膚之鑰 肌肤之钥 CPB", givenchy:"紀梵希 纪梵希",
    hermes:"愛馬仕 爱马仕", chanel:"香奈兒 香奈儿", dior:"迪奧 迪奥", louisvuitton:"LV 路易威登 路易斯威登",
    gucci:"古馳 古驰", cartier:"卡地亞 卡地亚", prada:"普拉達 普拉达", rolex:"勞力士 劳力士",
    celine:"思琳 賽琳", saintlaurent:"YSL 聖羅蘭 圣罗兰", loewe:"羅意威 罗意威", bvlgari:"寶格麗 宝格丽 Bulgari", gibson:"吉普森 吉他 Guitar",
    tiffanyco:"蒂芙尼 蒂芬妮", vancleefarpels:"VCA 梵克雅寶 梵克雅宝", bottegaveneta:"BV 葆蝶家", burberry:"博柏利 巴寶莉 巴宝莉"
  };
  const styles = {
    "hermes-kelly-doll":"娃娃包 凱莉娃娃包 凱利娃娃包 Kelly 娃娃包 Quelle Idole 笑臉包 Rose Sakura Orange H Rouge Radieux Bleu Tie",
    "hermes-birkin":"柏金包 鉑金包", "hermes-kelly":"凱莉包", "hermes-garden":"花園包 Garden 花園帆布包", "hermes-garden-leather":"花園包 Garden 全皮 花園全皮包",
    "chanel-classic":"CF 經典口蓋包", "chanel-woc":"鏈條包", "dior-lady":"戴妃包",
    "lv-speedy":"枕頭包", "lv-neverfull":"購物袋 PM 小型 MM 中型 GM 大型", "lv-carryall":"中型 MM 小型 PM", "lv-capucines":"卡普辛 Capucines"
  };
  const sweet = "chanel-pearl-crush hermes-kelly-doll rtw-dressbow shoe-bowflat silk-pinkrose dior-amour rtw-petal chanel-heart shoe-satin rtw-camellia silk-bow miu-beau rtw-rosette chanel-pearl-square rtw-bowcard shoe-petal gucci-heart rtw-rosecard rtw-heart rtw-lace shoe-pearl silk-lily prada-crystal chanel-pearl-vanity lv-loop dior-lady miu-wander".split(" ");
  const collection = "甜美系";
  const family = "童裝";
  const groups = {
    "服裝":["男裝","女裝"], "鞋履":["女鞋","高跟鞋","男鞋"], "男士用品":["男裝","男鞋"],
    "男裝":["男鞋","男士用品"], "女裝":["女鞋","高跟鞋"], "高跟鞋":["女鞋","男鞋","鞋履"],
    "女鞋":["高跟鞋","男鞋","鞋履"], "男鞋":["女鞋","高跟鞋","鞋履"]
  };
  const departments = {
    "珠寶": ["戒指","項鍊","手鐲","手鍊","耳飾"],
    "彩妝": ["唇妝","底妝","眼妝","腮紅","修容打亮","定妝"]
  };
  const parentOf = new Map(Object.entries(departments).flatMap(([parent,names])=>names.map(name=>[name,parent])));
  function termsFor(p) {
    const tags = p.arrival?["新品"]:[];
    if(p.gender && !childStyle(p)){
      if(p.category==="服裝") tags.push(p.gender+"裝");
      if(p.category==="鞋履") tags.push(p.gender+"鞋");
      if(p.gender==="男") tags.push("男士用品");
    }
    if(p.heel) tags.push("高跟鞋");
    if(p.category==="珠寶") {
      tags.push("首飾","飾品");
      if (/戒|\bring\b/i.test(p.name)) tags.push("戒指","戒環");
      if (/項|吊墜|鎖骨|頸鍊|necklace|pendant|choker/i.test(p.name) && !/耳/.test(p.name)) tags.push("項鍊","項鏈");
      if (/鐲|bangle|cuff\b/i.test(p.name) && !/耳/.test(p.name)) tags.push("手鐲","手環");
      if (/手鍊|手鏈|手繩|手串|bracelet/i.test(p.name) && !/手鐲/.test(p.name)) tags.push("手鍊","手鏈");
      if (/耳|earring|hoop/i.test(p.name)) tags.push("耳飾","耳環","耳釘");
    }
    if(p.category==="彩妝") {
      tags.push("美妝","化妝品","化妝");
      if(/唇|口紅/.test(p.name)) tags.push("唇妝");
      if(/底液|底妝|氣墊|遮瑕|妝前|粉餅|粉底|乳霜/.test(p.name) && !/唇|蜜粉/.test(p.name)) tags.push("底妝");
      if(/睫|眼|眉/.test(p.name) && !/遮瑕/.test(p.name)) tags.push("眼妝");
      if(/腮紅|頰/.test(p.name)) tags.push("腮紅","胭脂");
      if(/修容|打亮|光澤棒|亮采|古銅|柔光盤|高光|美肌液/.test(p.name)) tags.push("修容打亮","修容","高光");
      if(/定妝|蜜粉|噴霧/.test(p.name)) tags.push("定妝");
      if(/唇膏|唇萃/.test(p.name)) tags.push("口紅");
      if(/唇蜜|唇萃/.test(p.name)) tags.push("唇釉");
    }
    return tags;
  }
  const classics = "經典包款";
  const heading = group => group==="絲巾"?"圍巾":group;
  // Preset colors and sizes in this edit use the same variant prices as the bag.
  const iconic = new Map([
    ["lv-speedy", "老花棕", "25 cm", "Speedy 25"],
    ["lv-carryall", "老花棕", "MM 39 cm", "CarryAll MM"],
    ["lv-onthego", "老花棕", "BB 18 cm", "OnTheGo BB"],
    ["lv-neverfull", "老花棕", "MM 31 cm", "Neverfull MM"],
    ["hermes-picotin", "大象灰", "18 cm", "Picotin Lock"],
    ["hermes-garden", "象牙白", "30 cm", "Garden Party 帆布款"],
    ["hermes-garden-leather", "黑色", "36 cm", "Garden Party 全皮款"],
    ["hermes-herbag", "象牙白", "31 cm", "Herbag Zip"],
    ["gucci-marmont", "黑色", "小型 26 cm", "GG Marmont"],
    ["gucci-dion", "GG米棕色", "小型 28 cm", "Dionysus 小型"],
    ["gucci-horsebit", "GG米棕色", "25 cm", "Horsebit 1955"],
    ["gucci-jackie", "GG米棕色", "小型 28 cm", "Jackie 1961"],
    ["chanel-classic", "黑色", "中型 25.5 cm", "Classic Flap · CF"],
    ["chanel-19", "黑色", "26 cm", "CHANEL 19"],
    ["chanel-22", "黑色", "小型 35 cm", "CHANEL 22"],
    ["chanel-boy", "黑色", "中型 25 cm", "BOY CHANEL"]
  ].map(([id,color,size,title])=>[id,{color,size,title}]));
  const childStyle = p => /-(?:baby|kids)/.test(p.id) || p.brand === "Baby Dior";
  const accessory = p => p.category === "絲巾" ? "圍巾 方巾" : p.category === "服裝" ? "衣服" :
    p.category === "鞋履" ? "鞋子" : p.category === "包款" ? "包包" : "";
  const tabs = {edit:"精選", brands:"品牌", heart:"收藏", orders:"訂單"};
  const emptyFilter = () => ({brand:"", category:"", sort:""});
  const batch = 16;

  // Each local collection has a content-derived filename. Fetch once on first use,
  // even if multiple tiles and the product view request it at the same time.
  const collections = new Map();
  function loadCollection(key) {
    if (!collections.has(key)) {
      const request = fetch("assets/ecrin/" + key + ".json" + (key.startsWith("looks-") ? "?v=1220c" : ""))
        .then(r => {
          if (!r.ok) throw Error("Photo collection unavailable");
          return r.json();
        }).catch(err => {
          collections.delete(key);
          throw err;
        });
      collections.set(key,request);
    }
    return collections.get(key);
  }

  const inView = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && target.isConnected) {
        inView.unobserve(target);
        target.loadPhoto();
      }
    }
  }, {rootMargin:"340px"});
  if (window.customElements && !customElements.get("ecrin-photo")) {
    customElements.define("ecrin-photo",class extends HTMLElement {
      connectedCallback() {
        if (inView) inView.observe(this);
        else this.loadPhoto();
      }
      disconnectedCallback() {
        inView?.unobserve(this);
        clearTimeout(this.retry);
      }
      async loadPhoto(retries = 2) {
        const {batch,key,label,item,selected} = this.dataset;
        const view = window.LuxuryCatalog.cover(key);
        if (view.local) {
          try {
            const bytes = (await loadCollection(view.local))[key];
            if (!this.isConnected || this.dataset.key !== key) return;
            if (!bytes) throw Error("Missing local photo");
            const img = new Image();
            img.alt=label;
            img.src="data:image/webp;base64,"+bytes;
            await img.decode();
            if (this.isConnected && this.dataset.key===key) this.replaceChildren(img);
            return;
          } catch { /* If local storage or decoding failed, try the product URL. */ }
        }
        if (batch.startsWith("looks-")) {
          const fallback = async () => {
            if (!this.isConnected) return;
            const product = window.LuxuryCatalog.items.find(p=>p.id===item);
            const alternate = product?.colors.map(c=>window.LuxuryCatalog.photo(product,c)).find(v=>v.key!==key && (v.local || !v.batch.startsWith("looks-"))) || window.LuxuryCatalog.cover(item);
            if (product?.category==="彩妝" || this.dataset.replaced || !alternate || alternate.key===key) {
              const retry=document.createElement("span");
              retry.className="bq-retry";
              retry.textContent="重新載入照片";
              retry.addEventListener("click",event=>{
                event.preventDefault(); event.stopPropagation();
                delete this.dataset.replaced;
                this.replaceChildren();
                this.loadPhoto();
              }, {once:true});
              this.replaceChildren(retry);
              return;
            }
            const warning = this.parentElement.querySelector(".bq-sample") || document.createElement("span");
            warning.className="bq-sample";
            warning.dataset.fallback="true";
            warning.textContent="實拍 "+alternate.color;
            this.after(warning);
            const note = this.closest(".bq-detail")?.querySelector(".bq-reference");
            if (note) note.textContent="實拍色為"+alternate.color+"，選購色為"+selected;
            Object.assign(this.dataset,{replaced:"1",key:alternate.key,batch:alternate.batch,label:alternate.color});
            this.loadPhoto();
          };
          try {
            const record=(await loadCollection(batch))[key];
            if (!this.isConnected) return;
            const sources=[record.image,...(record.alternates||[])];
            let timeout;
            const img=new Image();
            img.referrerPolicy="no-referrer";
            img.decoding="async";
            img.alt=label;
            const next=()=>{
              if (!this.isConnected) return;
              if (!sources.length) { clearTimeout(timeout); img.onload=img.onerror=null; fallback(); return; }
              clearTimeout(timeout);
              timeout=setTimeout(next,7500);
              img.src=sources.shift();
            };
            img.onerror=next;
            img.onload=()=>{ clearTimeout(timeout); if(this.isConnected && this.dataset.key===key) this.replaceChildren(img); };
            next();
          } catch { fallback(); }
          return;
        }
        try {
          const bytes = (await loadCollection(batch))[key];
          if (!bytes) throw Error("Missing product photo");
          if (!this.isConnected) return;
          const img = new Image();
          img.alt = label;
          img.decoding = "async";
          img.src = "data:image/webp;base64," + bytes;
          this.replaceChildren(img);
        } catch {
          if (!this.isConnected) return;
          if (retries) {
            this.retry = setTimeout(() => this.loadPhoto(retries - 1),retries === 2 ? 900 : 2400);
          } else this.textContent = "照片暫時無法載入";
        }
      }
    });
  }

  function open(host, env) {
    const {items,photo:picture,swatch,price = p => p.price,range = p => [p.price,p.price]} = window.LuxuryCatalog;
    const unitPrice = row => price(catalog.get(row.id),row.color,row.size);
    const startingAt = p => {
      const [min,max] = range(p);
      return money(min) + (min === max ? "" : " 起");
    };
    const catalog = new Map(items.map(p => [p.id, p]));
    const brands = [...new Set(items.map(p => p.brand))].sort((a,b) => a.localeCompare(b, "en"));
    const tags = new Map(items.map(p=>[p.id,termsFor(p)]));
    const categories = [...new Set([...items.map(p => p.category),...Object.keys(groups)])].sort((a,b) => {
      const rank = x => ({"包款":1, "珠寶":2, "彩妝":3, "鞋履":4, "絲巾":5, "服裝":6, "男士用品":7, "樂團器材":8})[x] || 9;
      return rank(a) - rank(b);
    });
    categories.splice(8,0,classics,collection);
    categories.unshift("新品");
    if(!categories.includes(family))categories.push(family);
    const highlights = [...iconic.keys()].map(id=>catalog.get(id)).filter(Boolean);
    const sweetEdit = sweet.map(id=>catalog.get(id)).filter(Boolean);
    const matchesGroup = (p,name) => !name || (name===classics ? iconic.has(p.id) : name===collection ? sweet.includes(p.id) : name===family ? childStyle(p) : p.category===name || tags.get(p.id).includes(name));
    // Mix collections on the opening screen while retaining catalog order within a category.
    const edit = ["chanel-pearl-crush","hermes-kelly-doll","hermes-garden","gibson-les-paul","dior-lady","lv-speedy","chanel-classic",
      "rtw-dressbow","shoe-bowflat","silk-heritage","rtw-trench","shoe-horsebit","vca-vintage","hermes-birkin",
      "gibson-j45","rtw-tweed","gucci-jackie"]
      .map(id => catalog.get(id)).filter(Boolean);
    const recent = items.filter(p=>p.arrival);
    const byRelease = [...recent,...items.filter(p=>!p.arrival)];
    const selection = [...new Set([...edit.slice(0,2),...recent.slice(0,8),...edit,...byRelease])];
    const seasonal = ["silk-heritage","silk-logomania","silk-pinkrose","silk-bcheck","silk-scarfgg","silk-cocowrap",
      "rtw-trench","rtw-waterloo","rtw-dressbow","rtw-chelsea","rtw-castleford","rtw-camden"];
    const wardrobe = [...new Set([...recent,...seasonal.map(id=>catalog.get(id)).filter(Boolean),...items])];
    const keywords = new Map(items.map(p => [p.id, normalize([
      p.name,p.brand,aliases[normalize(p.brand)],p.category,...p.colors,...p.sizes,p.description,
      ...tags.get(p.id),p.gender==="男"?"男士 男生 男款":p.gender==="女"?"女士 女生 女款":"",
      styles[p.id],iconic.get(p.id)?.title,iconic.has(p.id)?"經典包款":"",accessory(p),/羊絨|喀什米爾|cashmere/i.test(p.name+p.description)?"羊絨 喀什米爾 Cashmere":"",p.colors.some(c=>c.includes("粉"))?"粉色 粉紅":"",sweet.includes(p.id)?"甜美系 少女心 少女系 女孩":"",
      childStyle(p)?"童裝 兒童 寶寶 女童 嬰兒 小女孩 kids baby":"",
      p.id==="chanel-19"?"19bag":p.id==="chanel-22"?"22bag":"",
      p.id.startsWith("chanel-pearl-")?"小金球 Pearl Crush 金球包":""
    ].join(" "))]));
    const brandKeys = [...new Set(brands.flatMap(brand=>[brand,...(aliases[normalize(brand)]||"").split(" ")]).filter(Boolean).map(normalize))]
      .sort((a,b)=>b.length-a.length);
    function searchTerms(raw) {
      // Accept both spaced and compact queries, including Chinese + Latin brand aliases.
      return raw.trim().split(/\s+/).flatMap(word=>{
        const term=normalize(word.replace(/[#＃]/g,""));
        const prefix=brandKeys.find(k=>k.length>1&&term.startsWith(k)&&term.length>k.length);
        const rest=prefix?term.slice(prefix.length):term;
        const tokens=rest.replace(/^的/,"").replace(/(?:中號|小號|大號)/g,k=>" "+k[0]+"型").replace(/([^0-9])([0-9]+)/g,"$1 $2")
          .replace(/(童裝|兒童|寶寶|小女孩|少女|女童|粉色|粉紅|蝴蝶結|迷你|風衣|羊絨|格紋|針織|圍巾|絲巾|流蘇|男裝|女裝|男鞋|女鞋|高跟鞋|彩妝|口紅|男士|女士|男生|女生|男款|女款)/g," $1 ");
        return [prefix,...tokens.split(/\s+/)].filter(Boolean);
      });
    }
    const features = [catalog.get("hermes-birkin") || items[0],catalog.get("chanel-pearl-crush"),catalog.get("hermes-garden")].filter(Boolean);
    const list = a => Array.isArray(a) ? a : [];
    const saved = env.load() || {};
    const validLine = row => row && isAmount(row.qty) && isAmount(row.price) && typeof row.name === "string";
    const bag = list(saved.bag).filter(row => {
      const p = catalog.get(row?.id);
      return p && p.colors.includes(row.color) && p.sizes.includes(row.size) && isAmount(row.qty);
    });
    const orders = list(saved.orders).filter(o => o && typeof o.id === "string" && Number.isFinite(o.at) &&
      o.items?.length && Array.isArray(o.items) && o.items.every(validLine) && isAmount(o.total));
    const recipients = () => list(env.recipients?.()).filter(r => r?.id && r.name);
    const recipient = () => recipients().find(r => r.id === state.recipientId);
    let state = {
      recipientId:typeof saved.recipientId === "string" ? saved.recipientId : "",
      favorites:[...new Set(list(saved.favorites).filter(id => catalog.has(id)))],
      orders, bag,
      pending:typeof saved.pending === "string" && /^[a-f\d-]{32,36}$/i.test(saved.pending) &&
        bag.length === saved.bag?.length && !orders.some(o => o.id === saved.pending) ? saved.pending : ""
    };
    let busy = false, refreshTimer;
    const home = {name:"edit", ...emptyFilter()};
    const stack = [];
    let page = home;
    host.innerHTML = '<div class="app-status-spacer"></div><section class="boutique" lang="zh-Hant" aria-label="ÉCRIN 精品店"></section><div class="app-homebar"></div>';
    const root = host.querySelector(".boutique");
    const find = s => root.querySelector(s);
    const active = () => root.isConnected && env.active();
    function save(changes, message = "無法儲存，請檢查手機的可用空間。") {
      const next = {...state, ...changes};
      try {
        if (env.save(next)) { state = next; return true; }
      } catch { /* Preserve the last saved state and let the player retry. */ }
      env.toast(message);
      return false;
    }
    const lines = () => state.bag.map(row => {
      const {name,brand,category} = catalog.get(row.id);
      return {...row,name,brand,category,price:unitPrice(row)};
    });
    const badge = n => n ? `<sup>${n > 99 ? "99+" : n}</sup>` : "";
    const photo = (p, color, size) => {
      const view = picture(p,color,size);
      const label = [p.brand,p.name,view.color].join(" ");
      const hint = view.exact ? "" : ' <span class="bq-sample">實拍 '+esc(view.color)+'</span>';
      return `<span class="bq-art"><ecrin-photo data-key="${view.key}" data-item="${p.id}" data-selected="${esc(color||view.color)}" data-batch="${view.batch}" data-label="${esc(label)}"></ecrin-photo>${hint}</span>`;
    };
    const dot = (color,p) => `<i style="background:${esc(p?.swatches?.[color] || swatch(color))}"></i>`;
    function heart(p) {
      const on = state.favorites.includes(p.id);
      return button("heart", icon("heart",21,on), p.id, "bq-heart", (on ? "取消收藏 " : "收藏 ") + p.name, `aria-pressed="${on}"`);
    }
    function top() {
      const name = page.name;
      const titles = {bag:"購物袋",checkout:"確認訂單",receipt:"訂單明細",filter:"篩選與排序",brands:"品牌索引",heart:"我的收藏",orders:"我的訂單"};
      const left = stack.length ? button("back",icon("back"),"","bq-icon","返回") :
        button("search",icon("search"),"","bq-icon","搜尋");
      if (name === "search") return `<header>${left}<input type="search" aria-label="搜尋品牌或商品" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="搜尋品牌或商品" value="${esc(page.query)}"></header>`;
      const title = titles[name] ? `<h2>${titles[name]}</h2>` : '<h2 class="bq-logo" lang="fr">ÉCRIN</h2>';
      const right = name === "filter" ? button("reset","重設","","bq-icon") :
        ["bag","checkout","receipt"].includes(name) ? '<span class="bq-icon"></span>' :
        button("bag", icon("bag",23) + badge(count(state.bag)), "", "bq-icon", "購物袋，共 "+count(state.bag)+" 件");
      return `<header>${left}${title}${right}</header>`;
    }
    function nav() {
      return '<nav aria-label="精品店">' + Object.entries(tabs).map(([id,label]) =>
        button("tab", `<span>${icon(id,22,id === "heart" && page.name === id)}${id === "heart" ? badge(state.favorites.length) : ""}</span>${label}`, id, "", "", page.name === id ? 'aria-current="page"' : "")
      ).join("") + '</nav>';
    }
    function hero() {
      return `<div class="bq-stage"><div class="bq-covers">${features.map((p,i) =>
        button("item", `<span class="bq-cover-copy"><small>THE ICONS　/　0${i+1}</small><strong>${esc(p.brand)}</strong><span>${esc(p.name)}</span><b>探索單品 ${icon("arrow",19)}</b></span>${photo(p)}`, p.id, "bq-cover")
      ).join("")}</div><div class="bq-pages">${features.map((p,i) =>
        button("slide","",i,"",p.brand+' '+p.name,'aria-pressed="'+(i === (page.slide || 0))+'"')
      ).join("")}</div></div>`;
    }
    const choice = (action, value, label, selected, cls = "") =>
      button(action, label, value, cls, "", `aria-pressed="${selected === value}"`);
    function rail() {
      const mark = page.brand || page.sort;
      const parent = parentOf.get(page.category) || page.category;
      const related = departments[parent] || groups[page.category] || [];
      const sub = related.length ? `<div class="bq-related">${related.map(c=>choice("category",c,c,page.category)).join("")}</div>` : "";
      return `<div class="bq-tools"><div class="bq-rail">${["",...categories].map(c =>
        choice("category",c,esc(heading(c) || "全部"),parent)).join("")}</div>
        ${button("filter",icon("filter"),"","bq-icon"+(mark ? " bq-mark" : ""),"篩選與排序")}</div>${sub}`;
    }
    function filtered(view) {
      const terms = searchTerms(view.query || "");
      let source = byRelease;
      if (view.category === classics) source=highlights;
      else if (view.category === collection) source=sweetEdit;
      else if (view.name === "edit" && !view.category && !view.brand) source=selection;
      else if (["服裝","絲巾"].includes(view.category) || terms.some(k=>/風衣|圍巾/.test(k))) source=wardrobe;
      const result = source.filter(p => (!view.brand || view.brand === p.brand) &&
        matchesGroup(p,view.category) && terms.every(term => keywords.get(p.id).includes(term)));
      if (view.sort) result.sort((a,b) => (view.sort === "asc" ? 1 : -1) * (range(a)[0] - range(b)[0]));
      return result;
    }
    function filters() {
      const group = (title, field, pairs) => `<h3>${title}</h3><div class="bq-options">${pairs.map(([v,k]) =>
        choice(field,v,esc(k),page[field])).join("")}</div>`;
      return '<div class="bq-inner bq-filter">'+
        group("排序","sort",[["","推薦"],["asc","價格低到高"],["desc","價格高到低"]])+
        group("類別","category",[["","全部"],...categories.map(c=>[c,heading(c)])])+
        group("品牌","brand",[["","全部"],...brands.map(b=>[b,b])])+'</div>';
    }
    function empty(symbol, label, note, action = "browse", cta = "瀏覽精品") {
      return `<div class="bq-empty">${icon(symbol,40)}<h3>${label}</h3><p>${note}</p>${button(action, cta,"","bq-link")}</div>`;
    }
    function grid(products) {
      const shown = page.shown || batch;
      return `<div class="bq-grid">${products.slice(0,shown).map(p => `<article>${button("item",
        `${photo(p)}<b class="bq-brand">${esc(p.brand)}</b><span>${esc(p.name)}</span><span class="bq-meta">${startingAt(p)}<span>${p.colors.slice(0,3).map(c=>dot(c,p)).join("")}${p.category==="彩妝" && p.colors.length>3 ? "<small>+"+(p.colors.length-3)+"</small>" : ""}</span></span>`,
        p.id, "bq-tile")}${heart(p)}</article>`).join("")}</div>` +
        (products.length > shown ? button("more", `顯示更多商品（${shown} / ${products.length}）`, "", "bq-more") : "");
    }
    function houses() {
      const tile=p=>{
        const pick=iconic.get(p.id);
        const label=esc(pick.title), spec=esc(pick.color+"　"+pick.size);
        const cost=money(price(p,pick.color,pick.size));
        const body=photo(p,pick.color,pick.size)+`<strong>${label}</strong><small>${spec}</small><span>${cost}</span>`;
        return '<article>'+button("classic",body,p.id,"bq-tile")+heart(p)+'</article>';
      };
      return [...new Set(highlights.map(p=>p.brand))].map((brand,index)=>
        `<section class="bq-house"><h3><small>0${index+1}</small>${esc(brand)}</h3>
        <div class="bq-grid">${highlights.filter(p=>p.brand===brand).map(tile).join("")}</div></section>`
      ).join("");
    }
    function results() {
      if(page.category===classics && !page.sort && !page.brand && !page.query)return houses();
      const products = filtered(page);
      const caption = page.name === "search" || page.brand || page.sort || page.category;
      return (caption ? `<div class="bq-caption"><span>${esc(page.brand || heading(page.category) || (page.query ? "搜尋結果" : "全部商品"))} · ${products.length} 件</span>${page.brand || page.sort ? button("reset","清除篩選 "+icon("close",14)) : ""}</div>` : "") +
        (products.length ? grid(products) : empty("search","找不到符合的商品","試試其他品牌、類別或關鍵字。","clear","清除條件"));
    }
    const marks = {"Acne Studios":"0.000000% 0.000000%","Alexander McQueen":"14.285714% 0.000000%","Anastasia Beverly Hills":"28.571429% 0.000000%","Audemars Piguet":"42.857143% 0.000000%","Audio-Technica":"57.142857% 0.000000%","BOSS":"71.428571% 0.000000%","Balenciaga":"85.714286% 0.000000%","Balmain":"100.000000% 0.000000%","Benefit":"0.000000% 11.111111%","Berluti":"14.285714% 11.111111%","Bottega Veneta":"28.571429% 11.111111%","Boucheron":"42.857143% 11.111111%","Burberry":"57.142857% 11.111111%","Bvlgari":"71.428571% 11.111111%","Cartier":"85.714286% 11.111111%","Casadei":"100.000000% 11.111111%","Celine":"0.000000% 22.222222%","Chanel":"14.285714% 22.222222%","Chaumet":"28.571429% 22.222222%","Chloé":"42.857143% 22.222222%","Chopard":"57.142857% 22.222222%","Christian Louboutin":"71.428571% 22.222222%","Church’s":"85.714286% 22.222222%","Clé de Peau Beauté":"100.000000% 22.222222%","Creed":"0.000000% 33.333333%","Dior":"14.285714% 33.333333%","Dolce & Gabbana":"28.571429% 33.333333%","Fender":"42.857143% 33.333333%","Fendi":"57.142857% 33.333333%","Fenty Beauty":"71.428571% 33.333333%","Gibson":"85.714286% 33.333333%","Giorgio Armani":"100.000000% 33.333333%","Givenchy":"0.000000% 44.444444%","Goyard":"14.285714% 44.444444%","Gucci":"28.571429% 44.444444%","Hermès":"42.857143% 44.444444%","IWC":"57.142857% 44.444444%","Jaeger-LeCoultre":"71.428571% 44.444444%","Lancôme":"85.714286% 44.444444%","Longchamp":"100.000000% 44.444444%","Louis Vuitton":"0.000000% 55.555556%","Make Up For Ever":"14.285714% 55.555556%","Marc Jacobs":"28.571429% 55.555556%","Marshall":"42.857143% 55.555556%","Max Mara":"57.142857% 55.555556%","Miu Miu":"71.428571% 55.555556%","Moncler":"85.714286% 55.555556%","NARS":"100.000000% 55.555556%","Omega":"0.000000% 66.666667%","Patek Philippe":"14.285714% 66.666667%","Pearl":"28.571429% 66.666667%","Piaget":"42.857143% 66.666667%","Prada":"57.142857% 66.666667%","RIMOWA":"71.428571% 66.666667%","Rare Beauty":"85.714286% 66.666667%","Ray-Ban":"100.000000% 66.666667%","Rolex":"0.000000% 77.777778%","Sennheiser":"14.285714% 77.777778%","Shure":"28.571429% 77.777778%","TAG Heuer":"42.857143% 77.777778%","TAMA":"57.142857% 77.777778%","Tiffany & Co.":"71.428571% 77.777778%","Tom Ford":"85.714286% 77.777778%","Tudor":"100.000000% 77.777778%","Vacheron Constantin":"0.000000% 88.888889%","Valentino":"14.285714% 88.888889%","Van Cleef & Arpels":"28.571429% 88.888889%","Versace":"42.857143% 88.888889%","Yves Saint Laurent":"57.142857% 88.888889%","Zildjian":"71.428571% 88.888889%","Valentino Garavani":"14.285714% 88.888889%","Saint Laurent":"57.142857% 88.888889%"};
    const lettering = {
      "AMI Paris":["AMI","PARIS"],"Alaïa":["ALAÏA","PARIS"],"BOSS":["BOSS","HUGO BOSS"],"Khaite":["KHAITE"],
      "Chloé":["Chloé"], "Jimmy Choo":["JIMMY CHOO","LONDON"], "Jacquemus":["JACQUEMUS"],
      "Charlotte Tilbury":["Charlotte","Tilbury"],"Tod’s":["TOD’S"],"Gianvito Rossi":["Gianvito Rossi"],
      "Loewe":["LOEWE","MADRID 1846"],"Thom Browne":["THOM BROWNE.","NEW YORK"],"MACH & MACH":["MACH & MACH"],
      "BAO BAO ISSEY MIYAKE":["BAO BAO","ISSEY MIYAKE"],"Le Labo":["LE LABO"],"Saint Laurent":["SAINT LAURENT","PARIS"],
      "Montblanc":["MONT","BLANC"],"Jo Malone London":["JO MALONE","LONDON"],"Brunello Cucinelli":["BRUNELLO","CUCINELLI"],
      "Maison Kitsuné":["Maison Kitsuné","PARIS"],"Tom Ford":["TOM FORD"],"Nord":["nord"],"Martin":["C. F. Martin","& CO."],
      "MAC":["M·A·C"],"Tudor":["TUDOR"],"植村秀":["shu uemura"],"Self-Portrait":["self-portrait"],
      "Rare Beauty":["Rare Beauty"],"Too Faced":["Too Faced"],"Bobbi Brown":["BOBBI BROWN"],
      "Manolo Blahnik":["MANOLO","BLAHNIK"],"Diptyque":["diptyque","PARIS"],"Anita Ko":["ANITA KO"],
      "The Row":["THE ROW"],"Maison Margiela":["Maison Margiela","PARIS"],"Loro Piana":["Loro Piana"],
      "Vacheron Constantin":["VACHERON","CONSTANTIN"],"Ferragamo":["FERRAGAMO"],
      "Polo Ralph Lauren":["POLO","RALPH LAUREN"],"John Lobb":["John Lobb","LONDON"],
      "Van Cleef & Arpels":["Van Cleef","& Arpels"],"Amina Muaddi":["AMINA MUADDI"]
    };
    function brandLogo(name){
      const mark=marks[name];
      if(mark) return `<span class="bq-logo bq-stamp" aria-hidden="true" style="background-position:${mark}"></span>`;
      const serif=/Alaïa|Aquazzura|Brunello|Creed|Cucinelli|Chloé|Charlotte|Gianvito|Ferragamo|Jimmy|Jo Malone|John Lobb|J.M.|Loro|Loewe|Manolo|Mikimoto|Moynat|Polo|Santoni|The Row|Van Cleef|Bucherer|David Yurman|Pomellato|Delvaux|Amina|Thom Browne|Caovilla|Vivier|Edward Green|Maison Kitsuné/.test(name);
      const script=/Too Faced|Martin|Loro Piana|John Lobb|Zimmermann|Oscar de la Renta/.test(name);
      const rows=lettering[name] || (name.length>14 && name.includes(" ") ? [name.split(" ")[0],name.slice(name.indexOf(" ")+1)] : [name.toUpperCase()]);
      const first=rows[0];
      const weight=/Jacquemus|Tom Ford|BOSS|LE LABO|Nord|Roland|MIYAKE|Montblanc|Zegna/.test(name)?800:serif?500:400;
      const style=script?'font-family:Snell Roundhand,Brush Script MT,Georgia,serif;font-style:italic':serif?'font-family:Didot,Bodoni 72,Times New Roman,serif':'font-family:Helvetica Neue,Arial,sans-serif';
      const line=(str,y,size,width)=>`<text x="55" y="${y}" font-size="${size}" font-weight="${weight}" textLength="${width}" lengthAdjust="spacingAndGlyphs" text-anchor="middle" style="${style}">${esc(str)}</text>`;
      const big=Math.min(rows.length>1?22:31,Math.max(12,145/first.length));
      return `<span class="bq-logo" aria-hidden="true"><svg viewBox="0 0 110 56" fill="currentColor">${line(first,(rows[1]?22:28)+big*.34,big,Math.min(102,first.length*19))}${rows[1]?line(rows[1],43,rows[1].length>=9?10:11,Math.min(100,rows[1].length*9)):""}</svg></span>`;
    }
    function brandIndex() {
      return '<div class="bq-inner">'+brands.map(b => {
        const group = items.filter(p => p.brand === b);
        return button("showBrand",`${brandLogo(b)}<strong>${esc(b)}</strong><small>${group.length} 件</small>${icon("next",17)}`,b,"bq-brand-row");
      }).join("")+'</div>';
    }
    function makeupSpec(p, options) {
      const caption = p.id==="cos-chanel-20" ? "配色" : "色號";
      const shade = c => button("color", dot(c,p)+"<span>"+esc(c)+"</span>",c,"bq-shade",caption+" "+c,
        'aria-pressed="'+(c===page.color)+'"');
      const size = p.sizes.length===1 ? '<span>'+esc(page.size)+'</span>' : "";
      const sizes = size ? "" : '<div class="bq-options">'+options+'</div>';
      const shades = p.colors.length===1
        ? '<div class="bq-single-shade">'+dot(page.color,p)+esc(page.color)+'</div>'
        : '<div class="bq-shades" role="group" aria-label="'+caption+'">'+p.colors.map(shade).join("")+'</div>';
      return '<div class="bq-spec"><h3>規格'+size+'</h3>'+sizes+
        (p.colors.length>1?'<div class="bq-shade-title" aria-live="polite">'+caption+' · '+esc(page.color)+'</div>':"")+shades+'</div>';
    }
    function detail() {
      const p = catalog.get(page.id);
      const values = p.sizes.map(s => price(p,page.color,s));
      const bySize = new Set(values).size > 1;
      const sizeLabel = p.category === "珠寶" && tags.get(p.id).includes("戒指") ? "戒圍" : p.category === "彩妝" ? "規格" : p.category === "香氛" ? "容量" : p.category === "樂團器材" ? "規格" : "尺寸";
      const sizeOptions = p.sizes.map((s,i) =>
        choice("size",s,esc(s) + (bySize ? `<small>${money(values[i])}</small>` : ""),page.size)).join("");
      const view = picture(p,page.color,page.size);
      const reference = view.exact ? "" : `<small class="bq-reference">實拍色為${esc(view.color)}，選購色為${esc(page.color)}</small>`;
      return `<article class="bq-detail${p.category==="彩妝"?" bq-makeup":""}">${photo(p,page.color,page.size)}${heart(p)}
        <div class="bq-inner">${reference}${button("showBrand",esc(p.brand)+icon("next",13),p.brand,"bq-brand")}
        <h2>${esc(p.name)}</h2><div class="bq-price" aria-live="polite">${money(unitPrice(page))}</div>
        ${p.category==="彩妝" ? makeupSpec(p,sizeOptions) : `<h3>顏色 <span>${esc(page.color)}</span></h3>
        <div class="bq-colors">${p.colors.map(c => button("color",dot(c,p),c,"",c,'aria-pressed="'+(c === page.color)+'"')).join("")}</div>
        <h3>${sizeLabel}</h3><div class="bq-options${bySize ? " bq-priced" : ""}">${sizeOptions}</div>`}
        <p>${esc(p.description)}</p></div></article>`;
    }
    function row(line, index, editable) {
      const p = catalog.get(line.id);
      const thumb = p ? button("inspect",photo(p,line.color,line.size),index,"bq-thumb",line.name) : "";
      const stepper = `<div class="bq-step">${button("minus",icon("minus",17),index,"","減少數量",line.qty === 1 ? "disabled" : "")}
        <span>${line.qty}</span>${button("plus",icon("plus",17),index,"","增加數量")}</div>`;
      return `<article class="bq-row">${thumb}<div><b class="bq-brand">${esc(line.brand)}</b>
        <div>${esc(line.name)}</div><small>${esc(line.color)}　/　${esc(line.size)}</small>
        ${line.qty > 1 ? `<small>單價 ${money(line.price)}</small>` : ""}
        <div class="bq-sum">${editable ? stepper : "× "+line.qty}<strong>${money(line.price * line.qty)}</strong></div></div>
        ${editable ? button("remove",icon("trash",17),index,"bq-remove","移除 "+line.name) : ""}</article>`;
    }
    function destination(editable, order) {
      const name = order ? order.recipientName || "自己" : state.recipientId ? recipient()?.name || "請重新選擇" : "自己";
      const label = `<span>${icon("gift",20)}收件人</span>`;
      if (!editable) return `<div class="bq-recipient">${label}<strong>${esc(name)}</strong></div>`;
      const options = [{id:"",name:"自己"},...recipients()];
      const option = r => `<option value="${esc(r.id)}" ${state.recipientId === r.id ? "selected" : ""}>${esc(r.name)}</option>`;
      return `<label class="bq-recipient">${label}<select aria-label="收件人">
        ${state.recipientId && !recipient() ? '<option disabled selected>請重新選擇</option>' : ""}
        ${options.map(option).join("")}</select>${icon("next",16)}</label>`;
    }
    function tracking(order) {
      const info = env.tracking?.(order.id);
      if (!info) return "";
      const next = list(info.steps).find(s => !s.done && s.at > Date.now());
      if (next) refreshTimer = setTimeout(() => {
        if (active() && page.order === order) { remember(); render(); }
      }, next.at - Date.now() + 50);
      return `<div class="bq-progress"><h3>配送進度 ${button("refresh",icon("refresh",17)+"重新整理")}</h3>
        <ol>${list(info.steps).map(step => `<li class="${step.done ? "bq-done" : ""}">${esc(step.label)}
          <small>${step.at ? (step.done ? "" : "預計 ") + date(step.at) : ""}</small></li>`).join("")}</ol></div>`;
    }
    function purchase() {
      const order = page.order;
      const cart = page.name === "bag";
      const rows = order ? order.items : lines();
      if (!rows.length) return empty("bag","購物袋是空的","從本季精選挑一件喜歡的單品。");
      const rowsHtml = rows.map((line,i) => row(line,i,cart)).join("");
      const summary = `<div class="bq-sum bq-total">共 ${count(rows)} 件<strong>${money(order ? order.total : total(rows))}</strong></div>`;
      const payment = `<div class="bq-sum bq-payment">${icon("card",19)}付款方式<span>${esc(order ? order.method : "錢包或 LINE")}</span></div>`;
      const receipt = order ? `<div class="bq-paid">${icon("check",28)}<h2>付款成功</h2><span>ÉCRIN　#${esc(code(order.id))}</span><small>${date(order.at)}</small></div>` : "";
      return `<div class="bq-inner">${receipt}${destination(cart, order)}${order ? tracking(order) : ""}${rowsHtml}${cart ? "" : summary + payment}
        <p class="bq-note">可在「我的訂單」查看配送進度。</p></div>`;
    }
    function history() {
      if (!state.orders.length) return empty("orders","尚無訂單","完成付款後，可以在這裡查看明細。");
      return '<div class="bq-inner">'+state.orders.map((o,i) => {
        const first = o.items[0], p = catalog.get(first.id);
        return button("receipt",`<small>${date(o.at)}<span>${esc(env.tracking?.(o.id)?.label || "已付款")}</span></small>
          <span>${p ? photo(p,first.color,first.size) : ""}<span>${esc(first.name)}<small>${o.recipientId ? "送給 "+esc(o.recipientName)+"　·　" : ""}共 ${count(o.items)} 件　·　${money(o.total)}</small></span>${icon("next",17)}</span>`,i,"bq-record");
      }).join("")+'</div>';
    }
    function body() {
      switch (page.name) {
        case "edit": return (page.category || page.brand || page.sort ? "" : hero())+rail()+results();
        case "brands": return brandIndex();
        case "heart": return state.favorites.length ? grid(state.favorites.map(id => catalog.get(id))) : empty("heart","還沒有收藏","輕點商品上的愛心，把喜歡的單品留在這裡。");
        case "orders": return history();
        case "search": return rail()+'<div class="bq-results">'+results()+'</div>';
        case "filter": return filters();
        case "item": return detail();
        default: return purchase();
      }
    }
    function bottom() {
      let content;
      const main = (action,text,disabled=false) => button(action,text,"","bq-main","",disabled ? "disabled" : "");
      switch (page.name) {
        case "item": content = main("add",icon("bag",19)+"加入購物袋 <b>"+money(unitPrice(page))+"</b>"); break;
        case "bag":
          if (!state.bag.length) return "";
          content = `<span>合計（${count(state.bag)} 件）<strong>${money(total(lines()))}</strong></span>`+main("checkout","前往結帳"); break;
        case "checkout": content = main("pay",busy ? "等待付款…" : "選擇付款方式",busy); break;
        case "receipt": content = main("browse","繼續選購"); break;
        case "filter": {
          const n = filtered(page).length;
          content = main("apply",n ? `查看 ${n} 件商品` : "沒有符合條件的商品",!n); break;
        }
        case "search": return "";
        default: return nav();
      }
      return '<footer>'+content+'</footer>';
    }
    function remember() {
      page.scroll = find(".bq-scroll").scrollTop;
      page.offset = find(".bq-rail")?.scrollLeft || 0;
    }
    function render() {
      clearTimeout(refreshTimer);
      root.innerHTML = top()+'<div class="bq-scroll">'+body()+'</div>'+bottom();
      const stage = find(".bq-covers");
      if (stage) {
        stage.scrollLeft = stage.clientWidth * (page.slide || 0);
        stage.onscroll = () => {
          if (!stage.isConnected || !stage.clientWidth) return;
          page.slide = Math.round(stage.scrollLeft / stage.clientWidth);
          root.querySelectorAll(".bq-pages button").forEach((el,i) => el.setAttribute("aria-pressed",String(i === page.slide)));
        };
      }
      const railEl = find(".bq-rail");
      if (railEl) {
        railEl.scrollLeft = page.offset || 0;
        const selected = railEl.querySelector('[aria-pressed="true"]');
        if (selected && (selected.offsetLeft < railEl.scrollLeft || selected.offsetLeft+selected.offsetWidth > railEl.scrollLeft+railEl.clientWidth))
          railEl.scrollLeft = selected.offsetLeft - (railEl.clientWidth - selected.offsetWidth)/2;
      }
      find(".bq-scroll").scrollTop = page.scroll || 0;
    }
    function go(next) { remember(); stack.push(page); page = next; render(); }
    function back() {
      if (busy) return;
      if (!stack.length) { env.home(); return; }
      page = stack.pop(); render();
    }
    function switchTab(name) {
      remember();
      stack.length = 0;
      if (name === "edit" && page === home) Object.assign(home,emptyFilter(),{scroll:0,offset:0,shown:batch});
      page = name === "edit" ? home : {name};
      render();
    }
    function browse() {
      Object.assign(home,emptyFilter(),{scroll:0,offset:0,shown:batch});
      stack.length = 0;
      page = home; render();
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
          "已付款，訂單未能儲存。請清出空間並重新開啟精品店。")) return;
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
      const payButton = find('[data-bq="pay"]');
      payButton.disabled = true;
      payButton.textContent = "等待付款…";
      try {
        const receipt = await env.pay({id,recipientId,total:amount,items:items.map(({id,...fields}) => fields)});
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
    root.addEventListener("input", e => {
      if (page.name !== "search" || e.target.type !== "search") return;
      page.query = e.target.value; page.shown = batch;
      find(".bq-results").innerHTML = results();
      find(".bq-scroll").scrollTop = 0;
    });
    root.addEventListener("keydown", e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" && e.target.type === "search") e.target.blur();
      if (e.key === "Escape") { e.preventDefault(); back(); }
    });
    let edge = null, swiped = false;
    root.addEventListener("pointerdown", e => {
      swiped = false;
      edge = e.isPrimary && e.clientX - root.getBoundingClientRect().left < 30 && stack.length &&
        !e.target.closest(".bq-covers,.bq-rail,input") ? e : null;
    });
    root.addEventListener("pointercancel", () => { edge = null; });
    root.addEventListener("pointerup", e => {
      if (!edge || edge.pointerId !== e.pointerId) return;
      const dx = e.clientX - edge.clientX, dy = e.clientY - edge.clientY;
      edge = null;
      if (dx > 60 && dx > Math.abs(dy)*2) { swiped = true; back(); }
    });
    root.addEventListener("click", e => {
      if (swiped && e.detail) { swiped = false; e.preventDefault(); return; }
      const el = e.target.closest("button[data-bq]");
      if (!el || busy || !active()) return;
      const action = el.dataset.bq, v = el.value;
      switch (action) {
        case "back": back(); break;
        case "tab": switchTab(v); break;
        case "browse": browse(); break;
        case "showBrand": go({name:"edit",...emptyFilter(),brand:v}); break;
        case "slide": {
          const stage = find(".bq-covers");
          stage.scrollTo({left:stage.clientWidth * Number(v),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"});
          break;
        }
        case "search": go({name:"search",query:"",...emptyFilter()}); find("input").focus(); break;
        case "filter": go({...page,name:"filter",scroll:0}); break;
        case "clear": page.query = ""; // Clear the text only when explicitly clearing all conditions.
        case "reset":
          Object.assign(page,emptyFilter(),{scroll:0,offset:0,shown:batch}); render(); break;
        case "apply": {
          const {brand, category, sort} = page;
          page = stack.pop();
          Object.assign(page,{brand,category,sort,scroll:0,offset:0,shown:batch});
          render(); break;
        }
        case "color": {
          const p=catalog.get(page.id);
          if (!p || !p.colors.includes(v) || v===page.color) return;
          remember();
          page.color=v;
          if(p.category!=="彩妝"){render();break}
          // Keep the chosen shade and the photo in view even on a long shade list.
          // Removing the old element also cancels its pending photo update.
          const detail=find(".bq-makeup");
          detail.querySelector(".bq-art").outerHTML=photo(p,v,page.size);
          detail.querySelector(".bq-price").textContent=money(unitPrice(page));
          detail.querySelector(".bq-shade-title").textContent=(p.id==="cos-chanel-20"?"配色":"色號")+" · "+v;
          detail.querySelectorAll(".bq-shade").forEach(btn=>btn.setAttribute("aria-pressed",String(btn===el)));
          find("footer b").textContent=money(unitPrice(page));
          break;
        }
        case "category": case "brand": case "sort": case "size":
          remember(); page[action] = v;
          if (page.name !== "filter" && action === "category") { page.scroll = 0; page.shown = batch; }
          render(); break;
        case "more": remember(); page.shown = (page.shown || batch) + batch; render(); break;
        case "classic": {
          const {color,size}=iconic.get(v);
          go({name:"item",id:v,color,size});
          break;
        }
        case "item": case "inspect": {
          const row = action === "inspect" ? (page.order?.items || state.bag)[v] : null;
          const p = catalog.get(row?.id || v);
          const terms=page.name==="search" && p.category==="彩妝" ? searchTerms(page.query||"").filter(t=>t.length>=2) : [];
          const match=terms.length && p.colors.find(c=>terms.some(t=>normalize(c).startsWith(t)));
          go({name:"item", id:p.id, color:p.colors.includes(row?.color) ? row.color : match || picture(p).color,
            size:p.sizes.includes(row?.size) ? row.size : p.sizes[0]});
          break;
        }
        case "heart": {
          const ids = state.favorites;
          if (save({favorites:ids.includes(v) ? ids.filter(id => id !== v) : [v,...ids]})) {
            remember(); render();
          }
          break;
        }
        case "bag": go({name:action}); break;
        case "checkout":
          if (state.recipientId && !recipient()) env.toast("請重新選擇收件人。");
          else go({name:action});
          break;
        case "refresh": remember(); render(); break;
        case "add": {
          const {id,color,size} = page;
          const match = state.bag.find(r => r.id === id && r.color === color && r.size === size);
          const next = match ? state.bag.map(r => r === match ? {...r,qty:r.qty + 1} : r) : [...state.bag,{id,color,size,qty:1}];
          if (changeBag(next)) env.toast("已加入購物袋 · "+color+" / "+size);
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
      const paid = list(env.ledger?.()).find(r => r.id === state.pending && r.merchant === "ÉCRIN" &&
        r.amount === total(lines()) && r.recipientId === state.recipientId &&
        (!env.matches || env.matches(r,{amount:r.amount,merchant:"ÉCRIN",recipientId:state.recipientId,items:lines()})));
      if (paid) completeOrder(paid,lines());
    }
    render();
  }
  window.Boutique = {open};
})();
