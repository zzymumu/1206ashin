// Used by the phone and the scheduled Worker. All dates refer to the player's calendar.
(function () {
  "use strict";
  const hero = "chen";
  const corpus = globalThis.LINE_PROACTIVE_CORPUS[hero];
  const minute = 60000, dayMs = 86400000;
  const formatters = new Map();
  function formatter(zone) {
    if (formatters.has(zone)) return formatters.get(zone);
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year:"numeric", month:"2-digit", day:"2-digit",
      hour:"2-digit", minute:"2-digit", hourCycle:"h23"
    });
    if (formatters.size >= 32) formatters.clear();
    formatters.set(zone,format);
    return format;
  }
  function clock(zone, time) {
    const parts = {};
    for (const {type,value} of formatter(zone).formatToParts(time)) {
      if (type !== "literal") parts[type] = Number(value);
    }
    return {
      day: Date.UTC(parts.year,parts.month-1,parts.day)/dayMs,
      minutes: (parts.hour%24)*60+parts.minute
    };
  }
  function timestamp(zone,day,minutes) {
    // Re-evaluate the offset on the target date, including DST changes and fractional hours.
    const target = day*dayMs + minutes*minute;
    let at = target;
    for (let n=0;n<3;n++) {
      const wall = clock(zone,at);
      const delta = target - (wall.day*dayMs + wall.minutes*minute);
      if (delta===0) return at;
      at += delta;
    }
    return 0;
  }
  function hash(text) {
    let value=2166136261;
    for (let i=0;i<text.length;i++) value=Math.imul(value^text.charCodeAt(i),16777619);
    value^=value>>>16;
    return value>>>0;
  }
  // Keep the five existing IDs. Midnight closes the previous evening (slot 5),
  // so a saved 21:00 delivery still sorts before 00:00 and the next 08:00.
  const goodnightSlot=5;
  function deliveryDay(key) {
    return Math.floor(key/10)+(key%10===goodnightSlot?1:0);
  }
  function times(_cfg,day,seed) {
    const key = hero+"/"+seed+"/"+day;
    return [480,720,870+hash("a"+key)%61,1065+hash("b"+key)%61,1260,1440];
  }
  function next(cfg,seed,from,after=0) {
    if (!cfg.enabled) return null;
    const today=clock(cfg.zone,from);
    const first=today.minutes===0?today.day-1:today.day;
    for (let day=first;day<=today.day+2;day++) {
      const list=times(cfg,day,seed);
      for (let i=day<today.day?goodnightSlot:0;i<list.length;i++) {
        const key=day*10+i, m=list[i];
        if (key<=after || (day===today.day && m<today.minutes)) continue;
        const at=timestamp(cfg.zone,day,m);
        if (at && at>=from) return {key,at};
      }
    }
    return null;
  }
  function expires(_cfg,at) {
    return at+30*minute;
  }
  const stages = {
    new:["all"], friends:["all","friends"], close:["all","friends","close"],
    romantic:["all","friends","close","romantic"],
    dating:["all","friends","close","romantic","dating"],
    conflict:["all","conflict"], reunion:["all","friends","reunion"]
  };
  const periods=["morning","lunch","afternoon","dusk","night","goodnight"];
  const byId=new Map(corpus.map(item=>[item.id,item]));
  const pools=new Map();
  function eligible(stage){
    if(!pools.has(stage))pools.set(stage,corpus.filter(item=>item.stages.some(tag=>stages[stage].includes(tag))));
    return pools.get(stage);
  }
  // Hints consist of a local-day slot number and IDs from this character's approved lines.
  // Previously saved topic lists have no date. Ignore them rather than resurrecting an old topic.
  function scopedFocus(stage,values){
    const valid=new Set(eligible(stage).filter(x=>x.category.startsWith("reply-")).map(x=>x.id));
    return [...new Set((Array.isArray(values)?values:[]).slice(0,48).filter(value=>{
      if(typeof value!=="string" || !/^\d{5,7}[0-4]:[a-z0-9-]{1,40}$/.test(value))return false;
      const id=value.split(":")[1];
      return id==="busy"||valid.has(id);
    }))];
  }
  function normalize(input) {
    if (!input || typeof input.enabled!=="boolean") throw Error("Missing delivery preference");
    if (!input.enabled) return {enabled:false};
    if (typeof input.zone!=="string" || !input.zone || input.zone.length>80) throw Error("Missing time zone");
    formatter(input.zone);
    const stage=typeof input.stage==="string"&&Object.hasOwn(stages,input.stage)?String(input.stage):"new";
    const focus=scopedFocus(stage,input.focus);
    const clean=(s,n)=>String(s||"").replace(/[\x00-\x1f]/g,"").trim().slice(0,n);
    const icon=clean(input.icon,500);
    return {
      enabled:true,zone:input.zone,
      storyId:hero==="chen"?clean(input.storyId,80)||"default":"",
      title:clean(input.title,48)||"陳信宏",
      icon:icon.startsWith("/1206ashin/") ? icon : "",
      // Legacy clients cannot reliably report a reply, so require a scoped phone.
      followScope:typeof input.followScope==="string"&&/^[a-f0-9]{32}$/.test(input.followScope)?input.followScope:"",
      followClosed:Number.isSafeInteger(input.followClosed)&&input.followClosed>0?input.followClosed:0,
      stage,focus
    };
  }
  const question=text=>/[?？]|(?:是不是|為什麼|要不要|怎麼|誰|有沒有|幾點|在哪|什麼|有空沒|哪裡|給我抄|什麼啊|要多冰)|(?:嗎|沒|呢|咧|好不好|幹嘛|哪家|哪一個|忙喔|會不會|睡飽沒|吃了沒|忙完沒|幾點|有空嗎|好嗎|哪天|睡沒|幹嘛啊|在不在)[啊呀呢喔餒啦妳～ !！]*$/.test(text);
  const emoji=text=>/\p{Extended_Pictographic}|▽|ᵔ/u.test(text);
  // Positions in subjectPatterns. Don't count several versions of "miss you"
  // or "give me a hug" as unrelated just because the sentences are different.
  const warm=(1<<0)|(1<<1)|(1<<3), reconnect=1<<2, meal=1<<4;
  const opener=text=>text.replace(/^(早安|早啊|晚安|午安)[，～ 喔啦]*/,"").replace(/^(?:剛剛|剛才|剛)/,"剛才 ").slice(0,3);
  // Compare the idea behind a line as well as its exact words. Keep this static on
  // both clients so a scheduled notification makes the same choice as the open app.
  const subjectPatterns=[
    /想妳|想我|想念|想見妳|想見我|想到妳|有想妳|愛妳|喜歡妳/,
    /抱|靠一|靠著|靠過來|親一|親妳|黏|牽|撒嬌|哄|啵/,
    /找妳|來鬧妳|吵妳|陪我|聊天|跟妳講|講兩句|講話|有空|聽妳/,
    /寶貝|女朋友|男朋友/,
    /餓|吃飯|便當|晚餐|午餐|麵|雞|鮮奶|豆花|熱炒|飯糰|蛋餅|點菜|鹽酥|小菜|鍋|夜市|水餃|午休|甜點|布丁|餐廳/,
    /賴床|再睡|睡覺|睏|眼睛|被窩|夢|棉被|鬧鐘|睡著|爬起來/,
    /吉他|音箱|琴|導線|彈|換弦|調音|背帶|拍子|錄音/,
    /打球|球場|籃|投球|投個|三分|球賽|犯規|投幾顆|進三顆/,
    /漫畫|畫|筆|紙|字|書店|翻頁/,/歌|哼|唱|旋律|副歌|音樂|和弦/,
    /電影/,/貓|狗|柴犬/,/娃娃|爪子/,/拍照|拍到|拍人|拍妳|路燈|招牌|天色|夕陽/,
    /收工|下班|忙完|休息/,/咖啡|飲料|奶茶|喝的/
  ];
  function info(item){
    const text=item.text;
    return {
      mask:subjectPatterns.reduce((m,re,i)=>re.test(text)?m|(1<<i):m,0),
      start:opener(text),
      end:text.replace(/[， ～?!？！]+/g,"").slice(-3),
      cut:text.length<=7?0:text.length<=14?1:2,
      question:question(text),emoji:emoji(text)
    };
  }
  const detail=new Map(corpus.map(item=>[item,info(item)]));
  const historySize=90;
  function record(recent,item){
    return recent.concat(item.id).slice(-historySize);
  }
  function pick(cfg,seed,key,recent=[]){
    const index=key%10, day=Math.floor(key/10), period=periods[index];
    const salt=hero+"/"+seed+"/"+key;
    const code=hash(cfg.storyId||"default").toString(36);
    const pool=eligible(cfg.stage);
    const old=[],today=[];
    for(const token of recent.slice(-historySize)){
      const [name,when,story]=String(token).split("."),item=byId.get(name);
      if(!item)continue;
      old.push(item);
      if(story===code&&Math.floor(Number(when)/10)===day&&Number(when)<key)today.push(item);
    }
    const seen=new Set(old), last=old.slice(-3).reverse().map(x=>detail.get(x));
    const asked=last[0]?.question;
    const personalChat=["close","romantic","dating"].includes(cfg.stage);
    const lastTwo=today.slice(-2);
    const reconnectNow=personalChat&&lastTwo.length===2&&lastTwo.every(x=>
      !detail.get(x).question&&!/[妳你]|一起|陪我|寶貝|女朋友|男朋友/.test(x.text));
    const questionsToday=today.filter(x=>detail.get(x).question).length;
    const personalToday=today.filter(x=>detail.get(x).mask&warm).length;
    const focus=index===goodnightSlot?[]:(cfg.focus||[]).filter(id=>id.startsWith(key+":")).map(id=>id.split(":")[1]);
    let busy=focus.includes("busy");
    const sameSlot=old.filter(x=>x.category===period).slice(-3).map(x=>detail.get(x));
    const draw=(list,purpose)=>list[hash(salt+"/"+purpose)%list.length];
    function varied(candidates){
      if(!candidates.length)return null;
      let options=candidates.filter(item=>!seen.has(item));
      if(!options.length){
        const oldest=candidates.slice().sort((a,b)=>old.lastIndexOf(a)-old.lastIndexOf(b));
        options=oldest.slice(0,Math.max(1,Math.floor(oldest.length/3)));
      }
      let best=Infinity,choices=[];
      for(const item of options){
        const note=detail.get(item);
        let cost=0;
        if(note.question&&(asked||busy||questionsToday>=2))cost+=35;
        if((note.mask&warm)&&personalToday>=2)cost+=14;
        if(sameSlot.some(x=>x.start===note.start||x.end===note.end))cost+=6;
        if(sameSlot.at(-1)?.mask&note.mask&~meal)cost+=2;
        for(const [n,prev] of last.entries()){
          const shared=note.mask&prev.mask;
          if(shared)cost+=(3-n)*((shared&(warm|reconnect))?5:2);
          if(prev.start===note.start||prev.end===note.end)cost+=8;
          if(n===0&&prev.cut===note.cut)cost++;
          if(note.emoji&&prev.emoji)cost+=5;
          if(note.question&&prev.question)cost+=3;
        }
        if(cost<best){best=cost;choices=[]}
        if(cost===best)choices.push(item);
      }
      return draw(choices,"line");
    }
    let chosen;
    const replies=pool.filter(item=>focus.includes(item.id)&&item.category.startsWith("reply-"));
    if(replies.length){
      // A recurring cue (e.g. lunch every day) should not sound like a canned reply.
      const recentCue=/^reply-(earlyMeal|lunchDone|dinnerDone|offWork|meeting|home|cat|dog|music|drawing|travel|cute|handsome|tease|claw|milkTea|hotPot|sing|guitar|hug|affection|breakfast)$/.test(replies[0].category)
        && old.slice(-7).some(prev=>prev.category===replies[0].category);
      const fresh=replies.filter(item=>!old.slice(-10).some(prev=>prev.text===item.text));
      const gentle=fresh.filter(x=>!question(x.text));
      const options=asked||questionsToday>=2?gentle:fresh;
      if(options.length&&!recentCue)chosen=varied(options);
      if(!chosen)busy=true;
    }
    // Continue a short anecdote only after a confirmed preceding slot from this story today.
    const [prior,slot,story]=String(recent.at(-1)||"").split(".");
    const lastItem=byId.get(prior);
    if(!chosen && !busy && index!==goodnightSlot && Number(slot)===key-1 && code===story && lastItem?.category.startsWith("open-")){
      chosen=pool.find(item=>item.category==="end-"+prior);
    }
    if(!chosen&&!busy&&!reconnectNow && !["new","conflict","reunion"].includes(cfg.stage)){
      const thread=hash(hero+seed+"/"+day+"/thread")%10;
      if(thread===index && index>=1 && index<=3){
        const openings=pool.filter(x=>x.category==="open-"+index&&!seen.has(x));
        if(openings.length)chosen=varied(openings);
      }
    }
    if(!chosen){
      const available=pool.filter(item=>item.category===period);
      const fresh=available.filter(x=>!seen.has(x));
      const all=fresh.length?fresh:available;
      const specific=all.filter(x=>x.stages.includes(cfg.stage));
      const affectionate=all.filter(x=>x.stages.includes("romantic")||x.stages.includes("dating"));
      const personal=cfg.stage==="dating"?affectionate:specific;
      const delicate=cfg.stage==="reunion"||cfg.stage==="conflict";
      const alreadyPersonal=today.filter(x=>x.stages.includes(cfg.stage)).length;
      const drawPersonal=delicate
        ? (index===goodnightSlot || index===(hash(seed+hero+day+"/near")%2?4:2)) && !alreadyPersonal
        : hash(salt+"/personal")%100<(index>=4?80:38);
      const base=all.filter(x=>!personal.includes(x));
      let prefer=drawPersonal&&personal.length?personal:base.length?base:all;
      const repeated=(last[0]?.mask&warm)||personalToday>=2;
      if(repeated){
        const lighter=all.filter(x=>!(detail.get(x).mask&warm)
          &&(!delicate||drawPersonal||!x.stages.includes(cfg.stage)));
        if(lighter.length)prefer=lighter;
      }
      // Don't spend several slots in a row narrating unrelated errands.
      if(reconnectNow&&!busy){
        const together=all.filter(x=>/妳|一起|陪我|寶貝|女朋友|男朋友/.test(x.text)
          &&(!repeated||!(detail.get(x).mask&warm))&&!detail.get(x).question);
        if(together.length)prefer=together;
      }
      if(busy){
        const soft=available.filter(x=>!question(x.text)&&!/醒|剛睡|睡了|早安|在忙|在幹嘛|還沒睡|有空|忙完|下班|理我|吃飯了|記得吃|要吃|吃飽一點/.test(x.text));
        const passive=soft.filter(x=>!/[你妳]|來找我|陪我|約人|給我|一起去/.test(x.text));
        if(passive.length)prefer=passive;
        else if(soft.length)prefer=soft;
      }
      const noMoreQuestions=busy||asked||questionsToday>=2;
      const selectable=noMoreQuestions?prefer.filter(x=>!question(x.text)):prefer;
      const quiet=available.filter(x=>!question(x.text));
      chosen=varied(selectable.length?selectable:noMoreQuestions&&quiet.length?quiet:prefer);
    }
    const id=chosen.id+"."+key+"."+code;
    return {id,text:chosen.text};
  }
  // Only delivered conversation slots may start a timer. A follow-up never
  // enters pick()/record(), advances the calendar or becomes another parent.
  const followDelay=30*minute, followWindow=15*minute;
  function followFor(cfg,key,now,item){
    if(!cfg.enabled||!cfg.followScope||!Number.isInteger(key)||key<=(cfg.followClosed||0)||key%10>=goodnightSlot)return null;
    const source=item.id.split(".")[0];
    if(!byId.has(source))return null;
    return {key,scope:cfg.followScope,source,at:now+followDelay};
  }
  function followActive(cfg,job,now){
    return !!(job && cfg.enabled && cfg.followScope && job.scope===cfg.followScope &&
      Number.isInteger(job.key) && job.key>(cfg.followClosed||0) && job.key%10<goodnightSlot &&
      byId.has(job.source) && now<job.at+followWindow && deliveryDay(job.key)===clock(cfg.zone,now).day);
  }
  // Test pushes and read receipts are not replies. Any kind of outgoing
  // private bubble counts, including a sticker, a photo or a send in flight.
  function followParent(messages,scope){
    for(let i=messages.length-1;i>=0;i--){
      const m=messages[i];
      if(!m||m.proactiveTest)continue;
      if(m.role==="user"||m.role==="assistant"){
        if(m.role==="assistant" && m.dailyFollow && m.dailyFollow.scope===scope &&
           m.id==="push-daily-"+m.dailyFollow.key+"-0")return m;
        break;
      }
    }
    return null;
  }
  function followText(cfg,seed,job){
    const source=byId.get(job.source), text=source.text;
    const category=source.category;
    const slot=job.key%10;
    // Rotate the same topic across days. These lines are local, never a model request.
    const choose=lines=>{
      const options=lines.filter(line=>line!==text);
      const first=hash(hero+"/"+seed+"/"+cfg.followScope)+Math.floor(job.key/10);
      return options[(first+slot)%options.length];
    };
    const gentle=cfg.stage==="conflict"||cfg.stage==="reunion"||
      cfg.focus?.includes(job.key+":busy")||/^reply-(examMorning|workLate|meeting|low|tired|poorSleep)$/.test(category);
    const intimate=cfg.stage==="dating"||cfg.stage==="romantic";
    if(gentle)return choose(["還好嗎？我在這裡喔","有沒有空休息一下了呢","還在忙嗎？慢慢來就好","現在方便說說話嗎？晚一點也沒關係","今天還順利嗎？有空再跟我說"]);
    if(/想妳|想我|想見|抱|親妳|黏|寶貝/.test(text)&&intimate)
      return choose(["那妳呢？有沒有也偷偷想我一下","可以先預約妳等一下的抱抱嗎","想念又多了一點，妳那邊呢","妳現在方便讓我撒個嬌嗎 🥺"]);
    if(/貓|狗|柴犬/.test(text))return choose(["如果妳遇到牠，會叫牠什麼呀","妳也會不小心跟牠說起話來嗎","妳比較喜歡貓咪還是狗狗呢"]);
    if(/聲音|講電話|聽妳叫/.test(text))
      return choose(["可以跟妳借一句語音嗎","可以打給妳一下下嗎？想聽妳說話","現在方便講電話嗎？我有點想聽妳笑"]);
    if(/電影|看戲/.test(text))return choose(["那妳有沒有一部看幾次都不膩的電影","如果一起看，妳會挑哪一部呀","妳看電影也會等到字幕跑完嗎"]);
    if(/書店|漫畫|看書|翻頁/.test(text))return choose(["如果去逛書店，妳會先跑去哪一區","妳有沒有一本翻到快散掉還是很喜歡的書","換妳推薦一本給我好不好"]);
    if(/唱|旋律|副歌|音樂|寫歌|哼|首歌|聽歌/.test(text))
      return choose(["換妳點歌好不好？今天想聽哪一首","如果現在唱給妳聽，妳會跟著唱嗎","妳今天腦袋裡在播哪一首歌呀","有沒有哪一句歌詞，妳一聽就會想起某一天"]);
    if(/畫|塗鴉|鉛筆|草稿/.test(text))
      return choose(["可以請妳當一下我的模特兒嗎","妳要不要也畫一筆？我來接下一筆","如果換妳畫，會先畫什麼呀","要不要猜猜我最常在紙角畫什麼"]);
    if(/吃|飯|早餐|午餐|晚餐|麵|餓|便當|蛋餅|豆花|火鍋|小籠|水餃|辣油|鹽酥雞|甜點|燒餅|蘿蔔糕/.test(text))
      return choose(["如果一起去吃，妳會分我一口嗎","妳有沒有一家很想帶我去吃的店","要不要留一點胃的位置給甜點呀","欸，妳最喜歡跟人分著吃什麼","下次換妳帶路好不好？我負責吃"]);
    if(/咖啡|喝|飲料|奶茶/.test(text))
      return choose(["妳那杯想喝什麼呀","下次可以請妳幫我選一杯嗎","如果點一樣的，妳會選幾分糖"]);
    if(slot===0&&/起來|鬧鐘|起床|被子|賴床|棉被|再躺|醒|五分鐘/.test(text))
      return choose(["妳也還捨不得離開棉被嗎","欸，妳的五分鐘也會自己變成半小時嗎","妳今天是被鬧鐘叫醒的，還是自己醒的呀","早安有時差，妳那邊起床了嗎","要不要我再小小聲叫妳一下"]);
    if(slot===0)return choose(["今天有什麼值得期待的小事嗎","妳今天的第一首歌想聽什麼","妳那邊的天空是什麼顏色呀","出門了嗎？我想看看妳那邊的早晨","今天有睡飽一點嗎","今天要去哪裡呀","妳是一下就能起床的那種人嗎","今天的早晨過得還好嗎"]);
    if(slot===1)return choose(["午休可以分一點點給我嗎","下午有沒有空偷個懶呀","要不要一起放空五分鐘","中午有時間休息一下嗎","還有幾分鐘可以聊天呀","妳下午的行程也很滿嗎"]);
    if(slot===4)return choose(["今天過得好嗎？想聽妳說","現在方便聊一下嗎","這麼晚了，妳還在外面嗎","今天有沒有什麼讓妳笑出來的事","要不要一起聽首歌再去忙","忙完了嗎？我還醒著喔","今天有好好休息一下嗎","可以借我一點點今晚的時間嗎"]);
    if(intimate)return choose(["等一下可以讓我聽聽妳的聲音嗎","妳現在有空想我一下嗎","可以預約妳忙完以後的五分鐘嗎","我可以再黏妳一下下嗎","什麼時候可以見到妳呀"]);
    return choose(["妳那邊呢？在忙些什麼呀","這個時候找妳會不會剛好打擾到妳","忙完了嗎？想跟妳聊聊天","欸，現在方便說說話嗎","要不要一起休息個三分鐘","今天還順利嗎","換妳說了，妳那邊有什麼新鮮事","等一下有空嗎","妳在做什麼呢？突然有點好奇"]);
  }
  globalThis.LINE_DAILY=Object.freeze({hero,clock,goodnightSlot,deliveryDay,times,next,expires,normalize,pick,record,historySize,
    followDelay,followWindow,followFor,followActive,followParent,followText});
})();
