// Only the phone selects a starting situation. No replay text is sent as a
// negative example, and no generated turn is accepted until it passes review.
(() => {
  "use strict";
  const places=new Map(Object.entries({
    "士林夜市":[
      "夜市裡的套圈圈攤多送了一個圈，同行者偏想套最不起眼的那一樣",
      "巷子兩頭飄來幾乎一樣的香味，同行者想靠記憶找回一家老攤",
      "夜市的手繪招牌正在改字，同行者把改到一半的名字念出了另一種意思",
      "夜市裡翻拍大頭貼的機器正在倒數，畫面卻還停在選框那頁",
      "夜市兩個攤子各剩一份拿手的小吃，同行者想出了不用猜拳的決定法",
      "攤位旁的點唱機突然放起一首和這裡很不搭的歌，他接錯了第一句",
      "士林夜市裡有人在示範捏麵人，同行者對捏到一半的小動物有自己的解讀",
      "夜市的布棚往下滴水，同行者一邊移動手裡的紙袋，一邊找個能好好吃東西的角落"
    ],
    "饒河街夜市":[
      "饒河街夜市的胡椒餅還得再等一爐，同行者打算把這段空檔拿來玩個小遊戲",
      "饒河街夜市一攤會刻字的手作小物只容得下三個字，他想了半天",
      "夜市裡試喝的兩杯茶顏色一模一樣，同行者卻非常篤定自己分得出來",
      "饒河街一間小攤把新口味寫成了謎語，同行者對答案沒什麼把握",
      "從夜市往河岸的岔口傳來一陣掌聲，有人停下腳步想聽清楚",
      "夜市攤架上晃著一排小吊飾，其中一個和同行者身上某件東西出奇地像",
      "饒河街夜市臨時改了排隊方向，同行者正試圖弄懂藏在隊尾的手寫指示",
      "夜市裡一攤正在試新醬料，同行者發現老闆標的微辣跟他的標準差得有點多"
    ],
    "電影院":[
      "電影院正在辦舊片重映，同行者認得海報，卻一直把片名記成另一部",
      "影城的電影海報牆多了一張沒有片名的局部劇照，同行者試著猜故事",
      "影廳裡剛結束一支沒旁白的預告片，同行者對最後幾秒有個出人意料的解讀",
      "散場的燈亮了，電影片尾名單裡有個奇特的職稱讓同行者捨不得走",
      "電影院的場刊裡夾著一張空白的手繪影評卡，同行者試著用一筆畫出心裡的答案",
      "影城臨時加開映後短講，同行者一邊看時間一邊猶豫要不要留下",
      "電影配樂試聽區的耳機只有一邊有聲音，同行者試著用自己的方法重現另一邊",
      "電影院的紀念章蓋歪了一半，同行者想把那一小塊空白變成別的東西"
    ],
    "花蓮":[
      "花蓮的海浪退去，石頭滾動的聲音蓋過了同行者想錄下的一句話",
      "花蓮街邊的老照相館掛著一張舊照片，同行者想找出如今相同的角度",
      "花蓮的田邊，有一片雲影沿山坡跑得比人還快，有人把它當作計時器",
      "花蓮一間小書店把地方地圖藏在書腰裡，同行者想照著一個陌生的記號散步",
      "花蓮的市場裡有一小盤不常見的水果，同行者試著形容剛剛嘗到的味道",
      "花蓮的自行車道旁有座小橋，同行者停下來辨認溪水裡一閃而過的東西",
      "花蓮巷口的木工小店擺了幾塊邊角料，同行者拿起一塊在掌心比了比",
      "花蓮街上的明信片攤還有最後一張手繪山景，同行者拿不定主意該寄給誰"
    ],
    "墾丁":[
      "墾丁的風把路邊風車吹得各轉各的，同行者試著用手擋出一片安靜",
      "墾丁沙灘退潮後露出一串細小足跡，同行者蹲下來想找出牠往哪裡去了",
      "墾丁大街的小店正在替一杯新飲料徵名字，同行者先想了一個連自己都笑場的",
      "墾丁的海岬上，同行者想等一艘船恰好從兩塊礁石之間穿過",
      "墾丁的路牌指向兩條不同的小徑，同行者發現其中一條有手寫的觀景提示",
      "墾丁海邊的沙堡只差一道門，同行者在旁邊比畫起一個很不實用的設計",
      "墾丁街口傳來幾下試音，同行者在找藏在店家後方的那個聲音",
      "墾丁海灘有人放起造型奇怪的風箏，同行者想等它飛穩再猜是什麼"
    ],
    "環島旅行":[
      "環島途中剛要休息，同行者發現沿途蓋的紀念章少了中間一格",
      "環島路上一張手繪地圖多畫了一條小路，同行者把它跟眼前的路牌反覆對照",
      "環島途中休息時，同行者打算用一段現場聲音替這一站取名",
      "環島經過一個小鎮，同行者發現兩家相隔幾步的店都自稱創始店",
      "環島沿途的照片有一張意外入鏡的細節，同行者翻回前幾張想確認一件事",
      "環島途中到了看得到遠山的休息站，同行者想替下一段路挑一首很不一樣的歌",
      "環島途中一個不起眼的路口掛起活動布條，同行者想弄明白這個地方才有的習俗",
      "環島停靠的小站有本旅人留言簿，同行者讀到半頁忽然拿起了筆"
    ]
  }));
  const other=[
    "讓同行者注意到此地一件用途不明的小東西，動手試著弄懂它",
    "讓此地一個不尋常的聲音打斷同行者原本正在忙的事",
    "從這裡剛好能做的一件小事開始，讓同行者想用自己發明的規則試一次",
    "讓同行者發現這個地方有一處和想像中完全不同，臨時改變原本的主意",
    "讓同行者在此地找到一個有趣的視角，想讓妳也能看見那個細節",
    "從這個地方短暫才會出現的一個現象開場，讓同行者試著把它留下來",
    "讓同行者想實踐一件只有在這裡才好做的小事，卻發現自己忘了一個步驟",
    "從一個只有來過這裡才會懂的小誤會開場，讓同行者有機會自圓其說"
  ];
  const motives=[
    "讓他認真嘗試一件不太拿手的事，留給妳介入或旁觀的空間",
    "從彼此可能不同的喜好，發展出一個能一起試試看的主意",
    "讓同行者一開始有個小打算，後來發現現場有比原計畫更有趣的事",
    "用一個無傷大雅的玩笑試探默契，發展由妳接不接這個梗決定",
    "讓一個平常不太顯眼的習慣派上用場，慢慢帶出他在意的事",
    "讓現場一個細節勾起同行者自己的小故事，等妳決定要不要追問",
    "從同行者一個沒做完的小動作，帶出兩種都合理的下一步",
    "讓同行者臨時想到一件可以一起完成的小事，先做他能做的部分"
  ];
  const key=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/\s+/gu,"");
  const events=place=>places.get(key(place))||other;
  const valid=(v,place)=>v?.version===1&&Number.isInteger(v.event)&&events(place)[v.event]&&
    Number.isInteger(v.motive)&&!!motives[v.motive];
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  function choose(place,used) {
    const recent=used.filter(v=>valid(v,place));
    const candidates=events(place).map((_,i)=>i);
    const last=recent.map(row=>row.event);
    const unused=candidates.filter(i=>!last.includes(i));
    // Once every event has appeared, shuffle the least recent ones instead
    // of turning the first shuffle into a permanent eight-visit loop.
    const event=pick(unused.length?unused:candidates.sort((a,b)=>last.indexOf(b)-last.indexOf(a)).slice(0,3));
    const choices=motives.map((_,i)=>i).filter(i=>i!==recent[0]?.motive);
    const fresh=choices.filter(i=>!recent.some(v=>v.event===event&&v.motive===i));
    return {version:1,event,motive:pick(fresh.length?fresh:choices)};
  }

  function direction(scene,route,entry) {
    const lines=[],start=!scene.turns.length;
    if(start){
      lines.push("〔另一次全新的約會〕上次來過也要換一件事發生。保留彼此的熟悉程度和共同回憶，這次的起因、互動與接下來的選擇要不同。");
      if(valid(route,scene.place))lines.push("這次的起因是「"+events(scene.place)[route.event]+"」。依照地點、年代和人設另寫具體過程，讓它影響接下來的選擇，別照抄提示。");
    }else{
      lines.push("〔這次約會的續篇〕以這次已寫出的經過為準，先回應妳最新的行動，寫出它造成的後果，再讓眼前的事往前走。別重演開場或搬回上次來這裡的劇情。若妳改變方向就跟著妳走。");
      if(scene.turns.length>12){
        const older=scene.turns.slice(0,-12);
        const opening=older.find(t=>t.role==="assistant")?.content||"";
        const actions=older.filter(t=>t.role==="user").slice(-3).map(t=>String(t.content).slice(0,140));
        const notes=Array.isArray(scene.memoryNotes)?scene.memoryNotes.slice(0,-6).slice(-4):[];
        lines.push("這次較早的經過，僅供銜接，已經發生過："+JSON.stringify({opening:opening.slice(0,220),actions,events:notes.map(t=>String(t).slice(0,110))}));
      }
    }
    if(valid(route,scene.place))lines.push("本次互動的靈感："+motives[route.motive]+"。只在合適時呼應，已完成或被拒絕就放下，別重複安排。");
    lines.push("只寫實際發生的內容，勿把構思當成玩家行動或已發生的記憶。");
    if(entry)lines.push("妳此刻的話或動作："+entry);
    return lines.join("\n");
  }
  const clean=text=>key(text).replace(/[\p{P}\p{S}]/gu,"").slice(0,2400);
  function similar(a,b,source) {
    if(!a||!b)return false;
    if(a===b)return true;
    const size=Math.min(a.length,b.length);
    if(size<45)return false;
    if(a.slice(0,70)===b.slice(0,70))return true;
    // Compare runs of Chinese characters. Punctuation changes, a new first
    // sentence or an appended paragraph should not hide a copied scene.
    const grams=s=>{
      const g=new Set();
      for(let i=0;i<s.length-2;i++)g.add(s.slice(i,i+3));
      return g;
    };
    const x=source.grams??=grams(a),y=grams(b);
    let overlap=0;
    for(const g of x)if(y.has(g))overlap++;
    return overlap>=.68*Math.min(x.size,y.size);
  }
  function prepare(scene,ids,history,participants) {
    const roster=[...ids].sort().join("|");
    // readDateHistoryRecords already enforces active phone, story and reset.
    // Only the exact cast can supply previous passages for local comparison.
    const past=history.filter(r=>r.key===scene.key&&r.roleOwner===scene.roleOwner&&
      key(r.place)===key(scene.place)&&r.archiveId!==scene.archiveId);
    const used=past.map(r=>r.storyRoute);
    let route=valid(scene.storyRoute,scene.place)?scene.storyRoute:null;
    if(!scene.turns.length&&!route)route=choose(scene.place,used);
    const same=past.filter(r=>participants(r).slice().sort().join("|")===roster);
    const passages=rows=>rows.filter(t=>t?.role==="assistant").map(t=>t.content);
    const previous=new Set(passages(scene.turns.slice(-12)));
    for(const r of same.slice(0,12)){
      const turns=passages(r.turns);
      const current=Math.floor(scene.turns.length/2);
      // Include the corresponding section of a long replay, too.
      for(const text of [...turns.slice(0,3),...turns.slice(current,current+2),...turns.slice(-5)])previous.add(text);
    }
    return {
      get route(){return route},
      direction:entry=>direction(scene,route,entry),
      repeated(text){
        const value=clean(text),source={};
        for(const row of previous)if(similar(value,clean(row),source))return true;
        return false;
      },
      change(){
        if(!scene.turns.length)route=choose(scene.place,[route,...used]);
      }
    };
  }
  globalThis.DateStory={prepare};
})();
