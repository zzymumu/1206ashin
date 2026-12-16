// Shared by the LINE page and its Worker. Only the page can advance a story.
(() => {
  "use strict";
  const stages = new Map();
  for (const [kind,start,...names] of [
    ["new",0,"strangers","陌生人"],
    ["new",5,"acquaintances","初次認識","初次认识","剛認識","刚认识","認識但不熟","认识但不熟","單身","单身"],
    ["friends",20,"friends","朋友","普通朋友","好友","同事","同學","同学"],
    ["again",30,"exes","已分手","已分手的前任","前任"],
    ["again",40,"分手後重新聯絡","分手后重新联系"],
    ["close",45,"close_friends","非常要好的朋友","好朋友","摯友","挚友"],
    ["close",55,"childhood_friends","青梅竹馬","青梅竹马"],
    ["again",60,"reunion","破鏡重圓／重新認識","破镜重圆／重新认识","破鏡重圓／重新靠近"],
    ["crush",65,"crush","暗戀","暗恋","暗戀／單向好感"],
    ["crush",80,"ambiguous","曖昧中","暧昧中","曖昧","暧昧"]
  ]) for(const name of names) stages.set(name,Object.freeze({kind,start}));

  // Do not infer a romantic arc from unconfigured or free-form relationships.
  function stage(settings) {
    const value=settings?.relationship;
    const id=typeof value==="object"?value?.status:value;
    return stages.get(String(id==="custom"?settings.relationshipCustom:id||"").trim())||"";
  }
  function delivered(row) {
    if(!row||row.role!=="user"||row.proactiveMessage||row.proactiveTest||row.pushMessage||
       row.voomPostId||(row.speakerId&&row.speakerId!=="user")||row.affectionSent===false)return false;
    if(row.deliveryStatus&&!["read","sent","delivered"].includes(row.deliveryStatus))return false;
    if(["sticker","image","voice","music","share","commerce","transfer"].includes(row.type))return true;
    return (!row.type||row.type==="text")&&typeof row.content==="string"&&!!row.content.trim();
  }
  // rows have already passed the game's per-player history ownership check.
  // Historical text is used only for in-memory deduplication, never as a storage key.
  function initial(rows,reset) {
    const keys=new Set(), turns=[];
    let confession=null,answer="";
    for(const row of rows) {
      if(row?.role==="assistant"&&row.affectionConfession&&row.id&&row.id!==confession?.id){
        // A rejection belongs to the question it followed, never to a newer one.
        confession=row;answer="";
      }
      if(!delivered(row))continue;
      if(row.affectionAnswer==="yes"||row.affectionAnswer==="no")answer=row.affectionAnswer;
      if(keys.size>=100)continue;
      const key=row.affectionTurn?"turn:"+row.affectionTurn:row.id?"id:"+row.id:
        JSON.stringify([row.time,row.type||"text",row.content,row.stickerId,row.photoId]);
      if(keys.has(key))continue;
      keys.add(key);
      if(row.affectionTurn)turns.push(row.affectionTurn);
    }
    return {reset,count:keys.size,turns,
      status:confession?(answer==="yes"?"accepted":answer==="no"?"declined":"asked"):"growing",
      messageId:confession?.id||""};
  }
  // Keep the private-message count independent of the selected starting score.
  function score(state,base) {
    return state.status==="growing"?Math.min(100,base+state.count):100;
  }
  function credit(state,turn,base) {
    if(!turn||state.status!=="growing"||state.turns.includes(turn))return false;
    if(state.turns.length<100)state.turns.push(turn);
    state.count=Math.min(100,state.count+1);
    return score(state,base)===100;
  }

  const words=value=>String(value||"").replace(/[\s，、。,.！!～~…♡♥❤\uFE0F\p{Extended_Pictographic}]/gu,"");
  const stopPursuit=text=>/(?:不要|別|别|不用|不准|不想讓你|不想让你)(?:再|一直|繼續|继续)?(?:跟我|向我|對我|对我)?(?:告白|表白|追我|提這件事|提这件事|提告白|問我了|问我了)|停止追我|永[遠远]只(?:想)?(?:做|當|当)朋友/.test(text);
  // A short "好呀" only answers the actual proposal. Questions, quotes, jokes,
  // conditions and unrelated yeses cannot update the relationship.
  function answer(row,previous,id) {
    if(!id||!["text","voice",undefined].includes(row.type)||row.requestSongRecommendation)return "";
    const direct=row.replyTo?row.replyTo.id===id:previous?.id===id;
    if(row.replyTo&&!direct)return "";
    const raw=String(row.content||"").trim();
    if(!raw||raw.length>90||/[「」『』“”"《》]|如果|假[如設设]|開玩笑|开玩笑|才怪|你[說说]|他[說说]|她[說说]|是不是/u.test(raw))return "";
    const text=words(raw);
    if(stopPursuit(text))return "stop";
    if(/[?？嗎吗]/u.test(raw))return "";
    if(/再想想|考慮|考虑|給我.*時間|给我.*时间|還沒準備|还没准备|等一下|先不要|暫時|暂时|再說|再说|還不確定|还不确定/.test(text))return "wait";
    const response=text.replace(/^(?:對不起|对不起|抱歉|謝謝你|谢谢你|不用了|我覺得|我觉得)/,"");
    if(/^我?(?:不想(?:跟你|和你)?(?:在一起|交往|談戀愛|谈恋爱)|不喜[歡欢]你|只(?:想|能)?(?:跟你|和你)?(?:當|当|做)朋友|拒[絕绝](?:你|你的告白)?)(?:了|吧|啦)?$/u.test(response)||
       /^(?:我們|我们|咱們|咱们)(?:還是|还是)?先?(?:當|当|做)朋友(?:就好|比較好|比较好)?(?:了|吧|啦)?$/u.test(response)||
       (direct&&/^我?(?:不要|不行|不可以|不[願愿]意|不答[應应]|先[當当做]朋友)(?:了|吧|啦)?$/.test(response)))return "no";
    if(/不|可是|但是|還是|还是|只是|先|以後再|以后再|沒|没|別|别|再等|算了/.test(text))return "";
    if(/^(?:我(?:改[變变]心意了|改主意了|後悔了|后悔了|想好了|想清楚了)|其實|其实)?(?:我(?:現在|现在|真的)?(?:答[應应]|接受)(?:你(?:上次|那天)?的|上次的|那天的)(?:告白|表白)|(?:你)?(?:上次|那天|之前)的?(?:告白|表白)我(?:答[應应]你?|接受)|我(?:現在|现在)[願愿]意跟你在一起)(?:了|啦|呀|啊)?$/u.test(text))return "yes";
    const decision=text.replace(/^(?:(?:上次|那天|之前)拒[絕绝]你)?我(?:改[變变]心意了|改主意了|[後后]悔了|反悔了)/,"");
    if(decision!==text&&/^(?:我[願愿]意|我答[應应]你了?|(?:我[願愿]意(?:跟你|和你)|我[們们])(?:在一起|交往)(?:吧|了)?)$/u.test(decision))return "yes";
    const yes=/^(?:好[呀啊哇喔啦的]?|嗯嗯?|可以[呀啊]?|我?[願愿]意|我?答[應应]你?|我也喜[歡欢]你|我也[愛爱]你)(?:我[願愿]意|我答[應应]你|我也喜[歡欢]你|我也[愛爱]你|以後請多指教|以后请多指教)?(?:男朋友|呀|啦|喔)?$/u;
    if(direct&&(yes.test(text)||/^(?:我)?答[應应]你了$/u.test(text)||/^(?:好[呀啊]?|嗯)?(?:那|我們|我们)?就?(?:在一起|交往|[復复]合)(?:吧|啊|呀)?$/u.test(text)))return "yes";
    if(/^(?:好[呀啊哇喔啦的]?|嗯嗯?|我也喜[歡欢]你|我想好了|我想清楚了)?(?:那|所以)?(?:(?:我(?:真的)?(?:[願愿]意|想|答[應应])(?:跟你|和你)|(?:我們|我们)(?:就|正式)?)(?:在一起|交往|[復复]合)|我(?:[願愿]意|想|要)?(?:當|当|做)你(?:的)?女朋友|我答[應应]你的告白|我想好了(?:我[願愿]意|我答[應应]你了?)|你(?:以後|以后|現在|现在|從今天起|从今天起)?就是我(?:的)?男朋友)(?:了|吧|啦|呀|啊)?$/u.test(text))return "yes";
    return "";
  }

  // Only successful, distinct private exchanges since the latest refusal count.
  // Read the existing chat so a pre-upgrade rejection works without a migration.
  function afterRefusal(row,rows,id,queued=false){
    const answerNow=answer(row,null,id);
    if(answerNow)return answerNow;
    if(!id||!["text","voice",undefined].includes(row.type)||row.requestSongRecommendation||
       (row.replyTo&&row.replyTo.id!==id))return "later";
    const raw=String(row.content||"").trim();
    if(!raw||raw.length>150||/[「」『』“”"《》]|假[如設设]|如果|開玩笑|开玩笑|才怪|他[說说]|她[說说]|朋友[說说]/u.test(raw))return "later";
    const text=words(raw).replace(/[?？]+$/,"");
    if(queued)return /^(?:先|等一下|我)?(?:不要了?|不行|不[願愿]意|算了|等[等一]下?|收回|打住|停)(?:吧|啦)?$/.test(text)?"wait":"later";
    // An invitation can reopen the topic immediately, even after an explicit stop.
    if(/^(?:那|所以|請|请)?你?(?:可以|能|願不願意|愿不愿意|可不可以|要不要|能不能|想不想|請|请)?(?:再|重新)(?:跟我|向我|對我|对我)?(?:告白|表白)(?:一次)?(?:好不好|可以[嗎吗]|[嗎吗吧呀啊啦])?$/u.test(text))return "again";
    const opening=/^我(?:其[實实]|好像|真的)?(?:有[點点])?(?:[後后]悔(?:上次|那天)?拒[絕绝]你了?|想再?[給给]你一次[機机][會会])$/u.test(text);
    if(!opening&&/不要|不想|不會|不会|不喜|不愛|不爱|不再|討厭|讨厌|難過|难过|傷心|伤心|拒[絕绝]|壓力|压力|只.*朋友|先.*朋友|別再|别再|沒[有想]|没[有想]|我(?:已[經经])?有(?:男朋友|女朋友|喜[歡欢]的人)|[別别]人|分手|心碎/u.test(text))return "later";
    // No fixed timer or random proposal on ordinary messages.
    if(!opening&&!/心[動动]|[動动]心|跟你.{0,6}(?:安心|幸福)|你.{0,4}[對对]我.{0,3}好|喜[歡欢]你|[愛爱]上你|想你|想[見见]你|想抱你|想[牽牵]你|[牽牵].{0,4}手|[捨舍]不得.{0,5}(?:你|分開|分开)|[約约][會会]|男朋友|女朋友|再追我|你.{0,6}喜[歡欢]我|告白|表白|心意|[還还]算[數数]/u.test(text))return "later";
    const minTurns=3,turns=new Set();
    let declined=false;
    for(let i=rows.length-1;i>=0;i--){
      const prev=rows[i];
      if(prev.role==="assistant"&&prev.affectionConfession){
        if(prev.id!==id||!declined||turns.size<minTurns)return "later";
        // The model can still opt out if the context is not right.
        return "chance";
      }
      if(!delivered(prev))continue;
      if(row.affectionTurn&&(prev.affectionTurn||prev.id)===row.affectionTurn)return "later";
      if(prev.affectionAnswer==="no"){
        if(stopPursuit(words(prev.content)))return "later";
        declined=true;
      }else if(!declined&&["text","voice",undefined].includes(prev.type)&&!prev.requestSongRecommendation){
        const key=prev.affectionTurn||prev.id||prev.time;
        if(key&&turns.size<minTurns)turns.add(key);
      }
    }
    return "later";
  }

  const lines={
    monster:{
      new:"欸，我有件事一直想跟妳講。每次跟妳聊完，過沒多久我又在想還有什麼可以傳給妳。好啦，講白一點，我喜歡妳，妳要不要跟我在一起？",
      friends:"本來想說，等見面再跟妳講。啊我現在就很想講了。我喜歡妳，想當妳男朋友，妳覺得咧？",
      close:"什麼事都敢跟妳講，偏偏這件事我想了好久。我喜歡妳啦，喜歡到想跟妳在一起。妳願不願意？",
      crush:"好啦，我不拐彎了。每次想找妳還要裝作剛好有事，自己都覺得很好笑。我喜歡妳，當我女朋友好不好？",
      again:"我還是喜歡妳。以前的事我沒有忘，也知道光講這句不夠。這次換我先開口，妳願不願意跟我重新在一起？"
    },
    chen:{
      new:"最近有個小小的發現，看到好笑的事，還沒笑完我就想先講給妳聽了。原來我這麼喜歡妳呀。妳願意跟我在一起嗎？",
      friends:"有時候明明把想說的話都講完了，還是會捨不得把對話關掉。想了想，應該是因為我喜歡妳。妳願意讓我當妳男朋友嗎？",
      close:"平常什麼話都可以跟妳說，今天這幾個字倒是打了又刪。好，這次不刪了。我喜歡妳，妳願意跟我在一起嗎？",
      crush:"有一句話，我偷偷練習了好多次，結果真的要傳給妳的時候，還是緊張得要命。嗯，我喜歡妳。妳要不要當我女朋友呀？",
      again:"一直想找個漂亮的說法，後來覺得，還是老實跟妳說好了。我還喜歡妳。如果妳也願意，我們可不可以重新在一起？"
    }
  };
  function fallback(hero,stage) {return lines[hero]?.[stage]||""}
  const secondLines={
    monster:["欸，叫我再講一次喔。剛剛還想說這次要帥一點，結果手心又在冒汗了。我喜歡妳啦，妳願不願意當我女朋友？",
      "好啦，我承認。每次看到妳傳訊息來，嘴角都比我早一步招了。我喜歡妳，男朋友這個位置，我還有機會嗎？"],
    chen:["原本想把這句話留到見面再講，可是打著打著，忽然好想讓妳現在就知道。我還是喜歡妳。這一次，妳願意讓我當妳男朋友嗎？",
      "剛剛想了幾個很漂亮的開頭，結果還是把它們都刪掉了。最想說的其實很簡單，我喜歡妳。妳想不想跟我在一起呀？"]
  };
  function nextProposal(mode,hero,kind,draft,rows){
    const previous=rows.filter(m=>m.affectionConfession&&m.role==="assistant").map(m=>words(m.content));
    if(proposal(draft)&&!previous.includes(words(draft)))return draft;
    if(mode==="ask")return fallback(hero,kind);
    if(mode!=="again")return "";
    const choices=secondLines[hero]||[];
    return choices.find(line=>!previous.includes(words(line)))||choices.find(line=>words(line)!==previous.at(-1))||"";
  }
  function proposal(text) {
    return typeof text==="string"&&text.length>=12&&text.length<=150&&/喜歡妳|愛妳|喜歡上妳/.test(text)&&
      /在一起|交往|女朋友|男朋友|復合/.test(text)&&/[？?嗎呢呀咧]|好不好|願不願意|要不要/.test(text)&&
      !/https?:|[\[\]【】{}<>]|好感度|系統|玩家|轉帳|CONFESSION|^.{0,8}[：:]|[（(]|妳已經答應|不喜歡妳|不愛妳/.test(text);
  }
  const canPropose=mode=>["ask","again","chance"].includes(mode);
  function prompt(body,hero,disabled) {
    if((!canPropose(body.lineAffection)&&!["pending","yes","no","wait","stop","later"].includes(body.lineAffection))||disabled||body.characterId!==hero||body.groupMode||body.channelMode||body.roleFriendChat||
       body.friendRequest||body.voiceReplyMode||body.uploadedSimulatorMode||body.gameShopPay||
       body.requestSongRecommendation||!stage(body.storySettings))return "";
    const mode=body.lineAffection;
    if(canPropose(mode))return [
      "【本輪私訊】先正常回覆她剛才的訊息，這部分不要告白。",
      mode==="chance"?"她之前婉拒過。只看拒絕之後你們的私訊，確認她這次在對你表達心意、相處有了新的默契，而且當下適合，才可以再告白。她在聊別人、開玩笑、低落、猶豫、只想當朋友或心意不明時，只回覆當前話題就結束，絕不輸出標記或告白。":
        mode==="again"?"她主動請你再告白一次。認真接住她的邀請，仍由她決定要不要交往。":"這次由你主動告白。",
      "若要告白，另起一行寫 [[CONFESSION]]，緊接一則你過一會兒自己傳給她的 LINE 文字告白，這是最後一行。",
      mode==="ask"?"":"這次從她剛說的話或上回之後一個具體的小變化開口，讓她聽懂為什麼是現在。別重複上次的開頭、比喻或整段告白，也別算付出、討回報或預設她改變心意。",
      "依這條故事的年份、身份、人設、界線和關係，用妳稱呼她。從你們真的聊過的一件小事自然說起，別抄原話、編共同經歷或暴露私密資料。前任要承認過去，不能假設已復合。",
      hero==="monster"?"溫尚翊平常會嘴硬、逗她，說到認真的地方反而直接，像他自己有點緊張地按下傳送。":"陳信宏溫柔、細膩，像突然把一句藏在日常裡的真心話打出來，能帶一點輕巧幽默，別寫成歌詞。",
      "最後一則限 40 到 110 字繁體口語，清楚說喜歡妳，問她願不願意在一起。只寫傳出去的話，不含動作、旁白、選項、標籤或分數。留給她回答，別替她答應或催她。"
    ].join("\n");
    const replies={yes:"她剛清楚答應了你之前的告白。以剛開始交往的心情回應，保留原來的相處細節，不要再告白。",
      no:"她回絕了你的告白。接受她的決定，不追問、不施壓、不當成戀人。只想做朋友就好好當朋友。若她的語氣仍留有餘地，可以自然帶出自己願意再努力。下面只示範語氣，別照搬，也別重複上次的回應。"+
        (hero==="monster"?"溫尚翊有點失落也會用一句玩笑把場面接住，嘴硬但真誠，像『好啦，那我再努力努力。妳不用哄我啦』。":"陳信宏會先讓她安心，溫柔地拿自己開個小玩笑，像『嗯，我好像走快了一點點。這次換我練習慢慢走』。"),
      stop:"她已清楚表示希望你停止追求，尊重她的界線，不追問、不說會繼續努力或等待，也不要告白。",
      later:"之前的告白她沒有答應，兩人維持原來的關係。自然接續她最新的話題，讓在意落在日常小事裡，不刻意提舊事、不追問、不告白、不預設已交往。",
      wait:"她想再想想，關係沒有改變。讓她慢慢來，先回應她此刻的話，別催促。",
      pending:"你已經傳過告白，還沒確認交往。自然接住她的話，不要重複告白或把遲疑和換話題當成答應。"
    };
    return Object.hasOwn(replies,mode)?replies[mode]:"";
  }
  function split(raw,convert) {
    const text=String(raw||"");
    const marker=/(?:\[{1,2}|【)\s*CONFESSION\s*(?:\]{1,2}|】)/i.exec(text);
    if(!marker)return {reply:text.replace(/(?:\[+|【)\s*CONFESS(?:ION)?[^\n]*$/i,"").trim()};
    const reply=text.slice(0,marker.index).trim();
    const draft=convert(text.slice(marker.index+marker[0].length).trim()).replace(/你/g,"妳").replace(/\s*\n+\s*/g," ").trim();
    return {reply:reply||"有件事，我想認真跟妳說",confession:proposal(draft)?draft:""};
  }
  globalThis.LineAffection={stage,delivered,initial,score,credit,answer,afterRefusal,fallback,proposal,nextProposal,canPropose,prompt,split};
})();
