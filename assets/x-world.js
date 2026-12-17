// One local timeline per story and player. No access to LINE transcripts.
(() => {
  "use strict";
  const fan=(name,tag,avatar,bio)=>({name,tag,avatar,bio});
  const people={
    pick:fan("第六根弦","sixthstring_28","pickart","怪獸推，專長是看器材看到忘記練琴"),
    pen:fan("主唱的橡皮擦","eraser_1206","paperart","喜歡阿信寫的字也喜歡他畫的線"),
    wood:fan("石拔插電中","stoneamp_31","groveart","有人也在等石頭那一軌嗎"),
    wine:fan("酒後不刪文","horny_after_10","ruby","成年淫追｜我想睡我的推，這不需要寫八百字解釋"),
    silk:fan("第二顆釦子","unbutton_2","slate","成人夢文｜白天改稿，晚上想些不該想的"),
    razor:fan("服裝組接電話","style_police5","coffee","辱追，造型爛就罵，五個我都罵"),
    redpen:fan("你們褲子穿好","redline_pm","pink","嘴上嫌，手指先按了書籤"),
    punch:fan("懶得婉轉","no_filter_17","mono","不服就回，限本人，別扯旁人"),
    thorn:fan("笑死我先不信","justsay_03","jade","沒有前後文我一律當釣魚"),
    match:fan("不用跟我裝熟","zero_patience5","red","看不爽會講，脾氣很差"),
    dream:fan("不想醒的安安","tomorrow_zzz","peach","夢女｜我就夢一下，別叫我起床"),
    salt:fan("退坑第八百次","brokenpick_5","mono","辱追｜我花自己的錢追星還要看你臉色喔"),
    ship:fan("慢速播放 0.25×","two_frames","lilac","剪輯存放區，信獸為主。嗑的是舞台，文都是自己編的"),
    side:fan("冷圈自助餐","stageleft_b","lemon","石莎｜雙吉他｜沒人剪就自己剪"),
    reverse:fan("我坐逆向列車","otherway_29","lime","獸信和信莎，偶爾畫圖。你嗑你的我嗑我的"),
    archive:fan("紙箱第三層","box_1999","ink","整理老雜誌和以前的觀後感，很慢但還在整理"),
    cut:fan("手持真的很晃","handheld_3","mint","飯拍剪輯｜音量先轉小，拜託"),
    bass:fan("四條弦夠用","bass_04","discart","瑪莎推，學貝斯第五年，還在練"),
    kick:fan("鼓手後援一人組","count_in_4","waveart","鏡頭再不給冠佑我要自己畫了"),
    trade:fan("卡冊合不起來","cardholder_5","jade","交換小卡跟自製應援。不賣"),
    guard:fan("這題我來護","blueguard_5","sky","五個都愛。別拿一個人去踩另一個"),
    loop:fan("七秒倒帶","sevensec_5","night","耳機壞了三副，還在重播同一段"),
    blue:fan("有病的是麥克風","stillblue329","blue","不剪掉前後文是基本禮貌"),
    mei:fan("一口奶酥","toast_0520","cat","大部分時間在嗑，偶爾醒著"),
    lens:fan("無糖底片","lightleak_22","sea","拍照、沖片、收集散場以後的天空"),
    hot:fan("先不要叫我冷靜","not_today55","red","沒要當誰的理智粉"),
    ray:fan("小島聽團筆記","island_notes","stage","寫喜歡的歌跟聽團的日常。非官方"),
    soda:fan("小綠要下班","sodapop_oo","bus","白天改簡報，半夜補現場"),
    rain:fan("雨停以前","mint_rain05","pink","喜歡老歌跟沒有人的電影散場"),
    tape:fan("卡帶Ｂ面","tape_side_b","cinema","收老卡帶，不接受代購"),
    uni:fan("烏尼不吃魚","uni_neko","bear","好好聽歌不好嗎"),
    dusk:fan("凌晨的吐司邊","toastends_3","tower","睡不著才上線｜有時候也睡不醒"),
    note:fan("括號裡的字","brackets_5","coffee","原文控，討厭斷章取義")
  };
  const own=(name,tag,avatar,id)=>({id,name,tag,avatar,bio:"",likes:[],marks:[],reposts:[],muted:[],following:id==="me"?["ray","lens","blue"]:[],seen:0,mailSeen:{},tab:"for"});
  const uid=()=>crypto.randomUUID();
  function setting(s={},chen=false){
    const world=String(s.worldline||"").trim();
    const year=Number(s.currentStoryYear||s.storyPeriod||world.match(/(?:19|20)\d{2}/)?.[0]||2026);
    const modern=chen?/^(?:現代平行世界|现代平行世界)(?:$|[\s，。、：:（(／/])/u.test(world):s.storyWorld==="modern";
    const rel=chen?s.relationship?.status:s.relationship;
    const stage=({ambiguous:"maybe",曖昧中:"maybe",暧昧中:"maybe",dating:"new",交往中:"new",戀愛中:"new",long_term:"steady",穩定交往:"steady",married:"married",已婚:"married",conflict:"cold","戀愛中／冷戰":"cold"})[rel];
    let bound="";
    for(const d of [s.currentStoryDate,s.storyDate,s.currentScene?.date]){
      if(!d)continue;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))){bound="0000-00-00";break}
      if(!bound||d<bound)bound=d;
    }
    const timeline=[world,s.currentPlot,s.currentScene?.event,s.storyBackground].filter(Boolean).join("\n");
    for(const m of timeline.matchAll(/(?:^|目前|現在|时间|時間|故事發生|故事发生|劇情進度)[^\d\n]{0,8}((?:19|20)\d\d)(?:[年./-](\d\d?)(?:[月./-](\d\d?))?)?/gm)){
      if(!m[2]&&+m[1]===year)continue;
      const limit=m[1]+"-"+(m[2]||"01").padStart(2,"0")+"-"+(m[3]||"01").padStart(2,"0");
      if(!bound||limit<bound)bound=limit;
    }
    const skipPublic=s.historyMode===false||s.storyWorld&& !["modern","entertainment"].includes(s.storyWorld)||
      /古代|奇幻|架空|未出道|不是歌手|不曾出道|不是藝人|未成團|魔法/.test(world);
    // Default adult and entertainment settings also have a fan feed. Do
    // not unlock any relationship clues outside the existing story rules.
    const adultFeed=year>=2006&&!/校園|校园|高中|國中|初中|中學|中学|未成年/.test(world)&&
      (modern||(!skipPublic&&(chen?!world||/^(?:現代|现代|娛樂圈|娱乐圈|演藝圈|演艺圈|20\d\d)/.test(world):s.storyWorld==="entertainment")));
    return {chen,year,bound,adultFeed,skipPublic:!!skipPublic,project:chen?"1206ashin":"1128hbd",hero:chen?"阿信":"怪獸",modern,stage:modern&&year>=2006&&typeof stage==="string"?stage:""};
  }
  const minute=60000;
  function create(){
    return {v:1,active:"me",accounts:[own("晚風","latewind_"+uid().slice(0,5),"tower","me")],
      posts:[],mail:[],day:"",stage:"",episode:0};
  }
  const person=(s,id)=>s.accounts.find(a=>a.id===id)||people[id];
  const me=s=>person(s,s.active);
  function account(s,{name,tag,avatar,bio="",cover},edit=false){
    tag=tag.trim().replace(/^@/,"");name=name.trim();
    if(!name||Array.from(name).length>25)throw Error("請輸入 1 到 25 字的名稱");
    if(!/^[a-zA-Z0-9_]{1,15}$/.test(tag))throw Error("帳號請用 1 到 15 個英文字母、數字或底線");
    if([...s.accounts,...Object.values(people)].some(a=>(!edit||a.id!==s.active)&&a.tag.toLowerCase()===tag.toLowerCase()))throw Error("這個帳號已有人使用");
    const a=edit?me(s):own(name,tag,avatar,uid());
    if(edit)delete a.size; // Discard the obsolete frame size without changing the saved crop.
    if(cover!==undefined)a.cover=cover;
    a.joined||=Date.now();
    Object.assign(a,{name,tag,avatar,bio:bio.trim().slice(0,120)});
    if(!edit){s.accounts.push(a);s.active=a.id}
    return a;
  }
  function add(s,a,t,at,opts={}){
    const p={id:uid(),a,t,at,...opts};
    s.posts.push(p);
    return p;
  }
  // Public hints only. The private relationship stage never goes to a fan or the model.
  function scene({chen,hero,stage},episode){
    const lead=chen?"主唱":"團長";
    const first={
      new:chen?["那張手稿","阿信畫的那張小人，右下角多了一隻手欸。\n我本來也以為是畫歪，結果有人把兩張疊起來看，另一個人剛好在紙的外面？？","右邊那隻手是他自己扶著紙吧，畫畫的人看了好累","扶紙會把手畫進去？你再想一下🙂"]:
        ["那句我們","怪獸被問散場以後想吃什麼，講到「我們」停了一下，自己笑出來才改成「我」。\n\n好，那個們是誰，這題我今天一定要知道","五個人一團欸，不然你以為他等下要自己吃一桌？","你先看完。前面才講其他四個人都先走了，這段怎麼每次都被剪掉"],
      steady:chen?["兩個杯子","又是那一對杯子。去年大家笑我想太多，今年連缺角都一樣，拜託誰來把我叫醒","馬克杯放在練團室很稀奇？","你家的練團室會把杯子從書桌帶去畫室喔"]:
        ["第二副耳機","上次試音也有人問怪獸為什麼老是多留一副耳機。他沒答，今天還是很順手把線繞好了放旁邊。\n有點好嗑是可以講的嗎","那叫備用。吉他手出門還會多帶一條線欸","備用的會貼小花姓名貼喔 好 你贏"],
      married:["那只戒指",hero+"戴的那只細戒指是不是又出現了，昨天整排都在放大看。有人記得第一次是哪一場嗎","先說那個角度連哪隻手都看不清楚，直接寫已婚是衝三小","我有寫已婚嗎？？？我問哪一場欸"],
      cold:["少掉的那句話",lead+"以前收尾總會多講一句回家路上小心，這幾次都直接揮揮手。怎麼有人已經從這個寫到分手了啊","少一句問候也可以寫八百字，你們國文老師知道嗎","說無聊的那個昨天在別串問懶人包，我有看到"]
    };
    const more=[
      ["散場以後",hero+"講到最近有人會等他吃飯，台下起鬨超大聲。他說你們很煩，但笑了足足八秒欸","完整的是前一句在講工作人員好嗎","是喔 工作人員會提醒他冰箱有切好的芭樂？"],
      ["沒發完的照片","有人也看到"+lead+"那篇秒刪的照片嗎？我只看到半張電影票，按進去就沒了","沒看到的通通說自己看到了，那我也有看到一隻恐龍","真的有發，我正在打字他就刪了，誰跟你恐龍啦"],
      ["誰點的歌","今天那首臨時加的歌，"+hero+"說是有人昨天在家哼了一整晚。等一下，在家？？","也有可能是他自己啊","他自己哼自己還會笑成那樣喔，你示範給我看"],
      ["手寫字","有人問"+hero+"最近在學什麼，他說學著把字寫好看一點，因為有人看不懂他留的紙條。這句我真的會想很多","真的要講，團員大概也看不懂","你每天都會留紙條給同事嗎，求職缺"],
      ["誰的外套",lead+"拿起那件外套才說拿錯了，又抱回去放好。那個小心翼翼我今天是睡不著了","把借來的東西放好也是一種禮貌啦","你去看他平常怎麼丟自己的外套再回來"],
      ["台下那一眼",hero+"唱完轉過去比了一個很小很小的讚，結果整個看台都在說是給自己的。你們很敢欸","我站那邊，我現在就是當事人，謝謝","先排隊，光我這排就有八個當事人"],
      ["兩張車票","這次"+lead+"畫的那張小卡，桌上有兩張車票。上次只有一張，我跑去把整盒翻出來對，真的欸","去程一張回程一張，結案","兩張都同一班車，你要不要再看一下"]
    ];
    if(!episode)return first[stage];
    if(stage==="cold"&&episode%3===1)return ["改掉的歌單",lead+"今天把最後那首換掉了，歌單上原來那首名字還有一半露在外面。先說我沒有在暗示什麼","你沒有暗示但你用了八倍放大","因為我坐最後一排，不放大連鼓手都像一顆芝麻啊"];
    if(stage==="married"&&episode%3===1)return ["另一個杯墊",hero+"桌上的杯墊又換了，這次是兩個拼起來才有一隻貓。好想知道哪裡買得到","看到貓都能嗑，你們真的很忙","看清楚，我問的是杯墊的賣場，不是要去戶政事務所"];
    const extra=[
      ["耳機裡的笑聲",lead+"講到一半摸了下耳機就笑到蹲下。有人會讀唇語嗎，我看好幾次都覺得是「乖啦」","我讀出來的是「歪啦」，那支麥真的歪的","很好，這下我怎麼看都是歪啦了，還我五分鐘前的快樂"],
      ["空白的那格",hero+"分享的歌單每首下面都寫推薦原因，偏偏最後那首只有一個括號。點開留言全在幫他填空欸","括號都還沒關，手機按太快吧","他自己回了一個噓的表情，這個也是按太快嗎"],
      ["又是橘色",lead+"抽到最喜歡的顏色那題答橘色，旁邊四個一起轉頭看他，我快笑死。這是團內還有什麼典故沒講嗎","你確定不是他們都在看題目","我慢放三次，題目在另一邊謝謝"],
      ["半塊蛋糕","有人問"+hero+"怎麼只吃半塊，他說另一半留著，旁邊那位伸手立刻被他拍掉。蛤，不能給團員吃那要給誰","是我的，我還沒拿，大家散了吧","上面說是他的那位，麻煩出示叉子"],
      ["那個晚安",lead+"最後那句晚安小聲到我差點沒聽到，前一秒還在跟全場喊話，後一秒語氣怎麼軟成那樣","唱三小時你試試看，你也會小聲的","我試過，我只會剩氣音，不會像在哄人睡覺"]
    ];
    const stories=more.concat(extra);
    return stories[(episode-1+(chen?2:0))%stories.length];
  }
  function pairs(s,now){
    const threads=[
      ["side","瑪莎才轉頭，石頭就把自己的麥往他那邊斜，兩個人笑到同一拍進不去。我本來是要看吉他教學的\n#石莎",
        ["ship","等一下 旁邊那兩個也在共用一支麥 我的首頁今天好忙"],["side","各吃各的，不要把我的兩秒鐘裁成你們的背景啦",1],["reverse","我有全景，這桌和隔壁桌都可以吃",2]],
      ["reverse","你們都在轉阿信把手搭上怪獸肩膀那張。下一張怪獸一伸手阿信就自己把頭低下來了，下一張才是重點好嗎\n#獸信",
        ["ship","同一組圖我居然跟你存了相反的順序"],["reverse","喜歡的明明是同兩個人，怎麼每次都能精準踩到對方的雷",1],["uni","我一個兩邊都吃的，滑了兩次首頁以為自己眼花了",0,true]],
      ["side","冠佑在後面數拍子，瑪莎故意跟著用嘴巴數，數到三兩個人一起笑場。以前都沒人跟我講這一對這麼好玩欸\n#冠莎",
        ["kick","不要光看他笑！注意他的鼓根本沒停"],["side","好 又一個讓我重看的理由",1]],
      ["ship","有人懂阿信每次要講石頭的糗事，會先用一個很乖的表情去找石頭的眼睛嗎\n#信石",
        ["salt","那叫先看一下等等會不會被揍"],["ship","謝謝你 我連這句都能嗑",1]],
      ["reverse","一邊說瑪莎很吵一邊把麥克風拿去給瑪莎的那位主唱，你可不可以先決定一下\n#信莎",
        ["bass","他只是想讓我們也聽到瑪莎在碎念吧"],["mei","全場一起聽他們兩個拌嘴 我花錢就是想看這個",1]],
      ["side","怪獸跟石頭兩個吉他對到眼以後都沒看指板。拜託讓我知道這裡還有沒有人跟我嗑同一口\n#雙吉他 #獸石",
        ["ray","我是進來研究指法的 結果你整段都只剪臉"],["side","我可以道歉，但我沒辦法重剪，因為原檔也只有臉",1]]
    ];
    const wave=Math.max(0,(s.wave||1)-1);
    if(wave<threads.length){
      const [a,t,...rest]=threads[wave];
      const at=now-19*minute,rows=[add(s,a,"我腦補的同人分鏡\n"+t,at,{fan:true,v:8213})];
      rest.forEach(([id,text,ref=0,q=false],j)=>rows.push(add(s,id,text,at+minute*(j+1),{[q?"q":"p"]:rows[ref].id,fan:true,v:321+j*72})));
    }else{
      const pair=["信獸","石莎","冠莎","信莎","獸石","獸信","信石"][wave%7];
      const clip=["對到眼一起笑","把麥克風往對方那邊挪","一個講到一半另一個把下一句接完","走回去又特地停下來等","一起轉頭結果差點撞到"][wave%5];
      const id=["ship","side","reverse"][wave%3];
      const root=add(s,id,"如果剪成同人影片的話⋯ "+["翻相簿又翻到那段"+clip+"，救命","隔了這麼久，還是最喜歡他們"+clip+"的地方","有更清楚的版本嗎？想存那段"+clip+"的影片","我朋友第一次看就問我為什麼他們會"+clip][wave%4]+" #"+pair,now-19*minute,{fan:true,v:1764});
      add(s,"mei",["等一下，我記得有另一個角度！","我今天也在看這段，誰又把它翻出來了","存了 謝謝今天的精神糧食","你們到底誰先推給我的，現在整排都是"][wave%4],now-16*minute,{fan:true,p:root.id,v:172});
    }
  }
  // The ordinary fan community is present throughout the story. Threads and quotes
  // reference real post IDs so readers can follow the joke back to its source.
  function daily(s,c,now){
    const h=names[bands[seedNumber(s)%5]];
    const conversations=[
      ["dream","夢到"+h+"來接我下班，問我要不要吃滷味\n我說不要，我今天有約\n\n？？？？我跟誰有約？？？",
        ["soda","你把他電話給我 我下班了"],["dream","我醒來第一件事就是閉眼睛回去道歉",1],["salt","夢裡也知道不能暈成這樣，妳的潛意識比妳爭氣",0,true]],
      ["salt",c.chen?"陳信宏你那個瀏海到底誰剪的 你站出來\n\n還有誰有剛剛側面那張原圖 我桌布要換":"溫尚翊你那件黑Ｔ到底有幾件，我是按到上一場還是上上場\n\n算了有沒有人拍到他咬著 pick 捲袖子那邊，求慢動作",
        ["guard","你每次都要先嫌他兩句才肯誇是不是"],["salt","我剛才有誇嗎",1],["guard","你大頭貼已經換了",2]],
      ["bass","每次講到五月天的低音，底下都有人問瑪莎到底在彈什麼。來，你把耳機戴好，副歌前空的那一拍開始，先跟鼓走",
        ["kick","謝謝，終於有人聽到冠佑在那邊換了兩次踩鈸"],["bass","靠我本來在聽貝斯，現在回不去了",1]],
      ["cut","問一下，拍石頭到底怎麼樣才能不把自己的尖叫錄進去\n#五月天飯拍",
        ["lens","我朋友錄我，整段都是我在叫她不要晃"],["cut","好吧 我決定留著當紀念",1],["soda","失物招領串變認親現場，歡迎各位往下滑",0,true]],
      ["ship","我只是腦補怪獸幫阿信把麥架挪開那兩秒，怎麼又過了半小時\n#信獸",
        ["blue","下一秒讓他自己被線絆到，拜託寫進去"],["ship","那段我另外寫了一篇叫婚後",1]],
      ["trade","換物｜多一張瑪莎，想換石頭，卡套有個小折痕\n只換不售 拜託不要再問我能不能連收納冊一起給你 😭",
        ["tape","先卡！回家翻翻看"],["trade","換到了謝謝各位，收納冊也保住了"]],
      ["guard","每次有人說只想聽歌不要講話我都好困惑，我坐在那邊等三小時就是要聽他們五個在台上互相推卸責任欸",
        ["hot","拜託我上一場後面的人從頭到尾都在幫他們接話，我寧願聽歌"],["guard","這個我就沒辦法護了哈哈哈",1]],
      ["archive","有人也會翻舊場刊看最後那頁的工作人員名單嗎？從助理一路看到變總監，莫名想哭",
        ["rain","會欸，還有以前幫忙搬器材的人名字也在"],["tape","我以為只有我會把那幾頁攤平拍下來"]],
      ["kick","再看到有人說冠佑全場只負責坐著我真的會氣死，你先把手腳分開拍四種節奏給我看",
        ["uni","試了，現在像一隻翻不過來的烏龜"],["kick","不是 你幹嘛躺著試",1]],
      ["dream","完蛋。"+h+"講那句早點回家，我居然對著電腦回好喔\n螢幕暗掉看到自己笑的那張臉，很需要搬家",
        ["salt","我比較好奇你搬家幹嘛"],["dream","鄰居聽到我又重播第九次了",1]],
      ["salt","五月天到底在幹嘛，每次叫大家準備好我就以為要唱了，結果又在講話。氣到把整段存起來了",
        ["hot","你不是說你要退坑"],["salt","有啊，上個星期二退到星期三中午",1]],
      ["bass","想找一個可以跟我聊瑪莎和石頭在同一段各自彈了什麼的人，朋友已經被我煩到說不然妳自己組一團",
        ["ray","有空來聊啊，我那把琴就是為了這個買的"],["soda","好 我現在是這團的第一個粉絲",1]],
      ["cut","剪完了。四分半鐘，輸出三次，最後發現上面那行浮水印把我自己帳號拼錯了",
        ["lens","先別刪，剛剛那個切鏡真的好順"],["cut","有人追蹤到拼錯的那個人了 我快瘋掉",1]],
      ["ship","想說今天不嗑，結果瑪莎一開口阿信就知道他要講哪個爛笑話。好，我再坐五分鐘",
        ["uni","你五個小時前也這樣講"],["ship","中間有站起來裝水",1]],
      ["trade","出門前想說不帶應援物了。現在包包裡有兩條毛巾三包交換禮和一個莫名其妙的打洞機",
        ["soda","打洞機是什麼啦"],["trade","不知道，應該是我上班的包",1]],
      ["archive","把以前的演唱會票根按年份排好，發現我以前每一場都在背面寫考試範圍。五月天對不起",
        ["tape","我那張背面還有補習班的電話"],["rain","我只寫了下次想跟誰來，現在還是那個人 🥹"]],
      ["guard","今天不護了。那五個說要給的東西到底還要讓我們等幾個明天",
        ["salt","連你都不護了我今天可以提早下班嗎"],["guard","不行，這桌留給我嫌，你去別桌",1]],
      ["dream","老師說把今天最想做的事寫下來。我前面那個女生寫嫁給"+h+"，我默默把紙翻過來了",
        ["mei","兩位協調一下 一三五跟二四六"],["dream","禮拜天呢",1],["uni","人家要練團",2]],
      ["salt",h+"那個角度到底誰挑的，鼻孔拍得比眼睛清楚。導播拜託你跟拍鼓手的換一下位子",
        ["kick","不要 這台好不容易有拍到我的鼓手"],["salt","對不起 這點你贏",1]],
      ["tape","翻到小時候自己錄的廣播，才聽到阿信說第一句話，我媽就在後面喊叫我去洗澡。錄音帶還在，機器要靠手壓著才能轉",
        ["archive","有時候最想留下來的就是那個亂入的聲音"],["rain","我家那卷還有我爸故意跟著唱錯的地方"]],
      ["lens","拍完整場才發現對焦框一直黏在石頭後面的音箱。總之現在我有三百張畫質很好的音箱",
        ["cut","可以跟我的一百多張前排後腦勺合辦個展了"],["uni","展名叫有來過",1]],
      ["kick","徵一下剛入坑的人第一次分清楚五個人的契機。我是認真把鼓手以外的人都認錯過",
        ["bass","我以為手上有琴的都叫怪獸，現在最喜歡瑪莎"],["guard","我以前一直覺得石頭和怪獸很好分，直到他們交換位置"]],
      ["ray","同一首歌，怪獸左手指頭只鬆了一下，那個聲音就完全不一樣。有人也會為了這種地方回去聽十次嗎",
        ["blue","等一下你聽的是哪版"],["ray","前面阿信笑場那版",1],["uni","謝謝，範圍縮小到三百場",2]],
      ["soda","每次朋友問我最喜歡哪個，我都說五個都喜歡。結果她剛剛借我手機查公車，跳出來二十幾個"+h+"的搜尋紀錄",
        ["dream","跟她說你在做研究"],["salt","論文題目想好了嗎",1]]
    ];
    const wave=s.wave||0;
    const start=wave?8+(wave-1)*3:0,limit=wave?3:8;
    for(let i=0;i<limit;i++){
      const [a,t,...replies]=conversations[start+i]||[];
      if(!a)break;
      const at=now-([3,7,16,26,33,42,50,64][i])*minute;
      const rows=[add(s,a,t,at,{v:1256+((start+i)*1373)%9200,fan:true})];
      replies.forEach(([id,text,ref=0,q=false],j)=>{
        const parent=rows[ref];
        rows.push(add(s,id,text,at+30000*(j+1),{[q?"q":"p"]:parent.id,v:164+j*37+(start+i)*17,fan:true}));
      });
    }
    s.wave=wave+1;s.lastWave=now;
  }
  function quiet(s,c,now){
    const [t,a,r]=[
      [c.chen?"有人有聽清楚阿信剛剛在台上那句嗎？我怎麼聽到他說最近很期待收工，講完旁邊兩個一起看他欸":"怪獸被問最近怎麼都這麼早收工，他看了一下手機就開始笑。旁邊瑪莎那個臉，有人有截到嗎","blue","也可能單純餓了吧 連著練六小時欸"],
      [c.hero+"最近怎麼突然很愛拍天空？那張底下還自己補一句今天有記得拍。是答應了誰嗎","uni","我也每天答應自己要早點睡，有做到再說"],
      ["回去看才發現，問到最近常聽的歌，"+c.hero+"講到一半先問可不可以不說歌名。好奇但我忍住","rain","可能是還沒發的歌啦，不過他那個笑真的很可疑"],
      ["散場那段"+c.hero+"比了個打電話的手勢給台下，朋友一直說是給她的。好啦算妳的","dream","你朋友哪位 我們上次好像都認領過這通電話了"]
    ][s.episode%4];
    const arc=uid(),opts={arc,early:true};
    const root=add(s,"loop",t,now-11*minute,{...opts,clue:true,v:684});
    add(s,a,r,now-8*minute,{...opts,p:root.id,v:132});
    add(s,"mei",["好啦我只是覺得他那個表情跟平常不太一樣","我什麼都沒說喔 👀","先放這邊，不然等下又找不到原文","我朋友說她也有接到，現在可以開群組了"][s.episode%4],now+44000,{...opts,p:root.id,v:32});
  }
  function blowup(s,c,root,put,turn,now){
    const old=s.posts.slice().reverse().find(p=>p.clue&&p.early&&p.at<now);
    const choose=lines=>lines[turn%lines.length];
    const dream=put("dream",choose(["別再轉給我了 我看得懂字\n\n我知道我只是做夢，讓我安靜一下不行嗎","我可能需要先靜音這個關鍵字。剛才刷牙還在想這串，差點把洗面乳擠到牙刷上","喜歡他這麼久第一次不想看更新，真的有點沒出息"]),-150000,{q:root.id,v:7371});
    const snark=put("salt",choose(["三分鐘前還在說誰當真誰是笨蛋，現在一群人在她底下恭喜。恭喜什麼，她是結婚了膩","說要離開的人順手把下場票一起帶走，我就知道","有些人說沒差的時候記得把上一則刪一下，講法差有夠多"]),-112000,{q:dream.id,v:3506});
    put("guard",choose(["她都說別再傳了你還引用她喔？","人家難過一下也要被你拿來笑，真的有比較爽？","不要把每個人都當成來吵架的好不好"]),-82000,{p:snark.id,v:1061});
    put("salt",choose(["我是說跑去恭喜她的那幾個欸，拜託眼睛往上滑兩公分","我有指名嗎？你自己對號入座的喔","自己發出來的字為什麼不能看"]),-50000,{p:snark.id,v:819});
    if(old&&turn===0)put("archive","先把這篇撈上來。那時候底下還在猜"+(old.t.includes("收工")?"他是不是肚子餓":"另一種可能")+"，今天怎麼同一批人都改口了？我有漏看哪段嗎",11000,{q:old.id,v:412});
    put("ship",choose(["哪一位天才跑來我剪的雙人影片下面留言說塌房了？我連字幕都是自己編的，你要不要冷靜","我剪的是舞台上的兩個人，沒答應要替他們寫戶口名簿欸","我嗑我的。你拿這個來叫我刪文我也是看不懂"]),38000,{q:root.id,v:920});
    put("bass","又來了。可以還我一個有人在聊貝斯的首頁嗎",129000,{p:root.id,v:260});
  }

  function advance(s,c,now){
    const day=new Date(now+8*3600000).toISOString().slice(0,10);
    const fresh=s.day!==day,changed=s.stage!==c.stage;
    if(fresh){daily(s,c,now);pairs(s,now)}
    if(!s.day){
      add(s,"ray","翻到第一次組團那年的照片。那時候總覺得有一把自己的琴，日子好像就有了方向。\n\n你們第一首練的歌是什麼？ #練團日常",now-92*minute,{art:"stage",v:2409});
      add(s,"dusk","到底是誰發明週一早上開會這件事，我想找他聊聊",now-81*minute,{v:545});
      add(s,"uni","回到家才發現，帶出去的行動電源整天都沒開。靠意志力撐到安可的手機本人值得加薪",now-66*minute,{v:1130});
      add(s,"soda","我媽指著電視問這幾個男生怎麼都沒變，然後轉頭問我怎麼長這麼大了。\n謝謝媽 有被安慰到",now-52*minute,{v:5682});
      add(s,"tape","收完一整箱的票根，最上面那張字都快看不到了。還是捨不得丟 #五月天",now-38*minute,{v:1235});
    }
    if(fresh){
      const scenes=[["sea","後來我才知道，散場之後吹的風，跟海邊的很像。"],["night","有人散場後也餓到把夜市從頭走到尾嗎，手上五袋還說只是逛逛"],["bus","朋友說下次換她開車，拜託大家幫我記得這句話"],["cinema","看完電影沒有人先走，大家都在等片尾那首歌。"],["tower","終於把那捲底片洗出來了，最喜歡的還是天快黑掉這一張。"]];
      const [art,caption]=scenes[s.episode%scenes.length];
      if(!s.posts.some(p=>p.a==="lens"&&p.art===art))add(s,"lens",caption+"\n#底片日常",now-22*minute,{art,v:14763});
      const diary=[
        "第一次認出五月天五個人，是靠聲音、站位還是髮型？我以前真的靠髮型，換一次我就要重新認一次",
        "同事問我同一個團幹嘛要看那麼多次。哪裡一樣，上次下雨這次沒下啊",
        "去修耳機，店員播了三秒問我是不是也有去那一場。聊了半小時，忘記拿耳機",
        "如果安可可以讓你自己選一首冷門歌，你會寫哪首？我改了六次答案",
        "舊票根掉出一張小紙條寫『明年還來』。後來真的每年都來了，當年的我挺準",
        "排練的時候試著彈了"+c.hero+"那段，放慢兩倍還是被我們團的鼓手瞪了",
        "今天才聽清楚副歌後面還藏了一個和音，用了十年終於解鎖這一秒"
      ];
      const line=diary[s.episode%diary.length]+" #五月天";
      if(!s.posts.some(p=>p.a==="ray"&&p.t===line))add(s,"ray",line,now-12*minute,{v:5982});
    }
    if(c.stage==="maybe"){
      if(changed)s.episode=0;
      if(changed||s.episode%3!==2)quiet(s,c,now);
      s.episode++;
    }else if(c.stage){
      const turn=changed?0:s.episode;
      const [topic,opening,criticism,retort]=scene(c,turn);
      const select=lines=>lines[turn%lines.length];
      const event=uid();
      const put=(a,t,offset,opt)=>add(s,a,t,now+offset,{arc:event,topic,...opt});
      const author=select(["loop","tape","lens","loop","ray","tape"]);
      const root=put(author,opening+" #"+topic,-9*minute,{clue:true,v:23740+turn%11*314});
      const opposing=put("blue",criticism,-8*minute,{p:root.id,v:3286});
      put("mei",retort,-7*minute,{p:opposing.id,v:1620});
      put("hot",select([
        "說真的我有點受不了，每次想找"+c.hero+(c.chen?"講歌的那段":"換琴的片段")+"，滑十篇有九篇在猜他跟誰。到底誰才是來看表演的",
        "拜託不要把這個標籤洗進樂團的關鍵字，一點進去又是你們",
        "昨天在那邊叫大家尊重他，今天第一個轉這篇。你的尊重是有排班喔",
        "我講白一點，真有人陪他我也不一定馬上能接受，但你們到底哪來的把握啊"
      ]),-6*minute,{p:root.id,v:2418});
      put("uni",select(["真的要笑死，這串現在連標點符號都分兩派了","半小時沒看，你們已經把婚禮的桌次都排好了是嗎","滑到這裡的人，今天的事情都做完了嗎？我沒有","粉絲八百人，閱讀測驗八百零一種答案"]),-5*minute,{p:root.id,v:832});
      put("note",select(["原文只是在問，隔壁已經寫成有人證實。中間那一段是搭高鐵過去的嗎","原樓改字了。好奇的人可以從下面第一個回覆開始看，跟現在講的不太一樣","同一段話有人說甜有人說分，還是我先把聲音打開好了","你們截圖可不可以把問號也截進去，少一個字差很多欸"]),-4*minute,{q:root.id,v:9046});
      put("soda",select(["剛從那串回來，有個人說他不在乎，結果最底下三十幾樓全是他。好喔","我只想安靜吃個宵夜，朋友丟了一串要我幫忙判。誰當兵的時候有學這個","看不懂的人不用怕，我從第一樓跟到現在也沒看懂","隔壁說要退坑的那個帳號我記得，上週我們還在一起團購"])+" #"+topic,-minute,{v:3200});
      put("rain",select(["等一下，我剛剛認真回的那篇怎麼自己刪掉了 😭","原來你們一直在說這個，我朋友傳給我我只顧著看背景的貓","說一下，剛剛按到愛心是我手滑，兩邊都不要再問我了","這串害我坐過站，到底誰來跟我講結論"]),17000,{p:root.id,v:179});
      put("dusk",select(["只想知道 #"+topic+" 在吵什麼，結果把整段又看了兩遍。各位我先去睡了，明天再跟我講結局","我媽問我在笑什麼。要從哪裡開始解釋比較快","有人幫我整理一下嗎，我怎麼連路過的都認識了","本人沒講的部分大家已經很有默契地分工寫完了"]),74000,{q:root.id,v:75});
      blowup(s,c,root,put,turn,now);
      s.episode=changed?1:s.episode+1;
    }else if(!s.stage)s.episode++;
    s.stage=c.stage;s.day=day;
    return true;
  }
  const period=600000;
  const bands=["monster","ashin","masa","stone","guanyou"];
  const names={monster:"怪獸",ashin:"阿信",masa:"瑪莎",stone:"石頭",guanyou:"冠佑"};
  const alias={monster:/怪獸|怪兽|溫尚翊|温尚翊|團長|团长|\bmonster\b/i,ashin:/阿信|陳信宏|陈信宏|主唱|\bashin\b/i,
    masa:/瑪莎|玛莎|蔡昇晏|蔡升晏|貝斯|贝斯|\bmasa\b/i,stone:/石頭|石头|石錦航|石锦航|\bstone\b/i,
    guanyou:/冠佑|冠祐|劉諺明|刘谚明|鼓手|\bguanyou\b/i};
  const members=text=>bands.filter(k=>alias[k].test(text));
  const byDay=stamp=>new Date(stamp+8*3600000).toISOString().slice(0,10);
  function horizon(c,now){
    const today=byDay(now);
    if(c.skipPublic||!Number.isInteger(c.year)||c.year<1999)return "";
    return [today,c.year+"-12-31",c.bound||today].sort()[0];
  }
  // Album months in the artist discography are released here only once the month has passed.
  const archive=[
    ["2006-12-31","《為愛而生》是五月天在 2006 年底發行的專輯"],
    ["2007-07-31","五月天在 2007 年推出《離開地球表面》"],
    ["2008-10-31","《後青春期的詩》在 2008 年十月發行"],
    ["2009-12-31","五月天把小巨蛋 DNA 演唱會做成了現場錄音專輯"],
    ["2011-09-30","《追夢 3DNA》有電影原聲音樂專輯"],
    ["2011-12-31","《第二人生》有明日版和末日版，兩版曲序不同"],
    ["2013-12-31","翻《步步》的曲目可以從 1999 年一路聽到 2013 年"],
    ["2014-11-30","五月天的〈將軍令〉在 2014 年十一月推出"],
    ["2019-09-20","1999 年五月天在西門町辦街頭演唱會，後來又站上台北市立體育場的「第168場」",1177],
    ["2024-01-01","《回到那一天》的串場影片把石頭變成指揮家",1775,"stone"],
    ["2024-01-01","冠佑和怪獸在《回到那一天》的串場影片裡組了嘻哈雙人組",1775,"guanyou"],
    ["2024-01-01","阿信和 ENERGY 在《回到那一天》的平行時空影片裡組了唱跳團",1775,"ashin"],
    ["2024-01-01","瑪莎在《回到那一天》的平行時空影片裡跑去跟告五人組團",1775,"masa"],
    ["2025-01-01","《FLY TO 2025》線上跨年回到怪獸的小房間，把第一張專輯一路串到第九張《自傳》",2008,"monster"],
    ["2026-07-04","五月天在大巨蛋重現「第168場演唱會」，陳綺貞也來了",2458],
    ["2026-07-05","五月天在《回到那一天》重拍《愛情萬歲》的專輯封面",2460],
    ["2026-07-12","五月天在大巨蛋一天唱兩場，兩場合計八小時",2465],
    ["2026-07-15","《回到那一天》巡演累計 162 場",2468],
    ["2026-12-10","《女也 Herstory 2 with Mayday》公布第一波女聲，這次重新詮釋十二首歌",2588]
  ].map(([published,text,article,member],i)=>({id:"bin-"+i,date:published,published,member,text,
    url:"https://www.bin-music.com.tw/"+(article?"news/"+article:"artist/mayday")}));
  function publicRows(s,c,now){
    const end=horizon(c,now);
    return end?[...archive,...(s.feed?.project===c.project?s.feed.rows:[])].filter(r=>r.published<=end&&r.date<=end):[];
  }
  function itemFor(s,c,p,now){
    if(!p?.news)return null;
    const item=publicRows(s,c,now).find(row=>row.id===p.news);
    return item&&item.text===p.fact&&item.published===p.published?item:null;
  }
  function seedNumber(s){return s.seed||(s.seed=parseInt(uid().slice(0,7),16)+1)}
  // Fan reactions are specific to the verified entry. An edit invalidates the old
  // reaction. New facts without a matching comment stand on their own.
  const reactions=[
    [/上海體育場.*映後.*石頭不出席/,"上海兩天時間不一樣欸 20 號五點 21 號六點\n我那個買了 20 號票的朋友剛剛還跟我說她五點下班","wood","先不說她了 我到現在還在跟人解釋石頭不去"],
    [/《為愛而生》是五月天/,"我爸聽我放《為愛而生》說這張他也有\n靠 那是我找了八年的那片嗎","archive","先翻歌詞本 我以前每片都會在裡面簽名"],
    [/推出《離開地球表面》/,"洗碗洗到《離開地球表面》 手上還拿著菜瓜布就跳了一下\n好滑","uni","地球表面有洗碗精"],
    [/《後青春期的詩》在/,"國中同學丟《後青春期的詩》來 我們兩個各講各的那一段 講到現在誰都沒按播放"],
    [/小巨蛋 DNA/,"聽 DNA 現場那張戴耳機回家 走到樓下我還在找手機\n被掌聲嚇到以為有人跟我一起進電梯"],
    [/追夢 3DNA.*原聲/,"誰手上還有《追夢 3DNA》的票根 我夾在原聲帶裡那張現在只剩一片白"],
    [/《步步》的曲目/,"我媽在播《步步》廚房突然安靜 我跑去看 她在按上一首\n跟我一樣連按了四次"],
    [/〈將軍令〉在/,"我把〈將軍令〉設成鬧鐘那陣子 每天醒來都很像要出門打仗","soda","還真的是要上班"],
    [/手機調成靜音/,"我票都還沒拿出來，朋友先把阿信那篇傳來，問我進電影院到底要不要帶喉糖","uni","妳那排的人可能比較需要耳塞"],
    [/怪獸.*Spark 2/,"看怪獸聯名音箱之前我在看漂亮的顏色，現在蹲在桌子底下找插座。到底哪步走錯","pick","先把捲尺拿出來 你上次也是買完才量"],
    [/瑪莎.*一首詩/,"瑪莎寫給阿信的花卡居然是一首詩。我連同事離職卡片都要偷看前一個人寫什麼","pen","我每次只寫一個加一"],
    [/石頭.*花卡/,"石頭給阿信選的那首歌我沒辦法直接看歌名，會自己在腦子裡一直唱下去","wood","看個花籃看到跑去翻專輯的原來不只我"],
    [/冠佑.*花卡/,"讀冠佑那張卡我真的有自帶配音，先碎念還要送花再好好給阿信加油，像我買完票看帳單的順序"],
    [/阿信.*芫荽.*宵夜/,"阿信問宵夜吃什麼，我朋友說不要芫荽。我問她到底在講吃的還是歌，她說你猜","rain","歌跟香菜我都要，謝謝"],
    [/只唱一場夠不夠/,"怪獸的花卡是我最想蓋章連署的那一張。這個問題麻煩阿信本人正面回答一下"],
    [/福爾摩斯.*放大鏡/,"阿信發〈福爾摩斯〉配放大鏡，我現在看留言區很像在看一群人交換辦案進度"],
    [/阿信把〈絲路〉/,"一播阿信選的〈絲路〉，突然想起以前跟同學一人一邊耳機，誰都不肯坐靠走道那邊"],
    [/怪獸.*獨角獸/,"有沒有人跟我一樣，看到怪獸那隻獨角獸的時候，第一個猜的是玩具？"],
    [/〈玫瑰少年〉.*晚安/,"阿信挑〈玫瑰少年〉當個唱回顧的第一段，看完反而好想打電話給一個老朋友"],
    [/飛天星儀車/,"我本來覺得阿信唱〈恆星不忘〉很浪漫，直到朋友問我星儀車到底要停哪格停車位"],
    [/電影.*逐字/,"看。完。瑪。莎。的。電。影。貼。文。\n我打字的手已經自動去找句號了","salt","先不要，我讀到缺氧"],
    [/看五月天電影.*主演/,"怪獸說看電影的我們都是主演，請問這段可以放進履歷的專案經歷嗎","soda","推薦人那一格先填團長"],
    [/兩個同學.*調座位/,"阿信寫那兩個上課聊到被調位的同學，我傳給當年被我害到坐第一排的人。她問我下禮拜幾點有空"],
    [/〈洋蔥〉.*一層/,"同一首〈洋蔥〉，以前我等阿信唱到最用力的地方。這次聽反而很想把前面輕輕那幾句再聽一次"],
    [/〈棠棣賦〉.*兩版/,"交換一下，你們早上聽哪一版〈棠棣賦〉？我覺得通勤去跟回程根本可以一邊放一版"],
    [/排骨麵.*鹹酥雞/,"阿信一篇寫完排骨麵、鹹酥雞、麻辣鍋，還有人說讀完只想朋友。好，我兩個都想"],
    [/練到早餐店開門/,"以後團練聽到最後一次我都要想起阿信講的早餐店。四個團員到底信過他幾次","wood","如果是我已經先劃好菜單了"],
    [/瑪莎.*掌鏡/,"很喜歡瑪莎自己掌鏡還順便把分類分到生物多樣性，請問這批照片可以算自然課教材嗎"],
    [/瑪莎.*炸醬麵/,"拿童顏濾鏡救炸醬麵的那個笑話我看一次笑一次，瑪莎真的很適合寫冰箱使用說明"],
    [/瑪莎.*翻白眼/,"只看文字我腦子裡已經有阿信在跳波浪舞，最後還有瑪莎那個白眼當句點"],
    [/瑪莎.*五天.*又字/,"五天之後瑪莎只多打一個又，怎麼有種在看連載還被劇透的感覺"],
    [/瑪莎.*機場鋼琴/,"接瑪莎那題，如果是你在機場鋼琴旁邊，會選一首想走的歌還是想回家的？"],
    [/冠佑.*火柴棒|火柴棒.*冠佑/,"我光想到冠佑居然能從火柴棒一路反問到大蟒蛇就不行，瑪莎到底怎麼接得下去"],
    [/石頭.*跑車前座/,"石頭一講阿信坐跑車就想開車，我已經在想如果副駕可以選歌誰會先受不了"],
    [/嘻哈雙人組/,"回去看《回到那一天》冠佑跟怪獸那個嘻哈組合，我想問有沒有人跟我一樣真的很想聽整張"],
    [/石頭.*指揮家|指揮家.*石頭/,"看到《回到那一天》裡石頭當指揮，突然很想知道他會怎麼指揮我們這群每次都搶拍的"],
    [/一天唱兩場/,"翻到五月天一天唱兩場那篇。八個小時欸，我光把同一天的照片分成上下半場就花了一個週末"],
    [/兩版曲序/,"《第二人生》你們習慣哪個順序？我先聽末日版，換到明日版的時候每一首都在等另一個前奏"]
  ];
  function noteThread(s,row,time,n,journal){
    const edited=s.coverage?.[row.id]!==undefined;
    const match=!edited&&reactions.find(([re])=>re.test(row.text));
    const text=match?.[1]||row.text;
    const accepted=journal.take(text);
    if(!accepted&&!edited)return false;
    journal.cover(row);
    const opts={fan:true,news:row.id,focus:row.member,fact:row.text,published:row.published,cycle:true,fresh:true};
    const fan=["archive","rain","tape","soda","blue","cut","lens","note"][n%8];
    const root=add(s,fan,text,time,{...opts,v:785+n%7500});
    if(match?.[3]&&journal.take(match[3]))add(s,match[2],match[3],time+41000,{...opts,p:root.id,v:142+n%318});
    return true;
  }
  // Input comes from this project's validateFeed. No profile, login or draft is used.
  function ingest(s,c,doc,now){
    if(doc?.project!==c.project||doc?.schema!==1||!Array.isArray(doc.entries))return false;
    const rows=doc.entries.map(({id,member,date,published,text,sources})=>({id,member,date,published,text,url:sources[0]}))
      .sort((a,b)=>b.published.localeCompare(a.published)||b.date.localeCompare(a.date));
    const prev=s.feed?.project===c.project?s.feed.rows:null;
    const changed=JSON.stringify(prev)!==JSON.stringify(rows);
    if(changed)s.feed={project:c.project,rows};
    const end=horizon(c,now),valid=rows.filter(r=>r.published<=end);
    if(!valid.length)return changed;
    const was=s.feedDay;
    if(!changed&&was===end)return false;
    s.feedDay=end;
    const existing=new Map((prev||[]).map(r=>[r.id,r]));
    const fresh=valid.filter(r=>r.published>(was||"")||existing.get(r.id)?.text!==r.text||existing.get(r.id)?.published!==r.published);
    const next=[...new Set(bands.map(id=>fresh.find(r=>r.member===id)).filter(Boolean))].sort((a,b)=>b.published.localeCompare(a.published));
    const journal=historyFor(s);
    const updates=prev?fresh.filter(r=>existing.has(r.id)):[];
    [...new Set([...updates,...next])].forEach((r,i)=>{
      if(!alreadyCovered(s,r))noteThread(s,r,now-86000-i*158000,seedNumber(s)+i+3,journal);
    });
    journal.save();
    return true;
  }

  // Only generated public posts participate. Strip the parts a template could swap
  // without changing the joke. Don't retain the player's text, names or media.
  function plain(t){
    return t.normalize("NFKC").toLowerCase()
      .replace(/[#@][\p{L}\p{N}_]+|怪獸|怪兽|溫尚翊|阿信|陳信宏|瑪莎|玛莎|蔡昇晏|石頭|石头|石錦航|冠佑|冠祐|劉冠佑|五月天|團長|主唱|鼓手|吉他手|貝斯手/gu,"")
      .replace(/[\p{P}\p{S}\p{N}\s]/gu,"");
  }
  function digest(t){
    let h=2166136261;
    for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);
    return h>>>0;
  }
  const automatic=p=>Object.hasOwn(people,p.a)&&!p.source&&!p.to;
  // Compare character triples, including across different authors and post types.
  // The postings lists avoid scanning every possible pair on every refresh.
  function matching(){
    const places=new Map(),exact=new Set(),lengths=[];
    return (key,store=true)=>{
      if(!key||exact.has(key))return false;
      const grams=new Set(),hits=new Map();
      if(key.length>=8){
        for(let i=2;i<key.length;i++)grams.add(key.slice(i-2,i+1));
        if(!store)for(const g of grams){
          const ids=places.get(g);if(!ids)continue;
          for(const id of ids){
            const n=(hits.get(id)||0)+1;
            if(n*2>=.60*(lengths[id]+grams.size)||n>=9&&n>=.82*Math.min(lengths[id],grams.size))return false;
            hits.set(id,n);
          }
        }
      }
      if(store){
        exact.add(key);
        const id=lengths.push(grams.size)-1;
        for(const g of grams){
          if(!places.has(g))places.set(g,[]);
          places.get(g).push(id);
        }
      }
      return true;
    };
  }
  const revision=r=>digest(r.published+"|"+r.text);
  function alreadyCovered(s,r){
    return s.coverage?.[r.id]===revision(r)||s.posts.some(p=>p.news===r.id&&p.fact===r.text&&p.published===r.published);
  }
  function historyFor(s){
    const hashes=new Set(s.phrases||[]),unique=matching();
    const used={...s.coverage};
    for(const p of s.posts){
      if(!automatic(p))continue;
      if(p.news&&!p.p&&!p.q&&used[p.news]===undefined)used[p.news]=revision({text:p.fact,published:p.published});
      if(p.fresh&&!p.cycle){hashes.add(digest(plain(p.t)));continue}
      if(!p.fresh||p.at>=(s.nextTick||0)-period*60){
        const key=plain(p.t);
        hashes.add(digest(key));unique(key);
      }
    }
    return {
      take(t){
        const key=plain(t),id=digest(key);
        if(hashes.has(id)||!unique(key,false))return false;
        hashes.add(id);unique(key);return true;
      },
      cover(r){used[r.id]=revision(r)},
      save(){
        // Keep well over a month of normal use without retaining post bodies.
        s.phrases=[...hashes].slice(-5400);
        // Old news must not turn into breaking news when its disposable thread is pruned.
        s.coverage=used;
      }
    };
  }
  function homeRows(rows,s){
    // Collapse repetitive legacy threads on the feed only. Keep the originals,
    // links, replies, interactions and every player post accessible.
    const pinned=new Set(s.accounts.flatMap(a=>a.likes.concat(a.reposts,a.marks)));
    for(const p of s.posts)if(!people[p.a]){
      if(p.p)pinned.add(p.p);
      if(p.q)pinned.add(p.q);
    }
    const out=[],seen=new Set(),legacy=matching();
    for(const p of rows){
      const keep=!automatic(p)||pinned.has(p.id);
      if(!keep){
        if(seen.has(p.id))continue;
        if(!p.fresh){
          const key=plain(p.t);
          if(!legacy(key,false))continue;
          legacy(key);
        }
        if(p.q&&seen.has(p.q)&&p.cycle&&!p.fresh)continue;
      }
      seen.add(p.id);
      if(p.q)seen.add(p.q);
      out.push(p);
    }
    return out;
  }
  function evolve(s,c,now){
    const changed=s.day!==byDay(now)||s.stage!==c.stage;
    const upgrade=!s.rotation;
    const intro=!!s.nextTick&&!s.rotation?.voices;
    const adultIntro=!!s.nextTick&&adultFeed(c)&&!s.rotation?.adultVoices;
    if(!changed&&!upgrade&&!intro&&!adultIntro&&s.nextTick>now&&s.nextTick-now<=period)return false;
    const journal=historyFor(s);
    if(changed){
      const start=s.posts.length;
      advance(s,c,now);
      const skipped=new Set(),daily=s.posts.splice(start);
      for(const p of daily){
        // Drop the entire generated branch if its lead would be a rerun.
        if(skipped.has(p.p)||skipped.has(p.q)||!journal.take(p.t)){skipped.add(p.id);continue}
        p.fresh=true;s.posts.push(p);
      }
    }
    if(upgrade&&s.nextTick>now)s.nextTick=now;
    tick(s,c,now,journal);
    // Give a pre-existing save new conversations immediately, without
    // advancing its clock, replacing old posts or re-sending notifications.
    const member=bands.indexOf(s.rotation.first);
    if(intro)riff(s,bands[(member+1)%5],now-153000,"drag",journal);
    if(adultIntro)riff(s,s.rotation.first,now-97000,"want",journal);
    s.rotation.voices=true;
    if(adultFeed(c))s.rotation.adultVoices=true;
    journal.save();
    return true;
  }
  // Small, self-contained conversations. Each has its own speaker and subject.
  // Optional last line is a follow-up by the author and can surface later as a quote.
  const specialists=["pick","pen","bass","wood","kick"];
  const scenesByMember={
    monster:[
      ["pick","我爸聽我練了一個月怪獸的譜，剛剛第一次敲門問我是不是換歌了\n爸我終於彈到第二頁了","ray","第二頁有沒有比較好過","第三排又叫我回第一頁，我真的會哭"],
      ["trade","想換一張怪獸。條件只有一個，兩隻耳朵都有露出來","salt","妳是在辦護照喔","換到了！我要做小狗造型的卡套，耳朵的位置差一點都不行"],
      ["salt","怪獸推互相傷害大賽\n請放一張你花最久對焦結果焦在麥克風上的圖","cut","我的麥克風網子連凹了幾格都看得出來","恭喜這串已經可以出版一本器材型錄"],
      ["pick","以前彈吉他只怕按錯弦，現在看怪獸的手才知道放開的時間也很要命","wood","把伴奏關掉會聽得特別清楚","試過了，原來我還有一條弦從頭響到尾都沒發現"],
      ["dream","夢裡在唱片行遇到怪獸，我整個人超冷靜地走過去跟他說，這邊結帳\n原來我在上班","soda","下次記得問他有沒有會員","午休睡回去只剩店長跟我說要盤點"],
      ["mei","我哥剛剛在家裡喊怪獸，我從房間衝出去，以為電視有訪問\n他們在陪小孩玩超人","uni","那妳演哪個","已經躺在地上當被踩壞的大樓了"],
      ["ship","信獸那篇我刪掉一大段旁白，只留怪獸把副駕的椅背往後調。讀者問我為什麼要寫他在修車\n好我加回去","reverse","妳至少讓阿信先上車吧","加了安全帶那一聲，有人說這版比較好，我鬆一口氣"],
      ["ray","我會想把怪獸的節奏吉他單獨拿出來聽一遍。主旋律太好記，常害我漏聽那些很輕的切分","bass","終於有人講伴奏！我每次都先被低音帶走"],
      ["dusk","聽到店裡兩個人說團長好可愛，我差點接一句對啊怪獸超可愛。他們在講旅行團","salt","都要出國了還沒下班啊妳"],
      ["cut","手滑把一段怪獸的直拍放成倒帶，撥片自己從空中飛回掌心。我笑到剪不下去","pick","拜託留一版倒著的","沒想到第一個跟我要檔的是我們社團教魔術的"],
      ["guard","喜歡怪獸也可以單純覺得他帥吧。到底為什麼自介寫團長推還要被抽考效果器","uni","考完有送嗎？有送的話我念一下"],
      ["tape","整理以前寫給怪獸的信，第一行寫請你一定要看完，第二行就再見了。小時候好有效率"],
      ["pick","我新買的背帶終於到了。我對著鏡子調成怪獸照片裡的長度，手差點摸不到琴","wood","妳先調成自己手舒服的位置啦","調好了，現在最大的障礙是鏡子前面那隻貓"]
    ],
    ashin:[
      ["pen","我用阿信的名字測試新買的筆會不會暈開，紙的背面現在整排都是陳，老闆走過來問我要不要試寫一下別的姓","soda","林好寫，兩個木就好","寫了林，結果手自己接了北"],
      ["dream","阿信在夢裡幫我留了一個位子。那麼大一間教室他偏偏把我安排在投影機旁邊，要我幫他按下一頁","uni","他看起來很信任妳的專業","今天簡報真的有比較順，我決定當成職前訓練"],
      ["salt","阿信推的手機容量到底多少？我的臉部辨識把他戴眼鏡跟沒戴眼鏡分成兩個人，還有一個叫做貓","mei","妳點進貓看看啦","貓那格是我妹的貓跟他一起入鏡的電視，我道歉"],
      ["pen","試著把一段自己寫的字唱出來才知道一個「的」有多礙事。想到阿信寫詞還要顧旋律我先躺一下","ray","錄下來隔天再放常常會有答案","早上聽了，決定連前面整句一起刪"],
      ["archive","十幾年前替阿信建的資料夾名叫永遠不要刪。結果今天前面有個空格，跑到硬碟最上面，還真的一直沒刪","tape","我的是重要文件，考試資料反而叫雜物"],
      ["ship","我朋友要我用一句話講完這篇信莎同人。阿信本來只想借一支筆，瑪莎說你上次也這樣講，然後我寫了九頁","side","有人能借我一支筆嗎 我要抄網址","印出來試排才發現第十頁真的只有一支筆"],
      ["rain","以前唱阿信的歌，最怕被人聽見自己破音。昨天朋友唱錯半段我才發現，有個人一起唱錯比唱對快樂好多"],
      ["hot","剪阿信的講話片段能不能別剛好切在他說可是的地方。可是什麼啦，我都快替他憋死","blue","我還遇過下集從三分鐘後繼續的"],
      ["cut","我家電視有個功能，按暫停太久螢幕會變暗。剛才我媽路過還以為我在跟黑畫面裡的阿信談心","dream","有在談的話可以排隊嗎"],
      ["trade","用透明片印阿信的小卡，拿去試色的時候背後剛好有人走過去，主唱穿了三秒鐘的花襯衫","reverse","這個玩法我喜歡，拿去對著窗外試一下","窗外是隔壁大樓的鷹架，他現在在施工"],
      ["dusk","手機換了，第一件事是把阿信照片設成桌布。第二件事是研究怎麼把時間從他鼻子上面搬走"],
      ["pen","有時候聽阿信唱到一句尾巴，自己會忍不住先偷吸一口氣。我坐著欸，到底在累什麼","kick","旁邊的人搞不好還在空踩大鼓"],
      ["soda","阿信的名字不能隨便當鬧鐘標題，我今天一醒來看到螢幕上寫阿信，反射動作按掉又打算等他再打來"]
    ],
    masa:[
      ["bass","拿耳機給朋友聽瑪莎，她聽了一分鐘問我，妳說那個會讓我不自覺一直點頭的嗎\n對啦就是那個","kick","我替鼓手申請共同監護權","兩位請自己協調，我朋友現在點到瀏海都亂了"],
      ["uni","我媽問我瑪莎是哪個，我說拿貝斯的。她說對不起我現在只分得出有坐跟沒坐的","wood","那她至少已經會認冠佑了"],
      ["side","寫石莎有件事很難。瑪莎講到第三句石頭還沒回，我自己就好想插嘴","reverse","換個視角，石頭其實在打字","有救了，剛把他那句改成一張貼圖"],
      ["bass","我跟著瑪莎的片段練，鄰居說最近終於有在彈了。謝謝，前兩週我都插著耳機","pick","所以現在是誰先把耳機拔了","我原本只打算拔一邊起來聽門鈴"],
      ["salt","我本來要截瑪莎一張可以拿來回主管的表情，找完一圈覺得我還是想保有這份工作","soda","下班再傳給同事就好","傳了，她做成貼圖，群組名稱叫請小心使用"],
      ["guard","看見有人問瑪莎唱的和聲在哪裡，底下給了六個不同時間。我六個都去聽了，謝謝，這種架可以多吵"],
      ["lens","拍瑪莎很難的地方是風一來我就開始欣賞頭髮，手指忘了按快門","cut","至少妳還看到了，我一直看著剩餘張數"],
      ["trade","請問有人交換瑪莎書籤嗎？我把自己那張夾在圖書館的書裡還回去了","tape","妳還記得借哪本嗎","找到了！櫃台把它跟一堆悠遊卡放在同一盒，好想知道其他人的故事"],
      ["bass","今天搭車認真聽整首歌裡瑪莎什麼時候停手。空一下再進來那裡真的比一路彈滿還爽"],
      ["dream","夢到我跟瑪莎約去吃麵，他先問我辣椒要不要另外裝。醒來肚子好餓，對這個夢毫無抵抗力","dusk","妳至少有吃到一口嗎","沒有，錢倒是我付的"],
      ["mei","瑪莎兩個字被輸入法改成馬殺雞。我朋友非常自然地接那我也要按肩頸，我們已經訂好時間了"],
      ["reverse","把瑪莎畫進四格漫畫以後，第一格的對話框就把後面三格佔滿了。我對白已經刪過兩次","pen","把那個框翻面直接當下一頁試試"],
      ["rain","喜歡瑪莎的理由今天又多一條，我跟一個從沒見過面的貝斯手媽媽在留言區聊了半小時怎麼挑耳塞"]
    ],
    stone:[
      ["wood","我以為我在學石頭怎麼刷弦，朋友看了影片說我只有眉毛跟他動得一樣","pick","眉毛會了手就快了","錄第二次我特地壓住眉毛，結果連節拍一起停掉"],
      ["rain","石頭推來報到。唯一的困擾是搜尋關鍵字常常跑出一整排礦石，可是昨天真的挑到一顆很好看的","uni","歡迎入雙坑","寄到了，我現在有一顆小石頭陪我看石頭"],
      ["cut","想剪石頭跟怪獸的左右聲道對照，剪完才發現自己耳機戴反\n先不發了 我去冷靜","bass","先不要刪專案 拜託","調回來了，旁邊那行超大字的左跟右是寫給我自己看的"],
      ["side","大家幫忙想一下，石莎同人本封面畫兩把琴會太明顯嗎？我希望拿去影印的時候店員不知道我在寫什麼","reverse","妳封底那兩行石頭跟瑪莎的名字要不要先拿掉"],
      ["wood","剛開始練琴不懂為什麼有些人只想聽石頭的木吉他。今天輪到我把音量調到剛好能聽見換和弦時的摩擦聲"],
      ["soda","同事看我把石頭的桌曆翻回去，以為我昨天的工作沒做完。對，還沒看夠","salt","我整本翻完還停在一月"],
      ["dream","夢裡石頭叫我幫忙顧一下吉他，我抱著站了好久，旁邊有把椅子，上面坐著我的包包","uni","包包比較會照顧自己欸"],
      ["lens","把石頭側臉畫完丟給朋友看，她問背景那顆愛心是不是刻意的\n那是我畫壞的耳朵","pen","留著啊 它看起來很真心"],
      ["guard","為什麼講石頭那一段好聽，底下就一定會有人急著問那怪獸咧？兩隻耳朵我都有在用耶"],
      ["trade","石頭小卡裝進卡套後剛好露出衣服的領口。我縫了一個小圍巾，現在卡片抽不出來了","mei","我比較想問那個尺寸的毛線哪裡買","拆舊襪子的，先說有洗過"],
      ["wood","大家練石頭那段會先把右手單獨拿出來練嗎？我左手只要一加入整個人就像剛學會走路","kick","先把弦悶住刷，我用筷子練鼓也先躲開碗盤"],
      ["tape","今天刪掉一個名字叫石頭清晰版的舊檔案。只有聲音，整段畫面都是我的手掌。難怪我一直找不到那個清晰版"],
      ["side","有人想交換石頭的手繪明信片嗎？不管畫風。我這邊的吉他有一點像茄子，先坦白"]
    ],
    guanyou:[
      ["kick","昨天跟著冠佑打空氣鼓，手舉起來才想到我在公車上。司機幫我開門了","uni","所以妳下車了嗎","下了啊，走一站的時間剛好把後面聽完"],
      ["cut","冠佑推教我一招，先把影片拉到最後全員謝幕，確認自己站的角度到底看不看得到鼓台","kick","我一看才發現整晚都在拍鈸的背面"],
      ["dream","好想知道喜歡冠佑的人都夢過什麼。我夢到陪他去配眼鏡，輪到我看視力表之後他就下班了","mei","所以他到底是客人還是店員","我想了一整天，夢裡只有我沒搞懂"],
      ["kick","拿兩支鉛筆練冠佑的節奏，掉到桌下那支我撿了四次。現在鉛筆盒只剩一支了","wood","綁繩子如何","謝謝提議，我試了一次，現在它們是雙截棍"],
      ["salt","裁圖的人可以分一點良心給冠佑嗎？看到全員合照的標題，點開只剩眼鏡上面那道反光"],
      ["side","冠莎文寫到瑪莎跟冠佑吵誰去按電梯，忽然想起我前兩頁把場景放在一樓平房","reverse","加地下室","成了，還順便多一段停車場番外"],
      ["lens","相簿裡冠佑最好看的一張有點歪。我眼睛不知不覺跟著歪，看完才發現整車窗戶都斜的","cut","我剪鼓手鏡頭會先開格線，靠感覺通常會暈"],
      ["kick","耳機壞掉只剩一邊，居然聽見一些平常被我忽略的小鼓聲。很想聽冠佑單獨示範給完全沒學過的人聽"],
      ["soda","我弟第一次跟我看五月天，回來唯一記得的是冠佑，理由是他覺得全團那張椅子最好坐","kick","弟弟要不要先試著坐下來手腳同時上班"],
      ["trade","冠佑的飯繪貼紙做好了！請朋友試撕的時候鏡框還留在底紙上。現在正在加粗第三次","pen","做成可以自己配眼鏡的換裝貼紙咧","妳害我又開了一個檔案"],
      ["guard","我自己也愛看冠佑被虧，但有人發打鼓的影片，能不能至少讓底下前三則留言在講打鼓"],
      ["dusk","失眠想說跟冠佑一起數拍子很催眠吧。半小時後我正在找鼓棒的尺寸表","bass","買之前先跟樓下打個招呼"],
      ["kick","第一次跟老師說想練到可以打完五月天一首歌，今天真的沒停下來過。終於敢把冠佑的照片貼回譜架上了"]
    ]
  };
  // The private side of a storyline is never used to write fan posts. These
  // are little public exchanges, with their own punchlines and reply targets.
  const adultFeed=c=>c.year>=2006&&(c.adultFeed??c.modern);
  const sharp={
    monster:[
      ["怪獸你那件黑Ｔ到底是洗到領口爛掉還是他媽本來就長這樣\n我爸拿去擦車的那件都比你挺","pick","妳上個月買同款多少錢","不要在公開場合討論我腦子有病的事"],
      ["幹 怪獸最欠揍的就是彈完一大串那個臉\n一副『啊你不會喔』\n對啦我他媽不會","pick","妳還在第一小節喔","第二小節了 請道歉"],
      ["怪獸你再把自拍角度壓低一點就可以順便照胃鏡了","lens","他有拍到眼睛我已經很感恩","那是眼鏡反光 大姐"],
      ["怪獸的衣櫃打開是不是有五十個存檔 全部都是同一關 幹","guard","黑的也有分啊","對 水洗黑 炭黑 死不肯丟的那件黑"]
    ],
    ashin:[
      ["阿信這個瀏海我真的幹你娘\n剪到一半設計師收到防災警報是不是","guard","我覺得吹開就好了","妳吹 我去拔插頭"],
      ["阿信到底哪來的自信把這種爛諧音講完還停下來等人笑","uni","那個笑最大聲的是誰","我啊幹 有衝突嗎"],
      ["阿信自拍那個濾鏡開成這樣到底要幹嘛 眉毛快他媽辦離職了","pen","痣還在嗎","我把亮度拉到最低才把它救回來"],
      ["我喜歡阿信跟我覺得那頂帽子醜到靠北是可以同時成立的 不用再私訊我","dream","帽子拿掉呢","可以結婚"]
    ],
    masa:[
      ["瑪莎那張嘴真的很賤 欠人家拔麥克風\n誰有沒消音的版本","bass","妳要哪一段","他嘴巴有動的全部"],
      ["幹瑪莎頭髮再甩大力一點 我辛苦對焦三分鐘就拍到一張海苔","cut","海苔可以發嗎","我正在幫海苔調色"],
      ["瑪莎那篇文看到一半有夠想罵髒話 蔡昇晏你他媽鍵盤的逗號到底在哪","uni","要捐他幾個嗎","不要 他會拿去排一張臉"],
      ["誰跟我說聽瑪莎彈貝斯能靜下心來的 出來 我練到現在很想砸琴","bass","妳速度開多少","原速啊\n好啦幹 0.6"]
    ],
    stone:[
      ["石頭你他媽幹嘛把吉他背那麼低 我學你照鏡子才發現我只剩半截腿","wood","你們兩個的問題可能不在背帶","謝謝 可以閉嘴了"],
      ["石頭一笑我就知道完了 又要聽他一本正經講一些超級沒營養的屁話","guard","妳耳機戴反了","幹難怪一直在聽另一邊笑"],
      ["我求石頭那張近照是想看臉 拜託不要再給我一張比我前途還糊的圖了","lens","那張是我拍的","寶妳還有別張嗎"],
      ["石頭把袖子剪成這個鬼樣子真的有夠靠北 一件好好的衣服是欠你多少","redpen","那妳把手臂那張刪掉","幹 衣服有罪 手臂無罪"]
    ],
    guanyou:[
      ["冠佑他媽的到底是鼓手還是威力在哪裡 找到他的時候片尾名單都跑完了","kick","妳看左上角","那是鈸 幹"],
      ["冠佑你那個笑話真的爛到我想下車\n最賭爛的是我剛剛在公車上想起來又笑了一次","soda","在哪站下的","過兩站了 操"],
      ["冠佑到底怎麼有辦法把一件襯衫穿得這麼像要來跟我收管理費","redpen","妳家幾樓","我去樓下等他就好"],
      ["每次都有人問我到底看上冠佑哪一點 幹 我也想知道 你讓導播先拍到人啊","kick","我有一張正臉","開價"]
    ]
  };
  const afterHours={
    monster:[
      ["怪獸把 pick 含在嘴裡那張\n我想用嘴拿走\n對 我知道用手比較快 我沒在趕時間","redpen","他有一整盒可以送妳","那盒妳拿走 我只要他嘴上那片"],
      ["幹好想跟怪獸接吻 想勾著那條銀鍊把他拉低一點 親到冰冰的鍊子貼在我鎖骨上","silk","銀鍊那句我看了三次","我打完才發現我手在摸自己的脖子"],
      ["我對怪獸彈琴那雙手的幻想很單純\n想讓他單手扣著我兩隻手腕試試看","pick","我點進來之前真的以為妳要討論和弦","我也沒說要鬆開啊"],
      ["想坐怪獸腿上聽他調弦 他調他的 我親我的耳朵後面那一小塊","redpen","妳怎麼親自己的耳朵","幹 他的啦 我字都打不好了"]
    ],
    ashin:[
      ["我想睡阿信。打了三行在分析他的低音 覺得還是第一句最準","redpen","那三行呢","大意是想他貼在我耳朵旁邊再低一點"],
      ["阿信那件白襯衫到底誰扣到最上面一顆的\n我想坐他腿上一顆一顆解回來","silk","從哪顆開始","下面 我有我的理由"],
      ["我腦內的阿信還戴著眼鏡 低頭跟我接吻的時候鏡框碰到鼻子 我伸手要摘又捨不得\n靠北我在捷運上笑出來","redpen","妳先刷卡出站","我坐過頭了"],
      ["阿信扶麥架那一下我暫停了\n想把他的手拉過來放我腰上 給他試試看我有多好摟","dream","我剛還在幻想他牽我去買早餐","妳那個是隔天早上"]
    ],
    masa:[
      ["瑪莎長頭髮真的很要命 我想親他的時候幫他把頭髮撥到耳後 親一半又掉下來 再親一次好了","silk","髮圈借妳","不要 多管閒事"],
      ["很想跟瑪莎吵到一半扯著他衣領親下去\n沒別的 我想知道那張嘴到底能安靜幾秒","redpen","三秒吧","那我再親"],
      ["瑪莎的手指按在貝斯弦上那個特寫 我承認我腦子裡已經把貝斯換成我了","bass","四條弦妳要當哪一條","我要當他抱著的那塊"],
      ["聽瑪莎笑到聲音沙沙的 我腦內已經在他耳邊講髒話了 想聽他笑得更低一點","uni","妳麥克風沒開吧","幹我真的去看了一眼"]
    ],
    stone:[
      ["看石頭那個手臂我只想知道一件事 他能不能把我抱上流理臺接吻","redpen","瓦斯先關","我連廚房都還沒買"],
      ["想穿石頭那件大到能蓋過大腿的襯衫\n只穿那件\n我哪個字打得不清楚嗎","silk","說清楚了 我還想聽","我想拿他的手量下襬"],
      ["石頭彈木吉他那張 我想從後面抱著他 把下巴擱他肩膀上 然後咬一口","wood","妳這樣他怎麼彈","我付錢買的專輯會自己播"],
      ["腦補了一下跟石頭接吻的時候手抓他哪裡比較好\n我選後頸 有人要換答案嗎","redpen","我選手臂","好 那我另一隻手有地方放了"]
    ],
    guanyou:[
      ["我想幫冠佑摘眼鏡 摘到一半就親下去 最好那隻鏡腳還勾著我頭髮","redpen","妳這樣會扯到頭皮","值得"],
      ["冠佑打鼓那雙手臂 我好想被他從背後整個圈住 然後故意往後蹭一下","silk","最後那句有必要嗎","整篇只有那句有必要"],
      ["對不起我又在幻想跟冠佑親到眼鏡起霧了 這次我有進步 我有隨身帶拭鏡布","kick","妳準備得比我去看演唱會還齊","我還挑了口紅"],
      ["冠佑捲袖子那幾秒我就一個想法\n想伸手拉他領帶讓他彎腰 然後我就不用踮腳親了","dream","身高差好可愛喔","對 就是妳想的那種純愛 嗯"]
    ]
  };
  // A post can pick up a second conversation long after the original exchange.
  // Keep the whole chain together for visibility, blocking, pruning and replay.
  function riff(s,member,time,kind,journal){
    const n=digest(seedNumber(s)+"|riff|"+member+"|"+kind+"|"+time);
    const spicy=kind==="want",lead=spicy?"wine":"salt";
    const row=shuffled((spicy?afterHours:sharp)[member],n).find(x=>journal.take(x[0]));
    if(!row)return false;
    const [text,b,answer,retort]=row;
    const opts={cycle:true,fan:true,fresh:true,focus:member,spicy,riff:kind};
    const root=add(s,lead,text,time,{...opts,v:84+n%7999});
    s.rotation.author=lead;
    if(journal.take(answer)){
      const reply=add(s,b,answer,time+13000+n%53000,{...opts,p:root.id,v:27+n%524});
      if(journal.take(retort)){
        const quote=n%4===0;
        add(s,lead,retort,reply.at+(quote?period+n%period:18000+(n>>>4)%87000),
          {...opts,[quote?"q":"p"]:reply.id,v:35+n%301});
      }
    }
    return true;
  }

  // Keep the writers active once the member-specific anecdotes have run out.
  // Each response belongs to a particular ending, not a random comment bank.
  const banter={
    drag:[
      ["razor","lens",["看完~那張仰拍我真的一肚子火","哪個天才教~把鏡頭放那麼低","放大~那張自拍我以為我螢幕壞了","~是有多恨前鏡頭","我不想再替~的拍照技術講話了","每次~自己拿起手機我都先罵一句幹"],
        [["媽的 這角度只有手機掉進馬桶才拍得出來吧","防水功能業配嗎"],["我家樓下的監視器都還會幫忙對焦","妳家樓下拍到過最清楚的是妳的安全帽"],["我爸辦護照被退的照片差不多就長這樣","所以妳要不要那張無字的"],["背景那盆植物的臉都比他清楚","植物有臉？"],["閉著眼睛按快門也不會慘成這樣吧","等一下 我去試"],["這種死亡角度還能讓我存圖 我真他媽的沒救","已經在妳首頁看到了"]]],
      ["salt","guard",["~這件外套是有什麼把柄在他手上","完了 ~又穿到我最討厭的那件","~的衣服有些真的很難替他圓","到底誰敢跟~說那件很好看","看~那件衣服我就知道今天留言區又要關了","幹為什麼每次我推坑剛好都挑到~穿這件"],
        [["說像我家窗簾都是在侮辱我家窗簾","昨天說想換窗簾的人是妳吧"],["脫了啦拜託 我是認真的","妳這個訴求有點可疑"],["我媽看完問我那是團服還是懲罰","阿姨嘴比妳毒"],["標價少兩個零我都嫌貴 靠北","妳購物車先打開"],["美術課打翻顏料都沒這麼髒","有沒有一種可能 那是我調的色"],["粉絲濾鏡開到最大我也只能誇他有穿","這已經算進步了"]]],
      ["razor","uni",["重聽~講那個笑話我還是想罵人","~一副要講重點的樣子把我騙進去聽幹話","我上輩子造什麼孽要聽~講這種爛梗","~怎麼可以對自己講的屁話這麼滿意","~講完自己先笑這點真他媽討厭","又有人把~講幹話那段推給我"],
        [["我朋友問這段要錢嗎 我說對 她說我是問有沒有倒貼妳","妳朋友要不要開帳號"],["我連個哈都懶得打 我的嘴角給我放下來","管不住的還有妳的轉發鍵"],["這種程度我在家聽我爸講就好了 我爸還會幫我切水果","叔叔缺聽眾嗎"],["我戴耳機都替隔壁的人尷尬","耳機有連上嗎"],["哪天他正常講完一句話我一定放鞭炮","省下來的錢夠再買一張票"],["到底誰在下面喊好可愛 他都幾歲了\n算了我也有喊","現場收音有妳 不用自首"]]]
    ],
    want:[
      ["silk","redpen",["我有個關於~襯衫的下流念頭","每次看到~的領口開著就想伸手","~穿襯衫根本就犯規吧","我夢裡的~還穿著那件白襯衫","救命 我又在想~鬆領口那個動作","~襯衫那張圖我拿來配了半篇夢文"],
        [["想揪著領子把他拉到我嘴邊","妳先放開妳自己的衣領"],["我只想親鎖骨 一下就好\n騙人的","打到第二行才想起來要誠實喔"],["想把口紅蹭在他領子裡面 只有我看得到的地方","哪支色號 這很重要"],["領口那裡要是有我咬的印子就好了","妳先去咬個麵包墊一下"],["我在想如果我穿著那件坐他腿上 他會先看我哪裡","妳上一條還在問洗衣精的事"],["我想伸手從第二顆釦子的縫鑽進去 摸一下心跳有多快","是妳的比較快吧"]]],
      ["wine","silk",["~的手我真的可以看一整晚","我承認我對~有一些手控才懂的妄想","只截了~的手 怎麼還是這麼色","我對著~手背上那條筋放空了快十分鐘","~的手到底怎麼長的 好煩","我朋友問為什麼我畫~只畫到手就停筆"],
        [["我想被他用拇指把剛親花的口紅抹掉","抹完還要補嗎"],["想跟他十指交扣 手背貼在床單上的那種","床單兩個字好得很"],["腦內那隻手正托著我的後頸 我只差一公分就親得到了","那一公分我幫妳推"],["我想拉著那雙手環上自己的腰 再往裡收緊一點","怎麼有人連力道都想好了"],["好想含一下他的指尖 靠 我真的送出了","別刪 我已經看完了"],["我腦補他捏著我下巴讓我抬頭 還沒親到就臉紅了","妳現在知道為什麼要關鏡頭了吧"]]],
      ["wine","redpen",["~笑出氣音的時候我真的滿腦子黃色廢料","重播~那句晚安重播到我開始想歪","耳機裡~的聲音也太近了吧","~那個尾音是想逼我寫什麼","剛聽完一小段~的聲音 我開始想入非非了","~講話聲音一低我就開始做夢"],
        [["想聽他用這個聲音在我耳邊叫我的名字 然後我轉頭親他","妳名字三個字夠用嗎"],["我想把他推回沙發裡跨坐上去 聽他還能不能講這麼穩","妳上禮拜買沙發就在想這個喔"],["腦內已經親到他開不了口了 有事請晚點再說","我就想問妳要不要一起訂便當"],["我想躺在他懷裡聽他講話 感覺他的喉結在我嘴唇底下動","連觸感都有 妳耳機哪一牌"],["夢裡我蒙住他的眼睛讓他猜我下一口要親哪裡","看不出來妳這麼會玩"],["今晚想跟他睡 覺可以明天再補","妳明早八點要打卡"]]]
    ]
  };
  // More topics for long-running saves. The person pushing back can also
  // riff on the subject when the punchline's own reply has already been used.
  const lateTopics={
    drag:[
      ["razor","guard",["~今天那撮頭髮是怎樣","欸 ~的瀏海可以先借我看一下嗎","看完~的頭我把剪刀收起來了","每次我覺得~的頭髮有救了","~這顆頭到底有沒有人要負責","~頭上那一小撮我真的看不下去"],
        [["幹 是安全帽拿下來又騎了三公里嗎","逆風吧"],["那個弧度跟我掀開泡麵蓋一模一樣","妳連宵夜都要看他喔"],["風吹成這樣叫天災 花錢剪成這樣我叫警察","拜託先讓他洗頭"],["造型師可以來領獎了 最佳破壞獎","頒獎的時候妳又搶第一排"],["我拿我家狗剪壞那次給我媽看 她說狗贏","狗的部分可以發一下嗎"],["到底誰每次都說好可愛 害他以為自己剪對了","我啊 怎樣"]]],
      ["salt","trade",["~周邊誰在設計的 滾出來","我對著~的周邊罵了十分鐘","~這批東西是在考驗誰的信仰","看到~那張周邊開箱我笑到快往生","出~周邊前有沒有人先問過正常人","我朋友剛傳~的周邊給我 還附一個問號"],
        [["幹 把臉印那麼大是怕我走丟不會認主人嗎","我看也沒認錯啊"],["我就問 這配色連夜市射氣球的都不好意思送吧","妳上次還為了它多排一圈"],["我媽看完默默把她買菜送的那個收起來 怕我搞混","阿姨那個有幫我留嗎"],["三小啦 醜的那款還比較貴","還好妳買的是整組"],["不准傳連結給我 我真的會買 幹","不用傳 妳填單了"],["上面那行英文字是要逼死哪個美編","我是美編 已請假"]]],
      ["salt","cut",["~那段直拍誰剪的","幫~剪片的人跟我出來單挑","我跟~的飯拍大概八字不合","開開心心點進~的特寫","求一個~的正常版本 拜託","我今天一定要罵一下~那段影片"],
        [["好不容易拍到臉了 幹 轉場是一顆會旋轉的愛心","愛心裡還有一張臉 妳看仔細"],["前面二十秒比我的論文還長 重點他媽半秒就過去了","妳的論文先寫完"],["慢動作慢到我樓下等紅燈的人都回家洗完澡了","好處是很好截圖"],["水印放鼻孔上面 妳怕他偷吸走是不是","我幫妳問一下字體"],["幹 音樂換掉就算了 怎麼還有罐頭笑聲","我以為那是妳的聲音"],["拉近一點會死喔 我在看哪一粒米","穿黑色那粒"]]]
    ],
    want:[
      ["silk","redpen",["我現在對~的眼鏡有點想法","我夢到~沒把眼鏡拿下來","~戴眼鏡那張我重看了不知道幾次","有人跟我一樣看~推眼鏡會想歪嗎","聽我說 ~那個鏡框真的有差","第三次為了~戴眼鏡開一篇新草稿"],
        [["想試試接吻時扶住鏡框會不會比扶他的臉難","兩隻手分開用啊"],["我希望他低頭看我 慢慢的 從鏡片上面看 然後我就要親他了","妳打到後面突然很急"],["想伸手勾掉他的眼鏡 再湊近問他 這樣呢 看得清楚嗎","近視的我先說 看不清楚 再近一點"],["我就喜歡隔著鏡片跟他對看 手已經在解他釦子那種","給妳十秒 這段不准刪"],["想把他眼鏡摘下來放床頭 然後讓他自己來拿","妳床頭櫃不是堆滿娃娃嗎"],["他都不用親我 我自己會過去 只要別把眼鏡拿掉","好 今天少一個步驟"]]],
      ["wine","silk",["夢到跟~睡到下午才醒","鬧鐘響之前我正好夢到~","啊 又做了一個很不想醒的夢 對 又是~","我剛起床就把~寫進草稿了","夢裡我跟~只蓋一條被子","好想跟~賴在床上 什麼事都不做"],
        [["我想拿他的手臂當枕頭 抬頭就親得到下巴","親完換我幫他手臂復健"],["想鑽進他懷裡把腳塞到他兩腿中間 冬天欸","妳最好真的只是怕冷"],["我的部分是只露出一顆頭 等他靠近再把他一起拉進被子","這個畫面可以畫嗎"],["我會故意跟他搶被子 直到他連人帶被一起抱回去","我剛拿棉被試了一次"],["希望我的鬧鐘是貼著他胸口聽到的心跳 然後賴床 再親一下","妳這種鬧鐘永遠不會準時"],["我想試試把他吻醒 再閉眼裝睡讓他吻回來","等一下 我枕頭要換個面"]]],
      ["silk","redpen",["~那個腰真的有夠過分","我朋友問為什麼我剪~都只剪到腰","我盯著~的皮帶看了整首","~一抬手露出腰那裡我就沒在聽歌了","~的腰我從昨天想到今天","誰拿那張~的腰當桌布 我也要"],
        [["很想兩隻手去圈一下 量完順便把自己貼上去","量完麻煩回報尺寸"],["想從後面摟著他的腰 摸到他怕癢 再看他轉頭讓我親","妳的手是還打算往哪走"],["我想把手勾在他褲耳上 直接拉過來 不想等了","我還在想褲耳是什麼妳就親上了"],["腦子裡已經在想我的手從哪裡伸進他衣服比較順了","沒想到妳還講究動線"],["想把臉埋進他腰側 衣角掀起來一點就可以親到那一小塊","我剛剛跟著低頭了"],["我覺得我兩手抱得住 想試試 還想留個口紅印當記號","妳昨天新買那支不是不沾杯嗎"]]]
    ]
  };
  const margins={
    drag:[
      ["妳拍一張示範一下啊","這時候我就會想起妳那顆摔過的鏡頭","同一張我盯著看了五分鐘","誰有原圖 我需要自己判斷","下次見面我換這個角度拍妳","相機前面那層膜有撕掉嗎"],
      ["先問一下 有妳的尺寸嗎","我比較好奇背面長怎樣","上次撞衫那個人先不要說話","我幫他穿搭的模擬圖畫好了","妳穿去上班讓大家投票","不要讓我在二手社團看到妳求同款"],
      ["妳打成文字怎麼更難笑了","下面已經有人幫他解釋了 好慘","上次在車上學他講話的是誰","我笑出來的事還有誰知道","沒辦法 我跟他笑點同一個高度","妳真的可以去台上幫他接話"],
      ["我有找到另外一邊的照片 那撮還在","妳那個設計師也沒好到哪去","長出來就好了吧 大概","請問我現在可以笑了嗎","拿帽子試一下","好啦他至少髮量還有贏妳"],
      ["先說我是不會幫妳扛回來的","我怎麼覺得妳家裡已經有了","妳跟我媽看到帳單講一樣的話","那我的份也麻煩妳了","可以不要邊排隊邊罵嗎","發票要存好欸"],
      ["我有一個沒有剪過的版本","妳到底在哪個角落挖到的","剪片的人剛剛好像按讚了","我剛剛點進去才知道妳在罵什麼","很好 我也看完了 氣兩次","有沒有人能救這個檔"]
    ],
    want:[
      ["釦子現在還有幾顆","那件衣服的工作量好大","領口那邊幫我留個位置","這段我可以拿去寫嗎","在找類似的襯衫了 等我","妳有考慮過布料的心情嗎"],
      ["我只想問換成左手有差嗎","手控集合 這邊有人交作業了","可以借我看一下那張手嗎","手指的地方寫詳細一點","我到現在都還沒看到他的臉","掌心那邊也講一下嘛"],
      ["這段用耳機聽真的差很多","同一段我只聽到我媽叫我吃飯","這個音量隔壁聽得到嗎","原來這就是妳一直單曲循環的原因","那個停頓可以再說一下嗎","好 從今天開始只戴一邊耳機"],
      ["我第一次這麼在意鏡腳","我幫妳拿拭鏡布來了","所以金屬框還是膠框","在眼鏡行打工看到這篇真的很難忍","戴眼鏡的我現在有點不知所措","鏡片的視角可以寫一篇嗎"],
      ["妳明天不用上班嗎","下次睡前記得開勿擾","床的另一邊還缺人嗎","是誰說要調作息的","來不及了 我已經躺好了","我夢裡怎麼只有主管"],
      ["腰那邊真的不能怪妳","哪個機位 這關係到我今晚睡不睡得著","原來妳存的照片有上半身喔","我這裡有一張側面的","整串講到現在都沒人記得他的臉","我去找一下原圖支援"]
    ]
  };
  // After a busy week, let the second fan bring a related image or personal
  // anecdote of her own. Tie both halves to the topic under discussion.
  const sideStories={
    drag:[
      ["我爸也很愛那個角度|我昨天開到前鏡頭也差不多|我妹換了新手機也拍成這樣|借我手機的同事好像也有這個毛病","我相簿現在一打開整排都是鼻孔|反而有人來問是不是新濾鏡|拍立得才慘 還要花錢洗出來|我開始懷疑是不是有什麼我沒跟上的流行"],
      ["我朋友真的有那一件|我同事去年尾牙穿過很像的|我哥衣櫃裡有個差不多的東西|我剛剛去翻了一下我爸的舊照片 真的有欸","人家還會燙平喔|搭牛仔褲好像就沒有這麼慘|我還是覺得要看誰穿|遠一點看是還行啦 再遠一點"],
      ["我剛學給我男友聽|我講給同事聽了|我爸剛剛也聽了一遍|我拿去群組試了一下","現在只剩我在笑|對不起 真的有人笑|收穫一句辛苦你了|幹 我也被罵了"],
      ["我上個月也剪成這樣|我以前拿照片去剪結果就長這樣|我剛睡醒頭也是這樣|我自己拿剪刀修過一次 真的差不多","我是戴了兩個星期帽子|我媽看到沒說話 直接給我錢再去剪|妳罵他就算了怎麼連我一起罵|不過我沒這張臉"],
      ["我跟我妹一人買了一個|我去年買了類似的|我室友也有一個|我朋友送過我差不多的東西","拆開那天開始就沒再見過它|到現在吊牌都沒剪|上次搬家差點被我媽當垃圾丟了|最喜歡的部分是外面的袋子"],
      ["我剛在捷運上打開看|我給同事看過了|我在客廳放給我媽看了|剛剛一桌人輪流看了一次","人家問我為什麼要花錢看這個|旁邊的人問我要不要快轉|我差點被趕走|我還是很想要原檔"]
    ],
    want:[
      ["我選白襯衫|我喜歡黑的 那種有一點透的|領口鬆掉的那件可以嗎|那我要袖子捲起來那件","我想穿著他的衣服給他開門|比較想靠在他胸口咬釦子|我光想到布料貼在身上的樣子就不太行|幫我留一顆不要解 我自己來"],
      ["我選右手|左手有沒有人要|那我喜歡小指|我最喜歡他指節那塊","剛剛照著自己的手試了一下|我剛去找之前那張近照了|我可以親一下再還妳嗎|我畫過那裡 畫完比妳還誇張"],
      ["我那副耳機開到最大|我剛又聽了三次|上次聽他講話聽到睡著|我特地去找耳機回來聽","腦袋裡的他已經靠在我肩膀上了|閉上眼睛我連他的呼吸都想像得出來|我的夢文忽然有聲音了|這個聲音好適合在被窩裡講悄悄話"],
      ["我比較愛細框|那我要有點滑下來的那副|我偏心黑框|我選以前那副","靠近的時候先碰到鏡框也好可愛|想坐他腿上幫他擦眼鏡|我可以親到他不得不把眼鏡拿下來|想看他摘眼鏡的時候盯著我"],
      ["我夢裡的進度比妳慢一點|我早上的夢也差不多|我上次睡回籠覺有接到下一集|我夢裡比較慘","還在跟他搶枕頭|想親的時候被我家貓踩醒|他把我抱得好緊我一轉身就醒了|鬧鐘叫了兩次還沒親到"],
      ["我要站他後面|那我從旁邊來|我想坐在他旁邊|我腦內已經把吉他挪開了","剛好手可以搭他腰上|想試試看手指勾著他皮帶他還走不走得掉|衣襬掀一點點就好|讓我抱一下看是不是想像中那麼好抱"]
    ]
  };
  function aside(kind,index,k,journal){
    const [starts,ends]=sideStories[kind][index].map(part=>part.split("|"));
    for(let n=k;n<k+starts.length*ends.length;n++){
      const reply=starts[n%starts.length]+"\n"+ends[(n+Math.floor(n/starts.length))%ends.length];
      if(journal.take(reply))return reply;
    }
  }
  function extraRiff(s,member,time,kind,journal){
    const r=s.rotation,round=r[kind]||0,seed=digest(seedNumber(s)+"|"+kind);
    const list=banter[kind].concat(lateTopics[kind]);
    for(let tries=0;tries<list.length*36;tries++){
      const k=round+tries,[a,b,opens,ends]=list[k%list.length],i=Math.floor(k/list.length);
      const start=shuffled(opens,seed)[i%opens.length].replace("~",names[member]);
      const [close,answer]=shuffled(ends,seed^0x51ae)[(i+Math.floor(i/opens.length))%ends.length];
      const text=start+"\n"+close;
      if(!journal.take(text))continue;
      r[kind]=k+1;r.author=a;
      const opts={cycle:true,fan:true,fresh:true,focus:member,spicy:kind==="want",riff:kind};
      const root=add(s,a,text,time,{...opts,v:103+(seed+k)%6211});
      const response=[answer,...shuffled(margins[kind][k%list.length],seed+k)].find(t=>journal.take(t))||
        aside(kind,k%list.length,i,journal);
      if(response)add(s,b,response,time+10000+digest(text)%231000,{...opts,p:root.id,v:67+k%311});
      return true;
    }
    r[kind]=round+1;
    return false;
  }
  // Each pool pairs a concrete situation with compatible developments.
  // Slots rotate independently, with per-fragment cooldowns across app restarts.
  // ~ is the focus of the discussion. ^ is a fictional pairing. Neither makes a new variant.
  const circles=[
    ["trade","卡套","mei",
      ["~的拍立得小卡我終於敢拿出門了","早上在文具店蹲了好久才找到裝得下~那張的透明套","翻到一張很早以前自己印的~，邊邊都磨白了","包包上掛著~的照片跟我一起去買菜","我把~的小卡插進手機殼了，鏡頭剛好讓出來","昨天交換來的那張~居然跟我的證件照一樣大"],
      ["剛剛在閘門前拿他出來嗶，後面那位笑到扶住我","結果我媽看一眼就說這個人長得比妳上次帶回來的好看。上次也是他","背面還黏著一小片亮片，怎麼摳都摳不下來，算了當作有簽名","有人也會拿這個跟午餐合照嗎？同事已經很自動把筷子擺兩雙","想配一條深藍色的繩子，結果買回來的每一條都像公司識別證","朋友路過問能不能讓她帶去旅行一趟。本人都還沒去過的地方欸"]],
    ["cut","收音","kick",
      ["點開我拍的~，聲音請先調到最小","借朋友耳機聽我錄的~，她把右邊那顆還給我了","如果有收音災難展，我資料夾裡那段~絕對可以參加","對著波形慢慢剪~的片段，有一條突然衝到最頂","我爸說想看看~，我猶豫很久才把那支影片傳過去","剛清出一段我以為是壞檔的~直拍"],
      ["副歌一進來有個破鑼嗓先唱錯一個字。對那個人是我","左邊全程有兩個人在討論散場要去吃哪家火鍋，連醬料都配好了","我朋友開頭那聲笑非常像機車發不動，害我剛剛真的回頭看","手機殼的吊飾跟著晃，意外多錄一軌三角鐵","一整段最清楚的居然是我說我這次絕對不會唱出來","旁邊有人問錄了沒，另一個人用全場都聽得到的音量回答噓"]],
    ["dream","夢境","dusk",
      ["昨晚夢到~跟我在洗衣店等烘衣機","夢裡場景很奇怪，~坐在我高中教室最後一排","我連作夢都要趕車，~還在月台上慢慢找零錢","剛剛瞇著的時候夢到我跟~去逛花市","今天的夢好荒謬，我和~一起來參加我的同學會","在夢裡遇到~已經夠扯了，場景還是我家巷口新開的早餐店"],
      ["他遞給我一張紙，我超緊張，翻過來是數學考卷","我拿出手機想跟他拍照，畫面裡的我是一隻水獺","正要問他一件事，鬧鐘響了。現在我連那件事都想不起來","他突然跟我借十塊，我醒來第一個念頭是下次要有零錢","我媽竟然也在，一直用手肘撞我叫我問他吃了沒","醒來的時候手還舉在半空中，我到底跟他揮了多久的手"]],
    ["reverse","畫圖","pen",
      ["畫~畫到橡皮擦比指甲還小","給~畫的生日圖拖到今天才勾線","拿平板試畫~，筆壓好像調太重","關掉參考圖自己畫一次~，嗯，好的","~這張我把紙翻過來對著燈照了一下","我以為把~畫成兩頭身可以省點時間"],
      ["臉只有硬幣大，外套上的拉鍊倒是每一齒都畫出來了","右眼一直盯著左眼，我先去走一圈","朋友說衣服的皺褶很有感情。謝謝但妳能不能再往上看一點","單獨看每個地方都很像，合起來變成我國中班導","目前最滿意的是角落那杯順手畫上去的冰美式","下巴改到最後要變成另一種樂器了"]],
    ["lens","攝影","cut",
      ["有一張~的照片我放在待刪除裡快要一個月","修完~那張才發現螢幕開著夜覽","這次挑了~的一張背影當手機桌布","比起最清晰的那張，我還是喜歡這張有點糊的~","同一張~的照片我在黑白跟彩色之間選了兩個晚上","請朋友從我拍的~裡選一張拿去洗，她挑了第一張"],
      ["右邊有人舉了一顆歪歪的愛心，裁掉總覺得少了什麼","亮度拉到最高才看見下面那排手燈，像海面上的碎玻璃","把整個畫面縮小看，剛好有一束光拐到他腳邊","很喜歡照片裡留了那麼大一片黑，像下一秒燈才要亮","畫面的邊角糊成一團，和我當時戴著起霧的眼鏡看到的幾乎一樣","決定留下前景那塊不小心遮住的布，至少看得出來我有多矮"]],
    ["archive","考古","tape",
      ["整理舊抽屜又翻到一張~的剪報","在二手書店買的舊雜誌剛好翻到~那頁","把以前貼在衣櫃裡的~海報拆下來了","有沒有人也把~的報導印出來裝資料夾？剛翻到一份","掃描以前存的~的照片，背面居然比正面還好看","突然很想念以前買到有~的那期雜誌，回家自己拆封套的感覺"],
      ["紙上曬出一圈淺色的邊，好像已經自備相框","以前寫的日期只剩月日，現在要從旁邊的廣告猜是哪一年","有張公車票夾在裡面，我記得那天為了買這個多坐了三站","那條透明膠帶從全透明變成琥珀色，偏偏最黏的還是它","一翻開屑屑就飄到桌上，今天一直不敢開電風扇","鉛筆在空白處寫了好大一個帥，沒別的了，心得非常精簡"]],
    ["side","同人","reverse",
      ["#^ 新文進度，~還在等一班不會來的車","我跟朋友接龍寫 #^，寫到~把咖啡放在窗邊就卡住","#^ 這篇從~找不到鑰匙開始，我預計寫個短篇","腦補了一個 #^ 的雨天故事。~有傘，他不拿","#^ 昨天寫到~說有件事想商量","~把剛寄出的信又想辦法攔下來了，這是我給 #^ 開的新坑"],
      ["留言都在猜告白，只有一個人發現我把星期三寫了兩次","現在兩位都裝作沒事，只有作者本人快要憋死","難的是怎麼讓他們都覺得自己贏了，最好讀者也覺得有賺","我打算讓他先道歉。共同作者不同意，今天先休刊","原本想用第一人稱，試了兩百字先把自己寫到臉紅","我朋友只回了一張圖，是一隻貓把鍵盤推到我面前"]],
    ["salt","退坑","guard",
      ["對~最後一次心軟，這句話我今年講過幾次了","誰再傳~給我我真的要封鎖誰","我說要把~的東西都收起來了","今天開始努力對~保持平常心，麻煩大家配合一下","剛才還有人問我什麼時候才肯承認自己離不開~","我帳號簡介裡的~已經刪掉了，請見證我的決心"],
      ["置頂先不要動，那篇觸及很難得","存圖跟心軟是兩件事，你們講話小心一點","幹誰把我三年前發的一模一樣的誓言翻出來的","什麼新照片？等一下我回來再說","還有一筆預購沒到，那個到了我們再討論","我真的會做到，等我先把他的名字加進輸入法"]],
    ["soda","上班","hot",
      ["今天上班差一點把~的名字寫進會議紀錄","主管問我為什麼把一個叫~的資料夾放在桌面正中間","午休本來要回同事，結果把~的動圖丟進部門群組","用會議室投影機的時候才想起我桌布是~","新人自我介紹說興趣是聽團。我在底下拿便利貼寫了~兩個字給她","今天加班聽~聽得太入迷，沒注意有人在後面"],
      ["我們組現在至少認得五月天其中一個人了","隔壁座位的學姊小聲說她也有去看。我們兩個午餐直接約好","本來以為今天的笑話到這裡，結果下班有人問我票怎麼買","唯一值得慶幸的是今天老闆請假","明天有沒有人可以跟我換位置，我需要一個看不到其他人的角落","現在連影印機卡紙他們都會叫我找團長處理"]],
    ["tape","歌單","rain",
      ["給~推的朋友排了一張公車上聽的五月天歌單","昨天輪到我放音樂。~那段一出來車裡突然變很安靜","整理跟~有關的現場版本，我不小心把播放順序倒過來了","跟一個很喜歡~的朋友每人挑五首，交換歌單聽一天","剛把手機裡給~留的那張長歌單設成隨機播放","在朋友家邊洗碗邊聽她精選的~片段"],
      ["第一首還笑得出來，最後一首大家都跑去看窗戶了","我現在相信選曲真的可以看出一個人剛失戀多久","兩首接在一起意外地順，中間那段掌聲我捨不得剪","有一段空白長到我以為沒電，手剛伸過去又有聲了","我以前最常跳過的那首今天居然很剛好","聽完整輪，我們唯一達成的共識是明天要早點睡"]],
    ["mei","應援","trade",
      ["第一次替~做手幅，去影印店的時候店員看了預覽很久","有誰也在試做~的應援扇？我的成品剛從桌上掉下來","幫朋友改~的應援圖，送印前又打開來看一次","用房間剩下的材料拼了一個~的名字","上次沒送完的~應援小物，今天決定整理好重新包裝","試著把~兩個字做成夜光版，關燈測試了"],
      ["本來要走低調的路線，現在在房間另一頭都看得見","少了一個點，我打算每個都自己用筆補","正面非常可愛，背面像剛上完一節失控的美勞課","我家那隻貓第一個來領，還在角落蓋了章","沒有尺的結果就是每一個尺寸都可以開成獨立規格","桌面現在黏到可以拿來當捕蠅紙，有沒有誰知道怎麼救"]],
    ["blue","辨識","note",
      ["請問~那段到底有沒有人留到開頭","剛才看到有人把~那十幾秒截成一句話傳出去","我知道大家很急著轉~，但是可以先把原片看完嗎","有人問我~講的那句是什麼意思，我先去找比較長的版本","同一段~的影片我收到兩份字幕，意思剛好相反","想整理~的訪問，光是找同一段的前後文就卡了一晚"],
      ["前面那個人都還沒把問題問完，拿什麼猜答案","底下十幾樓都在回轉述的轉述，最初那個問號已經不見了","先不要幫他補台詞吧，有幾個字我戴耳機也聽不清楚","要轉的至少註明是自己的理解，寫得跟逐字稿一樣真的會有人信","找到原檔的話我會補在底下，在那之前這段先當作沒聽懂","我現在最怕看到有人在留言說聽起來好像，下一篇就變成他親口承認"]],
    ["ray","排練","bass",
      ["有人在團練的時候試過把~的部分拿掉嗎","我們團今天想弄一個只剩~那條線的練習檔","今天跟朋友交換樂器才發現要跟上~有多難","練五月天的歌，老師叫我這次只注意~什麼時候進來","為了聽清楚~我把原本快轉的地方放慢了一半","有人問練團最常看誰，我現在都先找~"],
      ["大部分時間我都在心裡數，少算一拍整團就分家","剛開始大家聽起來都很緊張，關掉節拍器反而比較順","第一段就笑場了，錄音檔裡最整齊的是我們一起嘆氣","聽出一個以前以為很隨便的小地方，其實每次都在相同位置","好想回去把上次那首重練，當時滿腦子只有不要彈錯","原來我一直搶在別人前面，副歌還沒到我就已經想衝了"]],
    ["dusk","睡前","dream",
      ["拜託~推跟我說一聲晚安，我真的不該再往下滑了","睡前最後一支，~的精華剪輯。這行字我在兩小時前就打好了","躺平以後才發現我把~的播放速度設成零點七五","在棉被裡重看~十年前的片段，笑一下整張床都在動","房間已經熄燈了，我的耳機還在播~的訪問","我以為手機螢幕朝下放就可以抵抗~"],
      ["剛剛拿手機看時間，它自己對著我臉解鎖了，真貼心","室友翻身說了句明天記得叫我。抱歉我可能也起不來","鬧鐘上面那句距離響鈴還有多久可不可以不要顯示","有人現在也在嗎？留個表情就好，怕聊起來真的不用睡","手已經被壓麻了，換一隻手還可以再撐一下","貓自己走過來踩了暫停。我合理懷疑牠比我在乎明天的早餐"]],
    ["guard","吵架","hot",
      ["~的關鍵字底下怎麼連買票坐哪裡都能吵","笑死現在連喜歡~幾年都要拿發票證明喔","有人說沒買~周邊就不要發心得，蛤？","~推也不是每件事都要有一樣的意見吧","剛才那個替~的粉絲列十條規定的是誰，我看到第五條就不行了","可以請某些人停止代表全部喜歡~的人發言嗎"],
      ["你們先慢慢排輩分，我去聽歌了","白天打卡上班，晚上還要回來這裡考績是怎樣","每次點進去都是同幾個帳號互相給對方畫紅線","要訂規矩自己開群組玩好不好，首頁很擠","我第一次聽團的時候只知道歌名，照這邏輯我連門都不配進","反正先把我從你們的統計裡扣掉，謝謝"]],
    ["ship","剪片","side",
      ["有人等 #^ 的新剪輯嗎？我把~那段提前了兩拍","這支 #^ 的片尾本來只想留~一個人","我把~轉頭的畫面接在另一支影片後面，純粹是自己嗑 #^","今天的 #^ 作業，~這邊改用黑白再慢慢轉彩色","想重剪當初讓我入坑 #^ 的那支，手上只剩~的近景","剛試著給 #^ 的同人剪輯配字幕，~的名字一打出來就想笑"],
      ["配樂放下去很像要結婚，關掉音樂只剩兩個人互相嫌棄","試看的人說她突然理解了，結果她理解的是逆家","朋友說這版比之前好多了，我沒敢告訴她我傳錯檔案","原本負責幫我挑錯字的人已經開始點下一首歌了","老實說最後那格停那麼久是因為我還沒想好怎麼收尾","輸出完發現我把自己的浮水印打成今天晚餐要買的東西"]],
    ["soda","通勤","uni",
      ["塞在下班車陣裡看大家吵~哪個時期最好看","今天搭車坐我旁邊的人也在看~","我把~的貼紙貼在交通卡上之後，通勤每天都很有儀式感","候車亭有兩個人在討論五月天，我聽到~的名字才抬頭","一進車廂就聽見有人哼歌，剛好是~推朋友昨天叫我聽的那首","開往公司的路上看到前面背包掛了一整排~"],
      ["平常嫌這段路太長，今天居然一眨眼就到了","我準備了一路的開場白，下車前只說了借過","如果好奇心算運動量，我今天已經可以不用去健身房","我假裝在看窗外的樣子應該非常不自然","被提醒要下車的時候才發現手上的早餐完全沒動過","這條線可以直接改名叫五迷專車了吧"]],
    ["note","冷知識","archive",
      ["試著幫~的舊訪問做時間索引","給剛入坑的朋友整理一份~的補課清單","我跟另一個~推一起開了一張共用表格","一開始只想找~講過的一個很無聊的笑話","昨天有人問從哪裡開始認識~，我很認真地打開收藏夾","想把~的片段照年份排好，拿紙筆畫了一條線"],
      ["現在唯一確定的是我以前取檔名真的很隨便","原本只開三個分類，現在光是未分類就有兩頁","連到一篇我自己寫的心得，最後一行說明天再補。那是好幾年前","意外找到一個很久沒更新的部落格，留言區還有我以前的暱稱","最花時間的是一直有人從旁邊補一句這個也不能漏掉","順手把只剩半截的連結都標成灰色，沒想到灰色占了快一半"]],
    ["rain","散場","lens",
      ["聊到~就想起第一次散場，下雨，大家把海報藏在衣服裡","那年跟~推的朋友走出場館，兩個人一路沒開口","我最常翻的照片居然不是~，是散場後大家在路邊分一袋麵包","還記得第一次為了看~自己出遠門，回程找不到集合的地方","散場時認識了一個也喜歡~的女生，我們共撐一把一直漏水的傘","以前覺得看完~回家一定睡不著，後來才知道累到一個程度什麼都不記得"],
      ["隔了好久，回去那條街上看到同樣的路燈還是會停一下","當時覺得狼狽的部分，現在講起來反而最捨不得跳過","今天整理手機，才發現那天的步數是我到現在都沒破的紀錄","那天的票我還放在錢包裡，每次換錢包都第一個搬它","以前一起聽歌的人現在都住得好遠，想湊一桌吃飯比搶票還難","好想寄一張明信片給那時候的自己，背面大概只會寫路上小心"]],
    ["hot","座位","guard",
      ["如果衝著~買票，你們寧願看正面遠遠的還是側邊近一點","上次為了看~跟朋友各自挑了完全相反的區域","同一個座位有人評價只能看螢幕，有人說看~視野絕佳","剛陪新入坑的~推研究了一個小時的座位圖","想問有沒有帶望遠鏡去看~的前輩","我已經過了只要和~在同一個空間都很幸福的階段了"],
      ["身高一百五的意見我特別需要，拜託","我朋友的標準是離廁所近，我居然也開始認同","之前前面站了一排高個子，我整場只認得他們的後腦勺","最怕看網路分享覺得好近，滑到最後才看到人家用長鏡頭","很貪心，想同時看到他跟另外四個人的反應","我現在看座位圖的第一個動作是先找柱子"]],
    ["trade","交換","mei",
      ["帶了~的自製貼紙去交換","我拿兩張~的重複卡換到一個手鉤的小吊飾","跟網路上認識的~推約好互寄明信片","收到一封厚到塞不進信箱的信，裡面是~的拼貼","昨天把最後一包~的小禮物送出去了","本來說好一人一張~，誰也不加碼"],
      ["我還特地去買了有香味的信紙，現在整個抽屜都像水蜜桃","說好不要寫太多字，結果兩邊的小紙條都寫到背面","打開手機才發現我們以前就換過，只是兩個人都換了帳號","這圈子好小，繞了三個人居然又遇到同一個繪師","對方堅持要給我一份她朋友的份，我的包包每次都是越換越重","唯一出錯的是我把自己的名字簽在可撕掉的那層，撕掉就沒了"]],
    ["uni","輸入法","soda",
      ["我跟朋友的聊天紀錄搜~已經搜不太動了","手機鍵盤知道我打完~後面會接什麼","看到~的照片很想回一個有內容的留言","剛才準備在~那串打一段反駁的話","我媽問我怎麼看出對面也是~推的","昨晚聊~聊到一半不小心按到語音輸入"],
      ["翻回去看連續八行只有哈哈哈，長度倒是都不一樣","我很努力想過了，最後還是傳了一隻尖叫的倉鼠","輸入法居然在這種時候推薦我保持理性","朋友叫我先把驚嘆號控制在一排以內","請問除了救命跟我不行了，我們還有別的詞嗎","我自己的句子放在一起讀很像一個人在跟五個人吵架"]],
    ["tape","收藏","archive",
      ["朋友搬家分給我一箱跟~有關的舊東西","家裡那個專門放~的櫃子快要關不起來","我妹幫我把~的收藏依照顏色排好了","整理~的周邊之前我真的以為自己買得很少","我爸上次幫我做的~展示架終於派上用場","終於肯把~的紀念品從原包裝拿出來了"],
      ["最常用的那個資料夾反而破得最快，我已經用膠帶補了三層","有一張以前覺得很醜的塑膠吊牌，我今天居然看了最久","我又找到一份以前說打死都不會買第二次的東西","只要把鞋盒轉九十度，理論上還可以再塞兩排","原本想拍張全家福，廣角打開以後連沒摺的棉被都入鏡了","現在我床上睡得最舒服的是那堆紙箱"]],
    ["dusk","日常","rain",
      ["最近跟一個同樣喜歡~的朋友約好每週交換一首歌","好久沒聯絡的人突然傳來一張~的照片","今天過馬路聽到有人在聊~，很想傳訊息給以前的室友","打開當年跟大家一起追~的群組，最後一則還停在一張晚安貼圖","高中同學居然還記得我喜歡~，碰面第一句就在問","我第一次跟人提起~的時候，對方連五月天有幾個人都要想一下"],
      ["聊到最後半段全在交換便當菜色，這個發展我蠻喜歡","原本以為會沒話講，電話掛掉已經過了兩站","上次分開的時候誰也沒說再見，現在也很自然就接回去了","意外發現原來有兩場我們坐在同一區，差了三排","有些朋友真的很奇怪，你講一個歌名她就知道你今天發生什麼事","突然想把以前亂取的群組名稱改回來了"]]
  ];
  const answers={
    卡套:["嗶不過可以請站務員幫他加值嗎","這次贏上次，至少眼光在進步","我會拿放大鏡確認上面有沒有刻名字","筷子有了，他的那碗飯誰吃","那條繩子很適合拿去他們公司試著刷門禁欸","卡片先出國，人慢慢存旅費"],
    收音:["沒事，至少確定收音的主人在場","醬料比例聽得到嗎 我也想學","拜託剪出來當發車音效","是在幫打擊組加人手嗎","前面這句建議直接當片名","這種對話最容易被收得一清二楚哈哈哈"],
    夢境:["妳下次睡前先背公式","水獺那張我想看","要不要開個夢境共筆 我很怕妳忘第二次","記得跟他收利息","這個夢我媽可以直接演不用排練","手這麼痠我猜至少送到了機場"],
    畫圖:["拉鍊有自己的粉絲專頁嗎","把畫布轉過去，說不定是另一隻眼睛的問題","衣服本人看了都要感動","妳班導知道自己有出道的潛力嗎","先別丟，這張可以拿去印咖啡券","看來要加一軌下巴獨奏了"],
    攝影:["歪掉的那顆心剛好證明旁邊也有人很努力在愛","我也會在手燈的海裡找自己","我特別喜歡有光落在地板上的畫面","留白留到耳朵都在等前奏了","原來妳把現場的濕度都拍進去了","矮個子的前景每次都很有故事"],
    考古:["那圈記得一起掃進去","我之前是靠旁邊的電影上映廣告對年份","票背面的印字還在嗎？我那張已經剩一片白","膠帶不要硬撕，我吃過虧","我連呼吸都會忍一下，怕一吹就不見","很精準啊，寫多了也是在解釋同一個帥"],
    同人:["多出來的星期三就當送讀者的吧","作者先深呼吸，他們可能比妳還冷靜","我可以接受他們都輸，讓我贏就好","所以今天要追的是作者兩個人的進度嗎","先別換視角 我想知道妳為什麼臉紅","貓有比較快的催稿管道嗎"],
    退坑:["妳那篇置頂比妳的決心長壽多了","我幫妳把原圖連結放在這句下面好嗎","那篇底下第一個按心的也是妳","都記得回來，這裡還要點名","預購單的截圖裡怎麼有下一批的日期","輸入法學得比妳放下的速度快"],
    上班:["下次開會前先來一輪認人測驗","這頓午餐可能要請半天假才夠聊","妳這算有轉換到客群，績效加一","老闆可能正在另一個群組等妳傳","妳要的是一個可以上鎖的會議室","這個工作範圍是不是有點太廣"],
    歌單:["我懂那種非得研究窗外招牌不可的時刻","我要先去把公開歌單設成私人","有掌聲的版本才聽得出大家在哪裡換氣","空白那幾秒最怕有人突然跟我講話","歌沒變，換了個時間聽就有差","所以你們已經知道明天還要再聽一次"],
    應援:["看台最後一排很感謝妳","那顆點就當手工限定的證明","做美勞沒有人在檢查背面的啦","貓掌那一份請保留給我","有差才知道是自己做的，每份都獨一無二","桌子先別碰 我上次把袖子也黏上去"],
    辨識:["我再回去把進場那段也翻一遍","我有存到最早帶問號的那版","我甚至不確定那聲音是台上還是隔壁的","最討厭自己猜完還幫人加引號","有找到的話我幫妳對一下時間","那個好像每次都會在轉發的路上走失"],
    排練:["我上次數到一半被別人腳踩的拍子帶走","有時候大家都想追那個嗶聲反而越跑越快","嘆氣那段一定要留著當隱藏曲","以為隨便的地方通常最難練到自然","想重練表示妳又多聽懂了一點","我還在主歌妳就已經跑到安可了"],
    睡前:["妳試著閉著眼睛看時間","設兩個鬧鐘，一個叫對方一個救自己","那行字比主管傳來的訊息還殘酷","👁️ 我只睜一隻眼睛","換手的瞬間請小心鼻梁","明天記得替那個暫停鍵加點罐頭"],
    吵架:["歌都播完三首他們還在算年資","考績拿甲可以提早進場嗎","紅線畫得我還以為在改期末報告","能不要再把截圖搬回來了嗎，好不容易才清乾淨","我當初連誰是哪個樂器都認不出來","名單拿來 我也要劃掉自己的名字"],
    剪片:["拜託保留原音軌，我想看他們嫌棄的版本","這個剪輯的功德到底要算在哪一家","那真正那一版是不是要重審","點歌有開放的話可以讓我插個隊嗎","停那格已經夠了，讓我自己想後面","晚餐水印很難被冒用欸"],
    通勤:["快樂的路程怎麼都這麼短","至少妳還有開口，我通常只會點頭","手機要不要新增一個偷聽里程","窗戶的倒影超清楚 妳知道嗎","早餐都冷了，等等先去熱一下","那我們能不能在車上互換小卡"],
    冷知識:["我的最高紀錄是七個真的最後版","未分類那欄通常是最多人想看的","這篇的明天終於到了","看到以前的留言我都會先確定能不能刪","我先把這句一定要收吞回去","灰色那區一起找吧，說不定有人有留檔"],
    散場:["那種地方走太快會有點捨不得","以後要多留幾張狼狽的照片","散場走的每一步都在找人跟找路","有些票放得比信用卡還久","同一張桌子現在得先調三個時區","背面也幫我補一句記得帶傘"],
    座位:["我一五一，可以當隔壁組的參考嗎","我還會順便算從座位走出去有幾階","身高運氣比抽到票的運氣還難抓","長鏡頭的距離感真的不能相信","這個願望需要一雙會自己拉遠的眼睛","我上次跟柱子深情對望了一整晚"],
    交換:["那個味道我光看到字就想起來了","這種小紙條我都有收進專門的盒子","認出來是靠筆跡還是講話方式啊","繪師本人可能都不知道自己牽了幾條線","應該要把出門和回家分別秤一次","收到的人連那層都不能丟了"],
    輸入法:["哈的數量有在傳達情緒，這很重要","倉鼠替我們說出來了","手機是不是也想勸退妳一下","一排是以手機還是電腦的寬度為準","還有一句誰懂，通常緊接在救命後面","我跟自己吵也常常吵輸"],
    收藏:["透明膠帶那個年代感很熟悉","長大真的會開始欣賞一些很奇妙的設計","可以拿去換一個妳說不會買第三次的東西","這種空間規劃的能力能不能借我半天","棉被也是陪伴過很多場直播的老粉了","留一個角落給妳本人睡吧"],
    日常:["這種聊天紀錄最適合中午不知道吃什麼的時候翻","妳們一接起來就完全沒在看站名吧","這種不用解釋消失了多久的朋友好難得","三排的距離居然要隔好幾年才知道","有些歌名就是朋友之間的暗號","我支持，越奇怪的名字越容易認出來"]
  };
  // Deeper in a long-lived timeline, mix in other kinds of posts. No fake
  // quotes or activities attributed to the band. Keep the style rotation in
  // this story so reopening the app doesn't start the same series again.
  const desks=[
    ["reverse","mei","畫了一張~的@。%","四格漫畫|像素桌布|小動圖|鉛筆速寫|手機貼紙|橫幅|水彩明信片|表情包|插畫|電腦桌面",
      "先丟小帳，明天睡飽再決定要不要發出去|原本想偷偷藏一隻貓，現在貓比人還顯眼|我弟一眼認出來了 我可以畢業了吧|人物十分鐘，背景從午餐畫到洗澡|衣服的顏色是樓下飲料店給我的靈感|檔名叫再改就不是人，我現在是小狗|印出來才發現我忘了簽名|決定留白了，真的畫不動了"],
    ["trade","tape","想把~那組@換出去，%","霧面小卡|別針|透明貼紙|自印明信片|紙膠帶|徽章|迷你立牌|拍立得卡|手幅|小吊飾",
      "收納盒蓋不起來被發現了|想找同系列的團體款|有人願意拿一張自己拍的天空來換嗎|只想跟同樣有重複款的人交換|結果每次拿出來拍照都覺得要不算了|同好會那天我會帶藍色袋子|缺角那張我留著，自用沒關係|手作的東西優先"],
    ["side","ship","#^ 如果兩個人在@相遇，%","洗衣店|最後一班渡輪上|小鎮唯一的便利商店|戲院最後一排|沒有電梯的舊公寓|半夜的急診室外面|二手唱片行|早餐攤|校慶的鬼屋|颱風天的旅館大廳|深夜的影印店|海邊的婚禮上",
      "他們各自都假裝沒看見對方呢|其中一個還拿著多年前那張合照呢|誰會先打招呼啊，我跟繪師吵起來了|但他們兩個人都忘了對方的名字|第一句是你欠我的錢還沒還|認出對方的只有其中一個人的狗|結果一開口就被認錯人|想讓故事停在他們看見彼此的那一秒"],
    ["soda","hot","@的時候不小心點開~的影片\n%","老闆在後面等我印東西|開會輪到我記錄|幫同事接電話|報告還差最後一行|全辦公室都在午睡|等客戶進會議室|在茶水間裝水|拿手機給主管看表格|新同事來打招呼|電梯裡擠滿人",
      "音量最大。好喔|沒有人問我在笑什麼，謝謝你們|有人跟著哼了兩句，現在在找人|手機嚇到自己按了截圖|本日工時最有價值的七秒|我現在是本公司五月天推廣大使|我同事問我怎麼還在看同一支|有了上次的教訓，我手機已經永遠靜音了"],
    ["lens","cut","收一點大家拍的~，想看@\n%","快要出畫面的背影|彩帶剛好擋到臉的瞬間|黑白的|有拍到看台的|藍光底下那種顏色|隔著別人的手燈拍的|笑到眼睛不見的那種|黃昏的側影|遠到要畫圈才找得到人的|對焦在別人身上的",
      "不用精修，我想看妳當下看到的|要放浮水印喔，最近搬圖的有點多|樓下可以開照片串嗎我先搬椅子|只有一張也好，突然很想念現場|也想聽拍那張的時候身邊發生什麼事|有辦法的話連底片邊邊都想看|剛剛翻硬碟把自己翻哭了|請不要拿別人的照片來換"],
    ["salt","guard","我：這次真的不買~的@\n%","T恤|週邊|照片|海報|小卡|立牌|吊飾|鑰匙圈|徽章|貼紙",
      "也我：這個尺寸放得進我的櫃子嗎|同行友人已經直接把我算進團購裡了|昨天這句話被截圖的人可以刪掉嗎|晚點要去領包裹，大家假裝沒看到|現在我蹲在電腦前面等人釋出|我妹說那我的生日禮物就換別的。等一下|請問這句話的有效期限到幾點|朋友回一個笑臉，我覺得有被冒犯"],
    ["kick","bass","我練@練到一半又跑去聽~了，%","節拍|慢歌|過門|一段很短的前奏|社團期末要表演的那首歌|上次沒練完的地方|三連音|自己最怕的那八小節|新譜|老師指定的曲子",
      "明明都踩在點上，怎麼人家聽起來就很鬆|先把手機藏起來好了|原本有點煩，現在願意再試一次|我覺得還是先把基本功練好比較實在|同一首歌聽到現在才有點感覺|老師叫我先聽完再動，真的有差|今天的功課是不要急著把空白塞滿|旁邊的貓終於願意走進來了"],
    ["note","archive","補一個@的小問題，有人記得~那段是在哪裡看到的嗎？%","入坑考古|整理檔案|老歌迷認親|資料夾分類|關鍵字搜尋|年代排序|社團年表|失憶歌迷求助|片段找原檔|訪談整理",
      "記得背景有一扇很大的窗|只剩一個沒聲音的檔案我真的會瘋掉|印象中前面有一段收音很小聲|我只抄了時間，忘記記標題|朋友說我小時候就傳給她看過，怎麼可能|目前找了三個晚上，順便掉進八個坑|不要再傳我自己剪的那支了啦|留言有人找到的話拜託叫一下我"],
    ["rain","dusk","@，耳機剛好播到五月天。%","騎樓下躲雨|末班車上只剩我一個人|在外地搬家第一晚|晚班結束|走過以前念書的那條路|第一次自己過生日|在等一通不知道會不會來的電話|看到舊同學結婚的照片|下課回家的路上|剛把離職信寄出去|把書架清空的時候|夜市已經快收了",
      "好像有人幫今天挑好片尾曲|把這首傳給以前常陪我聽歌的人了|有一點想家|之前聽都很快樂的歌，今天好像有點不一樣|第一次沒急著按掉後面那幾秒安靜|突然記得第一次買票時手在抖|我想我會記得這一刻很久|如果今天有人也需要這首歌就好了"],
    ["ship","reverse","^ 同人點梗收到「@」跟「%」，這兩個人要怎麼辦","逾期的借書證|五年沒用的電話號碼|走失的貓|兩人份的車票|不能說出口的願望|小學的畢業紀念冊|沒有寄出的信|被取消的旅行|一罐壞掉的果醬|誰都不肯丟的外套|忘記密碼的手機|剩下最後一張的底片",
      "清晨四點|冬天的海邊|第一次說謊|沒人參加的婚禮|有點遲到的夏天|三十歲以前|終點站|十年後的今天|分手的前一晚|一場大雨|交換身分|不能開燈"],
    ["dream","uni","夢到~問我@，結果我說%","為什麼這麼晚還不睡|要不要一起去海邊|要不要去兜風|怎麼會在這裡|有沒有想過以後|有什麼想跟他說的|在等誰|想不想一起看夜景|想不想聽他唱一首歌|明年會不會再來",
      "等我先把工作做完，我恨我自己|我要問一下我媽|你可以先幫我拿一下這袋垃圾嗎|可是我的機車還停在紅線|先不要講話讓我記一下這個夢|我現在很忙，醒來才知道我在忙著摺衣服|你等一下我先傳訊息去群組|你誰。我怎麼會問他你誰"],
    ["tape","blue","找到了！@裡那張五月天的舊唱片。%","紙箱最下面|我爸車上|外婆家書櫃|大學宿舍寄回來的行李|被我借出去的隨身聽|小時候那張書桌|床底下的餅乾盒|樓上儲藏室|一疊教科書|抽屜最深處",
      "剛打開就掉出一張當年的發票|內頁那個折角比我的記憶清楚|我在背面寫了家裡的電話，真的怕弄丟|原來還包著書套，完全忘了自己有多寶貝|現在的問題是誰家還有機器能放|我妹說這張是她的，家庭會議準備開始|歌詞本裡有一張很糊的合照|把它放回架子上才覺得像搬完家了"],
    ["blue","note","~推拜託幫我選，@還是%？","連續看兩個晚上的山頂|坐在控台旁邊|去了以後隔天五點起床|能清楚看到舞台全景|抽到很前面但要自己去|只看得到背影的第一排|陪第一次看團的人坐最後面|獨自看彩排|去一場完全沒暴雷的|在戶外淋雨看完",
      "坐在熟人中間一直被偷看反應|跟最好的朋友一起在家看整晚舊片|坐在隔壁狂哭的陌生人旁邊|用望遠鏡追整場|買一張票把剩下的錢拿去吃大餐|站三小時順便幫後面的人傳氣球|冷氣超強的位置但忘記帶外套|只聽得到聲音但是可以場場都去"],
    ["mei","trade","手作進度｜~的@\n%","刺繡布章|迷你娃衣|毛線帽|手工印章|小吊牌|手繪書籤|鑰匙圈|壓克力夾|手機掛繩|拼豆小人",
      "第二個做得比較好看，第一個留給自己|開始量產以後我有點後悔答應大家了|本來想用團色，試了三種藍都不對|發現時間都花在挑包裝|桌上已經沒有地方放水杯了|朋友說遠看很像，我決定保持距離|貓偷走材料，今天提早下班|照片拍起來很大，本人只有掌心的一半"],
    ["dusk","rain","想弄一張給@的五月天歌單，%","失戀第三天的人|明天要去面試的人|剛考完最後一科的同學|第一次搬家的人|通勤兩個小時的人|失眠的朋友|準備要離開台北的自己|半夜還在改稿的人|一直沒說再見的朋友|第一次自己去旅行的人|慢慢學會一個人吃飯的人|十年以後的我",
      "最後一首你們會放什麼|有沒有聽起來快樂得有點過分的歌|可以全都挑現場版嗎|拜託給我一首不會一聽就哭的|我卡在第一首卡好久|先不要大合唱，想找比較安靜的版本|一人一首，不用解釋原因|能不能讓它剛好是散步一圈的時間"],
    ["cut","lens","剪~剪到@才發現%","最後一格|電腦跳出更新通知|朋友來催進度|眼睛快閉起來|只差片尾字幕|存檔的時候|草稿要傳出去的時候|完全忘了吃飯|耳機沒電|連我媽都會背那段",
      "我開的是上次存錯的版本|我一直在跟著點頭|我把整段左右翻轉了|還有一小截是朋友在調鏡頭的手|檔案不知道為什麼比原本大了兩倍|我根本捨不得把中間那段刪掉|片頭打成上個月的日期|把進度條拉回去看又挖到新東西"]
  ].map(([a,b,line,left,right])=>[a,b,line,left.split("|"),right.split("|")]);
  // Each row belongs to the same subject as its artwork / swap / fiction /
  // rehearsal etc. above. The reply is only used with that subject.
  const voices=[
    ["第一次試著拿~畫@，%","把~畫成@以後我好想自己開印刷廠。%","同學生日快到了，偷畫她最愛的~當@。%","交稿！~的@是我最近完成的第一件事\n%","欸我好喜歡看大家用自己的畫風畫他"],
    ["交換區多放一組~的@，%","當年跟我一起收~的@的人還在嗎？手邊有一組想換，%","清櫃子清到一半決定送走~的@，%","問問看這裡有沒有人缺~的@？我有多的，%","借轉，我朋友正好在找這款"],
    ["#^ 大綱寫到一半卡住了。重逢那一幕我選在@，%","剛剛跟朋友對戲，^這篇從@開始，%","把^放進一個沒有樂團的世界好了。第一次見面在@，%","#^ 我反悔了，想把告白改成偶遇。地點在@，%","我喜歡這個開場，先跟妳預約一個後續"],
    ["人在公司，@手滑把~那支短片按下去。%","@我竟然還敢偷看~的片段，%","我對~真的沒有抵抗力。@還在重播他的精華，%","有沒有人比我誇張？@偷看~被抓到，%","先把分頁名稱改成季度報告"],
    ["徵圖｜一直在找~的照片，尤其是@\n%","剛跟朋友聊到我最喜歡哪一種~，結論是@。%","大家相簿裡有沒有~的照片是@？%","本日想看~攝影展，主題選@。%","我去翻翻我的舊手機，記得有一張很符合"],
    ["跟~的@斷捨離第一天，說好了絕對不再買\n%","攤開帳本那一刻我發誓這輩子都不會再收~的@了。%","我不是已經公開說過不會再買~的@了嗎\n%","月底前自律計畫第一條，看到~的@也不可以掏錢。%","我會記得這段話，方便妳下次刪文"],
    ["聽~之前我以為自己已經會了。今天再拿@出來練，%","一邊練@一邊想~到底怎麼辦到的，%","今天團練的作業是@。又回去聽了一次~的部分，%","練習筆記，@還是最耗時間。把~的聲音單獨拉出來以後，%","來擊掌，我們團這禮拜也在磨一樣的東西"],
    ["關於@這件事，誰能幫我撈一下以前那段~的影片？%","~的舊片段失蹤了，來求救。#@\n%","拜託記性好的人，@需要一段~的影片，%","搜尋紀錄全都是~，為了@找一支短片怎麼這麼難。%","妳還記得當時的衣服嗎？從這個找可能比較快"],
    ["五月天的歌忽然就聽進去了，剛才@，%","怎麼偏偏選在@放到我最喜歡的那首五月天，%","今天跟五月天有關的記憶很短，@，%","這首五月天我一直捨不得從播放清單拿掉。今天@，%","有些歌就是要過好一陣子才會變成自己的"],
    ["#^ 我想把@畫進去，朋友堅持要加上%。這什麼難度","誰想接^的雙人接龍？第一棒給你@，結尾要呼應%","深夜突然有畫面。^的短篇，第一章是@，最後一章叫%","給^做了兩個平行世界的封面，一個叫@，另一個叫%","不准停在這裡，求求妳打開文件"],
    ["我到底為什麼會夢到這個。~問我@，我回答他%","昨天做夢的唯一記憶：~很認真問我@，我居然回%","我夢裡跟~聊天的方式太可怕了\n他問我@，我說%","有人有辦法回到上一個夢嗎？~問我@，我第一句就說%","夢裡那個妳根本沒打算照劇本走"],
    ["原來我的五月天專輯一直放在@，白找好多年。%","整理@翻出一張小時候買的五月天，%","那張找超久的五月天昨天在@出土，%","想不起來我為什麼要把五月天的專輯塞在@。%","一看到這個我也想回去翻東西了"],
    ["喜歡~的人來投一下，我跟朋友都選不出來。A @，B %","想看~的話只准選一個，@，或是%？","說剛入坑~怎麼選位置的那位，我再加一題。@跟%你怎麼選","~推的殘酷二選一\n一、@\n二、%","我光想像就開始腰痠了"],
    ["做給~推的@樣品出來了，%","週末的成果報告！做了一批~的@。%","今天在桌前坐了三小時，終於完成~的@，%","第一次自己做~的@，%","這種東西真的做過一次才知道有多花時間"],
    ["點歌時間，今天想送給@一首五月天，%","@應該聽什麼？五月天限定，%","跟朋友在選適合@的歌，我負責五月天那一部分。%","給@的 mixtape 還缺一首五月天，%","看到這題立刻去翻以前燒的那片光碟"],
    ["~新片剪輯日記：撐到@才注意到%","處理~那段影片，忙到@，赫然發現%","剪輯軟體裡只有~，從早上一直弄到@，結果%","救命，重剪~上次那支短片弄到@才看到%","妳先按存檔，我看得好緊張"]
  ];
  function challenge(s,member,journal){
    const r=s.rotation;
    // Change format, subject and response independently. Don't fill gaps with
    // minor rewrites of a single fallback question.
    for(let i=0;i<desks.length*3;i++){
      if(!r.desks?.length)r.desks=shuffled(desks.map((_,j)=>j),digest(seedNumber(s)+"|styles|"+(r.edition=(r.edition||0)+1)));
      let k=r.desks.findIndex(j=>desks[j][0]!==r.author&&!r.styles?.includes(j));
      if(k<0)k=0;
      const index=r.desks.splice(k,1)[0];
      const [a,b,line,left,right]=desks[index],seed=digest(seedNumber(s)+"|desk|"+index);
      const j=r.offsets[index]||0;
      r.offsets[index]=j+1;
      const x=shuffled(left,seed)[j%left.length];
      const y=shuffled(right,seed^0x7e16b541)[(j+Math.floor(j/left.length))%right.length];
      const [second,third,fourth,fifth,reply]=voices[index];
      const forms=shuffled([line,second,third,fourth,fifth],seed^0xd759d3b1);
      // For a given pair of details, try every narrative before reuse.
      const form=forms[(j+Math.floor(j/(left.length*right.length)))%forms.length];
      const t=form.replace("~",names[member]).replace("^",pairings[member][(j+seed)%3]).replace("@",x).replace("%",y);
      if(!journal.take(t))continue;
      r.styles=[index,...(r.styles||[]).slice(0,5)];
      return [a,t,b,reply];
    }
  }
  // Use a different permutation for each story and lap. A bag deals every
  // member once before any member comes around again.
  function shuffled(items,seed){
    const list=items.slice();
    for(let i=list.length-1;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=seed%(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  const pairings={monster:["信獸","獸信","獸石"],ashin:["信莎","信石","信獸"],masa:["冠莎","石莎","信莎"],stone:["石莎","信石","獸石"],guanyou:["冠莎","冠獸","信冠"]};
  const six=[0,1,2,3,4,5];
  function nextCircle(s,member,journal){
    const r=s.rotation,seed=seedNumber(s);
    for(let i=0;i<circles.length*2;i++){
      if(!r.bag.length){
        r.bag=shuffled(circles.map((_,i)=>i),digest(seed+"|bag|"+r.lap++));
        // Don't put yesterday's topic at the front of the next bag.
        const cold=r.bag.findIndex(n=>!r.recent.includes(n)&&circles[n][0]!==r.author);
        if(cold>0)[r.bag[0],r.bag[cold]]=[r.bag[cold],r.bag[0]];
      }
      let index=r.bag.findIndex(n=>circles[n][0]!==r.author&&!r.recent.includes(n));
      if(index===-1)index=0;
      const k=r.bag.splice(index,1)[0], [author,key,b,openings,endings]=circles[k];
      const j=r.offsets[key]||0, base=digest(seed+"|"+key);
      const x=shuffled(six,base)[j%6],y=shuffled(six,base^0x8ab23c31)[(j+Math.floor(j/6))%6];
      r.offsets[key]=j+1;
      const cp=pairings[member][(j+base)%3];
      const start=openings[x].replace("~",names[member]).replace("^",cp);
      const t=start+((base+j)%3?"\n":"。")+endings[y];
      if(!journal.take(t))continue;
      r.recent=[k,...r.recent.slice(0,5)];
      return [author,t,b,answers[key]?.[y]];
    }
  }
  function conversation(s,c,member,time,wave,initial,journal){
    const r=s.rotation,n=digest(seedNumber(s)+"|"+member+"|"+wave);
    const mature=adultFeed(c);
    // Deal by the number of posts actually seen, not the minute of the
    // hour. Opening X at the same time each day used to skip entire topics.
    const turn=r.served||0;
    if(!initial)r.served=turn+1;
    const offset=(turn+seedNumber(s))%(turn<32?10:11);
    const want=mature&&(initial?member===r.first:offset===1||turn<32&&offset===7);
    const drag=initial?member===bands[(bands.indexOf(r.first)+1)%5]:offset===6||turn<32&&offset===3;
    if(want||drag){
      const kind=want?"want":"drag";
      const lead=initial||turn%3?riff:extraRiff;
      if(lead(s,member,time,kind,journal)||(lead===riff?extraRiff:riff)(s,member,time,kind,journal))return;
    }
    const draw=lines=>shuffled(lines,n).find(line=>journal.take(line[1]));
    let scene;
    if(!scene&&(initial||wave%3===1)){
      const pool=scenesByMember[member];
      scene=draw(pool.filter(([a])=>a!==r.author&&(!initial||a==="pick"||a==="pen"||a==="bass"||a==="wood"||a==="kick")));
      if(!scene)scene=draw(pool);
    }
    // Introduce more styles before the short anecdotes run out.
    if(!scene&&r.lap>=6&&wave%2===0)scene=challenge(s,member,journal);
    scene||=nextCircle(s,member,journal);
    if(!scene)scene=draw(scenesByMember[member])||challenge(s,member,journal);
    if(!scene)return;
    const [a,t,b,answer,follow]=scene;
    const opts={cycle:true,fan:true,fresh:true,focus:member,spicy:a==="wine"};
    const root=add(s,a,t,time,{...opts,v:112+n%9771});
    r.author=a;
    if(!answer||!journal.take(answer))return;
    const when=time+10000+n%73000;
    const reply=add(s,b,answer,when,{...opts,p:root.id,v:54+n%495});
    if(follow&&journal.take(follow)){
      // Some anecdotes get a later update. Quote the actual reply, not the lead
      // again. A callback never belongs to a private message or another account.
      const later=n%3!==1;
      add(s,a,follow,later?when+period*(2+n%5)+n%117000:when+43000+n%55000,
        {...opts,[later?"q":"p"]:reply.id,v:32+n%110});
    }
  }
  function tick(s,c,now,journal){
    if(s.nextTick>now&&s.nextTick-now<=period)return;
    const first=!s.nextTick;
    const skipped=first?0:Math.max(0,Math.floor((now-s.nextTick)/period));
    const at=first?now:s.nextTick+skipped*period;
    const ticks=first?0:(s.turn||0)+1+skipped;
    s.nextTick=at+period;s.turn=ticks;
    const seed=seedNumber(s);
    const r=s.rotation||={bag:[],recent:[],lap:0,offsets:{},members:[],first:bands[seed%5],round:0};
    for(let wave=first?0:Math.max(ticks-2,ticks-skipped);wave<=ticks;wave++){
      const time=at-(ticks-wave)*period;
      const batch=first?5:1;
      for(let i=0;i<batch;i++){
        if(!r.members.length){
          r.members=shuffled(bands,digest(seed+"|member|"+r.round++));
          if(r.members[0]===r.last)r.members.push(r.members.shift());
        }
        const member=r.members.shift();
        r.last=member;
        conversation(s,c,member,time-(first?104000+i*92000:0),wave,first,journal);
      }
      if(!first&&wave%3!==2)continue;
      const choices=publicRows(s,c,time).filter(row=>!alreadyCovered(s,row));
      const preferred=wave%4===0?choices.filter(row=>row.id.startsWith("bin-")):
        choices.filter(row=>!row.id.startsWith("bin-")&&row.member!==r.last&&row.member!==r.lastNews);
      for(const row of [...new Set([...preferred,...choices])]){
        if(noteThread(s,row,time-49000,seed+wave,journal)){
          r.lastNews=row.member;break;
        }
      }
    }
    if(s.posts.length>650){
      const keep=new Set(s.accounts.flatMap(a=>a.likes.concat(a.reposts,a.marks)));
      for(const p of s.posts)if(!p.cycle||p.at>=now-12*3600000)keep.add(p.id);
      for(let i=s.posts.length-1;i>=0;i--){
        const p=s.posts[i];if(keep.has(p.id)){if(p.p)keep.add(p.p);if(p.q)keep.add(p.q)}
      }
      s.posts=s.posts.filter(p=>keep.has(p.id));
    }
  }
  const blocked=(a,id)=>!!a.blocked?.includes(id);
  const hidden=(a,id)=>blocked(a,id)||a.muted.includes(id);
  function mailFor(s,now){
    const a=me(s);
    return s.mail.filter(m=>m.at<=now&&(m.to===a.id||m.a===a.id)&&!hidden(a,m.a===a.id?m.to:m.a)).sort((x,y)=>x.at-y.at);
  }
  function requestPending(s,id,now){
    const a=me(s);
    if(a.accepted?.includes(id)||a.following.includes(id))return false;
    const rows=mailFor(s,now).filter(m=>m.to===id||m.a===id);
    return rows.some(m=>m.request)&&!rows.some(m=>m.a===a.id);
  }
  function mailAction(s,id,action,now){
    const a=me(s);
    if(!Object.hasOwn(people,id))throw Error("找不到這個帳號");
    const belongs=m=>m.a===id&&m.to===a.id||m.a===a.id&&m.to===id;
    if(action==="accept"){
      a.accepted||=[];if(!a.accepted.includes(id))a.accepted.push(id);
    }else if(action==="ignore"){
      s.mail=s.mail.filter(m=>!belongs(m)||!m.request);
      a.ignored||={};a.ignored[id]=now+86400000;
    }else if(action==="block"){
      a.blocked||=[];if(!blocked(a,id))a.blocked.push(id);
      a.following=a.following.filter(k=>k!==id);
      s.mail=s.mail.filter(m=>!belongs(m)||m.at<=now);
      s.posts=s.posts.filter(p=>!(p.a===id&&p.to===a.id&&p.at>now));
    }else if(action==="unblock")a.blocked=(a.blocked||[]).filter(k=>k!==id);
    a.mailSeen[id]=now;
  }
  const acid=["match","punch","thorn","hot","salt"];
  function inviteReaction(s,c,entry,a,now,hint,photo){
    if(!hint||!c.stage||s.mail.some(m=>m.post===entry.id))return;
    const mild=c.stage==="maybe",seq=a.hintCount||0;
    // One thread for this public post and handle. No real accounts, LINE data or external messages.
    const pool=mild?["note","blue","uni"]:acid;
    const id=pool.map((_,i)=>pool[(i+seq)%pool.length]).find(k=>!hidden(a,k)&&
      !(a.ignored?.[k]>now)&&!s.mail.some(m=>m.a===k&&m.to===a.id&&m.request&&m.at>now));
    if(!id)return;
    const t=entry.t;
    const clue=/兩份|两份|兩個|两个|兩人|两人|一人一|雙人|双人/.test(t)?(/餐|飯|饭|吃|喝|咖啡|便當|便当/.test(t)?"兩人份":"成雙成對"):
      /他說|他说|某人|有人|他送/.test(t)?"某人":/我們|我们/.test(t)?"我們":
      /手稿|畫|画|紙條|纸条/.test(t)?"那張紙":/外套|衣服/.test(t)?"那件衣服":
      /散場|散场|後台|后台/.test(t)?"散場":photo?"那張照片":"那半句話";
    const taunts={
      match:["幹妳娘，發個「"+clue+"」釣人，問妳又他媽一個屁都不放，裝三小啦",
        "幹，妳他媽想蹭就直接講。打一個「"+clue+"」等人家來問，再擺一副不方便說的樣子，有夠他媽假掰"],
      punch:["妳他媽發"+clue+"不就想讓人往他身上猜？少在那邊裝無辜，真的看了就賭爛",
        "幹，又是妳。蹭個熱度還要分上中下集喔？有種講人名啦，整天在那邊放餌"],
      thorn:["笑死，"+clue+"也能讓妳演成八點檔。妳他媽是缺關注缺到連標點符號都要拿來釣喔",
        "幹，妳那套留著騙剛入坑的好不好，打個問號就有人喊嫂子，這什麼狗屁劇情"],
      hot:["幹，想看個演唱會心得，整排都在轉妳那篇"+clue+"，煩死了。妳到底要暗示幾次",
        "靠北，妳有話能不能一次講完？我他媽滑個首頁還要陪妳玩猜謎"],
      salt:["好啦妳最特別，全世界只有妳有"+clue+"。這樣爽了沒，幹",
        "我就問一句，妳這篇到底在跩三小？要講不講的還怕沒人轉喔"]
    };
    const quiet=["妳講的"+clue+"跟那一串有關嗎？我怕我看錯才私下問","我看好幾次了，妳那篇是在講同一件事喔？","先問一下，底下是不是有人自己腦補了"];
    const seed=parseInt(entry.id.slice(0,4),16);
    const delay=9000+seed%15000;
    s.mail.push({id:uid(),a:id,to:a.id,t:mild?quiet[seq%quiet.length]:taunts[id][(Math.floor(seq/pool.length)+seed)%2],
      request:true,hostile:!mild,post:entry.id,at:now+delay});
    a.hintCount=seq+1;
  }
  const endFight=t=>/先這樣|先这样|別再(傳|回|找|吵)|别再(发|回|找|吵)|不想聊|不想吵|不要回|到此為止|到此为止|別回|别回|別煩我|别烦我|不要再傳|不要再发/.test(t);
  const swearing=t=>/幹|干你|干妳|操|媽的|妈的|他媽|他妈|靠北|三小|關.{0,2}屁事|关.{0,2}屁事|賤|贱|有病|白痴|傻[逼比]|垃圾|廢物|废物|放屁|滾|滚|閉嘴|闭嘴/.test(t);
  function snapBack(id,text,round){
    if(/道歉|對不起|对不起|我錯|我错|刪了|删了/.test(text))return "行，我剛剛嘴也太賤了，這句我收回";
    const voice={
      match:["幹妳娘，罵人倒是打得很完整，講到妳那篇就他媽突然不會打字了？","操，剛不是很嗆？來啊，哪個字是我他媽掰的，指給我看","幹，妳這張嘴留著回底下那排問號啦，只敢在這裡靠北三小"],
      punch:["妳他媽就繼續裝，敢發給所有人看，現在被嘴兩句就氣成這樣？","操，妳再罵十句我也只問這句，妳到底想讓人猜誰","放妳的屁，自己挖坑給人跳，還有臉說我先找碴"],
      thorn:["哇，原來妳會把一句話打完喔？我還以為妳那個破鍵盤只能打刪節號","笑死，妳他媽連回嘴都要先幫自己加戲，真的很缺人看欸","好兇喔，幹。妳要是發文也這麼直白，哪來這麼多破事"],
      hot:["幹，妳不爽被我嘴，我還不爽首頁被妳那篇破文洗掉咧","妳到底在靠北三小，我從頭到尾都在講洗版好嗎","媽的，早知道按個靜音，還要跟妳吵這個"],
      salt:["好啊互相啊，妳發妳的廢文我嘴我的，誰他媽比較閒","靠北，這句倒是挺有種的，要不要順便拿去當妳那篇的標題","笑死，我又沒逼妳看，妳剛剛不也這樣講"]
    };
    const lines=/關你|關妳|关你|关妳|干你屁事|干妳屁事|管我|管得|管太多/.test(text)?
      ["關我屁事？幹，妳他媽公開釣人的時候怎麼不先設私人帳號","笑死，妳能在首頁放餌我不能嘴？妳家開的喔","妳自己先講得好像很有料，現在一句關你屁事就想帶過喔"] :
      /看不爽|不愛看|不爱看|別看|别看|滑走|封鎖|拉黑/.test(text)?
      ["我他媽滑走三次了，每次都有人把妳那篇轉回來，幹","我就是看不爽啊，不然妳以為我特地來這裡按愛心喔"] :
      /滾|滚|閉嘴|闭嘴/.test(text)?
      ["好啦我滾，妳繼續釣。幹，跟妳吵這個真的浪費我時間","妳叫我閉嘴就閉嘴喔？妳自己那篇怎麼不先閉嘴"] :
      /吃|飯|饭|碗|餐|筷子/.test(text)?
      ["誰他媽管妳吃什麼，我問妳為什麼偏要強調幾人份","笑死，現在變成大家不准妳吃飯喔，妳也太會扯"] :
      /證據|证据|哪裡|哪里|腦補|脑补|自己猜|我有說|我有说/.test(text)?
      ["妳是沒明講啊，留那幾個字給別人補完才是最靠北的地方","對啦大家都腦補，妳他媽剛好每次都留半句"] :
      swearing(text)?voice[id]:
      ["所以妳現在是要說整串都誤會妳是不是","幹，妳這句跟妳剛剛那篇放一起看，妳自己不覺得好笑嗎","我就看不爽妳話講一半還怪人家多想的樣子"];
    return lines[(Math.max(0,round-1)+acid.indexOf(id))%lines.length];
  }

  function visible(s,c,now){
    const a=me(s),publicMap=new Map(publicRows(s,c,now).map(r=>[r.id,r]));
    return s.posts.filter(p=>{
      if(p.at>now||hidden(a,p.a)||(p.arc&&(!c.stage||c.stage==="maybe"&&!p.early)))return false;
      if(p.spicy&&!adultFeed(c))return false;
      if(p.news){
        const r=publicMap.get(p.news);
        if(!r||r.text!==p.fact||r.published!==p.published)return false;
      }
      return true;
    }).sort((a,b)=>b.at-a.at);
  }
  const notices=(s,c,now)=>visible(s,c,now).filter(p=>p.to===s.active&&p.a!==s.active);
  function unread(s,c,now){
    const a=me(s);
    return notices(s,c,now).filter(p=>p.at>a.seen).length+
      s.mail.filter(m=>m.to===a.id&&m.at<=now&&m.at>(a.mailSeen[m.a]||0)&&!hidden(a,m.a)).length;
  }
  function toggle(list,value){
    const i=list.indexOf(value);
    if(i<0)list.unshift(value);else list.splice(i,1);
  }
  function ancestors(posts,p){
    const items=[],seen=new Set();
    while(p&&!seen.has(p.id)){
      seen.add(p.id);items.unshift(p);
      p=p.p&&posts.find(r=>r.id===p.p);
    }
    return items;
  }
  // Read the current line first. "Same", "keep going" and other short answers
  // can lean on the current public branch, never on another handle's inbox.
  const lust=/淫追|淫粉|意淫|性幻想|性張力|性张力|想睡(?:他|你|阿信|怪[獸兽]|[瑪玛]莎|石[頭头]|冠佑|陳|陈|溫|温)|想(?:跟|和).{0,8}(?:睡|做[愛爱]|上床|接吻|舌吻)|想(?:[親亲](?!自|眼|手|身|[筆笔]|[臨临])|舔|咬|摸|撲|扑)|親(?:他|上去|下去)|亲(?:他|上去|下去)|好色|好欲|好澀|好涩|想跟他親|想跟他亲|太欲|太色|好騷|好骚|色死|饞他|馋他|想被.{0,8}(?:親|亲|吻|咬|摟|搂|抱|壓|压|睡|摸)|黃腔|黄腔|想上(?:他|阿信|怪[獸兽]|[瑪玛]莎|石[頭头]|冠佑)|想把.{0,6}(?:[撲扑]倒|按在|推倒|壓在|压在)|睡不到|腿軟|腿软|發情|发情|好辣|性感|🥵/u;
  const roast=/辱追|毒舌|嘴[他賤贱毒]|穿的什[麼么]|什[麼么]鬼造型|[髮发型衣著着海服帽]真?的?[醜丑]|[醜丑](?:哭|瘋|疯|透|啦|啊|欸|$)|欠[嘴罵骂揍]|欠吐槽|吐槽|笑死我了.{0,6}醜|[醜丑]死|好[醜丑]|[醜丑]爆|有[夠够][醜丑]|[醜丑]到|好[難难]看|穿[這这]什[麼么]|[爛烂]梗|狗男人|[幹干]話|干话|白[癡痴]|死老[頭头]|油[膩腻]|太[醜丑]|[醜丑]得|退坑|嫌完|嘴完|罵完|骂完/;
  const cool=/(?:[別别]|不要|不[準准]|不想|不喜[歡欢]|[討讨][厭厌]|停止|拒[絕绝]).{0,8}(?:淫追|意淫|[黃黄]腔|性幻想|辱追|嘴他|[罵骂]他|[說说]了|[講讲]了|[繼继][續续])|^(?:先停|停一下|不要再[講讲說说]|到此[為为]止|不想聊|打住|[別别]再[說说講讲]了|不要[說说聊講讲][這这][個个]了?)[！!喔啦 ]*$/;
  const young=/未成年|國中生|国中生|高中生|小學生|小学生|還沒成年|还没成年/;
  function fanTone(c,text,target,who,hasMember){
    if(cool.test(text)||young.test(text+" "+(target?.t||"")))return "";
    const about=hasMember||target?.riff||who==="wine"||who==="silk"||who==="salt"||who==="razor";
    if(adultFeed(c)&&(/淫追|淫粉|意淫/.test(text)||about&&lust.test(text)))return "want";
    if(/辱追|退坑/.test(text)||about&&roast.test(text))return "drag";
    if(ordinary.some(([re])=>re.test(text))||/想睡[覺觉]|想睡了|想[親亲]自|翻牌|好想下班/.test(text))return "";
    if(!target&&!/^(?:淫追|辱追|[來来]點|[來来]点|多[說说講讲]|想[聽听]|[繼继][續续])/.test(text))return "";
    if(adultFeed(c)&&(who==="wine"||who==="silk"||target?.spicy))return "want";
    return who==="salt"||who==="razor"||target?.riff==="drag"?"drag":"";
  }
  // The second line is a response to the first fan. Keep the pair together
  // when the local version is shown, including on timeouts and reloads.
  const reactionsByTopic={
    drag:[
      [/髮|发型|头发|瀏海|刘海|剪頭|剪头|造型|理髮|理发/,
       ["~這瀏海他媽是拿發票的鋸齒撕出來的吧","妳昨天還說露眉毛很好看"],
       ["誰剪的 出來 我不罵人\n幹我忍不了 這三小","妳先把新桌布換掉再罵"],
       ["~你把設計師的錢結清好不好 我看他怨氣很重","被妳講完我現在只看得到那一撮"]],
      [/穿|衣服|搭配|褲|裤|襯衫|衬衫|外套|帽|鞋|黑[tＴ踢]/i,
       ["幹 ~這身連我媽曬在陽台嚇鳥都嫌丟臉","原來妳媽也是造型組的"],
       ["~出門前有照鏡子嗎 有的話問題他媽更大","妳等一下最好不要又來問尺寸"],
       ["靠北 那件醜到我按愛心都想先把帳號鎖起來","啊妳還是按了"]],
      [/自拍|拍照|角度|濾鏡|滤镜|照片|拍成/,
       ["~你他媽把手機倒過來拍都比現在強","妳幫他拍會更糊 手在抖"],
       ["這個角度只有我的手機被我屁股坐到才拍得出來","好 我現在知道妳相簿裡有什麼了"],
       ["我他媽才跟同事說~很帥 他就拿這張害我被笑到下班","換個同事推坑吧"]],
      [/諧音|谐音|[爛烂]梗|笑[話话]|講話|讲话|幹話|干话|[廢废]話/,
       ["~笑點這麼低是要挖到地底幾樓 幹 旁邊四個人不要再寵了","妳笑得比四個人加起來還大聲"],
       ["我他媽連公車到站的廣播都聽過比這個好笑的","那妳搭哪一路 我明天改搭"],
       ["他講一半我就知道結尾了 最賭爛的是我還笑了 操","妳最好不要明天就拿去講給同事聽"]],
      [/嘴硬|求圖|求图|嫌完|罵完|骂完|還不是|还不是|退坑|喜歡他|喜欢他/,
       ["對我就賤啊 我花錢看~還要被他醜到 我罵兩句怎樣","訂單先給我看 妳是不是也加購了"],
       ["我哪次退坑沒提前通知 這次退到禮拜五 有問題嗎","禮拜四開賣欸"],
       ["愛他愛到連這個都要誇的話 我寧願當他媽的黑粉","妳這個黑粉連他襪子都認得"]],
      [/.*/,
       ["幹 我可以喜歡~ 也可以覺得他有時候欠嘴到不行吧","妳剛才那個愛心按得倒是很快"],
       ["~到底哪來的本事每次都讓我一邊翻白眼一邊掏錢 媽的","信用卡才是妳的本命吧"],
       ["我在朋友面前替~講的那些屁話 他最好一輩子都別聽到 我自己都不信","截圖我還留著喔"],
       ["笑死 連我這種被~迷到腦子有洞的人都護不下去","妳至少還知道自己有洞"]]
    ],
    want:[
      [/撥片|拨片|pick/i,
       ["想趁~咬著撥片的時候湊上去親他一口 然後假裝我只是來拿撥片的","妳拿撥片需要摟人家的腰喔"],
       ["我腦補拿走那片以後先不退開 就這麼盯著~的嘴等他低頭","妳手上那片要捏碎了"],
       ["幹好羨慕那片塑膠 我也想被~咬一下","換妳上台卡在弦上面囉"]],
      [/手(?!臂|機|机)|指(?!定)/,
       ["我想把~那隻手拉到我腰後面 然後再靠近一點點","妳這個一點點是直接貼上去吧"],
       ["好想被~一隻手抓住兩邊手腕 壓在枕頭上那種","剛才誰說只想牽手"],
       ["我的幻想是親~的指節 一根一根來 很忙 先不要吵我","妳上班都沒這麼認真"]],
      [/腰|背|腿|腹|肩|手臂|胸/,
       ["我想把手從~的衣襬底下伸進去 摸摸看腰是不是跟我想的一樣燙","妳先把妳發燙的臉冰一下"],
       ["想坐~腿上 兩隻手掛他脖子上 賴到他先受不了","剛剛夢女那桌還在為牽手尖叫"],
       ["我想從背後抱住~ 臉貼他肩上然後故意親一下脖子","到底是故意還是不小心 妳想好再說"]],
      [/低音|聲音|声音|耳|喘|唱|嗓|氣音|气音|喉結|喉结/,
       ["~那個聲音我想貼著耳朵聽 最好中間停一下 讓我親他","妳耳機先還我"],
       ["我腦內已經在~懷裡了 他一講話我就想咬他喉結","要不要幫妳叫個宵夜"],
       ["好想聽~用剛睡醒的聲音叫我回床上 外面愛幾點幾點","妳主管剛好也在問妳幾點到"]],
      [/衣|外套|領帶|领带|扣子|釦子|眼鏡|眼镜/,
       ["想拉著~的領口親他 親完順手再解兩顆釦子","兩顆？我看妳算數不太行"],
       ["我想穿~的襯衫坐他腿上問他 好看嗎\n靠打完我自己先臉紅","妳真的很會問廢話欸"],
       ["我想親到~衣領上全是我的口紅 再裝好心說我幫你脫下來洗","誰家洗衣服務這麼周到"]],
      [/親|亲|吻|嘴|唇|咬/,
       ["我想捧著~的臉親到我自己喘不過氣 還要怪他沒提醒我換氣","先吸氣 拜託"],
       ["想咬一下~的下唇 看他還笑不笑得出來","妳倒是先別笑了"],
       ["腦補~彎腰讓我親 我本來只敢碰一下 結果手摟著他脖子根本沒放","誰要妳放了"]],
      [/.*/,
       ["我也想睡~ 而且我連隔天要怎麼請假都想好了","建議直接請兩天"],
       ["我的部分是把~推進沙發裡 坐上去按住他肩膀親到口紅全沒","好 妳終於把草稿發出來了"],
       ["剛在想要是跟~一起睡 我大概會裝睡翻身把腿纏上去","妳裝睡還能把路線規劃得這麼好"],
       ["我很貪心 想讓~抱著我親 一路從玄關親到房間 先把鑰匙拔了再說","整串最有生活經驗的是鑰匙那句"]]
    ]
  };
  const ordinary=[
    [/搶票|抢票|沒票|没票|售完|售罄|驗證碼|验证码|拓元/,["我驗證碼都打完了才發現我打在群組裡","我卡在選位 那個圈轉到我想吐","我朋友買到了 我先去跟她恢復邦交"]],
    [/加班|下班|上班|好累|累死/,["我剛下班 捷運上還掛著識別證 看到妳這篇才拔","我下午躲去樓梯間聽完一整首才肯回座位","借我在這串一起癱一下"]],
    [/剪輯|剪辑|飯拍|饭拍|原檔|原档|原圖|原图/,["先卡一個沒配樂的 我想聽現場笑成什麼樣","拜託留一點前面 我每次都找不到怎麼開始的","我這邊只有糊的 妳要先看嗎"]],
    [/安可|散場|散场|末班車|末班车/,["我上次人都到出口了還倒退回去聽","想起來就好氣 我那天邊跑邊唱朋友還幫我錄了音","我從散場餓到現在 大家體力到底哪來的"]],
    [/歌詞|歌词|寫歌|写歌|哪首|這首|这首/,["我第一次聽沒事 後來有天在公車上突然聽懂就完了","有一陣子我連前奏都不敢點開","我還在找那個只有一把吉他的版本"]]
  ];
  function banterTurn(tone,text,target,member,source,seed){
    const topics=reactionsByTopic[tone];
    const prior=target?.t||"";
    const hit=t=>{
      const detail=t.replace(/鼓手|吉他手|[貝贝]斯手|歌手|[選选]手|主唱/g,"");
      return topics.slice(0,-1).find(([re])=>re.test(detail));
    };
    const talkingBack=target&&Object.hasOwn(people,target.a);
    const heckle=talkingBack&&/好意思|嘴硬|好賤|好贱|有病|過分|过分|變態|变态|收斂|收敛|褲子|裤子|閉嘴|闭嘴|滾|滚|還不是|还不是|又來|又来|妳很|你很/.test(text);
    const short=talkingBack&&/哈哈|笑死|真的|繼續|继续|然後|然后|我也|懂我|同意|沒錯|没错|太懂|^對|^对|[🤣😂😳]/u.test(text);
    const comeback=tone==="want"?
      (heckle?[null,["妳點進我主頁之前沒看到我簡介第一行嗎","有啊 她特地按了跟隨"],["嫌我寫太短的跟嫌我變態的可以先打一架嗎","不行 我兩邊都報名了"],["我連手要放哪裡都還沒開始講欸","給妳一個機會 現在講"]]:
        [null,["我以為只有我在想這種事 妳坐近一點","妳倆離我遠一點 謝謝"],["對吧 還有親完分開一點點又想湊回去那一下","那一下才是重點"],["我草稿後半段比這個還糟糕 妳確定欸","她確定 我也確定"]]):
      (heckle?[null,["幹妳不要講得好像妳剛才沒按愛心","有人偷偷收回了 我有看到"],["我就是好意思啊 不然這個帳號開來幹嘛","給大家截圖用"],["對啦我最賤 我的卡刷得過就好","剛剛還在問能不能分期欸"]]:
        [null,["笑屁 妳也沒好到哪裡去","妳們兩個的頭貼先換掉再吵"],["靠北總算有人聽懂我在罵什麼了","妳平常罵得還不夠清楚嗎"],["等一下我笑到打錯字 先不要截圖","太晚了"]]);
    const group=(heckle||short&&!hit(text))?comeback:hit(text)||hit(prior)||topics.at(-1);
    const variants=shuffled(group.slice(1),seed).map(pair=>pair.map(t=>t.replace("~",names[member]||"他")));
    const recent=new Set(source.slice(-38).map(p=>plain(p.t)));
    const available=variants.find(pair=>pair.every(t=>!recent.has(plain(t))));
    // Prefer the least recently used line when every response has been seen.
    const rank=pair=>source.findLastIndex(p=>plain(p.t)===plain(pair[0]));
    const pair=available||variants.sort((a,b)=>rank(a)-rank(b))[0];
    return pair;
  }
  function localReply(id,text,debate,n,photo,clue,side,subtle,pairs){
    const pick=lines=>lines[n%lines.length];
    if(subtle)return pick(["我也就隨口一問啦，說不定人家只是在等外送","欸先不要，我只覺得那個笑有點怪，沒別的意思","你也注意到喔，我還以為只有我想太多"]);
    if(side===2)return pick(["樓上你自己看一下，人家原文哪個字有這樣講？","笑死你們一個在講東一個在講西，居然也能吵起來","剛才在另一串你可不是這樣講的欸","好啦我本來想按愛心，看到你後半句又收回來了"]);
    if(pairs&&!debate){
      if(id==="reverse")return "先問一下，你這個順序是有意義的嗎，我怕我又坐錯桌";
      if(id==="ship")return "你再講下去我今晚又要開剪輯軟體了";
      if(id==="side")return "有人願意跟我吃同一口我就很感動了，真的";
      return pick(["好好好，今天的糖我就先收下了","昨天還說不嗑的那位我看到你按心了","我來看個熱鬧怎麼被推坑了"]);
    }
    if(clue){
      const wink=clue==="那句我們"?"所以剛剛那個「我們」到底是幾個人":clue==="那張手稿"?"那隻手的主人該不會也在看這串":"我剛從 #"+clue+" 那串回來";
      if(/兩份|两份|雙人|双人|兩個|两个|多一|一人一|一雙|一双|兩張|两张|兩人|两人/.test(text))return side?
        (/吃|喝|餐|飯|饭|便當|咖啡/.test(text)?"我一個人就能吃兩個便當，照你們這樣算我已婚八年了":"等等，你們連數量都要拿來配對喔？"):
        wink+"，然後我就滑到成雙的，誰來叫我冷靜一下";
      if(/他說|他说|某人|那個人|那个人|我們|我们|有人|一起|陪我/.test(text))return side?
        "我就知道看到代名詞底下又要開始連連看了，先等人家講完吧":wink+"，這句話講一半是要我怎麼睡";
      if(photo)return side?"一張照片也能讓隔壁那串的人找到這裡，服了":"剛滑完 #"+clue+" 就看到這張，一個字都不多講是怎樣啦";
      return side?"有些人真的很會自己寫下一句欸，作者都還沒說完":"你這句再多打三個字好不好，我快忍不住自己接了";
    }
    if(debate&&acid.includes(id)&&swearing(text))return pick([
      "幹妳娘，妳倒是把我哪一句講錯貼出來啊，只會在那邊罵三小",
      "妳他媽先把整串點開好不好，連我回誰都沒看就衝過來吠",
      "操，一進來就罵人，妳以為聲音大一點大家就當妳有道理喔"]);
    if(!debate){
      if(id==="pick")return pick(["怪獸一換音色我耳機就又開大兩格，真的好煩","看團長之前我根本不知道自己會逛樂器行逛到打烊"]);
      if(id==="pen")return pick(["阿信那個停頓，我每次都跟著憋氣","同一段，阿信唱跟我自己唸完全是兩回事"]);
      if(id==="wood")return pick(["石頭那軌一聽出來就回不去，真的","我先承認，我看石頭彈琴常常忘記唱"]);
      if(id==="wine"||id==="silk")return pick(["我在 被標到才發現剛才回錯串了","欸還有我 妳往上滑","剛喝一口水差點噴在手機上"]);
      if(id==="redpen")return pick(["現在才看到 謝謝大家都沒等我","妳這句我截了喔","等我把早餐吞下去再講"]);
      if(id==="dream")return pick(["先說好，我知道我在做夢，今天讓我多睡五分鐘","所以你夢裡也有他喔？我們先核對一下班表","我現在嘴角真的壓不下來，你要負責"]);
      if(id==="salt")return pick(["你有看到我罵的那一行，怎麼沒看到我在底下求圖","對啊我超難搞，還是有人有原圖嗎","你先不要講得太好笑，我還在生氣"]);
      if(id==="guard")return "你講這個我可以聽，剛才那個一上來就踩別人的才讓人火大";
      if(id==="kick")return "好，今天又找到一個有在看鼓手的人，我先記下來";
      if(id==="bass")return "我每次戴耳機要找瑪莎的和音都會先被貝斯拐走";
      if(id==="trade")return "等我整理一下卡冊，我快被自己搞混了";
      if(id==="cut")return "我回去翻原檔！前提是我的手機還有空間播給我看";
      if(photo)return pick(["這張妳用手機拍的嗎","我這邊還在轉圈欸 等我一下","先卡，想聽這張的故事"]);
      if(/歌|吉他|音樂|音乐|現場|现场|安可/.test(text))return pick(["講到這個我又想去聽現場了，耳機真的補不回來","等一下我去翻歌單，突然好想重聽","你這樣一講，我腦袋已經有聲音了"]);
      return pick(["你這句我重看了兩次才反應過來哈哈哈","等一下，後來呢？","我以為這裡只有我還醒著","先坐一下，想聽你講完","我打了好長一段，送出去前決定先問，你認真的嗎"]);
    }
    if(/證據|证据|造謠|造谣|實錘|实锤|腦補|脑补|亂講|乱讲|來源|来源/.test(text))return side?"這我同意，不要寫得好像自己有坐在旁邊好嗎":id==="note"?"原文我還留著，問句傳三手變肯定句，這個才離譜":"我有說確定嗎？從頭到尾是樓下那個搬運的自己加標題欸";
    if(/關你|关你|管太多|干你|礙到|碍到|少管|私生活|自由|輪到|轮到/.test(text))return side?"你們是要把每個好奇的人都罵一遍喔，光看就好累":id==="hot"?"也沒要管他啊，我是在講每篇底下都有人刷，真的很煩":"他當然有他的自由，我留個問號也要被你管喔";
    if(/假|不是|才沒|才没|誤會|误会|澄清/.test(text))return pick(["那你怎麼知道不是？你講得比原樓還肯定欸","我先不站邊，想知道你看到的是哪一段","我也覺得大家先把前後看完比較快"]);
    if(/喜歡|喜欢|在一起|祝福|幸福|戀愛|恋爱/.test(text))return pick(["他開心就好啊，結果這句在隔壁也可以被罵，我真的服了","我會祝福啊，但目前是有誰親口說過嗎","我也是這樣想，講完才發現被兩邊一起封鎖🥲"]);
    if(photo)return pick(["本來想問這張怎麼拍的，結果留言區已經歪掉了","等等，這張跟剛才那篇放一起看也太巧","拜託，連照片的色溫都要比對了是不是"]);
    const lines={
      dream:["我知道我管不到他，但難過一下也不行嗎","好啦我只是嘴硬，明天還是會來看","我都說我自己在做夢了，你還要來講幾次"],
      salt:["欸先搞清楚，我嘴他跟我喜歡他是兩件事","這麼認真幹嘛，你是幫他開記者會喔","好，我今天閉嘴。明天再來"],
      guard:["你先把他講的整段看完，少拿兩個字編故事","有些人真的很敢講，換他本人站在前面你敢嗎","我有說他不能交往？我是在說你們不要亂編"],
      ship:["不要什麼都來問剪片的啦，我也只是觀眾","我嗑舞台上的互動，這兩件事有衝突嗎","好好好，我回我的剪輯軟體，這串讓給你們"],
      hot:["你先看我回誰再來兇我啦","欸不是，我講的是洗版，你怎麼又扯到別的地方","所以我連覺得煩都不行了喔"],
      blue:["先把整段看完再回我，拜託","你看到的跟我看的真的同一段嗎","我講的是前後文，怎麼講到最後變我在拆你們的糖"],
      loop:["我發這篇的時候真的沒料到會吵到這裡","等等，你是不是知道什麼我不知道的","我就問一下欸，結果現在要開記者會是不是"],
      note:["我剛回去翻，最前面那樓已經改過字了","前面那個截一半的先出來講清楚吧","別急，我去對一下原文"],
      mei:["我只是想嗑一口，怎麼變成要交報告了","你再講下去我又要當真了喔","先說我沒有信。好啦有一點"],
      soda:["我剛剛那口水差點噴在電腦上","怎麼你們連這句都能吵成這樣啦","我只離開去倒杯水，怎麼又多一派"]
    };
    return pick(lines[id]||["你是不是也從隔壁串過來的","看到這邊已經忘記最早在講什麼了","有一說一，你這句比原樓精彩"]);
  }
  function privateReply(id,text,count,pairs){
    if(/真的嗎|是真的|真的假的|實錘|实锤|證據|证据/.test(text))return [
      "欸我也不知道，回頭去看原文還是個問號啊",
      "我剛才也在問朋友，結果她丟回來的就是我轉給她的那篇",
      "我先保留，我目前看到的都在互相引用，沒看到本人講"
    ][count%3];
    if(pairs||["dream","salt","kick","ship","bass","cut","trade"].includes(id))return localReply(id,text,false,count,false,"",0,false,pairs);
    return ["我剛看到，等我切回去看一下原文","這個我有點想聽你怎麼想的","剛有人問我差不多的事，我整理一下再跟你講","這裡講就好啦，我不會拿去發文"][count%4];
  }
  // Persist the turn before requesting a reply. Offline and slow replies share the same IDs.
  function publish(s,c,now,{text="",parent="",quote="",photo="",mail=""},online){
    text=text.trim();
    if((!text&&!photo)||Array.from(text).length>280)throw Error("請輸入不超過 280 字的內容");
    const a=me(s),posts=visible(s,c,now),target=posts.find(p=>p.id===(parent||quote));
    if((parent||quote)&&!target)throw Error("原貼文已無法查看");
    if(mail&&(!Object.hasOwn(people,mail)||hidden(a,mail)))throw Error("找不到這個帳號");
    if(photo&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo))throw Error("無法使用這張照片");
    // A cryptic post can echo today's public clue. Never connect two of the player's handles.
    const pairs=/冠獸|信冠|冠兽|信獸|兽信|信兽|獸信|信莎|信石|石莎|冠莎|獸石|兽石|[cC][pP]|[嗑磕]糖|逆家/.test(text+(target?.t||""));
    const ids=members(text+" "+(target?.t||""));
    const tags=[...text.matchAll(/(?:^|\s)@([a-zA-Z0-9_]{1,15})\b/g)].map(m=>m[1].toLowerCase());
    const tagged=Object.keys(people).filter(k=>tags.includes(people[k].tag));
    const npc=target&&Object.hasOwn(people,target.a)?target.a:"";
    const prior=mail?s.mail.findLast(m=>m.a===mail&&m.to===a.id&&m.at<=now):target;
    const focus=members(text)[0]||prior?.focus||ids[0]||members(prior?.t||"")[0];
    const seed=digest(seedNumber(s)+"|"+a.id+"|"+(s.posts.length+s.mail.length)+"|"+text);
    const stop=cool.test(text);
    const tone=pairs||target?.arc?"":fanTone(c,text,prior,mail||npc||tagged[0],!!focus);
    const leads=tone==="drag"?(seed%3?["salt","razor"]:["razor","salt"]):tone==="want"?(seed%4?["wine","silk"]:["silk","wine"]):[];
    const foils=tone==="drag"?(seed%2?["guard","uni"]:["uni","guard"]):["redpen","uni"];
    const opener=[npc,...tagged,...leads].find(id=>id&&!hidden(a,id));
    const troupe=leads.includes(opener)?[opener,...foils,...leads]:leads;
    const type=tone?troupe:pairs?["ship","side","reverse","mei"]:/(老公|嫁|夢女|梦女|夢到|梦到)/.test(text)?["dream","salt"]:
      ids.length?[...ids.map(k=>specialists[bands.indexOf(k)]),...shuffled(["ray","rain","soda","lens","uni"],seed)]:[];
    const root=c.stage&&!mail&&!parent&&posts.find(p=>p.clue);
    // Keep ordinary fan activity going even in an ongoing romance.
    const fanTalk=stop||!!tone||pairs||/小卡|應援|应援|票根|歌單|歌单|安可|吉他|歌詞|歌词|手燈|手灯|舞台|飯拍|饭拍|團粉|团粉|編曲|编曲|剪輯|剪辑|夢女|梦女|音箱|專輯|专辑|貝斯|贝斯/.test(text);
    const cue=/兩份|两份|雙人|双人|一人一|兩人份|两人份|他說|他说|某人|那個人|那个人|陪我|約會|约会|暗示|另一半|懂的都懂|不方便說|不方便说|男友|牽手|牵手|戀愛|恋爱|他送|他的外套|有人.{0,4}(送|等|接)|我們.{0,6}(一起|吃|晚餐|秘密)|我们.{0,6}(一起|吃|晚餐|秘密)|兩個(碗|杯|人)|两个(碗|杯|人)|兩雙筷|两双筷|💕/.test(text);
    const tease=/還好有外套|还好有外套|一起回|猜猜|手稿|紙條|纸条|🙊|🤫|👀/.test(text);
    const hint=!!(root&&!fanTalk&&(cue||tease&&(photo||target?.arc||/散場|散场|他|我們|我们/.test(text))));
    const subtle=c.stage==="maybe"&&!!(target?.early||hint);
    const flag=!!(c.stage&&c.stage!=="maybe"&&!mail&&(target?.arc||hint));
    const clue=hint?root.topic:"",arc=target?.arc||(hint?root.arc:"");
    const options={early:!!target?.early,p:parent,q:quote,to:target?.a||"",pic:photo,arc:target?.arc||"",topic:target?.topic||""};
    const entry=mail?{id:uid(),a:a.id,to:mail,t:text,at:now}:add(s,a.id,text,now,options);
    if(mail){mailAction(s,mail,"accept",now);s.mail.push(entry)}
    else inviteReaction(s,c,entry,a,now,hint,photo);
    const incoming=mail?s.mail.filter(m=>m.to===a.id&&m.a===mail&&m.at<=now&&m.hostile).at(-1):null;
    const ended=!!mail&&(endFight(text)||stop);
    const fight=!!incoming&&!ended&&!incoming.closed&&now-incoming.at<86400000;
    if(ended){
      if(incoming)incoming.closed=true;
      s.mail=s.mail.filter(m=>m.at<=now||m.to!==a.id||m.a!==mail);
    }
    const rounds=fight?s.mail.filter(m=>m.a===a.id&&m.to===mail&&m.at>=incoming.at).length:0;
    const count=(mail?s.mail:s.posts).filter(r=>r.a===a.id).length;
    const pool=flag?["mei","blue","soda","hot","loop","note","uni","salt","dream","guard","ship"]:["rain","tape","soda","ray","lens","dusk","dream","guard","salt","cut","bass","ship","trade","archive","side","reverse"];
    const rotate=count%pool.length;
    const all=[...new Set([mail||npc,...pool.slice(rotate),...pool.slice(0,rotate)])].filter(id=>id&&!hidden(a,id));
    const cast=mail?[mail]:subtle?[npc,...tagged,"blue","mei",...all]:hint?[...tagged,count%2?"mei":"loop",count%2?"blue":"uni",...all]:[npc,...tagged,...type,...all];
    const size=mail||subtle||stop?1:flag?3:type.length||target?.fan||tagged.length>1?2:1;
    const speakers=ended?[]:[...new Set(cast)].filter(k=>k&&!hidden(a,k)).slice(0,size);
    const lead=speakers[0];
    const voiced=tone&&!fight&&!flag&&!subtle;
    const thread=voiced&&leads.includes(lead)&&foils.includes(speakers[1])&&!mail&&!quote;
    const source=mail?s.mail.filter(m=>m.a===mail&&m.to===a.id):s.posts.filter(p=>(!p.to||p.to===a.id)&&speakers.includes(p.a));
    const lines=voiced?banterTurn(tone,text,prior,focus,source,seed):null;
    const topic=!tone&&!flag&&!subtle&&!pairs&&!fight&&ordinary.find(([re])=>re.test(text));
    const fanContext=voiced?{riff:tone,spicy:tone==="want",focus}:{};
    const plans=speakers.map((id,i)=>{
      const at=now+(online?35000:2600+seed%1100)+i*(5200+(seed>>>8)%1500);
      const viaQuote=i===1&&(quote||hint);
      const previous=i===2||i===1&&thread?s.posts.at(-1):entry;
      const local=stop?"好 這個先打住":
        lines&&thread?lines[i]:
        lines&&leads.includes(id)?(i&&leads.includes(lead)?lines[1]:lines[0]):
        lines&&foils.includes(id)?(tone==="want"?["好好好 我出去把門帶上","這裡有人敢唸出來嗎","我開始覺得我才是最單純的那個","妳打這些字的時候臉有沒有紅"]:["妳還是很愛他啊","嘴這麼狠 誰敢跟妳搶本命","我笑了 對不起","我猜妳等一下就要護航了"])[(count+i)%4]:
        lines?(tone==="want"?["我是不敢把妳這句唸給旁邊的人聽","還好我剛才沒把這串轉給我媽","妳們繼續 我耳機還沒摘"]:["我剛要打字替他講話 看了一眼又刪掉了","欸我還在努力找優點","妳有種帶這句去做手幅"])[(count+i)%3]:
        topic&&i===0?topic[1][count%topic[1].length]:"";
      const row=mail?{id:uid(),a:id,to:a.id,t:fight?snapBack(id,text,rounds):local||privateReply(id,text,count,pairs),at,source:entry.id,...fanContext}:
        add(s,id,local||localReply(id,text,flag,count+i,photo,clue,i,subtle,pairs),at,{p:viaQuote?"":previous.id,q:viaQuote?entry.id:"",to:a.id,arc,early:subtle||!!target?.early,fan:!!target?.fan,topic:target?.topic||clue,source:entry.id,
          ...fanContext});
      if(mail)s.mail.push(row);
      return row.id;
    });
    // The model sees only the selected public branch, or this account's private exchange with one fan.
    const branch=mail?s.mail.filter(m=>m.at<now&&((m.a===a.id&&m.to===mail)||(m.a===mail&&m.to===a.id))):
      [];
    // Follow nested quotes as well as replies. The on-screen reply chain remains separate.
    if(!mail){
      let item=target;
      while(item&&branch.length<5&&!branch.includes(item)){
        branch.unshift(item);
        item=posts.find(p=>p.id===(item.p||item.q));
      }
    }
    if(!mail&&!target){
      if(hint)branch.push(root);
      branch.push(...posts.filter(p=>p.a===a.id&&!p.p&&!p.q&&p.t&&now-p.at<86400000).slice(0,2).reverse());
    }
    if(fight){
      const original=posts.find(m=>m.id===incoming.post&&m.a===a.id);
      if(original&&!branch.includes(original))branch.unshift(original);
    }
    const ref=branch.findLast(r=>r.news);
    const fact=ref&&itemFor(s,c,ref,now);
    const context=branch.slice(-5).map(m=>({speaker:people[m.a]?m.a:m.a===a.id?"author":"reader",text:m.t}));
    if(fact)context.unshift({speaker:"public",text:fact.date+" "+fact.text});
    const payload={speakers,context,...(voiced?{tone,thread:!!thread,focus}:{}),heated:fight||!!(flag&&swearing(text)&&speakers.some(k=>acid.includes(k))),text,photo:!!photo,mode:mail?"mail":quote?"quote":parent?"reply":"post",debate:flag,subtle};
    return {entry,mail,plans,payload};
  }
  function settle(s,job,replies,now){
    const rows=job.mail?s.mail:s.posts;
    if(!rows.some(r=>r.id===job.entry.id&&r.a===job.entry.a))return false;
    // A response that refers to another fan must travel with that line.
    // Retain the local exchange if a model is late or recycles a recent joke.
    const batch=job.plans.map(id=>rows.find(m=>m.id===id&&m.source===job.entry.id));
    if(job.payload?.thread&&batch.some(p=>!p||p.at<=now))return false;
    const recent=rows.filter(p=>p.to===job.entry.a&&p.source&&p.source!==job.entry.id&&
      (!job.mail||p.a===job.mail)).slice(-16);
    const seen=new Set(recent.map(p=>plain(p.t)));
    if(!Array.isArray(replies)||replies.length!==batch.length||replies.some(t=>{
      if(typeof t!=="string"||!t.trim()||t.length>180)return true;
      const key=plain(t);
      if(!key||seen.has(key))return true;
      seen.add(key);
      return false;
    }))replies=null;
    let changed=false;
    job.plans.forEach((id,i)=>{
      const r=batch[i];
      if(!r||r.at<=now)return;
      const text=replies?.[i];
      if(typeof text==="string"&&text.trim()&&text.length<=180)r.t=text.trim();
      const jitter=digest(id);
      r.at=Math.min(r.at,now+900+jitter%880+i*(3400+(jitter>>>8)%1700));changed=true;
    });
    return changed;
  }
  globalThis.XWorld={homeRows,period,bands,names,members,ingest,horizon,publicRows,itemFor,hidden,blocked,mailFor,mailAction,requestPending,people,person,me,setting,create,account,evolve,visible,notices,unread,toggle,ancestors,publish,settle};
})();
