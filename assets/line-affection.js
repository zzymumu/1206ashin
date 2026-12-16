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
      if(row?.role==="assistant"&&row.affectionConfession&&row.id)confession=row;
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

  // A short "好呀" only answers the actual proposal. Questions, quotes, jokes,
  // conditions and unrelated yeses cannot update the relationship.
  function answer(row,previous,id) {
    if(!id||!["text","voice",undefined].includes(row.type)||row.requestSongRecommendation)return "";
    const direct=row.replyTo?row.replyTo.id===id:previous?.id===id;
    if(row.replyTo&&!direct)return "";
    const raw=String(row.content||"").trim();
    if(!raw||raw.length>90||/[?？「」『』“”"《》]|如果|假[如設设]|開玩笑|开玩笑|才怪|你說|你说|他說|他说|是不是|[嗎吗]/u.test(raw))return "";
    const text=raw.replace(/[\s，、。,.！!～~…♡♥❤\uFE0F\p{Extended_Pictographic}]/gu,"");
    if(/再想想|考慮|考虑|給我.*時間|给我.*时间|還沒準備|还没准备|等一下|先不要|暫時|暂时|再說|再说|還不確定|还不确定/.test(text))return "wait";
    if(/^(?:對不起|对不起|抱歉|謝謝你|谢谢你)?(?:我)?(?:不想(?:跟你|和你)?(?:在一起|交往)|不喜[歡欢]你|只(?:想|能)(?:跟你|和你)?(?:當|当|做)朋友|拒[絕绝]你|(?:我們|我们)(?:還是|还是)?(?:當|当|做)朋友(?:就好)?)(?:了|吧|啦)?$/u.test(text)||
       (direct&&/^(?:不要|不行|不願意|不愿意|拒絕|拒绝)$/.test(text)))return "no";
    if(/不|可是|但是|還是|还是|只是|先|以後再|以后再|沒|没|別|别|再等|算了/.test(text))return "";
    const yes=/^(?:好[呀啊哇喔啦的]?|嗯嗯?|可以[呀啊]?|我?[願愿]意|我?答[應应]你?|我也喜[歡欢]你|我也[愛爱]你)(?:我[願愿]意|我答[應应]你|我也喜[歡欢]你|我也[愛爱]你|以後請多指教|以后请多指教)?(?:男朋友|呀|啦|喔)?$/u;
    if(direct&&(yes.test(text)||/^(?:我)?答[應应]你了$/u.test(text)||/^(?:好[呀啊]?|嗯)?(?:那|我們|我们)?就?(?:在一起|交往|[復复]合)(?:吧|啊|呀)?$/u.test(text)))return "yes";
    if(/^(?:好[呀啊哇喔啦的]?|嗯嗯?|我也喜[歡欢]你|我想好了|我想清楚了)?(?:那|所以)?(?:(?:我(?:真的)?(?:[願愿]意|想|答[應应])(?:跟你|和你)|(?:我們|我们)(?:就|正式)?)(?:在一起|交往|[復复]合)|我(?:[願愿]意|想|要)?(?:當|当|做)你(?:的)?女朋友|我答[應应]你的告白|我想好了(?:我[願愿]意|我答[應应]你了?)|你(?:以後|以后|現在|现在|從今天起|从今天起)?就是我(?:的)?男朋友)(?:了|吧|啦|呀|啊)?$/u.test(text))return "yes";
    return "";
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
  function proposal(text) {
    return typeof text==="string"&&text.length>=12&&text.length<=150&&/喜歡妳|愛妳|喜歡上妳/.test(text)&&
      /在一起|交往|女朋友|男朋友|復合/.test(text)&&/[？?嗎呢呀咧]|好不好|願不願意|要不要/.test(text)&&
      !/https?:|[\[\]【】{}<>]|好感度|系統|玩家|轉帳|CONFESSION|^.{0,8}[：:]|[（(]|妳已經答應|不喜歡妳|不愛妳/.test(text);
  }
  function prompt(body,hero,disabled) {
    if(!["ask","pending","yes","no","wait"].includes(body.lineAffection)||disabled||body.characterId!==hero||body.groupMode||body.channelMode||body.roleFriendChat||
       body.friendRequest||body.voiceReplyMode||body.uploadedSimulatorMode||body.gameShopPay||
       body.requestSongRecommendation||!stage(body.storySettings))return "";
    const mode=body.lineAffection;
    if(mode==="ask")return [
      "【本輪私訊】先正常回覆她剛才的訊息，這部分不要告白。然後另起一行寫 [[CONFESSION]]，緊接一則你過一會兒自己傳給她的 LINE 文字告白，這是最後一行。",
      "依這條故事的年份、身份、人設、界線和關係，用妳稱呼她。從你們真的聊過的一件小事自然說起，別抄原話、編共同經歷或暴露私密資料。前任要承認過去，不能假設已復合。",
      hero==="monster"?"溫尚翊平常會嘴硬、逗她，說到認真的地方反而直接，像他自己有點緊張地按下傳送。":"陳信宏溫柔、細膩，像突然把一句藏在日常裡的真心話打出來，能帶一點輕巧幽默，別寫成歌詞。",
      "最後一則限 40 到 110 字繁體口語，清楚說喜歡妳，問她願不願意在一起。只寫傳出去的話，不含動作、旁白、選項、標籤或分數。留給她回答，別替她答應或催她。"
    ].join("\n");
    const replies={yes:"她剛清楚答應了你之前的告白。以剛開始交往的心情回應，保留原來的相處細節，不要再告白。",
      no:"她回絕了你的告白。尊重她的決定，不再追問，不施壓，也不要把她當成戀人。",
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
  globalThis.LineAffection={stage,delivered,initial,score,credit,answer,fallback,proposal,prompt,split};
})();
