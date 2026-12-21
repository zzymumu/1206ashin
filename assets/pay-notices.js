/* The Messages app is a view of settled game card purchases. No network or OS notifications. */
(() => {
  'use strict';
  let api,activeBanner,destination;
  const pending=[],seen=new Set(),writing=new Map();
  const clean=(s,n=100)=>Array.from(String(s??'').replace(/\s+/g,' ').trim()).slice(0,n).join('');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sameScope=scope=>{
    try{window.StoryPhone?.assertCurrent();return scope===api.scope()}catch{return false}
  };
  const partner=r=>r.cardId==='partner'&&r.partner!==false;
  const card=r=>r&&r.id&&r.cardId&&r.cardId!=='line'&&r.cardId!=='cod'&&r.amount>0;
  const amount=r=>Number(r.amount).toLocaleString('zh-TW');
  const sender=r=>clean(r.bank,24)||'信用卡中心';
  const merchant=r=>clean(r.merchant,42)||'特約商店';
  function stamp(r){
    const d=new Date(r.at),now=new Date();
    const two=n=>String(n).padStart(2,'0');
    const date=two(d.getMonth()+1)+'/'+two(d.getDate());
    const time=two(d.getHours())+':'+two(d.getMinutes());
    const today=d.toDateString()===now.toDateString();
    const authorized=(d.getFullYear()-1911)+'/'+date+' '+time+':'+two(d.getSeconds());
    return {date,time,authorized,short:today?time:date,long:(today?'今天':d.getFullYear()+' 年 '+date)+'　'+time};
  }
  // Use the purchase snapshot, even after a card is replaced or removed.
  function cardLabel(r,full=false){
    const kind=partner(r)?'附卡':'正卡';
    const digits=clean(r.last4).replace(/\D/g,'').slice(-4);
    if(digits.length!==4)return (full?'卡別：':'')+kind;
    return (full?'卡號：末四碼':'****')+digits+'（'+kind+'）';
  }
  function preview(r){
    const {date,time}=stamp(r);
    return [cardLabel(r)+' 消費 NT$'+amount(r),date+' '+time+'　'+merchant(r)];
  }
  function sms(r){
    const bank=sender(r);
    return [
      bank==='信用卡中心'?'信用卡消費通知':bank.replace(/銀行$/,'')+'信用卡消費通知',
      cardLabel(r,true),
      '授權時間：'+stamp(r).authorized,
      '消費金額：'+amount(r)+'元',
      '消費商店：'+merchant(r)
    ].join('\n');
  }
  const paths={
    bank:'M3 9h18L12 3 3 9Zm3 3v6m4-6v6m4-6v6m4-6v6M3 21h18',
    back:'M15 4 7 12l8 8',next:'M9 5l7 7-7 7',
    search:'M17 17l4 4M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z',
  };
  const icon=(key,size=22)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
  const bubble='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3a10.5 8.65 0 1 1-2.85 16.97Q7.4 21.32 4 21.75q1.5-1.5 1.84-3.22A10.5 8.65 0 0 1 12 3"/></svg>';
  function avatar(name,badge=false){
    const cls=/玉山/.test(name)?'teal':/國泰/.test(name)?'green':'blue';
    return '<span class="pn-face pn-'+cls+'" aria-hidden="true">'+icon('bank',26)+(badge?'<i>'+bubble+'</i>':'')+'</span>';
  }
  const marker=()=>api.scope()+'-sms-read-v1';
  function readIds(){
    try{const list=JSON.parse(api.storage.getItem(marker()));if(Array.isArray(list))return new Map(list)}catch{}
    return new Map();
  }
  const history=()=>api.ledger().filter(card);
  function threads(){
    const groups=new Map(),read=readIds();
    for(const r of history()){
      const key=sender(r);
      if(!groups.has(key))groups.set(key,{name:key,rows:[],unread:0});
      const group=groups.get(key);
      if(group.unread===group.rows.length&&read.get(key)!==r.id)group.unread++;
      group.rows.push(r);
    }
    return [...groups.values()];
  }
  function badge(groups=threads()){
    const target=api.home.querySelector('.app-icon-wrap[data-app="messages"]');
    if(!target)return;
    let b=target.querySelector('[data-app-badge="messages"]');
    if(!b){
      b=document.createElement('span');b.className='app-icon-badge';
      b.dataset.appBadge='messages';target.appendChild(b);
    }
    const count=groups.reduce((sum,g)=>sum+g.unread,0);
    b.textContent=count>99?'99+':String(count);b.hidden=!count;
    target.setAttribute('aria-label','開啟訊息'+(count?'，'+count+' 則未讀':''));
  }
  function mark(groups){
    const read=readIds();
    for(const g of groups)read.set(g.name,g.rows[0].id);
    try{api.storage.setItem(marker(),JSON.stringify([...read]))}
    catch{api.toast('儲存空間不足，暫時無法標記已讀')}
    badge();
  }
  function mount(body){
    api.host.innerHTML='<div class="app-status-spacer"></div><section class="pn-inbox">'+body+'</section><div class="app-homebar"></div>';
    return api.host.querySelector('.pn-inbox');
  }
  function inbox(query=''){
    const groups=threads();
    const unread=groups.some(g=>g.unread);
    const root=mount('<header class="pn-top"><h1>訊息</h1>'+(unread?'<button type="button">全部已讀</button>':'')+'</header>'+
      (groups.length?'<label class="pn-search">'+icon('search',19)+'<input type="search" autocomplete="off" aria-label="搜尋訊息" placeholder="搜尋" /></label>':'')+
      '<div class="pn-list"></div>');
    const input=root.querySelector('input'),list=root.querySelector('.pn-list');
    const render=()=>{
      list.replaceChildren();
      const q=input?.value.trim().toLocaleLowerCase().replace(/[,，\s]/g,'')||'';
      for(const g of groups){
        const item=g.rows.find(r=>!q||[g.name,sms(r),...preview(r)].join(' ').toLocaleLowerCase().replace(/[,，\s]/g,'').includes(q));
        if(!item)continue;
        const entry=document.createElement('button');
        entry.type='button';entry.className='pn-entry';
        entry.innerHTML=(g.unread?'<span class="pn-unread" aria-label="未讀"></span>':'')+avatar(g.name)+
          '<span class="pn-details"><span><strong>'+esc(g.name)+'</strong><time>'+stamp(item).short+'</time>'+icon('next',15)+'</span>'+
          '<span class="pn-preview">'+esc(preview(item).join('\n'))+'</span></span>';
        entry.onclick=()=>thread(g,input.value,q?item.id:null);
        list.appendChild(entry);
      }
      if(!list.childElementCount)list.innerHTML='<div class="pn-empty">'+bubble+'<b>'+(q?'找不到相符的訊息':'尚無訊息')+'</b><span>'+(q?'試試銀行名稱、商店或金額':'刷卡後，銀行消費簡訊會顯示在這裡。')+'</span></div>';
    };
    if(input){input.value=query;input.oninput=render}
    if(unread)root.querySelector('.pn-top button').onclick=()=>{mark(groups);inbox(input.value)};
    render();
  }
  function thread(group,query='',focus=null){
    mark([group]);
    const root=mount('<header class="pn-thread"><button type="button" aria-label="返回訊息">'+icon('back',26)+'訊息</button>'+
      avatar(group.name)+'<b>'+esc(group.name)+'</b></header><div class="pn-stream">'+
      '<div class="pn-note">文字訊息 · SMS</div>'+
      [...group.rows].reverse().map(r=>'<article'+(focus===r.id?' class="pn-focus"':'')+'><time>'+stamp(r).long+'</time><p>'+esc(sms(r))+'</p></article>').join('')+
      '</div>');
    root.querySelector('.pn-thread button').onclick=()=>inbox(query);
    const stream=root.querySelector('.pn-stream'),match=stream.querySelector('.pn-focus');
    if(match)stream.scrollTop=match.offsetTop-12;
    else stream.scrollTop=stream.scrollHeight;
  }
  function open(){
    // Manually launching Messages clears its own banner without rushing the next LINE preview.
    activeBanner?.remove();
    const group=destination&&threads().find(g=>g.name===destination);
    destination=null;
    if(group)thread(group);else inbox();
  }
  function flush(){
    while(!activeBanner&&pending.length){
      const {scope,show}=pending.shift();
      if(sameScope(scope))show();
    }
  }
  function display(r,scope){
    activeBanner?.remove();
    const button=document.createElement('button'),bank=sender(r),[sum,where]=preview(r);
    button.type='button';button.className='pn-banner';
    button.setAttribute('aria-label',sms(r));
    button.innerHTML=avatar(bank,true)+'<span class="pn-copy"><span class="pn-heading"><b>'+esc(bank)+'</b><span>簡訊</span><time>現在</time></span>'+
      '<span class="pn-sum">'+esc(sum)+'</span>'+
      '<span class="pn-where">'+esc(where)+'</span></span>';
    activeBanner=button;
    let start;
    const close=()=>{
      if(activeBanner!==button)return;
      button.remove();activeBanner=null;
      // A tap opens Messages first, even when the chat transaction has already completed.
      queueMicrotask(flush);
    };
    button.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      start=e.clientY;button.setPointerCapture?.(e.pointerId);
    };
    button.onpointermove=e=>{
      if(start==null)return;
      button.style.setProperty('--pn-drag',Math.min(0,e.clientY-start)+'px');
    };
    button.onpointerup=e=>{
      if(start!=null&&start-e.clientY>18)close();
      button.onpointercancel();
    };
    button.onpointercancel=()=>{start=null;button.style.removeProperty('--pn-drag')};
    button.onclick=()=>{
      if(activeBanner!==button||!sameScope(scope))return;
      close();destination=bank;api.launch('messages');
    };
    button.onkeydown=e=>{if(e.key==='Escape')close()};
    api.screen.appendChild(button);
    setTimeout(close,3600);
  }

  const meal=/美團|美团|外賣|外送|熊貓|hungrypanda|meituan/i;
  const food=r=>!!r.food||meal.test(merchant(r));
  function kindOf(item,r){
    const name=clean(item.name),tag=clean(item.category),text=name+' '+tag;
    if(food(r)||/^(早餐|主餐|麵食|飯食|小菜|湯品|炸物|甜點|飲料|原葉茶|鮮奶茶|果茶|咖啡|烘焙|鍋物|炭烤|小食|冰品|壽司|沙拉|餐點|飲品)$/.test(tag)){
      if(/甜點|冰品|鬆餅|布丁|蛋糕|豆花/.test(text))return 'sweet';
      if(/咖啡|拿鐵|卡布奇諾/.test(name))return 'coffee';
      if(/飲料|果茶|原葉茶|飲品|珍珠|歐蕾|鮮奶|紅茶|豆漿|果汁|烏龍(?!麵)|青茶/.test(text))return 'drink';
      if(/早餐|蛋餅|吐司|飯糰|蘿蔔糕/.test(text))return 'breakfast';
      if(/麵食|拉麵|湯麵|牛肉麵|拌麵|烏龍麵|意大利麵|義大利麵/.test(text))return 'noodles';
      if(/麻辣|辣子|水煮牛|酸辣/.test(name))return 'spicy';
      if(/鍋物|湯品|火鍋/.test(text))return 'soup';
      if(/炸物|鹽酥|薯條|炸雞|雞排/.test(text))return 'crunch';
      return 'food';
    }
    if(/導線|音箱|擴大機|音響|效果器|踏板|錄音介面|調音台|混音器|調音器|琴弦|背帶|琴盒|彈片|撥片|pedal|amplifier/i.test(name)&&!/寵物|配飾/.test(tag))return 'gear';
    if(/貝斯|bass/i.test(name))return 'bass';
    if(/吉他|guitar|les paul|stratocaster|telecaster/i.test(name))return 'guitar';
    if(/麥克風|話筒|microphone|\bsm58\b/i.test(name))return 'mic';
    if(/小鼓|爵士鼓|大鼓|電子鼓|鼓組|鼓棒|銅鈸|鼓皮|鼓槌|drum|cymbal/i.test(name))return 'drums';
    if(/鍵盤樂器|舞臺鍵盤|舞台鍵盤|合成器|鋼琴|電子琴|synthesizer/i.test(name))return 'keys';
    if(/耳機|喇叭|黑膠唱片/.test(name))return 'audio';
    if(/樂團|器材|樂器/.test(tag))return 'gear';
    if(/皮夾|短夾|長夾|卡夾|錢包/.test(text))return 'wallet';
    if(/包款|手袋|包包|托特包|帆布包|後背包|腋下包|肩背包|斜背包|手提包|Birkin|Kelly/.test(text))return 'bag';
    if(/襪/.test(name))return 'wear';
    if(/鞋|靴/.test(text))return 'shoe';
    if(/大衣|外套|風衣/.test(name))return 'coat';
    if(/洋裝|裙/.test(name))return 'dress';
    if(/服裝|衣服|女裝|男裝|褲|衫|針織|上衣/.test(text))return 'wear';
    if(/香氛|香水|擴香/.test(text))return 'scent';
    if(/腕錶|手錶/.test(text))return 'watch';
    if(/項鍊|鎖骨鍊|吊墜|手鍊/.test(name))return 'chain';
    if(/戒指|對戒|鑽戒/.test(name))return 'ring';
    if(/絲巾|圍巾/.test(text))return 'silk';
    if(/太陽眼鏡|墨鏡/.test(name))return 'shades';
    if(/飾品|配飾|珠寶|首飾/.test(text))return 'jewel';
    if(/美妝|唇彩|彩妝|口紅/.test(text))return 'beauty';
    if(/相機|拍立得|相片/.test(text))return 'photo';
    if(/寵物|貓咪|貓跳台|狗狗/.test(text))return 'pet';
    if(/花束|花盒/.test(name))return 'flower';
    if(/旅行|戶外/.test(tag))return 'trip';
    if(/追星/.test(tag))return 'fan';
    if(/文具|手帳/.test(text))return 'paper';
    if(/零食/.test(tag))return 'sweet';
    return 'other';
  }

  // Keep Roman brand names and model numbers legible in a Chinese sentence.
  const insert=(sentence,value)=>sentence.replace('Ｘ',()=>value).replace(/([一-龥])([A-Za-zÀ-ž0-9])/g,'$1 $2').replace(/([A-Za-zÀ-ž0-9])([一-龥])/g,'$1 $2');

  // The bank identifies the merchant, never the basket or its destination.
  // Rotation must also be independent of the items and recipient.
  function cardResponse({id,at,merchant:shop}){
    const count=history().filter(x=>partner(x)&&x.id!==id&&x.at<=at).length;
    const singer=api.hero==='chen'||api.hero==='ashin';
    const lines=singer?[
      '我這邊跳出 '+shop+' 的刷卡通知了，妳今天買了什麼呀？',
      '欸，'+shop+'？是看到什麼喜歡的東西了嗎，跟我分享一下',
      '剛剛手機亮了一下，看到 '+shop+'，妳是不是又買到喜歡的東西了？',
      shop+' 有一筆消費通知耶，我只看得到店名，妳買什麼不跟我說我真的不知道',
      '妳在 '+shop+' 刷卡了喔？今天有什麼小小戰利品？',
      '我收到 '+shop+' 的通知啦，這次換妳跟我說說買了什麼',
      '欸我看到 '+shop+' 了，妳有買到喜歡的東西嗎？',
      shop+' 跳了一筆刷卡通知，讓我好奇一下，妳買什麼啦？'
    ]:[
      '欸，手機跳通知了，妳剛在 '+shop+' 刷了一筆？買什麼好東西啦？',
      shop+'？我這邊收到刷卡通知了，妳是不是又挖到什麼寶？',
      '欸我看到 '+shop+' 的消費通知了，這次買了什麼，跟我說說',
      '剛剛銀行通知跳出 '+shop+'，妳今天逛到什麼啦？',
      '妳在 '+shop+' 刷卡喔？我只看到店名，商品完全不知道欸',
      shop+' 有一筆刷卡通知跑來了，讓我猜猜？不對，妳先公布啦',
      '欸欸，'+shop+'，這筆是妳剛刷的嗎？買了什麼呀？',
      '我收到一筆 '+shop+' 的通知，妳今天是不是有戰利品了？'
    ];
    const content=lines[count%lines.length];
    const purchaseContext=clean('她剛用你的附卡在'+shop+'消費。她尚未告訴你商品、用途或收件人；不要猜測商品，也不要推斷是否送人。',460);
    return {id:api.hero,arrival:false,content,purchaseContext,purchaseNotice:true,purchaseMerchant:shop};
  }

  const instrument=new Set(['guitar','bass','mic','drums','gear','keys','audio']);
  const details={
    guitar:'調好弦，第一首彈給妳聽。',bass:'等我接上音箱，錄一段低音給妳聽。',mic:'試音第一句，我想先跟妳說謝謝。',drums:'等一下就去找個鼓房試試手感。',keys:'我先摸幾個和弦，錄給妳聽。',gear:'我想帶去練團室試一下。',audio:'我已經想好第一首要放哪首了。',
    wear:'等我試穿一下，拍給妳看。',coat:'下次見面就穿這件。',shoe:'我先試走兩步，下次穿去找妳。',bag:'這下連明天出門帶哪個包都想好了。',wallet:'那我等等就把卡片換過去。',scent:'我先聞聞看，猜妳為什麼挑這個。',watch:'我已經戴上啦，謝謝妳。',photo:'下次見面一起拍張照吧。',flower:'我把它擺在一抬頭就看得到的地方了。'
  };
  const greetings={
    monster:['欸，Ｘ到了。這是妳幫我挑的喔？','剛簽收了Ｘ，收件人寫溫尚翊。妳買給我的齁？'],
    chen:['今天收到Ｘ，寄件人是不是一個很會挑禮物的女孩？','Ｘ到我手上了。請問我要去哪裡找那位偷偷送我禮物的人？'],
    masa:['剛收到Ｘ。等一下，這真的是買給我的？','包裹上寫我的名字耶。Ｘ是妳送的吧？'],
    stone:['Ｘ剛剛送到了。是妳特地替我選的嗎？','我拆到Ｘ了，是妳寄給我的嗎？'],
    guanyou:['我剛簽收Ｘ，還確認了兩次名字。是妳買給我的喔？','Ｘ收到了，是妳送的嗎？']
  };
  const thanks={
    monster:'謝啦，妳還真會挑。',chen:'謝謝妳，今天這段我想寫進日記。',masa:'好啦，我承認我嘴角有上揚。謝謝妳。',stone:'拆開的時候忍不住笑了，謝謝妳。',guanyou:'謝謝妳啦，下次換我請妳吃飯。'
  };
  const solos={
    monster:{guitar:['我才打開琴盒就手癢了。第一首妳點。','這把我等妳來一起試。想先聽哪一段？'],gear:['我先把練團室那堆線理一理，今晚就來試。']},
    chen:{mic:['那第一句先小聲唱給妳，其他人排隊。'],guitar:['本來想請團長試琴，想想還是自己練一段給妳好了。']},
    masa:{drums:['我想看一下冠佑聽我搶他工作的表情。'],bass:['這把先不借怪獸摸。第一段低音先錄給妳。'],guitar:['好，今天開始多練兩條弦。開玩笑的，謝謝妳。']},
    stone:{guitar:['剛刷了一個和弦，尾音很漂亮。想錄一小段給妳。'],gear:['想拿來試試看昨天那段旋律，謝謝妳。']},
    guanyou:{guitar:['我先收好，不然等一下兩個吉他手都跑來借。'],drums:['今天團練可以提早一小時開始了，我先去試。'],gear:['下午帶去試試看，練完再跟妳說。']}
  };
  const mealGreetings={
    monster:['欸，Ｘ我拿到了。妳叫給我的齁？妳自己有沒有吃？','Ｘ到了。怎麼知道我剛好餓了？妳那邊也有一份吧？','剛把吉他放下就收到Ｘ。妳有算好時間是不是？'],
    chen:['剛收到Ｘ。是妳聽到我肚子在叫，偷偷點給我的嗎？','Ｘ送到了耶。剛好想妳就有人送吃的來，這是妳安排的嗎？','我剛寫完一句，門口就多了一份Ｘ。這位外送天使，是妳嗎？'],
    masa:['Ｘ我收到了。是妳點的吧？也太會挑時間，我正好要去覓食。','剛剛還在煩惱吃什麼，Ｘ就來了。是妳救了我對吧？'],
    stone:['剛拿到Ｘ，還在想是誰記得我沒吃。是妳點的嗎？謝謝妳。','剛收到Ｘ，是妳幫我訂的嗎？要不要一起開著視訊吃？'],
    guanyou:['Ｘ到了，是妳幫我訂的喔？謝謝妳，下次換我請。','我才在看菜單就拿到Ｘ了。妳幫我點好了喔？差點訂兩份。']
  };
  const drinksGreetings={
    monster:'Ｘ我拿到了。妳叫的喔？下次換我買，妳喝幾分糖？',
    chen:'Ｘ到了。是妳送來的嗎？喝第一口之前先跟妳乾杯。',
    masa:'Ｘ是妳幫我點的嗎？我正想喝，時間抓得滿準的嘛。',
    stone:'剛收到Ｘ，是妳點的嗎？剛好可以坐下來歇一下，謝謝妳。',
    guanyou:'Ｘ拿到了。是妳請的喔？下次換我買整團的，妳也算一杯。'
  };
  const itemsOf=r=>Array.isArray(r.items)?r.items.filter(i=>i&&i.name):[];
  function label(item,r,full=false){
    const name=clean(item.name,64),brand=clean(item.brand,36),color=clean(item.color,20);
    const showBrand=brand&&!food(r)&&!name.toLowerCase().includes(brand.toLowerCase())&&
      (full||/ÉCRIN|ECRIN/i.test(merchant(r))||instrument.has(kindOf(item,r)));
    const base=showBrand?brand+' '+name:name;
    if(!full)return base;
    const option=[color,clean(item.size,20)].filter(Boolean).join('、');
    return base+(option?'（'+option+'）':'')+(Number(item.qty)>1?' × '+Math.min(999,Math.floor(item.qty)):'');
  }
  function arrivalResponse(r){
    const rows=itemsOf(r),item=rows.find(i=>instrument.has(kindOf(i,r)))||rows[0]||{name:r.summary||'這份禮物'};
    const kind=kindOf(item,r),id=r.recipientId;
    const singer=id==='chen'||id==='ashin',who=singer?'chen':id;
    const other=(api.orders?.()||history()).filter(x=>x.id!==r.id&&x.at<=r.at&&x.recipientId===id&&kindOf(itemsOf(x)[0]||{},x)===kind);
    const count=other.length,choose=variants=>variants[count%variants.length];
    const color=clean(item.color,15),size=clean(item.size,45);
    let what=label(item,r),content;
    if(kind==='guitar'&&item.brand==='Gibson'){
      what=what.replace(/Les Paul Standard [’']50s/,'Les Paul').replace(/(?:半空心|電|木)?吉他$/,'').trim();
    }
    const tint=color&&!what.includes(color)&&color!=='單一款式'&&!food(r)&&
      /^(guitar|bass|drums|bag|wallet|wear|dress|shoe|coat|silk|watch|jewel|ring|chain|shades)$/.test(kind);
    const drink=kind==='coffee'||kind==='drink';
    if(food(r)){
      const custom=drink&&size.match(/半糖|微糖|無糖|少冰|去冰|熱飲|少糖|三分糖/)?.[0];
      if(custom&&!what.includes(custom))what=custom+'的'+what;
      content=drink?choose([drinksGreetings[who],singer?'Ｘ拿到了。是妳點的嗎？我隔著螢幕跟妳碰個杯。':'剛拿到Ｘ，是妳請的嗎？下次換我，妳要喝什麼？']):choose(mealGreetings[who]);
    }else{
      const hello=choose(greetings[who]);
      const tail=solos[who]?.[kind];
      content=hello+(tail?choose(tail):details[kind]||thanks[who]);
    }
    if(tint&&!content.includes(color))what=color+'的'+what;
    const list=rows.length?rows.map(i=>label(i,r,true)).join('、'):what;
    const event=food(r)?(r.pickup?'你剛取到她為你點的餐':'她為你點的外送剛送到，你已經收到了'):'你已收到她寄給你的禮物';
    return {id,arrival:true,content:insert(content,what),purchaseContext:clean(event+'，品項為'+list+'。',460)};
  }
  // Record only the IDs currently in flight. On a reload, retry from the current wallet,
  // never from another story or from old purchases whose chat was deliberately erased.
  function inflight(scope,id,add){
    try{
      const storage=window.StoryPhone.sessionStorage,key=scope+'-purchase-replies-v1';
      const items=new Set(JSON.parse(storage.getItem(key)||'[]'));
      if(id===undefined)return items;
      if(add)items.add(id);else items.delete(id);
      if(items.size)storage.setItem(key,JSON.stringify([...items]));else storage.removeItem(key);
    }catch{}
    return new Set();
  }
  async function recover(){
    const scope=api.scope(),ids=inflight(scope);
    if(!ids.size)return;
    const ledger=history();
    for(const id of ids){
      if(!sameScope(scope))return;
      const receipt=ledger.find(r=>r.id===id&&partner(r));
      if(!receipt||await send(receipt,false,scope,false))inflight(scope,id,false);
    }
  }
  async function send(r,arrival,scope,preview=true){
    const key=JSON.stringify([scope,arrival,r.id]);
    if(writing.has(key))return writing.get(key);
    const task=(async()=>{
      if(!sameScope(scope))return false;
      const reply=arrival?arrivalResponse(r):cardResponse({id:r.id,at:r.at,merchant:merchant(r)});
      const result=await api.reply({id:r.id},reply);
      if(!result||!sameScope(scope))return false;
      if(preview&&typeof result==='function'){pending.push({scope,show:result});flush()}
      return true;
    })();
    writing.set(key,task);
    try{return await task}finally{writing.delete(key)}
  }
  async function notify(r){
    if(!api||!card(r))return false;
    try{
      const scope=api.scope(),key=JSON.stringify([scope,r.id]);
      if(!sameScope(scope))return false;
      if(seen.has(key))return true;
      seen.add(key);
      if(seen.size>256)seen.delete(seen.values().next().value);
      display(r,scope);badge();
      if(!partner(r))return true;
      inflight(scope,r.id,true);
      const saved=await send(r,false,scope);
      if(saved)inflight(scope,r.id,false);
      if(!saved&&sameScope(scope))api.toast('已付款，LINE 訊息暫時無法儲存');
      return saved;
    }catch{return false}
  }
  async function delivered(r){
    if(!api||!r?.id||!['monster','chen','ashin','masa','stone','guanyou'].includes(r.recipientId))return false;
    try{return await send(r,true,api.scope())}catch{return false}
  }
  function bind(env){
    api=env;
    const update=()=>{try{badge()}catch{}};
    const start=()=>{update();recover().catch(()=>{})};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
    else start();
    window.addEventListener('storage',event=>{
      if(event.key?.includes(api.scope())||event.key?.includes('wallet'))update();
    });
  }
  function reset(){
    activeBanner?.remove();
    activeBanner=null;destination=null;
    pending.length=0;seen.clear();
    if(api)badge();
  }
  window.PayNotices={bind,notify,delivered,open,reset};
})();
