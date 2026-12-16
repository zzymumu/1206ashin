// One local timeline per story and player. No access to LINE transcripts.
(() => {
  "use strict";
  const fan=(name,tag,avatar,bio)=>({name,tag,avatar,bio});
  const people={
    pick:fan("第六根弦","sixthstring_28","ig-monster","怪獸推，專長是看器材看到忘記練琴"),
    pen:fan("主唱的橡皮擦","eraser_1206","ig-ashin","喜歡阿信寫的字也喜歡他畫的線"),
    wood:fan("石拔插電中","stoneamp_31","ig-stone","有人也在等石頭那一軌嗎"),
    wine:fan("成年人的腦內劇場","horny_after_10","ruby","已成年｜滿腦子都是舞台跟一些不適合白天講的事"),
    redpen:fan("你們褲子穿好","redline_pm","pink","嘴上嫌，手指先按了書籤"),
    punch:fan("懶得婉轉","no_filter_17","mono","不服就回，限本人，別扯旁人"),
    thorn:fan("笑死我先不信","justsay_03","jade","沒有前後文我一律當釣魚"),
    match:fan("不用跟我裝熟","zero_patience5","red","看不爽會講，脾氣很差"),
    dream:fan("不想醒的安安","tomorrow_zzz","peach","夢女｜我就夢一下，別叫我起床"),
    salt:fan("退坑第八百次","brokenpick_5","mono","嘴比錢包硬，嫌完照買，謝謝"),
    ship:fan("慢速播放 0.25×","two_frames","lilac","剪輯存放區，信獸為主。嗑的是舞台，文都是自己編的"),
    side:fan("冷圈自助餐","stageleft_b","lemon","石莎｜雙吉他｜沒人剪就自己剪"),
    reverse:fan("我坐逆向列車","otherway_29","lime","獸信和信莎，偶爾畫圖。你嗑你的我嗑我的"),
    archive:fan("紙箱第三層","box_1999","ink","整理老雜誌和以前的觀後感，很慢但還在整理"),
    cut:fan("手持真的很晃","handheld_3","mint","飯拍剪輯｜音量先轉小，拜託"),
    bass:fan("四條弦夠用","bass_04","ig-masa","瑪莎推，學貝斯第五年，還在練"),
    kick:fan("鼓手後援一人組","count_in_4","ig-guanyou","鏡頭再不給冠佑我要自己畫了"),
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
    return {chen,year,bound,skipPublic:!!skipPublic,project:chen?"1206ashin":"1128hbd",hero:chen?"阿信":"怪獸",modern,stage:modern&&year>=2006&&typeof stage==="string"?stage:""};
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

  function evolve(s,c,now){
    const day=new Date(now+8*3600000).toISOString().slice(0,10);
    const fresh=s.day!==day,changed=s.stage!==c.stage;
    if(!fresh&&!changed)return tick(s,c,now);
    if(fresh){daily(s,c,now);pairs(s,now)}
    tick(s,c,now);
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
  function noteThread(s,row,time,n){
    const pick=arr=>arr[Math.abs(n)%arr.length];
    const fan=pick(["archive","rain","tape","soda","blue","cut","lens","note"]);
    const target=row.member;
    const special=[
      [/手機調成靜音/,["阿信自己叫人不要靜音的喔，我先把這篇存好，進電影院前拿給朋友看","妳隔壁那位知道她要負責唱哪一軌嗎","她說她只負責散場的時候把我拖走"]],
      [/Spark 2/,["原本打開怪獸那篇是要看聯名圖。現在右邊開了兩個分頁在比音箱，我不會彈吉他欸","你先關掉結帳那一頁","我還在看家裡哪裡有插座"]],
      [/瑪莎.*一首詩/,["每次翻到瑪莎寫給阿信那張花卡都想笑。別人送花，他還交了一首詩","會不會有人把卡片排成一排讓我一起看","我就是排在一起看才發現他們四個文風差多少"]],
      [/石頭.*花卡/,["石頭在阿信花卡上選〈我心中尚未崩壞的地方〉也太犯規，光歌名我就先投降","我剛重聽完，最後一段還是不行","本來只是要存卡片，現在耳機都拿出來了"]],
      [/冠佑.*花卡/,["冠佑送花還要先碎念一下到底多可愛。我在看字，腦子裡有他的聲音","我看到一半就開始配音","可以不要讓我在捷運上笑成這樣嗎"]],
      [/宵夜/,["阿信問宵夜吃什麼那篇，我回去看三次。飯有吃，〈憨人〉也聽了三次","先回答，芫荽到底加不加","我就知道最後會吵這個"]],
      [/一場夠不夠/,["怪獸那張卡片根本在幫大家問加場吧，我只敢在這邊說","問題是他可以問，我還是搶不到啊","都是那幾個字害我又點開行事曆"]],
      [/嘻哈雙人組/,["翻到當年冠佑跟怪獸在串場影片組嘻哈團，怎麼有人看到現在還在等這團發片？對，是我","我先排隊買票","好，現在已經有兩個觀眾了"]],
      [/指揮家/,["想到《回到那一天》影片裡當指揮的石頭。拜託那條世界線能不能也讓我看一集","你真的會專心聽交響樂嗎","我承認我會一直看指揮的手"]],
      [/逐字/,["自從看過瑪莎發電影那篇，我。現在。打字。會。這樣","救命連我腦內的聲音都在停頓","你看，真的會傳染"]],
      [/第168場/,["我本來只想翻一張第168場的照片，結果翻到以前抄的歌名，錯別字一個都沒少","不用改，錯字也是當年的","原本要擦掉的，看到你這句又把橡皮擦放下了"]],
      [/兩版曲序/,["吵一下，《第二人生》你們是先聽明日版還是末日版？我第一次聽的那套順序到現在都改不掉","兩張輪流放過一次，前奏一出來就覺得接錯","這個真的跟第一口吃到哪種口味一樣"]]
    ].find(([re])=>re.test(row.text))?.[1];
    const base=row.text;
    const short=base.match(/[〈《][^〉》]+[〉》]/)?.[0]||names[target]||"五月天";
    const lines=special||[
      pick(["差點漏掉這篇，丟在這裡給也在找的人","翻到這段才想起來，我那天居然存了三份一樣的東西","看完先傳給朋友，她回我一張她早就按過心的截圖","欸我記得有人在找這個，找到了！","把這篇挖出來給每次說我記錯的那個人看","我以為這個大家都看過了，結果我們群組吵了二十分鐘","剛剛又被推到這篇，手機真的比我懂我自己"])+"\n\n"+base,
      pick(["我就是漏掉的那個，謝謝你","有關"+short+"的我通常先存，結果現在相簿比我房間還亂","我跟你說 我上次就是從這篇一路翻到天亮","居然還有人留著原文！","好，原來是這一段","剛問完朋友就刷到，省了"]),
      pick(["不要像我一樣又存一次就好","我剛才也找錯兩次","來，換你保管","我這帳號最大的用途就是幫自己找東西","你怎麼比我還快"])];
    const opts={fan:true,news:row.id,focus:target,fact:row.text,published:row.published,cycle:true};
    const root=add(s,fan,lines[0],time,{...opts,v:785+n%7500});
    const r=add(s,pick(["mei","uni","trade","dream","guard","side"]),lines[1],time+39000,{...opts,p:root.id,v:142+n%318});
    if(n%4!==1)add(s,fan,lines[2],time+114000,{...opts,p:r.id,v:54+n%94});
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
    const fresh=valid.filter(r=>r.published>(was||"")||existing.get(r.id)?.text!==r.text);
    const next=[...new Set(bands.map(id=>fresh.find(r=>r.member===id)).filter(Boolean))].sort((a,b)=>b.published.localeCompare(a.published));
    next.forEach((r,i)=>{
      if(!s.posts.some(p=>p.news===r.id&&p.fact===r.text&&p.published===r.published))
        noteThread(s,r,now-86000-i*158000,seedNumber(s)+i+3);
    });
    return true;
  }

  const taste=[
    ["手背的筋","按弦的左手","低頭調琴的側臉","咬著撥片的樣子","黑Ｔ底下那截手臂","電吉他那段尾音","收掉最後一個和弦的小動作","專心盯著指板的樣子","把吉他往後一撥的瞬間"],
    ["拿著麥克風的手","唱低音那個氣聲","笑到眼睛瞇起來的樣子","拿筆畫畫的手","轉身去看樂手的表情","唱到一半的換氣聲","白襯衫的領口","講話突然放輕的尾音","握著麥架的那個姿勢"],
    ["撥弦的右手","甩頭髮那一下","彈貝斯時的側臉","低音滑過去那一下","講話那個欠揍的停頓","和音進來的瞬間","左手換把位的動作","藏在副歌下面的貝斯線","頭髮撥到耳後的樣子"],
    ["抱著吉他笑的樣子","木吉他的聲音","換和弦的手","低頭聽別人說話的表情","從吉他背帶底下伸出來的手臂","失真音色","彈琴時抬一下眉毛的動作","側臉那個角度","把尾音拉得很長的那段"],
    ["推眼鏡的動作","敲小鼓的手腕","在鼓後面偷笑的臉","打鼓時的肩線","數拍子的嘴型","那一顆大鼓的聲音","鼓棒在手上轉過去的瞬間","踩鈸那幾下","一本正經講冷笑話的聲音"]
  ];
  const pairsByMember=[["信獸","獸信","獸石"],["信石","信莎","信獸"],["石莎","冠莎","信莎"],["獸石","石莎","信石"],["冠莎","冠獸","信冠"]];
  const specialists=["pick","pen","bass","wood","kick"];
  // A new conversation can continue in replies, a competing quote, or a later callback.
  function chat(s,c,time,k,serial){
    const name=names[bands[k]],n=Math.floor(serial/5)+seedNumber(s);
    const choose=(lines,salt=0)=>lines[(n+salt)%lines.length];
    const sound=/聲音|聲$|音色|尾音|音$|滑過去|貝斯線|和音|那幾下|換氣|停頓/;
    const detail=choose(taste[k].filter(t=>!sound.test(t)),Math.floor(n/11)),bit=name+detail;
    const tag=pairsByMember[k][(n+k)%3],spec=specialists[k];
    const crew=choose(["soda","salt","uni","dusk","hot","trade","blue","loop","mei"],k);
    const songs=["為愛而生","離開地球表面","後青春期的詩","第二人生","自傳"];
    const end=horizon(c,time);
    const released=songs.filter((_,i)=>["2006-12-31","2007-07-31","2008-10-31","2011-12-31","2016-08-31"][i]<=end);
    const topic=choose(released,k);
    const cheeky=choose([
      [bit+"真的很色情欸。好了我有努力用比較文雅的講法了","妳努力的部分在哪","刪掉原本那五行"],
      ["別人聽團，我滿腦子都是"+bit+"。我承認我下流，下一張謝謝","剛剛說要做樂評的是不是妳","我也沒說我要評哪裡啊"],
      ["幹。"+bit+"。我打完剩下的字大概會被我自己檢舉","有本事把輸入法的下一個候選字放出來","不要，我還想用這個帳號"],
      ["救命我一看到"+bit+"連腦子都要打馬賽克，這團的票是不是應該分清醒區跟發情區","後面那區會先賣完吧","我根本搶不到哈哈哈哈"],
      [bit+"真的很不利於我假裝自己是來正經聽歌的。想睡。不是想睡覺","這裡是公開帳號，提醒一下","來不及了，已經有同事按心了"],
      ["本人在此澄清我並沒有饞"+name+"的身子\n\n打到這裡又看到"+detail+"。算了我撤回","我還以為妳今天要改邪歸正","那是我昨天的決定，過期了"]
    ],Math.floor(n/7)+k);
    const variant=(n+k*3)%13;
    const mature=c.year>=2006&&c.modern;
    const options=[
      ["dream","我夢到跟"+name+"去看五月天，他問我要坐哪一區，我說能看清楚"+detail+"的地方。\n醒來才想到他都在旁邊了我是有什麼毛病","uni","所以誰在台上","靠 我沒想到這個"],
      ["cut","我以為自己錄了整段，重播才發現畫面一直在追"+bit+"。我對不起委託我的朋友",crew,"妳有考慮換朋友嗎 我可以","原本那個說這樣也很好，謝謝"],
      ["salt","誰又把"+bit+"那串推給我，我他媽剛說我現在比較喜歡別團","guard","退坑文還釘在最上面欸","你管我，我退的是昨天的坑"],
      [spec,"想問"+name+"推，你們是先注意到"+detail+"，還是入坑以後才開始把畫面放慢？","rain","我是先被我朋友煩到，想說到底有什麼好看","然後呢 現在誰比較吵"],
      ["side","來玩一下，請用一張圖說服我入坑 #"+tag+"。不准用"+bit+"那張，我存過了","reverse","不行 我能交的作業全被你刪掉了","那交一篇文也可以"],
      ["trade","剛跟人家換完"+name+"的卡就發現自己有兩張一樣的了。上次也是為了"+detail+"換的，毫無長進",crew,"你有沒有想過弄一本一模一樣的","不要給我這種合理化敗家的理由"],
      ["lens","翻到整排"+name+"的照片，問我朋友哪張好。她說都一樣啊\n不一樣。第三張的"+detail+"明明就不一樣","cut","前三張的差距大概0.2秒","0.2秒也是時間啊"],
      ["rain","本來想睡了，結果看到有人寫"+bit+"那篇。平常嘻嘻哈哈的帳號突然認真寫長文最要命","soda","眼淚掉在螢幕上還按到轉發","好 現在輪到你寫了"],
      ["ship","寫 #"+tag+" 寫到半夜，回頭看兩千多個字我居然還在形容"+bit+"。請問另一位什麼時候上場","side","我願意等，拜託不要今天又鎖文","那我先把標題打好"],
      ["tape","如果《"+topic+"》只能留一首，我一定先選完再去看"+name+"的現場。不然光是"+detail+"我就又想改",crew,"哪有人出這種題目 我整張帶走","有人直接帶走唱片行，妳可以再努力"],
      ["soda","我朋友昨天還在問五月天裡面"+name+"是哪個，今天已經在傳"+detail+"的截圖給我。好喔",spec,"明天換她教妳認角度","她剛剛說要開小帳了"],
      [spec,"大家到底會把"+bit+"的照片放在哪一個相簿？我剛搜了一圈才發現我自己建了三個",crew,"我的直接叫不要在公司打開","這個命名實用到我有點心酸"],
      ["blue","更正一下，上一篇寫"+bit+"的那篇是我自己腦補的心得。怎麼有人轉出去說是訪談原文啦","note","再轉兩手就會變成有人在現場聽過","原來被自己寫的東西闢謠是這種感覺"]
    ];
    const spicy=mature&&(serial===0||serial>4&&serial%7===2);
    const [a,t,b,r,second]=spicy?["wine",cheeky[0],choose(["redpen","uni","salt","guard"]),cheeky[1],cheeky[2]]:options[variant===9&&!topic?3:variant];
    const opts={cycle:true,fan:true,focus:bands[k],spicy};
    const root=add(s,a,t,time,{...opts,v:118+(n*311+serial*47)%9765});
    const quote=serial%4===3;
    const reply=add(s,b===a?"note":b,r,time+13000+(n*71)%79000,{...opts,[quote?"q":"p"]:root.id,v:91+serial%700});
    if(serial%5!==4)add(s,a,second,reply.at+31000+(n*31)%105000,{...opts,p:reply.id,v:26+serial%130});
    if(spicy)add(s,"guard",choose(["不是，這邊怎麼突然變深夜場","可以讓我好好聽完一首歌嗎，腦袋都是妳剛剛那句","妳各位標一下好不好，我旁邊坐我媽欸"]),time+202000,{...opts,p:root.id,v:82});
  }
  function tick(s,c,now){
    if(s.nextTick>now&&s.nextTick-now<=period)return false;
    const first=!s.nextTick;
    const skipped=first?0:Math.max(0,Math.floor((now-s.nextTick)/period));
    const at=first?now:Math.min(now,s.nextTick+skipped*period);
    const ticks=first?0:(s.turn||0)+1+skipped;
    s.nextTick=at+period;s.turn=ticks;
    const offset=seedNumber(s)%5;
    // Fill recent windows after suspension without replaying thousands of calls or notifications.
    for(let wave=first?0:Math.max(ticks-2,ticks-skipped);wave<=ticks;wave++){
      const time=at-(ticks-wave)*period;
      const count=first?5:2+(wave%2),start=first?0:5+Math.floor((wave-1)*2.5+.5);
      for(let i=0;i<count;i++){
        const seq=start+i;
        chat(s,c,time-(first?110000+i*96000:i*35000),(seq+offset)%5,seq);
      }
      const facts=publicRows(s,c,time);
      const unseen=facts.filter(r=>!s.posts.some(p=>p.news===r.id&&p.fact===r.text&&p.published===r.published));
      const primary=bands[(offset+wave)%5];
      const next=wave%3===0?unseen.find(r=>r.id.startsWith("bin-")):unseen.find(r=>r.member===primary);
      const row=next||unseen[0];
      if(row)noteThread(s,row,time-55000,seedNumber(s)+wave);
      const original=s.posts.filter(p=>p.cycle&&!p.p&&!p.q&&p.at<time-period&&p.at>time-12*period&&!p.bumped&&!p.spicy&&!p.news);
      if(wave&&original.length){
        const old=original[(wave*31+offset)%original.length];old.bumped=true;
        const speaker=["uni","soda","dusk","mei","tape"].find((a,i)=>i>=wave%4&&a!==old.a);
        const comments=["我剛回去看，底下第一個留言跟現在的風向完全不一樣，笑死","這篇居然又被翻上來了，當初認真回的人都還在嗎","點開之前以為是新文，點開以後發現自己按過心了","本來只有我跟朋友在笑，我不允許只有我們兩個看到","來遲了，剛剛有個人說他只滑五分鐘，結果一路回到最底下"];
        add(s,speaker,comments[wave%comments.length],time+103000,{cycle:true,fan:true,q:old.id,focus:old.focus,v:68+wave%900});
      }
    }
    // Only age out disposable generated posts. Keep the whole chain for any interaction or saved item.
    if(s.posts.length>650){
      const keep=new Set(s.accounts.flatMap(a=>a.likes.concat(a.reposts,a.marks)));
      for(const p of s.posts)if(!p.cycle||p.at>=now-12*3600000)keep.add(p.id);
      for(let i=s.posts.length-1;i>=0;i--){
        const p=s.posts[i];if(keep.has(p.id)){if(p.p)keep.add(p.p);if(p.q)keep.add(p.q)}
      }
      s.posts=s.posts.filter(p=>keep.has(p.id));
    }
    return true;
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
      if(p.spicy&&(!c.modern||c.year<2006))return false;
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
      if(id==="wine")return pick(["我先把剛打的刪掉，怕明天清醒會後悔","妳不要再講了，我的腦袋已經要付費解鎖了","怎樣，清心寡慾才能買票喔"]);
      if(id==="redpen")return "拜託這邊還有人在吃早餐欸，等一下再發，我先存";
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
    const type=pairs?["ship","side","reverse","mei"]:/(老公|嫁|夢女|梦女|夢到|梦到)/.test(text)?["dream","salt"]:
      ids.length?[...ids.map(k=>specialists[bands.indexOf(k)]),"ray"]:[];
    const tags=[...text.matchAll(/(?:^|\s)@([a-zA-Z0-9_]{1,15})\b/g)].map(m=>m[1].toLowerCase());
    const tagged=Object.keys(people).filter(k=>tags.includes(people[k].tag));
    const root=c.stage&&!mail&&!parent&&posts.find(p=>p.clue);
    // Keep ordinary fan activity going even in an ongoing romance.
    const fanTalk=pairs||/小卡|應援|应援|票根|歌單|歌单|安可|吉他|歌詞|歌词|手燈|手灯|舞台|飯拍|饭拍|團粉|团粉|編曲|编曲|剪輯|剪辑|夢女|梦女|音箱|專輯|专辑|貝斯|贝斯/.test(text);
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
    const ended=!!incoming&&endFight(text);
    const fight=!!incoming&&!ended&&!incoming.closed&&now-incoming.at<86400000;
    if(ended){
      incoming.closed=true;
      s.mail=s.mail.filter(m=>m.at<=now||m.to!==a.id||m.a!==mail);
    }
    const rounds=fight?s.mail.filter(m=>m.a===a.id&&m.to===mail&&m.at>=incoming.at).length:0;
    const npc=target&&Object.hasOwn(people,target.a)?target.a:"";
    const count=(mail?s.mail:s.posts).filter(r=>r.a===a.id).length;
    const pool=flag?["mei","blue","soda","hot","loop","note","uni","salt","dream","guard","ship"]:["rain","tape","soda","ray","lens","dusk","dream","guard","salt","cut","bass","ship","trade","archive","side","reverse"];
    const rotate=count%pool.length;
    const all=[...new Set([mail||npc,...pool.slice(rotate),...pool.slice(0,rotate)])].filter(id=>id&&!hidden(a,id));
    const cast=mail?[mail]:subtle?[npc,...tagged,"blue","mei",...all]:hint?[...tagged,count%2?"mei":"loop",count%2?"blue":"uni",...all]:[npc,...tagged,...type,...all];
    const size=mail||subtle?1:flag?3:type.length||target?.fan||tagged.length>1?2:1;
    const speakers=ended?[]:[...new Set(cast)].filter(k=>k&&!hidden(a,k)).slice(0,size);
    const plans=speakers.map((id,i)=>{
      const at=now+(online?35000:2800)+i*6400;
      const viaQuote=i===1&&(quote||hint);
      const previous=i===2?s.posts.at(-1):entry;
      const row=mail?{id:uid(),a:id,to:a.id,t:fight?snapBack(id,text,rounds):privateReply(id,text,count,pairs),at,source:entry.id}:
        add(s,id,localReply(id,text,flag,count+i,photo,clue,i,subtle,pairs),at,{p:viaQuote?"":previous.id,q:viaQuote?entry.id:"",to:a.id,arc,early:subtle||!!target?.early,fan:!!target?.fan,topic:target?.topic||clue,source:entry.id});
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
    const payload={speakers,context,heated:fight||!!(flag&&swearing(text)&&speakers.some(k=>acid.includes(k))),text,photo:!!photo,mode:mail?"mail":quote?"quote":parent?"reply":"post",debate:flag,subtle};
    return {entry,mail,plans,payload};
  }
  function settle(s,job,replies,now){
    const rows=job.mail?s.mail:s.posts;
    if(!rows.some(r=>r.id===job.entry.id&&r.a===job.entry.a))return false;
    let changed=false;
    job.plans.forEach((id,i)=>{
      const r=rows.find(m=>m.id===id&&m.source===job.entry.id);
      if(!r||r.at<=now)return;
      const text=replies?.[i];
      if(typeof text==="string"&&text.trim()&&text.length<=180)r.t=text.trim();
      r.at=Math.min(r.at,now+1100+i*4900);changed=true;
    });
    return changed;
  }
  globalThis.XWorld={period,bands,names,members,ingest,horizon,publicRows,itemFor,hidden,blocked,mailFor,mailAction,requestPending,people,person,me,setting,create,account,evolve,visible,notices,unread,toggle,ancestors,publish,settle};
})();
