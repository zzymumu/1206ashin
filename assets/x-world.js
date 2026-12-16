// One local timeline per story and player. No access to LINE transcripts.
(() => {
  "use strict";
  const fan=(name,tag,avatar,bio)=>({name,tag,avatar,bio});
  const people={
    dream:fan("不想醒的安安","tomorrow_zzz","peach","夢女｜我就夢一下，別叫我起床"),
    salt:fan("退坑第八百次","brokenpick_5","mono","嘴比錢包硬，嫌完照買，謝謝"),
    ship:fan("慢速播放 0.25×","two_frames","lilac","剪輯存放區，信獸為主。嗑的是舞台，文都是自己編的"),
    side:fan("冷圈自助餐","stageleft_b","lemon","石莎｜雙吉他｜沒人剪就自己剪"),
    reverse:fan("我坐逆向列車","otherway_29","lime","獸信和信莎，偶爾畫圖。你嗑你的我嗑我的"),
    archive:fan("紙箱第三層","box_1999","ink","整理老雜誌和以前的觀後感，很慢但還在整理"),
    cut:fan("手持真的很晃","handheld_3","mint","飯拍剪輯｜音量先轉小，拜託"),
    bass:fan("四條弦夠用","bass_04","ruby","瑪莎推，學貝斯第五年，還在練"),
    kick:fan("鼓手後援一人組","count_in_4","slate","鏡頭再不給冠佑我要自己畫了"),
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
    return {chen,year,hero:chen?"阿信":"怪獸",modern,stage:modern&&year>=2006&&typeof stage==="string"?stage:""};
  }
  const minute=60000;
  function create(){
    return {v:1,active:"me",accounts:[own("晚風","latewind_"+uid().slice(0,5),"tower","me")],
      posts:[],mail:[],day:"",stage:"",episode:0};
  }
  const person=(s,id)=>s.accounts.find(a=>a.id===id)||people[id];
  const me=s=>person(s,s.active);
  function account(s,{name,tag,avatar,bio=""},edit=false){
    tag=tag.trim().replace(/^@/,"");name=name.trim();
    if(!name||Array.from(name).length>25)throw Error("請輸入 1 到 25 字的名稱");
    if(!/^[a-zA-Z0-9_]{1,15}$/.test(tag))throw Error("帳號請用 1 到 15 個英文字母、數字或底線");
    if([...s.accounts,...Object.values(people)].some(a=>(!edit||a.id!==s.active)&&a.tag.toLowerCase()===tag.toLowerCase()))throw Error("這個帳號已有人使用");
    const a=edit?me(s):own(name,tag,avatar,uid());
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
    const wave=s.wave||0;
    if(wave<threads.length){
      const [a,t,...rest]=threads[wave];
      const at=now-19*minute,rows=[add(s,a,t,at,{fan:true,v:8213})];
      rest.forEach(([id,text,ref=0,q=false],j)=>rows.push(add(s,id,text,at+minute*(j+1),{[q?"q":"p"]:rows[ref].id,fan:true,v:321+j*72})));
    }else{
      const pair=["信獸","石莎","冠莎","信莎","獸石","獸信","信石"][wave%7];
      const clip=["對到眼一起笑","把麥克風往對方那邊挪","一個講到一半另一個把下一句接完","走回去又特地停下來等","一起轉頭結果差點撞到"][wave%5];
      const id=["ship","side","reverse"][wave%3];
      const root=add(s,id,["翻相簿又翻到那段"+clip+"，救命","隔了這麼久，還是最喜歡他們"+clip+"的地方","有更清楚的版本嗎？想存那段"+clip+"的影片","我朋友第一次看就問我為什麼他們會"+clip][wave%4]+" #"+pair,now-19*minute,{fan:true,v:1764});
      add(s,"mei",["等一下，我記得有另一個角度！","我今天也在看這段，誰又把它翻出來了","存了 謝謝今天的精神糧食","你們到底誰先推給我的，現在整排都是"][wave%4],now-16*minute,{fan:true,p:root.id,v:172});
    }
  }
  // The ordinary fan community is present throughout the story. Threads and quotes
  // reference real post IDs so readers can follow the joke back to its source.
  function daily(s,c,now){
    const h=c.hero;
    const conversations=[
      ["dream","夢到"+h+"來接我下班，問我要不要吃滷味\n我說不要，我今天有約\n\n？？？？我跟誰有約？？？",
        ["soda","你把他電話給我 我下班了"],["dream","我醒來第一件事就是閉眼睛回去道歉",1],["salt","夢裡也知道不能暈成這樣，妳的潛意識比妳爭氣",0,true]],
      ["salt",c.chen?"陳信宏你那個瀏海到底誰剪的 你站出來\n\n還有誰有剛剛側面那張原圖 我桌布要換":"溫尚翊你那件黑Ｔ到底有幾件，我是按到上一場還是上上場\n\n算了有沒有人拍到他咬著 pick 捲袖子那邊，求慢動作",
        ["guard","你每次都要先嫌他兩句才肯誇是不是"],["salt","我剛才有誇嗎",1],["guard","你大頭貼已經換了",2]],
      ["bass","每次講到五月天的低音，底下都有人問瑪莎到底在彈什麼。來，你把耳機戴好，副歌前空的那一拍開始，先跟鼓走",
        ["kick","謝謝，終於有人聽到冠佑在那邊換了兩次踩鈸"],["bass","靠我本來在聽貝斯，現在回不去了",1]],
      ["cut","救命 誰有石頭指著台下然後笑到彈不下去那一小段 我的影片只有我的尖叫\n#五月天飯拍",
        ["lens","我有拍到前面，他是在看有人把加油板拿反了"],["cut","好 消息傳到我了 那塊是我朋友的",1],["soda","失物招領串變認親現場，歡迎各位往下滑",0,true]],
      ["ship","我只是把怪獸幫阿信把麥架挪開那兩秒剪成慢動作，怎麼又過了半小時\n#信獸",
        ["blue","下一秒就換他自己被線絆到，拜託不要剪掉"],["ship","沒有剪，那段我另外存了一個相簿叫婚後",1]],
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
    // Additional conversation starters keep rotating even after the hand-written threads.
    const song=["溫柔","知足","倔強","軋車","憨人","突然好想你","孫悟空","入陣曲","擁抱","我不願讓你一個人","志明與春嬌","天使","如煙","乾杯","好好","派對動物","終結孤單","你不是真正的快樂","戀愛ING"][wave%19];
    const detail=["怪獸把吉他聲收掉","冠佑開始打拍子","石頭轉頭看瑪莎","阿信把麥克風朝外","瑪莎跟著和音","第一排的手燈一起亮起來","五個人突然都沒出聲"][wave%7];
    const [a,t,id,r]=[
      ["tape","今天耳機隨機播到《"+song+"》，我還是會等"+detail+"那裡。然後才想起來我在聽錄音室版","rain","我連前面有人喊太大聲的地方都記得"],
      ["cut","求救！《"+song+"》有一版是"+detail+"，後面有人很大聲喊好帥。是哪場啊，我滑到手機都在燙了","blue","我有印象，等我找一下資料夾"],
      ["archive","剛翻到以前自己寫《"+song+"》的心得，整頁只有一句「"+detail+"的時候我忘記呼吸」。好喔","mei","懂 這種時候根本沒空寫字"],
      ["salt","我明明點進去是要找《"+song+"》哪裡唱錯，現在一直在看"+detail+"。好煩，剛剛又重播一次","soda","時間點交出來，我幫你鑑定"],
      ["dream","《"+song+"》唱到一半"+detail+"的地方，我朋友說我突然抓住她的手。我先跟她道歉","uni","手還好嗎 我問你朋友的"]
    ][wave%5];
    const p=add(s,a,t,now+31000,{fan:true,v:371+wave*9});
    add(s,id,r,now+68000,{p:p.id,fan:true,v:45});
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
    const nextWave=fresh||now-(s.lastWave||0)>=6*3600000;
    if(!nextWave&&!changed)return false;
    if(nextWave){pairs(s,now);daily(s,c,now)}
    if(!fresh&&!changed)return true;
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
        c.hero+"的現場，你們都從哪個瞬間開始入坑的？我先，"+(c.chen?"一句話沒唱，在旁邊幫忙把麥克風調矮的那幾秒。":"把吉他背到後面，認真聽大家唱完最後一句的時候。"),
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

  const visible=(s,c,now)=>s.posts.filter(p=>p.at<=now&&(!p.arc||c.stage&&(c.stage!=="maybe"||p.early))&&!me(s).muted.includes(p.a)).sort((a,b)=>b.at-a.at);
  const notices=(s,c,now)=>visible(s,c,now).filter(p=>p.to===s.active&&p.a!==s.active);
  function unread(s,c,now){
    const a=me(s);
    return notices(s,c,now).filter(p=>p.at>a.seen).length+
      s.mail.filter(m=>m.to===a.id&&m.at<=now&&m.at>(a.mailSeen[m.a]||0)&&!a.muted.includes(m.a)).length;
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
    if(!debate){
      if(id==="dream")return pick(["先說好，我知道我在做夢，今天讓我多睡五分鐘","所以你夢裡也有他喔？我們先核對一下班表","我現在嘴角真的壓不下來，你要負責"]);
      if(id==="salt")return pick(["你有看到我罵的那一行，怎麼沒看到我在底下求圖","對啊我超難搞，還是有人有原圖嗎","你先不要講得太好笑，我還在生氣"]);
      if(id==="guard")return "你講這個我可以聽，剛才那個一上來就踩別人的才讓人火大";
      if(id==="kick")return "好，今天又找到一個有在看鼓手的人，我先記下來";
      if(id==="bass")return "你戴耳機再聽一次，副歌前他還偷偷多彈了兩顆音";
      if(id==="trade")return "等我整理一下卡冊，我快被自己搞混了";
      if(id==="cut")return "我回去翻原檔！前提是我的手機還有空間播給我看";
      if(photo)return pick(["這張好有感覺，你是用手機拍的嗎","那個光好好看欸，我每次一拍就整張白掉","好喜歡這張的顏色！"]);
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
    if(mail&&(!Object.hasOwn(people,mail)||a.muted.includes(mail)))throw Error("找不到這個帳號");
    if(photo&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo))throw Error("無法使用這張照片");
    // A cryptic post can echo today's public clue. Never connect two of the player's handles.
    const pairs=/信獸|兽信|信兽|獸信|信莎|信石|石莎|冠莎|獸石|兽石|[cC][pP]|[嗑磕]糖|逆家/.test(text+(target?.t||""));
    const type=pairs?["ship","side","reverse","mei"]:/(老公|嫁|夢女|梦女|夢到|梦到)/.test(text)?["dream","salt"]:/(鼓手|冠佑)/.test(text)?["kick","bass"]:/瑪莎|玛莎|貝斯|贝斯/.test(text)?["bass","ray"]:[];
    const tags=[...text.matchAll(/(?:^|\s)@([a-zA-Z0-9_]{1,15})\b/g)].map(m=>m[1].toLowerCase());
    const tagged=Object.keys(people).filter(k=>tags.includes(people[k].tag));
    const root=c.stage&&!mail&&!target&&posts.find(p=>p.clue);
    // Keep ordinary fan activity going even in an ongoing romance.
    const fanTalk=type.length||/小卡|應援|应援|票根|歌單|歌单|安可|吉他|歌詞|歌词|手燈|手灯|舞台|飯拍|饭拍|團粉|团粉|編曲|编曲|剪輯|剪辑/.test(text);
    const cue=/兩份|两份|雙人|双人|兩個|两个|多一|一人一|一雙|一双|兩張|两张|兩人|两人|他說|他说|某人|那個人|那个人|我們|我们|有人|一起|陪我|外套|散場|散场|手稿|紙條|纸条|約會|约会|🙊|🤫|👀/.test(text);
    const hint=!!(root&&!fanTalk&&(cue||photo||text.includes(c.hero)||/[⋯…]|[.。]{2,}/.test(text)));
    const subtle=c.stage==="maybe"&&!!(target?.early||hint);
    const flag=!!(c.stage&&c.stage!=="maybe"&&!mail&&(target?.arc||hint));
    const clue=hint?root.topic:"",arc=target?.arc||(hint?root.arc:"");
    const options={early:!!target?.early,p:parent,q:quote,to:target?.a||"",pic:photo,arc:target?.arc||"",topic:target?.topic||""};
    const entry=mail?{id:uid(),a:a.id,to:mail,t:text,at:now}:add(s,a.id,text,now,options);
    if(mail)s.mail.push(entry);
    const npc=target&&Object.hasOwn(people,target.a)?target.a:"";
    const count=(mail?s.mail:s.posts).filter(r=>r.a===a.id).length;
    const pool=flag?["mei","blue","soda","hot","loop","note","uni","salt","dream","guard","ship"]:["rain","tape","soda","ray","lens","dusk","dream","guard","salt","cut","bass","ship","trade","archive","side","reverse"];
    const rotate=count%pool.length;
    const all=[...new Set([mail||npc,...pool.slice(rotate),...pool.slice(0,rotate)])].filter(id=>id&&!a.muted.includes(id));
    const cast=mail?[mail]:subtle?[npc,...tagged,"blue","mei",...all]:hint?[...tagged,count%2?"mei":"loop",count%2?"blue":"uni",...all]:[npc,...tagged,...type,...all];
    const size=mail||subtle?1:flag?3:type.length||target?.fan||tagged.length>1?2:1;
    const speakers=[...new Set(cast)].filter(k=>k&&!a.muted.includes(k)).slice(0,size);
    const plans=speakers.map((id,i)=>{
      const at=now+(online?35000:2800)+i*6400;
      const viaQuote=i===1&&(quote||hint);
      const previous=i===2?s.posts.at(-1):entry;
      const row=mail?{id:uid(),a:id,to:a.id,t:privateReply(id,text,count,pairs),at,source:entry.id}:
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
    const context=branch.slice(-5).map(m=>({speaker:people[m.a]?m.a:m.a===a.id?"author":"reader",text:m.t}));
    const payload={speakers,context,text,photo:!!photo,mode:mail?"mail":quote?"quote":parent?"reply":"post",debate:flag,subtle};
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
  globalThis.XWorld={people,person,me,setting,create,account,evolve,visible,notices,unread,toggle,ancestors,publish,settle};
})();
