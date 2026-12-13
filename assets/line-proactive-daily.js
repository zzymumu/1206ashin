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
  function quiet(cfg,m) {
    const {start,end}=cfg;
    return start<end ? m>=start && m<end : start>end && (m>=start || m<end);
  }
  function times(cfg,day,seed) {
    // Do not re-roll the two flexible slots when a player chats or changes stories.
    const key = hero+"/"+seed+"/"+day;
    const times = [480,720,870+hash("a"+key)%61,1065+hash("b"+key)%61,1260];
    const latest = [660,810,990,1185,1379];
    return times.map((m,i)=>{
      if (!quiet(cfg,m)) return m;
      // A quiet morning may start later. Never pile missed greetings up at wake-up.
      return cfg.end>m && cfg.end<=latest[i] ? cfg.end : -1;
    });
  }
  function next(cfg,seed,from,after=0) {
    if (!cfg.enabled) return null;
    const today=clock(cfg.zone,from);
    for (let day=today.day;day<=today.day+2;day++) {
      const list=times(cfg,day,seed);
      for (let i=0;i<list.length;i++) {
        const key=day*10+i, m=list[i];
        if (m<0 || key<=after || (day===today.day && m<today.minutes)) continue;
        const at=timestamp(cfg.zone,day,m);
        if (at && at>=from) return {key,at};
      }
    }
    return null;
  }
  function expires(cfg,at) {
    const m=clock(cfg.zone,at).minutes;
    const left=cfg.start===cfg.end ? 30 : (cfg.start-m+1440)%1440;
    return at+Math.min(30,left)*minute;
  }
  const stages = {
    new:["all"], friends:["all","friends"], close:["all","friends","close"],
    romantic:["all","friends","close","romantic"],
    dating:["all","friends","close","romantic","dating"],
    conflict:["all","conflict"], reunion:["all","friends","reunion"]
  };
  const periods=["morning","lunch","afternoon","dusk","night"];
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
    for (const m of [input.start,input.end]) {
      if (!Number.isInteger(m)||m<0||m>=1440) throw Error("Invalid quiet hours");
    }
    const stage=typeof input.stage==="string"&&Object.hasOwn(stages,input.stage)?String(input.stage):"new";
    const focus=scopedFocus(stage,input.focus);
    const clean=(s,n)=>String(s||"").replace(/[\x00-\x1f]/g,"").trim().slice(0,n);
    const icon=clean(input.icon,500);
    return {
      enabled:true,zone:input.zone,start:input.start,end:input.end,
      storyId:hero==="chen"?clean(input.storyId,80)||"default":"",
      title:clean(input.title,48)||"陳信宏",
      icon:icon.startsWith("/1206ashin/") ? icon : "",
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
    const focus=(cfg.focus||[]).filter(id=>id.startsWith(key+":")).map(id=>id.split(":")[1]);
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
    if(!chosen && !busy && Number(slot)===key-1 && code===story && lastItem?.category.startsWith("open-")){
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
        ? index===(hash(seed+hero+day+"/near")%2?4:2) && !alreadyPersonal
        : hash(salt+"/personal")%100<(index===4?80:38);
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
  globalThis.LINE_DAILY=Object.freeze({hero,clock,quiet,times,next,expires,normalize,pick,record,historySize});
})();
