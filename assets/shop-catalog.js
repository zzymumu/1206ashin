// Keep the original product IDs so old LINE cards, orders and carts still resolve.
(() => {
  "use strict";
  const tiles = ["shelf-8","shelf-9","shelf-10","shelf-11","shelf-12","shelf-13","goods-2","goods-4","goods-5","goods-9","goods-11","goods-13","goods-14","goods-15","goods-16","goods-17"];
  const original = {
    "shelf-tote":"托特包 帆布包 通勤包 tote bag","shelf-laptop-bag":"筆電包 通勤包 laptop bag",
    "shelf-clear-case":"iphone 透明殼 phone case","shelf-black-case":"iphone 黑色手機殼 phone case",
    "shelf-cardigan":"開衫 外套 針織衫 毛衣 cardigan","shelf-lip-gloss":"口紅 唇彩 唇膏 lipstick lip gloss",
    "shelf-mug":"杯子 水杯 咖啡杯 mug","shelf-hoops":"耳飾 耳釘 earrings",
    "shelf-8":"手機掛繩 iphone phone case","shelf-9":"月牙包 斜背包 斜挎包 shoulder bag",
    "shelf-10":"短袖 T恤 t-shirt tshirt","shelf-11":"寢具 枕頭 pillowcase","shelf-12":"健身 yoga mat",
    "shelf-13":"本子 手帳 notebook","goods-0":"藍牙耳機 無線藍牙耳機 藍芽耳機 入耳式 earbuds earphones bluetooth",
    "goods-1":"電腦鍵盤 mechanical keyboard","goods-2":"數據線 傳輸線 usb type c cable","goods-3":"雨傘 陽傘 umbrella",
    "goods-4":"行李箱 packing cubes","goods-5":"行李牌 luggage tag","goods-6":"保溫杯 水壺 bottle",
    "goods-7":"健身 yoga block","goods-8":"鴨舌帽 帽子 cap","goods-9":"有氧 跳绳 jump rope",
    "goods-10":"蠟燭 香薰 candle","goods-11":"香薰 diffuser","goods-12":"文具盒 pencil case",
    "goods-13":"便利貼 標籤 sticky notes","goods-14":"手帳 筆記本 binder","goods-15":"貓咪玩具 cat scratcher",
    "goods-16":"狗狗玩具 pet toy","goods-17":"貓碗 狗碗 飯碗 pet bowl"
  };
  // Grid position, department, title, SGD, CNY, variants, description, search aliases.
  const additions = [
    [16,"鞋靴","奶油色蝴蝶結芭蕾平底鞋",24,99,"35|36|37|38|39","柔軟鞋口，鞋頭綁了細細的小蝴蝶結","女鞋 娃娃鞋 ballet flats"],
    [17,"鞋靴","復古灰白拼接慢跑鞋",43,168,"36|37|38|39|40|41|42","網布鞋面搭配麂皮拼接，橡膠大底","運動鞋 球鞋 老爹鞋 跑步鞋 sneakers running shoes"],
    [18,"鞋靴","焦糖棕軟皮樂福鞋",39,158,"36|37|38|39|40","圓頭低跟，柔軟內裡","皮鞋 loafers"],
    [19,"鞋靴","鼠尾草綠一腳蹬防水拖鞋",11.9,39,"S|M|L","一體成形，雨天出門也方便","涼鞋 洞洞鞋 clogs slippers"],
    [20,"包包","櫻桃紅復古腋下包",28.9,119,"櫻桃紅|可可棕","小巧弧形包身，短背帶可肩背","紅色 包包 手提包 女包 單肩包 shoulder bag"],
    [21,"飾品","立體小愛心銀色鎖骨鍊",15,58,"40 cm|45 cm","小愛心墜飾，附延長鍊","項鍊 項鏈 銀飾 necklace"],
    [22,"飾品","蜜桃粉緞面蝴蝶結髮夾",4.9,15,"粉色|奶白色","細緞帶垂墜，背面為彈簧夾","頭飾 髮飾 hair clip"],
    [23,"飾品","茶色復古大框太陽眼鏡",14,52,"茶棕|墨黑","輕巧鏡框，附絨布收納袋","墨鏡 sunglasses"],
    [24,"飾品","櫻花粉細錶帶石英手錶",36,138,"玫瑰金|銀色","小圓錶面與可調式皮革錶帶","腕錶 手表 watch"],
    [25,"影音","奶白色無線降噪耳罩式耳機",79.9,329,"霧白|石墨黑","包耳軟墊與可調頭帶，支援藍牙與有線模式","藍牙耳機 藍芽耳機 耳麥 頭戴式耳機 headphones bluetooth"],
    [26,"相機","櫻花粉底片拍立得相機",105,499,"櫻花粉|牛奶白","一按快門就能拿到相片，附手腕帶","拍立得 即可拍 instant camera"],
    [27,"影音","晴天之後・獨立樂團黑膠唱片",35,148,"標準黑膠|透明藍膠","12 吋雙面唱片，附寫真歌詞冊","專輯 音樂 唱片 vinyl album"],
    [28,"影音","原木色民謠木吉他",99,399,"38 吋|41 吋","雲杉面板，附琴袋與彈片","樂器 吉他 guitar"],
    [29,"追星","星球變色演唱會應援棒",19.9,69,"星空藍|櫻花粉","透明星星燈罩，手動切換燈色，附掛繩","螢光棒 熒光棒 手燈 演唱會 周邊 lightstick"],
    [30,"玩具","奶油白垂耳兔絨毛娃娃",18,65,"25 cm|35 cm","蓬鬆長耳朵和短短的小尾巴","兔子 毛絨玩具 抱枕 玩偶 bunny plush"],
    [31,"玩具","藍圍巾泰迪熊玩偶",22,86,"小熊|附禮盒","柔軟捲毛，針織圍巾可拆下","小熊 熊熊 絨毛娃娃 公仔 teddy bear"],
    [32,"玩具","橘貓日常迷你桌上公仔",8.9,29,"抬頭款|趴睡款","圓滾滾的小橘貓，擺在鍵盤旁剛剛好","貓咪 模型 手辦 擺件 cat figure"],
    [33,"追星","星空亮片活頁小卡冊",9.9,35,"單格|雙格","附 20 張透明內頁，能收演唱會的紀念小卡","追星 卡冊 卡套 拍立得 周邊 photocard binder"],
    [34,"追星","粉色透明視窗痛包吊飾",7.8,26,"粉色|水藍","可放迷你娃娃或照片，附毛球掛環","追星 小卡套 吊墜 吊飾 娃包 周邊 keychain"],
    [35,"女裝","法式泡泡袖蕾絲連身裙",34.9,129,"S|M|L|XL","方領棉質洋裝，裙襬拼接細緻蕾絲","裙子 夏天 連衣裙 白裙 白色 dress"],
    [36,"女裝","水洗藍高腰直筒牛仔褲",28,115,"XS|S|M|L|XL","直筒版型，前後口袋都能用","長褲 褲子 jeans"],
    [37,"女裝","櫻花粉圓領針織毛衣",23.9,89,"S|M|L","落肩寬鬆剪裁，袖口羅紋收邊","針織衫 粉色 上衣 sweater"],
    [38,"男裝","燕麥色厚磅連帽上衣",26,99,"S|M|L|XL|XXL","中性寬版，前面有大口袋","帽T 衛衣 帽衫 情侶裝 hoodie"],
    [39,"鞋靴","復古綠條紋中筒棉襪",5.9,19,"22–25 cm|25–28 cm","白色羅紋襪身，三雙一組","襪子 運動襪 socks"],
    [40,"美妝","蜜桃花瓣柔霧腮紅",12.9,49,"蜜桃粉|柔杏色","細緻霧面粉質，掀蓋附鏡子","彩妝 胭脂 blush"],
    [41,"香氛","雨後藍風鈴淡香水",39.9,168,"30 mL|50 mL","前調是柑橘，尾韻留一點白麝香","香水 禮物 perfume fragrance"],
    [42,"美妝","玫瑰保濕水凝霜",19.9,79,"清爽型|滋潤型","淡淡玫瑰香的乳霜，50 mL","保養品 護膚 面霜 乳液 moisturizer"],
    [43,"美妝","奶霧藍柔毛化妝刷具組",13.5,46,"五支組|附收納包","含蜜粉、腮紅與眼影刷","彩妝刷 美妝工具 makeup brushes"],
    [44,"美妝","透亮櫻桃紅指甲油",6.5,22,"櫻桃紅|葡萄紫","水亮果凍色澤，扁平刷頭","美甲 nail polish"],
    [45,"相機","復古銀隨身數位相機",149,599,"單機|附記憶卡","內建閃光燈，附充電線與手腕繩","數碼相機 CCD 攝影 digital camera"],
    [46,"相機","口袋相片印表機",69,289,"白色|粉色","手機連線列印，隨盒附十張相紙","相片打印機 照片 printer"],
    [47,"影音","戶外迷你藍牙喇叭",29.9,119,"黑色|湖水藍","圓筒機身與編織網罩，附充電線","音響 音箱 藍芽喇叭 speaker"],
    [48,"手機配件","薰衣草紫自帶線行動電源",22.9,89,"USB-C|Lightning","小巧機身，內建短線與電量指示燈","充電寶 手機充電 power bank"],
    [49,"飾品","櫻花流蘇隨身摺扇",6,23,"櫻花粉|月白","竹製扇骨，附流蘇與布套","扇子 fan"],
    [50,"零食","奶油曲奇餅乾禮盒",14.9,59,"原味|伯爵茶","鐵盒分裝，兩種口味可選","食品 伴手禮 cookies"],
    [51,"零食","整顆凍乾草莓脆",4.5,16,"小袋|分享包","酸酸甜甜的草莓乾，配優格剛剛好","食品 水果乾 strawberry"],
    [52,"零食","開心果夾心巧克力",9.8,36,"牛奶|黑巧克力","巧克力外殼包著整顆開心果","食品 甜食 禮物 chocolate"],
    [53,"茶咖啡","日式抹茶粉",18,68,"30 g|50 g","適合茶筅沖泡或調成抹茶拿鐵","茶葉 綠茶 matcha tea"],
    [54,"茶咖啡","玻璃手沖咖啡壺組",21,85,"300 mL|600 mL","錐形濾杯附玻璃分享壺","咖啡器具 coffee filter"],
    [55,"家電","鼠尾草綠細口快煮壺",39,149,"0.8 L|1 L","細口壺嘴，適合手沖咖啡","熱水壺 電水壺 kettle"],
    [56,"家電","奶油白迷你氣炸鍋",59,229,"2 L|3 L","旋鈕計時，炸籃可拆洗","小家電 空氣炸鍋 air fryer"],
    [57,"家電","晴空藍雙人電子鍋",35,139,"一人份|兩人份","圓弧小鍋身，附飯匙量杯","電鍋 電飯煲 電飯鍋 rice cooker"],
    [58,"家電","復古雙槽烤麵包機",32,119,"奶白|霧綠","六段烘烤，底部有集屑盤","吐司機 toaster"],
    [59,"廚房","南瓜橘琺瑯鑄鐵鍋",55,229,"18 cm|22 cm","厚實雙耳燉鍋，附同色鍋蓋","廚具 鍋具 湯鍋 pot"],
    [60,"居家","琥珀色蘑菇床頭燈",24.9,88,"暖白光|三段調光","圓弧燈罩，睡前留一盞暖燈","小夜燈 台燈 桌燈 檯燈 lamp"],
    [61,"居家","鼠尾草綠格紋涼被",29,116,"單人|雙人","正反兩用，滾邊車縫","床包 寢具 被子 毛毯 blanket"],
    [62,"居家","原木拱形桌上化妝鏡",16,65,"小款|大款","木質底座，可調整鏡面角度","鏡子 mirror"],
    [63,"居家","手編藤織收納籃",12,49,"長方形|正方形","兩側預留提把，可放書或衣物","收納箱 收納盒 basket"],
    [64,"花禮","龜背芋室內盆栽",18,79,"水泥盆|陶盆","小型觀葉植物，含淺色花盆","綠植 花盆 植物 plant"],
    [65,"戶外","輕便雙層露營帳篷",89,349,"雙人|四人","透氣網窗，附營繩與收納袋","露營 野營 tent camping"],
    [66,"戶外","卡其色摺疊露營椅",31.9,119,"卡其|松綠","折疊椅架附杯架","露營 折疊椅 camping chair"],
    [67,"戶外","森林綠復古露營燈",19,69,"暖黃光|白光","提把可吊掛，旋鈕調整亮度","露營 野營 lantern"],
    [68,"旅行","霧霾藍輕量行李箱",69,269,"20 吋|24 吋|28 吋","四輪靜音設計，內層網袋分隔","登機箱 旅行箱 拉桿箱 suitcase luggage"],
    [69,"旅行","牛奶絨旅行頸枕",13,52,"杏色|灰色","前扣固定，外層布套可拆洗","U型枕 飛機枕 travel pillow"],
    [70,"寵物","貓咪多層貓跳台",56,228,"三層|四層","附小貓窩和麻繩抓柱","貓爬架 貓樹 cat tree"],
    [71,"寵物","小型犬透氣胸背帶",13.9,48,"XS|S|M","網布內襯，胸圍可調整","狗狗 牽繩 dog harness"],
    [72,"寵物","焦糖黃甜甜圈寵物窩",21,79,"40 cm|50 cm","毛絨環形靠墊，貓狗都能窩進去","狗窩 貓窩 寵物床 pet bed"],
    [73,"寵物","薄荷綠循環飲水機",29,109,"標準款|附備用濾芯","可拆洗水槽，附濾芯","貓咪 狗狗 自動飲水機 cat fountain"],
    [74,"寵物","紅蘿蔔藏食嗅聞玩具",6,23,"短款|長款","柔軟絨布，適合藏小零食","狗狗 貓咪 pet toy"],
    [75,"男裝","天空藍直條紋襯衫",24.9,99,"S|M|L|XL","落肩襯衫，可單穿或當薄外套","長袖 襯衣 上衣 shirt"],
    [76,"男裝","軍綠多口袋工裝長褲",29,119,"M|L|XL|XXL","寬直筒，雙側翻蓋大口袋","褲子 cargo pants"],
    [77,"男裝","純黑厚磅短袖 T 恤",14,59,"S|M|L|XL|XXL","寬版落肩，圓領羅紋包邊","中性 上衣 黑色 素T 情侶裝 t-shirt tshirt"],
    [78,"包包","海軍藍帆布後背包",27,108,"標準款|加大款","可放 A4 紙，前袋方便拿鑰匙","雙肩包 書包 通勤包 backpack"],
    [79,"包包","深咖啡色對折短夾",21,89,"深棕|黑色","六個卡槽，附鈔票夾層","錢包 皮夾 男包 禮物 wallet"],
    [80,"電腦","透明紫靜音無線滑鼠",13.9,55,"透明紫|透明藍","弧形外殼，附無線接收器","鼠標 電腦配件 mouse"],
    [81,"電腦","輕薄銀色筆記型電腦",819,3699,"13 吋|15 吋","16 GB 記憶體，搭配 512 GB SSD","筆電 筆記本電腦 laptop computer"],
    [82,"電腦","雙搖桿藍牙遊戲手把",29,109,"白色|黑色","可連接電腦或平板，附充電線","遊戲機 手柄 電競 gamepad controller"],
    [83,"電腦","繪圖螢幕與感壓筆組",219,899,"11 吋|13 吋","霧面螢幕，附觸控筆與折疊保護套","數位板 平板電腦 drawing tablet"],
    [84,"手機配件","桌上可折疊手機支架",6.9,22,"象牙白|黑色","底座有止滑墊，充電孔保留走線空間","手機架 phone stand"],
    [85,"文具","小花格紋和紙膠帶",4.9,18,"暖色組|冷色組","三卷一組，適合拼貼手帳","貼紙 手帳 washi tape"],
    [86,"文具","馬卡龍色中性筆套組",5.9,21,"黑芯|彩色芯","五色筆桿，0.5 mm 筆尖","原子筆 水筆 文具 pens"],
    [87,"文具","旅行固體水彩顏料",12,42,"12 色|24 色","金屬盒蓋可作調色盤，附畫筆","美術 畫具 watercolor"],
    [88,"玩具","山間湖畔風景拼圖",16,65,"500 片|1000 片","盒內附完整風景參考圖","桌遊 puzzle"],
    [89,"玩具","原木彩色積木組",19,79,"基本組|城市組","多種幾何形狀和淡彩配色","木頭玩具 blocks"],
    [90,"花禮","粉色鬱金香生日花束",32,139,"六枝|十枝","牛皮紙包裝，附空白小卡","鮮花 花束 約會 情人節 禮物 flowers tulips"],
    [91,"花禮","深紅玫瑰緞帶花盒",39,169,"紅玫瑰|粉玫瑰","九朵玫瑰搭配滿天星，附手提袋","鮮花 生日 情人節 禮物 flowers roses"],
    [92,"飾品","珍珠金珠細手鍊",15,55,"15 cm|17 cm","小珍珠間隔金色圓珠，可延長","手鏈 手環 禮物 bracelet"],
    [93,"飾品","簡約銀色素面情侶對戒",29.9,129,"細版一對|寬版一對","開口式戒圍可微調，附雙人戒盒","戒指 情人節 禮物 rings"],
    [94,"文具","復古綁帶旅行手帳本",15,59,"空白|方格|橫線","焦糖色封皮，可替換內頁","手賬 日記本 筆記本 diary journal"],
    [95,"鞋靴","米白高筒帆布鞋",32,129,"35|36|37|38|39|40|41|42","奶茶色鞋面搭配白色鞋帶","球鞋 小白鞋 運動鞋 sneakers"],
    [96,"運動","輕量羽球拍入門組",23,89,"單拍|雙拍","附羽球和拍套","羽毛球拍 badminton"],
    [97,"運動","湖水綠防滑瑜伽球",15,59,"55 cm|65 cm","附打氣筒，表面有止滑紋路","健身球 皮拉提斯 yoga ball"],
    [98,"運動","粉色包膠小啞鈴一對",12.9,45,"1 kg|2 kg","霧面握把，兩支一組","健身 重訓 dumbbells"],
    [99,"運動","香芋紫雙排輪溜冰鞋",49,199,"36|37|38|39|40","高筒綁帶設計，前端有煞車塊","輪滑 滑輪鞋 roller skates"]
  ];
  const departments = {
    女裝:35,男裝:75,美妝:40,包包:20,鞋靴:17,飾品:21,追星:29,玩具:31,手機配件:0,電腦:81,相機:26,影音:25,
    香氛:41,居家:60,家電:56,廚房:59,零食:52,茶咖啡:54,文具:86,花禮:90,運動:96,戶外:65,旅行:68,寵物:70
  };
  const vendors = ["小島衣櫥","北岸製衣","桃子美妝","南風製包所","步步鞋店","日光飾品","第一排應援社","抱抱玩具店","果果配件","亮點電腦","日和照相館","星期五音樂行","氣味選室","好日家居","白屋電器","小廚房","零食研究所","小巷茶咖啡","慢寫文具","花房日記","起跑線運動","山林野營","沿途旅行","毛球小舖"];
  const aliases = {女裝:"穿搭 衣服 服飾",男裝:"穿搭 服飾 衣服",鞋靴:"鞋子",手機配件:"3c 數碼",影音:"音樂 數碼 3c",電腦:"數碼 3c",相機:"攝影 數碼 3c",花禮:"送禮",美妝:"彩妝",居家:"家居",包包:"箱包",旅行:"旅遊",零食:"食品",玩具:"禮物",飾品:"首飾 配飾",寵物:"毛孩"};
  // Search-only character pairs derived from the project's OpenCC dictionary (Apache-2.0).
  const toCN = Object.fromEntries("來来 侶侣 個个 側侧 傘伞 備备 傳传 價价 儀仪 優优 儲储 兒儿 內内 兩两 冊册 凍冻 別别 剛刚 劑剂 動动 務务 區区 參参 啞哑 單单 噴喷 國国 圍围 圓圆 圖图 團团 場场 塊块 塗涂 塵尘 墊垫 墜坠 壓压 壺壶 夠够 夢梦 夾夹 妝妆 嬰婴 學学 寢寝 實实 寫写 寬宽 寵宠 寶宝 專专 對对 層层 屬属 島岛 帳帐 帶带 幣币 幫帮 幾几 廚厨 廠厂 張张 彈弹 彎弯 後后 復复 愛爱 態态 憶忆 應应 懶懒 戲戏 戶户 掃扫 掛挂 揚扬 換换 搖摇 撲扑 擊击 據据 擴扩 擺摆 攜携 攝摄 攤摊 攪搅 數数 時时 曬晒 書书 會会 條条 樂乐 標标 樹树 機机 橫横 櫃柜 櫥橱 櫻樱 歲岁 殼壳 氣气 涼凉 淺浅 湯汤 準准 溫温 滾滚 滿满 潔洁 潤润 澤泽 濕湿 濾滤 灣湾 無无 熒荧 熱热 燈灯 燉炖 燒烧 營营 燭烛 爐炉 牆墙 牽牵 狀状 獨独 現现 琺珐 環环 畫画 異异 當当 疊叠 發发 盞盏 盤盘 矽硅 碼码 禮礼 種种 積积 窩窝 競竞 筆笔 節节 簡简 籃篮 籤签 紀纪 約约 紅红 紋纹 納纳 純纯 紙纸 細细 組组 結结 絕绝 絨绒 絲丝 綁绑 綠绿 網网 綿绵 線缐 緞缎 編编 練练 緻致 縫缝 織织 繡绣 繩绳 繪绘 續续 纖纤 羅罗 聞闻 聲声 聽听 脫脱 腦脑 腳脚 膚肤 膠胶 臥卧 臺台 與与 舊旧 艦舰 萬万 葉叶 蓋盖 藍蓝 藝艺 藥药 蘇苏 蘋苹 蘭兰 蘿萝 號号 螢荧 蠟蜡 術术 衛卫 裝装 裡里 褲裤 襪袜 襬䙓 襯衬 視视 觀观 觸触 計计 訊讯 訓训 記记 設设 詞词 話话 誕诞 調调 謠谣 護护 變变 讓让 貓猫 貝贝 貴贵 貼贴 賣卖 質质 賬𧹔 購购 車车 軍军 軟软 軸轴 輕轻 輪轮 輯辑 輸输 轉转 辦办 連连 進进 遊游 運运 適适 選选 還还 邊边 釘钉 針针 釣钓 鈔钞 鈕钮 鈴铃 鉛铅 銀银 銅铜 鋼钢 錄录 錐锥 錢钱 錶表 鍊链 鍋锅 鍵键 鎖锁 鏈链 鏡镜 鐵铁 鑄铸 鑰钥 鑽钻 長长 門门 閃闪 開𫔭 閒𫔮 間间 關关 陽阳 階阶 隨随 險险 隻只 雙双 雜杂 雞鸡 雲云 電电 霧雾 靜静 韻韵 響响 頁页 頂顶 項项 須须 預预 領领 頭头 頸颈 顆颗 顏颜 風风 飛飞 飯饭 飲饮 飾饰 餅饼 養养 館馆 馬马 體体 髮发 鬱郁 鮮鲜 鳥鸟 鴨鸭 麗丽 麥麦 麵面 黃黄 點点 龍龙 龜龟".split(" ").map(pair=>[...pair]));
  const simplify = text => [...String(text).normalize("NFKC")].map(c=>toCN[c]||c).join("");
  const fold = text => simplify(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"");
  const terms = {手机壳:"phone case",耳机:"earphones",无线耳机:"wireless earbuds",蓝牙耳机:"bluetooth earphones",耳罩式耳机:"headphones",充电宝:"power bank",行动电源:"power bank",手机:"phone",口红:"lipstick",唇釉:"lip gloss",香水:"perfume",包包:"bag",托特包:"tote bag",帆布包:"canvas bag",包:"bag",相机:"camera",拍立得:"instant camera",键盘:"keyboard",机械键盘:"mechanical keyboard",水杯:"cup",毛绒玩具:"plush",公仔:"plush",娃娃:"plush",小卡册:"photocard binder",手表:"watch",洋装:"dress",连衣裙:"dress",裙子:"dress",女装:"dress",鞋子:"shoes",球鞋:"sneakers",运动鞋:"sneakers",吉他:"guitar",应援棒:"lightstick",巧克力:"chocolate",行李箱:"luggage",猫粮:"cat food",猫砂:"cat litter",电脑:"laptop",项链:"necklace",戒指:"ring",连身裙:"dress",手机支架:"phone stand",毛衣:"sweater",背包:"backpack",蓝牙音箱:"bluetooth speaker"};
  function platformQuery(id,q) {
    const s=simplify(q).trim();
    if(id==="taobao") return s.replace(/连身裙|洋装/g,"连衣裙").replace(/行动电源/g,"充电宝").replace(/滑鼠/g,"鼠标");
    return terms[fold(q)] || s.replace(/手机壳|蓝牙耳机|耳机|充电宝|键盘|香水|相机|吉他|球鞋|项链/g,m=>" "+terms[m]+" ").trim().replace(/\s+/g," ");
  }
  function match(items,q) {
    const tokens=q.trim().replace(/stay[\s-]*real|阿信的?潮牌/gi," STAYREAL ").trim().split(/[\s，,]+/).map(fold).filter(Boolean);
    if(!tokens.length) return q.trim()?[]:items.slice();
    return items.map(p=>{
      const title=fold(p.name), blob=fold([p.name,p.category,aliases[p.category],p.keywords,p.storeName,p.desc,...p.variants||[]].filter(Boolean).join(" "));
      const score=tokens.reduce((n,t)=>n+(title===t?20:title.includes(t)?6:blob.includes(t)?1:-1000),0);
      return {p,score};
    }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.p);
  }
  function init(cfg) {
    if(cfg.shopReady) return;
    cfg.shopReady=true;
    const sg=cfg.currency==="SGD";
    cfg.categories=["全部",...Object.keys(departments)];
    for(const p of cfg.products) {
      const n=tiles.indexOf(p.id);
      if(n>=0) p.tile=n;
      p.keywords=original[p.id]||"";
      if(["服飾","穿搭"].includes(p.category))p.category="女裝";
      if(p.category==="箱包")p.category="包包";
      if(p.category==="家居")p.category="居家";
      if(p.category==="數碼")p.category="手機配件";
      if(p.id==="goods-1")p.category="電腦";
      if(p.id==="goods-0")p.category="影音";
      if(p.id==="shelf-mug")p.category="廚房";
    }
    for(const [tile,category,name,dollar,yuan,specs,desc,keywords] of additions) {
      cfg.products.push({id:"goods-new-"+tile,gameItem:true,tile,name,category,price:sg?dollar:yuan,
        currency:cfg.currency,variants:specs.split("|"),desc,keywords});
    }
    cfg.products.forEach((p,i)=>{
      const index=cfg.categories.indexOf(p.category)-1;
      p.storeName=vendors[index]+(sg?" SG":"旗艦店");
      const rank=(i*3779+(sg?57:1939))%9377;
      p.sold=rank+25;
      p.stars=(4.6+rank%5/10).toFixed(1);
    });
  }
  function sprite(item) {
    const n=item?.tile??tiles.indexOf(item?.id);
    if(!Number.isInteger(n)||n<0||n>99)return "";
    const x=n%5,y=Math.floor(n%25/5);
    return '<span class="rs-tile" aria-hidden="true"><i style="background-image:url(assets/market/selection-'+Math.floor(n/25)+'.webp);background-position:'+x*25+'% '+y*25+'%"></i></span>';
  }
  window.PhoneGoods={init,departments,match,sprite,platformQuery};
})();

