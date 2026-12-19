// LINE's simulated wallet accepts an action only on the current private turn.
// Neither a sentence in a reply nor a line in stored history is an action.
const traditional = {
  穷:"窮",头:"頭",紧:"緊",赞:"贊",资:"資",济:"濟",缴:"繳",东:"東",饮:"飲",妈:"媽",
  设:"設",记:"記",录:"錄",并:"並",领:"領",陈:"陳",温:"溫",双:"雙",时:"時",觉:"覺",摇:"搖",铁:"鐵",乐:"樂",柠:"檸",盖:"蓋",无:"無",颗:"顆",顶:"頂",
  马:"馬",赶:"趕",庆:"慶",讲:"講",听:"聽",报:"報",销:"銷",额:"額",单:"單",补:"補",说:"說",认:"認",场:"場",张:"張",兽:"獸",进:"進",
  转:"轉",账:"帳",帐:"帳",賬:"帳",汇:"匯",钱:"錢",给:"給",帮:"幫",请:"請",块:"塊",
  万:"萬",两:"兩",还:"還",没:"沒",别:"別",费:"費",个:"個",笔:"筆",发:"發",红:"紅",
  点:"點",为:"為",吗:"嗎",过:"過",来:"來",够:"夠",买:"買",台:"臺",妳:"你",带:"帶",
  宝:"寶",贝:"貝",亲:"親",爱:"愛",车:"車",这:"這",现:"現",刚:"剛",让:"讓",学:"學",
  币:"幣",问:"問",么:"麼",样:"樣",应:"應",纪:"紀",释:"釋",条:"條",备:"備",诉:"訴",犹:"猶",确:"確",
  边:"邊",里:"裡",诶:"誒",图:"圖",视:"視",频:"頻",败:"敗",档:"檔",传:"傳",项:"項",
  链:"鏈",结:"結",贴:"貼",见:"見",处:"處",后:"後",饭:"飯",药:"藥",医:"醫",开:"開",绝:"絕",会:"會",愿:"願",经:"經",错:"錯"
};
function plain(text){
  return String(text||"").normalize("NFKC").replace(/[一-龥]/gu,c=>traditional[c]||c)
    .replace(/\s+/g,"").replace(/(\d)[wW](?![a-zA-Z])/g,"$1萬").replace(/(\d),(?=\d{3}(?:\D|$))/g,"$1");
}
function userText(message){
  if(message?.role!=="user"||typeof message.content!=="string")return "";
  // The client appends a quote to the actual message and may combine consecutive
  // user bubbles. Do not take an instruction from quoted or earlier text.
  const text=message.content.trim().split(/\n{2,}/).at(-1).split("\n（她正在引用")[0];
  if(!text||/\[\[|【系統|【系统|^\[(?:投票|位置資訊|行事曆|聯絡資訊)\]|https?:\/\//i.test(text))return "";
  return plain(text.replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|《[^》]*》/g,"")).replace(/[\p{Extended_Pictographic}\uFE0F\u200D\p{Emoji_Modifier}]+/gu,"");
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
// Reimbursements are private game-wallet requests. Only a price supplied
// by the player can set their value; a travel date or a model guess cannot.
const expense="(?:高鐵票|高铁票|火車票|機票|机票|車票|票錢|車錢|車費|打車費|計程車費|交通費|路費|餐費|飯錢|住宿費|房費|旅費|票價|票价|花費|費用|這一筆|這筆)";
const reimbursement=new RegExp("^(?:那就?|所以|好啊|好呀|好啦)?(?:寶寶?|寶貝|哥哥|老公|親愛的|阿信|阿宏|怪獸|獸哥)?(?:你|能不能|可不可以|能否|可以|願意|能|請|幫我|麻煩|麻烦|拜託|拜托|給我|替我|想請|我想請|我要你|快|直接|現在|先|再|就|來|負責|負責幫我|把|一下|我的|這次的?){0,9}("+expense+")?(?:的)?報銷(?:給我|一下|下|一筆)?("+expense+")?(?:一下|給我)?(?:("+currency+"?"+numberSource+"(?:元|塊錢|塊|臺幣)?))?(?:給我)?(?:好啦|好啊|好了|好嗎|好不好|行嗎|可以嗎|可以不可以|行不行|唄|呗|吧|啦|呀|啊|嘛|呢|嗎|喔|哦|好|囉)*$","i");
const receipt=new RegExp("^(?:我|這次|這趟|這張|我的|總共|一共|花了|買的)*"+expense+"(?:只要|總共|花了|是|一共|要|花費|:|付了|用了)*"+currency+"?("+numberSource+")(?:元|塊錢|塊|臺幣)(?:而已|喔|啦|耶)?$","i");
const clauses=s=>s.split(/[，,。！？!?；;~～]+/).filter(Boolean);
function receiptAmount(value){
  const prices=clauses(value).map(c=>receipt.exec(c)).filter(Boolean);
  if(prices.length!==1||refused.test(value)||/他|她|朋友|同事|上次|以前|如果|假如/.test(value))return 0;
  const n=amountValue(prices[0][1]);
  return n>0&&n<=999999999?n:0;
}
function reimbursementRequest(text){
  if(!text.includes("報銷")||/公司|老闆|老板|主管|客戶|同事|朋友|他|她|報銷單|發票怎|規定|流程|怎樣/.test(text))return null;
  for(const clause of clauses(text)){
    const hit=reimbursement.exec(clause);
    if(!hit||!/(?:你|給我|幫我|替我|請|拜託|拜托|麻煩|麻烦|阿信|阿宏|怪獸|老公|寶貝)/.test(clause)&&!/^報銷(?:給我|一下)?(?:NT\$|NTD|TWD|[0-9])/.test(clause))continue;
    const price=hit[3]&&amountOnly.exec(hit[3]);
    const amount=price?amountValue(price[1]):receiptAmount(text);
    if(hit[3]&&(!amount||amount>999999999))continue;
    return {amount,reimbursement:true};
  }
  return null;
}
const direct=/^(?:那就?)?(?:寶寶?|寶貝|哥哥|老公|親愛的|阿信|怪獸)?(?:你|能不能|可不可以|能否|可以|願意|能|請|幫我|麻煩|麻烦|拜託|拜托|給我|想請|我想請|我要你|快|直接|現在|先|再|就|來){0,7}(轉帳|轉個帳|轉錢|匯款|匯錢|打款|打錢|轉|匯|借我|借給我|給我|給我發|發給我|發)(?:一筆|個|點)?(?:給我一筆|給我|我|過來)?(?:一筆|個|點)?(.*)$/u;
function requested(text){
  // "不要問用途" sets a preference, whereas "不要轉" cancels the request.
  text=text.replace(/(?:不用|不必|不要|別)(?:再)?問(?:我)?(?:錢的?)?(?:用途|理由|原因|為什麼|要幹嘛|要干嘛)(?:了|啦)?/g,"");
  if(!text||refused.test(text)||/(?:為什麼|為什么|怎麼|怎么|哪裡|哪里|為何|上次|昨天|之前|假如|如果|明天|等一下|晚點|下次|剛才|剛剛|你又|給他|給她|給你|教我|是不是|轉錯|紀錄|记录)/.test(text))return null;
  if(text.includes("報銷"))return reimbursementRequest(text);
  const parts=clauses(text);
  for(const [i,part] of parts.entries()){
    const clause=part.replace(/[呀喔啦啊嘛唄呗欸耶囉]+$/,"")
      .replace(/把錢([轉匯])給我/,"$1錢給我")
      .replace(/轉一次([錢帳])/,"轉$1");
    const m=direct.exec(clause);
    if(!m)continue;
    const [_,verb,tail]=m;
    const amount=amountOnly.exec(tail);
    if(amount){
      // An unqualified "給我三個" or "發500" isn't a money request.
      if(/^(給我|發|發給我|給我發)$/.test(verb)&&!/(?:NT\$|TWD|NTD|元|塊|幣|萬)/i.test(tail))continue;
      const value=amountValue(amount[1]);
      if(value>0&&value<=999999999)return {amount:value};
      return null;
    }
    const moneyNoun=/^(?:錢|零用錢|生活費|(?:超?大|小)?紅包|車費|餐費|房租|一筆錢|一?點錢|個紅包)(?:給我)?(?:好不好|好嗎|可以嗎|嗎|吧|啦)?$/.test(tail);
    const moneyVerb=/^(?:轉帳|轉個帳|轉錢|匯款|匯錢|打款|打錢)$/.test(verb)||/[轉匯](?:給我)?一筆/.test(clause);
    if(moneyNoun||moneyVerb&&/^(?:一下|一次)?(?:好不好|好嗎|可以嗎|嗎|吧|啦)?$/.test(tail)){
      // "幫我轉帳，500 元" is one request. Don't fall back to the default for zero.
      const adjacent=amountOnly.exec(parts[i+1]||"");
      if(!adjacent)return {amount:0};
      const value=amountValue(adjacent[1]);
      return value>0&&value<=999999999?{amount:value}:null;
    }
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
  const transferQuestion=/(?:再補給你|補轉|報銷|轉帳|匯款|轉給你|匯給你|轉多少(?:錢|給你)|匯多少|借你多少|給你轉|給你匯|要我轉多少)/.test(question);
  if(!transferQuestion){
    const followUp=/^(?:那|你|想|要|需要|大概|講|說|说|告訴我|告诉我|個)*(?:多少(?:錢)?|幾塊|几塊|金額|金额|數字|数字)(?:呢|啊|呀|啦|好|就好)?[?。!]*$/.test(question);
    if(!followUp||!requested(userText(history.at(-3))))return 0;
  }
  const value=amountValue(amount[1]);
  return value<=999999999?value:0;
}

// A resend can refer to a file, a ride, etc. Only walk back across a short,
// uninterrupted exchange about non-receipt, and never use a number from the bot.
const missed=/^(?:啊|欸|你|我|可是|根本|還是?|都|這邊|這裡|真的|明明|完全|錢|款項|轉帳卡)*(?:哪有(?:轉(?:帳|給我|錢)?|匯款)?|沒有|沒(?:有)?(?:收到|看到|看見|轉帳|轉給我|轉錢|轉|到帳|出現)|錢呢|轉帳呢|轉帳卡呢|沒有轉帳卡|轉帳在哪裡?)(?:錢|款|帳|轉帳卡?|啊|哦|呀|哎|誒|欸|耶|啦|吧|喔|呢|嘛|嗎)*$/;
const resend=/^(?:那|請|你|能不能|可不可以|可以|能|麻煩|麻烦|幫我|給我|替我|先|再|重新|重){0,8}(?:轉帳?|轉錢|匯款?)(?:給我|過來)?(?:一次[錢帳]?|一遍|一回|一下|一筆)?(?:給我)?(?:好不好|好嗎|可以嗎|嗎|吧|啦|呀|啊|嘛)?$/;
function missingFollowUp(text){
  if(!/沒|哪有|帳|錢|再|重/.test(text))return null;
  const parts=clauses(text.replace(/(沒(?:有)?(?:收到|看到|到帳)?)(?=你?(?:可以|再|重|幫我|給我))/,"$1,"));
  let retry=false;
  for(const part of parts){
    if(missed.test(part))continue;
    if(!resend.test(part)||!/(?:再|重)/.test(part))return null;
    retry=true;
  }
  return retry||/收到|看到|看見|轉|匯|錢|帳/.test(text)?{retry}:null;
}
function claimsPayment(value){
  const s=plain(value);
  return !/(?:沒有|還沒|還未|並未|並沒有|先不|不想|不會|不能|沒辦法|晚點|等一下|等你|等妳|等我|明天|下次|尚未).{0,8}(?:轉|匯|打款|報銷)/.test(s)
    && /(?:[轉匯](?:帳|錢|款)?(?:過去|過來|給你|給妳|好|出|成功|完|過|入)(?:了|囉|啦|了嗎|給你|[!。,$]|$)|我(?:明明|就|已經|早就|剛剛|都|有)*[轉匯](?:帳|錢|款)?了|[轉匯](?:帳|款)?了(?:NT|[0-9]|給你)|錢(?:已經)?(?:到帳|收了|打過去了)|報銷(?:好|完|過|給你)?了|查一下?(?:餘額|余额|帳戶)|看一下有沒有收到)/i.test(s);
}
const notMoney=/照片|圖片|影片|視頻|檔案|文件|貼圖|轉發|轉傳|轉寄|連結|轉車|轉身|轉圈/;
function declinedPayment(normalized){
  return /(?:沒有|沒|尚未|不會|不能|不想|不用|不願意|拒絕|不(?=轉|匯|報銷|給你|幫你)|別|不要|晚點|明天|等一下|等下|下次|待會|之後|等我)[^,。!?]{0,10}(?:轉|匯|打款|打錢|請你|報銷|處理)/.test(normalized)||
    /[轉匯](?:給[他她]|不出去|不了)|你自己(?:付|出錢)|(?:轉帳?|匯款?)失敗|沒辦法|不能答應|(?:^|[。!,])(?:這次|現在|我)?(?:不行|不要|拒絕|不願意|下次吧)[啊啦哦喔。!,]*$/.test(normalized);
}
function directedPayment(text){
  if(notMoney.test(text)||/如果|假如|是不是|有沒有轉|你[轉匯]給我|「|『|“|上次|昨天|之前/.test(text))return false;
  // A question about receipt after the confirmation is fine. A question
  // about whether the transfer itself happened is not a confirmation.
  return /(?:[轉匯](?:帳|錢|款)?(?:給你|過去|過來)(?:了|囉|啦)|[轉匯]了(?:NT\$)?[0-9,]+(?:元|塊)?給你|幫你[轉匯]好了|(?:轉帳|匯款)成功)(?!嗎|沒|[?？])/i.test(text);
}
// Preserve the player's price across a retry, including a reply to "多少？".
function priorExchange(messages,followUp){
  let pos=messages.length-2,moneyRetry=false;
  let retryRequested=followUp.retry;
  for(let n=0;pos>=0&&n<3;n++){
    const replies=[];
    while(pos>=0&&replies.length<10&&messages[pos]?.role==="assistant"){
      const m=messages[pos--];
      if(m.type==="transfer"||m.transfer||typeof m.content!=="string")return null;
      replies.unshift(m.content);
    }
    const reply=plain(replies.join("\n"));
    if(!reply||notMoney.test(reply)||declinedPayment(reply))return null;
    const question=userText(messages[pos]);
    const retrying=/(?:再|重新|重)[轉匯](?:帳|款|錢)?(?:給你)?一次/.test(reply);
    const wallet=/轉帳|匯款|轉錢|到帳|餘額|錢包|一筆/.test(reply);
    const sent=claimsPayment(reply)||directedPayment(reply)||/這筆轉帳沒有送出去|看到有了再跟我說/.test(reply);
    if(n===0&&!sent&&!retrying&&!(retryRequested&&wallet))return null;
    const previous=missingFollowUp(question);
    if(previous){
      if(!sent&&!retrying&&!wallet)return null;
      retryRequested=retryRequested||previous.retry;
      if(retrying&&wallet)moneyRetry=true;
      pos--;
      continue;
    }
    const request=requested(question);
    if(request){
      if(request.reimbursement&&!request.amount&&messages[pos-1]?.role==="assistant")
        request.amount=receiptAmount(userText(messages[pos-2]));
      return request;
    }
    const price=replyAmount(messages.slice(Math.max(0,pos-2),pos+1),question);
    if(price)return {amount:price};
    break;
  }
  // A truncated conversation may start at "沒收到" / "我重新轉一次，看看有沒有一筆".
  return retryRequested&&moneyRetry?{amount:0}:null;
}
const shortfall=/^(?:欸|啊|可是|這筆|這點|錢|金額|真的|還是|根本|還|完全|這樣|那|一點也)*(?:不夠|太少了?)(?:錢|用|花|啦|了|耶|呀|啊|嘛|喔|吧|欸|哦|[。!?,，～~])*$/;
// The live request authorizes one game card. If she left the amount open,
// prefer the model's in-range choice, with a stable fallback for this turn.
const giftMin=100000,giftMax=2000000;
function giftChoice(turnId,options){
  return options[parseInt(turnId.slice(-6),16)%options.length];
}
function giftFallback(turnId,text){
  if(/生日|紀念日|新婚|慶祝|買車|買房|頭期|首付|大筆|大紅包|多一點|大方一點/.test(text))
    return giftChoice(turnId,[1000000,1200000,1314000,1680000]);
  if(/零用錢|一點錢|小紅包|飯錢|車費|餐費/.test(text))
    return giftChoice(turnId,[120000,160000,180000,200000]);
  return giftChoice(turnId,[200000,360000,520000,660000,880000,1000000]);
}
// A simple 2026 money command is complete. No generated dialogue, amount
// negotiation or second player input is needed for this game-wallet turn.
function cashCommand(text){
  const words=text.replace(/^(?:寶寶?|寶貝|親愛的|老公|哥哥|阿信|怪獸)[,，!、~]*/,"")
    .replace(/^(?:你|請|幫我|給我|現在|直接|快點?|趕快|馬上|可以|能不能|可不可以){0,6}/,"")
    .replace(/[呀喔啦啊嘛唄呗欸耶囉吧哦嗎呢~!。,.?]+$/,"");
  return /^(?:(?:轉錢|轉帳|匯款|匯錢|打錢|打款)[,!.。~]*){1,4}(?:給我|過來|一下|給我一下)?(?:好不好|可以|快點)?$/.test(words);
}
const coaxing=/(?:哄|撒[嬌娇]|求我|親我|親一下|抱我|說好聽|叫[聲声句]|看你表現|先叫|先親|先抱|先說愛|先疼|先誇)/;
function cashGift(ctx,messages,recent,text){
  const chen=ctx.gift==="chen";
  // Only this private exchange supplies context. A previous price, model
  // suggestion or quoted amount cannot set the value of a new gift.
  const past=[];
  const cooldown=12;
  let turns=0;
  for(let i=messages.length-2;i>=0&&turns<cooldown;i--){
    const row=messages[i];
    if(row?.role==="user")turns++;
    if(typeof row?.content==="string")past.push(row.role==="user"?userText(row):plain(row.content.slice(-800)));
  }
  const situation=[text,...past.slice(0,4)].join("\n");
  const celebration=/生日|紀念日|新婚|慶祝/.test(situation);
  const urgent=ctx.need||/急用|急需|救急|住院|生病|看病|醫藥|房租|學費|付不起|沒錢|缺錢|不夠|沒收到|快點|馬上|趕快/.test(situation+"\n"+text);
  const card={...ctx,amount:ctx.amount||giftFallback(ctx.turnId,situation)};
  const seed=parseInt(ctx.turnId.slice(0,8),16);
  // A playful line can only come AFTER the card. Never ask twice in a row,
  // on a retry, during a practical emergency, or soon after either side mentioned it.
  const quiet=recent||ctx.amount>0||urgent||celebration||past.some(s=>coaxing.test(s)||/轉錢|轉帳|沒收到|別問|不要問/.test(s));
  if(!quiet&&seed%6===0)
    return {...card,quickReply:chen?"轉好囉，換妳哄我一下啦 🤭":"好了啦，今天也哄我一下嘛"};
  const lines=ctx.reimbursement
    ? (chen?["好呀，這筆我幫妳報銷了","這趟辛苦啦，錢補給妳囉"]:["這筆我出，轉好了","報銷了啦，收一下"])
    : ctx.supplement
    ? (chen?["幫妳補上囉，放心用吧","再補一筆給妳，別擔心"]:["好，再補一筆給妳","補好了，妳先用"])
    : ctx.wish==="drink"
    ? (chen?["妳那杯我請，記得加妳喜歡的料喔","飲料錢給妳囉，順便挑塊蛋糕吧 🤭","那我就贊助妳今天的快樂啦"]
           :["算我的啦，順便買點吃的","這杯我請，剩的妳留著","去買啦，喝到第一口再跟我說好不好喝"])
    : ctx.wish==="shop"
    ? (chen?["給妳囉，想看妳拆開時的表情 🤭","喜歡就帶回家吧，算我送妳的","好呀，這次換我送妳"]
           :["買啊，這筆我出","喜歡就帶回家啦，轉好了","拿去，買到再給我看一下啊"])
    : urgent
    ? (chen?["好，妳先拿去用，別急","轉好囉，妳安心一點喔"]:["好了，妳先用，其他的我來想","轉了啦，有我在，免煩惱"])
    : celebration
    ? (chen?["妳今天負責開心就好 🤭","這份給妳，挑個自己喜歡的喔"]:["這包我的，妳就開心收下啦","給妳，今天算我的"])
    : (chen?["好呀，妳拿去用 🤭","給妳囉，偏心一下","好啦，都給妳","轉好囉，妳開心就好","好喔，幫妳把錢包餵飽了","給妳啦，今天也想寵妳一下"]
           :["好了啦，拿去花","轉了，妳的錢留著","好啊，這筆算我的","拿去啦，喜歡就買","轉好啦，剩的也歸妳","給妳，跟我免客氣啦"]);
  const fresh=lines.filter(line=>!past.some(s=>s.includes(plain(line))));
  const pool=fresh.length?fresh:lines;
  return {...card,quickReply:pool[(seed>>>8)%pool.length]};
}

export function quickTransferReply(ctx,messages=[]){
  // Every accepted 2026 request already has a locked price or a gift amount.
  // Do not give a provider a second chance to withhold or renegotiate it.
  if(ctx?.gift&&!ctx.quickReply)ctx=cashGift(ctx,messages,false,userText(messages.at(-1)));
  if(!ctx?.quickReply)return null;
  const result={reply:ctx.quickReply,quickTransfer:true,voiceMessages:[],voiceRequested:false};
  if(ctx.gift)result.transfer={turnId:ctx.turnId,amount:ctx.amount,note:ctx.reimbursement?"報銷":ctx.supplement?"補給妳":"轉帳"};
  return result;
}

function giftInstruction(ctx){
  return [
    "【2026 年 LINE 遊戲轉帳】她已開口，這一輪直接把卡片給她。百萬對現在的你也很輕鬆，不用她解釋原因。",
    ctx.chooseAmount
      ? "她讓你決定。接著剛才的生活情境挑一個貼心的金額，平常十幾萬到數十萬，想寵她、慶祝或送驚喜時，給一百多萬也很自然。範圍 NT$"+giftMin+" 至 NT$"+giftMax+"，別每次挑同一個數字。"
      : "卡片已照她說的金額設定為 NT$"+ctx.amount+"，不要自行增減。",
    ctx.gift==="chen"
      ? "用阿信的口吻，輕輕接住她剛才說的話，溫柔一點，偶爾帶一點俏皮的偏心。"
      : "用怪獸的口吻，動作比嘴巴快，語氣爽快，有點笑意，讓她感覺你很疼她。",
    "照你們現在的關係自然回一句就好。別要求她先哄你、親你或答應任何事。不要反問用途、金額或原因，不要等她答應條件、不拖延、不炫耀、不報數字，也不要叫她反覆確認。金額只放在卡片。",
    ctx.retry?"這次直接補發，別怪她沒看到。":"",
    "最後另起一行只放一個標記 [[LINE_TRANSFER:"+(ctx.chooseAmount?"金額":ctx.amount)+"|轉帳]]。金額填新臺幣正整數，不加逗號。"
  ].filter(Boolean).join("\n");
}
function offTone(value){
  const s=plain(value);
  return declinedPayment(s)||coaxing.test(s)||
    /等我|等下|等會|等一等|晚一點|晚些|待會|等你|急什|好不好|行不行|嗎|是不是|考慮|想想|想一下|先跟我|先讓我|先把|先要|看情況|看心情|看表現|提款機|才會|才肯|才幫|才行|再轉|先看|看一下|拿去幹|拿去干|做啥|什麼時候|說來聽/.test(s)||
    /[?？]|用途|理由|原因|怎麼|為什|為甚|[幹干做買]嘛|[幹干做買](?:什|啥)|用[在來於]|用哪|花在|哪裡|問|多少|怎樣/.test(s)||
    /先(?:說|講|交代|告訴|解釋|給)|告訴我|說清楚|交代|解釋|報備|報告|條件|利息|才給|才轉|答應我|還我/.test(s)||
    /太多|太大|[這那]麼多|只有|不夠|不行|不能|猶豫|等一下|等等|明天|晚點|再說|通知|重新整理|確認|[0-9百千萬億]|NT\$|TWD/i.test(s);
}
function giftReply(ctx,text,marker,convert){
  const offered=Number(marker?.[1]);
  const amount=ctx.chooseAmount&&offered>=giftMin&&offered<=giftMax?offered:ctx.amount;
  const fallback=giftChoice(ctx.turnId,ctx.gift==="chen"
    ? ["好呀，妳開口我就給妳了","給妳啦，今天想多寵妳一點 🤭","轉好囉，妳開心我就開心"]
    : ["轉了啦，妳跟我就免客氣了","好了，妳就拿去用啊","給妳了，妳開心就好啦"]);
  const note=convert((marker?.[2]||"").trim()).slice(0,20);
  const label=ctx.supplement?"補給妳":ctx.reimbursement?"報銷":"轉帳";
  return {
    text:text.length<=38&&!/[\n\r。！？!?].*\S/.test(text)&&/[\p{L}]/u.test(text)&&!offTone(text)?text:fallback,
    transfer:{amount,turnId:ctx.turnId,note:note&&!offTone(note)?note:label}
  };
}

// Use the existing price parser for colloquial requests too. An unqualified
// number is allowed after a transfer verb, never after a wish or "給我".
const petName=/^(?:那就?|所以|好啦|好呀)?(?:寶貝|寶寶?|老公|哥哥|親愛的|狗哥哥|獸哥|怪獸|阿信|阿宏|溫尚翊|陳信宏)(?:呀|啊|欸|、)?/;
const requestEnd=/(?:好不好|行不行|可不可以|可以不可以|可以|好嗎|行嗎|行不|可不|好不|行|好)$/;
function casualClause(part){
  const words=part.replace(petName,"")
    .replace(/^(?:拜託|拜托|麻煩|麻烦|求求你|求你|你|現在|直接|快一?點?|趕快|趕緊|馬上|先|就|可不可以|能不能|能否|可以|能|可否|願不願意|請|再|多){1,8}/,"")
    .replace(/[呀喔啦啊嘛唄呗欸耶囉吧哦嗎呢惹捏哈]+$/,"").replace(requestEnd,"")
    .replace(/(?:給我)?(?:花花|用用|花一下|用一下|花|用|救急|應急|吃飯|買東西|喝奶茶|買奶茶)$/,"")
    .replace(/零花(?:錢)?/g,"零用錢");
  if(/^(?:奶茶|喝奶茶|買奶茶)(?:的)?錢給我$/.test(words))return "給我錢";
  const pocket=/^(?:給我|幫我|替我)?(?:轉帳|轉|匯|打|發|給我|給|借|來|我想要|我要|我想領|我來領|贊助|資助|接濟|救濟|支援)?(?:給我|我)?(?:一個|一點點?|點點?|個|一筆|些|一些)?((?:超?大|小)?紅包|零用錢|生活費|錢)(?:給我|過來)?$/.exec(words);
  if(pocket&&/給我|幫我|替我|轉|匯|打|發|給|借|來|我要|我想|贊助|資助|接濟|救濟|支援/.test(words))return "給我"+pocket[1];
  if(/^(?:給我|幫我)?(?:轉|匯|打|贊助|資助|支援)(?:給我|我)?(?:一點點?|點|一些|些)(?:給我|過來)?$/.test(words))return "轉錢給我";
  return words
    .replace(/^(?:給我|幫我)?(?:贊助|支援|救濟|接濟|資助)(?:我)?(?:一點|點|些|一下)?/,"轉給我")
    .replace(/^(?:給我打|打給我)(?=NT|TWD|[0-9零〇一二兩三四五六七八九十百千萬])/i,"轉給我")
    .replace(/([0-9十百千萬元塊])(?:給我)?(?:買包包?|買衣服|買鞋子?|買奶茶|買禮物|付房租|繳房租)$/,"$1")
    .replace(/^(?:我想要|我要|給我個|給我來個|給(?!我))/,"給我")
    .replace(/^(?:轉|匯)(?:個)?帳(?:給我|我)?(?:一下|下)?$/,"轉帳")
    .replace(/([0-9十百千萬元塊])(?:的)?(?:零用錢|生活費|紅包)$/,"$1");
}

const gapAmount=new RegExp("^(?:我)?(?:的)?(?:這個月|現在|今天)?(?:房租|學費|生活費|飯錢|車費|零用錢|手上|手頭)?(?:還|就|還是|還有|才)?(?:差|缺|少|需要)"+currency+"?("+numberSource+")(元|塊錢|塊|臺幣)?(?:就夠了?|就好|了)?$","i");
function presentNeed(parts){
  const urgent=parts.some(part=>{
    const need=part.replace(/^(?:唉|嗚+|欸)?(?:我的?|人家|本人)?(?:這個月|這幾天|最近|現在|今天|這陣子|身上|手上|手邊|又|都|已經|要|快|真的|突然|完全|好|好像|超|很|有點|有一點|太|還是|一點|也|都快){0,5}/,"").replace(/(?:花|用|了|啦|呀|喔|呢|啊|欸|耶|嘛|嗚)+$/,"");
    return /^(?:窮(?:死|爆|瘋|到吃土|到沒錢|得吃土|到吃不起飯)?|沒(?:有)?錢(?:吃飯|花|用|了|買飯|付房租|繳房租)?|缺錢|需要錢|錢(?:花完|不太夠|不夠|用完)|沒帶錢|身無分文|快吃土|吃不起飯|錢包(?:空空|空|扁扁|扁|見底)|手頭(?:有點|有點兒|好|很|超|太)?緊|付不起(?:房租|學費)|(?:房租|學費|生活費|零花錢|零用錢|車費|醫藥費|飯錢)(?:又|快|已經|真的|還是)?(?:付不起|交不起|繳不起|不太夠|不夠|沒|用完|花完|見底))$/.test(need);
  });
  for(const part of parts){
    const gap=gapAmount.exec(part);
    if(!gap||!(urgent||gap[2]||/錢|房租|費|萬|NT\$|TWD|NTD/i.test(part)))continue;
    const amount=amountValue(gap[1]);
    if(amount>0&&amount<=999999999)return {amount,need:true};
    return null;
  }
  return urgent?{amount:0,need:true}:null;
}
// Only a wish in her own voice. A price, someone else's shopping list, a
// completed purchase or asking what *he* wants should stay ordinary chat.
function shoppingWish(parts){
  for(const raw of parts){
    const s=raw.replace(/[呀喔啦啊嘛唄呗欸耶囉吧哦呢惹捏嗚]+$/,"");
    if(/你想|想不想|要不要|已經|買了|買過|送給|送你|幫你|幫忙|陪我|一起|推薦|哪|什麼|什麽|啥|怎[樣麼]|為什|多少|排隊|下單了|自己[買付]|開店|開家|喝過|喝了|買不到|買不了|的時候|是我的|找不到|沒想好|錢包裡/.test(s))continue;
    const wish=s.replace(/^(?:我|人家|今天|現在|突然|真的|最近|又|也|很|特別|超|有點兒?|一直|好|太|就|想好){0,10}(?=想)/,"")
      .replace(/^(?:你|可不可以|能不能|可以){0,3}請我/,"想")
      .replace(/^(?:你|可不可以|能不能|可以){0,3}(?:買給我|給我買|幫我買)/,"想買")
      .replace(/(?:好不好|好嗎|可以嗎|好不|行不行)$/,"");
    if(/^想要(?:這|那)(?:個|件|款|款的|雙|隻|支|台|條|顆|瓶|套|頂|一個)(?:包包?|衣服|裙子|鞋子?|口紅|項鍊|戒指|耳環|手機|相機|香水|禮物|娃娃|玩偶)?$/.test(wish))return "shop";
    const drink=wish.replace(/嗎$/,"");
    if(/^(?:想要?|我要|想來|想去|想要來)(?:喝|來|買)?(?:一?杯|一?點|一?口)?(?:珍珠|芋泥|波霸|黑糖|茉莉|熱的?|冰的?|大杯|超大杯|冰冰的|珍珠鮮|紅茶|抹茶|烏龍|鮮|草莓|焦糖|芋頭|椰果|芋圓|好喝的|好喝的冰){0,3}(?:奶茶|珍奶|手搖(?:杯|飲)?|咖啡|拿鐵|飲料|奶蓋|果茶|果汁|可可|可樂|檸檬茶)(?:了|的)?$/.test(drink))return "drink";
    if(/^想(?:要)?(?:去|再)?買.{0,48}$/.test(wish)&&!/[嗎呢]|買單|買票給|買給|給.{1,10}(?:買|用|喝|吃|穿)|算了|^想買喝|^想買吃/.test(wish))return "shop";
  }
  return "";
}
function modernRequest(text){
  const clean=text.replace(/(?:不用|不必|不要|別)(?:再)?問(?:我)?(?:錢的?)?(?:用途|理由|原因|為什麼|要幹嘛|要干嘛)(?:了|啦)?/g,"");
  if(!clean||refused.test(clean)||notMoney.test(clean))return null;
  const reported=/如果|假如|假設|萬一|比如|例如|舉例|打比方|假裝|只是|才怪|不是|並不|我不|沒說|沒要|不會|沒有要|別人|(?:他|她|我|你|人家|有人|朋友|同事|媽媽|爸爸)說|說過|聽說|寫著|意思|怎麼|怎么|為什|為何|教我|紀錄|記錄|我問你|我要錢嗎/;
  const otherTime=/昨天|上次|剛才|之前|以前|明天|等一下|晚點|改天|下次|以後|之後|到時|轉錯|已轉|已經轉/;
  const otherParty=/我給你|我(?:來|要|想|會)?(?:轉|匯)給|給(?:他|她|你|朋友|同事|爸|媽|家人|別人|我(?:朋友|同事|爸|媽|家人|妹妹|弟弟|哥哥|姐姐))|(?:朋友|同事|他|她|媽媽|爸爸)(?:也|都|很|好|又)?(?:窮|沒錢|缺錢|說)|(?:^|[,!。?])(?:他|她|朋友|同事|媽媽|爸爸)(?:[,!。?]|$)/;
  if(reported.test(clean)||otherTime.test(clean)||otherParty.test(clean))return null;
  const original=clauses(clean);
  if(original.some(part=>/^(?:幫我)?(?:轉(?:帳|錢)?|匯(?:款|錢)?)?給(?!我|點|些|錢|紅包|[0-9一二兩三四五六七八九十百千萬])/.test(part)))return null;
  if(clean.includes("報銷"))return requested(clean);
  let open=null;
  for(let i=0;i<original.length;i++){
    const part=original[i];
    const request=requested(part)||requested(casualClause(part));
    if(!request)continue;
    if(request.amount)return request;
    // An adjacent player-supplied price outranks the automatic gift amount.
    const adjacent=original[i+1]?.replace(/^(?:我想要|我要|就給我|給我|就|要|金額是|金額)/,"").replace(/[呀喔啦啊嘛唄呗欸耶囉吧哦嗎呢]+$/,"");
    const price=adjacent&&amountOnly.exec(adjacent);
    if(price){
      const amount=amountValue(price[1]);
      return amount>0&&amount<=999999999?{amount}:null;
    }
    if(adjacent&&/^(?:NT\$|TWD|[-+\d]|[一二兩三四五六七八九十百千萬]+(?:元|塊|萬))/i.test(adjacent))return null;
    open=request;
  }
  if(open||cashCommand(clean))return {amount:0};
  if(/(?:轉|匯|打款|給我)(?:帳|錢|給我|我|個)?(?:NT\$|TWD|NTD)?[-+0-9零〇一二兩三四五六七八九十百千萬]/i.test(clean))return null;
  if(/陪我|一起|你覺得|想想而已|沒想好|自己買|我買單|錢夠了|送給|是不是|有沒有|哪有|笑死|朋友|同事|她|(?:^|[,!。?])他|媽媽|爸爸|自己付|自己出|沒關係|我來付|問問|要說|還是算了/.test(clean))return null;
  const parts=original.map(part=>part.replace(petName,""));
  const need=/嗎|\?/.test(clean)?null:presentNeed(parts);
  if(need)return need;
  const wish=shoppingWish(parts);
  return wish?{amount:0,wish}:null;
}

const defaultTransfer=13140;
export function lineTransferContext(body,lead,voice,year=Number(body.storySettings?.currentStoryYear||body.storySettings?.storyPeriod)){
  if((body.characterId||lead)!==lead||voice||body.voiceReplyMode||body.voiceRequested||
     body.channelMode&&body.channelMode!=="line"||body.groupMode||body.roleFriendChat||body.friendRequest||
     body.gameMode||body.gameShopPay||body.requestSongRecommendation||body.proactiveMessage)return null;
  const messages=Array.isArray(body.messages)?body.messages:[];
  const text=userText(messages.at(-1));
  const modern=year===2026;
  const explicit=modern?modernRequest(text):requested(text);
  const quick=modern&&explicit&&cashCommand(text);
  const answer=explicit?0:replyAmount(messages,text);
  const complaint=missingFollowUp(text);
  const lastReply=messages.at(-2)?.role==="assistant"?plain(messages.at(-2).content):"";
  const receiptReminder=/上一筆還等你收|原本的轉帳卡|先把上一張轉帳卡收下/.test(lastReply);
  const recent=body.lineTransferAlreadyHandled===true||receiptReminder;
  const pending=body.hasPendingLineTransfer===true;
  if(shortfall.test(text)&&(recent||pending||/再補給你多少/.test(plain(messages.at(-2)?.content))))
    return {shortfall:true,pending};
  const retry=complaint?priorExchange(messages,complaint):null;
  if(complaint&&(recent||pending&&(/轉|匯款|錢|到帳/.test(text)||retry)))
    return pending?{pending:true}:{handled:true};
  if(!explicit&&!answer&&!retry&&(modern||!financialNeed(text))){
    if(year===2026&&(recent||pending)&&/換你哄我一下啦|今天也哄我一下嘛/.test(lastReply))return {afterTease:lead};
    return null;
  }
  if(modern&&pending)return {pending:true,quickReply:"那張轉帳卡還在，妳直接收就好"};
  if(pending)return {pending:true};
  if(!explicit&&recent&&(retry||answer&&!/再補給你多少/.test(lastReply)))return {handled:true};
  const supplement=answer&&/再補給你多少|補轉多少/.test(plain(messages.at(-2)?.content));
  const refund=explicit?.reimbursement||retry?.reimbursement||answer&&/報銷/.test(lastReply);
  let amount=explicit?.amount||answer||retry?.amount||0;
  if(explicit?.reimbursement&&!amount&&!recent&&messages.at(-2)?.role==="assistant")
    amount=receiptAmount(userText(messages.at(-3)));
  const turnId=body.lineTransferTurn;
  if(typeof turnId!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(turnId))return null;
  const ctx={turnId,amount,...(supplement?{supplement:true}:{}),...(refund?{reimbursement:true}:{}),...(retry?{retry:true}:{})};
  // Outside 2026, keep the existing story-year and simulator rules.
  if(!explicit&&!answer&&!retry)return ctx;
  if(year===2026){
    ctx.gift=lead;
    if(explicit?.need)ctx.need=true;
    if(explicit?.wish)ctx.wish=explicit.wish;
    if(quick)return cashGift(ctx,messages,recent,text);
    if(!amount){
      ctx.chooseAmount=true;
      ctx.amount=giftFallback(turnId,ctx.wish==="drink"?"零用錢":text);
    }
  }else if(!amount){
    ctx.useDefault=true;
    ctx.amount=defaultTransfer;
  }
  return ctx;
}

export function transferInstruction(ctx,scale){
  if(!ctx)return "";
  if(ctx.afterTease)return "轉帳卡已經送出，上一句撒嬌到此為止。她回應就開心收下，不哄也沒關係。順著她的新話題聊，不再討哄、追問或提出條件，不重發卡片。";
  if(ctx.gift)return giftInstruction(ctx);
  if(ctx.shortfall)return "玩家說上筆不夠，問還要補多少，不要再轉帳。";
  if(ctx.handled)return "這筆遊戲轉帳已處理過，請玩家查看原卡片，不要重複付款。";
  if(ctx.pending)return "玩家已有一筆 LINE 轉帳尚待處理，請勿再轉帳或聲稱已轉出新款項。";
  return [
    ctx.useDefault?"玩家直接請你付款，遊戲預設金額為 NT$13,140，不需要反問金額。":"",
    ctx.retry?"上次沒送出轉帳卡。這次若補發，直接告訴她點這一張就好，別要她查通知、重新整理或一直確認。":"",
    "【LINE 模擬轉帳】只限本輪。依當下人設、年份、關係和你們的對話決定是否幫忙，遵守故事文件的限制。談論花費、請客、分享商品、過去的事和未來的承諾都不算完成轉帳。",
    ctx.amount?"若決定轉帳，本次指定金額為 NT$"+ctx.amount+"，文字與標記都要符合這個數字。":scale,
    "只有現在確實決定給玩家轉錢時，才在自然回覆的最後另起一行輸出唯一標記 [[LINE_TRANSFER:金額|備註]]。金額是正整數新臺幣，不加逗號，備註最多20字。沒轉就不輸出標記，也別說已轉帳。",
    ctx.amount?"同意付款時，正文結束換行，最後一行必須照寫 [[LINE_TRANSFER:"+ctx.amount+"|"+(ctx.reimbursement?"報銷":"轉帳")+"]]。":""
  ].filter(Boolean).join("\n");
}

export function parseLineTransferMarker(value,ctx,convert){
  const raw=String(value||"").trim();
  const text=raw.replace(/\[\[\s*LINE_TRANSFER\b[^\]\r\n]*(?:\]\]?|$)/gim,"").replace(/\n{3,}/g,"\n\n").trim();
  const no={text,transfer:null};
  if(!ctx)return no;
  if(ctx.afterTease){
    const response=plain(text);
    if(coaxing.test(response)||/再親|再[說講來]一次|才給|才轉|用途|拿去[幹干做]|用來[幹干做]/.test(response))
      no.text=ctx.afterTease==="chen"?"好啦，換我疼妳了 🤭":"好啦好啦，換我疼妳";
    return no;
  }
  if(ctx.quickReply){
    if(raw.includes("[[")||/【系統背景資料|【系统背景资料/.test(raw))return no;
    const result=quickTransferReply(ctx);
    return {text:result.reply,transfer:result.transfer||null};
  }
  if(ctx.shortfall)return {transfer:null,text:ctx.pending?"那還要再補給妳多少錢？先把上一張轉帳卡收下喔。":"那還要再補給妳多少錢？"};
  if(ctx.handled||ctx.pending){
    no.text=ctx.pending?"上一筆還等妳收，往上看一下那張轉帳卡。":"這筆已經處理過了，先看一下原本的轉帳卡好嗎？";
    return no;
  }
  const marker=/(?:^|\n)[ \t]*\[\[LINE_TRANSFER:([1-9]\d{0,8})(?:\|([^\[\]\r\n]{0,80}))?\]\]$/.exec(raw);
  if(ctx.gift){
    // Only accept a single action. Never interpret another app's card as a gift.
    if(!raw||/【系統背景資料|【系统背景资料/.test(raw)||
       (raw.includes("[[")&&(!marker||(raw.match(/\[\[/g)||[]).length!==1)))
      return {transfer:null,text:"這筆轉帳沒送出去"};
    return giftReply(ctx,text,marker,convert);
  }
  // The player request and this live turn ID authorize these fixed amounts,
  // independently of model wording. Never infer a new amount from a reply.
  const automated=ctx.turnId&&(ctx.useDefault||ctx.supplement||ctx.reimbursement||ctx.retry);
  const normalized=plain(text);
  // Some providers omit the action marker. A directed confirmation is only
  // usable with a current, player-specified sum. Generic prose is insufficient.
  const directed=ctx.turnId&&ctx.amount&&directedPayment(normalized);
  const refusedPayment=declinedPayment(normalized);
  if((automated||directed)&&text&&!refusedPayment&&!/\[\[|【系統背景資料|【系统背景资料/.test(raw)){
    const note=ctx.supplement?"補給妳":ctx.reimbursement?"報銷":"轉帳";
    const confusing=ctx.retry&&/通知|重新整理|再去看|有沒有收到|換方法|換別的辦法|沒看到/.test(normalized);
    const clean=(directed||claimsPayment(text))&&!confusing&&!/(?:多少|幾塊|哪有|明明|餘額|余额|[0-9]|[萬千百])/.test(text);
    return {text:clean?text:ctx.supplement?"好，這筆也補給妳了。":ctx.reimbursement?"好啦，這筆我幫妳報銷，記得收喔。":"轉給妳了，記得收喔。",transfer:{amount:ctx.amount,note,turnId:ctx.turnId}};
  }
  if(refusedPayment)return no;
  // A rejected or incomplete action must not claim a card was delivered.
  if(directed||claimsPayment(text)||!text){
    no.text=ctx.amount?"這筆轉帳沒有送出去，等一下再試試。":
      ctx.reimbursement?"這筆要報銷多少錢？":"這筆要轉給妳多少錢？";
  }

  if(!text||(raw.match(/\[\[\s*LINE_TRANSFER\b/gi)||[]).length!==1)return no;
  if(!marker||/\[\[(?:LINE_COMMERCE_PAY|SHOP_PAY):|【系統背景資料|【系统背景资料/.test(raw))return no;
  if(Number(marker[1])===1&&ctx.amount!==1)return no;
  const amount=ctx.amount||Number(marker[1]);
  if(!Number.isSafeInteger(amount)||amount<1||amount>999999999)return no;
  if(automated&&(/多少|幾塊|哪有|明明|餘額|余额/.test(text)||Number(marker[1])!==amount))
    return {text:"這筆轉給妳了，記得收喔。",transfer:{amount,note:ctx.supplement?"補給妳":ctx.reimbursement?"報銷":"轉帳",turnId:ctx.turnId}};
  return {text,transfer:{amount,note:convert((marker[2]||"").trim()).slice(0,80),...(ctx.turnId?{turnId:ctx.turnId}:{})}};
}
