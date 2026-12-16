// Shared by the two LINE clients and their Workers. Single reviewed images only.
// No handles, URLs or arbitrary image descriptions are accepted from model output.
(()=>{
  "use strict";
  const photos=new Map([
    ["blue","monster","2026-07-02","白色上衣、耳機，正在彈藍色電吉他",320,427,"IG · @tyler1219","80db63f49679de395cc2595aa28e30bcad7e70e9cbb984fc48bd7d7fd3fa5d7f"],
    ["lamp","monster","2025-09-25","剛亮起的路燈和一抹粉色晚霞",320,180,"IG · @tyler1219","757ab13a7736e1d5c23270ff9f382d99eefbd3462f27f85d1eec94daaf6c4ca8"],
    ["moon","monster","2025-09-25","深藍的天空裡有一彎細細的月亮",320,180,"IG · @tyler1219","84425b7f403cfe6ed2fb7ebfd66ed5f7a5fbba75ebb82bfa90f96427c09fd417"],
    ["cloud","monster","2025-09-25","天空中一朵染成粉紅色的雲",320,180,"IG · @tyler1219","a5ec7a299cb5f6e3e537f993726c5c671a5a60bf43e158b6aca24409ad4aa012"],
    ["bridge","monster","2025-09-25","高架橋和路燈後面橘色的夕陽",320,180,"IG · @tyler1219","5923cdd472ece9616f0556f37e95abedfcd455f3d6b6d9d208c92673b9f207a0"],
    ["room","monster","2023-11-27","以前用臥室改裝的練團室，擺著鼓、吉他和舊電腦",512,469,"怪獸 FB · 壹蘋新聞網轉載","e1d6ec6e7c9041288c16980776c4178d1280bee06dd51685d3870c872dfd479c"],
    ["closeup","monster","2014-01-26","怪獸穿深藍外套，靠近鏡頭的半張臉自拍",318,450,"怪獸 FB · ETtoday 轉載","ca4afcca0fc55d51cfe65bf30cf8aaa483c7402f7f97129c01362d24f4c863c3"],
    ["pedals","monster","2023-03-26 轉載","整排效果器和線材，後方放著幾把吉他和音箱",1179,886,"怪獸 IG · PTT 轉載","b3e88cb9c2011b1401b1584a5a48a3ba589be0fa7b747517122c13588e7dc81c"],
    ["banana","monster","2016-09-11 轉載","怪獸頭頂熊貓紙帽，拿香蕉當電話聽",690,920,"怪獸 微博 · PTT 轉載","f15c7d366caeed802ae14910bb3d611504bf398a8ef00c1dac955be9e499084a"],
    ["sea","monster","2018-11-11","怪獸穿白 T 戴眼鏡望向一邊，身後是傍晚的海",1242,824,"怪獸 IG · PTT 轉載","5ac71ebaf289c5a74c320f25c83f902bd764744ba74b2edb2f667e4d7855e3a6"],
    ["rainbow","monster","2016-11-28 轉載","橘色的天空，樓房之間有一道彩虹",222,395,"怪獸 FB · PTT 轉載","b6f316fe8778a5ebc0782b694fa6b0dc5a2b12193fe21ad704ca58af3211b71a"],
    ["cats","monster","2013 年報導配圖","暖燈下兩隻貓靠在一起睡，露出粉紅色肉墊",336,450,"怪獸 FB · ETtoday 轉載","6fe660845797a1fad4f761cbb9cf1a56de329d18c7a644aa8fa050e0deb13fce"],
    ["lap","monster","2013 年報導配圖","三隻貓擠在腿上打瞌睡",600,450,"怪獸 FB · ETtoday 轉載","3cf4fa8a704342148214fbabd6e7b62cd0c49f8fa76a5ccafe68d00127525641"],
    ["paw","monster","2013 年報導配圖","床上的虎斑白貓伸爪和腳底擊掌",336,450,"怪獸 FB · ETtoday 轉載","ffe2a77cd55ea8c2295f4f758a9cdd86f7c2aa38a60c4be47f10b513c03a1f94"],
    ["red","monster","2016-07-23","怪獸脖子上掛著耳機，低頭彈紅吉他",600,450,"怪獸 FB · ETtoday 轉載","f8551a834f37b3d9e73ba645eaceb27a2cc26857b1ab419a303e72a974defbc3"],
    ["fingers","monster","2012 年報導配圖","比耶的手指，練完琴的指尖有些脫皮",338,450,"怪獸 FB · ETtoday 轉載","fd73f1f67b4eeeb71384b83de8ed7ec0895c4fbe9f258f6ff5ae76cf7b407cf6"],
    ["tape","monster","2012 年報導配圖","兩隻前臂都貼著肌貼，十指張開伸向牆",338,450,"怪獸 FB · ETtoday 轉載","f112608784ee22bceeb093f144b37049d6e304ed4ea5beb3b1c8f0d77c454cdb"],
    ["jacket","monster","2021-03-21 轉載","怪獸穿黑色外套，低頭的生活近照",922,1280,"怪獸 IG · PTT 轉載","ff955f3134a907bc6a7ad6db58f2984d08b57e35c99332db9a2a4cf71c95f868"],
    ["pick","monster","2021-03-20 轉載","怪獸手裡舉著黃黑色撥片，膝上是紅色電吉他",918,1280,"怪獸 IG · PTT 轉載","43f7938e11d7309f38597a7d8993df63de17e326809cd5130bcbd9596296a02c"],
    ["write","monster","2017-09-11","怪獸穿著白衣，趴在桌前低頭寫字，面前攤開幾張紙",1440,960,"怪獸微博","e472ac5afa8608d2d1aaeb564cbda7e76c3526897cb7db59aca5c3382f43bf00"],
    ["kibble","monster","2010-09-07 轉載","兩隻虎斑、一隻黑貓和一隻白貓排好隊吃飯",2048,1536,"怪獸微博","f2cc0f32ea6bd21d4eaa2c62b614f816b41eee326a4942f65ea2ee1706b43aef"],
    ["dusk","monster","2013-04-20 轉載","樓房之間透出天光，天邊是深藍色的雲",1536,2048,"怪獸微博","f98364de9e068931e8c86f9a45b63f7b6b43176109cf12caab21eed755be6c0e"],
    ["bowl","ashin","2020-12-03","桌上一碗湯麵，筷子擱在碗上",690,690,"阿信微博","e0b24ef6bf4ffe20c3eea6dffd087b2bca68f4a059256b81f5d95190a063c614"],
    ["score","monster","2018-11-14 轉載","怪獸抱著吉他，伸手摸趴在樂譜上的虎斑貓",1280,960,"怪獸 FB · PTT 轉載","bf842bf95d016b541c3422db890ecc49f82ef74f0cad08bdd6a81c6975889e6a"],
    ["market","monster","2018-09-23 轉載","怪獸戴著棒球帽站在超市整排水果前挑早餐",1280,853,"怪獸 FB · PTT 轉載","b6da13b632aa2a2eaa3e0fde5e69cb13351b9ef7a966af7fa6953abc0aae3366"],
    ["fruit","monster","2018-09-23 轉載","怪獸低頭挑選水果，手裡拿著一顆",750,601,"@m0oo0nster · PTT 轉載","a34cf588e19dd680e82172b86df71cc54e3ed99ee4f6722ddcd8cf2eb6f5f044"],
    ["soup","monster","2018-09-09 轉載","一隻黑貓望著爐子上煮雞湯的紅鍋",1776,1184,"怪獸 FB · PTT 轉載","a520bbefd8fa7630b4178af7bb823fcee2343f6ab1dfb4317b27dae47d657f34"],
    ["coffee","monster","2018-05-31 轉載","怪獸練吉他時手裡拿著一杯咖啡",720,960,"怪獸 FB · PTT 轉載","d406d7951a220445f61d38c0907978db2be22807b6b836cab960dda056f54a06"],
    ["gold","monster","2017-05-26 轉載","路燈和告示牌旁，一輪金色的夕陽快要落下",960,720,"怪獸 FB · PTT 轉載","46f62d7c57e3c2a3581cf36fbcd24295235b1b2a506304656c2c93038462ae10"],
    ["coat","monster","2012-01-09 轉載","怪獸低著頭，身上套著厚厚的黑色羽絨外套",490,490,"怪獸微博","9b17e799addd806048050a10092f448b584d36b4d3a19beb6fe3ad9ee1054d80"],
    ["hotpot","monster","2011-09-16 轉載","桌上一大鍋紅湯火鍋，周圍擺著碗筷",1600,1200,"怪獸微博","95ae3c69aa2aee6f08a10ac676a24058bdbaabb095bcb6bc1ef6afb476124f73"],
    ["nap","monster","2010-12-29 轉載","虎斑貓趴在腿上睡著了",440,330,"怪獸微博","b3e25f5062d65b08511b0abbfd445d9c35e54680e5326d196442a3ff8a690fcf"],
    ["wall","monster","2012-04-19 轉載","練完琴，電吉他掛在辦公室的綠色牆上",1200,1600,"怪獸微博","005c36f248f080323ae3ccad3f946f1009df43baed92fc728ae76cae60f281f0"],
    ["sleep","monster","2012-10-03 轉載","到了上海準備補眠，暗下來的房間還亮著一盞燈",640,853,"怪獸微博","69230769c65c88600ac62f4d71a34f52273c1bef3908fbf5b613399ab6187ebc"],
    ["airport","monster","2012-06-24 轉載","機場的窗外看見一道彩虹",1600,1200,"怪獸微博","b3e4166a9391f1c116e878d2e6a3e4bf0e7d46ad6e057db430862302706f9560"],
    ["hide","monster","2019-06-05 轉載","黑貓在桌上坐得筆直，剛好擋住他的臉",1003,1280,"@m0oo0nster · PTT 轉載","492e77407f3b318336905a958a3710037e9216b809488807dbf1ca9aa742321a"],
    ["blossom","monster","2019-04-08 轉載","坐在大阪的長椅上看櫻花",1280,853,"怪獸 FB · PTT 轉載","379860eb99459bb1d4dcc0c602ec8174d3057c8458a270b50991c928e72ae2f4"],
    ["plant","monster","2019-02-14 轉載","抱著紅綠葉子的盆栽，露出側臉和笑容",1031,1280,"@m0oo0nster · PTT 轉載","06cb27bcf1a7f47c1744e4e50e9b8635b370cc557483e2f6ac103fb11ebcdd5c"],
    ["walk","monster","2019-01-03 轉載","天色粉藍，戴著黑帽子在路旁散步",640,960,"怪獸 FB · PTT 轉載","0fc60feeef16753b14650485d9b5de0b4a1162aa2bf0a8400ed69fd5acfcca92"],
    ["cook","monster","2018-11-28 轉載","自己的生日禮物自己加熱，在家用鍋鏟翻菜",1122,835,"@m0oo0nster · PTT 轉載","bf11b9cf0c2b289fbd338061d946172328d6042ae94c1e21e8cb4c379b388a24"],
    ["shop","monster","2018-09-28 轉載","雪梨逛百貨公司，在小動物造型門擋旁邊站著",749,747,"@m0oo0nster · PTT 轉載","e0d43a3fc6d474364d3793c12dfdaff22f7eb586bd468557f683c5e80d4add0a"],
    ["duck","monster","2018-09-28 轉載","在雪梨買的門擋，擺在百貨公司的花磚上",749,743,"@m0oo0nster · PTT 轉載","160264ede19d2d9c181140c80ca6aebed9a452deb9fac8e1e3f76a55070eb7d5"],
    ["night","monster","2018-09-22 轉載","夜裡散步在奧克蘭住宅區的斜坡上，遠方亮著塔燈",1026,1280,"@m0oo0nster · PTT 轉載","9a2b5fa29152974ac245f49302928622cf0a6e2aa6d08df71ad57479dced83e9"],
    ["oyster","monster","2018-09-21 轉載","戴帽子在一整盤生蠔旁開心比手勢",1242,927,"@m0oo0nster · PTT 轉載","0cb92731804f673db14450e786959fea4dcc6929dbf5d36c57e9376f82367a21"],
    ["floor","monster","2019-01-02 轉載","開著地暖，跟虎斑貓一起在書櫃前躺平",1280,1280,"怪獸 FB · PTT 轉載","9f6c55b185fa6e7f16b4fc17f3226a361961a4fbadfb41fb0c62879c50550854"],
    ["stool","monster","2018-12-16 轉載","書架旁坐著練吉他，黑貓也上了小凳子",1206,960,"怪獸 FB · PTT 轉載","d310332f06348a32d9f808fa61269d58a8a742798dfbc9bb74ed4750e35345b2"],
    ["noodles","ashin","2025-12-23","阿信端著一碗豬腳麵線的自拍",625,960,"@ashin_ig 限動 · ETtoday 轉載","9161895ff658aca227c02db3d8c4714ca7db0902e4031ef5233e7dadc8a55e2f"],
    ["sketch","ashin","2019-05-01","筆尖旁，筆記本上畫了一隻拿麥克風喊「很餓！」的小貓",600,399,"阿信 FB · ETtoday 轉載","4dc56dccffb3120c0a9e9e070d125cb34171d04050733378a77be4a222bcdee0"],
    ["snow","ashin","2016-01-24","毛帽、黑框眼鏡和背後積雪的樹枝，阿信的雪天自拍",576,450,"阿信 FB · ETtoday 轉載","a4329547bebb16388ae5e5cea78e84e54885180b8c2dbd7cce6cc83902ba20f6"],
    ["slurp","ashin","2020-12-03","阿信正在吸一大口麵",2048,2048,"阿信 FB · ETtoday 轉載","0bc8ff1c5c2562e4d22b528ba496ae9283124766fccfa8d9067a6ec54829be4a"],
    ["chopsticks","ashin","2020-12-03","阿信用筷子夾起麵條，抿嘴笑著看鏡頭",2048,2048,"阿信 FB · ETtoday 轉載","bf7148721bf59984b6cc0215f6fe0dec7f06a28d541789bb72ae7d81258e6ce9"],
    ["grin","ashin","2020-12-03","阿信夾著一筷子麵，皺鼻子露齒笑",1953,1953,"阿信 FB · ETtoday 轉載","ddcda3eda3f5985bc2214ff6432e1910323e3a16319cb0a37a01d6d52ed7ea51"],
    ["window","ashin","2019-07-04","阿信穿白 T 和黃球鞋坐在窗邊，窗外是夜景",495,450,"@ashin_ig · ETtoday 轉載","26026b0777357029c39aacf41d2786303747b0d78b0063492d6e307aa4d378dc"],
    ["glance","ashin","2019 年報導配圖","阿信穿黑色紅圖案 T 恤，眼睛往斜上方瞄的室內自拍",600,433,"@ashin_ig · ETtoday 轉載","63ba2e552a07bc24abe886d3c7857d9697ed74bbb1282aed201e9392c50adef6"],
    ["chair","ashin","2018 年報導配圖","阿信窩在椅子上，黑色黃字上衣，從上往下拍的近照",338,450,"阿信 FB · ETtoday 轉載","7544bcd4b0535ee6ce5c64375a65e1177715cf5d36f938836ae79178bdaf43df"],
    ["toast","ashin","2019-01-09 轉載","阿信戴黑框眼鏡咬早餐吐司，手邊有外帶杯",1080,1080,"@ashin_ig · PTT 轉載","17235bd257f463fe65bcb56933e23cc2806573ae94269065e47033b5b30412bb"],
    ["nightwalk","ashin","2016-04-30 轉載","阿信夜裡在亮著路燈的街口自拍",600,799,"阿信 FB · PTT 轉載","c376c13293968844b49550cf599cd65554a02b98f3830ba5f160cbd282cb83d5"],
    ["table","ashin","2021-03-26 轉載","窗邊的木桌與三張空椅子",1125,1268,"@ashin_ig · PTT 轉載","695b55b4938cb82a4a7d3b7e0b813dbe1fdaf92a29c31a34174bf25ea84087dc"],
    ["dessert","ashin","2021-03-26 轉載","木桌上，一圈小甜點排在白盤子裡，旁邊放著刀叉",1125,1271,"@ashin_ig · PTT 轉載","39bd2370f1aeafd1daa5b28745412c55a3e4e90fdfbee727847e20ead1a2b212"],
    ["crescent","ashin","2021-03-28 轉載","清晨深藍的天空，建築之間有一點月光",1080,1080,"@ashin_ig · PTT 轉載","b1b90938e4171eea2e3560dc542eacc80a4e253ec508a88231fab2bdef4f9237"],
    ["fog101","ashin","2019-12-18 轉載","台北早晨，雲霧圍著 101 大樓",1440,1637,"@ashin_ig · PTT 轉載","dc47e21df718af051456fcfb3324206aa6f2623436e437badbbb59a9fea2379b"],
    ["snowcity","ashin","2019-12-17 轉載","從兩棟大樓之間望出去，下雪的北京白茫茫的",1420,1618,"@ashin_ig · PTT 轉載","174f850f0bd152f6198d4d4d76ba81d533b9ce5266d09b78688d76840b084108"],
    ["dawn","ashin","2019-10-04 轉載","早晨水面那頭有粉藍的天空和城市的塔",1080,1080,"@ashin_ig · PTT 轉載","fe4e87f17d199beeabf26ca3575dd479494db3c6e357dbef33891b2fa7befb17"],
    ["sunset","ashin","2019-10-03 轉載","夕陽把水邊的城市天際線染成橘色",1125,1119,"@ashin_ig · PTT 轉載","6ff2273b5993a05404d6314b6e43e0cca818d6265224efe8328666e7e3cae366"],
    ["palm","ashin","2019-06-09 轉載","棕櫚樹的影子映在台北的白牆上",1080,1080,"@ashin_ig · PTT 轉載","d442c09d741e22b25a14401600659a6dc9583e2631f48c93d8d9f672d7110ee1"],
    ["sun101","ashin","2019-06-04 轉載","晴朗的台北街口，陽光照在 101 大樓上",1125,1119,"@ashin_ig · PTT 轉載","f699ec21887cdbbdf8a652c3100f62c807e518d93709cd6bb2c33bdf9b1272f2"],
    ["street101","ashin","2019-06-02 轉載","從街上看過去，遠處的台北 101 映著藍天",1242,1246,"@ashin_ig · PTT 轉載","37fca58168b7b01ce774b5927c564d277888973f5d78c52518534a68b3b9b747"],
    ["snowfield","ashin","2018-10-22 轉載","一大片雪地和遠處的山坡",1280,1264,"@ashin_ig · PTT 轉載","2833deaea085c88e5ec386b1818650bf6b60e385b86cf61c4003a480bdf418d0"],
    ["summit","ashin","2018-10-22 轉載","積雪的尖山在水面留下倒影",1280,1271,"@ashin_ig · PTT 轉載","bfa19f49ab0bc0b88ab6db65010105aee0e84922953d1c0255164503e2b9507c"],
    ["waterside","ashin","2018-10-20 轉載","藍天下沿著水岸延伸的小路",1113,1113,"@ashin_ig · PTT 轉載","d8744786438b07866a2752590f5592a357c28a62b93ae1a99533d323b0f794e6"],
    ["jar","ashin","2018-08-28 轉載","玻璃罐子裡裝滿了暖色的小燈",1125,1268,"@ashin_ig · PTT 轉載","e026d75c4c2129dbc7a55fa20989eb7d6b93ec7972fc8e75d4758ca8bf1aecbb"],
    ["wing","ashin","2017-05-28 轉載","飛機舷窗外的機翼和雲海",720,960,"阿信 FB · PTT 轉載","eefcde6512d1209802f042357eaa6be1985a3d60e6297e70ce4a35bdd0263b0c"],
    ["rose","ashin","2017-05-28 轉載","路旁一大叢橘色玫瑰",720,540,"阿信 FB · PTT 轉載","ea3f694402ddba3db5509f87bd8078f519740c1732d1044f62e445da9bf4aa33"],
    ["plane","ashin","2017-05-28 轉載","從底下仰望一架穿過雲間的飛機",720,540,"阿信 FB · PTT 轉載","e5f423977234a16acdd398a3ae096718988fe8d05f0946a85480f2f0a0d5af43"],
    ["avenue","ashin","2017-05-28 轉載","從高處俯瞰兩棟高樓之間的街景",720,960,"阿信 FB · PTT 轉載","89cac8b3a4d52df4dce0041d0e4582159ee207992f9e3f8d3ac56a92b9fa081b"],
    ["arch","ashin","2017-05-28 轉載","夜裡亮著燈的一排拱形窗戶",720,718,"阿信 FB · PTT 轉載","491bdc8ae63815b19670a8a626fa31d281301b585369901c3d9bd018f9450842"],
    ["plush","ashin","2021-02-10 轉載","書架前，阿信穿淺藍色 T 恤和桌上的白色絨毛玩偶自拍",1242,1233,"@ashin_ig · PTT 轉載","dc8527682be90a81021a56f5314047d86e64d82a6c3d86f64d1cec1521c6c254"],
    ["pastry","ashin","2020-12-11 轉載","陽光照在盤裡的螺旋麵包和一旁的黑咖啡上",1080,1080,"@ashin_ig · PTT 轉載","016969d1bd06ebd02910306fd6ff74d4ed1108cdf92add989ee48f3dad817c11"],
    ["book","ashin","2021-05-06 轉載","手裡拿著讀到的書《The Nolan Variations》",1076,1280,"@ashin_ig · PTT 轉載","9aa3538c6c32ff608c2d3ad553fb7be14a82725c49ccaee4441ac618eabf5de0"],
    ["runway","ashin","2023-07-18 轉載","隔著飛機舷窗看停機坪上的飛機",1026,1280,"@ashin_ig · PTT 轉載","918d6d685a2df1f622aea9da43c6e6d243af37f8a58c96642194ce50e7e39422"],
    ["yellow","ashin","2018-11-28 回顧","阿信低頭彈一把貼滿黃色海綿寶寶圖案的木吉他，背後堆著琴盒和器材",600,450,"阿信 FB · ETtoday 轉載","7dd1f487567139effb76ec1141083bdbfc62786df7a9c1545084b87e4577a4c1"],
    ["robot","ashin","2018-11-28 回顧","木桌上立著金屬機器人造型的手機架，手機橫放顯示海綿寶寶的眼睛，阿信湊近舉手",600,448,"阿信 FB · ETtoday 轉載","19738eb4c2930f73ea7b3a0818384c872bd629b250abfa3321378d3029865d8c"],
    ["mirror","ashin","2012-07-01","穿白色滾邊 T 恤，舉手遮在頭頂，旁邊有鏡面反光",440,330,"阿信微博 · ETtoday 轉載","5952851994fdd6fbffed62e37e9632714c1682578c7cd098d30078cbeab766cc"],
    ["dumpling","ashin","2020-12-03 報導配圖","阿信托著大耳朵小象玩偶，臉貼在手心旁看鏡頭",2048,1375,"阿信 FB · ETtoday 轉載","7c9ad3aa27d6dc87cbac29b4580edda778c1879a13ce3cbf0d557cdf19e78705"],
    ["thumb","ashin","2012-03-05 轉載","阿信戴黑框眼鏡舉起拇指的暖黃色自拍",368,490,"阿信微博 · PTT 轉載","db991108ce50faae2b6ed4d11c7c7cc13a08d2d4f93c52defb333f9e6a7bb7d7"],
    ["suncloud","ashin","2013-04-20 轉載","陽光穿過厚雲灑在一片金色雲海上",1600,904,"阿信微博 · PTT 轉載","37e2f5c91998c01d7b4e031ac510a5ed1ec658d0963fe524865fc6634e07f36a"],
    ["map","ashin","2012-04-20 轉載","摺疊起來的紙地圖，像一排排小山",480,479,"阿信微博 · PTT 轉載","cc0f7542500fd817706facc1ab47e183e6c1241b5eb03ed1093279e4cfb17f6b"],
    ["headphones","ashin","2012-05-24 轉載","黑白照片裡，耳機放在兩份報紙上",1600,1200,"阿信微博 · PTT 轉載","27abbd9493fd5fc89e5f0cd28f613b168731a46e5a2dc11c6512a15f653794ae"],
    ["london","ashin","2012-03-29 轉載","倫敦鐘塔的剪影，頂端正好接著一輪夕陽",720,960,"阿信微博 · PTT 轉載","9aaa1dd4b2a91816f86e4b0c35503b4cc885f4387d7da7178d4ce2a2b6f57092"],
    ["mono","ashin","2018-11-09 轉載","黑白自拍，阿信用手比了一個 L",1217,961,"阿信微博 · PTT 轉載","15b99ca64d11d58d2881140db5a1d49952c181773cf00a19abf9d6ec558ea3af"],
    ["autumn","ashin","2019-10-03 轉載","阿信穿著迷彩外套站在欄杆旁，後面是藍天和城市",1536,2048,"阿信 FB · PTT 轉載","212d0d7bff8c655b192d3871e36b352a23d110601b0c3c24cdea057e0ee614e8"],
    ["typewriter","ashin","2024-03-06 轉載","打字機、白色貓頭鷹和積木地球儀擺在一起",1028,1280,"@ashin_ig · PTT 轉載","233a7389a1037e0cb5ef247d7c8143ec1714cc61f5549f0bcddd48c24b330c6d"],
    ["globe","ashin","2024-03-06 轉載","一顆用彩色積木拼成的地球，上面有小小的建築",1028,1280,"@ashin_ig · PTT 轉載","6c56ea04cc57c16fe10c877013c6106893352b545540be58ca335e17add82a95"],
    ["tower","ashin","2024-03-06 轉載","積木地球上紅白相間的小鐵塔特寫",1028,1280,"@ashin_ig · PTT 轉載","901c7d48cdacbac77682271e9dfbef029468ff44c3d6b88e3ac499bf3972adf0"],
    ["car","ashin","2020-03-05 轉載","藍色桌面上停著一輛黑色積木小車",1080,1080,"@ashin_ig · PTT 轉載","93cfcade9cb49396a02f09058548851ffb1e33a7f2d74be2f3687119823e37a0"],
    ["kittens","monster","2011-07-17 轉載","沙發上一個粉紅色坐墊，四隻小貓擠在一起把位子佔滿了",440,329,"怪獸 微博 · PTT 轉載","dc8af34dffc032b3eaf8f0ee04daa942a4b877eed59af448955130491500145e"],
    ["shore","monster","2018-11-28 轉載","夕陽快落到海平面，戴帽子站在岸邊的剪影",1280,853,"怪獸 FB · PTT 轉載","fab704eb5326e1ab10110abd8925f571d1a6951f94dafd2f1540d6ada361b580"],
    ["helmet","monster","2018-11-16 轉載","戴著黑色安全帽在練團室彈紅色電吉他，旁邊是麥克風和音箱",1080,809,"怪獸 FB · PTT 轉載","4dc28c7961a1f75ffc56f8f80cad606b021ce5e5ead97f79439b747633dd2e6a"],
    ["vase","monster","2015-11-29 轉載","深色桌面上，一只透明玻璃杯插著兩枝橘色天堂鳥",960,1280,"怪獸 FB · PTT 轉載","2103c8ad7d06b962cfdf3e0a6e89a4abb01ecccd5961d548ae45ef40c18ff946"],
    ["rock","monster","2014-01-05 轉載","黑框眼鏡、深色外套，手指朝鏡頭比了個搖滾手勢",960,1280,"怪獸 FB · PTT 轉載","40d8447f90099a56d6a8da26acc2c7d824288aa785bd925f782de40474c1a683"],
    ["mooncity","monster","2012-05-07 轉載","高雄的夜空裡一輪明月，下方是路燈和建築的尖頂",720,960,"怪獸 FB · PTT 轉載","ccef67211789befb053c5b9415aa3c5295ab14fdcc05d1959c21a2021a90fb1b"],
    ["train","monster","2012-04-24 轉載","車站月台旁停著白色的和諧號列車",640,480,"怪獸 微博 · PTT 轉載","e8bd7fc8f0fcc71cc744bcd2ade7d7a4f672846644e21f2b5c10b49a54b365c5"],
    ["river","monster","2012-10-23 轉載","天剛亮，從高處望見彎彎的河面、一艘船和岸邊還亮著的燈",640,853,"怪獸 FB · PTT 轉載","e39bb3e4de4d9f83be51abf860e875d4c1975bfd0f8470d08ddc99014d8324d4"],
    ["smile","monster","2013-06-21 轉載","戴眼鏡，穿黑色上衣，手指托著下巴微微笑的近距離自拍",544,960,"怪獸 FB · PTT 轉載","3fc52c464a864469308c966a90d097bea683921d4efad50d0347ec4340e50436"],
    ["cases","monster","2018-11-12 轉載","蹲在地上整理琴盒，黑貓伸長身子趴在旁邊的地毯上",1026,1280,"怪獸 FB · PTT 轉載","96383ffccc925c4405f54a422a696692e522f06e46f62a922862a98c0fb1ed76"],
    ["frog","monster","2018-04-08 轉載","在夾娃娃機旁戴著帽子和眼鏡，手上拿著一隻綠色青蛙玩偶",720,960,"怪獸 FB · PTT 轉載","674cfe7470845e48c3dcb08e1a29225b059889b285188bfd4401eb4bb7d94b3f"],
    ["sofa","monster","2020-08-27 轉載","坐在紅色沙發上，背後是木色牆面，手臂搭著椅背",1125,1116,"怪獸 IG · PTT 轉載","c9fde027cc6803e328717b4e6a2292f2e1378c7b6e576fb38efe9726219edb66"],
    ["eve","ashin","2017-01-27 轉載","阿信回家吃年夜飯前的自拍，旁邊列了七個不想被問的問題",949,1239,"阿信 FB · PTT 轉載","d7ecda8e2f3de85abf1f2ecb9ff5a7616ccac4b4473dbf8d77e96758c0180d2a"],
    ["tree","ashin","2015-02-09 轉載","抬頭望見藍天下的一樹新綠",1151,720,"阿信 FB · PTT 轉載","71930bf6de43fdbd5a1ca84d635119976b41cba252adcd208cd285633cfa105a"],
    ["bunny","ashin","2023-04-09 轉載","繫著紅圍巾的條紋兔子玩偶坐在白色被子上",1031,1280,"@ashin_ig · PTT 轉載","30812b0238ccf4a0306f2556bcd3637cb79d2120f2e039a792a445125642a577"],
    ["trio","ashin","2020-12-12 轉載","木桌上並排站著三個戴數字尖帽的小人",1125,1116,"阿信 FB · PTT 轉載","37d696397e3135b53782d0a35fb52577745401fbdbdb5c7130495ae1cc2f81d8"],
    ["mixer","ashin","2020-04-12 轉載","錄音室的混音台上站著兩隻小公仔，手上還拿著一個盒子",1024,1024,"@ashin_ig · PTT 轉載","00ac748fd2d7e509b10b4ebb248e3b4c68420c8a2ebcec2a3f59e28714e4057c"],
    ["board","ashin","2015-09-13 轉載","錄音室磚牆上掛著小黑板，用粉筆畫了彩旗和 Mayday",1280,720,"阿信 FB · PTT 轉載","abb0e65ecd091979a912e82c9a308fc0597ec051ab3a72a113c80d9db3f54ad0"],
    ["mics","ashin","2015-09-13 轉載","盒子裡放著幾支銀色錄音麥克風",1280,720,"阿信 FB · PTT 轉載","591759ed787d59b4488a691268692f3a5d8b708f1554892a16535de3778b093c"],
    ["chairs","ashin","2019-12-01 轉載","兩張小木椅並排靠在牆邊，阿信寫的是想和老朋友聊聊天",1440,1414,"@ashin_ig · PTT 轉載","bbcccf230c610fe436213dcb14c7962486ab0c1604e96a363373ed8e48888848"],
    ["plaid","ashin","2012-04-26 轉載","阿信伸長手自拍，穿著格子襯衫只露半張臉",480,640,"阿信 微博 · PTT 轉載","b51cf93220a5789720e96c4932e25e72a4732c345d489f3fea200399c2fefbbe"],
    ["grassapple","ashin","2018-11-09 轉載","草地上一隻手托著蘋果的黑白照片",1134,1134,"阿信 微博 · PTT 轉載","8ab06745d6c1937ea674c87f364bc18b95d81de3227759a2d99e592388b86883"],
    ["bags","monster","2018-08-05 轉載","夜裡穿白色上衣提著兩大袋菜走樓梯的背影",720,900,"怪獸 FB · PTT 轉載","c095a81125d1e2c27db66fda0c24f14e3951f80ec5d5b60563cc70edc2db9c0c"],
    ["acoustic","monster","2018-05-13 轉載","木吉他琴身映出一片藍天",720,480,"怪獸 FB · PTT 轉載","026406d9b2864064f30cd546b38eddcabb8210bb072f55d00a178e61b66c1a98"],
    ["plaza","monster","2019-01-03 轉載","戴著帽子走過一排旗桿旁的廣場",960,720,"怪獸 FB · PTT 轉載","f3ae3dd1a4ebb3f296379b852edb29c72d78a73deb6641f24ff271d53665ea02"],
    ["yellowtee","ashin","2020-12-03 轉載","阿信穿著黃色皮卡丘上衣，靠著同款靠枕自拍",586,592,"阿信 FB · ETtoday 轉載","bb4208b5ec122ca32976a756a7efa9bae7240cec7014586cd72e2af0271b7e54"],
    ["stoolseat","ashin","2021-07-15 轉載","阿信穿黑 T 和黑靴坐在灰牆旁的小椅子上",689,960,"阿信 FB · PTT 轉載","6ce5fb70de644bdabfeffecba1f9e6798bf2306d9b8fa54eb2d0f9f8b4f62c38"],
    ["brickcity","ashin","2024-03-08 轉載","桌上用積木排成一整列迷你城市，有吊橋和摩天輪",1028,1280,"IG · @ashin_ig · PTT 轉載","f309095dcac0781baa6460940e8d8b858ff9b2bc170f5eae4501eceeafcc5d25"],
    ["brickbridge","ashin","2024-03-08 轉載","積木小城裡的紅色吊橋特寫",1028,1280,"IG · @ashin_ig · PTT 轉載","dc949ceb74168c290a3c243f40a8afe3677e4364779ce8da305a76eb48156522"],
    ["noodlepeek","ashin","2020-12-03 轉載","阿信從筷子挑起的一口麵後面露出一隻眼睛",1080,1080,"阿信微博 · PTT 轉載","6b46c03d97d5477b15160585ae5d68fe306a88cacb25b9078fd653bdc62c0ea8"]
  ].map(([key,actor,date,alt,w,h,source,digest])=>[key,Object.freeze({key,actor,date,alt,w,h,source,digest})]));
  function lookup(key,actor){
    const photo=photos.get(key);
    if(photo && (actor==="chen"?"ashin":actor)===photo.actor)return photo;
  }
  function prompt(actor,key,story=false,settings={},year=storyYear(settings)){
    if(!key)return "";
    const photo=lookup(key,actor);
    if(!photo&&key!=="none")return "";
    const form=story?"保留沉浸式劇情的敘事段落與「對話」，承接目前場景，不代替玩家反應。":"自然接話。";
    if(!photo||!enabled(settings)||!(Number(photo.date.slice(0,4))<=year)){
      return "【此輪 LINE】這次沒有附圖。"+form+"不要承諾補傳、描述不存在的附件、叫對方看照片或輸出圖片佔位符。";
    }
    return "【此輪 LINE】"+form+"這則訊息後面已經附好你曾分享過的舊照。畫面是「"+photo.alt+"」。用自己的口吻聊一個看得到的細節。對方要看照片就直接給她看，沒收到就順口補傳。別再問要不要看，別說沒有照片或還在找光、等一下要拍。別把舊照當作現拍，不杜撰拍攝日期、原因、地點、拍攝者、寵物歸屬。不要輸出相機符號、網址、圖說、佔位符或系統提示。";
  }
  function enabled(settings){
    return !!settings && (!settings.storyWorld||["modern","campus","entertainment","workplace","custom"].includes(settings.storyWorld)) &&
      !/古代|古裝|古装|仙俠|仙侠|奇幻|修仙/.test(settings.worldline||settings.storyWorldCustom||"");
  }
  function storyYear(settings){
    return Number(settings.currentStoryYear||settings.storyPeriod||settings.startYear||
      /(?:19|20)[0-9]{2}/.exec(settings.worldline||"")?.[0]||new Date().getFullYear());
  }
  function daily(actor,row,history,settings){
    if(!enabled(settings)||settings.interactionMode==="story"||settings.outputMode==="story"||!row?.proactiveMessage||row.proactiveTest||row.followOf)return;
    const year=storyYear(settings);
    const key=choose(actor,row.content,history,year,true,row.time);
    if(lookup(key,actor)&&shouldAttach(key,row.content))row.momentKey=key;
  }

  // Only the reviewed set can be selected. The same rules apply to both phone editions.
  function compactMomentText(value){
    return String(value||"").toLowerCase().replace(/[\s，。！？、,.!?～~「」『』]/gu,"");
  }
  // These short replies depend on a recent photo exchange in this private chat.
  const photoNudge=/^(?:快[點点]?|趕快|赶快|快點給我|快点给我|你快|那你快)[發发傳传貼贴](?:給我|给我|一[張张])?[呀啊啦嘛吧唄呗喔哦]*$|^(?:meiyou(?:a|ya)?|meikandao|[沒没]有[啊呀喔哦欸耶]?)$/;
  function dialogue(text){
    return compactMomentText(text).replace(/^[（(][^）)]{1,100}[）)]/u,"").replace(/[“”"‘’]/gu,"");
  }
  const missingPhoto=/^[啊欸咦但可是還还怎麼么我這这裡里都又也就完全根本真的照相片圖图]*(?:哪有|哪[裡里]有|[沒没](?:有)?(?:看[到見见]|顯示|显示|收到|出[來来])|看不[到見见]|收不到|[圖图]呢|[圖图]片?在[哪那]|[請请你幫帮我再]*重[發发傳传貼贴])[照相片圖图一張张下給给我嘛啦嗎吗啊呀喔哦欸誒诶耶呢吧哇噢唷]*(?:[請请你可以能不幫帮我]*[重再][新來来]?[發发傳传貼贴寄][一張张下給给我嘛啦嗎吗吧]*)?$/;
  const shortPhoto=/^[那也我你再能可以有沒没不想要讓让請请先幫帮給给傳传發发來来張张個个一看下圖图片照相嗎吗嘛啊呀吧啦欸呢哦喔唄呗換换另多求次其他的]{1,24}$/;
  const generalPhoto=/^(?:[寶宝]{1,2}|怪[獸兽]|[獸兽]哥|阿信|信哥|[溫温]尚翊|[陳陈]信宏)?[那啊欸我你想要再也先讓让給给幫帮請请可以能不看一下來来發发傳传分享張张個个隨随便幾几日常生活的有沒没]*(?:照片|相片|[圖图]片|[張张][圖图照])(?:[給给]我(?:看看?)?)?[嗎吗嘛呀啊呢唄呗吧啦喔哦好不]*$/;
  function asksPhoto(text){
    const s=dialogue(text);
    if(/(?:想看|看看|看一下|看一眼|給我看|给我看|想瞧瞧)/.test(s)&&subjects.some(([,re])=>re.test(s)))return true;
    if(photoNudge.test(s)||missingPhoto.test(s)||/(?:想要看|能看看?|可以看|要看|可不可以看|想瞧瞧).{0,20}(?:你|琴|[貓猫]|早餐|吉他|照片|[圖图]|街景)/.test(s))return true;
    if(/(?:你家(?:的)?|你[養养]的)(?:[貓猫]咪?|喵喵?)呢|(?:想看|看看|看一下|[給给]我看).{0,18}(?:日常|穿搭|街景|甜[品點点]|[麵面]包|吐司|夜[遊游]|散心|玻璃罐|[雲云]海|小象|玩偶|耳[機机]|台北|臺北|101|[禮礼]物|玫瑰|[書书]|外套|玩具|[樂乐]高|[積积]木|[飛飞][機机])|(?:另|[換换])[一個个]?[張张]/.test(s))return true;
    return /[^依按遵護护光關关對对參参執执]照$|照片|相片|[圖图]片|自拍|[發发傳传給给看來来求曬晒貼贴秀拍寄分享].{0,15}(?:照(?!顧|顾|明)|[圖图張张])|(?:想看|看看|看一下|看一眼|[給给]我看|[讓让]我看).{0,24}(?:琴|吉他|[撥拨]片|[櫻樱]花|散步|[煮做]飯|做饭|下[廚厨]|生[蠔蚝]|海[鮮鲜]|盆栽|你的[樣样]子|咖啡|火[鍋锅]|早餐|水果|超市|[雞鸡]湯|手指|羽[絨绒]服|桌|[手指]|[麵面]條|月亮|月牙|夕[陽阳]|晚霞|日落|路[燈灯]|天空|[雲云]|[麵面][線线]|[貓猫]|[練练][團团]|效果器|海[邊边]|彩虹|雪|夜景|你吃[麵面]|[塗涂][鴉鸦]|[畫画]|香蕉|你[寫写]字|你(?:呀|啦|本人|的[臉脸])?$)|再[來来給给發发傳传]?[個个一]?[張张]|[發发傳传]我看看|[給给]我看看|我想看看$/.test(s);
  }
  const blockedMomentTopics=[
    /不要|不想看|不[用必需].{0,5}(?:照片|相片|[圖图])|不[發发傳传]照|不[許许][發发傳传]|[別别甭勿].{0,6}[傳传發发拍寄貼贴給给曬晒]|不[用必需].{0,4}[傳传發发拍寄貼贴給给]|拒[絕绝]|[沒没]興趣|[隱隐]私|[刪删]掉|我[來来想要]?[發发傳传寄貼贴拍][給给]?[你妳]|我[給给]你[發发傳传看]|我[來来要想][發发傳传貼贴寄].{0,8}(?:[張张]|照|[圖图])/,
    /[嬰婴][兒儿]|小[寶宝][寶宝]|[寶宝][寶宝]的照|小孩|女[兒儿]|[詠咏][詠咏]|亮晶晶|女生|女人|女孩|孩子|[兒儿]子|小朋友|小[寶宝]|[寶宝][寶宝]照|[親亲]子|老婆|太太|合照|合影|全家|家人|家屬|家属|一家人|跟她|[和跟與与](?:你|妳|我|朋友|同事|家人|他|她)|另一半|女友|女朋友/,
    /舞[台臺]|演唱[會会]|[後后][台臺]|[廣广]告|宣[傳传]|[視视][頻频]|影片|[錄录]影|歌[詞词]|[樂乐]譜|曲[譜谱]|[譜谱]子|月亮代表|吉他[譜谱手]|[鋼钢]琴|小提琴/,
    /[現现]拍|剛拍|刚拍|[直實实][播況况]|[滿满圓圆]月|月[圓圆]|月[蝕蚀餅饼]/,
    /[黑綠绿]色?(?:的|那把)?(?:吉他|琴)|(?:牛肉|泡|拉|拌|炸[醬酱]|排骨|凉|涼|乾|干)[麵面]/
  ];
  // Specific subjects take precedence over broader albums such as selfies.
  const subjects=[
    ["kittens",/四[只隻]小[貓猫]|粉[紅红色]?色?坐[墊垫]|[貓猫]咪?[擠挤]在一起/],
    ["shore",/海[邊边岸].{0,4}(?:剪影|夕[陽阳]|日落)|夕[陽阳]下的?剪影/],
    ["helmet",/安全帽|戴[著着]?[頭头]盔/],
    ["vase",/天堂[鳥鸟]|桌上的?花|花瓶[裡里]的?花|插花/],
    ["rock",/[搖摇][滾滚]手[勢势]|比[個个]?[搖摇][滾滚]|🤘/],
    ["mooncity",/高雄.{0,5}(?:月亮|月色|夜空|夜景)|月亮.{0,4}高雄/],
    ["train",/(?:[車车]站)?月[台臺]|[動动][車车]|和[諧谐][號号]|火[車车]站|列[車车]/],
    ["river",/(?:清晨的?)?河景|清晨的?河|河面|河[畔岸]/],
    ["smile",/(?:戴[著着]?)?眼[鏡镜](?:的?(?:自拍|照片|近照))?|托[著着]?下巴/],
    ["cases",/(?:吉他)?琴[箱盒]|吉他[箱盒]/],
    ["frog",/青蛙(?:玩偶|娃娃)?|夾娃娃|夹娃娃/],
    ["sofa",/[紅红]色?的?沙[發发]|坐沙[發发]/],
    ["bags",/[買买]完?菜|[提拎][著着]?[兩两]袋/],
    ["acoustic",/木吉他|民[謠谣]吉他|原[聲声]吉他/],
    ["plaza",/[廣广][場场]|一排旗[桿杆]/],
    ["eve",/除夕(?:自拍)?|年夜[飯饭]|[過过]年自拍/],
    ["tree",/新[綠绿]|[樹树]梢|[樹树]冠|[綠绿][葉叶]|一棵[樹树]/],
    ["bunny",/兔子(?:玩偶|娃娃)?|小兔|[圍围]巾兔/],
    ["trio",/三[個个隻只]小?(?:公仔|人偶|玩偶|小人)|尖帽[子公仔]*/],
    ["mixer",/混音[台臺]|[調调]音[台臺]|[錄录]音室.{0,5}公仔/],
    ["board",/小?黑板|粉[筆笔][畫画]/],
    ["mics",/[麥麦]克[風风]|[話话]筒|[收錄录]音[麥麦]/],
    ["chairs",/小?木椅|[兩两][張张]小?椅子/],
    ["plaid",/格(?:子|紋|纹)的?[襯衬]衫|格[子紋纹]衣|半[張张][臉脸]/],
    ["grassapple",/草地(?:上的?|的)?[蘋苹]果|手[上裡里中]的?[蘋苹]果|黑白.{0,4}[蘋苹]果/],
    ["yellowtee",/皮卡丘|[黃黄]色?的?t恤?|[黃黄]色上衣/],
    ["stoolseat",/黑[色的]?靴|黑[色的]?短靴|灰[牆墙]旁/],
    ["brickbridge",/[紅红]色?吊[橋桥]|[積积]木.{0,4}[橋桥]|[樂乐]高.{0,4}[橋桥]/],
    ["brickcity",/[積积]木.{0,4}(?:城市?|摩天[輪轮])|[樂乐]高.{0,4}城|摩天[輪轮]/],
    ["noodlepeek",/躲在.{0,5}[麵面][後后]|[麵面].{0,5}(?:一[隻只]眼|偷看)|筷子/]
  ];
  function namedSubject(actor,s){
    return subjects.find(([k,re])=>lookup(k,actor)&&re.test(s))?.[0];
  }
  function subjectKeyword(actor,text){
    const bare=dialogue(text).replace(/^你(?:的|家(?:的)?)?/,"");
    return subjects.some(([k,re])=>lookup(k,actor)&&re.exec(bare)?.[0]===bare);
  }
  function momentTopics(actor,s){
    const key=namedSubject(actor,s);
    if(key)return [key];
    const portrait=/你的日常|你[長长]什[麼么]樣|你[長长]什[麼么]样|自拍|[近舊旧]照|生活照|大[頭头]照|(?:看|想瞧|[曬晒])看?(?:你|[獸兽]哥|怪[獸兽]|阿信)(?:本人|的?[臉脸]|一眼|的[樣样]子)?[啦呀啊喔欸嘛嗎吗好不好]*$|(?:你|自己|本人|怪[獸兽]|阿信)的(?:照片|相片|[圖图])/.test(s);
    if(actor!=="monster"){
      if(/[錄录]音室|[錄录]音[設備设备]/.test(s))return ["mixer","mics","board"];
      if(/[蘋苹]果(?:照|$)/.test(s))return ["grassapple"];
      if(/[麵面][線线]|[豬猪][腳脚蹄]|[線线][麵面]/.test(s))return ["noodles"];
      if(/(?:[湯汤]|一碗|整碗|桌上(?:的)?|碗[裡里]的)[麵面](?!包|粉)|(?:好吃的|宵夜|晚餐|午餐|[飯饭]菜).{0,4}(?:照片|相片|[圖图])/.test(s))return ["bowl"];
      if(/吃[麵面].{0,5}(?:鬼[臉脸]|露[齒齿]|搞笑)|笑[得到]露[齒齿]/.test(s))return ["grin"];
      if(/[筷夾夹挑]子?.{0,5}[麵面](?!包|粉)/.test(s))return ["chopsticks","grin"];
      if(/[吃煮碗湯汤吸嗦][了個个一碗熱热點点]*[麵面](?!包|粉)|[麵面][食條条]|🍜/.test(s))return ["slurp","chopsticks","grin","bowl","noodlepeek"];
      if(/[畫画]([畫画貓猫]|一[隻只]?[貓猫]|的|稿)|[塗涂][鴉鸦]|手[繪绘]|[筆笔][記记]本|宵夜|夜宵|肚子[好很又有點点]*[餓饿]|[我好很超真][餓饿]/.test(s))return ["sketch"];
      if(/吐司|三明治|吃早餐/.test(s))return ["toast"];
      if(/咖啡[館廳馆厅]/.test(s))return ["table","dessert"];
      if(/咖啡|coffee|☕|[麵面]包|肉桂捲|肉桂卷/.test(s))return ["pastry"];
      if(/早[餐飯饭]|早午餐/.test(s))return ["toast","pastry"];
      if(/甜[品點点食]|下午茶|[點点]心/.test(s))return ["dessert","pastry"];
      if(/木桌|窗[邊边]的?桌/.test(s))return ["table","dessert"];
      if(/小象|大象/.test(s))return ["dumpling"];
      if(/玩偶|娃娃|[絨绒]毛|[淺浅][藍蓝]色?t/.test(s))return ["plush","bunny","trio","dumpling"];
      if(/[機机]器人|手[機机]架/.test(s))return ["robot"];
      if(/(?:[藍蓝紅红]色?的?|[電电])(?:那把)?(?:[電电]?吉他|琴)|效果器|[撥拨]片/.test(s))return [];
      if(/吉他|[練练彈弹]琴|guitar|🎸/.test(s))return ["yellow"];
      if(/打字[機机]|[貓猫][頭头][鷹鹰]|[書书]架/.test(s))return ["typewriter"];
      if(/[積积]木[車车]|模型[車车]|小[賽赛]?[車车]/.test(s))return ["car"];
      if(/[鐵铁]塔|[積积]木塔/.test(s))return ["tower"];
      if(/地球[儀仪]|[積积]木[地星]球/.test(s))return ["globe","typewriter"];
      if(/公仔/.test(s))return ["trio","mixer"];
      if(/[樂乐]高|[積积]木|lego/.test(s))return ["globe","brickcity","brickbridge","car","tower","typewriter"];
      if(/[書书]本|[看讀读本的]的?[書书]|[閱阅][讀读]|[諾诺][蘭兰]/.test(s))return ["book"];
      if(/[報报][紙纸]|耳[機机]/.test(s))return ["headphones"];
      if(/地[圖图]|[摺折][紙纸]/.test(s))return ["map"];
      if(/桌上|桌面|[書书]桌/.test(s))return ["typewriter","trio","brickcity","car","robot","dessert","plush"];
      if(/[倫伦]敦|大[笨本][鐘钟]|[鐘钟]塔/.test(s))return ["london"];
      if(/[機机][場场]|停[機机]坪/.test(s))return ["runway"];
      if(/舷窗|[機机]翼|[飛飞][機机].{0,4}窗/.test(s))return ["wing","runway"];
      if(/[飛飞][機机]|[飛飞]行|✈/.test(s))return ["plane","wing","runway"];
      if(/[雲云]海|金色的?[雲云]/.test(s))return ["suncloud","wing"];
      if(/玻璃罐|[燈灯]串|小[燈灯]泡/.test(s))return ["jar"];
      if(/玫瑰|[橘橙]色的?花|花[叢丛]|🌹/.test(s))return ["rose"];
      if(/棕[櫚榈]|[樹树]影/.test(s))return ["palm"];
      if(/夜[遊游]|夜[裡里間间]散步|晚上散步|路[燈灯]/.test(s))return ["nightwalk"];
      if(/散步|走一走|散心|遛[彎弯]/.test(s))return ["palm","waterside","nightwalk"];
      if(/[霧雾]|[雲云]中的?101/.test(s))return ["fog101"];
      if(/[臺台]北|101大[樓楼]|101照/.test(s))return ["street101","sun101","fog101","palm"];
      if(/街[景道角口]|城市風光|城市风光/.test(s))return ["street101","avenue","sun101","arch"];
      if(/雪山|山[頂顶峰]|倒影/.test(s))return ["summit","snowfield"];
      if(/北京.{0,4}雪/.test(s))return ["snowcity"];
      if(/下雪|雪[景地天花]|看雪|[積积]雪|寒流|❄|毛帽/.test(s))return ["snow","snowcity","snowfield","summit"];
      if(/窗[邊边台臺外]|夜景|[黃黄]色?(?:球|帆布)?鞋/.test(s))return ["window","arch"];
      if(/拱[形門门]窗/.test(s))return ["arch"];
      if(/月亮|月牙|[彎弯]月|新月|月色|🌙/.test(s))return ["crescent"];
      if(/夕[陽阳]|日落|落日|[黃黄]昏|晚霞|🌇|🌆/.test(s))return ["sunset","london"];
      if(/[清早]晨|清早|日出|晨光|朝霞/.test(s))return ["dawn","crescent","fog101"];
      if(/海[邊边景岸]|看海|湖[邊边]|水[邊边岸]|海[風风浪]|🌊/.test(s))return ["waterside"];
      if(/天空|藍天|蓝天|[雲云]朵/.test(s))return ["dawn","suncloud","sunset","plane"];
      if(/比[讚赞]|[豎竖]大拇指|起床照|👍/.test(s))return ["thumb"];
      if(/眼[鏡镜]/.test(s))return ["thumb","toast","snow"];
      if(/黑白照|黑白自拍|手[勢势]/.test(s))return ["mono"];
      if(/迷彩|秋天|秋[裝装]|外套/.test(s))return ["autumn"];
      if(/白色?[tＴ]|[舉举]手/.test(s))return ["mirror","window"];
      if(/穿搭|穿什[麽麼么]|穿的衣服/.test(s))return ["window","plaid","yellowtee","stoolseat","autumn","chair","glance"];
      if(/斜眼|偷瞄|眼神/.test(s))return ["glance"];
      if(/窩在椅子|窝在椅子|黑[色的]?[tＴ]恤/.test(s))return ["chair","glance"];
      if(/日常照|生活照|你的日常|(?:你|阿信)的照片/.test(s))return ["glance","plaid","yellowtee","brickcity","bunny","toast","plush","nightwalk","dumpling","mono","thumb","autumn","mirror","snow","chair","window","grin","yellow"];
      return portrait?["glance","plaid","yellowtee","eve","stoolseat","chair","snow","nightwalk","thumb","mono","plush","toast"]:[];
    }

    if(/[黃黄]色?(?:的|那把)?(?:吉他|琴)/.test(s))return [];
    if(/夜[景遊游]|夜[裡里間间]散步|夜探|[奧奥]克[蘭兰]夜/.test(s))return ["night"];
    if(/散步|走一走|[傍黃黄]晚散心|遛[彎弯]/.test(s))return ["walk","night","plaza"];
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
    if(/超市|挑水果|[買买]水果|水果[攤摊]|逛賣場/.test(s))return /挑水果/.test(s)?["fruit","market"]:["market","fruit","bags"];
    if(/[雞鸡][湯汤]|[煲熬燉炖煮顧顾][雞鸡]?[湯汤]/.test(s))return ["soup"];
    if(/黑[貓猫]/.test(s))return ["hide","cases","soup","stool","kibble"];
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
    if(/[貓猫]咪?|喵|肉[墊垫]|🐈|🐱/.test(s)&&!/[黑橘布]色?[貓猫]|[貓猫]耳|[貓猫]嘴|[貓猫]系|[貓猫]眼|[貓猫]砂/.test(s))return ["cats","lap","kittens","cases","nap","paw","kibble","score","soup","hide","floor","stool"];
    if(/[紅红]色?的?(?:那把)?(?:[電电]?吉他|琴)|[後后][來来]的我[們们]/.test(s))return ["red"];
    if(/[藍蓝]色?的?(?:那把)?(?:[電电]?吉他|琴)/.test(s))return ["blue"];
    if(/效果器|音箱|吉他[設设裝装][備备]|踏板/.test(s))return ["pedals"];
    if(/[練练][團团]室|排[練练]室|[臥卧]室改|以前.{0,6}[練练][團团]/.test(s))return ["room","pedals"];
    if(/伏案|[寫写]字|[書书]桌|[趴桌].{0,6}[寫写]|桌上的[紙纸]/.test(s))return ["write"];
    if(/海[邊边景岸]|大海|看海|海[風风浪]|海[邊边]照|🌊/.test(s))return ["sea","shore"];
    if(/彩虹|🌈/.test(s))return ["rainbow","airport"];
    if(/吉他|[練练彈弹]琴|[練练][團团]|guitar|🎸/.test(s))return ["blue","red","helmet","coffee","stool","score","acoustic","cases"];
    if(/藍色的天|蓝色的天|陰天|阴天|深藍的雲|深蓝的云|[兩两][棟栋]樓/.test(s))return ["dusk"];
    if(/月亮|月牙|[彎弯]月|新月|月色|🌙/.test(s))return ["moon"];
    if(/路[燈灯]|街[燈灯]/.test(s))return ["lamp","bridge"];
    if(/粉[紅红色]?(?:色)?(?:的)?(?:天空|[雲云]|晚霞)|[雲云]朵|彩[雲云]|火[燒烧][雲云]/.test(s))return ["cloud","lamp"];
    if(/金[黃黄]?色?的?(?:夕[陽阳]|日落)/.test(s))return ["gold"];
    if(/夕[陽阳]|日落|落日|[黃黄]昏|晚霞|🌇|🌆/.test(s))return ["bridge","lamp","cloud","gold","shore"];
    if(/天空|天[邊边上]的[雲云]|[看朵片][雲云]/.test(s))return ["cloud","lamp","bridge","dusk"];
    if(/高架[橋桥]/.test(s))return ["bridge"];
    if(/街景/.test(s))return ["dusk","bridge","lamp"];
    if(/你的日常|日常照|生活照|(?:你|怪[獸兽])的照片/.test(s))return ["closeup","smile","bags","cases","frog","shore","sofa","write","jacket","red","sea","banana","blue","pick","score","market","coffee","coat","walk","cook","plant","floor","shop","night","oyster","blossom"];
    return portrait?["closeup","smile","rock","frog","sofa","jacket"]:[];
  }
  const related=[
    ["slurp","chopsticks","grin","bowl","noodlepeek"],["cats","lap","kittens","cases","nap","paw","kibble","score","soup","hide","floor","stool"],["blue","red","helmet","coffee","stool","score","acoustic","cases"],
    ["bridge","lamp","cloud","dusk","gold","shore"],
    ["mixer","mics","board"],["sea","shore","river"],["moon","mooncity"],["vase","plant","blossom"],
    ["chairs","table","trio"],["tree","palm"],["train","airport","plaza"],
    ["glance","plaid","yellowtee","eve","stoolseat","chair","nightwalk","mono","mirror","thumb","autumn","plush","dumpling","toast"],
    ["snow","snowcity","summit","snowfield"],["toast","pastry","dessert"],["plush","bunny","trio","dumpling","robot"],
    ["sunset","london","dawn","suncloud","crescent"],["table","typewriter","car","robot","headphones","book","map"],
    ["street101","avenue","sun101","fog101","arch","palm"],["globe","brickcity","brickbridge","car","tower","typewriter"],
    ["wing","plane","runway"],["palm","waterside","nightwalk"],
    ["closeup","smile","rock","frog","sofa","jacket","write","sea","banana","pick","coat","coffee"],["market","fruit","bags"],["walk","night","plaza"],["rainbow","airport"],["shop","duck"]
  ];
  function choose(actor,text,history,year,proactive=false,now=Date.now(),random=Math.random,unavailable=null){
    if(!["monster","ashin","chen"].includes(actor))return "";
    const s=dialogue(text);
    const other=actor==="monster"?/阿信|陳信宏|陈信宏|ashin/:/怪[獸兽]|[溫温]尚翊|monster/;
    const blocked=value=>other.test(value)||blockedMomentTopics.some(re=>re.test(value.replace(/要不要/g,"要")));
    if(!s||blocked(compactMomentText(text))||!Number.isFinite(+year)||+year<1992)return "";
    const asking=!proactive&&(asksPhoto(s)||/(?:想看|看看|看一下|[給给]我看)/.test(s));
    const rows=(history||[]).filter(m=>m&&m.deliveryStatus!=="failed"&&!m.proactiveTest);
    let topics=momentTopics(actor,s);
    const eligible=k=>!unavailable?.has(k)&&Number(lookup(k,actor)?.date.slice(0,4))<=+year;
    // Only continue an immediately relevant user turn. Multiple assistant bubbles
    // are one reply. Do not infer topics from imagined details in generated text.
    if(!topics.length&&asking&&(shortPhoto.test(s)||missingPhoto.test(s)||photoNudge.test(s)||generalPhoto.test(s))){
      const retry=missingPhoto.test(s)||photoNudge.test(s);
      let i=rows.length-1;
      if(rows[i]?.role==="user"&&dialogue(rows[i].content)===s)i--;
      for(const end=Math.max(0,i-11);i>=end;i--){
        const m=rows[i],prior=dialogue(m.content);
        if(!(Number(m.time)>=now-15*60000))break;
        if(m.role==="assistant"){
          if(!lookup(m.momentKey,actor))continue;
          if(retry&&eligible(m.momentKey))return m.momentKey;
          topics=related.find(items=>items.includes(m.momentKey))||[];
          break;
        }
        if(m.role!=="user"||blocked(prior))return "";
        if(photoNudge.test(prior)||missingPhoto.test(prior))continue;
        topics=momentTopics(actor,prior);
        if(topics.length){
          if(retry&&!asksPhoto(prior))return "";
          break;
        }
        if(generalPhoto.test(prior)&&/(?:想看|[發发傳传]一?[張张])/.test(prior)){
          topics=momentTopics(actor,"你的照片");
          break;
        }
        if(generalPhoto.test(prior)||shortPhoto.test(prior)&&asksPhoto(prior))continue;
        // Never fall back to a portrait after an unmatched request for another subject.
        if(asksPhoto(prior))return "";
        break;
      }
      if(!topics.length&&!retry&&generalPhoto.test(s)&&!/[再另換换]/.test(s)){
        topics=momentTopics(actor,"你的照片");
      }
    }
    if(!topics.length)return "";
    const used=new Set();
    let latest=0;
    for(const m of rows)if(m.role==="assistant"&&m.momentKey){
      used.add(m.momentKey);
      latest=Math.max(latest,Number(m.time)||0);
    }
    if(!asking&&topics.some(k=>["slurp","chopsticks","grin","bowl","noodlepeek"].includes(k))&&
       rows.some(m=>["slurp","chopsticks","grin","bowl","noodlepeek"].includes(m.momentKey)&&now-m.time<86400000))return "";
    let key=topics.find(k=>!used.has(k)&&eligible(k));
    // Don't exhaust the selfie album forever. A fresh explicit request may
    // start a new rotation. A request for a different photo still cannot repeat.
    if(!key&&asking&&/自拍/.test(s)&&!/[再換换另]/.test(s)){
      key=rows.find(m=>m.role==="assistant"&&topics.includes(m.momentKey)&&eligible(m.momentKey))?.momentKey;
    }
    if(!key)return "";
    if(!asking&&((latest&&now-latest<(proactive?24:3)*3600000)||random()>=(proactive?0.3:0.4)))return "";
    return key;
  }
  function shouldAttach(key,reply){
    const s=compactMomentText(reply).replace(/有[沒没]有/g,"有");
    if(!s||!photos.has(key))return false;
    // Negations such as "今天沒練", "有沒有" and "沒看到嗎" are compatible
    // with an archived picture. Reject an actual refusal or a false source claim.
    if(/(?:[沒没]有?|找不到|找不[著着]|[沒没]存|[沒没]留)(?:那[張张]|[這这]種|任何|那[個个]|[這这]類|可[以發发傳传]*)?(?:[照相]片|[圖图]片?)|(?:不太?想|不能|不方便|[無无]法|[沒没][辦办]法|不[會会]再?)(?:給妳|给你|再)?[傳传發发貼贴寄給给秀]|[傳传發发寄貼贴]不了|不[傳传發发給给](?:[照相片圖图了你妳啦]|$)|(?:下次|改天|晚[點点]|之[後后])再?(?:[給给][你妳]看|[傳传發发貼贴])|[別别]看$|[剛刚現现新][剛刚在才]?(?:隨手|随手|才|[幫帮]你)?拍|今天拍|我拍的|我(?:自己|之前)拍|https?:/.test(s))return false;
    if(key==="blue"&&/[紅红黑木黃黄綠绿]色?(?:的|那把)?(?:吉他|琴)|舞[台臺]|[鋼钢]琴/.test(s))return false;
    if(key==="red"&&/[藍蓝黑木黃黄綠绿]色?(?:的|那把)?(?:吉他|琴)/.test(s))return false;
    if(key==="yellow"&&/[紅红藍蓝黑綠绿]色?的?(?:吉他|琴)|[電电]吉他/.test(s))return false;
    if((key==="moon"||key==="crescent")&&/[滿满圓圆]月|月[圓圆]|[圓圆]的/.test(s))return false;
    if(["noodles","bowl","slurp","chopsticks","grin","noodlepeek"].includes(key)&&/(?:牛肉|泡|拉|拌|炸[醬酱]|排骨|凉|涼|乾|干)[麵面]/.test(s))return false;
    return true;
  }
  function replyText(actor,key,text,story=false){
    if(!key||!text||story)return text;
    if(lookup(key,actor)&&/等我找[個个]?光|只[丟丢傳传發发]了?[個个]?相[機机](?:符[號号]|[圖图]示)|^[📸📷\s]+$/u.test(text)){
      return actor==="monster"?"先給妳看之前這張啦。":"相簿裡翻到的，這張可以嗎？";
    }
    const s=dialogue(text);
    if(key==="none"&&/(?:[已經经剛刚才我再又現现在]+[傳传發发貼贴](?:了|過去|过去|給|给|另|一|張|张)|[這这那另][一]?[張张](?:是|就|總|总|有|看|收|應|应)|[傳传發发]好了|[圖图]片?在[上下]面|[\[【（(](?:照片|圖片|图片)[\]】）)])/.test(s)){
      return actor==="monster"?"欸，這次沒找到合適的照片耶。":"翻了一下，這次沒找到可以給妳看的照片。";
    }
    if(actor==="monster"&&["cats","lap","kittens","cases","nap","kibble","paw","score","hide","soup","stool","floor"].includes(key)&&
       /我(?:家)?(?:哪有|[沒没]有?|從來沒|从来没|不)[養养][過过]?[貓猫]/.test(s)){
      return "翻到一張以前的，妳看牠"+(key==="cats"?"們睡成這樣。":"。");
    }
    return text;
  }

  globalThis.LineMoments=Object.freeze({choose,asksPhoto,subjectKeyword,shouldAttach,replyText,lookup,prompt,enabled,storyYear,daily});
})();
