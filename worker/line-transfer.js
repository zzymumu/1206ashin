// LINE's simulated wallet accepts an action only on the current private turn.
// Neither a sentence in a reply nor a line in stored history is an action.
const traditional = {
  转:"轉",账:"帳",帐:"帳",賬:"帳",汇:"匯",钱:"錢",给:"給",帮:"幫",请:"請",块:"塊",
  万:"萬",两:"兩",还:"還",没:"沒",别:"別",费:"費",个:"個",笔:"筆",发:"發",红:"紅",
  点:"點",为:"為",吗:"嗎",过:"過",来:"來",够:"夠",买:"買",台:"臺",妳:"你",带:"帶",
  宝:"寶",贝:"貝",亲:"親",爱:"愛",车:"車",这:"這",现:"現",刚:"剛",让:"讓",学:"學",
  后:"後",饭:"飯",药:"藥",医:"醫",开:"開",绝:"絕",会:"會",愿:"願",经:"經",错:"錯"
};
function plain(text){
  return String(text||"").normalize("NFKC").replace(/[一-龥]/gu,c=>traditional[c]||c)
    .replace(/\s+/g,"").replace(/(\d),(?=\d{3}(?:\D|$))/g,"$1");
}
function userText(message){
  if(message?.role!=="user"||typeof message.content!=="string")return "";
  // The client appends a quote to the actual message and may combine consecutive
  // user bubbles. Do not take an instruction from quoted or earlier text.
  const text=message.content.trim().split(/\n{2,}/).at(-1).split("\n（她正在引用")[0];
  if(!text||/\[\[|【系統|【系统|^\[(?:投票|位置資訊|行事曆|聯絡資訊)\]|https?:\/\//i.test(text))return "";
  return plain(text.replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|《[^》]*》/g,""));
}
const numberSource="(?:[0-9]+(?:\\.[0-9]+)?[千萬]?|[零〇一二兩三四五六七八九十百千萬]+)";
const currency="(?:NT\\$|NTD|TWD|新臺幣|臺幣)";
const amountOnly=new RegExp("^"+currency+"?("+numberSource+")(?:元|塊錢|塊|臺幣)?(?:給我)?(?:就好|就可以|就行|好不好|好嗎|可以嗎|行嗎|嗎|吧|啦|喔|好|好了)?[。!?,，]*$","i");

function amountValue(token){
  if(/^\d/.test(token)){
    const unit=token.endsWith("萬")?10000:token.endsWith("千")?1000:1;
    const value=Number(unit===1?token:token.slice(0,-1))*unit;
    return Number.isSafeInteger(value)&&value>0&&value<=999999999?value:0;
  }
  const digits="零一二三四五六七八九",units={十:10,百:100,千:1000,萬:10000};
  const chars=token.replace(/兩/g,"二").replace(/〇/g,"零");
  if(!/[十百千萬]/.test(chars))return Number(Array.from(chars,c=>digits.indexOf(c)).join(""));
  let high=0,sum=0,digit=0,previous=0;
  for(const c of chars){
    if(c==="零"){previous=0;digit=0;continue}
    if(digits.includes(c)){
      if(digit)return 0;
      digit=digits.indexOf(c);continue;
    }
    const unit=units[c];
    if(!unit||previous&&unit>=previous&&unit!==10000)return 0;
    if(unit===10000){
      if(high||!sum&&!digit)return 0;
      high=(sum+digit)*10000;sum=0;
    }else{
      if(!digit&&unit!==10)return 0;
      sum+=(digit||1)*unit;
    }
    digit=0;previous=unit;
  }
  // Colloquial 三萬五 and 一千二, distinguished from 三萬零五.
  return high+sum+digit*(previous>10?previous/10:1);
}
const refused=/(?:不用|不必|不要|不需要|別|先不|拒絕|不用再|不想|不准|禁止|沒有要|沒叫|沒讓|不可以|取消|算了|退回|退還|已收|收到(?:錢|款|了)|開玩笑|代付)/;
const direct=/^(?:寶寶?|寶貝|哥哥|老公|親愛的|阿信|怪獸)?(?:你|能不能|可不可以|能否|可以|願意|能|請|幫我|麻煩|麻烦|拜託|拜托|給我|想請|我想請|我要你|快|直接|現在|先|再|就|來){0,7}(轉帳|轉個帳|轉錢|匯款|打款|打錢|轉|匯|借我|借給我|給我|給我發|發給我|發)(?:一筆|個|點)?(?:給我一筆|給我|我|過來)?(?:一筆|個|點)?(.*)$/u;
function requested(text){
  if(!text||refused.test(text)||/(?:為什麼|為什么|怎麼|怎么|哪裡|哪里|為何|上次|昨天|之前|假如|如果|明天|等一下|晚點|下次|剛才|剛剛|你又|給他|給她|給你|教我|是不是|轉錯|紀錄|记录)/.test(text))return null;
  for(const clause of text.split(/[，,。！？!?；;]/)){
    const m=direct.exec(clause);
    if(!m)continue;
    const [_,verb,tail]=m;
    const amount=amountOnly.exec(tail);
    if(amount){
      // An unqualified "給我三個" or "發500" isn't a money request.
      if(/^(給我|發|發給我|給我發)$/.test(verb)&&!/(?:NT\$|TWD|NTD|元|塊|幣)/i.test(tail))continue;
      const value=amountValue(amount[1]);
      if(value>0&&value<=999999999)return {amount:value};
      return null;
    }
    if(/^(?:錢|零用錢|生活費|紅包|車費|餐費|房租|一筆錢|點錢|個紅包)(?:給我)?(?:好不好|好嗎|可以嗎|嗎|吧|啦)?$/.test(tail))return {amount:0};
    if(/^(?:轉帳|轉個帳|轉錢|匯款|打款|打錢)$/.test(verb)&&/^(?:好不好|好嗎|可以嗎|嗎|吧|啦)?$/.test(tail))return {amount:0};
  }
  return null;
}
function financialNeed(text){
  if(!text||refused.test(text)||/(?:他|她|朋友|同事|昨天|上次|以前|如果|假如|開玩笑|明明|哪有|並非|笑死|轉帳|匯款|打錢)/.test(text))return false;
  return /(?:我|最近|這個月|今天|現在|手上|身上|真的|^)(?:已經|快|都|真的|完全|現在|突然)?(?:沒有?錢|缺錢|錢不夠|需要錢|付不起|繳不起|交不起|沒帶錢)|(?:房租|學費|生活費|車費|餐費|飯錢|醫藥費|零用錢)(?:我)?(?:還差|不夠|付不起|繳不起|交不起|不太夠)/.test(text);
}

// Only a direct reply to a money question can give a bare number its meaning.
function replyAmount(history,text){
  const amount=amountOnly.exec(text);
  const previous=history.at(-2);
  if(!amount||previous?.role!=="assistant"||typeof previous.content!=="string")return 0;
  const question=plain(previous.content);
  if(refused.test(question)||/(?:之前|上次|昨晚|昨天|剛剛|已經|轉了|匯了|退了|你轉給我|你匯給我)/.test(question))return 0;
  if(!/(?:多少|幾塊|几塊|金額|金额|說個數字|说個数字)/.test(question))return 0;
  const transferQuestion=/(?:轉帳|匯款|轉給你|匯給你|轉多少(?:錢|給你)|匯多少|借你多少|給你轉|給你匯|要我轉多少)/.test(question);
  if(!transferQuestion){
    const followUp=/^(?:那|你|想|要|需要|大概|講|說|说|告訴我|告诉我|個)*(?:多少(?:錢)?|幾塊|几塊|金額|金额|數字|数字)(?:呢|啊|呀|啦|好|就好)?[?。!]*$/.test(question);
    if(!followUp||!requested(userText(history.at(-3))))return 0;
  }
  const value=amountValue(amount[1]);
  return value<=999999999?value:0;
}

export function lineTransferContext(body,lead,voice){
  if((body.characterId||lead)!==lead||voice||body.voiceReplyMode||body.voiceRequested||
     body.channelMode&&body.channelMode!=="line"||body.groupMode||body.roleFriendChat||body.friendRequest||
     body.gameMode||body.gameShopPay||body.requestSongRecommendation||body.proactiveMessage)return null;
  const messages=Array.isArray(body.messages)?body.messages:[];
  const text=userText(messages.at(-1));
  const explicit=requested(text);
  const amount=explicit?.amount||replyAmount(messages,text);
  if(!explicit&&!amount&&!financialNeed(text))return null;
  if(body.hasPendingLineTransfer===true)return {pending:true};
  const turnId=body.lineTransferTurn;
  if(turnId!==undefined&&(typeof turnId!=="string"||!/^[a-f0-9-]{36}$/i.test(turnId)))return null;
  return {turnId,amount};
}

export function transferInstruction(ctx,scale){
  if(!ctx)return "";
  if(ctx.pending)return "玩家已有一筆 LINE 轉帳尚待處理，請勿再轉帳或聲稱已轉出新款項。";
  return [
    "【LINE 模擬轉帳】只限本輪。依當下人設、年份、關係和你們的對話決定是否幫忙，遵守故事文件的限制。談論花費、請客、分享商品、過去的事和未來的承諾都不算完成轉帳。",
    ctx.amount?"若決定轉帳，本次指定金額為 NT$"+ctx.amount+"，文字與標記都要符合這個數字。":scale,
    "只有現在確實決定給玩家轉錢時，才在自然回覆的最後另起一行輸出唯一標記 [[LINE_TRANSFER:金額|備註]]。金額是正整數新臺幣，不加逗號，備註最多20字。沒轉就不輸出標記，也別說已轉帳。"
  ].filter(Boolean).join("\n");
}

export function parseLineTransferMarker(value,ctx,convert){
  const raw=String(value||"").trim();
  const text=raw.replace(/\[\[\s*LINE_TRANSFER\b[^\]\r\n]*(?:\]\]?|$)/gim,"").replace(/\n{3,}/g,"\n\n").trim();
  const no={text,transfer:null};
  if(!ctx||ctx.pending||!text||(raw.match(/\[\[\s*LINE_TRANSFER\b/gi)||[]).length!==1)return no;
  const marker=/\n[ \t]*\[\[LINE_TRANSFER:([1-9]\d{0,8})(?:\|([^\[\]\r\n]{0,80}))?\]\]$/.exec(raw);
  if(!marker||/\[\[(?:LINE_COMMERCE_PAY|SHOP_PAY):|【系統背景資料|【系统背景资料/.test(raw))return no;
  if(/(?:沒有|沒|尚未|不會|不能|不想|不用|不(?=轉|匯)|別|不要|晚點|明天|等一下|等下|下次|待會|之後|等我).{0,10}(?:轉|匯|打款|打錢|請你)|(?:轉|匯)給[他她]/.test(plain(text)))return no;
  const amount=ctx.amount||Number(marker[1]);
  if(!Number.isSafeInteger(amount)||amount<1||amount>999999999||amount===1&&ctx.amount!==1)return no;
  return {text,transfer:{amount,note:convert((marker[2]||"").trim()).slice(0,80),...(ctx.turnId?{turnId:ctx.turnId}:{})}};
}
