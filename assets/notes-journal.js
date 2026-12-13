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
      '黑色那條導線會斷訊，先不要拿',
      '球打完要去補氣，每次都講每次都忘',
      '蛋餅加起司，不切',
      '那顆球有進啦，我在這邊寫下來',
      '撥片在牛仔褲右邊那個小口袋',
      '咖哩還有一鍋，今天免煮',
      '下次練團先弄副歌，前面放著',
      '我收回剛剛那句，還是要吃宵夜',
      '吉他架的螺絲我鎖好了',
      '鹽酥雞那攤禮拜一沒開，別再白跑了',
      '剛才那個聲音是音箱後面那罐零錢啦',
      '練球，罰球先投進十個再走'
    ],
    list:[
      '要帶的\n短導線兩條\n電池\n那顆破音我自己帶',
      '買弦，一弦多拿兩條\n還有膠帶，黑的',
      '牛肉、洋蔥、紅蘿蔔\n馬鈴薯不用，還有',
      '琴袋清一下\n球衣拿去洗\n找時間去剪頭髮'
    ],
    diary:[
      '今天打球輸兩分。最後一球空檔那麼大我居然傳掉，洗完澡還在想\n下次那球我自己來',
      '那一小段我重彈了幾次，後來把昨天隨便彈的拿出來聽，幹，還是昨天的好聽\n就用那個了',
      '今天有忍住沒去動那顆旋鈕。整首彈完，還真的沒差多少',
      '本來只要換一條弦，換著換著連指板都擦了。現在這把很帥，我要再彈一下',
      '今天經過球場，旁邊有個弟弟一直在練左手上籃。我站在那邊看了好久，好想下去打喔',
      '剛才炒飯有成功，飯要冰過，蛋先下。寫一下，不然下次我又會搞反'
    ],
    love:[
      '我去排就好，妳快到了再跟我講',
      '下次看電影坐後面一點，我想牽妳的手啦',
      '有一段先不給他們聽，我想先彈給妳聽',
      '宵夜算我一份\n妳如果只想吃兩口就點我的，反正我會吃完',
      '剛才打球投進一個很遠的，我第一個反應居然是往場邊看。啊妳又沒來\n下次要來看我打啦',
      '我在想下次要帶妳去哪，想了半天，覺得買個東西兩個人坐在路邊吃也滿好的\n反正我就想見妳啊',
      '本來有一堆話想跟妳講，結果現在只記得我很想妳。其他的等見面再說',
      '今天煮的咖哩有留一份沒加辣的\n嗯，妳的'
    ]
  },
  ashin:{
    memo:[
      '要買一支很細很細的黑筆',
      '剛剛畫的那隻兔子，耳朵還沒畫完，先不要擦掉喔',
      '突然很想吃烤得有點焦的奶油吐司餒',
      '那個藍，等天快黑的時候再看一次',
      '剛才哼的那段，最後兩個字先空著',
      '我決定再賴床五分鐘，從看到這行開始算 🤭',
      '巷口多了一隻橘的，很愛講話',
      '今天的我很有出息，沒有把橡皮擦切成小塊',
      '好想去逛書店喔，沒有要買什麼',
      '那張紙不要丟，背面有一隻我',
      '布丁要冰到明天\n但我沒有答應牠',
      '想到一個字，唸起來剛剛好，寫出來好醜喔'
    ],
    list:[
      '明天出門\n帶傘\n回來的時候也要帶傘餒',
      '描圖紙、鉛筆、橡皮擦\n還有一個不會弄丟橡皮擦的人',
      '想畫的\n公車上睡著的頭\n一隻很忙的鴿子',
      '紅豆餅兩個\n奶油的也要一個好不好'
    ],
    diary:[
      '今天在紙上畫了一個很兇的人，畫到眉毛的時候筆沒水了。換一支筆回來看，他好像有點委屈，就捨不得把眉毛補上去了',
      '剛剛在書店站著看完一本繪本，放回去以後又特地繞回去看最後一頁\n好啦，還是買回來了',
      '今天沒寫出幾個字，倒是把旁邊那張紙畫得滿滿的。滿喜歡右下角那個小人的，明天看看他可以跑去哪裡',
      '剛剛的雨很大，騎樓下站了一整排人。我本來有帶傘，聽他們聊天聽到忘了要走',
      '畫了一隻貓，覺得哪裡怪怪的，跑去看了一下樓下那隻。原來是我把牠畫得太客氣了',
      '有一句想了很久，今天洗頭洗到一半突然會唱了。泡泡還在耳朵裡，我就一直唱一直唱，怕它又不見'
    ],
    love:[
      '想跟妳去坐那班慢車，坐很久很久的那種',
      '偷偷加一項\n下次見面要抱久一點餒',
      '我把最邊邊那塊烤得酥酥的留給妳了，快來喔',
      '今天有點想黏妳，先在這邊排隊好了 🫣',
      '剛才在紙上畫妳，嘴巴一直畫不好。後來想想是因為我每次想到妳，妳都在笑餒\n下次可不可以乖乖給我看一下，不要故意逗我笑喔',
      '今天走到一半看到一間賣冰的，第一個念頭是妳坐裡面那個位子，我就可以坐妳旁邊\n嗯，我根本還沒看人家賣什麼冰',
      '我很喜歡在這裡寫東西給妳看。妳什麼時候會打開我都不知道，寫完以後又會忍不住跑回來看一下，盒盒盒',
      '剛才寫了兩個人的名字，寫太近，最後那一筆勾到妳了\n先不擦喔，難得可以牽這麼久'
    ]
  },
  masa:{
    memo:[
      '那家豆花可以加三種料，花生算兩次也行',
      '今天不進唱片行，錢包對我有意見',
      '那一版貝斯太大聲。對，這句是我講的',
      '拜託，薯條跟雞排分開裝',
      '我有找到那張唱片了，封面是紅的啦',
      '我要改口，這一面從第三首開始聽',
      '便當的茄子我可以接收',
      '剛剛那杯不是微糖，那個叫糖',
      '這本看到第八十七頁，書籤又不知道死去哪了',
      '那首前奏不能剪，謝謝',
      '我要坐離喇叭遠一點的位置',
      '小黃瓜可以，香菜另外放，世界和平'
    ],
    list:[
      '今天要還的\n兩張唱片\n一本書\n書先讓我看完最後十頁',
      '滷味，海帶豆干米血\n不要每次都夾成自助餐好嗎',
      '唱片套、乾燥劑\n唱片本人今天不在採買範圍內',
      '回去聽第二面\n查一下第三首貝斯誰彈的'
    ],
    diary:[
      '今天在唱片行聽到一首好聽到不行的，去問店員，他把封面拿起來\n我家有，而且我買過兩次',
      '剛剛點了一份小的，老闆看了我一下又確認了一次。我覺得他管很多，但我現在確實有點餓',
      '今天練完回去又聽了一遍。原本一直想塞東西進去的那兩小節，空著其實比較好，明天先試一次',
      '看完一本很喜歡的書，翻到最後那幾頁突然讀得超慢。我決定先不要看作者後記，明天還有東西可以看',
      '今天路邊那間店整張專輯照順序放，終於聽到第二首跟第三首接起來的地方。這才對嘛',
      '剛才有人問我推薦哪一張，我很認真地挑了半天。人家只是要拿來墊桌腳'
    ]
  },
  stone:{
    memo:[
      '今天騎河堤這一段，風是順的',
      '木吉他換好弦了，明天再調一次',
      '橋下那條路可以走到市場',
      '剛洗好的照片放在書裡壓平',
      '腳踏車前輪要補氣',
      '那段試過了，用手指彈比較好聽',
      '今天的番茄很甜，在市場最裡面買的',
      '窗戶關起來再錄一次，外面有施工',
      '去海邊要帶雙拖鞋',
      '椅子修好了，坐下去不會響了',
      '底片還有三張，先留著',
      '好久沒走這條路了，樹長得好高'
    ],
    list:[
      '補胎的工具\n水\n車燈換電池',
      '沖底片\n順便把那張海邊的多洗一張',
      '要帶回去的\n木吉他、架子、那條長的線',
      '麵包、番茄、雞蛋\n橄欖油還有'
    ],
    diary:[
      '今天騎車在橋下停了一下，有人在那邊練薩克斯風。聽他把同一句吹了好幾遍，最後那遍我很喜歡',
      '剛才錄木吉他，收進去一點外面的雨聲。原本想重來，戴耳機聽了一次，覺得這樣就很好',
      '今天繞到河的另一邊。平常經過的那座橋，從下面看滿漂亮的，下次帶相機來',
      '花了一點時間把椅腳磨平，坐下來彈了半天琴，才發現原本坐著會一直晃。這樣舒服多了',
      '照片洗出來了。有一張忘了對焦，遠遠看反而最喜歡那張，先擺在桌上',
      '剛剛試著把一段旋律慢慢彈，手指換位置的聲音變得很清楚。我想把那個聲音留下來'
    ]
  },
  guanyou:{
    memo:[
      '那把傘我有拿，放在門後面',
      '鼓棒還有兩副，先不用買',
      '早餐店星期二休息，寫一下才不會再去',
      '眼鏡找到了，在另外一個眼鏡盒裡',
      '下次去那邊，從後面那條巷子進去比較快',
      '小鼓調好了，明天先聽一下再動',
      '我量過了，架子橫著放剛好',
      '今天有記得帶鑰匙。這個也可以記吧',
      '那間店的麵小碗就夠了，真的',
      '鼓椅的高度有做記號了',
      '黑色外套在椅背上，走的時候拿',
      '洗衣服之前要先摸一下口袋，尤其是面紙'
    ],
    list:[
      '鼓棒、鼓鎖、耳塞\n袋子外面那一格有一副備用的',
      '出門前\n關窗戶\n收衣服\n最後再拿鑰匙',
      '買三號電池四顆\n四號的不用，上次買錯的還在',
      '先去拿眼鏡，再去買水果\n反過來要多走一趟'
    ],
    diary:[
      '今天提早出門，想說路上會塞。結果一路都綠燈，早到了半個鐘頭，剛好可以坐下來慢慢吃早餐',
      '剛才調那個鼓椅，覺得高一點也不對，低一點也不對。調了半天，還是原來做記號的地方最舒服',
      '今天去拿眼鏡，老闆說我原來那副其實沒歪，幫我把兩邊調了一下。現在看東西舒服很多，早知道就早點去了',
      '剛剛練到一半，外面有人跟著敲門，我還以為他在跟我對拍。後來才發現人家是真的要進來',
      '今天把袋子裡的東西都拿出來整理，找到兩支鼓鎖。原本還想說等一下要去買，還好有先整理',
      '剛才把要帶的東西一樣一樣放好，剩最後一樣想不起來。坐下來才發現，還少了這張鼓椅'
    ]
  }
};
function hash(text){
  let n=0;for(const c of text)n=(Math.imul(n,31)+c.codePointAt(0))>>>0;
  return n;
}
const audience=f=>f.members.map(m=>m.id).sort().join('|');
const canSee=(note,f)=>note.audience===audience(f);
const written=(f,id,day)=>f.last[id]===day||f.notes.some(n=>n.by===id&&n.day===day);
const visibleTo=(f,stage)=>f.notes.filter(n=>canSee(n,f)&&(!n.stage||n.stage===stage));
const subject=f=>f.autoName?'':f.name;
function chooseKind(person,stage,f,context,day){
  const {id}=person,name=subject(f);
  const recent=visibleTo(f,stage).filter(n=>n.by===id).slice(0,2);
  const previous=recent[0]?.kind;
  const roll=hash(id+'|'+day+'|'+f.id)%100;
  if(/買菜|購物|清單|清单|待辦|待办|採買|要買|要买|要帶|要带/.test(name))return 'list';
  if(/日[記记]|手[帳帐]/.test(name))return stage==='love'&&/戀愛|恋爱|情侶|情侣/.test(name)?'love':'diary';
  if(context.date&&dayOf(context.date.at)===day&&previous!=='diary')return stage==='love'?'love':'diary';
  if(stage==='love'&&previous!=='love'&&roll<28)return 'love';
  if(previous!=='diary'&&roll>=75)return 'diary';
  if(previous!=='list'&&roll>=58)return 'list';
  if(recent.length===2&&recent.every(n=>n.kind==='memo'))return roll%2?'diary':'list';
  return 'memo';
}
function localEntry(person,stage,folder,day,story,context,kind){
  const {id}=person;
  if(!person.builtin||!Object.hasOwn(paper,id))return null;
  const pool=paper[id],visible=visibleTo(folder,stage);
  const used=visible.filter(n=>n.by===id).slice(0,32).map(n=>n.text.replaceAll('你','妳'));
  const cue=[subject(folder),visible.find(n=>n.by==='user')?.text,...context.turns.filter(m=>m.player).slice(-2).map(m=>m.text)].join(' ');
  const words=[/雨|傘|伞/,/吉他|琴|練團|练团|弦|和弦/,/抱/,/牽|牵/,/貓|猫|喵/,/睡|晚安|賴床/,/想你|想妳/,/吃|宵夜|餓|饿/,/球/,/畫|画|筆/,/唱片|專輯/,/鼓/].filter(re=>re.test(cue));
  const seed=hash(folder.id+day+id);
  const kinds=[...new Set([kind,'memo','diary','list',...(stage==='love'?['love']:[])])];
  const options=kinds.flatMap(k=>(pool[k]||[]).map(text=>({kind:k,text})));
  // Exhaust fresh entries before cycling, even when a topic keeps coming up.
  let fresh=options.filter(item=>!used.includes(item.text));
  if(!fresh.length)fresh=options.filter(item=>!used.slice(0,Math.floor(options.length*.75)).includes(item.text));
  const matches=fresh.filter(item=>item.kind===kind);
  let group=matches.length?matches:fresh;
  if(new Date().getHours()<6){
    // An entry made just after midnight should not recount a day that hasn't happened.
    const quiet=group.filter(item=>!item.text.startsWith('今天'));
    if(quiet.length)group=quiet;
  }
  const related=group.filter(item=>words.some(re=>re.test(item.text)));
  const choices=related.length?related:group;
  const entry=choices[seed%choices.length];
  return entry?{title:'',kind:entry.kind,text:entry.text.replaceAll('妳',['你','TA'].includes(story.playerPronoun)?'你':'妳')}:null;
}
function settingsFor(person,story,solo,stage){
  if(person.main&&solo)return story;
  // A bandmate must not inherit the lead's romance or private scene.
  const {storyPeriod,currentStoryYear,storyWorld,storyWorldCustom,worldline,storyTone,tone,playerPronoun}=story;
  return {storyPeriod,currentStoryYear,storyWorld,storyWorldCustom,worldline,storyTone,tone,playerPronoun,
    relationship:solo?person.relation||stage:'group',authorNotes:person.main?(story.monsterPersona||story.characterVersionNotes):undefined};
}
const angles={
  memo:'今天隨手記一件事。可以是幾個字、一句話、要留給對方的東西或一個忘了就麻煩的小細節。寫到那裡就好，別再補一句感想',
  list:'記下自己怕忘的幾件東西或待辦，分行就好，也可以順手補一句自己的意見。別替別人安排行程',
  diary:'這次想寫日記。從今天一件具體的事寫起，自己當時怎麼想、做了什麼，可以多寫一點。像寫給自己留著，別交代背景或講道理',
  love:'今天想留下一點兩個人的事。可以是戀愛日記，也可以是一句只有對方才懂的碎念。寫自己在意的那個細節，親暱的程度依目前的相處，無須特地告白'
};
function buildRequest(person,story,stage,folder,context,config,day,kind){
  const {id,canonical}=person,solo=stage!=='group',who=story.playerPronoun==='TA'?'避免性別化稱呼':'稱呼玩家用「'+(story.playerPronoun||'妳')+'」';
  const visible=visibleTo(folder,stage);
  const lastBy=key=>visible.filter(n=>n.by===key).slice(0,3);
  const recent=[...new Set([...lastBy('user'),...lastBy(id),...visible.slice(0,3)])].sort((a,b)=>b.at-a.at).slice(0,7);
  const excerpts=recent.map(n=>[n.day===day?'今天':'先前',n.by==='user'?'玩家':n.by===id?'自己':n.name,n.title,n.text.slice(0,105)]);
  const turns=context.turns.slice(-8).map(m=>[dayOf(m.at)===day?'今天':'先前',m.player?'玩家':'自己',m.text.slice(0,86)]);
  const date=context.date;
  const memory=[
    subject(folder)?'檔案夾名稱 '+JSON.stringify(subject(folder)):'',
    date?'親身參加過的約會（'+(dayOf(date.at)===day?'今天':'之前，不能當成今天')+'） '+[date.place,date.detail].join(' '):'',
    turns.length?'兩人最近的私訊，只有標成自己的能參考口吻 '+JSON.stringify(turns):'',
    excerpts.length?'同一批人已有的備忘錄，避免重複 '+JSON.stringify(excerpts):'',
    context.memories.length?'共同記憶 '+context.memories.join('／'):''
  ].filter(Boolean).join('\n').slice(0,3600);
  const style=config.uploadedSimulatorMode?'只依玩家文件與最新修訂裡這個人的設定':person.builtin?voices[id]:person.persona;
  const prompt=[
    '你是'+canonical+'。手機是'+day.slice(5)+' '+new Date().toTimeString().slice(0,5)+'，年月跟著故事走。只寫已經發生或目前想到要記的事，半夜別預先寫今天白天發生過什麼。',
    (solo?'只有玩家看得到，'+who:'玩家和其他成員都看得到')+'。'+rules[stage],
    angles[kind]+'。有適合的近況或檔案夾主題就順著記，形式可以跟著事情改。沒有可用的共同經歷就寫自己的日常，別杜撰玩家說過、做過的事，或把舊約會寫成今天。',
    '想想自己平時怎麼講這件事。保留角色的個性和口氣，不模仿玩家、其他人或過去備忘錄的句型。不要文青比喻、雞湯、訪談、制式問安或硬湊笑點。別回覆這段要求。',
    '一則 text 只放備忘錄原文，繁體台灣口語。保留換行，直接從內文開始，省去標題、署名和制式開場。不用句尾句號或連續點點。'
  ].join('\n');
  const {provider,apiKey,baseUrl,model}=config.apiConfig;
  return {...config,apiConfig:{provider,apiKey,baseUrl,model},roleFriendChat:true,gameMode:'shared-notes',roomTitle:'共享備忘錄',
    storySettings:settingsFor(person,story,solo,stage),
    members:[{id,name:canonical,persona:String(style||'').slice(0,4000)}],
    memberMemories:{[id]:memory},transcript:[{speaker:'user',text:prompt}]};
}
const fingerprint=s=>s.replace(/[\p{P}\p{Z}\s]/gu,'');
function parseReply(rows,person,stage,folder,kind){
  const id=person.id;
  if(!Array.isArray(rows)||rows.length!==1||rows[0]?.speaker!==id||typeof rows[0].text!=='string')return null;
  const body=rows[0].text.trim()
    .replace(/\\n|\r\n?/g,'\n').replace(/(?:\.{2,}|…+)/g,'').replace(/[*`]/g,'')
    .replace(/^(?:小?標題|題目|內文|正文|內容)\s*[：:]\s*/gm,'').replace(/[。． \t]+$/gm,'').trim();
  if(!/[\p{L}\p{N}]/u.test(body)||body.length>2000||/(?:\[\[|【|<[^>]+>|作為.{0,4}AI|身為.{0,4}AI|繁體中文|以下是|角色設定|共享備忘錄|系統提示|roleReplies|speaker["']?\s*:|https?:|好的[，,！! ]*我來|提供更多|請問有什麼|請把一篇|只交稿|第一人稱|備忘錄全文|執筆要求|參考素材|我很[軟软]|我很[溫温]柔|我是小白兔|^親愛的日記|^今天的(?:戀愛)?日記|^今日隨筆|^好的[，, ]+這是|作為語言模型|請提供|我無法扮演|我是人工智慧|^[（(](?:笑著|輕輕|低頭|摸|看著|拿起|打開|寫下)|^(?:怪獸|阿信|石頭|瑪莎|冠佑|溫尚翊|陳信宏|蔡昇晏|石錦航|劉冠佑)[：:]|[这们说么恋爱头开觉为还个时过刚点写来听见让对乐没样欢动亲边带场吗儿记发给长从话关机实难买确该总师东谅谁当])/.test(body))return null;
  if(stage!=='love'&&/老婆|老公|寶貝|寶寶|親愛的|男朋友|女朋友|我愛[你妳]|咱們結婚|戀愛日記|抱[抱你妳]|吻[你妳]|親[你妳]|約會|牽[你妳]的手/.test(body))return null;
  const signature=fingerprint(body);
  if(!signature||visibleTo(folder,stage).slice(0,60).some(n=>fingerprint(n.text)===signature))return null;
  return {title:'',text:body,kind};
}
function create(host){
  const events=new EventTarget(),failures=new Map();
  let generation=0,run=null,pending=null,nextTimer;
  const notify=()=>events.dispatchEvent(new Event('change'));
  const key=host.key;
  const valid=()=>!document.hidden&&!host.loading();
  const roster=()=>{try{return host.roster()}catch{return []}};
  const suggestedName=(members,names)=>members.length===1?'和'+(names?.get(members[0].id)||members[0].name)+'的備忘錄':'共享備忘錄';
  function read(){
    const raw=localStorage.getItem(key());
    if(raw===null)return [];
    const state=JSON.parse(raw);
    if(state?.v!==1||!Array.isArray(state.folders)||!state.folders.every(f=>
      typeof f.id==='string'&&Array.isArray(f.members)&&Array.isArray(f.notes)&&f.last&&typeof f.last==='object'
    ))throw Error('無法讀取共享檔案夾，原本的資料仍保留在手機裡');
    // Follow contact edits for suggested titles. Leave player-entered titles alone.
    let names;
    for(const f of state.folders){
      const member=f.members[0],solo=f.members.length===1;
      if(f.autoName===undefined)f.autoName=f.name===(solo?'和'+member.name+'的隨筆':'我們的隨筆');
      if(!f.autoName)continue;
      if(solo)names??=new Map(roster().map(p=>[p.id,p.name]));
      f.name=suggestedName(f.members,names);
    }
    return state.folders;
  }
  function folders(){
    try{return read()}catch{return []}
  }
  function store(change){
    const list=read();
    if(change(list)===false)return false;
    try{localStorage.setItem(key(),JSON.stringify({v:1,folders:list}))}
    catch{throw Error('手機儲存空間不足，這次變更尚未儲存')}
    notify();
    return true;
  }
  const ticket=(f,id,day)=>key()+'/'+f.id+'/'+f.rev+'/'+id+'/'+day;
  function status(f,id){
    if(written(f,id,dayOf()))return 'done';
    const t=ticket(f,id,dayOf());
    if(t===pending?.ticket)return 'writing';
    if(failures.has(t))return 'failed';
    return 'waiting';
  }
  function invalidate(){
    generation++;pending?.controller.abort();pending=null;
    failures.clear();clearTimeout(nextTimer);
  }
  function edit(change){
    const result=store(change);
    if(pending){
      const f=folders().find(item=>item.id===pending.folder);
      if(!f||f.rev!==pending.rev)pending.controller.abort();
    }
    return result;
  }
  function nextTask(){
    const day=dayOf(),list=folders();
    if(!list.length)return null;
    const contacts=roster();
    for(const f of list){
      for(const m of f.members){
        const p=contacts.find(c=>c.id===m.id),t=ticket(f,m.id,day);
        if(!p||written(f,m.id,day)||failures.has(t))continue;
        return {f,p,day,t};
      }
    }
    return null;
  }
  // Re-read the folder after awaits. A reset, a membership change, midnight or a
  // late response from another story must never create or replace a contribution.
  async function writeOne({f,p,day,t},epoch){
    const controller=new AbortController(),{signal}=controller;
    const scope=key(),story=host.settings(),solo=f.members.length===1;
    const stage=relation(p,story,solo);
    const current=()=>{
      if(epoch!==generation||controller.signal.aborted||scope!==key()||day!==dayOf())return false;
      const member=roster().find(c=>c.id===p.id);
      if(!member||member.persona!==p.persona||member.relation!==p.relation||JSON.stringify(story)!==JSON.stringify(host.settings()))return false;
      const fresh=folders().find(item=>item.id===f.id);
      return fresh?.rev===f.rev&&fresh.members.some(m=>m.id===p.id)&&!written(fresh,p.id,day);
    };
    pending={ticket:t,folder:f.id,rev:f.rev,controller};notify();
    let timeout,configured=false;
    try{
      const config=await host.prepare(solo,p.main).catch(()=>null);
      if(!current())return;
      const context=solo?host.privateContext(p):{turns:[],memories:[],date:null};
      const kind=chooseKind(p,stage,f,context,day);
      let entry;
      if(config){
        configured=true;
        const body=buildRequest(p,story,stage,f,context,config,day,kind);
        const request=new AbortController();
        signal.addEventListener('abort',()=>request.abort(),{once:true});
        timeout=setTimeout(()=>request.abort(),68000);
        try{entry=parseReply(await host.write(body,request.signal),p,stage,f,kind)}
        catch{/* Offline built-in characters still have their own writing. */}
      }
      if(!current())return;
      if(!entry)entry=localEntry(p,stage,f,day,story,context,kind);
      if(!entry)throw Error(configured?'今天的備忘錄還沒收到':'請先在「設定」填好 AI 模型，才能讓自訂角色寫備忘錄');
      store(list=>{
        const dest=list.find(item=>item.id===f.id);
        if(!dest||dest.rev!==f.rev||written(dest,p.id,day))return false;
        dest.notes.unshift({...entry,id:uid(),at:Date.now(),day,by:p.id,name:p.name,
          audience:audience(dest),stage,unread:true});
        dest.last[p.id]=day;
      });
      failures.delete(t);
    }catch(error){
      if(epoch===generation&&!signal.aborted){
        const safe=String(error?.message||'');
        failures.set(t,/^(手機儲存|今天的備忘錄|請先在)/.test(safe)?safe:'還沒收到今天的備忘錄');
      }
    }finally{
      clearTimeout(timeout);
      if(pending?.ticket===t)pending=null;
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
  async function processQueue(epoch){
    while(epoch===generation&&valid()){
      const task=nextTask();if(!task)return;
      await writeOne(task,epoch);
    }
  }
  let lastDay=dayOf();
  function wake(){
    if(document.hidden)return;
    if(dayOf()!==lastDay){lastDay=dayOf();failures.clear()}
    if(host.loading()){schedule(1500);return}
    schedule();
    if(run||!nextTask()){notify();return}
    const epoch=generation;
    const start=async()=>{
      if(!navigator.locks?.request)return processQueue(epoch);
      let entered=false;
      try{
        await navigator.locks.request(key()+'/daily',{ifAvailable:true},async lock=>{
          if(!lock){schedule(15000);return}
          entered=true;
          await processQueue(epoch);
        });
      }catch(err){if(entered)throw err;await processQueue(epoch)}
    };
    run=Promise.resolve().then(start).catch(()=>schedule(60000)).finally(()=>{
      run=null;
      if(epoch!==generation&&!document.hidden)schedule(250);
    });
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  window.addEventListener('pageshow',wake);
  window.addEventListener('online',wake);
  window.addEventListener('storage',e=>{if(e.key===key()){notify();wake()}});
  return {folders,read,edit,roster,key,suggestedName,player:host.player,uid,dayOf,audience,canSee,status,wake,invalidate,
    subscribe(fn,signal){events.addEventListener('change',fn,{signal})},
    error(f,id){return failures.get(ticket(f,id,dayOf()))},
    retry(f){for(const m of f.members)failures.delete(ticket(f,m.id,dayOf()));wake()}
  };
}
window.PhoneJournals={create};
})();