(() => {
  // Published product references. Availability and prices are deliberately not stored.
  const listed={
    shopee:[
      ["193456866/51656183826","UGREEN HiTune 入耳式有線耳機","earphones earbuds headphones 耳機"],
      ["1807820237/48969999831","Aizoypro 3.5 mm 有線耳機","earphones headphones 耳機"],
      ["1563224489/45663968530","TOZO NC9 無線降噪藍牙耳機","耳機 bluetooth earbuds earphones headphones"],
      ["262807707/9338819034","Genesis iPhone 透明防摔手機殼","phone case 13 14 15 16 17 18"],
      ["75632239/3105691720","LionShield iPhone 手機殼","phone case 12 13 14 15 16 17 18"],
      ["220997827/22331398301","藍牙無線鍵盤 68／87／96 鍵","keyboard 電腦"],
      ["1599295548/53858737315","EWEADN V102 Air 98 鍵有線鍵盤","keyboard 電腦"],
      ["442800909/14603999270","Apple EarPods 線控耳機","earbuds headphones earphones 蘋果"],
      ["52377417/8618225113","Samsung Galaxy Buds 系列藍牙耳機","earbuds headphones earphones 三星 無線耳機"],
      ["83102532/51221827658","ALISONDZ 迷你貓咪布偶","plush toy cat 娃娃 玩具 玩偶 毛絨"],
      ["382718996/45872065503","可拆式圍巾水豚絨毛娃娃","plush capybara 玩具 玩偶 毛絨 布偶"]
    ],
    taobao:[
      ["607233480726","RK61 雙模藍牙機械鍵盤","keyboard 電腦"],
      ["567063690023","富勒 G900S RGB 機械鍵盤","keyboard 電腦"],
      ["657077300576","安全出口造型退格鍵帽","keyboard 機械鍵盤"],
      ["630482507754","Comma iPhone 12 透明硬殼","手機殼 phone case"],
      ["948287142291","iPhone 16／17 系列霧面磁吸手機殼","phone case"],
      ["738919542566","申本 MagSafe 柔盾 Pro 手機殼","iPhone 15 14 phone case"],
      ["908896574437","KASLEAD 蝴蝶結格紋洋裝","女裝 連身裙 連衣裙 裙子 dress"],
      ["560905706219","歪瓜刺繡蝴蝶結手提包","包包 女包 bag"],
      ["1085123693803","復古編織水桶托特包","包包 女包 bag"],
      ["723075342262","流蘇帆布托特包","包包 帆布包 手提包 女包 bag"],
      ["6552727257","小熊抽繩後背包","包包 帆布包 書包 雙肩包 backpack"],
      ["1099290266016","附彩色螢幕的入耳式藍牙耳機","耳機 無線耳機 earphones headphones"],
      ["854675416167","運動型真無線降噪藍牙耳機","耳機 無線耳機 earphones earbuds"],
      ["533691346280","LYNX 男士香氛 150 mL","香水 perfume"],
      ["1006422680436","YiLanSam 室內藤枝擴香","香水 香氛 diffuser"],
      ["912679973330","長條貓咪絨毛抱枕","娃娃 毛絨玩具 公仔 玩偶 plush"]
    ]
  };
  window.PhoneGoods.links=id=>listed[id].map(([key,name,keywords])=>({
    id:"ref-"+key.replace("/","-"),name,keywords,via:"reference",price:0,
    productUrl:(id==="shopee"?"https://shopee.sg/product/":"https://item.taobao.com/item.htm?id=")+key
  }));

})();
