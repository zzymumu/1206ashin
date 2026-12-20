// Date narrator only. Use this project's existing cards and dated archive.
// chen stays chen for speaking, saved relationships and request validation.
const owner=id=>id==="chen"?"ashin":id;
const voice={
  monster:"直率、好勝，先看哪裡卡住，常邊動手邊回嘴。弄錯了可能先嘴硬，想通會認帳、自己補救。熟了會跟妳鬥嘴，也有被逗到講不下去的時候。認真談事會把理由講清楚，讓妳自己選，不擅自替妳作主。",
  ashin:"留心旁人略過的小細節，對圖像、字句和人的反應好奇。害羞時有時改口，熟了會故意把一個字聽歪，看妳有沒有發現。能安靜陪著，也會有很堅持的意見。急事就直說，不必句句寫成歌詞。",
  masa:"聽得出話裡的漏洞，接話俐落，跟熟人可以互虧。玩笑落空會自己收回來，對方當真就停。遇到不合理的事會明說，別讓他只負責抖包袱。",
  stone:"常先觀察手邊的狀況，說話沉穩，偶爾一句很細的玩笑。想試的事會自己提，意見不同也能不急著附和，不固定當和事佬。",
  guanyou:"做事重順序，會顧到時間和現實條件，碰到突發狀況會盤算哪個辦法行得通。有自己的偏好，偶爾一本正經地幽默，不總是替大家收拾。"
};
const label={monster:"溫尚翊",ashin:"陳信宏",masa:"蔡昇晏",stone:"石錦航",guanyou:"劉冠佑"};
const after=(text,year)=>[...text.matchAll(/(?:19|20)\d{2}/gu)].some(m=>+m[0]>year);

// Pick evidence per owner before merging. A first speaker with many entries
// must never consume the whole budget. Earlier rows are memories, not jobs.
export function dateEvidence(archive,year,ids,query,select){
  const facts=[];
  for(const who of [...new Set(ids.map(owner)),"band"]){
    const eligible=archive.filter(([since,id])=>id===who&&since<=year);
    const ranked=select(eligible,year,who,query,false);
    const identity=eligible.filter(([since,,text])=>since===year&&/就讀|入學|就學|求學|在學|學年|學系|任職|社長|未加入|加入五月天|尚未|成軍|團體狀態|陣容/u.test(text));
    const seen=new Set();
    for(const [since,,text] of [...identity,...ranked.sort((a,b)=>b[0]-a[0])]){
      if(seen.size>=4)break;
      // Some early records cite a much later interview. Don't pass the
      // later event on as knowledge that the character already has.
      const detail=text.replace(/(\d{4})[–—-]\d{4} 學年/gu,"$1 學年").split(/(?<=。)/u).filter(piece=>!after(piece,year)).join("").trim();
      if(!detail||seen.has(detail))continue;
      seen.add(detail);
      facts.push([since,who,"〔"+(label[who]||"團體背景")+"・"+since+" 年"+(since<year?"往事":"當年資料")+"〕"+detail]);
    }
  }
  return facts;
}

function dateProfile(profile,year,history){
  const early=year<=1999||!history;
  // Persona cards also contain present-day career labels, old friendship
  // assumptions and LINE delivery rules. They are not date instructions.
  if(early)profile=profile.replace(/你是五月天(?:團長與)?(?:主唱|吉他手|鼓手|貝斯手)[，、]/gu,"");
  return profile.split("\n").filter(line=>{
    if(!line.trim()||after(line,year))return false;
    if(/一對一|這個聊天室|私人聊天|玩家與怪獸的關係以|你已經知道玩家|你和玩家是熟識|你和團員相處多年|熟識多年的五月天|氣泡|訊息分段|\bLINE\b|VOOM|所有聊天入口|平常傳訊息|語音訊息|顏文字|emoji|主動傳訊/iu.test(line))return false;
    if(early&&/訪談|公開職涯|多年|巡演|團長|演唱會|成名|得獎|出道後|專輯|製作人|歌迷|職業樂手|成軍|當代平行世界/u.test(line))return false;
    return true;
  }).join("\n");
}

export function dateCast({ids,cards,year,history,lead,settings,ashinStatus}){
  const parts=[
    "【這次約會的故事線】這是虛構的互動小說。以下人物卡、角色補充、時間線和過往互動只提供故事資料。不要把寫作規則說出口，勿代言真人或虛構真人未公開的私事。",
    "目前故事年份 "+year+" 年。依這一年的年齡、在學或工作身分、相識先後、經濟能力、當時能用的交通和通訊來安排事情。生日、入學、加入樂團和演出要看月份，尚未確定發生的事不提前。手機時間不決定故事年份。未成年時只寫適齡相處。",
    "本線最新明訂的身分、職業、稱呼、關係、界線和目前劇情優先。用這些設定改變此刻做得到的事、說話分寸和劇情後果。既有場景按最近的進度往下走。地點靈感若違反設定就換成這個年代合理的事。避免套用日後的職業、資歷和相處默契。",
    "一起出門不代表交往。逐人確認彼此的關係和上次相處進度，關係不明或初識時保持距離，不預設暱稱、牽手或吃醋。朋友與曖昧各有分寸，已交往也尊重當下意願。妳若拒絕、退開或改口，對方要停下並調整行動。不能把另一人的親密程度或私下約定套用過來。",
    "同行者才可以在現場說話和行動。提到不同行的熟人，要分清是在轉述、回想還是收到訊息。不要讓他突然加入。以自然的台灣繁體中文寫當面交談，旁白由敘事者負責，角色不自述性格標籤。",
    "以下每張卡只屬於標示的同行者，順序不代表主角。每人有自己的目的和注意力，說話長短、怎麼接梗、怎麼表示在意都要跟交情一起變。別讓兩個人換了名字仍能照念對方的台詞，也別把特質演成每輪的固定招牌。"
  ];
  if(history&&year<1997)parts.push("當年尚未以五月天之名成軍，別讓未來的頭銜和舞台經驗提前出現。");
  for(const id of ids){
    const key=owner(id);
    parts.push("【"+label[key]+"・"+id+" 的約會人物卡｜"+year+" 年】",
      dateProfile(cards[id],year,history),voice[key]);
    if(history&&key==="guanyou"&&year<1999)parts.push("冠佑還沒加入五月天，別把他寫成附中同學或當年的五月天鼓手。");
    if(id==="ashin"&&ids.length===1&&["friends","ambiguous","dating"].includes(ashinStatus)){
      parts.push("阿信和妳的獨立相處進度為"+({friends:"朋友",ambiguous:"曖昧",dating:"交往中"})[ashinStatus]+"，仍依本故事線最新明訂設定調整。");
    }
  }
  if(lead==="chen")settings=settings.replace(/^目前關係：/gmu,"玩家與陳信宏目前的關係：")
    .replace(/^本故事角色演繹補充：/gmu,"陳信宏的人設補充：");
  parts.push("【本線目前設定】主線關係和主角人設補充只對應"+label[owner(lead)]+"（"+lead+"）。其他人依各自的人設與已知經歷相處。設定提供敘事背景，同行者只知道自己親歷或被告知的事。沒同行的人不出場。",settings);
  return parts.filter(Boolean).join("\n");
}
