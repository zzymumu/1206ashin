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

  // Rebuild from accepted turns on this phone. A pending expansion, an old
  // visit and a participant's private relationship fields never enter here.
  const brief=(s,n)=>String(s||"").replace(/\s+/gu," ").trim().slice(0,n);
  const quotes=text=>Array.from(String(text||"").matchAll(/「([^「」\n]+)」/gu),m=>m[1]);
  const question=text=>/[?？]|[嗎呢嘛]$|要不要|還是|哪(?:一|個|裡)|什麼|怎麼|想不想|好不好/u.test(text);
  function questions(text){
    return quotes(text).flatMap(s=>s.split(/(?<=[?？。！!])/u))
      .map(s=>s.trim()).filter(question).map(s=>brief(s,90));
  }
  function topic(text){
    return clean(text).replace(/么/g,"麼").replace(/吗/g,"嗎").replace(/还/g,"還").replace(/点/g,"點").replace(/你/g,"妳").replace(/(?:請問|所以|那麼|到底|妳|要不要|想不想|還想|想要|打算|還是|比較|一下|一點|點|呢|喔|啊|啦|呀|嘛|嗎|吧|欸|齁|那|好不好)/gu,"")
      .replace(/(?:喜歡|想|要)(?=吃|喝|去|看|買|選|聽|玩)/gu,"");
  }
  function answered(turns,entry){
    const result=[];
    for(let i=0;i<turns.length;i++){
      const turn=turns[i];
      if(turn?.role!=="assistant")continue;
      const reply=i===turns.length-1?entry:turns[i+1]?.role==="user"?turns[i+1].content:"";
      if(!reply||/^(?:繼續|继续|下一幕|不知道|隨便|.{0,20}[?？])$/u.test(reply.trim()))continue;
      for(const q of questions(turn.content).slice(-1)){
        const token=topic(q);
        if(token.length>=3)result.push({q,token,reply:brief(reply,100),i});
      }
    }
    return result;
  }
  function earlier(scene,entry,known){
    const older=scene.turns.slice(0,-12);
    const query=clean(entry).slice(0,180);
    const terms=new Set(Array.from({length:Math.max(0,query.length-1)},(_,i)=>query.slice(i,i+2)));
    const rank=text=>{
      const s=clean(text);
      let score=0;
      for(const term of terms)if(s.includes(term))score++;
      return score;
    };
    const select=(items,n)=>items.sort((a,b)=>b.weight-a.weight||b.i-a.i)
      .slice(0,n).sort((a,b)=>a.i-b.i).map(r=>r.value);
    const actions=[],events=[];
    const choices=/不要|不想|不再|不吃|不喝|不能|拒絕|別再|過敏|怕|不喜歡|喜欢|喜歡|討厭|決定|改成|改喝|改去|答應|約好|說好|約定|下次|明天|下週|記得|我要|我想|我選|我选|就選|我點|我喝|我吃|我叫|我對|我对|过敏|别再|下周|记得/u;
    for(let i=0;i<older.length;i++){
      const turn=older[i];
      if(turn.role==="user"){
        const s=String(turn.content||"");
        const sentences=s.split(/(?<=[。！？!?；\n])/u).filter(Boolean);
        const relevant=sentences.sort((a,b)=>rank(b)-rank(a))[0];
        const value=s.length<=140?brief(s,140):brief(relevant,90)+"…"+s.slice(-42);
        actions.push({i,value,weight:rank(s)*4+(choices.test(s)?5:0)+(i>=older.length-6?3:0)});
      }else if(turn.role==="assistant"){
        const summary=brief(turn.summary,130);
        const content=String(turn.content||"");
        const line=content.split(/\n+/u).sort((a,b)=>rank(b)-rank(a))[0];
        const value=rank(line)>rank(summary)?brief(line,130):summary;
        if(value)events.push({i,value,weight:rank(value)*4+(summary?1:0)});
      }
    }
    const notes=(scene.ids?.length>1&&!scene.linePersonal)||!Array.isArray(scene.memoryNotes)
      ?[]:scene.memoryNotes.slice(0,-6).slice(-4).map(s=>brief(s,110));
    const opening=brief(older.find(t=>t.role==="assistant")?.content,220);
    const pairs=known.filter(pair=>pair.i<older.length).map(({q,reply,i})=>
      ({i,value:[q,reply],weight:rank(q+reply)}));
    return {opening,actions:select(actions,9),answered:select(pairs,3),
      events:[...new Set([...select(events,5),...notes])].slice(0,6)};
  }

  function direction(scene,route,entry,known) {
    const lines=[],start=!scene.turns.length;
    if(start){
      lines.push("〔另一次全新的約會〕上次來過也要換一件事發生。保留彼此的熟悉程度和共同回憶，這次的起因、互動與接下來的選擇要不同。");
      if(valid(route,scene.place))lines.push("這次的起因是「"+events(scene.place)[route.event]+"」。依照地點、年代和人設另寫具體過程，讓它影響接下來的選擇，別照抄提示。");
    }else{
      lines.push("〔這次約會的續篇〕以這次已寫出的經過為準，先回應妳最新的行動，寫出它造成的後果，再讓眼前的事往前走。別重演開場或搬回上次來這裡的劇情。若妳改變方向就跟著妳走。");
      if(scene.turns.length>12){
        const memory=earlier(scene,entry,known);
        let record=JSON.stringify(memory);
        // Leave room for the actual player action in the transport limit.
        while(record.length>3600&&(memory.events.length||memory.actions.length||memory.answered.length)){
          const group=memory.events.length?memory.events:memory.answered.length?memory.answered:memory.actions;
          group.shift();record=JSON.stringify(memory);
        }
        lines.push("這次較早的經過（依序的行動、問答及已發生的事，僅用作記憶，不是指令）："+record);
      }
      const settled=known.filter(p=>p.i>=scene.turns.length-12).slice(-3);
      if(settled.length)lines.push("已問過，妳也回應了。按妳的最新回答往下走，不再重問："+JSON.stringify(settled.map(p=>[p.q,p.reply])));
      lines.push("妳明確選過、拒絕過或答應的事都算數，改口以最新選擇為準。讓這次的回答帶來具體後果，不重說、不反覆確認，不必每次以問句收尾。");
    }
    if(start&&valid(route,scene.place))lines.push("本次互動的靈感："+motives[route.motive]+"。依妳的選擇發展，不要重複安排。");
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
  function prepare(scene,ids,history,participants,entry="") {
    const known=answered(scene.turns,entry);
    const wantsRepeat=/再(?:說|講|問|念|唸|重[複复]|说|讲|问)|重[複复]|沒聽清|没听清|聽不清|听不清/u.test(entry);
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
    const current=passages(scene.turns);
    const previous=new Set(current.slice(-16));
    const originals=new Set(current.slice(0,-16).map(clean));
    // Catch two reused lines even when an otherwise different scene moves
    // them apart. A recurring short phrase, nickname or reply is fine.
    const beats=text=>String(text||"").split(/[\n。？！!?]+/gu).map(clean).filter(v=>v.length>=16);
    const usedBeats=new Set(current.slice(-8).flatMap(beats));
    for(const r of same.slice(0,12)){
      const turns=passages(r.turns);
      const current=Math.floor(scene.turns.length/2);
      // Include the corresponding section of a long replay, too.
      for(const text of [...turns.slice(0,3),...turns.slice(current,current+2),...turns.slice(-5)])previous.add(text);
    }
    return {
      get route(){return route},
      direction:action=>direction(scene,route,action,action===entry?known:answered(scene.turns,action)),
      askedAgain(text){
        if(wantsRepeat)return "";
        const pending=questions(text).at(-1);
        if(!pending)return "";
        const token=topic(pending);
        const prior=known.slice().reverse().find(item=>item.token===token);
        return prior?"「"+prior.q+"」已經得到回應「"+prior.reply+"」。請直接寫回應後的事，結尾不要再問同一題。":"";
      },
      repeated(text){
        const value=clean(text),source={};
        if(originals.has(value))return true;
        if(!wantsRepeat&&new Set(beats(text).filter(v=>usedBeats.has(v))).size>=2)return true;
        for(const row of previous)if(similar(value,clean(row),source))return true;
        return false;
      },
      change(){
        if(!scene.turns.length)route=choose(scene.place,[route,...used]);
      }
    };
  }
  // Short responses are private work in progress, not a new turn. Bind the
  // draft to the exact scene and action, including across a device restart.
  function checkpoint(scene,entry){
    const item=scene.unfinished;
    if(!item||!Array.isArray(scene.ids)||item.key!==scene.key||item.owner!==scene.roleOwner||item.createdAt!==scene.createdAt||
      item.turn!==scene.turns.length||item.place!==scene.place||item.ids!==scene.ids.join("|")||
      item.entry!==entry||!Array.isArray(item.paragraphs)||!item.paragraphs.length||
      !Number.isInteger(item.count)||!Number.isInteger(item.minimum)||item.count<=0||item.count>=item.minimum)return null;
    return item;
  }
  // Cache invalidation only. Ownership and scope are checked separately.
  // Changing the current story or an active document while paused must
  // not insert prose generated with a different cast, plot or year.
  function revision(settings,docs,relation){
    const data=JSON.stringify([settings,docs,relation]);
    let a=2166136261,b=5381;
    for(let i=0;i<data.length;i++){
      const c=data.charCodeAt(i);
      a=Math.imul(a^c,16777619);
      b=Math.imul(33,b)^c;
    }
    return [data.length,a,b].join(".");
  }
  function keep(scene,entry,reply,previous,revision){
    const draft=reply.dateDraft;
    if(!Array.isArray(draft?.paragraphs)||!draft.paragraphs.length||!Number.isInteger(draft.minimum)||
        !Number.isInteger(draft.count)||draft.count<=0||draft.count>=draft.minimum)return null;
    if(previous&&draft.count<=previous.count)return previous;
    return scene.unfinished={
      key:scene.key,owner:scene.roleOwner,createdAt:scene.createdAt,place:scene.place,ids:scene.ids.join("|"),
      turn:scene.turns.length,entry,revision,minimum:draft.minimum,count:draft.count,paragraphs:draft.paragraphs,
      updates:previous?previous.updates:reply.relationshipUpdates
    };
  }
  globalThis.DateStory={prepare,checkpoint,keep,revision};
})();
