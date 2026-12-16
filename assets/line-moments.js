// Shared by the two LINE clients and their Workers. Single reviewed images only.
// No handles, URLs or arbitrary image descriptions are accepted from model output.
(()=>{
  "use strict";
  const photos=new Map([
    ["blue","monster","2026-07-02","白色上衣、耳機，正在彈藍色電吉他",320,427,"IG · @tyler1219"],
    ["lamp","monster","2025-09-25","剛亮起的路燈和一抹粉色晚霞",320,180,"IG · @tyler1219"],
    ["moon","monster","2025-09-25","深藍的天空裡有一彎細細的月亮",320,180,"IG · @tyler1219"],
    ["cloud","monster","2025-09-25","天空中一朵染成粉紅色的雲",320,180,"IG · @tyler1219"],
    ["bridge","monster","2025-09-25","高架橋和路燈後面橘色的夕陽",320,180,"IG · @tyler1219"],
    ["room","monster","2023-11-27","以前用臥室改裝的練團室，擺著鼓、吉他和舊電腦",512,469,"怪獸 FB · 壹蘋新聞網轉載"],
    ["closeup","monster","2014-01-26","怪獸穿深藍外套，靠近鏡頭的半張臉自拍",318,450,"怪獸 FB · ETtoday 轉載"],
    ["pedals","monster","2023-03-26 轉載","整排效果器和線材，後方放著幾把吉他和音箱",1179,886,"怪獸 IG · PTT 轉載"],
    ["banana","monster","2016-09-11 轉載","怪獸頭頂熊貓紙帽，拿香蕉當電話聽",690,920,"怪獸 微博 · PTT 轉載"],
    ["sea","monster","2018-11-11","怪獸穿白 T 戴眼鏡望向一邊，身後是傍晚的海",1242,824,"怪獸 IG · PTT 轉載"],
    ["rainbow","monster","2016-11-28 轉載","橘色的天空，樓房之間有一道彩虹",222,395,"怪獸 FB · PTT 轉載"],
    ["cats","monster","2013 年報導配圖","暖燈下兩隻貓靠在一起睡，露出粉紅色肉墊",336,450,"怪獸 FB · ETtoday 轉載"],
    ["lap","monster","2013 年報導配圖","三隻貓擠在腿上打瞌睡",600,450,"怪獸 FB · ETtoday 轉載"],
    ["paw","monster","2013 年報導配圖","床上的虎斑白貓伸爪和腳底擊掌",336,450,"怪獸 FB · ETtoday 轉載"],
    ["red","monster","2016-07-23","怪獸脖子上掛著耳機，低頭彈紅吉他",600,450,"怪獸 FB · ETtoday 轉載"],
    ["fingers","monster","2012 年報導配圖","比耶的手指，練完琴的指尖有些脫皮",338,450,"怪獸 FB · ETtoday 轉載"],
    ["tape","monster","2012 年報導配圖","兩隻前臂都貼著肌貼，十指張開伸向牆",338,450,"怪獸 FB · ETtoday 轉載"],
    ["jacket","monster","2021-03-21 轉載","怪獸穿黑色外套，低頭的生活近照",922,1280,"怪獸 IG · PTT 轉載"],
    ["pick","monster","2021-03-20 轉載","怪獸手裡舉著黃黑色撥片，膝上是紅色電吉他",918,1280,"怪獸 IG · PTT 轉載"],
    ["write","monster","2017-09-11","怪獸穿著白衣，趴在桌前低頭寫字，面前攤開幾張紙",1440,960,"怪獸微博"],
    ["kibble","monster","2010-09-07 轉載","兩隻虎斑、一隻黑貓和一隻白貓排好隊吃飯",2048,1536,"怪獸微博"],
    ["dusk","monster","2013-04-20 轉載","樓房之間透出天光，天邊是深藍色的雲",1536,2048,"怪獸微博"],
    ["bowl","ashin","2020-12-03","桌上一碗湯麵，筷子擱在碗上",690,690,"阿信微博"],
    ["score","monster","2018-11-14 轉載","怪獸抱著吉他，伸手摸趴在樂譜上的虎斑貓",1280,960,"怪獸 FB · PTT 轉載"],
    ["market","monster","2018-09-23 轉載","怪獸戴著棒球帽站在超市整排水果前挑早餐",1280,853,"怪獸 FB · PTT 轉載"],
    ["fruit","monster","2018-09-23 轉載","怪獸低頭挑選水果，手裡拿著一顆",750,601,"@m0oo0nster · PTT 轉載"],
    ["soup","monster","2018-09-09 轉載","一隻黑貓望著爐子上煮雞湯的紅鍋",1776,1184,"怪獸 FB · PTT 轉載"],
    ["coffee","monster","2018-05-31 轉載","怪獸練吉他時手裡拿著一杯咖啡",720,960,"怪獸 FB · PTT 轉載"],
    ["gold","monster","2017-05-26 轉載","路燈和告示牌旁，一輪金色的夕陽快要落下",960,720,"怪獸 FB · PTT 轉載"],
    ["coat","monster","2012-01-09 轉載","怪獸低著頭，身上套著厚厚的黑色羽絨外套",490,490,"怪獸微博"],
    ["hotpot","monster","2011-09-16 轉載","桌上一大鍋紅湯火鍋，周圍擺著碗筷",1600,1200,"怪獸微博"],
    ["nap","monster","2010-12-29 轉載","虎斑貓趴在腿上睡著了",440,330,"怪獸微博"],
    ["wall","monster","2012-04-19 轉載","練完琴，電吉他掛在辦公室的綠色牆上",1200,1600,"怪獸微博"],
    ["sleep","monster","2012-10-03 轉載","到了上海準備補眠，暗下來的房間還亮著一盞燈",640,853,"怪獸微博"],
    ["airport","monster","2012-06-24 轉載","機場的窗外看見一道彩虹",1600,1200,"怪獸微博"],
    ["hide","monster","2019-06-05 轉載","黑貓在桌上坐得筆直，剛好擋住他的臉",1003,1280,"@m0oo0nster · PTT 轉載"],
    ["blossom","monster","2019-04-08 轉載","坐在大阪的長椅上看櫻花",1280,853,"怪獸 FB · PTT 轉載"],
    ["plant","monster","2019-02-14 轉載","抱著紅綠葉子的盆栽，露出側臉和笑容",1031,1280,"@m0oo0nster · PTT 轉載"],
    ["walk","monster","2019-01-03 轉載","天色粉藍，戴著黑帽子在路旁散步",640,960,"怪獸 FB · PTT 轉載"],
    ["cook","monster","2018-11-28 轉載","自己的生日禮物自己加熱，在家用鍋鏟翻菜",1122,835,"@m0oo0nster · PTT 轉載"],
    ["shop","monster","2018-09-28 轉載","雪梨逛百貨公司，在小動物造型門擋旁邊站著",749,747,"@m0oo0nster · PTT 轉載"],
    ["duck","monster","2018-09-28 轉載","在雪梨買的門擋，擺在百貨公司的花磚上",749,743,"@m0oo0nster · PTT 轉載"],
    ["night","monster","2018-09-22 轉載","夜裡散步在奧克蘭住宅區的斜坡上，遠方亮著塔燈",1026,1280,"@m0oo0nster · PTT 轉載"],
    ["oyster","monster","2018-09-21 轉載","戴帽子在一整盤生蠔旁開心比手勢",1242,927,"@m0oo0nster · PTT 轉載"],
    ["floor","monster","2019-01-02 轉載","開著地暖，跟虎斑貓一起在書櫃前躺平",1280,1280,"怪獸 FB · PTT 轉載"],
    ["stool","monster","2018-12-16 轉載","書架旁坐著練吉他，黑貓也上了小凳子",1206,960,"怪獸 FB · PTT 轉載"],
    ["noodles","ashin","2025-12-23","阿信端著一碗豬腳麵線的自拍",625,960,"@ashin_ig 限動 · ETtoday 轉載"],
    ["sketch","ashin","2019-05-01","筆尖旁，筆記本上畫了一隻拿麥克風喊「很餓！」的小貓",600,399,"阿信 FB · ETtoday 轉載"],
    ["snow","ashin","2016-01-24","毛帽、黑框眼鏡和背後積雪的樹枝，阿信的雪天自拍",576,450,"阿信 FB · ETtoday 轉載"],
    ["slurp","ashin","2020-12-03","阿信正在吸一大口麵",2048,2048,"阿信 FB · ETtoday 轉載"],
    ["chopsticks","ashin","2020-12-03","阿信用筷子夾起麵條，抿嘴笑著看鏡頭",2048,2048,"阿信 FB · ETtoday 轉載"],
    ["grin","ashin","2020-12-03","阿信夾著一筷子麵，皺鼻子露齒笑",1953,1953,"阿信 FB · ETtoday 轉載"],
    ["window","ashin","2019-07-04","阿信穿白 T 和黃球鞋坐在窗邊，窗外是夜景",495,450,"@ashin_ig · ETtoday 轉載"],
    ["glance","ashin","2019 年報導配圖","阿信穿黑色紅圖案 T 恤，眼睛往斜上方瞄的室內自拍",600,433,"@ashin_ig · ETtoday 轉載"],
    ["chair","ashin","2018 年報導配圖","阿信窩在椅子上，黑色黃字上衣，從上往下拍的近照",338,450,"阿信 FB · ETtoday 轉載"]
  ].map(([key,actor,date,alt,w,h,source])=>[key,Object.freeze({key,actor,date,alt,w,h,source})]));
  function lookup(key,actor){
    const photo=photos.get(key);
    if(photo && (actor==="chen"?"ashin":actor)===photo.actor)return photo;
  }
  function prompt(actor,key){
    if(!key)return "";
    const photo=lookup(key,actor);
    if(!photo)return key==="none"?"【此輪 LINE】這次沒有附圖。只用文字自然回話，不要說已傳送或提示玩家看照片，也不要輸出圖片佔位符。":"";
    return "【此輪 LINE】文字後會附一張已核對的舊照（"+photo.date+"，"+photo.alt+"）。請就眼前的話題自然聊一個畫面細節，用自己的口吻接話。別說是現在拍的或妳傳來的，不要杜撰同行者、所在地、拍攝者。別輸出網址、圖說、佔位符或系統提示。";
  }
  function enabled(settings){
    return settings && settings.interactionMode!=="story" && settings.outputMode!=="story" &&
      (!settings.storyWorld||settings.storyWorld==="modern") &&
      !/古代|古裝|古装|仙俠|仙侠|架空奇幻|修仙/.test(settings.worldline||"");
  }
  function storyYear(settings){
    return Number(settings.currentStoryYear||settings.storyPeriod||settings.startYear||
      /(?:19|20)[0-9]{2}/.exec(settings.worldline||"")?.[0]||new Date().getFullYear());
  }
  function daily(actor,row,history,settings){
    if(!enabled(settings)||!row?.proactiveMessage||row.proactiveTest||row.followOf)return;
    const year=storyYear(settings);
    const key=choose(actor,row.content,history,year,true,row.time);
    if(lookup(key,actor)&&shouldAttach(key,row.content))row.momentKey=key;
  }

  // Only the reviewed set can be selected. The same rules apply to both phone editions.
  function compactMomentText(value){
    return String(value||"").toLowerCase().replace(/[\s，。！？、,.!?～~「」『』]/gu,"");
  }
  function asksPhoto(text){
    const s=compactMomentText(text);
    return /[^依按遵護护光關关對对參参執执]照$|照片|相片|[圖图]片|自拍|[發发傳传給给看來来求曬晒貼贴秀拍寄分享].{0,15}(?:照(?!顧|顾|明)|[圖图張张])|(?:想看|看看|看一下|看一眼|[給给]我看|[讓让]我看).{0,24}(?:琴|吉他|[撥拨]片|[櫻樱]花|散步|[煮做]飯|做饭|下[廚厨]|生[蠔蚝]|海[鮮鲜]|盆栽|你的[樣样]子|咖啡|火[鍋锅]|早餐|水果|超市|[雞鸡]湯|手指|羽[絨绒]服|桌|[手指]|[麵面]條|月亮|月牙|夕[陽阳]|晚霞|日落|路[燈灯]|天空|[雲云]|[麵面][線线]|[貓猫]|[練练][團团]|效果器|海[邊边]|彩虹|雪|夜景|你吃[麵面]|[塗涂][鴉鸦]|[畫画]|香蕉|你[寫写]字|你(?:呀|啦|本人|的[臉脸])?$)|再[來来給给發发傳传]?[個个一]?[張张]|[發发傳传]我看看|[給给]我看看|我想看看$/.test(s);
  }
  const blockedMomentTopics=[
    /不要|不想看|不[用必需].{0,5}(?:照片|相片|[圖图])|不[發发傳传]照|不[許许][發发傳传]|[別别甭勿].{0,6}[傳传發发拍寄貼贴給给曬晒]|不[用必需].{0,4}[傳传發发拍寄貼贴給给]|拒[絕绝]|[沒没]興趣|[隱隐]私|[刪删]掉|我[來来想要]?[發发傳传寄貼贴拍][給给]?[你妳]|我[給给]你[發发傳传看]|我[來来要想][發发傳传貼贴寄].{0,8}(?:[張张]|照|[圖图])/,
    /[嬰婴][兒儿]|小[寶宝][寶宝]|[寶宝][寶宝]的照|小孩|女[兒儿]|[詠咏][詠咏]|亮晶晶|女生|女人|女孩|孩子|[兒儿]子|小朋友|小[寶宝]|[寶宝][寶宝]照|[親亲]子|老婆|太太|合照|合影|全家|家人|家屬|家属|一家人|跟她|[和跟與与](?:你|妳|我|朋友|同事|家人|他|她)|另一半|女友|女朋友/,
    /舞[台臺]|演唱[會会]|[後后][台臺]|[廣广]告|宣[傳传]|[視视][頻频]|影片|[錄录]影|歌[詞词]|[樂乐]譜|曲[譜谱]|[譜谱]子|月亮代表|吉他[譜谱手]|[鋼钢]琴|小提琴/,
    /[現现]拍|剛拍|刚拍|[直實实][播況况]|[滿满圓圆]月|月[圓圆]|月[蝕蚀餅饼]/,
    /[黑木黃黄綠绿]色?(?:的|那把)?(?:吉他|琴)|(?:牛肉|泡|拉|拌|炸[醬酱]|排骨|凉|涼|乾|干)[麵面]/
  ];
  function momentTopics(actor,s){
    const portrait=/自拍|[近舊旧]照|生活照|大[頭头]照|(?:看|想瞧|[曬晒])看?(?:你|[獸兽]哥|怪[獸兽]|阿信)(?:本人|的?[臉脸]|一眼|的[樣样]子)?[啦呀啊喔欸嘛嗎吗好不好]*$|(?:你|自己|本人|怪[獸兽]|阿信)的(?:照片|相片|[圖图])/.test(s);
    if(actor!=="monster"){
      if(/[麵面][線线]|[豬猪][腳脚蹄]|[線线][麵面]/.test(s))return ["noodles"];
      if(/(?:[湯汤]|一碗|整碗|桌上(?:的)?|碗[裡里]的)[麵面](?!包|粉)|(?:好吃的|宵夜|晚餐|午餐|[飯饭]菜).{0,4}(?:照片|相片|[圖图])/.test(s))return ["bowl"];
      if(/吃[麵面].{0,5}(?:鬼[臉脸]|露[齒齿]|搞笑)|笑[得到]露[齒齿]/.test(s))return ["grin"];
      if(/[筷夾夹挑]子?.{0,5}[麵面](?!包|粉)/.test(s))return ["chopsticks","grin"];
      if(/[吃煮碗湯汤吸嗦][了個个一碗熱热點点]*[麵面](?!包|粉)|[麵面][食條条]|🍜/.test(s))return ["slurp","chopsticks","grin","bowl"];
      if(/[畫画]([畫画貓猫]|一[隻只]?[貓猫]|的|稿)|[塗涂][鴉鸦]|手[繪绘]|[筆笔][記记]本|宵夜|夜宵|肚子[好很又有點点]*[餓饿]|[我好很超真][餓饿]/.test(s))return ["sketch"];
      if(/下雪|雪[景地天花]|看雪|[積积]雪|寒流|❄|毛帽/.test(s))return ["snow"];
      if(/窗[邊边台臺外]|夜景|[黃黄]色?(?:球|帆布)?鞋/.test(s))return ["window"];
      if(/穿搭|穿什[麽麼么]|穿的衣服/.test(s))return ["window","chair","glance"];
      if(/斜眼|偷瞄|眼神/.test(s))return ["glance"];
      if(/窩在椅子|窝在椅子|黑[色的]?[tＴ]恤/.test(s))return ["chair","glance"];
      return portrait?["glance","chair","snow"]:[];
    }
    if(/夜[景遊游]|夜[裡里間间]散步|夜探|[奧奥]克[蘭兰]夜/.test(s))return ["night"];
    if(/散步|走一走|[傍黃黄]晚散心|遛[彎弯]/.test(s))return ["walk","night"];
    if(/[櫻樱]花|[賞赏]花|🌸/.test(s))return ["blossom"];
    if(/盆栽|[種种養养](花|植物)|綠植|绿植/.test(s))return ["plant"];
    if(/門擋|门挡|門檔|[企小]鵝|小企鹅/.test(s))return ["duck","shop"];
    if(/百[貨货]公司|逛街|逛商[場场]/.test(s))return ["shop","duck"];
    if(/生[蠔蚝]|牡[蠣蛎]|海[鮮鲜]|🦪/.test(s))return ["oyster"];
    if(/翻[炒菜]|下[廚厨]|[煮做燒烧炒][飯饭菜]|[廚厨]房|[鍋锅][鏟铲]/.test(s))return ["cook"];
    if(/補眠|补眠|[關关]燈|关灯|床[頭头][燈灯]/.test(s))return ["sleep"];
    if(/[機机][場场]|[飛飞][機机].{0,4}彩虹/.test(s))return ["airport"];
    if(/地暖|地板上|躺平|滾地板|滚地板/.test(s))return ["floor"];
    if(/[貓猫].{0,5}[擋挡]([住著着了]?)[臉脸]|[貓猫]咪?[搶抢][鏡镜]/.test(s))return ["hide"];
    if(/黑[貓猫].{0,6}(?:吉他|[練练彈弹]琴)|(?:吉他|[練练彈弹]琴).{0,6}黑[貓猫]|[書书]架.{0,5}吉他/.test(s))return ["stool"];
    if(/火[鍋锅]|麻辣[鍋锅]|涮[鍋锅]|🍲/.test(s))return ["hotpot"];
    if(/咖啡|coffee|☕/.test(s))return ["coffee"];
    if(/超市|挑水果|[買买]水果|水果[攤摊]|逛賣場/.test(s))return /挑水果/.test(s)?["fruit","market"]:["market","fruit"];
    if(/[雞鸡][湯汤]|[煲熬燉炖煮顧顾][雞鸡]?[湯汤]/.test(s))return ["soup"];
    if(/黑[貓猫]/.test(s))return ["hide","soup","stool","kibble"];
    if(/[貓猫喵].{0,8}(?:[練练彈弹][團团琴]|吉他|[樂乐]?[譜谱])|(?:[練练彈弹][團团琴]|吉他|[樂乐]?[譜谱]).{0,8}[貓猫喵]|摸[摸了下]?[貓猫]/.test(s))return ["score","stool"];
    if(/羽[絨绒]|天[氣气].{0,3}冷|冷[颼嗖飕]{2}|寒流|好冷|外套保暖/.test(s))return ["coat"];
    if(/[掛挂].{0,6}(?:吉他|琴)|(?:吉他|琴).{0,6}(?:牆|墙|[掛挂])/.test(s))return ["wall"];
    if(/虎斑|[貓猫].{0,4}睡[著着]了/.test(s))return ["nap","cats","score"];
    if(/[撥拨]片|吉他pick/.test(s))return ["pick"];
    if(/肌[貼贴]|[手臂][部很還还]?酸|前臂|手腕[疼痛]/.test(s))return ["tape"];
    if(/手指|指尖|手[繭茧]|比[耶✌]|[彈弹]琴.{0,5}[繭茧脫脱]皮?/.test(s))return ["fingers"];
    if(/黑[色的]?外套/.test(s))return ["coat","jacket"];
    if(/四[隻只]?[貓猫]|[貓猫].{0,7}(?:吃[飯饭]|排[隊队])|[餵喂].{0,3}[貓猫]/.test(s))return ["kibble"];
    if(/熊[貓猫]|香蕉|搞笑照|[耍搞]怪[的照]|鬼[臉脸]/.test(s))return ["banana"];
    if(/[貓猫咪][爪掌]|[貓猫].{0,8}[擊击]掌/.test(s))return ["paw"];
    if(/[貓猫].{0,8}腿|腿上.{0,6}[貓猫]|三[隻只]?[貓猫]/.test(s))return ["lap","nap"];
    if(/[貓猫]咪?|喵|肉[墊垫]|🐈|🐱/.test(s)&&!/[黑橘布]色?[貓猫]|[貓猫]耳|[貓猫]嘴|[貓猫]系|[貓猫]眼|[貓猫]砂/.test(s))return ["cats","lap","nap","paw","kibble","score","soup","hide","floor","stool"];
    if(/[紅红]色?的?(?:那把)?(?:[電电]?吉他|琴)|[後后][來来]的我[們们]/.test(s))return ["red"];
    if(/[藍蓝]色?的?(?:那把)?(?:[電电]?吉他|琴)/.test(s))return ["blue"];
    if(/效果器|音箱|吉他[設设裝装][備备]|踏板/.test(s))return ["pedals"];
    if(/[練练][團团]室|排[練练]室|[臥卧]室改|以前.{0,6}[練练][團团]/.test(s))return ["room","pedals"];
    if(/伏案|[寫写]字|[書书]桌|[趴桌].{0,6}[寫写]|桌上的[紙纸]/.test(s))return ["write"];
    if(/海[邊边景岸]|大海|看海|海[風风浪]|海[邊边]照|🌊/.test(s))return ["sea"];
    if(/彩虹|🌈/.test(s))return ["rainbow","airport"];
    if(/吉他|[練练彈弹]琴|[練练][團团]|guitar|🎸/.test(s))return ["blue","red","coffee","stool","score"];
    if(/藍色的天|蓝色的天|陰天|阴天|深藍的雲|深蓝的云|[兩两][棟栋]樓/.test(s))return ["dusk"];
    if(/月亮|月牙|[彎弯]月|新月|月色|🌙/.test(s))return ["moon"];
    if(/路[燈灯]|街[燈灯]/.test(s))return ["lamp","bridge"];
    if(/粉[紅红色]?(?:色)?(?:的)?(?:天空|[雲云]|晚霞)|[雲云]朵|彩[雲云]|火[燒烧][雲云]/.test(s))return ["cloud","lamp"];
    if(/金[黃黄]?色?的?(?:夕[陽阳]|日落)/.test(s))return ["gold"];
    if(/夕[陽阳]|日落|落日|[黃黄]昏|晚霞|🌇|🌆/.test(s))return ["bridge","lamp","cloud","gold"];
    if(/天空|天[邊边上]的[雲云]|[看朵片][雲云]/.test(s))return ["cloud","lamp","bridge","dusk"];
    if(/高架[橋桥]/.test(s))return ["bridge"];
    if(/街景/.test(s))return ["dusk","bridge","lamp"];
    if(/日常照|生活照|(?:你|怪[獸兽])的照片/.test(s))return ["closeup","write","jacket","red","sea","banana","blue","pick","score","market","coffee","coat","walk","cook","plant","floor","shop","night","oyster","blossom"];
    return portrait?["closeup","jacket"]:[];
  }
  const related=[
    ["slurp","chopsticks","grin","bowl"],["cats","lap","nap","paw","kibble","score","soup","hide","floor","stool"],["blue","red","coffee","stool","score"],
    ["bridge","lamp","cloud","dusk","gold"],["glance","chair","snow"],["closeup","jacket","write","sea","banana","pick","coat","coffee"],["market","fruit"],["walk","night"],["rainbow","airport"],["shop","duck"]
  ];
  function choose(actor,text,history,year,proactive=false,now=Date.now(),random=Math.random,unavailable=null){
    if(!["monster","ashin","chen"].includes(actor))return "";
    const s=compactMomentText(text);
    const other=actor==="monster"?/阿信|陳信宏|陈信宏|ashin/:/怪[獸兽]|[溫温]尚翊|monster/;
    const blocked=value=>other.test(value)||blockedMomentTopics.some(re=>re.test(value));
    if(!s||blocked(s)||!Number.isFinite(+year)||+year<1992)return "";
    const asking=!proactive&&asksPhoto(s);
    const rows=(history||[]).filter(m=>m&&m.deliveryStatus!=="failed"&&!m.proactiveTest);
    let topics=momentTopics(actor,s);
    // A bare “再來一張” can continue the last exchange, never a different subject.
    if(!topics.length&&asking&&/^[那也我你再能可以有沒没不想要讓让請请先幫帮給给傳传發发來来張张個个一看下圖图片照相嗎吗嘛啊呀吧啦欸呢哦喔唄呗]{1,24}$/.test(s)){
      let i=rows.length-1;
      if(rows[i]?.role==="user"&&compactMomentText(rows[i].content)===s)i--;
      for(let j=0;j<4&&i>=0;j++,i--){
        const m=rows[i],prior=compactMomentText(m.content);
        if(now-Number(m.time||0)>15*60000||blocked(prior))break;
        if(m.role==="assistant"&&lookup(m.momentKey,actor)){
          topics=related.find(items=>items.includes(m.momentKey))||[];
          break;
        }
        topics=momentTopics(actor,prior);
        if(topics.length||m.role==="user")break;
      }
    }
    if(!topics.length)return "";
    const used=new Set();
    let latest=0;
    for(const m of rows)if(m.role==="assistant"&&m.momentKey){
      used.add(m.momentKey);
      latest=Math.max(latest,Number(m.time)||0);
    }
    if(!asking&&topics.some(k=>["slurp","chopsticks","grin","bowl"].includes(k))&&
       rows.some(m=>["slurp","chopsticks","grin","bowl"].includes(m.momentKey)&&now-m.time<86400000))return "";
    const key=topics.find(k=>!used.has(k)&&!unavailable?.has(k)&&Number(lookup(k,actor)?.date.slice(0,4))<=+year);
    if(!key)return "";
    if(!asking&&((latest&&now-latest<(proactive?24:3)*3600000)||random()>=(proactive?0.3:0.4)))return "";
    return key;
  }
  function shouldAttach(key,reply){
    const s=compactMomentText(reply);
    if(!s||!photos.has(key))return false;
    if(/[沒没無无不未][辦办]法|找不到|找不[著着]|[沒没]有|[沒没]拍|[沒没]存|[無无]法|不能|不方便|不[傳传發发給给拍貼贴行]|不想|不太想|下次|改天|等一下|等我|晚[點点]再|之[後后]再|[剛刚現现新][剛刚在才]?(?:隨手|随手|才|拍的|[幫帮]你)?拍|今天拍|[現现]拍|我拍的|我(?:自己|之前)拍|[拍照寄貼贴發发傳传]不了|[沒没]得[發发傳传拍]|[別别]看|不[會会]再[傳传發发]|[剛刚]出[爐炉]|[騙骗]你|[開开]玩笑|https?:/.test(s))return false;
    if(key==="blue"&&/[沒没]有?[練练彈弹]|不[練练彈弹]|[紅红黑木黃黄綠绿]色?(?:的|那把)?(?:吉他|琴)|舞[台臺]|[鋼钢]琴/.test(s))return false;
    if(key==="red"&&/[藍蓝黑木黃黄綠绿]色?(?:的|那把)?(?:吉他|琴)/.test(s))return false;
    if(key==="moon"&&/[滿满圓圆]月|月[圓圆]|[圓圆]的/.test(s))return false;
    if(["noodles","bowl","slurp","chopsticks","grin"].includes(key)&&/(?:牛肉|泡|拉|拌|炸[醬酱]|排骨|凉|涼|乾|干)[麵面]/.test(s))return false;
    return true;
  }

  globalThis.LineMoments=Object.freeze({choose,asksPhoto,shouldAttach,lookup,prompt,enabled,storyYear,daily});
})();
