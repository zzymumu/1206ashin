// Only the player's own words in a direct conversation can request an invitation.
(() => {
  "use strict";
  function asks(value) {
    const text=String(value||"").normalize("NFKC").replace(/[\s～~]/g,"");
    if(!text.includes("卡")||/https?:\/\/|\d{8}/i.test(text))return false;
    if(/(?:不想|不要|不用|不需要|不願|不愿|別|别|取消|解[綁绑]|移除|退回|丟了|丢了|沒打算|没打算|不[綁绑辦办拿給给想]|拒[絕绝]).{0,12}卡|卡.{0,6}(?:不要|不用|不想|[還还]你|[解退][綁绑卡])/.test(text))return false;
    if(/(?:我自己|我的|我這張|我这张)(?:的)?(?:信用|[銀银]行|金融)?卡|(?:已[經经]?|剛|刚)[綁绑](?:好|上|定|了)|[綁绑](?:好|上|定好)(?:了)?(?:你的)?卡/.test(text))return false;
    if(/(?:以前|[剛刚]才|上次|已[經经]?|之前).{0,8}卡|(?:想|要|能|可以|正在|在)[用刷].{0,8}卡|(?:你|妳)(?:想要|要|想[綁绑])我的|(?:[綁绑]卡|附卡|副卡)(?:流程|教[學学]|[額额]度|[餘余]額|退款|[紀记]錄|交易)/.test(text))return false;
    if(/(?:[給给送借發发傳传辦办]我|[給给]人家|我要|想要)一?[張张](?:你的|你的?信用)?卡(?:$|[呀啦啊呢嘛吗嗎好唄呗吧可行～🥺，,！!？?])/u.test(text))return true;
    const extra=/(?:[副附][屬属]?|伴[侶侣]|[親亲](?:密|情))卡/;
    const bind=/[綁绑](?:定)?(?:一[張张下]|上|個|个)?(?:[你妳]的?|老公的?)?(?:[這这那]?[張张]|[銀银]行|信用|金融|[附副])?卡/;
    const request=/(?:想要|想拿|我要|[給给發发傳传送借辦办]我|[給给發发傳传送借辦办]一?[張张個个]|[給给]人家|[讓让]我|[幫帮]我|可不可以|能不能|可以[把借給给用辦办]|[討讨]一?|求求|再[發发傳传]|請求|申请|申請)/;
    if(extra.test(text)){
      if(/^(?:[副附]卡|[親亲][密情]卡)[呢嘛嗎吗啦呀啊!！?？🥺💕❤️]*$/u.test(text))return true;
      if(request.test(text))return true;
      // A bare binding phrase is valid only when it is the whole request.
      // Do not interpret complaints such as「綁副卡就是不好」as a new order.
      return /^(?:(?:我想|我要|可以|能不能|可不可以)?(?:綁|绑)(?:定)?(?:你的?|妳的?)?(?:[副附]卡|卡)(?:嗎|吗|好嗎|好吗|嘛|呢)?[呀啦啊🥺💕❤️!！?？]*|(?:[副附]卡|卡)(?:呢|可以嗎|可以吗|好嗎|好吗))$/u.test(text);
    }
    if(bind.test(text) && !/(?:怎[麼么樣样]|[為为]什[麼么]|[無无]法|失[敗败]|[綁绑]不了|[綁绑]卡[後后])/.test(text))return true;
    return /[你妳]的?(?:[銀银]行|信用|金融)?卡|卡[號号]/.test(text)&&request.test(text);
  }

  function reply(hero,model,previous) {
    const chen=hero==="chen";
    if(!model.eligible)return chen?"這張要等我們在一起，才輪得到它出場喔。":"欸，這張是給女朋友的耶。妳是不是跳過了哪一步？";
    if(model.cards.some(c=>c.partner))return chen?"妳翻一下錢包，尾巴是我生日的那張。還在吧？":"妳有了啊。找一下，玉山那張，最後四碼是我生日。";
    if(model.partnerInvited)return chen?"再遞一次。這次牽好，別讓它走丟囉。":"又找不到喔？來，這次記得加進錢包。";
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
  window.PartnerInvite={asks,reply,bubble};
})();
