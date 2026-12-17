// Shared definitions keep card fields and their order identical on the phone and Worker.
(() => {
  "use strict";
  const cast = ["陳信宏（Ashin）","溫尚翊（Monster）","蔡昇晏（Masa）","石錦航（Stone）","劉冠佑（Ming）"];
  const books = [
    {
      id:"years", title:"在我們的歲月之外", genre:"雙視角", by:"Thread · apbotgmpfmp",
      intro:"他記得你們的婚後生活，妳卻快要脫粉了",
      synopsis:["他一覺醒來，回到你們還沒正式認識的那一年。他記得婚後的家、妳睡在哪一側，卻想不起妳第一次來見他，到底是哪一場活動",
        "此刻的妳只是台下的歌迷，連他的直播都很久沒追了。下一場簽售會，妳想把鏡頭對準的，偏偏是他身旁的隊友"],
      play:"交替讀妳和他的視角。妳看得見他在找誰，故事裡的妳卻沒有那段記憶。見面時怎麼回應，由妳選",
      note:"第一階段，你會去一場簽售會，在開放拍攝的時段把鏡頭對準隊友。現場怎麼做、怎麼回應，都由你決定",
      groups:[
        ["女主角色卡",["姓名","年齡","國籍／現居地","職業／經濟狀況","性格","外貌","追星年限","與男主此前的線下接觸經歷","進入追星冷淡期的原因","開始關注隊友的契機與目前程度","其他設定"]],
        ["男主角色卡",["姓名","年齡（穿越後）","所屬團體／職業","性格","表達感情及處理矛盾的方式","未來與妻子的相識、交往及結婚經過","穿越前的婚姻狀態","婚後相處習慣","個人興趣、目標及生活重心","其他設定"]],
        ["隊友角色卡",["姓名","年齡（穿越後）","所屬團體／職業","性格","與男主的關係","未來與夫妻二人的關係","對女主的印象","對兩人婚後生活的了解程度","其他設定"]],
        ["時間與生活背景",["故事起始年份／城市","兩人從幾年後穿越回來","未來婚齡","未來婚姻公開程度及知情範圍","女主的朋友設定","希望的劇情節奏","特別想體驗的情節","需要避開的內容"]]
      ]
    },
    {
      id:"stage", title:"台娛嫂子模擬器", genre:"五月天篇",
      intro:"跟五月天的他約會，光是挑間餐廳就很難",
      synopsis:["在台北，妳可能是打工的留學生、遠道而來的歌迷，或在後台忙進忙出的工作人員。一次短暫的交集，讓妳有機會認識舞台下的他",
        "他難得有空的晚上，正好輪到妳上班。要是好不容易坐下來吃頓飯，隔桌又有人認出了他，妳會鬆開牽著的手嗎？"],
      play:"從五月天五人中選一位，安排妳的身分和初遇。每週兩到三件事，妳的選擇會影響工作、感情和曝光風險",
      note:"選一位男主，從一次短暫的交集開始。每週兩到三件事，一件事寫成一章。工作、曝光風險和妳的生活都會影響關係",
      groups:[
        ["關於妳",["姓名","年齡",["身分",["留學生","五月天海外歌迷","娛樂公司實習生","音樂節目工作人員","造型師／髮型助理","翻譯／海外商務助理","咖啡店／便利商店／花店兼職生"]],"初遇契機或補充設定"]],
        ["故事設定",[["選擇男主",cast],["追星程度",["五月天老歌迷","偶爾關注台娛","完全不追星","曾經脫粉","只喜歡其中一位"]],["劇情節奏",["慢熱寫實","標準韓劇","高壓輿論","日常療癒"]]]]
      ]
    },
    {
      id:"marriage", title:"先婚後愛模擬器", genre:"婚後日常",
      intro:"結婚的理由談好了，喜歡上對方怎麼辦？",
      synopsis:["一紙契約、兩家的約定，或是一筆急著償還的債，讓妳和他決定結婚。你們談好了結婚的條件，卻還不知道對方早餐喝什麼",
        "一開始只是順手多買一份早餐。等到有一天，他深夜還沒回來，妳才發現自己一直在聽玄關的動靜。這段婚姻裡，誰先當了真？"],
      play:"選擇結婚的原因，從婚前或婚後開始。安排自己的日程、查看手機訊息，在兩個人的生活裡慢慢認識他",
      note:"婚前或婚後都可以開始。先安排自己的生活，再處理突發事件。每次選擇都會展開新的一章。劇情裡的手機可以隨時打開",
      groups:[
        ["兩個人的起點",[
          ["我的身分",["豪門千金・家族聯姻","普通上班族・債務契約","演藝圈新人・資源合約","單親媽媽・尋找依靠","醫師／律師／高階主管・事業至上"]],
          ["男方身分",["公司總裁","軍人／警察","醫師／律師","財團繼承人","大學教授／藝術家"]],
          "男方姓名",["結婚原因",["家族聯姻","契約婚姻","意外懷孕","賭約或交易","挽救家族企業","長輩遺願","隱藏身分或保護對方"]],
          ["我的隱藏設定",["外冷內熱","曾經受過情傷","表面順從，內心有刺","很早就喜歡他","有祕密身分","獨立自主"]],
          "男方初始感情基礎（留白隨機）","我對他的暱稱","他對我的暱稱",["故事起點",["婚前","婚後"]],"姓名、契約期限或其他設定"
        ]]
      ]
    },
    {
      id:"yellow",title:"網黃模擬器",genre:"雙重身分",
      intro:"現實裡他避開妳，深夜卻在等妳發文",
      synopsis:["妳是個曾經闖進偶像私人生活的歌迷。如今就算在公開活動碰面，他一認出妳，臉色就冷了下來",
        "回到家，妳登入自己經營的匿名成人創作帳號。那個常在深夜留言的小帳，偏偏就是他。隔著螢幕，妳和他都沒認出對方"],
      play:"從五月天五人中選一位。妳得同時過好現實與網路上的生活，決定要透露多少身分，也要面對越界留下的不信任",
      note:"五月天五人平行世界。選擇妳最關注的成員 A，他的初始好感為 −30，其他四人與妳素不相識",
      groups:[
        ["關於妳",["姓名","年齡",["目前生活",["上班族","大學生","研究生","自由工作者"]],"職業／科系與日程","居住地與經濟狀況","匿名帳號與其他設定"]],
        ["關於他",[["選擇 A",cast],"其他希望加入的情節與界線"]]
      ]
    },
    {
      id:"priest",title:"神父模擬器",genre:"都市奇幻",
      intro:"想結束反覆的夢，妳得先走進那座教堂",
      synopsis:["最近，妳每晚都夢見一個看不清臉的人。夢越來越清晰，睡醒後的疲憊也越來越真實。直到床邊多了一封不屬於妳的信",
        "留下印記的魔物，將妳引向街角教堂裡的一位神父。妳需要他的幫助，可他連妳的名字都不知道。第一次交談時，妳打算告訴他多少？"],
      play:"故事從夢裡開始。妳可以在教堂後排安靜坐著，也可以留下來幫忙。一次次見面，慢慢決定該如何開口",
      groups:[
        ["玩家角色卡",["姓名","年齡（必填）","職業／學業","居住區域","外貌與身形","日常穿衣風格","性格","面對陌生人的狀態","戀愛與親密經驗","是否有宗教經驗","對信仰、教堂與神職人員的原始態度","是否擅長說謊、演戲或主動示好","被戳穿心思時的反應","最容易心虛的表現","不願出現的劇情","其他固定設定"]],
        ["神父角色卡",["姓名","年齡（必填）","教堂名稱","教區職責","外貌與體態","日常著裝與私服","聲音與說話習慣","性格","信仰與成為神父的原因","自律程度","對教友的態度","對親密關係與欲望的理解","成為神父前的戀愛經歷","面對誘惑的第一反應","生氣或察覺謊言時的表現","隱藏的脆弱點","絕不輕易跨越的界線","其他固定設定"]],
        ["淫魔角色卡 · 選填",["名字或稱號","成年類人外形","聲音與語氣","常用稱呼","留信風格","進入夢境時的表現","能力邊界","最喜歡觀察哪種窘迫","其他固定設定"]],
        ["配角生成方式",[["配角",["系統自然生成","部分自填","完整自填"]],"配角設定"]]
      ]
    }
  ];
  const random = (a,b)=>a+Math.floor(Math.random()*(b-a+1));
  function initial(id,lead=cast[0]) {
    if(id==="yellow")return cast.map(person=>({name:person.split("（")[0]+"・好感",value:person===lead?-30:0,min:-100,max:100}));
    const values = id==="stage" ? [["好感度",random(0,10)],["人氣值",0],["心情值",70],["金錢",random(800,5000),1000000000],["戀情保密度",100],["公司警覺度",random(10,40)],["事業壓力",random(40,80)]] :
      id==="marriage" ? [["好感度",random(0,10)],["信任",10],["親密度",0]] : [];
    return values.map(([name,value,max=100])=>({name,value,min:0,max}));
  }
  function fields(id) {
    const book=books.find(b=>b.id===id);
    return book?.groups.flatMap(([group,rows],i)=>rows.map((row,j)=>{
      const [name,options]=typeof row==="string"?[row]:row;
      return {group,index:i,key:"g"+i+"f"+j,name,options};
    }))||[];
  }
  const bands = [[15,"陌生人"],[30,"有印象"],[50,"產生興趣"],[65,"曖昧期"],[80,"確認關係"],[90,"熱戀期"],[100,"考驗期"]];
  const phases = ["","舊日醒來","說漏的半句話","另一個記得的人","此後的日子"];
  // The page displays the examples locally. Only a trusted guide and the player's own note reach the narrator.
  const writingLimit=2000;
  const writingStyles=[
    {id:"immersive",label:"細膩沉浸",
      guide:"把鏡頭放在當下的視角人物身邊。從此人此刻會注意到的細節落筆，讓聲音、光線、物件或觸感牽動動作、記憶與下一句話。挑最有分量的一兩筆就好，別逐項列感官。用順手做的小事、和平常不同的習慣或說出口的岔題，讓情意與矛盾自己浮現。情緒轉折處放慢，瑣碎過場從簡，長短句隨人物呼吸起伏，保留自然連貫的段落。",
      sample:"公車一轉彎，窗上的雨珠齊齊往後滑。廣播才唸了站名的頭一個字，他就把膝上的書包背了起來\n「妳家那條巷子，路燈修好了沒？」\n離他平常下車的地方，還有三站"},
    {id:"quiet",label:"克制留白",
      guide:"省下情緒標籤與解釋，選準一個看似尋常、卻和人物說法有落差的細節。容許答非所問與沉默，讓話外之意留在讀者心裡。句子乾淨，段落有疏密，避免把每個動作切成一行刻意製造停頓。",
      sample:"「順路」\n他也下了車，撐開傘\n車尾的紅燈漸漸遠了。站牌上，他家還在三站以外"},
    {id:"dialogue",label:"日常對白",
      guide:"讓交談帶著故事走。依交情、場合和各自忙著做的事，寫出人物各有的選字、語速、改口與玩笑。把小動作穿進真正需要停頓的地方。對話要回應對方，也容許理解偏差，別輪流交代背景或每句都拋問題。",
      sample:"「我喔？我今天想走路回家啊」\n車門一開，雨就斜著潑進來。他往後躲了一步，自己先笑了\n「好啦，送妳到巷口」"},
    {id:"script",label:"劇本原調",
      guide:"依劇本原有的文風、敘事距離和段落節奏寫作。若未指定，沿用本局已建立的語氣，不另套用固定文風。"}
  ];
  // Zero still selects the default goal for existing saves and older clients.
  const wordRange={defaultWords:1100,presets:[0,500,1000,1500,2000,3000]};
  const emotions=[
    {id:"low",label:"清淡",hint:"讓事情本身帶動故事，感情只留一點痕跡",guide:"以事件、對白中的資訊和具體動作為主。情感只留一個細微痕跡，不反覆放大心緒。"},
    {id:"subtle",label:"含蓄",hint:"把在意藏進停頓、習慣和沒說完的話",guide:"藉改口、短暫沉默、平日習慣的細微改變留下情緒，讓讀者自己察覺，不急著點明。"},
    {id:"natural",label:"自然",hint:"跟著人物關係和當下情境起伏",guide:"依處境和人物關係安排情緒的輕重，日常處放鬆，到了真正有所觸動的地方才停留。"},
    {id:"rich",label:"濃厚",hint:"多寫心緒的轉折，以及一件事留下的餘韻",guide:"在關鍵處多停一會，寫出在意如何浮現、被掩飾又留下餘韻，讓人物前後的言行顯出內在波動。"},
    {id:"intense",label:"強烈",hint:"放大這一幕原有的拉扯、喜悅或不安",guide:"抓住這一幕最強烈的真實感受，寫清觸發、壓抑、流露和餘波。用具體選擇與矛盾帶出張力，不靠喊叫、哭泣或堆疊形容詞。"}
  ];
  const balances=[
    {id:"narration",label:"敘事多",guide:"多用行動、場景變化和可察覺的反應推進，讓少數關鍵台詞落在最有分量的時刻。"},
    {id:"balanced",label:"均衡",guide:"依照現場節奏自然交替敘述與台詞，不強求固定比例。"},
    {id:"dialogue",label:"對白多",guide:"當場景允許交談時，讓角色接話、改口和回應來推進，旁白只留下必要的動作與變化。不替玩家補話。"}
  ];
  function writingPreference(value){
    if(value!=null&&(typeof value!=="object"||Array.isArray(value)))return null;
    const {style=writingStyles[0].id,prompt="",words=0,emotion="natural",balance="balanced"}=value??{};
    if(typeof prompt!=="string"||prompt.length>writingLimit||!writingStyles.some(s=>s.id===style))return null;
    if(!Number.isSafeInteger(words)||words<0)return null;
    if(!emotions.some(s=>s.id===emotion)||!balances.some(s=>s.id===balance))return null;
    return {style,prompt:prompt.trim(),words,emotion,balance};
  }
  function chapterTarget(words){
    return words||wordRange.defaultWords;
  }
  // Count visible prose across views. Reprinting a paragraph or a long
  // sentence with different spacing or punctuation does not add new prose.
  function chapterSize(chapter){
    const parts=Array.isArray(chapter?.views)?chapter.views.map(v=>v?.text):[chapter?.scene];
    if(!parts.length||parts.some(t=>typeof t!=="string"||!t.trim()))return {total:0,unique:0,paragraphs:0};
    const lines=new Set(),sentences=new Set();
    let total=0,unique=0;
    for(const raw of parts.join("\n").split(/[\r\n]+/)){
      const line=raw.replace(/[\s\p{Cf}]/gu,"");
      total+=Array.from(line).length;
      if(!line||lines.has(line))continue;
      lines.add(line);
      for(const part of line.match(/[^。！？!?]*[。！？!?]+[」』”）]*|[^。！？!?]+$/gu)||[]){
        const key=part.replace(/[\p{P}\p{S}]/gu,"");
        if(!key||key.length>=12&&sentences.has(key))continue;
        if(key.length>=12)sentences.add(key);
        unique+=Array.from(part).length;
      }
    }
    return {total,unique,paragraphs:lines.size};
  }
  function completeChapter(chapter,writing){
    const options=writingPreference(writing);
    if(!options)return false;
    // A complete scene can be shorter than the writing goal. Keep the same
    // fragment and repetition guards in the reader and the Worker.
    const {unique,total}=chapterSize(chapter);
    return unique>=Math.min(50,chapterTarget(options.words))&&total-unique<=Math.max(60,unique/3);
  }
  // The stored beat is the NEXT scene. Old saves and incomplete replies need
  // the same actions in the reader, rewrite preview and Worker, without a reroll.
  const priestActions=[
    ["我伸手試試，能不能碰到那道影子","我往後退一步，看看它會不會跟著動","我閉上眼，仔細聽聲音從哪裡來"],
    ["我試著記住夢裡最後一個畫面","我動了動手指，摸索身下的觸感","我先不睜眼，聽聽四周的動靜"],
    ["我伸手開燈，看看房裡有哪裡不對","我坐起來，先找點水喝","我摸到手機，把還記得的夢寫下來"],
    ["我捏住紙角，小心地把信攤開來讀","我先看落款，再從頭讀起","我把信拿到光線亮一點的地方，逐行往下讀"],
    ["我把信翻過來，檢查背面有沒有字","我拿出手機，先把這封信拍下來","我盯著那行落款，試著認出是誰的字"]
  ];
  const tonight=["我留在這裡，查一下教堂開門的時間","我把信收好，給明早設個鬧鐘"];
  const everyday=["我先不出聲，仔細看看周圍的動靜","我想把剛才沒弄懂的地方問清楚","我退開一點，給自己留點時間想想"];
  const visit="明天一早去教堂";
  function priestChoices({choices,ending,progress}) {
    if(ending)return [];
    const actions=new Set();
    for(const action of Array.isArray(choices)?choices:[]){
      if(typeof action==="string"&&action.trim())actions.add(action.trim());
    }
    // Once the player has decided to go, reserve one slot for an explicit
    // next-day command that cloisterContext recognizes, even in legacy saves.
    const ready=progress?.beat===4&&progress.ready;
    if(ready)actions.delete(visit);
    const fallback=ready?tonight:priestActions[progress?.beat]||everyday;
    for(const action of fallback){
      if(actions.size>=(ready?2:3))break;
      actions.add(action);
    }
    const result=[...actions].slice(0,ready?4:5);
    if(ready)result.push(visit);
    return result;
  }
  // Keep the same opening chapters for seven turns at a time. The next
  // block overlaps by four chapters, with the rolling recap for older events.
  // Derive it from the pre-turn count so reopening, rewinding and retrying
  // use the same slice. Never mutate or truncate the saved history.
  function recentChapters(history,turn){
    if(!Array.isArray(history)||!Number.isSafeInteger(turn)||turn<=0)return [];
    const count=turn<4?turn:4+(turn-4)%7;
    return history.slice(-count).map(row=>({
      action:typeof row?.action==="string"?row.action.trim().slice(0,1200):"",
      scene:typeof row?.scene==="string"?row.scene.trim().slice(-3200):""
    }));
  }
  globalThis.NovelBooks={recentChapters,priestChoices,books,fields,initial,bands,phases,writingStyles,writingLimit,wordRange,emotions,balances,writingPreference,chapterTarget,chapterSize,completeChapter};
})();
