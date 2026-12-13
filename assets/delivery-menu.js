/* Game menus. Each recipe has a photo, a TWD and a CNY price, a section and a preparation.
   Keep the original IDs so previously shared LINE cards and saved carts still resolve. */
(() => {
  'use strict';
  const recipes = Object.create(null);
  const groups = {
    morning:'早餐',main:'主餐',noodles:'麵食',rice:'飯食',side:'小菜',soup:'湯品',fried:'炸物',
    sweet:'甜點',drink:'飲料',tea:'原葉茶',milk:'鮮奶茶',fruit:'果茶',coffee:'咖啡',bread:'烘焙',
    hot:'鍋物',grill:'炭烤',snack:'小食',ice:'冰品',sushi:'壽司',salad:'沙拉'
  };
  // key, image (a dot uses the recipe key), two prices, section, preparation, title, description
  const data = `
egg-roll . 45 9 morning sauce 香煎蔥花蛋餅 蔥花蛋皮捲起切段，醬油膏另附
corn-roll egg-roll 55 12 morning sauce 玉米起司蛋餅 雙層起司包進甜玉米
tuna-roll egg-roll 65 14 morning sauce 鮪魚肉鬆蛋餅 鮪魚沙拉、海苔肉鬆和蛋
toast . 55 12 morning - 火腿蛋吐司 烤吐司夾火腿與煎蛋，對切裝袋
egg-toast toast 60 13 morning - 起司滑蛋三明治 切達起司搭配奶油滑蛋
soy . 25 5 drink warm 原味豆漿 非基改黃豆研磨，豆香濃郁
cake . 40 9 morning sauce 蘿蔔糕 煎到表面微酥，附蒜蓉醬
scallion . 50 10 morning spice 手抓蔥油餅 蔥香酥皮，趁熱撕著吃
rice-roll . 60 12 morning - 古早味飯糰 油條、肉鬆、酸菜與菜脯
egg-roll-rice rice-roll 70 15 morning - 荷包蛋飯糰 現煎荷包蛋、肉鬆、油條和菜脯
xiaolong . 105 19 snack - 鮮肉小籠包 八顆一籠，醋和薑絲另附
green . 35 8 tea pure 四季春青茶 淡淡梔子花香，入口回甘
oolong green 40 9 tea pure 焙香烏龍 炭焙茶香，尾韻微甜
jasmine green 40 9 tea pure 茉莉綠茶 茉莉窨香綠茶，清爽不澀
osmanthus lemon-tea 55 12 fruit cold 桂花檸檬烏龍 桂花蜜、鮮檸檬片和烏龍茶
black green 35 7 tea pure 熟成紅茶 帶麥芽甜香的熟成茶湯
red-green green 40 9 tea pure 春芽冷露 綠茶搭配手熬冬瓜露
milk-tea . 70 16 milk milk 黑糖珍珠鮮奶 黑糖珍珠搭配鮮奶
pearl milk-tea 65 15 milk milk 白玉歐蕾 紅茶歐蕾加白玉珍珠
roast milk-tea 65 15 milk milk 焙茶珍珠拿鐵 焙茶、鮮乳和黑糖珍珠
lemon-tea . 55 13 fruit cold 手切檸檬紅茶 手切黃檸檬拌入紅茶
classic lemon-tea 60 14 fruit cold 熟檸紅茶 熟成紅茶加現榨檸檬汁
passion . 75 17 fruit cold 百香雙果青茶 百香果、鮮橙與青茶
berry . 90 20 milk cold 草莓鮮奶 鮮草莓果泥與冰鮮乳
matcha . 95 21 milk warm 抹茶鮮奶 石磨抹茶和鮮奶分層
taro . 75 17 milk milk 芋泥波波鮮奶 手搗芋泥加小芋圓
americano . 60 14 coffee coffee 美式咖啡 深焙濃縮，帶堅果香
latte . 85 20 coffee coffee 熱拿鐵 濃縮咖啡加入蒸熱鮮奶
oat latte 95 22 coffee coffee 燕麥奶咖啡 燕麥奶取代鮮奶，口感綿滑
cappuccino . 95 20 coffee - 卡布奇諾 雙份濃縮、熱牛奶和厚奶泡
iced-latte . 105 23 coffee cold 香草冰拿鐵 香草糖漿加鮮乳與冰塊
soda . 65 12 drink cold 檸檬氣泡飲 新鮮檸檬與細緻氣泡
melon . 55 10 drink cold 現打西瓜汁 新鮮西瓜現切現打
waffle . 125 25 sweet - 奶油蜂蜜鬆餅 鬆餅現烤，蜂蜜分裝
flan . 60 12 sweet - 手工焦糖布丁 雞蛋布丁淋微苦焦糖
cheese . 130 26 sweet - 巴斯克乳酪蛋糕 濃郁奶香，中心柔滑
tofu . 65 12 sweet sweet 黑糖粉圓豆花 嫩豆花、粉圓與手炒糖水
jelly . 75 16 sweet sweet 綜合芋圓仙草 地瓜圓、芋圓和仙草凍
sago . 105 22 sweet cold 楊枝甘露 芒果、西米露、柚子與椰奶
strawberry . 165 33 ice - 草莓牛奶冰 鮮草莓鋪滿細刨冰
tart . 45 8 bread - 酥皮蛋塔 奶香蛋餡配上焦糖酥皮
mochi . 60 11 sweet - 紅豆大福 兩顆入，軟糯外皮裹著紅豆沙
chocolate . 125 25 sweet - 黑巧克力千層 可可薄餅層層抹上巧克力奶霜
shortcake . 115 24 sweet - 草莓鮮奶油蛋糕 海綿蛋糕夾鮮草莓
tiramisu . 105 22 sweet - 提拉米蘇 咖啡手指餅與可可粉
croissant . 70 15 bread - 巧克力可頌 酥皮包裹黑巧克力
mango-ice . 150 28 ice - 芒果刨冰 芒果果肉配細刨冰
pork-rice . 95 19 rice rice 滷肉飯便當 慢火燉滷五花肉，附半顆滷蛋
minced pork-rice 55 12 rice rice 手切滷肉飯 紅蔥頭和醬油滷出膠質
mushroom-rice pork-rice 65 13 rice rice 香菇肉燥飯 冬菇切丁和豬絞肉一起慢燉
tomato-rice . 80 17 rice rice 番茄炒蛋飯 新鮮番茄炒滑蛋淋飯
chop . 135 27 rice rice 古早味排骨飯 醃過夜的厚切排骨，附三樣配菜
chicken-rice . 130 24 rice rice 照燒雞腿飯 去骨雞腿刷醬慢烤
braised chicken-rice 135 23 rice rice 三杯雞飯 麻油、老薑與九層塔
greens . 35 7 side sauce 燙青菜 時蔬汆燙，附蒜蓉醬
bento . 115 24 rice rice 嫩雞便當 舒肥雞胸搭配季節蔬菜
sesame . 65 14 noodles noodle 麻醬乾麵 芝麻醬拌寬麵，附小黃瓜絲
oil . 65 13 noodles noodle 蔥油拌麵 慢熬蔥油與焦香蔥段
wonton . 85 14 soup herb 鮮蝦餛飩湯 鮮蝦豬肉餡，附芹菜末
clear . 165 31 noodles noodle 清燉牛肉麵 蘿蔔和牛腱熬煮的清湯
cucumber . 45 8 side spice 蒜香拍黃瓜 爽脆黃瓜拌蒜醋與香油
beef-noodles . 170 32 noodles noodle 紅燒牛肉麵 厚切牛腱、酸菜與青江菜
hot-beef beef-noodles 185 34 noodles spice 川味麻辣牛肉麵 花椒紅油牛骨湯與牛腱
dumplings . 75 15 snack sauce 手工鮮肉鍋貼 八顆一份，底部煎至金黃
chive dumplings 80 16 snack sauce 韭菜豬肉煎餃 八顆一份，韭菜搭配鮮豬肉
popcorn . 85 18 fried pepper 鹽酥雞 去骨雞腿肉炸至金黃，附九層塔
cutlet . 95 19 fried pepper 脆皮大雞排 兩面裹粉，現炸再切塊
yam . 55 11 fried pepper 甘梅地瓜條 鬆軟黃地瓜撒甘梅粉
squid . 100 19 fried pepper 酥炸花枝圈 厚切花枝圈與檸檬角
sausage . 60 10 grill spice 蒜香烤香腸 炭烤香腸兩串，蒜片另附
oyako . 135 26 rice rice 親子丼 滑蛋、雞腿肉與洋蔥
miso . 35 7 soup - 味噌豆腐湯 裙帶菜與嫩豆腐
salmon . 235 48 rice rice 鮭魚親子丼 厚切鮭魚、鮭魚卵與醋飯
ramen . 190 35 noodles noodle 豚骨叉燒拉麵 豚骨濃湯、叉燒和溏心蛋
ebi . 120 24 fried - 炸蝦天婦羅 酥脆麵衣包著三尾鮮蝦
salmon-sushi . 180 36 sushi - 鮭魚握壽司 六貫握壽司，附醬油與芥末
seared salmon-sushi 210 39 sushi - 炙燒鮭魚握壽司 六貫，表面炙烤帶出油脂香氣
katsu-curry . 165 32 rice rice 豬排咖哩飯 厚切炸豬排配日式咖哩
bibimbap . 150 28 rice sauce 石鍋拌飯 時蔬與韓式辣醬
tteok . 120 23 snack spice 起司辣炒年糕 韓式年糕拌辣醬與起司
pancake . 140 26 side sauce 海鮮煎餅 蝦仁、蔥段與花枝
kimchi . 160 32 hot spice 泡菜豆腐鍋 嫩豆腐與發酵白菜，附白飯
kfried . 165 32 fried spice 韓式甜辣炸雞 韓式辣醬裹無骨腿肉，撒白芝麻
honey kfried 170 33 fried - 蜂蜜蒜香炸雞 蒜香甜醬、蜂蜜和白芝麻
mala . 185 27 hot spice 招牌麻辣燙 牛肉片、魚丸、時蔬和寬粉
milky mala 195 30 hot spice 牛奶麻辣鍋 濃郁奶香湯底加牛五花
pot . 210 35 hot spice 麻辣香鍋 鮮蝦、蓮藕、午餐肉和花椒
shrimp-pot pot 230 42 hot spice 乾鍋鮮蝦 蝦仁與季節蔬菜大火翻炒
tomato-pot . 180 29 hot hotpot 番茄肥牛鍋 整顆番茄熬湯，配牛五花
snail . 155 23 noodles spice 柳州螺螄粉 米粉、酸筍、腐竹與花生
rice-noodle sour 130 19 noodles spice 酸辣小鍋米線 米線搭配肉末、酸菜、花生和紅油
sour . 120 17 noodles spice 重慶酸辣粉 紅薯粉、花生與香醋
mix mala 165 22 main spice 川味冒菜 吸飽紅湯的時蔬、丸子和牛肉
lamb . 105 18 grill spice 孜然羊肉串 三串，現磨孜然與辣椒粉
beef-stick lamb 115 21 grill spice 炭火牛肉串 三串，炭火慢烤再刷醬
wings . 110 18 grill spice 蜜汁烤雞翅 三支，表皮焦香肉汁飽滿
corn . 60 8 grill spice 醬烤玉米 甜玉米刷上特製烤醬
crayfish . 350 66 main spice 麻辣小龍蝦 鮮辣湯汁，附手套一雙
garlic-lobster crayfish 355 69 main - 金蒜小龍蝦 蒜蓉慢煨，附手套一雙
burger . 165 30 main sauce 雙層起司牛肉堡 牛肉排、起司、生菜和番茄
single burger 135 24 main sauce 經典牛肉漢堡 手打牛肉排與酸黃瓜
mapo . 145 21 main spice 麻婆豆腐 嫩豆腐、肉末和花椒
kungpao . 190 32 main spice 宮保雞丁 雞腿肉、花生和乾辣椒
fish . 235 39 main spice 金湯酸菜魚 酸菜湯底與嫩魚片
fish-rice fish 155 26 rice rice 酸菜魚飯 金湯魚片單人份，白飯分裝
fried-rice . 130 23 rice rice 蝦仁蛋炒飯 大火快炒，蝦仁與蔥花
duck . 175 32 rice rice 招牌燒鴨飯 脆皮燒鴨切片，淋上原汁
pho . 165 29 noodles herb 越式牛肉河粉 牛肉清湯、豆芽與九層塔
basil . 145 26 rice spice 打拋豬肉飯 魚露、辣椒、九層塔與荷包蛋
hainan . 165 28 rice rice 海南雞飯 嫩雞、雞油香米飯和三色醬
tomyum . 185 35 soup spice 冬蔭功海鮮湯 香茅、檸檬葉與鮮蝦
curry . 180 31 main spice 椰香綠咖哩雞 椰漿與綠咖哩，附香米
garlic . 55 10 bread - 蒜香麵包 四片烤法國麵包
soup . 50 9 soup - 番茄蔬菜湯 番茄與根莖蔬菜慢煮
spaghetti . 170 32 noodles - 經典肉醬義大利麵 番茄牛肉醬慢燉兩小時
salad . 155 27 salad dress 酪梨嫩雞沙拉 酪梨、水煮蛋、玉米、雞胸與生菜
green-bowl salad 135 23 salad dress 田園蔬菜碗 生菜、番茄、雞蛋和甜玉米
fries . 65 12 fried pepper 黃金脆薯 粗切馬鈴薯，附番茄醬
pizza . 195 39 main - 瑪格麗特披薩 番茄、莫札瑞拉與羅勒
penne . 165 30 noodles - 奶油蘑菇筆管麵 炒蘑菇拌奶油白醬
`;
  for (const row of data.trim().split('\n')) {
    const [key,picture,tw,cn,section,prep,name,desc] = row.split(' ');
    recipes[key] = {name,desc,tw:+tw,cn:+cn,section:groups[section],prep,photoKey:picture==='.'?key:picture};
  }
  const more = {
    'kitchen-0':'corn-roll tuna-roll scallion rice-roll egg-toast xiaolong black americano',
    'kitchen-1':'passion berry matcha taro classic black roast melon soda',
    'kitchen-2':'clear hot-beef oil wonton cucumber xiaolong chive black',
    'kitchen-3':'chop chicken-rice braised fried-rice duck greens wonton green flan',
    'kitchen-4':'iced-latte cappuccino matcha soda egg-toast croissant cheese waffle tiramisu',
    'kitchen-5':'cutlet yam squid sausage wings fries corn cucumber green',
    'dining-0':'salmon ramen ebi seared chicken-rice cucumber matcha mochi',
    'dining-1':'spaghetti salad green-bowl wings fries tiramisu soda lemon-tea',
    'dining-2':'cheese chocolate flan tart waffle mochi latte iced-latte berry',
    'dining-3':'kfried honey wings fries cucumber fried-rice soda melon'
  };
  // Slug, Taiwanese and mainland shop names, department, specialty, menu.
  // Only one title indicates a regional shop. Prices and catalogue IDs remain local.
  const shops = [
    ['tea','可不可熟成紅茶','', '手搖飲','熟成紅茶專門','pearl classic black red-green oolong jasmine roast milk-tea taro matcha passion lemon-tea'],
    ['tea-cn','','茶嶼鮮奶鋪','手搖飲','手搗鮮果','taro berry passion sago matcha milk-tea green osmanthus lemon-tea soda melon roast'],
    ['skewer','炭火小路串燒','北方大串燒烤','燒烤','炭火現烤','lamb wings beef-stick sausage corn squid cutlet fries cucumber fried-rice green melon'],
    ['chili','一個人的小火鍋','川巷麻辣燙','火鍋','一人也能開鍋','mala tomato-pot milky pot mix sour shrimp-pot greens cucumber iced-latte green soda'],
    ['clay','阿福燒臘便當','廣記燒臘飯','便當','燒鴨每日現烤','duck hainan chop chicken-rice fried-rice braised tomato-rice greens wonton oolong tart'],
    ['night','廟口鹽酥雞','街角炸雞社','宵夜','現點現炸','popcorn cutlet yam squid fries wings sausage corn honey kfried soda lemon-tea'],
    ['toast','阿嬤的飯糰舖','', '早餐','現包熱飯糰','rice-roll egg-roll-rice cake egg-roll tuna-roll corn-roll toast egg-toast soy black milk-tea'],
    ['steam','', '巷裡早點包子鋪','早餐','一籠剛剛好','xiaolong chive dumplings scallion egg-roll rice-roll wonton soy green cake tomato-rice'],
    ['home','小灶家常菜','老灶台川菜館','家常菜','大火快炒','kungpao mapo fish shrimp-pot pot tomato-rice fried-rice braised greens cucumber wonton melon'],
    ['island','南洋小館','椰林南洋菜','南洋料理','南洋香料','hainan pho basil tomyum curry fried-rice ebi salad sago lemon-tea soda melon'],
    ['light','日日好蔬','一碗輕食社','健康餐','醬料分裝','salad green-bowl bento chicken-rice hainan greens cucumber tomato-rice egg-toast soup melon americano soy'],
    ['burger','公園旁漢堡','芝士漢堡研究所','速食','手打肉排','burger single wings cutlet popcorn fries yam salad soup soda lemon-tea iced-latte'],
    ['ice','轉角豆花冰室','甜水巷糖水舖','冰品','手工糖水','tofu jelly sago strawberry mango-ice mochi flan berry taro melon green matcha'],
    ['rice','老地方滷肉飯','', '台式小吃','手切滷肉','minced pork-rice chop chicken-rice mushroom-rice tomato-rice scallion greens cucumber wonton soy oolong'],
    ['fish','','魚小滿酸菜魚','家常菜','金湯酸菜','fish fish-rice shrimp-pot mapo kungpao fried-rice greens cucumber oil green soda'],
    ['sea','港邊握壽司','','日式料理','現捏握壽司','salmon seared salmon-sushi ebi oyako katsu-curry miso cucumber matcha mochi green'],
    ['noodle','','桂巷螺螄粉','麵食','酸筍另裝','snail sour rice-noodle sesame oil mala greens cucumber sausage wonton soy lemon-tea'],
    ['snack','林家鍋貼水餃','江南生煎小館','餃子點心','手工現包','dumplings chive xiaolong sesame oil beef-noodles wonton greens cucumber black soy'],
    ['chicken','首爾炸雞研究所','韓屋炸雞','韓式料理','雙醬炸雞','kfried honey popcorn tteok pancake bibimbap kimchi fries yam soda lemon-tea melon'],
    ['taipei','永康清燉牛肉麵','','麵食','每日熬湯','clear beef-noodles hot-beef sesame oil wonton chive greens cucumber oolong soy'],
    ['lobster','','十三香龍蝦夜市','宵夜','夜宵人氣榜','crayfish garlic-lobster lamb wings sausage corn fried-rice oil cucumber greens melon soda'],
    ['bakery','山丘麵包店','晨光麵包房','甜點烘焙','每日出爐','croissant tart toast garlic egg-toast waffle shortcake cheese chocolate cappuccino latte americano']
  ];
  const own = new WeakSet();
  function install(config) {
    if (own.has(config)) return;
    const panda=config.currency==='TWD';
    const byName=new Map(Object.values(recipes).map(it=>[it.name,it]));
    function add(store,keys) {
      for(const i of store.items){
        const dish=byName.get(i.name);
        if(dish) Object.assign(i,{prep:dish.prep,section:dish.section,photoKey:dish.photoKey,desc:dish.desc});
      }
      for (const key of keys.split(' ')){
        const r=recipes[key];
        if(!r || store.items.some(i=>i.name===r.name)) continue;
        store.items.push({id:'dish-'+store.id+'-'+key, name:r.name, desc:r.desc, section:r.section, prep:r.prep,
          photoKey:r.photoKey, price:panda?r.tw:r.cn, currency:config.currency, gameItem:true});
      }
    }
    for(const store of config.stores) add(store,more[store.id]||'');
    shops.forEach(([slug,tw,cn,category,tag,keys],i)=>{
      const name=panda?tw:cn;
      if(!name) return;
      const minutes=15+(i*7%5)*5;
      const store={id:'eat-'+slug,name,category,tag,rating:(4.6+((i*3+(panda?1:3))%4)/10).toFixed(1),
        eta:minutes+'–'+(minutes+10)+' 分',fee:(panda?[25,35,30,0,20,30]:[3,0,5,2,4,3])[i%6],minimum:0,items:[]};
      add(store,keys);
      config.stores.push(store);
    });
    const first=panda?['eat-tea','eat-rice','dining-0','eat-night','kitchen-2','eat-ice','eat-island','eat-chili']:
      ['eat-chili','eat-home','eat-noodle','eat-tea-cn','eat-skewer','eat-lobster','eat-clay','eat-burger'];
    const rank=s=>{const n=first.indexOf(s.id);return n<0?first.length:n};
    config.stores.sort((a,b)=>rank(a)-rank(b));
    config.stores.forEach((s,i)=>{
      const n=(i*173+(panda?347:836))%2000;
      s.sold=100+Math.floor(n/100)*100;
      s.distance=+(0.4+((i*11+4)%38)/10).toFixed(1);
      s.items.forEach((it,j)=>{it.sales=Math.max(9,Math.round((s.sold+61)/(j+2)));});
    });
    config.categories=['全部',...new Set(config.stores.map(s=>s.category))];
    own.add(config);
  }
  window.DeliveryMenus={install};
})();
