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
    conflict:["all","friends","close","conflict"], reunion:["all","friends","close","reunion"]
  };
  const eligible = stage => corpus.filter(item=>item.stages.some(tag=>stages[stage].includes(tag)));
  // Only IDs from the local corpus are shared for topic matching. Never send chat history.
  function normalize(input) {
    if (!input || typeof input.enabled!=="boolean") throw Error("Missing delivery preference");
    if (!input.enabled) return {enabled:false};
    if (typeof input.zone!=="string" || !input.zone || input.zone.length>80) throw Error("Missing time zone");
    formatter(input.zone);
    for (const m of [input.start,input.end]) {
      if (!Number.isInteger(m)||m<0||m>=1440) throw Error("Invalid quiet hours");
    }
    const stage=typeof input.stage==="string"&&Object.hasOwn(stages,input.stage)?String(input.stage):"new";
    const focus=new Set(Array.isArray(input.focus)?input.focus:[]);
    const clean=(s,n)=>String(s||"").replace(/[\x00-\x1f]/g,"").trim().slice(0,n);
    const icon=clean(input.icon,500);
    return {
      enabled:true,zone:input.zone,start:input.start,end:input.end,
      storyId:hero==="chen"?clean(input.storyId,80)||"default":"",
      title:clean(input.title,48)||"陳信宏",
      icon:icon.startsWith("/1206ashin/") ? icon : "",
      stage,focus:eligible(stage).filter(item=>focus.has(item.id)).map(item=>item.id)
    };
  }
  const greetings = {
    "morning": [
      "早安呀，今天第一個醒來的是我的頭髮，每一根都站得好好的",
      "早，剛剛有一隻鳥在窗外唱到副歌了，我還在找眼鏡",
      "早安，棉被剛剛有挽留我一下，我很有禮貌地又陪了牠五分鐘",
      "早呀，今天的天空好像有人拿水彩輕輕刷過一遍",
      "早安，早餐店的奶茶跟我說牠想配蛋餅，我就答應了",
      "早欸，我剛剛夢到一段很好聽的旋律，醒來只記得很好聽",
      "早安，今天試著當一個早起的人，目前只有起，還沒有醒",
      "早啊，剛剛在紙上畫了一顆太陽，畫完怎麼看都像荷包蛋 🍳",
      "早安，妳醒了沒？我在跟鬧鐘談最後一次休戰",
      "早呀，今天想從一首輕輕的歌開始"
    ],
    "lunch": [
      "午安呀，現在是十二點，也是肚子很準時開始唱歌的時間",
      "午餐吃什麼呢？我剛剛很認真地把菜單從頭看到尾，又點了跟上次一樣的",
      "中午了，妳有去吃飯嗎？我剛剛連寫個字都寫成了麵",
      "午安，今天的便當裡有一顆很漂亮的蛋，我把它留到最後才吃",
      "午安呀，午休的午，也是五月天的五，這樣算不算有在工作",
      "十二點了，今天想吃一碗有很多很多蔥的麵，妳是加蔥派的嗎",
      "午安喔，我把筷子拿好了，午餐本人還在路上",
      "中午好，剛才邊吃飯邊想歌詞，差一點就把便當店的招牌寫進去了",
      "午安，妳有沒有發現，別人碗裡那一口好像都特別好吃",
      "午餐時間到，現在最難的選擇是要不要再多點一份甜的"
    ],
    "night": [
      "晚安呀，今天有一小段旋律一直跟著我，走到哪裡都甩不掉",
      "晚上好，剛剛在紙角畫了一隻貓，畫完才發現牠好像比我還睏",
      "先來跟妳說晚安，等一下又會不小心把一首歌聽成整張專輯",
      "剛才看到一朵很像鯨魚的雲，游著游著就不見了，晚上好呀",
      "晚安，今天有沒有哪一小段，是妳想偷偷按重播的",
      "晚上放了一首很久沒聽的歌，前奏才兩秒，整個人就跑回好久以前了",
      "晚安喔，今天寫到最後一行，旁邊還留了一小格給明天",
      "晚上安靜下來，才發現我剛才一直哼著同一句，盒盒盒",
      "晚安，今天想送妳一小段沒有歌詞的前奏，後面留給妳做夢",
      "欸，今天的月亮有點像畫歪的笑臉，妳那邊看得到嗎"
    ],
    "dating": {
      "morning": [
        "早安呀，眼睛還沒全開，想妳這件事倒是醒得很早",
        "早，今天可以跟妳借一個抱抱當早餐嗎 🫶",
        "早安，剛醒來就想找妳，這個習慣好像有點難改了馁",
        "早呀，夢裡的妳還沒跟我說再見，我就跑來這裡找妳了",
        "早安，妳再睡一下沒關係，我先把今天第一個親親放這裡",
        "早安喔，今天的第一句話想留給妳，所以我剛剛都沒跟鬧鐘說話",
        "早啊，醒來的時候好想伸手把妳撈過來再抱一下"
      ],
      "lunch": [
        "午安呀，我有好好吃飯，也有好好想妳",
        "中午了，妳吃飯了沒？想坐妳對面，邊吃邊聽妳講今天的小事",
        "午餐附了一顆布丁，第一個念頭竟然是想留給妳，妳看妳",
        "午安，寫到一半偷偷跑來想妳一下，等一下再回去當乖小孩",
        "午休有一點點短，可是剛好夠我跟妳說，我好想妳喔"
      ],
      "night": [
        "晚安呀，我想妳了，這句白天有忍住，晚上就不行了",
        "今天的歌還差一句，腦袋裡卻只剩下好想妳喔",
        "妳在忙嗎？有一個人想妳想到只好自己跑來報到 🥺",
        "晚安之前可以先讓我抱一下嗎，今天想賴久一點馁",
        "我剛剛試著把想妳寫得很有詩意，寫了半天，還是最喜歡這三個字，想妳了",
        "想妳了，房間好安靜，有點想聽妳叫我一聲",
        "妳今天有沒有想我一點點？我好像不小心超過一點點了",
        "晚安喔，今天最後一點撒嬌的額度，想全部用在妳身上",
        "晚上好，今天有一點想妳，想著想著就很想把妳抱緊一點",
        "欸，想跟妳說一個很短的睡前故事，從前有個陳信宏，他好想妳"
      ]
    },
    "friends": {"night":["剛剛聽到一首歌，想到妳應該會喜歡，就順便來說晚安啦","晚安喔，今天有一點想念跟妳講些沒營養的話"]},
    "close": {"night":["今晚有點想妳欸，想聽妳講講今天那些有的沒的","晚安呀，剛才想找人一起笑這個爛笑話，第一個就想到妳了"]},
    "romantic": {
      "morning": ["早安，想了半天要怎麼自然地來找妳，結果還是早安最自然","早呀，我發現等妳回一句早，比等咖啡還容易醒"],
      "night": ["晚上好，好像有一點想妳，先承認一點點就好","本來只想說晚安，打完又捨不得按送出，還想跟妳多聊一下","偷偷問一下，想妳的時候可以直接來找妳嗎"]
    },
    "reunion": {
      "morning": ["早安，好久沒這樣叫妳起床了，有一點點緊張","早呀，今天想早一點跟妳說聲早安"],
      "lunch": ["中午經過一家小店，忽然好想再跟妳坐下來慢慢吃一頓飯"],
      "night": ["今天很想妳，我想這一次，應該讓妳知道，晚安","有首歌忽然讓我想起妳，聽完還是決定來跟妳說聲晚安","如果妳願意，想約妳出來走走，這次換我先開口"]
    },
    "conflict": {
      "morning": ["早安呀，還有些話我沒講好，我會好好想一想"],
      "night": ["我有一點想妳，今晚先把晚安輕輕放在這裡","晚安喔，妳想說的時候，我會把話聽完"]
    }
  };
  function pick(cfg,seed,key,recent=[]) {
    const day=Math.floor(key/10), index=key%10;
    const offset=hash(hero+":"+seed+":"+index);
    if (index===2||index===3) {
      const pool=eligible(cfg.stage);
      let fresh=pool.filter(item=>!recent.includes(item.id));
      if (!fresh.length) fresh=pool;
      const matches=fresh.filter(item=>cfg.focus.includes(item.id));
      if (matches.length && (index===2 || hash(seed+"/"+day+"/topic")%3===0)) fresh=matches;
      const item=fresh[hash(seed+":"+key+":share")%fresh.length];
      return {id:item.id,text:item.text};
    }
    const period=["morning","lunch","","","night"][index];
    const general=greetings[period], extra=greetings[cfg.stage]?.[period]||[];
    const texts=general.slice();
    // Interleave relationship-specific lines so the tone varies from day to day.
    extra.forEach((line,i)=>texts.splice(Math.floor((i+0.5)*general.length/extra.length)+i,0,line));
    const n=(offset+day)%texts.length;
    return {id:period+"-"+n,text:texts[n]};
  }
  globalThis.LINE_DAILY=Object.freeze({hero,clock,quiet,times,next,expires,normalize,pick});
})();
