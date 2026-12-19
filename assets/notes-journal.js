/* Daily contributions. Only the phone bridge can read the current story and contact list. */
(() => {
'use strict';
const uid=()=>crypto.randomUUID();
const dayOf=(stamp=Date.now())=>{
  const d=new Date(stamp);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
const voices={
  monster:'溫尚翊。直來直往，有主見，熟了會跟對方鬥嘴，偶爾臭屁一下。在意的是哪裡還可以再試一次、東西放哪裡、要幫對方留哪份。真的想人了有時也會直說。語氣像本人順手打的，不要每句都加啦或故意耍酷',
  ashin:'陳信宏。會注意小地方，偶爾把字看歪、偷偷逗一下，跟戀人有時會裝無辜、撒個嬌，也可以很認真。口氣自然放輕，喔、餒、啦、顏文字或表情隨情境偶爾有，別每篇都有。不要自稱軟或小白兔，也不用寫成歌詞',
  masa:'蔡昇晏。嘴快、觀察細，會為一個小地方很有意見，自己也可以是笑點。吐槽留點餘地，關心常夾在後半句。別每次都拿團員開玩笑',
  stone:'石錦航。話不搶，說到動手做過的事情會很具體，對光、聲音、路線有自己的偏好。溫和直白，偶爾冷幽默。不引申人生大道理',
  guanyou:'劉冠佑。務實、會把事情記得很仔細，說著說著才發現哪裡好笑，偶爾自嘲。別只剩省錢、算帳或老爸式叮嚀'
};
function relation(person,story,solo){
  if(!solo)return 'group';
  const r=story.relationship;
  const status=person.relation||(person.main?(r==='custom'?story.relationshipCustom:r?.status||r):
    !person.builtin?String(person.persona).match(/(?:玩家|主角|我)(?:目前|現在|现在)?(?:的|是其|是他的|是她的|是我的)(男友|女友|男朋友|女朋友|戀人|恋人|伴侶|伴侣|丈夫|妻子)/)?.[1]:'');
  const label=String(status||'').trim();
  if(/conflict|冷[戰战]|吵架|爭執|争执/i.test(label))return 'conflict';
  if(/exes|reunion|分手|前任|前[男女]友|破[鏡镜]重[圓圆]|離婚|离婚|重新靠近/i.test(label))return 'apart';
  if(/ambiguous|crush|曖昧|暧昧|暗戀|暗恋|好感|尚未交往/i.test(label))return 'almost';
  if(/^(?:dating|long_term|married|(?:[穩稳]定|正在)?(?:[戀恋][愛爱]中?|[戀恋]人|情[侶侣]|已婚|夫妻|男女朋友|[男女]朋?友|伴[侶侣]|丈夫|妻子|交往|在一起)(?:中|多年|[一二三四五六七八九十半兩两0-9]+年)?)$/i.test(label))return 'love';
  return 'friends';
}
const rules={
  love:'是已確認的伴侶。平常怎麼相處就怎麼寫，戀人也會只記晚餐要買什麼。別硬塞甜言蜜語或每次都告白',
  conflict:'正冷戰，若想靠近就留個很小的台階。不要假裝和好，也不要用甜蜜稱呼',
  apart:'分開了，照現在的距離寫。掛念可以藏在字裡，別擅自復合、撒嬌或要求回覆',
  almost:'有好感但還沒交往。話到一半可以收住，不先替兩個人確認關係',
  friends:'只在實際交情內寫自己的生活。剛認識就留分寸，不加戀人稱呼、告白、親密肢體或同居假設',
  group:'這一頁大家都看得到。只寫適合一起看的生活小事，別提私訊、單獨約會、戀愛細節或向某一人示愛'
};
// Offline notes use complete, character-specific entries. No private text is interpolated.
const paper={
  monster:{
    memo:[
      "去琴行拿弦，一弦多買兩條",
      "洗牛仔褲之前先把撥片挖出來",
      "出門順便帶顆球去灌氣",
      "蛋餅加起司，跟老闆講不要切",
      "黑色那條導線拿去修，轉一下就沒聲音了",
      "練團先弄副歌，前面放著",
      "買咖哩塊，要辣的那盒",
      "回去把球衣拿出來洗，拜託不要又放到明天",
      "冰箱那鍋咖哩吃掉，今天不用煮",
      "去剪頭髮，瀏海一直戳眼睛",
      "走之前把吉他架那顆螺絲鎖緊",
      "買一捲黑膠帶，寬的",
      "先打電話問球場，免得又白跑",
      "回家把明天要繳的那張單子塞進琴袋",
      "吃完飯去領包裹",
      "明天把那顆破音還人家",
      "去市場買牛腱，請老闆切大塊一點",
      "換掉球鞋那兩條快斷的鞋帶"
    ],
    list:[
      "短導線兩條\n九伏特電池\n黑膠帶",
      "買牛肉，切塊的\n洋蔥兩顆\n紅蘿蔔一條",
      "清琴袋\n換弦\n把舊弦丟掉啦",
      "帶球鞋\n多帶一件乾的衣服\n毛巾",
      "買顆新球\n順便問一下打氣筒多少錢",
      "去拿修好的音箱\n那條有問題的線一起帶去",
      "洗米先按下去\n出門買蛋跟蔥",
      "帶延長線\n拿牆邊那支吉他架",
      "還片\n順便買消夜，鹽酥雞多加蒜",
      "帶上次那張估價單\n問他換胎要等多久",
      "米酒\n一大塊薑\n雞腿請他剁好",
      "把白板拍下來\n第二首移到後面\n再印一份歌單",
      "領錢\n拿改好的褲子，記得試穿",
      "煮麵先撈一碗湯起來\n關火再拌蛋"
    ],
    aside:[
      "那顆球有進啦，我在這邊寫下來",
      "換完弦才想起來，剛剛要彈什麼啊",
      "那個和弦按得到，手放開就好痠喔",
      "鹽酥雞那攤又休息，我跟他到底誰比較忙",
      "球場今天都沒人，啊我沒帶球",
      "滷肉飯要吃後面巷子那間，前面那間不行",
      "左手小指的繭又回來了，讚",
      "新買的枕頭太高，有人要嗎",
      "我收回剛才那句不餓",
      "試了半天，還是拔掉那顆比較爽",
      "想找一天去海邊晃晃，自己開車去",
      "幹，好想吃我媽煮的那個湯",
      "這件洗完縮水了吧。應該是吧",
      "熱炒那家禮拜三公休，第三次了",
      "有空想把以前練到一半放棄的那首練完",
      "我終於知道樓上每天在拖什麼了，乒乓球桌",
      "麥克風上面那圈紅膠帶是我的"
    ],
    diary:[
      '今天打球輸兩分。最後一球空檔那麼大我居然傳掉，洗完澡還在想\n下次那球我自己來',
      '那一小段我重彈了幾次，後來把昨天隨便彈的拿出來聽，幹，還是昨天的好聽\n就用那個了',
      '今天有忍住沒去動那顆旋鈕。整首彈完，還真的沒差多少',
      '本來只要換一條弦，換著換著連指板都擦了。現在這把很帥，我要再彈一下',
      '今天經過球場，旁邊有個弟弟一直在練左手上籃。我站在那邊看了好久，好想下去打喔',
      '剛才炒飯有成功，飯要冰過，蛋先下。寫一下，不然下次我又會搞反',
      '去配鑰匙，老闆看一眼就說這支他配過。我說對啊上個月\n他就不講話了',
      '唱到最後一遍，大家都以為要收了，有個人又從頭來。結果也沒人走，還越彈越大聲\n很久沒這樣了',
      '拆下來洗的那個電風扇裝回去了，多一顆螺絲\n先不要開到三',
      '到家發現還有半小時才開打。躺一下起來已經第三節了，還好有看到最後',
      '那個便當的菜脯好吃，問可不可以單買，阿姨直接裝一包給我。明天再去捧場',
      '騎過頭乾脆繞了一圈以前住的地方，樓下那攤麵居然還在。點了跟以前一樣的，大乾加餛飩湯',
      '錄完聽到一聲很大聲的「水喔」\n欸這個不要剪掉，我要留',
      '在家整整一天，電話都沒響。傍晚下去丟個垃圾，回來三通',
      '換了一家剪頭髮，講短一點，他真的很敢剪\n這幾天先戴帽子',
      '丟了滿滿一袋東西。那件領口鬆到快掉下來的又被我拿回來了，在家穿很舒服啊',
      '原本要下去跑個三圈，第二圈遇到熟人，兩個人站著聊到燈都熄了。算兩圈好了',
      '試著不看譜從頭彈，倒是過了。現在要我講第二段怎麼接的我還真的講不出來'
    ],
    love:[
      '我去排就好，妳快到了再跟我講',
      '下次看電影坐後面一點，我想牽妳的手啦',
      '有一段先不給他們聽，我想先彈給妳聽',
      '宵夜算我一份\n妳如果只想吃兩口就點我的，反正我會吃完',
      '剛才打球投進一個很遠的，我第一個反應居然是往場邊看。啊妳又沒來\n下次要來看我打啦',
      '我在想下次要帶妳去哪，想了半天，覺得買個東西兩個人坐在路邊吃也滿好的\n反正我就想見妳啊',
      '本來有一堆話想跟妳講，結果現在只記得我很想妳。其他的等見面再說',
      '今天煮的咖哩有留一份沒加辣的\n嗯，妳的',
      '改天兩個人去打保齡球好不好，我看了一下，開到很晚',
      '妳那邊要是還沒吃，等我一下，我也還沒',
      '剛試完一把很好聽的木吉他。想了一下，還是想把錢留著跟妳出去玩',
      '剛才剪指甲突然想起來，妳要是問我最喜歡妳哪裡，我可能會講手\n很好牽啊'
    ]
  },
  ashin:{
    memo:[
      "要買一支很細很細的黑筆",
      "經過文具店找一下那種有點黃的紙",
      "出門前把要還的漫畫放進袋子裡",
      "冰箱裡那瓶鮮奶今天要喝掉喔",
      "趁還記得，先把剛剛哼的那兩句錄下來",
      "記得去拿眼鏡，這次要戴著舊的去",
      "買一條厚片吐司，邊邊不要切掉",
      "明天把那張畫拿去影印，縮成明信片那麼小",
      "洗完衣服要晾，寫給等一下的我",
      "搭車前先去把零錢換好",
      "下次去書店問一下那本畫冊到了沒",
      "把床頭那疊書搬走一點，留個位子給我睡",
      "那隻兔子還少一邊耳朵，明天補給牠",
      "去買洗髮精，這次看清楚再拿餒",
      "回去把那張寫在發票背面的詞找出來",
      "問一下巷口那家店，布丁還能不能留兩個",
      "去買一個可以把畫平平放進去的袋子",
      "把借來的傘帶去還，放門口了喔"
    ],
    list:[
      "描圖紙\n一支 2B 鉛筆\n橡皮擦，小的就好了",
      "出門要帶傘\n回來也要記得把傘帶回來餒",
      "紅豆餅兩個\n奶油的一個，這個趁熱吃",
      "寄明信片\n順便買幾張好看的郵票",
      "還漫畫\n找一下第三集，怎麼直接跳到第四集了",
      "買吐司\n草莓醬，小罐的\n鮮奶",
      "帶素描本\n削好兩支鉛筆\n別忘了把筆也帶走喔",
      "洗枕頭套\n把藏在床底下的襪子撿回來",
      "錄一下副歌\n再聽一次昨天那個比較慢的",
      "量一下窗戶多寬\n找一塊光會透進來的布",
      "白色的鞋帶\n一把舊牙刷，刷鞋子用",
      "跟老闆要一張菜單\n圈出下次想吃的",
      "印兩張原來大小的\n再縮小一半印一張看看",
      "記一下電影開演時間\n去樓下買一包酸梅"
    ],
    aside:[
      "橡皮擦好像真的有腳餒",
      "想到一個字，唸起來剛剛好，寫出來好醜喔",
      "我決定再賴床五分鐘，從看到這行開始算 🤭",
      "巷口那隻橘的今天有回我一句耶",
      "剛剛把想吃的東西畫下來，現在更餓了",
      "公車最後一排的中間，坐起來好像當皇帝",
      "我想要一個很大很大的碗，泡麵加蛋才不會跑出來",
      "「龜」這個字，小時候到底是怎麼學會的啊",
      "有一朵雲長得很像澎湖，旁邊還有小的",
      "還是原來的封面好，改回來喔",
      "有人在樓下吹直笛，差最後兩個音了，加油啊",
      "好想去動物園看一下貘本人",
      "買到了一顆有兩個蛋黃的茶葉蛋，捨不得吃掉第二個",
      "電梯裡面那首歌，我已經會唱第二部了",
      "小時候以為大人可以每天吃冰，對齁，我現在可以了",
      "右邊那隻拖鞋好像比較常出門",
      "這間戲院散場從旁邊出去，會直接走進夜市耶"
    ],
    diary:[
      '今天在紙上畫了一個很兇的人，畫到眉毛的時候筆沒水了。換一支筆回來看，他好像有點委屈，就捨不得把眉毛補上去了',
      '剛剛在書店站著看完一本繪本，放回去以後又特地繞回去看最後一頁\n好啦，還是買回來了',
      '今天沒寫出幾個字，倒是把旁邊那張紙畫得滿滿的。滿喜歡右下角那個小人的，明天看看他可以跑去哪裡',
      '剛剛的雨很大，騎樓下站了一整排人。我本來有帶傘，聽他們聊天聽到忘了要走',
      '畫了一隻貓，覺得哪裡怪怪的，跑去看了一下樓下那隻。原來是我把牠畫得太客氣了',
      '有一句想了很久，今天洗頭洗到一半突然會唱了。泡泡還在耳朵裡，我就一直唱一直唱，怕它又不見',
      '站在路邊等車，看到一個小朋友每踩到一格白的就要跳一下。輪到我過的時候才發現，欸，隔得滿遠的耶',
      '整理抽屜找到一張很久以前的電影票。電影在演什麼忘光了，倒是記得那天冷氣很冷，兩隻手都縮在袖子裡',
      '麵包店快打烊的時候只剩下一個菠蘿。跟它對看了一下\n好啦，走吧',
      '剛才那首歌錄到一半，有人推門進來問要不要吃飯。重聽的時候才知道我答應得有多快',
      '把剛洗好的被單鋪好，躺上去試了一下\n醒來天已經黑了，還有一顆枕頭在外面曬太陽',
      '等紅燈的時候一直在看對面的招牌，少亮了一個字。綠燈了才發現我在等它亮',
      '差一點就把那張紙丟了，翻過來有一隻穿雨鞋的小象。什麼時候畫的啊\n先夾在書裡',
      '搭到一班很空的車，前面一個阿嬤提著一盆花。每次轉彎她都會扶一下那朵最大的，好可愛喔',
      '把整段唱完，自己最喜歡的是最後那個「嗯」。剛才試著再嗯一次，就沒有那麼好了',
      '想吃小時候那種有紅豆的牛奶冰，走了三家才找到。打開來還是先咬最下面比較白的地方',
      '本來只是去買膠水。回來多了一包色紙，摺了兩隻青蛙，一隻會跳，一隻只會翻面\n膠水呢',
      '換了個位置坐才看到，原來窗戶外面那棵樹有鳥巢。寫兩個字就要抬頭看一下，牠到現在還沒回來'
    ],
    love:[
      '想跟妳去坐那班慢車，坐很久很久的那種',
      '偷偷加一項\n下次見面要抱久一點餒',
      '我把最邊邊那塊烤得酥酥的留給妳了，快來喔',
      '今天有點想黏妳，先在這邊排隊好了 🫣',
      '剛才在紙上畫妳，嘴巴一直畫不好。後來想想是因為我每次想到妳，妳都在笑餒\n下次可不可以乖乖給我看一下，不要故意逗我笑喔',
      '今天走到一半看到一間賣冰的，第一個念頭是妳坐裡面那個位子，我就可以坐妳旁邊\n嗯，我根本還沒看人家賣什麼冰',
      '我很喜歡在這裡寫東西給妳看。妳什麼時候會打開我都不知道，寫完以後又會忍不住跑回來看一下，盒盒盒',
      '剛才寫了兩個人的名字，寫太近，最後那一筆勾到妳了\n先不擦喔，難得可以牽這麼久',
      '下次去夜市想跟妳一人拿一根釣竿，來比賽釣蝦好不好',
      '想到一件很好笑的事，本來要打在這裡，還是留著講好了\n想聽妳笑',
      '如果哪天我們兩個都很閒，我想跟妳找一站沒下過車的地方，下車走走',
      '我先寫在這邊好了，打電話的時候可能會不好意思講\n好想親妳喔'
    ]
  },
  masa:{
    memo:[
      "去買唱片內套就好，唱片本人先不用",
      "把借來的兩張唱片還回去，封套別又裝反",
      "查一下第三首貝斯是誰彈的",
      "回去把書看完，剩十頁而已",
      "去拿改好的褲子，試穿再走",
      "去買濾紙，這次先看清楚尺寸",
      "那條短的導線要貼名字，不然下次又得認親",
      "買豆花，花生可以算兩份",
      "買洗碗精，水加到不能再加了",
      "先把那張專輯聽完再決定要不要買",
      "明天帶耳塞，位置剛好在喇叭前面",
      "補一下咖啡豆，半磅就好",
      "晚一點打去問還有沒有二手的",
      "清一下書架，底下那層快不行了",
      "買個書籤，先解救我的車票",
      "去超商領包裹，兩件",
      "記得拿外套，冷氣開得跟不用錢一樣",
      "把貝斯背帶換回舊的，新的肩膀會痛"
    ],
    list:[
      "還唱片\n把夾在裡面的單子先抽出來",
      "滷味拿海帶跟米血\n豆干兩塊，兩塊就好",
      "唱片套\n乾燥劑\n找零的錢拿回來",
      "回去聽第二面\n查第三首的樂手名單",
      "買咖啡豆\n帶集點卡，不然又多一張",
      "訂位\n問清楚最後點餐時間",
      "拿洗好的外套\n順路買貓砂，這兩件不要反過來",
      "帶貝斯架\n檢查背帶扣",
      "買雞排跟薯條，分開裝\n飲料無糖，拜託"
    ],
    aside:[
      "那一版貝斯太大聲。對，這句是我講的",
      "剛剛那杯不是微糖，那個叫糖",
      "書看到第八十七頁，書籤又不知道死去哪了",
      "唱片買重了，還好其中一張比較貴。哪裡好",
      "誰發明唱片封套上直接貼價錢的",
      "「微辣」這兩個字到底是誰負責認定的",
      "那件花襯衫好像也沒那麼醜了。危險",
      "電影散場先不要開燈好不好，最後那一幕很漂亮欸",
      "我講話有這麼快喔，剛剛聽自己受訪有點嚇到",
      "想吃一碗很普通的陽春麵，拜託上面不要放松露"
    ],
    diary:[
      '今天在唱片行聽到一首好聽到不行的，去問店員，他把封面拿起來\n我家有，而且我買過兩次',
      '剛剛點了一份小的，老闆看了我一下又確認了一次。我覺得他管很多，但我現在確實有點餓',
      '今天練完回去又聽了一遍。原本一直想塞東西進去的那兩小節，空著其實比較好，明天先試一次',
      '看完一本很喜歡的書，翻到最後那幾頁突然讀得超慢。我決定先不要看作者後記，明天還有東西可以看',
      '今天路邊那間店整張專輯照順序放，終於聽到第二首跟第三首接起來的地方。這才對嘛',
      '剛才有人問我推薦哪一張，我很認真地挑了半天。人家只是要拿來墊桌腳',
      '剪頭髮的時候旁邊有個小孩一直跟設計師說再短一點，他媽在後面拚命搖頭\n我整場都在看鏡子裡那兩個人',
      '附近那間麵店換人做了。湯還好，辣椒整個不對\n有點想知道原來那個阿姨去哪了',
      '翻到以前寫的樂評，有一段我看了很不爽，正想說這誰寫的\n嗯，下面有署名',
      '計程車司機一路跟我分析昨天那場球，講到一半到了。我下車才想到，啊到底誰贏',
      '難得有空去看早場，整排只有我一個人。中間有一段我笑得很大聲，後來才聽到後面也有一個人在笑'
    ]
  },
  stone:{
    memo:[
      "腳踏車前輪要補氣",
      "去沖底片，海邊那張多洗一份",
      "窗戶關起來再錄一次，外面有施工",
      "去市場最裡面那攤買番茄",
      "明天再調一次木吉他，剛換弦",
      "去五金行配一顆一樣的螺絲，舊的帶著",
      "出門前先把車燈裝回去",
      "經過橋下看一下那條小路通了沒",
      "把木椅的邊角再磨圓一點",
      "記得去拿洗好的照片",
      "買一卷黑白底片，想試試早上的光",
      "回家把陽台那兩盆換個位置",
      "替相機背帶打個結，有點鬆了",
      "買一條長一點的延長線，先量到牆角",
      "把昨天那段指法畫下來",
      "出門前把水壺裝滿",
      "回去把車鏈擦乾，上點油",
      "買兩顆燈泡，書桌那盞用暖色的"
    ],
    list:[
      "補胎工具\n水壺\n車燈換電池",
      "沖底片\n把那張橋的照片放大",
      "帶木吉他\n折疊架\n長的那條線",
      "麵包\n番茄\n雞蛋",
      "買細砂紙\n帶塊小木頭去對顏色",
      "量窗框\n去裁一塊布",
      "把照片按日期收好\n留一張寄出去",
      "出門帶拖鞋\n多帶一條毛巾，海邊風大",
      "去拿車\n順便問後輪那個聲音"
    ],
    aside:[
      "今天騎河堤這一段，風是順的，滿難得",
      "好久沒走這條路了，樹長得好高",
      "原來底片早就拍完了，我還在等那隻鳥回頭",
      "椅子不晃了，換桌子晃",
      "剛才錄到窗外的雨聲，捨不得剪掉",
      "這個杯子的把手剛好可以放三根手指，很好拿",
      "隔壁在煎蒜頭，害我突然很想煮飯",
      "游完泳出來，身上還有一點泳池的味道",
      "那棵芒果樹結果了，最下面那顆伸手就摸得到",
      "新鞋子踩在這種地板上，每一步都會叫"
    ],
    diary:[
      '今天騎車在橋下停了一下，有人在那邊練薩克斯風。聽他把同一句吹了好幾遍，最後那遍我很喜歡',
      '剛才錄木吉他，收進去一點外面的雨聲。原本想重來，戴耳機聽了一次，覺得這樣就很好',
      '今天繞到河的另一邊。平常經過的那座橋，從下面看滿漂亮的，下次帶相機來',
      '花了一點時間把椅腳磨平，坐下來彈了半天琴，才發現原本坐著會一直晃。這樣舒服多了',
      '照片洗出來了。有一張忘了對焦，遠遠看反而最喜歡那張，先擺在桌上',
      '剛剛試著把一段旋律慢慢彈，手指換位置的聲音變得很清楚。我想把那個聲音留下來',
      '把書桌轉了九十度。坐下來剛好看得到對面屋頂那排鴿子\n先這樣用幾天看看',
      '市場那個阿伯教我挑鳳梨，說拿兩顆差不多大的，挑重的那一顆。我兩手換來換去，他看不下去，直接幫我挑了',
      '游到一半，隔壁水道的小朋友終於敢把頭放進水裡了。他一站起來就去找他爸爸，我也跟著轉頭看',
      '拆開電風扇清了一下，裡面卡了一小條塑膠袋。裝回去開到最強，那個答答答的聲音沒了',
      '第一次自己揉麵，水加得太多，兩隻手都黏住了。後來用手肘去開水龍頭\n下次旁邊先留一碗乾麵粉'
    ]
  },
  guanyou:{
    memo:[
      "買三號電池四顆，上次拿成四號的了",
      "黑色外套在椅背上，走的時候拿",
      "洗衣服之前摸一下口袋，尤其是面紙",
      "眼鏡拿去調一下，右邊一直滑下來",
      "明天帶一副備用的鼓棒",
      "出門前先去收衣服，陽台還有兩件",
      "打電話確認一下訂位的人數",
      "買洗衣精補充包，瓶子還在",
      "先把那把傘放進袋子，明天要還",
      "去拿送洗的外套，單子在皮夾裡",
      "小鼓明天先聽一下再調",
      "買個眼鏡盒，裡面要放得下這副",
      "回家經過水果攤買一串香蕉，挑青一點的",
      "鼓椅調好記得做個記號",
      "去配一支備用鑰匙",
      "把這個月的單子拿去繳，放在門口了",
      "先問清楚幾點可以進場，再叫車",
      "帶捲尺，量一下後車廂放不放得下"
    ],
    list:[
      "鼓棒兩副\n鼓鎖\n耳塞，放外面那一格",
      "關窗戶\n收衣服\n最後再拿鑰匙",
      "買三號電池\n把舊電池帶去回收",
      "先去拿眼鏡\n再去買水果，才不用多走一趟",
      "帶保溫瓶\n多拿一條毛巾",
      "領包裹，總共兩件\n順便繳電話費",
      "買一打蛋\n鮮奶一瓶，小瓶的就好",
      "先試一下踏板\n收工把鼓椅帶回來",
      "洗床單\n設定鬧鐘，洗好就去晾"
    ],
    aside:[
      "找了半天眼鏡，在另外一個眼鏡盒裡",
      "早到半小時，早餐可以慢慢吃了",
      "我把鑰匙放在一定會記得的地方，現在想不起來是哪裡",
      "明明只少一支鼓棒，怎麼多出兩支鼓鎖",
      "剛把車洗好就下雨，這個時間也抓得太準了",
      "地下二樓，藍色柱子，出電梯右轉第三台",
      "這家的大碗跟小碗差在湯，麵是一樣多的",
      "剛才那個電話是我自己按掉的，難怪一直等不到人講話",
      "枕頭兩個疊起來太高，一個又太低",
      "下次坐靠走道的，我光是要去一下廁所就叫醒兩個人"
    ],
    diary:[
      '今天提早出門，想說路上會塞。結果一路都綠燈，早到了半個鐘頭，剛好可以坐下來慢慢吃早餐',
      '剛才調那個鼓椅，覺得高一點也不對，低一點也不對。調了半天，還是原來做記號的地方最舒服',
      '今天去拿眼鏡，老闆說我原來那副其實沒歪，幫我把兩邊調了一下。現在看東西舒服很多，早知道就早點去了',
      '剛剛練到一半，外面有人跟著敲門，我還以為他在跟我對拍。後來才發現人家是真的要進來',
      '今天把袋子裡的東西都拿出來整理，找到兩支鼓鎖。原本還想說等一下要去買，還好有先整理',
      '剛才把要帶的東西一樣一樣放好，剩最後一樣想不起來。坐下來才發現，還少了這張鼓椅',
      '去寄東西，地址寫得很仔細，連幾樓之幾都有寫。小姐看了一下問我，請問要寄給誰\n名字沒寫',
      '便當店老闆娘問我今天怎麼沒來。我說我現在就站在這裡啊，她說平常這個時間我已經吃完了',
      '剛剛試了一下，從門口走到月台要七分鐘。中間有等一個紅綠燈，帶行李的話還是抓十分鐘比較好',
      '洗完澡才看到浴室裡有隻小壁虎，一直待在門縫那邊。我拿一張紙等牠爬上來，等到頭髮都乾了',
      '練完大家都說最後那段有比較快，我回去聽了一下，前面就已經開始快了\n明天從第二段主歌那邊聽'
    ]
  }
};
function hash(text){
  let n=0;for(const c of text)n=(Math.imul(n,31)+c.codePointAt(0))>>>0;
  return n;
}
// Mix the low digits too. Adjacent calendar dates otherwise make adjacent draws.
function draw(text){
  let seed=hash(text);
  seed=Math.imul(seed^(seed>>>16),0x7feb352d);
  seed=Math.imul(seed^(seed>>>15),0x846ca68b);
  return (seed^(seed>>>16))>>>0;
}
const audience=f=>f.members.map(m=>m.id).sort().join('|');
const canSee=(note,f)=>note.audience===audience(f);
const written=(f,id,day)=>f.last[id]===day||f.notes.some(n=>n.by===id&&n.day===day);
const visibleTo=(f,stage)=>f.notes.filter(n=>canSee(n,f)&&(!n.stage||n.stage===stage));
const subject=f=>f.autoName?'':f.name;
const practical=kind=>kind==='memo'||kind==='list';
function chooseKind(person,stage,f,context,day){
  const {id}=person,name=subject(f);
  if(/買菜|購物|购物|清單|清单|待辦|待办|採買|要買|要买|要帶|要带/.test(name))return 'list';
  if(/日[記记]|手[帳帐]/.test(name))return stage==='love'&&/戀愛|恋爱|情侶|情侣/.test(name)?'love':'diary';
  if(/碎[唸念]|隨口|随口/.test(name))return 'aside';
  const visible=visibleTo(f,stage),recent=visible.filter(n=>n.by===id).slice(0,6).map(n=>n.kind);
  // Ordinary folders can get a thought or diary even on the first day. Vary
  // each writer's format, with a nudge for kinds missing from the past week.
  const options=['memo','memo','memo','list','list','aside','aside','aside','diary','diary','diary'];
  const missing=recent.length===6?options.filter(k=>!recent.includes(k)):[];
  if(stage==='love'){
    options.push('love');
    if(context.date&&dayOf(context.date.at)===day)options.push('love','love');
  }
  let choices=options.filter(k=>k!==recent[0]&&!(practical(k)&&recent.length>=2&&recent.slice(0,2).every(practical)));
  if(missing.length)choices=missing;
  const latest=visible.find(n=>n.day===day&&n.by!=='user');
  const different=choices.filter(k=>k!==latest?.kind);
  if(different.length)choices=different;
  return choices[draw([f.id,id,day,'kind'].join('|'))%choices.length];
}
// Comparison only. Never rewrite stored text, including the player's spelling.
const fingerprint=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').replaceAll('妳','你');
function signature(text){
  const normalized=text.split('\n').map(fingerprint).filter(Boolean);
  const lines=normalized.map(s=>
    s.replace(/^(?:今天|明天|今晚|等一下|待會|晚點|剛才|剛剛|出門前|回家|記得|別忘了|順便|要去|要|去)+/,'').replace(/[喔啊啦餒耶欸唷呀]+$/,'')||s);
  // Sorting also catches a reshuffled list. Use character pairs so a change
  // of punctuation, a few extra words or a different closing won't hide it.
  const core=lines.sort().join(''),pairs=new Set();
  for(let i=1;i<core.length;i++)pairs.add(core.slice(i-1,i+1));
  return {raw:normalized.join(''),core,pairs};
}
function similar(a,b){
  if(a.raw===b.raw||a.core===b.core)return true;
  const shorter=Math.min(a.core.length,b.core.length),longer=Math.max(a.core.length,b.core.length);
  if(shorter<4||longer>shorter*2)return false;
  if(shorter>=6&&(a.core.includes(b.core)||b.core.includes(a.core)))return true;
  let common=0;
  for(const pair of a.pairs)if(b.pairs.has(pair))common++;
  return common*2>=0.66*(a.pairs.size+b.pairs.size);
}
// A short cooldown for recurring subjects, even when the wording changes.
// Keep those subjects available in deliberately themed folders.
const topics=[/吉他|琴袋|撥片|和弦|琴弦|換.{0,2}弦|導線|音箱|破音|指板/,/球場|打球|籃球|投籃|球鞋|上籃/,
  /畫|鉛筆|橡皮擦|素描|描圖紙/,/布丁/,/咖哩/,/唱片|專輯/,/眼鏡/,/鼓棒|鼓鎖|鼓椅|小鼓/,
  /相機|底片|照片/,/鮮奶|牛奶/,/蛋餅/,/咖啡/,/雨傘|下雨|帶傘/,/超商|領包裹|拿包裹/,
  /喝水|補充水分/,/早點睡|別熬夜|早點休息/,/好好吃飯|記得吃飯/,/好?想[妳你]了?$/];
function recentHistory(folder,stage,id,canSubstitute,folders){
  const visible=visibleTo(folder,stage),own=visible.filter(n=>n.by===id);
  // Only compare other folders locally, never add them to a model request.
  // store() already scopes folders to the active owner and story. Require
  // identical readers, writer and relationship even for this local check.
  const readers=audience(folder);
  const parallel=canSubstitute?folders.filter(f=>f.id!==folder.id&&audience(f)===readers)
    .flatMap(f=>f.notes.filter(n=>n.by===id&&n.audience===readers&&n.stage===stage).slice(0,6))
    .sort((a,b)=>b.at-a.at).slice(0,12):[];
  const recent=[...new Set([...visible.slice(0,60),...own.slice(0,60),...parallel])].map(n=>signature(n.text));
  const avoid=canSubstitute?topics.filter(re=>!re.test(subject(folder))&&own.slice(0,3).some(n=>re.test(n.text))):[];
  return {recent,avoid};
}
function localEntry(person,stage,folder,day,story,context,kind,history){
  const {id}=person;
  if(!person.builtin||!Object.hasOwn(paper,id))return null;
  const pool=paper[id],visible=visibleTo(folder,stage);
  const cue=[subject(folder),visible.find(n=>n.by==='user'&&n.day===day)?.text,
    ...context.turns.filter(m=>m.player&&dayOf(m.at)===day).slice(-2).map(m=>m.text)].join(' ');
  const words=[/雨|傘|伞/,/吉他|琴|練團|练团|弦|和弦/,/抱/,/牽|牵/,/貓|猫|喵/,/睡|晚安|賴床/,/想你|想妳/,/吃|宵夜|餓|饿/,/球/,/畫|画|筆/,/唱片|專輯/,/鼓/].filter(re=>re.test(cue));
  if(!pool[kind])kind='diary';
  // Cycle only after exhausting the bank. A repeated prompt or a stale chat
  // should not keep pulling the same entry to the front.
  const used=visible.filter(n=>n.by===id).slice(0,100).map(n=>fingerprint(n.text));
  let group=pool[kind].filter(text=>!used.includes(fingerprint(text)));
  if(!group.length)group=pool[kind].slice().sort((a,b)=>used.indexOf(fingerprint(b))-used.indexOf(fingerprint(a))).slice(0,3);
  const prefer=test=>{const kept=group.filter(test);if(kept.length)group=kept};
  if(new Date().getHours()<6)prefer(text=>!/^今天|天已經黑|吃早餐|早場/.test(text));
  prefer(text=>{
    const candidate=signature(text);
    return !history.recent.some(previous=>similar(candidate,previous));
  });
  prefer(text=>!history.avoid.some(re=>re.test(text)));
  const related=group.filter(text=>words.some(re=>re.test(text)));
  const choices=related.length?related:group;
  const text=choices[draw([folder.id,id,day,kind].join('|'))%choices.length];
  return {title:'',kind,text:text.replaceAll('妳',['你','TA'].includes(story.playerPronoun)?'你':'妳')};
}
function settingsFor(person,story,solo,stage){
  if(person.main&&solo)return story;
  // A bandmate must not inherit the lead's romance or private scene.
  const {storyPeriod,currentStoryYear,storyWorld,storyWorldCustom,worldline,storyTone,tone,playerPronoun}=story;
  return {storyPeriod,currentStoryYear,storyWorld,storyWorldCustom,worldline,storyTone,tone,playerPronoun,
    relationship:solo?person.relation||stage:'group',authorNotes:person.main?(story.monsterPersona||story.characterVersionNotes):undefined};
}
// Keep the target and quote ahead of older comments when space is limited.
function threadContext(person,note,event){
  const comments=note.comments||[],index=comments.findIndex(c=>c.id===event.replyTo);
  const target=comments[index],quote=comments.find(c=>c.id===target?.replyTo);
  const who=c=>c.by==='user'?'玩家':c.by===person.id?'自己':c.name;
  const excerpt=(c,len)=>[who(c),c.text.slice(0,len)];
  const earlier=index<0?[]:comments.slice(0,index).filter(c=>c!==quote).slice(-5);
  const body=note.text.length>1300?note.text.slice(0,900)+'…'+note.text.slice(-390):note.text;
  return [
    target?'這次要回的留言 '+JSON.stringify(excerpt(target,500)):'這次在玩家剛寫的備忘錄下主動留一句',
    quote?'玩家回覆的是這句 '+JSON.stringify(excerpt(quote,320)):'',
    '原文 '+JSON.stringify([who(note),note.title,body]),
    note.checklist?'已勾選的項目（其他尚未勾選） '+JSON.stringify(note.text.split('\n').filter((_,i)=>note.checked?.includes(i))).slice(0,350):'',
    earlier.length?'同一則下面先前的留言 '+JSON.stringify(earlier.map(c=>excerpt(c,110))):''
  ].filter(Boolean).join('\n').slice(0,3600);
}
// Short local alternatives for built-in characters when no completion is available.
const remarks={
  monster:{
    done:['這麼快喔，那這項可以劃掉了','好啦，這次妳比我快'],
    change:['好，照妳剛講的，差點多跑一趟','好啦好啦，我有看到後面這句'],
    errand:['我出門順便繞過去就好啊','我去的話先跟妳講，免得買兩份','這個我來拿，其他的再看還缺什麼'],
    note:['我也常常一出門才想到，真的是','這個要寫在最上面啦，不然一定會忘'],
    self:['欸，還好妳有講，我剛剛差點漏看','我有在看啦，這次不會忘'],
    mood:['先不要管那個了，去吃點好吃的啦','幹嘛一個人撐，想講就講啊，我在'],
    love:['妳這樣講，我哪還有心思想剛剛那件事啦','好啦，換我想妳了'],
    reply:['啊妳剛剛怎麼不早講，害我想半天','我就知道妳會看到這一行，哈哈','欸，這句也要留著，不准刪喔']
  },
  ashin:{
    done:['欸，這麼快就可以打勾了喔','那我要在旁邊幫妳畫一顆星星'],
    change:['那我看這一句，上一句先遮起來喔','好險有往下看一眼餒'],
    errand:['我去的話可以順便帶，妳先不用跑一趟喔','等一下出門要先看這裡，不然我只會記得買吃的','好，這個排在我想買的布丁前面'],
    note:['借我在旁邊畫一隻手，指著這一行 ☜','我怕我等一下只記得要來看，忘記要看哪一行餒'],
    self:['妳有看到喔，我就是怕一轉頭又忘記了','還好妳有在下面寫，我差點就把這頁關掉了'],
    mood:['今天有點辛苦齁，這裡還有很多空白，慢慢寫，我在看','有時候就是會很煩餒，先讓它留在這裡好了'],
    love:['那我也偷偷寫一下，想妳，寫完了 🫣','這句可以讓我多看幾次嗎，我先不要往下滑喔'],
    reply:['妳這一句我有多看一遍餒','被妳這樣一講，我又往上看了一次','還想看妳寫，害我剛剛一直往下拉 🤭']
  },
  masa:{
    done:['居然已經好了，效率高到我有點心虛','那就劃掉吧，這一頁終於短了一點'],
    change:['幸好有看到更正，不然很精彩','好，前面那句我當作沒看到'],
    errand:['我順路可以帶，先講好，別兩邊都買','我進店裡之前要再看一次，不然會買一堆別的'],
    note:['這種事一旦相信自己的記憶力就完了','值得寫下來，我對我的腦袋就沒那麼有信心'],
    self:['是，我就是在提醒那個很會忘記的本人','有妳在下面補這句，這下很難裝沒看到了'],
    mood:['好，這邊可以罵，沒有人要妳寫心得','這種時候就別叫人想開一點了，很煩'],
    reply:['我本來想回兩個字，現在想想還是算了','這一行比上面精彩多了']
  },
  stone:{
    done:['那這件事就可以先放下了','好，省下來的時間可以慢慢走回去'],
    change:['好，照妳後來寫的就好','嗯，我再看一次下面這行'],
    errand:['我騎車出去可以順路帶，先看看放不放得下','我出門前再來看還缺哪幾樣'],
    note:['這個放在第一行就很清楚','我也會先記下來，這樣做別的事比較安心'],
    self:['我剛才還在想有沒有漏掉什麼，謝謝妳','嗯，我會連妳這一行一起看'],
    mood:['我有在看，慢慢寫，不趕','今天就先歇一下吧，其他的晚一點再說'],
    reply:['嗯，我又回頭看了一次妳寫的','這句先留在這裡吧，我想再看一次']
  },
  guanyou:{
    done:['好了喔，那我就不用再跑一趟了','這樣就好，不然我等等又記一次'],
    change:['好，還好有確認一下，我看最後這句就對了','那原來那一項我就先跳過喔'],
    errand:['我可以順便去，先看一下家裡還有沒有','我出門前跟妳對一次，不然很容易買重複'],
    note:['這個要先寫，我有一次到門口才想到','寫在這裡好，省得等一下兩個人都忘了'],
    self:['對，我就是怕忘記才先寫在這邊的','好險妳有講，我剛剛只看到最上面那行'],
    mood:['辛苦了，今天先休息，其他的明天再慢慢來','這樣真的會很累，給自己放個假也好'],
    reply:['我剛剛在看上面，差一點漏掉妳這一句','有喔，妳寫的我有從頭再看一遍']
  }
};
function recentRemarks(person,stage,folder,note){
  const notes=[note,...visibleTo(folder,stage).filter(n=>n.id!==note.id).slice(0,12)];
  return notes.flatMap(n=>(n.comments||[]).filter(c=>c.by===person.id).slice(-8))
    .sort((a,b)=>b.at-a.at).slice(0,12).map(c=>c.text);
}
function localRemark(person,stage,story,note,event,previous){
  const bank=person.builtin&&Object.hasOwn(remarks,person.id)&&remarks[person.id];
  if(!bank)return null;
  const comments=note.comments||[],target=comments.find(c=>c.id===event.replyTo);
  const line=target?.text||[note.title,note.text].join(' ');
  const type=/心[煩烦]|好累|好[煩烦]|好[氣气]|生[氣气]|想哭|委屈|不[開开]心|難過|难过|討厭|讨厌|心情(?:很差|不好|好差)|累死|氣死|气死|崩[潰溃]/.test(line)?'mood':
    /不用|不要|先[別别]|[別别][買买]|改成|換成|换成|取消|不[買买]|不需要/.test(line)?'change':
    !/[？?]|[嗎吗]|沒[買带帶买]|没[買带帶买]|還沒|还没/.test(line)&&/[買买](?:好了|完了|到了|過了|过了|了)|做好了|[帶带]了|拿到了|[處处]理好了|完成了|搞定/.test(line)?'done':
    stage==='love'&&bank.love&&/想你|想妳|愛你|爱你|抱抱|親親|亲亲|想抱|想見|想见/.test(line)?'love':
    /[買买]|補貨|补货|順便帶|顺便带|牛奶|鮮奶|吐司|麵包|面包|雞蛋|鸡蛋|衛生紙|卫生纸/.test(line)?'errand':
    target?(note.by===person.id&&!target.replyTo?'self':'reply'):note.checklist||/記得|记得|別忘|别忘|要去|要帶|要带|提醒|明天要/.test(line)?'note':'reply';
  const used=previous.map(fingerprint);
  if(type==='errand'&&!/[？?]|[嗎吗]|[幾几]點|多少/.test(line)){
    const groceries=[
      [/鮮奶|鲜奶|牛奶/,'鮮奶'],[/雞蛋|鸡蛋/,'雞蛋'],[/衛生紙|卫生纸/,'衛生紙'],[/吐司|土司/,'吐司'],
      [/布丁/,'布丁'],[/麵包|面包/,'麵包'],[/豆漿|豆浆/,'豆漿'],[/咖啡豆/,'咖啡豆'],[/貓砂|猫砂/,'貓砂']
    ];
    const what=groceries.find(([re])=>re.test(line))?.[1];
    if(what){
      const specific={
        monster:what+'我順路拿就好啦，妳不用特地跑一趟',
        ashin:what==='布丁'?'布丁可不可以多算一個我 🫣':'我怕我走到一半就忘記了，先默唸三次，'+what+'、'+what+'、'+what,
        masa:'進去買'+what+'，出來的時候最好真的只有'+what,
        stone:what+'我騎車過去帶吧，順路',
        guanyou:'那我出門前先看一下'+what+'還剩多少，免得買重複了'
      }[person.id];
      const candidate=signature(specific);
      if(!previous.some(text=>similar(candidate,signature(text))))return {text:specific.replaceAll('妳',['你','TA'].includes(story.playerPronoun)?'你':'妳')};
    }
  }
  const choices=bank[type].filter(text=>!used.includes(fingerprint(text)));
  const pool=choices.length?choices:bank[type].filter(text=>fingerprint(text)!==used[0]);
  const text=pool[hash(event.id)%pool.length].replaceAll('妳',['你','TA'].includes(story.playerPronoun)?'你':'妳');
  return {text};
}
const angles={
  memo:'給晚一點的自己留一行提醒。只記一件能打勾的事，寫到自己看得懂就好',
  list:'列出兩到四項今天要買、要帶或要做的事，每行一項，每一行都能單獨打勾。具體一點，省去標題、編號、符號、感想和結尾。別替別人安排行程',
  aside:'隨口留一兩句，當下腦袋裡冒出什麼就打什麼。可以很短，沒有待辦，也不用討回覆',
  diary:'寫一小段日記，兩三句，從一個具體的片刻寫起。保留自己在意的細節，省掉背景、感想總結和大道理',
  love:'偶爾留給對方的一句話或一小段日記。拿捏現在相處的親密程度，不必特地告白'
};
const focus={
  memo:['一個容易弄錯的細節','忙到一半還沒做完的事','下回想怎麼做','出門或回去順手要辦的事'],
  list:['同一件事前後要做的幾步','一次出門能一起辦完的事','同個場合要帶的東西'],
  aside:['一件忽然很想做的事','只有你會留意到的地方','偷偷得意或有點不服氣的事','一個突然想到的問題','一句不必解釋的小牢騷'],
  diary:['一個跟原先想的不太一樣的結果','剛剛的小插曲，停在當下的反應','一件捨不得忘掉的小事','一個沒人看到、自己忙了半天的過程'],
  love:['想找對方一起做的事','忙到一半忽然想起對方','平常當面反而不好意思說的一句話']
};
function buildRequest(person,story,stage,folder,context,config,day,kind,thread){
  const {id,canonical}=person,solo=stage!=='group',who=story.playerPronoun==='TA'?'避免性別化稱呼':'稱呼玩家用「'+(story.playerPronoun||'妳')+'」';
  const visible=visibleTo(folder,stage);
  const lastBy=(key,count)=>visible.filter(n=>n.by===key).slice(0,count);
  const recent=[...new Set([...lastBy(id,5),...lastBy('user',2),...visible.slice(0,2)])];
  const excerpts=recent.map(n=>[n.day===day?'今天':'先前',n.by==='user'?'玩家':n.by===id?'自己':n.name,n.title,
    (n.checklist?n.text.split('\n').map((line,i)=>(n.checked?.includes(i)?'已完成 ':'待辦 ')+line).join('\n'):n.text).slice(0,n.by===id?58:105)]);
  const turns=context.turns.slice(-8).map(m=>[dayOf(m.at)===day?'今天':'先前',m.player?'玩家':'自己',m.text.slice(0,86)]);
  const date=context.date;
  // Reserve space for shared experiences, never evict the current comment or latest turns.
  const extra=String(context.experiences||'').trim().slice(0,1150);
  const primary=thread?threadContext(person,thread.note,thread.event):[
    turns.length?'兩人最近的私訊，只有標成自己的能參考口吻 '+JSON.stringify(turns):'',
    subject(folder)?'檔案夾名稱 '+JSON.stringify(subject(folder)):'',
    date?'親身參加過的約會（'+(dayOf(date.at)===day?'今天':'之前，不能當成今天')+'） '+[date.place,date.detail].join(' '):'',
    excerpts.length?'同一批人已有的備忘錄。自己的舊文只用來避開相同題材、開頭、笑點和句型，別改幾個字又寫一次 '+JSON.stringify(excerpts):'',
    context.memories.length?'共同記憶 '+context.memories.join('／'):''
  ].filter(Boolean).join('\n').slice(0,3600);
  const memory=extra?[primary.slice(0,3599-extra.length),extra].filter(Boolean).join('\n'):primary;
  const style=config.uploadedSimulatorMode?'只依玩家文件與最新修訂裡這個人的設定':person.builtin?voices[id]:person.persona;
  const prompt=[
    '你是'+canonical+'。手機是'+day.slice(5)+' '+new Date().toTimeString().slice(0,5)+'，年月跟著故事走。半夜別預先寫今天白天發生過什麼。',
    (solo?'只有玩家看得到，'+who:'玩家和其他成員都看得到，'+who)+'。'+rules[stage],
    thread?(thread.event.replyTo?'直接接玩家剛留的那句，有引用時看清楚她在回誰。':'在玩家新寫的這張備忘錄底下，挑一個自己真的會在意的地方，主動留一句。')+
      '用你平常跟她講話的語氣，對準一件具體的小事。她問什麼就答什麼，鬧脾氣或說笑時聽懂她的意思。不要把整張清單念一遍、勸導、替她決定，也別假裝已經採買、勾選或設好提醒。':
    angles[kind]+'。先看檔案夾主題和最近的事，沒特定題目可以寫'+focus[kind][draw(day+id+folder.id)%focus[kind].length]+'。沒有可用的共同經歷就寫自己的日常。別杜撰玩家說過、做過的事，或把舊約會寫成今天。個性放在選什麼來記、怎麼說，別每次都寫職業或招牌嗜好。',
    '想想自己平時怎麼講這件事。保留角色的個性和口氣，不模仿玩家、其他人或過去備忘錄的句型。不要文青比喻、雞湯、訪談、制式問安或硬湊笑點。別回覆這段要求。',
    (thread?'只回一則簡短留言，一兩句就好，別加「回覆」字樣，':'一則 text 只放備忘錄原文，')+'繁體台灣口語。保留換行，直接從內文開始，省去標題、署名和制式開場。不用句尾句號或連續點點。'
  ].join('\n');
  const {provider,apiKey,baseUrl,model}=config.apiConfig;
  return {...config,apiConfig:{provider,apiKey,baseUrl,model},roleFriendChat:true,gameMode:'shared-notes',noteComment:!!thread,roomTitle:'共享備忘錄',
    storySettings:settingsFor(person,story,solo,stage),
    members:[{id,name:canonical,persona:String(style||'').slice(0,4000)}],
    memberMemories:{[id]:memory},transcript:[{speaker:'user',text:prompt}]};
}
function parseReply(rows,person,stage,kind,note,history){
  const id=person.id;
  if(!Array.isArray(rows)||rows.length!==1||rows[0]?.speaker!==id||typeof rows[0].text!=='string')return null;
  let body=rows[0].text.trim()
    .replace(/\\n|\r\n?/g,'\n').replace(/(?:\.{2,}|…+)/g,'').replace(/[*`]/g,'')
    .replace(/^(?:小?標題|題目|內文|正文|內容)\s*[：:]\s*/gm,'').replace(/[。． \t]+$/gm,'').trim();
  if(!/[\p{L}\p{N}]/u.test(body)||body.length>2000||/(?:\[\[|【|<[^>]+>|作為.{0,4}AI|身為.{0,4}AI|繁體中文|以下是|角色設定|共享備忘錄|系統提示|roleReplies|speaker["']?\s*:|https?:|好的[，,！! ]*我來|提供更多|請問有什麼|請把一篇|只交稿|第一人稱|備忘錄全文|執筆要求|參考素材|我很[軟软]|我很[溫温]柔|我是小白兔|^親愛的日記|^今天的(?:戀愛)?日記|^今日隨筆|^好的[，, ]+這是|作為語言模型|請提供|我無法扮演|我是人工智慧|^[（(](?:笑著|輕輕|低頭|摸|看著|拿起|打開|寫下)|^(?:怪獸|阿信|石頭|瑪莎|冠佑|溫尚翊|陳信宏|蔡昇晏|石錦航|劉冠佑)[：:]|[这们说么恋爱头开觉为还个时过刚点写来听见让对乐没样欢动亲边带场吗儿记发给长从话关机实难买确该总师东谅谁当])/.test(body))return null;
  if(stage!=='love'&&/老婆|老公|寶貝|寶寶|親愛的|男朋友|女朋友|我愛[你妳]|咱們結婚|戀愛日記|抱[抱你妳]|吻[你妳]|親[你妳]|約會|牽[你妳]的手/.test(body))return null;
  if(note){
    if(body.length>220||/^(?:回覆|留言|備忘錄|收到[！!，, ]*我會|已為|沒問題[！!]?$)|留言內容|已設定提醒/.test(body))return null;
    const key=fingerprint(body),candidate=signature(body);
    if(!key||fingerprint(note.text)===key||note.comments?.slice(-10).some(c=>fingerprint(c.text)===key)||
      (key.length>=8&&history.some(text=>similar(candidate,signature(text)))))return null;
    return {text:body};
  }
  if(practical(kind)){
    const lines=body.split('\n').map(s=>s.replace(/^\s*(?:[-•●□☐✓✔]|[0-9]{1,2}[.、)]|\[[ xX]?\])\s*/g,'').trim()).filter(Boolean);
    if(!lines.length||lines.length>6||lines.some(line=>line.length>60)||/^(?:待辦事項|購物清單|今天的心情|今天好想妳|今天好想你)$/.test(lines[0]))return null;
    body=lines.join('\n');
  }
  const candidate=signature(body);
  if(!candidate.core||history.recent.some(old=>similar(candidate,old))||history.avoid.some(re=>re.test(body)))return null;
  return {title:'',text:body,kind};
}
function create(host){
  const events=new EventTarget(),failures=new Map();
  let generation=0,nextTimer;
  const runs=new Map(),pending=new Map(),requested=new Set();
  const notify=()=>events.dispatchEvent(new Event('change'));
  const key=host.key;
  const valid=()=>!document.hidden&&!host.loading();
  const roster=()=>{try{return host.roster()}catch{return []}};
  const suggestedName=(members,names)=>members.length===1?'和'+(names?.get(members[0].id)||members[0].name)+'的備忘錄':'共享備忘錄';
  const owner=()=>host.owner?.();
  // The phone knows which older archives belong to this player. Reading
  // a journal must never change the stored owner or create a guest marker.
  function owns(f,scope=owner(),state){
    const source=f.owner??(state??load()).legacyGuest??undefined;
    if(host.ownsArchive)return host.ownsArchive(source,scope);
    return source===undefined?!host.owner:source===scope;
  }
  function load(){
    const raw=localStorage.getItem(key());
    if(raw===null)return {v:1,folders:[]};
    const state=JSON.parse(raw);
    if(state?.v!==1||!Array.isArray(state.folders)||!state.folders.every(f=>
      typeof f.id==='string'&&Array.isArray(f.members)&&Array.isArray(f.notes)&&f.last&&typeof f.last==='object'
    ))throw Error('無法讀取共享檔案夾，原本的資料仍保留在手機裡');
    return state;
  }
  function visibleFolders(state,id){
    return state.folders.filter(f=>owns(f,id,state));
  }
  function read(){
    const id=owner(),state=load(),list=visibleFolders(state,id);
    // Follow contact edits for suggested titles. Leave player-entered titles alone.
    let names;
    for(const f of list){
      const member=f.members[0],solo=f.members.length===1;
      if(f.autoName===undefined)f.autoName=f.name===(solo?'和'+member.name+'的隨筆':'我們的隨筆');
      if(!f.autoName)continue;
      if(solo)names??=new Map(roster().map(p=>[p.id,p.name]));
      f.name=suggestedName(f.members,names);
    }
    return list;
  }
  function folders(){
    try{return read()}catch{return []}
  }
  function store(change){
    const scope=key(),id=owner(),state=load();
    const list=[],protectedFolders=[];
    for(const f of state.folders)(owns(f,id,state)?list:protectedFolders).push(f);
    const existing=new Map(list.map(f=>[f.id,f.owner]));
    if(change(list)===false)return false;
    if(scope!==key()||id!==owner())throw Error('玩家帳號或故事已變更，請重新開啟備忘錄');
    const used=new Set(protectedFolders.map(f=>f.id));
    for(const f of list){
      if(used.has(f.id))throw Error('共享檔案夾已變更，請重新開啟備忘錄');
      used.add(f.id);
      // The parent folder owns its entries, replies, and pending events.
      f.owner=existing.has(f.id)?existing.get(f.id):id;
    }
    state.folders=list.concat(protectedFolders);
    try{localStorage.setItem(scope,JSON.stringify(state))}
    catch{throw Error('手機儲存空間不足，這次變更尚未儲存')}
    notify();
    return true;
  }
  const ticket=(f,id,day)=>key()+'/'+owner()+'/'+f.id+'/'+f.rev+'/'+id+'/'+day;
  const commentTicket=(f,event)=>ticket(f,event.to,'comment/'+event.id);
  // Stable across reloads and tabs, independent of folder name and edits.
  // Derive local wall time anew on wake so DST and timezone changes are safe.
  function dailyAt(f,id,day){
    if(!f.last[id]||requested.has(ticket(f,id,day)))return 0;
    const minute=draw(JSON.stringify([key(),f.id,id,day]))%871;
    return new Date().setHours(8,minute,0,0);
  }
  function status(f,id){
    if(!owns(f))return 'inactive';
    if(written(f,id,dayOf()))return 'done';
    const t=ticket(f,id,dayOf());
    if(t===pending.get('daily')?.ticket)return 'writing';
    if(failures.has(t))return 'failed';
    return dailyAt(f,id,dayOf())>Date.now()?'scheduled':'waiting';
  }
  function commentStatus(f,event){
    if(failures.has(commentTicket(f,event)))return 'failed';
    return pending.get('comments')?.ticket===commentTicket(f,event)?'writing':'waiting';
  }
  function retryComment(f,event){
    failures.delete(commentTicket(f,event));wake();
  }
  // Called inside the same edit as the player's post. Only player actions can
  // create work. Navigating, opening an old note and role replies never do.
  function enqueue(f,n,to,replyTo=''){
    if(!owns(f)||!canSee(n,f)||!f.notes.includes(n))return false;
    const contacts=roster(),parent=n.comments?.find(c=>c.id===replyTo);
    if(replyTo?parent?.by!=='user':n.by!=='user')return false;
    const target=f.members.find(m=>(!to||m.id===to)&&contacts.some(p=>p.id===m.id));
    if(!target)return false;
    const eventId=replyTo||n.id;
    if(n.outbox?.some(e=>e.id===eventId)||n.comments?.some(c=>c.event===eventId))return false;
    (n.outbox??=[]).push({id:eventId,to:target.id,replyTo});
    return true;
  }
  function invalidate(){
    generation++;
    for(const job of pending.values())job.controller.abort();
    pending.clear();failures.clear();requested.clear();clearTimeout(nextTimer);
  }
  function edit(change){
    const joined=[];
    const result=store(list=>{
      const before=new Map(list.map(f=>[f.id,new Set(f.members.map(m=>m.id))]));
      if(change(list)===false)return false;
      for(const f of list)for(const m of f.members)
        if(!before.get(f.id)?.has(m.id))joined.push(ticket(f,m.id,dayOf()));
    });
    for(const t of joined)requested.add(t);
    for(const job of pending.values()){
      const f=folders().find(item=>item.id===job.folder);
      if(!f||f.rev!==job.rev||(job.note&&!f.notes.some(n=>n.id===job.note.id&&n.at===job.note.at)))
        job.controller.abort();
    }
    return result;
  }
  function liveNote(f,note,event){
    const n=f.notes.find(x=>x.id===note.id&&x.at===note.at);
    return n&&canSee(n,f)&&n.outbox?.some(e=>e.id===event.id&&e.to===event.to)?n:null;
  }
  function nextTask(channel){
    const day=dayOf(),list=folders();
    let soonest=Infinity;
    if(!list.length)return null;
    const contacts=roster();
    for(const f of list){
      if(channel==='comments'){
        for(const note of f.notes){
          if(!note.outbox?.length||!canSee(note,f))continue;
          for(const event of note.outbox){
            const p=contacts.find(c=>c.id===event.to),t=commentTicket(f,event);
            if(!p||!f.members.some(m=>m.id===p.id)||failures.has(t))continue;
            return {f,p,day,t,thread:{note,event}};
          }
        }
      }else for(const m of f.members){
        const p=contacts.find(c=>c.id===m.id),t=ticket(f,m.id,day);
        if(!p||written(f,m.id,day)||failures.has(t))continue;
        const due=dailyAt(f,m.id,day);
        if(due>Date.now()){soonest=Math.min(soonest,due);continue}
        return {f,p,day,t};
      }
    }
    // Keep the hourly clock check, but also wake at the first earlier slot.
    if(soonest<Date.now()+3600000)schedule(Math.max(1,soonest-Date.now()));
    return null;
  }
  // Re-read after each await. Ignore stale responses after an edit, story
  // switch, membership change or a successful write in a different tab.
  async function writeOne(channel,{f,p,day,t,thread},epoch){
    const controller=new AbortController(),{signal}=controller;
    const scope=key(),authorScope=owner(),story=host.settings(),solo=f.members.length===1;
    const stage=relation(p,story,solo);
    const current=()=>{
      if(epoch!==generation||signal.aborted||scope!==key()||authorScope!==owner()||(!thread&&day!==dayOf()))return false;
      const member=roster().find(c=>c.id===p.id);
      if(!member||member.persona!==p.persona||member.relation!==p.relation||JSON.stringify(story)!==JSON.stringify(host.settings()))return false;
      const fresh=folders().find(item=>item.id===f.id);
      return fresh?.rev===f.rev&&owns(fresh,authorScope)&&fresh.members.some(m=>m.id===p.id)&&
        (thread?liveNote(fresh,thread.note,thread.event):!written(fresh,p.id,day));
    };
    pending.set(channel,{ticket:t,folder:f.id,rev:f.rev,controller,note:thread?.note});notify();
    let timeout,configured=false;
    try{
      const config=await host.prepare(solo,p.main).catch(()=>null);
      if(!current())return;
      const context=solo&&!thread?host.privateContext(p):{turns:[],memories:[],date:null};
      const kind=thread?'comment':chooseKind(p,stage,f,context,day);
      let rows;
      if(config){
        configured=true;
        let material=context;
        if(host.experiences){
          material={...context,date:null};
          // Missing optional archives must not suppress notes or their offline fallback.
          try{material.experiences=host.experiences(f,thread)}catch{}
        }
        const body=buildRequest(p,story,stage,f,material,config,day,kind,thread);
        const request=new AbortController();
        signal.addEventListener('abort',()=>request.abort(),{once:true});
        timeout=setTimeout(()=>request.abort(),68000);
        try{rows=await host.write(body,request.signal)}
        catch{/* A local response is possible for built-in characters. */}
      }
      if(!current())return;
      store(list=>{
        const dest=list.find(item=>item.id===f.id);
        if(!dest||dest.rev!==f.rev||authorScope!==owner())return false;
        // Compare with the latest visible entries after waiting for the model.
        // No extra paid request, no persisted copy of deleted notes or comments.
        const note=thread&&liveNote(dest,thread.note,thread.event);
        if(thread ? !note : written(dest,p.id,day))return false;
        const history=thread?recentRemarks(p,stage,dest,note):recentHistory(dest,stage,p.id,p.builtin&&!config?.uploadedSimulatorMode,list);
        let entry=parseReply(rows,p,stage,kind,note,history);
        if(!entry&&!config?.uploadedSimulatorMode)entry=thread?localRemark(p,stage,story,note,thread.event,history):
          localEntry(p,stage,dest,day,story,context,kind,history);
        if(!entry)throw Error(configured?'還沒收到回覆':'請先在「設定」填好 AI 模型，才能讓自訂角色回覆');
        if(thread){
          const {event}=thread;
          (note.comments??=[]).push({id:uid(),at:Date.now(),by:p.id,name:p.name,text:entry.text,replyTo:event.replyTo,event:event.id});
          note.outbox=note.outbox.filter(e=>e.id!==event.id);
          note.unread=true;
        }else{
          dest.notes.unshift({...entry,id:uid(),at:Date.now(),day,by:p.id,name:p.name,
            audience:audience(dest),stage,checklist:practical(entry.kind),unread:true});
          dest.last[p.id]=day;
        }
      });
      failures.delete(t);
    }catch(error){
      if(epoch===generation&&!signal.aborted){
        const safe=String(error?.message||'');
        failures.set(t,/^(手機儲存|請先在)/.test(safe)?safe:thread?'尚未收到回覆':'還沒收到今天的備忘錄');
      }
    }finally{
      clearTimeout(timeout);
      if(pending.get(channel)?.ticket===t)pending.delete(channel);
      notify();
    }
  }
  function schedule(delay){
    clearTimeout(nextTimer);
    const d=new Date();
    // Wall-clock midnight, even on DST transitions and after sleep.
    d.setHours(24,0,0,150);
    nextTimer=setTimeout(wake,delay??Math.max(500,Math.min(d.getTime()-Date.now(),3600000)));
  }
  async function processQueue(channel,epoch){
    while(epoch===generation&&valid()){
      const task=nextTask(channel);if(!task)return;
      await writeOne(channel,task,epoch);
    }
  }
  // A delayed daily entry must not hold up a conversation.
  function drain(channel){
    if(runs.has(channel)||!nextTask(channel))return;
    const epoch=generation;
    const start=async()=>{
      if(!navigator.locks?.request)return processQueue(channel,epoch);
      let entered=false;
      try{
        await navigator.locks.request(key()+'/'+channel,{ifAvailable:true},async lock=>{
          if(!lock){schedule(15000);return}
          entered=true;
          await processQueue(channel,epoch);
        });
      }catch(err){if(entered)throw err;await processQueue(channel,epoch)}
    };
    runs.set(channel,Promise.resolve().then(start).catch(()=>schedule(60000)).finally(()=>{
      runs.delete(channel);
      if(epoch!==generation&&!document.hidden)schedule(250);
    }));
  }
  let lastDay=dayOf();
  function wake(){
    if(document.hidden)return;
    if(dayOf()!==lastDay){lastDay=dayOf();failures.clear();requested.clear()}
    if(host.loading()){schedule(1500);return}
    schedule();
    drain('comments');drain('daily');notify();
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  window.addEventListener('pageshow',wake);
  window.addEventListener('online',wake);
  window.addEventListener('storage',e=>{if(e.key===key()){notify();wake()}});
  return {folders,read,edit,roster,key,owner,owns,suggestedName,player:host.player,uid,dayOf,audience,canSee,status,wake,invalidate,enqueue,commentStatus,retryComment,
    subscribe(fn,signal){events.addEventListener('change',fn,{signal})},
    error(f,id){return failures.get(ticket(f,id,dayOf()))},
    retry(f){
      const tickets=f.members.map(m=>ticket(f,m.id,dayOf()));
      const failed=tickets.filter(t=>failures.has(t));
      for(const t of failed.length?failed:tickets){failures.delete(t);requested.add(t)}
      wake();
    }
  };
}
window.PhoneJournals={create};
})();
