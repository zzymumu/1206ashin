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
        const item=g.rows.find(r=>!q||[g.name,sms(r),...preview(r),r.summary].join(' ').toLocaleLowerCase().replace(/[,，\s]/g,'').includes(q));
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

  // Each entry is written for the guitarist first, then the singer. Rotate within an item type.
  const questions={
    guitar:[
      ['妳挑了Ｘ喔？到的時候叫我，我幫妳看一下弦距。','欸，Ｘ耶。第一首想學哪首？我陪妳慢慢抓。'],
      ['Ｘ！主唱可以報名當妳的伴唱嗎？','妳買了Ｘ呀。這下換妳彈，我坐第一排點歌好不好？']],
    bass:[
      ['Ｘ喔？想不想來試一段？我彈吉他跟妳合。','Ｘ耶，妳想先練哪一首的低音？'],
      ['妳挑了Ｘ，那我唱歌的時候可以跟著妳的拍子走嗎？','Ｘ耶。要不要先偷偷合一首，再去找瑪莎驗收？']],
    mic:[
      ['Ｘ到了要不要試錄一段？我幫妳顧音量。','看到妳買Ｘ，打算唱哪一首？我幫妳配吉他。'],
      ['Ｘ！以後副歌分妳一半，妳想先唱哪首？','妳選了Ｘ，看來我得練和聲了。什麼時候開唱？']],
    drums:[
      ['Ｘ耶，妳打算在哪裡練？練團室我來喬。','欸，Ｘ到了要不要約冠佑一起試？'],
      ['Ｘ！以後進副歌前，換妳數一二三四好嗎？','妳買了Ｘ喔。可以先幫我數個拍子，讓我跟上嗎？']],
    keys:[
      ['Ｘ到了要不要合一下？我把吉他聲音調小一點。'],
      ['妳挑了Ｘ呀。可以留最右邊幾個音給我亂按嗎？']],
    gear:[
      ['欸，妳怎麼會挑到Ｘ？到時候一起帶去練團室試啊。','看到Ｘ了。要我先幫妳看看練團室哪裡好擺嗎？'],
      ['Ｘ到的那天，我可以去旁聽妳試音嗎？','欸，Ｘ耶。妳在籌備一場只有我知道的演出嗎？']],
    audio:[
      ['Ｘ喔？想拿哪首歌試聽？我有幾首想給妳聽。','妳買了Ｘ，收到要不要一起聽個完整版？'],
      ['看到Ｘ了，可以讓我選第一首給妳聽的歌嗎？','Ｘ來了以後，留一首歌的時間給我好嗎？']],
    bag:[
      ['欸，妳挑了Ｘ喔？下次出門妳負責挑衣服，我負責拎包。','Ｘ裡面塞得下我的吉他彈片嗎？一片就好啦。','剛看到妳買Ｘ，第一次帶它出門要去哪？我來接妳。'],
      ['Ｘ裡面，放得下一張我寫給妳的小紙條嗎？','妳選了Ｘ呀。要不要替它安排第一次約會？我也想跟。','Ｘ到的那天，妳第一個會放什麼進去？我猜是手機。']],
    wallet:[
      ['Ｘ裡面有留一格給我們的照片嗎？我找張好看的。','妳買Ｘ啦？那張附卡有新家了齁。'],
      ['Ｘ裡面能放一張拍立得嗎？想拍一張讓妳帶著走。','妳挑了Ｘ，那我可以把下次約會的票根寄放在裡面嗎？']],
    shoe:[
      ['妳買了Ｘ喔？收到先在家走兩步，磨腳就換，別硬撐。','Ｘ到了想去哪裡走走？先走一小段，腳痠我就去開車。'],
      ['Ｘ的第一趟散步，可以約我嗎？','等Ｘ到了，我們挑條有很多櫥窗的路好不好？可以一路偷看妳的新鞋。']],
    coat:[
      ['Ｘ看起來很適合妳。到的時候要不要穿給我看一下？','有了Ｘ，下次還會借我的外套嗎？我是說，還是可以借啦。'],
      ['Ｘ的口袋夠不夠大？天冷的時候想借放一隻手。','妳買了Ｘ呀。要不要一起等個涼涼的晚上，穿去散步？']],
    dress:[
      ['Ｘ喔？妳想穿去哪一家吃飯？我來訂位。','我看妳挑了Ｘ，哪天穿？我也找件襯衫來配。'],
      ['Ｘ耶。收到以後能不能轉一圈給我看？我想看裙襬怎麼飛。','妳穿Ｘ那天，可以讓我幫妳拍張照嗎？我會記得拍到鞋子。']],
    wear:[
      ['妳選了Ｘ喔？下次穿給我看啊，我也來配個差不多的顏色。','Ｘ尺寸有拿準嗎？收到先試穿再剪吊牌喔。'],
      ['Ｘ讓我想到一個拍照的地方。週末願不願意當我的模特兒？','妳挑了Ｘ，那我該穿什麼，站妳旁邊才算一對？']],
    scent:[
      ['Ｘ是什麼味道啊？下次碰面讓我猜一下。','妳挑了Ｘ喔？怎麼會選這個味道？'],
      ['Ｘ聞起來像晴天還是下雨？想聽妳形容。','妳會把Ｘ留給哪一天用？那天我想離妳近一點。']],
    watch:[
      ['Ｘ到了先看看錶帶合不合。要不要我陪妳去調？','買了Ｘ喔？那我們把下次碰面的時間先對一下？'],
      ['妳挑了Ｘ。它記下的第一個約會時間，可以由我來訂嗎？','等Ｘ來了，我們找個地方坐著，看看一下午能聊多久好不好？']],
    chain:[
      ['Ｘ的扣子會不會很小？不好扣的話，交給我。','買Ｘ啦？等到了我幫妳戴看看，長度合不合。'],
      ['Ｘ到了，幫妳扣上的工作有人認領了嗎？','Ｘ耶，想好要配哪件衣服了嗎？我想看它在妳身上發光。']],
    ring:[
      ['Ｘ的戒圍有量過嗎？不合的話我陪妳去改。','看到Ｘ了。打算戴哪一指？'],
      ['Ｘ呀。是哪一根手指這麼幸運？','妳選了Ｘ，能不能先讓我猜猜要戴在哪隻手？']],
    silk:[['欸，Ｘ要怎麼綁？妳教我，下次換我幫妳。'],['等Ｘ到了，要不要挑個有風的地方拍張照？']],
    shades:[['妳選Ｘ喔？下次兜風戴啊，我開車。'],['Ｘ到了，要不要一起戴墨鏡去買早餐，假裝沒人認得我們？']],
    jewel:[['妳買了Ｘ喔？哪天要戴？我想先看。','Ｘ要配哪套衣服？妳挑兩套，我幫忙投票。'],['Ｘ看起來很適合舞台燈光。妳會戴來看我們嗎？','Ｘ是妳一眼就喜歡的嗎？還是偷偷看了好幾次？']],
    beauty:[['妳挑了Ｘ喔？用起來喜歡再跟我說，下次換我買。'],['Ｘ是怎麼挑中的？想聽聽妳選東西時的小劇場。']],
    photo:[['Ｘ到的時候要不要帶來練團室？換我幫妳拍。'],['Ｘ耶。第一張照片可以留給我們兩個嗎？']],
    pet:[['Ｘ買好了喔？小傢伙拆箱的時候記得錄給我看。'],['Ｘ跟包裹的紙箱，妳猜小傢伙先選哪個？']],
    flower:[['Ｘ喔？哪天送到？我先幫妳挪個空位。'],['Ｘ是給自己的嗎？那附贈一首歌好不好？']],
    trip:[['看到Ｘ了。妳想去哪裡？我先看一下哪天有空。'],['Ｘ是在暗示我該排假了嗎？妳說個地名，我開始想像。']],
    fan:[['Ｘ耶，下次要帶來現場嗎？我從台上找找看。'],['欸，Ｘ是準備帶來演唱會的嗎？我會努力往妳那邊看的。']],
    paper:[['妳選了Ｘ喔？打算拿來記什麼？'],['妳買了Ｘ耶。哪天一起窩著寫寫畫畫，好嗎？']],
    coffee:[
      ['妳點了Ｘ喔？還有事情要忙？忙完叫我一聲。','Ｘ有配點東西吃嗎？不要只喝咖啡就算一餐喔。'],
      ['Ｘ能讓妳多醒幾個小時？可以分我十分鐘聊天嗎？','妳喝Ｘ的時候，想配哪一首歌？']],
    drink:[
      ['Ｘ喔？好喝的話跟我講一下甜度，改天路過我幫妳買。','妳點的Ｘ有加料嗎？我先問清楚，免得下次買錯。'],
      ['Ｘ這杯點幾分糖？我在偷偷記妳的點法。','妳的Ｘ到了，可以跟我的水杯隔空乾杯嗎？']],
    sweet:[
      ['看到妳點Ｘ，害我也想吃。有打算分我一口嗎？','Ｘ好吃的話跟我講，下次我買雙份。今天要慶祝什麼？'],
      ['Ｘ耶。要不要幫今天取個名字，當作吃甜點的理由？','妳買了Ｘ呀。可以先描述第一口給我聽嗎？']],
    breakfast:[
      ['Ｘ喔？吃完再出門，來不及的話我載妳。','早餐點Ｘ啊？吃得飽嗎？'],
      ['妳的早安是Ｘ口味的喔？聽起來比我的鬧鐘好多了。','Ｘ配什麼喝？下次想照妳的點法吃一遍。']],
    noodles:[
      ['妳點Ｘ喔？麵放久會糊，拿到就先吃，不用等我。','欸，Ｘ要趁熱吃喔。妳喜歡麵硬一點還是軟一點？'],
      ['Ｘ耶。可以問妳一題嗎，吃麵第一口先吃料還是先吃麵？','妳一點Ｘ，我也餓了。下次可以帶我去店裡吃嗎？']],
    spicy:[['Ｘ點幾辣？要是辣到講不出話就先傳貼圖。'],['Ｘ！妳的辣度我跟得上嗎？先讓我準備一杯冰牛奶。']],
    soup:[['有點Ｘ喔？拿的時候小心燙，袋子底下要托著。'],['Ｘ還冒著煙的時候最香。下次一起去店裡吃好不好？']],
    crunch:[['妳點Ｘ喔？拿到趕快吃，悶久就不脆了。'],['Ｘ！可以讓我聽一下第一口有多脆嗎？']],
    food:[
      ['欸，今天吃Ｘ喔？份量夠不夠？不夠我再帶點東西過去。','Ｘ是哪一家的？妳覺得好吃的話，下次一起去。','妳點Ｘ啦？拿到就先吃，不用等我。'],
      ['剛看到Ｘ，怎麼連我都餓了？下次帶我一起吃好不好？','今天的菜單是Ｘ呀。妳會給它幾顆星？','Ｘ是突然想吃，還是已經想了一整天？']],
    other:[
      ['剛看到附卡通知，妳買了Ｘ喔？怎麼會挑這個？','欸，Ｘ是妳之前就想買的嗎？到了跟我講一聲。','妳挑了Ｘ喔？收到要不要一起拆？'],
      ['附卡通知說妳挑了Ｘ，是哪個小地方讓妳心動了？','妳買了Ｘ呀。可以預約當第一個陪妳開箱的人嗎？','剛看到Ｘ，妳是逛到就喜歡，還是想了很久才下手？']]
  };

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
  function response(r,arrival){
    const rows=itemsOf(r),item=rows.find(i=>instrument.has(kindOf(i,r)))||rows[0]||{name:r.summary||'這份禮物'};
    const kind=kindOf(item,r),id=arrival?r.recipientId:api.hero;
    const singer=id==='chen'||id==='ashin',who=singer?'chen':id;
    const gift=!!r.recipientId,ownerGift=gift&&partner(r)&&r.recipientId===api.hero;
    const other=(api.orders?.()||history()).filter(x=>x.id!==r.id&&x.at<=r.at&&(arrival?x.recipientId===id:partner(x))&&kindOf(itemsOf(x)[0]||{},x)===kind);
    const count=other.length,choose=variants=>variants[count%variants.length];
    const color=clean(item.color,15),size=clean(item.size,45);
    let what=label(item,r),content;
    if(kind==='guitar'&&item.brand==='Gibson'){
      what=what.replace(/Les Paul Standard [’']50s/,'Les Paul').replace(/(?:半空心|電|木)?吉他$/,'').trim();
    }
    const tint=color&&!what.includes(color)&&color!=='單一款式'&&!food(r)&&
      /^(guitar|bass|drums|bag|wallet|wear|dress|shoe|coat|silk|watch|jewel|ring|chain|shades)$/.test(kind);
    const drink=kind==='coffee'||kind==='drink';
    if(arrival&&food(r)){
      const custom=drink&&size.match(/半糖|微糖|無糖|少冰|去冰|熱飲|少糖|三分糖/)?.[0];
      if(custom&&!what.includes(custom))what=custom+'的'+what;
      content=drink?choose([drinksGreetings[who],singer?'Ｘ拿到了。是妳點的嗎？我隔著螢幕跟妳碰個杯。':'剛拿到Ｘ，是妳請的嗎？下次換我，妳要喝什麼？']):choose(mealGreetings[who]);
    }else if(arrival){
      const hello=ownerGift?(singer?'Ｘ送到了。所以妳剛才藏著沒說的收件人，就是我嗎？':'欸，Ｘ到了。原來是妳買來送我的喔？'):choose(greetings[who]);
      const tail=solos[who]?.[kind];
      content=hello+(tail?choose(tail):details[kind]||thanks[who]);
    }else if(gift&&food(r)){
      content=drink?(singer?'Ｘ耶。今天是哪個幸運的人要被妳請喝飲料？':'欸，妳請人喝Ｘ喔？也有順便點一杯給自己吧？'):
        (singer?'看到妳點了Ｘ，這次是誰有這麼好的口福？':'妳點Ｘ給人家吃喔？自己那份也點了沒？');
    }else if(gift){
      const variants=instrument.has(kind)?
        (singer?['剛看到妳挑了Ｘ，哪位團員這麼幸運呀？我先不猜，等妳公布。','Ｘ耶，是要給誰加一點新聲音？我會替妳保密。']:
          ['欸，妳挑了Ｘ喔？眼光不錯耶。是要送誰的？','Ｘ喔？是要給團裡哪個傢伙的？好啦，我不講。']):
        (singer?['妳挑了Ｘ啊，是在為誰準備驚喜嗎？我可以假裝沒看到。','Ｘ耶，妳猜收到的人會先笑還是先打電話給妳？']:
          ['剛看到妳買Ｘ，是要送人的喔？要不要我幫妳找張卡片？','欸，妳挑了Ｘ啊？要我幫妳寫張卡片嗎？']);
      content=choose(variants);
    }else{
      const variants=questions[kind][singer?1:0];
      const pair=rows[1]&&rows[1]!==item&&rows[1].name!==item.name?label(rows[1],r):'';
      if(food(r)&&pair&&pair.length+what.length<37){
        what+='跟'+pair;
        content=singer?'今天是Ｘ呀。這個組合是妳的固定班底，還是第一次這樣配？':'欸，今天點Ｘ喔？這樣配好吃嗎？下次我也試試。';
      }else if(food(r)&&Number(item.qty)===2){
        const unit=drink?'杯':'份';
        content=singer?'剛看到兩'+unit+'Ｘ，請問其中一'+unit+'有寫我的名字嗎？':'Ｘ點了兩'+unit+'喔？有一'+unit+'是留給我的嗎？';
      }else if(drink&&/糖|正常甜|少冰|去冰|熱飲/.test(size)){
        const prep=size.match(/(?:七分糖|半糖|無糖|微糖|正常甜|少冰|去冰|熱飲)/)?.[0];
        content=prep?(singer?'Ｘ要'+prep+'，我記下來了。下次路過，買一杯去找妳好嗎？':'Ｘ點'+prep+'喔？喝完跟我講剛不剛好，下次換我幫妳買。'):choose(variants);
      }else if(kind==='shoe'&&/^\d{2}(?:\.5)?$/.test(size)){
        content=singer?'Ｘ選了 '+size+' 號呀。穿起來合腳的話，能不能預約一場散步？':'Ｘ拿 '+size+' 號喔？收到先在家走兩步，會磨腳就換。';
      }else if(count&&count%3===2&&tint){
        content=singer?'妳選了Ｘ的Ｙ款呀。是什麼讓妳一眼就看上這個顏色的？':'欸，Ｘ是挑Ｙ的喔？怎麼沒先問我？我也會投這個顏色一票啦。';
        content=content.replace('Ｙ',()=>color);
      }else content=choose(variants);
    }
    if(tint&&!content.includes(color)&&!ownerGift)what=color+'的'+what;
    // Keep Roman brand names and model numbers legible in a Chinese sentence.
    const insert=(sentence,value)=>sentence.replace('Ｘ',()=>value).replace(/([一-龥])([A-Za-zÀ-ž0-9])/g,'$1 $2').replace(/([A-Za-zÀ-ž0-9])([一-龥])/g,'$1 $2');
    const list=rows.length?rows.map(i=>label(i,r,true)).join('、'):what;
    if(!arrival){
      // Vary the character's voice using the count of earlier partner-card
      // purchases, never the purchased items or recipient metadata.
      const earlier=(api.orders?.()||history()).filter(x=>
        x.id!==r.id&&x.partner===true&&Number(x.at)<=Number(r.at)).length;
      const lines=singer?[
        '我這邊跳出 '+merchant(r)+' 的刷卡通知了，妳今天買了什麼呀？',
        '欸，'+merchant(r)+'？是看到什麼喜歡的東西了嗎，跟我分享一下',
        '剛剛手機亮了一下，看到 '+merchant(r)+'，妳是不是又買到喜歡的東西了？',
        merchant(r)+' 有一筆消費通知耶，我只看得到店名，妳買什麼不跟我說我真的不知道',
        '妳在 '+merchant(r)+' 刷卡了喔？今天有什麼小小戰利品？',
        '我收到 '+merchant(r)+' 的通知啦，這次換妳跟我說說買了什麼',
        '欸我看到 '+merchant(r)+' 了，妳有買到喜歡的東西嗎？',
        merchant(r)+' 跳了一筆刷卡通知，讓我好奇一下，妳買什麼啦？'
      ]:[
        '欸，手機跳通知了，妳剛在 '+merchant(r)+' 刷了一筆？買什麼好東西啦？',
        merchant(r)+'？我這邊收到刷卡通知了，妳是不是又挖到什麼寶？',
        '欸我看到 '+merchant(r)+' 的消費通知了，這次買了什麼，跟我說說',
        '剛剛銀行通知跳出 '+merchant(r)+'，妳今天逛到什麼啦？',
        '妳在 '+merchant(r)+' 刷卡喔？我只看到店名，商品完全不知道欸',
        merchant(r)+' 有一筆刷卡通知跑來了，讓我猜猜？不對，妳先公布啦',
        '欸欸，'+merchant(r)+'，這筆是妳剛刷的嗎？買了什麼呀？',
        '我收到一筆 '+merchant(r)+' 的通知，妳今天是不是有戰利品了？'
      ];
      content=lines[earlier%lines.length];
    }
    const event=arrival
      ? food(r)?(r.pickup?'你剛取到她為你點的餐':'她為你點的外送剛送到，你已經收到了'):'你已收到她寄給你的禮物'
      : '她剛用你的附卡在'+merchant(r)+'消費';
    const purchaseContext=arrival
      ? clean(event+'，品項為'+list+'。',460)
      : clean(event+'。她尚未告訴你商品、用途或收件人；不要猜測商品，也不要推斷是否送人。',460);
    return {id,arrival,content:arrival?insert(content,what):content,purchaseContext,purchaseNotice:!arrival,purchaseMerchant:arrival?'':merchant(r)};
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
      const result=await api.reply(r,response(r,arrival));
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
  window.PayNotices={bind,notify,delivered,open};
})();
