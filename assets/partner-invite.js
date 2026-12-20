// Only the player's own words in a direct conversation can request an invitation.
(() => {
  "use strict";
  const simple={
    寶:"宝",妳:"你",給:"给",張:"张",讓:"让",幫:"帮",發:"发",傳:"传",辦:"办",開:"开",號:"号",
    進:"进",碼:"码",屬:"属",銀:"银",侶:"侣",親:"亲",綁:"绑",個:"个",討:"讨",請:"请",託:"托",煩:"烦",
    嗎:"吗",喔:"哦",唄:"呗",還:"还",補:"补",愛:"爱",遞:"递",錢:"钱",裡:"里",獸:"兽",這:"这",丟:"丢",見:"见",沒:"没"
  };
  function intent(value) {
    const raw=String(value||"");
    if(!raw.includes("卡"))return "";
    const text=raw.normalize("NFKC")
      .replace(/[\s~♡♥❤\uFE0F\u200D\p{Extended_Pictographic}\p{Emoji_Modifier}]/gu,"")
      .replace(/[\u4e00-\u9fff]/g,c=>simple[c]||c);
    if(/https?:\/\/|\d{8}/i.test(text))return "";

    // A request must read as a complete clause. Never pair a mention of 副卡
    // with an unrelated 給我, 綁 or the first character of 討厭.
    const clauses=text.replace(/[,。.!?…]+$/,"")
      .replace(/[,。!]?(?:(?:好不好|可不可以|行不行|可以|好|行|拜托|求求你)[吗嘛呀啊啦呢吧呗哦哇鸭哒]*)$/,"")
      .replace(/[吗嘛呀啊啦吧呗哦哇鸭哒]+$/,"")
      .split(/[,。.!?;…]/);
    const clause=clauses.at(-1)
      .replace(/^(?:宝+|老公|亲爱的|哥+|阿信|怪兽)[呀啊啦哦]?/,"")
      .replace(/^(?:麻烦|拜托|请问|请|求求)你?/,"");
    if(/^(?:[副附]|亲[密情])卡呢$/.test(clause))return "ask";

    // Keep the object between the verbs. "把附卡再發我一次" and
    // "再發張附卡給我" are equivalent, "你給我的附卡" is not a request.
    const card=clause.match(/(?:[这一那]?[张个])?(?:你的?|老公的?)?(?:[这一那]?[张个])?(?:玉山(?:银行)?)?(?:[副附]属?|伴侣|亲[密情]|信用|银行|金融)?卡(?:的?卡?号(?:码)?|片|邀请)?/);
    const polite=/^[你我]?(?:可不可以|能不能|可以|能否|能|方便)|^你(?=[给帮让替把发传借送开办再重补])/;
    const left=(card?clause.slice(0,card.index):clause).replace(polite,"");
    const right=card?clause.slice(card.index+card[0].length).replace(polite,""):"";
    if(card){
      const bind=/^(?:(?:人家|我)?(?:想要|想|要)|[给帮让替](?:我|人家))?绑定?(?:一下|上)?$/;
      if(bind.test(left)&&/^(?:[到进]我?的?钱包里?)?$/.test(right))return "ask";
      if(/^(?:[给帮让]我)?把?$/.test(left)&&
        (bind.test(right)||/^(?:绑定?|加入)[到进]我?的?钱包里?$/.test(right)))return "ask";
      const ask=/^(?:人家|我)?(?:也|还|好|很)?(?:想要|想拿|想有|要|想办|想申请|想借|想?[跟向]你[讨要借]|讨|求|索取|申请)$/;
      if(ask.test(left)&&!right&&card[0]!=="卡"&&!card[0].endsWith("卡片"))return "ask";
    }

    // "再給我發" and "給我再發" both request a second copy. A request to
    // open or bind a card again is not an instruction to resend it.
    const action=(left.replace(/把$/,"")+right)
      .replace(/^([给帮替](?:我|人家))(再|重新|重|补)/,"$2$1");
    const give=/^(?:再|重新|重|补)?(?:[给帮替](?:我|人家))?(?:发送|[发传送递办开借给])(?:一下|一次|一遍)?(?:给?(?:我|人家))?(?:一下|一次|一遍)?$/;
    if(!give.test(action)||action==="给")return "";
    const repeat=(/^(?:再|重|补)|(?:一次|一遍)/.test(action)&&!/[办开借]/.test(action));
    if(!repeat&&(!card||card[0]==="卡"||card[0].endsWith("卡片")))return "";
    if(!card&&!/(?:[副附]属?卡|你的卡|卡号)(?:找不到|不见|没收到|丢)?了?$/.test(clauses.at(-2)))return "";
    return repeat?"resend":"ask";
  }
  const asks=value=>!!intent(value);
  const resend=value=>intent(value)==="resend";

  function reply(hero,model,previous,resend=false) {
    const chen=hero==="chen";
    if(!model.eligible)return chen?"這張要等我們在一起，才輪得到它出場喔。":"欸，這張是給女朋友的耶。妳是不是跳過了哪一步？";
    if(resend)return chen?"好，再傳一次。這次讓它乖乖待在妳找得到的地方。":"好啦，再傳一次給妳。收好喔。";
    if(model.cards.some(c=>c.partner))return chen?"妳翻一下錢包，尾巴是我生日的那張。還在吧？":"妳有了啊。找一下，玉山那張，最後四碼是我生日。";
    if(model.partnerInvited)return chen?"我已經把邀請傳給妳了，錢包裡還有我的位子嗎？":"欸，我傳過了喔。去錢包把那張加進去就好啦。";
    const lines=chen?[
      "妳都這樣喊我了，還能不給嗎？尾數是我的生日，這樣妳就記得了。",
      "好啊。以後妳半夜偷偷買宵夜，我就知道有個人跟我一樣還沒睡。",
      "借我在妳錢包裡住一格好不好？房租我付。"
    ]:[
      "好啦，拿去。下次練團拖太晚，妳先吃飯，不用等我。",
      "妳前面那句再講一次。……好啦，卡先給妳。",
      "有喜歡的就買啊。欸，別又挑半天，最後只買了我的東西。"
    ];
    const options=lines.filter(line=>line!==previous);
    return options[Math.floor(Math.random()*options.length)];
  }

  function bubble(message,hero,model) {
    const bound=model.cards.find(c=>c.partner);
    const card=bound||model.available.find(c=>c.partner);
    if(message.cardHero!==hero||!model.eligible||!card||card.last4!==message.last4)
      return '<span class="pi-expired">玉山銀行附卡 · 邀請已失效</span>';
    const label=bound?"在錢包中查看":"加入錢包";
    return '<button type="button" class="pi-pass ppay" data-partner-wallet aria-label="玉山銀行附卡 '+card.number+'，'+label+'">'+
      '<span class="pi-face">'+window.PocketPay.card(card,true)+'</span>'+
      '<span class="pi-caption">'+label+'<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>';
  }
  window.PartnerInvite={asks,resend,reply,bubble};
})();
